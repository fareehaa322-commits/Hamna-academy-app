package com.hamna.hamna_quran_academy

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.location.LocationManager
import android.media.MediaPlayer
import android.media.MediaRecorder
import android.net.Uri
import android.provider.OpenableColumns
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.media.ExifInterface
import android.os.Build
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import io.flutter.embedding.android.FlutterFragmentActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

// FlutterFragmentActivity is required by flutter_stripe PaymentSheet.
class MainActivity : FlutterFragmentActivity() {
    private var pendingResult: MethodChannel.Result? = null
    private var pendingKeys: List<String> = emptyList()
    private var pickResult: MethodChannel.Result? = null
    private var pickMaxBytes: Long = 30L * 1024 * 1024
    private var pickCompressImages: Boolean = false
    private var pickImageMaxDimension: Int = 1600
    private var recorder: MediaRecorder? = null
    private var player: MediaPlayer? = null
    private var recordPath: String? = null
    private var recordStart: Long = 0
    private var linksChannel: MethodChannel? = null
    private var initialLink: String? = null

    private fun permissionsFor(key: String): List<String> = when (key) {
        "camera" -> listOf(Manifest.permission.CAMERA)
        "microphone" -> listOf(Manifest.permission.RECORD_AUDIO)
        "notifications" ->
            if (Build.VERSION.SDK_INT >= 33)
                listOf(Manifest.permission.POST_NOTIFICATIONS)
            else emptyList()
        "location" -> listOf(
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION
        )
        "photos" ->
            if (Build.VERSION.SDK_INT >= 33)
                listOf(Manifest.permission.READ_MEDIA_IMAGES)
            else listOf(Manifest.permission.READ_EXTERNAL_STORAGE)
        "files" ->
            if (Build.VERSION.SDK_INT >= 33) emptyList()
            else listOf(Manifest.permission.READ_EXTERNAL_STORAGE)
        else -> emptyList()
    }

    private fun statusFor(keys: List<String>): Map<String, Boolean> {
        val out = mutableMapOf<String, Boolean>()
        for (key in keys) {
            val perms = permissionsFor(key)
            out[key] = perms.isEmpty() || perms.any {
                ContextCompat.checkSelfPermission(this, it) ==
                    PackageManager.PERMISSION_GRANTED
            }
        }
        return out
    }


    // ---- picked-photo compression + honest picker outcomes ----
    // 2026-12-12: the picker used to return null for a cancel, an
    // oversize file and a read failure alike, and the app showed one
    // red "No file selected (or file too large)." A large photo is
    // now resized from its image stream BEFORE the size cap, and
    // every outcome is named.

    private fun exifDegrees(input: java.io.InputStream): Float {
        if (Build.VERSION.SDK_INT < 24) return 0f
        return try {
            val orientation = ExifInterface(input).getAttributeInt(
                ExifInterface.TAG_ORIENTATION,
                ExifInterface.ORIENTATION_NORMAL
            )
            when (orientation) {
                ExifInterface.ORIENTATION_ROTATE_90 -> 90f
                ExifInterface.ORIENTATION_ROTATE_180 -> 180f
                ExifInterface.ORIENTATION_ROTATE_270 -> 270f
                else -> 0f
            }
        } catch (e: Exception) {
            0f
        }
    }

