// HAMNA International Quran Academy — data models
// Production models. Backend: Supabase; external services show
// setup-required states until credentials are configured.
import 'teacher_documents.dart';

/// Mobile-app roles (FINAL master spec): ONLY Teacher and Student can
/// sign in to the mobile app. CEO/Admin/HR/Super Admin use the website
/// portals and have no mobile login or screens.
enum Role { teacher, student }

/// App-wide settings that are backend-configurable in production
/// (management-editable from the web portals). No hard-coded limits.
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

enum WithdrawalStatus { processing, completed, rejected }

enum VerificationStatus { notSubmitted, queued, pending, verified, rejected }

enum ComplaintPriority { low, medium, high, urgent }

enum SupportSessionStatus { waiting, connected, ended }

enum ComplaintStatus {
  newTicket,
  assigned,
  inProgress,
  pending,
  escalated,
  resolved,
  reopened,
  closed,
}

enum StudentSource { academy, teacherReferral, studentReferral }

/// Who a referral code belongs to. [localUserId] is set only when that
/// person is already known on this device; a backend-only student
/// referrer stays anonymous here (the backend records the attribution).
class ReferralResolution {
  final Role role;
  final String code;
  final String? localUserId;
  const ReferralResolution(this.role, this.code, {this.localUserId});
}

String roleLabel(Role r) => switch (r) {
  Role.teacher => 'Teacher',
  Role.student => 'Student',
};

String complaintStatusLabel(ComplaintStatus s) => switch (s) {
  ComplaintStatus.newTicket => 'New',
  ComplaintStatus.assigned => 'Assigned',
  ComplaintStatus.inProgress => 'In Progress',
  ComplaintStatus.pending => 'Pending',
  ComplaintStatus.escalated => 'Escalated',
  ComplaintStatus.resolved => 'Resolved',
  ComplaintStatus.reopened => 'Reopened',
  ComplaintStatus.closed => 'Closed',
};

String verificationStatusLabel(VerificationStatus s) => switch (s) {
  VerificationStatus.notSubmitted => 'Not submitted',
  VerificationStatus.queued => 'Queued — not uploaded yet',
  VerificationStatus.pending => 'Pending verification',
  VerificationStatus.verified => 'Verified',
  VerificationStatus.rejected => 'Rejected',
};

/// Masks a bank account number / IBAN for normal views: only last 4 shown.
String maskAccountNumber(String value) {
  final clean = value.replaceAll(RegExp(r'\s+'), '');
  if (clean.length <= 4) return '••••';
  return '•••• •••• ${clean.substring(clean.length - 4)}';
}

class AppUser {
  final String id;
  String name;
  final String email;
  String password; // salted hash locally; Supabase Auth in production
  // Mutable only so a backend login can correct a stale cached role
  // (profiles.role is authoritative; see AppState login).
  Role role;
  String country;
  String timezone;
  final int avatarColor; // ARGB
  bool suspended;
  // Backend profiles.account_status, retained exactly when known
  // (for example 'active' or 'pending_verification'). Empty means the
  // backend value has not been loaded on this phone yet; teacher
  // activation never guesses that an unknown value is active.
  String accountStatus;
  bool emailVerified; // set true after the email-OTP flow
  bool mfaEnrolled; // authenticator (TOTP) enabled on Supabase Auth;
  // when true, login must complete the authenticator step — it is
  // never bypassed, even if the backend is unreachable.
  String? phoneNumber; // REQUIRED contact number (country code + number);
  // verification records ONLY — never shown
  // to the other party in the app (see AppState.phoneVisibleTo).
  String gender; // 'Male' / 'Female' / 'Any'
  String? profilePhoto; // picked file name/URI; separate from identity docs
  String preferredLanguage;
  String? backendId; // Supabase Auth user id (profiles.id), once synced
  String? publicId; // safe academy ID shown in chat (never email/phone)
  DateTime? lastSeenAt;
  bool backendSyncPending; // local account exists, backend signup/details
  // not yet confirmed — retried on next login; never claimed as synced.
  bool emailConfirmationPending; // backend account created, awaiting
  // email confirmation before a session/details sync can complete.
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
    this.accountStatus = '',
    this.emailVerified = false,
    this.mfaEnrolled = false,
    this.phoneNumber,
    this.gender = 'Any',
    this.profilePhoto,
    this.preferredLanguage = 'English',
    this.backendId,
    this.publicId,
    this.lastSeenAt,
    this.backendSyncPending = false,
    this.emailConfirmationPending = false,
  });
}

/// One teacher duty-hours slot (per weekday). Backend:
/// public.teacher_availability (weekday 0=Sunday … 6=Saturday,
/// start_time/end_time, timezone). Shown on the teacher profile.
class TeacherDutySlot {
  final int weekday; // 0=Sunday … 6=Saturday (backend convention)
  final int startMinutes; // minutes from midnight, teacher timezone
  final int endMinutes;
  final String timezone;
  const TeacherDutySlot({
    required this.weekday,
    required this.startMinutes,
    required this.endMinutes,
    this.timezone = 'UTC',
  });

