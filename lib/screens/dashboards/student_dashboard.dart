// Student dashboard: progress, teacher, next class, trials,
// subscription and recent payments.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../app_state.dart';
import '../../models.dart';
import '../../theme.dart';
import '../../widgets/common.dart';
import '../attendance_screen.dart';

class StudentDashboard extends StatelessWidget {
  const StudentDashboard({super.key});

  String _money(double v) => '\$${v.toStringAsFixed(2)}';

  void _showZoomLink(BuildContext context, ClassSession cls) {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Join class (demo)'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('${cls.course} • ${fmtDate(cls.dateTime)} ${fmtTime(cls.dateTime)}'),
            const SizedBox(height: 12),
            const Text('Zoom link:',
                style: TextStyle(fontWeight: FontWeight.w700)),
            SelectableText(cls.zoomLink,
                style: const TextStyle(color: HamnaColors.navy)),
            const SizedBox(height: 4),
            Text('Meeting ID: ${cls.zoomMeetingId}',
                style: const TextStyle(color: HamnaColors.textMuted)),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () {
              Clipboard.setData(ClipboardData(text: cls.zoomLink));
              Navigator.pop(ctx);
              showSnack(context, 'Zoom link copied.');
            },
            child: const Text('Copy link'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Close'),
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
        final me = state.currentUser;
        if (me == null) {
          return const Center(child: Text('Please sign in.'));
        }
        final profile = state.studentByUserId(me.id);
        final teacherUser = profile.teacherId == null
            ? null
            : state.userById(profile.teacherId!);
        final teacherProfile = profile.teacherId == null
            ? null
            : state.teacherByUserId(profile.teacherId!);
        final upcoming = state
            .classesForStudent(me.id)
            .where((c) =>
                c.status == ClassStatus.scheduled &&
                c.dateTime.isAfter(DateTime.now()))
            .toList();
        final nextClass = upcoming.isEmpty ? null : upcoming.first;
        final myTrials = state.trials
            .where((t) => t.studentId == me.id)
            .toList()
          ..sort((a, b) => b.dateTime.compareTo(a.dateTime));
        final mySubs = state.subscriptions
            .where((s) => s.studentId == me.id)
            .toList();
        final activeSub =
            mySubs.where((s) => s.active).toList();
        final recentPayments = state.payments
            .where((p) => p.studentId == me.id)
            .toList()
          ..sort((a, b) => b.date.compareTo(a.date));

        return SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Assalamu Alaikum, ${me.name}',
                style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: HamnaColors.navy),
              ),
              const SizedBox(height: 4),
              Text(
                '${profile.course} • ${profile.level} • ${profile.lessonsCompleted} lessons completed',
                style: const TextStyle(color: HamnaColors.textMuted),
              ),
              const SizedBox(height: 16),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          const Text('My progress',
                              style: TextStyle(
                                  fontWeight: FontWeight.w800,
                                  color: HamnaColors.navy)),
                          Text(
                            '${profile.progressPercent.toStringAsFixed(0)}%',
                            style: const TextStyle(
                                fontWeight: FontWeight.w800,
                                color: HamnaColors.navy),
                          ),
                        ],
                      ),
                      const SizedBox(height: 10),
                      ClipRRect(
                        borderRadius: BorderRadius.circular(8),
                        child: LinearProgressIndicator(
                          value: profile.progressPercent / 100,
                          minHeight: 12,
                          backgroundColor: HamnaColors.cardBorder,
                          color: HamnaColors.gold,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text('Currently studying: ${profile.currentSurah}',
                          style: const TextStyle(
                              color: HamnaColors.textMuted)),
                    ],
                  ),
                ),
              ),
              const SectionTitle(title: 'My teacher'),
              if (teacherUser == null || teacherProfile == null)
                const Card(
                  child: ListTile(
                    leading: Icon(Icons.school, color: HamnaColors.navy),
                    title: Text('No teacher assigned yet'),
                    subtitle: Text('Browse teachers to book a free trial.'),
                  ),
                )
              else
                Card(
                  child: ListTile(
                    leading: AvatarCircle(
                        name: teacherUser.name,
                        color: teacherUser.avatarColor),
                    title: Text(teacherUser.name,
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text(
                        '${teacherProfile.courses.join(', ')} • ${teacherProfile.rating.toStringAsFixed(1)}★ • Monthly fee set by your teacher${profile.teacherSetFee != null ? ' — agreed in chat, live now' : ''}'),
                    trailing: Text(
                      '\$${state.effectiveFeeFor(me.id, profile.teacherId!).toStringAsFixed(0)}/mo',
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                  ),
                ),
              const SectionTitle(title: 'Attendance'),
              Builder(builder: (_) {
                final mine = state.classesWithAttendanceFor(me);
                final attended = mine
                    .where((c) => c.attendance == AttendanceStatus.attended)
                    .length;
                final notHeld = mine
                    .where((c) => c.attendance == AttendanceStatus.notHeld)
                    .length;
                return Card(
                  child: ListTile(
                    leading: const Icon(Icons.fact_check,
                        color: HamnaColors.green),
                    title: Text(
                        'Classes attended: $attended • Not held: $notHeld'),
                    subtitle: const Text(
                        'See which classes happened and which did not.'),
                    trailing: TextButton(
                      onPressed: () {
                        Navigator.of(context).push(MaterialPageRoute(
                            builder: (_) => const AttendanceScreen()));
                      },
                      child: const Text('View'),
                    ),
                  ),
                );
              }),
              const SectionTitle(title: 'Next class'),
              if (nextClass == null)
                const Text('No upcoming class scheduled.',
                    style: TextStyle(color: HamnaColors.textMuted))
              else
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(nextClass.course,
                            style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w800,
                                color: HamnaColors.navy)),
                        const SizedBox(height: 4),
                        Text(
                            '${fmtDate(nextClass.dateTime)} at ${fmtTime(nextClass.dateTime)} • ${nextClass.durationMin} min'),
                        const SizedBox(height: 12),
                        GoldButton(
                          label: 'Join Zoom',
                          icon: Icons.video_call,
                          onPressed: () => _showZoomLink(context, nextClass),
                        ),
                      ],
                    ),
                  ),
                ),
              const SectionTitle(title: 'My trial bookings'),
              if (myTrials.isEmpty)
                const Text('No trial bookings yet.',
                    style: TextStyle(color: HamnaColors.textMuted)),
              for (final t in myTrials)
                Card(
                  child: ListTile(
                    leading: const Icon(Icons.calendar_today,
                        color: HamnaColors.navy),
                    title: Text(t.course,
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text(
                        '${state.userById(t.teacherId).name} • ${fmtDate(t.dateTime)} ${fmtTime(t.dateTime)}'),
                    trailing: chip(t.status.name),
                  ),
                ),
              const SectionTitle(title: 'Subscription'),
              if (activeSub.isEmpty)
                const Text('No active subscription.',
                    style: TextStyle(color: HamnaColors.textMuted))
              else
                for (final s in activeSub)
                  Card(
                    child: ListTile(
                      leading: const Icon(Icons.subscriptions,
                          color: HamnaColors.green),
                      title: Text('${s.plan} — ${s.course}',
                          style:
                              const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text(
                          'Since ${fmtDate(s.startDate)} • ${state.userById(s.teacherId).name}'),
                      trailing: Text(_money(s.monthlyFee),
                          style: const TextStyle(
                              fontWeight: FontWeight.w800)),
                    ),
                  ),
              const SectionTitle(title: 'Recent payments'),
              if (recentPayments.isEmpty)
                const Text('No payments yet.',
                    style: TextStyle(color: HamnaColors.textMuted)),
              for (final p in recentPayments.take(5))
                Card(
                  child: ListTile(
                    leading: const Icon(Icons.receipt_long,
                        color: HamnaColors.navy),
                    title: Text(p.course,
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text('${fmtDate(p.date)} • ${p.method}'),
                    trailing: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(_money(p.amount),
                            style: const TextStyle(
                                fontWeight: FontWeight.w800)),
                        chip(p.status.name),
                      ],
                    ),
                  ),
                ),
              const SizedBox(height: 16),
            ],
          ),
        );
      },
    );
  }
}
