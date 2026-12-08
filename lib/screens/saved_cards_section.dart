// Saved cards section (SPEC v2): shows the card record from OUR database
// plus the live fields our backend fetches from Stripe via API — brand,
// last 4 digits, expiry, cardholder name, billing name/email/address,
// funding type, country, wallet type (Apple Pay / Google Pay), fingerprint,
// CVC + address checks, Radar risk — and the full transaction history for
// the card (amounts, dates, status, refunds). Nobody opens the Stripe
// Dashboard: the backend fetches everything and the dashboard displays it.
// Payment happens INSIDE the app via Stripe PaymentSheet / in-app
// checkout. The full card number (PAN) — including its middle digits —
// is NEVER stored or displayed anywhere. Visible to Super Admin and CEO
// only.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

class SavedCardsSection extends StatelessWidget {
  final List<SavedCard> cards;
  const SavedCardsSection({super.key, required this.cards});

  @override
  Widget build(BuildContext context) {
    final state = AppState.instance;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const SectionTitle(title: 'Saved cards'),
        const Text(
          'Fetched from Stripe via our backend API — nobody opens the Stripe Dashboard.',
          style: TextStyle(fontSize: 12, color: Colors.grey),
        ),
        const SizedBox(height: 8),
        if (cards.isEmpty)
          const Text('No saved cards yet.',
              style: TextStyle(color: Colors.grey))
        else
          for (final card in cards)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.credit_card,
                            color: HamnaColors.navy),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            '${card.brand} ${card.maskedNumber}',
                            style: const TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.w800),
                          ),
                        ),
                        chip('Saved'),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text('Expires ${card.expiryLabel}'),
                    if (card.cardholderName.isNotEmpty)
                      Text('Cardholder: ${card.cardholderName}'),
                    if (card.billingName.isNotEmpty)
                      Text('Billing name: ${card.billingName}'),
                    if (card.billingEmail.isNotEmpty)
                      Text('Billing email: ${card.billingEmail}'),
                    if (card.billingAddress.isNotEmpty)
                      Text('Billing address: ${card.billingAddress}'),
                    if (card.country.isNotEmpty)
                      Text('Country: ${card.country}'),
                    Text('Funding: ${card.funding}'),
                    Text('Wallet: ${card.walletLabel}'),
                    Text(
                        'Saved by: ${state.userById(card.ownerUserId).name}'),
                    Text(
                      'PaymentMethod: ${card.stripePaymentMethodId}',
                      style: const TextStyle(
                          fontSize: 12, color: HamnaColors.textMuted),
                    ),
                    if (card.fingerprint.isNotEmpty)
                      Text(
                        'Fingerprint: ${card.fingerprint}',
                        style: const TextStyle(
                            fontSize: 12, color: HamnaColors.textMuted),
                      ),
                    Text(
                        'CVC check: ${card.cvcCheck} • Address check: ${card.addressCheck} • Radar risk: ${card.radarRisk}'),
                    const SizedBox(height: 10),
                    const Text('Transaction history',
                        style: TextStyle(fontWeight: FontWeight.w800)),
                    ..._transactionsFor(state, card),
                  ],
                ),
              ),
            ),
        const Text(
          'Dual-save: Stripe vault holds the card for charging; our database holds this record — the dashboard reads it from here and from the backend Stripe API, never from the Stripe Dashboard. Payments happen inside the app via Stripe PaymentSheet. The full card number (including middle digits) is never stored or displayed anywhere.',
          style: TextStyle(fontSize: 12, color: Colors.grey),
        ),
      ],
    );
  }

  List<Widget> _transactionsFor(AppState state, SavedCard card) {
    final txns = state.payments
        .where((p) => p.studentId == card.ownerUserId)
        .toList()
      ..sort((a, b) => b.date.compareTo(a.date));
    if (txns.isEmpty) {
      return const [
        Text('No transactions yet.',
            style: TextStyle(fontSize: 12, color: Colors.grey))
      ];
    }
    return [
      for (final p in txns)
        Padding(
          padding: const EdgeInsets.symmetric(vertical: 3),
          child: Row(
            children: [
              Expanded(
                child: Text(
                    '\$${p.amount.toStringAsFixed(2)} • ${p.course} • ${fmtDate(p.date)}'),
              ),
              chip(p.status == PaymentStatus.refunded
                  ? 'Refunded'
                  : p.status.name),
            ],
          ),
        ),
    ];
  }
}
