# HAMNA International Quran Academy — Flutter Mobile App

**Learn Quran. Teach Quran. Grow Together.**

Production mobile app (FINAL master spec, mobile scope). This is the
original/live project code — no dummy screens, no seed data, no demo
accounts. The app starts empty; real registrations create real accounts
with persistent storage.

## Login

**Only Teacher and Student can log in to the mobile app.** There is no
CEO/Admin/HR/Super Admin or Parent login, screen, or demo credential in
the app — management works from the website portals only.

- Register as Teacher or Student (required contact number with country
  code for both; number is admin/verification record only, never shown
  between teacher and student).
- Registration creates a real **Supabase Auth account** (metadata
  `{role, full_name}`; the DB trigger creates `profiles` +
  `teacher_profiles`/`student_profiles`), then pushes profile details,
  the private contact number (`profile_contacts`, split country
  code/number) and teacher/student preferences. If the backend is
  unreachable the local account is still created with a
  **sync-pending** flag and the signup is retried on next login; if
  email confirmation is on, the app says so and pushes details after
  the first confirmed login. It never claims a sync that did not happen.
- Login is **backend-first**: Supabase sign-in, profile-row role check
  (management roles and suspended accounts are blocked from the mobile
  app), cross-device local account creation from the backend row, TOTP
  AAL2 step when enrolled, then a pull sync. Local credentials are only
  an offline fallback for an unreachable backend.
- Passwords are stored only as salted hashes locally (offline fallback);
  Supabase Auth owns the real credentials.
- Forgot password / email OTP use Supabase Auth. Until Supabase is
  configured they show an honest **setup required** state — no code is
  generated or displayed in the app.
- **Authenticator app (TOTP MFA) is TEACHER-ONLY.** Students log in
  with email + password only — no authenticator enrollment or
  challenge. Teachers enroll in Security settings via Supabase Auth
  MFA (QR code / secret), confirm with a 6-digit code, and can
  **change/reset** the authenticator (current code confirmed first,
  old factor removed, new QR enrolled) or disable it after code
  confirmation. Once enabled, teacher login requires the code after
  the password (AAL2); it is never bypassed, even offline. An admin
  password reset on the backend/web panel works as-is: the teacher
  simply logs in with the new password.
- **Continue with Google** on Login + Register (Supabase Auth Google
  OAuth, browser + deep-link callback
  `com.hamna.hamnaquranacademy://login-callback`, allow-listed in
  Supabase Auth). New Google accounts complete role (Teacher/Student)
  + required contact number via the first-completion-only
  `complete_oauth_profile` RPC. **Google provider is not yet enabled**
  in Supabase Auth (no Google client ID/secret configured): the app
  checks `/auth/v1/settings` on tap and shows an honest
  "Google sign-in setup required" message until the academy adds the
  Google client ID/secret in Supabase Auth settings.

## Student portal

Dashboard, My Profile, Profile Picture, **My Cards / Save Card**
(prominent entry), Browse Teachers (search + country/language/gender/
course filters), Teacher Details with reviews, Book Free Trial
(students only), My Teacher, My Classes, Live Classes, Join Class,
Attendance, **Pay Fee**, Payment History, Messages, Notifications,
Complaints, Live Support, Logout.

- **Students have NO subscription.** The student simply pays the decided
  fee: choose plan (Basic $30/2 classes weekly, Standard $40/4,
  Premium $50/5; teacher-set fee respected) → pay with saved card or
  add card → confirmation → receipt → payment history.
- Save Card: Stripe secure field; only brand/last4/expiry/cardholder
  and safe metadata are stored — **never the full card number**.
- Students review teachers (stars + written review); average rating and
  reviews show on teacher profiles.

## Teacher portal

Dashboard, My Profile, Profile Picture (separate from identity
documents), Identity Verification/Upload ID, Teaching Experience,
Courses, **Subscription Plans / My Plan** (Basic $10 / Standard $20 /
Unlimited $30, expiry, renew/upgrade, payment history, reminders),
My Account, My Students, Live Classes, Start Class, Attendance,
My Earnings (total/available/pending/withdrawable), My Withdrawals,
Payment History, Bank Account Details (masked, change requires
re-verification; bank only), Zoom Integration (teachers only),
Notifications, Complaints, Live Support, Logout.

- Absent student: **Call Student** sends an in-app class invitation
  (not a phone call); re-invite and invitation history are recorded.
- Teachers give feedback/reviews on their own students.
- Teacher onboarding: ID front/back or B-Form, photo, CV, intro video,
  required number, prior-teaching proof, 1-day approval decision.
- **My Documents / Verification** (teacher dashboard banner + My
  Profile): one screen listing every document separately — ID card
  front, ID card back OR B-Form (teacher chooses), profile photo, CV,
  intro video (mandatory), face verification, plus optional prior
  teaching proof / other. Each shows Not submitted / Under review /
  Approved / Rejected (with reason), submitted date and Submit/
  Resubmit. Uploads go to private buckets (`identity-documents`,
  `teacher-cvs`, `intro-videos`; profile pictures public) under
  `{auth_user_id}/…` with a pending `teacher_documents` row; overall
  banner shows Action needed / Documents under review (approval
  within 1 day) / Verified. Teachers can only submit as pending —
  approval is admin/HR on the web portals (DB guard trigger).
