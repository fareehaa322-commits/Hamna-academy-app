// In-app voice call (teacher <-> student) over WebRTC.
// Signaling (offer/answer/ICE) goes through Supabase RPCs; audio is
// peer-to-peer. STUN only — some strict networks may need a TURN server.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart';

import '../app_state.dart';
import '../localization.dart';
import '../theme.dart';

class VoiceCallScreen extends StatefulWidget {
  final String otherName;
  final bool isCaller;
  final String? calleeBackendId; // caller only
  final String? conversationBackendId;
  final String? existingCallId; // callee only
  const VoiceCallScreen({
    super.key,
    required this.otherName,
    required this.isCaller,
    this.calleeBackendId,
    this.conversationBackendId,
    this.existingCallId,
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

  @override
  void initState() {
    super.initState();
    _start();
  }

  Future<void> _start() async {
    final state = AppState.instance;
    try {
      if (widget.isCaller) {
        final res = await state.startVoiceCall(
            widget.calleeBackendId!, widget.conversationBackendId);
        _callId = '${res['call_id']}';
        _setStatus('Calling…');
      } else {
        _callId = widget.existingCallId;
        await state.respondVoiceCall(_callId!, true);
        _setStatus('Connecting…');
      }
      _local = await navigator.mediaDevices
          .getUserMedia({'audio': true, 'video': false});
      _pc = await createPeerConnection({
        'iceServers': [
          {'urls': 'stun:stun.l.google.com:19302'},
          {'urls': 'stun:stun1.l.google.com:19302'},
        ]
      });
      for (final track in _local!.getTracks()) {
        await _pc!.addTrack(track, _local!);
      }
      _pc!.onIceCandidate = (c) {
        if (c.candidate == null || _callId == null) return;
        state.sendCallSignal(_callId!, 'ice', {
          'candidate': c.candidate,
          'sdpMid': c.sdpMid,
          'sdpMLineIndex': c.sdpMLineIndex,
        }).catchError((_) {});
      };
      _pc!.onConnectionState = (s) {
        if (s == RTCPeerConnectionState.RTCPeerConnectionStateConnected) {
          _connectedAt ??= DateTime.now();
          _tick ??= Timer.periodic(
              const Duration(seconds: 1), (_) => mounted ? setState(() {}) : null);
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
        await state.sendCallSignal(
            _callId!, 'offer', {'sdp': offer.sdp, 'type': offer.type});
      }
      _poll = Timer.periodic(
          const Duration(milliseconds: 1200), (_) => _pollOnce());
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
              RTCSessionDescription(payload['sdp'], payload['type']));
          _remoteSet = true;
          await _flushIce();
          final answer = await _pc!.createAnswer();
          await _pc!.setLocalDescription(answer);
          await state.sendCallSignal(
              _callId!, 'answer', {'sdp': answer.sdp, 'type': answer.type});
        } else if (s['kind'] == 'answer' && widget.isCaller) {
          await _pc!.setRemoteDescription(
              RTCSessionDescription(payload['sdp'], payload['type']));
          _remoteSet = true;
          await _flushIce();
        } else if (s['kind'] == 'ice') {
          final c = RTCIceCandidate(payload['candidate'], payload['sdpMid'],
              (payload['sdpMLineIndex'] as num?)?.toInt());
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

  Future<void> _finish(String label) async {
    if (_ended) return;
    _ended = true;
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
        child: Column(children: [
          const Spacer(),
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
                  color: HamnaColors.navy),
            ),
          ),
          const SizedBox(height: 18),
          Text(widget.otherName,
              style: const TextStyle(
                  color: Colors.white,
                  fontSize: 24,
                  fontWeight: FontWeight.w800)),
          const SizedBox(height: 8),
          Text(tr(_duration.isEmpty ? _status : _duration),
              style: const TextStyle(color: Colors.white70, fontSize: 16)),
          const Spacer(),
          Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            IconButton.filled(
              onPressed: () {
                _muted = !_muted;
                _local?.getAudioTracks().forEach((t) => t.enabled = !_muted);
                setState(() {});
              },
              icon: Icon(_muted ? Icons.mic_off : Icons.mic),
              tooltip: tr(_muted ? 'Unmute' : 'Mute'),
            ),
            const SizedBox(width: 28),
            FloatingActionButton.large(
              backgroundColor: Colors.red,
              onPressed: _hangUp,
              tooltip: tr('End call'),
              child: const Icon(Icons.call_end, color: Colors.white),
            ),
            const SizedBox(width: 28),
            IconButton.filled(
              onPressed: () async {
                _speaker = !_speaker;
                await Helper.setSpeakerphoneOn(_speaker);
                setState(() {});
              },
              icon: Icon(_speaker ? Icons.volume_up : Icons.volume_down),
              tooltip: tr('Speaker'),
            ),
          ]),
          const SizedBox(height: 48),
        ]),
      ),
    );
  }
}

/// Shows incoming-call dialog; returns true if handled.
Future<void> showIncomingCall(
    BuildContext context, Map<String, dynamic> call) async {
  final name = '${call['caller_name'] ?? 'HAMNA user'}';
  final callId = '${call['call_id']}';
  final accept = await showDialog<bool>(
    context: context,
    barrierDismissible: false,
    builder: (ctx) => AlertDialog(
      title: Text(tr('Incoming voice call')),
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
    await Navigator.of(context).push(MaterialPageRoute(
      builder: (_) => VoiceCallScreen(
          otherName: name, isCaller: false, existingCallId: callId),
    ));
  } else {
    await AppState.instance.respondVoiceCall(callId, false);
  }
}
