// HAMNA Academy — Admin: finance screen.
import 'package:flutter/material.dart';
import '../../models.dart';
import '../../app_state.dart';
import '../../widgets/common.dart';

class FinanceScreen extends StatelessWidget {
  const FinanceScreen({super.key});

  double _totalFor(List<PaymentRecord> list) =>
      list.fold(0.0, (s, p) => s + p.amount);

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final now = DateTime.now();
        final lastMonth =
            now.month == 1 ? DateTime(now.year - 1, 12) : DateTime(now.year, now.month - 1);
        final succeeded = state.payments
            .where((p) => p.status == PaymentStatus.succeeded)
            .toList();
        final thisMonth = succeeded
            .where((p) => p.date.year == now.year && p.date.month == now.month)
            .toList();
        final prevMonth = succeeded
            .where((p) =>
                p.date.year == lastMonth.year &&
                p.date.month == lastMonth.month)
            .toList();
        final failedCount = state.payments
            .where((p) => p.status == PaymentStatus.failed)
            .length;
        final refundedTotal = _totalFor(state.payments
            .where((p) => p.status == PaymentStatus.refunded)
            .toList());
        final academyCommission =
            succeeded.fold(0.0, (s, p) => s + p.academyCommission);
        final teacherEarnings =
            succeeded.fold(0.0, (s, p) => s + p.teacherShare);
        final pendingWithdrawals = state.withdrawals
            .where((w) => w.status == WithdrawalStatus.pending)
            .toList();
        final thisTotal = _totalFor(thisMonth);
        final prevTotal = _totalFor(prevMonth);
        final diff = thisTotal - prevTotal;

        return Scaffold(
          appBar: AppBar(title: const Text('Finance')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                GridView.count(
                  crossAxisCount: 2,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  childAspectRatio: 1.6,
                  children: [
                    StatCard(
                        label: 'Monthly revenue (this month)',
                        value: '\$${state.monthlyRevenue().toStringAsFixed(2)}',
                        icon: Icons.payments),
                    StatCard(
                        label: 'Academy commission (this month)',
                        value:
                            '\$${state.monthlyAcademyCommission().toStringAsFixed(2)}',
                        icon: Icons.percent),
                    StatCard(
                        label: 'Teacher earnings (all succeeded)',
                        value: '\$${teacherEarnings.toStringAsFixed(2)}',
                        icon: Icons.account_balance_wallet),
                    StatCard(
                        label: 'Academy commission (all succeeded)',
                        value: '\$${academyCommission.toStringAsFixed(2)}',
                        icon: Icons.account_balance),
                  ],
                ),
                const SectionTitle(title: 'Payments summary'),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                            'Succeeded total: \$${_totalFor(succeeded).toStringAsFixed(2)} (${succeeded.length} payments)'),
                        Text('Failed payments: $failedCount'),
                        Text(
                            'Refunded total: \$${refundedTotal.toStringAsFixed(2)}'),
                        Text(
                            'Pending payments: ${state.payments.where((p) => p.status == PaymentStatus.pending).length}'),
                      ],
                    ),
                  ),
                ),
                const SectionTitle(title: 'Monthly report'),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                            'This month: \$${thisTotal.toStringAsFixed(2)} (${thisMonth.length} payments)'),
                        Text(
                            'Last month: \$${prevTotal.toStringAsFixed(2)} (${prevMonth.length} payments)'),
                        Text(
                          diff >= 0
                              ? 'Change: +\$${diff.toStringAsFixed(2)} vs last month'
                              : 'Change: -\$${(-diff).toStringAsFixed(2)} vs last month',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                  ),
                ),
                const SectionTitle(title: 'Payment cutting — Stripe → Payoneer'),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                            'Rates: bank ${state.commission.bankFeePct.toStringAsFixed(0)}% + academy ${state.commission.academyFeePct.toStringAsFixed(0)}% = total ${state.commission.totalCutPct.toStringAsFixed(0)}%'),
                        Text(
                            'On succeeded payments (\$${_totalFor(succeeded).toStringAsFixed(2)}): bank \$${state.commission.bankCut(_totalFor(succeeded)).toStringAsFixed(2)} • academy \$${state.commission.academyFee(_totalFor(succeeded)).toStringAsFixed(2)} • teachers keep \$${state.commission.teacherNet(_totalFor(succeeded)).toStringAsFixed(2)}'),
                        const Text(
                          'Rates are settings — change them in Commission Settings (Super Admin / CEO).',
                          style: TextStyle(fontSize: 12, color: Colors.grey),
                        ),
                      ],
                    ),
                  ),
                ),
                const SectionTitle(title: 'Pending withdrawals'),
                if (pendingWithdrawals.isEmpty)
                  const Text('No pending withdrawals.',
                      style: TextStyle(color: Colors.grey))
                else
                  for (final w in pendingWithdrawals)
                    Card(
                      child: ListTile(
                        leading: AvatarCircle(
                            name: state.userById(w.teacherId).name,
                            color: state.userById(w.teacherId).avatarColor),
                        title: Text(
                            '${state.userById(w.teacherId).name} — \$${w.amount.toStringAsFixed(2)}',
                            style: const TextStyle(
                                fontWeight: FontWeight.w700)),
                        subtitle: Text(fmtDate(w.date)),
                        trailing: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            IconButton(
                              icon: const Icon(Icons.check,
                                  color: Colors.green),
                              tooltip: 'Approve',
                              onPressed: () async {
                                final ok = await showConfirm(
                                    context,
                                    'Approve withdrawal',
                                    'Approve the \$${w.amount.toStringAsFixed(2)} payout to ${state.userById(w.teacherId).name}?');
                                if (ok == true && context.mounted) {
                                  state.decideWithdrawal(w.id, true);
                                  showSnack(
                                      context, 'Withdrawal approved.');
                                }
                              },
                            ),
                            IconButton(
                              icon:
                                  const Icon(Icons.close, color: Colors.red),
                              tooltip: 'Reject',
                              onPressed: () async {
                                final ok = await showConfirm(
                                    context,
                                    'Reject withdrawal',
                                    'Reject the \$${w.amount.toStringAsFixed(2)} payout to ${state.userById(w.teacherId).name}?');
                                if (ok == true && context.mounted) {
                                  state.decideWithdrawal(w.id, false);
                                  showSnack(
                                      context, 'Withdrawal rejected.');
                                }
                              },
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
