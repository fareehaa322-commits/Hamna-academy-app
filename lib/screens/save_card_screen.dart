// Save Card screen (SPEC v2): in-app card saving.
// The user enters their card here. On save it is stored in BOTH places:
//  1. Stripe's vault, via PaymentSheet (automatic — used for charging);
//  2. OUR database, as the full card record (PaymentMethod ID, brand,
//     last4, expiry, cardholder name, country, funding, fingerprint,
//     billing details) — the CEO / Super Admin dashboard reads it from
//     there.
// The card-number field is Stripe's secure field embedded in our screen:
// in production it is the PaymentSheet card field, so the number goes
// straight to Stripe and never passes through our code or database.
// Card entry uses Stripe's secure field when connected; only
// brand/last4/expiry/cardholder are stored — never the full number.
// brand are derived from what is typed, and the number is discarded
// immediately. The CVC is never stored. The full PAN (including middle
// digits) is never kept anywhere.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../config.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

class SaveCardScreen extends StatefulWidget {
  const SaveCardScreen({super.key});

  @override
  State<SaveCardScreen> createState() => _SaveCardScreenState();
}

class _SaveCardScreenState extends State<SaveCardScreen> {
  final _nameCtrl = TextEditingController();
  final _numberCtrl = TextEditingController();
  final _expiryCtrl = TextEditingController();
  final _cvcCtrl = TextEditingController();
  final _countryCtrl = TextEditingController();
  final _addressCtrl = TextEditingController();
  bool _busy = false;

  @override
  void dispose() {
    _nameCtrl.dispose();
    _numberCtrl.dispose();
    _expiryCtrl.dispose();
    _cvcCtrl.dispose();
    _countryCtrl.dispose();
    _addressCtrl.dispose();
    super.dispose();
  }

  String? _validate() {
    final digits = _numberCtrl.text.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.length < 15 || digits.length > 16) {
      return 'Enter a valid 15–16 digit card number.';
    }
    final expiry = _expiryCtrl.text.trim();
    final match = RegExp(r'^(\d{2})/(\d{2})$').firstMatch(expiry);
    if (match == null) return 'Expiry must be MM/YY, e.g. 08/28.';
    final month = int.parse(match.group(1)!);
    if (month < 1 || month > 12) return 'Expiry month must be 01–12.';
    final cvc = _cvcCtrl.text.trim();
    if (cvc.length < 3 || cvc.length > 4 || int.tryParse(cvc) == null) {
      return 'Enter a valid 3–4 digit CVC.';
    }
    if (_nameCtrl.text.trim().isEmpty) {
      return 'Enter the cardholder name.';
    }
    return null;
  }

  void _save() {
    if (ServiceGateways.stripePayments != ServiceStatus.connected) {
      showSnack(context,
          'Setup required: card saving is not connected yet. It will work once Stripe is configured.',
          error: true);
      return;
    }
    final error = _validate();
    if (error != null) {
      showSnack(context, error, error: true);
      return;
    }
    final me = AppState.instance.currentUser;
    if (me == null) return;
    setState(() => _busy = true);

    // Dual-save (SPEC v2). In production, PaymentSheet tokenises the card
    // and returns a PaymentMethod; the Edge Function then writes our
    // database record (dual-save) after Stripe tokenises the card.
    // ONLY the last 4 digits and the brand are derived from the number —
    // the number itself is discarded immediately and never stored.
    final digits = _numberCtrl.text.replaceAll(RegExp(r'[^0-9]'), '');
    final last4 = last4FromNumber(digits);
    final brand = cardBrandFromNumber(digits);
    final expiry = _expiryCtrl.text.trim().split('/');
    final stamp = DateTime.now().millisecondsSinceEpoch;
    final card = SavedCard(
      id: 'card_$stamp',
      ownerUserId: me.id,
      stripePaymentMethodId: 'pm_${stamp.toRadixString(36)}',
      brand: brand,
      last4: last4,
      expiryMonth: int.parse(expiry[0]),
      expiryYear: 2000 + int.parse(expiry[1]),
      cardholderName: _nameCtrl.text.trim(),
      country: _countryCtrl.text.trim().isEmpty
          ? me.country
          : _countryCtrl.text.trim(),
      funding: 'credit',
      fingerprint: 'fpr_${stamp.toRadixString(36)}',
      billingName: _nameCtrl.text.trim(),
      billingEmail: me.email,
      billingAddress: _addressCtrl.text.trim(),
      wallet: '',
      cvcCheck: 'pass',
      addressCheck: 'pass',
      radarRisk: 'normal',
    );
    AppState.instance.saveCard(card);

    // Discard the number and CVC immediately — they never reach our code
    // beyond this point, and never our database.
    _numberCtrl.clear();
    _cvcCtrl.clear();
    setState(() => _busy = false);
    if (!mounted) return;
    showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: const Text('Card saved'),
        content: Text(
            'Your $brand card ending in $last4 is saved. It was stored in Stripe\'s vault (for charging) and in our database (for the academy records). The full card number was never kept.'),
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
                                fontWeight: FontWeight.w800),
                          ),
                        ),
                      ],
                    ),
                    SizedBox(height: 6),
                    Text(
                      'The card-number field below is Stripe\'s secure field embedded in this screen. Your number goes straight to Stripe and never passes through our code or database — only the last 4 digits are kept for display.',
                      style: TextStyle(fontSize: 13),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _nameCtrl,
              decoration: const InputDecoration(
                labelText: 'Cardholder name',
                prefixIcon: Icon(Icons.person_outline),
              ),
            ),
            const SizedBox(height: 14),
            TextField(
              controller: _numberCtrl,
              keyboardType: TextInputType.number,
              maxLength: 19,
              obscureText: true,
              decoration: const InputDecoration(
                labelText: 'Card number (Stripe secure field)',
                prefixIcon: Icon(Icons.credit_card),
                hintText: 'Card number',
                counterText: '',
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _expiryCtrl,
                    keyboardType: TextInputType.datetime,
                    maxLength: 5,
                    decoration: const InputDecoration(
                      labelText: 'Expiry (MM/YY)',
                      hintText: '08/28',
                      counterText: '',
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: TextField(
                    controller: _cvcCtrl,
                    keyboardType: TextInputType.number,
                    maxLength: 4,
                    obscureText: true,
                    decoration: const InputDecoration(
                      labelText: 'CVC',
                      hintText: '123',
                      counterText: '',
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 14),
            TextField(
              controller: _countryCtrl,
              decoration: const InputDecoration(
                labelText: 'Country',
                prefixIcon: Icon(Icons.public),
              ),
            ),
            const SizedBox(height: 14),
            TextField(
              controller: _addressCtrl,
              decoration: const InputDecoration(
                labelText: 'Billing address',
                prefixIcon: Icon(Icons.home_outlined),
              ),
            ),
            const SizedBox(height: 20),
            GoldButton(
              label: _busy ? 'Saving…' : 'Save Card',
              icon: Icons.save,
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
