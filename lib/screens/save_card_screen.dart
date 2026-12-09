// Save Card screen: real Stripe card saving.
// Tapping the button asks the backend for a Stripe SetupIntent and
// opens Stripe's PaymentSheet, where the card is entered in Stripe's
// own secure field and tokenised by Stripe. The card number never
// passes through our code or database. On success the Stripe webhook
// writes the safe record (brand/last4/expiry/cardholder) to our
// saved_cards table — dual save: Stripe vault + our database record.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../config.dart';
import '../stripe_service.dart';
import '../theme.dart';
import '../widgets/common.dart';

class SaveCardScreen extends StatefulWidget {
  const SaveCardScreen({super.key});

  @override
  State<SaveCardScreen> createState() => _SaveCardScreenState();
}

class _SaveCardScreenState extends State<SaveCardScreen> {
  bool _busy = false;

  Future<void> _save() async {
    if (ServiceGateways.stripePayments != ServiceStatus.connected) {
      showSnack(
        context,
        'Setup required: card saving is not connected yet. It will work once Stripe is configured.',
        error: true,
      );
      return;
    }
    setState(() => _busy = true);
    try {
      final card = await AppState.instance.saveCardWithStripe();
      if (!mounted) return;
      await showDialog<void>(
        context: context,
        barrierDismissible: false,
        builder: (ctx) => AlertDialog(
          title: const Text('Card saved'),
          content: Text(
            card == null
                ? 'Your card was saved securely with Stripe. It may take '
                      'a moment to appear in My Cards.'
                : 'Your ${card.brand} card ending in ${card.last4} is '
                      'saved. It was stored in Stripe\'s vault (for '
                      'charging) and in our database (for the academy '
                      'records). The full card number was never kept.',
          ),
          actions: [
            ElevatedButton(
              onPressed: () {
                Navigator.pop(ctx);
                Navigator.pop(context);
              },
              child: const Text('Done'),
            ),
          ],
        ),
      );
    } on StripePaymentException catch (e) {
      if (!mounted) return;
      showSnack(context, e.message, error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Save Card')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Card(
              child: Padding(
                padding: EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(Icons.lock, color: HamnaColors.green),
                        SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Secured by Stripe',
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 6),
                    Text(
                      'Tap the button below and enter your card in '
                      'Stripe\'s secure payment sheet. Your number goes '
                      'straight to Stripe and never passes through our '
                      'code or database — only the brand, last 4 digits, '
                      'expiry and cardholder name are kept for display.',
                      style: TextStyle(fontSize: 13),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 20),
            GoldButton(
              label: _busy ? 'Opening secure card entry…' : 'Add Card Securely',
              icon: Icons.add_card,
              onPressed: _busy ? null : _save,
            ),
            const SizedBox(height: 8),
            const Text(
              'Your card is saved in Stripe\'s vault (for charging) and in our database (for academy records). The full card number is never stored.',
              style: TextStyle(fontSize: 12, color: Colors.grey),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}
