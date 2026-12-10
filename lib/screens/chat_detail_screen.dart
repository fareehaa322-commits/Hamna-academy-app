// HAMNA Academy — Chat detail screen (privacy-filtered messaging).
// SPEC v2: text, pictures (gallery), files, voice messages, live-location
// sharing, free-messaging quota banner + subscribe prompt, class schedule
// inside the chat, and "fee agreed in chat" for teachers.
// Phone numbers are NEVER allowed in chat — the privacy filter blocks them
// in message text, captions and file names (hard limit).
import 'dart:async';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import '../localization.dart';
import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../file_picker_service.dart';
import '../permissions_service.dart';
import 'points_wallet_screen.dart';
import 'voice_call_screen.dart';

class ChatDetailScreen extends StatefulWidget {
  final String conversationId;
  const ChatDetailScreen({super.key, required this.conversationId});

  @override
  State<ChatDetailScreen> createState() => _ChatDetailScreenState();
}

class _ChatDetailScreenState extends State<ChatDetailScreen> {
  final _ctrl = TextEditingController();
  bool _recording = false;
  int _recordSeconds = 0;
  Timer? _recordTimer;
  String? _playingMessageId;
  Timer? _playbackTimer;
  Timer? _refreshTimer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      AppState.instance.refreshChatBackend(widget.conversationId);
    });
    _refreshTimer = Timer.periodic(
      const Duration(seconds: 20),
      (_) => AppState.instance.refreshChatBackend(widget.conversationId),
    );
  }

  @override
  void dispose() {
    _refreshTimer?.cancel();
    _recordTimer?.cancel();
    _playbackTimer?.cancel();
    if (_recording) DeviceService.cancelVoiceRecording();
    DeviceService.stopVoicePlayback();
    _ctrl.dispose();
    super.dispose();
  }

  String _presenceLabel(ChatCounterpartProfile profile) {
    if (profile.isOnline) return tr('Online');
    final seen = profile.lastSeenAt?.toLocal();
    if (seen == null) return tr('Last seen recently');
    final now = DateTime.now();
    final sameDay = seen.year == now.year && seen.month == now.month && seen.day == now.day;
    final yesterday = now.subtract(const Duration(days: 1));
    final wasYesterday = seen.year == yesterday.year &&
        seen.month == yesterday.month && seen.day == yesterday.day;
    if (sameDay) return '${tr('Last seen today at')} ${fmtTime(seen)}';
    if (wasYesterday) return '${tr('Last seen yesterday at')} ${fmtTime(seen)}';
    return '${tr('Last seen')} ${fmtDate(seen)} ${fmtTime(seen)}';
  }

  ChatCounterpartProfile _fallbackProfile(Conversation conv, AppUser other) {
    final state = AppState.instance;
    final student = state.students.where((x) => x.userId == other.id).firstOrNull;
    final teacher = state.teachers.where((x) => x.userId == other.id).firstOrNull;
    return ChatCounterpartProfile(
      conversationId: conv.backendId ?? conv.id,
      userId: other.backendId ?? other.id,
      publicId: other.publicId ?? '',
      name: other.name,
      role: other.role,
      country: other.country,
      timezone: other.timezone,
      preferredLanguage: other.preferredLanguage,
      profilePhoto: other.profilePhoto,
      lastSeenAt: other.lastSeenAt,
      isOnline: other.lastSeenAt != null &&
          DateTime.now().difference(other.lastSeenAt!).inSeconds < 90,
      course: student?.course ?? teacher?.courses.join(', ') ?? '',
      age: student?.age,
      preferredTiming: student?.preferredTiming ?? '',
      bio: teacher?.bio ?? '',
      experienceYears: (teacher?.experienceYears ?? 0).toDouble(),
      teachingLanguages: teacher?.languages ?? const [],
    );
  }

  void _showProfile(ChatCounterpartProfile profile) {
    final me = AppState.instance.currentUser;
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(children: [
                CircleAvatar(
                  radius: 30,
                  backgroundColor: HamnaColors.navy,
                  child: Text(
                    profile.name.trim().isEmpty ? '?' : profile.name.trim()[0].toUpperCase(),
                    style: const TextStyle(color: Colors.white, fontSize: 24, fontWeight: FontWeight.w800),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(profile.name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                    Text(_presenceLabel(profile), style: TextStyle(color: profile.isOnline ? Colors.green : Colors.grey)),
                  ],
                )),
              ]),
              const SizedBox(height: 18),
              ElevatedButton.icon(
                onPressed: () {
                  Navigator.pop(ctx);
                  Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => VoiceCallScreen(
                      otherName: profile.name,
                      isCaller: true,
                      calleeBackendId: profile.userId,
                      conversationBackendId: profile.conversationId,
                    ),
                  ));
                },
                icon: const Icon(Icons.call),
                label: Text(tr('Voice call')),
              ),
              const SizedBox(height: 8),
              ElevatedButton.icon(
                onPressed: () {
                  Navigator.pop(ctx);
                  Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => VoiceCallScreen(
                      otherName: profile.name,
                      isCaller: true,
                      calleeBackendId: profile.userId,
                      conversationBackendId: profile.conversationId,
                      video: true,
                    ),
                  ));
                },
                icon: const Icon(Icons.videocam),
                label: Text(tr('Video call')),
              ),
              const SizedBox(height: 8),
              _profileRow(Icons.badge_outlined, profile.role == Role.student ? 'Student ID' : 'Teacher ID', profile.publicId),
              _profileRow(Icons.person_outline, 'Role', roleLabel(profile.role)),
              _profileRow(Icons.school_outlined, profile.role == Role.student ? 'Studying' : 'Teaching', profile.course),
              if (profile.age != null) _profileRow(Icons.cake_outlined, 'Age', '${profile.age}'),
              _profileRow(Icons.public, 'Country', profile.country),
              _profileRow(Icons.language, 'Language', profile.preferredLanguage),
              if (profile.preferredTiming.isNotEmpty)
                _profileRow(Icons.schedule, 'Preferred timing', profile.preferredTiming),
              if (profile.headline.isNotEmpty)
                _profileRow(Icons.work_outline, 'Headline', profile.headline),
              if (profile.bio.isNotEmpty)
                _profileRow(Icons.info_outline, 'About', profile.bio),
              if (profile.experienceYears > 0)
                _profileRow(Icons.star_outline, 'Experience', '${profile.experienceYears.toStringAsFixed(profile.experienceYears % 1 == 0 ? 0 : 1)} ${tr('years')}'),
              if (profile.teachingLanguages.isNotEmpty)
                _profileRow(Icons.translate, 'Teaching languages', profile.teachingLanguages.join(', ')),
              const Divider(height: 28),
              _profileRow(Icons.access_time, 'Your local time', '${fmtTime(DateTime.now())}${me == null || me.timezone.isEmpty ? '' : ' (${me.timezone})'}'),
              _profileRow(Icons.access_time_filled, 'Their local time',
                  profile.localTime == null ? profile.timezone : '${profile.localTime} (${profile.timezone})'),
            ],
          ),
        ),
      ),
    );
  }

  Widget _profileRow(IconData icon, String label, String value) {
    if (value.trim().isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Icon(icon, size: 20, color: HamnaColors.navy),
        const SizedBox(width: 12),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(tr(label), style: const TextStyle(fontSize: 12, color: Colors.grey, fontWeight: FontWeight.w700)),
          Text(tr(value), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
        ])),
      ]),
    );
  }

  Future<void> _showBlocked(String reason) async {
    final quota = reason.contains('Insufficient points');
    final limit = reason.contains('Message limit');
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Row(
          children: [
            Icon(Icons.warning_amber, color: HamnaColors.amber),
            const SizedBox(width: 8),
            Text(tr(quota || limit ? 'Messaging locked' : 'Message blocked')),
          ],
        ),
        content: Text(tr(quota
              ? '$reason\n\nTeachers can buy points from the Points Wallet. A new chat costs the configured points.'
              : limit
                  ? '$reason\n\nStudents can send unlimited messages. A student reply unlocks more teacher messages.'
                  : '$reason\n\nFor everyone\'s safety, chats show names only. Please remove any phone numbers, email addresses or links and try again.'),
        ),
        actions: [
          if (quota)
            ElevatedButton(
              onPressed: () {
                Navigator.pop(ctx);
                Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => const PointsWalletScreen()));
              },
              child: Text(tr('Points Wallet')),
            ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx),
            child: Text(tr(quota || limit ? 'Later' : 'Edit message')),
          ),
        ],
      ),
    );
  }

  Future<void> _send() async {
    final user = AppState.instance.currentUser;
    final text = _ctrl.text.trim();
    if (user == null || text.isEmpty) return;
    final check = await AppState.instance
        .sendMessageBackend(widget.conversationId, user.id, text);
    if (check.blocked) {
      await _showBlocked(check.reason);
      return;
    }
    _ctrl.clear();
  }

  Future<void> _toggleVoiceRecording() async {
    final user = AppState.instance.currentUser;
    if (user == null) return;
    if (!_recording) {
      final permissions = await PermissionsService.request(['microphone']);
      if (permissions['microphone'] != true) {
        if (mounted) {
          showSnack(context,
              tr('Microphone permission is needed for voice messages.'),
              error: true);
        }
        return;
      }
      final started = await DeviceService.startVoiceRecording();
      if (!started) {
        if (mounted) {
          showSnack(context, tr('Voice recording failed.'), error: true);
        }
        return;
      }
      setState(() {
        _recording = true;
        _recordSeconds = 0;
      });
      _recordTimer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (mounted) setState(() => _recordSeconds++);
      });
      return;
    }

    _recordTimer?.cancel();
    final result = await DeviceService.stopVoiceRecording();
    if (mounted) setState(() => _recording = false);
    final bytes = result?['bytes'];
    final duration = (result?['seconds'] as num?)?.toInt() ?? _recordSeconds;
    if (bytes is! List<int> || bytes.isEmpty) {
      if (mounted) {
        showSnack(context, tr('Voice recording failed.'), error: true);
      }
      return;
    }
    final check = await AppState.instance.sendVoiceBackend(
      widget.conversationId,
      user.id,
      Uint8List.fromList(bytes),
      duration < 1 ? 1 : duration,
    );
    if (check.blocked) {
      await _showBlocked(check.reason);
      return;
    }
    if (mounted) showSnack(context, tr('Voice message sent.'));
  }

  Future<void> _cancelVoiceRecording() async {
    _recordTimer?.cancel();
    await DeviceService.cancelVoiceRecording();
    if (mounted) {
      setState(() {
        _recording = false;
        _recordSeconds = 0;
      });
    }
  }

  Future<void> _toggleVoicePlayback(ChatMessage message) async {
    if (_playingMessageId == message.id) {
      await DeviceService.stopVoicePlayback();
      _playbackTimer?.cancel();
      if (mounted) setState(() => _playingMessageId = null);
      return;
    }
    try {
      final bytes = await AppState.instance.downloadVoiceMessage(message);
      final started = await DeviceService.playVoiceBytes(bytes);
      if (!started) throw StateError('playback failed');
      _playbackTimer?.cancel();
      if (mounted) setState(() => _playingMessageId = message.id);
      final seconds = (message.durationSeconds ?? 1).clamp(1, 3600);
      _playbackTimer = Timer(Duration(seconds: seconds), () {
        if (mounted) setState(() => _playingMessageId = null);
      });
    } catch (_) {
      if (mounted) {
        showSnack(context, tr('Voice message could not be played.'),
            error: true);
      }
    }
  }

  Future<void> _sendAttachment(ChatMessageKind kind) async {
    if (kind == ChatMessageKind.voice) {
      await _toggleVoiceRecording();
      return;
    }
    final user = AppState.instance.currentUser;
    if (user == null) return;
    final caption = _ctrl.text.trim();
    final name = await FilePickerService.pickFile();
    if (name == null) {
      if (mounted) showSnack(context, tr('No file selected.'), error: true);
      return;
    }
    final check = await AppState.instance.sendAttachmentBackend(
      widget.conversationId,
      user.id,
      kind,
      name,
      caption: caption,
    );
    if (check.blocked) {
      await _showBlocked(check.reason);
      return;
    }
    _ctrl.clear();
    if (mounted) {
      showSnack(context,
          tr(kind == ChatMessageKind.image ? 'Photo sent.' : 'File sent.'));
    }
  }

  Future<void> _shareLiveLocation() async {
    final user = AppState.instance.currentUser;
    if (user == null) return;
    final minutes = await showDialog<int>(
      context: context,
      builder: (ctx) => SimpleDialog(
        title: Text(tr('Share live location')),
        children: [
          for (final m in [15, 60, 480])
            SimpleDialogOption(
              onPressed: () => Navigator.pop(ctx, m),
              child: Text(tr(m == 480 ? '8 hours' : '$m minutes')),
            ),
        ],
      ),
    );
    if (minutes == null) return;
    final loc = await DeviceService.currentLocation();
    if (loc == null) {
      if (mounted) {
        showSnack(context,
            'Location unavailable. Allow location permission and turn on GPS.',
            error: true);
      }
      return;
    }
    final check = await AppState.instance.sendLiveLocationBackend(
      widget.conversationId,
      user.id,
      latitude: loc['lat'] ?? 0,
      longitude: loc['lng'] ?? 0,
      minutes: minutes,
    );
    if (check.blocked) {
      await _showBlocked(check.reason);
      return;
    }
    if (mounted) {
      showSnack(context,
          'Live location shared for ${minutes >= 60 ? '${minutes ~/ 60} hour(s)' : '$minutes minutes'}.');
    }
  }

  Future<void> _agreeFeeInChat(AppUser teacher, AppUser student) async {
    final feeCtrl = TextEditingController(
        text: AppState.instance
            .effectiveFeeFor(student.id, teacher.id)
            .toStringAsFixed(0));
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(tr('Set fee agreed in chat')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(tr('Agree a monthly fee with ${student.name} here. It goes live immediately and you can change it any time from your portal.')),
            const SizedBox(height: 12),
            TextField(
              controller: feeCtrl,
              keyboardType:
                  const TextInputType.numberWithOptions(decimal: true),
              decoration: InputDecoration(
                labelText: tr('Monthly fee (USD \$)'),
                prefixText: tr('\$ '),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: Text(tr('Cancel'))),
          ElevatedButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: Text(tr('Set fee — live now'))),
        ],
      ),
    );
    if (ok != true) return;
    final fee = double.tryParse(feeCtrl.text.trim());
    if (fee == null) {
      if (mounted) {
        showSnack(context, 'Enter a valid fee amount.', error: true);
      }
      return;
    }
    final saved =
        AppState.instance.setStudentFee(teacher.id, student.id, fee);
    if (mounted) {
      showSnack(
          context,
          saved
              ? 'Fee set: \$${fee.toStringAsFixed(2)}/month for ${student.name} — live now.'
              : 'Could not set the fee. Check the amount (0–10000).',
          error: !saved);
    }
  }

  void _onLongPress(BuildContext context, String messageId) {
    final user = AppState.instance.currentUser;
    if (user == null) return;
    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.flag, color: HamnaColors.red),
              title: Text(tr('Report message')),
              subtitle:
                  Text(tr('Flag this message for academy review.')),
              onTap: () async {
                Navigator.pop(ctx);
                final ok = await showConfirm(
                  context,
                  'Report message',
                  'Report this message as inappropriate content? The academy will review it.',
                );
                if (ok == true && context.mounted) {
                  AppState.instance.reportMessage(messageId,
                      widget.conversationId, user.id, 'Inappropriate content');
                  showSnack(context,
                      'Message reported. The academy will review it.');
                }
              },
            ),
            ListTile(
              leading: const Icon(Icons.close),
              title: Text(tr('Cancel')),
              onTap: () => Navigator.pop(ctx),
            ),
          ],
        ),
      ),
    );
  }

  Widget _messageBubble(ChatMessage m, AppUser user) {
    final mine = m.senderId == user.id;
    final sender = AppState.instance.userById(m.senderId);
    final icon = switch (m.kind) {
      ChatMessageKind.image => Icons.photo,
      ChatMessageKind.file => Icons.attach_file,
      ChatMessageKind.voice => Icons.mic,
      ChatMessageKind.location => Icons.location_on,
      ChatMessageKind.text => null,
    };
    final label = switch (m.kind) {
      ChatMessageKind.image => 'Photo',
      ChatMessageKind.file => 'File',
      ChatMessageKind.voice =>
        'Voice message • ${m.durationSeconds ?? 0}s',
      ChatMessageKind.location => m.isLocationLive
          ? 'Live location • live until ${fmtTime(m.liveUntil!)}'
          : 'Live location • ended',
      ChatMessageKind.text => null,
    };
    return Align(
      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
      child: GestureDetector(
        onLongPress: () => _onLongPress(context, m.id),
        child: Container(
          constraints: BoxConstraints(
              maxWidth: MediaQuery.of(context).size.width * 0.75),
          margin: const EdgeInsets.symmetric(vertical: 4),
          padding:
              const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            color: mine ? HamnaColors.navy : Colors.white,
            borderRadius: BorderRadius.circular(14),
            border: mine
                ? null
                : Border.all(color: HamnaColors.cardBorder),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (!mine)
                Text(sender.name,
                    style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: HamnaColors.gold)),
              if (icon != null)
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (m.kind == ChatMessageKind.voice)
                      IconButton(
                        tooltip: tr(_playingMessageId == m.id
                            ? 'Stop voice message'
                            : 'Play voice message'),
                        visualDensity: VisualDensity.compact,
                        padding: EdgeInsets.zero,
                        constraints: const BoxConstraints(),
                        onPressed: () => _toggleVoicePlayback(m),
                        icon: Icon(
                          _playingMessageId == m.id
                              ? Icons.stop_circle
                              : Icons.play_circle_fill,
                          size: 30,
                          color: mine ? Colors.white : HamnaColors.navy,
                        ),
                      )
                    else
                      Icon(icon,
                          size: 16,
                          color: mine ? Colors.white70 : HamnaColors.navy),
                    const SizedBox(width: 6),
                    Flexible(
                      child: Text(label ?? '',
                          style: TextStyle(
                              fontWeight: FontWeight.w700,
                              color: mine
                                  ? Colors.white
                                  : HamnaColors.textDark)),
                    ),
                  ],
                ),
              if (m.kind == ChatMessageKind.location)
                Text(tr('Lat ${m.latitude?.toStringAsFixed(4)}, Lng ${m.longitude?.toStringAsFixed(4)}'),
                    style: TextStyle(
                        fontSize: 12,
                        color: mine ? Colors.white70 : Colors.grey)),
              if (m.attachmentName != null &&
                  m.kind != ChatMessageKind.location &&
                  m.kind != ChatMessageKind.voice)
                Text(m.attachmentName!,
                    style: TextStyle(
                        fontSize: 12,
                        color: mine ? Colors.white70 : Colors.grey)),
              if (m.text.isNotEmpty)
                Text(m.text,
                    style: TextStyle(
                        color:
                            mine ? Colors.white : HamnaColors.textDark)),
              const SizedBox(height: 2),
              Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(fmtTime(m.time),
                      style: TextStyle(
                          fontSize: 10,
                          color: mine ? Colors.white70 : Colors.grey)),
                  if (mine) ...[
                    const SizedBox(width: 4),
                    Icon(
                      m.isDelivered ? Icons.done_all : Icons.done,
                      size: 15,
                      color: m.isRead ? const Color(0xFF53BDEB) : Colors.white70,
                      semanticLabel: tr(m.isRead
                          ? 'Read'
                          : m.isDelivered
                              ? 'Delivered'
                              : 'Sent'),
                    ),
                  ],
                  if (m.reported) ...[
                    const SizedBox(width: 6),
                    const Icon(Icons.flag, size: 12, color: Colors.red),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final user = state.currentUser;
        final conv = state.conversations
            .where((c) => c.id == widget.conversationId)
            .firstOrNull;
        if (user == null || conv == null) {
          return Scaffold(
            appBar: AppBar(title: Text(tr('Chat'))),
            body: Center(child: Text(tr('Chat not found.'))),
          );
        }
        final others =
            conv.participantIds.where((id) => id != user.id).toList();
        final title = others.isEmpty
            ? conv.title
            : state.userById(others.first).name;
        final msgs = state.messagesFor(widget.conversationId);
        final remaining =
            state.messagesRemainingInConversation(widget.conversationId);
        final locked = conv.status != 'open' ||
            (user.role == Role.teacher && remaining <= 0);
        final other = others.isEmpty ? null : state.userById(others.first);
        final profile = other == null
            ? null
            : state.chatCounterpartFor(conv) ?? _fallbackProfile(conv, other);
        final isTeacherChat = user.role == Role.teacher &&
            other != null &&
            other.role == Role.student;
        // Upcoming classes for this pair, shown inside the chat (SPEC v2).
        final pairClasses = state.classes
            .where((c) =>
                c.status == ClassStatus.scheduled &&
                ((c.teacherId == user.id &&
                        other != null &&
                        c.studentId == other.id) ||
                    (other != null &&
                        c.teacherId == other.id &&
                        c.studentId == user.id)))
            .toList()
          ..sort((a, b) => a.dateTime.compareTo(b.dateTime));
        final upcoming = pairClasses.take(3).toList();

        return Scaffold(
          appBar: AppBar(
            title: profile == null
                ? Text(title)
                : InkWell(
                    onTap: () => _showProfile(profile),
                    child: Row(children: [
                      CircleAvatar(
                        radius: 19,
                        backgroundColor: HamnaColors.goldSoft,
                        child: Text(
                          profile.name.trim().isEmpty ? '?' : profile.name.trim()[0].toUpperCase(),
                          style: const TextStyle(color: HamnaColors.navy, fontWeight: FontWeight.w800),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(profile.name, maxLines: 1, overflow: TextOverflow.ellipsis,
                              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                          Text(
                            [
                              _presenceLabel(profile),
                              if (profile.publicId.isNotEmpty) profile.publicId,
                              if (profile.course.isNotEmpty) tr(profile.course),
                            ].join(' • '),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 11.5,
                              color: profile.isOnline ? Colors.green.shade700 : Colors.grey.shade700,
                            ),
                          ),
                        ],
                      )),
                    ]),
                  ),
            actions: [
              if (other != null && other.backendId != null)
                IconButton(
                  tooltip: tr('Voice call'),
                  icon: const Icon(Icons.call),
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => VoiceCallScreen(
                        otherName: other.name,
                        isCaller: true,
                        calleeBackendId: other.backendId,
                        conversationBackendId: conv.backendId,
                      ),
                    ),
                  ),
                ),
              if (other != null && other.backendId != null)
                IconButton(
                  tooltip: tr('Video call'),
                  icon: const Icon(Icons.videocam),
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => VoiceCallScreen(
                        otherName: other.name,
                        isCaller: true,
                        calleeBackendId: other.backendId,
                        conversationBackendId: conv.backendId,
                        video: true,
                      ),
                    ),
                  ),
                ),
              if (isTeacherChat)
                IconButton(
                  tooltip: tr('Set fee agreed in chat'),
                  icon: const Icon(Icons.attach_money),
                  onPressed: () => _agreeFeeInChat(user, other),
                ),
            ],
          ),
          body: Column(
            children: [
              if (true)
                Container(
                  width: double.infinity,
                  color: locked ? HamnaColors.red : HamnaColors.goldSoft,
                  padding: const EdgeInsets.symmetric(
                      horizontal: 12, vertical: 8),
                  child: Row(
                    children: [
                      Icon(
                          locked ? Icons.lock : Icons.message_outlined,
                          size: 16,
                          color: locked ? Colors.white : HamnaColors.navy),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          conv.status != 'open'
                              ? 'This chat is ${conv.status}. Start a new chat to continue.'
                              : user.role == Role.student
                                  ? tr('You can send unlimited messages.')
                                  : locked
                                      ? 'Message limit reached (${conv.messageLimit} messages). ${tr('Wait for the student to reply.')}'
                                      : 'You can send $remaining more messages. ${tr('A student reply resets this limit.')}',
                          style: TextStyle(
                              fontWeight: FontWeight.w700,
                              color: locked
                                  ? Colors.white
                                  : HamnaColors.navy),
                        ),
                      ),
                    ],
                  ),
                ),
              if (upcoming.isNotEmpty)
                Container(
                  width: double.infinity,
                  margin: const EdgeInsets.fromLTRB(12, 8, 12, 0),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: HamnaColors.goldSoft,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(Icons.schedule,
                              size: 16, color: HamnaColors.navy),
                          SizedBox(width: 6),
                          Text(tr('Upcoming classes'),
                              style: TextStyle(
                                  fontWeight: FontWeight.w800,
                                  color: HamnaColors.navy)),
                        ],
                      ),
                      const SizedBox(height: 6),
                      for (final c in upcoming)
                        Padding(
                          padding: const EdgeInsets.only(top: 2),
                          child: Text(tr('${c.course} — ${fmtDate(c.dateTime)} at ${fmtTime(c.dateTime)} (${c.timezone})'),
                            style: const TextStyle(fontSize: 13),
                          ),
                        ),
                    ],
                  ),
                ),
              Expanded(
                child: msgs.isEmpty
                    ? Center(
                        child: Text(tr('No messages yet. Say Assalamu Alaikum!'),
                            style: TextStyle(color: Colors.grey)))
                    : ListView.builder(
                        padding: const EdgeInsets.all(12),
                        itemCount: msgs.length,
                        itemBuilder: (context, i) =>
                            _messageBubble(msgs[i], user),
                      ),
              ),
              Container(
                padding: const EdgeInsets.fromLTRB(8, 8, 8, 12),
                color: Colors.white,
                child: Row(
                  children: [
                    IconButton(
                      tooltip: tr('Attach photo, file or voice message'),
                      icon: const Icon(Icons.attach_file),
                      onPressed: () {
                        showModalBottomSheet<void>(
                          context: context,
                          builder: (ctx) => SafeArea(
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                ListTile(
                                  leading: const Icon(Icons.photo),
                                  title: Text(tr('Photo from gallery')),
                                  subtitle: Text(tr('Choose a picture from your gallery.')),
                                  onTap: () {
                                    Navigator.pop(ctx);
                                    _sendAttachment(ChatMessageKind.image);
                                  },
                                ),
                                ListTile(
                                  leading: const Icon(Icons.insert_drive_file),
                                  title: Text(tr('File / attachment')),
                                  subtitle: Text(tr('Homework, notes, PDFs.')),
                                  onTap: () {
                                    Navigator.pop(ctx);
                                    _sendAttachment(ChatMessageKind.file);
                                  },
                                ),
                                ListTile(
                                  leading: const Icon(Icons.mic),
                                  title: Text(tr('Voice message')),
                                  subtitle: Text(tr('Tap to record, tap again to send.')),
                                  onTap: () {
                                    Navigator.pop(ctx);
                                    _toggleVoiceRecording();
                                  },
                                ),
                                ListTile(
                                  leading: const Icon(Icons.location_on),
                                  title: Text(tr('Share live location')),
                                  subtitle: Text(tr('Share your device location.')),
                                  onTap: () {
                                    Navigator.pop(ctx);
                                    _shareLiveLocation();
                                  },
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                    Expanded(
                      child: _recording
                          ? Row(children: [
                              const Icon(Icons.fiber_manual_record,
                                  color: Colors.red, size: 16),
                              const SizedBox(width: 6),
                              Expanded(
                                child: Text(
                                  '${tr('Recording')} $_recordSeconds s — ${tr('tap mic to send')}',
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w700),
                                ),
                              ),
                              IconButton(
                                tooltip: tr('Cancel recording'),
                                onPressed: _cancelVoiceRecording,
                                icon: const Icon(Icons.delete_outline),
                              ),
                            ])
                          : TextField(
                              controller: _ctrl,
                              decoration: InputDecoration(
                                  hintText: tr('Type a message…')),
                              textInputAction: TextInputAction.send,
                              onSubmitted: (_) => _send(),
                            ),
                    ),
                    IconButton.filled(
                      tooltip: tr(_recording
                          ? 'Stop and send voice message'
                          : 'Voice message'),
                      onPressed: _toggleVoiceRecording,
                      icon: Icon(_recording ? Icons.stop : Icons.mic),
                      style: IconButton.styleFrom(
                        backgroundColor:
                            _recording ? Colors.red : HamnaColors.navy,
                        foregroundColor: Colors.white,
                      ),
                    ),
                    const SizedBox(width: 6),
                    IconButton.filled(
                      tooltip: tr('Send message'),
                      onPressed: _recording ? null : _send,
                      icon: const Icon(Icons.send),
                      style: IconButton.styleFrom(
                          backgroundColor: HamnaColors.gold,
                          foregroundColor: HamnaColors.navy),
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }
}
