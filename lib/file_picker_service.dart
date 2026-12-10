// Real Android document picker via platform channel (no plugin needed).
import 'package:flutter/services.dart';

/// A picked file with its real bytes, ready to upload.
class PickedFile {
  final String name;
  final String mimeType;
  final Uint8List bytes;
  const PickedFile(
      {required this.name, required this.mimeType, required this.bytes});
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

  /// Opens the picker and returns the file's name, MIME type and real
  /// bytes (for upload), or null when cancelled/unavailable/too large.
  static Future<PickedFile?> pickFileWithBytes() async {
    try {
      final r = await _channel.invokeMapMethod<String, Object?>(
          'pickFileWithBytes');
      if (r == null) return null;
      final bytes = r['bytes'];
      if (bytes is! Uint8List || bytes.isEmpty) return null;
      return PickedFile(
        name: (r['name'] as String?) ?? 'file',
        mimeType: (r['mimeType'] as String?) ?? 'application/octet-stream',
        bytes: bytes,
      );
    } on MissingPluginException {
      return null;
    } on PlatformException {
      return null;
    }
  }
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
