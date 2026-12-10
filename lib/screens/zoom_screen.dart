// HAMNA Academy — Zoom live classes. Meetings are created on the
// academy Zoom account by the backend (Server-to-Server OAuth);
// credentials live only in Supabase secrets, never in the app.
import 'package:flutter/material.dart';
import '../localization.dart';
import '../models.dart';
import '../app_state.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'classes_screen.dart' show showZoomDialog;
import 'guide_screen.dart';

class ZoomScreen extends StatefulWidget {
  const ZoomScreen({super.key});

  @override
  State<ZoomScreen> createState() => _ZoomScreenState();
}

class _ZoomScreenState extends State<ZoomScreen> {
  bool? _configured; // null = checking / cannot check

  @override
  void initState() {
    super.initState();
    AppState.instance.zoomConfigured().then((v) {
      if (mounted) setState(() => _configured = v);
    });
  }

  List<ClassSession> _upcomingMeetings(AppUser user) {
    final state = AppState.instance;
    final all = user.role == Role.teacher
        ? state.classesForTeacher(user.id)
        : state.classesForStudent(user.id);
    return all
        .where((c) =>
            c.status == ClassStatus.scheduled ||
            c.status == ClassStatus.rescheduled)
        .toList();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final user = AppState.instance.currentUser;
        if (user == null) {
          return Scaffold(
            appBar: AppBar(title: Text(tr('Zoom Integration'))),
            body: Center(child: Text(tr('Please log in.'))),
          );
        }
        final isTeacher = user.role == Role.teacher;
        final meetings = _upcomingMeetings(user);
        return Scaffold(
          appBar: AppBar(title: Text(tr('Zoom Integration'))),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SectionTitle(title: 'Zoom connection'),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Icon(
                              _configured == true
                                  ? Icons.check_circle
                                  : Icons.link_off,
                              color: _configured == true
                                  ? HamnaColors.green
                                  : HamnaColors.amber,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                _configured == true
                                    ? tr('Zoom connected')
                                    : _configured == false
                                        ? tr('Zoom setup required')
                                        : tr('Checking Zoom connection…'),
                                style: const TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w800),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          _configured == true
                              ? tr('Class meetings are created automatically on the academy Zoom account. Tap Start/Join on a class below.')
                              : tr('The academy Zoom account is not connected on the server yet. Once the academy adds its Zoom credentials, Start/Join will create the class meeting automatically.'),
                          style: const TextStyle(color: Colors.grey),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  icon: const Icon(Icons.menu_book_outlined),
                  label: Text(
                      tr('Zoom Setup Guide — step by step (English / اردو)')),
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(
                        builder: (_) => const ZoomGuideScreen()),
                  ),
                ),
                const SectionTitle(title: 'Upcoming meetings'),
                if (meetings.isEmpty)
                  Text(tr('No upcoming meetings.'),
                      style: const TextStyle(color: Colors.grey))
                else
                  for (final c in meetings)
                    Card(
                      child: ListTile(
                        leading: const CircleAvatar(
                          backgroundColor: HamnaColors.goldSoft,
                          child: Icon(Icons.video_call,
                              color: HamnaColors.navy),
                        ),
                        title: Text(c.course,
                            style:
                                const TextStyle(fontWeight: FontWeight.w700)),
                        subtitle: Text(
                            '${fmtDate(c.dateTime)} • ${fmtTime(c.dateTime)}'),
                        trailing: ElevatedButton(
                          onPressed: () => showZoomDialog(context, c),
                          child: Text(tr(isTeacher ? 'Start Class' : 'Join')),
                        ),
                      ),
                    ),
                const SizedBox(height: 12),
                Text(
                  tr('Meetings are auto-created when classes are scheduled. No duplicates.'),
                  style: const TextStyle(fontSize: 12, color: Colors.grey),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
