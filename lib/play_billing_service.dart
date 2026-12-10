// Google Play Billing for the Play Store build (PLAY_BUILD=true).
//
// Google Play policy: digital goods (teacher subscriptions, chat/request
// points) sold inside a Play-distributed app MUST use Google Play
// Billing. Stripe is used only on the website / direct-APK builds.
//
// Product IDs (create exactly these in Play Console > Monetize):
//   Subscriptions: hamna_teacher_starter_monthly ($4.99/mo),
//                  hamna_teacher_pro_monthly ($9.99/mo),
//                  hamna_teacher_premium_monthly ($19.99/mo)
//   Consumables:   hamna_points_100/550/1200/2500/6500
//                  hamna_request_points_100/550/1200/2500/6500
// Benefits are granted ONLY after backend verification of the purchase
// token (Edge Function `play-verify-purchase` -> Google Play Developer
// API -> service-role RPC). The client never grants points/subscription
// from the purchase result alone.
import 'dart:async';

import 'package:in_app_purchase/in_app_purchase.dart';
import 'package:in_app_purchase_android/in_app_purchase_android.dart';

import 'config.dart';
import 'models.dart';

class PlayBillingException implements Exception {
  final String message;
  final bool cancelled;
  const PlayBillingException(this.message, {this.cancelled = false});
  @override
  String toString() => message;
}

/// Play product ID for a teacher subscription plan slug.
String playSubscriptionProductId(String planSlug) =>
    '${AppConfig.playBillingProductPrefix}teacher_${planSlug}_monthly';

/// Play product ID for a chat-points package slug (e.g. points-550).
String playPointsProductId(String packageSlug) =>
    '${AppConfig.playBillingProductPrefix}${packageSlug.replaceAll('-', '_')}';

/// Play product ID for a request-points package slug.
String playRequestPointsProductId(String packageSlug) =>
    '${AppConfig.playBillingProductPrefix}${packageSlug.replaceAll('-', '_')}';

const List<String> kPlaySubscriptionProductIds = [
  'hamna_teacher_starter_monthly',
  'hamna_teacher_pro_monthly',
  'hamna_teacher_premium_monthly',
];
const List<String> kPlayPointsProductIds = [
  'hamna_points_100',
  'hamna_points_550',
  'hamna_points_1200',
  'hamna_points_2500',
  'hamna_points_6500',
  'hamna_request_points_100',
  'hamna_request_points_550',
  'hamna_request_points_1200',
  'hamna_request_points_2500',
  'hamna_request_points_6500',
];

/// Called with a Play purchase so the backend can verify the token.
/// Returns true when the backend accepted/verified it (safe to finish
/// the transaction), false when verification is still pending (the
/// purchase is still finished so Play does not auto-refund, and the
/// backend ledger keeps it pending_verification for retry/RTDN).
typedef PlayPurchaseVerifier = Future<bool> Function(
  PurchaseDetails purchase,
  String kind,
);

class PlayBillingService {
  PlayBillingService._();
  static final PlayBillingService instance = PlayBillingService._();

  final InAppPurchase _iap = InAppPurchase.instance;
  StreamSubscription<List<PurchaseDetails>>? _sub;
  PlayPurchaseVerifier? _verifier;
  Completer<bool>? _pending;
  String? _pendingProductId;
  String _pendingKind = '';

  bool get isPlayBuild => kPlayStoreBuild;

  /// Start listening. Safe to call repeatedly; no-op off Play builds
  /// is handled by callers (direct APK keeps Stripe).
  void init(PlayPurchaseVerifier verifier) {
    _verifier = verifier;
    _sub ??= _iap.purchaseStream.listen(
      _onPurchases,
      onError: (Object e) => _fail(PlayBillingException('$e')),
    );
  }

  Future<void> _onPurchases(List<PurchaseDetails> purchases) async {
    for (final p in purchases) {
      switch (p.status) {
        case PurchaseStatus.pending:
          break;
        case PurchaseStatus.error:
          _fail(PlayBillingException(
              p.error?.message ?? 'Google Play purchase failed.'));
          if (p.pendingCompletePurchase) await _iap.completePurchase(p);
        case PurchaseStatus.canceled:
          _fail(const PlayBillingException('Purchase cancelled.',
              cancelled: true));
          if (p.pendingCompletePurchase) await _iap.completePurchase(p);
        case PurchaseStatus.purchased:
        case PurchaseStatus.restored:
          var verified = false;
          try {
            verified = await _verifier?.call(p, _pendingKind) ?? false;
          } catch (_) {
            verified = false; // backend ledger retries; never grant locally
          }
          // Consumables must be consumed so they can be bought again.
          if (_pendingKind != 'teacher_subscription') {
            final android = _iap
                .getPlatformAddition<InAppPurchaseAndroidPlatformAddition>();
            try {
              await android.consumePurchase(p);
            } catch (_) {/* completePurchase below still finishes it */}
          }
          if (p.pendingCompletePurchase) await _iap.completePurchase(p);
          if (_pendingProductId == p.productID) {
            _pending?.complete(verified);
            _pending = null;
            _pendingProductId = null;
          }
      }
    }
  }

  void _fail(PlayBillingException e) {
    if (_pending != null && !_pending!.isCompleted) {
      _pending!.completeError(e);
    }
    _pending = null;
    _pendingProductId = null;
  }

  /// Buy [productId]. [kind]: teacher_subscription | teacher_points |
  /// teacher_request_points. Resolves true only when the backend
  /// verified the token; false = paid on Play, verification pending.
  Future<bool> buy({
    required String productId,
    required String kind,
    required PlayPurchaseVerifier verifier,
  }) async {
    if (!kPlayStoreBuild) {
      throw const PlayBillingException(
          'Google Play Billing is only available in the Play Store build.');
    }
    init(verifier);
    if (!await _iap.isAvailable()) {
      throw const PlayBillingException(
          'Google Play Billing is not available on this device.');
    }
    final response = await _iap.queryProductDetails({productId});
    if (response.error != null) {
      throw PlayBillingException(response.error!.message);
    }
    if (response.productDetails.isEmpty) {
      throw PlayBillingException(
          'This item is not set up in Google Play yet ($productId). '
          'No money was taken.');
    }
    final product = response.productDetails.first;
    _pending = Completer<bool>();
    _pendingProductId = productId;
    _pendingKind = kind;
    final param = PurchaseParam(productDetails: product);
    final started = kind == 'teacher_subscription'
        ? await _iap.buyNonConsumable(purchaseParam: param)
        : await _iap.buyConsumable(purchaseParam: param, autoConsume: false);
    if (!started) {
      _pending = null;
      _pendingProductId = null;
      throw const PlayBillingException(
          'Google Play purchase could not be started. No money was taken.');
    }
    return _pending!.future;
  }

  /// Restore subscription purchases (reinstall / new device).
  Future<void> restore(PlayPurchaseVerifier verifier) async {
    init(verifier);
    _pendingKind = 'teacher_subscription';
    await _iap.restorePurchases();
  }
}
