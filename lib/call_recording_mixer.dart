// One mixed call recording: everybody's voice in ONE file.
//
// During the call flutter_webrtc can only record one audio channel
// per file (this microphone / the other person, the microphone
// segmented around mute). After hang-up the Android side
// (CallRecordingMixer.kt) decodes both sides, aligns them by their
// millisecond offsets, mixes the voices with soft clipping and
// encodes one AAC file -- and, for a video call, best-effort copies
// the remote camera track into that same MP4. Any failure returns
// null here and the caller uploads the original separate parts, so a
// recording is never lost because mixing failed.
import 'dart:io';

import 'package:flutter/services.dart';

class RecordingVoiceSegment {
  final String kind; // local_voice | remote_voice
  final String path;
  final int offsetMs;
  const RecordingVoiceSegment({
    required this.kind,
    required this.path,
    required this.offsetMs,
  });

  Map<String, Object?> toChannel() => {'path': path, 'offsetMs': offsetMs};
}

class MixedCallRecording {
  final String path;

  /// mixed_video when the camera track was copied in and validated,
  /// otherwise mixed_audio.
  final String kind;
  final int durationMs;
  const MixedCallRecording({
    required this.path,
    required this.kind,
    required this.durationMs,
  });

  int get durationSeconds => (durationMs / 1000).round();
}

/// Mixing is only honest when both voices are really there. One side
/// alone stays a separate part, never a "mixed" file with one voice.
bool canMixVoiceSegments(List<RecordingVoiceSegment> segments) =>
    segments.any((s) => s.kind == 'local_voice') &&
    segments.any((s) => s.kind == 'remote_voice');

/// Parts still to upload beside a mixed recording. The voice parts
/// are inside the mixed file, and a validated mixed_video already
/// contains the remote camera, so those are not uploaded again.
/// Screen segments are pictures the mixed file does not contain, so
/// they remain supplementary. With no mixed file, everything uploads
/// exactly as before.
List<T> supplementaryRecordingParts<T>(
  List<T> parts,
  String Function(T part) kindOf,
  MixedCallRecording? mixed,
) {
  if (mixed == null) return parts;
  return parts.where((part) {
    final kind = kindOf(part);
    if (kind == 'local_voice' || kind == 'remote_voice') return false;
    if (kind == 'remote_video' && mixed.kind == 'mixed_video') return false;
    return true;
  }).toList();
}

class CallRecordingMixerService {
  static const _channel = MethodChannel('hamna/recording_mix');

  /// Returns null on any failure (non-Android, unreadable segment,
  /// codec problem); the caller then falls back to the separate parts.
  static Future<MixedCallRecording?> mix({
    required List<RecordingVoiceSegment> segments,
    required String audioOutputPath,
    required String videoOutputPath,
    String? remoteVideoPath,
    int remoteVideoOffsetMs = 0,
  }) async {
    if (!Platform.isAndroid || !canMixVoiceSegments(segments)) return null;
    try {
      final res = await _channel
          .invokeMapMethod<String, dynamic>('mixCallRecording', {
            'local': segments
                .where((s) => s.kind == 'local_voice')
                .map((s) => s.toChannel())
                .toList(),
            'remote': segments
                .where((s) => s.kind == 'remote_voice')
                .map((s) => s.toChannel())
                .toList(),
            'audioOutputPath': audioOutputPath,
            'videoOutputPath': videoOutputPath,
            'remoteVideoPath': remoteVideoPath,
            'remoteVideoOffsetMs': remoteVideoOffsetMs,
          });
      if (res == null) return null;
      final path = '${res['path'] ?? ''}';
      final kind = '${res['kind'] ?? ''}';
      if (path.isEmpty || (kind != 'mixed_audio' && kind != 'mixed_video')) {
        return null;
      }
      final file = File(path);
      if (!await file.exists() || await file.length() == 0) return null;
      return MixedCallRecording(
        path: path,
        kind: kind,
        durationMs: (res['durationMs'] as num?)?.toInt() ?? 0,
      );
    } catch (_) {
      return null;
    }
  }
}
