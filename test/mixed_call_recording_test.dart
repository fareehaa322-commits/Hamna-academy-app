import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/call_recording_mixer.dart';

void main() {
  RecordingVoiceSegment seg(String kind, int offsetMs) => RecordingVoiceSegment(
    kind: kind,
    path: '/tmp/$kind.mp4',
    offsetMs: offsetMs,
  );

  test('mixed recording needs both voices, mute segments included', () {
    expect(canMixVoiceSegments([seg('remote_voice', 0)]), isFalse);
    expect(canMixVoiceSegments([seg('local_voice', 0)]), isFalse);
    expect(canMixVoiceSegments(const []), isFalse);
    // Microphone segmented around two mutes + the other person.
    expect(
      canMixVoiceSegments([
        seg('remote_voice', 40),
        seg('local_voice', 180),
        seg('local_voice', 125400),
        seg('local_voice', 400900),
      ]),
      isTrue,
    );
  });

  test('what still uploads beside a mixed recording', () {
    const parts = [
      'local_voice',
      'remote_voice',
      'remote_video',
      'local_screen',
      'remote_screen',
    ];
    String kindOf(String part) => part;
    // No mixed file: every part, exactly the old behaviour.
    expect(supplementaryRecordingParts(parts, kindOf, null), parts);
    // Mixed audio: voices are inside it; pictures remain.
    expect(
      supplementaryRecordingParts(
        parts,
        kindOf,
        const MixedCallRecording(
          path: '/tmp/m.mp4',
          kind: 'mixed_audio',
          durationMs: 60000,
        ),
      ),
      ['remote_video', 'local_screen', 'remote_screen'],
    );
    // Mixed video already contains the remote camera.
    expect(
      supplementaryRecordingParts(
        parts,
        kindOf,
        const MixedCallRecording(
          path: '/tmp/m.mp4',
          kind: 'mixed_video',
          durationMs: 60000,
        ),
      ),
      ['local_screen', 'remote_screen'],
    );
    expect(
      const MixedCallRecording(
        path: 'x',
        kind: 'mixed_audio',
        durationMs: 90500,
      ).durationSeconds,
      91,
    );
  });

  test('call screen mixes first and falls back to parts', () {
    final call = File('lib/screens/voice_call_screen.dart').readAsStringSync();
    expect(call, contains('CallRecordingMixerService.mix('));
    // Millisecond alignment, not the old whole seconds.
    expect(call, contains('inMilliseconds'));
    expect(call, contains('startedOffsetMs: part.offsetMs'));
    // Fallback parts and the existing synchronized-part upload remain.
    expect(call, contains('supplementaryRecordingParts('));
    expect(call, contains('startedOffsetSeconds: part.offsetSeconds'));
    expect(call, contains('RecorderAudioChannel.INPUT'));
    expect(call, contains('RecorderAudioChannel.OUTPUT'));
    expect(call, isNot(contains('Google Drive')));

    final mixer = File(
      'android/app/src/main/kotlin/com/hamna/hamna_quran_academy/'
      'CallRecordingMixer.kt',
    ).readAsStringSync();
    expect(mixer, contains('MediaExtractor'));
    expect(mixer, contains('MediaCodec'));
    expect(mixer, contains('MediaMuxer'));
    // No discontinued ffmpeg-kit dependency.
    expect(mixer.toLowerCase(), isNot(contains('ffmpeg-kit')));
    final pubspec = File('pubspec.yaml').readAsStringSync();
    expect(pubspec.toLowerCase(), isNot(contains('ffmpeg')));
  });

  test('app uploads the mixed recording to its own private folder', () {
    final state = File('lib/app_state.dart').readAsStringSync();
    expect(state, contains("uploadObject('class-recordings'"));
    expect(state, contains(r'$uid/recording_'));
    expect(state, contains("rpc('save_class_recording'"));
    expect(state, contains("'p_recording_kind': recordingKind"));
    expect(state, contains("'p_started_offset_ms': startedOffsetMs"));
  });

  // The backend migrations live beside the app in the academy workspace,
  // not in the app repository that CI checks out on its own. Assert the
  // SQL invariants whenever the migration is there; in an isolated app
  // checkout this is an honest skip, not a pass and not a missing file.
  final migration = File(
    '../supabase/migrations/20261212006320_call_recording_mixed.sql',
  );
  test(
    'backend keeps one mixed file per call',
    () {
      final sql = migration.readAsStringSync();
      expect(sql, contains("'mixed_audio','mixed_video'"));
      expect(sql, contains('class_recordings_one_mixed_idx'));
      expect(sql, contains("'duplicate',true"));
      expect(sql, contains('started_offset_ms'));
      // Privacy unchanged: management-only listing, own folder upload.
      expect(sql, contains('public.is_management()'));
      expect(sql, contains('Recording must be in your own folder'));
    },
    skip: migration.existsSync()
        ? false
        : 'backend migration is not part of the app repository',
  );
}