  bool get isValid => weekday >= 0 && weekday <= 6 && endMinutes > startMinutes;

  String get dayLabel => kWeekdayLabels[weekday.clamp(0, 6)];

  String get label => '$dayLabel ${_clock(startMinutes)}–${_clock(endMinutes)}';

  static String _clock(int minutes) {
    final h24 = (minutes ~/ 60) % 24;
    final m = minutes % 60;
    final h = h24 % 12 == 0 ? 12 : h24 % 12;
    final ap = h24 >= 12 ? 'PM' : 'AM';
    return '$h:${m.toString().padLeft(2, '0')} $ap';
  }

  Map<String, Object?> toJson() => {
    'weekday': weekday,
    'startMinutes': startMinutes,
    'endMinutes': endMinutes,
    'timezone': timezone,
  };

  factory TeacherDutySlot.fromJson(Map<String, dynamic> j) => TeacherDutySlot(
    weekday: (j['weekday'] as num?)?.toInt() ?? 1,
    startMinutes: (j['startMinutes'] as num?)?.toInt() ?? 960,
    endMinutes: (j['endMinutes'] as num?)?.toInt() ?? 1080,
    timezone: '${j['timezone'] ?? 'UTC'}',
  );
}

const List<String> kWeekdayLabels = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/// Duty slots → human timing labels for profile/browse display.
List<String> dutyTimingLabels(List<TeacherDutySlot> slots) {
  final sorted = [...slots.where((s) => s.isValid)]
    ..sort(
      (a, b) => a.weekday != b.weekday
          ? a.weekday.compareTo(b.weekday)
          : a.startMinutes.compareTo(b.startMinutes),
    );
  return sorted.map((s) => s.label).toList();
}

class TeacherProfile {
  final String userId;
  // Backend teacher_profiles.headline (public view carries it); empty
  // when the teacher never set one. Searchable, never invented.
  String headline;
  String bio;
  List<String> qualifications;
  List<String> certificates; // e.g. "Hifz Certificate — Al-Azhar"
  int experienceYears;
  String previousExperience; // where/what they taught before
  List<String> courses;
  double monthlyFee; // USD
  List<String> timings; // e.g. "Mon–Fri 4:00–6:00 PM PKT"
  String? introVideoUrl;
  bool zoomConnected;
  String? zoomAccountEmail;
  TeacherStatus status;
  // Backend teacher_profiles.is_live. This is public-profile
  // visibility only: it is NOT part of teacher account activation and
  // never blocks an approved, active teacher's requests or chat.
  bool isLive;
  double rating;
  int reviewsCount;
  String referralCode;
  int studentsCount;
  bool faceVerified; // face-verification selfie checked at onboarding
  bool hasBlueTick; // admin-approved blue tick only (backend)
  List<String> languages; // languages the teacher can teach in
  List<String> skills;
  String? profilePhoto; // separate feature from identity documents
  String? identityDocumentType; // 'id_card' or 'b_form'
  String? identityFrontPhoto;
  String? identityBackPhoto;
  String? identityBFormPhoto;
  VerificationStatus identityVerificationStatus;
  // Face verification (liveness steps on-device, photo reviewed by
  // admin/HR — never auto-approved in the app).
  VerificationStatus faceVerificationStatus;
  String? faceVerificationPhotoPath; // private storage path
  // Per-document submission + review records (My Documents screen):
  // ID card/B-Form, profile photo, CV, intro video, face verification…
  List<TeacherDocumentRecord> documents;
  // Duty hours per weekday (My Duty Hours); saved to
  // teacher_availability and shown on the profile via [timings].
  List<TeacherDutySlot> dutySlots;
  TeacherProfile({
    required this.userId,
    this.headline = '',
    required this.bio,
    required this.qualifications,
    required this.certificates,
    required this.experienceYears,
    this.previousExperience = '',
    required this.courses,
    required this.monthlyFee,
    required this.timings,
    this.introVideoUrl,
    this.zoomConnected = false,
    this.zoomAccountEmail,
    this.status = TeacherStatus.pending,
    this.isLive = false,
    this.rating = 4.8,
    this.reviewsCount = 0,
    required this.referralCode,
    this.studentsCount = 0,
    this.faceVerified = false,
    this.hasBlueTick = false,
    this.languages = const ['English', 'Urdu'],
    this.skills = const [],
    this.profilePhoto,
    this.identityDocumentType,
    this.identityFrontPhoto,
    this.identityBackPhoto,
    this.identityBFormPhoto,
    this.identityVerificationStatus = VerificationStatus.notSubmitted,
    this.faceVerificationStatus = VerificationStatus.notSubmitted,
    this.faceVerificationPhotoPath,
    List<TeacherDocumentRecord>? documents,
    List<TeacherDutySlot>? dutySlots,
  }) : documents = documents ?? [],
       dutySlots = dutySlots ?? [];

