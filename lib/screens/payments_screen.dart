// Payments.
// Student: fee payment only (NO student subscription) — plans, My Cards,
// pending payments, receipts, payment history.
// Teacher: payment history / earnings summary.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'earnings_screen.dart';
import 'checkout_screen.dart';
import 'fee_payment_screen.dart';
import 'save_card_screen.dart';
import 'student_cards_screen.dart';

class PaymentsScreen extends StatelessWidget {
  const PaymentsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null) {
          return const Scaffold(body: Center(child: Text('Please log in.')));
        }
        if (me.role == Role.teacher) {
          final payments = state.paymentsForTeacher(me.id);
          return Scaffold(
            appBar: AppBar(title: const Text('Payment History')),
            body: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  MenuTile(
                    icon: Icons.attach_money,
                    title: 'My Earnings / My Withdrawals',
                    subtitle:
                        'Total ${money(state.teacherEarnings(me.id))} • Withdrawable ${money(state.teacherWithdrawableBalance(me.id))}',
                    onTap: () => pushScreen(context, const EarningsScreen()),
                  ),
                  const SectionTitle(title: 'Payment history'),
                  if (payments.isEmpty)
                    const Text('No payments yet.',
                        style: TextStyle(color: HamnaColors.textMuted)),
                  for (final p in payments) _paymentTile(state, p, teacher: true),
                ],
              ),
            ),
          );
        }
        // Student fee payment (no subscription).
        final profile = state.studentByUserId(me.id);
        final cards = state.cardsForStudent(me.id);
        final pending = state.pendingPaymentsForStudent(me.id);
        final history = state.paymentsForStudent(me.id);
        final enrollments =
            state.enrollments.where((e) => e.studentId == me.id).toList();
        return Scaffold(
          appBar: AppBar(title: const Text('Pay Fee / My Payments')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                MenuTile(
                  icon: Icons.credit_card,
                  title: 'My Cards / Save Card',
                  subtitle: cards.isEmpty
                      ? 'Add your card to pay your fee'
                      : cards
                          .map((c) => '${c.brand} ${c.maskedNumber}')
                          .join(' • '),
                  onTap: () =>
                      pushScreen(context, const StudentCardsScreen()),
                ),
                const SectionTitle(title: 'Fee plans'),
                const Text(
                  'You simply pay the decided fee — there is no student subscription.',
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
                const SizedBox(height: 8),
                for (final plan in kStudentPlans)
                  Card(
                    child: ListTile(
                      leading: const Icon(Icons.payments_outlined,
                          color: HamnaColors.navy),
                      title: Text(
                          '${plan.name} — ${money(profile.teacherSetFee ?? plan.monthlyFee)}/month',
                          style: const TextStyle(fontWeight: FontWeight.w800)),
                      subtitle: Text(
                          '${plan.classesPerWeek} classes/week'
                          '${profile.teacherSetFee != null ? ' • Fee decided by your teacher' : ''}'),
                      trailing: ElevatedButton(
                        onPressed: profile.teacherId == null
                            ? null
                            : () => pushScreen(
                                context,
                                FeePaymentScreen(
                                    teacherId: profile.teacherId!)),
                        child: const Text('Pay fee'),
                      ),
                    ),
                  ),
                if (profile.teacherId == null)
                  const Text(
                    'Browse teachers and book a free trial first; after the trial you choose a plan and pay here.',
                    style: TextStyle(color: HamnaColors.textMuted),
                  ),
                const SectionTitle(title: 'Pending payments'),
                if (pending.isEmpty)
                  const Text('No pending payments.',
                      style: TextStyle(color: HamnaColors.textMuted)),
                for (final p in pending)
                  Card(
                    child: ListTile(
                      leading: const Icon(Icons.hourglass_bottom,
                          color: HamnaColors.amber),
                      title: Text('${p.course} — ${money(p.amount)}',
                          style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text(
                          'Pending${p.dueDate == null ? '' : ' • Due ${fmtDate(p.dueDate!)}'} • Reminder: please pay your fee.'),
                      trailing: ElevatedButton(
                        onPressed: () async {
                          final record =
                              await Navigator.push<PaymentRecord>(
                            context,
                            MaterialPageRoute(
                              builder: (_) =>
                                  CheckoutScreen<PaymentRecord>(
                                itemName: p.course,
                                itemSubtitle:
                                    'Pending fee${p.dueDate == null ? '' : ' • Due ${fmtDate(p.dueDate!)}'}',
                                periodLabel: 'one-time',
                                amount: p.amount,
                                savedCards: cards,
                                onPay: (_) =>
                                    state.payPendingPaymentWithStripe(p.id),
                              ),
                            ),
                          );
                          if (!context.mounted || record == null) return;
                          showSnack(context,
                              'Payment confirmed. Receipt ${record.receiptNumber}.');
                        },
                        child: const Text('Pay now'),
                      ),
                    ),
                  ),
                const SectionTitle(title: 'My fee plan'),
                if (enrollments.isEmpty)
                  const Text('No fee plan paid yet.',
                      style: TextStyle(color: HamnaColors.textMuted)),
                for (final e in enrollments)
                  Card(
                    child: ListTile(
                      leading: const Icon(Icons.school_outlined,
                          color: HamnaColors.green),
                      title: Text('${e.planName} fee plan — ${e.course}',
                          style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text(
                          'Since ${fmtDate(e.startDate)} • ${state.userById(e.teacherId).name}'),
                      trailing: Text(money(e.feeAmount),
                          style: const TextStyle(fontWeight: FontWeight.w800)),
                    ),
                  ),
                const SectionTitle(title: 'Payment history & receipts'),
                if (history.isEmpty)
                  const Text('No payments yet.',
                      style: TextStyle(color: HamnaColors.textMuted)),
                for (final p in history) _paymentTile(state, p),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  icon: const Icon(Icons.add_card),
                  label: const Text('Add Card / Save Card'),
                  onPressed: () =>
                      pushScreen(context, const SaveCardScreen()),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _paymentTile(AppState state, PaymentRecord p,
      {bool teacher = false}) {
    return Card(
      child: ListTile(
        leading:
            const Icon(Icons.receipt_long_outlined, color: HamnaColors.navy),
        title: Text(
            teacher
                ? '${money(p.teacherShare)} (your share of ${money(p.amount)})'
                : '${p.course} — ${money(p.amount)}',
            style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Text(
            '${fmtDate(p.date)} • ${p.method} • ${p.status.name}'
            '${p.receiptNumber.isEmpty ? '' : '\nReceipt: ${p.receiptNumber}'}'),
        trailing: chip(p.status.name),
      ),
    );
  }
}
