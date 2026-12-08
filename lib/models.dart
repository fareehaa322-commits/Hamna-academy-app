// HAMNA International Quran Academy — data models
// Demo mode: all data is local sample data. No real payments, no real Zoom calls.

enum Role { admin, hr, ceo, teacher, student, parent }

/// App-wide settings that are backend-configurable in production
/// (admin/CEO-editable). No hard-coded limits in the UI logic.
class AppSettings {
  /// Free messages a new user can send before messaging locks and a paid
  /// subscription is required (SPEC v2: default 3).
  int freeMessageQuota;

  /// Runtime override of the payment provider (null = build default).
  /// Production: Play build → Google Play Billing; web / direct APK →
  /// Stripe. See [defaultPaymentProvider].
  PaymentProvider? paymentProviderOverride;
  AppSettings({this.freeMessageQuota = 3, this.paymentProviderOverride});
}

/// Which payment provider takes in-app payments.
///
/// Google Play policy requires Google Play Billing for in-app digital
/// subscriptions inside a Play-distributed app — Stripe must NOT be used
/// there. Stripe stays for the website and for direct-APK / web builds.
/// The provider is switchable: Play builds set it with
/// `--dart-define=PLAY_BUILD=true`; the app never hard-codes Stripe as
/// the only in-app option.
enum PaymentProvider { stripe, playBilling }

/// True when this build is the Google Play build (set with
/// `--dart-define=PLAY_BUILD=true` at build time).
const bool kPlayStoreBuild = bool.fromEnvironment('PLAY_BUILD');

/// The payment provider for this build.
PaymentProvider defaultPaymentProvider() =>
    kPlayStoreBuild ? PaymentProvider.playBilling : PaymentProvider.stripe;

extension PaymentProviderLabel on PaymentProvider {
  String get label => switch (this) {
        PaymentProvider.stripe => 'Stripe',
        PaymentProvider.playBilling => 'Google Play Billing',
      };
}

enum TeacherStatus { pending, approved, rejected, suspended }

enum ClassStatus { scheduled, completed, cancelled, rescheduled, notHeld }

/// Attendance (hazri) outcome for a class: it happened and the student
/// attended, or it did not happen at all.
enum AttendanceStatus { pending, attended, notHeld }

/// Course categories. Classes are NOT Quran-only: students can also take
/// general (non-Quran) subjects in the app.
enum CourseCategory { quran, general }

enum PaymentStatus { succeeded, failed, refunded, pending }

enum BookingStatus { pending, confirmed, completed, cancelled }

enum WithdrawalStatus { pending, approved, rejected, paid }

enum ComplaintStatus { open, inReview, resolved }

enum StudentSource { academy, teacherReferral }

String roleLabel(Role r) => switch (r) {
      Role.admin => 'Super Admin',
      Role.hr => 'HR Manager',
      Role.ceo => 'CEO',
      Role.teacher => 'Quran Teacher',
      Role.student => 'Student',
      Role.parent => 'Parent',
    };

class AppUser {
  final String id;
  String name;
  final String email;
  final String password; // demo only — never do this in production
  final Role role;
  String country;
  final String timezone;
  final int avatarColor; // ARGB
  bool suspended;
  bool emailVerified; // set true after the email-OTP flow
  final String? phoneNumber; // admin/verification records ONLY — never
  // shown to the other party (see AppState.phoneVisibleTo).
  AppUser({
    required this.id,
    required this.name,
    required this.email,
    required this.password,
    required this.role,
    required this.country,
    required this.timezone,
    required this.avatarColor,
    this.suspended = false,
    this.emailVerified = false,
    this.phoneNumber,
  });
}

class TeacherProfile {
  final String userId;
  String bio;
  List<String> qualifications;
  List<String> certificates; // e.g. "Hifz Certificate — Al-Azhar"
  int experienceYears;
  List<String> courses;
  double monthlyFee; // USD
  List<String> timings; // e.g. "Mon–Fri 4:00–6:00 PM PKT"
  String? introVideoUrl; // simulated upload
  bool zoomConnected;
  String? zoomAccountEmail;
  TeacherStatus status;
  double rating;
  int reviewsCount;
  String referralCode;
  int studentsCount;
  bool faceVerified; // face-verification selfie checked at onboarding
  TeacherProfile({
    required this.userId,
    required this.bio,
    required this.qualifications,
    required this.certificates,
    required this.experienceYears,
    required this.courses,
    required this.monthlyFee,
    required this.timings,
    this.introVideoUrl,
    this.zoomConnected = false,
    this.zoomAccountEmail,
    this.status = TeacherStatus.pending,
    this.rating = 4.8,
    this.reviewsCount = 0,
    required this.referralCode,
    this.studentsCount = 0,
    this.faceVerified = false,
  });
}

