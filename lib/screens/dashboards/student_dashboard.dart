// Student dashboard: progress, teacher, next class, trials,
// subscription and recent payments.
import 'package:flutter/material.dart';

import '../../app_state.dart';
import '../../models.dart';
import '../../theme.dart';
import '../../widgets/common.dart';
import '../attendance_screen.dart';
import '../chat_list_screen.dart';
import '../classes_screen.dart';
import '../complaints_screen.dart';
import '../fee_payment_screen.dart';
import '../live_class_screen.dart';
import '../live_support_screen.dart';
import '../notifications_screen.dart';
import '../payments_screen.dart';
import '../profile_screen.dart';
import '../student_cards_screen.dart';
import '../teachers_screen.dart';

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

        Widget quickAccess(IconData icon, String label, VoidCallback onTap) {
          return InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: onTap,
            child: Container(
              padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 4),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: HamnaColors.cardBorder),
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(icon, color: HamnaColors.navyMid, size: 24),
                  const SizedBox(height: 6),
                  Text(
                    label,
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      fontSize: 11.5,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ),
          );
        }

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
                          const Text(
                            'Assalamu Alaikum,',
                            style: TextStyle(color: HamnaColors.goldLight),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            me.name,
                            style: hamnaHeading(24, color: Colors.white),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${profile.course} • ${profile.level}',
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
                              activeEnrollment.isEmpty
                                  ? 'Free Trial Student'
                                  : '${activeEnrollment.first.planName} Student',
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
                    const Text(
                      'Continue Learning',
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
                      '${profile.course} • ${profile.lessonsCompleted} lessons completed',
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
                          '${profile.progressPercent.toStringAsFixed(0)}% Completed',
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
                          child: const Text('Continue ›'),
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
                      label: 'Classes This Month',
                      value: '$classesThisMonth',
                      icon: Icons.menu_book_outlined,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: StatCard(
                      label: 'Lessons Completed',
                      value: '${profile.lessonsCompleted}',
                      icon: Icons.star_outline,
                      color: HamnaColors.gold,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: StatCard(
                      label: 'Classes Attended',
                      value: '$attendedCount',
                      icon: Icons.local_fire_department_outlined,
                      color: HamnaColors.amber,
                    ),
                  ),
                ],
              ),
              const SectionTitle(title: 'Quick Access'),
              GridView.count(
                crossAxisCount: 4,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: 10,
                crossAxisSpacing: 10,
                childAspectRatio: 0.82,
                children: [
                  quickAccess(
                    Icons.groups_outlined,
                    'My Classes',
                    () => pushScreen(context, const ClassesScreen()),
                  ),
                  quickAccess(
                    Icons.credit_card_outlined,
                    'My Cards',
                    () => pushScreen(context, const StudentCardsScreen()),
                  ),
                  quickAccess(
                    Icons.school_outlined,
                    'Browse Teachers',
                    () => pushScreen(context, const TeachersScreen(standalone: true)),
                  ),
                  quickAccess(
                    Icons.calendar_today_outlined,
                    'Free Trial',
                    () => pushScreen(context, const TeachersScreen(standalone: true)),
                  ),
                  quickAccess(
                    Icons.play_circle_outline,
                    'Recordings',
                    () => pushScreen(context, const ClassesScreen()),
                  ),
                  quickAccess(
                    Icons.bar_chart_outlined,
                    'Progress',
                    () => pushScreen(context, const AttendanceScreen()),
                  ),
                  quickAccess(
                    Icons.payments_outlined,
                    'Payments',
                    () => pushScreen(context, const PaymentsScreen()),
                  ),
                  quickAccess(
                    Icons.more_horiz,
                    'More',
                    () => pushScreen(context, const ProfileScreen()),
                  ),
                ],
              ),
              const SectionTitle(title: 'Upcoming Class'),
              if (nextClass == null)
                const Card(
                  child: ListTile(
                    leading: Icon(
                      Icons.calendar_today_outlined,
                      color: HamnaColors.navyMid,
                    ),
                    title: Text('No upcoming class scheduled.'),
                    subtitle: Text('Book a free trial to get started.'),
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
                          label: 'Join Now',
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
                      color: teacherUser.avatarColor,
                    ),
                    title: Text(
                      teacherUser.name,
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(
                      '${teacherProfile.courses.join(', ')} • ${teacherProfile.rating.toStringAsFixed(1)}★ • Monthly fee set by your teacher${profile.teacherSetFee != null ? ' — agreed in chat, live now' : ''}',
                    ),
                    trailing: Text(
                      '\$${state.effectiveFeeFor(me.id, profile.teacherId!).toStringAsFixed(0)}/mo',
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
                        'Classes attended: $attended • Not held: $notHeld',
                      ),
                      subtitle: const Text(
                        'See which classes happened and which did not.',
                      ),
                      trailing: TextButton(
                        onPressed: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => const AttendanceScreen(),
                            ),
                          );
                        },
                        child: const Text('View'),
                      ),
                    ),
                  );
                },
              ),
              const SectionTitle(title: 'My trial bookings'),
              if (myTrials.isEmpty)
                const Text(
                  'No trial bookings yet.',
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
                      '${state.userById(t.teacherId).name} • ${fmtDate(t.dateTime)} ${fmtTime(t.dateTime)}',
                    ),
                    trailing: chip(t.status.name),
                  ),
                ),
              if (myTrials.isNotEmpty)
                GoldButton(
                  label: 'After trial: choose plan & pay fee',
                  icon: Icons.payments_outlined,
                  onPressed: () => pushScreen(
                    context,
                    FeePaymentScreen(teacherId: myTrials.first.teacherId),
                  ),
                ),
              const SectionTitle(title: 'My fee plan'),
              if (activeEnrollment.isEmpty)
                const Text(
                  'No fee plan paid yet. Book a free trial, then choose a plan and pay the fee.',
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
                        '${s.planName} fee plan — ${s.course}',
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Text(
                        'Since ${fmtDate(s.startDate)} • ${state.userById(s.teacherId).name}',
                      ),
                      trailing: Text(
                        _money(s.feeAmount),
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                  ),
              const SectionTitle(title: 'Recent payments'),
              if (recentPayments.isEmpty)
                const Text(
                  'No payments yet.',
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
                    subtitle: Text('${fmtDate(p.date)} • ${p.method}'),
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

              const SectionTitle(title: 'Student portal'),
              MenuTile(
                icon: Icons.credit_card,
                title: 'My Cards / Save Card',
                subtitle: state.cardsForStudent(me.id).isEmpty
                    ? 'Add your card to pay your fee'
                    : state
                          .cardsForStudent(me.id)
                          .map((c) => '${c.brand} ${c.maskedNumber}')
                          .join(' • '),
                onTap: () => pushScreen(context, const StudentCardsScreen()),
              ),
              MenuTile(
                icon: Icons.payments_outlined,
                title: 'Pay Fee / Payment History',
                subtitle: 'Choose plan, pay with card, receipts',
                onTap: () => pushScreen(context, const PaymentsScreen()),
              ),
              MenuTile(
                icon: Icons.person_outline,
                title: 'My Profile',
                onTap: () => pushScreen(context, const ProfileScreen()),
              ),
              MenuTile(
                icon: Icons.school_outlined,
                title: 'Browse Teachers / Book Free Trial',
                onTap: () => pushScreen(context, const TeachersScreen(standalone: true)),
              ),
              MenuTile(
                icon: Icons.video_call_outlined,
                title: 'My Classes / Live Classes / Join Class',
                onTap: () => pushScreen(context, const ClassesScreen()),
              ),
              MenuTile(
                icon: Icons.fact_check_outlined,
                title: 'Attendance',
                onTap: () => pushScreen(context, const AttendanceScreen()),
              ),
              MenuTile(
                icon: Icons.chat_bubble_outline,
                title: 'Messages',
                onTap: () => pushScreen(context, const ChatListScreen()),
              ),
              MenuTile(
                icon: Icons.notifications_outlined,
                title: 'Notifications',
                onTap: () => pushScreen(context, const NotificationsScreen()),
              ),
              MenuTile(
                icon: Icons.report_problem_outlined,
                title: 'Complaints',
                onTap: () => pushScreen(context, const ComplaintsScreen()),
              ),
              MenuTile(
                icon: Icons.support_agent,
                title: 'Live Support',
                onTap: () => pushScreen(context, const LiveSupportScreen()),
              ),
              const SizedBox(height: 16),
            ],
          ),
        );
      },
    );
  }
}