  String get verificationStatusLabel =>
      identityVerificationStatus == VerificationStatus.verified
      ? 'Identity verified'
      : 'Identity ${identityVerificationStatus.name}';

  String get faceVerificationStatusLabel => switch (faceVerificationStatus) {
    VerificationStatus.notSubmitted => 'Face verification not started',
    VerificationStatus.queued => 'Face verification queued for upload',
    VerificationStatus.pending => 'Face verification pending review',
    VerificationStatus.verified => 'Face verified',
    VerificationStatus.rejected => 'Face verification rejected',
  };
}

class StudentProfile {
  final String userId;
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
  double? teacherSetFee; // USD/month confirmed by the teacher for
  // THIS student (backend assignment); null = no fee set yet. There
  // is no standard/plan fallback, and no student page ever shows it
  // -- only the teacher sees the amount they set.
  String? assignmentBackendId; // teacher_student_assignments row id;
  // the ONLY thing the student app sends to Stripe (server amount)
  int? feeClassesPerWeek; // classes/week the teacher recorded
  String preferredLanguage;
  String preferredTiming;
  double monthlyBudget; // USD
  String? profilePhoto;
  String referralCode; // the student's OWN code (every student gets one)
  String? referredByStudentId; // local id, when known on this device
  String? pendingReferralCode; // student code entered at signup, until
  // the backend has recorded the attribution (no bonus is credited
  // locally; any bonus is an unset backend setting).
  // What the student asked to study at signup (one or many). Kept
  // separate from [course]: that single value is the assigned/fee
  // course and assignment sync overwrites it, so it must never be
  // the only record of the student's choices.
  List<String> wantedCourses;
  String? studyCategory; // 'islamic' / 'school' / 'both'; null = legacy
  StudentProfile({
    required this.userId,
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
    this.assignmentBackendId,
    this.feeClassesPerWeek,
    this.preferredLanguage = 'English',
    this.preferredTiming = 'Evening',
    this.monthlyBudget = 40,
    this.profilePhoto,
    this.referralCode = '',
    this.referredByStudentId,
    this.pendingReferralCode,
    List<String>? wantedCourses,
    this.studyCategory,
  }) : wantedCourses = wantedCourses ?? [];

  /// A real backend assignment with a teacher-set fee exists, so
  /// the student may pay. A local-only number is never enough.
  bool get hasTeacherSetFee =>
      assignmentBackendId != null &&
      assignmentBackendId!.isNotEmpty &&
      (teacherSetFee ?? 0) > 0;

  /// Chosen courses/subjects, falling back to the legacy single course.
  List<String> get displayWantedCourses => wantedCourses.isNotEmpty
      ? wantedCourses
      : (course.trim().isEmpty ? const [] : [course]);
}

class ClassSession {
  final String id;
  final String teacherId;
  final String studentId;
  final String course;
  DateTime dateTime;
  String timezone;
  int durationMin;
  String zoomLink;
  String zoomMeetingId;
  ClassStatus status;
  bool attended;
  String notes;
  AttendanceStatus attendance; // hazri: pending / attended / not held
  DateTime? startedAt;
  DateTime? endedAt;
  int? actualDurationMin;
  String? backendId; // Supabase row id once synced (dedupe key)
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
    this.startedAt,
    this.endedAt,
    this.actualDurationMin,
    this.backendId,
  });
}

class TrialBooking {
  final String id;
  final String studentId;
  final String teacherId;
  final String course;
  final DateTime dateTime;
  BookingStatus status;
  String confirmationCode; // replaced by backend-derived code once synced
  String? backendId; // Supabase row id once synced (dedupe key)
  TrialBooking({
    required this.id,
    required this.studentId,
    required this.teacherId,
    required this.course,
    required this.dateTime,
    this.status = BookingStatus.pending,
    this.confirmationCode = '',
    this.backendId,
  });
}

/// Chat message kind: text, pictures, files, voice, live location.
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
  final String? attachmentName;
  final String? attachmentPath; // private storage path
  final int? durationSeconds; // voice messages only
  final double? latitude;
  final double? longitude;
  final DateTime? liveUntil; // live location sharing expiry
  String? backendId; // Supabase row id once synced (dedupe key)
  DateTime? deliveredAt;
  DateTime? readAt;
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
    this.attachmentPath,
    this.durationSeconds,
    this.latitude,
    this.longitude,
    this.liveUntil,
    this.backendId,
    this.deliveredAt,
    this.readAt,
  });

  bool get isRead => readAt != null;
  bool get isDelivered => deliveredAt != null || readAt != null;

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
  final String kind; // 'teacher-student'
  String? backendId; // Supabase row id once synced (dedupe key)
  String status; // open / closed / restricted / suspended
  int messageLimit;
  int pointsCharged;
  DateTime? lastStudentReplyAt;
  DateTime? closedAt;
  Conversation({
    required this.id,
    required this.participantIds,
    required this.title,
    required this.kind,
    this.backendId,
    this.status = 'open',
    this.messageLimit = 6,
    this.pointsCharged = 0,
    this.lastStudentReplyAt,
    this.closedAt,
  });
  bool get isOpen => status == 'open';
}

