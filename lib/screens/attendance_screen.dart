// Attendance (hazri) screen (SPEC v2): every class is marked attended or
// not held. Teacher and student see the same record — which
// classes happened and which did not.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

String _attendanceLabel(AttendanceStatus a) => switch (a) {
      AttendanceStatus.pending => 'Not marked yet',
      AttendanceStatus.attended => 'Attended',
      AttendanceStatus.notHeld => 'Not held',
    };

class AttendanceScreen extends StatelessWidget {
  const AttendanceScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final user = state.currentUser;
        if (user == null) {
          return Scaffold(
            appBar: AppBar(title: const Text('Attendance')),
            body: const Center(child: Text('Please log in.')),
          );
        }
        final classes = state.classesWithAttendanceFor(user);
        final attended = classes
            .where((c) => c.attendance == AttendanceStatus.attended)
            .length;
        final notHeld = classes
            .where((c) => c.attendance == AttendanceStatus.notHeld)
            .length;
        final pending = classes
            .where((c) => c.attendance == AttendanceStatus.pending)
            .length;
        final past =
            classes.where((c) => c.dateTime.isBefore(DateTime.now())).toList();

        return Scaffold(
          appBar: AppBar(title: const Text('Attendance (Hazri)')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                GridView.count(
                  crossAxisCount: 3,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  childAspectRatio: 1.4,
                  children: [
                    StatCard(
                        label: 'Attended',
                        value: '$attended',
                        icon: Icons.check_circle,
                        color: HamnaColors.green),
                    StatCard(
                        label: 'Not held',
                        value: '$notHeld',
                        icon: Icons.cancel,
                        color: HamnaColors.red),
                    StatCard(
                        label: 'Not marked',
                        value: '$pending',
                        icon: Icons.pending_actions,
                        color: HamnaColors.amber),
                  ],
                ),
                const SectionTitle(title: 'Class history'),
                if (past.isEmpty)
                  const Text('No past classes yet.',
                      style: TextStyle(color: Colors.grey))
                else
                  for (final c in past)
                    Card(
                      child: ListTile(
                        leading: Icon(
                          c.attendance == AttendanceStatus.attended
                              ? Icons.check_circle
                              : c.attendance == AttendanceStatus.notHeld
                                  ? Icons.cancel
                                  : Icons.pending_actions,
                          color:
                              c.attendance == AttendanceStatus.attended
                                  ? HamnaColors.green
                                  : c.attendance == AttendanceStatus.notHeld
                                      ? HamnaColors.red
                                      : HamnaColors.amber,
                        ),
                        title: Text(c.course,
                            style:
                                const TextStyle(fontWeight: FontWeight.w700)),
                        subtitle: Text(
                            '${state.userById(c.studentId).name} • ${fmtDate(c.dateTime)} • ${fmtTime(c.dateTime)} • ${courseCategoryLabel(c.course)}'),
                        trailing: user.role == Role.teacher &&
                                c.attendance != AttendanceStatus.attended
                            ? TextButton(
                                onPressed: () {
                                  state.inviteAbsentStudent(c.id);
                                  showSnack(context,
                                      'In-app class invitation sent (not a phone call).');
                                },
                                child: const Text('Call Student'),
                              )
                            : chip(_attendanceLabel(c.attendance)),
                      ),
                    ),
                if (state.classInvitations.isNotEmpty) ...[
                  const SectionTitle(title: 'Invitation history'),
                  for (final inv in state.classInvitations)
                    Card(
                      child: ListTile(
                        leading: const Icon(Icons.outgoing_mail),
                        title: Text(
                            'Invitation to ${state.userById(inv.studentId).name}'),
                        subtitle: Text(
                            '${fmtDate(inv.sentAt)} ${fmtTime(inv.sentAt)} • ${inv.outcome}'),
                      ),
                    ),
                ],
                const SizedBox(height: 12),
                const Text(
                  'Teachers mark attendance after each class. Students see the same record here.',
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
