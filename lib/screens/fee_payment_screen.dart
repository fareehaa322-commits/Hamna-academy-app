// Student fee payment flow (post-trial and monthly fee):
// choose plan/amount -> Numero-style checkout (summary + payment
// method) -> Stripe PaymentSheet -> confirmation/receipt/history.
// The student has NO subscription — this is fee payment of the decided
// amount only. Teacher-set fees are respected where they exist.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../config.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'checkout_screen.dart';
import 'save_card_screen.dart';

class FeePaymentScreen extends StatefulWidget {
  final String? teacherId;
  const FeePaymentScreen({super.key, this.teacherId});
  @override
  State<FeePaymentScreen> createState() => _FeePaymentScreenState();
}

class _FeePaymentScreenState extends State<FeePaymentScreen> {
  String _plan = 'Standard';
  PaymentRecord? _receipt;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null || me.role != Role.student) {
          return const Scaffold(
              body: Center(child: Text('Student account required.')));
        }
        final profile0 = state.studentByUserId(me.id);
        final teacherId = widget.teacherId ??
            profile0.teacherId ??
            (state.teachers.isNotEmpty ? state.teachers.first.userId : null);
        if (teacherId == null) {
          return const Scaffold(
              body: Center(
                  child: Text(
                      'No teacher assigned yet. Book a free trial first.')));
        }
        final teacher = state.userById(teacherId);
        final profile = state.studentByUserId(me.id);
        final cards = state.cardsForStudent(me.id);
        final plan = kStudentPlans.firstWhere((p) => p.name == _plan);
        final fee = profile.teacherSetFee ?? plan.monthlyFee;
        return Scaffold(
          appBar: AppBar(title: const Text('Pay Fee')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Card(
                  child: ListTile(
                    leading: AvatarCircle(
                        name: teacher.name, color: teacher.avatarColor),
                    title: Text('Teacher: ${teacher.name}',
                        style: const TextStyle(fontWeight: FontWeight.w800)),
                    subtitle: Text(
                        '${profile.course} • After your free trial, choose a plan and pay the fee.'),
                  ),
                ),
                const SectionTitle(title: '1. Choose your plan'),
                RadioGroup<String>(
                  groupValue: _plan,
                  onChanged: (v) => setState(() => _plan = v!),
                  child: Column(
                    children: [
                      for (final p in kStudentPlans)
                        Card(
                          child: RadioListTile<String>(
                            value: p.name,
                      title: Text(
                          '${p.name} — ${money(profile.teacherSetFee ?? p.monthlyFee)}/month',
                          style: const TextStyle(fontWeight: FontWeight.w800)),
                      subtitle: Text(
                          '${p.classesPerWeek} classes/week'
                          '${profile.teacherSetFee != null ? ' • Fee decided by your teacher' : ''}'),
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: 8),
                OutlinedButton.icon(
                  icon: const Icon(Icons.add_card),
                  label: const Text('Add Card / Save Card'),
                  onPressed: () =>
                      pushScreen(context, const SaveCardScreen()),
                ),
                const SizedBox(height: 16),
                GoldButton(
                  label: 'Continue to checkout — ${money(fee)}',
                  icon: Icons.lock_outline,
                  onPressed: () async {
                    if (ServiceGateways.stripePayments !=
                        ServiceStatus.connected) {
                      showSnack(context,
                          'Setup required: payments are not connected yet. Your plan choice is saved; pay once Stripe is configured.',
                          error: true);
                      return;
                    }
                    final record = await Navigator.push<PaymentRecord>(
                      context,
                      MaterialPageRoute(
                        builder: (_) => CheckoutScreen<PaymentRecord>(
                          itemName: '$_plan plan',
                          itemSubtitle:
                              '${plan.classesPerWeek} classes/week • Teacher: ${teacher.name}'
                              '${profile.teacherSetFee != null ? ' • Fee decided by your teacher' : ''}',
                          amount: fee,
                          savedCards: cards,
                          onPay: (pmId) => state.payStudentPlanWithStripe(
                            studentId: me.id,
                            teacherId: teacherId,
                            planName: _plan,
                            paymentMethodId: pmId ?? '',
                          ),
                        ),
                      ),
                    );
                    if (!context.mounted || record == null) return;
                    setState(() => _receipt = record);
                    showSnack(context, 'Payment confirmed.');
                  },
                ),
                if (_receipt != null) ...[
                  const SectionTitle(title: '2. Confirmation & receipt'),
                  Card(
                    color: HamnaColors.greenSoft,
                    child: ListTile(
                      leading: const Icon(Icons.check_circle,
                          color: HamnaColors.green, size: 32),
                      title: const Text('Payment confirmed',
                          style: TextStyle(fontWeight: FontWeight.w800)),
                      subtitle: Text(
                        'Plan: $_plan\n'
                        'Amount paid: ${money(_receipt!.amount)}\n'
                        'Receipt: ${_receipt!.receiptNumber}\n'
                        'Date: ${fmtDate(_receipt!.date)} ${fmtTime(_receipt!.date)}\n'
                        'Method: ${_receipt!.method}\n'
                        'This payment is now in your Payment History.',
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 8),
                const Text(
                  'Only brand/last4/expiry/'
                  'cardholder are ever stored — never the full card number.',
                  style: TextStyle(color: HamnaColors.textMuted, fontSize: 12),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
