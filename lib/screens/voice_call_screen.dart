// In-app voice call (teacher <-> student) over WebRTC.
// Signaling (offer/answer/ICE) goes through Supabase RPCs; audio is
// peer-to-peer. STUN only — some strict networks may need a TURN server.
import 'dart:async';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart';
import 'package:path_provider/path_provider.dart';

import '../app_state.dart';
import '../localization.dart';
import '../theme.dart';

class VoiceCallScreen extends StatefulWidget {
  final String otherName;
  final bool isCaller;
  final String? calleeBackendId; // caller only
  final String? conversationBackendId;
  final String? existingCallId; // callee only
  final bool video;
  const VoiceCallScreen({
    super.key,
    required this.otherName,
    required this.isCaller,
    this.calleeBackendId,
    this.conversationBackendId,
    this.existingCallId,
    this.video = false,
  });

  @override
  State<VoiceCallScreen> createState() => _VoiceCallScreenState();
}

class _VoiceCallScreenState extends State<VoiceCallScreen> {
  RTCPeerConnection? _pc;
  MediaStream? _local;
  String? _callId;
  String _status = 'Connecting…';
  bool _muted = false;
  bool _speaker = true;
  bool _ended = false;
  bool _remoteSet = false;
  final List<RTCIceCandidate> _pendingIce = [];
  int _lastSignal = 0;
  Timer? _poll;
  DateTime? _connectedAt;
  Timer? _tick;
  final _localRenderer = RTCVideoRenderer();
  final _remoteRenderer = RTCVideoRenderer();
  MediaStream? _remote;
  bool _cameraOn = true;
  MediaRecorder? _recorder;
  bool _recording = false;
  DateTime? _recordStartedAt;
  String? _recordPath;

  @override
  void initState() {
    super.initState();
    _localRenderer.initialize();
    _remoteRenderer.initialize();
    _start();
  }

  Future<void> _start() async {
    final state = AppState.instance;
    try {
      if (widget.isCaller) {
        final res = await state.startVoiceCall(
          widget.calleeBackendId!,
          widget.conversationBackendId,
          video: widget.video,
        );
        _callId = '${res['call_id']}';
        _setStatus('Calling…');
      } else {
        _callId = widget.existingCallId;
        await state.respondVoiceCall(_callId!, true);
        _setStatus('Connecting…');
      }
      _local = await navigator.mediaDevices.getUserMedia({
        'audio': true,
        'video': widget.video
            ? {'facingMode': 'user', 'width': 640, 'height': 480}
            : false,
      });
      _localRenderer.srcObject = _local;
      _pc = await createPeerConnection({
        'iceServers': [
          {'urls': 'stun:stun.l.google.com:19302'},
          {'urls': 'stun:stun1.l.google.com:19302'},
        ],
      });
      for (final track in _local!.getTracks()) {
        await _pc!.addTrack(track, _local!);
      }
      _pc!.onTrack = (event) {
        if (event.streams.isNotEmpty) {
          _remote = event.streams.first;
          _remoteRenderer.srcObject = _remote;
          if (mounted) setState(() {});
        }
      };
      _pc!.onIceCandidate = (c) {
        if (c.candidate == null || _callId == null) return;
        state
            .sendCallSignal(_callId!, 'ice', {
              'candidate': c.candidate,
              'sdpMid': c.sdpMid,
              'sdpMLineIndex': c.sdpMLineIndex,
            })
            .catchError((_) {});
      };
      _pc!.onConnectionState = (s) {
        if (s == RTCPeerConnectionState.RTCPeerConnectionStateConnected) {
          _connectedAt ??= DateTime.now();
          _tick ??= Timer.periodic(
            const Duration(seconds: 1),
            (_) => mounted ? setState(() {}) : null,
          );
          _setStatus('Connected');
        } else if (s ==
                RTCPeerConnectionState.RTCPeerConnectionStateDisconnected ||
            s == RTCPeerConnectionState.RTCPeerConnectionStateFailed) {
          _setStatus('Connection lost');
        }
      };
      if (widget.isCaller) {
        final offer = await _pc!.createOffer();
        await _pc!.setLocalDescription(offer);
        await state.sendCallSignal(_callId!, 'offer', {
          'sdp': offer.sdp,
          'type': offer.type,
        });
      }
      _poll = Timer.periodic(
        const Duration(milliseconds: 1200),
        (_) => _pollOnce(),
      );
    } catch (e) {
      _setStatus('Call failed: $e');
    }
  }

