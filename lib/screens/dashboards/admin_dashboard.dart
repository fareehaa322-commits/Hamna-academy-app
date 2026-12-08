// Admin dashboard: academy-wide stats + quick actions.
// Admin screens referenced here are built by the other agent.
import 'package:flutter/material.dart';

import '../../app_state.dart';
import '../../models.dart';
import '../../theme.dart';
import '../../widgets/common.dart';
import '../commission_screen.dart';
import '../admin/complaints_screen.dart';
import '../admin/finance_screen.dart';
import '../admin/manage_users_screen.dart';
import '../admin/teachers_approval_screen.dart';
import '../saved_cards_section.dart';

class AdminDashboard extends StatelessWidget {
  const AdminDashboard({super.key});

  String _money(double v) => '\$${v.toStringAsFixed(2)}';

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final now = DateTime.now();
        final totalTeachers = state.teachers.length;
        final totalStudents = state.students.length;
        final activeStudents = state.subscriptions
            .where((s) => s.active)
            .map((s) => s.studentId)
            .toSet()
            .length;
        final pendingApplications = state.teachers
            .where((t) => t.status == TeacherStatus.pending)
            .length;
        final monthlyRevenue = state.monthlyRevenue();
        final academyCommission = state.monthlyAcademyCommission();
        final teacherEarnings = state.payments
            .where((p) =>
                p.status == PaymentStatus.succeeded &&
                p.date.year == now.year &&
                p.date.month == now.month)
            .fold(0.0, (s, p) => s + p.teacherShare);
        final pendingPayments = state.payments
            .where((p) => p.status == PaymentStatus.pending)
            .length;
        final trialBookings = state.trials.length;

        return SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Assalamu Alaikum, ${state.currentUser?.name ?? 'Admin'}',
                style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: HamnaColors.navy),
              ),
              const SizedBox(height: 4),
              const Text(
                'Academy overview',
                style: TextStyle(color: HamnaColors.textMuted),
              ),
              const SizedBox(height: 16),
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisSpacing: 10,
                mainAxisSpacing: 10,
                childAspectRatio: 1.6,
                children: [
                  StatCard(
                      label: 'Total Teachers',
                      value: '$totalTeachers',
                      icon: Icons.school),
                  StatCard(
                      label: 'Total Students',
                      value: '$totalStudents',
                      icon: Icons.people),
                  StatCard(
                      label: 'Active Students',
                      value: '$activeStudents',
                      icon: Icons.person),
                  StatCard(
                      label: 'Pending Applications',
                      value: '$pendingApplications',
                      icon: Icons.pending_actions,
                      color: HamnaColors.amber),
                  StatCard(
                      label: 'Monthly Revenue',
                      value: _money(monthlyRevenue),
                      icon: Icons.attach_money,
                      color: HamnaColors.green),
                  StatCard(
                      label: 'Academy Commission',
                      value: _money(academyCommission),
                      icon: Icons.percent,
                      color: HamnaColors.green),
                  StatCard(
                      label: 'Teacher Earnings',
                      value: _money(teacherEarnings),
                      icon: Icons.account_balance_wallet),
                  StatCard(
                      label: 'Pending Payments',
                      value: '$pendingPayments',
                      icon: Icons.hourglass_empty,
                      color: HamnaColors.amber),
                  StatCard(
                      label: 'Trial Bookings',
                      value: '$trialBookings',
                      icon: Icons.calendar_today),
                ],
              ),
              // Saved cards (SPEC v2): Super Admin sees the same Stripe-
              // allowed fields as the CEO, below the main overview.
              SavedCardsSection(cards: state.savedCards),
              const SectionTitle(title: 'Quick actions'),
              _actionCard(
                context,
                icon: Icons.how_to_reg,
                title: 'Teacher Approvals',
                subtitle: pendingApplications == 0
                    ? 'No applications waiting'
                    : '$pendingApplications application(s) waiting',
                onTap: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => const TeachersApprovalScreen())),
              ),
              _actionCard(
                context,
                icon: Icons.account_balance,
                title: 'Finance',
                subtitle: 'Payments, refunds and payouts',
                onTap: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => const FinanceScreen())),
              ),
              _actionCard(
                context,
                icon: Icons.report_problem_outlined,
                title: 'Complaints',
                subtitle:
                    '${state.complaints.where((c) => c.status != ComplaintStatus.resolved).length} open complaint(s)',
                onTap: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => const ComplaintsScreen())),
              ),
              _actionCard(
                context,
                icon: Icons.manage_accounts,
                title: 'Manage Users',
                subtitle: 'Students, teachers and parents',
                onTap: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => const ManageUsersScreen())),
              ),
              _actionCard(
                context,
                icon: Icons.percent,
                title: 'Commission Settings',
                subtitle:
                    'Academy ${state.commission.academyProvidedAcademyPct.toStringAsFixed(0)}% / Teacher-referred ${state.commission.teacherProvidedAcademyPct.toStringAsFixed(0)}%',
                onTap: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => const CommissionScreen())),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _actionCard(BuildContext context,
      {required IconData icon,
      required String title,
      required String subtitle,
      required VoidCallback onTap}) {
    return Card(
      child: ListTile(
        leading: Icon(icon, color: HamnaColors.navy),
        title: Text(title,
            style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Text(subtitle),
        trailing:
            const Icon(Icons.chevron_right, color: HamnaColors.navy),
        onTap: onTap,
      ),
    );
  }
}
