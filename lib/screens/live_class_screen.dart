// Live class: in-app video call first, Zoom fallback in the same
// place (restored 2026-12-12 — never remove Zoom). Zoom meetings are
// created server-side; setup-required is shown honestly until the
// teacher's own or the academy Zoom account is connected.
import 'package:flutter/material.dart';
import 'classes_screen.dart' show startClassCall;
import 'zoom_screen.dart';
import '../localization.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

class LiveClassScreen extends StatefulWidget {
  final String classId;
  const LiveClassScreen({super.key, required this.classId});
  @override
  State<LiveClassScreen> createState() => _LiveClassScreenState();
}

class _LiveClassScreenState extends State<LiveClassScreen> {
  bool _mic = true;
  bool _camera = true;
  final _chatCtrl = TextEditingController();
  final List<String> _chat = [];

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      AppState.instance.startClass(widget.classId);
    });
  }

  @override
  void dispose() {
    _chatCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        final matches = state.classes.where((c) => c.id == widget.classId);
        if (me == null || matches.isEmpty) {
          return Scaffold(body: Center(child: Text(tr('Class not found.'))));
        }
        final c = matches.first;
        final isTeacher = me.role == Role.teacher;
        final other = state.userById(isTeacher ? c.studentId : c.teacherId);
        final invitations = state.invitationsForClass(c.id);
        return Scaffold(
          backgroundColor: HamnaColors.navy,
          appBar: AppBar(
            title: Text(tr(isTeacher ? 'Start Class' : 'Join Class')),
            backgroundColor: HamnaColors.navy,
            foregroundColor: Colors.white,
          ),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Container(
                  height: 300,
                  decoration: BoxDecoration(
                    color: HamnaColors.navyLight,
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: HamnaColors.gold),
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      AvatarCircle(
                        name: other.name,
                        color: other.avatarColor,
                        radius: 44,
                      ),
                      const SizedBox(height: 14),
                      Text(
                        other.name,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 20,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        tr(_camera ? 'Camera on' : 'Camera off'),
                        style: const TextStyle(color: Colors.white70),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        tr('${c.course} • ${c.durationMin} min'),
                        style: const TextStyle(color: HamnaColors.goldLight),
                      ),
                      Text(
                        tr('In-app call first — Zoom fallback below.'),
                        style: const TextStyle(color: Colors.white54),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                ElevatedButton.icon(
                  icon: const Icon(Icons.video_call),
                  label: Text(
                    tr(isTeacher ? 'Start Class Call' : 'Join Class Call'),
                  ),
                  onPressed: () => startClassCall(context, c),
                ),
                const SizedBox(height: 10),
                ZoomClassButton(classSession: c),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    _control(
                      icon: _mic ? Icons.mic : Icons.mic_off,
                      label: _mic ? 'Mute' : 'Unmute',
                      onTap: () => setState(() => _mic = !_mic),
                    ),
                    _control(
                      icon: _camera ? Icons.videocam : Icons.videocam_off,
                      label: _camera ? 'Camera off' : 'Camera on',
                      onTap: () => setState(() => _camera = !_camera),
                    ),
                    _control(
                      icon: Icons.call_end,
                      label: tr('End class'),
                      danger: true,
                      onTap: () {
                        state.endClass(c.id);
                        showSnack(
                          context,
                          'Class ended. Attendance can be marked in Classes.',
                        );
                        Navigator.of(context).pop();
                      },
                    ),
                  ],
                ),
                if (isTeacher) ...[
                  const SizedBox(height: 18),
                  Text(
                    tr('Attendance'),
                    style: TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    children: [
                      ElevatedButton.icon(
                        icon: const Icon(Icons.check_circle_outline),
                        label: Text(tr('Mark attended')),
                        onPressed: () {
                          state.recordAttendance(
                            c.id,
                            AttendanceStatus.attended,
                          );
                          showSnack(context, 'Attendance marked: attended.');
                        },
                      ),
                      OutlinedButton.icon(
                        icon: const Icon(Icons.person_off_outlined),
                        label: Text(tr('Student absent — Call Student')),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: Colors.white,
                        ),
                        onPressed: () {
                          state.inviteAbsentStudent(c.id);
                          showSnack(
                            context,
                            'In-app class invitation sent to ${other.name} (not a phone call).',
                          );
                        },
                      ),
                    ],
                  ),
                  if (invitations.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Text(
                      tr('Invitation history'),
                      style: TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    for (final inv in invitations)
                      Text(
                        tr(
                          '• Invitation sent ${fmtDate(inv.sentAt)} ${fmtTime(inv.sentAt)} — ${inv.outcome}',
                        ),
                        style: const TextStyle(color: Colors.white70),
                      ),
                  ],
                ],
                const SizedBox(height: 18),
                Text(
                  tr('In-class chat'),
                  style: TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (_chat.isEmpty)
                        Text(
                          tr('No messages yet.'),
                          style: TextStyle(color: HamnaColors.textMuted),
                        ),
                      for (final m in _chat) Text(m),
                      const SizedBox(height: 10),
                      Row(
                        children: [
                          Expanded(
                            child: TextField(
                              controller: _chatCtrl,
                              decoration: InputDecoration(
                                hintText: tr('Message in class…'),
                              ),
                              onSubmitted: (_) => _sendChat(),
                            ),
                          ),
                          IconButton(
                            icon: const Icon(
                              Icons.send,
                              color: HamnaColors.navy,
                            ),
                            onPressed: _sendChat,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  tr(
                    'If the in-app call does not work, take this same '
                    'class on Zoom. Zoom links are created securely '
                    'by the academy server.',
                  ),
                  style: const TextStyle(color: Colors.white54, fontSize: 12),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _control({
    required IconData icon,
    required String label,
    required VoidCallback onTap,
    bool danger = false,
  }) {
    return Column(
      children: [
        CircleAvatar(
          radius: 28,
          backgroundColor: danger ? HamnaColors.red : HamnaColors.gold,
          child: IconButton(
            icon: Icon(icon, color: danger ? Colors.white : HamnaColors.navy),
            onPressed: onTap,
          ),
        ),
        const SizedBox(height: 6),
        Text(label, style: const TextStyle(color: Colors.white, fontSize: 12)),
      ],
    );
  }

  void _sendChat() {
    final text = _chatCtrl.text.trim();
    if (text.isEmpty) return;
    final check = checkPrivacy(text);
    if (check.blocked) {
      showSnack(context, check.reason, error: true);
      return;
    }
    setState(() => _chat.add('You: $text'));
    _chatCtrl.clear();
  }
}