    private fun jpegBytes(
        source: Bitmap,
        degrees: Float,
        maxDim: Int,
        quality: Int,
        centerSquare: Boolean = false
    ): ByteArray {
        var bitmap: Bitmap = source
        if (degrees != 0f) {
            val matrix = Matrix().apply { postRotate(degrees) }
            bitmap = Bitmap.createBitmap(
                bitmap, 0, 0, bitmap.width, bitmap.height, matrix, true
            )
        }
        if (centerSquare && bitmap.width != bitmap.height) {
            // Face verification round preview: keep only the
            // centre square the circle showed.
            val side = minOf(bitmap.width, bitmap.height)
            bitmap = Bitmap.createBitmap(
                bitmap,
                (bitmap.width - side) / 2,
                (bitmap.height - side) / 2,
                side,
                side
            )
        }
        val longest = maxOf(bitmap.width, bitmap.height)
        if (longest > maxDim) {
            val scale = maxDim.toFloat() / longest
            bitmap = Bitmap.createScaledBitmap(
                bitmap,
                (bitmap.width * scale).toInt().coerceAtLeast(1),
                (bitmap.height * scale).toInt().coerceAtLeast(1),
                true
            )
        }
        if (bitmap.hasAlpha()) {
            // JPEG has no transparency: flatten on white, not black,
            // so a PNG certificate stays readable.
            val flat = Bitmap.createBitmap(
                bitmap.width, bitmap.height, Bitmap.Config.ARGB_8888
            )
            Canvas(flat).apply {
                drawColor(Color.WHITE)
                drawBitmap(bitmap, 0f, 0f, null)
            }
            bitmap = flat
        }
        val out = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.JPEG, quality, out)
        return out.toByteArray()
    }

    /** Decode a picked photo down-sampled straight from its stream
     *  (the full camera file is never loaded into memory) and return
     *  a review-quality JPEG. Null when this phone cannot decode the
     *  format (for example HEIC on an old phone) - the caller then
     *  falls back to the original file. */
    private fun compressPickedImage(uri: Uri, maxDim: Int): ByteArray? {
        return try {
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            contentResolver.openInputStream(uri)?.use {
                BitmapFactory.decodeStream(it, null, bounds)
            }
            if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
            var sample = 1
            while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxDim) {
                sample *= 2
            }
            val options = BitmapFactory.Options().apply { inSampleSize = sample }
            val decoded = contentResolver.openInputStream(uri)?.use {
                BitmapFactory.decodeStream(it, null, options)
            } ?: return null
            val degrees = contentResolver.openInputStream(uri)?.use {
                exifDegrees(it)
            } ?: 0f
            jpegBytes(decoded, degrees, maxDim, 82)
        } catch (e: Throwable) {
            null
        }
    }

    /** Read one picked file and name the outcome: picked / too_large
     *  / error. Photos are compressed before the size cap is applied. */
    private fun readPickedFile(uri: Uri): Map<String, Any?> {
        var name = uri.lastPathSegment ?: "file"
        var size: Long? = null
        try {
            contentResolver.query(uri, null, null, null, null)?.use { c ->
                if (c.moveToFirst()) {
                    val nameIdx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (nameIdx >= 0) name = c.getString(nameIdx) ?: name
                    val sizeIdx = c.getColumnIndex(OpenableColumns.SIZE)
                    if (sizeIdx >= 0 && !c.isNull(sizeIdx)) size = c.getLong(sizeIdx)
                }
            }
        } catch (e: Exception) {
            // Name/size are best effort; the bytes below decide.
        }
        val mime = contentResolver.getType(uri) ?: "application/octet-stream"
        val ext = name.substringAfterLast('.', "").lowercase()
        val isImage = mime.startsWith("image/") ||
            ext in setOf("jpg", "jpeg", "png", "webp", "heic", "heif")
        if (pickCompressImages && isImage &&
            (size == null || size!! > 2L * 1024 * 1024)
        ) {
            val compressed = compressPickedImage(uri, pickImageMaxDimension)
            if (compressed != null && compressed.isNotEmpty() &&
                (size == null || compressed.size < size!!)
            ) {
                val base = name.substringBeforeLast('.').ifEmpty { "photo" }
                return mapOf(
                    "outcome" to "picked",
                    "name" to "$base.jpg",
                    "mimeType" to "image/jpeg",
                    "bytes" to compressed,
                    "imageCompressed" to true
                )
            }
            // Undecodable here: the original file is tried below.
        }
        if (size != null && size!! > pickMaxBytes) {
            return mapOf("outcome" to "too_large", "sizeBytes" to size)
        }
        val bytes: ByteArray?
        try {
            var overCap = false
            bytes = contentResolver.openInputStream(uri)?.use { input ->
                val buf = ByteArrayOutputStream()
                val chunk = ByteArray(64 * 1024)
                var total = 0L
                while (true) {
                    val n = input.read(chunk)
                    if (n < 0) break
                    total += n
                    if (total > pickMaxBytes) {
                        overCap = true
                        return@use null
                    }
                    buf.write(chunk, 0, n)
                }
                buf.toByteArray()
            }
            if (overCap) {
                return mapOf("outcome" to "too_large", "sizeBytes" to size)
            }
        } catch (e: Exception) {
            return mapOf("outcome" to "error")
        }
        if (bytes == null || bytes.isEmpty()) return mapOf("outcome" to "error")
        return mapOf(
            "outcome" to "picked",
            "name" to name,
            "mimeType" to mime,
            "bytes" to bytes,
            "imageCompressed" to false
        )
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "hamna/permissions")
            .setMethodCallHandler { call, result ->
                val prefs = getSharedPreferences("hamna", Context.MODE_PRIVATE)
                when (call.method) {
                    "check" -> result.success(
                        statusFor(
                            listOf(
                                "camera", "microphone", "notifications",
                                "location", "photos", "files"
                            )
                        )
                    )
                    "request" -> {
                        val keys = call.argument<List<String>>("keys") ?: emptyList()
                        val toRequest = keys.flatMap { permissionsFor(it) }
                            .distinct()
                            .filter {
                                ContextCompat.checkSelfPermission(this, it) !=
                                    PackageManager.PERMISSION_GRANTED
                            }
                        if (toRequest.isEmpty()) {
                            result.success(statusFor(keys))
                        } else {
                            pendingResult = result
                            pendingKeys = keys
                            ActivityCompat.requestPermissions(
                                this, toRequest.toTypedArray(), 1001
                            )
                        }
                    }
                    "firstLaunchDone" ->
                        result.success(prefs.getBoolean("permissions_done", false))
                    "setFirstLaunchDone" -> {
                        prefs.edit().putBoolean("permissions_done", true).apply()
                        result.success(true)
                    }
                    else -> result.notImplemented()
                }
            }
        // Persistent storage path (app documents directory).
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "hamna/storage")
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "documentsPath" -> result.success(filesDir.absolutePath)
                    else -> result.notImplemented()
                }
            }
        // Camera-photo compression for slow mobile data: resize to a
        // review-quality JPEG, EXIF rotation applied. Any failure
        // returns null and Dart uploads the original bytes.
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "hamna/images")
            .setMethodCallHandler { call, result ->
                if (call.method != "compressJpeg") {
                    result.notImplemented()
                    return@setMethodCallHandler
                }
                try {
                    val bytes = call.argument<ByteArray>("bytes")
                    val maxDim = call.argument<Int>("maxDimension") ?: 1280
                    val quality = call.argument<Int>("quality") ?: 80
                    val centerSquare = call.argument<Boolean>("centerSquare") ?: false
                    if (bytes == null) {
                        result.success(null)
                        return@setMethodCallHandler
                    }
                    val decoded = BitmapFactory.decodeByteArray(bytes, 0, bytes.size)
                    if (decoded == null) {
                        result.success(null)
                        return@setMethodCallHandler
                    }
                    result.success(
                        jpegBytes(
                            decoded,
                            exifDegrees(ByteArrayInputStream(bytes)),
                            maxDim,
                            quality,
                            centerSquare
                        )
                    )
                } catch (e: Exception) {
                    result.success(null)
                }
            }
        // Real system document picker.
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "hamna/files")
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "pickFile" -> {
                        pickResult = result
                        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "*/*"
                        }
                        startActivityForResult(intent, 2001)
                    }
                    "pickFileWithBytes" -> {
                        pickResult = result
                        pickMaxBytes = (call.argument<Number>("maxBytes"))
                            ?.toLong() ?: (30L * 1024 * 1024)
                        pickCompressImages =
                            call.argument<Boolean>("compressImages") ?: false
                        pickImageMaxDimension =
                            call.argument<Int>("imageMaxDimension") ?: 1600
                        val mimeTypes = call.argument<List<String>>("mimeTypes")
                            ?: emptyList()
                        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            // A profile photo picker shows pictures only,
                            // so a video cannot be chosen for it again.
                            type = if (mimeTypes.size == 1) mimeTypes[0] else "*/*"
                            if (mimeTypes.isNotEmpty()) {
                                putExtra(
                                    Intent.EXTRA_MIME_TYPES,
                                    mimeTypes.toTypedArray()
                                )
                            }
                        }
                        try {
                            startActivityForResult(intent, 2002)
                        } catch (e: Exception) {
                            pickResult = null
                            result.success(mapOf("outcome" to "error"))
                        }
                    }
                    else -> result.notImplemented()
                }
            }
        // External links (Google OAuth browser, tap-to-call) + deep links.
        initialLink = intent?.data?.toString()
        linksChannel = MethodChannel(
            flutterEngine.dartExecutor.binaryMessenger, "hamna/links"
        )
        linksChannel?.setMethodCallHandler { call, result ->
            when (call.method) {
                "initialLink" -> result.success(initialLink)
                "openUrl" -> {
                    val url = call.argument<String>("url")
                    try {
                        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                        result.success(true)
                    } catch (e: Exception) {
                        result.success(false)
                    }
                }
                "dial" -> {
                    val number = call.argument<String>("number") ?: ""
                    try {
                        startActivity(
                            Intent(
                                Intent.ACTION_DIAL,
                                Uri.parse("tel:$number")
                            )
                        )
                        result.success(true)
                    } catch (e: Exception) {
                        result.success(false)
                    }
                }
                else -> result.notImplemented()
            }
        }
        // Incoming-call ringing + local class reminders (HamnaAlerts).
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "hamna/alerts")
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "startRinging" -> { HamnaAlerts.startRinging(this); result.success(true) }
                    "stopRinging" -> { HamnaAlerts.stopRinging(this); result.success(true) }
                    "syncClassAlerts" -> {
                        @Suppress("UNCHECKED_CAST")
                        val alerts = call.argument<List<Map<String, Any?>>>("alerts")
                            ?: emptyList()
                        result.success(HamnaAlerts.syncClassAlerts(this, alerts))
                    }
                    "showMissedCall" -> {
                        HamnaAlerts.showMissedCall(
                            this,
                            (call.argument<Number>("id"))?.toInt() ?: 1,
                            call.argument<String>("title") ?: "Missed call",
                            call.argument<String>("body") ?: ""
                        ); result.success(true)
                    }
                    "openExactAlarmSettings" -> {
                        HamnaAlerts.openExactAlarmSettings(this); result.success(true)
                    }
                    else -> result.notImplemented()
                }
            }
        // MediaProjection foreground service for in-call screen sharing.
        // Dart asks Android for fresh capture consent first; this start
        // call does not return until the service has actually called
        // startForeground, so getDisplayMedia cannot race it.
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "hamna/screen_share")
            .setMethodCallHandler { call, result ->
                val service = Intent(this, ScreenShareService::class.java)
                when (call.method) {
                    "start" -> {
                        if (ScreenShareService.isForeground) {
                            result.success(true)
                        } else {
                            try {
                                ContextCompat.startForegroundService(this, service)
                                Thread {
                                    val deadline = System.currentTimeMillis() + 3000
                                    while (!ScreenShareService.isForeground &&
                                        System.currentTimeMillis() < deadline
                                    ) {
                                        try { Thread.sleep(25) } catch (_: InterruptedException) {}
                                    }
                                    val ready = ScreenShareService.isForeground
                                    if (!ready) stopService(service)
                                    runOnUiThread {
                                        if (ready) result.success(true)
                                        else result.error(
                                            "screen_share_service",
                                            "MediaProjection foreground service did not start",
                                            null
                                        )
                                    }
                                }.start()
                            } catch (e: Exception) {
                                result.error("screen_share_service", e.message, null)
                            }
                        }
                    }
                    "stop" -> {
                        stopService(service)
                        result.success(true)
                    }
                    else -> result.notImplemented()
                }
            }
        // One mixed call recording (CallRecordingMixer): both voices
        // decoded, aligned by millisecond offset and mixed into one
        // AAC file after the call, with the remote camera copied into
        // the same MP4 when that validates. Runs on its own thread --
        // a long class takes real codec time. Any failure is an error
        // result and Dart uploads the original separate parts.
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "hamna/recording_mix")
            .setMethodCallHandler { call, result ->
                if (call.method != "mixCallRecording") {
                    result.notImplemented()
                    return@setMethodCallHandler
                }
                @Suppress("UNCHECKED_CAST")
                fun segments(key: String): List<CallRecordingMixer.Segment> =
                    (call.argument<List<Map<String, Any?>>>(key) ?: emptyList())
                        .map {
                            CallRecordingMixer.Segment(
                                it["path"] as? String ?: "",
                                (it["offsetMs"] as? Number)?.toLong() ?: 0L
                            )
                        }
                val local = segments("local")
                val remote = segments("remote")
                val audioOutput = call.argument<String>("audioOutputPath") ?: ""
                val videoOutput = call.argument<String>("videoOutputPath") ?: ""
                val remoteVideo = call.argument<String>("remoteVideoPath")
                val remoteVideoOffsetMs =
                    (call.argument<Number>("remoteVideoOffsetMs"))?.toLong() ?: 0L
                Thread {
                    try {
                        val durationMs = CallRecordingMixer.mixAudio(
                            local, remote, audioOutput
                        )
                        var path = audioOutput
                        var kind = "mixed_audio"
                        if (!remoteVideo.isNullOrEmpty() && videoOutput.isNotEmpty()) {
                            try {
                                CallRecordingMixer.muxMixedVideo(
                                    audioOutput, remoteVideo,
                                    remoteVideoOffsetMs, videoOutput
                                )
                                path = videoOutput
                                kind = "mixed_video"
                                java.io.File(audioOutput).delete()
                            } catch (_: Exception) {
                                // Keep the mixed audio; Dart also uploads
                                // the raw remote video part.
                            }
                        }
                        runOnUiThread {
                            result.success(
                                mapOf(
                                    "path" to path,
                                    "kind" to kind,
                                    "durationMs" to durationMs
                                )
                            )
                        }
                    } catch (e: Exception) {
                        runOnUiThread {
                            result.error("recording_mix", e.message, null)
                        }
                    }
                }.start()
            }
        // Device GPS + voice recording.
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "hamna/device")
            .setMethodCallHandler { call, result ->
                when (call.method) {
                    "location" -> {
                        val granted = ContextCompat.checkSelfPermission(
                            this, Manifest.permission.ACCESS_FINE_LOCATION
                        ) == PackageManager.PERMISSION_GRANTED ||
                            ContextCompat.checkSelfPermission(
                                this, Manifest.permission.ACCESS_COARSE_LOCATION
                            ) == PackageManager.PERMISSION_GRANTED
                        if (!granted) {
                            result.success(null)
                        } else {
                            val lm = getSystemService(Context.LOCATION_SERVICE)
                                as LocationManager
                            val loc = lm.getLastKnownLocation(
                                LocationManager.GPS_PROVIDER
                            ) ?: lm.getLastKnownLocation(
                                LocationManager.NETWORK_PROVIDER
                            )
                            if (loc == null) result.success(null)
                            else result.success(
                                mapOf("lat" to loc.latitude, "lng" to loc.longitude)
                            )
                        }
                    }
                    "startVoice" -> {
                        val granted = ContextCompat.checkSelfPermission(
                            this, Manifest.permission.RECORD_AUDIO
                        ) == PackageManager.PERMISSION_GRANTED
                        if (!granted) {
                            result.success(false)
                        } else {
                            try {
                                val file = java.io.File(
                                    cacheDir,
                                    "voice_${System.currentTimeMillis()}.m4a"
                                )
                                recordPath = file.absolutePath
                                recorder = if (Build.VERSION.SDK_INT >= 31) {
                                    MediaRecorder(this)
                                } else {
                                    @Suppress("DEPRECATION") MediaRecorder()
                                }.apply {
                                    setAudioSource(MediaRecorder.AudioSource.MIC)
                                    setOutputFormat(MediaRecorder.OutputFormat.MPEG_4)
                                    setAudioEncoder(MediaRecorder.AudioEncoder.AAC)
                                    setOutputFile(recordPath)
                                    prepare()
                                    start()
                                }
                                recordStart = System.currentTimeMillis()
                                result.success(true)
                            } catch (e: Exception) {
                                result.success(false)
                            }
                        }
                    }
                    "stopVoice" -> {
                        try {
                            recorder?.stop()
                            recorder?.release()
                            recorder = null
                            val seconds =
                                ((System.currentTimeMillis() - recordStart) / 1000)
                                    .toInt().coerceAtLeast(1)
                            val bytes = recordPath?.let { java.io.File(it).readBytes() }
                            if (bytes == null || bytes.isEmpty()) {
                                result.success(null)
                            } else {
                                result.success(
                                    mapOf(
                                        "path" to (recordPath ?: ""),
                                        "seconds" to seconds,
                                        "bytes" to bytes
                                    )
                                )
                            }
                        } catch (e: Exception) {
                            recorder = null
                            result.success(null)
                        }
                    }
                    "cancelVoice" -> {
                        try { recorder?.stop() } catch (_: Exception) {}
                        recorder?.release(); recorder = null
                        recordPath?.let { java.io.File(it).delete() }
                        result.success(true)
                    }
                    "playVoice" -> {
                        try {
                            val bytes = call.argument<ByteArray>("bytes")
                            if (bytes == null || bytes.isEmpty()) {
                                result.success(false)
                            } else {
                                player?.stop(); player?.release()
                                val file = java.io.File(cacheDir, "voice_playback.m4a")
                                file.writeBytes(bytes)
                                player = MediaPlayer().apply {
                                    setDataSource(file.absolutePath)
                                    setOnCompletionListener { it.release(); player = null }
                                    prepare(); start()
                                }
                                result.success(true)
                            }
                        } catch (e: Exception) {
                            result.success(false)
                        }
                    }
                    "stopVoicePlayback" -> {
                        try { player?.stop() } catch (_: Exception) {}
                        player?.release(); player = null
                        result.success(true)
                    }
                    else -> result.notImplemented()
                }
            }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == 2001) {
            val uri: Uri? = if (resultCode == Activity.RESULT_OK) data?.data else null
            if (uri == null) {
                pickResult?.success(null)
            } else {
                var name = uri.lastPathSegment ?: "file"
                contentResolver.query(uri, null, null, null, null)?.use { c ->
                    val idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (idx >= 0 && c.moveToFirst()) name = c.getString(idx) ?: name
                }
                pickResult?.success(name)
            }
            pickResult = null
        }
        if (requestCode == 2002) {
            val result = pickResult
            pickResult = null
            val uri: Uri? = if (resultCode == Activity.RESULT_OK) data?.data else null
            when {
                resultCode != Activity.RESULT_OK ->
                    result?.success(mapOf("outcome" to "cancelled"))
                uri == null -> result?.success(mapOf("outcome" to "error"))
                else -> Thread {
                    // Reading / compressing a big gallery photo must not
                    // block the UI thread.
                    val out = try {
                        readPickedFile(uri)
                    } catch (e: Throwable) {
                        mapOf<String, Any?>("outcome" to "error")
                    }
                    runOnUiThread { result?.success(out) }
                }.start()
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val link = intent.data?.toString()
        if (link != null) {
            initialLink = link
            linksChannel?.invokeMethod("onDeepLink", link)
        }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == 1001) {
            pendingResult?.success(statusFor(pendingKeys))
            pendingResult = null
            pendingKeys = emptyList()
        }
    }
}
