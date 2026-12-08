// HAMNA Academy — Payments screen (demo mode, no real payments).
import 'package:flutter/material.dart';
import '../models.dart';
import '../app_state.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'save_card_screen.dart';

const String _demoNote =
    'Demo mode — no real payments are processed. Stripe Connect architecture documented in BACKEND-INTEGRATION.md.';

class PaymentsScreen extends StatelessWidget {
  const PaymentsScreen({super.key});

  Widget _demoBanner() => Container(
        width: double.infinity,
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: HamnaColors.goldSoft,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: HamnaColors.gold),
        ),
        child: const Row(
          children: [
            Icon(Icons.info_outline, color: HamnaColors.navy),
            SizedBox(width: 10),
            Expanded(child: Text(_demoNote)),
          ],
        ),
      );

  Widget _paymentTile(PaymentRecord p, {bool showRefund = false, BuildContext? context}) {
    return Card(
      child: ListTile(
        leading: const CircleAvatar(
          backgroundColor: HamnaColors.goldSoft,
          child: Icon(Icons.payment, color: HamnaColors.navy),
        ),
        title: Text(
            '${p.course} — \$${p.amount.toStringAsFixed(2)}',
            style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Text(
            '${fmtDate(p.date)} • ${p.method}\nStudent: ${AppState.instance.userById(p.studentId).name} • Teacher: ${AppState.instance.userById(p.teacherId).name}'),
        isThreeLine: true,
        trailing: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            chip(p.status.name),
            if (showRefund && p.status == PaymentStatus.succeeded && context != null)
              TextButton(
                onPressed: () async {
                  final ok = await showConfirm(
                    context,
                    'Refund payment',
                    'Refund \$${p.amount.toStringAsFixed(2)} for ${p.course}? (Simulated — no real money moves.)',
                  );
                  if (ok == true) {
                    AppState.instance.refundPayment(p.id);
                    if (context.mounted) {
                      showSnack(context, 'Payment refunded (simulated).');
                    }
                  }
                },
                child: const Text('Refund'),
              ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final user = AppState.instance.currentUser;
        if (user == null) {
          return Scaffold(
            appBar: AppBar(title: const Text('Payments')),
            body: const Center(child: Text('Please log in.')),
          );
        }
        final state = AppState.instance;

        if (user.role == Role.teacher) {
          final mine = state.payments
              .where((p) => p.teacherId == user.id)
              .toList();
          final earned = state.teacherEarnings(user.id);
          final pending = state.teacherPendingPayout(user.id);
          return Scaffold(
            appBar: AppBar(title: const Text('Payments & Earnings')),
            body: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _demoBanner(),
                  GridView.count(
                    crossAxisCount: 2,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    childAspectRatio: 1.6,
                    children: [
                      StatCard(
                          label: 'Total earnings (my share)',
                          value: '\$${earned.toStringAsFixed(2)}',
                          icon: Icons.account_balance_wallet),
                      StatCard(
                          label: 'Pending payout',
                          value: '\$${pending.toStringAsFixed(2)}',
                          icon: Icons.pending_actions),
                    ],
                  ),
                  const SectionTitle(title: 'Payment history (my share)'),
                  if (mine.isEmpty)
                    const Text('No payments yet.',
                        style: TextStyle(color: Colors.grey))
                  else
                    for (final p in mine)
                      Card(
                        child: ListTile(
                          leading: const CircleAvatar(
                            backgroundColor: HamnaColors.goldSoft,
                            child: Icon(Icons.payment,
                                color: HamnaColors.navy),
                          ),
                          title: Text(
                              '${p.course} — \$${p.amount.toStringAsFixed(2)}',
                              style: const TextStyle(
                                  fontWeight: FontWeight.w700)),
                          subtitle: Text(
                              '${fmtDate(p.date)} • ${p.method}\nMy share: \$${p.teacherShare.toStringAsFixed(2)} • Academy: \$${p.academyCommission.toStringAsFixed(2)}'),
                          isThreeLine: true,
                          trailing: chip(p.status.name),
                        ),
                      ),
                ],
              ),
            ),
          );
        }

        if (user.role == Role.admin) {
          return Scaffold(
            appBar: AppBar(title: const Text('All Payments')),
            body: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _demoBanner(),
                  const SectionTitle(title: 'All payments'),
                  if (state.payments.isEmpty)
                    const Text('No payments yet.',
                        style: TextStyle(color: Colors.grey))
                  else
                    for (final p in state.payments)
                      _paymentTile(p, showRefund: true, context: context),
                ],
              ),
            ),
          );
        }

        // Student / parent.
        final studentIds = user.role == Role.parent
            ? state.childrenOf(user.id).map((s) => s.userId).toList()
            : [user.id];
        final subs = state.subscriptions
            .where((s) => studentIds.contains(s.studentId))
            .toList();
        final history = state.payments
            .where((p) => studentIds.contains(p.studentId))
            .toList();
        return Scaffold(
          appBar: AppBar(title: const Text('My Payments')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _demoBanner(),
                const SectionTitle(title: 'My saved cards'),
                if (state.cardsForStudent(user.id).isEmpty &&
                    user.role != Role.parent)
                  const Text('No saved cards yet.',
                      style: TextStyle(color: Colors.grey))
                else
                  for (final card in state.cardsForStudent(user.id))
                    Card(
                      child: ListTile(
                        leading: const Icon(Icons.credit_card,
                            color: HamnaColors.navy),
                        title: Text(
                            '${card.brand} ${card.maskedNumber}',
                            style: const TextStyle(
                                fontWeight: FontWeight.w700)),
                        subtitle: Text(
                            'Expires ${card.expiryLabel} • ${card.walletLabel}'),
                      ),
                    ),
                const SizedBox(height: 8),
                GoldButton(
                  label: 'Save Card',
                  icon: Icons.add_card,
                  onPressed: () {
                    Navigator.of(context).push(MaterialPageRoute(
                        builder: (_) => const SaveCardScreen()));
                  },
                ),
                const SectionTitle(title: 'My subscriptions'),
                if (subs.isEmpty)
                  const Text('No subscriptions yet.',
                      style: TextStyle(color: Colors.grey))
                else
                  for (final s in subs)
                    Card(
                      child: ListTile(
                        leading: const CircleAvatar(
                          backgroundColor: HamnaColors.goldSoft,
                          child: Icon(Icons.subscriptions,
                              color: HamnaColors.navy),
                        ),
                        title: Text(
                            '${s.course} — ${s.plan} plan',
                            style: const TextStyle(
                                fontWeight: FontWeight.w700)),
                        subtitle: Text(
                            'Teacher: ${state.userById(s.teacherId).name}\n\$${s.monthlyFee.toStringAsFixed(2)}/month • since ${fmtDate(s.startDate)}'),
                        isThreeLine: true,
                        trailing: chip(s.active ? 'active' : 'inactive'),
                      ),
                    ),
                const SectionTitle(title: 'Payment history'),
                if (history.isEmpty)
                  const Text('No payments yet.',
                      style: TextStyle(color: Colors.grey))
                else
                  for (final p in history) _paymentTile(p),
              ],
            ),
          ),
        );
      },
    );
  }
}
