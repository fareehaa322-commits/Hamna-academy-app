package com.hamna.hamna_quran_academy

import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * One mixed call recording: everybody's voice in ONE file.
 *
 * flutter_webrtc records one audio channel per file (INPUT = this
 * phone's microphone, segmented around mute; OUTPUT = the other
 * person), so after the call this decodes both sides with
 * MediaExtractor/MediaCodec, aligns every segment by its millisecond
 * offset from recording start, sums the PCM with soft clipping, and
 * encodes one AAC file with MediaCodec + MediaMuxer. No ffmpeg and no
 * extra dependency.
 *
 * Memory is flat for any call length: only two decoders are open at a
 * time (the current local segment and the current remote segment) and
 * audio moves one AAC frame at a time. Time is not flat -- a long class
 * takes real decode/encode time after hang-up, though AAC codecs run
 * far faster than real time.
 *
 * Failure contract: any unreadable segment, codec stall or invalid
 * output throws, and Dart then uploads the original separate parts
 * exactly as before. A file is only called "mixed" when at least one
 * local AND one remote segment decoded into it.
 */
object CallRecordingMixer {

    data class Segment(val path: String, val offsetMs: Long)

    // One AAC frame: safely inside every encoder input buffer.
    private const val CHUNK_SAMPLES = 1024
    private const val MAX_CALL_SAMPLES = 12L * 60 * 60 * 48000
    private const val CODEC_TIMEOUT_US = 5_000L
    private const val MAX_STALLS = 4_000