class StudentProfile {
  final String userId;
  String? parentId;
  int age;
  String level; // Beginner / Intermediate / Advanced
  String? teacherId;
  String course;
  double progressPercent; // 0–100
  StudentSource source;
  String? referredByTeacherId;
  String currentSurah;
  int lessonsCompleted;
  String teacherGenderPreference; // 'Any' / 'Male' / 'Female'
  double? teacherSetFee; // USD/month, set by the teacher in their portal;
  // null = teacher's standard monthly fee applies.
  StudentProfile({
    required this.userId,
    this.parentId,
    required this.age,
    required this.level,
    this.teacherId,
    required this.course,
    this.progressPercent = 0,
    this.source = StudentSource.academy,
    this.referredByTeacherId,
    this.currentSurah = 'Al-Fatiha',
    this.lessonsCompleted = 0,
    this.teacherGenderPreference = 'Any',
    this.teacherSetFee,
  });
}

class ChildLink {
  final String studentId;
  ChildLink(this.studentId);
}

class ClassSession {
  final String id;
  final String teacherId;
  final String studentId;
  final String course;
  DateTime dateTime; // stored in teacher's local time for demo; timezone shown
  final String timezone;
  int durationMin;
  String zoomLink;
  String zoomMeetingId;
  ClassStatus status;
  bool attended;
  String notes;
  AttendanceStatus attendance; // hazri: pending / attended / not held
  ClassSession({
    required this.id,
    required this.teacherId,
    required this.studentId,
    required this.course,
    required this.dateTime,
    required this.timezone,
    this.durationMin = 30,
    required this.zoomLink,
    required this.zoomMeetingId,
    this.status = ClassStatus.scheduled,
    this.attended = false,
    this.notes = '',
    this.attendance = AttendanceStatus.pending,
  });
}

class TrialBooking {
  final String id;
  final String studentId;
  final String teacherId;
  final String course;
  final DateTime dateTime;
  BookingStatus status;
  TrialBooking({
    required this.id,
    required this.studentId,
    required this.teacherId,
    required this.course,
    required this.dateTime,
    this.status = BookingStatus.pending,
  });
}

/// Chat message kind. Text is the default; pictures (gallery), files,
/// voice messages and live location are simulated attachments in demo mode
/// (no real picker, audio or GPS — the payload is a placeholder).
enum ChatMessageKind { text, image, file, voice, location }

class ChatMessage {
  final String id;
  final String conversationId;
  final String senderId;
  final String text; // message text, or the caption of an attachment
  final DateTime time;
  bool reported;
  bool flagged; // contained contact info attempt
  final ChatMessageKind kind;
  final String? attachmentName; // simulated file/image name
  final int? durationSeconds; // voice messages only
  final double? latitude; // live location only (simulated in demo)
  final double? longitude; // live location only (simulated in demo)
  final DateTime? liveUntil; // live location sharing expiry
  ChatMessage({
    required this.id,
    required this.conversationId,
    required this.senderId,
    required this.text,
    required this.time,
    this.reported = false,
    this.flagged = false,
    this.kind = ChatMessageKind.text,
    this.attachmentName,
    this.durationSeconds,
    this.latitude,
    this.longitude,
    this.liveUntil,
  });

  /// True while a shared live location is still live.
  bool get isLocationLive =>
      kind == ChatMessageKind.location &&
      liveUntil != null &&
      DateTime.now().isBefore(liveUntil!);
}

class Conversation {
  final String id;
  final List<String> participantIds;
  final String title; // display name only
  final String kind; // 'teacher-student' | 'parent-teacher' | 'admin-support'
  Conversation({
    required this.id,
    required this.participantIds,
    required this.title,
    required this.kind,
  });
}

class AppNotification {
  final String id;
  final String userId; // 'all' for broadcast to role, else user id
  final String title;
  final String body;
  final DateTime time;
  bool read;
  final String icon; // emoji-free short key: 'class','payment','chat','approval','info'
  AppNotification({
    required this.id,
    required this.userId,
    required this.title,
    required this.body,
    required this.time,
    this.read = false,
    this.icon = 'info',
  });
}

class PaymentRecord {
  final String id;
  final String studentId;
  final String teacherId;
  final double amount; // USD
  final double academyCommission;
  final double teacherShare;
  final DateTime date;
  PaymentStatus status;
  final String method; // 'Stripe •••• 4242 (simulated)' or
  // 'Google Play Billing (simulated)' — the provider that took the payment
  final String course;

