// Teacher earnings & withdrawals (FINAL spec section 9).
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'bank_account_screen.dart';

class EarningsScreen extends StatelessWidget {
  const EarningsScreen({super.key});

  Future<void> _withdraw(BuildContext context, String teacherId) async {
    final state = AppState.instance;
    final bank = state.bankAccountFor(teacherId);
    final withdrawable = state.teacherWithdrawableBalance(teacherId);
    if (bank == null ||
        bank.verificationStatus != VerificationStatus.verified) {
      showSnack(context,
          'Add a verified bank account first (Bank Account Details).',
          error: true);
      return;
    }
    final ctrl = TextEditingController();
    final amount = await showDialog<double>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(tr('Request withdrawal')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(tr('Withdrawable balance: ${money(withdrawable)}')),
            Text(tr('To: ${bank.bankName} ${bank.maskedAccountNumber}')),
            const SizedBox(height: 12),
            TextField(
              controller: ctrl,
              keyboardType:
                  const TextInputType.numberWithOptions(decimal: true),
              decoration: InputDecoration(labelText: tr('Amount (\$)')),
            ),
          ],
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: Text(tr('Cancel'))),
          ElevatedButton(
            onPressed: () =>
                Navigator.pop(ctx, double.tryParse(ctrl.text.trim())),
            child: Text(tr('Submit')),
          ),
        ],
      ),
    );
    ctrl.dispose();
    if (amount == null) return;
    final ok = state.requestWithdrawal(teacherId, amount);
    if (context.mounted) {
      showSnack(
          context,
          ok
              ? 'Withdrawal request submitted to your bank account.'
              : 'Enter an amount up to ${money(withdrawable)}.',
          error: !ok);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null || me.role != Role.teacher) {
          return Scaffold(
              body: Center(child: Text(tr('Teacher account required.'))));
        }
        final withdrawals = state.withdrawalsFor(me.id);
        final payments = state.paymentsForTeacher(me.id);
        final bank = state.bankAccountFor(me.id);
        return Scaffold(
          appBar: AppBar(title: Text(tr('My Earnings & Withdrawals'))),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                GridView.count(
                  crossAxisCount: 2,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  crossAxisSpacing: 10,
                  mainAxisSpacing: 10,
                  childAspectRatio: 1.55,
                  children: [
                    StatCard(
                        label: tr('Total earnings'),
                        value: money(state.teacherEarnings(me.id)),
                        icon: Icons.attach_money,
                        color: HamnaColors.green),
                    StatCard(
                        label: tr('Available balance'),
                        value: money(state.teacherAvailableBalance(me.id)),
                        icon: Icons.account_balance_wallet),
                    StatCard(
                        label: tr('Pending earnings'),
                        value: money(state.teacherPendingEarnings(me.id)),
                        icon: Icons.hourglass_bottom,
                        color: HamnaColors.amber),
                    StatCard(
                        label: tr('Withdrawable balance'),
                        value: money(state.teacherWithdrawableBalance(me.id)),
                        icon: Icons.payments_outlined,
                        color: HamnaColors.green),
                  ],
                ),
                const SizedBox(height: 14),
                GoldButton(
                  label: tr('Request withdrawal to bank account'),
                  icon: Icons.account_balance,
                  onPressed: () => _withdraw(context, me.id),
                ),
                const SizedBox(height: 10),
                MenuTile(
                  icon: Icons.account_balance_outlined,
                  title: 'Bank Account Details',
                  subtitle: bank == null
                      ? 'No bank account added'
                      : '${bank.bankName} ${bank.maskedAccountNumber} • ${verificationStatusLabel(bank.verificationStatus)}',
                  onTap: () => pushScreen(context, const BankAccountScreen()),
                ),
                const SectionTitle(title: 'Withdrawal requests'),
                if (withdrawals.isEmpty)
                  Text(tr('No withdrawal requests yet.'),
                      style: TextStyle(color: HamnaColors.textMuted)),
                for (final w in withdrawals)
                  Card(
                    child: ListTile(
                      leading: const Icon(Icons.payments_outlined,
                          color: HamnaColors.navy),
                      title: Text(tr('${money(w.amount)} • ${w.statusLabel}'),
                          style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text(tr('${fmtDate(w.date)} • To ${w.destinationMasked}\nRef: ${w.transactionReference}')),
                      trailing: chip(w.statusLabel),
                    ),
                  ),
                const SectionTitle(title: 'Payment history'),
                if (payments.isEmpty)
                  Text(tr('No payments yet.'),
                      style: TextStyle(color: HamnaColors.textMuted)),
                for (final p in payments)
                  Card(
                    child: ListTile(
                      leading: const Icon(Icons.receipt_long_outlined,
                          color: HamnaColors.navy),
                      title: Text(tr('${money(p.teacherShare)} (your share of ${money(p.amount)})'),
                          style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text(
                          '${p.course} • ${fmtDate(p.date)} • ${p.status.name}'
                          '${p.receiptNumber.isEmpty ? '' : ' • ${p.receiptNumber}'}'),
                      trailing: chip(p.status.name),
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