    /** Mixes both sides into [outputPath]; returns duration in ms. */
    fun mixAudio(
        local: List<Segment>,
        remote: List<Segment>,
        outputPath: String
    ): Long {
        require(local.isNotEmpty() && remote.isNotEmpty()) {
            "Mixed recording needs both voices"
        }
        val localChain = TimelineChain(local.map { probe(it) })
        val remoteChain = TimelineChain(remote.map { probe(it) })
        val totalSamples = maxOf(localChain.endSamples, remoteChain.endSamples)
        require(totalSamples > 0) { "Recording segments have no audio" }
        require(totalSamples <= MAX_CALL_SAMPLES) {
            "Recording duration is not believable"
        }

        val output = File(outputPath)
        output.parentFile?.mkdirs()
        if (output.exists()) output.delete()

        val encoder = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC)
        var muxer: MediaMuxer? = null
        try {
            val format = MediaFormat.createAudioFormat(
                MediaFormat.MIMETYPE_AUDIO_AAC,
                RecordingMixMath.TARGET_SAMPLE_RATE,
                1
            ).apply {
                setInteger(MediaFormat.KEY_AAC_PROFILE,
                    MediaCodecInfo.CodecProfileLevel.AACObjectLC)
                setInteger(MediaFormat.KEY_BIT_RATE, 64 * 1024)
                setInteger(MediaFormat.KEY_MAX_INPUT_SIZE, CHUNK_SAMPLES * 2)
            }
            encoder.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
            encoder.start()
            val sink = AacSink(encoder, outputPath)
            muxer = sink.muxer

            val localPcm = ShortArray(CHUNK_SAMPLES)
            val remotePcm = ShortArray(CHUNK_SAMPLES)
            val mixed = ShortArray(CHUNK_SAMPLES)
            var done = 0L
            while (done < totalSamples) {
                val length = minOf(CHUNK_SAMPLES.toLong(), totalSamples - done).toInt()
                localChain.fill(localPcm, length)
                remoteChain.fill(remotePcm, length)
                RecordingMixMath.mix(localPcm, remotePcm, mixed, length)
                sink.write(mixed, length, done)
                done += length
            }
            sink.finish()
            require(output.exists() && output.length() > 0) {
                "Mixed recording file is empty"
            }
            // Re-open the result: never hand Dart a container Android
            // itself cannot read back.
            val check = probe(Segment(outputPath, 0))
            require(check.durationUs > 0) { "Mixed recording has no duration" }
            return totalSamples * 1000 / RecordingMixMath.TARGET_SAMPLE_RATE
        } catch (e: Exception) {
            output.delete()
            throw e
        } finally {
            localChain.close()
            remoteChain.close()
            try { encoder.stop() } catch (_: Exception) {}
            encoder.release()
            try { muxer?.release() } catch (_: Exception) {}
        }
    }

    /**
     * Best-effort ONE video file: the already-mixed audio track plus
     * the remote camera track, copied sample for sample (no video
     * re-encode) and shifted so the video starts at its real offset.
     * Throws on anything unexpected; the caller keeps the mixed audio
     * and the raw video part instead. The output is re-opened and both
     * tracks counted before it is accepted.
     */
    fun muxMixedVideo(
        mixedAudioPath: String,
        videoPath: String,
        videoOffsetMs: Long,
        outputPath: String
    ) {
        val audio = MediaExtractor()
        val video = MediaExtractor()
        var muxer: MediaMuxer? = null
        val output = File(outputPath)
        try {
            audio.setDataSource(mixedAudioPath)
            video.setDataSource(videoPath)
            val audioTrack = selectTrack(audio, "audio/")
            val videoTrack = selectTrack(video, "video/")
            val audioFormat = audio.getTrackFormat(audioTrack)
            val videoFormat = video.getTrackFormat(videoTrack)
            val firstAudioUs = audio.sampleTime
            val firstVideoUs = video.sampleTime
            require(firstAudioUs >= 0 && firstVideoUs >= 0) {
                "A track has no samples"
            }
            val audioShiftUs = -firstAudioUs
            val videoShiftUs = videoOffsetMs.coerceAtLeast(0) * 1000 - firstVideoUs

            if (output.exists()) output.delete()
            val activeMuxer = MediaMuxer(
                outputPath, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4
            )
            muxer = activeMuxer
            if (videoFormat.containsKey("rotation-degrees")) {
                val degrees = videoFormat.getInteger("rotation-degrees")
                if (degrees == 90 || degrees == 180 || degrees == 270) {
                    activeMuxer.setOrientationHint(degrees)
                }
            }
            val outAudio = activeMuxer.addTrack(audioFormat)
            val outVideo = activeMuxer.addTrack(videoFormat)
            activeMuxer.start()

            val audioBuffer = ByteBuffer.allocate(256 * 1024)
            val videoBuffer = ByteBuffer.allocate(4 * 1024 * 1024)
            var audioDone = false
            var videoDone = false
            while (!audioDone || !videoDone) {
                val audioUs = if (audioDone) Long.MAX_VALUE
                    else audio.sampleTime + audioShiftUs
                val videoUs = if (videoDone) Long.MAX_VALUE
                    else video.sampleTime + videoShiftUs
                // Interleave by presentation time; MediaMuxer wants
                // each track in order and the tracks kept close.
                if (!audioDone && audioUs <= videoUs) {
                    audioDone = !copySample(audio, activeMuxer, outAudio,
                        audioBuffer, audioShiftUs)
                } else {
                    videoDone = !copySample(video, activeMuxer, outVideo,
                        videoBuffer, videoShiftUs)
                }
            }
            activeMuxer.stop()
            validateMixedVideo(outputPath)
        } catch (e: Exception) {
            output.delete()
            throw e
        } finally {
            audio.release()
            video.release()
            try { muxer?.release() } catch (_: Exception) {}
        }
    }

    private fun copySample(
        extractor: MediaExtractor,
        muxer: MediaMuxer,
        track: Int,
        buffer: ByteBuffer,
        shiftUs: Long
    ): Boolean {
        buffer.clear()
        val size = extractor.readSampleData(buffer, 0)
        if (size < 0) return false
        val info = MediaCodec.BufferInfo()
        val flags = if (extractor.sampleFlags and
            MediaExtractor.SAMPLE_FLAG_SYNC != 0
        ) MediaCodec.BUFFER_FLAG_KEY_FRAME else 0
        info.set(0, size, (extractor.sampleTime + shiftUs).coerceAtLeast(0), flags)
        buffer.position(0)
        buffer.limit(size)
        muxer.writeSampleData(track, buffer, info)
        extractor.advance()
        return true
    }

    private fun validateMixedVideo(path: String) {
        val extractor = MediaExtractor()
        try {
            extractor.setDataSource(path)
            var audioSamples = 0
            var videoSamples = 0
            for (track in 0 until extractor.trackCount) {
                val mime = extractor.getTrackFormat(track)
                    .getString(MediaFormat.KEY_MIME) ?: ""
                extractor.selectTrack(track)
                var count = 0
                while (extractor.sampleTime >= 0) {
                    count++
                    if (!extractor.advance()) break
                }
                extractor.unselectTrack(track)
                if (mime.startsWith("audio/")) audioSamples = count
                if (mime.startsWith("video/")) videoSamples = count
            }
            require(audioSamples > 0 && videoSamples > 0) {
                "Mixed video is missing a track"
            }
        } finally {
            extractor.release()
        }
    }

    private fun selectTrack(extractor: MediaExtractor, prefix: String): Int {
        for (track in 0 until extractor.trackCount) {
            val mime = extractor.getTrackFormat(track)
                .getString(MediaFormat.KEY_MIME) ?: ""
            if (mime.startsWith(prefix)) {
                extractor.selectTrack(track)
                return track
            }
        }
        throw IllegalStateException("No $prefix track")
    }

    private class Probed(val segment: Segment, val durationUs: Long) {
        val startSamples: Long =
            RecordingMixMath.offsetSamples(segment.offsetMs)
        val endSamples: Long = startSamples +
            durationUs * RecordingMixMath.TARGET_SAMPLE_RATE / 1_000_000L
    }

    private fun probe(segment: Segment): Probed {
        val file = File(segment.path)
        require(file.exists() && file.length() > 0) {
            "Recording segment is missing"
        }
        val extractor = MediaExtractor()
        try {
            extractor.setDataSource(segment.path)
            val track = selectTrack(extractor, "audio/")
            val format = extractor.getTrackFormat(track)
            var durationUs = if (format.containsKey(MediaFormat.KEY_DURATION)) {
                format.getLong(MediaFormat.KEY_DURATION)
            } else 0L
            if (durationUs <= 0) {
                // No container duration: walk the sample times.
                var last = -1L
                while (extractor.sampleTime >= 0) {
                    last = extractor.sampleTime
                    if (!extractor.advance()) break
                }
                durationUs = if (last < 0) 0 else last + 100_000
            }
            require(durationUs > 0) { "Recording segment has no audio" }
            return Probed(segment, durationUs)
        } finally {
            extractor.release()
        }
    }

    /**
     * One side of the call on the recording timeline: segments in
     * offset order, silence in the gaps (mute), and if a segment runs
     * into the next one the overlap of the next is dropped rather than
     * shifting everything after it.
     */
    private class TimelineChain(segments: List<Probed>) {
        private val segments = segments.sortedBy { it.segment.offsetMs }
        val endSamples: Long = this.segments.maxOf { it.endSamples }
        private var position = 0L
        private var index = 0
        private var decoder: SegmentDecoder? = null

        fun fill(out: ShortArray, length: Int) {
            out.fill(0, 0, length)
            var written = 0
            while (written < length) {
                val active = decoder
                if (active == null) {
                    if (index >= segments.size) break
                    val next = segments[index]
                    val now = position + written
                    if (now < next.startSamples) {
                        val silence = minOf(
                            (length - written).toLong(), next.startSamples - now
                        ).toInt()
                        written += silence
                        continue
                    }
                    val opened = SegmentDecoder(next.segment.path)
                    decoder = opened
                    var skip = now - next.startSamples
                    val scratch = ShortArray(4800)
                    while (skip > 0) {
                        val read = opened.read(
                            scratch, 0, minOf(skip, scratch.size.toLong()).toInt()
                        )
                        if (read <= 0) break
                        skip -= read
                    }
                    continue
                }
                val read = active.read(out, written, length - written)
                if (read <= 0) {
                    active.close()
                    decoder = null
                    index++
                } else {
                    written += read
                }
            }
            position += length
        }

        fun close() {
            decoder?.close()
            decoder = null
        }
    }

    /** Decodes one AAC segment to mono 48 kHz PCM16, chunk by chunk. */
    private class SegmentDecoder(path: String) {
        private val extractor = MediaExtractor()
        private val codec: MediaCodec
        private var inputDone = false
        private var outputDone = false
        private var stalls = 0
        private var channels = 1
        private var encoding = AudioFormat.ENCODING_PCM_16BIT
        private var resampler: StreamingResampler? = null
        private val queue = ArrayDeque<ShortArray>()
        private var current = ShortArray(0)
        private var currentIndex = 0

        init {
            extractor.setDataSource(path)
            val track = selectTrack(extractor, "audio/")
            val format = extractor.getTrackFormat(track)
            val mime = format.getString(MediaFormat.KEY_MIME)
                ?: throw IllegalStateException("Audio track has no type")
            codec = MediaCodec.createDecoderByType(mime)
            codec.configure(format, null, null, 0)
            codec.start()
        }

        fun read(out: ShortArray, offset: Int, length: Int): Int {
            var written = 0
            while (written < length) {
                if (currentIndex >= current.size) {
                    current = nextBlock() ?: break
                    currentIndex = 0
                    if (current.isEmpty()) break
                }
                val count = minOf(length - written, current.size - currentIndex)
                System.arraycopy(current, currentIndex, out, offset + written, count)
                currentIndex += count
                written += count
            }
            return written
        }

        private fun nextBlock(): ShortArray? {
            while (queue.isEmpty()) {
                if (outputDone) return null
                val progressed = feed() or drain()
                if (progressed) {
                    stalls = 0
                } else if (++stalls > MAX_STALLS) {
                    throw IllegalStateException("Audio decoder stalled")
                }
            }
            return queue.removeFirst()
        }

        private fun feed(): Boolean {
            if (inputDone) return false
            val index = codec.dequeueInputBuffer(CODEC_TIMEOUT_US)
            if (index < 0) return false
            val buffer = codec.getInputBuffer(index) ?: return false
            buffer.clear()
            val size = extractor.readSampleData(buffer, 0)
            if (size < 0) {
                codec.queueInputBuffer(
                    index, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM
                )
                inputDone = true
            } else {
                codec.queueInputBuffer(index, 0, size, extractor.sampleTime, 0)
                extractor.advance()
            }
            return true
        }

        private fun drain(): Boolean {
            val info = MediaCodec.BufferInfo()
            val index = codec.dequeueOutputBuffer(info, CODEC_TIMEOUT_US)
            if (index == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                updateFormat(codec.outputFormat)
                return true
            }
            if (index < 0) return false
            try {
                if (info.size > 0 &&
                    info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0
                ) {
                    if (resampler == null) updateFormat(codec.outputFormat)
                    val buffer = codec.getOutputBuffer(index)
                    if (buffer != null) {
                        buffer.position(info.offset)
                        buffer.limit(info.offset + info.size)
                        buffer.order(ByteOrder.nativeOrder())
                        val mono = RecordingMixMath.downmixToMono(
                            toPcm16(buffer), channels
                        )
                        val resampled = resampler!!.process(mono)
                        if (resampled.isNotEmpty()) queue.add(resampled)
                    }
                }
                if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) {
                    outputDone = true
                    val tail = resampler?.process(ShortArray(0), flush = true)
                    if (tail != null && tail.isNotEmpty()) queue.add(tail)
                }
            } finally {
                codec.releaseOutputBuffer(index, false)
            }
            return true
        }

        private fun updateFormat(format: MediaFormat) {
            if (format.containsKey(MediaFormat.KEY_CHANNEL_COUNT)) {
                channels = format.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
                    .coerceAtLeast(1)
            }
            if (format.containsKey(MediaFormat.KEY_PCM_ENCODING)) {
                encoding = format.getInteger(MediaFormat.KEY_PCM_ENCODING)
            }
            if (resampler == null &&
                format.containsKey(MediaFormat.KEY_SAMPLE_RATE)
            ) {
                resampler = StreamingResampler(
                    format.getInteger(MediaFormat.KEY_SAMPLE_RATE)
                )
            }
        }

        private fun toPcm16(buffer: ByteBuffer): ShortArray {
            if (encoding == AudioFormat.ENCODING_PCM_FLOAT) {
                val floats = buffer.asFloatBuffer()
                return ShortArray(floats.remaining()) {
                    (floats.get(it).coerceIn(-1f, 1f) * 32767f).toInt().toShort()
                }
            }
            val shorts = buffer.asShortBuffer()
            val out = ShortArray(shorts.remaining())
            shorts.get(out)
            return out
        }

        fun close() {
            try { codec.stop() } catch (_: Exception) {}
            codec.release()
            extractor.release()
        }
    }

    /** AAC encoder feeding one MPEG-4 file. */
    private class AacSink(
        private val encoder: MediaCodec,
        outputPath: String
    ) {
        val muxer = MediaMuxer(
            outputPath, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4
        )
        private var track = -1
        private var started = false
        private var samplesWritten = 0

        fun write(pcm: ShortArray, length: Int, startSample: Long) {
            var stalls = 0
            while (true) {
                val index = encoder.dequeueInputBuffer(CODEC_TIMEOUT_US)
                if (index >= 0) {
                    val buffer = encoder.getInputBuffer(index)
                        ?: throw IllegalStateException("No encoder buffer")
                    buffer.clear()
                    buffer.order(ByteOrder.nativeOrder())
                    buffer.asShortBuffer().put(pcm, 0, length)
                    val ptsUs = startSample * 1_000_000L /
                        RecordingMixMath.TARGET_SAMPLE_RATE
                    encoder.queueInputBuffer(index, 0, length * 2, ptsUs, 0)
                    drain(endOfStream = false)
                    return
                }
                drain(endOfStream = false)
                if (++stalls > MAX_STALLS) {
                    throw IllegalStateException("Audio encoder stalled")
                }
            }
        }

        fun finish() {
            var stalls = 0
            while (true) {
                val index = encoder.dequeueInputBuffer(CODEC_TIMEOUT_US)
                if (index >= 0) {
                    encoder.queueInputBuffer(
                        index, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM
                    )
                    break
                }
                drain(endOfStream = false)
                if (++stalls > MAX_STALLS) {
                    throw IllegalStateException("Audio encoder stalled")
                }
            }
            drain(endOfStream = true)
            require(started && samplesWritten > 0) {
                "Mixed recording encoded nothing"
            }
            muxer.stop()
        }

        private fun drain(endOfStream: Boolean) {
            val info = MediaCodec.BufferInfo()
            var stalls = 0
            while (true) {
                val index = encoder.dequeueOutputBuffer(
                    info, if (endOfStream) CODEC_TIMEOUT_US else 0
                )
                if (index == MediaCodec.INFO_TRY_AGAIN_LATER) {
                    if (!endOfStream) return
                    if (++stalls > MAX_STALLS) {
                        throw IllegalStateException("Audio encoder stalled")
                    }
                    continue
                }
                if (index == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                    check(!started) { "Encoder format changed twice" }
                    track = muxer.addTrack(encoder.outputFormat)
                    muxer.start()
                    started = true
                    continue
                }
                if (index < 0) continue
                try {
                    if (info.size > 0 &&
                        info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG == 0
                    ) {
                        check(started) { "Encoder output before its format" }
                        val buffer = encoder.getOutputBuffer(index)
                        if (buffer != null) {
                            buffer.position(info.offset)
                            buffer.limit(info.offset + info.size)
                            muxer.writeSampleData(track, buffer, info)
                            samplesWritten++
                        }
                    }
                } finally {
                    encoder.releaseOutputBuffer(index, false)
                }
                if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) {
                    return
                }
                if (!endOfStream) {
                    // Keep draining what is ready, but never block the
                    // mixing loop waiting for more.
                    continue
                }
            }
        }
    }
}
