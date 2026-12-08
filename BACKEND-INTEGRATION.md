# HAMNA Academy — Backend Integration Guide

How to take this demo to production: Supabase (PostgreSQL) + Zoom OAuth +
Stripe Connect. **No API secret ever goes in the mobile app** — all secrets
live in Supabase Edge Functions / server environment variables.

## 1. Supabase project

1. Create a Supabase project (PostgreSQL 15+).
2. Enable Auth: email/password + Google provider.
3. Create Storage buckets (private): `avatars`, `certificates`, `intro-videos`.
4. Add the Flutter packages: `supabase_flutter`, then replace
   `AppState` (lib/app_state.dart) with a repository layer that calls
   Supabase instead of the in-memory seed. Keep the same public method
   names so screens do not change.

## 2. PostgreSQL schema (outline)

```sql
-- Profiles (extends auth.users)
create table profiles (
  id uuid primary key references auth.users(id),
  name text not null,
  email text not null unique,
  role text not null check (role in ('admin','teacher','student','parent')),
  country text, timezone text,
  avatar_url text,
  suspended boolean default false,
  created_at timestamptz default now()
);

create table teacher_profiles (
  user_id uuid primary key references profiles(id),
  bio text, qualifications text[], certificates text[],
  experience_years int, courses text[],
  monthly_fee numeric(10,2),
  timings text[], intro_video_url text,
  zoom_connected boolean default false,
  zoom_account_email text,
  status text default 'pending' check (status in ('pending','approved','rejected','suspended')),
  rating numeric(3,2) default 0, reviews_count int default 0,
  referral_code text unique not null,
  students_count int default 0
);

create table student_profiles (
  user_id uuid primary key references profiles(id),
  parent_id uuid references profiles(id),
  age int, level text,
  teacher_id uuid references profiles(id),
  course text, progress_percent numeric(5,2) default 0,
  source text check (source in ('academy','teacher_referral')),
  referred_by_teacher_id uuid references profiles(id),
  current_surah text, lessons_completed int default 0
);

create table classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references profiles(id),
  student_id uuid references profiles(id),
  course text, start_time timestamptz not null,
  timezone text, duration_min int default 30,
  zoom_meeting_id text, zoom_link text,
  status text default 'scheduled' check (status in ('scheduled','completed','cancelled','rescheduled')),
  attended boolean default false, notes text
);

create table trial_bookings (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references profiles(id),
  teacher_id uuid references profiles(id),
  course text, start_time timestamptz,
  status text default 'pending'
);

create table conversations (
  id uuid primary key default gen_random_uuid(),
  kind text check (kind in ('teacher-student','parent-teacher','admin-support')),
  title text, created_at timestamptz default now()
);
create table conversation_participants (
  conversation_id uuid references conversations(id),
  user_id uuid references profiles(id),
  primary key (conversation_id, user_id)
);
create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id),
  sender_id uuid references profiles(id),
  text text, flagged boolean default false,
  reported boolean default false,
  created_at timestamptz default now()
);
create table reported_chats (
  id uuid primary key default gen_random_uuid(),
  message_id uuid references messages(id),
  conversation_id uuid references conversations(id),
  reported_by uuid references profiles(id),
  reason text, resolved boolean default false,
  created_at timestamptz default now()
);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references profiles(id),
  teacher_id uuid references profiles(id),
  course text, plan text,
  monthly_fee numeric(10,2),
  stripe_subscription_id text,
  active boolean default true,
  start_date timestamptz default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references profiles(id),
  teacher_id uuid references profiles(id),
  amount numeric(10,2), academy_commission numeric(10,2),
  teacher_share numeric(10,2),
  stripe_payment_id text, method text, course text,
  status text check (status in ('succeeded','failed','refunded','pending')),
  created_at timestamptz default now()
);

create table withdrawals (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references profiles(id),
  amount numeric(10,2),
  status text default 'pending' check (status in ('pending','approved','rejected','paid')),
  created_at timestamptz default now()
);

create table complaints (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid references profiles(id),
  about text, text text,
  status text default 'open' check (status in ('open','inReview','resolved')),
  created_at timestamptz default now()
);

create table reviews (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references profiles(id),
  student_id uuid references profiles(id),
  stars numeric(2,1), text text,
  created_at timestamptz default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  title text, body text, icon text default 'info',
  read boolean default false,
  created_at timestamptz default now()
);

create table commission_settings (
  id int primary key default 1,
  academy_provided_academy_pct numeric(5,2) default 20,
  teacher_provided_academy_pct numeric(5,2) default 5,
  check (id = 1)
);
```

