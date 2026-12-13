// Pure mapping between Supabase rows (see supabase/migrations) and the
// app models. No I/O here: AppState does the REST calls, this file only
// converts — so every conversion is unit-testable without a network.
//
// Privacy rules baked in: phone numbers are only ever read from /
// written to profile_contacts for the owner; public teacher rows carry
// no email/phone; bank rows carry masked/last4 only; cards last4 only.
import '../models.dart';

typedef BackendRow = Map<String, dynamic>;
typedef LocalIdResolver = String Function(String backendId);

String _s(Object? v) => v is String ? v : '';
String? _sn(Object? v) => v is String && v.isNotEmpty ? v : null;
double _db(Object? v) => v is num ? v.toDouble() : (double.tryParse('$v') ?? 0);
int _i(Object? v) => v is num ? v.toInt() : (int.tryParse('$v') ?? 0);
DateTime _dt(Object? v) =>
    (v is String ? DateTime.tryParse(v) : null) ?? DateTime.now();
DateTime? _dtn(Object? v) => v is String ? DateTime.tryParse(v) : null;
List<String> _ls(Object? v) =>
    v is List ? v.map((e) => '$e').where((e) => e.isNotEmpty).toList() : [];

bool isBackendUuid(String? v) =>
    v != null &&
    RegExp(
      r'^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-'
      r'[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$',
    ).hasMatch(v);

/// Only Teacher/Student may use the mobile app; any other backend role
/// (ceo/admin/hr/super_admin/support_agent) maps to null = rejected.
Role? roleFromBackend(Object? v) => switch (v) {
  'teacher' => Role.teacher,
  'student' => Role.student,
  _ => null,
};

bool accountStatusBlocksLogin(Object? v) => v == 'suspended' || v == 'disabled';

String? genderToBackend(String gender) => switch (gender.toLowerCase()) {
  'male' => 'male',
  'female' => 'female',
  _ => null, // 'Any' has no backend enum value
};

String genderFromBackend(Object? v) => switch (v) {
  'male' => 'Male',
  'female' => 'Female',
  _ => 'Any',
};

/// Splits "+92 3001234567" / "+923001234567" into country code + number
/// for profile_contacts. Returns null when it cannot be split into a
/// code the DB accepts (+[1-9][0-9]{0,3}) and 5–14 digits.
({String code, String number})? splitContactNumber(String? phone) {
  if (phone == null) return null;
  final compact = phone.replaceAll(RegExp(r'[\s\-()]'), '');
  if (!compact.startsWith('+')) return null;
  final digits = compact.substring(1);
  if (!RegExp(r'^[0-9]+$').hasMatch(digits)) return null;
  // Prefer a known offered code (longest first), else 1–3 digit code
  // leaving at least 5 subscriber digits.
  final known = [...kCountryCodes]
    ..sort((a, b) => b.length.compareTo(a.length));
  for (final code in known) {
    final c = code.substring(1);
    if (digits.startsWith(c)) {
      final number = digits.substring(c.length);
      if (number.length >= 5 && number.length <= 14) {
        return (code: code, number: number);
      }
    }
  }
  for (var len = 3; len >= 1; len--) {
    if (digits.length - len >= 5 && digits.length - len <= 14) {
      return (
        code: '+${digits.substring(0, len)}',
        number: digits.substring(len),
      );
    }
  }
  return null;
}

int centsFromDollars(double dollars) => (dollars * 100).round();
double dollarsFromCents(Object? cents) => _i(cents) / 100;

// --- courses: backend names/slugs vs app course names -------------------
const Map<String, String> _backendCourseNameToApp = {
  'Nazra Quran': 'Quran Reading',
  'Tajweed': 'Quran with Tajweed',
};
const Map<String, String> _appCourseToBackendName = {
  'Quran Reading': 'Nazra Quran',
  'Quran with Tajweed': 'Tajweed',
};
String appCourseName(String backendName) =>
    _backendCourseNameToApp[backendName] ?? backendName;
String backendCourseName(String appName) =>
    _appCourseToBackendName[appName] ?? appName;

// --- status mapping ------------------------------------------------------
BookingStatus trialStatusFromBackend(Object? v) => switch (v) {
  'confirmed' || 'converted' => BookingStatus.confirmed,
  'completed' => BookingStatus.completed,
  'cancelled' || 'no_show' => BookingStatus.cancelled,
  _ => BookingStatus.pending, // requested
};

