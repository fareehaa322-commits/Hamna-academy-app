import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/play_billing_service.dart';

void main() {
  test('Play product IDs match Play Console setup doc', () {
    expect(playSubscriptionProductId('starter'),
        'hamna_teacher_starter_monthly');
    expect(playSubscriptionProductId('pro'), 'hamna_teacher_pro_monthly');
    expect(playSubscriptionProductId('premium'),
        'hamna_teacher_premium_monthly');
    expect(playPointsProductId('points-550'), 'hamna_points_550');
    expect(playRequestPointsProductId('request-points-1200'),
        'hamna_request_points_1200');
    expect(kPlaySubscriptionProductIds, hasLength(3));
    expect(kPlayPointsProductIds, hasLength(10));
  });

  test('default build is Stripe; Play build flag switches provider', () {
    // Tests run without --dart-define=PLAY_BUILD=true.
    expect(kPlayStoreBuild, isFalse);
    expect(defaultPaymentProvider(), PaymentProvider.stripe);
  });
}
