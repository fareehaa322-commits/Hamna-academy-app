// HAMNA Academy — Class detail screen.
import 'package:flutter/material.dart';
import '../localization.dart';
import '../models.dart';
import '../app_state.dart';
import '../widgets/common.dart';
import 'classes_screen.dart' show startClassCall;
import 'zoom_screen.dart';

String _statusLabel(ClassStatus s) => switch (s) {
  ClassStatus.scheduled => 'Scheduled',
  ClassStatus.completed => 'Completed',
  ClassStatus.cancelled => 'Cancelled',
  ClassStatus.rescheduled => 'Rescheduled',
  ClassStatus.notHeld => 'Not held',
};

class ClassDetailScreen extends StatelessWidget {
  final String classId;
  const ClassDetailScreen({super.key, required this.classId});

  ClassSession? _find() {
    try {
      return AppState.instance.classes.firstWhere((c) => c.id == classId);
    } catch (_) {
      return null;
    }
  }

  Future<void> _markAttendance(BuildContext context, ClassSession c) async {
    final notesCtrl = TextEditingController();
    bool attended = true;
    final result = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlg) => AlertDialog(
          title: Text(tr('Mark attendance')),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              SegmentedButton<bool>(
                segments: [
                  ButtonSegment(value: true, label: Text(tr('Attended'))),
                  ButtonSegment(value: false, label: Text(tr('Not held'))),
                ],
                selected: {attended},
                onSelectionChanged: (s) => setDlg(() => attended = s.first),
              ),
              TextField(
                controller: notesCtrl,
                decoration: InputDecoration(labelText: tr('Notes (optional)')),
                maxLines: 3,
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: Text(tr('Cancel')),
            ),
            ElevatedButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: Text(tr('Save')),
            ),
          ],
        ),
      ),
    );
    if (result == true && context.mounted) {
      AppState.instance.recordAttendance(
        classId,
        attended ? AttendanceStatus.attended : AttendanceStatus.notHeld,
        notes: notesCtrl.text.trim(),
      );
      showSnack(
        context,
        attended
            ? 'Attendance marked: attended.'
            : 'Attendance marked: not held.',
      );
    }
  }

  Future<void> _reschedule(BuildContext context, ClassSession c) async {
    final date = await showDatePicker(
      context: context,
      initialDate: c.dateTime,
      firstDate: DateTime.now().subtract(const Duration(days: 1)),
      lastDate: DateTime.now().add(const Duration(days: 365)),
    );
    if (date == null || !context.mounted) return;
    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(c.dateTime),
    );
    if (time == null || !context.mounted) return;
    final newTime = DateTime(
      date.year,
      date.month,
      date.day,
      time.hour,
      time.minute,
    );
    AppState.instance.rescheduleClass(classId, newTime);
    showSnack(
      context,
      'Class rescheduled to ${fmtDate(newTime)} at ${fmtTime(newTime)}.',
    );
  }

  Future<void> _cancel(BuildContext context, ClassSession c) async {
    final ok = await showConfirm(
      context,
      'Cancel class',
      'Cancel the ${c.course} class on ${fmtDate(c.dateTime)} at ${fmtTime(c.dateTime)}?',
    );
    if (ok == true && context.mounted) {
      AppState.instance.cancelClass(classId);
      showSnack(context, 'Class cancelled.');
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final c = _find();
        if (c == null) {
          return Scaffold(
            appBar: AppBar(title: Text(tr('Class details'))),
            body: Center(child: Text(tr('Class not found.'))),
          );
        }
        final user = AppState.instance.currentUser;
        final isTeacher =
            user != null && user.role == Role.teacher && user.id == c.teacherId;
        final student = AppState.instance.userById(c.studentId);
        final teacher = AppState.instance.userById(c.teacherId);

        Widget row(String label, String value) => Padding(
          padding: const EdgeInsets.symmetric(vertical: 6),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                width: 110,
                child: Text(label, style: const TextStyle(color: Colors.grey)),
              ),
              Expanded(
                child: Text(
                  value,
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
              ),
            ],
          ),
        );

        return Scaffold(
          appBar: AppBar(title: Text(c.course)),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                c.course,
                                style: const TextStyle(
                                  fontSize: 19,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                            chip(_statusLabel(c.status)),
                          ],
                        ),
                        const Divider(height: 24),
                        row('Student', student.name),
                        row('Teacher', teacher.name),
                        row('Date', fmtDate(c.dateTime)),
                        row('Time', fmtTime(c.dateTime)),
                        row('Timezone', c.timezone),
                        row('Duration', '${c.durationMin} minutes'),
                        row('Attendance', switch (c.attendance) {
                          AttendanceStatus.attended => 'Attended',
                          AttendanceStatus.notHeld => 'Not held',
                          AttendanceStatus.pending => 'Not marked yet',
                        }),
                        if (c.notes.isNotEmpty) row('Notes', c.notes),
                      ],
                    ),
                  ),
                ),
                const SectionTitle(title: 'Live class'),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          tr('Class call'),
                          style: TextStyle(color: Colors.grey),
                        ),
                        SelectableText(
                          tr('Tap Start/Join to open the in-app video call.'),
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 12),
                        GoldButton(
                          label: isTeacher ? 'Start Class' : 'Join Class',
                          icon: Icons.video_call,
                          onPressed: () => startClassCall(context, c),
                        ),
                        if (c.status == ClassStatus.scheduled ||
                            c.status == ClassStatus.rescheduled) ...[
                          const SizedBox(height: 16),
                          Text(
                            tr('Zoom class (fallback)'),
                            style: TextStyle(color: Colors.grey),
                          ),
                          Text(
                            tr(
                              'If the in-app call does not work, take '
                              'this same class on Zoom.',
                            ),
                            style: const TextStyle(fontWeight: FontWeight.w600),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            tr('Meeting ID'),
                            style: TextStyle(color: Colors.grey),
                          ),
                          SelectableText(
                            c.zoomMeetingId.isEmpty ? '—' : c.zoomMeetingId,
                            style: const TextStyle(fontWeight: FontWeight.w600),
                          ),
                          const SizedBox(height: 12),
                          ZoomClassButton(classSession: c),
                          // Setup entry teacher only; a student sees
                          // only Join on Zoom for this class.
                          if (isTeacher) ...[
                            const SizedBox(height: 8),
                            TextButton.icon(
                              onPressed: () =>
                                  pushScreen(context, const ZoomScreen()),
                              icon: const Icon(Icons.settings_outlined),
                              label: Text(tr('Zoom Integration')),
                            ),
                          ],
                        ],
                      ],
                    ),
                  ),
                ),
                if (AppState.instance.invitationsForClass(c.id).isNotEmpty) ...[
                  const SectionTitle(title: 'Invitation history'),
                  for (final inv in AppState.instance.invitationsForClass(c.id))
                    Card(
                      child: ListTile(
                        leading: const Icon(Icons.outgoing_mail),
                        title: Text(
                          tr(
                            'Invitation sent ${fmtDate(inv.sentAt)} ${fmtTime(inv.sentAt)}',
                          ),
                        ),
                        subtitle: Text(
                          tr(
                            'Outcome: ${inv.outcome} • Meeting ${inv.meetingId}',
                          ),
                        ),
                      ),
                    ),
                ],
                if (isTeacher) ...[
                  const SectionTitle(title: 'Teacher actions'),
                  GoldButton(
                    label: tr(
                      'Student absent — Call Student (in-app invitation)',
                    ),
                    icon: Icons.person_search_outlined,
                    onPressed: () {
                      AppState.instance.inviteAbsentStudent(c.id);
                      showSnack(
                        context,
                        'In-app class invitation sent to ${student.name} (not a phone call).',
                      );
                    },
                  ),
                  const SizedBox(height: 10),
                  GoldButton(
                    label: tr('Mark attendance'),
                    icon: Icons.check_circle,
                    onPressed: () => _markAttendance(context, c),
                  ),
                  const SizedBox(height: 10),
                  ElevatedButton.icon(
                    onPressed: c.status == ClassStatus.cancelled
                        ? null
                        : () => _reschedule(context, c),
                    icon: const Icon(Icons.schedule),
                    label: Text(tr('Reschedule')),
                  ),
                  const SizedBox(height: 10),
                  OutlinedButton.icon(
                    onPressed: c.status == ClassStatus.cancelled
                        ? null
                        : () => _cancel(context, c),
                    icon: const Icon(Icons.cancel),
                    label: Text(tr('Cancel class')),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: Colors.red,
                      side: const BorderSide(color: Colors.red),
                    ),
                  ),
                ] else
                  Padding(
                    padding: EdgeInsets.only(top: 12),
                    child: Text(
                      tr(
                        'Read-only view. Your teacher manages attendance and scheduling.',
                      ),
                      style: TextStyle(color: Colors.grey),
                    ),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }
}
