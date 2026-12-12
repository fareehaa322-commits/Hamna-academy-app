// Accurate, simple payment messages. 2026-12-12 lesson: a document
// fee that never left the phone (Latin-1 request-body encoding threw
// on the em dash in the description) was shown as "Payment could not
// be confirmed" with the raw JSON and "contact the academy if money
// was taken". A payment that never started must say so plainly, raw
// payloads/stack text must never reach the UI, and "do not pay again"
// belongs only after Stripe may really have taken money.
import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';

import 'data/repository.dart';
import 'teacher_documents.dart';

const String paymentConfirmationPendingMessage =
    'Stripe finished, but the server has not confirmed the payment '
    'yet. Do not pay again - try again later or contact the academy '
    'if money was taken.';

/// The payment sheet was never shown (or the server refused before
/// creating anything chargeable): no money can have been taken.
/// Carries only a safe HTTP code, never a raw body or payload.
String paymentNotStartedMessage(Object e) {
  debugPrint('payment could not be started: $e');
  final text = '$e';
  if (text.contains('document_approved_locked') ||
      text.contains('DOCUMENT_APPROVED_LOCKED')) {
    return approvedDocumentLockedMessage;
  }
  if (text.contains('fee_not_set_by_teacher') ||
      text.contains('assignment_id_required') ||
      text.contains('assignment_not_found')) {
    return 'Your teacher has not set a current fee for you yet. The '
        'fee is agreed with your teacher after the free trial. '
        'No money was taken.';
  }
  if (text.contains('subscription_attempt_in_progress')) {
    return 'A previous subscription payment is still open, so no new '
        'payment was started and no new money was taken. Please try '
        'again later or contact the academy.';
  }
  if (text.contains('payment_processing')) {
    return 'Your previous payment is still processing, so no new '
        'payment was started. Please wait a little and check again.';
  }
  if (text.contains('reconcile_failed')) {
    return 'Your previous payment could not be checked, so no new '
        'payment was started. Please try again later.';
  }
  if (text.contains('document_fee_not_required')) {
    return 'No fee is due for this document. No money was taken.';
  }
  if (e is SocketException ||
      e is TimeoutException ||
      e is HandshakeException) {
    return 'Payment could not be started - the server could not be '
        'reached. No money was taken. Check your internet and try again.';
  }
  if (e is SupabaseHttpException) {
    if (e.statusCode == 401 || e.statusCode == 403) {
      return 'Please log in again before paying. No money was taken.';
    }
    return 'Payment could not be started (server code ${e.statusCode}). '
        'No money was taken. Please try again later.';
  }
  return 'Payment could not be started. No money was taken. '
      'Please try again.';
}
