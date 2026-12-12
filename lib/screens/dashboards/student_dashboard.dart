// Student dashboard: progress, teacher, next class, trials,
// subscription and recent payments.
import 'package:flutter/material.dart';
import '../../localization.dart';

import '../../app_state.dart';
import '../../models.dart';
import '../../theme.dart';
import '../../widgets/common.dart';
import '../../widgets/home_banners.dart';
import '../announcements_screen.dart';
import '../attendance_screen.dart';
import '../classes_screen.dart';
import '../fee_payment_screen.dart';
import '../live_class_screen.dart';

class StudentDashboard extends StatelessWidget {
  const StudentDashboard({super.key});

  String _money(double v) => '\$${v.toStringAsFixed(2)}';

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null) {
          return Center(child: Text(tr('Please sign in.')));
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
            .where(
              (c) =>
                  c.status == ClassStatus.scheduled &&
                  c.dateTime.isAfter(DateTime.now()),
            )
            .toList();
        final nextClass = upcoming.isEmpty ? null : upcoming.first;
        final myTrials =
            state.trials.where((t) => t.studentId == me.id).toList()
              ..sort((a, b) => b.dateTime.compareTo(a.dateTime));
        final myEnrollments = state.enrollments
            .where((e) => e.studentId == me.id)
            .toList();
        final activeEnrollment = myEnrollments.where((e) => e.active).toList();
        final recentPayments =
            state.payments.where((p) => p.studentId == me.id).toList()
              ..sort((a, b) => b.date.compareTo(a.date));

        final now = DateTime.now();
        final classesThisMonth = state
            .classesForStudent(me.id)
            .where(
              (c) =>
                  c.dateTime.year == now.year && c.dateTime.month == now.month,
            )
            .length;
        final attendedCount = state
            .classesWithAttendanceFor(me)
            .where((c) => c.attendance == AttendanceStatus.attended)
            .length;

        return SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Greeting card (design reference).
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  gradient: HamnaColors.heroGradient,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            tr('Assalamu Alaikum,'),
                            style: TextStyle(color: HamnaColors.goldLight),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            me.name,
                            style: hamnaHeading(24, color: Colors.white),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            tr('${profile.course} • ${profile.level}'),
                            style: const TextStyle(color: Colors.white70),
                          ),
                          const SizedBox(height: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: HamnaColors.gold,
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(
                              tr(
                                activeEnrollment.isEmpty
                                    ? 'Free Trial Student'
                                    : '${activeEnrollment.first.planName} Student',
                              ),
                              style: const TextStyle(
                                color: HamnaColors.greenDeep,
                                fontSize: 12,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    AvatarCircle(
                      name: me.name,
                      color: me.avatarColor,
                      radius: 34,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              const AnnouncementBar(),
              HomeBanners(
                role: Role.student,
                referralCode: profile.referralCode,
              ),
              const SizedBox(height: 14),
              // Continue Learning card (design reference).
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(
                  gradient: HamnaColors.heroGradient,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      tr('Continue Learning'),
                      style: TextStyle(color: HamnaColors.goldLight),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      profile.currentSurah.isEmpty
                          ? profile.course
                          : profile.currentSurah,
                      style: hamnaHeading(22, color: Colors.white),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      tr(
                        '${profile.course} • ${profile.lessonsCompleted} lessons completed',
                      ),
                      style: const TextStyle(color: Colors.white70),
                    ),
                    const SizedBox(height: 12),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: LinearProgressIndicator(
                        value: profile.progressPercent / 100,
                        minHeight: 8,
                        backgroundColor: Colors.white24,
                        color: HamnaColors.goldLight,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          tr(
                            '${profile.progressPercent.toStringAsFixed(0)}% Completed',
                          ),
                          style: const TextStyle(color: Colors.white70),
                        ),
                        ElevatedButton(
                          onPressed: () =>
                              pushScreen(context, const ClassesScreen()),
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.white,
                            foregroundColor: HamnaColors.navy,
                            minimumSize: const Size(0, 38),
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(20),
                            ),
                          ),
                          child: Text(tr('Continue ›')),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 14),
              // Stats row (real numbers only).
              Row(
                children: [
                  Expanded(
                    child: StatCard(
                      label: tr('Classes This Month'),
                      value: '$classesThisMonth',
                      icon: Icons.menu_book_outlined,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: StatCard(
                      label: tr('Lessons Completed'),
                      value: '${profile.lessonsCompleted}',
                      icon: Icons.star_outline,
                      color: HamnaColors.gold,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: StatCard(
                      label: tr('Classes Attended'),
                      value: '$attendedCount',
                      icon: Icons.local_fire_department_outlined,
                      color: HamnaColors.amber,
                    ),
                  ),
                ],
              ),
              const SectionTitle(title: 'Upcoming Class'),
              if (nextClass == null)
                Card(
                  child: ListTile(
                    leading: Icon(
                      Icons.calendar_today_outlined,
                      color: HamnaColors.navyMid,
                    ),
                    title: Text(tr('No upcoming class scheduled.')),
                    subtitle: Text(tr('Book a free trial to get started.')),
                  ),
                )
              else
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(nextClass.course, style: hamnaHeading(17)),
                        const SizedBox(height: 4),
                        Text(
                          '${fmtDate(nextClass.dateTime)} at ${fmtTime(nextClass.dateTime)} • ${nextClass.durationMin} min'
                          '${teacherUser == null ? '' : ' • with ${teacherUser.name}'}',
                        ),
                        const SizedBox(height: 12),
                        GoldButton(
                          label: tr('Join Now'),
                          icon: Icons.video_call_outlined,
                          onPressed: () => pushScreen(
                            context,
                            LiveClassScreen(classId: nextClass.id),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              const SectionTitle(title: 'My teacher'),
              if (teacherUser == null || teacherProfile == null)
                Card(
                  child: ListTile(
                    leading: Icon(Icons.school, color: HamnaColors.navy),
                    title: Text(tr('No teacher assigned yet')),
                    subtitle: Text(tr('Browse teachers to book a free trial.')),
                  ),
                )
              else
                Card(
                  child: ListTile(
                    leading: AvatarCircle(
                      name: teacherUser.name,
                      color: teacherUser.avatarColor,
                    ),
                    title: Text(
                      teacherUser.name,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(
                      tr(
                        '${teacherProfile.courses.join(', ')} • ${teacherProfile.rating.toStringAsFixed(1)}★ • Monthly fee set by your teacher${profile.teacherSetFee != null ? ' — agreed in chat, live now' : ''}',
                      ),
                    ),
                    trailing: Text(
                      tr(
                        '\$${state.effectiveFeeFor(me.id, profile.teacherId!).toStringAsFixed(0)}/mo',
                      ),
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                  ),
                ),
              const SectionTitle(title: 'Attendance'),
              Builder(
                builder: (_) {
                  final mine = state.classesWithAttendanceFor(me);
                  final attended = mine
                      .where((c) => c.attendance == AttendanceStatus.attended)
                      .length;
                  final notHeld = mine
                      .where((c) => c.attendance == AttendanceStatus.notHeld)
                      .length;
                  return Card(
                    child: ListTile(
                      leading: const Icon(
                        Icons.fact_check,
                        color: HamnaColors.green,
                      ),
                      title: Text(
                        tr('Classes attended: $attended • Not held: $notHeld'),
                      ),
                      subtitle: Text(
                        tr('See which classes happened and which did not.'),
                      ),
                      trailing: TextButton(
                        onPressed: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => const AttendanceScreen(),
                            ),
                          );
                        },
                        child: Text(tr('View')),
                      ),
                    ),
                  );
                },
              ),
              const SectionTitle(title: 'My trial bookings'),
              if (myTrials.isEmpty)
                Text(
                  tr('No trial bookings yet.'),
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
              for (final t in myTrials)
                Card(
                  child: ListTile(
                    leading: const Icon(
                      Icons.calendar_today,
                      color: HamnaColors.navy,
                    ),
                    title: Text(
                      t.course,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(
                      tr(
                        '${state.userById(t.teacherId).name} • ${fmtDate(t.dateTime)} ${fmtTime(t.dateTime)}',
                      ),
                    ),
                    trailing: chip(t.status.name),
                  ),
                ),
              if (myTrials.isNotEmpty)
                GoldButton(
                  label: tr('After trial: choose plan & pay fee'),
                  icon: Icons.payments_outlined,
                  onPressed: () => pushScreen(
                    context,
                    FeePaymentScreen(teacherId: myTrials.first.teacherId),
                  ),
                ),
              const SectionTitle(title: 'My fee plan'),
              if (activeEnrollment.isEmpty)
                Text(
                  tr(
                    'No fee plan paid yet. Book a free trial, then choose a plan and pay the fee.',
                  ),
                  style: TextStyle(color: HamnaColors.textMuted),
                )
              else
                for (final s in activeEnrollment)
                  Card(
                    child: ListTile(
                      leading: const Icon(
                        Icons.payments_outlined,
                        color: HamnaColors.green,
                      ),
                      title: Text(
                        tr('${s.planName} fee plan — ${s.course}'),
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Text(
                        tr(
                          'Since ${fmtDate(s.startDate)} • ${state.userById(s.teacherId).name}',
                        ),
                      ),
                      trailing: Text(
                        _money(s.feeAmount),
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
              ValueListenableBuilder<String>(
                valueListenable: appLanguage,
                builder: (context, language, _) {
                  // Same localized copy as the student referral banner:
                  // no bonus percent/amount is promised anywhere.
                  final copy = bannersFor(Role.student, language)[3];
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      SectionTitle(title: copy.title),
                      Card(
                        child: ListTile(
                          leading: const Icon(
                            Icons.card_giftcard,
                            color: HamnaColors.gold,
                          ),
                          title: SelectableText(
                            profile.referralCode.isEmpty
                                ? '—'
                                : profile.referralCode,
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              color: HamnaColors.navy,
                              letterSpacing: 1.2,
                            ),
                          ),
                          subtitle: Text(copy.body),
                        ),
                      ),
                    ],
                  );
                },
              ),
              const SectionTitle(title: 'Recent payments'),
              if (recentPayments.isEmpty)
                Text(
                  tr('No payments yet.'),
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
              for (final p in recentPayments.take(5))
                Card(
                  child: ListTile(
                    leading: const Icon(
                      Icons.receipt_long,
                      color: HamnaColors.navy,
                    ),
                    title: Text(
                      p.course,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(tr('${fmtDate(p.date)} • ${p.method}')),
                    trailing: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(
                          _money(p.amount),
                          style: const TextStyle(fontWeight: FontWeight.w800),
                        ),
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