/// Safe chat counterpart profile from get_my_chat_counterparts RPC.
/// Contains no email address or phone number.
class ChatCounterpartProfile {
  final String conversationId;
  final String userId;
  final String publicId;
  final String name;
  final Role role;
  final String country;
  final String timezone;
  final String preferredLanguage;
  final String? profilePhoto;
  final DateTime? lastSeenAt;
  final bool isOnline;
  final String? localTime;
  final String course;
  final int? age;
  final String preferredTiming;
  final String headline;
  final String bio;
  final double experienceYears;
  final List<String> teachingLanguages;
  const ChatCounterpartProfile({
    required this.conversationId,
    required this.userId,
    required this.publicId,
    required this.name,
    required this.role,
    this.country = '',
    this.timezone = '',
    this.preferredLanguage = '',
    this.profilePhoto,
    this.lastSeenAt,
    this.isOnline = false,
    this.localTime,
    this.course = '',
    this.age,
    this.preferredTiming = '',
    this.headline = '',
    this.bio = '',
    this.experienceYears = 0,
    this.teachingLanguages = const [],
  });
}

class PointsPackage {
  final String id;
  final String slug;
  final String name;
  final int amountCents;
  final String currency;
  final int points;
  final bool isActive;
  const PointsPackage({
    required this.id,
    required this.slug,
    required this.name,
    required this.amountCents,
    this.currency = 'USD',
    required this.points,
    this.isActive = true,
  });
  double get amount => amountCents / 100;
}

class PointsTransaction {
  final String id;
  final String type;
  final int pointsDelta;
  final int balanceAfter;
  final String? reason;
  final String? paymentId;
  final DateTime date;
  const PointsTransaction({
    required this.id,
    required this.type,
    required this.pointsDelta,
    required this.balanceAfter,
    this.reason,
    this.paymentId,
    required this.date,
  });
}

const List<String> kSupportTicketCategories = [
  'Payment Issue',
  'Stripe Transaction Issue',
  'Points Wallet Issue',
  'Teacher Account Issue',
  'Student Admission Issue',
  'Chat Issue',
  'Technical Error',
  'Attendance Issue',
  'Notification Issue',
  'Refund Request',
  'Account Verification',
  'Other Complaints',
];
const List<String> kSupportDepartments = [
  'Support',
  'Finance',
  'Admissions',
  'Teaching',
  'Technical',
  'HR',
  'Admin',
];

class SupportTicket {
  final String id;
  final String ticketNumber;
  final String department;
  final String category;
  final String subject;
  final String description;
  final String priority;
  String status;
  final String? assignedTo;
  final String? resolutionNotes;
  final DateTime date;
  final List<String> history;
  SupportTicket({
    required this.id,
    required this.ticketNumber,
    required this.department,
    required this.category,
    required this.subject,
    required this.description,
    this.priority = 'normal',
    this.status = 'open',
    this.assignedTo,
    this.resolutionNotes,
    required this.date,
    List<String>? history,
  }) : history = history ?? [];
  String get statusLabel => status.replaceAll('_', ' ');
}

class AppNotification {
  final String id;
  final String userId; // 'all' for broadcast to role, else user id
  final String title;
  final String body;
  final DateTime time;
  bool read;
  final String
  icon; // emoji-free short key: 'class','payment','chat','approval','info'
  String? backendId; // Supabase row id once synced (dedupe key)
  AppNotification({
    required this.id,
    required this.userId,
    required this.title,
    required this.body,
    required this.time,
    this.read = false,
    this.icon = 'info',
    this.backendId,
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
  final String method; // provider that took the payment
  final String course;

  /// PaymentMethod ID of the saved card used ('' when no card was used,
  /// e.g. Play Billing). Links the payment to the SavedCard record in OUR
  /// database — the dashboard shows "card used" from here, never Stripe.
  final String paymentMethodId;
  final String receiptNumber;
  final DateTime? dueDate; // for pending payments / reminders
  String? backendId; // Supabase row id once synced (dedupe key)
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
    this.receiptNumber = '',
    this.dueDate,
    this.backendId,
  });
}