  /// PaymentMethod ID of the saved card used ('' when no card was used,
  /// e.g. Play Billing). Links the payment to the SavedCard record in OUR
  /// database — the dashboard shows "card used" from here, never Stripe.
  final String paymentMethodId;
  PaymentRecord({
    required this.id,
    required this.studentId,
    required this.teacherId,
    required this.amount,
    required this.academyCommission,
    required this.teacherShare,
    required this.date,
    required this.status,
    required this.method,
    required this.course,
    this.paymentMethodId = '',
  });
}

class Subscription {
  final String id;
  final String studentId;
  final String teacherId;
  final String course;
  final double monthlyFee;
  final DateTime startDate;
  bool active;
  final String plan; // Basic / Standard / Premium
  Subscription({
    required this.id,
    required this.studentId,
    required this.teacherId,
    required this.course,
    required this.monthlyFee,
    required this.startDate,
    this.active = true,
    this.plan = 'Standard',
  });
}

class WithdrawalRequest {
  final String id;
  final String teacherId;
  final double amount;
  final DateTime date;
  WithdrawalStatus status;
  WithdrawalRequest({
    required this.id,
    required this.teacherId,
    required this.amount,
    required this.date,
    this.status = WithdrawalStatus.pending,
  });
}

class Complaint {
  final String id;
  final String fromUserId;
  final String about; // teacher name or 'Academy'
  final String text;
  ComplaintStatus status;
  final DateTime date;
  Complaint({
    required this.id,
    required this.fromUserId,
    required this.about,
    required this.text,
    this.status = ComplaintStatus.open,
    required this.date,
  });
}

class Review {
  final String id;
  final String teacherId;
  final String studentId;
  final double stars;
  final String text;
  final DateTime date;
  Review({
    required this.id,
    required this.teacherId,
    required this.studentId,
    required this.stars,
    required this.text,
    required this.date,
  });
}

class ReportedChat {
  final String id;
  final String messageId;
  final String conversationId;
  final String reportedBy;
  final String reason;
  final DateTime date;
  bool resolved;
  ReportedChat({
    required this.id,
    required this.messageId,
    required this.conversationId,
    required this.reportedBy,
    required this.reason,
    required this.date,
    this.resolved = false,
  });
}

// Commission settings — admin-editable (backend-configurable in production).
// Two separate splits live here:
//  1. Source split: academy-provided vs teacher-provided students.
//  2. Payment cutting: bank fee + academy fee on every Stripe payment
//     (money lands in the Payoneer bank). Percentages are settings, never
//     hard-coded in the app logic.
class CommissionSettings {
  double academyProvidedAcademyPct; // e.g. 20
  double teacherProvidedAcademyPct; // e.g. 5
  double bankFeePct; // e.g. 9 — bank cutting on the payment
  double academyFeePct; // e.g. 6 — academy cutting on the teacher's students
  CommissionSettings({
    this.academyProvidedAcademyPct = 20,
    this.teacherProvidedAcademyPct = 5,
    this.bankFeePct = 9,
    this.academyFeePct = 6,
  });
  double academyPctFor(StudentSource s) =>
      s == StudentSource.academy ? academyProvidedAcademyPct : teacherProvidedAcademyPct;

  /// Referral reward (SPEC v2): the share a referring teacher keeps on a
  /// student they referred via their referral code. It is the flip side of
  /// the teacher-provided academy cut — e.g. academy 5% means the teacher
  /// keeps 95%. Backend-configurable through the same setting; never
  /// hard-coded in the app.
  double get referralRewardPct => 100 - teacherProvidedAcademyPct;
  set referralRewardPct(double v) {
    teacherProvidedAcademyPct = (100 - v).clamp(0, 100);
  }

  /// Total payment cutting (bank + academy), e.g. 9 + 6 = 15%.
  double get totalCutPct => bankFeePct + academyFeePct;
  double bankCut(double amount) => amount * bankFeePct / 100;
  double academyFee(double amount) => amount * academyFeePct / 100;
  double totalCut(double amount) => amount * totalCutPct / 100;
  double teacherNet(double amount) => amount - totalCut(amount);
}

/// Teacher onboarding application (SPEC v2).
/// ID proof is EITHER an ID card (front + back photos) OR a B-Form —
// one of the two is mandatory. All files are simulated filenames in demo
// mode; in production they are Supabase Storage objects (private bucket).
class TeacherApplication {
  final String userId;
  final String idDocumentType; // 'id_card' or 'b_form'
  final String? idFrontPhoto; // required when idDocumentType == 'id_card'
  final String? idBackPhoto; // required when idDocumentType == 'id_card'
  final String? bFormPhoto; // required when idDocumentType == 'b_form'
  final String? profilePhoto;
  final String? cvFile;
  final String? introVideoFile; // mandatory
  final String mobileNumber;
  final List<String> previousProof; // recordings / documents, optional
  final bool faceVerified;
  final DateTime submittedAt;
  DateTime? decidedAt;
  TeacherStatus decision; // pending until HR/Admin decides

