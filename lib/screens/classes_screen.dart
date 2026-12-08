// HAMNA Academy — Classes screen (tabbed list of the current user's classes).
import 'package:flutter/material.dart';
import '../models.dart';
import '../app_state.dart';
import '../widgets/common.dart';
import 'class_detail_screen.dart';

void showZoomDialog(BuildContext context, ClassSession c) {
  showDialog<void>(
    context: context,
    builder: (ctx) => AlertDialog(
      title: const Text('Join Zoom Class'),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(c.course, style: const TextStyle(fontWeight: FontWeight.w700)),
          const SizedBox(height: 12),
          const Text('Zoom link', style: TextStyle(color: Colors.grey)),
          SelectableText(c.zoomLink,
              style: const TextStyle(fontWeight: FontWeight.w600)),
          const SizedBox(height: 12),
          const Text('Meeting ID', style: TextStyle(color: Colors.grey)),
          SelectableText(c.zoomMeetingId,
              style: const TextStyle(fontWeight: FontWeight.w600)),
          const SizedBox(height: 12),
          const Text(
            'Demo mode — this opens no real meeting. Copy the link above to join in a real Zoom client.',
            style: TextStyle(fontSize: 12, color: Colors.grey),
          ),
        ],
      ),
      actions: [
        TextButton(
            onPressed: () => Navigator.pop(ctx), child: const Text('Close')),
      ],
    ),
  );
}

String _statusLabel(ClassStatus s) => switch (s) {
      ClassStatus.scheduled => 'Scheduled',
      ClassStatus.completed => 'Completed',
      ClassStatus.cancelled => 'Cancelled',
      ClassStatus.rescheduled => 'Rescheduled',
      ClassStatus.notHeld => 'Not held',
    };

class ClassesScreen extends StatefulWidget {
  const ClassesScreen({super.key});

  @override
  State<ClassesScreen> createState() => _ClassesScreenState();
}

class _ClassesScreenState extends State<ClassesScreen> {
  int _tab = 0; // 0 Upcoming, 1 Completed, 2 Cancelled

  List<ClassSession> _classesFor(AppUser user) {
    final state = AppState.instance;
    return switch (user.role) {
      Role.teacher => state.classesForTeacher(user.id),
      Role.student => state.classesForStudent(user.id),
      Role.parent => state
          .childrenOf(user.id)
          .expand((s) => state.classesForStudent(s.userId))
          .toList()
        ..sort((a, b) => a.dateTime.compareTo(b.dateTime)),
      Role.admin || Role.hr || Role.ceo => [...state.classes]
        ..sort((a, b) => a.dateTime.compareTo(b.dateTime)),
    };
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final user = AppState.instance.currentUser;
        if (user == null) {
          return Scaffold(
            appBar: AppBar(title: const Text('My Classes')),
            body: const Center(child: Text('Please log in to see classes.')),
          );
        }
        final all = _classesFor(user);
        final upcoming = all
            .where((c) =>
                c.status == ClassStatus.scheduled ||
                c.status == ClassStatus.rescheduled)
            .toList();
        final completed = all
            .where((c) =>
                c.status == ClassStatus.completed ||
                c.status == ClassStatus.notHeld)
            .toList();
        final cancelled = all
            .where((c) => c.status == ClassStatus.cancelled)
            .toList();
        final shown = _tab == 0
            ? upcoming
            : _tab == 1
                ? completed
                : cancelled;

        return Scaffold(
          appBar: AppBar(title: const Text('My Classes')),
          body: Column(
            children: [
              Padding(
                padding: const EdgeInsets.all(12),
                child: SegmentedButton<int>(
                  segments: [
                    ButtonSegment(
                        value: 0, label: Text('Upcoming (${upcoming.length})')),
                    ButtonSegment(
                        value: 1,
                        label: Text('Completed (${completed.length})')),
                    ButtonSegment(
                        value: 2,
                        label: Text('Cancelled (${cancelled.length})')),
                  ],
                  selected: {_tab},
                  onSelectionChanged: (s) => setState(() => _tab = s.first),
                ),
              ),
              Expanded(
                child: shown.isEmpty
                    ? Center(
                        child: Text(
                          _tab == 0
                              ? 'No upcoming classes.'
                              : _tab == 1
                                  ? 'No completed classes yet.'
                                  : 'No cancelled classes.',
                          style: const TextStyle(color: Colors.grey),
                        ),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        itemCount: shown.length,
                        itemBuilder: (context, i) {
                          final c = shown[i];
                          final student =
                              AppState.instance.userById(c.studentId);
                          final teacher =
                              AppState.instance.userById(c.teacherId);
                          final other = user.role == Role.teacher
                              ? student.name
                              : teacher.name;
                          final otherLabel =
                              user.role == Role.teacher ? 'Student' : 'Teacher';
                          return Card(
                            child: InkWell(
                              borderRadius: BorderRadius.circular(14),
                              onTap: () => Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (_) =>
                                      ClassDetailScreen(classId: c.id),
                                ),
                              ),
                              child: Padding(
                                padding: const EdgeInsets.all(14),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Expanded(
                                          child: Text(
                                            c.course,
                                            style: const TextStyle(
                                                fontSize: 16,
                                                fontWeight: FontWeight.w800),
                                          ),
                                        ),
                                        chip(_statusLabel(c.status)),
                                      ],
                                    ),
                                    const SizedBox(height: 6),
                                    Text('$otherLabel: $other'),
                                    const SizedBox(height: 4),
                                    Text(
                                      '${fmtDate(c.dateTime)} • ${fmtTime(c.dateTime)} • ${c.timezone}',
                                      style: const TextStyle(
                                          color: Colors.grey),
                                    ),
                                    Text('Duration: ${c.durationMin} minutes',
                                        style: const TextStyle(
                                            color: Colors.grey)),
                                    const SizedBox(height: 10),
                                    Row(
                                      children: [
                                        Expanded(
                                          child: OutlinedButton.icon(
                                            onPressed: () =>
                                                showZoomDialog(context, c),
                                            icon: const Icon(
                                                Icons.video_call, size: 20),
                                            label: const Text('Join Zoom'),
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        TextButton(
                                          onPressed: () => Navigator.push(
                                            context,
                                            MaterialPageRoute(
                                              builder: (_) =>
                                                  ClassDetailScreen(
                                                      classId: c.id),
                                            ),
                                          ),
                                          child: const Text('Details'),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          );
                        },
                      ),
              ),
            ],
          ),
        );
      },
    );
  }
}
