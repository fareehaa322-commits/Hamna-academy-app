// Payments.
// Student: teacher-set fee payment only (NO student subscription, no
// plans and no amount on this page) — My Cards, pending payments,
// receipts, payment history. Stripe's sheet shows the amount.
// Teacher: payment history / earnings summary.
import 'package:flutter/material.dart';
import '../localization.dart';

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
          return Scaffold(body: Center(child: Text(tr('Please log in.'))));
        }
        if (me.role == Role.teacher) {
          final payments = state.paymentsForTeacher(me.id);
          return Scaffold(
            appBar: AppBar(title: Text(tr('Payment History'))),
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
                    Text(
                      tr('No payments yet.'),
                      style: TextStyle(color: HamnaColors.textMuted),
                    ),
                  for (final p in payments)
                    _paymentTile(state, p, teacher: true),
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
        final enrollments = state.enrollments
            .where((e) => e.studentId == me.id)
            .toList();
        return Scaffold(
          appBar: AppBar(title: Text(tr('Pay Fee / My Payments'))),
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
                  onTap: () => pushScreen(context, const StudentCardsScreen()),
                ),
                const SectionTitle(title: 'My fee'),
                Text(
                  tr(kFeeAgreedWithTeacher),
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
                const SizedBox(height: 8),
                if (profile.hasTeacherSetFee && profile.teacherId != null)
                  Card(
                    child: ListTile(
                      leading: const Icon(
                        Icons.payments_outlined,
                        color: HamnaColors.navy,
                      ),
                      title: Text(
                        tr(profile.course),
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                      subtitle: Text(
                        tr(
                          '${state.userById(profile.teacherId!).name}'
                          '${profile.feeClassesPerWeek == null ? '' : ' • ${profile.feeClassesPerWeek} classes/week'}',
                        ),
                      ),
                      trailing: ElevatedButton(
                        onPressed: () => pushScreen(
                          context,
                          FeePaymentScreen(teacherId: profile.teacherId!),
                        ),
                        child: Text(tr('Pay fee')),
                      ),
                    ),
                  )
                else
                  Text(
                    tr(
                      'Your teacher has not set your fee yet. Book a free trial or message your teacher; after the trial you pay here.',
                    ),
                    style: TextStyle(color: HamnaColors.textMuted),
                  ),
                const SectionTitle(title: 'Pending payments'),
                if (pending.isEmpty)
                  Text(
                    tr('No pending payments.'),
                    style: TextStyle(color: HamnaColors.textMuted),
                  ),
                for (final p in pending)
                  Card(
                    child: ListTile(
                      leading: const Icon(
                        Icons.hourglass_bottom,
                        color: HamnaColors.amber,
                      ),
                      title: Text(
                        tr(p.course),
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Text(
                        'Pending${p.dueDate == null ? '' : ' • Due ${fmtDate(p.dueDate!)}'} • Reminder: please pay your fee.',
                      ),
                      trailing: ElevatedButton(
                        onPressed: () async {
                          final record = await Navigator.push<PaymentRecord>(
                            context,
                            MaterialPageRoute(
                              builder: (_) => CheckoutScreen<PaymentRecord>(
                                itemName: p.course,
                                itemSubtitle:
                                    'Pending fee${p.dueDate == null ? '' : ' • Due ${fmtDate(p.dueDate!)}'}',
                                periodLabel: 'one-time',
                                hideAmount: true,
                                savedCards: cards,
                                onPay: (_) =>
                                    state.payPendingPaymentWithStripe(p.id),
                              ),
                            ),
                          );
                          if (!context.mounted || record == null) return;
                          showSnack(
                            context,
                            'Payment confirmed. Receipt ${record.receiptNumber}.',
                          );
                        },
                        child: Text(tr('Pay now')),
                      ),
                    ),
                  ),
                const SectionTitle(title: 'My classes'),
                if (enrollments.isEmpty)
                  Text(
                    tr('No fee paid yet.'),
                    style: TextStyle(color: HamnaColors.textMuted),
                  ),
                for (final e in enrollments)
                  Card(
                    child: ListTile(
                      leading: const Icon(
                        Icons.school_outlined,
                        color: HamnaColors.green,
                      ),
                      title: Text(
                        tr(e.course),
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      subtitle: Text(
                        tr(
                          'Since ${fmtDate(e.startDate)} • ${state.userById(e.teacherId).name}',
                        ),
                      ),
                    ),
                  ),
                const SectionTitle(title: 'Payment history & receipts'),
                if (history.isEmpty)
                  Text(
                    tr('No payments yet.'),
                    style: TextStyle(color: HamnaColors.textMuted),
                  ),
                for (final p in history) _paymentTile(state, p),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  icon: const Icon(Icons.add_card),
                  label: Text(tr('Add Card / Save Card')),
                  onPressed: () => pushScreen(context, const SaveCardScreen()),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _paymentTile(AppState state, PaymentRecord p, {bool teacher = false}) {
    return Card(
      child: ListTile(
        leading: const Icon(
          Icons.receipt_long_outlined,
          color: HamnaColors.navy,
        ),
        title: Text(
          tr(
            teacher
                ? '${money(p.teacherShare)} (your share of ${money(p.amount)})'
                : p.course,
          ),
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
        subtitle: Text(
          '${fmtDate(p.date)} • ${p.method} • ${p.status.name}'
          '${p.receiptNumber.isEmpty ? '' : '\nReceipt: ${p.receiptNumber}'}',
        ),
        trailing: chip(p.status.name),
      ),
    );
  }
}
