package com.hamna.hamna_quran_academy

import kotlin.math.floor
import kotlin.math.roundToInt
import kotlin.math.tanh

/**
 * Pure PCM math for the one mixed call recording. No Android imports,
 * so this file can be compiled and unit-tested on a plain JVM.
 *
 * The two voices are summed at the level they were recorded (there is
 * no normalization pass: mixing is streamed a frame at a time so a
 * long class never has to fit in memory). Summing two loud voices can
 * pass full scale, so anything above 80% of full scale is soft-clipped
 * with a tanh knee instead of wrapping or hard-clipping.
 */
object RecordingMixMath {
    const val TARGET_SAMPLE_RATE = 48000

    private const val FULL_SCALE = 32768.0
    private const val KNEE = 0.8

    fun offsetSamples(offsetMs: Long, sampleRate: Int = TARGET_SAMPLE_RATE): Long =
        (offsetMs.coerceAtLeast(0L) * sampleRate) / 1000L

    fun softClip(sum: Int): Short {
        val x = sum / FULL_SCALE
        val magnitude = kotlin.math.abs(x)
        val y = if (magnitude <= KNEE) {
            x
        } else {
            val over = (magnitude - KNEE) / (1.0 - KNEE)
            val clipped = KNEE + (1.0 - KNEE) * tanh(over)
            if (x < 0) -clipped else clipped
        }
        return (y * FULL_SCALE).roundToInt()
            .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt())
            .toShort()
    }

    /** Mixes [length] samples of [a] and [b] into [out]. */
    fun mix(a: ShortArray, b: ShortArray, out: ShortArray, length: Int) {
        for (i in 0 until length) {
            out[i] = softClip(a[i].toInt() + b[i].toInt())
        }
    }

    /** Interleaved PCM16 of any channel count -> mono by averaging. */
    fun downmixToMono(interleaved: ShortArray, channels: Int): ShortArray {
        if (channels <= 1) return interleaved
        val frames = interleaved.size / channels
        val out = ShortArray(frames)
        for (frame in 0 until frames) {
            var sum = 0
            for (channel in 0 until channels) {
                sum += interleaved[frame * channels + channel].toInt()
            }
            out[frame] = (sum / channels).toShort()
        }
        return out
    }
}

/**
 * Streaming mono resampler: feed decoded chunks in, get target-rate
 * chunks out, call once with flush=true at end of stream. Keeps only
 * the samples the next output still needs, so memory stays flat for
 * any call length.
 *
 * WebRTC on Android normally records 48 kHz, which passes through
 * untouched. Lower rates (16/24/44.1 kHz) are linearly interpolated;
 * a rate above the target is averaged over each output sample's
 * window so it does not alias as badly as picking single samples.
 */
class StreamingResampler(
    private val inputRate: Int,
    private val outputRate: Int = RecordingMixMath.TARGET_SAMPLE_RATE
) {
    private var pending = ShortArray(0)
    private var baseIndex = 0L // absolute input index of pending[0]
    private var totalInput = 0L
    private var nextOutput = 0L

    fun process(input: ShortArray, flush: Boolean = false): ShortArray {
        if (inputRate == outputRate) return input
        if (input.isNotEmpty()) {
            pending += input
            totalInput += input.size
        }
        if (totalInput == 0L) return ShortArray(0)
        val ratio = inputRate.toDouble() / outputRate.toDouble()
        val out = ArrayList<Short>()
        while (true) {
            val position = nextOutput * ratio
            // Without flush, wait until the sample after the position
            // exists, so interpolation never guesses at a chunk edge.
            if (flush) {
                if (position > (totalInput - 1).toDouble()) break
            } else if (position >= (totalInput - 1).toDouble()) {
                break
            }
            out.add(sampleAt(position, ratio))
            nextOutput++
        }
        trim(ratio)
        return ShortArray(out.size) { out[it] }
    }

    private fun inputAt(absoluteIndex: Long): Int {
        val index = absoluteIndex.coerceIn(0L, totalInput - 1)
        val local = (index - baseIndex).toInt()
        return if (local in pending.indices) pending[local].toInt() else 0
    }

    private fun sampleAt(position: Double, ratio: Double): Short {
        if (ratio > 1.0) {
            // Downsampling: average the window this output covers.
            val start = floor(position - ratio / 2.0).toLong()
            val end = floor(position + ratio / 2.0).toLong()
            var sum = 0L
            var count = 0L
            var i = start
            while (i <= end) {
                sum += inputAt(i)
                count++
                i++
            }
            return if (count == 0L) 0 else (sum / count).toShort()
        }
        val lower = floor(position).toLong()
        val fraction = position - lower
        val a = inputAt(lower)
        val b = inputAt(lower + 1)
        return (a + (b - a) * fraction).roundToInt()
            .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt())
            .toShort()
    }

    private fun trim(ratio: Double) {
        // Keep a little history for the next interpolation window.
        val keepFrom = floor(nextOutput * ratio - ratio - 1.0).toLong()
            .coerceAtLeast(baseIndex)
        val drop = (keepFrom - baseIndex).toInt().coerceIn(0, pending.size)
        if (drop > 0) {
            pending = pending.copyOfRange(drop, pending.size)
            baseIndex += drop
        }
    }
}