ClassStatus classStatusFromBackend(Object? v) => switch (v) {
  'completed' => ClassStatus.completed,
  'cancelled' => ClassStatus.cancelled,
  'not_held' => ClassStatus.notHeld,
  _ => ClassStatus.scheduled, // scheduled / live
};

AttendanceStatus attendanceFromBackend(Object? v) => switch (v) {
  'present' || 'late' => AttendanceStatus.attended,
  'not_held' || 'absent' || 'excused' => AttendanceStatus.notHeld,
  _ => AttendanceStatus.pending,
};

String attendanceToBackend(AttendanceStatus s) => switch (s) {
  AttendanceStatus.attended => 'present',
  AttendanceStatus.notHeld => 'not_held',
  AttendanceStatus.pending => 'excused',
};

ComplaintStatus complaintStatusFromBackend(Object? v) => switch (v) {
  'assigned' => ComplaintStatus.assigned,
  'in_progress' => ComplaintStatus.inProgress,
  'pending' => ComplaintStatus.pending,
  'escalated' => ComplaintStatus.escalated,
  'resolved' => ComplaintStatus.resolved,
  'reopened' => ComplaintStatus.reopened,
  'closed' => ComplaintStatus.closed,
  _ => ComplaintStatus.newTicket, // new
};

String complaintPriorityToBackend(ComplaintPriority p) => switch (p) {
  ComplaintPriority.low => 'low',
  ComplaintPriority.medium => 'normal',
  ComplaintPriority.high => 'high',
  ComplaintPriority.urgent => 'urgent',
};

ComplaintPriority complaintPriorityFromBackend(Object? v) => switch (v) {
  'low' => ComplaintPriority.low,
  'high' => ComplaintPriority.high,
  'urgent' => ComplaintPriority.urgent,
  _ => ComplaintPriority.medium, // normal
};

SupportSessionStatus supportStatusFromBackend(Object? v) => switch (v) {
  'active' || 'transferred' => SupportSessionStatus.connected,
  'closed' || 'abandoned' => SupportSessionStatus.ended,
  _ => SupportSessionStatus.waiting,
};

PaymentStatus paymentStatusFromBackend(Object? v) => switch (v) {
  'succeeded' => PaymentStatus.succeeded,
  'failed' || 'cancelled' => PaymentStatus.failed,
  'refunded' || 'partially_refunded' => PaymentStatus.refunded,
  _ => PaymentStatus.pending, // pending / processing
};

WithdrawalStatus withdrawalStatusFromBackend(Object? v) => switch (v) {
  'completed' => WithdrawalStatus.completed,
  'rejected' || 'failed' => WithdrawalStatus.rejected,
  _ => WithdrawalStatus.processing, // requested/approved/processing
};

VerificationStatus verificationFromBackend(Object? v) => switch (v) {
  'approved' || 'verified' => VerificationStatus.verified,
  'pending' => VerificationStatus.pending,
  'rejected' => VerificationStatus.rejected,
  _ => VerificationStatus.notSubmitted,
};

/// Teacher application status is authoritative on the backend.
/// [isLive] is accepted for callers that read the whole row, but it is
/// deliberately not used here: is_live is public visibility only.
/// Account activation is profiles.account_status = 'active' plus an
/// approved application (see teacher_activation.dart).
TeacherStatus teacherStatusFromBackend(
  Object? applicationStatus, {
  bool isLive = false,
}) => switch (applicationStatus) {
  'approved' => TeacherStatus.approved,
  'rejected' => TeacherStatus.rejected,
  _ => TeacherStatus.pending, // pending/under_review/interview
};

ChatMessageKind messageKindFromBackend(Object? v) => switch (v) {
  'image' => ChatMessageKind.image,
  'file' => ChatMessageKind.file,
  'voice' => ChatMessageKind.voice,
  'live_location' => ChatMessageKind.location,
  _ => ChatMessageKind.text,
};

String messageKindToBackend(ChatMessageKind k) => switch (k) {
  ChatMessageKind.location => 'live_location',
  _ => k.name,
};