/// A student's fee agreement with a teacher after paying the decided fee.
/// Students have NO subscription — this records the paid fee plan only.
class StudentEnrollment {
  final String id;
  final String studentId;
  final String teacherId;
  final String course;
  final double feeAmount; // USD/month actually paid/decided
  final DateTime startDate;
  bool active;
  final String planName; // legacy only; fees are teacher-set now
  StudentEnrollment({
    required this.id,
    required this.studentId,
    required this.teacherId,
    required this.course,
    required this.feeAmount,
    required this.startDate,
    this.active = true,
    this.planName = '',
  });
}

class WithdrawalRequest {
  final String id;
  final String teacherId;
  final double amount;
  final DateTime date;
  WithdrawalStatus status;
  final String bankAccountId;
  final String destinationMasked; // masked bank account, never full number
  final String transactionReference;
  String? backendId; // Supabase row id once synced (dedupe key)
  WithdrawalRequest({
    required this.id,
    required this.teacherId,
    required this.amount,
    required this.date,
    this.status = WithdrawalStatus.processing,
    this.bankAccountId = '',
    this.destinationMasked = '',
    this.transactionReference = '',
    this.backendId,
  });
  String get statusLabel => switch (status) {
    WithdrawalStatus.processing => 'Processing',
    WithdrawalStatus.completed => 'Completed',
    WithdrawalStatus.rejected => 'Rejected',
  };
}

/// Teacher bank account for withdrawals (FINAL spec section 10).
/// Bank accounts only. In production the full number is encrypted
/// server-side; the app only ever displays it masked.
class BankAccount {
  final String id;
  final String teacherId;
  String bankName;
  String accountHolderName;
  String accountNumber; // IBAN or account number; display masked only
  String bankCountry;
  String swiftBic;
  VerificationStatus verificationStatus;
  String? backendId; // Supabase row id once synced (dedupe key)
  BankAccount({
    required this.id,
    required this.teacherId,
    required this.bankName,
    required this.accountHolderName,
    required this.accountNumber,
    required this.bankCountry,
    this.swiftBic = '',
    this.verificationStatus = VerificationStatus.pending,
    this.backendId,
  });
  String get maskedAccountNumber => maskAccountNumber(accountNumber);
}

class Complaint {
  final String id;
  String
  ticketNumber; // unique, e.g. HAMNA-CMP-1001; backend ticket once synced
  final String fromUserId;
  final String category;
  final String subject;
  final String description;
  final String? attachmentName;
  final String? relatedUserId; // related teacher or student
  final ComplaintPriority priority;
  ComplaintStatus status;
  final DateTime date;
  final List<String> history;
  String? backendId; // Supabase row id once synced (dedupe key)
  Complaint({
    required this.id,
    this.ticketNumber = '',
    required this.fromUserId,
    this.category = 'General',
    this.subject = '',
    this.description = '',
    this.attachmentName,
    this.relatedUserId,
    this.priority = ComplaintPriority.medium,
    this.status = ComplaintStatus.newTicket,
    required this.date,
    List<String>? history,
    this.backendId,
  }) : history = history ?? ['Ticket created'];
  String get about => subject.isEmpty ? category : subject;
  String get text => description;
}

/// Live support (FINAL spec Part 11) — separate from complaints.
/// Agent replies come from the backend/web portals when connected.
class SupportMessage {
  final String id;
  final String sender; // 'user' or 'agent'
  final String text;
  final DateTime time;
  final String? attachmentName;
  String? backendId; // Supabase row id once synced (dedupe key)
  SupportMessage({
    required this.id,
    required this.sender,
    required this.text,
    required this.time,
    this.attachmentName,
    this.backendId,
  });
}

class SupportSession {
  final String id;
  final String userId;
  SupportSessionStatus status;
  final DateTime startedAt;
  DateTime? endedAt;
  int? rating; // 1-5, set after ending
  final List<SupportMessage> messages;
  String? backendId; // Supabase row id once synced (dedupe key)
  SupportSession({
    required this.id,
    required this.userId,
    this.status = SupportSessionStatus.waiting,
    required this.startedAt,
    this.endedAt,
    this.rating,
    List<SupportMessage>? messages,
    this.backendId,
  }) : messages = messages ?? [];
}

/// Absent-student class invitation (FINAL spec section 18): an in-app
/// invitation to a quick class meeting — NOT a phone call.
class ClassInvitation {
  final String id;
  final String classId;
  final String teacherId;
  final String studentId;
  final DateTime sentAt;
  final String meetingId;
  String outcome; // 'sent' / 'joined' / 'missed'
  ClassInvitation({
    required this.id,
    required this.classId,
    required this.teacherId,
    required this.studentId,
    required this.sentAt,
    required this.meetingId,
    this.outcome = 'sent',
  });
}

