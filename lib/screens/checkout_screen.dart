// Numero-style checkout: one clean, minimal screen between choosing
// an item and paying — summary card at the top, order
// summary rows, a payment-method selection list, and one large Pay
// button showing the total. Tapping Pay runs the existing real
// Stripe PaymentSheet flow (via [onPay]); nothing is confirmed here
// until Stripe itself succeeds, and cancelling takes no money.
import 'package:flutter/material.dart';

import '../models.dart';
import '../stripe_service.dart';
import '../theme.dart';
import '../widgets/common.dart';

/// Generic checkout screen. [onPay] receives the selected saved-card
/// Stripe payment-method id, or null for card / Google Pay entry in
/// the Stripe sheet. Its result is popped back to the caller on
/// success; a `false` result or a [StripePaymentException] keeps the
/// user on this screen with an honest error.
class CheckoutScreen<T> extends StatefulWidget {
  final String title; // e.g. 'Checkout'
  final String itemName; // e.g. 'Standard plan'
  final String itemSubtitle; // e.g. '4 classes/week • Teacher: X'
  final String periodLabel; // e.g. 'per month'
  final double amount; // total that will be charged, USD

  /// Student fee: no amount anywhere on this screen (the fee is
  /// teacher-set and resolved server-side, so the app does not even
  /// need to pass one). Stripe's own sheet shows the amount before
  /// the student confirms. Teacher subscriptions/points keep the
  /// full priced checkout.
  final bool hideAmount;
  final List<SavedCard> savedCards; // real backend cards only
  final String? initialPaymentMethodId;
  final Future<T> Function(String? paymentMethodId) onPay;

  const CheckoutScreen({
    super.key,
    this.title = 'Checkout',
    required this.itemName,
    required this.itemSubtitle,
    this.periodLabel = 'per month',
    this.amount = 0,
    this.hideAmount = false,
    this.savedCards = const [],
    this.initialPaymentMethodId,
    required this.onPay,
  });

  @override
  State<CheckoutScreen<T>> createState() => _CheckoutScreenState<T>();
}