// --- auth response parsing ----------------------------------------------
class SignUpOutcome {
  final String? userId;
  final bool hasSession;
  final bool emailConfirmationPending;
  final bool alreadyRegistered;
  const SignUpOutcome({
    this.userId,
    this.hasSession = false,
    this.emailConfirmationPending = false,
    this.alreadyRegistered = false,
  });
}

/// Parses a Supabase /auth/v1/signup response. With email confirmation
/// enabled there is no session and (for an already-registered email)
/// Supabase returns an obfuscated user with an empty identities list —
/// that must not be reported as a fresh successful signup.
SignUpOutcome parseSignUpResponse(dynamic res) {
  if (res is! Map) return const SignUpOutcome();
  final user = res['user'] is Map ? res['user'] as Map : res;
  final identities = user['identities'];
  final already = identities is List && identities.isEmpty;
  final hasSession =
      res['access_token'] is String &&
      (res['access_token'] as String).isNotEmpty;
  return SignUpOutcome(
    userId: _sn(user['id']),
    hasSession: hasSession,
    emailConfirmationPending: !hasSession && !already,
    alreadyRegistered: already,
  );
}

enum BackendErrorKind { invalidCredentials, emailNotConfirmed, network, other }

BackendErrorKind classifyBackendError(Object e) {
  final text = '$e'.toLowerCase();
  if (text.contains('email not confirmed') ||
      text.contains('email_not_confirmed')) {
    return BackendErrorKind.emailNotConfirmed;
  }
  if (text.contains('invalid login credentials') ||
      text.contains('invalid_credentials') ||
      text.contains('user not found')) {
    return BackendErrorKind.invalidCredentials;
  }
  if (text.contains('socket') ||
      text.contains('timeout') ||
      text.contains('connection') ||
      text.contains('failed host lookup') ||
      text.contains('network')) {
    return BackendErrorKind.network;
  }
  return BackendErrorKind.other;
}

// --- row builders (write-through) ---------------------------------------
Map<String, Object?> profileDetailsRow(AppUser u) => {
  'full_name': u.name,
  'country': u.country,
  'timezone': u.timezone,
  'preferred_language': u.preferredLanguage,
  if (genderToBackend(u.gender) != null) 'gender': genderToBackend(u.gender),
};

Map<String, Object?>? contactRow(String backendUserId, String? phone) {
  final split = splitContactNumber(phone);
  if (split == null) return null;
  return {
    'user_id': backendUserId,
    'phone_country_code': split.code,
    'phone_number': split.number,
  };
}

Map<String, Object?> teacherProfileDetailsRow(TeacherProfile t, AppUser u) => {
  'bio': t.bio,
  'qualifications': t.qualifications.join('\n'),
  'skills': t.skills,
  'teaching_languages': t.languages,
  'experience_years': t.experienceYears,
  'display_fee_cents': centsFromDollars(t.monthlyFee),
  'display_fee_currency': 'USD',
  'country': u.country,
  'timezone': u.timezone,
};

Map<String, Object?> studentProfileDetailsRow(
  StudentProfile s,
  AppUser u,
  String? courseId,
) => {
  if (s.age >= 3 && s.age <= 120) 'age_years': s.age,
  'country': u.country,
  'timezone': u.timezone,
  'preferred_language': s.preferredLanguage,
  if (genderToBackend(s.teacherGenderPreference) != null)
    'preferred_teacher_gender': genderToBackend(s.teacherGenderPreference),
  'preferred_timing': s.preferredTiming,
  'monthly_budget_cents': centsFromDollars(s.monthlyBudget),
  if (courseId != null) 'preferred_course_id': courseId,
  if (studyCategoryOrNull(s.studyCategory) != null)
    'study_category': s.studyCategory,
};

Map<String, Object?> trialRow({
  required String studentBackendId,
  required String teacherBackendId,
  required String? courseId,
  required DateTime scheduledAt,
  required String timezone,
}) => {
  'student_id': studentBackendId,
  'teacher_id': teacherBackendId,
  if (courseId != null) 'course_id': courseId,
  'scheduled_at': scheduledAt.toUtc().toIso8601String(),
  'timezone': timezone,
  'status': 'requested',
};

Map<String, Object?> complaintRow({
  required String reporterBackendId,
  required Complaint c,
  String? relatedBackendId,
}) => {
  'reporter_id': reporterBackendId,
  'category': c.category,
  'subject': c.subject.isEmpty ? c.category : c.subject,
  'description': c.description,
  if (relatedBackendId != null) 'related_user_id': relatedBackendId,
  'priority': complaintPriorityToBackend(c.priority),
  'status': 'new',
};

