// In-call controls + screen sharing setup (2026-12-12 bug: the
// screen-share option did not appear at all). These tests prove the
// labelled controls fit a narrow phone and the Android setup exists;
// they do NOT prove a real two-phone MediaProjection call.
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/localization.dart';
import 'package:hamna_quran_academy/screen_share_service.dart';
import 'package:hamna_quran_academy/widgets/call_controls.dart';

void main() {
  setUp(() => appLanguage.value = 'English');

  Future<void> pumpControls(
    WidgetTester tester, {
    required bool video,
    bool sharing = false,
    VoidCallback? onShare,
    VoidCallback? onAdd,
  }) async {
    tester.view.physicalSize = const Size(320, 700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          backgroundColor: const Color(0xFF0A4D33),
          body: Column(
            children: [
              const Expanded(child: SizedBox()),
              CallControls(
                video: video,
                muted: false,
                cameraOn: true,
                sharingScreen: sharing,
                screenShareBusy: false,
                boardOpen: false,
                speakerOn: true,
                onShareScreen: onShare ?? () {},
                onToggleMute: () {},
                onToggleCamera: () {},
                onSwitchCamera: () {},
                onToggleWhiteboard: () {},
                onShareFile: () {},
                onAddPerson: onAdd ?? () {},
                onToggleSpeaker: () {},
                onReport: () {},
                onEndCall: () {},
              ),
              const SizedBox(height: 20),
            ],
          ),
        ),
      ),
    );
    await tester.pump();
  }

  testWidgets('voice call: Share Screen first, then Mute, nothing clipped', (
    tester,
  ) async {
    var shares = 0;
    var adds = 0;
    await pumpControls(
      tester,
      video: false,
      onShare: () => shares++,
      onAdd: () => adds++,
    );

    expect(tester.takeException(), isNull);
    for (final label in [
      'Share Screen',
      'Mute',
      'Whiteboard',
      'Add Person',
      'Share File',
      'Speaker',
      'Report',
      'End call',
    ]) {
      expect(find.text(label), findsOneWidget, reason: label);
    }
    expect(find.text('Camera Off'), findsNothing);
    expect(
      tester.getCenter(find.text('Share Screen')).dx,
      lessThan(tester.getCenter(find.text('Mute')).dx),
    );
    expect(
      tester.getCenter(find.text('Share Screen')).dy,
      tester.getCenter(find.text('Mute')).dy,
    );

    await tester.tap(
      find.descendant(
        of: find.byKey(const ValueKey('call-share-screen')),
        matching: find.byType(IconButton),
      ),
    );
    await tester.tap(
      find.descendant(
        of: find.byKey(const ValueKey('call-add-person')),
        matching: find.byType(IconButton),
      ),
    );
    expect(shares, 1);
    expect(adds, 1);
  });

  testWidgets('video call keeps camera controls and Stop Sharing', (
    tester,
  ) async {
    await pumpControls(tester, video: true, sharing: true);

    expect(tester.takeException(), isNull);
    for (final label in [
      'Stop Sharing',
      'Mute',
      'Camera Off',
      'Whiteboard',
      'Add Person',
      'Share File',
      'Switch Camera',
      'Speaker',
      'Report',
      'End call',
    ]) {
      expect(find.text(label), findsOneWidget, reason: label);
    }
  });

  test('permission denial and Android failure get plain messages', () {
    expect(
      screenShareErrorMessage(
        StateError("User didn't give permission to capture the screen."),
      ),
      contains('permission was not allowed'),
    );
    expect(
      screenShareErrorMessage(
        StateError('MediaProjection foreground service did not start'),
      ),
      contains('call is still connected'),
    );
  });

  test('Android declares the media-projection foreground service', () {
    final manifest = File(
      'android/app/src/main/AndroidManifest.xml',
    ).readAsStringSync();
    expect(manifest, contains('android.permission.FOREGROUND_SERVICE"'));
    expect(manifest, contains('FOREGROUND_SERVICE_MEDIA_PROJECTION'));
    expect(manifest, contains('.ScreenShareService'));
    expect(
      manifest,
      contains('android:foregroundServiceType="mediaProjection"'),
    );

    final service = File(
      'android/app/src/main/kotlin/com/hamna/hamna_quran_academy/'
      'ScreenShareService.kt',
    ).readAsStringSync();
    expect(service, contains('FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION'));
    expect(service, contains('startForeground('));
  });

  test('consent, foreground service, then capture; voice video line', () {
    final call = File('lib/screens/voice_call_screen.dart').readAsStringSync();
    final consent = call.indexOf('Helper.requestCapturePermission()');
    final service = call.indexOf('ScreenShareService.start()', consent);
    final capture = call.indexOf('getDisplayMedia(', service);
    expect(consent, greaterThanOrEqualTo(0));
    expect(service, greaterThan(consent));
    expect(capture, greaterThan(service));
    expect(call, contains('RTCRtpMediaType.RTCRtpMediaTypeVideo'));
    expect(call, contains("op': 'screen_share'"));
    expect(call, contains('RTCVideoViewObjectFitContain'));
    // The one-peer client must not fake a group invitation.
    expect(call, contains('no invitation will be sent'));
    expect(call, isNot(contains('invite_call_participant')));
  });

  test('recording keeps both voices plus video/screen parts', () {
    final call = File('lib/screens/voice_call_screen.dart').readAsStringSync();
    // flutter_webrtc Android: INPUT = this microphone, OUTPUT = the
    // other person's playout. One channel alone is one voice only.
    expect(call, contains('RecorderAudioChannel.INPUT'));
    expect(call, contains('RecorderAudioChannel.OUTPUT'));
    for (final kind in [
      'local_voice',
      'remote_voice',
      'remote_video',
      'local_screen',
      'remote_screen',
    ]) {
      expect(call, contains("'$kind'"), reason: kind);
    }
    expect(call, contains('startedOffsetSeconds: part.offsetSeconds'));
    // Raw INPUT samples ignore track mute, so mute segments the part.
    expect(call, contains('muted speech is not recorded'));
    // Indicator and auto-record remain; no Drive claim in the client.
    expect(call, contains("Text(tr('Recording'))"));
    expect(call, isNot(contains('Google Drive')));
  });
}
