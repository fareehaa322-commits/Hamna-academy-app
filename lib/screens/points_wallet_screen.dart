// Teacher Points Wallet — balance, Stripe packages, history, refund request.
// Points are credited only after verified Stripe webhook confirmation.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

class PointsWalletScreen extends StatefulWidget {
  const PointsWalletScreen({super.key});
  @override
  State<PointsWalletScreen> createState() => _PointsWalletScreenState();
}

class _PointsWalletScreenState extends State<PointsWalletScreen> {
  bool _busy = false;

  Future<void> _buy(PointsPackage pkg) async {
    final ok = await showConfirm(
      context,
      'Buy ${pkg.points} points',
      kPlayStoreBuild
          ? 'Pay \$${pkg.amount.toStringAsFixed(2)} with Google Play? '
              'Points are added after Google Play confirms the payment.'
          : 'Pay \$${pkg.amount.toStringAsFixed(2)} by card through Stripe? '
              'Points are added after Stripe confirms the payment.',
    );
    if (ok != true || !mounted) return;
    setState(() => _busy = true);
    try {
      final credited = kPlayStoreBuild
          ? await AppState.instance.buyPointsWithPlay(pkg)
          : await AppState.instance.buyPointsWithStripe(pkg);
      if (mounted) {
        showSnack(
          context,
          credited
              ? '${pkg.points} points added to your wallet.'
              : kPlayStoreBuild
                      ? 'Payment received by Google Play. Points will appear after '
                          'verification — pull to refresh in a moment.'
                      : 'Payment received by Stripe. Points will appear after '
                  'confirmation — pull to refresh in a moment.',
        );
      }
    } catch (e) {
      if (mounted) showSnack(context, '$e', error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _claimDaily() async {
    setState(() => _busy = true);
    final error = await AppState.instance.claimDailyRewardPoints();
    if (!mounted) return;
    setState(() => _busy = false);
    showSnack(
      context,
      error ??
          '${AppState.instance.dailyRewardPoints} free points added.',
      error: error != null,
    );
  }

  Future<void> _refund(PointsTransaction txn) async {
    if (txn.paymentId == null) return;
    final ok = await showConfirm(
      context,
      'Request refund',
      'Request a refund for this points purchase? Admin will review it. '
          'If refunded, the purchased points will be removed from your wallet.',
    );
    if (ok != true || !mounted) return;
    setState(() => _busy = true);
    try {
      final ticket = await AppState.instance.requestRefund(
        txn.paymentId!,
        reason: 'Refund requested from Points Wallet.',
      );
      if (mounted) {
        showSnack(context,
            'Refund request submitted${ticket.isEmpty ? '' : ' — ticket $ticket'}.');
      }
    } catch (e) {
      if (mounted) showSnack(context, '$e', error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        return Scaffold(
          appBar: AppBar(title: Text(tr('Points Wallet'))),
          body: RefreshIndicator(
            onRefresh: () => state.refreshFromBackend(),
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Card(
                  color: HamnaColors.navy,
                  child: Padding(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(tr('Points balance'),
                            style: TextStyle(color: Colors.white70)),
                        Text(tr('${state.pointsBalance ?? 0} points'),
                            style: const TextStyle(
                                color: Colors.white,
                                fontSize: 32,
                                fontWeight: FontWeight.w800)),
                        const SizedBox(height: 8),
                        Text(
                          'New teachers get ${state.freeTeacherPoints} free points. '
                          'Starting a new chat costs ${state.chatOpeningCost} points. '
                          'Teachers can send ${state.chatMessageLimit} messages '
                          'until the student replies (students are unlimited), and '
                          'the chat closes ${state.chatAutoCloseHours} hours after '
                          'the last student/parent reply.',
                          style: const TextStyle(color: Colors.white70),
                        ),
                      ],
                    ),
                  ),
                ),
                Card(
                  child: ListTile(
                    leading: const Icon(Icons.card_giftcard,
                        color: HamnaColors.gold),
                    title: Text(tr('Daily free reward: ${state.dailyRewardPoints} points')),
                    subtitle: Text(tr(state.dailyRewardClaimedToday
                        ? 'Claimed today. Come back tomorrow for more.'
                        : 'Claim your free points for today.')),
                    trailing: ElevatedButton(
                      onPressed: _busy || state.dailyRewardClaimedToday
                          ? null
                          : _claimDaily,
                      child: Text(tr(state.dailyRewardClaimedToday
                          ? 'Claimed'
                          : 'Claim')),
                    ),
                  ),
                ),
                const SectionTitle(title: 'Buy points'),
                if (state.pointsPackages.isEmpty)
                  Text(tr('Packages are loading from the academy server.')),
                for (final pkg in state.pointsPackages)
                  Card(
                    child: ListTile(
                      leading: const Icon(Icons.stars,
                          color: HamnaColors.gold),
                      title: Text(tr('${pkg.points} points')),
                      subtitle: Text(pkg.name),
                      trailing: ElevatedButton(
                        onPressed: _busy ? null : () => _buy(pkg),
                        child: Text(tr('\$${pkg.amount.toStringAsFixed(2)}')),
                      ),
                    ),
                  ),
                const SectionTitle(title: 'Points history'),
                if (state.pointsTransactions.isEmpty)
                  Text(tr('No points transactions yet.')),
                for (final txn in state.pointsTransactions)
                  Card(
                    child: ListTile(
                      leading: Icon(
                        txn.pointsDelta >= 0
                            ? Icons.add_circle_outline
                            : Icons.remove_circle_outline,
                        color: txn.pointsDelta >= 0
                            ? HamnaColors.green
                            : HamnaColors.red,
                      ),
                      title: Text(
                          '${txn.pointsDelta >= 0 ? '+' : ''}${txn.pointsDelta} points — ${txn.type.replaceAll('_', ' ')}'),
                      subtitle: Text(
                          '${fmtDate(txn.date)} • Balance after: ${txn.balanceAfter}'
                          '${txn.reason == null ? '' : '\n${txn.reason}'}'),
                      trailing: txn.type == 'purchase' && txn.paymentId != null
                          ? TextButton(
                              onPressed: _busy ? null : () => _refund(txn),
                              child: Text(tr('Refund')),
                            )
                          : null,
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
