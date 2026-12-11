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
import '../permissions_service.dart';
import '../file_picker_service.dart';
import '../share_service.dart';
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
  MediaRecorder? _recorder;
  bool _recording = false;
  DateTime? _recordStartedAt;
  String? _recordPath;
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
  MediaStream? _screenStream;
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
      });
      for (final track in _local!.getTracks()) {
        final sender = await _pc!.addTrack(track, _local!);
        if (track.kind == 'video') _videoSender = sender;
      }
      void showRemote(MediaStream stream) {
        _remote = stream;
        for (final track in stream.getTracks()) {
          track.enabled = true;
        }
        _remoteRenderer.srcObject = stream;
        if (mounted) setState(() {});
      }

      _pc!.onTrack = (event) {
        if (event.streams.isNotEmpty) showRemote(event.streams.first);
      };
      // Older Android WebRTC paths deliver the remote stream here
      // instead of onTrack; without this the other camera is blank.
      _pc!.onAddStream = showRemote;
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
        if (s['kind'] == 'offer' &&
            !widget.isCaller &&
            _pc!.signalingState !=
                RTCSignalingState.RTCSignalingStateHaveRemoteOffer) {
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
        } else if (s['kind'] == 'answer' &&
            widget.isCaller &&
            _pc!.signalingState ==
                RTCSignalingState.RTCSignalingStateHaveLocalOffer) {
          await _pc!.setRemoteDescription(
            RTCSessionDescription(payload['sdp'], payload['type']),
          );
          _remoteSet = true;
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

  Future<void> _shareScreen() async {
    try {
      if (_sharingScreen) {
        final cam = _local?.getVideoTracks().firstOrNull;
        if (cam != null) await _videoSender?.replaceTrack(cam);
        _screenStream?.getTracks().forEach((t) => t.stop());
        _screenStream = null;
        _sharingScreen = false;
      } else {
        _screenStream = await navigator.mediaDevices.getDisplayMedia({
          'video': true,
          'audio': false,
        });
        final track = _screenStream!.getVideoTracks().firstOrNull;
        if (track == null || _videoSender == null) {
          throw StateError('Screen share is not available on this device.');
        }
        await _videoSender!.replaceTrack(track);
        _sharingScreen = true;
        _boardOpen = false;
      }
      if (mounted) setState(() {});
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(tr('Screen share could not start: $e')),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  Future<void> _shareFile() async {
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
                icon: const Icon(Icons.screen_share),
                tooltip: tr('Share screen'),
                onPressed: _shareScreen,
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

  Future<void> _startRecording() async {
    if (_recording) return;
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

  Future<void> _reportActivity() async {
    if (_callId == null) return;
    try {
      await AppState.instance.reportCallActivity(_callId!);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(tr('Reported to the academy office.'))),
        );
      }
    } catch (_) {}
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
    _screenStream?.getTracks().forEach((t) => t.stop());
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
            if (_boardOpen)
              Expanded(child: _board())
            else if (widget.video) ...[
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
                          : Center(
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                    Icons.videocam,
                                    color: Colors.white54,
                                    size: 64,
                                  ),
                                  const SizedBox(height: 12),
                                  Text(
                                    tr('Waiting for the other camera…'),
                                    style: const TextStyle(
                                      color: Colors.white70,
                                    ),
                                  ),
                                ],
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
            if (!widget.video && !_boardOpen)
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
            if (!widget.video && !_boardOpen) const Spacer(),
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
                  onPressed: _reportActivity,
                  icon: const Icon(Icons.flag_outlined),
                  tooltip: tr('Report activity'),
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
                  onPressed: () => setState(() => _boardOpen = !_boardOpen),
                  icon: const Icon(Icons.draw),
                  tooltip: tr('Whiteboard'),
                ),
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