Map<String, Object?> chatMessageRow({
  required String conversationBackendId,
  required String senderBackendId,
  required ChatMessage m,
}) => {
  'conversation_id': conversationBackendId,
  'sender_id': senderBackendId,
  'message_type': messageKindToBackend(m.kind),
  'body': m.text.isEmpty ? null : m.text,
  if (m.attachmentName != null) 'attachment_path': m.attachmentName,
  if (m.latitude != null) 'location_lat': m.latitude,
  if (m.longitude != null) 'location_lng': m.longitude,
  if (m.liveUntil != null)
    'location_expires_at': m.liveUntil!.toUtc().toIso8601String(),
};

Map<String, Object?> attendanceRow({
  required String sessionBackendId,
  required String teacherBackendId,
  required String studentBackendId,
  required String markedByBackendId,
  required AttendanceStatus status,
  String notes = '',
}) => {
  'session_id': sessionBackendId,
  'teacher_id': teacherBackendId,
  'student_id': studentBackendId,
  'status': attendanceToBackend(status),
  'marked_by': markedByBackendId,
  if (notes.isNotEmpty) 'notes': notes,
};

Map<String, Object?> reviewRow({
  required String reviewerBackendId,
  required String revieweeBackendId,
  required String direction, // student_to_teacher / teacher_to_student
  required double stars,
  required String text,
}) => {
  'direction': direction,
  'reviewer_id': reviewerBackendId,
  'reviewee_id': revieweeBackendId,
  'rating': stars.round().clamp(1, 5),
  'comment': text,
  'status': 'published',
};

Map<String, Object?> withdrawalRow({
  required String teacherBackendId,
  required String bankAccountBackendId,
  required double amount,
}) => {
  'teacher_id': teacherBackendId,
  'bank_account_id': bankAccountBackendId,
  'amount_cents': centsFromDollars(amount),
  'currency': 'USD',
  'status': 'requested',
};

// --- row -> model ---------------------------------------------------------
/// Local user for a backend profile row (cross-device login). The local
/// id IS the backend uuid so synced references line up; no phone/email
/// beyond the owner's own profile row is ever taken from here.
AppUser userFromProfileRow(BackendRow r, {String passwordHash = ''}) {
  final id = _s(r['id']);
  return AppUser(
    id: id,
    name: _s(r['full_name']),
    email: _s(r['email']),
    password: passwordHash,
    role: roleFromBackend(r['role']) ?? Role.student,
    country: _s(r['country']),
    timezone: _s(r['timezone']).isEmpty ? 'UTC' : _s(r['timezone']),
    avatarColor: 0xFF0B1F3A,
    suspended: accountStatusBlocksLogin(r['account_status']),
    accountStatus: _s(r['account_status']),
    emailVerified: r['email_verified_at'] != null,
    gender: genderFromBackend(r['gender']),
    profilePhoto: _sn(r['profile_picture_path']),
    preferredLanguage: _s(r['preferred_language']).isEmpty
        ? 'English'
        : _s(r['preferred_language']),
    backendId: id,
  );
}

/// Display-only stub for a counterpart (name/role from the safe
/// user_display_names view — never email/phone, cannot log in).
AppUser displayUserFromRow(BackendRow r) => AppUser(
  id: _s(r['id']),
  name: _s(r['full_name']),
  email: '',
  password: '',
  role: roleFromBackend(r['role']) ?? Role.student,
  country: '',
  timezone: 'UTC',
  avatarColor: 0xFF0B1F3A,
  profilePhoto: _sn(r['profile_picture_path']),
  backendId: _s(r['id']),
);

AppUser userFromTeacherPublicRow(BackendRow r) => AppUser(
  id: _s(r['user_id']),
  name: _s(r['full_name']),
  email: '', // public view has no email — by design
  password: '',
  role: Role.teacher,
  country: _s(r['country']),
  timezone: _s(r['timezone']).isEmpty ? 'UTC' : _s(r['timezone']),
  avatarColor: 0xFF0B1F3A,
  // The public view only returns approved, live teachers. Keep an
  // explicit backend value if the view ever carries one.
  accountStatus: _s(r['account_status']).isEmpty
      ? 'active'
      : _s(r['account_status']),
  gender: genderFromBackend(r['gender']),
  profilePhoto: _sn(r['profile_picture_path']),
  backendId: _s(r['user_id']),
  publicId: _sn(r['public_id']),
);

