// HAMNA Academy — Zoom Integration (teachers only). OAuth tokens
// are held server-side; setup required until Zoom is configured.
import 'package:flutter/material.dart';
import '../models.dart';
import '../app_state.dart';
import '../config.dart';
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
  final _emailCtrl = TextEditingController();

  @override
  void dispose() {
    _emailCtrl.dispose();
    super.dispose();
  }

  List<ClassSession> _upcomingMeetings(AppUser user) {
    final state = AppState.instance;
    final all = switch (user.role) {
      Role.teacher => state.classesForTeacher(user.id),
      Role.student => state.classesForStudent(user.id),

    };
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
            appBar: AppBar(title: const Text('Zoom Integration')),
            body: const Center(child: Text('Please log in.')),
          );
        }
        final isTeacher = user.role == Role.teacher;
        if (!isTeacher) {
          return Scaffold(
            appBar: AppBar(title: const Text('Live Classes')),
            body: const Center(
              child: Padding(
                padding: EdgeInsets.all(24),
                child: Text(
                  'Zoom Integration is available to teachers only. '
                  'Students join classes from Live Classes inside the app.',
                  textAlign: TextAlign.center,
                ),
              ),
            ),
          );
        }
        TeacherProfile? profile;
        if (isTeacher) {
          try {
            profile = AppState.instance.teacherByUserId(user.id);
          } catch (_) {
            profile = null;
          }
        }
        final meetings = _upcomingMeetings(user);

        return Scaffold(
          appBar: AppBar(title: const Text('Zoom Integration')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (isTeacher) ...[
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
                                (profile?.zoomConnected ?? false)
                                    ? Icons.check_circle
                                    : Icons.link_off,
                                color: (profile?.zoomConnected ?? false)
                                    ? HamnaColors.green
                                    : HamnaColors.amber,
                              ),
                              const SizedBox(width: 8),
                              Text(
                                (profile?.zoomConnected ?? false)
                                    ? 'Connected'
                                    : 'Not connected',
                                style: const TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w800),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          if (profile?.zoomConnected ?? false) ...[
                            Text('Zoom account: ${profile!.zoomAccountEmail ?? ''}',
                                style: const TextStyle(
                                    fontWeight: FontWeight.w600)),
                            const SizedBox(height: 6),
                            const Text(
                                'Zoom connected'),
                            const Text(
                              'Your Zoom connection is stored securely on the server. It refreshes automatically; you never need to paste it anywhere.',
                              style: TextStyle(
                                  fontSize: 12, color: Colors.grey),
                            ),
                            const SizedBox(height: 12),
                            OutlinedButton.icon(
                              onPressed: () async {
                                final ok = await showConfirm(
                                    context,
                                    'Disconnect Zoom',
                                    'Disconnect your Zoom account? Existing class links stay as they are.');
                                if (ok == true && context.mounted) {
                                  AppState.instance
                                      .disconnectZoom(user.id);
                                  showSnack(context, 'Zoom disconnected.');
                                }
                              },
                              icon: const Icon(Icons.link_off),
                              label: const Text('Disconnect Zoom'),
                              style: OutlinedButton.styleFrom(
                                  foregroundColor: HamnaColors.red,
                                  side: const BorderSide(
                                      color: HamnaColors.red)),
                            ),
                          ] else ...[
                            const Text(
                              'Connect your Zoom account so class meetings are created under your account.',
                              style: TextStyle(color: Colors.grey),
                            ),
                            const SizedBox(height: 12),
                            TextField(
                              controller: _emailCtrl,
                              decoration: const InputDecoration(
                                  labelText: 'Zoom account email'),
                              keyboardType: TextInputType.emailAddress,
                            ),
                            const SizedBox(height: 12),
                            GoldButton(
                              label: 'Connect Zoom',
                              icon: Icons.video_call,
                              onPressed: () {
                                final email = _emailCtrl.text.trim();
                                if (email.isEmpty ||
                                    !email.contains('@')) {
                                  showSnack(context,
                                      'Please enter a valid Zoom account email.',
                                      error: true);
                                  return;
                                }
                                if (ServiceGateways.zoomClasses !=
                                    ServiceStatus.connected) {
                                  showSnack(context,
                                      'Setup required: Zoom is not connected yet.',
                                      error: true);
                                  return;
                                }
                                AppState.instance.connectZoom(user.id, email);
                                showSnack(context,
                                    'Zoom connected.');
                              },
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ] else
                  const Card(
                    child: Padding(
                      padding: EdgeInsets.all(16),
                      child: Text(
                        'Below are your scheduled classes. Start a class inside the app.',
                      ),
                    ),
                  ),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  icon: const Icon(Icons.menu_book_outlined),
                  label: const Text(
                      'Zoom Setup Guide — step by step (English / اردو)'),
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(
                        builder: (_) => const ZoomGuideScreen()),
                  ),
                ),
                const SectionTitle(title: 'Upcoming meetings'),
                if (meetings.isEmpty)
                  const Text('No upcoming meetings.',
                      style: TextStyle(color: Colors.grey))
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
                            '${AppState.instance.userById(c.studentId).name} • ${fmtDate(c.dateTime)} • ${fmtTime(c.dateTime)}'),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => showZoomDialog(context, c),
                      ),
                    ),
                const SizedBox(height: 12),
                const Text(
                  'Meetings are auto-created when classes are scheduled. No duplicates.',
                  style: TextStyle(fontSize: 12, color: Colors.grey),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
