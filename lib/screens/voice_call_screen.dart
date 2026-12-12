// In-app voice call (teacher <-> student) over WebRTC.
// Signaling (offer/answer/ICE) goes through Supabase RPCs; audio is
// peer-to-peer with STUN + TURN relay (backend turn-credentials), so
// calls connect behind mobile CGNAT/symmetric NAT too.
import 'dart:async';
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:flutter_webrtc/flutter_webrtc.dart';
import 'package:path_provider/path_provider.dart';

import '../app_state.dart';
import '../call_alerts_service.dart';
import '../call_recording_mixer.dart';
import '../permissions_service.dart';
import '../file_picker_service.dart';
import '../share_service.dart';
import '../screen_share_service.dart';
import '../widgets/call_controls.dart';
import '../localization.dart';
import '../theme.dart';

enum _BoardTool { pencil, highlight, eraser, scroll }

class _Stroke {
  final List<Offset> points; // x: 0..1 of width, y: viewport-height units
  final Color color;
  final double width;
  final bool highlight;
  const _Stroke(this.points, this.color, this.width, this.highlight);
}

/// One synchronized part of the management-only call recording.
///
/// flutter_webrtc's Android MediaRecorder accepts only ONE audio
/// channel per file: INPUT is this phone's microphone and OUTPUT is
/// the other person's playout. The old code recorded OUTPUT only and
/// the backend kept only the first phone's file, so exactly one voice
/// survived. Parts keep both voices (and video/screen) with a
/// millisecond offset from call-recording start, and after hang-up
/// CallRecordingMixer mixes the voices into ONE file (with the remote
/// camera copied in for a video call when that validates). The parts
/// themselves are only uploaded if mixing fails, plus screen segments
/// the mixed file does not contain.
class _RecordingPart {
  final String kind;
  final String path;
  final MediaRecorder recorder;
  final DateTime startedAt;
  final int offsetMs;
  int get offsetSeconds => offsetMs ~/ 1000;
  int? durationSeconds;
  bool stopped = false;
  _RecordingPart({
    required this.kind,
    required this.path,
    required this.recorder,
    required this.startedAt,
    required this.offsetMs,
  });
}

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
  bool _polling = false;
  bool _restartingIce = false;
  DateTime? _connectStartedAt;
  DateTime? _connectedAt;
  Timer? _tick;
  final _localRenderer = RTCVideoRenderer();
  final _remoteRenderer = RTCVideoRenderer();
  MediaStream? _remote;
  bool _cameraOn = true;
  bool _recording = false;
  DateTime? _recordStartedAt;
  String? _recordDir;
  int _recordingSequence = 0;
  final List<_RecordingPart> _recordingParts = [];
  final List<String> _recordingFailures = [];
  _RecordingPart? _localVoicePart;
  _RecordingPart? _remoteVideoPart;
  _RecordingPart? _localScreenPart;
  _RecordingPart? _remoteScreenPart;
  // Whiteboard / annotation
  bool _boardOpen = false;
  _BoardTool _tool = _BoardTool.pencil;
  Color _boardColor = const Color(0xFF0B6B3A);
  double _boardWidth = 3;
  final List<_Stroke> _strokes = [];
  List<Offset>? _currentStroke;
  double _boardScroll = 0; // in viewport-height units, 0..2
  Uint8List? _boardImage;
  String? _sharedFileName;
  String? _sharedFilePath;
  bool _sharingScreen = false;
  bool _screenShareBusy = false;
  bool _remoteSharingScreen = false;
  MediaStream? _screenStream;
  MediaStreamTrack? _remoteVideoTrack;
  RTCRtpSender? _videoSender;

  @override
  void initState() {
    super.initState();
    _start();
  }

  Future<void> _start() async {
    final state = AppState.instance;
    try {
      // Renderers must exist before a stream is attached, or the
      // camera views can stay blank for the whole call.
      await _localRenderer.initialize();
      await _remoteRenderer.initialize();
      // Camera/microphone at call time (first-launch choice may have
      // been denied), and media BEFORE ringing the other side or
      // accepting: a failed camera must not leave a phantom call.
      final granted = await PermissionsService.request([
        'microphone',
        if (widget.video) 'camera',
      ]);
      if (granted.values.any((ok) => !ok)) {
        _setStatus(
          widget.video
              ? 'Camera and microphone permission are needed for a video call.'
              : 'Microphone permission is needed for a call.',
        );
        return;
      }
      _local = await navigator.mediaDevices.getUserMedia({
        'audio': true,
        'video': widget.video
            ? {'facingMode': 'user', 'width': 640, 'height': 480}
            : false,
      });
      // Both cameras on by default: never start muted/black. The
      // in-call buttons remain the only way to turn them off.
      for (final track in _local!.getTracks()) {
        track.enabled = true;
      }
      _cameraOn = true;
      _muted = false;
      _localRenderer.srcObject = _local;
      if (mounted) setState(() {});
      await Helper.setSpeakerphoneOn(_speaker);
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
      _connectStartedAt = DateTime.now();
      final iceServers = await state.callIceServers(_callId!);
      _pc = await createPeerConnection({
        'iceServers': iceServers,
        'iceCandidatePoolSize': 4,
        // Transceivers/replaceTrack screen sharing needs Unified Plan;
        // do not rely on a native default.
        'sdpSemantics': 'unified-plan',
      });
      for (final track in _local!.getTracks()) {
        final sender = await _pc!.addTrack(track, _local!);
        if (track.kind == 'video') _videoSender = sender;
      }
      if (!widget.video && widget.isCaller) {
        // A voice call used to have no video sender at all, so screen
        // sharing could never work in one. Pre-negotiate an empty
        // send/receive video transceiver in the first offer: no
        // camera is opened, and either phone can later put its screen
        // track on this sender without risky mid-call renegotiation.
        // If this fails the voice call itself still proceeds and the
        // Share Screen button reports the problem honestly.
        try {
          final transceiver = await _pc!.addTransceiver(
            kind: RTCRtpMediaType.RTCRtpMediaTypeVideo,
            init: RTCRtpTransceiverInit(
              direction: TransceiverDirection.SendRecv,
              streams: [_local!],
            ),
          );
          _videoSender = transceiver.sender;
        } catch (_) {}
      }
      _pc!.onTrack = (event) {
        _showRemoteTrack(
          event.track,
          event.streams.isEmpty ? null : event.streams.first,
        );
      };
      // Older Android WebRTC paths deliver the remote stream here
      // instead of onTrack; without this the other camera is blank.
      _pc!.onAddStream = (stream) {
        for (final track in stream.getTracks()) {
          _showRemoteTrack(track, stream);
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
          // Calls auto-record for management review (HR/Admin/CEO/
          // Super Admin only); the Recording indicator stays visible
          // and there is no stop button for teacher/student.
          if (!_recording && !_ended) _startRecording();
        } else if (s ==
                RTCPeerConnectionState.RTCPeerConnectionStateDisconnected ||
            s == RTCPeerConnectionState.RTCPeerConnectionStateFailed) {
          _setStatus('Connection lost');
        }
      };
      _pc!.onIceConnectionState = (s) {
        if (s == RTCIceConnectionState.RTCIceConnectionStateFailed) {
          _restartIce();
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

  /// Attaches a remote track even when WebRTC delivers it with no
  /// stream. That is exactly what can happen for the pre-negotiated
  /// voice-call video line: ignoring stream-less tracks (the old
  /// code) would leave a shared screen with nowhere to appear.
  Future<void> _showRemoteTrack(
    MediaStreamTrack track,
    MediaStream? eventStream,
  ) async {
    try {
      _remote ??= eventStream ?? await createLocalMediaStream('hamna-remote');
      if (!_remote!.getTracks().any((t) => t.id == track.id)) {
        try {
          await _remote!.addTrack(track);
        } catch (_) {
          if (eventStream != null) _remote = eventStream;
        }
      }
      track.enabled = true;
      if (track.kind == 'video') _remoteVideoTrack = track;
      _remoteRenderer.srcObject = _remote;
      if (mounted) setState(() {});
      if (_recording && track.kind == 'video') {
        await _maybeStartRemoteVideoRecording();
      }
    } catch (_) {
      // Audio can still be playing through WebRTC; a renderer attach
      // failure must not tear the call down.
    }
  }

  /// Finds the video sender on the answering phone. In a voice call
  /// the caller offered an empty video line; before answering, keep
  /// it send/receive so this phone can share its screen too.
  Future<RTCRtpSender?> _prepareVideoSender({bool beforeAnswer = false}) async {
    if (_videoSender != null && !beforeAnswer) return _videoSender;
    final pc = _pc;
    if (pc == null) return null;
    try {
      for (final transceiver in await pc.getTransceivers()) {
        if (transceiver.receiver.track?.kind != 'video' &&
            transceiver.sender.track?.kind != 'video') {
          continue;
        }
        _videoSender = transceiver.sender;
        if (beforeAnswer && !widget.video) {
          try {
            await transceiver.setDirection(TransceiverDirection.SendRecv);
          } catch (_) {}
          if (_local != null) {
            try {
              await transceiver.sender.setStreams([_local!]);
            } catch (_) {}
          }
        }
        break;
      }
    } catch (_) {}
    return _videoSender;
  }

  Future<void> _restartIce() async {
    if (_restartingIce || _ended || _pc == null || _callId == null) return;
    if (!widget.isCaller) return; // caller re-offers; callee answers
    _restartingIce = true;
    try {
      _setStatus('Reconnecting…');
      await _pc!.restartIce();
      final offer = await _pc!.createOffer();
      await _pc!.setLocalDescription(offer);
      _remoteSet = false;
      await AppState.instance.sendCallSignal(_callId!, 'offer', {
        'sdp': offer.sdp,
        'type': offer.type,
        'restart': true,
      });
    } catch (_) {
    } finally {
      _restartingIce = false;
    }
  }

  Future<void> _pollOnce() async {
    if (_callId == null || _ended || _polling) return;
    _polling = true;
    try {
      await _pollSignals();
    } finally {
      _polling = false;
    }
  }

  Future<void> _pollSignals() async {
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
      if (_connectedAt == null &&
          _connectStartedAt != null &&
          DateTime.now().difference(_connectStartedAt!).inSeconds > 45 &&
          status == 'accepted') {
        _setStatus('Connection failed. Check your internet and try again.');
        _connectStartedAt = DateTime.now(); // do not spam the status
        _restartIce();
      }
      final signals = await state.callSignals(_callId!, _lastSignal);
      for (final s in signals) {
        final signalId = (s['id'] as num).toInt();
        if (signalId <= _lastSignal) continue;
        final payload = Map<String, dynamic>.from(s['payload'] as Map);
        if (s['recipient_id'] != null) {
          // Directed multi-party signal (migration 0061 groundwork).
          // This build has one peer connection, so applying another
          // connection's SDP/ICE here would break the live call.
        } else if (s['kind'] == 'offer' &&
            !widget.isCaller &&
            _pc!.signalingState !=
                RTCSignalingState.RTCSignalingStateHaveRemoteOffer) {
          await _pc!.setRemoteDescription(
            RTCSessionDescription(payload['sdp'], payload['type']),
          );
          _remoteSet = true;
          await _prepareVideoSender(beforeAnswer: true);
          await _flushIce();
          final answer = await _pc!.createAnswer();
          await _pc!.setLocalDescription(answer);
          await state.sendCallSignal(_callId!, 'answer', {
            'sdp': answer.sdp,
            'type': answer.type,
          });
        } else if (s['kind'] == 'answer' &&
            widget.isCaller &&
            _pc!.signalingState ==
                RTCSignalingState.RTCSignalingStateHaveLocalOffer) {
          await _pc!.setRemoteDescription(
            RTCSessionDescription(payload['sdp'], payload['type']),
          );
          _remoteSet = true;
          await _prepareVideoSender();
          await _flushIce();
        } else if (s['kind'] == 'board') {
          _applyBoardSignal(payload);
        } else if (s['kind'] == 'ice') {
          final c = RTCIceCandidate(
            payload['candidate'],
            payload['sdpMid'],
            (payload['sdpMLineIndex'] as num?)?.toInt(),
          );
          if (_remoteSet) {
            try {
              await _pc!.addCandidate(c);
            } catch (_) {}
          } else {
            _pendingIce.add(c);
          }
        }
        _lastSignal = signalId;
      }
    } catch (_) {}
  }

  Future<void> _flushIce() async {
    for (final c in _pendingIce) {
      try {
        await _pc!.addCandidate(c);
      } catch (_) {}
    }
    _pendingIce.clear();
  }

  void _setStatus(String s) {
    if (mounted && !_ended) setState(() => _status = s);
  }

  void _sendBoard(Map<String, Object?> payload) {
    if (_callId == null) return;
    AppState.instance
        .sendCallSignal(_callId!, 'board', payload)
        .catchError((_) {});
  }

  void _applyBoardSignal(Map<String, dynamic> payload) {
    final op = payload['op'];
    if (!mounted) return;
    if (op == 'screen_share') {
      setState(() {
        _remoteSharingScreen = payload['sharing'] == true;
        // The shared screen must not stay hidden behind the board.
        if (_remoteSharingScreen) _boardOpen = false;
      });
      if (_recording && !widget.video) {
        // Voice calls have no continuous remote-video file (there are
        // no frames before sharing), so the shared screen is its own
        // offset segment. In video calls the same remote track is
        // already being recorded and switches camera -> screen.
        if (_remoteSharingScreen) {
          _maybeStartRemoteVideoRecording();
        } else {
          _stopRecordingPart(
            _remoteScreenPart,
          ).then((_) => _remoteScreenPart = null);
        }
      }
      return;
    }
    setState(() {
      _boardOpen = true;
      if (op == 'stroke') {
        final pts = (payload['points'] as List? ?? [])
            .map(
              (e) => Offset((e[0] as num).toDouble(), (e[1] as num).toDouble()),
            )
            .toList();
        if (pts.isNotEmpty) {
          _strokes.add(
            _Stroke(
              pts,
              Color((payload['color'] as num).toInt()),
              (payload['width'] as num).toDouble(),
              payload['highlight'] == true,
            ),
          );
        }
      } else if (op == 'erase') {
        final c = Offset(
          (payload['x'] as num).toDouble(),
          (payload['y'] as num).toDouble(),
        );
        _eraseAt(c, sync: false);
      } else if (op == 'clear') {
        _strokes.clear();
      } else if (op == 'undo') {
        if (_strokes.isNotEmpty) _strokes.removeLast();
      } else if (op == 'scroll') {
        _boardScroll = (payload['offset'] as num).toDouble().clamp(0, 2);
      } else if (op == 'file') {
        _sharedFileName = '${payload['name']}';
        _sharedFilePath = '${payload['path']}';
        if ('${payload['mime']}'.startsWith('image/')) {
          AppState.instance
              .downloadCallFile(_sharedFilePath!)
              .then((b) => mounted ? setState(() => _boardImage = b) : null)
              .catchError((_) {});
        }
      }
    });
  }

  void _eraseAt(Offset c, {bool sync = true}) {
    _strokes.removeWhere(
      (st) => st.points.any((pt) => (pt - c).distance < 0.06),
    );
    if (sync) _sendBoard({'op': 'erase', 'x': c.dx, 'y': c.dy});
  }

  void _callSnack(String message, {bool error = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(tr(message)),
        backgroundColor: error ? Colors.red : null,
      ),
    );
  }

  Future<void> _shareScreen() async {
    if (_screenShareBusy) return;
    if (_sharingScreen) {
      setState(() => _screenShareBusy = true);
      try {
        await _stopScreenShare();
      } finally {
        if (mounted) setState(() => _screenShareBusy = false);
      }
      return;
    }
    if (_pc == null || _callId == null || _connectedAt == null) {
      _callSnack(
        'Please wait until the call is connected, then tap Share '
        'Screen again.',
        error: true,
      );
      return;
    }
    setState(() => _screenShareBusy = true);
    var serviceStarted = false;
    try {
      final sender = await _prepareVideoSender();
      if (sender == null) {
        // Old app on the other phone (voice call with no video line),
        // or WebRTC refused the transceiver. Say so before asking
        // Android for a permission that could not be used.
        _callSnack(
          'Screen sharing is not available in this call. Both phones '
          'need the latest app; please end the call and call again.',
          error: true,
        );
        return;
      }
      if (Platform.isAndroid) {
        // Notification denial does not block capture; it only hides
        // the foreground-service notification from the drawer.
        await PermissionsService.request(['notifications']);
        // Fresh MediaProjection consent FIRST. flutter_webrtc caches
        // this one-session consent for getDisplayMedia below.
        final allowed = await Helper.requestCapturePermission();
        if (!allowed) {
          throw StateError(
            "User didn't give permission to capture the screen.",
          );
        }
        // Then the mediaProjection foreground service Android
        // requires, confirmed running before the projection is made.
        await ScreenShareService.start();
        serviceStarted = true;
      }
      final stream = await navigator.mediaDevices.getDisplayMedia({
        'video': true,
        'audio': false,
      });
      final track = stream.getVideoTracks().firstOrNull;
      if (track == null) {
        for (final t in stream.getTracks()) {
          await t.stop();
        }
        throw StateError('No screen track was returned.');
      }
      track.enabled = true;
      await sender.replaceTrack(track);
      _screenStream = stream;
      _sharingScreen = true;
      _boardOpen = false;
      _localRenderer.srcObject = stream;
      track.onEnded = () {
        // Android's own Stop control / system revocation: restore
        // the camera (video) or empty video line (voice) exactly as
        // the in-app Stop Sharing button does.
        if (_sharingScreen) _stopScreenShare();
      };
      if (_recording) {
        _localScreenPart = await _startRecordingPart(
          'local_screen',
          videoTrack: track,
        );
      }
      _sendBoard({'op': 'screen_share', 'sharing': true});
      if (mounted) setState(() {});
    } catch (e) {
      _screenStream = null;
      _sharingScreen = false;
      _localRenderer.srcObject = _local;
      if (serviceStarted) await ScreenShareService.stop();
      _callSnack(screenShareErrorMessage(e), error: true);
    } finally {
      if (mounted) setState(() => _screenShareBusy = false);
    }
  }

  Future<void> _stopScreenShare({bool notifyRemote = true}) async {
    final stream = _screenStream;
    if (!_sharingScreen && stream == null) {
      await ScreenShareService.stop();
      return;
    }
    // Clear state before stopping tracks so track.onEnded cannot
    // re-enter this method.
    _sharingScreen = false;
    _screenStream = null;
    await _stopRecordingPart(_localScreenPart);
    _localScreenPart = null;
    final camera = widget.video ? _local?.getVideoTracks().firstOrNull : null;
    try {
      await _videoSender?.replaceTrack(camera);
    } catch (_) {}
    if (stream != null) {
      for (final track in stream.getTracks()) {
        track.onEnded = null;
        try {
          await track.stop();
        } catch (_) {}
      }
      try {
        await stream.dispose();
      } catch (_) {}
    }
    _localRenderer.srcObject = _local;
    await ScreenShareService.stop();
    if (notifyRemote) {
      _sendBoard({'op': 'screen_share', 'sharing': false});
    }
    if (mounted) setState(() {});
  }

  /// Add Person groundwork, deliberately honest: migration 0061 has
  /// participants, eligible contacts, invitations and directed
  /// signaling, but this client still has ONE WebRTC peer connection.
  /// Sending an invitation now would ring somebody who cannot join
  /// the audio/video, so this sheet shows the real people and sends
  /// nothing until the multi-peer client is built and phone-tested.
  Future<void> _showAddPerson() async {
    final callId = _callId;
    if (callId == null) {
      _callSnack('Please wait until the call is connected.', error: true);
      return;
    }
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (sheetContext) => SafeArea(
        child: ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.sizeOf(sheetContext).height * 0.82,
          ),
          child: FutureBuilder<List<List<Map<String, dynamic>>?>>(
            future: Future.wait([
              AppState.instance.callParticipants(callId),
              AppState.instance.callInviteContacts(callId),
            ]),
            builder: (context, snapshot) {
              if (!snapshot.hasData) {
                return const Padding(
                  padding: EdgeInsets.all(32),
                  child: Center(child: CircularProgressIndicator()),
                );
              }
              final participants = snapshot.data![0];
              final contacts = snapshot.data![1];
              String personLine(Map<String, dynamic> person) {
                final role = '${person['role'] ?? ''}';
                final status = '${person['status'] ?? ''}';
                return [
                  if (role.isNotEmpty)
                    '${role[0].toUpperCase()}${role.substring(1)}',
                  if (status.isNotEmpty) status,
                ].join(' • ');
              }

              return ListView(
                shrinkWrap: true,
                padding: const EdgeInsets.fromLTRB(20, 4, 20, 28),
                children: [
                  Text(
                    tr('Add Person'),
                    style: Theme.of(context).textTheme.titleLarge,
                  ),
                  const SizedBox(height: 10),
                  Text(
                    tr(
                      'A third person cannot join the audio and video '
                      'in this build yet, so no invitation will be sent '
                      'from this screen. Group calling needs the '
                      'multi-person call update and a real phone test.',
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    tr('In this call'),
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  if (participants == null)
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: const Icon(Icons.cloud_off_outlined),
                      title: Text(
                        tr('Group-call backend is not available yet.'),
                      ),
                    )
                  else if (participants.isEmpty)
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(tr('No participant rows yet.')),
                    )
                  else
                    for (final person in participants)
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: const CircleAvatar(child: Icon(Icons.person)),
                        title: Text('${person['name'] ?? 'HAMNA user'}'),
                        subtitle: Text(personLine(person)),
                      ),
                  const SizedBox(height: 12),
                  Text(
                    tr('People you could add'),
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                  if (contacts == null)
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(
                        tr('Your call contacts could not be loaded yet.'),
                      ),
                    )
                  else if (contacts.isEmpty)
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(
                        tr('No other teacher or student chat contacts yet.'),
                      ),
                    )
                  else
                    for (final person in contacts)
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: const CircleAvatar(
                          child: Icon(Icons.person_outline),
                        ),
                        title: Text('${person['name'] ?? 'HAMNA user'}'),
                        subtitle: Text(personLine(person)),
                        trailing: Text(tr('Coming soon')),
                      ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }

  Future<void> _shareFile() async {
    if (_callId == null) {
      _callSnack('Please wait until the call is connected.', error: true);
      return;
    }
    final picked = await FilePickerService.pickFileWithBytes();
    if (picked == null) return;
    try {
      final path = await AppState.instance.uploadCallFile(
        picked.bytes,
        picked.name,
        picked.mimeType,
      );
      setState(() {
        _boardOpen = true;
        _sharedFileName = picked.name;
        _sharedFilePath = path;
        if (picked.mimeType.startsWith('image/')) _boardImage = picked.bytes;
      });
      _sendBoard({
        'op': 'file',
        'path': path,
        'name': picked.name,
        'mime': picked.mimeType,
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(tr('File could not be shared: $e')),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  Future<void> _openSharedFile() async {
    if (_sharedFilePath == null) return;
    try {
      final bytes = await AppState.instance.downloadCallFile(_sharedFilePath!);
      final dir = await getTemporaryDirectory();
      final f = File('${dir.path}/${_sharedFileName ?? 'shared-file'}');
      await f.writeAsBytes(bytes);
      await ShareService.shareFile(f.path);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(tr('File could not be opened: $e')),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  Widget _board() {
    const colors = [
      Color(0xFF0B6B3A),
      Colors.black,
      Colors.red,
      Colors.blue,
      Color(0xFFB8860B),
      Colors.purple,
    ];
    return Column(
      children: [
        Container(
          color: Colors.white,
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
          child: Wrap(
            spacing: 4,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              for (final (tool, icon, label) in [
                (_BoardTool.pencil, Icons.edit, 'Pencil'),
                (_BoardTool.highlight, Icons.highlight, 'Highlight'),
                (_BoardTool.eraser, Icons.auto_fix_off, 'Eraser'),
                (_BoardTool.scroll, Icons.pan_tool, 'Scroll'),
              ])
                IconButton(
                  icon: Icon(icon),
                  color: _tool == tool ? HamnaColors.green : Colors.black54,
                  tooltip: tr(label),
                  onPressed: () => setState(() => _tool = tool),
                ),
              for (final c in colors)
                GestureDetector(
                  onTap: () => setState(() => _boardColor = c),
                  child: Container(
                    width: 26,
                    height: 26,
                    decoration: BoxDecoration(
                      color: c,
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: _boardColor == c
                            ? Colors.black
                            : Colors.transparent,
                        width: 2,
                      ),
                    ),
                  ),
                ),
              for (final w in [2.0, 4.0, 8.0])
                ChoiceChip(
                  label: Text(
                    w == 2
                        ? 'S'
                        : w == 4
                        ? 'M'
                        : 'L',
                  ),
                  selected: _boardWidth == w,
                  onSelected: (_) => setState(() => _boardWidth = w),
                ),
              IconButton(
                icon: const Icon(Icons.undo),
                tooltip: tr('Undo'),
                onPressed: () {
                  setState(() {
                    if (_strokes.isNotEmpty) _strokes.removeLast();
                  });
                  _sendBoard({'op': 'undo'});
                },
              ),
              IconButton(
                icon: const Icon(Icons.delete_sweep),
                tooltip: tr('Clear board'),
                onPressed: () {
                  setState(_strokes.clear);
                  _sendBoard({'op': 'clear'});
                },
              ),
              IconButton(
                icon: const Icon(Icons.attach_file),
                tooltip: tr('Share file'),
                onPressed: _shareFile,
              ),
              IconButton(
                icon: const Icon(Icons.close),
                tooltip: tr('Close board'),
                onPressed: () => setState(() => _boardOpen = false),
              ),
            ],
          ),
        ),
        if (_sharedFileName != null)
          ListTile(
            dense: true,
            tileColor: HamnaColors.goldSoft,
            leading: const Icon(Icons.insert_drive_file),
            title: Text(_sharedFileName!),
            trailing: TextButton(
              onPressed: _openSharedFile,
              child: Text(tr('Open')),
            ),
          ),
        Expanded(
          child: LayoutBuilder(
            builder: (context, box) {
              Offset toBoard(Offset local) => Offset(
                local.dx / box.maxWidth,
                local.dy / box.maxHeight + _boardScroll,
              );
              return GestureDetector(
                onPanStart: (d) {
                  final pt = toBoard(d.localPosition);
                  if (_tool == _BoardTool.eraser) {
                    setState(() => _eraseAt(pt));
                  } else if (_tool != _BoardTool.scroll) {
                    setState(() => _currentStroke = [pt]);
                  }
                },
                onPanUpdate: (d) {
                  if (_tool == _BoardTool.scroll) {
                    setState(() {
                      _boardScroll = (_boardScroll - d.delta.dy / box.maxHeight)
                          .clamp(0, 2);
                    });
                  } else if (_tool == _BoardTool.eraser) {
                    setState(() => _eraseAt(toBoard(d.localPosition)));
                  } else {
                    setState(
                      () => _currentStroke?.add(toBoard(d.localPosition)),
                    );
                  }
                },
                onPanEnd: (_) {
                  if (_tool == _BoardTool.scroll) {
                    _sendBoard({'op': 'scroll', 'offset': _boardScroll});
                  } else if (_currentStroke != null &&
                      _currentStroke!.isNotEmpty) {
                    final stroke = _Stroke(
                      _currentStroke!,
                      _boardColor,
                      _tool == _BoardTool.highlight
                          ? _boardWidth * 4
                          : _boardWidth,
                      _tool == _BoardTool.highlight,
                    );
                    setState(() {
                      _strokes.add(stroke);
                      _currentStroke = null;
                    });
                    _sendBoard({
                      'op': 'stroke',
                      'points': stroke.points
                          .map((pt) => [pt.dx, pt.dy])
                          .toList(),
                      'color': stroke.color.toARGB32(),
                      'width': stroke.width,
                      'highlight': stroke.highlight,
                    });
                  }
                },
                child: Container(
                  color: Colors.white,
                  width: double.infinity,
                  child: Stack(
                    children: [
                      if (_boardImage != null)
                        Positioned.fill(
                          child: Image.memory(
                            _boardImage!,
                            fit: BoxFit.contain,
                          ),
                        ),
                      Positioned.fill(
                        child: CustomPaint(
                          painter: _BoardPainter(
                            _strokes,
                            _currentStroke == null
                                ? null
                                : _Stroke(
                                    _currentStroke!,
                                    _boardColor,
                                    _tool == _BoardTool.highlight
                                        ? _boardWidth * 4
                                        : _boardWidth,
                                    _tool == _BoardTool.highlight,
                                  ),
                            _boardScroll,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ],
    );
  }

  Future<_RecordingPart?> _startRecordingPart(
    String kind, {
    MediaStreamTrack? videoTrack,
    RecorderAudioChannel? audioChannel,
  }) async {
    final dir = _recordDir;
    final callStart = _recordStartedAt;
    if (!_recording || dir == null || callStart == null) return null;
    final requestedAt = DateTime.now();
    final path =
        '$dir/hamna_${kind}_${_recordingSequence++}_'
        '${requestedAt.microsecondsSinceEpoch}.mp4';
    try {
      final recorder = MediaRecorder();
      await recorder.start(
        path,
        videoTrack: videoTrack,
        audioChannel: audioChannel,
      );
      // Capture really begins somewhere inside that native call, so
      // the midpoint is a better alignment point than either end.
      // Whole seconds (the old offset) could put the two voices up to
      // a second apart in the mixed file; this is milliseconds.
      final startedAt = requestedAt.add(
        Duration(
          microseconds:
              DateTime.now().difference(requestedAt).inMicroseconds ~/ 2,
        ),
      );
      final part = _RecordingPart(
        kind: kind,
        path: path,
        recorder: recorder,
        startedAt: startedAt,
        offsetMs: startedAt.difference(callStart).inMilliseconds,
      );
      _recordingParts.add(part);
      return part;
    } catch (_) {
      // One encoder failing must not lose the other voice/video.
      _recordingFailures.add(kind);
      return null;
    }
  }

  Future<void> _stopRecordingPart(_RecordingPart? part) async {
    if (part == null || part.stopped) return;
    part.stopped = true;
    part.durationSeconds = DateTime.now().difference(part.startedAt).inSeconds;
    try {
      await part.recorder.stop();
    } catch (_) {
      _recordingFailures.add(part.kind);
    }
  }

  Future<void> _maybeStartRemoteVideoRecording() async {
    if (!_recording || _remoteVideoTrack == null) return;
    if (widget.video) {
      _remoteVideoPart ??= await _startRecordingPart(
        'remote_video',
        videoTrack: _remoteVideoTrack,
      );
    } else if (_remoteSharingScreen) {
      _remoteScreenPart ??= await _startRecordingPart(
        'remote_screen',
        videoTrack: _remoteVideoTrack,
      );
    }
  }

  Future<void> _startRecording() async {
    if (_recording) return;
    try {
      _recordDir = (await getTemporaryDirectory()).path;
      _recordStartedAt = DateTime.now();
      _recording = true;
      // Both voices as synchronized parts during the call, because
      // flutter_webrtc cannot mix INPUT + OUTPUT while recording:
      // OUTPUT = other person, INPUT = this phone's microphone. They
      // become one mixed file after hang-up (see _stopRecording).
      await _startRecordingPart(
        'remote_voice',
        audioChannel: RecorderAudioChannel.OUTPUT,
      );
      if (!_muted) {
        _localVoicePart = await _startRecordingPart(
          'local_voice',
          audioChannel: RecorderAudioChannel.INPUT,
        );
      }
      await _maybeStartRemoteVideoRecording();
      if (_recordingParts.isEmpty) {
        _recording = false;
        _setStatus('Recording failed on this phone.');
        return;
      }
      if (mounted) setState(() {});
    } catch (e) {
      _recording = false;
      _setStatus('Recording failed: $e');
    }
  }

  Future<void> _stopRecording({required bool save}) async {
    if (!_recording && _recordingParts.isEmpty) return;
    _recording = false;
    for (final part in [..._recordingParts]) {
      await _stopRecordingPart(part);
    }
    _localVoicePart = null;
    _remoteVideoPart = null;
    _localScreenPart = null;
    _remoteScreenPart = null;
    if (mounted) setState(() {});
    if (!save) return;

    var saved = 0;
    var failed = _recordingFailures.length;

    // ONE mixed recording first: everybody's voice in one file, with
    // the remote camera in the same MP4 for a video call when the
    // native mux validates. Null on any failure, and then every part
    // uploads exactly as before -- mixing must never lose a recording.
    // Both phones do this; the backend keeps the first mixed file for
    // a call and answers the second as a duplicate, so management
    // sees one mixed recording, not two.
    MixedCallRecording? mixed;
    final dir = _recordDir;
    if (dir != null) {
      final segments = <RecordingVoiceSegment>[];
      for (final part in _recordingParts) {
        if (part.kind != 'local_voice' && part.kind != 'remote_voice') {
          continue;
        }
        final file = File(part.path);
        if (await file.exists() && await file.length() > 0) {
          segments.add(
            RecordingVoiceSegment(
              kind: part.kind,
              path: part.path,
              offsetMs: part.offsetMs,
            ),
          );
        }
      }
      final remoteVideo = _recordingParts
          .where((part) => part.kind == 'remote_video')
          .firstOrNull;
      final stamp = DateTime.now().microsecondsSinceEpoch;
      final candidate = await CallRecordingMixerService.mix(
        segments: segments,
        audioOutputPath: '$dir/hamna_mixed_audio_$stamp.mp4',
        videoOutputPath: '$dir/hamna_mixed_video_$stamp.mp4',
        remoteVideoPath: remoteVideo?.path,
        remoteVideoOffsetMs: remoteVideo?.offsetMs ?? 0,
      );
      if (candidate != null) {
        try {
          final file = File(candidate.path);
          await AppState.instance.saveClassRecording(
            callId: _callId,
            bytes: await file.readAsBytes(),
            durationSeconds: candidate.durationSeconds,
            recordingKind: candidate.kind,
          );
          mixed = candidate;
          saved++;
          try {
            await file.delete();
          } catch (_) {}
        } catch (_) {
          // Mixed upload failed: keep mixed null so the original
          // voice parts below are still uploaded instead.
        }
      }
    }

    for (final part in supplementaryRecordingParts(
      _recordingParts,
      (part) => part.kind,
      mixed,
    )) {
      try {
        final file = File(part.path);
        if (!await file.exists()) {
          failed++;
          continue;
        }
        final bytes = await file.readAsBytes();
        if (bytes.isEmpty) {
          failed++;
          continue;
        }
        await AppState.instance.saveClassRecording(
          callId: _callId,
          bytes: bytes,
          durationSeconds:
              part.durationSeconds ??
              DateTime.now().difference(part.startedAt).inSeconds,
          recordingKind: part.kind,
          startedOffsetSeconds: part.offsetSeconds,
          startedOffsetMs: part.offsetMs,
        );
        saved++;
        try {
          await file.delete();
        } catch (_) {}
      } catch (_) {
        failed++;
      }
    }
    if ((saved == 0 || failed > 0) && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            tr(
              saved == 0
                  ? 'Recording could not be saved.'
                  : 'Some recording parts could not be saved.',
            ),
          ),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  Future<void> _reportActivity() async {
    if (_callId == null) return;
    try {
      await AppState.instance.reportCallActivity(_callId!);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(tr('Reported to the academy office.'))),
        );
      }
    } catch (_) {
      _callSnack('Report could not be sent. Please try again.', error: true);
    }
  }

  Future<void> _finish(String label) async {
    if (_ended) return;
    _ended = true;
    await _stopScreenShare(notifyRemote: false);
    await _stopRecording(save: true);
    _poll?.cancel();
    _tick?.cancel();
    if (mounted) setState(() => _status = label);
    await Future<void>.delayed(const Duration(milliseconds: 700));
    if (mounted) Navigator.of(context).pop();
  }

  Future<void> _hangUp() async {
    await _stopScreenShare();
    if (_callId != null) await AppState.instance.endVoiceCall(_callId!);
    await _finish('Call ended');
  }

  @override
  void dispose() {
    _poll?.cancel();
    _tick?.cancel();
    _localRenderer.dispose();
    _remoteRenderer.dispose();
    _screenStream?.getTracks().forEach((t) => t.stop());
    ScreenShareService.stop();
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
    // A shared screen gets a real video area in voice calls too; the
    // old build only ever rendered remote video for video calls.
    final showVideoArea =
        widget.video || _sharingScreen || _remoteSharingScreen;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && !_ended) _hangUp();
      },
      child: Scaffold(
        backgroundColor: HamnaColors.navy,
        body: SafeArea(
          child: Column(
            children: [
              if (_boardOpen)
                Expanded(child: _board())
              else if (showVideoArea)
                Expanded(
                  child: Stack(
                    children: [
                      Positioned.fill(
                        child:
                            _remoteSharingScreen &&
                                _remote != null &&
                                _remoteVideoTrack != null
                            ? RTCVideoView(
                                _remoteRenderer,
                                // Contain, never Cover: lesson text at the
                                // edges of a shared screen must not crop.
                                objectFit: RTCVideoViewObjectFit
                                    .RTCVideoViewObjectFitContain,
                              )
                            : _sharingScreen && _screenStream != null
                            ? RTCVideoView(
                                _localRenderer,
                                mirror: false,
                                objectFit: RTCVideoViewObjectFit
                                    .RTCVideoViewObjectFitContain,
                              )
                            : widget.video &&
                                  _remote != null &&
                                  _remoteVideoTrack != null
                            ? RTCVideoView(
                                _remoteRenderer,
                                objectFit: RTCVideoViewObjectFit
                                    .RTCVideoViewObjectFitCover,
                              )
                            : Center(
                                child: Column(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(
                                      _remoteSharingScreen
                                          ? Icons.screen_share
                                          : Icons.videocam,
                                      color: Colors.white54,
                                      size: 64,
                                    ),
                                    const SizedBox(height: 12),
                                    Text(
                                      tr(
                                        _remoteSharingScreen
                                            ? 'Waiting for the shared screen…'
                                            : 'Waiting for the other camera…',
                                      ),
                                      style: const TextStyle(
                                        color: Colors.white70,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                      ),
                      if (widget.video && !_sharingScreen)
                        Positioned(
                          right: 12,
                          top: 12,
                          width: 110,
                          height: 150,
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(12),
                            child: _cameraOn && _local != null
                                ? RTCVideoView(
                                    _localRenderer,
                                    mirror: true,
                                    objectFit: RTCVideoViewObjectFit
                                        .RTCVideoViewObjectFitCover,
                                  )
                                : Container(
                                    color: Colors.black,
                                    child: const Icon(
                                      Icons.videocam_off,
                                      color: Colors.white54,
                                    ),
                                  ),
                          ),
                        ),
                      if (_sharingScreen || _remoteSharingScreen)
                        Positioned(
                          left: 12,
                          top: 12,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              if (_sharingScreen)
                                Chip(
                                  avatar: const Icon(
                                    Icons.screen_share,
                                    size: 16,
                                  ),
                                  label: Text(
                                    tr('You are sharing your screen'),
                                  ),
                                ),
                              if (_remoteSharingScreen)
                                Chip(
                                  avatar: const Icon(
                                    Icons.screen_share,
                                    size: 16,
                                  ),
                                  label: Text(
                                    tr(
                                      'The other person is sharing their screen',
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
                    ],
                  ),
                )
              else
                const Spacer(),
              if (!showVideoArea && !_boardOpen)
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
              const SizedBox(height: 12),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Text(
                  widget.otherName,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 24,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
              const SizedBox(height: 4),
              Text(
                tr(_duration.isEmpty ? _status : _duration),
                style: const TextStyle(color: Colors.white70, fontSize: 16),
              ),
              if (_recording) ...[
                const SizedBox(height: 6),
                Chip(
                  avatar: const Icon(
                    Icons.fiber_manual_record,
                    color: Colors.red,
                    size: 16,
                  ),
                  label: Text(tr('Recording')),
                ),
              ],
              if (!showVideoArea && !_boardOpen) const Spacer(),
              const SizedBox(height: 12),
              // Same clearly labelled controls for teacher and student,
              // voice and video, board open or closed. Share Screen is
              // first, then Mute; the wrap cannot clip on a narrow phone.
              CallControls(
                video: widget.video,
                muted: _muted,
                cameraOn: _cameraOn,
                sharingScreen: _sharingScreen,
                screenShareBusy: _screenShareBusy,
                boardOpen: _boardOpen,
                speakerOn: _speaker,
                onShareScreen: _shareScreen,
                onToggleMute: () async {
                  _muted = !_muted;
                  _local?.getAudioTracks().forEach((t) => t.enabled = !_muted);
                  if (mounted) setState(() {});
                  // flutter_webrtc INPUT samples are the raw microphone,
                  // before track mute. Stop/start the local-voice part
                  // so muted speech is not recorded.
                  if (_recording && _muted) {
                    await _stopRecordingPart(_localVoicePart);
                    _localVoicePart = null;
                  } else if (_recording && !_muted) {
                    _localVoicePart ??= await _startRecordingPart(
                      'local_voice',
                      audioChannel: RecorderAudioChannel.INPUT,
                    );
                  }
                },
                onToggleCamera: () {
                  _cameraOn = !_cameraOn;
                  _local?.getVideoTracks().forEach(
                    (t) => t.enabled = _cameraOn,
                  );
                  setState(() {});
                },
                onSwitchCamera: () async {
                  final track = _local?.getVideoTracks().firstOrNull;
                  if (track == null || _sharingScreen) {
                    _callSnack(
                      _sharingScreen
                          ? 'Stop sharing your screen before switching camera.'
                          : 'Camera is not available in this call.',
                      error: true,
                    );
                    return;
                  }
                  try {
                    await Helper.switchCamera(track);
                  } catch (_) {
                    _callSnack('Camera could not be switched.', error: true);
                  }
                },
                onToggleWhiteboard: () =>
                    setState(() => _boardOpen = !_boardOpen),
                onShareFile: _shareFile,
                onAddPerson: _showAddPerson,
                onToggleSpeaker: () async {
                  final wanted = !_speaker;
                  try {
                    await Helper.setSpeakerphoneOn(wanted);
                    _speaker = wanted;
                  } catch (_) {
                    _callSnack('Speaker could not be changed.', error: true);
                  }
                  if (mounted) setState(() {});
                },
                onReport: _reportActivity,
                onEndCall: _hangUp,
              ),
              const SizedBox(height: 20),
            ],
          ),
        ),
      ),
    );
  }
}

/// Full-screen incoming call that RINGS (phone ringtone + vibration)
/// until answered, declined, the caller hangs up, or 60 seconds pass.
/// Detection is the existing in-app poll, so this needs the app
/// process running; a killed app needs FCM (not configured).
Future<void> showIncomingCall(
  BuildContext context,
  Map<String, dynamic> call,
) async {
  final name = '${call['caller_name'] ?? 'HAMNA user'}';
  final callId = '${call['call_id']}';
  final video = call['call_type'] == 'video';
  final accept = await Navigator.of(context).push<bool>(
    MaterialPageRoute(
      fullscreenDialog: true,
      builder: (_) =>
          _IncomingCallScreen(name: name, callId: callId, video: video),
    ),
  );
  await CallAlertsService.stopRinging();
  if (accept == true && context.mounted) {
    await Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => VoiceCallScreen(
          otherName: name,
          isCaller: false,
          existingCallId: callId,
          video: video,
        ),
      ),
    );
  } else if (accept == false) {
    await AppState.instance.respondVoiceCall(callId, false);
  }
  // accept == null: caller ended it or it timed out — nothing to send.
}

class _IncomingCallScreen extends StatefulWidget {
  final String name;
  final String callId;
  final bool video;
  const _IncomingCallScreen({
    required this.name,
    required this.callId,
    required this.video,
  });

  @override
  State<_IncomingCallScreen> createState() => _IncomingCallScreenState();
}

class _IncomingCallScreenState extends State<_IncomingCallScreen> {
  Timer? _watch;
  bool _done = false;

  @override
  void initState() {
    super.initState();
    CallAlertsService.startRinging();
    final startedAt = DateTime.now();
    _watch = Timer.periodic(const Duration(seconds: 2), (_) async {
      if (_done) return;
      if (DateTime.now().difference(startedAt).inSeconds >= 60) {
        return _close(null);
      }
      try {
        final status = await AppState.instance.voiceCallStatus(widget.callId);
        if (status == 'ended' || status == 'missed' || status == 'declined') {
          _close(null);
        }
      } catch (_) {
        // Keep ringing; the 60-second cap still applies.
      }
    });
  }

  void _close(bool? accept) {
    if (_done) return;
    _done = true;
    _watch?.cancel();
    CallAlertsService.stopRinging();
    if (mounted) Navigator.of(context).pop(accept);
  }

  @override
  void dispose() {
    _watch?.cancel();
    CallAlertsService.stopRinging();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      child: Scaffold(
        backgroundColor: HamnaColors.navy,
        body: SafeArea(
          child: Column(
            children: [
              const Spacer(),
              CircleAvatar(
                radius: 56,
                backgroundColor: HamnaColors.goldSoft,
                child: Text(
                  widget.name.trim().isEmpty
                      ? '?'
                      : widget.name.trim()[0].toUpperCase(),
                  style: const TextStyle(
                    fontSize: 44,
                    fontWeight: FontWeight.w800,
                    color: HamnaColors.navy,
                  ),
                ),
              ),
              const SizedBox(height: 20),
              Text(
                widget.name,
                textAlign: TextAlign.center,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 26,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                tr(
                  widget.video ? 'Incoming video call' : 'Incoming voice call',
                ),
                style: const TextStyle(color: Colors.white70, fontSize: 16),
              ),
              const Spacer(),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                children: [
                  Column(
                    children: [
                      FloatingActionButton.large(
                        heroTag: 'decline-call',
                        backgroundColor: Colors.red,
                        onPressed: () => _close(false),
                        child: const Icon(Icons.call_end, color: Colors.white),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        tr('Decline'),
                        style: const TextStyle(color: Colors.white70),
                      ),
                    ],
                  ),
                  Column(
                    children: [
                      FloatingActionButton.large(
                        heroTag: 'answer-call',
                        backgroundColor: HamnaColors.green,
                        onPressed: () => _close(true),
                        child: Icon(
                          widget.video ? Icons.videocam : Icons.call,
                          color: Colors.white,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        tr('Answer'),
                        style: const TextStyle(color: Colors.white70),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 56),
            ],
          ),
        ),
      ),
    );
  }
}

class _BoardPainter extends CustomPainter {
  final List<_Stroke> strokes;
  final _Stroke? current;
  final double scroll;
  const _BoardPainter(this.strokes, this.current, this.scroll);

  @override
  void paint(Canvas canvas, Size size) {
    for (final stroke in [...strokes, if (current != null) current!]) {
      final paint = Paint()
        ..color = stroke.highlight
            ? stroke.color.withValues(alpha: 0.35)
            : stroke.color
        ..strokeWidth = stroke.width
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round
        ..style = PaintingStyle.stroke;
      final pts = stroke.points
          .map(
            (pt) => Offset(pt.dx * size.width, (pt.dy - scroll) * size.height),
          )
          .toList();
      if (pts.length == 1) {
        canvas.drawCircle(
          pts.first,
          stroke.width / 2,
          paint..style = PaintingStyle.fill,
        );
      } else {
        final path = Path()..moveTo(pts.first.dx, pts.first.dy);
        for (final pt in pts.skip(1)) {
          path.lineTo(pt.dx, pt.dy);
        }
        canvas.drawPath(path, paint);
      }
    }
  }

  @override
  bool shouldRepaint(_BoardPainter old) => true;
}