TeacherProfile teacherProfileFromPublicRow(
  BackendRow r,
  List<String> courses,
) => TeacherProfile(
  userId: _s(r['user_id']),
  headline: _s(r['headline']),
  bio: _s(r['bio']),
  qualifications: _s(
    r['qualifications'],
  ).split('\n').where((e) => e.trim().isNotEmpty).toList(),
  certificates: const [],
  experienceYears: _db(r['experience_years']).round(),
  courses: courses,
  monthlyFee: dollarsFromCents(r['display_fee_cents']),
  timings: const [],
  status: TeacherStatus.approved, // view only returns approved+live
  isLive: r['is_live'] is bool ? r['is_live'] as bool : true,
  rating: _db(r['avg_rating']),
  reviewsCount: _i(r['review_count']),
  referralCode: '',
  languages: canonicalSpokenLanguages(_ls(r['teaching_languages'])),
  skills: _ls(r['skills']),
  profilePhoto: _sn(r['profile_picture_path']),
  hasBlueTick: r['has_blue_tick'] == true,
);

TeacherProfile teacherProfileFromOwnRow(
  BackendRow r,
  String localUserId,
  List<String> courses,
) => TeacherProfile(
  userId: localUserId,
  headline: _s(r['headline']),
  bio: _s(r['bio']),
  qualifications: _s(
    r['qualifications'],
  ).split('\n').where((e) => e.trim().isNotEmpty).toList(),
  certificates: const [],
  experienceYears: _db(r['experience_years']).round(),
  courses: courses,
  monthlyFee: dollarsFromCents(r['display_fee_cents']),
  timings: const [],
  status: teacherStatusFromBackend(
    r['application_status'],
    isLive: r['is_live'] == true,
  ),
  isLive: r['is_live'] == true,
  rating: 0,
  reviewsCount: 0,
  referralCode: '',
  languages: canonicalSpokenLanguages(_ls(r['teaching_languages'])),
  skills: _ls(r['skills']),
  hasBlueTick: r['has_blue_tick'] == true,
  identityVerificationStatus: verificationFromBackend(r['identity_status']),
  faceVerificationStatus: verificationFromBackend(
    r['face_verification_status'],
  ),
  faceVerified:
      verificationFromBackend(r['face_verification_status']) ==
      VerificationStatus.verified,
  faceVerificationPhotoPath: _sn(r['face_verification_photo_path']),
);

StudentProfile studentProfileFromOwnRow(
  BackendRow r,
  String localUserId,
  String courseName, {
  List<String> wantedCourses = const [],
}) => StudentProfile(
  userId: localUserId,
  age: _i(r['age_years']),
  level: 'Beginner',
  course: courseName,
  teacherGenderPreference: genderFromBackend(r['preferred_teacher_gender']),
  preferredLanguage: _s(r['preferred_language']).isEmpty
      ? 'English'
      : _s(r['preferred_language']),
  preferredTiming: _s(r['preferred_timing']).isEmpty
      ? 'Evening'
      : _s(r['preferred_timing']),
  monthlyBudget: dollarsFromCents(r['monthly_budget_cents']),
  wantedCourses: wantedCourses.isNotEmpty
      ? orderedWantedCourses(wantedCourses)
      : (courseName.isEmpty ? [] : [courseName]),
  studyCategory: studyCategoryOrNull(r['study_category']),
);

TrialBooking trialFromRow(
  BackendRow r,
  LocalIdResolver resolve,
  Map<String, String> courseNameById,
) => TrialBooking(
  id: _s(r['id']),
  studentId: resolve(_s(r['student_id'])),
  teacherId: resolve(_s(r['teacher_id'])),
  course: courseNameById[_s(r['course_id'])] ?? '',
  dateTime: _dt(r['scheduled_at']),
  status: trialStatusFromBackend(r['status']),
  confirmationCode:
      'TRIAL-${_s(r['id']).length >= 8 ? _s(r['id']).substring(0, 8).toUpperCase() : _s(r['id']).toUpperCase()}',
  backendId: _s(r['id']),
);

