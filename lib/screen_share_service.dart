// Android screen-sharing support for in-app calls.
//
// flutter_webrtc owns the MediaProjection consent dialog and capture
// track, but it does not declare or run the foreground service Android
// requires for MediaProjection. The call screen therefore uses this
// order on Android:
//   1. Helper.requestCapturePermission() (fresh system consent);
//   2. ScreenShareService.start() (mediaProjection foreground service);
//   3. getDisplayMedia() (flutter_webrtc creates the projection).
// Stopping the share always stops this service too.
import 'dart:io';

import 'package:flutter/services.dart';

class ScreenShareService {
  static const _channel = MethodChannel('hamna/screen_share');

  /// Starts and waits for the Android media-projection foreground
  /// service. A no-op on other platforms.
  static Future<void> start() async {
    if (!Platform.isAndroid) return;
    final ok = await _channel.invokeMethod<bool>('start');
    if (ok != true) {
      throw StateError('Android screen-sharing service did not start.');
    }
  }

  /// Best-effort stop: cleanup must continue even if the platform side
  /// has already gone away (for example while the call is closing).
  static Future<void> stop() async {
    if (!Platform.isAndroid) return;
    try {
      await _channel.invokeMethod<bool>('stop');
    } catch (_) {}
  }
}

/// Plain, honest wording for the failures a teacher/student can hit.
/// Kept as a pure function so permission denial is testable without a
/// phone or a WebRTC peer connection.
String screenShareErrorMessage(Object error) {
  final text = '$error'.toLowerCase();
  if (text.contains("didn't give permission") ||
      text.contains('did not give permission') ||
      text.contains('permission denied') ||
      text.contains('user revoked permission') ||
      text.contains('notallowed')) {
    return 'Screen sharing permission was not allowed. Tap Share Screen '
        'again and choose Start now in the Android permission box.';
  }
  if (text.contains('foreground') || text.contains('mediaprojection')) {
    return 'Android could not start screen sharing on this phone. '
        'Your call is still connected.';
  }
  if (text.contains('not connected') || text.contains('no video sender')) {
    return 'Please wait until the call is connected, then tap Share '
        'Screen again.';
  }
  return 'Screen sharing could not start. Your call is still connected.';
}
