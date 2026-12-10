# Google Play Billing — build & Play Console setup

Digital goods (teacher subscriptions, chat points, request points) in the
Play Store app are sold ONLY with Google Play Billing. Stripe remains on
the website and direct-APK builds.

## Build flag

Play Store AAB (GitHub Actions or local):

```sh
flutter build appbundle --release --dart-define=PLAY_BUILD=true
```

Direct APK (Stripe):

```sh
flutter build apk --release            # no PLAY_BUILD define
```

With `PLAY_BUILD=true`: Stripe is not initialised, Stripe digital
purchase paths throw/hide, and subscription/points purchases go through
`lib/play_billing_service.dart` (`in_app_purchase`). The GitHub Actions
workflow (`.github/workflows/build-apk.yml`, edited by the repo owner —
the API token cannot edit workflow files) should build the Play AAB
artifact with `--dart-define=PLAY_BUILD=true` added to the
`flutter build appbundle` step, keeping the existing APK steps unchanged.

## Play Console products (create exactly these IDs)

Subscriptions (Monetize > Subscriptions), monthly base plans:
- `hamna_teacher_starter_monthly` — Starter, $4.99/month
- `hamna_teacher_pro_monthly` — Pro, $9.99/month
- `hamna_teacher_premium_monthly` — Premium, $19.99/month

In-app products / consumables (Monetize > In-app products):
- `hamna_points_100` $1 · `hamna_points_550` $5 · `hamna_points_1200` $10
  · `hamna_points_2500` $20 · `hamna_points_6500` $50
- `hamna_request_points_100` $1 · `hamna_request_points_550` $5 ·
  `hamna_request_points_1200` $10 · `hamna_request_points_2500` $20 ·
  `hamna_request_points_6500` $50

Activate every product/base plan, then add license testers
(Settings > License testing) to test purchases.

## Backend verification (required before benefits grant)

1. Apply migration `20261210002700_google_play_billing.sql`.
2. Deploy Edge Function `play-verify-purchase`.
3. In Google Cloud, create a service account, enable the Google Play
   Android Developer API, and in Play Console > Users and permissions
   invite that service account with order/subscription access.
4. Supabase secrets (never in chat/app):
   - `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON` = the service-account JSON
   - `GOOGLE_PLAY_PACKAGE_NAME` = `com.hamna.hamna_quran_academy` (optional)

Until step 4 is done, Play purchases are recorded as
`pending_verification` and NO points/subscription are granted — the app
says so honestly. After it, `play-verify-purchase` verifies the token
with Google and grants via the service-role `verify_play_purchase` RPC
(idempotent by purchase token; one subscription = one teacher account).

Renewals/cancellations/refunds after purchase should also be wired to
Real-time Developer Notifications (RTDN) pointing at a backend endpoint;
the purchase-token ledger (`play_purchases`) is ready for it.