ClassSession classFromRow(
  BackendRow r,
  LocalIdResolver resolve,
  Map<String, String> courseNameById,
  String timezone,
) => ClassSession(
  id: _s(r['id']),
  teacherId: resolve(_s(r['teacher_id'])),
  studentId: resolve(_s(r['student_id'])),
  course: courseNameById[_s(r['course_id'])] ?? '',
  dateTime: _dt(r['scheduled_start'] ?? r['started_at'] ?? r['created_at']),
  timezone: timezone,
  durationMin: _i(r['duration_seconds']) > 0
      ? (_i(r['duration_seconds']) / 60).round()
      : 30,
  zoomLink: '', // Zoom join links come from the Zoom Edge Function
  zoomMeetingId: '',
  status: classStatusFromBackend(r['status']),
  startedAt: _dtn(r['started_at']),
  endedAt: _dtn(r['ended_at']),
  backendId: _s(r['id']),
);

AppNotification notificationFromRow(BackendRow r, String localUserId) =>
    AppNotification(
      id: _s(r['id']),
      userId: localUserId,
      title: _s(r['title']),
      body: _s(r['body']),
      time: _dt(r['created_at']),
      read: r['read_at'] != null,
      icon: switch (_s(r['type'])) {
        'class' || 'trial' || 'attendance' => 'class',
        'payment' || 'subscription' || 'withdrawal' => 'payment',
        'chat' || 'message' => 'chat',
        'approval' || 'verification' => 'approval',
        _ => 'info',
      },
      backendId: _s(r['id']),
    );

Conversation conversationFromRow(
  BackendRow r,
  LocalIdResolver resolve,
  String title,
) => Conversation(
  id: _s(r['id']),
  participantIds: [resolve(_s(r['teacher_id'])), resolve(_s(r['student_id']))],
  title: title,
  kind: 'teacher-student',
  backendId: _s(r['id']),
  status: _s(r['status']).isEmpty ? 'open' : _s(r['status']),
  messageLimit: r['message_limit'] is num ? _i(r['message_limit']) : 6,
  pointsCharged: r['points_charged'] is num ? _i(r['points_charged']) : 0,
  lastStudentReplyAt: _dtn(r['last_student_reply_at']),
  closedAt: _dtn(r['closed_at']),
);

PointsPackage pointsPackageFromRow(BackendRow r) => PointsPackage(
  id: _s(r['id']),
  slug: _s(r['slug']),
  name: _s(r['name']),
  amountCents: _i(r['amount_cents']),
  currency: _s(r['currency']).isEmpty ? 'USD' : _s(r['currency']),
  points: _i(r['points']),
  isActive: r['is_active'] != false,
);

PointsTransaction pointsTransactionFromRow(BackendRow r) => PointsTransaction(
  id: _s(r['id']),
  type: _s(r['transaction_type']),
  pointsDelta: _i(r['points_delta']),
  balanceAfter: _i(r['balance_after']),
  reason: _sn(r['reason']),
  paymentId: _sn(r['payment_id']),
  date: _dt(r['created_at']),
);

SupportTicket supportTicketFromRow(
  BackendRow r, {
  List<String> history = const [],
}) => SupportTicket(
  id: _s(r['id']),
  ticketNumber: _s(r['ticket_number']),
  department: _s(r['department']),
  category: _s(r['category']),
  subject: _s(r['subject']),
  description: _s(r['description']),
  priority: _s(r['priority']).isEmpty ? 'normal' : _s(r['priority']),
  status: _s(r['status']).isEmpty ? 'open' : _s(r['status']),
  assignedTo: _sn(r['assigned_to']),
  resolutionNotes: _sn(r['resolution_notes']),
  date: _dt(r['created_at']),
  history: history,
);

ChatMessage messageFromRow(
  BackendRow r,
  LocalIdResolver resolve,
  String localConversationId,
) => ChatMessage(
  id: _s(r['id']),
  conversationId: localConversationId,
  senderId: resolve(_s(r['sender_id'])),
  text: _s(r['body']),
  time: _dt(r['created_at']),
  kind: messageKindFromBackend(r['message_type']),
  attachmentName: _sn(r['attachment_path'])?.split('/').last,
  attachmentPath: _sn(r['attachment_path']),
  durationSeconds: r['duration_seconds'] is num
      ? _i(r['duration_seconds'])
      : null,
  latitude: r['location_lat'] is num ? _db(r['location_lat']) : null,
  longitude: r['location_lng'] is num ? _db(r['location_lng']) : null,
  liveUntil: _dtn(r['location_expires_at']),
  backendId: _s(r['id']),
  deliveredAt: _dtn(r['delivered_at']),
  readAt: _dtn(r['read_at']),
);

