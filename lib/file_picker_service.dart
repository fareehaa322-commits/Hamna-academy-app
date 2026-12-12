// Real Android document picker via platform channel (no plugin needed).
import 'package:flutter/services.dart';

/// A picked file with its real bytes, ready to upload.
class PickedFile {
  final String name;
  final String mimeType;
  final Uint8List bytes;

  /// True when the phone already resized/re-encoded this image to a
  /// review-quality JPEG while picking it, so Dart must not compress
  /// it a second time.
  final bool imageCompressed;
  const PickedFile({
    required this.name,
    required this.mimeType,
    required this.bytes,
    this.imageCompressed = false,
  });
}

/// Why a pick ended the way it did. These used to all collapse into
/// one null, shown as "No file selected (or file too large)." — a
/// teacher who had just chosen a normal gallery photo could not tell
/// a cancel from an oversize file from a picker failure
/// (2026-12-12).
enum FilePickOutcome { picked, cancelled, tooLarge, error }

class FilePickResult {
  final FilePickOutcome outcome;
  final PickedFile? file;

  /// Real size of the chosen file when the phone reported one (only
  /// meaningful for [FilePickOutcome.tooLarge]).
  final int? sizeBytes;
  const FilePickResult(this.outcome, {this.file, this.sizeBytes});
  const FilePickResult.cancelled() : this(FilePickOutcome.cancelled);
  const FilePickResult.error() : this(FilePickOutcome.error);
}

class FilePickerService {
  static const _channel = MethodChannel('hamna/files');

  /// Opens the system document picker. Returns the picked file name/URI,
  /// or null when cancelled/unavailable. Never invents a file.
  static Future<String?> pickFile() async {
    try {
      return await _channel.invokeMethod<String>('pickFile');
    } on MissingPluginException {
      return null;
    } on PlatformException {
      return null;
    }
  }

  /// Opens the picker and reports exactly what happened: a file, a
  /// cancel, an oversize file, or a picker/read failure.
  ///
  /// [maxBytes] caps what is read off the phone (default 30 MB).
  /// With [compressImages], a large photo is resized/re-encoded to a
  /// review-quality JPEG ON THE PHONE, from the image stream, BEFORE
  /// that cap is applied — so a normal high-resolution gallery photo
  /// (JPEG/PNG/WebP, and HEIC/HEIF where the phone can decode it) is
  /// never rejected for size just because the camera saved it big.
  /// [mimeTypes] narrows the system picker (e.g. ['image/*'] for a
  /// profile photo, so a video cannot be chosen again).
  static Future<FilePickResult> pickFileDetailed({
    int? maxBytes,
    bool compressImages = false,
    int imageMaxDimension = 1600,
    List<String>? mimeTypes,
  }) async {
    try {
      final r = await _channel
          .invokeMapMethod<String, Object?>('pickFileWithBytes', {
            'maxBytes': ?maxBytes,
            'compressImages': compressImages,
            'imageMaxDimension': imageMaxDimension,
            'mimeTypes': ?mimeTypes,
          });
      // A platform build without the detailed result (or no picker
      // at all) is an error, never a pretend cancel.
      if (r == null) return const FilePickResult.error();
      switch (r['outcome']) {
        case 'cancelled':
          return const FilePickResult.cancelled();
        case 'too_large':
          return FilePickResult(
            FilePickOutcome.tooLarge,
            sizeBytes: (r['sizeBytes'] as num?)?.toInt(),
          );
        case 'picked':
          final bytes = r['bytes'];
          if (bytes is! Uint8List || bytes.isEmpty) {
            return const FilePickResult.error();
          }
          return FilePickResult(
            FilePickOutcome.picked,
            file: PickedFile(
              name: (r['name'] as String?) ?? 'file',
              mimeType:
                  (r['mimeType'] as String?) ?? 'application/octet-stream',
              bytes: bytes,
              imageCompressed: r['imageCompressed'] == true,
            ),
          );
        default:
          return const FilePickResult.error();
      }
    } on MissingPluginException {
      return const FilePickResult.error();
    } on PlatformException {
      return const FilePickResult.error();
    }
  }

  /// Opens the picker and returns the file's name, MIME type and real
  /// bytes (for upload), or null when cancelled/unavailable/too large.
  /// Callers that must explain WHY nothing came back use
  /// [pickFileDetailed] instead.
  static Future<PickedFile?> pickFileWithBytes() async =>
      (await pickFileDetailed()).file;
}

class DeviceService {
  static const _channel = MethodChannel('hamna/device');

  /// Last known location {lat,lng} or null. Requires location permission.
  static Future<Map<String, double>?> currentLocation() async {
    try {
      final r = await _channel.invokeMapMethod<String, double>('location');
      return r;
    } on MissingPluginException {
      return null;
    } on PlatformException {
      return null;
    }
  }

  static Future<bool> startVoiceRecording() async {
    try {
      return await _channel.invokeMethod<bool>('startVoice') ?? false;
    } on MissingPluginException {
      return false;
    } on PlatformException {
      return false;
    }
  }

  /// Stops recording; returns {path, seconds, bytes} or null.
  static Future<Map<String, Object?>?> stopVoiceRecording() async {
    try {
      return await _channel.invokeMapMethod<String, Object?>('stopVoice');
    } on MissingPluginException {
      return null;
    } on PlatformException {
      return null;
    }
  }

  static Future<bool> cancelVoiceRecording() async {
    try {
      return await _channel.invokeMethod<bool>('cancelVoice') ?? false;
    } on MissingPluginException {
      return false;
    } on PlatformException {
      return false;
    }
  }

  static Future<bool> playVoiceBytes(Uint8List bytes) async {
    try {
      return await _channel.invokeMethod<bool>('playVoice', {'bytes': bytes}) ??
          false;
    } on MissingPluginException {
      return false;
    } on PlatformException {
      return false;
    }
  }

  static Future<bool> stopVoicePlayback() async {
    try {
      return await _channel.invokeMethod<bool>('stopVoicePlayback') ?? false;
    } on MissingPluginException {
      return false;
    } on PlatformException {
      return false;
    }
  }
}