class _CheckoutScreenState<T> extends State<CheckoutScreen<T>> {
  // 'card' | 'google_pay' | 'saved:<stripePaymentMethodId>'
  late String _method;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    final initial = widget.initialPaymentMethodId;
    if (initial != null &&
        widget.savedCards.any((c) => c.stripePaymentMethodId == initial)) {
      _method = 'saved:$initial';
    } else if (widget.savedCards.isNotEmpty) {
      _method = 'saved:${widget.savedCards.first.stripePaymentMethodId}';
    } else {
      _method = 'card';
    }
  }

  Future<void> _pay() async {
    if (_busy) return;
    setState(() => _busy = true);
    try {
      final pmId = _method.startsWith('saved:')
          ? _method.substring('saved:'.length)
          : null;
      final result = await widget.onPay(pmId);
      if (!mounted) return;
      if (result == false) {
        showSnack(
          context,
          'Payment could not be completed. No money was taken.',
          error: true,
        );
        return;
      }
      Navigator.pop(context, result);
    } on StripePaymentException catch (e) {
      if (!mounted) return;
      showSnack(context, e.message, error: true);
    } catch (e) {
      if (!mounted) return;
      showSnack(
        context,
        'Payment could not be completed. No money was taken.',
        error: true,
      );
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: !_busy,
      child: Scaffold(
        appBar: AppBar(title: Text(widget.title)),
        body: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _summaryCard(),
              const SectionTitle(title: 'Order summary'),
              _orderSummary(),
              const SectionTitle(title: 'Payment method'),
              for (final card in widget.savedCards)
                _methodTile(
                  value: 'saved:${card.stripePaymentMethodId}',
                  icon: Icons.credit_card,
                  title: '${card.brand} ${card.maskedNumber}',
                  subtitle:
                      'Saved card • Expires ${card.expiryLabel}'
                      '${card.cardholderName.isEmpty ? '' : ' • ${card.cardholderName}'}',
                ),
              _methodTile(
                value: 'card',
                icon: Icons.credit_card_outlined,
                title: 'Debit / Credit Card',
                subtitle: 'Visa, Mastercard and other supported cards',
              ),
              _methodTile(
                value: 'google_pay',
                icon: Icons.account_balance_wallet_outlined,
                title: 'Google Pay',
                subtitle:
                    'Shown in the secure payment sheet if available on this device',
              ),
              const SizedBox(height: 14),
              const Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    Icons.lock_outline,
                    size: 16,
                    color: HamnaColors.textMuted,
                  ),
                  SizedBox(width: 6),
                  Flexible(
                    child: Text(
                      'Secure payment by Stripe. Card details never '
                      'touch our app or database.',
                      style: TextStyle(
                        color: HamnaColors.textMuted,
                        fontSize: 12,
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        bottomNavigationBar: SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: SizedBox(
              height: 58,
              child: GoldButton(
                label: _busy
                    ? 'Processing…'
                    : widget.hideAmount
                    ? 'Pay fee'
                    : 'Pay ${money(widget.amount)}',
                icon: Icons.lock_outline,
                onPressed: _busy ? null : _pay,
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _summaryCard() {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: const BoxDecoration(
                color: HamnaColors.greenSoft,
                shape: BoxShape.circle,
              ),
              child: const Icon(
                Icons.school_outlined,
                color: HamnaColors.navyMid,
                size: 24,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    widget.itemName,
                    style: const TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    widget.itemSubtitle,
                    style: const TextStyle(color: HamnaColors.textMuted),
                  ),
                ],
              ),
            ),
            if (!widget.hideAmount) ...[
              const SizedBox(width: 8),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    money(widget.amount),
                    style: const TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w800,
                      color: HamnaColors.navy,
                    ),
                  ),
                  Text(
                    widget.periodLabel,
                    style: const TextStyle(
                      color: HamnaColors.textMuted,
                      fontSize: 12,
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _orderSummary() {
    Widget row(String label, String value, {bool bold = false}) {
      final style = TextStyle(
        fontSize: bold ? 16 : 14,
        fontWeight: bold ? FontWeight.w800 : FontWeight.w500,
        color: bold ? hamnaBodyTextColor() : HamnaColors.textMuted,
      );
      return Padding(
        padding: const EdgeInsets.symmetric(vertical: 4),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(label, style: style),
            Text(value, style: style),
          ],
        ),
      );
    }

    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        child: widget.hideAmount
            ? const Padding(
                padding: EdgeInsets.symmetric(vertical: 4),
                child: Text(
                  'The fee your teacher set for you. Stripe shows the '
                  'amount in its secure payment sheet before you '
                  'confirm — you can cancel there and no money is taken.',
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
              )
            : Column(
                children: [
                  row(widget.itemName, money(widget.amount)),
                  row('Subtotal', money(widget.amount)),
                  const Divider(height: 16),
                  row('Total', money(widget.amount), bold: true),
                ],
              ),
      ),
    );
  }

  Widget _methodTile({
    required String value,
    required IconData icon,
    required String title,
    required String subtitle,
  }) {
    final selected = _method == value;
    return Card(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(
          color: selected ? HamnaColors.navyMid : HamnaColors.cardBorder,
          width: selected ? 2 : 1,
        ),
      ),
      child: ListTile(
        leading: Icon(
          icon,
          color: selected ? HamnaColors.navyMid : HamnaColors.textMuted,
        ),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Text(subtitle),
        trailing: Icon(
          selected ? Icons.radio_button_checked : Icons.radio_button_unchecked,
          color: selected ? HamnaColors.navyMid : HamnaColors.textMuted,
        ),
        onTap: _busy ? null : () => setState(() => _method = value),
      ),
    );
  }
}