ChatCounterpartProfile chatCounterpartFromRow(BackendRow r) =>
    ChatCounterpartProfile(
      conversationId: _s(r['conversation_id']),
      userId: _s(r['user_id']),
      publicId: _s(r['public_id']),
      name: _s(r['full_name']),
      role: roleFromBackend(r['role']) ?? Role.student,
      country: _s(r['country']),
      timezone: _s(r['timezone']),
      preferredLanguage: _s(r['preferred_language']),
      profilePhoto: _sn(r['profile_picture_path']),
      lastSeenAt: _dtn(r['last_seen_at']),
      isOnline: r['is_online'] == true,
      localTime: _sn(r['local_time']),
      course: _s(r['course_name']),
      age: r['age_years'] is num ? _i(r['age_years']) : null,
      preferredTiming: _s(r['preferred_timing']),
      headline: _s(r['headline']),
      bio: _s(r['bio']),
      experienceYears: _db(r['experience_years']),
      teachingLanguages: r['teaching_languages'] is List
          ? (r['teaching_languages'] as List).map((e) => '$e').toList()
          : const [],
    );

Complaint complaintFromRow(BackendRow r, LocalIdResolver resolve) => Complaint(
  id: _s(r['id']),
  ticketNumber: _s(r['ticket_number']),
  fromUserId: resolve(_s(r['reporter_id'])),
  category: _s(r['category']),
  subject: _s(r['subject']),
  description: _s(r['description']),
  relatedUserId: _sn(r['related_user_id']) == null
      ? null
      : resolve(_s(r['related_user_id'])),
  priority: complaintPriorityFromBackend(r['priority']),
  status: complaintStatusFromBackend(r['status']),
  date: _dt(r['created_at']),
  history: ['Ticket ${_s(r['ticket_number'])} created'],
  backendId: _s(r['id']),
);

SupportSession supportSessionFromRow(BackendRow r, String localUserId) =>
    SupportSession(
      id: _s(r['id']),
      userId: localUserId,
      status: supportStatusFromBackend(r['status']),
      startedAt: _dt(r['started_at'] ?? r['created_at']),
      endedAt: _dtn(r['ended_at']),
      rating: r['rating'] is num ? _i(r['rating']) : null,
      backendId: _s(r['id']),
    );

SupportMessage supportMessageFromRow(BackendRow r, String myBackendId) =>
    SupportMessage(
      id: _s(r['id']),
      sender: _s(r['sender_id']) == myBackendId ? 'user' : 'agent',
      text: _s(r['body']),
      time: _dt(r['created_at']),
      attachmentName: _sn(r['attachment_path'])?.split('/').last,
      backendId: _s(r['id']),
    );

Review reviewFromRow(BackendRow r, LocalIdResolver resolve) => Review(
  id: _s(r['id']),
  teacherId: resolve(_s(r['reviewee_id'])),
  studentId: resolve(_s(r['reviewer_id'])),
  stars: _db(r['rating']),
  text: _s(r['comment']),
  date: _dt(r['created_at']),
  backendId: _s(r['id']),
);

PaymentRecord paymentFromRow(
  BackendRow r,
  LocalIdResolver resolve, {
  double teacherShare = 0,
  double academyCommission = 0,
}) => PaymentRecord(
  id: _s(r['id']),
  studentId: resolve(_s(r['payer_id'])),
  teacherId: _sn(r['teacher_id']) == null ? '' : resolve(_s(r['teacher_id'])),
  amount: dollarsFromCents(r['amount_cents']),
  academyCommission: academyCommission,
  teacherShare: teacherShare,
  date: _dt(r['paid_at'] ?? r['created_at']),
  status: paymentStatusFromBackend(r['status']),
  method: _s(r['provider']).isEmpty ? 'Backend' : _s(r['provider']),
  course: _s(r['description']),
  receiptNumber: _s(r['receipt_number']),
  dueDate: _dtn(r['due_at']),
  backendId: _s(r['id']),
);

