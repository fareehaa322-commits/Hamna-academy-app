// Zoom management screen (SPEC v2): class scheduling with meeting links
// (simulated for now) + a credentials checklist showing exactly what Zoom
// needs and where it goes. No real secrets in the app — placeholders only;
// all secrets live in Supabase Edge Function env (see BACKEND-INTEGRATION.md).
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'classes_screen.dart' show showZoomDialog;
import 'zoom_screen.dart';

class ZoomManagementScreen extends StatelessWidget {
  const ZoomManagementScreen({super.key});

  List<ClassSession> _upcoming(AppUser user) {
    final state = AppState.instance;
    final all = switch (user.role) {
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
    return all
        .where((c) =>
            c.status == ClassStatus.scheduled ||
            c.status == ClassStatus.rescheduled)
        .toList();
  }

  Widget _checklistRow(String item, String detail, bool done) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(
            done ? Icons.check_circle : Icons.radio_button_unchecked,
            color: done ? HamnaColors.green : HamnaColors.amber,
            size: 20,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(item,
                    style: const TextStyle(fontWeight: FontWeight.w700)),
                Text(detail,
                    style: const TextStyle(
                        fontSize: 12, color: HamnaColors.textMuted)),
              ],
            ),
          ),
        ],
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
        if (user == null) {
          return Scaffold(
            appBar: AppBar(title: const Text('Zoom Management')),
            body: const Center(child: Text('Please log in.')),
          );
        }
        final meetings = _upcoming(user);
        final isTeacher = user.role == Role.teacher;
        final profile =
            isTeacher ? state.teacherByUserId(user.id) : null;

        return Scaffold(
          appBar: AppBar(title: const Text('Zoom Management')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SectionTitle(title: 'Scheduled classes & meetings'),
                if (meetings.isEmpty)
                  const Text('No upcoming classes.',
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
                            '${state.userById(c.studentId).name} • ${fmtDate(c.dateTime)} • ${fmtTime(c.dateTime)} • ${courseCategoryLabel(c.course)}'),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => showZoomDialog(context, c),
                      ),
                    ),
                const SizedBox(height: 8),
                GoldButton(
                  label: 'Open Zoom Integration',
                  icon: Icons.video_call,
                  onPressed: () {
                    Navigator.of(context).push(MaterialPageRoute(
                        builder: (_) => const ZoomScreen()));
                  },
                ),
                if (isTeacher && profile != null) ...[
                  const SizedBox(height: 8),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Row(
                        children: [
                          Icon(
                            profile.zoomConnected
                                ? Icons.check_circle
                                : Icons.link_off,
                            color: profile.zoomConnected
                                ? HamnaColors.green
                                : HamnaColors.amber,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              profile.zoomConnected
                                  ? 'Zoom connected (${profile.zoomAccountEmail ?? ''}) — simulated'
                                  : 'Zoom not connected — connect it in Zoom Integration.',
                              style: const TextStyle(
                                  fontWeight: FontWeight.w600),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
                const SectionTitle(
                    title: 'Zoom credentials checklist'),
                const Text(
                  'Created by the academy side. Secrets are stored in Supabase Edge Function environment variables — never in the app. Values below are placeholders.',
                  style: TextStyle(fontSize: 12, color: Colors.grey),
                ),
                const SizedBox(height: 8),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('Option A — Zoom OAuth app',
                            style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: HamnaColors.navy)),
                        _checklistRow('Client ID',
                            'From the Zoom Marketplace OAuth app. Goes in Edge Function env: ZOOM_CLIENT_ID.',
                            false),
                        _checklistRow('Client Secret',
                            'From the Zoom Marketplace OAuth app. Goes in Edge Function env: ZOOM_CLIENT_SECRET. Never paste it in the app or chat.',
                            false),
                        _checklistRow('Redirect URI',
                            'Your Edge Function callback URL, e.g. https://<project>.supabase.co/functions/v1/zoom-connect — must match the URI registered in the Zoom app.',
                            false),
                        const Divider(height: 24),
                        const Text('Option B — Server-to-Server OAuth app',
                            style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: HamnaColors.navy)),
                        _checklistRow('Account ID',
                            'From the Server-to-Server OAuth app. Env: ZOOM_ACCOUNT_ID.',
                            false),
                        _checklistRow('Client ID',
                            'From the Server-to-Server OAuth app. Env: ZOOM_CLIENT_ID.',
                            false),
                        _checklistRow('Client Secret',
                            'From the Server-to-Server OAuth app. Env: ZOOM_CLIENT_SECRET. Server-side only.',
                            false),
                        const Divider(height: 24),
                        const Text('Required scopes',
                            style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: HamnaColors.navy)),
                        _checklistRow('meeting:write',
                            'Create, update and delete meetings (POST / PATCH / DELETE /v2/users/me/meetings).',
                            false),
                        _checklistRow('meeting:read',
                            'Read meeting details and join links.',
                            false),
                        _checklistRow('user:read',
                            'Read the teacher\'s Zoom user (to create meetings under their account).',
                            false),
                        const Divider(height: 24),
                        const Text(
                          'Demo status: simulated only. Meetings above use generated zoom.us links; no real Zoom account is connected yet.',
                          style: TextStyle(
                              fontSize: 12, color: HamnaColors.textMuted),
                        ),
                      ],
                    ),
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
