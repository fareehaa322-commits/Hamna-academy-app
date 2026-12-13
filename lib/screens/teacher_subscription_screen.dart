// Teacher subscription plans (FINAL spec section 5).
// ONLY teachers have a subscription. Students pay the decided fee.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../config.dart';
import '../models.dart';
import '../teacher_activation.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'checkout_screen.dart';
import 'points_wallet_screen.dart';

class TeacherSubscriptionScreen extends StatefulWidget {
  const TeacherSubscriptionScreen({super.key});

  @override
  State<TeacherSubscriptionScreen> createState() =>
      _TeacherSubscriptionScreenState();
}

class _TeacherSubscriptionScreenState
    extends State<TeacherSubscriptionScreen> {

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
        final sub = state.teacherAppSubscription(me.id);
        final active = state.hasActiveAppSubscription(me.id);
        final accountActive = state.isTeacherAccountActive(me.id);
        final tick = state.blueTickDisplayFor(me.id);
        final history = state.teacherSubscriptionPayments(me.id);
        return Scaffold(
          appBar: AppBar(title: Text(tr('Subscription Plans'))),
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
                    title: Text(tr(sub == null
                            ? 'No teacher subscription'
                            : '${sub.planName} — ${money(sub.monthlyFee)}/month'),
                        style: const TextStyle(fontWeight: FontWeight.w800)),
                    subtitle: Text(sub == null
                        ? 'One subscription = one teacher account only.'
                        : 'Status: ${active ? 'Active' : 'Expired/inactive'}\nExpiry date: ${fmtDate(sub.expiryDate)}'
                            '${sub.expiryReminderDue(DateTime.now()) ? '\nExpiring soon — renew now.' : ''}'),
                    trailing: chip(active ? 'Active' : 'Inactive'),
                  ),
                ),
                const SectionTitle(title: 'Teacher dashboard'),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(tr('Chat Points balance: ${state.pointsBalance ?? 0}')),
                        Text(tr('Monthly Chat Points: ${sub?.plan?.monthlyChatPoints ?? 0}')),
                        Text(tr('Student requests remaining this month: ${state.studentRequestsRemainingThisMonth}/${state.studentRequestMonthlyLimit}')),
                        Text(tr('Request Wallet balance: ${state.requestWalletBalance} points')),
                        Text(
                          '${tr('Blue Tick status')}: ${tr(tick.label)}',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        if ((tick == BlueTickDisplay.removed ||
                                tick == BlueTickDisplay.notGranted) &&
                            (state.blueTickReason ?? '').isNotEmpty)
                          Text('${tr(kReason)}: ${state.blueTickReason}'),
                        if (!accountActive)
                          Text(tr(kBlueTickNeedsActiveAccount))
                        else if (tick != BlueTickDisplay.granted &&
                            !state.hasEligibleBlueTickPlan(me.id))
                          Text(tr(kBlueTickNeedsEligiblePlan)),
                        if (sub != null && sub.cancelAtPeriodEnd)
                          Text(tr('Renewal cancelled — plan ends ${fmtDate(sub.expiryDate)}')),
                        const SizedBox(height: 8),
                        Wrap(spacing: 8, runSpacing: 8, children: [
                          OutlinedButton(
                            onPressed: () => Navigator.push(context,
                                MaterialPageRoute(builder: (_) => const PointsWalletScreen())),
                            child: Text(tr('Buy additional points')),
                          ),
                          if (state.canCurrentTeacherApplyBlueTick)
                            OutlinedButton(
                              onPressed: () async {
                                final err = await state.applyBlueTick();
                                if (!context.mounted) return;
                                showSnack(context,
                                    err ?? kBlueTickApplicationSent,
                                    error: err != null);
                              },
                              child: Text(tr('Apply for Blue Tick')),
                            ),
                          if (active && sub != null && !sub.cancelAtPeriodEnd)
                            OutlinedButton(
                              onPressed: () async {
                                final err = await state
                                    .manageTeacherSubscription('cancel');
                                if (!context.mounted) return;
                                showSnack(context,
                                    err ?? 'Renewal cancelled. Plan stays active until expiry.',
                                    error: err != null);
                              },
                              child: Text(tr('Cancel subscription')),
                            ),
                          if (active && sub != null && sub.cancelAtPeriodEnd)
                            OutlinedButton(
                              onPressed: () async {
                                final err = await state
                                    .manageTeacherSubscription('resume');
                                if (!context.mounted) return;
                                showSnack(context,
                                    err ?? 'Subscription renewal resumed.',
                                    error: err != null);
                              },
                              child: Text(tr('Resume subscription')),
                            ),
                        ]),
                        if (state.requestPointsPackages.isNotEmpty) ...[
                          const SizedBox(height: 8),
                          Text(tr('Buy Request Points (separate Request Wallet)'),
                              style: const TextStyle(fontWeight: FontWeight.w700)),
                          Wrap(spacing: 8, children: [
                            for (final pkg in state.requestPointsPackages)
                              OutlinedButton(
                                onPressed: () async {
                                  try {
                                    final ok = kPlayStoreBuild
                                        ? await state.buyRequestPointsWithPlay(pkg)
                                        : await state
                                            .buyRequestPointsWithStripe(pkg);
                                    if (!context.mounted) return;
                                    showSnack(context,
                                        ok ? 'Request points added.' : 'Payment pending confirmation.',
                                        error: !ok);
                                  } catch (e) {
                                    if (!context.mounted) return;
                                    showSnack(context, '$e', error: true);
                                  }
                                },
                                child: Text(tr('${pkg.points} for ${money(pkg.amount)}')),
                              ),
                          ]),
                        ],
                      ],
                    ),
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
                              Text(tr(plan.name),
                                  style: const TextStyle(
                                      fontSize: 17,
                                      fontWeight: FontWeight.w800)),
                              Text(tr('${money(plan.monthlyFee)}/month'),
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      color: HamnaColors.navy)),
                            ],
                          ),
                          Text(tr(plan.tagline),
                              style: const TextStyle(
                                  color: HamnaColors.textMuted)),
                          const SizedBox(height: 8),
                          for (final f in plan.features) Text(tr('• $f')),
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
                            onPressed: () async {
                                    if (kPlayStoreBuild) {
                                      try {
                                        final ok = await state
                                            .buyTeacherSubscriptionWithPlay(
                                                plan.name);
                                        if (!context.mounted) return;
                                        showSnack(
                                            context,
                                            ok
                                                ? '${plan.name} plan active.'
                                                : 'Paid with Google Play. Plan will activate after verification.',
                                            error: false);
                                      } catch (e) {
                                        if (!context.mounted) return;
                                        showSnack(context, '$e', error: true);
                                      }
                                      return;
                                    }
                                    if (ServiceGateways.stripePayments !=
                                        ServiceStatus.connected) {
                                      showSnack(context,
                                          'Setup required: subscription payments are not connected yet.',
                                          error: true);
                                      return;
                                    }
                                    final ok = await Navigator.push<bool>(
                                      context,
                                      MaterialPageRoute(
                                        builder: (_) =>
                                            CheckoutScreen<bool>(
                                          itemName: '${plan.name} plan',
                                          itemSubtitle: plan.tagline,
                                          amount: plan.monthlyFee,
                                          onPay: (_) => state
                                              .buyTeacherSubscriptionWithStripe(
                                                  me.id, plan.name),
                                        ),
                                      ),
                                    );
                                    if (!context.mounted || ok == null) {
                                      return;
                                    }
                                    showSnack(
                                        context,
                                        ok
                                            ? '${plan.name} plan active.'
                                            : 'Could not activate plan.',
                                        error: !ok);
                                  },
                          ),
                        ],
                      ),
                    ),
                  ),
                const SectionTitle(title: 'Subscription payment history'),
                if (history.isEmpty)
                  Text(tr('No subscription payments yet.'),
                      style: TextStyle(color: HamnaColors.textMuted)),
                for (final p in history)
                  Card(
                    child: ListTile(
                      leading: const Icon(Icons.receipt_long_outlined,
                          color: HamnaColors.navy),
                      title: Text(tr('${p.course} — ${money(p.amount)}'),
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
