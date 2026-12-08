// CEO dashboard (SPEC v2): revenue, saved cards (last 4 + brand + expiry
// ONLY — never full numbers), subscriptions overview, teacher/student totals.
import 'package:flutter/material.dart';

import '../../app_state.dart';
import '../../models.dart';
import '../../theme.dart';
import '../../widgets/common.dart';
import '../admin/finance_screen.dart';
import '../commission_screen.dart';
import '../saved_cards_section.dart';
import '../subscriptions_screen.dart';

class CeoDashboard extends StatelessWidget {
  const CeoDashboard({super.key});

  String _money(double v) => '\$${v.toStringAsFixed(2)}';

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        final monthlyRevenue = state.monthlyRevenue();
        final academyCommission = state.monthlyAcademyCommission();
        final totalRevenue = state.payments
            .where((p) => p.status == PaymentStatus.succeeded)
            .fold(0.0, (s, p) => s + p.amount);
        final totalTeachers = state.teachers.length;
        final approvedTeachers = state.teachers
            .where((t) => t.status == TeacherStatus.approved)
            .length;
        final totalStudents = state.students.length;
        final activeStudentSubs =
            state.subscriptions.where((s) => s.active).length;
        final inactiveStudentSubs =
            state.subscriptions.where((s) => !s.active).length;
        final activeTeacherSubs = state.teacherSubscriptions
            .where((s) => s.active)
            .length;
        final canSeeCards =
            me != null && state.cardsVisibleTo(me);

        return SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Assalamu Alaikum, ${me?.name ?? 'CEO'}',
                style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: HamnaColors.navy),
              ),
              const SizedBox(height: 4),
              const Text(
                'CEO dashboard — academy at a glance',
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
                      label: 'Monthly revenue',
                      value: _money(monthlyRevenue),
                      icon: Icons.attach_money,
                      color: HamnaColors.green),
                  StatCard(
                      label: 'Academy commission (month)',
                      value: _money(academyCommission),
                      icon: Icons.percent,
                      color: HamnaColors.green),
                  StatCard(
                      label: 'Total revenue',
                      value: _money(totalRevenue),
                      icon: Icons.account_balance),
                  StatCard(
                      label: 'Teachers',
                      value: '$approvedTeachers / $totalTeachers approved',
                      icon: Icons.school),
                  StatCard(
                      label: 'Students',
                      value: '$totalStudents',
                      icon: Icons.people),
                  StatCard(
                      label: 'Active student subscriptions',
                      value: '$activeStudentSubs',
                      icon: Icons.subscriptions),
                ],
              ),
              // Saved cards sit directly below the main overview (SPEC v2):
              // every field Stripe allows + a Stripe Dashboard link.
              // Full card numbers are never stored or shown.
              if (canSeeCards)
                SavedCardsSection(cards: state.savedCards)
              else
                const Text(
                    'Saved cards are visible to Super Admin and CEO only.',
                    style: TextStyle(color: Colors.grey)),
              const SectionTitle(title: 'Subscriptions overview'),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                          'Teacher app plans: $activeTeacherSubs active of ${state.teacherSubscriptions.length}'),
                      Text(
                          'Student subscriptions: $activeStudentSubs active, $inactiveStudentSubs inactive'),
                      const SizedBox(height: 6),
                      const Text(
                        'Teachers with an active subscription get more students.',
                        style: TextStyle(fontSize: 12, color: Colors.grey),
                      ),
                    ],
                  ),
                ),
              ),
              const SectionTitle(title: 'Payment cutting (live settings)'),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                          'Bank fee: ${state.commission.bankFeePct.toStringAsFixed(0)}%'),
                      Text(
                          'Academy fee: ${state.commission.academyFeePct.toStringAsFixed(0)}%'),
                      Text(
                        'Total cutting: ${state.commission.totalCutPct.toStringAsFixed(0)}% — teacher keeps ${(100 - state.commission.totalCutPct).toStringAsFixed(0)}%',
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      const SizedBox(height: 6),
                      const Text(
                        'Rates are settings, not hard-coded — change them in Commission Settings.',
                        style: TextStyle(fontSize: 12, color: Colors.grey),
                      ),
                    ],
                  ),
                ),
              ),
              const SectionTitle(title: 'Quick actions'),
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
                icon: Icons.percent,
                title: 'Commission & Cutting Settings',
                subtitle:
                    'Bank ${state.commission.bankFeePct.toStringAsFixed(0)}% + academy ${state.commission.academyFeePct.toStringAsFixed(0)}%',
                onTap: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => const CommissionScreen())),
              ),
              _actionCard(
                context,
                icon: Icons.subscriptions,
                title: 'Subscriptions',
                subtitle: 'Plans \$10 / \$20 / \$30 — who is active',
                onTap: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => const SubscriptionsScreen())),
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
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Text(subtitle),
        trailing: const Icon(Icons.chevron_right, color: HamnaColors.navy),
        onTap: onTap,
      ),
    );
  }
}
