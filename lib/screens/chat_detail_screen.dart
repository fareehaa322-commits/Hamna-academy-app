// HAMNA Academy — Chat detail screen (privacy-filtered messaging).
// SPEC v2: text, pictures (gallery), files, voice messages, live-location
// sharing, free-messaging quota banner + subscribe prompt, class schedule
// inside the chat, and "fee agreed in chat" for teachers.
// Phone numbers are NEVER allowed in chat — the privacy filter blocks them
// in message text, captions and file names (hard limit).
import 'package:flutter/material.dart';
import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../file_picker_service.dart';
import 'fee_payment_screen.dart';
import 'teacher_subscription_screen.dart';

class ChatDetailScreen extends StatefulWidget {
  final String conversationId;
  const ChatDetailScreen({super.key, required this.conversationId});

  @override
  State<ChatDetailScreen> createState() => _ChatDetailScreenState();
}

class _ChatDetailScreenState extends State<ChatDetailScreen> {
  final _ctrl = TextEditingController();
  bool _recording = false;

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  Future<void> _showBlocked(String reason) async {
    final quota = reason.contains('Free messaging limit');
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Row(
          children: [
            Icon(Icons.warning_amber, color: HamnaColors.amber),
            const SizedBox(width: 8),
            Text(quota ? 'Messaging locked' : 'Message blocked'),
          ],
        ),
        content: Text(
          quota
              ? '$reason\n\nTeachers subscribe to a plan (\$10/\$20/\$30). Students pay the decided fee. Then messaging unlocks.'
              : '$reason\n\nFor everyone\'s safety, chats show names only. Please remove any phone numbers, email addresses or links and try again.',
        ),
        actions: [
          if (quota)
            ElevatedButton(
              onPressed: () {
                Navigator.pop(ctx);
                final me = AppState.instance.currentUser;
                Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => me?.role == Role.teacher
                        ? const TeacherSubscriptionScreen()
                        : const FeePaymentScreen()));
              },
              child: const Text('Unlock messaging'),
            ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx),
            child: Text(quota ? 'Later' : 'Edit message'),
          ),
        ],
      ),
    );
  }

  Future<void> _send() async {
    final user = AppState.instance.currentUser;
    final text = _ctrl.text.trim();
    if (user == null || text.isEmpty) return;
    final check =
        AppState.instance.sendMessage(widget.conversationId, user.id, text);
    if (check.blocked) {
      await _showBlocked(check.reason);
      return;
    }
    _ctrl.clear();
  }

  Future<void> _sendAttachment(ChatMessageKind kind) async {
    final user = AppState.instance.currentUser;
    if (user == null) return;
    final caption = _ctrl.text.trim();
    String? name;
    int? duration;
    if (kind == ChatMessageKind.voice) {
      if (!_recording) {
        final started = await DeviceService.startVoiceRecording();
        if (!started) {
          if (mounted) {
            showSnack(context,
                'Microphone unavailable. Allow microphone permission and try again.',
                error: true);
          }
          return;
        }
        setState(() => _recording = true);
        if (mounted) {
          showSnack(context, 'Recording… tap the mic again to send.');
        }
        return;
      }
      final result = await DeviceService.stopVoiceRecording();
      setState(() => _recording = false);
      if (result == null) {
        if (mounted) {
          showSnack(context, 'Voice recording failed.', error: true);
        }
        return;
      }
      name = (result['path'] as String?)?.split('/').last ?? 'voice.m4a';
      duration = (result['seconds'] as num?)?.toInt() ?? 0;
    } else {
      name = await FilePickerService.pickFile();
      if (name == null) {
        if (mounted) showSnack(context, 'No file selected.', error: true);
        return;
      }
    }
    final check = AppState.instance.sendAttachment(
      widget.conversationId,
      user.id,
      kind,
      name,
      caption: caption,
      durationSeconds: duration,
    );
    if (check.blocked) {
      await _showBlocked(check.reason);
      return;
    }
    _ctrl.clear();
    if (mounted) {
      showSnack(
          context,
          kind == ChatMessageKind.voice
              ? 'Voice message sent (${duration ?? 0}s).'
              : kind == ChatMessageKind.image
                  ? 'Photo sent.'
                  : 'File sent.');
    }
  }

  Future<void> _shareLiveLocation() async {
    final user = AppState.instance.currentUser;
    if (user == null) return;
    final minutes = await showDialog<int>(
      context: context,
      builder: (ctx) => SimpleDialog(
        title: const Text('Share live location'),
        children: [
          for (final m in [15, 60, 480])
            SimpleDialogOption(
              onPressed: () => Navigator.pop(ctx, m),
              child: Text(m == 480 ? '8 hours' : '$m minutes'),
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
    final check = AppState.instance.sendLiveLocation(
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
        title: const Text('Set fee agreed in chat'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
                'Agree a monthly fee with ${student.name} here. It goes live immediately and you can change it any time from your portal.'),
            const SizedBox(height: 12),
            TextField(
              controller: feeCtrl,
              keyboardType:
                  const TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(
                labelText: 'Monthly fee (USD \$)',
                prefixText: '\$ ',
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancel')),
          ElevatedButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Set fee — live now')),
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
              title: const Text('Report message'),
              subtitle:
                  const Text('Flag this message for academy review.'),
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
              title: const Text('Cancel'),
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
                Text(
                    'Lat ${m.latitude?.toStringAsFixed(4)}, Lng ${m.longitude?.toStringAsFixed(4)}',
                    style: TextStyle(
                        fontSize: 12,
                        color: mine ? Colors.white70 : Colors.grey)),
              if (m.attachmentName != null &&
                  m.kind != ChatMessageKind.location)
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
            appBar: AppBar(title: const Text('Chat')),
            body: const Center(child: Text('Chat not found.')),
          );
        }
        final others =
            conv.participantIds.where((id) => id != user.id).toList();
        final title = others.isEmpty
            ? conv.title
            : state.userById(others.first).name;
        final msgs = state.messagesFor(widget.conversationId);
        final remaining = state.messagesRemaining(user.id);
        final locked = !state.canMessage(user.id);
        final other = others.isEmpty ? null : state.userById(others.first);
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
            title: Text(title),
            actions: [
              if (isTeacherChat)
                IconButton(
                  tooltip: 'Set fee agreed in chat',
                  icon: const Icon(Icons.attach_money),
                  onPressed: () => _agreeFeeInChat(user, other),
                ),
            ],
          ),
          body: Column(
            children: [
              if (remaining >= 0)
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
                          locked
                              ? 'Free messages used up — subscribe to keep messaging.'
                              : 'Free messages left: $remaining',
                          style: TextStyle(
                              fontWeight: FontWeight.w700,
                              color: locked
                                  ? Colors.white
                                  : HamnaColors.navy),
                        ),
                      ),
                      if (locked)
                        TextButton(
                          onPressed: () {
                            final me = AppState.instance.currentUser;
                            Navigator.of(context).push(MaterialPageRoute(
                                builder: (_) => me?.role == Role.teacher
                                    ? const TeacherSubscriptionScreen()
                                    : const FeePaymentScreen()));
                          },
                          child: const Text('Unlock',
                              style: TextStyle(color: Colors.white)),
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
                      const Row(
                        children: [
                          Icon(Icons.schedule,
                              size: 16, color: HamnaColors.navy),
                          SizedBox(width: 6),
                          Text('Upcoming classes',
                              style: TextStyle(
                                  fontWeight: FontWeight.w800,
                                  color: HamnaColors.navy)),
                        ],
                      ),
                      const SizedBox(height: 6),
                      for (final c in upcoming)
                        Padding(
                          padding: const EdgeInsets.only(top: 2),
                          child: Text(
                            '${c.course} — ${fmtDate(c.dateTime)} at ${fmtTime(c.dateTime)} (${c.timezone})',
                            style: const TextStyle(fontSize: 13),
                          ),
                        ),
                    ],
                  ),
                ),
              Expanded(
                child: msgs.isEmpty
                    ? const Center(
                        child: Text('No messages yet. Say Assalamu Alaikum!',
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
                      tooltip: 'Attach photo, file or voice message',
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
                                  title: const Text('Photo from gallery'),
                                  subtitle: const Text(
                                      'Choose a picture from your gallery.'),
                                  onTap: () {
                                    Navigator.pop(ctx);
                                    _sendAttachment(ChatMessageKind.image);
                                  },
                                ),
                                ListTile(
                                  leading: const Icon(Icons.insert_drive_file),
                                  title: const Text('File / attachment'),
                                  subtitle: const Text(
                                      'Homework, notes, PDFs.'),
                                  onTap: () {
                                    Navigator.pop(ctx);
                                    _sendAttachment(ChatMessageKind.file);
                                  },
                                ),
                                ListTile(
                                  leading: const Icon(Icons.mic),
                                  title: const Text('Voice message'),
                                  subtitle: const Text(
                                      'Tap to record, tap again to send.'),
                                  onTap: () {
                                    Navigator.pop(ctx);
                                    setState(() => _recording = true);
                                    Future.delayed(
                                        const Duration(seconds: 1), () {
                                      if (mounted) {
                                        setState(() => _recording = false);
                                      }
                                      _sendAttachment(ChatMessageKind.voice);
                                    });
                                  },
                                ),
                                ListTile(
                                  leading: const Icon(Icons.location_on),
                                  title: const Text('Share live location'),
                                  subtitle: const Text(
                                      'Share your device location.'),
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
                      child: TextField(
                        controller: _ctrl,
                        decoration: const InputDecoration(
                            hintText: 'Type a message…'),
                        textInputAction: TextInputAction.send,
                        onSubmitted: (_) => _send(),
                      ),
                    ),
                    const SizedBox(width: 8),
                    IconButton.filled(
                      onPressed: _recording ? null : _send,
                      icon: Icon(_recording ? Icons.mic : Icons.send),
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