TeacherSubscription subscriptionFromRow(
  BackendRow r,
  BackendRow? plan,
  String localTeacherId,
) =>
    TeacherSubscription(
        teacherId: localTeacherId,
        planName: _s(plan?['name']),
        monthlyFee: dollarsFromCents(plan?['amount_cents']),
        startDate: _dt(r['starts_at']),
        nextBillingDate: _dt(r['expires_at']),
        active:
            r['status'] == 'active' &&
            _dt(r['expires_at']).isAfter(DateTime.now()) &&
            r['suspended_at'] == null,
        backendId: _s(r['id']),
      )
      ..cancelAtPeriodEnd = r['cancel_at_period_end'] == true
      ..autoRenew = r['auto_renew'] != false;

WithdrawalRequest withdrawalFromRow(
  BackendRow r,
  LocalIdResolver resolve, {
  String destinationMasked = '',
}) => WithdrawalRequest(
  id: _s(r['id']),
  teacherId: resolve(_s(r['teacher_id'])),
  amount: dollarsFromCents(r['amount_cents']),
  date: _dt(r['requested_at'] ?? r['created_at']),
  status: withdrawalStatusFromBackend(r['status']),
  bankAccountId: _s(r['bank_account_id']),
  destinationMasked: destinationMasked,
  transactionReference: _s(r['transaction_reference']),
  backendId: _s(r['id']),
);

/// Bank row -> model. Only masked/last4 ever leaves the backend; the
/// full account number is encrypted server-side and never in the app.
BankAccount bankAccountFromRow(BackendRow r, String localTeacherId) =>
    BankAccount(
      id: _s(r['id']),
      teacherId: localTeacherId,
      bankName: _s(r['bank_name']),
      accountHolderName: _s(r['account_holder_name']),
      accountNumber: _s(r['account_masked']).isNotEmpty
          ? _s(r['account_masked'])
          : '••••${_s(r['account_last4'])}',
      bankCountry: _s(r['bank_country']),
      swiftBic: _s(r['swift_bic']),
      verificationStatus: verificationFromBackend(r['verification_status']),
      backendId: _s(r['id']),
    );

/// Merges synced rows into [existing], deduping by backend id (or id):
/// a matching local row is replaced by the backend version, new rows
/// are appended, local-only rows are kept. Returns rows added.
int mergeSynced<T>(
  List<T> existing,
  List<T> incoming,
  String? Function(T) backendIdOf,
  String Function(T) idOf,
) {
  var added = 0;
  for (final row in incoming) {
    final bid = backendIdOf(row) ?? idOf(row);
    final idx = existing.indexWhere(
      (e) => (backendIdOf(e) ?? idOf(e)) == bid || idOf(e) == idOf(row),
    );
    if (idx >= 0) {
      existing[idx] = row;
    } else {
      existing.add(row);
      added++;
    }
  }
  return added;
}

// ---- teacher duty hours (teacher_availability) ---------------------
int _minutesFromTime(Object? v) {
  final parts = '${v ?? ''}'.split(':');
  if (parts.length < 2) return 0;
  return (int.tryParse(parts[0]) ?? 0) * 60 + (int.tryParse(parts[1]) ?? 0);
}

String _timeFromMinutes(int minutes) =>
    '${(minutes ~/ 60).toString().padLeft(2, '0')}:'
    '${(minutes % 60).toString().padLeft(2, '0')}:00';

TeacherDutySlot? dutySlotFromRow(BackendRow r) {
  if (r['is_active'] == false) return null;
  final slot = TeacherDutySlot(
    weekday: _i(r['weekday']),
    startMinutes: _minutesFromTime(r['start_time']),
    endMinutes: _minutesFromTime(r['end_time']),
    timezone: _s(r['timezone']).isEmpty ? 'UTC' : _s(r['timezone']),
  );
  return slot.isValid ? slot : null;
}

Map<String, Object?> dutySlotRow(String backendTeacherId, TeacherDutySlot s) =>
    {
      'teacher_id': backendTeacherId,
      'weekday': s.weekday,
      'start_time': _timeFromMinutes(s.startMinutes),
      'end_time': _timeFromMinutes(s.endMinutes),
      'timezone': s.timezone,
      'is_active': true,
    };