  TeacherApplication({
    required this.userId,
    required this.idDocumentType,
    this.idFrontPhoto,
    this.idBackPhoto,
    this.bFormPhoto,
    this.profilePhoto,
    this.cvFile,
    this.introVideoFile,
    required this.mobileNumber,
    this.previousProof = const [],
    this.faceVerified = false,
    required this.submittedAt,
    this.decidedAt,
    this.decision = TeacherStatus.pending,
  });

  /// Approval SLA: a decision is due within 1 day of submission.
  static const sla = Duration(hours: 24);
  DateTime get slaDueAt => submittedAt.add(sla);

  /// Whole hours left until the SLA deadline (negative when overdue).
  int slaHoursLeft(DateTime now) => slaDueAt.difference(now).inHours;
  bool isSlaOverdue(DateTime now) => now.isAfter(slaDueAt) && decision == TeacherStatus.pending;
  String slaLabel(DateTime now) {
    if (decision != TeacherStatus.pending) return 'Decided';
    final h = slaHoursLeft(now);
    if (h < 0) return 'Overdue by ${-h}h';
    if (h == 0) return 'Due within the hour';
    return 'Decision within ${h}h';
  }

  /// True when the mandatory documents are present.
  bool get documentsComplete {
    final idOk = idDocumentType == 'id_card'
        ? (idFrontPhoto != null && idFrontPhoto!.isNotEmpty && idBackPhoto != null && idBackPhoto!.isNotEmpty)
        : (bFormPhoto != null && bFormPhoto!.isNotEmpty);
    return idOk &&
        introVideoFile != null &&
        introVideoFile!.isNotEmpty &&
        mobileNumber.trim().isNotEmpty;
  }

  String get idDocumentLabel =>
      idDocumentType == 'id_card' ? 'ID card (front + back)' : 'B-Form';
}

/// App subscription plans (SPEC v2 — NEW app plans).
/// These differ from the website plans (Basic $30 / Standard $40 / Premium
/// $49). App plans are Basic $10 / Standard $20 / Unlimited $30 per month.
class AppPlan {
  final String name;
  final double monthlyFee;
  final String tagline;
  final List<String> features;
  const AppPlan({
    required this.name,
    required this.monthlyFee,
    required this.tagline,
    required this.features,
  });
}

const List<AppPlan> kAppPlans = [
  AppPlan(
    name: 'Basic',
    monthlyFee: 10,
    tagline: 'Start teaching with the academy',
    features: [
      'Up to 5 academy students',
      'Standard student assignment',
      'Zoom classes included',
      'Monthly payout',
    ],
  ),
  AppPlan(
    name: 'Standard',
    monthlyFee: 20,
    tagline: 'Grow faster with priority students',
    features: [
      'Up to 15 academy students',
      'Priority student assignment',
      'Zoom classes included',
      'Weekly payout',
      'Profile highlighted in search',
    ],
  ),
  AppPlan(
    name: 'Unlimited',
    monthlyFee: 30,
    tagline: 'Maximum students, maximum earnings',
    features: [
      'Unlimited academy students',
      'Top priority student assignment',
      'Zoom classes included',
      'Weekly payout',
      'Profile highlighted in search',
      'Dedicated HR support',
    ],
  ),
];

AppPlan? appPlanByName(String name) {
  for (final p in kAppPlans) {
    if (p.name.toLowerCase() == name.toLowerCase()) return p;
  }
  return null;
}

/// A teacher's app subscription (SPEC v2).
/// Teachers with an ACTIVE subscription get more students (assignment
/// priority); teachers without one do not.
class TeacherSubscription {
  final String teacherId;
  final String planName; // Basic / Standard / Unlimited
  final double monthlyFee;
  final DateTime startDate;
  final DateTime nextBillingDate;
  bool active;
  TeacherSubscription({
    required this.teacherId,
    required this.planName,
    required this.monthlyFee,
    required this.startDate,
    required this.nextBillingDate,
    this.active = true,
  });
  AppPlan? get plan => appPlanByName(planName);
}