- **Face Verification** (My Profile): real liveness check with the
  front camera + on-device face detection — look straight, turn head
  left, turn head right, smile; exactly one face required. Only after
  all steps pass is the photo captured and uploaded to private storage
  for admin/HR review against the ID card (status: not started /
  pending review / verified / rejected). The app never auto-approves
  identity.

## Shared

- First launch asks permissions first (camera, microphone,
  notifications, location, pictures/gallery, files) with reasons;
  denying is graceful and features ask again when needed.
- White-background academy logo on splash/start and login branding
  (CI-safe base64 text asset; no binary pubspec asset).
- Complaints: category/subject/description/attachment/related user/
  priority, unique ticket `HAMNA-CMP-…`, full status set and history.
- **Support chatbot** pinned at the bottom of the home shell (teacher
  + student): the chatbot talks first with rule-based English/Urdu
  answers (courses, fees $30/$40/$50, free trial, timings, payment,
  teacher documents), then **Talk to live agent** escalates into Live
  Support (waiting session), and one calling number only — UK
  +44 7453 421819, tap-to-call. No Pakistan/USA number in support.
- Live Support is separate from complaints; sessions are recorded and
  agent replies come from the backend/web portals when connected.
- **Teacher duty hours** (My Profile → My Duty Hours): per-weekday
  start/end times saved to `teacher_availability`, shown as timing
  labels on the teacher profile/browse.
- **Policies** (login, registration, My Profile): each policy is its
  own separate page — Privacy Policy, Refund / Return Policy,
  Terms & Conditions, and Account & Data Deletion
  (`lib/policies.dart`). **Contact Us** is a separate page (My Profile +
  support area): UK +44 7453 421819 and emails by purpose —
  info@ (general/admissions), support@ (student/parent support),
  admin@ (administration/accounts), hr@ (teacher applications/HR) at
  hamnainternationalquranacademy.com. No CEO email.
- Chat: text, gallery pictures, files, voice messages, live location,
  class schedule, free-message quota lock, strict number privacy.
- Non-Quran courses, referral codes, teacher-set USD fees, attendance.

## Backend: Supabase

Data layer is **Supabase** (Postgres + Auth email OTP + Storage + Edge
Functions for Stripe/Zoom), connected to the live project
`https://ibwmivrnruzjcarxyhop.supabase.co`. The project URL and
anon/publishable key (RLS-protected client key, never the service-role
key) are embedded as defaults in `lib/config.dart`; dart-defines still
override them, and are still how Stripe/Zoom client keys are supplied:

```bash
flutter build apk \
  --dart-define=SUPABASE_URL=https://<project>.supabase.co \
  --dart-define=SUPABASE_ANON_KEY=<anon-key> \
  --dart-define=STRIPE_PUBLISHABLE_KEY=pk_live_... \
  --dart-define=ZOOM_SDK_KEY=...
# Play build also: --dart-define=PLAY_BUILD=true
```

### Live data flow (implemented)

- **Pull sync** (`AppState.refreshFromBackend`, run after login and on
  entering the home shell; public for manual retry): approved/live
  teachers for browse from `teacher_public_profiles` + `teacher_courses`
  (no email/phone ever), own profile/contact/teacher-or-student
  profile, assignments, trials, class sessions, attendance,
  notifications, conversations + messages, complaints, support
  sessions + messages, published reviews, payments (with earnings-ledger
  teacher share/commission), teacher subscription ($10/$20/$30 plans),
  withdrawals and masked bank accounts. Rows dedupe by backend id
  (`backendId` on models); local-only rows are kept. On failure the
  local cache stays, `lastSyncError` is set and a retry banner shows.
- **Write-through** (local first, fire-and-forget with error capture;
  queued in `pendingBackendWrites` and retried after the next pull):
  trial booking, complaint, support session/message, chat message
  (incl. attachment/location rows), attendance upsert, profile /
  teacher-profile / student-profile / contact-number update, teacher
  review + student feedback, withdrawal request, plus trial confirm,
  complaint status, support end, notifications read, class
  reschedule/cancel and absent-student invitation.
- Mapping between Supabase rows and app models is pure and unit-tested
  in `lib/data/backend_sync.dart` / `test/backend_sync_test.dart`.
- Still server-side by design (RLS allows client reads only): payment
  creation, teacher-subscription purchase, saved-card creation and bank
  account creation happen in Edge Functions after Stripe/Play/bank
  verification — the app pulls the resulting rows. A withdrawal can
  only be pushed once a verified backend bank account exists; until
  then it stays honestly queued. Chat attachment *files* are not yet
  uploaded (only the message row with the file name); Zoom join links
  for synced classes come from the Zoom Edge Function, not the
  `class_sessions` row.

Until Stripe/Zoom client keys are provided, those external services
show honest **setup required / not connected** states instead of
simulated success. See `BACKEND-INTEGRATION.md`.

## Verify

```bash
cd ~/workspace/hamna-academy/app
~/flutter/bin/flutter analyze
~/flutter/bin/flutter test
```

## Known limitation

Launcher icons: the GitHub workflow generates placeholder icons.
`~/workspace/hamna-academy/app-icon-source-512.png` is the prepared
white-logo icon source; the workflow must be updated (by the repo
owner) to decode/use it before the launcher icon changes. The in-app
splash/login logo is already the white-background academy logo.