### Row Level Security (essentials)

- `profiles`: users can read their own row; teachers' public fields readable
  only when their `teacher_profiles.status = 'approved'`.
- `messages`: only conversation participants can read/insert.
- `payments`, `subscriptions`: student/parent (own), teacher (own), admin (all).
- `commission_settings`: read all, update admin only.
- Never expose phone/email/address columns — the demo has none; if added,
  keep them in a separate private table readable only by the owner + admin.

### Realtime

Enable Realtime on `messages` and `notifications` for live chat and
in-app alerts. Push notifications: FCM via a Supabase Edge Function that
sends on new message / class reminder / payment events.

## 3. Zoom OAuth 2.0 (server-side only)

Demo behaviour (simulated): connect stores a fake token; meetings are
generated links. Production:

1. Create a Zoom **Server-to-Server OAuth** app (or OAuth app) in the Zoom
   Marketplace. Keep `ZOOM_CLIENT_ID`, `ZOOM_CLIENT_SECRET`,
   `ZOOM_ACCOUNT_ID` in Supabase secrets / Edge Function env — never in the app.
2. Edge Function `zoom-connect`: teacher taps Connect in the app → app calls
   the function → function performs the OAuth exchange and stores the
   access + refresh tokens **encrypted** in a `zoom_tokens` table
   (teacher_id, access_token_enc, refresh_token_enc, expires_at).
