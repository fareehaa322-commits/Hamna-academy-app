import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/data/repository.dart';
import 'package:hamna_quran_academy/payment_messages.dart';

void main() {
  test('2026-12-12 Premium: pre-sheet server failure took no money', () {
    // The Edge Function 502'd before PaymentSheet existed; the old
    // serverMayCharge path said "Stripe finished ... do not pay again".
    final m = paymentNotStartedMessage(
      SupabaseHttpException(
        502,
        'Supabase POST /functions/v1/stripe-create-payment-intent -> '
        '502: {"error":"stripe_failed","money_taken":false}',
      ),
    );
    expect(m, contains('No money was taken'));
    expect(m, isNot(contains('Stripe finished')));
    expect(m, isNot(contains('Do not pay again')));
    expect(m, isNot(contains('{')));
  });

  test('open earlier attempt: no new payment, no raw payload', () {
    for (final code in [
      'subscription_attempt_in_progress',
      'payment_processing',
      'reconcile_failed',
    ]) {
      final m = paymentNotStartedMessage(
        SupabaseHttpException(409, 'POST -> 409: {"error":"$code"}'),
      );
      expect(m, contains('no new payment was started'), reason: code);
      expect(m, isNot(contains(code)), reason: code);
      expect(m, isNot(contains('Stripe finished')), reason: code);
    }
  });

  test('pending-confirmation wording is only for after the sheet', () {
    expect(paymentConfirmationPendingMessage, contains('Do not pay again'));
    final state = File('lib/app_state.dart').readAsStringSync();
    // No pre-sheet call may route failures to the pending message.
    expect(state, isNot(contains('serverMayCharge')));
    expect(state, contains("'reconcile_only': true"));
    expect(state, contains('if (sheetShown)'));
  });
}
