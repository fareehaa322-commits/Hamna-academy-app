// First-launch permissions via Android platform channel (no plugin dep).
// Real runtime requests on Android; on other platforms / in tests the
// channel is absent and status is reported as unknown — never faked.
import 'package:flutter/services.dart';

class AppPermission {
  final String key;
  final String title;
  final String reason;
  const AppPermission(this.key, this.title, this.reason);
}

const List<AppPermission> kAppPermissions = [
  AppPermission('camera', 'Camera',
      'For live classes, profile picture and identity document photos.'),
  AppPermission('microphone', 'Microphone',
      'For speaking in live classes and voice messages.'),
  AppPermission('notifications', 'Notifications',
      'For class reminders, trial bookings, payments and messages.'),
  AppPermission('location', 'Location',
      'Only when you choose to share live location in chat.'),
  AppPermission('photos', 'Pictures / Gallery',
      'For profile pictures, identity documents and chat pictures.'),
  AppPermission('files', 'Files',
      'For CVs, documents and file sharing in chat.'),
];

class PermissionsService {
  static const _channel = MethodChannel('hamna/permissions');

  /// Current granted status per permission key. Missing channel (tests /
  /// non-Android) returns an empty map = unknown, not granted.
  static Future<Map<String, bool>> check() async {
    try {
      final result =
          await _channel.invokeMapMethod<String, bool>('check');
      return result ?? {};
    } on MissingPluginException {
      return {};
    } on PlatformException {
      return {};
    }
  }

  /// Requests the given permissions from Android. Returns granted map
  /// after the system dialog (empty when unavailable).
  static Future<Map<String, bool>> request(List<String> keys) async {
    try {
      final result = await _channel
          .invokeMapMethod<String, bool>('request', {'keys': keys});
      return result ?? {};
    } on MissingPluginException {
      return {};
    } on PlatformException {
      return {};
    }
  }

  static Future<bool> firstLaunchDone() async {
    try {
      return await _channel.invokeMethod<bool>('firstLaunchDone') ?? false;
    } on MissingPluginException {
      return true; // tests/desktop: don't block on a missing channel
    } on PlatformException {
      return true;
    }
  }

  static Future<void> setFirstLaunchDone() async {
    try {
      await _channel.invokeMethod('setFirstLaunchDone');
    } on MissingPluginException {
      // ignore
    } on PlatformException {
      // ignore
    }
  }
}
