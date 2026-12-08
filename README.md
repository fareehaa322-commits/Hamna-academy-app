# HAMNA International Quran Academy — Flutter Android App (Demo)

**Learn Quran. Teach Quran. Grow Together.**

A complete interactive Android demo of an international Quran teaching
marketplace: teachers register and teach, students/parents find teachers and
book classes, and the academy earns commission on subscriptions.

> **Demo build.** All data is local sample data. Payments are simulated
> (Stripe architecture only — no real charges) and Zoom is simulated
> (no real meetings are created). See `BACKEND-INTEGRATION.md` for how to
> connect the real services.

## What is inside (SPEC v2)

- 6 roles with separate dashboards: **Super Admin, HR, CEO, Quran Teacher,
  Student, Parent** (`admin` is the Super Admin role)
- Teacher onboarding: ID card (front + back) **or** B-Form (one of the two,
  mandatory), profile photo, CV, intro video (mandatory), mobile number,
  previous-teaching proof (optional), face verification. Approval SLA:
  decision within **1 day** of submission, shown to the teacher; HR/Admin
  approval screen lists pending teachers with all submitted documents.
- Student onboarding: name, age, Gmail, country/timezone, course/subject
  wanted, teacher gender preference.
- **Classes are NOT Quran-only**: Quran courses plus general subjects
  (Mathematics, English Language, Science, Urdu Language, Computer Basics)
  — course category (Quran / General) shown in booking and lists.
- Attendance (hazri): every class is marked **attended / not held**;
  teacher, student and parent can see which classes happened and which did
  not (Attendance screen + dashboard summaries).
- **Number privacy (hard limit):** no personal phone numbers are ever
  shared — teacher cannot see the student's number and vice versa, numbers
  are blocked in chat text, captions and file names, and never appear on
  profiles. Numbers are collected at registration for admin/verification
  records only and are visible to admin/HR/CEO only.
