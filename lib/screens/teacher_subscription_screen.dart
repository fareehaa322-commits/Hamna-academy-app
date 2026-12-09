// Teacher subscription plans (FINAL spec section 5).
// ONLY teachers have a subscription. Students pay the decided fee.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../config.dart';
import '../models.dart';
import '../stripe_service.dart';
import '../theme.dart';
import '../widgets/common.dart';

class TeacherSubscriptionScreen extends StatefulWidget {
  const TeacherSubscriptionScreen({super.key});

  @override
  State<TeacherSubscriptionScreen> createState() =>
      _TeacherSubscriptionScreenState();
}

class _TeacherSubscriptionScreenState
    extends State<TeacherSubscriptionScreen> {
  bool _busy = false;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null || me.role != Role.teacher) {
          return const Scaffold(
              body: Center(child: Text('Teacher account required.')));
        }
        final sub = state.teacherAppSubscription(me.id);
        final active = state.hasActiveAppSubscription(me.id);
        final history = state.teacherSubscriptionPayments(me.id);
        return Scaffold(
          appBar: AppBar(title: const Text('Subscription Plans')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SectionTitle(title: 'My Plan'),
                Card(
                  child: ListTile(
                    leading: const Icon(Icons.workspace_premium,
                        color: HamnaColors.gold, size: 32),
                    title: Text(
                        sub == null
                            ? 'No teacher subscription'
                            : '${sub.planName} — ${money(sub.monthlyFee)}/month',
                        style: const TextStyle(fontWeight: FontWeight.w800)),
                    subtitle: Text(sub == null
                        ? 'Subscribe to get priority students.'
                        : 'Status: ${active ? 'Active' : 'Expired/inactive'}\nExpiry date: ${fmtDate(sub.expiryDate)}'
                            '${sub.expiryReminderDue(DateTime.now()) ? '\nExpiring soon — renew now.' : ''}'),
                    trailing: chip(active ? 'Active' : 'Inactive'),
                  ),
                ),
                const SectionTitle(title: 'Available plans'),
                for (final plan in kAppPlans)
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(plan.name,
                                  style: const TextStyle(
                                      fontSize: 17,
                                      fontWeight: FontWeight.w800)),
                              Text('${money(plan.monthlyFee)}/month',
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      color: HamnaColors.navy)),
                            ],
                          ),
                          Text(plan.tagline,
                              style: const TextStyle(
                                  color: HamnaColors.textMuted)),
                          const SizedBox(height: 8),
                          for (final f in plan.features) Text('• $f'),
                          const SizedBox(height: 12),
                          GoldButton(
                            label: sub != null &&
                                    sub.planName == plan.name &&
                                    active
                                ? 'Renew ${plan.name}'
                                : (sub != null && active
                                    ? 'Upgrade / change to ${plan.name}'
                                    : 'Select & pay ${plan.name}'),
                            icon: Icons.lock_outline,
                            onPressed: _busy
                                ? null
                                : () async {
                                    if (ServiceGateways.stripePayments !=
                                        ServiceStatus.connected) {
                                      showSnack(context,
                                          'Setup required: subscription payments are not connected yet.',
                                          error: true);
                                      return;
                                    }
                                    setState(() => _busy = true);
                                    try {
                                      final ok = await state
                                          .buyTeacherSubscriptionWithStripe(
                                              me.id, plan.name);
                                      if (!context.mounted) return;
                                      showSnack(
                                          context,
                                          ok
                                              ? '${plan.name} plan active.'
                                              : 'Could not activate plan.',
                                          error: !ok);
                                    } on StripePaymentException catch (e) {
                                      if (!context.mounted) return;
                                      showSnack(context, e.message,
                                          error: true);
                                    } finally {
                                      if (mounted) {
                                        setState(() => _busy = false);
                                      }
                                    }
                                  },
                          ),
                        ],
                      ),
                    ),
                  ),
                const SectionTitle(title: 'Subscription payment history'),
                if (history.isEmpty)
                  const Text('No subscription payments yet.',
                      style: TextStyle(color: HamnaColors.textMuted)),
                for (final p in history)
                  Card(
                    child: ListTile(
                      leading: const Icon(Icons.receipt_long_outlined,
                          color: HamnaColors.navy),
                      title: Text('${p.course} — ${money(p.amount)}',
                          style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text(
                          '${fmtDate(p.date)} • ${p.method}'
                          '${p.receiptNumber.isEmpty ? '' : ' • ${p.receiptNumber}'}'),
                      trailing: chip(p.status.name),
                    ),
                  ),
                const SizedBox(height: 8),
                const Text(
                  'Expiry '
                  'reminders appear here and in Notifications.',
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