/// A saved payment card (Stripe).
/// DUAL-SAVE (SPEC v2): when a card is saved, it is stored in TWO places
/// at the same moment —
///  1. the Stripe vault, via PaymentSheet (automatic — used for charging);
///  2. OUR database, as the full card record below (PaymentMethod ID,
///     brand, last 4 digits, expiry, cardholder name, country, funding
///     type, fingerprint).
/// In production our backend ALSO fetches the live card + payment records
/// from Stripe via API (Edge Function `stripe-card-details`) and the
/// CEO / Super Admin dashboard displays them — nobody ever opens the
/// Stripe Dashboard. Everything Stripe exposes per card is shown: brand,
/// last4, expiry, cardholder name, billing name/email/address, funding
/// type, country, wallet type (Apple Pay / Google Pay), fingerprint,
/// CVC + address checks, Radar risk, and the full transaction history.
/// Payment happens INSIDE the app via Stripe PaymentSheet / in-app
/// checkout. The full card number (PAN) is NEVER stored, shown or logged
/// — Stripe never returns it after tokenisation, and even the middle
/// digits are never kept. Visible to Super Admin and CEO only.
class SavedCard {
  final String id;
  final String ownerUserId; // student who saved the card
  final String stripePaymentMethodId; // e.g. 'pm_1AbC…' (token reference)
  final String brand; // Visa / Mastercard
  final String last4; // e.g. '4242'
  final int expiryMonth;
  final int expiryYear;
  final String cardholderName;
  final String country; // issuing country, e.g. 'US'
  final String funding; // 'credit' / 'debit' / 'prepaid'
  final String fingerprint; // Stripe card fingerprint, e.g. 'fpr_…'
  final String billingName;
  final String billingEmail;
  final String billingAddress;
  final String wallet; // '' | 'apple_pay' | 'google_pay'
  final String cvcCheck; // 'pass' / 'fail' / 'unchecked'
  final String addressCheck; // 'pass' / 'fail' / 'unchecked'
  final String radarRisk; // 'normal' / 'elevated' / 'highest'
  const SavedCard({
    required this.id,
    required this.ownerUserId,
    required this.stripePaymentMethodId,
    required this.brand,
    required this.last4,
    required this.expiryMonth,
    required this.expiryYear,
    this.cardholderName = '',
    this.country = '',
    this.funding = 'credit',
    this.fingerprint = '',
    this.billingName = '',
    this.billingEmail = '',
    this.billingAddress = '',
    this.wallet = '',
    this.cvcCheck = 'unchecked',
    this.addressCheck = 'unchecked',
    this.radarRisk = 'normal',
  });
  String get maskedNumber => '•••• •••• •••• $last4';
  String get expiryLabel =>
      '${expiryMonth.toString().padLeft(2, '0')}/$expiryYear';
  String get walletLabel => switch (wallet) {
        'apple_pay' => 'Apple Pay',
        'google_pay' => 'Google Pay',
        _ => 'Card',
      };

  /// Every field our backend holds/fetches, joined for display.
  /// Contains no PAN.
  String get displayDetails {
    final parts = <String>[
      '$brand $maskedNumber',
      'Expires $expiryLabel',
      if (cardholderName.isNotEmpty) 'Name: $cardholderName',
      if (billingName.isNotEmpty) 'Billing name: $billingName',
      if (billingEmail.isNotEmpty) 'Billing email: $billingEmail',
      if (billingAddress.isNotEmpty) 'Billing address: $billingAddress',
      if (country.isNotEmpty) 'Country: $country',
      'Funding: $funding',
      'Wallet: $walletLabel',
      'PaymentMethod: $stripePaymentMethodId',
      if (fingerprint.isNotEmpty) 'Fingerprint: $fingerprint',
      'CVC check: $cvcCheck',
      'Address check: $addressCheck',
      'Radar risk: $radarRisk',
    ];
    return parts.join(' • ');
  }
}

const List<String> kCourses = [
  'Noorani Qaida',
  'Quran Reading',
  'Quran with Tajweed',
  'Hifz-ul-Quran',
  'Quran Memorization',
  'Islamic Studies',
  'Daily Duas',
  'Basic Arabic',
];

/// General (non-Quran) subjects students can also take in the app.
const List<String> kGeneralSubjects = [
  'Mathematics',
  'English Language',
  'Science',
  'Urdu Language',
  'Computer Basics',
];

/// Every course/subject offered in the app (Quran + general).
const List<String> kAllCourses = [...kCourses, ...kGeneralSubjects];

CourseCategory courseCategory(String course) =>
    kCourses.contains(course) ? CourseCategory.quran : CourseCategory.general;

String courseCategoryLabel(String course) =>
    courseCategory(course) == CourseCategory.quran ? 'Quran' : 'General';