- App subscription plans (NEW — different from the website's \$30/\$40/\$49):
  **Basic \$10/month, Standard \$20/month, Unlimited \$30/month**.
  Subscriptions screen + management view (who is active, who is not) for
  admin/HR/CEO. **Teachers with an active subscription get more students**
  (assignment priority: active subscription > no subscription > not
  approved), shown as a badge in HR assignment and teacher profiles.
- **Free messaging quota:** a new user can send **3 free messages**
  (backend-configurable). After the quota, messaging locks and the app
  prompts repeatedly to buy a paid plan; without a subscription they cannot
  message anyone else. Staff and subscribed users are unlimited.
- Chat: text, pictures from gallery, file/attachment sharing, voice
  messages (simulated), **live-location sharing** (WhatsApp-style, simulated
  location, 15 min / 1 h / 8 h), class schedule shown inside the chat, and
  **fee agreed in chat** (teacher's "Set fee" action sets the live fee).
- **Teacher-set student fees (USD):** the teacher decides each student's
  fee in their portal (or in chat); it goes live immediately and can be
  changed any time. Shown in the teacher's profile description and to the
  student/parent ("Your agreed fee — set in chat, live now"). The
  \$10/\$20/\$30 plans are the separate app plans.
- Referral codes: unique per teacher (collisions get a `-2`, `-3` suffix).
  A referred student earns the referring teacher a configurable reward
  share (default 95% — backend-configurable, never hard-coded); referred
  students and reward earned are shown in the teacher dashboard.
- **Payment cutting (backend-configurable, not hard-coded):** bank fee
  ~9% + academy fee ~6% = ~15% total, editable by Super Admin/CEO, with
  the breakdown shown on the finance/commission screens.
- **Payments are written to OUR database FIRST:** every payment is recorded
  in our own payments table before the provider is charged; the CEO /
  Super Admin dashboard payment history (amount, date, student, teacher,
  card used, status) reads from OUR database and never depends on opening
  Stripe. Stripe holds its own copy separately.
- **Save Card (in-app):** a "Save Card" screen where the user enters their
  card. The card-number field is Stripe's secure field embedded in the
  screen — the number goes straight to Stripe and never passes through our
  code or database. On save the card is stored in **both** places:
  (1) Stripe's vault via PaymentSheet (used for charging), and (2) our
  database as the full card record (PaymentMethod ID, brand, last4, expiry,
  cardholder name, country, funding, fingerprint, billing details). The CEO
  / Super Admin dashboard reads saved cards from OUR database, below the
  main overview — brand, last4, expiry, cardholder, billing, funding,
  country, wallet (Apple Pay / Google Pay), fingerprint, CVC/address
  checks, Radar risk, and full transaction history. **The full 16-digit
  card number (including the middle digits) is never stored or displayed
  anywhere** — Stripe never returns it, and even the Stripe Dashboard
  masks it by design. Payment happens **inside the app** via PaymentSheet;
  nobody is sent to the Stripe site or dashboard.
- **Payment provider is switchable:** Google Play Billing for in-app
  digital subscriptions on Play builds (Google Play requires it — Stripe
  must NOT be used there), Stripe on web / direct-APK builds. Build with
  `--dart-define=PLAY_BUILD=true` for the Play build. See "Google Play
  upload" below and `BACKEND-INTEGRATION.md` §4b/§4c.
- Email OTP verification: enter Gmail → 6-digit code → verified (demo code
  shown in demo mode; real email provider to be wired).
- Zoom management screen (teacher + admin): class scheduling, meeting links
  (simulated), and a credentials checklist of exactly what Zoom needs
  (OAuth app Client ID/Secret + redirect URI, or Server-to-Server OAuth
  Account ID/Client ID/Secret, required scopes). Placeholders only — no
  real secrets in code.
- Privacy Policy screen in the app (linked from login and profile).
- **No app lock / fingerprint lock** in this build (explicitly out of scope).
- Teacher registration + admin approval before a profile goes public
- Teacher search, profiles, free trial booking, subscriptions
- Class management: schedule, Zoom link, attendance, notes, reschedule/cancel, timezones
- Private in-app chat with a strict privacy filter (names only — phone
  numbers, emails, links and "move to WhatsApp" requests are blocked with a warning)
- Commission engine: academy-provided students 20% academy / 80% teacher;
  teacher-provided students 5% / 95%. Unique referral code per teacher.
  Admin can change the rates.
- Zoom integration section (simulated OAuth connect/disconnect, auto-created
  meeting links, no duplicates)
- Stripe-ready payments section (simulated subscriptions, history, refunds,
  failed payments, teacher payouts)
- In-app notifications for registrations, approvals, assignments, trials,
  classes, messages, payments and payouts
- Courses: Noorani Qaida, Quran Reading, Quran with Tajweed, Hifz-ul-Quran,
  Quran Memorization, Islamic Studies, Daily Duas, Basic Arabic — plus
  Mathematics, English Language, Science, Urdu Language, Computer Basics

## Demo accounts (tap-to-fill on the login screen)

| Role | Email | Password |
|---|---|---|
| Super Admin | admin@hamnaacademy.com | admin123 |
| HR Manager | hr@hamnaacademy.com | hr123 |
| CEO | ceo@hamnaacademy.com | ceo123 |
| Teacher | bilal@hamnaacademy.com | teacher123 |
| Teacher | fareeha@hamnaacademy.com | teacher123 |
| Teacher | rahman@hamnaacademy.com | teacher123 |
| Teacher | amina@hamnaacademy.com | teacher123 |
| Teacher (pending approval) | usman@hamnaacademy.com | teacher123 |
| Student | ayaan@example.com | student123 |
| Student | maryam@example.com | student123 |
| Student | hassan@example.com | student123 |
| Parent | ahmed.raza@example.com | parent123 |
| Parent | sana.malik@example.com | parent123 |
| Parent | omar.s@example.com | parent123 |

All student demo accounts use password `student123`; all parents `parent123`;
all teachers `teacher123`. HR/CEO are demo accounts for the SPEC v2
dashboards. One student (Noor Fatima, `s10`) is unverified, to demo the
email-OTP flow.

Demo data: 5 teachers (4 approved, 1 pending), 10 students, 3 parents,
1 Super Admin, 1 HR Manager, 1 CEO, 12 classes, 3 trial bookings,
6 conversations, 12 payments, 9 subscriptions, 3 withdrawal requests,
3 complaints, 4 reviews, 3 saved cards (demo), 3 teacher applications,
4 teacher app subscriptions (3 active, 1 inactive).

## Install

- `build/app/outputs/flutter-apk/app-debug.apk` — debug build
- `build/app/outputs/flutter-apk/app-release.apk` — release build (signed
  with the demo keystore, see `README-KEYSTORE.md`)
- `build/app/outputs/bundle/release/app-release.aab` — release **app bundle**
  for Google Play upload (see "Google Play upload" below)
- Copy the APK to an Android phone and install it (allow "Install unknown apps"
  if asked). No account or server is needed — everything runs on-device.

## Google Play upload (SPEC v2)

The app is ready to go live on Google Play. **Do not build the APK/AAB in
the sandbox** — Gradle needs the `other_tcp` permission set to Ask in the
Muse app (web client: Settings → Permissions → Direct network protocols →
`other_tcp` → Ask). Then, on a machine with the Flutter toolchain:

```sh
# Play build — Google Play Billing for in-app subscriptions (required by Play)
flutter build appbundle --release --dart-define=PLAY_BUILD=true
# Direct APK — Stripe for in-app payments
flutter build apk --release
```

Upload the `.aab` to the Google Play developer account (account to be
provided). Before uploading:

1. **Play Billing:** in-app digital subscriptions (\$10/\$20/\$30 plans) are
   billed through Google Play Billing on the Play build — Stripe is NOT used
   inside the Play-distributed app (Play policy). Stripe stays for the
   website. Product IDs to create in Play Console:
   `hamna_basic_10`, `hamna_standard_20`, `hamna_unlimited_30`. The code
   switches provider with `--dart-define=PLAY_BUILD=true`
   (`PaymentProvider` in `lib/models.dart`); production needs the
   `in_app_purchase` package + server-side purchase verification in the
   Edge Function before the payment row is marked succeeded
   (`BACKEND-INTEGRATION.md` §4c).
2. **Privacy policy:** the in-app Privacy Policy screen
   (`lib/screens/privacy_policy_screen.dart`) must ALSO be hosted at a
   public URL and linked in the Play store listing (Play requires a hosted
   policy URL; the in-app screen alone is not enough).
3. **Data safety section:** declare the data the app collects (account
   details, teacher ID documents, payments via Play Billing/Stripe, optional
   live location) in Play Console → App content → Data safety.
4. **Target audience / Families:** the app serves learners aged 4+. The
   Play Console target-audience questionnaire must be completed honestly;
   if the app targets children, the Families Policy applies (no personalised
   ads — the app runs none — and teacher/parent consent flows for child
   accounts).
5. **Content moderation (UGC):** the app has in-app chat (user-generated
   content). Play requires in-app reporting and blocking — the chat already
   has long-press Report, admin review of reported chats, and the strict
   privacy filter; keep these in the production build.
6. **Release keystore:** the current keystore is a DEMO keystore
   (`README-KEYSTORE.md`). For the Play upload, create a proper release
   keystore and keep it (and its passwords) safe — losing it means the app
   can never be updated under the same package name.
7. **App signing:** Play App Signing is on by default for new AAB uploads;
   upload the AAB and let Play manage the signing key.

## Play-policy risks (found during this build)

- **Stripe inside a Play app would be rejected.** Fixed by design: the Play
  build uses Google Play Billing for in-app digital subscriptions; Stripe
  is used only on web / direct APK. Do NOT ship a Play build without the
  `PLAY_BUILD` flag.
- **Children's data (age 4+).** The app must pass the Families Policy /
  target-audience review; child accounts are parent-managed and the app
  collects no advertising data, but the Play Console declarations must be
  completed before submission.
- **Privacy policy URL.** Play requires a publicly hosted privacy-policy
  URL in the store listing — the in-app screen alone does not satisfy it.
- **ID documents.** Teacher onboarding collects ID card / B-Form photos.
  These are sensitive personal data: they must go to a private storage
  bucket with staff-only access (see `BACKEND-INTEGRATION.md`), never to a
  public URL, and the Data safety form must declare them.
- **No real payments in the demo.** The demo simulates charges; the Play
  review will test the real purchase flow, so Play Billing products and
  server verification must be wired before submission, not after.

## Run from source

Requirements: Flutter 3.35+ (stable), JDK 17, Android SDK (API 34),
Android SDK Build-Tools 34.0.0.

```sh
export JAVA_HOME=<path-to-jdk-17>
export ANDROID_HOME=<path-to-android-sdk>
export GRADLE_USER_HOME=$HOME/.gradle
flutter pub get
flutter run
flutter build apk --debug
flutter build apk --release
# Google Play bundle (Play Billing build):
flutter build appbundle --release --dart-define=PLAY_BUILD=true
```

Gradle is configured with a modest heap (`org.gradle.jvmargs=-Xmx512m` in
`~/.gradle/gradle.properties`) because the build VM is small; raise it on a
bigger machine.

## Project layout

```
lib/
  main.dart            App entry, routing
  theme.dart           Navy / white / gold brand theme
  models.dart          All data classes + enums
  app_state.dart       Central demo store (ChangeNotifier) — swap for Supabase
  data/seed.dart       Demo data (5 teachers, 10 students, 3 parents, admin)
  widgets/common.dart  Shared UI widgets
  screens/             Login, splash, home shell, dashboards, teachers,
                       booking, classes, chat, notifications, profile,
                       zoom, payments, commission, courses, subscriptions,
                       zoom management, attendance, email verification,
                       save card, privacy policy, admin/*
CONTRACT.md             Screen-build contract used by the build agents
BACKEND-INTEGRATION.md  Supabase/PostgreSQL schema + Zoom OAuth + Stripe Connect plan
README-KEYSTORE.md      Demo release-keystore credentials (local file only)
```

## What is simulated vs real

| Feature | Demo | Production step |
|---|---|---|
| Auth | Local email/password check | Supabase Auth (email/Google), RLS |
| Data | In-memory seed data | Supabase PostgreSQL (schema in BACKEND-INTEGRATION.md) |
| Zoom | Fake OAuth token + generated `zoom.us/j/...` links | Zoom OAuth 2.0 server-side, meeting create API |
| Stripe | Fake card `•••• 4242`, simulated charges/refunds | Stripe + Stripe Connect (server-side only); Play Billing for the Play build |
| Save Card | Simulated secure field; dual-save record (Stripe vault + our DB) | PaymentSheet card field; Edge Function writes `saved_cards` (§4a) |
| Payments | Written to our in-memory payments list first | Edge Function inserts `payments` row first, then charges provider (§4b) |
| Chat | Local messages + privacy regex filter | Supabase Realtime + server-side moderation |
| Notifications | In-app list | FCM push via Supabase Edge Function |
| Files | Simulated (filenames only) | Supabase Storage (private buckets) |

## Tests

```sh
flutter analyze   # must report "No issues found!"
flutter test      # 56 tests: 12 original + 2 widget smoke + 42 SPEC v2 (see test/spec_v2_test.dart)
```

SPEC v2 tests cover: roles & HR/CEO logins, app plans, approval SLA,
cutting, email OTP (correct/wrong/expired/attempt-limit), assignment
priority, saved cards / dual-save / no-PAN rule, number privacy, attendance,
referrals, teacher-set fees, messaging quota + lock, live location, chat
attachments, payment-first ordering, payment-provider switch, non-Quran
courses, and CEO/HR/Save Card/Privacy Policy widget rendering.

## Feature map

- Home (role dashboard) · Teachers/Students · Classes · Messages · Profile
- Admin: approvals, finance, withdrawals, complaints + reported chats,
  user management (suspend, assign/reassign teacher), commission settings,
  monthly reports, saved cards (from our database)
- HR: teacher approvals (24h SLA), teacher list, student assignment by
  subscription priority, subscriptions overview
- CEO: revenue, commission & cutting, teachers/students totals, subscriptions
  overview, saved cards (from our database, below the overview)
- Teacher: earnings, pending payout, students & fees (set/change each
  student's fee), today's classes, trial bookings, referral code + referred
  students + reward earned, Zoom connect, withdrawal request
- Student: progress, teacher + teacher-set fee, next class + Zoom link,
  attendance (attended / not held), subscription, payments, saved cards
- Parent: children, teachers, attendance, progress, payment history, complaints