  Future<void> _pollOnce() async {
    if (_callId == null || _ended) return;
    final state = AppState.instance;
    try {
      final status = await state.voiceCallStatus(_callId!);
      if (status == 'declined') return _finish('Call declined');
      if (status == 'ended' || status == 'missed') {
        return _finish('Call ended');
      }
      if (widget.isCaller && status == 'accepted' && _connectedAt == null) {
        _setStatus('Connecting…');
      }
      final signals = await state.callSignals(_callId!, _lastSignal);
      for (final s in signals) {
        _lastSignal = (s['id'] as num).toInt();
        final payload = Map<String, dynamic>.from(s['payload'] as Map);
        if (s['kind'] == 'offer' && !widget.isCaller) {
          await _pc!.setRemoteDescription(
            RTCSessionDescription(payload['sdp'], payload['type']),
          );
          _remoteSet = true;
          await _flushIce();
          final answer = await _pc!.createAnswer();
          await _pc!.setLocalDescription(answer);
          await state.sendCallSignal(_callId!, 'answer', {
            'sdp': answer.sdp,
            'type': answer.type,
          });
        } else if (s['kind'] == 'answer' && widget.isCaller) {
          await _pc!.setRemoteDescription(
            RTCSessionDescription(payload['sdp'], payload['type']),
          );
          _remoteSet = true;
          await _flushIce();
        } else if (s['kind'] == 'ice') {
          final c = RTCIceCandidate(
            payload['candidate'],
            payload['sdpMid'],
            (payload['sdpMLineIndex'] as num?)?.toInt(),
          );
          if (_remoteSet) {
            await _pc!.addCandidate(c);
          } else {
            _pendingIce.add(c);
          }
        }
      }
    } catch (_) {}
  }

  Future<void> _flushIce() async {
    for (final c in _pendingIce) {
      await _pc!.addCandidate(c);
    }
    _pendingIce.clear();
  }

  void _setStatus(String s) {
    if (mounted && !_ended) setState(() => _status = s);
  }

  Future<void> _toggleRecording() async {
    if (_recording) return _stopRecording(save: true);
    try {
      final dir = await getTemporaryDirectory();
      _recordPath =
          '${dir.path}/hamna_class_${DateTime.now().millisecondsSinceEpoch}.mp4';
      _recorder = MediaRecorder();
      final videoTrack = widget.video
          ? (_remote?.getVideoTracks().firstOrNull ??
                _local?.getVideoTracks().firstOrNull)
          : null;
      await _recorder!.start(
        _recordPath!,
        videoTrack: videoTrack,
        audioChannel: RecorderAudioChannel.OUTPUT,
      );
      _recording = true;
      _recordStartedAt = DateTime.now();
      if (mounted) setState(() {});
    } catch (e) {
      _setStatus('Recording failed: $e');
    }
  }

  Future<void> _stopRecording({required bool save}) async {
    if (!_recording) return;
    _recording = false;
    final seconds = _recordStartedAt == null
        ? 0
        : DateTime.now().difference(_recordStartedAt!).inSeconds;
    try {
      await _recorder?.stop();
    } catch (_) {}
    if (mounted) setState(() {});
    if (!save || _recordPath == null) return;
    try {
      final bytes = await File(_recordPath!).readAsBytes();
      if (bytes.isEmpty) throw StateError('Recording file is empty.');
      await AppState.instance.saveClassRecording(
        callId: _callId,
        bytes: bytes,
        durationSeconds: seconds,
      );
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(tr('Class recording saved.'))));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(tr('Recording could not be saved: $e')),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  Future<void> _finish(String label) async {
    if (_ended) return;
    _ended = true;
    if (_recording) await _stopRecording(save: true);
    _poll?.cancel();
    _tick?.cancel();
    if (mounted) setState(() => _status = label);
    await Future<void>.delayed(const Duration(milliseconds: 700));
    if (mounted) Navigator.of(context).pop();
  }

  Future<void> _hangUp() async {
    if (_callId != null) await AppState.instance.endVoiceCall(_callId!);
    await _finish('Call ended');
  }

  @override
  void dispose() {
    _poll?.cancel();
    _tick?.cancel();
    _localRenderer.dispose();
    _remoteRenderer.dispose();
    _local?.getTracks().forEach((t) => t.stop());
    _local?.dispose();
    _pc?.close();
    _pc?.dispose();
    super.dispose();
  }

