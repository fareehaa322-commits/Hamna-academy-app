// Real Stripe payments via PaymentSheet (flutter_stripe).
// Card details are entered in Stripe's own sheet and go straight to
// Stripe; they never pass through our code or database. A payment is
// only reported as successful after PaymentSheet completes without
// error; cancelling or a declined card throws [StripePaymentException].
import 'package:flutter/foundation.dart';
import 'package:flutter_stripe/flutter_stripe.dart';

import 'config.dart';

class StripePaymentException implements Exception {
  final String message;
  final bool cancelled;
  const StripePaymentException(this.message, {this.cancelled = false});
  @override
  String toString() => message;
}

class StripeService {
  static bool _initialised = false;

  /// Initialise the Stripe SDK with the publishable key. Safe to call
  /// repeatedly; does nothing when no publishable key is configured.
  static Future<void> init() async {
    if (_initialised || !AppConfig.hasStripe) return;
    Stripe.publishableKey = AppConfig.stripePublishableKey;
    Stripe.merchantIdentifier = 'merchant.com.hamna.hamnaquranacademy';
    await Stripe.instance.applySettings();
    _initialised = true;
  }

  static Future<void> _present({
    String? paymentIntentClientSecret,
    String? setupIntentClientSecret,
  }) async {
    if (!AppConfig.hasStripe) {
      throw const StripePaymentException(
        'Payments are not configured yet. Please contact the academy.',
      );
    }
    await init();
    try {
      await Stripe.instance.initPaymentSheet(
        paymentSheetParameters: SetupPaymentSheetParameters(
          paymentIntentClientSecret: paymentIntentClientSecret,
          setupIntentClientSecret: setupIntentClientSecret,
          merchantDisplayName: 'HAMNA International Quran Academy',
          // Google Pay appears in the sheet when the device and the
          // Stripe account support it; card entry always remains.
          googlePay: const PaymentSheetGooglePay(
            merchantCountryCode: 'US',
            currencyCode: 'USD',
          ),
        ),
      );
      await Stripe.instance.presentPaymentSheet();
    } on StripeException catch (e) {
      final cancelled = e.error.code == FailureCode.Canceled;
      throw StripePaymentException(
        cancelled
            ? 'Payment cancelled. No money was taken.'
            : (e.error.localizedMessage ??
                  'Payment failed. No money was taken. Please try again.'),
        cancelled: cancelled,
      );
    } catch (e) {
      // Unknown sheet failure: never show the raw error, and do not
      // promise either way about the bank.
      debugPrint('Stripe sheet failed: $e');
      throw const StripePaymentException(
        'Payment could not be completed. If your bank shows a '
        'charge, contact the academy before paying again.',
      );
    }
  }

  /// Present PaymentSheet for a PaymentIntent created by the backend
  /// `stripe-create-payment-intent` Edge Function. Returns only when
  /// Stripe confirms the payment; throws otherwise.
  static Future<void> payWithClientSecret(String clientSecret) =>
      _present(paymentIntentClientSecret: clientSecret);

  /// Present PaymentSheet for a SetupIntent created by the backend
  /// `stripe-save-card` Edge Function, so the card is really tokenised
  /// and saved in Stripe's vault. Returns only on success.
  static Future<void> saveCardWithClientSecret(String clientSecret) =>
      _present(setupIntentClientSecret: clientSecret);
}
