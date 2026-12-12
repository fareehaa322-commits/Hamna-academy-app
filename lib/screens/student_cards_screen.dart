// Student My Cards — clearly visible card entry in the Student portal.
// Add-card uses Stripe's secure field when connected: only
// brand / last4 / expiry / cardholder are stored —
// NEVER the full card number anywhere.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'save_card_screen.dart';

class StudentCardsScreen extends StatelessWidget {
  const StudentCardsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null || me.role != Role.student) {
          return Scaffold(
              body: Center(child: Text(tr('Student account required.'))));
        }
        final cards = state.cardsForStudent(me.id);
        return Scaffold(
          appBar: AppBar(title: Text(tr('My Cards'))),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text(
                  'Your saved cards are used to pay the fee your teacher set. '
                  'Only the brand, last 4 digits, expiry and cardholder name '
                  'are stored — the full card number is never kept.',
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
                const SizedBox(height: 16),
                GoldButton(
                  label: tr('Add Card / Save Card'),
                  icon: Icons.add_card,
                  onPressed: () =>
                      pushScreen(context, const SaveCardScreen()),
                ),
                const SectionTitle(title: 'Saved cards'),
                if (cards.isEmpty)
                  Card(
                    child: ListTile(
                      leading: Icon(Icons.credit_card_off_outlined),
                      title: Text(tr('No card saved yet')),
                      subtitle: Text(tr('Tap "Add Card / Save Card" above to add your card.')),
                    ),
                  ),
                for (final card in cards)
                  Card(
                    child: ListTile(
                      leading: const Icon(Icons.credit_card,
                          color: HamnaColors.navy, size: 32),
                      title: Text(tr('${card.brand} ${card.maskedNumber}'),
                          style: const TextStyle(fontWeight: FontWeight.w800)),
                      subtitle: Text(
                          'Expires ${card.expiryLabel}'
                          '${card.cardholderName.isEmpty ? '' : ' • ${card.cardholderName}'}'
                          '\nUsed for fee payment when you choose this card.'),
                      trailing: chip('Saved'),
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