class Review {
  final String id;
  final String teacherId;
  final String studentId;
  final double stars;
  final String text;
  final DateTime date;
  String? backendId; // Supabase row id once synced (dedupe key)
  Review({
    required this.id,
    required this.teacherId,
    required this.studentId,
    required this.stars,
    required this.text,
    required this.date,
    this.backendId,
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
  double academyPctFor(StudentSource s) => s == StudentSource.teacherReferral
      ? teacherProvidedAcademyPct
      : academyProvidedAcademyPct;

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
// one of the two is mandatory. Files are Supabase Storage objects
// (private bucket) when the backend is connected.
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

  /// Approval SLA: a decision is due within 24 hours of submission.
  static const sla = Duration(hours: 24);
  DateTime get slaDueAt => submittedAt.add(sla);

  /// Whole hours left until the SLA deadline (negative when overdue).
  int slaHoursLeft(DateTime now) => slaDueAt.difference(now).inHours;
  bool isSlaOverdue(DateTime now) =>
      now.isAfter(slaDueAt) && decision == TeacherStatus.pending;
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
        ? (idFrontPhoto != null &&
              idFrontPhoto!.isNotEmpty &&
              idBackPhoto != null &&
              idBackPhoto!.isNotEmpty)
        : (bFormPhoto != null && bFormPhoto!.isNotEmpty);
    return idOk &&
        introVideoFile != null &&
        introVideoFile!.isNotEmpty &&
        mobileNumber.trim().isNotEmpty;
  }

  String get idDocumentLabel =>
      idDocumentType == 'id_card' ? 'ID card (front + back)' : 'B-Form';
}

/// Teacher subscription plans (spec 2026-12-10): Starter $4.99 (5
/// features), Pro $9.99 (10), Premium $19.99 (15). Each higher plan
/// includes all lower-plan features. Blue Tick is Pro/Premium only and
/// only after Admin verification and approval. Prices/features are
/// admin-changeable on the backend; these are the shipped defaults.
class AppPlan {
  final String slug;
  final String name;
  final double monthlyFee;
  final String tagline;
  final List<String> features;
  final int monthlyChatPoints;
  final int monthlyStudentRequests;
  final bool blueTickEligible;
  const AppPlan({
    required this.slug,
    required this.name,
    required this.monthlyFee,
    required this.tagline,
    required this.features,
    required this.monthlyChatPoints,
    required this.monthlyStudentRequests,
    required this.blueTickEligible,
  });
  int get dailyStudentRequestLimit => monthlyStudentRequests;
}

const int kFreeDailyStudentRequestLimit = 0;

const _starterFeatures = [
  'Professional Teacher Profile',
  'Basic Teacher Dashboard',
  '100 Free Chat Points',
  '5 Free Student Requests per Month',
  'Student Profile Access',
];
const _proFeatures = [
  ..._starterFeatures,
  'Blue Tick Eligibility (after Admin verification and approval)',
  '500 Free Chat Points',
  '25 Free Student Requests per Month',
  'Priority Profile Visibility',
  'Advanced Teaching Analytics',
];

const List<AppPlan> kAppPlans = [
  AppPlan(
    slug: 'starter',
    name: 'Starter',
    monthlyFee: 4.99,
    tagline: '5 features. Blue Tick: not included.',
    monthlyChatPoints: 100,
    monthlyStudentRequests: 5,
    blueTickEligible: false,
    features: _starterFeatures,
  ),
  AppPlan(
    slug: 'pro',
    name: 'Pro',
    monthlyFee: 9.99,
    tagline: '10 features. Blue Tick after Admin approval.',
    monthlyChatPoints: 500,
    monthlyStudentRequests: 25,
    blueTickEligible: true,
    features: _proFeatures,
  ),
  AppPlan(
    slug: 'premium',
    name: 'Premium',
    monthlyFee: 19.99,
    tagline: '15 features. Blue Tick after Admin approval.',
    monthlyChatPoints: 1500,
    monthlyStudentRequests: 100,
    blueTickEligible: true,
    features: [
      ..._proFeatures,
      '1,500 Free Chat Points',
      '100 Free Student Requests per Month',
      'Featured Teacher Profile',
      'Advanced Performance Reports',
      'Priority Support',
    ],
  ),
];

AppPlan? appPlanByName(String name) {
  // Legacy names map to the new plans.
  final wanted = switch (name.toLowerCase()) {
    'basic' => 'starter',
    'standard' => 'pro',
    'unlimited' => 'premium',
    _ => name.toLowerCase(),
  };
  for (final p in kAppPlans) {
    if (p.name.toLowerCase() == wanted || p.slug == wanted) return p;
  }
  return null;
}

/// A new, unassigned student visible to teachers (backend listing;
/// never carries email or phone number).
class NewStudentListing {
  final String studentBackendId;
  final String publicId;
  final String name;
  final String country;
  final String timezone;
  final String preferredLanguage;
  final String courseName;
  final int? ageYears;
  final String preferredTiming;
  final String preferredTeacherGender;
  final String? profilePicturePath;
  final DateTime? createdAt;
  final String localTime;
  final bool isVerified; // every student shows the blue tick
  final String pakistanTime;
  final List<String> courseNames; // every course/subject they asked for
  final String? studyCategory; // 'islamic' / 'school' / 'both'
  bool alreadyRequested;
  NewStudentListing({
    required this.studentBackendId,
    this.publicId = '',
    required this.name,
    this.country = '',
    this.timezone = '',
    this.preferredLanguage = '',
    this.courseName = '',
    this.ageYears,
    this.preferredTiming = '',
    this.preferredTeacherGender = '',
    this.profilePicturePath,
    this.createdAt,
    this.localTime = '',
    this.isVerified = true,
    this.pakistanTime = '',
    this.courseNames = const [],
    this.studyCategory,
    this.alreadyRequested = false,
  });