3. Edge Function `zoom-create-meeting`: when a class/trial is scheduled,
   the function calls `POST https://api.zoom.us/v2/users/me/meetings`
   (type 2 scheduled meeting, topic = course + student name, start_time in
   the teacher's timezone, duration 30) and stores `zoom_meeting_id` +
   `join_url` on the class row. Idempotency: only create if the class has
   no `zoom_meeting_id` yet (prevents duplicates).
4. Reschedule → `PATCH /meetings/{id}`; cancel → `DELETE /meetings/{id}`.
5. Token refresh: before each call, if `expires_at` is near, refresh with
   the stored refresh token and update the row.
6. Disconnect: delete the token row and set `zoom_connected = false`.

## 4. Stripe + Stripe Connect (server-side only)

Demo behaviour: fake card `•••• 4242`, simulated charges/refunds.
Production:

1. Create a Stripe account; keep `STRIPE_SECRET_KEY` and webhook secret in
   Edge Function env only. Publishable key may be in the app (it is public).
2. Teachers onboard via **Stripe Connect Express**: Edge Function
   `connect-onboard` creates a Connect account + account link; the teacher
   completes onboarding in Stripe's hosted flow. Store
   `stripe_connect_account_id` on the teacher profile. Payouts go to the
   teacher's Connect account.
3. Subscriptions: Edge Function `create-subscription` creates a Stripe
   Customer + Subscription (price = teacher's monthly fee) with
   `application_fee_percent` = the academy commission for that student's
   source (20% academy-provided / 5% teacher-provided; read the live
   `commission_settings` row) and `transfer_data.destination` = the
   teacher's Connect account. Stripe splits the money automatically.
4. Webhooks (`/stripe-webhook` Edge Function, verified with the webhook
   secret): `invoice.payment_succeeded` → insert `payments` row (amount,
   academy commission, teacher share) + notification; `invoice.payment_failed`
   → payment failed record + notification; `charge.refunded` → mark refunded.
5. Refunds: admin action calls the Edge Function → Stripe refund API →
   update the payment row.
6. Withdrawals: with Connect, teacher earnings land in the Connect balance
   automatically; the in-app "withdrawal request" becomes an admin-approved
   Stripe payout (`POST /v1/payouts` on the Connect account) or is left to
   Stripe's automatic payout schedule.
7. Never store card numbers. Use Stripe's PaymentSheet / hosted checkout in
   the app (publishable key only).

### 4a. Backend card-details view (SPEC v2 — CEO / Super Admin dashboard)

Nobody opens the Stripe Dashboard. Our backend fetches the card + payment
records from Stripe via API and the dashboard displays them.

1. **Dual-save on card save.** When PaymentSheet tokenises a card:
   - Stripe vault keeps the card (used for charging).
   - At the same moment, the Edge Function writes the full card record
     into our `saved_cards` table (see schema below). The CEO / Super
     Admin dashboard reads card details from OUR database and from this
     API — never from Stripe directly.
2. **Edge Function `stripe-card-details`** (admin/CEO only, verified by
   Supabase Auth + RLS). It calls, with the Stripe secret key:
   - `GET /v1/payment_methods/{pm_id}` → brand, last4, exp_month,
     exp_year, cardholder name, funding, country, fingerprint,
     wallet (`card.wallet.type`: `apple_pay` / `google_pay`),
     checks (`cvc_check`, `address_line1_check`), billing details
     (name, email, address).
   - `GET /v1/charges?customer={customer_id}` (or
     `/v1/payment_intents`) → full transaction history: amount, date,
     status, refunds.
   - Radar risk comes from the charge's `outcome.risk_level`
     (`normal` / `elevated` / `highest`) and `review` flag.
   - The function returns only the fields above. **Stripe never returns
     the PAN (not even the middle digits) after tokenisation**, so there
     is nothing to store: no column for it exists, and the function must
     never log a full number.
3. **Schema (add to §2):**

```sql
create table saved_cards (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references profiles(id),
  stripe_payment_method_id text unique not null, -- e.g. 'pm_…'
  brand text, last4 char(4),
  expiry_month int, expiry_year int,
  cardholder_name text, country text,
  funding text check (funding in ('credit','debit','prepaid')),
  fingerprint text,
  billing_name text, billing_email text, billing_address text,
  wallet text check (wallet in ('', 'apple_pay', 'google_pay')),
  cvc_check text, address_check text, radar_risk text,
  created_at timestamptz default now()
);
-- RLS: select only for role admin/ceo (service role writes).
-- No PAN column exists by design.
```

4. **In-app payment flow.** The student pays inside the app with
   PaymentSheet; Stripe processes in the background; the app never
   redirects to Stripe. The `payments` table already stores amount,
   date, status and refunds for the transaction history shown per card.

5. **Save Card screen (in-app).** `lib/screens/save_card_screen.dart`
   is the in-app "Save Card" option. The card-number field is Stripe's
   secure field embedded in the app screen — in production it is the
   PaymentSheet card field, so the number goes straight to Stripe and
   never passes through our code or database. On save, the dual-save
   in point 1 runs: Stripe vault + our `saved_cards` row. Only the
   last 4 digits and the brand are ever derived from the number, and
   the number is discarded immediately. The CVC is never stored.

### 4b. Payment-first ordering (SPEC v2 — every payment)

Every payment is written to OUR database/app record FIRST. The CEO /
Super Admin dashboard payment history (amount, date, student, teacher,
card used, status) reads from OUR `payments` table and never depends on
opening Stripe. Stripe holds its own copy separately.

Production flow (Edge Function `record-payment`, one transaction):
1. Insert the `payments` row in our database (status `pending`).
2. Charge the provider (Stripe PaymentIntent, or Play Billing purchase
   acknowledgement on Play builds).
3. Update our row: `succeeded` with the provider's charge/payment ID,
   or `failed` with the failure reason. The row is never deleted.
4. Webhooks (`invoice.payment_succeeded`, `charge.refunded`) reconcile
   the row; they never create the first record — the first record is
   always the one written in step 1.

The app mirrors this in `AppState.recordPayment()` (demo): the record
is added to `payments` before any provider step is simulated, and the
dashboard reads `state.payments` directly. `payments.payment_method_id`
links each payment to its `saved_cards` row so the dashboard can show
the card used (`Stripe •••• 4242`) without touching Stripe.

### 4c. Google Play Billing (Play builds — SPEC v2)

Google Play requires Google Play Billing for in-app digital
subscriptions inside a Play-distributed app. Stripe must NOT be used
for in-app purchases in the Play build; Stripe stays for the website
and for direct-APK / web builds.

- The provider is switchable in code, not hard-coded:
  `PaymentProvider` (`stripe` / `playBilling`) in `lib/models.dart`,
  `defaultPaymentProvider()` returns Play Billing when the build sets
  `--dart-define=PLAY_BUILD=true`, Stripe otherwise. `AppSettings`
  carries a runtime override for testing. `AppState.activePaymentProvider`
  is the single place the app asks which provider to use, and
  `recordPayment()` / `buyMessagingPlan()` label the payment with it.
- Play build commands (after the `other_tcp` permission is set to Ask;
  Gradle needs it — see README):
  `flutter build appbundle --release --dart-define=PLAY_BUILD=true`
  (AAB for Play upload) and, for the direct APK,
  `flutter build apk --release` (Stripe build, no flag).
- Production Play Billing integration: `in_app_purchase` package,
  product IDs `hamna_basic_10`, `hamna_standard_20`,
  `hamna_unlimited_30` (matching the $10 / $20 / $30 app plans),
  server-side purchase verification in the Edge Function before the
  `payments` row is marked `succeeded`. The demo simulates the purchase
  and records the payment in our database first, exactly as §4b requires.
- The in-app Privacy Policy screen (`lib/screens/privacy_policy_screen.dart`,
  linked from login and profile) must also be hosted at a public URL
  for the Play store listing (see README "Google Play upload").

## 5. SPEC v2 tables (add to §2)

```sql
create table teacher_applications (
  user_id uuid primary key references profiles(id),
  id_document_type text check (id_document_type in ('id_card','b_form')),
  id_front_url text, id_back_url text, b_form_url text,
  profile_photo_url text, cv_url text, intro_video_url text,
  mobile_number text, -- admin/HR records only, never shown to the other party
  previous_proof_urls text[],
  face_verified boolean default false,
  submitted_at timestamptz default now(),
  decided_at timestamptz,
  decision text default 'pending'
    check (decision in ('pending','approved','rejected'))
);
-- Approval SLA: decide within 24h of submitted_at (app shows hours left).

create table teacher_subscriptions (
  teacher_id uuid primary key references profiles(id),
  plan_name text check (plan_name in ('Basic','Standard','Unlimited')),
  monthly_fee numeric(10,2), -- 10 / 20 / 30 (app plans, NOT website plans)
  active boolean default true,
  start_date timestamptz default now(),
  next_billing_date timestamptz
);

create table app_settings (
  id int primary key default 1,
  free_message_quota int default 3, -- free messages before messaging locks
  check (id = 1)
);

-- commission_settings gains: bank_fee_pct numeric default 9,
-- academy_fee_pct numeric default 6 (total cutting ~15%).
-- student_profiles gains: teacher_gender_preference text default 'Any',
-- teacher_set_fee numeric(10,2) null (teacher-set USD fee, live immediately).
-- class rows gain: attendance text default 'pending'
--   check (attendance in ('pending','attended','notHeld')).
-- payments gains: payment_method_id text references
--   saved_cards(stripe_payment_method_id) — the card used for the payment.
--   Every payment is written to our payments table FIRST (§4b); Stripe /
--   Play Billing holds its own copy separately.
-- app_settings gains: payment_provider_override text null
--   check (payment_provider_override in ('stripe','play_billing')).
```

Number privacy: phone numbers live in a private column readable only by
the owner and staff roles (admin/hr/ceo). The chat filter blocks numbers in
message text and captions server-side as well as in the app.

## 6. Commission logic (mirrors the demo)

- Student source is fixed at registration: a student who signs up with a
  teacher's referral code → `source = 'teacher_referral'`,
  `referred_by_teacher_id` set; otherwise `source = 'academy'`.
- Academy cut = fee × academy_pct(source) / 100; teacher share = fee − cut.
- Rates live in `commission_settings` (single row, admin-editable).
- Every payment row stores the split that was applied at the time.

## 7. Privacy & moderation (mirrors the demo)

- Chat stores display names only; no phone/email/address columns.
- Client-side filter (demo regex) must be repeated server-side: an Edge
  Function / database trigger rejects messages matching phone/email/URL
  patterns and flags the attempt.
- Report flow: `reported_chats` row → admin reviews in the app → admin can
  hide the message and warn/suspend the sender.
- Notifications never include contact details.

## 8. Go-live checklist

- [ ] Supabase project + schema + RLS + Realtime on
- [ ] Replace `AppState` with Supabase repository (keep method names)
- [ ] Zoom app + Edge Functions + encrypted token storage
- [ ] Stripe account + Connect onboarding + webhook endpoint
- [ ] FCM push (Firebase project, `firebase_messaging` package)
- [ ] New production release keystore (the demo keystore in
      `README-KEYSTORE.md` must NOT be used for production)
- [ ] Play Store listing (privacy policy URL, data-safety form)
- [ ] Remove demo seed data and demo credentials