  String get _duration {
    if (_connectedAt == null) return '';
    final d = DateTime.now().difference(_connectedAt!);
    final m = d.inMinutes.toString().padLeft(2, '0');
    final s = (d.inSeconds % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HamnaColors.navy,
      body: SafeArea(
        child: Column(
          children: [
            if (widget.video) ...[
              Expanded(
                child: Stack(
                  children: [
                    Positioned.fill(
                      child: _remote != null
                          ? RTCVideoView(
                              _remoteRenderer,
                              objectFit: RTCVideoViewObjectFit
                                  .RTCVideoViewObjectFitCover,
                            )
                          : const Center(
                              child: Icon(
                                Icons.videocam,
                                color: Colors.white54,
                                size: 64,
                              ),
                            ),
                    ),
                    Positioned(
                      right: 12,
                      top: 12,
                      width: 110,
                      height: 150,
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(12),
                        child: RTCVideoView(
                          _localRenderer,
                          mirror: true,
                          objectFit:
                              RTCVideoViewObjectFit.RTCVideoViewObjectFitCover,
                        ),
                      ),
                    ),
                    if (_recording)
                      Positioned(
                        left: 12,
                        top: 12,
                        child: Chip(
                          avatar: const Icon(
                            Icons.fiber_manual_record,
                            color: Colors.red,
                            size: 16,
                          ),
                          label: Text(tr('Recording')),
                        ),
                      ),
                  ],
                ),
              ),
            ] else
              const Spacer(),
            if (!widget.video)
              CircleAvatar(
                radius: 52,
                backgroundColor: HamnaColors.goldSoft,
                child: Text(
                  widget.otherName.trim().isEmpty
                      ? '?'
                      : widget.otherName.trim()[0].toUpperCase(),
                  style: const TextStyle(
                    fontSize: 42,
                    fontWeight: FontWeight.w800,
                    color: HamnaColors.navy,
                  ),
                ),
              ),
            const SizedBox(height: 18),
            Text(
              widget.otherName,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 24,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              tr(_duration.isEmpty ? _status : _duration),
              style: const TextStyle(color: Colors.white70, fontSize: 16),
            ),
            if (!widget.video) const Spacer(),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                IconButton.filled(
                  onPressed: () {
                    _muted = !_muted;
                    _local?.getAudioTracks().forEach(
                      (t) => t.enabled = !_muted,
                    );
                    setState(() {});
                  },
                  icon: Icon(_muted ? Icons.mic_off : Icons.mic),
                  tooltip: tr(_muted ? 'Unmute' : 'Mute'),
                ),
                const SizedBox(width: 16),
                FloatingActionButton.large(
                  backgroundColor: Colors.red,
                  onPressed: _hangUp,
                  tooltip: tr('End call'),
                  child: const Icon(Icons.call_end, color: Colors.white),
                ),
                const SizedBox(width: 16),
                IconButton.filled(
                  onPressed: _toggleRecording,
                  icon: Icon(
                    _recording ? Icons.stop_circle : Icons.fiber_manual_record,
                  ),
                  color: _recording ? Colors.red : null,
                  tooltip: tr(
                    _recording ? 'Stop & save recording' : 'Record class',
                  ),
                ),
                if (widget.video) ...[
                  const SizedBox(width: 16),
                  IconButton.filled(
                    onPressed: () {
                      _cameraOn = !_cameraOn;
                      _local?.getVideoTracks().forEach(
                        (t) => t.enabled = _cameraOn,
                      );
                      setState(() {});
                    },
                    icon: Icon(_cameraOn ? Icons.videocam : Icons.videocam_off),
                    tooltip: tr(_cameraOn ? 'Camera off' : 'Camera on'),
                  ),
                  const SizedBox(width: 16),
                  IconButton.filled(
                    onPressed: () async {
                      final track = _local?.getVideoTracks().firstOrNull;
                      if (track != null) await Helper.switchCamera(track);
                    },
                    icon: const Icon(Icons.cameraswitch),
                    tooltip: tr('Switch camera'),
                  ),
                ],
                const SizedBox(width: 16),
                IconButton.filled(
                  onPressed: () async {
                    _speaker = !_speaker;
                    await Helper.setSpeakerphoneOn(_speaker);
                    setState(() {});
                  },
                  icon: Icon(_speaker ? Icons.volume_up : Icons.volume_down),
                  tooltip: tr('Speaker'),
                ),
              ],
            ),
            const SizedBox(height: 48),
          ],
        ),
      ),
    );
  }
}

/// Shows incoming-call dialog; returns true if handled.
Future<void> showIncomingCall(
  BuildContext context,
  Map<String, dynamic> call,
) async {
  final name = '${call['caller_name'] ?? 'HAMNA user'}';
  final callId = '${call['call_id']}';
  final accept = await showDialog<bool>(
    context: context,
    barrierDismissible: false,
    builder: (ctx) => AlertDialog(
      title: Text(
        tr(
          call['call_type'] == 'video'
              ? 'Incoming video call'
              : 'Incoming voice call',
        ),
      ),
      content: Text(tr('$name is calling you.')),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(ctx, false),
          child: Text(tr('Decline')),
        ),
        ElevatedButton(
          onPressed: () => Navigator.pop(ctx, true),
          child: Text(tr('Answer')),
        ),
      ],
    ),
  );
  if (accept == true && context.mounted) {
    await Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => VoiceCallScreen(
          otherName: name,
          isCaller: false,
          existingCallId: callId,
          video: call['call_type'] == 'video',
        ),
      ),
    );
  } else {
    await AppState.instance.respondVoiceCall(callId, false);
  }
}