  List<String> get displayCourses => courseNames.isNotEmpty
      ? courseNames
      : (courseName.trim().isEmpty ? const [] : [courseName]);
  String get coursesLabel => displayCourses.join(', ');

  /// Never blank: students whose profile name is missing show their ID.
  String get displayName => name.trim().isNotEmpty
      ? name.trim()
      : (publicId.isNotEmpty ? publicId : 'Student');
}

/// A teacher's app subscription (SPEC v2).
/// Teachers with an ACTIVE subscription get more students (assignment
/// priority); teachers without one do not.
class TeacherSubscription {
  final String teacherId;
  String? backendId; // teacher_subscriptions row id once synced
  String planName; // Starter / Pro / Premium
  double monthlyFee;
  DateTime startDate;
  DateTime nextBillingDate; // also the expiry / renewal date
  bool active;
  bool cancelAtPeriodEnd = false;
  bool autoRenew = true;
  TeacherSubscription({
    required this.teacherId,
    required this.planName,
    required this.monthlyFee,
    required this.startDate,
    required this.nextBillingDate,
    this.active = true,
    this.backendId,
  });
  AppPlan? get plan => appPlanByName(planName);
  DateTime get expiryDate => nextBillingDate;
  bool isExpiredAt(DateTime now) => !active || now.isAfter(nextBillingDate);
  int daysUntilExpiry(DateTime now) => nextBillingDate.difference(now).inDays;
  bool expiryReminderDue(DateTime now) =>
      active && daysUntilExpiry(now) >= 0 && daysUntilExpiry(now) <= 7;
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
/// digits are never kept. In the app a card is visible only to its owner.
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
  'Arabic Language',
  'Quran Translation (Tarjuma)',
  'Tafseer',
  'Hadith',
  'Fiqh',
  'Seerah',
  'Aqeedah',
  'Arabic Grammar (Sarf & Nahw)',
  'Uloom-ul-Quran',
];

/// Advanced Islamic sciences: only an Aalim teacher may teach these,
/// and their Aalim certificate must be uploaded in
/// My Documents / Verification.
const List<String> kAalimCourses = [
  'Quran Translation (Tarjuma)',
  'Tafseer',
  'Hadith',
  'Fiqh',
  'Seerah',
  'Aqeedah',
  'Arabic Grammar (Sarf & Nahw)',
  'Uloom-ul-Quran',
];

bool requiresAalimCertificate(String course) => kAalimCourses.contains(course);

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

// --- student study category (asked first at student signup) -------------
const String kStudyIslamic = 'islamic';
const String kStudySchool = 'school';
const String kStudyBoth = 'both';
const List<String> kStudyCategories = [kStudyIslamic, kStudySchool, kStudyBoth];

String? studyCategoryOrNull(Object? v) =>
    kStudyCategories.contains(v) ? v as String : null;

/// English label (pass through tr() for the app's 4 languages).
String studyCategoryLabel(String? category) => switch (category) {
  kStudyIslamic => 'Quran & Islamic Education',
  kStudySchool => 'School Education',
  kStudyBoth => 'Both',
  _ => '',
};

List<String> coursesForStudyCategory(String? category) => switch (category) {
  kStudyIslamic => kCourses,
  kStudySchool => kGeneralSubjects,
  kStudyBoth => kAllCourses,
  _ => const [],
};

/// De-duplicated choices in catalogue order (admin-added names the app
/// does not know yet are kept, after the known ones).
List<String> orderedWantedCourses(Iterable<String> courses) {
  final wanted = courses
      .map((c) => c.trim())
      .where((c) => c.isNotEmpty)
      .toSet();
  return [
    ...kAllCourses.where(wanted.contains),
    ...wanted.where((c) => !kAllCourses.contains(c)),
  ];
}

/// A valid signup choice: a category, at least one course/subject, and
/// nothing outside that category ('both' needs one in total, from
/// either group or both groups).
bool isValidStudentCourseSelection(String? category, Iterable<String> courses) {
  final allowed = coursesForStudyCategory(category);
  final chosen = courses.toSet();
  return allowed.isNotEmpty &&
      chosen.isNotEmpty &&
      chosen.every(allowed.contains);
}

// --- teacher-set student fee (2026-12-12) ------------------------------
// There are NO student fee plans or fixed student prices in the app:
// after the free trial the teacher records how many dollars were
// confirmed, what the student wants to study and the classes per
// week (backend RPC set_teacher_student_fee), and the student pays
// that server-side amount. No student page offers a fee option or
// shows a fee; Stripe's own sheet shows the amount before confirming.

/// Bounds the backend RPC enforces too (Stripe USD minimum; the old
/// app ceiling). Kept in one place so the dialog cannot drift.
const double kMinTeacherSetFeeUsd = 0.50;
const double kMaxTeacherSetFeeUsd = 10000;
const List<int> kClassesPerWeekOptions = [1, 2, 3, 4, 5, 6, 7];

bool isValidTeacherSetFee(double? fee) =>
    fee != null &&
    fee.isFinite &&
    fee >= kMinTeacherSetFeeUsd &&
    fee <= kMaxTeacherSetFeeUsd;

/// The one student-facing fee sentence, reused so no screen invents
/// a price or a plan.
const String kFeeAgreedWithTeacher =
    'The fee is agreed with your teacher after the free trial.';

const List<String> kComplaintCategories = [
  'Class timing',
  'Teacher',
  'Student',
  'Payment issue',
  'Technical issue',
  'Account issue',
  'Other',
];

/// Spoken / teaching languages a teacher can select and a student can
/// filter by (2026-12-13): exactly these five. Urdu is a spoken and
/// search language ONLY — the app interface stays English, Arabic,
/// Chinese and Malay (kAppLanguages in localization.dart).
const List<String> kTeachingLanguages = [
  'English',
  'Arabic',
  'Chinese',
  'Malay',
  'Urdu',
];

/// Spellings already stored in the backend or typed in search, mapped
/// to the canonical name above. This only recognises what a teacher
/// really stored; it never adds a language nobody selected.
const Map<String, String> _spokenLanguageAliases = {
  'english': 'English',
  'en': 'English',
  'arabic': 'Arabic',
  'ar': 'Arabic',
  'العربية': 'Arabic',
  'عربي': 'Arabic',
  'chinese': 'Chinese',
  'mandarin': 'Chinese',
  'zh': 'Chinese',
  '中文': 'Chinese',
  '汉语': 'Chinese',
  '普通话': 'Chinese',
  'malay': 'Malay',
  'bahasa melayu': 'Malay',
  'bahasa': 'Malay',
  'ms': 'Malay',
  'urdu': 'Urdu',
  'ur': 'Urdu',
  'اردو': 'Urdu',
};

/// Canonical spoken-language name, or null when it is not one of the
/// five selectable languages.
String? canonicalSpokenLanguage(String value) =>
    _spokenLanguageAliases[value.trim().toLowerCase()];

/// Stored teaching languages cleaned up for display and search: known
/// spellings become the canonical name, duplicates go, and a language
/// outside the five that a teacher really stored earlier is kept as
/// stored (it is just not selectable or filterable any more).
List<String> canonicalSpokenLanguages(Iterable<String> values) {
  final out = <String>[];
  for (final v in values) {
    final name = canonicalSpokenLanguage(v) ?? v.trim();
    if (name.isNotEmpty && !out.contains(name)) out.add(name);
  }
  return out;
}

/// Every spelling search should recognise for one stored language.
List<String> spokenLanguageSearchTerms(String value) {
  final canonical = canonicalSpokenLanguage(value);
  if (canonical == null) return [value];
  return [
    canonical,
    for (final e in _spokenLanguageAliases.entries)
      if (e.value == canonical) e.key,
  ];
}

/// Teacher feedback on a student (stars + written feedback).
/// Privacy-aware: no contact details are allowed in the text.
class StudentFeedback {
  final String id;
  final String teacherId;
  final String studentId;
  final double stars;
  final String text;
  final DateTime date;
  StudentFeedback({
    required this.id,
    required this.teacherId,
    required this.studentId,
    required this.stars,
    required this.text,
    required this.date,
  });
}

/// Country codes offered for the required contact number.
const List<String> kCountryCodes = [
  '+1', // USA / Canada
  '+44', // UK
  '+92', // Pakistan
  '+61', // Australia
  '+971', // UAE
  '+966', // Saudi Arabia
  '+91', // India
  '+20', // Egypt
];

/// Validates a required contact number: country code + 6-14 digits.
bool isValidContactNumber(String countryCode, String number) {
  if (!kCountryCodes.contains(countryCode)) return false;
  final digits = number.replaceAll(RegExp(r'[^0-9]'), '');
  return digits.length >= 6 && digits.length <= 14;
}

String fullContactNumber(String countryCode, String number) =>
    '$countryCode ${number.trim()}';
