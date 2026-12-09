// Numero-style checkout screen: summary, payment methods, Pay total.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/screens/checkout_screen.dart';
import 'package:hamna_quran_academy/theme.dart';

void main() {
  testWidgets('checkout shows summary, methods and Pay total; '
      'saved card is passed to onPay', (tester) async {
    String? paidWith = 'unset';
    await tester.pumpWidget(
      MaterialApp(
        theme: hamnaTheme(),
        home: CheckoutScreen<bool>(
          itemName: 'Standard plan',
          itemSubtitle: '4 classes/week • Teacher: Test',
          amount: 40,
          savedCards: const [
            SavedCard(
              id: 'c1',
              ownerUserId: 's1',
              stripePaymentMethodId: 'pm_test_saved',
              brand: 'Visa',
              last4: '3897',
              expiryMonth: 3,
              expiryYear: 2031,
            ),
          ],
          onPay: (pmId) async {
            paidWith = pmId;
            return true;
          },
        ),
      ),
    );
    await tester.pump();

    expect(find.text('Checkout'), findsOneWidget);
    expect(find.text('Standard plan'), findsWidgets);
    expect(find.text('Order summary'), findsOneWidget);
    expect(find.text('Subtotal'), findsOneWidget);
    expect(find.text('Total'), findsOneWidget);
    expect(find.textContaining('3897'), findsOneWidget);
    expect(find.text('Debit / Credit Card'), findsOneWidget);
    expect(find.text('Google Pay'), findsOneWidget);
    expect(find.text('Pay \$40.00'), findsOneWidget);

    await tester.tap(find.text('Pay \$40.00'));
    await tester.pump();
    expect(paidWith, 'pm_test_saved');
  });

  testWidgets('checkout without saved card passes null (card entry)',
      (tester) async {
    String? paidWith = 'unset';
    await tester.pumpWidget(
      MaterialApp(
        theme: hamnaTheme(),
        home: CheckoutScreen<bool>(
          itemName: 'Basic plan',
          itemSubtitle: 'Start teaching with the academy',
          amount: 10,
          onPay: (pmId) async {
            paidWith = pmId;
            return true;
          },
        ),
      ),
    );
    await tester.pump();
    expect(find.textContaining('Saved card'), findsNothing);
    await tester.tap(find.text('Pay \$10.00'));
    await tester.pump();
    expect(paidWith, isNull);
  });
}
