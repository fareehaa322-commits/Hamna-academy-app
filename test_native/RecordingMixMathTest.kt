// Plain-JVM test for RecordingMixMath.kt (no Android, no JUnit --
// the Android project has no test dependencies and none were added).
//
// Run with any kotlinc:
//   kotlinc android/app/src/main/kotlin/com/hamna/hamna_quran_academy/RecordingMixMath.kt \
//     test_native/RecordingMixMathTest.kt -include-runtime -d /tmp/mix-test.jar
//   java -jar /tmp/mix-test.jar
import com.hamna.hamna_quran_academy.RecordingMixMath
import com.hamna.hamna_quran_academy.StreamingResampler
import kotlin.math.abs

private var checks = 0

private fun check(condition: Boolean, label: String) {
    checks++
    if (!condition) throw AssertionError("FAILED: $label")
}

fun main() {
    // Offsets: milliseconds, not the old whole seconds.
    check(RecordingMixMath.offsetSamples(0) == 0L, "offset 0")
    check(RecordingMixMath.offsetSamples(1000) == 48000L, "offset 1s")
    check(RecordingMixMath.offsetSamples(250) == 12000L, "offset 250ms")
    check(RecordingMixMath.offsetSamples(-5) == 0L, "negative offset clamped")

    // Soft clipping: untouched below the knee, never wraps above it.
    check(RecordingMixMath.softClip(0).toInt() == 0, "silence")
    check(RecordingMixMath.softClip(10000).toInt() == 10000, "quiet untouched")
    check(RecordingMixMath.softClip(-10000).toInt() == -10000, "quiet negative")
    val loud = RecordingMixMath.softClip(32767 + 32767).toInt()
    check(loud in 30000..32767, "two full-scale voices soft-clip, got $loud")
    val loudNegative = RecordingMixMath.softClip(-32768 - 32768).toInt()
    check(loudNegative in -32768..-30000, "negative soft-clip, got $loudNegative")
    check(
        RecordingMixMath.softClip(40000) > RecordingMixMath.softClip(30000),
        "soft clip stays monotonic"
    )

    // Mixing: both voices present, silence on one side keeps the other.
    val a = shortArrayOf(1000, 0, 20000, -5000)
    val b = shortArrayOf(2000, 3000, 20000, 5000)
    val out = ShortArray(4)
    RecordingMixMath.mix(a, b, out, 4)
    check(out[0].toInt() == 3000, "voices sum")
    check(out[1].toInt() == 3000, "muted side does not silence the other")
    check(out[2].toInt() in 30000..32767, "both loud, no wrap")
    check(out[3].toInt() == 0, "opposite samples cancel")

    // Channel downmix.
    check(
        RecordingMixMath.downmixToMono(shortArrayOf(1000, 3000, -2000, 2000), 2)
            .contentEquals(shortArrayOf(2000, 0)),
        "stereo to mono"
    )
    check(
        RecordingMixMath.downmixToMono(shortArrayOf(7, 8), 1)
            .contentEquals(shortArrayOf(7, 8)),
        "mono passthrough"
    )

    // Resampler: 48 kHz (normal WebRTC) untouched.
    val same = StreamingResampler(48000)
    check(
        same.process(shortArrayOf(1, 2, 3)).contentEquals(shortArrayOf(1, 2, 3)),
        "48k passthrough"
    )

    // 16 kHz -> 48 kHz: about 3x the samples, ends preserved.
    val input16 = ShortArray(1600) { (it * 10).toShort() }
    val up = StreamingResampler(16000)
    val upOut = up.process(input16) + up.process(ShortArray(0), flush = true)
    check(abs(upOut.size - 4800) <= 3, "16k->48k count ${upOut.size}")
    check(upOut.first().toInt() == 0, "16k first sample")
    check(abs(upOut.last().toInt() - 15990) <= 20, "16k last sample ${upOut.last()}")

    // Streaming in odd chunks must equal one whole buffer, or chunk
    // edges would click/drift in a long class.
    val whole = StreamingResampler(44100).let {
        it.process(ShortArray(4410) { i -> ((i * 37) % 20000 - 10000).toShort() }) +
            it.process(ShortArray(0), flush = true)
    }
    val chunkedResampler = StreamingResampler(44100)
    var chunked = ShortArray(0)
    val source = ShortArray(4410) { i -> ((i * 37) % 20000 - 10000).toShort() }
    var at = 0
    while (at < source.size) {
        val end = minOf(at + 333, source.size)
        chunked += chunkedResampler.process(source.copyOfRange(at, end))
        at = end
    }
    chunked += chunkedResampler.process(ShortArray(0), flush = true)
    check(whole.contentEquals(chunked), "chunked resample equals whole")
    check(abs(whole.size - 4800) <= 3, "44.1k->48k count ${whole.size}")

    // Above target: averaged down, constant signal stays constant.
    val down = StreamingResampler(96000)
    val downOut = down.process(ShortArray(9600) { 5000 }) +
        down.process(ShortArray(0), flush = true)
    check(abs(downOut.size - 4800) <= 3, "96k->48k count ${downOut.size}")
    check(downOut.all { it.toInt() == 5000 }, "downsample keeps level")

    // Silence in, silence out, any rate.
    val silent = StreamingResampler(16000)
    check(
        (silent.process(ShortArray(1600)) +
            silent.process(ShortArray(0), flush = true)).all { it.toInt() == 0 },
        "silence stays silence"
    )

    println("RecordingMixMathTest: $checks checks passed")
}
