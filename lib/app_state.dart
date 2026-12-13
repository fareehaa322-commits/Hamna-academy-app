// HAMNA Academy — central app state (ChangeNotifier) over the data
// layer: persistent local repository now, Supabase (Postgres/Auth/
// Storage/Edge Functions) when configured via environment. No seed or
// demo data: the app starts empty and real registrations create data.
import 'dart:async';

import 'package:flutter/foundation.dart';
import 'config.dart';
import 'document_upload.dart';
import 'file_picker_service.dart';
import 'google_auth.dart';
import 'links_service.dart';
import 'localization.dart';
import 'mfa.dart';
import 'models.dart';
import 'payment_messages.dart';
import 'play_billing_service.dart';
import 'stripe_service.dart';
import 'teacher_activation.dart';
import 'teacher_documents.dart';
import 'teacher_referral_code.dart' as teacher_code;
import 'teacher_search.dart';
import 'theme.dart';
import 'data/backend_sync.dart';
import 'data/password_hasher.dart';
import 'data/repository.dart';
import 'data/serialization.dart';

class PrivacyCheck {
  final bool blocked;
  final String reason;
  const PrivacyCheck(this.blocked, this.reason);
}

enum LoginResult {
  success,
  invalidCredentials,
  mfaRequired,
  mfaUnavailable,

  /// Suspended/disabled backend account, or a non-Teacher/Student
  /// (management) account: blocked from the mobile app.
  accountBlocked,
}

/// Outcome of Google sign-in (Supabase Auth OAuth).
enum GoogleAuthResult {
  launched, // browser opened; callback arrives via deep link
  success,
  needsProfileCompletion, // choose role + required contact number
  mfaRequired, // teacher authenticator step
  accountBlocked,
  setupRequired, // Google provider not enabled in Supabase Auth
  failed,
}

/// Honest outcome of pushing a registration to Supabase Auth.
enum RegistrationBackendResult {
  synced,
  emailConfirmationPending,
  pendingRetry, // offline/unreachable: local account only, retry on login
  alreadyRegistered, // backend account exists; log in to link it
  notConfigured,
}

/// Detects phone numbers, emails, URLs and other contact details.
/// In-app privacy filter.
/// Numbers are blocked in every spelling: plain digits, spaced/dashed
/// groups ("0300 123 4567", "+92-300-1234567"). A candidate run only counts
/// as a number when it holds 9+ digits, so dates and page numbers pass.
PrivacyCheck checkPrivacy(String text) {
  final phoneCandidate = RegExp(r'\+?\d[\d\s\-().]{5,}\d');
  final email = RegExp(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}');
  final url = RegExp(r'(https?://|www\.)\S+');
  final whatsapp = RegExp(
    r'whats?app|telegram|signal|imo',
    caseSensitive: false,
  );
  if (email.hasMatch(text)) {
    return const PrivacyCheck(true, 'Email addresses are not allowed in chat.');
  }
  final phoneMatch = phoneCandidate.firstMatch(text);
  if (phoneMatch != null) {
    final digits = phoneMatch.group(0)!.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.length >= 9) {
      return const PrivacyCheck(true, 'Phone numbers are not allowed in chat.');
    }
  }
  if (url.hasMatch(text)) {
    return const PrivacyCheck(true, 'Links are not allowed in chat.');
  }
  if (whatsapp.hasMatch(text)) {
    return const PrivacyCheck(
      true,
      'Please do not ask to move the conversation to another app.',
    );
  }
  return const PrivacyCheck(false, '');
}

String zoomJoinLink(String meetingId) => 'https://zoom.us/j/$meetingId';

class ZoomException implements Exception {
  final String message;
  const ZoomException(this.message);
  @override
  String toString() => message;
}

/// Card brand from the first digit (used only to label a card the user
/// just saved; the number itself is never stored).
String cardBrandFromNumber(String number) {
  final digits = number.replaceAll(RegExp(r'[^0-9]'), '');
  if (digits.startsWith('4')) return 'Visa';
  if (digits.startsWith('5')) return 'Mastercard';
  if (digits.startsWith('3')) return 'Amex';
  return 'Card';
}

/// Last 4 digits of a card number — the only part of the number the app
/// ever keeps. The full number is discarded immediately.
String last4FromNumber(String number) {
  final digits = number.replaceAll(RegExp(r'[^0-9]'), '');
  if (digits.length < 4) return digits;
  return digits.substring(digits.length - 4);
}

class AppState extends ChangeNotifier {
  static final AppState instance = AppState._();
  AppState._() {
    users = [];
    teachers = [];
    students = [];
    classes = [];
    trials = [];
    conversations = [];
    messages = [];
    notifications = [];
    payments = [];
    enrollments = [];
    withdrawals = [];
    complaints = [];
    pointsPackages = [];
    pointsTransactions = [];
    supportTickets = [];
    reviews = [];
    reportedChats = [];
    teacherApplications = [];
    teacherSubscriptions = [];
    savedCards = [];
    bankAccounts = [];
    supportSessions = [];
    classInvitations = [];
    studentFeedback = [];
  }

  final AppRepository _repository = LocalRepository();
  final SupabaseRepository supabase = SupabaseRepository();

  // --- live backend sync state (honest, surfaced in UI) ---
  bool syncingFromBackend = false;
  // The one pull started by _finishLogin, kept so HomeShell's first
  // refresh reuses that same pull instead of repeating it. Consumed
  // once, only by refreshFromBackend(reuseLoginPull: true); ordinary
  // pull-to-refresh and post-mutation refreshes never touch it.
  Future<bool>? _loginPull;
  String? _loginPullUserId;
  DateTime? _loginPullStartedAt;
  String? lastSyncError;
  String? lastEmailOtpError;
  DateTime? lastSyncedAt;

  /// Write-through operations not yet confirmed by the backend,
  /// e.g. 'trial:LOCAL_ID'. Retried after the next successful pull.
  final Set<String> pendingBackendWrites = {};
  final Map<String, String> _courseIdByBackendName = {};
  final Map<String, String> _courseNameById = {};
  bool _loaded = false;
  Timer? _saveTimer;
  Timer? _presenceTimer;
  final Map<String, ChatCounterpartProfile> chatCounterparts = {};
  List<PendingTeacherDocumentUpload> pendingTeacherDocumentUploads = [];

  /// Loads persisted data (call once at startup, before runApp).
  Future<void> loadPersisted() async {
    final snap = await _repository.loadSnapshot();
    if (snap != null) _applySnapshot(snap);
    _loaded = true;
    // A restored local login must also restore its backend session,
    // otherwise document scans dead-end with "log in again" even
    // though the teacher looks signed in. Refresh the saved token;
    // on failure clear it (queued scans stay queued for next login).
    final me = currentUser;
    if (me != null && AppConfig.hasBackend && supabase.hasSession) {
      try {
        await supabase.refreshSession();
        if (supabase.authUserId != null) me.backendId = supabase.authUserId;
        await _syncMyAuthState(me);
        await flushPendingTeacherDocuments(me);
      } catch (_) {
        supabase.clearSession();
        lastSyncError =
            'Backend session expired. Log out and log in again; '
            'queued documents will upload after login.';
      }
      notifyListeners();
    }
  }

  /// Sync profiles.email_verified_at/last_login_at from Auth and
  /// reflect confirmation locally. Safe to call after every login.
  Future<void> _syncMyAuthState(AppUser user) async {
    if (!AppConfig.hasBackend || !supabase.hasSession) return;
    try {
      final res = await supabase.rpc('sync_my_auth_state', const {});
      if (res is Map && res['email_verified_at'] != null) {
        user.emailVerified = true;
        user.emailConfirmationPending = false;
        _verifiedEmails.add(user.email.toLowerCase());
      }
    } catch (_) {
      // Older backend without the RPC: profile pull still syncs.
    }
  }

  /// Set + persist UI language and rebuild the whole app.
  void setAppLanguage(String language) {
    if (!kAppLanguages.contains(language)) return;
    appLanguage.value = language;
    notifyListeners();
  }

  /// Set + persist Light/Dark/System and rebuild the whole app
  /// (same snapshot route as the language choice above).
  void setAppThemeMode(ThemeMode mode) {
    if (appThemeMode.value == mode) return;
    appThemeMode.value = mode;
    notifyListeners();
  }

  @override
  void notifyListeners() {
    super.notifyListeners();
    if (!_loaded) return;
    _saveTimer?.cancel();
    _saveTimer = Timer(const Duration(milliseconds: 300), () {
      _repository.saveSnapshot(_snapshot());
    });
  }

  Map<String, dynamic> _snapshot() => {
    'users': users.map(userToJson).toList(),
    'teachers': teachers.map(teacherToJson).toList(),
    'students': students.map(studentToJson).toList(),
    'classes': classes.map(classToJson).toList(),
    'trials': trials.map(trialToJson).toList(),
    'conversations': conversations.map(conversationToJson).toList(),
    'messages': messages.map(messageToJson).toList(),
    'notifications': notifications.map(notificationToJson).toList(),
    'payments': payments.map(paymentToJson).toList(),
    'enrollments': enrollments.map(enrollmentToJson).toList(),
    'withdrawals': withdrawals.map(withdrawalToJson).toList(),
    'complaints': complaints.map(complaintToJson).toList(),
    'reviews': reviews.map(reviewToJson).toList(),
    'teacherApplications': teacherApplications.map(applicationToJson).toList(),
    'teacherSubscriptions': teacherSubscriptions.map(teacherSubToJson).toList(),
    'savedCards': savedCards.map(cardToJson).toList(),
    'bankAccounts': bankAccounts.map(bankToJson).toList(),
    'supportSessions': supportSessions.map(supportToJson).toList(),
    'classInvitations': classInvitations.map(invitationToJson).toList(),
    'studentFeedback': studentFeedback.map(feedbackToJson).toList(),
    'currentUserId': currentUser?.id,
    // Persisted backend session (app-private storage) so a restored
    // login keeps uploading documents after an app restart.
    'backendSession': currentUser != null && supabase.hasSession
        ? {
            'accessToken': supabase.userJwt,
            'refreshToken': supabase.refreshToken,
            'authUserId': supabase.authUserId,
          }
        : null,
    'freeMessagesSent': freeMessagesSent,
    'messagingSubscribers': messagingSubscribers.toList(),
    'pendingBackendWrites': pendingBackendWrites.toList(),
    'pendingTeacherDocumentUploads': pendingTeacherDocumentUploads
        .map((e) => e.toJson())
        .toList(),
    'appLanguage': appLanguage.value,
    'appThemeMode': themeModeName(appThemeMode.value),
  };

  void _applySnapshot(Map<String, dynamic> j) {
    List<T> list<T>(String key, T Function(Map<String, dynamic>) f) =>
        (j[key] is List ? j[key] as List : [])
            .whereType<Map<String, dynamic>>()
            .map(f)
            .toList();
    users = list('users', userFromJson);
    teachers = list('teachers', teacherFromJson);
    students = list('students', studentFromJson);
    classes = list('classes', classFromJson);
    trials = list('trials', trialFromJson);
    conversations = list('conversations', conversationFromJson);
    messages = list('messages', messageFromJson);
    notifications = list('notifications', notificationFromJson);
    payments = list('payments', paymentFromJson);
    enrollments = list('enrollments', enrollmentFromJson);
    withdrawals = list('withdrawals', withdrawalFromJson);
    complaints = list('complaints', complaintFromJson);
    reviews = list('reviews', reviewFromJson);
    teacherApplications = list('teacherApplications', applicationFromJson);
    teacherSubscriptions = list('teacherSubscriptions', teacherSubFromJson);
    savedCards = list('savedCards', cardFromJson);
    bankAccounts = list('bankAccounts', bankFromJson);
    supportSessions = list('supportSessions', supportFromJson);
    classInvitations = list('classInvitations', invitationFromJson);
    studentFeedback = list('studentFeedback', feedbackFromJson);
    for (final u in users) {
      if (u.emailVerified) _verifiedEmails.add(u.email.toLowerCase());
    }
    final cid = j['currentUserId'];
    if (cid is String) {
      for (final u in users) {
        if (u.id == cid) currentUser = u;
      }
    }
    final session = j['backendSession'];
    if (currentUser != null && session is Map) {
      final access = session['accessToken'];
      final refresh = session['refreshToken'];
      final authId = session['authUserId'];
      if (access is String && access.isNotEmpty) {
        supabase.userJwt = access;
        supabase.refreshToken = refresh is String ? refresh : null;
        supabase.authUserId = authId is String ? authId : null;
        if (supabase.authUserId != null) {
          currentUser!.backendId = supabase.authUserId;
        }
      }
    }
    final fm = j['freeMessagesSent'];
    if (fm is Map) {
      fm.forEach((k, v) {
        if (v is num) freeMessagesSent['$k'] = v.toInt();
      });
    }
    final ms = j['messagingSubscribers'];
    if (ms is List) messagingSubscribers.addAll(ms.map((e) => '$e'));
    final lang = j['appLanguage'];
    if (lang is String && kAppLanguages.contains(lang)) {
      appLanguage.value = lang;
    }
    if (j.containsKey('appThemeMode')) {
      appThemeMode.value = themeModeFromName(j['appThemeMode']);
    }
    pendingTeacherDocumentUploads = list(
      'pendingTeacherDocumentUploads',
      PendingTeacherDocumentUpload.fromJson,
    );
    final pw = j['pendingBackendWrites'];
    if (pw is List) {
      pendingBackendWrites
        ..clear()
        ..addAll(pw.map((e) => '$e'));
    }
  }

  /// Test/fixture hook: replace all data (never used by the app UI).
  void loadFixtureForTest(Map<String, dynamic> snapshot) {
    _applySnapshot(snapshot);
    _loaded = true;
  }

  /// Tests run in-memory: no persistence timer.
  void disablePersistenceForTest() => _loaded = false;

  void resetForTest() {
    appLanguage.value = 'English';
    appThemeMode.value = ThemeMode.light;
    _applySnapshot(const {});
    currentUser = null;
    _presenceTimer?.cancel();
    chatCounterparts.clear();
    supabase.clearSession();
    pendingBackendWrites.clear();
    pendingTeacherDocumentUploads = [];
    lastSyncError = null;
    lastSyncedAt = null;
    _courseIdByBackendName.clear();
    _courseNameById.clear();
    freeMessagesSent.clear();
    messagingSubscribers.clear();
    _otpEntries.clear();
    _verifiedEmails.clear();
    studentPointsBalance = null;
    blueTickStatus = 'none';
    blueTickReason = null;
    teacherDashboard = null;
    newStudents = [];
    _loaded = true;
  }

  AppUser? currentUser;
  late List<AppUser> users;
  late List<TeacherProfile> teachers;
  late List<StudentProfile> students;
  late List<ClassSession> classes;
  late List<TrialBooking> trials;
  late List<Conversation> conversations;
  late List<ChatMessage> messages;
  late List<AppNotification> notifications;
  late List<PaymentRecord> payments;
  late List<StudentEnrollment> enrollments;
  late List<WithdrawalRequest> withdrawals;
  late List<Complaint> complaints;
  late List<PointsPackage> pointsPackages;
  late List<PointsTransaction> pointsTransactions;
  late List<SupportTicket> supportTickets;
  int? pointsBalance;

  /// Signed-in student's referral-points balance, backend-confirmed only
  /// (my_student_points_wallet). Null = not known yet, shown as '—', never
  /// guessed as 0. Separate from the teacher chat [pointsBalance]; no
  /// points-per-referral or conversion rate exists in the app.
  int? studentPointsBalance;
  int chatOpeningCost = 10;
  int chatMessageLimit = 6;
  int chatAutoCloseHours = 24;
  int freeTeacherPoints = 100;
  int dailyRewardPoints = 10;
  bool dailyRewardClaimedToday = false;
  // New-student requests: monthly free allowance by plan, then the
  // separate Request Wallet (backend-enforced; never mixed with chat
  // points).
  List<NewStudentListing> newStudents = [];
  String studentRequestPlanName = 'Free';
  int studentRequestMonthlyLimit = 0;
  int studentRequestsUsedThisMonth = 0;
  int requestWalletBalance = 0;
  int requestPointCost = 10;
  List<PointsPackage> requestPointsPackages = [];
  String blueTickStatus = 'none';

  /// Backend-required not-granted/removal reason, when the dashboard
  /// provides one. The app only applies for a tick; it never grants,
  /// refuses or removes one, and never invents a reason.
  String? blueTickReason;
  Map<String, dynamic>? teacherDashboard;
  int get studentRequestsRemainingThisMonth =>
      (studentRequestMonthlyLimit - studentRequestsUsedThisMonth).clamp(
        0,
        studentRequestMonthlyLimit,
      );
  // Legacy names kept for older widgets/tests.
  int get studentRequestDailyLimit => studentRequestMonthlyLimit;
  int get studentRequestsUsedToday => studentRequestsUsedThisMonth;
  int get studentRequestsRemainingToday =>
      studentRequestsRemainingThisMonth + (requestWalletBalance > 0 ? 1 : 0);
  late List<Review> reviews;
  late List<ReportedChat> reportedChats;
  late List<TeacherApplication> teacherApplications;
  late List<TeacherSubscription> teacherSubscriptions;
  late List<SavedCard> savedCards;
  late List<BankAccount> bankAccounts;
  late List<SupportSession> supportSessions;
  late List<ClassInvitation> classInvitations;
  late List<StudentFeedback> studentFeedback;
  CommissionSettings commission = CommissionSettings();
  AppSettings settings = AppSettings();

  // Free-messaging quota tracking (SPEC v2): messages sent while on the
  // free tier, per user. Users with a paid subscription (or staff) are not
  // counted here.
  final Map<String, int> freeMessagesSent = {};
  // Users who bought a messaging/app plan.
  final Set<String> messagingSubscribers = {};

  // Email-OTP entries. Codes are sent/verified by Supabase Auth when the
  // backend is configured; until then OTP screens show setup required
  // and no code is ever displayed in the app.
  final Map<String, _OtpEntry> _otpEntries = {};
  final Set<String> _verifiedEmails = {};

  // Zoom OAuth tokens are held server-side (Edge Functions); the app
  // only records connection status on the teacher profile.

  // ---------- lookups ----------
  AppUser userById(String id) =>
      users.firstWhere((u) => u.id == id, orElse: () => users.first);
  TeacherProfile teacherByUserId(String uid) =>
      teachers.firstWhere((t) => t.userId == uid);
  StudentProfile studentByUserId(String uid) =>
      students.firstWhere((s) => s.userId == uid);
  List<ClassSession> classesForTeacher(String tid) =>
      classes.where((c) => c.teacherId == tid).toList()
        ..sort((a, b) => a.dateTime.compareTo(b.dateTime));
  List<ClassSession> classesForStudent(String sid) =>
      classes.where((c) => c.studentId == sid).toList()
        ..sort((a, b) => a.dateTime.compareTo(b.dateTime));
  List<Conversation> conversationsFor(String uid) =>
      conversations.where((c) => c.participantIds.contains(uid)).toList();
  List<ChatMessage> messagesFor(String convId) =>
      messages.where((m) => m.conversationId == convId).toList()
        ..sort((a, b) => a.time.compareTo(b.time));
  int unreadCount(String convId, String uid) => messages
      .where(
        (m) => m.conversationId == convId && m.senderId != uid && !m.reported,
      )
      .length;
  List<AppNotification> notificationsFor(String uid) =>
      notifications.where((n) => n.userId == uid || n.userId == 'all').toList()
        ..sort((a, b) => b.time.compareTo(a.time));
  int unreadNotifications(String uid) =>
      notificationsFor(uid).where((n) => !n.read).length;

  // ---------- auth ----------
  AppUser? _validateCredentials(String email, String password) {
    final u = users.where(
      (x) => x.email.toLowerCase() == email.trim().toLowerCase(),
    );
    if (u.isEmpty) return null;
    if (!PasswordHasher.verify(u.first.email, password, u.first.password)) {
      return null;
    }
    if (u.first.suspended) return null;
    // FINAL spec: only Teacher and Student can sign in to the mobile app.
    if (u.first.role != Role.teacher && u.first.role != Role.student) {
      return null;
    }
    return u.first;
  }

  bool login(String email, String password) {
    final user = _validateCredentials(email, password);
    if (user == null) return false;
    // Authenticator is TEACHER-ONLY: enrolled teachers must use
    // loginAsync so the TOTP step can never be bypassed. Students log
    // in with email + password only.
    if (user.role == Role.teacher && user.mfaEnrolled) return false;
    currentUser = user;
    notifyListeners();
    return true;
  }

  // Pending authenticator step during login.
  AppUser? _pendingMfaUser;
  String? _pendingMfaFactorId;
  // No cached account on this phone: the first pull must land before
  // Home, even when the authenticator step comes in between.
  bool _pendingMfaWaitForFirstPull = false;
  bool get hasPendingMfaLogin => _pendingMfaUser != null;

  /// Backend-first login. Supabase Auth is tried first; a successful
  /// sign-in fetches the profiles row, rejects management roles and
  /// suspended accounts, creates the local user/profile on a new device
  /// (cross-device login), keeps the TOTP AAL2 step, then pull-syncs.
  /// Local credentials are only a fallback when the backend is
  /// unreachable (offline cache) or the account's backend signup is
  /// still pending — never to bypass MFA or a backend password check
  /// for an already-synced account.
  Future<LoginResult> loginAsync(String email, String password) async {
    final local = users
        .where((x) => x.email.toLowerCase() == email.trim().toLowerCase())
        .firstOrNull;
    if (!AppConfig.hasBackend) {
      if (local?.role == Role.teacher && local?.mfaEnrolled == true) {
        return LoginResult.mfaUnavailable;
      }
      return login(email, password)
          ? LoginResult.success
          : LoginResult.invalidCredentials;
    }
    try {
      await supabase.signIn(email.trim(), password);
    } catch (e) {
      final kind = classifyBackendError(e);
      // Offline-registered account: retry the backend signup now.
      if (local != null &&
          local.backendSyncPending &&
          local.backendId == null &&
          kind == BackendErrorKind.invalidCredentials) {
        final result = await syncRegistrationToBackend(local, password);
        if (result == RegistrationBackendResult.synced && supabase.hasSession) {
          return _completeBackendLogin(local, password);
        }
        if (result == RegistrationBackendResult.alreadyRegistered) {
          return LoginResult.invalidCredentials;
        }
        // Email confirmation pending / still unreachable: local login.
        return _localFallbackLogin(email, password, local);
      }
      if (kind == BackendErrorKind.emailNotConfirmed && local != null) {
        local.emailConfirmationPending = true;
        lastSyncError =
            'Email confirmation pending: confirm your email, then log in again to sync.';
        return _localFallbackLogin(email, password, local);
      }
      if (local == null) return LoginResult.invalidCredentials;
      if (local.role == Role.teacher && local.mfaEnrolled) {
        return LoginResult.mfaUnavailable;
      }
      if (local.backendId != null &&
          !local.backendSyncPending &&
          kind == BackendErrorKind.invalidCredentials) {
        return LoginResult.invalidCredentials;
      }
      lastSyncError = 'Backend unreachable; showing saved local data.';
      return _localFallbackLogin(email, password, local);
    }
    return _completeBackendLogin(local, password);
  }

  Future<LoginResult> _localFallbackLogin(
    String email,
    String password,
    AppUser? local,
  ) async {
    if (local?.role == Role.teacher && local?.mfaEnrolled == true) {
      return LoginResult.mfaUnavailable;
    }
    final user = _validateCredentials(email, password);
    if (user == null) return LoginResult.invalidCredentials;
    currentUser = user;
    notifyListeners();
    return LoginResult.success;
  }

  /// After a successful Supabase sign-in: profile row, role/suspension
  /// gate, local user creation/linking, MFA gate, then pull sync.
  Future<LoginResult> _completeBackendLogin(
    AppUser? local,
    String password,
  ) async {
    final authId = supabase.authUserId;
    if (authId == null) return LoginResult.invalidCredentials;
    if (local != null) await _syncMyAuthState(local);
    BackendRow? profile;
    try {
      final rows = await supabase.select(
        'profiles',
        query: 'select=*&id=eq.$authId&limit=1',
      );
      if (rows is List && rows.isNotEmpty && rows.first is Map) {
        profile = (rows.first as Map).cast<String, dynamic>();
      }
    } catch (e) {
      lastSyncError = 'Could not load backend profile: $e';
    }
    AppUser user;
    if (profile != null) {
      final role = roleFromBackend(profile['role']);
      if (role == null || accountStatusBlocksLogin(profile['account_status'])) {
        if (local != null) {
          local.suspended = true;
          local.accountStatus = '${profile['account_status'] ?? ''}';
        }
        supabase.clearSession();
        notifyListeners();
        return LoginResult.accountBlocked;
      }
      if (local != null) {
        user = local;
        // profiles.role is authoritative. The cached local role was
        // previously never corrected, so a teacher whose phone cache
        // said student kept seeing the student UI (and vice versa).
        user.role = role;
        user.backendId = authId;
        user.suspended = false;
        user.accountStatus = '${profile['account_status'] ?? ''}';
        if (profile['email_verified_at'] != null) {
          user.emailVerified = true;
          user.emailConfirmationPending = false;
        }
      } else {
        // Cross-device login: build the local account from the backend.
        user = userFromProfileRow(
          profile,
          passwordHash: PasswordHasher.hash(_emailOf(profile), password),
        );
        users.add(user);
      }
    } else if (local != null) {
      user = local;
      user.backendId = authId;
    } else {
      supabase.clearSession();
      return LoginResult.invalidCredentials;
    }
    _ensureLocalRoleProfile(user);
    // A known local user was already auth-state-synced above, before
    // the profile read; only a cross-device user still needs it.
    if (local == null) await _syncMyAuthState(user);
    // Authenticator (TOTP) is TEACHER-ONLY — students never get the
    // challenge. For teachers it is never bypassed.
    if (user.role != Role.teacher) {
      user.mfaEnrolled = false;
      return _finishLogin(user, waitForFirstPull: local == null);
    }
    try {
      final factors = MfaFactor.listFromUserJson(await supabase.authUser());
      user.mfaEnrolled = verifiedTotpFactor(factors) != null;
      if (mfaChallengeRequired(factors, aalFromJwt(supabase.userJwt))) {
        _pendingMfaUser = user;
        _pendingMfaFactorId = verifiedTotpFactor(factors)!.id;
        _pendingMfaWaitForFirstPull = local == null;
        notifyListeners();
        return LoginResult.mfaRequired;
      }
    } catch (_) {
      if (user.mfaEnrolled) {
        supabase.clearSession();
        return LoginResult.mfaUnavailable;
      }
    }
    return _finishLogin(user, waitForFirstPull: local == null);
  }

  String _emailOf(BackendRow profile) => '${profile['email'] ?? ''}';

  Future<LoginResult> _finishLogin(
    AppUser user, {
    required bool waitForFirstPull,
  }) async {
    currentUser = user;
    notifyListeners();
    if (user.backendSyncPending && supabase.hasSession) {
      try {
        await _pushProfileDetails(user);
        user.backendSyncPending = false;
        user.emailConfirmationPending = false;
      } catch (e) {
        lastSyncError = 'Profile details sync pending: $e';
      }
    }
    await flushPendingTeacherDocuments(user);
    // Auth, role/suspension and (for teachers) MFA are all settled
    // by here. A returning user has a local cache, so Home shows now
    // and the full backend pull (13 student / 17 teacher sections)
    // runs behind it, notifying as each stage lands, instead of
    // holding the login spinner. A first login on this phone
    // (cross-device, or a just-completed Google account) has NO
    // cache: Home would be empty, so that pull is still awaited
    // here, as before -- only now its sections run concurrently.
    // Either way HomeShell reuses this same pull (see _loginPull),
    // so it is not repeated, and the daily face check remains its
    // own server RPC after it.
    final pull = refreshFromBackend();
    _loginPull = pull;
    _loginPullUserId = user.id;
    _loginPullStartedAt = DateTime.now();
    // Listener from the start, so a background pull can never surface
    // as an unhandled error before HomeShell consumes it.
    unawaited(pull.then((_) {}, onError: (Object _) {}));
    if (waitForFirstPull) await pull;
    notifyListeners();
    return LoginResult.success;
  }

  void _ensureLocalRoleProfile(AppUser user) {
    if (user.role == Role.teacher &&
        !teachers.any((t) => t.userId == user.id)) {
      teachers.add(
        TeacherProfile(
          userId: user.id,
          bio: '',
          qualifications: const [],
          certificates: const [],
          experienceYears: 0,
          courses: const [],
          monthlyFee: 0,
          timings: const [],
          referralCode: '',
          languages: const [],
        ),
      );
    }
    if (user.role == Role.student &&
        !students.any((s) => s.userId == user.id)) {
      students.add(
        StudentProfile(userId: user.id, age: 0, level: 'Beginner', course: ''),
      );
    }
  }

  /// Completes a login waiting on the authenticator code.
  Future<bool> verifyMfaLogin(String code) async {
    final user = _pendingMfaUser;
    final factorId = _pendingMfaFactorId;
    if (user == null || factorId == null) return false;
    if (!isValidTotpCode(code)) return false;
    try {
      final challenge = await supabase.mfaChallenge(factorId);
      final challengeId = challenge is Map ? challenge['id'] as String? : null;
      if (challengeId == null) return false;
      await supabase.mfaVerify(factorId, challengeId, code.trim());
    } catch (_) {
      return false;
    }
    final waitForFirstPull = _pendingMfaWaitForFirstPull;
    _pendingMfaUser = null;
    _pendingMfaFactorId = null;
    _pendingMfaWaitForFirstPull = false;
    user.mfaEnrolled = true;
    await _finishLogin(user, waitForFirstPull: waitForFirstPull);
    return true;
  }

  void cancelPendingMfaLogin() {
    _pendingMfaUser = null;
    _pendingMfaFactorId = null;
    _pendingMfaWaitForFirstPull = false;
    supabase.clearSession();
  }

  /// Ensures a Supabase Auth session for backend-only actions
  /// (authenticator enrollment, face-photo upload). The password is
  /// used once for sign-in and never stored.
  Future<bool> ensureBackendSession(String password) async {
    final me = currentUser;
    if (me == null || !AppConfig.hasBackend) return false;
    if (supabase.hasSession) return true;
    try {
      await supabase.signIn(me.email, password);
      if (supabase.authUserId != null) me.backendId = supabase.authUserId;
      return supabase.hasSession;
    } catch (_) {
      return false;
    }
  }

  Future<List<MfaFactor>> mfaFactors() async {
    if (!supabase.hasSession) return const [];
    try {
      return MfaFactor.listFromUserJson(await supabase.authUser());
    } catch (_) {
      return const [];
    }
  }

  /// Starts authenticator enrollment; returns the enrollment payload
  /// ({id, totp:{secret, uri, qr_code}}) or null on failure.
  Future<Map<String, dynamic>?> startMfaEnrollment() async {
    // Authenticator is teacher-only; students never enroll.
    if (currentUser?.role != Role.teacher) return null;
    if (!supabase.hasSession) return null;
    try {
      final res = await supabase.mfaEnrollTotp('HAMNA Academy app');
      return res is Map<String, dynamic> ? res : null;
    } catch (_) {
      return null;
    }
  }

  /// Confirms enrollment with the first authenticator code.
  Future<bool> confirmMfaEnrollment(String factorId, String code) async {
    if (currentUser?.role != Role.teacher) return false;
    if (!isValidTotpCode(code)) return false;
    try {
      final challenge = await supabase.mfaChallenge(factorId);
      final challengeId = challenge is Map ? challenge['id'] as String? : null;
      if (challengeId == null) return false;
      await supabase.mfaVerify(factorId, challengeId, code.trim());
    } catch (_) {
      return false;
    }
    currentUser?.mfaEnrolled = true;
    notifyListeners();
    return true;
  }

  Future<bool> disableMfa(String factorId) async {
    if (currentUser?.role != Role.teacher) return false;
    try {
      await supabase.mfaUnenroll(factorId);
    } catch (_) {
      return false;
    }
    final remaining = await mfaFactors();
    currentUser?.mfaEnrolled = verifiedTotpFactor(remaining) != null;
    notifyListeners();
    return true;
  }

  /// Verifies a code against the current factor (upgrades session to
  /// AAL2). Used before changing/resetting the authenticator.
  Future<bool> verifyCurrentMfaCode(String factorId, String code) async {
    if (currentUser?.role != Role.teacher) return false;
    if (!isValidTotpCode(code)) return false;
    try {
      final challenge = await supabase.mfaChallenge(factorId);
      final challengeId = challenge is Map ? challenge['id'] as String? : null;
      if (challengeId == null) return false;
      await supabase.mfaVerify(factorId, challengeId, code.trim());
      return true;
    } catch (_) {
      return false;
    }
  }

  /// Change/reset authenticator (teacher only): confirms the current
  /// code, removes the old factor, and starts a fresh enrollment.
  /// Returns the new enrollment payload or null on failure — the old
  /// factor is only removed after the current code is confirmed.
  Future<Map<String, dynamic>?> changeAuthenticator(
    String factorId,
    String currentCode,
  ) async {
    if (!canChangeAuthenticator(
      roleName: currentUser?.role.name ?? '',
      hasVerifiedFactor: true,
      currentCodeConfirmed: await verifyCurrentMfaCode(factorId, currentCode),
    )) {
      return null;
    }
    if (!await disableMfa(factorId)) return null;
    return startMfaEnrollment();
  }

  void logout() {
    _presenceTimer?.cancel();
    chatCounterparts.clear();
    studentPointsBalance = null;
    currentUser = null;
    _pendingMfaUser = null;
    _pendingMfaFactorId = null;
    _pendingMfaWaitForFirstPull = false;
    _loginPull = null;
    _loginPullUserId = null;
    _loginPullStartedAt = null;
    supabase.clearSession();
    notifyListeners();
  }

  /// Forgot password: requests a reset OTP via Supabase Auth.
  /// Returns null when no Teacher/Student account exists or the email
  /// service is not connected yet (setup required — never faked).
  Future<bool> requestPasswordReset(String email) async {
    // Backend-first: a cross-device account may not exist locally yet.
    if (AppConfig.hasBackend) return requestEmailOtp(email);
    return false;
  }

  /// Password reset with the emailed OTP.
  Future<bool> resetPassword(
    String email,
    String code,
    String newPassword,
  ) async {
    if (newPassword.trim().length < 6) return false;
    if (!await verifyEmailOtp(email, code)) return false;
    // OTP verify created a backend session: set the Auth password too.
    if (supabase.hasSession) {
      try {
        await supabase.updateAuthPassword(newPassword);
      } catch (_) {
        return false;
      }
    }
    final u = users
        .where((x) => x.email.toLowerCase() == email.trim().toLowerCase())
        .firstOrNull;
    if (u != null) {
      u.password = PasswordHasher.hash(u.email, newPassword);
      if (supabase.authUserId != null) u.backendId = supabase.authUserId;
    }
    notifyListeners();
    return true;
  }

  /// Change the signed-in user's password (Settings).
  Future<bool> changePassword(String newPassword) async {
    final me = currentUser;
    if (me == null || newPassword.trim().length < 6) return false;
    if (supabase.hasSession) {
      try {
        await supabase.updateAuthPassword(newPassword);
      } catch (_) {
        return false;
      }
    }
    me.password = PasswordHasher.hash(me.email, newPassword);
    notifyListeners();
    return true;
  }

  // ---------- email OTP verification (Supabase Auth) ----------
  /// Requests a 6-digit OTP for [email] from Supabase Auth. Returns true
  /// when the request was accepted by the backend. When Supabase is not
  /// configured this returns false and the UI shows setup required —
  /// no code is generated or displayed locally.
  Future<bool> requestEmailOtp(String email) async {
    if (!AppConfig.hasBackend) return false;
    try {
      await supabase.sendEmailOtp(email.trim());
      _otpEntries[email.trim().toLowerCase()] = _OtpEntry(
        code: '',
        expiresAt: DateTime.now().add(const Duration(minutes: 10)),
      );
      return true;
    } catch (e) {
      final msg = '$e';
      lastEmailOtpError =
          msg.contains('SocketException') ||
              msg.contains('Failed host lookup') ||
              msg.contains('TimeoutException')
          ? 'Internet connection problem. Check your connection and try again.'
          : msg.contains('429') || msg.contains('rate limit')
          ? 'Too many code requests. Please wait a minute and try again.'
          : msg.contains('invalid format')
          ? 'Please enter a valid email address.'
          : 'Could not send the code. Please try again.';
      return false;
    }
  }

  /// Synchronous guard used by UI to decide setup-required state.
  bool get emailOtpConnected => AppConfig.hasBackend;

  /// Verifies a code. Returns true only when the code matches, has not
  /// expired and the attempt limit was not exceeded. A successful check
  /// marks the email verified.
  /// Verifies an OTP with Supabase Auth. Without a configured backend
  /// verification cannot succeed (setup required).
  Future<bool> verifyEmailOtp(String email, String code) async {
    if (!AppConfig.hasBackend) return false;
    try {
      await supabase.verifyEmailOtp(email.trim(), code.trim());
    } catch (_) {
      return false;
    }
    final key = email.trim().toLowerCase();
    _otpEntries.remove(key);
    _verifiedEmails.add(key);
    for (final u in users) {
      if (u.email.toLowerCase() == key) {
        u.emailVerified = true;
        u.emailConfirmationPending = false;
        if (supabase.authUserId != null) u.backendId = supabase.authUserId;
        if (u.backendSyncPending && supabase.hasSession) {
          try {
            await _pushProfileDetails(u);
            u.backendSyncPending = false;
          } catch (e) {
            lastSyncError = 'Profile details sync pending: $e';
          }
        }
      }
    }
    notifyListeners();
    return true;
  }

  bool isEmailVerified(String email) =>
      _verifiedEmails.contains(email.trim().toLowerCase());

  bool get hasPendingOtp => _otpEntries.isNotEmpty;

  // ---------- live backend: registration, pull sync, write-through ----
  bool get hasBackendSession => AppConfig.hasBackend && supabase.hasSession;

  String? backendIdFor(String localId) {
    for (final u in users) {
      if (u.id == localId) return u.backendId;
    }
    return isBackendUuid(localId) ? localId : null;
  }

  String localIdForBackend(String backendId) {
    for (final u in users) {
      if (u.backendId == backendId || u.id == backendId) return u.id;
    }
    return backendId;
  }

  Future<void> _loadCourses() async {
    final rows = await supabase.select(
      'courses',
      query: 'select=id,name,slug&is_active=eq.true&order=sort_order',
    );
    if (rows is! List) return;
    for (final r in rows.whereType<Map>()) {
      final row = r.cast<String, dynamic>();
      _courseIdByBackendName['${row['name']}'] = '${row['id']}';
      _courseNameById['${row['id']}'] = appCourseName('${row['name']}');
    }
  }

  String? _courseIdFor(String appCourse) =>
      _courseIdByBackendName[backendCourseName(appCourse)];

  /// Warm the course-id cache while the registration form is being
  /// filled (courses are anon-readable, RLS courses_select), so the
  /// submit itself does not wait for this GET. Best-effort: the
  /// profile push still loads them if this did not finish.
  Future<void> prefetchCoursesForSignup() async {
    if (!AppConfig.hasBackend || _courseIdByBackendName.isNotEmpty) return;
    try {
      await _loadCourses();
    } catch (_) {
      // Offline now; submit path retries and reports honestly.
    }
  }

  /// Creates the Supabase Auth account for a locally-registered user
  /// (metadata {role, full_name} -> trigger creates profiles +
  /// teacher/student_profiles), then pushes profile details, the
  /// private contact number and teacher/student preferences.
  /// Never blocks local registration and never claims success it did
  /// not get: offline -> backendSyncPending (retried on next login);
  /// email confirmation on -> emailConfirmationPending, details pushed
  /// after the first confirmed login.
  Future<RegistrationBackendResult> syncRegistrationToBackend(
    AppUser user,
    String plainPassword,
  ) async {
    if (!AppConfig.hasBackend) {
      user.backendSyncPending = true;
      notifyListeners();
      return RegistrationBackendResult.notConfigured;
    }
    try {
      final res = await supabase.signUp(
        user.email,
        plainPassword,
        metadata: {'role': user.role.name, 'full_name': user.name},
      );
      final outcome = parseSignUpResponse(res);
      if (outcome.alreadyRegistered) {
        user.backendSyncPending = true;
        lastSyncError =
            'A backend account already exists for this email; log in to link it.';
        notifyListeners();
        return RegistrationBackendResult.alreadyRegistered;
      }
      if (outcome.userId != null) user.backendId = outcome.userId;
      if (!outcome.hasSession || !supabase.hasSession) {
        user.emailConfirmationPending = true;
        user.backendSyncPending = true;
        notifyListeners();
        return RegistrationBackendResult.emailConfirmationPending;
      }
      await _pushProfileDetails(user);
      await flushPendingTeacherDocuments(user);
      user.backendSyncPending = false;
      user.emailConfirmationPending = false;
      _notify(
        user.id,
        'Welcome to HAMNA International Quran Academy',
        user.role == Role.teacher
            ? tr(kTeacherWelcomeNotificationBody)
            : 'Your account is ready. Book a free trial class to get started.',
      );
      // No client welcome email: the Supabase Auth confirmation email
      // carries the welcome and verification code. Other app-event
      // email belongs to the backend outbox, so this must not create a
      // second, duplicate welcome message or claim one was sent.
      notifyListeners();
      return RegistrationBackendResult.synced;
    } catch (e) {
      user.backendSyncPending = true;
      lastSyncError = 'Backend registration pending (will retry): $e';
      notifyListeners();
      return RegistrationBackendResult.pendingRetry;
    }
  }

  /// Pushes profiles details + profile_contacts (own number only) +
  /// teacher_profiles/student_profiles preferences for [user].
  /// Requires a backend session for that same user.
  Future<void> _pushProfileDetails(AppUser user) async {
    final bid = user.backendId ?? supabase.authUserId;
    if (bid == null || !supabase.hasSession) {
      throw StateError('No backend session for profile sync.');
    }
    user.backendId = bid;
    // Independent rows (all keyed by the trigger-created profile id):
    // run them together instead of paying a round trip each. Same
    // calls, same checks, same errors — only the waiting changes.
    final contact = contactRow(bid, user.phoneNumber);
    final results = await Future.wait<dynamic>([
      supabase.updateReturning(
        'profiles',
        'id=eq.$bid',
        profileDetailsRow(user),
      ),
      if (contact != null)
        supabase.upsert('profile_contacts', contact, onConflict: 'user_id'),
      if (_courseIdByBackendName.isEmpty)
        _loadCourses().catchError((_) {
          /* course links are best-effort here */
        }),
    ]);
    if (_rows(results.first).isEmpty) {
      throw StateError('Backend profile row missing for this account.');
    }
    if (user.role == Role.teacher) {
      final t = teachers.where((x) => x.userId == user.id).firstOrNull;
      if (t != null) {
        final teacherRow = await supabase.updateReturning(
          'teacher_profiles',
          'user_id=eq.$bid',
          teacherProfileDetailsRow(t, user),
        );
        if (_rows(teacherRow).isEmpty) {
          throw StateError('Backend teacher profile row missing.');
        }
        // Referral code: the backend assigns/keeps it (name-based for a
        // new teacher, the existing code untouched otherwise). No direct
        // upsert here any more — that could overwrite a backend code or
        // fail this whole profile push on a code another account holds.
        await _syncTeacherReferral(user);
        final selectedCourseIds = <String>{};
        var allCoursesResolved = true;
        for (final course in t.courses) {
          final cid = _courseIdFor(course);
          if (cid == null) {
            allCoursesResolved = false;
            continue;
          }
          selectedCourseIds.add(cid);
        }
        // One upsert per course (NOT one batch: the backend Aalim
        // guard would reject a whole batch over a single unapproved
        // Aalim course), but all together instead of one by one.
        await Future.wait([
          for (final cid in selectedCourseIds)
            supabase
                .upsert('teacher_courses', {
                  'teacher_id': bid,
                  'course_id': cid,
                }, onConflict: 'teacher_id,course_id')
                .catchError((_) {
                  // Aalim courses link only after the Aalim certificate
                  // is approved (backend guard); other courses still sync.
                  return null;
                }),
        ]);
        // Multi-select edits: remove courses the teacher deselected.
        // Skipped if any selected course could not be resolved, so a
        // failed course load can never wipe existing links.
        if (allCoursesResolved && selectedCourseIds.isNotEmpty) {
          try {
            await supabase.delete(
              'teacher_courses',
              'teacher_id=eq.$bid&course_id=not.in.(${selectedCourseIds.join(',')})',
            );
          } catch (_) {
            // Best-effort; links re-sync on the next profile push.
          }
        }
      }
    } else {
      final s = students.where((x) => x.userId == user.id).firstOrNull;
      if (s != null) {
        // preferred_course_id stays dual-written (first chosen course)
        // for older screens/RPCs; student_courses holds the full list.
        final wanted = orderedWantedCourses(s.displayWantedCourses);
        final row = studentProfileDetailsRow(
          s,
          user,
          _courseIdFor(wanted.firstOrNull ?? s.course),
        );
        List<Map<String, dynamic>> sp;
        try {
          sp = _rows(
            await supabase.updateReturning(
              'student_profiles',
              'user_id=eq.$bid',
              row,
            ),
          );
        } catch (_) {
          // Backend not migrated yet (no study_category): signup must
          // still work; the category re-syncs on a later profile push.
          row.remove('study_category');
          sp = _rows(
            await supabase.updateReturning(
              'student_profiles',
              'user_id=eq.$bid',
              row,
            ),
          );
        }
        if (sp.isEmpty) {
          throw StateError('Backend student profile row missing.');
        }
        await _pushStudentCourses(bid, wanted);
        await _syncStudentReferral(user);
      }
    }
  }

  /// Full wanted-course list -> student_courses. Best-effort (a
  /// not-yet-migrated backend must not break signup) and never wipes:
  /// an empty or partly-unresolved local list deletes nothing.
  Future<void> _pushStudentCourses(String bid, List<String> wanted) async {
    if (wanted.isEmpty) return;
    final ids = <String>{};
    var allResolved = true;
    for (final course in wanted) {
      final cid = _courseIdFor(course);
      if (cid == null) {
        allResolved = false;
      } else {
        ids.add(cid);
      }
    }
    if (ids.isEmpty) return;
    try {
      await Future.wait([
        for (final cid in ids)
          supabase.upsert('student_courses', {
            'student_id': bid,
            'course_id': cid,
          }, onConflict: 'student_id,course_id'),
      ]);
      if (allResolved) {
        await supabase.delete(
          'student_courses',
          'student_id=eq.$bid&course_id=not.in.(${ids.join(',')})',
        );
      }
    } catch (_) {
      // Re-syncs on the next profile push once the backend is ready.
    }
  }

  /// student_courses rows the signed-in user may read (RLS: own, or
  /// a teacher's assigned/trial students), as app names by student.
  Future<Map<String, List<String>>> _pullStudentCourses(
    Iterable<String> studentBackendIds,
  ) async {
    final ids = studentBackendIds.where((e) => e.isNotEmpty).toSet();
    if (ids.isEmpty) return {};
    try {
      final rows = _rows(
        await supabase.select(
          'student_courses',
          query:
              'select=student_id,course_id'
              '&student_id=in.(${ids.join(',')})',
        ),
      );
      final byStudent = <String, List<String>>{};
      for (final r in rows) {
        final name = _courseNameById['${r['course_id']}'];
        if (name != null) {
          byStudent.putIfAbsent('${r['student_id']}', () => []).add(name);
        }
      }
      return {
        for (final e in byStudent.entries) e.key: orderedWantedCourses(e.value),
      };
    } catch (_) {
      return {}; // not migrated yet / offline: keep local choices
    }
  }

  void _queueWrite(String key) => pendingBackendWrites.add(key);

  /// Fire-and-forget write-through: local state is already updated;
  /// failures are captured in lastSyncError + pendingBackendWrites.
  void _fireWrite(String key, Future<void> Function() op) {
    if (!hasBackendSession) {
      _queueWrite(key);
      return;
    }
    unawaited(
      op()
          .then((_) {
            pendingBackendWrites.remove(key);
            notifyListeners();
          })
          .catchError((Object e) {
            _queueWrite(key);
            lastSyncError = 'Backend write pending ($key): $e';
            notifyListeners();
          }),
    );
  }

  List<BackendRow> _rows(dynamic res) => res is List
      ? res.whereType<Map>().map((r) => r.cast<String, dynamic>()).toList()
      : const [];

  Future<void> _ensureDisplayUsers(Set<String> backendIds) async {
    final missing = backendIds
        .where(
          (id) =>
              id.isNotEmpty &&
              !users.any((u) => u.backendId == id || u.id == id),
        )
        .toList();
    if (missing.isEmpty) return;
    try {
      final rows = _rows(
        await supabase.select(
          'user_display_names',
          query:
              'select=id,full_name,profile_picture_path,role'
              '&id=in.(${missing.join(',')})',
        ),
      );
      for (final r in rows) {
        if (!users.any((u) => u.id == '${r['id']}')) {
          users.add(displayUserFromRow(r));
        }
      }
    } catch (_) {
      // Names are cosmetic; ids still resolve to themselves.
    }
  }

  /// Pull sync from Supabase into the local cache: approved/live
  /// teachers for browse (no phone numbers), own profile, trials,
  /// classes, attendance, notifications, conversations+messages,
  /// complaints, support, reviews, payments, teacher subscription,
  /// withdrawals and masked bank accounts. Offline/failure keeps the
  /// local cache and sets [lastSyncError]; returns true only when
  /// every section succeeded.
  Future<bool> refreshFromBackend({bool reuseLoginPull = false}) async {
    final me = currentUser;
    if (me == null || !hasBackendSession) {
      lastSyncError = 'Not signed in to the backend; showing local data.';
      notifyListeners();
      return false;
    }
    if (reuseLoginPull && _loginPull != null) {
      final pull = _loginPull!;
      final sameUser = _loginPullUserId == me.id;
      final fresh =
          _loginPullStartedAt != null &&
          DateTime.now().difference(_loginPullStartedAt!) <
              const Duration(minutes: 5);
      _loginPull = null;
      _loginPullUserId = null;
      _loginPullStartedAt = null;
      // Same pull, whether still running behind Home or already
      // finished for a first login. A failed pull falls through to
      // a real retry below, as the old second Home pull would have.
      if (sameUser && fresh && await pull) return true;
    }
    if (syncingFromBackend) return false;
    final myBid = me.backendId ?? supabase.authUserId;
    if (myBid == null) {
      lastSyncError = 'Backend session incomplete; please log in again.';
      notifyListeners();
      return false;
    }
    me.backendId = myBid;
    syncingFromBackend = true;
    notifyListeners();
    final errors = <String>[];
    // Sections are QUEUED, not run on the spot: runQueuedSections()
    // runs everything queued since the last barrier concurrently.
    // Barriers stay only where data really depends on earlier data
    // (own profile/timezone, then teachers+assignments so backend
    // ids resolve); every later section touches its own lists, and
    // _ensureDisplayUsers re-checks ids after its await, so shared
    // display users cannot be added twice. One section failing
    // still never stops the others.
    final queued = <Future<void> Function()>[];
    Future<void> section(String name, Future<void> Function() fn) async {
      queued.add(() async {
        try {
          await fn();
        } catch (e) {
          errors.add('$name: $e');
        }
      });
    }

    Future<void> runQueuedSections() async {
      final batch = List.of(queued);
      queued.clear();
      await Future.wait(batch.map((run) => run()));
      // Show this stage on Home straight away, not at the very end.
      notifyListeners();
    }

    if (_courseIdByBackendName.isEmpty) {
      try {
        await _loadCourses();
      } catch (e) {
        syncingFromBackend = false;
        lastSyncError = 'Backend unreachable; showing saved local data. ($e)';
        notifyListeners();
        return false;
      }
    } else {
      // Already prefetched (login screen) or loaded this session:
      // refresh the id/name maps in the background, do not gate the
      // whole pull on a list we already have.
      unawaited(_loadCourses().catchError((Object _) {}));
    }

    await section('profile', () async {
      final rows = _rows(
        await supabase.select(
          'profiles',
          query: 'select=*&id=eq.$myBid&limit=1',
        ),
      );
      if (rows.isNotEmpty) {
        final r = rows.first;
        if ('${r['full_name']}'.isNotEmpty) me.name = '${r['full_name']}';
        if ('${r['country'] ?? ''}'.isNotEmpty) me.country = '${r['country']}';
        if ('${r['timezone'] ?? ''}'.isNotEmpty) {
          me.timezone = '${r['timezone']}';
        }
        me.gender = genderFromBackend(r['gender']);
        if ('${r['public_id'] ?? ''}'.isNotEmpty) {
          me.publicId = '${r['public_id']}';
        }
        me.lastSeenAt = DateTime.tryParse('${r['last_seen_at'] ?? ''}');
        me.suspended = accountStatusBlocksLogin(r['account_status']);
        if (r['account_status'] is String &&
            (r['account_status'] as String).isNotEmpty) {
          me.accountStatus = r['account_status'] as String;
        }
        if (r['email_verified_at'] != null) me.emailVerified = true;
      }
      final contacts = _rows(
        await supabase.select(
          'profile_contacts',
          query:
              'select=phone_country_code,phone_number'
              '&user_id=eq.$myBid&limit=1',
        ),
      );
      if (contacts.isNotEmpty) {
        me.phoneNumber =
            '${contacts.first['phone_country_code']} ${contacts.first['phone_number']}';
      }
      if (me.role == Role.teacher) {
        final rows2 = _rows(
          await supabase.select(
            'teacher_profiles',
            query: 'select=*&user_id=eq.$myBid&limit=1',
          ),
        );
        final tc = _rows(
          await supabase.select(
            'teacher_courses',
            query: 'select=course_id&teacher_id=eq.$myBid',
          ),
        );
        final courses = tc
            .map((r) => _courseNameById['${r['course_id']}'] ?? '')
            .where((c) => c.isNotEmpty)
            .toList();
        if (rows2.isNotEmpty) {
          final synced = teacherProfileFromOwnRow(rows2.first, me.id, courses);
          final existing = teachers.where((t) => t.userId == me.id).firstOrNull;
          if (existing == null) {
            teachers.add(synced);
          } else {
            existing
              ..headline = synced.headline
              ..bio = synced.bio.isNotEmpty ? synced.bio : existing.bio
              ..qualifications = synced.qualifications.isNotEmpty
                  ? synced.qualifications
                  : existing.qualifications
              ..skills = synced.skills
              ..languages = synced.languages.isNotEmpty
                  ? synced.languages
                  : existing.languages
              ..experienceYears = synced.experienceYears
              ..monthlyFee = synced.monthlyFee > 0
                  ? synced.monthlyFee
                  : existing.monthlyFee
              ..courses = courses.isNotEmpty ? courses : existing.courses
              ..status = synced.status
              ..isLive = synced.isLive
              // teacher_profiles may not carry the computed tick; an
              // absent column must not wipe a dashboard-confirmed one.
              ..hasBlueTick = rows2.first['has_blue_tick'] is bool
                  ? rows2.first['has_blue_tick'] as bool
                  : existing.hasBlueTick
              ..identityVerificationStatus = synced.identityVerificationStatus
              ..faceVerificationStatus = synced.faceVerificationStatus
              ..faceVerified = synced.faceVerified
              ..faceVerificationPhotoPath = synced.faceVerificationPhotoPath;
          }
        }
        // Own referral code: ensure one exists (a teacher account with
        // no referral_codes row used to show a blank code forever),
        // keeping any code the backend already holds exactly as it is.
        await _syncTeacherReferral(me);
      } else {
        final rows2 = _rows(
          await supabase.select(
            'student_profiles',
            query: 'select=*&user_id=eq.$myBid&limit=1',
          ),
        );
        if (rows2.isNotEmpty) {
          final course =
              _courseNameById['${rows2.first['preferred_course_id']}'] ?? '';
          final ownWanted =
              (await _pullStudentCourses([myBid]))[myBid] ?? const <String>[];
          final synced = studentProfileFromOwnRow(
            rows2.first,
            me.id,
            course,
            wantedCourses: ownWanted,
          );
          final existing = students.where((s) => s.userId == me.id).firstOrNull;
          if (existing == null) {
            students.add(synced);
          } else {
            existing
              ..age = synced.age > 0 ? synced.age : existing.age
              ..course = course.isNotEmpty ? course : existing.course
              ..teacherGenderPreference = synced.teacherGenderPreference
              ..preferredLanguage = synced.preferredLanguage
              ..preferredTiming = synced.preferredTiming
              ..monthlyBudget = synced.monthlyBudget > 0
                  ? synced.monthlyBudget
                  : existing.monthlyBudget
              // An empty backend list never wipes local choices.
              ..wantedCourses = ownWanted.isNotEmpty
                  ? ownWanted
                  : existing.wantedCourses
              ..studyCategory = synced.studyCategory ?? existing.studyCategory;
          }
        }
        await _syncStudentReferral(me);
      }
    });

    await runQueuedSections(); // own profile/timezone first

    await section('teachers', () async {
      final rows = _rows(
        await supabase.select('teacher_public_profiles', query: 'select=*'),
      );
      final tc = _rows(
        await supabase.select(
          'teacher_courses',
          query: 'select=teacher_id,course_id',
        ),
      );
      final coursesByTeacher = <String, List<String>>{};
      for (final r in tc) {
        final name = _courseNameById['${r['course_id']}'];
        if (name != null) {
          coursesByTeacher
              .putIfAbsent('${r['teacher_id']}', () => [])
              .add(name);
        }
      }
      final liveIds = <String>{};
      for (final r in rows) {
        final bid = '${r['user_id']}';
        liveIds.add(bid);
        if (bid == myBid) continue;
        final courses = coursesByTeacher[bid] ?? const <String>[];
        final existingUser = users
            .where((u) => u.backendId == bid || u.id == bid)
            .firstOrNull;
        if (existingUser == null) {
          users.add(userFromTeacherPublicRow(r));
        } else {
          existingUser
            ..backendId = bid
            ..accountStatus = '${r['account_status'] ?? ''}'.isEmpty
                ? 'active'
                : '${r['account_status']}'
            ..name = '${r['full_name']}'
            ..country = '${r['country'] ?? existingUser.country}'
            ..gender = genderFromBackend(r['gender'])
            ..profilePhoto = '${r['profile_picture_path'] ?? ''}'.isEmpty
                ? existingUser.profilePhoto
                : '${r['profile_picture_path']}'
            ..publicId = '${r['public_id'] ?? ''}'.isEmpty
                ? existingUser.publicId
                : '${r['public_id']}';
          // Never overwrite email/phone from a public row: it has none.
        }
        final localId = localIdForBackend(bid);
        final synced = teacherProfileFromPublicRow(r, courses);
        final existing = teachers.where((t) => t.userId == localId).firstOrNull;
        if (existing == null) {
          synced.userId == localId
              ? teachers.add(synced)
              : teachers.add(
                  TeacherProfile(
                    userId: localId,
                    headline: synced.headline,
                    bio: synced.bio,
                    qualifications: synced.qualifications,
                    certificates: const [],
                    experienceYears: synced.experienceYears,
                    courses: synced.courses,
                    monthlyFee: synced.monthlyFee,
                    timings: const [],
                    status: TeacherStatus.approved,
                    isLive: synced.isLive,
                    rating: synced.rating,
                    reviewsCount: synced.reviewsCount,
                    referralCode: '',
                    languages: synced.languages,
                    skills: synced.skills,
                    profilePhoto: synced.profilePhoto,
                    hasBlueTick: synced.hasBlueTick,
                  ),
                );
        } else {
          existing
            ..headline = synced.headline
            ..bio = synced.bio
            ..qualifications = synced.qualifications
            ..skills = synced.skills
            ..languages = synced.languages
            ..experienceYears = synced.experienceYears
            ..monthlyFee = synced.monthlyFee
            ..courses = courses.isNotEmpty ? courses : existing.courses
            ..status = TeacherStatus.approved
            ..isLive = synced.isLive
            ..rating = synced.rating
            ..reviewsCount = synced.reviewsCount
            ..profilePhoto = synced.profilePhoto ?? existing.profilePhoto
            ..hasBlueTick = synced.hasBlueTick;
        }
      }
      // Duty hours (teacher_availability) for browse + own profile.
      await _pullTeacherDuty({...liveIds, myBid});
      // A synced teacher no longer approved/live disappears from browse.
      for (final t in teachers) {
        final bid = backendIdFor(t.userId);
        if (bid != null &&
            bid != myBid &&
            !liveIds.contains(bid) &&
            t.status == TeacherStatus.approved) {
          t.status = TeacherStatus.pending;
          t.isLive = false;
        }
      }
    });

    await section('assignments', () async {
      final rows = _rows(
        await supabase.select(
          'teacher_student_assignments',
          query:
              'select=*&status=eq.active'
              '&or=(teacher_id.eq.$myBid,student_id.eq.$myBid)',
        ),
      );
      await _ensureDisplayUsers({
        for (final r in rows) ...['${r['teacher_id']}', '${r['student_id']}'],
      });
      for (final r in rows) {
        final studentLocal = localIdForBackend('${r['student_id']}');
        final teacherLocal = localIdForBackend('${r['teacher_id']}');
        var sp = students.where((s) => s.userId == studentLocal).firstOrNull;
        if (sp == null) {
          sp = StudentProfile(
            userId: studentLocal,
            age: 0,
            level: 'Beginner',
            course: _courseNameById['${r['course_id']}'] ?? '',
          );
          students.add(sp);
        }
        sp.teacherId = teacherLocal;
        // The backend row is the fee: its id is what the student app
        // sends to Stripe (amount resolved server-side), and a null
        // backend fee/classes clears any stale local copy.
        sp.assignmentBackendId = '${r['id']}';
        final course = _courseNameById['${r['course_id']}'];
        if (course != null) sp.course = course;
        sp.teacherSetFee = r['fee_amount_cents'] is num
            ? dollarsFromCents(r['fee_amount_cents'])
            : null;
        sp.feeClassesPerWeek = r['classes_per_week'] is num
            ? (r['classes_per_week'] as num).toInt()
            : null;
      }
      // Signed-in student with no active assignment row: a cancelled
      // or removed fee must not stay payable from the local cache.
      // (Only after the select above succeeded; offline keeps cache.)
      if (me.role == Role.student &&
          !rows.any((r) => '${r['student_id']}' == myBid)) {
        final mine = students.where((x) => x.userId == me.id).firstOrNull;
        if (mine != null) {
          mine
            ..assignmentBackendId = null
            ..teacherSetFee = null
            ..feeClassesPerWeek = null;
        }
      }
      // What each assigned student asked to study (RLS allows the
      // assigned teacher; empty results keep whatever is local).
      final wantedByStudent = await _pullStudentCourses(
        rows.map((r) => '${r['student_id']}'),
      );
      var categories = <String, String?>{};
      try {
        final ids = rows.map((r) => '${r['student_id']}').toSet();
        if (ids.isNotEmpty) {
          final profiles = _rows(
            await supabase.select(
              'student_profiles',
              query:
                  'select=user_id,study_category'
                  '&user_id=in.(${ids.join(',')})',
            ),
          );
          categories = {
            for (final r in profiles)
              '${r['user_id']}': studyCategoryOrNull(r['study_category']),
          };
        }
      } catch (_) {
        categories = {};
      }
      for (final r in rows) {
        final sp = students
            .where((x) => x.userId == localIdForBackend('${r['student_id']}'))
            .firstOrNull;
        if (sp == null) continue;
        final wanted = wantedByStudent['${r['student_id']}'];
        if (wanted != null && wanted.isNotEmpty) sp.wantedCourses = wanted;
        sp.studyCategory = categories['${r['student_id']}'] ?? sp.studyCategory;
      }
    });

    await runQueuedSections(); // teachers + assignments together

    await section('trials', () async {
      final rows = _rows(
        await supabase.select(
          'trial_bookings',
          query:
              'select=*&or=(student_id.eq.$myBid,teacher_id.eq.$myBid)'
              '&order=scheduled_at.desc',
        ),
      );
      await _ensureDisplayUsers({
        for (final r in rows) ...['${r['teacher_id']}', '${r['student_id']}'],
      });
      mergeSynced(
        trials,
        rows
            .map((r) => trialFromRow(r, localIdForBackend, _courseNameById))
            .toList(),
        (t) => t.backendId,
        (t) => t.id,
      );
    });

    await section('classes', () async {
      final rows = _rows(
        await supabase.select(
          'class_sessions',
          query:
              'select=*&or=(student_id.eq.$myBid,teacher_id.eq.$myBid)'
              '&order=scheduled_start.desc&limit=200',
        ),
      );
      await _ensureDisplayUsers({
        for (final r in rows) ...['${r['teacher_id']}', '${r['student_id']}'],
      });
      mergeSynced(
        classes,
        rows
            .map(
              (r) => classFromRow(
                r,
                localIdForBackend,
                _courseNameById,
                me.timezone,
              ),
            )
            .toList(),
        (c) => c.backendId,
        (c) => c.id,
      );
      // A local-only card for a session that is already on the server
      // (same teacher/student/start) is a duplicate: drop it, the
      // synced card (with backendId, so Join works) stays.
      classes.removeWhere(
        (c) =>
            c.backendId == null &&
            classes.any(
              (x) =>
                  x.backendId != null &&
                  x.teacherId == c.teacherId &&
                  x.studentId == c.studentId &&
                  x.dateTime.millisecondsSinceEpoch ==
                      c.dateTime.millisecondsSinceEpoch,
            ),
      );
      // Backfill any remaining local-only classes to the server.
      for (final c in classes.where((c) => c.backendId == null).toList()) {
        try {
          await _pushClass(c);
        } catch (e) {
          pendingBackendWrites.add('class:${c.id}');
          lastSyncError = 'Class sync pending: $e';
        }
      }
      final att = _rows(
        await supabase.select(
          'attendance_records',
          query: 'select=*&or=(student_id.eq.$myBid,teacher_id.eq.$myBid)',
        ),
      );
      for (final r in att) {
        final cls = classes
            .where((c) => c.backendId == '${r['session_id']}')
            .firstOrNull;
        if (cls != null) {
          cls.attendance = attendanceFromBackend(r['status']);
          cls.attended = cls.attendance == AttendanceStatus.attended;
          if ('${r['notes'] ?? ''}'.isNotEmpty) cls.notes = '${r['notes']}';
        }
      }
    });

    await section('notifications', () async {
      final rows = _rows(
        await supabase.select(
          'notifications',
          query: 'select=*&user_id=eq.$myBid&order=created_at.desc&limit=100',
        ),
      );
      mergeSynced(
        notifications,
        rows.map((r) => notificationFromRow(r, me.id)).toList(),
        (n) => n.backendId,
        (n) => n.id,
      );
    });

    await section('chat', () async {
      await touchPresence(notify: false);
      await _refreshChatCounterparts(notify: false);
      final rows = _rows(
        await supabase.select(
          'conversations',
          query: 'select=*&or=(student_id.eq.$myBid,teacher_id.eq.$myBid)',
        ),
      );
      await _ensureDisplayUsers({
        for (final r in rows) ...['${r['teacher_id']}', '${r['student_id']}'],
      });
      final syncedConvs = rows.map((r) {
        final otherBid = '${r['teacher_id']}' == myBid
            ? '${r['student_id']}'
            : '${r['teacher_id']}';
        final other = users
            .where((u) => u.backendId == otherBid || u.id == otherBid)
            .firstOrNull;
        return conversationFromRow(r, localIdForBackend, other?.name ?? '');
      }).toList();
      mergeSynced(conversations, syncedConvs, (c) => c.backendId, (c) => c.id);
      if (rows.isNotEmpty) {
        final ids = rows.map((r) => '${r['id']}').join(',');
        final msgs = _rows(
          await supabase.select(
            'messages',
            query:
                'select=*&conversation_id=in.($ids)'
                '&order=created_at.asc&limit=500',
          ),
        );
        mergeSynced(
          messages,
          msgs
              .map(
                (r) => messageFromRow(
                  r,
                  localIdForBackend,
                  '${r['conversation_id']}',
                ),
              )
              .toList(),
          (m) => m.backendId,
          (m) => m.id,
        );
      }
    });

    await section('complaints', () async {
      final rows = _rows(
        await supabase.select(
          'complaints',
          query: 'select=*&reporter_id=eq.$myBid&order=created_at.desc',
        ),
      );
      mergeSynced(
        complaints,
        rows.map((r) => complaintFromRow(r, localIdForBackend)).toList(),
        (c) => c.backendId,
        (c) => c.id,
      );
    });

    await section('support', () async {
      final rows = _rows(
        await supabase.select(
          'support_sessions',
          query: 'select=*&requester_id=eq.$myBid&order=created_at.desc',
        ),
      );
      mergeSynced(
        supportSessions,
        rows.map((r) => supportSessionFromRow(r, me.id)).toList(),
        (s) => s.backendId,
        (s) => s.id,
      );
      if (rows.isNotEmpty) {
        final ids = rows.map((r) => '${r['id']}').join(',');
        final msgs = _rows(
          await supabase.select(
            'support_messages',
            query: 'select=*&session_id=in.($ids)&order=created_at.asc',
          ),
        );
        for (final r in msgs) {
          final session = supportSessions
              .where((s) => s.backendId == '${r['session_id']}')
              .firstOrNull;
          if (session == null) continue;
          final msg = supportMessageFromRow(r, myBid);
          if (!session.messages.any((m) => m.backendId == msg.backendId)) {
            session.messages.add(msg);
          }
        }
        for (final s in supportSessions) {
          s.messages.sort((a, b) => a.time.compareTo(b.time));
        }
      }
    });

    await section('pointsTickets', () async {
      final settings = _rows(
        await supabase.select(
          'chat_settings',
          query: 'select=*&id=eq.1&limit=1',
        ),
      );
      if (settings.isNotEmpty) {
        final r = settings.first;
        freeTeacherPoints = (r['free_points'] as num?)?.toInt() ?? 100;
        dailyRewardPoints = (r['daily_reward_points'] as num?)?.toInt() ?? 10;
        chatOpeningCost = (r['chat_opening_cost'] as num?)?.toInt() ?? 10;
        chatMessageLimit = (r['message_limit'] as num?)?.toInt() ?? 6;
        chatAutoCloseHours = (r['auto_close_hours'] as num?)?.toInt() ?? 24;
      }
      final pkgs = _rows(
        await supabase.select(
          'points_packages',
          query: 'select=*&is_active=eq.true&order=sort_order.asc',
        ),
      );
      pointsPackages
        ..clear()
        ..addAll(pkgs.map(pointsPackageFromRow));
      final reqPkgs = _rows(
        await supabase.select(
          'request_points_packages',
          query: 'select=*&is_active=eq.true&order=sort_order.asc',
        ),
      );
      requestPointsPackages = reqPkgs.map(pointsPackageFromRow).toList();
      if (currentUser?.role == Role.teacher) {
        final wallet = _rows(
          await supabase.select(
            'teacher_points_wallets',
            query: 'select=balance&teacher_id=eq.$myBid&limit=1',
          ),
        );
        pointsBalance = wallet.isEmpty
            ? 0
            : (wallet.first['balance'] as num?)?.toInt() ?? 0;
        final txns = _rows(
          await supabase.select(
            'points_transactions',
            query:
                'select=*&teacher_id=eq.$myBid&order=created_at.desc&limit=200',
          ),
        );
        pointsTransactions
          ..clear()
          ..addAll(txns.map(pointsTransactionFromRow));
        try {
          final w = await supabase.rpc('my_points_wallet', {});
          if (w is Map) {
            dailyRewardPoints =
                (w['daily_reward_points'] as num?)?.toInt() ??
                dailyRewardPoints;
            dailyRewardClaimedToday = w['daily_reward_claimed_today'] == true;
          }
        } catch (_) {}
      }
      final tickets = _rows(
        await supabase.select(
          'support_tickets',
          query: 'select=*&order=created_at.desc&limit=200',
        ),
      );
      final history = _rows(
        await supabase.select(
          'support_ticket_history',
          query: 'select=*&order=created_at.asc&limit=500',
        ),
      );
      supportTickets
        ..clear()
        ..addAll(
          tickets.map(
            (r) => supportTicketFromRow(
              r,
              history: history
                  .where((h) => '${h['ticket_id']}' == '${r['id']}')
                  .map(
                    (h) =>
                        '${h['action']}${h['note'] == null ? '' : ': ${h['note']}'}',
                  )
                  .toList(),
            ),
          ),
        );
    });

    await section('reviews', () async {
      final published = _rows(
        await supabase.select(
          'reviews',
          query:
              'select=*&direction=eq.student_to_teacher'
              '&status=eq.published&order=created_at.desc&limit=200',
        ),
      );
      final mine = _rows(
        await supabase.select(
          'reviews',
          query: 'select=*&or=(reviewer_id.eq.$myBid,reviewee_id.eq.$myBid)',
        ),
      );
      final all = [...published, ...mine];
      await _ensureDisplayUsers({
        for (final r in all) ...['${r['reviewer_id']}', '${r['reviewee_id']}'],
      });
      mergeSynced(
        reviews,
        all
            .where((r) => r['direction'] == 'student_to_teacher')
            .map((r) => reviewFromRow(r, localIdForBackend))
            .toList(),
        (r) => r.backendId,
        (r) => r.id,
      );
      for (final r in all.where(
        (r) =>
            r['direction'] == 'teacher_to_student' &&
            '${r['reviewee_id']}' == myBid,
      )) {
        if (studentFeedback.any((f) => f.id == '${r['id']}')) continue;
        studentFeedback.add(
          StudentFeedback(
            id: '${r['id']}',
            teacherId: localIdForBackend('${r['reviewer_id']}'),
            studentId: me.id,
            stars: (r['rating'] as num?)?.toDouble() ?? 0,
            text: '${r['comment'] ?? ''}',
            date: DateTime.tryParse('${r['created_at']}') ?? DateTime.now(),
          ),
        );
      }
    });

    await section('payments', () async {
      final ledgerByPayment = <String, BackendRow>{};
      if (me.role == Role.teacher) {
        final ledger = _rows(
          await supabase.select(
            'earnings_ledger',
            query:
                'select=payment_id,net_cents,bank_cutting_cents,'
                'academy_cutting_cents&teacher_id=eq.$myBid',
          ),
        );
        for (final r in ledger) {
          if (r['payment_id'] != null) {
            ledgerByPayment['${r['payment_id']}'] = r;
          }
        }
      }
      final rows = _rows(
        await supabase.select(
          'payments',
          query:
              'select=*&or=(payer_id.eq.$myBid,teacher_id.eq.$myBid)'
              '&order=created_at.desc&limit=200',
        ),
      );
      await _ensureDisplayUsers({
        for (final r in rows) ...[
          '${r['payer_id']}',
          if (r['teacher_id'] != null) '${r['teacher_id']}',
        ],
      });
      mergeSynced(
        payments,
        rows.map((r) {
          final ledger = ledgerByPayment['${r['id']}'];
          return paymentFromRow(
            r,
            localIdForBackend,
            teacherShare: ledger == null
                ? 0
                : dollarsFromCents(ledger['net_cents']),
            academyCommission: ledger == null
                ? 0
                : dollarsFromCents(ledger['academy_cutting_cents']) +
                      dollarsFromCents(ledger['bank_cutting_cents']),
          );
        }).toList(),
        (p) => p.backendId,
        (p) => p.id,
      );
    });

    await section('cards', refreshSavedCards);

    if (me.role == Role.teacher) {
      // The global activation banner must not wait for My Documents
      // to be opened before it learns a submission or correction.
      await section('teacherDocuments', refreshTeacherDocuments);
      await section('subscription', () async {
        final plans = _rows(
          await supabase.select(
            'teacher_subscription_plans',
            query: 'select=id,name,slug,amount_cents',
          ),
        );
        final planById = {for (final p in plans) '${p['id']}': p};
        final rows = _rows(
          await supabase.select(
            'teacher_subscriptions',
            query:
                'select=*&teacher_id=eq.$myBid&order=expires_at.desc&limit=1',
          ),
        );
        if (rows.isNotEmpty) {
          final synced = subscriptionFromRow(
            rows.first,
            planById['${rows.first['plan_id']}'],
            me.id,
          );
          teacherSubscriptions.removeWhere((s) => s.teacherId == me.id);
          teacherSubscriptions.add(synced);
        }
      });
      await section('teacherDashboard', () async {
        final dash = await supabase.rpc('my_teacher_dashboard', {});
        if (dash is Map) {
          teacherDashboard = Map<String, dynamic>.from(dash);
          blueTickStatus = '${dash['blue_tick_status'] ?? 'none'}';
          final tickReason =
              [
                    dash['blue_tick_reason'],
                    dash['blue_tick_removal_reason'],
                    dash['blue_tick_not_granted_reason'],
                  ]
                  .whereType<String>()
                  .map((e) => e.trim())
                  .where((e) => e.isNotEmpty)
                  .firstOrNull;
          // Only replace when the dashboard carries a reason field at
          // all, so an older dashboard shape cannot wipe a known one.
          if (dash.containsKey('blue_tick_reason') ||
              dash.containsKey('blue_tick_removal_reason') ||
              dash.containsKey('blue_tick_not_granted_reason')) {
            blueTickReason = tickReason;
          }
          // Own teacher_profiles row does not necessarily carry the
          // computed tick. Use the dashboard value when the backend
          // provides it, under either name; never guess it locally.
          final dashboardTick = dash['has_tick'] is bool
              ? dash['has_tick'] as bool
              : dash['has_blue_tick'] is bool
              ? dash['has_blue_tick'] as bool
              : null;
          if (dashboardTick != null) {
            final own = teachers.where((t) => t.userId == me.id).firstOrNull;
            if (own != null) own.hasBlueTick = dashboardTick;
          }
          requestWalletBalance =
              (dash['request_wallet_balance'] as num?)?.toInt() ??
              requestWalletBalance;
          requestPointCost =
              (dash['request_point_cost'] as num?)?.toInt() ?? requestPointCost;
        }
      });
      await section('newStudents', () async {
        final quota = await supabase.rpc('my_student_request_quota', {});
        if (quota is Map) _applyStudentRequestQuota(quota);
        final rows = _rows(
          await supabase.rpc('list_new_students_for_teacher', {'p_limit': 50}),
        );
        newStudents = rows
            .map(
              (r) => NewStudentListing(
                studentBackendId: '${r['student_id']}',
                publicId: '${r['public_id'] ?? ''}',
                name: '${r['full_name'] ?? ''}',
                country: '${r['country'] ?? ''}',
                timezone: '${r['timezone'] ?? ''}',
                preferredLanguage: '${r['preferred_language'] ?? ''}',
                courseName: appCourseName('${r['course_name'] ?? ''}'),
                courseNames: r['course_names'] is List
                    ? orderedWantedCourses(
                        (r['course_names'] as List).map(
                          (e) => appCourseName('$e'),
                        ),
                      )
                    : const [],
                studyCategory: studyCategoryOrNull(r['study_category']),
                ageYears: (r['age_years'] as num?)?.toInt(),
                preferredTiming: '${r['preferred_timing'] ?? ''}',
                preferredTeacherGender:
                    '${r['preferred_teacher_gender'] ?? ''}',
                profilePicturePath:
                    (r['profile_picture_path'] as String?)?.trim().isEmpty ??
                        true
                    ? null
                    : '${r['profile_picture_path']}',
                createdAt: DateTime.tryParse('${r['created_at'] ?? ''}'),
                localTime: '${r['local_time'] ?? ''}',
                pakistanTime: '${r['pakistan_time'] ?? ''}',
                alreadyRequested: r['already_requested'] == true,
                isVerified: r['is_verified'] != false,
              ),
            )
            .toList();
      });
      await section('withdrawals', () async {
        final banks = _rows(
          await supabase.select(
            'bank_accounts',
            query:
                'select=id,teacher_id,bank_name,account_holder_name,'
                'bank_country,swift_bic,account_last4,account_masked,'
                'verification_status&teacher_id=eq.$myBid',
          ),
        );
        mergeSynced(
          bankAccounts,
          banks.map((r) => bankAccountFromRow(r, me.id)).toList(),
          (b) => b.backendId,
          (b) => b.id,
        );
        final maskedByBank = {
          for (final b in bankAccounts)
            if (b.backendId != null) b.backendId!: b.maskedAccountNumber,
        };
        final rows = _rows(
          await supabase.select(
            'withdrawals',
            query: 'select=*&teacher_id=eq.$myBid&order=created_at.desc',
          ),
        );
        mergeSynced(
          withdrawals,
          rows
              .map(
                (r) => withdrawalFromRow(
                  r,
                  localIdForBackend,
                  destinationMasked:
                      maskedByBank['${r['bank_account_id']}'] ?? '',
                ),
              )
              .toList(),
          (w) => w.backendId,
          (w) => w.id,
        );
      });
    }

    // Everything else (trials, classes, notifications, chat,
    // complaints, support, points/tickets, reviews, payments,
    // cards, and the teacher-only sections) concurrently.
    await runQueuedSections();
    syncingFromBackend = false;
    if (errors.isEmpty) {
      lastSyncError = null;
      lastSyncedAt = DateTime.now();
      unawaited(retryPendingBackendWrites());
    } else {
      lastSyncError = 'Some data could not sync: ${errors.join('; ')}';
    }
    notifyListeners();
    return errors.isEmpty;
  }

  /// Retries queued write-through operations (by 'type:localId' key).
  Future<void> retryPendingBackendWrites() async {
    if (!hasBackendSession || pendingBackendWrites.isEmpty) return;
    for (final key in pendingBackendWrites.toList()) {
      final sep = key.indexOf(':');
      if (sep < 0) continue;
      final type = key.substring(0, sep);
      final id = key.substring(sep + 1);
      try {
        switch (type) {
          case 'trial':
            final b = trials.where((x) => x.id == id).firstOrNull;
            if (b != null && b.backendId == null) await _pushTrial(b);
          case 'complaint':
            final c = complaints.where((x) => x.id == id).firstOrNull;
            if (c != null && c.backendId == null) await _pushComplaint(c);
          case 'support':
            final s = supportSessions.where((x) => x.id == id).firstOrNull;
            if (s != null) await _pushSupportSession(s);
          case 'supportMessage':
            for (final s in supportSessions) {
              final m = s.messages.where((x) => x.id == id).firstOrNull;
              if (m != null && m.backendId == null) {
                await _pushSupportMessage(s, m);
              }
            }
          case 'chat':
            final m = messages.where((x) => x.id == id).firstOrNull;
            if (m != null && m.backendId == null) {
              final conv = conversations
                  .where((c) => c.id == m.conversationId)
                  .firstOrNull;
              if (conv != null) await _pushChatMessage(conv, m);
            }
          case 'class':
            final c = classes.where((x) => x.id == id).firstOrNull;
            if (c != null && c.backendId == null) await _pushClass(c);
          case 'attendance':
            final c = classes.where((x) => x.id == id).firstOrNull;
            if (c != null) await _pushAttendance(c);
          case 'review':
            final r = reviews.where((x) => x.id == id).firstOrNull;
            if (r != null && r.backendId == null) {
              await _pushReview(r, 'student_to_teacher');
            }
          case 'feedback':
            final f = studentFeedback.where((x) => x.id == id).firstOrNull;
            if (f != null) await _pushFeedback(f);
          case 'withdrawal':
            final w = withdrawals.where((x) => x.id == id).firstOrNull;
            if (w != null && w.backendId == null) await _pushWithdrawal(w);
          case 'profile':
            final u = users.where((x) => x.id == id).firstOrNull;
            if (u != null && u.id == currentUser?.id) {
              await _pushProfileDetails(u);
            }
        }
        pendingBackendWrites.remove(key);
      } catch (e) {
        lastSyncError = 'Backend write still pending ($key): $e';
      }
    }
    notifyListeners();
  }

  // --- individual write-through pushes (throw on failure) ---
  Future<void> _pushTrial(TrialBooking b) async {
    final studentBid = backendIdFor(b.studentId);
    final teacherBid = backendIdFor(b.teacherId);
    if (studentBid == null || teacherBid == null) {
      throw StateError('Teacher/student not synced to backend yet.');
    }
    if (_courseIdByBackendName.isEmpty) await _loadCourses();
    final rows = _rows(
      await supabase.insertReturning(
        'trial_bookings',
        trialRow(
          studentBackendId: studentBid,
          teacherBackendId: teacherBid,
          courseId: _courseIdFor(b.course),
          scheduledAt: b.dateTime,
          timezone: userById(b.studentId).timezone,
        ),
      ),
    );
    if (rows.isNotEmpty) {
      b.backendId = '${rows.first['id']}';
      b.confirmationCode =
          'TRIAL-${b.backendId!.substring(0, 8).toUpperCase()}';
    }
  }

  Future<void> _pushComplaint(Complaint c) async {
    final reporterBid = backendIdFor(c.fromUserId);
    if (reporterBid == null) {
      throw StateError('Reporter not synced to backend yet.');
    }
    final rows = _rows(
      await supabase.insertReturning(
        'complaints',
        complaintRow(
          reporterBackendId: reporterBid,
          c: c,
          relatedBackendId: c.relatedUserId == null
              ? null
              : backendIdFor(c.relatedUserId!),
        ),
      ),
    );
    if (rows.isNotEmpty) {
      c.backendId = '${rows.first['id']}';
      if ('${rows.first['ticket_number'] ?? ''}'.isNotEmpty) {
        c.ticketNumber = '${rows.first['ticket_number']}';
      }
    }
  }

  Future<void> _pushSupportSession(SupportSession s) async {
    if (s.backendId != null) return;
    final bid = backendIdFor(s.userId);
    if (bid == null) throw StateError('User not synced to backend yet.');
    final rows = _rows(
      await supabase.insertReturning('support_sessions', {
        'requester_id': bid,
        'status': 'waiting',
      }),
    );
    if (rows.isNotEmpty) s.backendId = '${rows.first['id']}';
  }

  Future<void> _pushSupportMessage(SupportSession s, SupportMessage m) async {
    await _pushSupportSession(s);
    final bid = backendIdFor(s.userId);
    if (s.backendId == null || bid == null) {
      throw StateError('Support session not synced yet.');
    }
    final rows = _rows(
      await supabase.insertReturning('support_messages', {
        'session_id': s.backendId,
        'sender_id': bid,
        'message_type': 'text',
        'body': m.text,
      }),
    );
    if (rows.isNotEmpty) m.backendId = '${rows.first['id']}';
  }

  Future<void> _ensureBackendConversation(Conversation conv) async {
    if (conv.backendId != null) return;
    final me = currentUser;
    if (me == null) throw StateError('Please log in again.');
    final otherId = conv.participantIds.firstWhere(
      (id) => id != me.id,
      orElse: () => '',
    );
    final opened = await openConversationBackend(otherId, conv.title);
    conv.backendId = opened.backendId;
    conv.status = opened.status;
    conv.messageLimit = opened.messageLimit;
    conv.pointsCharged = opened.pointsCharged;
  }

  Future<void> _pushChatMessage(Conversation conv, ChatMessage m) async {
    // Also closes the pending-write retry path: a queued teacher
    // message cannot bypass activation after a later sync. It stays
    // queued and the sync error explains why; student messages and
    // support messages do not pass through this gate.
    final activationBlock = teacherChatBlockMessage(m.senderId);
    if (activationBlock != null) {
      throw TeacherActivationException(activationBlock);
    }
    await _ensureBackendConversation(conv);
    if (conv.backendId == null) {
      throw StateError('Conversation not synced yet.');
    }
    final res = await supabase.rpc('send_chat_message', {
      'p_conversation_id': conv.backendId,
      'p_body': m.text.isEmpty ? null : m.text,
      'p_message_type': messageKindToBackend(m.kind),
      'p_attachment_path': m.attachmentPath ?? m.attachmentName,
      'p_duration_seconds': m.durationSeconds,
      'p_location_lat': m.latitude,
      'p_location_lng': m.longitude,
      'p_location_expires_at': m.liveUntil?.toUtc().toIso8601String(),
    });
    if (res is Map && res['message'] is Map) {
      final row = Map<String, dynamic>.from(res['message'] as Map);
      m.backendId = '${row['id']}';
      m.deliveredAt = DateTime.tryParse('${row['delivered_at'] ?? ''}');
      m.readAt = DateTime.tryParse('${row['read_at'] ?? ''}');
    }
  }

  /// Ensures this class exists in backend class_sessions (either the
  /// teacher or the student may sync it; the RPC is idempotent on
  /// teacher+student+start). Sets [ClassSession.backendId].
  Future<void> _pushClass(ClassSession c) async {
    if (c.backendId != null && c.backendId!.isNotEmpty) return;
    final teacherBid = backendIdFor(c.teacherId);
    final studentBid = backendIdFor(c.studentId);
    if (teacherBid == null || studentBid == null) {
      throw StateError('Teacher/student not synced to backend yet.');
    }
    if (_courseIdByBackendName.isEmpty) await _loadCourses();
    final res = await supabase.rpc('ensure_class_session', {
      'p_teacher_id': teacherBid,
      'p_student_id': studentBid,
      'p_course_id': _courseIdFor(c.course),
      'p_scheduled_start': c.dateTime.toUtc().toIso8601String(),
      'p_duration_minutes': c.durationMin,
    });
    final id = res is String ? res : '${(res as Map?)?['id'] ?? ''}';
    if (id.isEmpty || id == 'null') {
      throw StateError('Class session could not be synced.');
    }
    c.backendId = id;
    // Drop any duplicate card for the same backend session (e.g. the
    // synced copy pulled before this local card was pushed).
    classes.removeWhere((x) => !identical(x, c) && x.backendId == id);
  }

  Future<void> _pushAttendance(ClassSession c) async {
    if (c.backendId == null) await _pushClass(c);
    final teacherBid = backendIdFor(c.teacherId);
    final studentBid = backendIdFor(c.studentId);
    if (c.backendId == null || teacherBid == null || studentBid == null) {
      throw StateError('Class session not synced to backend yet.');
    }
    await supabase.upsert(
      'attendance_records',
      attendanceRow(
        sessionBackendId: c.backendId!,
        teacherBackendId: teacherBid,
        studentBackendId: studentBid,
        markedByBackendId: backendIdFor(currentUser?.id ?? '') ?? teacherBid,
        status: c.attendance,
        notes: c.notes,
      ),
      onConflict: 'session_id,student_id',
    );
  }

  Future<void> _pushReview(Review r, String direction) async {
    final reviewerBid = backendIdFor(r.studentId);
    final revieweeBid = backendIdFor(r.teacherId);
    if (reviewerBid == null || revieweeBid == null) {
      throw StateError('Review parties not synced yet.');
    }
    final rows = _rows(
      await supabase.insertReturning(
        'reviews',
        reviewRow(
          reviewerBackendId: reviewerBid,
          revieweeBackendId: revieweeBid,
          direction: direction,
          stars: r.stars,
          text: r.text,
        ),
      ),
    );
    if (rows.isNotEmpty) r.backendId = '${rows.first['id']}';
  }

  Future<void> _pushFeedback(StudentFeedback f) async {
    final reviewerBid = backendIdFor(f.teacherId);
    final revieweeBid = backendIdFor(f.studentId);
    if (reviewerBid == null || revieweeBid == null) {
      throw StateError('Feedback parties not synced yet.');
    }
    await supabase.insertReturning(
      'reviews',
      reviewRow(
        reviewerBackendId: reviewerBid,
        revieweeBackendId: revieweeBid,
        direction: 'teacher_to_student',
        stars: f.stars,
        text: f.text,
      ),
    );
  }

  Future<void> _pushWithdrawal(WithdrawalRequest w) async {
    final teacherBid = backendIdFor(w.teacherId);
    final bank = bankAccounts
        .where((b) => b.id == w.bankAccountId || b.teacherId == w.teacherId)
        .firstOrNull;
    if (teacherBid == null || bank?.backendId == null) {
      // Bank accounts are created server-side (encryption step); until
      // the verified backend bank row exists this stays queued.
      throw StateError('Verified backend bank account not available yet.');
    }
    final rows = _rows(
      await supabase.insertReturning(
        'withdrawals',
        withdrawalRow(
          teacherBackendId: teacherBid,
          bankAccountBackendId: bank!.backendId!,
          amount: w.amount,
        ),
      ),
    );
    if (rows.isNotEmpty) w.backendId = '${rows.first['id']}';
  }

  // ---------- profile ----------
  /// Forces a UI refresh (used after direct field edits from admin screens).
  void refresh() => notifyListeners();

  void updateProfile(String userId, {String? name, String? country}) {
    final u = userById(userId);
    if (name != null && name.trim().isNotEmpty) u.name = name.trim();
    if (country != null && country.trim().isNotEmpty) {
      u.country = country.trim();
    }
    if (userId == currentUser?.id) {
      _fireWrite('profile:$userId', () => _pushProfileDetails(u));
    }
    notifyListeners();
  }

  // ---------- commission ----------
  double academyCut(double amount, StudentSource source) =>
      amount * commission.academyPctFor(source) / 100;
  double teacherCut(double amount, StudentSource source) =>
      amount - academyCut(amount, source);

  double teacherEarnings(String teacherUserId) {
    return payments
        .where(
          (p) =>
              p.teacherId == teacherUserId &&
              p.status == PaymentStatus.succeeded,
        )
        .fold(0.0, (sum, p) => sum + p.teacherShare);
  }

  /// Pending earnings: teacher share of payments not yet succeeded.
  double teacherPendingEarnings(String teacherUserId) => payments
      .where(
        (p) =>
            p.teacherId == teacherUserId && p.status == PaymentStatus.pending,
      )
      .fold(0.0, (sum, p) => sum + p.teacherShare);

  /// Available balance: earnings minus completed/processing withdrawals.
  double teacherAvailableBalance(String teacherUserId) {
    final earned = teacherEarnings(teacherUserId);
    final withdrawn = withdrawals
        .where(
          (w) =>
              w.teacherId == teacherUserId &&
              w.status != WithdrawalStatus.rejected,
        )
        .fold(0.0, (sum, w) => sum + w.amount);
    return (earned - withdrawn).clamp(0, double.infinity);
  }

  /// Withdrawable = available balance, once a verified bank account exists.
  double teacherWithdrawableBalance(String teacherUserId) {
    final bank = bankAccountFor(teacherUserId);
    if (bank == null ||
        bank.verificationStatus != VerificationStatus.verified) {
      return 0;
    }
    return teacherAvailableBalance(teacherUserId);
  }

  double teacherPendingPayout(String teacherUserId) =>
      teacherAvailableBalance(teacherUserId);

  List<WithdrawalRequest> withdrawalsFor(String teacherId) =>
      withdrawals.where((w) => w.teacherId == teacherId).toList()
        ..sort((a, b) => b.date.compareTo(a.date));

  List<PaymentRecord> paymentsForTeacher(String teacherId) =>
      payments.where((p) => p.teacherId == teacherId).toList()
        ..sort((a, b) => b.date.compareTo(a.date));

  List<PaymentRecord> paymentsForStudent(String studentId) =>
      payments.where((p) => p.studentId == studentId).toList()
        ..sort((a, b) => b.date.compareTo(a.date));

  List<PaymentRecord> pendingPaymentsForStudent(String studentId) =>
      paymentsForStudent(
        studentId,
      ).where((p) => p.status == PaymentStatus.pending).toList();

  double monthlyRevenue() {
    final now = DateTime.now();
    return payments
        .where(
          (p) =>
              p.status == PaymentStatus.succeeded &&
              p.date.year == now.year &&
              p.date.month == now.month,
        )
        .fold(0.0, (s, p) => s + p.amount);
  }

  double monthlyAcademyCommission() {
    final now = DateTime.now();
    return payments
        .where(
          (p) =>
              p.status == PaymentStatus.succeeded &&
              p.date.year == now.year &&
              p.date.month == now.month,
        )
        .fold(0.0, (s, p) => s + p.academyCommission);
  }

  // ---------- teacher flows ----------
  void approveTeacher(String teacherUserId, bool approve) {
    final t = teacherByUserId(teacherUserId);
    t.status = approve ? TeacherStatus.approved : TeacherStatus.rejected;
    _notify(
      teacherUserId,
      approve ? 'Profile approved' : 'Profile not approved',
      approve
          ? 'Your teacher profile is now public. Students can find and book you.'
          : 'Your profile was not approved. Please contact admin support.',
    );
    notifyListeners();
  }

  void setPreviousExperience(String teacherUserId, String text) {
    teacherByUserId(teacherUserId).previousExperience = text.trim();
    notifyListeners();
  }

  void setTeacherStatus(String teacherUserId, TeacherStatus st) {
    teacherByUserId(teacherUserId).status = st;
    notifyListeners();
  }

  void registerTeacher(AppUser user, TeacherProfile profile) {
    user.password = PasswordHasher.hash(user.email, user.password);
    // Every teacher has a code from the start; one already assigned is
    // kept exactly as it is.
    if (profile.referralCode.trim().isEmpty) {
      profile.referralCode = teacherReferralCode(user.name);
    }
    users.add(user);
    teachers.add(profile);
    notifyListeners();
  }

  // ---------- teacher onboarding applications (SPEC v2) ----------
  void submitTeacherApplication(TeacherApplication application) {
    teacherApplications.removeWhere((a) => a.userId == application.userId);
    teacherApplications.add(application);
    notifyListeners();
  }

  TeacherApplication? applicationFor(String userId) {
    for (final a in teacherApplications) {
      if (a.userId == userId) return a;
    }
    return null;
  }

  List<TeacherApplication> get pendingApplications =>
      teacherApplications
          .where((a) => a.decision == TeacherStatus.pending)
          .toList()
        ..sort((a, b) => a.slaDueAt.compareTo(b.slaDueAt));

  /// HR/Admin decision on an application. Sets the teacher status, stamps
  /// the decision time and mirrors face verification onto the profile.
  void decideApplication(String teacherUserId, bool approve) {
    final app = applicationFor(teacherUserId);
    if (app != null) {
      app.decision = approve ? TeacherStatus.approved : TeacherStatus.rejected;
      app.decidedAt = DateTime.now();
    }
    final t = teacherByUserId(teacherUserId);
    t.status = approve ? TeacherStatus.approved : TeacherStatus.rejected;
    if (app != null) t.faceVerified = app.faceVerified;
    _notify(
      teacherUserId,
      approve ? 'Profile approved' : 'Profile not approved',
      approve
          ? 'Your teacher profile is now public. Students can find and book you.'
          : 'Your profile was not approved. Please contact admin support.',
    );
    notifyListeners();
  }

  // ---------- teacher subscriptions (Starter $4.99 / Pro $9.99 /
  // Premium $19.99) ----------
  TeacherSubscription? teacherAppSubscription(String teacherId) {
    for (final s in teacherSubscriptions) {
      if (s.teacherId == teacherId) return s;
    }
    return null;
  }

  bool hasActiveAppSubscription(String teacherId) {
    final sub = teacherAppSubscription(teacherId);
    if (sub == null) return false;
    // Automatic status management: an expired plan is inactive.
    if (sub.active && DateTime.now().isAfter(sub.nextBillingDate)) {
      sub.active = false;
    }
    return sub.active;
  }

  /// Buy / renew / upgrade a teacher app plan (payment confirmed by the
  /// provider/Edge Function first, recorded
  /// in our database first). Extends expiry by one month from the later of
  /// today or the current expiry when renewing the same plan.
  bool buyTeacherSubscription(
    String teacherId,
    String planName, {
    String? backendPaymentId,
    String? receiptNumber,
  }) {
    final plan = appPlanByName(planName);
    if (plan == null) return false;
    planName = plan.name;
    final now = DateTime.now();
    final existing = teacherAppSubscription(teacherId);
    final base =
        (existing != null &&
            existing.active &&
            existing.planName == planName &&
            existing.nextBillingDate.isAfter(now))
        ? existing.nextBillingDate
        : now;
    final expiry = DateTime(base.year, base.month + 1, base.day);
    if (existing == null) {
      teacherSubscriptions.add(
        TeacherSubscription(
          teacherId: teacherId,
          planName: planName,
          monthlyFee: plan.monthlyFee,
          startDate: now,
          nextBillingDate: expiry,
        ),
      );
    } else {
      existing.planName = planName;
      existing.monthlyFee = plan.monthlyFee;
      existing.startDate = now;
      existing.nextBillingDate = expiry;
      existing.active = true;
    }
    recordPayment(
      studentId: teacherId,
      teacherId: '',
      amount: plan.monthlyFee,
      course: '$planName teacher app plan',
      backendPaymentId: backendPaymentId,
      receiptNumber: receiptNumber,
    );
    _notify(
      teacherId,
      'Subscription active',
      'Your $planName plan is active until ${expiry.day}/${expiry.month}/${expiry.year}.',
    );
    notifyListeners();
    return true;
  }

  /// Subscription payment history for a teacher (our database records).
  List<PaymentRecord> teacherSubscriptionPayments(String teacherId) =>
      payments
          .where(
            (p) =>
                p.studentId == teacherId &&
                p.course.contains('teacher app plan'),
          )
          .toList()
        ..sort((a, b) => b.date.compareTo(a.date));

  /// Creates an expiry reminder notification when due (within 7 days).
  bool checkSubscriptionExpiryReminder(String teacherId) {
    final sub = teacherAppSubscription(teacherId);
    if (sub == null || !sub.expiryReminderDue(DateTime.now())) return false;
    _notify(
      teacherId,
      'Subscription expiring soon',
      'Your ${sub.planName} plan expires on ${sub.expiryDate.day}/${sub.expiryDate.month}/${sub.expiryDate.year}. Renew to keep priority students.',
    );
    notifyListeners();
    return true;
  }

  void setTeacherSubscriptionActive(String teacherId, bool active) {
    final sub = teacherAppSubscription(teacherId);
    if (sub != null) {
      sub.active = active;
      notifyListeners();
    }
  }

  /// Assignment priority: 2 = approved + active app subscription (gets
  /// more students), 1 = approved without a subscription, 0 = not approved.
  int assignmentPriority(String teacherId) {
    final t = teacherByUserId(teacherId);
    if (t.status != TeacherStatus.approved) return 0;
    return hasActiveAppSubscription(teacherId) ? 2 : 1;
  }

  String assignmentPriorityLabel(String teacherId) =>
      switch (assignmentPriority(teacherId)) {
        2 => 'Priority — active subscription',
        1 => 'Standard — no active subscription',
        _ => 'Not approved',
      };

  /// Approved teachers ordered for student assignment: subscribed teachers
  /// first, then the rest (SPEC v2 rule).
  List<TeacherProfile> teachersByAssignmentPriority() {
    final approved = teachers
        .where((t) => t.status == TeacherStatus.approved)
        .toList();
    approved.sort(
      (a, b) =>
          assignmentPriority(b.userId).compareTo(assignmentPriority(a.userId)),
    );
    return approved;
  }

  // ---------- saved cards (owner only in the app) ----------
  /// DUAL-SAVE (SPEC v2): when PaymentSheet tokenises a card, the Stripe
  /// vault keeps the card for charging AND our database stores the full
  /// card record (this method) at the same moment, so the management web
  /// portals read card details from OUR database and never need
  /// Stripe. In production the Edge Function writes the row after
  /// PaymentSheet confirms; the record is stored in our database.
  /// A card with the same PaymentMethod ID is never stored twice.
  void saveCard(SavedCard card) {
    if (savedCards.any(
      (c) => c.stripePaymentMethodId == card.stripePaymentMethodId,
    )) {
      return;
    }
    savedCards.add(card);
    notifyListeners();
  }

  SavedCard? cardForPaymentMethod(String paymentMethodId) {
    for (final c in savedCards) {
      if (c.stripePaymentMethodId == paymentMethodId) return c;
    }
    return null;
  }

  /// In the mobile app a saved card is visible only to its owner.
  bool cardsVisibleTo(AppUser user, [String? ownerId]) =>
      ownerId == null ? user.role == Role.student : user.id == ownerId;

  List<SavedCard> cardsForStudent(String studentId) =>
      savedCards.where((c) => c.ownerUserId == studentId).toList();

  // ---------- real Stripe payments (PaymentSheet) ----------
  // These call the backend Edge Functions, which write the payment row
  // first and create the Stripe PaymentIntent/SetupIntent. The local
  // record/confirmation is created ONLY after PaymentSheet succeeds;
  // cancel/failure throws and nothing is marked paid.

  void _requireBackendSession() {
    if (!hasBackendSession) {
      throw const StripePaymentException(
        'Please log in again before paying, so the payment can be '
        'recorded to your account. No money was taken.',
      );
    }
  }

  Future<Map<String, dynamic>> _callPaymentFunction(
    String name,
    Map<String, Object?> body,
  ) async {
    _requireBackendSession();
    dynamic res;
    try {
      res = await supabase.callFunction(name, body);
    } catch (e) {
      // The sheet has not been shown and the server charges nothing
      // itself (one-off intents are unconfirmed; subscriptions are
      // default_incomplete), so a failure here took NO money -- never
      // "Stripe finished" (2026-12-12 $19.99 Premium: the server call
      // failed before any card stage and the teacher was told the
      // payment was merely unconfirmed). A still-open earlier attempt
      // gets its own no-new-payment message.
      throw StripePaymentException(paymentNotStartedMessage(e));
    }
    if (res is Map &&
        (res['client_secret'] is String ||
            res['already_paid'] == true ||
            res['already_active'] == true)) {
      return Map<String, dynamic>.from(res);
    }
    throw StripePaymentException(
      paymentNotStartedMessage(
        res is Map ? '${res['error'] ?? 'unknown'}' : 'unknown',
      ),
    );
  }

  /// After PaymentSheet succeeds, ask the server to reconcile the
  /// same attempt directly with Stripe (the webhook may be
  /// unconfigured). Best-effort: polling the backend still decides.
  Future<void> _reconcilePaymentQuietly(Map<String, Object?> body) async {
    try {
      await supabase.callFunction('stripe-create-payment-intent', body);
    } catch (e) {
      debugPrint('payment reconciliation pending: $e');
    }
  }

  /// Poll the backend payment row briefly for the webhook-written
  /// receipt number; returns null if it has not landed yet.
  Future<String?> _backendReceipt(String? paymentId) async {
    if (paymentId == null) return null;
    for (var i = 0; i < 5; i++) {
      try {
        final rows = _rows(
          await supabase.select(
            'payments',
            query: 'select=receipt_number,status&id=eq.$paymentId&limit=1',
          ),
        );
        if (rows.isNotEmpty && rows.first['receipt_number'] != null) {
          return '${rows.first['receipt_number']}';
        }
      } catch (_) {
        return null;
      }
      await Future<void>.delayed(const Duration(seconds: 1));
    }
    return null;
  }

  /// Student fee payment through real Stripe PaymentSheet.
  ///
  /// The student chooses nothing and this sends no amount, plan or
  /// teacher: only the backend assignment id. The Edge Function
  /// re-checks that the assignment is this student's, active and
  /// fee-set, and charges the teacher-set amount it reads itself.
  /// Stripe's sheet shows that amount before the student confirms.
  Future<PaymentRecord> payStudentFeeWithStripe({
    required String studentId,
    String paymentMethodId = '',
  }) async {
    final student = studentByUserId(studentId);
    final teacherId = student.teacherId;
    if (!student.hasTeacherSetFee || teacherId == null) {
      throw const StripePaymentException(
        'Your teacher has not set your fee yet. The fee is agreed '
        'with your teacher after the free trial — no money was taken.',
      );
    }
    // Only pass a saved card that really exists in the backend; a stale
    // local-only card must never be charged.
    var savedPm = '';
    if (paymentMethodId.isNotEmpty) {
      await refreshSavedCards();
      if (savedCards.any(
        (c) =>
            c.ownerUserId == studentId &&
            c.stripePaymentMethodId == paymentMethodId,
      )) {
        savedPm = paymentMethodId;
      }
    }
    final intent = await _callPaymentFunction('stripe-create-payment-intent', {
      'payment_type': 'student_fee',
      'assignment_id': student.assignmentBackendId,
      'description': 'Student fee - ${student.course}',
      'save_card': true,
      if (savedPm.isNotEmpty) 'saved_card_payment_method_id': savedPm,
    });
    await StripeService.payWithClientSecret('${intent['client_secret']}');
    final paymentId = intent['payment_id'] as String?;
    final amountCents = intent['amount_cents'];
    final receipt = await _backendReceipt(paymentId);
    final record = recordStudentFeePayment(
      studentId: studentId,
      teacherId: teacherId,
      paymentMethodId: savedPm,
      backendPaymentId: paymentId,
      receiptNumber: receipt,
      // What the server actually charged; the synced teacher-set fee
      // only if an older function build did not echo it back.
      paidAmount: amountCents is num
          ? amountCents / 100
          : student.teacherSetFee,
    );
    unawaited(refreshSavedCards());
    return record;
  }

  /// Pay a pending fee payment through real Stripe PaymentSheet.
  ///
  /// A pending row's stored amount is NEVER sent or trusted: the
  /// payment is re-resolved to the student's current teacher-set
  /// assignment, and blocked honestly when that assignment is gone
  /// or belongs to another teacher.
  Future<PaymentRecord> payPendingPaymentWithStripe(
    String paymentId, {
    String paymentMethodId = '',
  }) async {
    final matches = payments.where((x) => x.id == paymentId);
    if (matches.isEmpty || matches.first.status != PaymentStatus.pending) {
      throw const StripePaymentException('This payment is not pending.');
    }
    final old = matches.first;
    final student = students
        .where((x) => x.userId == old.studentId)
        .firstOrNull;
    if (student == null ||
        !student.hasTeacherSetFee ||
        student.teacherId != old.teacherId) {
      throw const StripePaymentException(
        'This pending payment cannot be paid from here: your teacher '
        'has not set a current fee for it. Please message your '
        'teacher or the academy — no money was taken.',
      );
    }
    final intent = await _callPaymentFunction('stripe-create-payment-intent', {
      'payment_type': 'student_fee',
      'assignment_id': student.assignmentBackendId,
      'description': old.course,
      'save_card': true,
    });
    await StripeService.payWithClientSecret('${intent['client_secret']}');
    final backendId = intent['payment_id'] as String?;
    final amountCents = intent['amount_cents'];
    final receipt = await _backendReceipt(backendId);
    final record = payPendingPayment(
      paymentId,
      paymentMethodId: paymentMethodId,
      backendPaymentId: backendId,
      receiptNumber: receipt,
      paidAmount: amountCents is num ? amountCents / 100 : null,
    );
    if (record == null) {
      throw const StripePaymentException(
        'Payment was taken by Stripe but could not be recorded locally. '
        'Please contact the academy with your payment reference.',
      );
    }
    return record;
  }

  // ---------- Google Play Billing (Play Store build only) ----------
  // Digital goods in the Play build are sold ONLY through Play Billing.
  // The purchase token is sent to the backend Edge Function
  // `play-verify-purchase`, which verifies it with the Google Play
  // Developer API and grants benefits server-side. Nothing is granted
  // from the client result alone.
  Future<bool> _verifyPlayPurchase(dynamic purchase, String kind) async {
    try {
      final res = await supabase.callFunction('play-verify-purchase', {
        'kind': kind,
        'product_id': purchase.productID as String,
        'purchase_token':
            purchase.verificationData.serverVerificationData as String,
        'order_id': purchase.purchaseID as String?,
        'transaction_date': purchase.transactionDate as String?,
      });
      final verified = res is Map && res['verified'] == true;
      await refreshFromBackend();
      return verified;
    } catch (_) {
      // Fall back to recording the token for backend retry/RTDN.
      try {
        await supabase.rpc('submit_play_purchase', {
          'p_kind': kind,
          'p_product_id': purchase.productID as String,
          'p_purchase_token':
              purchase.verificationData.serverVerificationData as String,
          'p_order_id': purchase.purchaseID as String?,
        });
      } catch (_) {}
      return false;
    }
  }

  Future<bool> buyTeacherSubscriptionWithPlay(String planName) async {
    _requireBackendSession();
    final plan = appPlanByName(planName);
    if (plan == null) return false;
    final verified = await PlayBillingService.instance.buy(
      productId: playSubscriptionProductId(plan.slug),
      kind: 'teacher_subscription',
      verifier: _verifyPlayPurchase,
    );
    await refreshFromBackend();
    return verified &&
        teacherAppSubscription(currentUser!.id)?.planName == plan.name;
  }

  Future<bool> buyPointsWithPlay(PointsPackage pkg) async {
    _requireBackendSession();
    if (currentUser?.role != Role.teacher) {
      throw const PlayBillingException('Only teachers buy points.');
    }
    final before = pointsBalance ?? 0;
    await PlayBillingService.instance.buy(
      productId: playPointsProductId(pkg.slug),
      kind: 'teacher_points',
      verifier: _verifyPlayPurchase,
    );
    await refreshFromBackend();
    return (pointsBalance ?? 0) >= before + pkg.points;
  }

  Future<bool> buyRequestPointsWithPlay(PointsPackage pkg) async {
    _requireBackendSession();
    if (currentUser?.role != Role.teacher) {
      throw const PlayBillingException('Only teachers buy request points.');
    }
    final before = requestWalletBalance;
    await PlayBillingService.instance.buy(
      productId: playRequestPointsProductId(pkg.slug),
      kind: 'teacher_request_points',
      verifier: _verifyPlayPurchase,
    );
    await refreshFromBackend();
    return requestWalletBalance >= before + pkg.points;
  }

  /// Teacher subscription through Stripe Billing (recurring). Benefits
  /// activate only after the verified Stripe webhook syncs the
  /// subscription; we poll the backend dashboard, never trusting the
  /// PaymentSheet result alone. One subscription = this teacher account.
  Future<bool> buyTeacherSubscriptionWithStripe(
    String teacherId,
    String planName,
  ) async {
    if (kPlayStoreBuild) {
      throw const StripePaymentException(
        'In the Play Store app this is paid with Google Play Billing, not Stripe.',
      );
    }
    _requireBackendSession();
    final plan = appPlanByName(planName);
    if (plan == null) return false;
    List<BackendRow> plans;
    try {
      plans = _rows(
        await supabase.select(
          'teacher_subscription_plans',
          query: 'select=id,name,slug&is_active=eq.true',
        ),
      );
    } catch (e) {
      throw StripePaymentException(paymentNotStartedMessage(e));
    }
    final match = plans
        .where(
          (r) =>
              '${r['slug']}' == plan.slug ||
              '${r['name']}'.toLowerCase() == plan.name.toLowerCase(),
        )
        .firstOrNull;
    if (match == null) {
      throw const StripePaymentException(
        'This subscription plan is not available yet. No money was taken.',
      );
    }
    final body = <String, Object?>{
      'payment_type': 'teacher_subscription',
      'subscription_plan_id': '${match['id']}',
      'description': '${plan.name} teacher subscription',
      'save_card': true,
    };
    final intent = await _callPaymentFunction(
      'stripe-create-payment-intent',
      body,
    );
    final clientSecret = intent['client_secret'];
    var sheetShown = false;
    if (clientSecret is String && clientSecret.isNotEmpty) {
      await StripeService.payWithClientSecret(clientSecret);
      sheetShown = true;
      await _reconcilePaymentQuietly({...body, 'reconcile_only': true});
    }
    for (var i = 0; i < 10; i++) {
      await refreshFromBackend();
      final sub = teacherAppSubscription(teacherId);
      if (sub != null && sub.active && sub.planName == plan.name) {
        return true;
      }
      await Future<void>.delayed(const Duration(seconds: 1));
    }
    if (sheetShown) {
      throw const StripePaymentException(paymentConfirmationPendingMessage);
    }
    throw const StripePaymentException(
      'Your previous subscription payment is confirmed, so no new '
      'payment was taken. Please check your plan and tap again if '
      'you still want to change it.',
    );
  }

  /// Cancel renewal (at period end) or resume, via Stripe.
  Future<String?> manageTeacherSubscription(String action) async {
    if (kPlayStoreBuild) {
      return 'Manage or cancel this subscription in Google Play > Payments and subscriptions.';
    }
    if (!hasBackendSession) return 'Please log in again.';
    try {
      await supabase.callFunction('stripe-manage-subscription', {
        'action': action,
      });
      await refreshFromBackend();
      return null;
    } catch (e) {
      return _backendError(e);
    }
  }

  /// Apply for the verified Blue Tick. Client gate first (the backend
  /// remains authoritative): approved + active account and an active
  /// eligible Pro/Premium plan.
  Future<String?> applyBlueTick() async {
    final me = currentUser;
    if (me == null) return 'Please log in again.';
    if (me.role != Role.teacher) return kBlueTickApplyBlockedMessage;
    final display = blueTickDisplayFor(me.id);
    if (display == BlueTickDisplay.granted) return kBlueTickAlreadyGranted;
    if (display == BlueTickDisplay.pending) return kBlueTickAlreadyPending;
    if (!canCurrentTeacherApplyBlueTick) {
      return kBlueTickApplyBlockedMessage;
    }
    if (!hasBackendSession) return 'Please log in again.';
    try {
      final res = await supabase.rpc('apply_blue_tick', {});
      if (res is Map) {
        blueTickStatus = '${res['status'] ?? 'pending'}';
        if (blueTickStatus == 'pending') blueTickReason = null;
      }
      notifyListeners();
      return null;
    } catch (e) {
      return _backendError(e);
    }
  }

  /// Buy Request Wallet points (separate from chat points) via Stripe;
  /// credited only by the verified webhook.
  Future<bool> buyRequestPointsWithStripe(PointsPackage pkg) async {
    if (kPlayStoreBuild) {
      throw const StripePaymentException(
        'In the Play Store app this is paid with Google Play Billing, not Stripe.',
      );
    }
    _requireBackendSession();
    if (currentUser?.role != Role.teacher) {
      throw const StripePaymentException('Only teachers buy request points.');
    }
    final before = requestWalletBalance;
    final body = <String, Object?>{
      'payment_type': 'teacher_request_points',
      'request_points_package_id': pkg.id,
      'description': '${pkg.points} teacher request points',
      'save_card': true,
    };
    final intent = await _callPaymentFunction(
      'stripe-create-payment-intent',
      body,
    );
    // already_paid: the server reconciled an earlier attempt and
    // credited it; showing a sheet would charge a second time.
    if (intent['already_paid'] != true) {
      await StripeService.payWithClientSecret('${intent['client_secret']}');
      await _reconcilePaymentQuietly(body);
    }
    for (var i = 0; i < 8; i++) {
      await refreshFromBackend();
      if (requestWalletBalance >= before + pkg.points) return true;
      await Future<void>.delayed(const Duration(seconds: 1));
    }
    return false;
  }

  /// Save a card for real: SetupIntent from the backend + PaymentSheet.
  /// The stripe-webhook then writes the safe card record to saved_cards;
  /// we poll briefly and refresh the local list from the backend.
  /// Returns the saved card if it has appeared, else null (Stripe has
  /// it; the record may take a moment to show).
  Future<SavedCard?> saveCardWithStripe() async {
    final me = currentUser;
    if (me == null) {
      throw const StripePaymentException('Please log in first.');
    }
    final setup = await _callPaymentFunction('stripe-save-card', {});
    await StripeService.saveCardWithClientSecret('${setup['client_secret']}');
    for (var i = 0; i < 6; i++) {
      await refreshSavedCards();
      final mine = cardsForStudent(me.id);
      if (mine.isNotEmpty) return mine.last;
      await Future<void>.delayed(const Duration(seconds: 1));
    }
    return null;
  }

  /// Replace the signed-in user's local saved cards with the backend
  /// saved_cards rows (written by the Stripe webhook). Local-only cards
  /// that Stripe never tokenised are dropped, as they cannot be charged.
  Future<void> refreshSavedCards() async {
    final me = currentUser;
    final myBid = me?.backendId ?? supabase.authUserId;
    if (me == null || myBid == null || !hasBackendSession) return;
    try {
      final rows = _rows(
        await supabase.select(
          'saved_cards',
          query: 'select=*&user_id=eq.$myBid&order=created_at.asc',
        ),
      );
      savedCards.removeWhere((c) => c.ownerUserId == me.id);
      for (final r in rows) {
        savedCards.add(
          SavedCard(
            id: '${r['id']}',
            ownerUserId: me.id,
            stripePaymentMethodId: '${r['stripe_payment_method_id']}',
            brand: '${r['brand'] ?? 'Card'}',
            last4: '${r['last4'] ?? ''}',
            expiryMonth: (r['exp_month'] as num?)?.toInt() ?? 0,
            expiryYear: (r['exp_year'] as num?)?.toInt() ?? 0,
            cardholderName: '${r['cardholder_name'] ?? ''}',
            country: '${r['country'] ?? ''}',
            funding: '${r['funding'] ?? ''}',
            fingerprint: '${r['fingerprint'] ?? ''}',
            wallet: '${r['wallet_type'] ?? ''}',
          ),
        );
      }
      notifyListeners();
    } catch (_) {
      // Keep local list on failure; payment flow re-checks before use.
    }
  }

  // ---------- payment cutting settings (SPEC v2) ----------
  /// Updates the configurable bank + academy cutting percentages.
  /// Returns false when the values are invalid (0–100 each, total ≤ 100).
  bool updateCuttingSettings(double bankFeePct, double academyFeePct) {
    if (bankFeePct < 0 || bankFeePct > 100) return false;
    if (academyFeePct < 0 || academyFeePct > 100) return false;
    if (bankFeePct + academyFeePct > 100) return false;
    commission.bankFeePct = bankFeePct;
    commission.academyFeePct = academyFeePct;
    notifyListeners();
    return true;
  }

  // ---------- Zoom live classes (real, server-side) ----------
  /// Whether the academy Zoom account credentials are configured on the
  /// backend. Returns null when it cannot be checked (no session).
  Future<bool?> zoomConfigured() async {
    final status = await zoomStatus();
    if (status == null) return null;
    return status['configured'] == true;
  }

  /// Full Zoom status: academy account and/or this teacher's own Zoom.
  /// Returns null when it cannot be checked (no session / offline).
  Future<Map<String, dynamic>?> zoomStatus() async {
    if (!hasBackendSession) return null;
    try {
      final res = await supabase.callFunction('zoom-create-meeting', {
        'action': 'status',
      });
      if (res is Map) return Map<String, dynamic>.from(res);
      return null;
    } catch (_) {
      return null;
    }
  }

  /// Save this teacher's own Zoom Server-to-Server OAuth credentials.
  /// The backend verifies them with Zoom first and stores them encrypted
  /// (Supabase Vault); they are never shown back in the app.
  /// Returns null on success, or an honest error message.
  Future<String?> saveZoomCredentials({
    required String accountId,
    required String clientId,
    required String clientSecret,
  }) async {
    if (!hasBackendSession) {
      return 'Please log in again before connecting Zoom.';
    }
    // Teacher only (backend also enforces teachers_only / 403).
    if (currentUser?.role != Role.teacher) {
      return 'Only teachers can connect their own Zoom account.';
    }
    try {
      final res = await supabase.callFunction('zoom-create-meeting', {
        'action': 'save_credentials',
        'account_id': accountId.trim(),
        'client_id': clientId.trim(),
        'client_secret': clientSecret.trim(),
      });
      if (res is Map && res['own_connected'] == true) {
        notifyListeners();
        return null;
      }
      return 'Zoom could not be connected. Please try again.';
    } catch (e) {
      final msg = '$e';
      if (msg.contains('zoom_credentials_rejected')) {
        return 'Zoom did not accept these credentials. Check the Account ID, '
            'Client ID and Client Secret, make sure your Server-to-Server '
            'OAuth app is Activated, then try again.';
      }
      if (msg.contains('invalid_')) {
        return 'Please paste the full Account ID, Client ID and Client '
            'Secret exactly as shown in Zoom, with no spaces.';
      }
      if (msg.contains('teachers_only')) {
        return 'Only teachers can connect their own Zoom account.';
      }
      if (msg.contains('zoom_unreachable')) {
        return 'Zoom could not be reached. Please try again in a few minutes.';
      }
      // Never echo the raw server error here: this request carried the
      // Client Secret, and no error text may show it back.
      return 'Zoom could not be connected. Please try again.';
    }
  }

  /// Remove this teacher's own Zoom credentials from the server.
  Future<String?> disconnectZoomCredentials() async {
    if (!hasBackendSession) {
      return 'Please log in again before disconnecting Zoom.';
    }
    if (currentUser?.role != Role.teacher) {
      return 'Only teachers can connect their own Zoom account.';
    }
    try {
      final res = await supabase.callFunction('zoom-create-meeting', {
        'action': 'disconnect',
      });
      if (res is Map && res['own_connected'] == false) {
        notifyListeners();
        return null;
      }
      return 'Zoom could not be disconnected. Please try again.';
    } catch (e) {
      return 'Zoom could not be disconnected. ($e)';
    }
  }

  /// Ensures the real Zoom meeting for [c] exists on the backend and
  /// returns the URL this user should open (host start URL for the
  /// teacher, join URL for the student). Throws [ZoomException] with an
  /// honest message — including setup-required while the academy Zoom
  /// credentials are not yet added to the backend.
  Future<String> ensureZoomMeeting(ClassSession c) async {
    if (!hasBackendSession) {
      throw const ZoomException(
        'Please log in again before starting the class.',
      );
    }
    if (c.backendId == null || c.backendId!.isEmpty) {
      try {
        await _pushClass(c);
      } catch (e) {
        throw ZoomException(
          'This class could not be synced to the academy server. '
          'Check your connection and try again. ($e)',
        );
      }
    }
    dynamic res;
    try {
      res = await supabase.callFunction('zoom-create-meeting', {
        'session_id': c.backendId,
      });
    } catch (e) {
      final msg = '$e';
      if (msg.contains('setup_required')) {
        throw const ZoomException(
          'Zoom setup required: neither the teacher\'s own Zoom nor the '
          'academy Zoom account is connected yet, so no class link can '
          'be created. Teachers can connect their Zoom in the Zoom screen.',
        );
      }
      if (msg.contains('not_a_participant')) {
        throw const ZoomException('You are not part of this class.');
      }
      throw ZoomException('Zoom class could not be created. ($e)');
    }
    final meeting = res is Map ? res['meeting'] : null;
    if (meeting is! Map) {
      throw const ZoomException('Zoom class could not be created.');
    }
    final isHost = meeting['is_host'] == true;
    final url = isHost
        ? (meeting['host_start_url'] ?? meeting['join_url'])
        : meeting['join_url'];
    c.zoomLink = '${meeting['join_url'] ?? ''}';
    c.zoomMeetingId = '${meeting['zoom_meeting_id'] ?? ''}';
    notifyListeners();
    if (url is! String || url.isEmpty) {
      throw const ZoomException('Zoom did not return a class link.');
    }
    return url;
  }

  void connectZoom(String teacherUserId, String zoomEmail) {
    final t = teacherByUserId(teacherUserId);
    t.zoomConnected = true;
    t.zoomAccountEmail = zoomEmail;
    notifyListeners();
  }

  void disconnectZoom(String teacherUserId) {
    final t = teacherByUserId(teacherUserId);
    t.zoomConnected = false;
    t.zoomAccountEmail = null;
    notifyListeners();
  }

  // ---------- student flows ----------
  /// Free trial booking — STUDENTS ONLY (FINAL spec section 14).
  bool bookTrial(TrialBooking b) {
    final student = users.where((u) => u.id == b.studentId).firstOrNull;
    if (student == null || student.role != Role.student) return false;
    trials.add(b);
    // Trial class record; the real Zoom meeting is created by the
    // backend (zoom-create-meeting) when Start/Join is tapped.
    final trialClass = ClassSession(
      id: 'cls_trial_${b.id}',
      teacherId: b.teacherId,
      studentId: b.studentId,
      course: b.course,
      dateTime: b.dateTime,
      timezone: userById(b.studentId).timezone,
      durationMin: 30,
      zoomLink: '',
      zoomMeetingId: '',
    );
    classes.add(trialClass);
    _fireWrite('class:${trialClass.id}', () => _pushClass(trialClass));
    _notify(
      b.teacherId,
      'New trial class booked',
      '${userById(b.studentId).name} booked a free trial (${b.course}).',
    );
    _notify(
      b.studentId,
      'Trial booking received',
      'Your free trial with ${userById(b.teacherId).name} is ${b.status.name}. Confirmation: ${b.confirmationCode}',
    );
    _fireWrite('trial:${b.id}', () => _pushTrial(b));
    notifyListeners();
    return true;
  }

  void confirmTrial(String trialId) {
    final t = trials.firstWhere((t) => t.id == trialId);
    t.status = BookingStatus.confirmed;
    if (t.backendId != null) {
      _fireWrite(
        'trialStatus:${t.id}',
        () => supabase.update('trial_bookings', 'id=eq.${t.backendId}', {
          'status': 'confirmed',
        }),
      );
    }
    _notify(
      t.studentId,
      'Trial confirmed',
      'Your free trial (${t.course}) is confirmed. Confirmation: ${t.confirmationCode}',
    );
    notifyListeners();
  }

  /// Teacher verifies the trial is completed; backend notifies admins
  /// (CEO/Admin/Super Admin) and the student. Idempotent server-side.
  Future<String?> completeTrial(String trialId) async {
    final t = trials.firstWhere((t) => t.id == trialId);
    if (t.backendId == null || !hasBackendSession) {
      return 'Trial is not synced yet. Please try again in a moment.';
    }
    try {
      await supabase.rpc('complete_trial', {'p_trial_id': t.backendId});
    } catch (e) {
      return 'Could not mark trial completed: $e';
    }
    t.status = BookingStatus.completed;
    _notify(
      t.studentId,
      'Trial completed',
      'Your trial (${t.course}) is completed.',
    );
    notifyListeners();
    return null;
  }

  // ---------- in-app voice calls (WebRTC + Supabase signaling) ----------
  Future<Map<String, dynamic>> startVoiceCall(
    String calleeBackendId,
    String? conversationBackendId, {
    bool video = false,
  }) async {
    final res = await supabase.rpc('start_voice_call', {
      'p_callee_id': calleeBackendId,
      'p_conversation_id': conversationBackendId,
      'p_call_type': video ? 'video' : 'voice',
    });
    return Map<String, dynamic>.from(res as Map);
  }

  /// Uploads an auto-recorded class recording to the private
  /// class-recordings bucket. Only HR/Admin/CEO/Super Admin can view
  /// recordings; teacher/student cannot list or download them.
  Future<Map<String, dynamic>> saveClassRecording({
    required String? callId,
    required Uint8List bytes,
    required int durationSeconds,
    String recordingKind = 'legacy',
    int startedOffsetSeconds = 0,
    int? startedOffsetMs,
  }) async {
    final uid = currentUser?.backendId;
    if (uid == null || uid.isEmpty) {
      throw StateError('Please log in again before saving the recording.');
    }
    // One private-bucket object for the mixed recording (both voices,
    // mixed_video also carries the remote camera) or, when mixing was
    // not possible, per synchronized part. Migration 006320 must be
    // deployed before this app build: it adds the mixed kinds, the
    // millisecond offset and one mixed file per call.
    final safeKind = recordingKind.replaceAll(RegExp(r'[^a-z_]'), '_');
    final path =
        '$uid/recording_${safeKind}_'
        '${DateTime.now().microsecondsSinceEpoch}.mp4';
    await supabase.uploadObject('class-recordings', path, bytes, 'video/mp4');
    final res = await supabase.rpc('save_class_recording', {
      'p_call_id': callId,
      'p_storage_path': path,
      'p_duration_seconds': durationSeconds,
      'p_file_size_bytes': bytes.length,
      'p_recording_kind': recordingKind,
      'p_started_offset_seconds': startedOffsetSeconds,
      'p_started_offset_ms': startedOffsetMs,
    });
    return Map<String, dynamic>.from(res as Map);
  }

  /// Flags illegal activity in this call for HR/Admin/CEO/Super Admin.
  Future<void> reportCallActivity(String callId) async {
    await supabase.rpc('report_call_activity', {'p_call_id': callId});
  }

  Future<Map<String, dynamic>?> incomingVoiceCall() async {
    if (!hasBackendSession) return null;
    try {
      final res = await supabase.rpc('incoming_voice_call', {});
      if (res == null) return null;
      return Map<String, dynamic>.from(res as Map);
    } catch (_) {
      return null;
    }
  }

  /// Calls missed while the net was off / app was away, claimed
  /// server-side exactly once (see claim_missed_calls). Empty when
  /// offline — the next poll that reaches the backend gets them.
  Future<List<Map<String, dynamic>>> claimMissedCalls() async {
    if (!hasBackendSession) return const [];
    try {
      final res = await supabase.rpc('claim_missed_calls', {});
      if (res is! List) return const [];
      return res
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
    } catch (_) {
      return const [];
    }
  }

  Future<String> voiceCallStatus(String callId) async {
    final res = await supabase.rpc('get_voice_call', {'p_call_id': callId});
    if (res == null) return 'ended';
    return '${(res as Map)['status']}';
  }

  Future<void> respondVoiceCall(String callId, bool accept) async {
    await supabase.rpc('respond_voice_call', {
      'p_call_id': callId,
      'p_accept': accept,
    });
  }

  Future<void> endVoiceCall(String callId) async {
    try {
      await supabase.rpc('end_voice_call', {'p_call_id': callId});
    } catch (_) {}
  }

  Future<void> sendCallSignal(
    String callId,
    String kind,
    Map<String, Object?> payload,
  ) async {
    await supabase.rpc('send_call_signal', {
      'p_call_id': callId,
      'p_kind': kind,
      'p_payload': payload,
    });
  }

  Future<List<Map<String, dynamic>>> callSignals(
    String callId,
    int after,
  ) async {
    final res = await supabase.rpc('get_call_signals', {
      'p_call_id': callId,
      'p_after': after,
    });
    if (res is! List) return [];
    return res.map((e) => Map<String, dynamic>.from(e as Map)).toList();
  }

  /// Real participant/contact rows for the Add Person sheet
  /// (migration 0061). Null means that backend groundwork is not
  /// deployed/reachable yet; an empty list is a real empty answer.
  /// No invitation is sent from the current one-peer call client.
  Future<List<Map<String, dynamic>>?> callParticipants(String callId) async {
    try {
      final res = await supabase.rpc('get_call_participants', {
        'p_call_id': callId,
      });
      if (res is! List) return null;
      return res
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
    } catch (_) {
      return null;
    }
  }

  Future<List<Map<String, dynamic>>?> callInviteContacts(String callId) async {
    try {
      final res = await supabase.rpc('get_call_invite_contacts', {
        'p_call_id': callId,
      });
      if (res is! List) return null;
      return res
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
    } catch (_) {
      return null;
    }
  }

  /// ICE servers (STUN + TURN relay) for a call, from the backend.
  /// TURN is required behind mobile CGNAT/symmetric NAT — STUN alone
  /// leaves the call stuck on "Connecting…". Falls back to STUN only
  /// if the backend cannot be reached.
  Future<List<Map<String, dynamic>>> callIceServers(String callId) async {
    const stunOnly = [
      {'urls': 'stun:stun.l.google.com:19302'},
      {'urls': 'stun:stun1.l.google.com:19302'},
    ];
    try {
      final res = await supabase.callFunction('turn-credentials', {
        'call_id': callId,
      });
      final servers = res is Map ? res['ice_servers'] : null;
      if (servers is List && servers.isNotEmpty) {
        return servers
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList();
      }
    } catch (_) {}
    return stunOnly;
  }

  /// Uploads a file shared on the call whiteboard; returns storage path.
  Future<String> uploadCallFile(
    Uint8List bytes,
    String name,
    String mimeType,
  ) async {
    final uid = currentUser?.backendId ?? supabase.authUserId;
    if (uid == null || uid.isEmpty) {
      throw StateError('Please log in again before sharing a file.');
    }
    final safe = name.replaceAll(RegExp(r'[^A-Za-z0-9._-]'), '_');
    final path = '$uid/call_${DateTime.now().millisecondsSinceEpoch}_$safe';
    await supabase.uploadObject('chat-attachments', path, bytes, mimeType);
    return path;
  }

  Future<Uint8List> downloadCallFile(String path) =>
      supabase.downloadObject('chat-attachments', path);

  List<TrialBooking> trialsForTeacher(String teacherId) =>
      trials.where((t) => t.teacherId == teacherId).toList()
        ..sort((a, b) => b.dateTime.compareTo(a.dateTime));
  List<TrialBooking> trialsForStudent(String studentId) =>
      trials.where((t) => t.studentId == studentId).toList()
        ..sort((a, b) => b.dateTime.compareTo(a.dateTime));

  // ---------- payments: OUR database FIRST (SPEC v2) ----------
  /// The payment provider for this build (Play Billing on Play builds,
  /// Stripe elsewhere), unless overridden in settings.
  PaymentProvider get activePaymentProvider =>
      settings.paymentProviderOverride ?? defaultPaymentProvider();

  /// Records a payment in OUR database FIRST, then (in production) confirms
  /// it with the payment provider.
  ///
  /// Ordering rule (user requirement): every payment is written to OUR
  /// database/app record FIRST — the management web-portal payment
  /// history (amount, date, student, teacher, card used, status) reads
  /// from OUR database and never depends on opening Stripe. Stripe holds
  /// its own copy separately. The write and the provider charge are one
  /// transaction: in production the Edge Function inserts the row, then
  /// charges Stripe / Play Billing, then updates the row's status. If the
  /// provider charge fails, our record is marked failed — never deleted.
  /// Called only after the provider confirms payment (Edge Function).
  PaymentRecord recordPayment({
    required String studentId,
    required String teacherId,
    required double amount,
    required String course,
    String paymentMethodId = '',
    String? method,
    String? backendPaymentId,
    String? receiptNumber,
  }) {
    final card = paymentMethodId.isEmpty
        ? null
        : cardsForStudent(studentId)
              .where((c) => c.stripePaymentMethodId == paymentMethodId)
              .firstOrNull;
    final methodLabel =
        method ??
        (activePaymentProvider == PaymentProvider.playBilling
            ? 'Google Play Billing'
            : card == null
            ? 'Stripe'
            : 'Stripe ${card.maskedNumber}');
    final student = students.where((s) => s.userId == studentId).firstOrNull;
    final source = student?.source ?? StudentSource.academy;
    final record = PaymentRecord(
      id: 'pay_${DateTime.now().millisecondsSinceEpoch}',
      studentId: studentId,
      teacherId: teacherId,
      amount: amount,
      academyCommission: academyCut(amount, source),
      teacherShare: teacherCut(amount, source),
      date: DateTime.now(),
      status: PaymentStatus.succeeded,
      method: methodLabel,
      course: course,
      paymentMethodId: paymentMethodId,
      receiptNumber:
          receiptNumber ??
          'RCPT-${DateTime.now().millisecondsSinceEpoch % 1000000}',
      backendId: backendPaymentId,
    );
    payments.add(record);
    notifyListeners();
    return record;
  }

  void markAttendance(String classId, bool attended, String notes) {
    recordAttendance(
      classId,
      attended ? AttendanceStatus.attended : AttendanceStatus.notHeld,
      notes: notes,
    );
  }

  /// Records hazri for a class (SPEC v2): attended = the class happened and
  /// the student attended (progress +1 lesson); notHeld = the class did not
  /// happen. Teacher and student read the same record.
  void recordAttendance(
    String classId,
    AttendanceStatus status, {
    String notes = '',
  }) {
    final c = classes.firstWhere((x) => x.id == classId);
    c.attendance = status;
    c.notes = notes;
    if (status == AttendanceStatus.attended) {
      c.attended = true;
      c.status = ClassStatus.completed;
      final s = studentByUserId(c.studentId);
      s.lessonsCompleted += 1;
      s.progressPercent = (s.progressPercent + 2).clamp(0, 100);
    } else if (status == AttendanceStatus.notHeld) {
      c.attended = false;
      c.status = ClassStatus.notHeld;
    }
    if (status != AttendanceStatus.pending) {
      _fireWrite('attendance:${c.id}', () => _pushAttendance(c));
    }
    notifyListeners();
  }

  List<ClassSession> classesWithAttendanceFor(AppUser user) =>
      user.role == Role.teacher
      ? classesForTeacher(user.id)
      : classesForStudent(user.id);

  // ---------- student registration (SPEC v2 onboarding) ----------
  void registerStudent(AppUser user, StudentProfile profile) {
    user.password = PasswordHasher.hash(user.email, user.password);
    if (profile.referralCode.trim().isEmpty) {
      profile.referralCode = shortReferralCode(user.name);
    }
    users.add(user);
    students.add(profile);
    notifyListeners();
  }

  void registerUser(AppUser user) {
    user.password = PasswordHasher.hash(user.email, user.password);
    users.add(user);
    notifyListeners();
  }

  // ---------- number privacy (SPEC v2 — strict) ----------
  /// Phone numbers are verification records only. In the mobile app a
  /// number is visible only to its owner — never to the other party
  /// (teacher/student) and never in chat or on profiles.
  bool phoneVisibleTo(AppUser viewer, AppUser owner) => viewer.id == owner.id;

  /// The number, or a placeholder when the viewer may not see it.
  String visiblePhone(AppUser viewer, AppUser owner) {
    if (!phoneVisibleTo(viewer, owner)) return 'Hidden';
    return owner.phoneNumber ?? 'Not provided';
  }

  // ---------- referrals (SPEC v2) ----------
  bool isReferralCodeUnique(String code) {
    final c = code.trim().toUpperCase();
    return !teachers.any((t) => t.referralCode.toUpperCase() == c) &&
        !students.any((st) => st.referralCode.toUpperCase() == c);
  }

  /// New TEACHER code (2026-12-12): name-based and short, e.g. BILAL
  /// (BILAL2 when the name is taken), never a big/long random code and
  /// never built from a phone or email. Local uniqueness only — the
  /// backend ensure RPC is authoritative across all accounts. A code
  /// already assigned is never regenerated.
  String teacherReferralCode(String name) =>
      teacher_code.nameBasedTeacherReferralCode(
        name,
        isTaken: (code) => !isReferralCodeUnique(code),
      );

  /// Backend: this teacher's own code, assigned name-based if the
  /// account has none and returned unchanged if it already has one
  /// (however old or long), so shared codes and attributions never
  /// break. Best-effort: before the migration is deployed the own row
  /// is read, and only a teacher with no row at all writes the local
  /// name code; a failure leaves the local code shown for the next sync.
  Future<void> _syncTeacherReferral(AppUser user) async {
    final t = teachers.where((x) => x.userId == user.id).firstOrNull;
    if (t == null) return;
    if (t.referralCode.trim().isEmpty) {
      t.referralCode = teacherReferralCode(user.name);
    }
    if (!hasBackendSession) return;
    try {
      final code = await supabase.rpc('ensure_my_teacher_referral_code', {});
      if (code is String && code.trim().isNotEmpty) {
        t.referralCode = code.trim();
        return;
      }
    } catch (_) {
      // Migration not deployed yet / backend unreachable: fall through.
    }
    final bid = user.backendId ?? supabase.authUserId;
    if (bid == null) return;
    try {
      final ref = _rows(
        await supabase.select(
          'referral_codes',
          query: 'select=code&teacher_id=eq.$bid&limit=1',
        ),
      );
      if (ref.isNotEmpty) {
        // The backend code wins, unchanged — never overwritten locally.
        t.referralCode = '${ref.first['code']}';
      } else if (RegExp(r'^[A-Z0-9-]{4,32}$').hasMatch(t.referralCode)) {
        await supabase.upsert('referral_codes', {
          'teacher_id': bid,
          'code': t.referralCode,
        }, onConflict: 'teacher_id');
      }
    } catch (_) {
      // Code held by another account, or offline: the ensure RPC gives
      // this teacher a free name code on the next sync.
    }
  }

  /// Short 6-character referral code for new students, e.g. HB4821.
  /// Teachers get the name-based [teacherReferralCode] instead;
  /// existing codes of either kind keep working unchanged.
  String shortReferralCode(String name) {
    final letters = name.toUpperCase().replaceAll(RegExp(r'[^A-Z]'), '');
    final prefix = '${letters}HA'.substring(0, 2);
    var n = 1000 + (name.hashCode.abs() % 9000);
    var code = '$prefix$n';
    while (!isReferralCodeUnique(code)) {
      n = 1000 + ((n + 1) % 9000);
      code = '$prefix$n';
    }
    return code;
  }

  /// Teacher who owns a referral/reference code, if any.
  TeacherProfile? teacherByReferralCode(String code) {
    final c = code.trim().toUpperCase();
    if (c.isEmpty) return null;
    return teachers.where((t) => t.referralCode.toUpperCase() == c).firstOrNull;
  }

  /// Student on this device who owns a referral code, if any.
  StudentProfile? studentByReferralCode(String code) {
    final c = code.trim().toUpperCase();
    if (c.isEmpty) return null;
    return students
        .where((st) => st.referralCode.toUpperCase() == c)
        .firstOrNull;
  }

  /// Resolves a signup referral code to a teacher OR a student referrer.
  /// Local records first, then the backend RPC (which returns only the
  /// role — never a name, email or phone). Null = code not found.
  Future<ReferralResolution?> resolveReferralCode(String code) async {
    final c = code.trim().toUpperCase();
    if (c.isEmpty) return null;
    final teacher = teacherByReferralCode(c);
    if (teacher != null) {
      return ReferralResolution(Role.teacher, c, localUserId: teacher.userId);
    }
    final student = studentByReferralCode(c);
    if (student != null) {
      return ReferralResolution(Role.student, c, localUserId: student.userId);
    }
    if (!AppConfig.hasBackend) return null;
    try {
      final res = await supabase.rpc('resolve_referral_code', {'p_code': c});
      if (res is Map && res['found'] == true) {
        return ReferralResolution(
          res['role'] == 'teacher' ? Role.teacher : Role.student,
          c,
        );
      }
    } catch (_) {
      // Backend unreachable / migration not applied: not found, never guessed.
    }
    return null;
  }

  /// Applies a resolved STUDENT referral to a new student profile:
  /// attribution only. No bonus percent/amount exists in the app; any
  /// bonus is an academy backend setting, unset until the academy sets it.
  void applyStudentReferral(StudentProfile profile, ReferralResolution ref) {
    if (ref.role != Role.student) return;
    profile.source = StudentSource.studentReferral;
    profile.referredByStudentId = ref.localUserId;
    profile.pendingReferralCode = ref.code;
  }

  /// Backend: confirm/assign this student's own unique code, record a
  /// pending signup attribution, and read this student's own referral-
  /// points balance. Best-effort — a failure leaves the local code and
  /// pending attribution in place for the next sync. The app never credits
  /// points itself: only the backend does, and only if the academy has
  /// enabled a points rate.
  Future<void> _syncStudentReferral(AppUser user) async {
    final s = students.where((x) => x.userId == user.id).firstOrNull;
    if (s == null) return;
    if (s.referralCode.trim().isEmpty) {
      s.referralCode = shortReferralCode(user.name);
    }
    if (!hasBackendSession) return;
    try {
      final code = await supabase.rpc('ensure_my_student_referral_code', {
        'p_preferred': s.referralCode,
      });
      if (code is String && code.trim().isNotEmpty) {
        s.referralCode = code.trim();
      }
      final pending = s.pendingReferralCode;
      if (pending != null && pending.isNotEmpty) {
        final res = await supabase.rpc('record_my_student_referral', {
          'p_code': pending,
        });
        if (res is Map && (res['recorded'] == true || res['already'] == true)) {
          s.pendingReferralCode = null;
        }
      }
    } catch (_) {
      // Retried on the next profile sync; local code still shown.
    }
    try {
      final w = await supabase.rpc('my_student_points_wallet', {});
      if (w is Map && w['balance'] is num) {
        studentPointsBalance = (w['balance'] as num).toInt();
      }
    } catch (_) {
      // Backend not migrated / unreachable: balance stays unknown ('—'),
      // never invented.
    }
  }

  /// Blue-tick verified: documents approved (or identity + face
  /// verification both approved). Never shown before approval.
  bool isTeacherVerified(String teacherId) {
    final t = teachers.where((x) => x.userId == teacherId).firstOrNull;
    if (t == null) return false;
    if (documentsSummaryFor(teacherId).overall == DocumentsOverall.verified) {
      return true;
    }
    return t.identityVerificationStatus == VerificationStatus.verified &&
        t.faceVerificationStatus == VerificationStatus.verified;
  }

  // ---------- teacher activation + Blue Tick ----------
  /// Canonical activation only: backend account_status 'active' plus
  /// an approved teacher application. is_live is visibility only and
  /// is deliberately not read here.
  bool isTeacherAccountActive(String teacherId) {
    final user = users.where((x) => x.id == teacherId).firstOrNull;
    final profile = teachers.where((x) => x.userId == teacherId).firstOrNull;
    return user != null &&
        user.role == Role.teacher &&
        profile != null &&
        teacherAccountIsActive(
          accountStatus: user.accountStatus,
          applicationStatus: profile.status,
        );
  }

  TeacherActivationState? teacherActivationStateFor(String teacherId) {
    final user = users.where((x) => x.id == teacherId).firstOrNull;
    final profile = teachers.where((x) => x.userId == teacherId).firstOrNull;
    if (user == null || user.role != Role.teacher || profile == null) {
      return null;
    }
    return teacherActivationState(
      accountStatus: user.accountStatus,
      applicationStatus: profile.status,
      documentsOverall: documentsSummaryFor(teacherId).overall,
      suspended: user.suspended,
    );
  }

  /// Explanation for a blocked student request, or null when the
  /// signed-in teacher is active. Students are never locked by this.
  String? get currentTeacherRequestBlockMessage {
    final me = currentUser;
    if (me == null || me.role != Role.teacher) return null;
    return isTeacherAccountActive(me.id) ? null : kTeacherRequestBlockedMessage;
  }

  /// Explanation for blocked teacher-student chat. Only a teacher
  /// sender is gated; students, support chat, tickets and complaints
  /// are unaffected.
  String? teacherChatBlockMessage(String senderId) {
    final sender = users.where((x) => x.id == senderId).firstOrNull;
    if (sender == null || sender.role != Role.teacher) return null;
    return isTeacherAccountActive(senderId) ? null : kTeacherChatBlockedMessage;
  }

  bool hasEligibleBlueTickPlan(String teacherId) {
    final sub = teacherAppSubscription(teacherId);
    return sub != null &&
        hasActiveAppSubscription(teacherId) &&
        (sub.plan?.blueTickEligible ?? false);
  }

  /// Separate tick status for the banner/profile/subscription UI.
  /// The signed-in teacher's application status and plan are known;
  /// for another teacher only the backend public tick is used.
  BlueTickDisplay blueTickDisplayFor(String teacherId) {
    final profile = teachers.where((x) => x.userId == teacherId).firstOrNull;
    if (profile == null) return BlueTickDisplay.notGranted;
    final isCurrent = currentUser?.id == teacherId;
    return blueTickDisplay(
      accountActive: isTeacherAccountActive(teacherId),
      backendHasBlueTick: profile.hasBlueTick,
      applicationStatus: isCurrent ? blueTickStatus : 'none',
      eligibleActivePlan: isCurrent && hasEligibleBlueTickPlan(teacherId),
    );
  }

  bool get canCurrentTeacherApplyBlueTick {
    final me = currentUser;
    if (me == null || me.role != Role.teacher) return false;
    final profile = teachers.where((x) => x.userId == me.id).firstOrNull;
    if (profile == null) return false;
    return canApplyForBlueTick(
      accountActive: isTeacherAccountActive(me.id),
      backendHasBlueTick: profile.hasBlueTick,
      applicationStatus: blueTickStatus,
      eligibleActivePlan: hasEligibleBlueTickPlan(me.id),
    );
  }

  /// Blue Tick icon: only a granted tick on an approved, active
  /// account. An existing backend/free tick stays ineffective while
  /// the teacher is pending, and Starter/no plan creates no tick.
  bool isBlueTickTeacher(String teacherId) =>
      blueTickDisplayFor(teacherId) == BlueTickDisplay.granted;

  /// Makes a referral code unique, appending -2, -3… on collision.
  String uniqueReferralCode(String base) {
    var code = base;
    var n = 2;
    while (!isReferralCodeUnique(code)) {
      code = '$base-$n';
      n++;
    }
    return code;
  }

  /// Students this teacher referred via their code.
  List<StudentProfile> referredStudents(String teacherId) => students
      .where(
        (s) =>
            s.source == StudentSource.teacherReferral &&
            s.referredByTeacherId == teacherId,
      )
      .toList();

  /// Reward earned from referred students (their teacher share, at the
  /// configurable referral reward %).
  double referralRewardEarned(String teacherId) {
    return payments
        .where(
          (p) =>
              p.teacherId == teacherId &&
              p.status == PaymentStatus.succeeded &&
              students.any(
                (st) =>
                    st.userId == p.studentId &&
                    st.source == StudentSource.teacherReferral,
              ),
        )
        .fold(0.0, (s, p) => s + p.teacherShare);
  }

  // ---------- teacher-set student fees (2026-12-12) ----------
  /// Applies a teacher-set fee that the BACKEND has already accepted
  /// to the local cache. Never call this to invent a fee: without a
  /// real assignment id the student still cannot pay
  /// ([StudentProfile.hasTeacherSetFee]).
  StudentProfile recordTeacherSetFee({
    required String teacherId,
    required String studentId,
    required String course,
    required double feeUsd,
    required int classesPerWeek,
    required String assignmentBackendId,
  }) {
    var student = students.where((x) => x.userId == studentId).firstOrNull;
    if (student == null) {
      student = StudentProfile(
        userId: studentId,
        age: 0,
        level: 'Beginner',
        course: course,
      );
      students.add(student);
    }
    student
      ..teacherId = teacherId
      ..course = course
      ..teacherSetFee = feeUsd
      ..feeClassesPerWeek = classesPerWeek
      ..assignmentBackendId = assignmentBackendId;
    notifyListeners();
    return student;
  }

  /// The teacher records the fee discussed/confirmed with a student:
  /// how many dollars, what the student wants to study and the
  /// classes per week. Backend RPC only -- the local cache changes
  /// ONLY after the server accepts it, so "live now" is never claimed
  /// for a fee the student could not really pay. The RPC checks the
  /// teacher is approved/active, a real trial/chat/accepted-request/
  /// assignment relationship exists, the student has no other active
  /// teacher, the course and bounds, and notifies the student without
  /// any amount. Throws [StateError] with the server's honest reason.
  Future<StudentProfile> setStudentFeeBackend({
    required String teacherId,
    required String studentId,
    required String course,
    required double feeUsd,
    required int classesPerWeek,
  }) async {
    if (!isValidTeacherSetFee(feeUsd)) {
      throw StateError(
        'Enter the confirmed monthly fee in dollars (at least '
        '\$${kMinTeacherSetFeeUsd.toStringAsFixed(2)}).',
      );
    }
    if (!kClassesPerWeekOptions.contains(classesPerWeek)) {
      throw StateError('Choose the classes per week (1 to 7).');
    }
    final me = currentUser;
    if (me == null || me.role != Role.teacher || me.id != teacherId) {
      throw StateError('Only the teacher can set a student fee.');
    }
    if (!hasBackendSession) {
      throw StateError(
        'Please log in again to set a fee, so it is saved for the '
        'student. Nothing was changed.',
      );
    }
    final studentBid = backendIdFor(studentId);
    if (studentBid == null) {
      throw StateError('This student is not synced to the backend yet.');
    }
    var courseId = _courseIdFor(course);
    if (courseId == null) {
      try {
        await _loadCourses();
      } catch (e) {
        throw StateError(_backendError(e));
      }
      courseId = _courseIdFor(course);
    }
    if (courseId == null) {
      throw StateError(
        'That course is not available on the server yet. Please '
        'contact the academy. Nothing was changed.',
      );
    }
    dynamic res;
    try {
      res = await supabase.rpc('set_teacher_student_fee', {
        'p_student_id': studentBid,
        'p_course_id': courseId,
        'p_fee_cents': (feeUsd * 100).round(),
        'p_classes_per_week': classesPerWeek,
      });
    } catch (e) {
      throw StateError(_backendError(e));
    }
    final assignmentId = res is String
        ? res
        : res is Map
        ? '${res['assignment_id'] ?? res['id'] ?? ''}'
        : '';
    if (!isBackendUuid(assignmentId)) {
      throw StateError(
        'The server did not confirm the fee. Please refresh and '
        'check before trying again.',
      );
    }
    return recordTeacherSetFee(
      teacherId: teacherId,
      studentId: studentId,
      course: course,
      feeUsd: feeUsd,
      classesPerWeek: classesPerWeek,
      assignmentBackendId: assignmentId,
    );
  }

  // ---------- free messaging quota (SPEC v2) ----------
  /// Staff and subscribed users message without limits. A teacher with an
  /// active app subscription has access; students need a bought
  /// messaging plan after their free quota.
  bool hasMessagingAccess(String userId) {
    final u = userById(userId);
    if (u.role == Role.teacher && hasActiveAppSubscription(userId)) {
      return true;
    }
    if (u.role == Role.student) {
      // No student subscription: paying the decided fee unlocks messaging.
      return enrollments.any((e) => e.studentId == userId && e.active) ||
          payments.any(
            (pay) =>
                pay.studentId == userId &&
                pay.status == PaymentStatus.succeeded,
          );
    }
    return messagingSubscribers.contains(userId);
  }

  int messagesUsedIn(String convId) =>
      messages.where((m) => m.conversationId == convId).length;

  /// Chat limit rule: students send unlimited messages. A teacher may
  /// send up to [Conversation.messageLimit] messages while the student
  /// has not replied; a student reply resets the teacher's allowance.
  /// This counts the teacher's trailing messages since the student's
  /// last message (all of them if the student never replied).
  int teacherMessagesSinceStudentReply(String convId) {
    final conv = conversations.where((c) => c.id == convId).firstOrNull;
    if (conv == null) return 0;
    String? studentId;
    for (final id in conv.participantIds) {
      final u = users.where((u) => u.id == id).firstOrNull;
      if (u != null && u.role == Role.student) {
        studentId = id;
        break;
      }
    }
    if (studentId == null) return 0;
    var streak = 0;
    for (final m in messagesFor(convId).reversed) {
      if (m.senderId == studentId) break;
      streak++;
    }
    return streak;
  }

  /// Teacher messages left before a student reply is needed. Students
  /// are unlimited, so this never limits the student side.
  int messagesRemainingInConversation(String convId) {
    final conv = conversations.where((c) => c.id == convId).firstOrNull;
    final limit = conv?.messageLimit ?? chatMessageLimit;
    return (limit - teacherMessagesSinceStudentReply(convId)).clamp(0, limit);
  }

  PrivacyCheck? _chatBlock(String convId, String senderId) {
    final conv = conversations.where((c) => c.id == convId).firstOrNull;
    if (conv == null) return const PrivacyCheck(true, 'Chat not found.');
    final activationBlock = teacherChatBlockMessage(senderId);
    if (activationBlock != null) return PrivacyCheck(true, activationBlock);
    if (conv.status != 'open') {
      return PrivacyCheck(
        true,
        'This chat is ${conv.status}. Start a new chat to continue.',
      );
    }
    final sender = users.where((u) => u.id == senderId).firstOrNull;
    if (sender != null &&
        sender.role == Role.teacher &&
        messagesRemainingInConversation(convId) <= 0) {
      return PrivacyCheck(
        true,
        'Message limit reached (${conv.messageLimit} messages without a student reply). Please wait for the student to reply.',
      );
    }
    return null;
  }

  /// Teacher subscription purchase (Starter $10 / Standard $20 / Unlimited
  /// $30) — teachers only. Students never buy a subscription; they pay
  /// the teacher-set fee. The payment is recorded in OUR database
  /// first (see recordPayment). The provider used
  /// is [activePaymentProvider]: Google Play Billing on Play builds,
  /// Stripe on web / direct-APK builds.
  void buyMessagingPlan(String userId, String planName) {
    if (kPlayStoreBuild) return; // Play: use buyTeacherSubscriptionWithPlay
    // Teachers only: students never buy a subscription.
    if (userById(userId).role != Role.teacher) return;
    final plan = appPlanByName(planName);
    final card = cardsForStudent(userId).firstOrNull;
    if (plan != null) {
      recordPayment(
        studentId: userId,
        teacherId: '',
        amount: plan.monthlyFee,
        course: '$planName app plan',
        paymentMethodId: card?.stripePaymentMethodId ?? '',
      );
    }
    messagingSubscribers.add(userId);
    _notify(
      userId,
      'Subscription active',
      'Your $planName plan is active. Unlimited messaging unlocked. Paid via ${activePaymentProvider.label}.',
    );
    notifyListeners();
  }

  /// Free quota is backend-configurable from the web portals in production.
  bool updateFreeMessageQuota(int quota) {
    if (quota < 0 || quota > 100) return false;
    settings.freeMessageQuota = quota;
    notifyListeners();
    return true;
  }

  void rescheduleClass(String classId, DateTime newTime) {
    final c = classes.firstWhere((x) => x.id == classId);
    c.dateTime = newTime;
    c.status = ClassStatus.rescheduled;
    if (c.backendId == null) {
      _fireWrite('class:${c.id}', () => _pushClass(c));
    }
    if (c.backendId != null) {
      _fireWrite(
        'classReschedule:${c.id}',
        () => supabase.update('class_sessions', 'id=eq.${c.backendId}', {
          'scheduled_start': newTime.toUtc().toIso8601String(),
          'status': 'scheduled',
        }),
      );
    }
    _notify(
      c.studentId,
      'Class rescheduled',
      'Your ${c.course} class with ${userById(c.teacherId).name} moved to ${newTime.day}/${newTime.month} at ${newTime.hour}:${newTime.minute.toString().padLeft(2, '0')}.',
    );
    notifyListeners();
  }

  void cancelClass(String classId) {
    final c = classes.firstWhere((x) => x.id == classId);
    c.status = ClassStatus.cancelled;
    if (c.backendId != null) {
      _fireWrite(
        'classCancel:${c.id}',
        () => supabase.update('class_sessions', 'id=eq.${c.backendId}', {
          'status': 'cancelled',
        }),
      );
    }
    notifyListeners();
  }

  // ---------- chat ----------
  PrivacyCheck sendMessage(String convId, String senderId, String text) {
    // Free-messaging quota (SPEC v2): once the free messages are used up
    // and the fee/subscription is not paid, messaging locks.
    final block = _chatBlock(convId, senderId);
    if (block != null) return block;
    final check = checkPrivacy(text);
    if (check.blocked) return check;
    final msg = ChatMessage(
      id: 'msg_${DateTime.now().millisecondsSinceEpoch}',
      conversationId: convId,
      senderId: senderId,
      text: text,
      time: DateTime.now(),
    );
    messages.add(msg);
    final convForPush = conversations.where((c) => c.id == convId).firstOrNull;
    if (convForPush != null) {
      _fireWrite('chat:${msg.id}', () => _pushChatMessage(convForPush, msg));
    }
    final conv = conversations.firstWhere((c) => c.id == convId);
    for (final p in conv.participantIds) {
      if (p != senderId) {
        _notify(
          p,
          'New message',
          '${userById(senderId).name}: ${text.length > 60 ? '${text.substring(0, 60)}…' : text}',
        );
      }
    }
    notifyListeners();
    return check;
  }

  /// Sends a picture (gallery), file or voice message attachment.
  /// The hard number-privacy limit applies to captions and file names too:
  /// any phone number in the caption or file name blocks the send.
  PrivacyCheck sendAttachment(
    String convId,
    String senderId,
    ChatMessageKind kind,
    String attachmentName, {
    String caption = '',
    int? durationSeconds,
  }) {
    final block = _chatBlock(convId, senderId);
    if (block != null) return block;
    if (caption.trim().isNotEmpty) {
      final captionCheck = checkPrivacy(caption);
      if (captionCheck.blocked) return captionCheck;
    }
    final nameCheck = checkPrivacy(attachmentName);
    if (nameCheck.blocked) return nameCheck;
    final msg = ChatMessage(
      id: 'msg_${DateTime.now().millisecondsSinceEpoch}',
      conversationId: convId,
      senderId: senderId,
      text: caption,
      time: DateTime.now(),
      kind: kind,
      attachmentName: attachmentName,
      durationSeconds: durationSeconds,
    );
    messages.add(msg);
    final convForPush = conversations.where((c) => c.id == convId).firstOrNull;
    if (convForPush != null) {
      _fireWrite('chat:${msg.id}', () => _pushChatMessage(convForPush, msg));
    }
    final conv = conversations.firstWhere((c) => c.id == convId);
    final label = switch (kind) {
      ChatMessageKind.image => 'Photo',
      ChatMessageKind.file => 'File: $attachmentName',
      ChatMessageKind.voice => 'Voice message (${durationSeconds ?? 0}s)',
      ChatMessageKind.location => 'Live location',
      ChatMessageKind.text => caption,
    };
    for (final p in conv.participantIds) {
      if (p != senderId) {
        _notify(p, 'New message', '${userById(senderId).name}: $label');
      }
    }
    notifyListeners();
    return const PrivacyCheck(false, '');
  }

  /// Shares a live location in chat (WhatsApp-style, SPEC v2).
  /// Coordinates come from the device GPS (permission required).
  /// Sharing is opt-in per message and lasts [minutes] (default 60).
  PrivacyCheck sendLiveLocation(
    String convId,
    String senderId, {
    required double latitude,
    required double longitude,
    int minutes = 60,
  }) {
    final block = _chatBlock(convId, senderId);
    if (block != null) return block;
    final until = DateTime.now().add(Duration(minutes: minutes));
    final msg = ChatMessage(
      id: 'msg_${DateTime.now().millisecondsSinceEpoch}',
      conversationId: convId,
      senderId: senderId,
      text: 'Live location',
      time: DateTime.now(),
      kind: ChatMessageKind.location,
      latitude: latitude,
      longitude: longitude,
      liveUntil: until,
    );
    messages.add(msg);
    final convForPush = conversations.where((c) => c.id == convId).firstOrNull;
    if (convForPush != null) {
      _fireWrite('chat:${msg.id}', () => _pushChatMessage(convForPush, msg));
    }
    final conv = conversations.firstWhere((c) => c.id == convId);
    for (final p in conv.participantIds) {
      if (p != senderId) {
        _notify(
          p,
          'Live location shared',
          '${userById(senderId).name} shared their live location for $minutes minutes.',
        );
      }
    }
    notifyListeners();
    return const PrivacyCheck(false, '');
  }

  String _backendError(Object e) {
    final text = '$e';
    final gate = teacherActivationMessageForBackendError(text);
    if (gate != null) return gate;
    final m = RegExp(r'"message"\s*:\s*"([^"]+)"').firstMatch(text);
    return m?.group(1) ?? text;
  }

  /// Opens (or reuses) a teacher-student chat through the backend RPC.
  /// A teacher starting a NEW chat is charged the configured points
  /// (default 10) atomically in Postgres; reopening an active chat and
  /// student-started chats charge nothing.
  Future<Conversation> openConversationBackend(
    String otherLocalId,
    String title,
  ) async {
    final me = currentUser;
    if (me != null && me.role == Role.teacher) {
      final activationBlock = teacherChatBlockMessage(me.id);
      if (activationBlock != null) {
        throw TeacherActivationException(activationBlock);
      }
    }
    if (me == null || !hasBackendSession) {
      throw StateError('Please log in again to open chat.');
    }
    final otherBid = backendIdFor(otherLocalId);
    if (otherBid == null) {
      throw StateError('This user is not synced to the backend yet.');
    }
    dynamic res;
    try {
      res = me.role == Role.teacher
          ? await supabase.rpc('open_teacher_chat', {'p_student_id': otherBid})
          : await supabase.rpc('open_student_chat', {'p_teacher_id': otherBid});
    } catch (e) {
      final message = _backendError(e);
      if (message == kTeacherNotApprovedMessage) {
        throw TeacherActivationException(message);
      }
      throw StateError(message);
    }
    if (res is! Map || res['conversation'] is! Map) {
      throw StateError('Chat could not be opened.');
    }
    final row = Map<String, dynamic>.from(res['conversation'] as Map);
    final conv = conversationFromRow(row, localIdForBackend, title);
    final idx = conversations.indexWhere(
      (c) => c.backendId == conv.backendId || c.id == conv.id,
    );
    if (idx >= 0) {
      conversations[idx] = conv;
    } else {
      conversations.add(conv);
    }
    if (res['balance'] is num) {
      pointsBalance = (res['balance'] as num).toInt();
    }
    notifyListeners();
    return conv;
  }

  /// Presence heartbeat: updates last_seen and marks incoming chat
  /// messages delivered on the backend.
  Future<void> touchPresence({bool notify = true}) async {
    final me = currentUser;
    if (me == null || !hasBackendSession) return;
    try {
      await supabase.rpc('touch_presence', {'p_timezone': me.timezone});
      me.lastSeenAt = DateTime.now();
      _presenceTimer ??= Timer.periodic(
        const Duration(seconds: 45),
        (_) => unawaited(touchPresence(notify: false)),
      );
      if (notify) notifyListeners();
    } catch (_) {
      // Presence is best-effort; chat itself reports real errors.
    }
  }

  Future<void> _refreshChatCounterparts({bool notify = true}) async {
    if (!hasBackendSession) return;
    final rows = _rows(await supabase.rpc('get_my_chat_counterparts', {}));
    for (final r in rows) {
      final profile = chatCounterpartFromRow(r);
      chatCounterparts[profile.conversationId] = profile;
      final localId = localIdForBackend(profile.userId);
      final user = users.where((u) => u.id == localId).firstOrNull;
      if (user != null) {
        user
          ..name = profile.name.isNotEmpty ? profile.name : user.name
          ..country = profile.country.isNotEmpty
              ? profile.country
              : user.country
          ..timezone = profile.timezone.isNotEmpty
              ? profile.timezone
              : user.timezone
          ..publicId = profile.publicId
          ..lastSeenAt = profile.lastSeenAt;
      }
    }
    if (notify) notifyListeners();
  }

  ChatCounterpartProfile? chatCounterpartFor(Conversation conv) =>
      chatCounterparts[conv.backendId ?? conv.id] ?? chatCounterparts[conv.id];

  /// Opens/refreshes one chat: presence, read receipts, latest messages
  /// and counterpart online/profile details from Supabase.
  Future<void> refreshChatBackend(String conversationId) async {
    final conv = conversations.where((c) => c.id == conversationId).firstOrNull;
    if (conv == null || conv.backendId == null || !hasBackendSession) return;
    try {
      await touchPresence(notify: false);
      await supabase.rpc('mark_conversation_read', {
        'p_conversation_id': conv.backendId,
      });
      await _refreshChatCounterparts(notify: false);
      final msgs = _rows(
        await supabase.select(
          'messages',
          query:
              'select=*&conversation_id=eq.${conv.backendId}'
              '&order=created_at.asc&limit=500',
        ),
      );
      mergeSynced(
        messages,
        msgs.map((r) => messageFromRow(r, localIdForBackend, conv.id)).toList(),
        (m) => m.backendId,
        (m) => m.id,
      );
      notifyListeners();
    } catch (e) {
      lastSyncError = 'Chat refresh pending: $e';
    }
  }

  Future<PrivacyCheck> sendMessageBackend(
    String convId,
    String senderId,
    String text,
  ) async {
    final block = _chatBlock(convId, senderId);
    if (block != null) return block;
    final check = checkPrivacy(text);
    if (check.blocked) return check;
    final conv = conversations.firstWhere((c) => c.id == convId);
    if (!hasBackendSession || conv.backendId == null) {
      return const PrivacyCheck(
        true,
        'Please log in again so the message can be delivered.',
      );
    }
    final msg = ChatMessage(
      id: 'msg_${DateTime.now().millisecondsSinceEpoch}',
      conversationId: convId,
      senderId: senderId,
      text: text,
      time: DateTime.now(),
    );
    try {
      await _pushChatMessage(conv, msg);
    } catch (e) {
      return PrivacyCheck(true, _backendError(e));
    }
    messages.add(msg);
    if (userById(senderId).role == Role.student) {
      conv.lastStudentReplyAt = DateTime.now();
    }
    notifyListeners();
    return check;
  }

  /// Uploads real recorded audio to private chat storage, then sends it.
  Future<PrivacyCheck> sendVoiceBackend(
    String convId,
    String senderId,
    Uint8List bytes,
    int durationSeconds,
  ) async {
    final block = _chatBlock(convId, senderId);
    if (block != null) return block;
    final conv = conversations.firstWhere((c) => c.id == convId);
    final me = currentUser;
    final myBid = me?.backendId ?? supabase.authUserId;
    if (!hasBackendSession || conv.backendId == null || myBid == null) {
      return const PrivacyCheck(
        true,
        'Please log in again so the message can be delivered.',
      );
    }
    if (bytes.isEmpty) {
      return const PrivacyCheck(true, 'Voice recording failed.');
    }
    final fileName = 'voice_${DateTime.now().millisecondsSinceEpoch}.m4a';
    final path = '$myBid/$fileName';
    try {
      await supabase.uploadObject('chat-attachments', path, bytes, 'audio/mp4');
    } catch (e) {
      return PrivacyCheck(true, _backendError(e));
    }
    final msg = ChatMessage(
      id: 'msg_${DateTime.now().millisecondsSinceEpoch}',
      conversationId: convId,
      senderId: senderId,
      text: '',
      time: DateTime.now(),
      kind: ChatMessageKind.voice,
      attachmentName: fileName,
      attachmentPath: path,
      durationSeconds: durationSeconds,
    );
    try {
      await _pushChatMessage(conv, msg);
    } catch (e) {
      return PrivacyCheck(true, _backendError(e));
    }
    messages.add(msg);
    if (userById(senderId).role == Role.student) {
      conv.lastStudentReplyAt = DateTime.now();
    }
    notifyListeners();
    return const PrivacyCheck(false, '');
  }

  Future<Uint8List> downloadVoiceMessage(ChatMessage msg) async {
    final path = msg.attachmentPath;
    if (path == null || !path.contains('/')) {
      throw StateError('Voice file is not available for this old message.');
    }
    return supabase.downloadObject('chat-attachments', path);
  }

  Future<PrivacyCheck> sendAttachmentBackend(
    String convId,
    String senderId,
    ChatMessageKind kind,
    String attachmentName, {
    String caption = '',
    int? durationSeconds,
  }) async {
    final block = _chatBlock(convId, senderId);
    if (block != null) return block;
    if (caption.trim().isNotEmpty) {
      final c = checkPrivacy(caption);
      if (c.blocked) return c;
    }
    final nameCheck = checkPrivacy(attachmentName);
    if (nameCheck.blocked) return nameCheck;
    final conv = conversations.firstWhere((c) => c.id == convId);
    if (!hasBackendSession || conv.backendId == null) {
      return const PrivacyCheck(
        true,
        'Please log in again so the message can be delivered.',
      );
    }
    final msg = ChatMessage(
      id: 'msg_${DateTime.now().millisecondsSinceEpoch}',
      conversationId: convId,
      senderId: senderId,
      text: caption,
      time: DateTime.now(),
      kind: kind,
      attachmentName: attachmentName,
      durationSeconds: durationSeconds,
    );
    try {
      await _pushChatMessage(conv, msg);
    } catch (e) {
      return PrivacyCheck(true, _backendError(e));
    }
    messages.add(msg);
    notifyListeners();
    return const PrivacyCheck(false, '');
  }

  Future<PrivacyCheck> sendLiveLocationBackend(
    String convId,
    String senderId, {
    required double latitude,
    required double longitude,
    int minutes = 60,
  }) async {
    final block = _chatBlock(convId, senderId);
    if (block != null) return block;
    final conv = conversations.firstWhere((c) => c.id == convId);
    if (!hasBackendSession || conv.backendId == null) {
      return const PrivacyCheck(
        true,
        'Please log in again so the message can be delivered.',
      );
    }
    final msg = ChatMessage(
      id: 'msg_${DateTime.now().millisecondsSinceEpoch}',
      conversationId: convId,
      senderId: senderId,
      text: 'Live location',
      time: DateTime.now(),
      kind: ChatMessageKind.location,
      latitude: latitude,
      longitude: longitude,
      liveUntil: DateTime.now().add(Duration(minutes: minutes)),
    );
    try {
      await _pushChatMessage(conv, msg);
    } catch (e) {
      return PrivacyCheck(true, _backendError(e));
    }
    messages.add(msg);
    notifyListeners();
    return const PrivacyCheck(false, '');
  }

  /// Buy a points package through Stripe PaymentSheet. Points are
  /// credited only by the verified Stripe webhook (complete_payment),
  /// never by the PaymentSheet result alone; we poll the wallet.
  void _applyStudentRequestQuota(Map quota) {
    studentRequestPlanName = '${quota['plan_name'] ?? studentRequestPlanName}';
    studentRequestMonthlyLimit =
        (quota['monthly_limit'] as num?)?.toInt() ?? studentRequestMonthlyLimit;
    studentRequestsUsedThisMonth =
        (quota['used_this_month'] as num?)?.toInt() ??
        studentRequestsUsedThisMonth;
    requestWalletBalance =
        (quota['request_wallet_balance'] as num?)?.toInt() ??
        requestWalletBalance;
    requestPointCost =
        (quota['request_point_cost'] as num?)?.toInt() ?? requestPointCost;
  }

  /// Monthly free student-request allowance for the current plan
  /// (Starter 5 / Pro 25 / Premium 100). Backend quota is authoritative.
  int monthlyStudentRequestLimitFor(String teacherId) {
    if (!hasActiveAppSubscription(teacherId)) return 0;
    return teacherAppSubscription(teacherId)?.plan?.monthlyStudentRequests ?? 0;
  }

  int dailyStudentRequestLimitFor(String teacherId) =>
      monthlyStudentRequestLimitFor(teacherId);

  final Map<String, Future<Uint8List?>> _studentPhotoCache = {};

  /// Student profile picture bytes (private bucket), cached per path.
  Future<Uint8List?> studentPhotoBytes(String? path) {
    final p = path?.trim() ?? '';
    if (p.isEmpty || p.startsWith('http')) return Future.value(null);
    return _studentPhotoCache.putIfAbsent(p, () async {
      try {
        return await supabase.downloadObject('student-profile-pictures', p);
      } catch (_) {
        return null;
      }
    });
  }

  /// Send a request to a new student. Backend uses the monthly free
  /// allowance first, then the separate Request Wallet.
  Future<String?> sendStudentRequest(NewStudentListing student) async {
    if (currentUser?.role != Role.teacher) {
      return 'Only teachers can send student requests.';
    }
    final activationBlock = currentTeacherRequestBlockMessage;
    if (activationBlock != null) return activationBlock;
    if (!hasBackendSession) {
      return 'Please log in again so the request can be sent.';
    }
    try {
      final res = await supabase.rpc('send_student_request', {
        'p_student_id': student.studentBackendId,
        'p_message': null,
      });
      if (res is Map && res['quota'] is Map) {
        _applyStudentRequestQuota(res['quota'] as Map);
      }
      student.alreadyRequested = true;
      notifyListeners();
      return null;
    } catch (e) {
      return _backendError(e);
    }
  }

  /// Claim today's free reward points (10/day, once per day,
  /// idempotent on the backend). Returns error or null.
  Future<String?> claimDailyRewardPoints() async {
    if (currentUser?.role != Role.teacher) {
      return 'Only teachers can claim daily reward points.';
    }
    try {
      final res = await supabase.rpc('claim_daily_reward_points', {});
      if (res is Map) {
        pointsBalance = (res['balance'] as num?)?.toInt() ?? pointsBalance;
        dailyRewardPoints =
            (res['points'] as num?)?.toInt() ?? dailyRewardPoints;
        dailyRewardClaimedToday = true;
      }
      await refreshFromBackend();
      return null;
    } catch (_) {
      return 'Could not claim daily points. Check your internet and try again.';
    }
  }

  Future<bool> buyPointsWithStripe(PointsPackage pkg) async {
    if (kPlayStoreBuild) {
      throw const StripePaymentException(
        'In the Play Store app this is paid with Google Play Billing, not Stripe.',
      );
    }
    _requireBackendSession();
    if (currentUser?.role != Role.teacher) {
      throw const StripePaymentException('Only teachers buy points.');
    }
    final before = pointsBalance ?? 0;
    final body = <String, Object?>{
      'payment_type': 'teacher_points',
      'points_package_id': pkg.id,
      'description': '${pkg.points} teacher chat points',
      'save_card': true,
    };
    final intent = await _callPaymentFunction(
      'stripe-create-payment-intent',
      body,
    );
    // already_paid: the server reconciled an earlier attempt and
    // credited it; showing a sheet would charge a second time.
    if (intent['already_paid'] != true) {
      await StripeService.payWithClientSecret('${intent['client_secret']}');
      await _reconcilePaymentQuietly(body);
    }
    for (var i = 0; i < 8; i++) {
      await refreshFromBackend();
      if ((pointsBalance ?? 0) >= before + pkg.points) return true;
      await Future<void>.delayed(const Duration(seconds: 1));
    }
    return false;
  }

  /// Teacher/user refund request for a successful payment. Admin
  /// executes the Stripe refund; points are adjusted by webhook.
  Future<String> requestRefund(
    String backendPaymentId, {
    int? amountCents,
    String? reason,
  }) async {
    if (!hasBackendSession) {
      throw StateError('Please log in again to request a refund.');
    }
    try {
      final res = await supabase.rpc('request_refund', {
        'p_payment_id': backendPaymentId,
        'p_amount_cents': amountCents,
        'p_reason': reason,
      });
      await refreshFromBackend();
      if (res is Map && res['ticket'] is Map) {
        return '${(res['ticket'] as Map)['ticket_number'] ?? ''}';
      }
      return '';
    } catch (e) {
      throw StateError(_backendError(e));
    }
  }

  Future<SupportTicket> createSupportTicketBackend({
    required String department,
    required String category,
    required String subject,
    required String description,
    String priority = 'normal',
    String? conversationBackendId,
  }) async {
    if (!hasBackendSession) {
      throw StateError('Please log in again to create a support ticket.');
    }
    try {
      final res = await supabase.rpc('create_support_ticket', {
        'p_department': department,
        'p_category': category,
        'p_subject': subject,
        'p_description': description,
        'p_priority': priority,
        'p_related_conversation_id': conversationBackendId,
      });
      await refreshFromBackend();
      final number = res is Map ? '${res['ticket_number'] ?? ''}' : '';
      return supportTickets.firstWhere(
        (t) => t.ticketNumber == number,
        orElse: () => supportTickets.first,
      );
    } catch (e) {
      throw StateError(_backendError(e));
    }
  }

  Future<void> updateSupportTicketBackend(
    String ticketId, {
    String? status,
    String? note,
  }) async {
    if (!hasBackendSession) {
      throw StateError('Please log in again.');
    }
    try {
      await supabase.rpc('update_support_ticket', {
        'p_ticket_id': ticketId,
        'p_status': status,
        'p_note': note,
        'p_assigned_to': null,
        'p_escalated_to': null,
        'p_resolution_notes': null,
      });
      await refreshFromBackend();
    } catch (e) {
      throw StateError(_backendError(e));
    }
  }

  void reportMessage(
    String messageId,
    String convId,
    String by,
    String reason,
  ) {
    final m = messages.firstWhere((x) => x.id == messageId);
    m.reported = true;
    reportedChats.add(
      ReportedChat(
        id: 'rep_${DateTime.now().millisecondsSinceEpoch}',
        messageId: messageId,
        conversationId: convId,
        reportedBy: by,
        reason: reason,
        date: DateTime.now(),
      ),
    );
    notifyListeners();
  }

  // ---------- finance ----------
  /// Submit a withdrawal to the teacher's registered (verified) bank
  /// account. Bank only — no other payout method exists in the app.
  bool requestWithdrawal(String teacherId, double amount) {
    final bank = bankAccountFor(teacherId);
    if (bank == null ||
        bank.verificationStatus != VerificationStatus.verified) {
      return false;
    }
    if (amount <= 0 || amount > teacherWithdrawableBalance(teacherId)) {
      return false;
    }
    final ref =
        'WD-${DateTime.now().year}-${(withdrawals.length + 1).toString().padLeft(4, '0')}';
    final withdrawal = WithdrawalRequest(
      id: 'wd_${DateTime.now().millisecondsSinceEpoch}',
      teacherId: teacherId,
      amount: amount,
      date: DateTime.now(),
      status: WithdrawalStatus.processing,
      bankAccountId: bank.id,
      destinationMasked: bank.maskedAccountNumber,
      transactionReference: ref,
    );
    withdrawals.add(withdrawal);
    _fireWrite(
      'withdrawal:${withdrawal.id}',
      () => _pushWithdrawal(withdrawal),
    );
    _notify(
      teacherId,
      'Withdrawal requested',
      'Your withdrawal of \$${amount.toStringAsFixed(2)} to ${bank.bankName} ${bank.maskedAccountNumber} is processing. Ref: $ref',
    );
    notifyListeners();
    return true;
  }

  void decideWithdrawal(String id, bool approve) {
    final w = withdrawals.firstWhere((x) => x.id == id);
    w.status = approve ? WithdrawalStatus.completed : WithdrawalStatus.rejected;
    _notify(
      w.teacherId,
      approve ? 'Payout completed' : 'Payout declined',
      'Your payout request of \$${w.amount.toStringAsFixed(2)} was ${approve ? 'completed to your bank account' : 'declined'}.',
    );
    notifyListeners();
  }

  void refundPayment(String paymentId) {
    final p = payments.firstWhere((x) => x.id == paymentId);
    p.status = PaymentStatus.refunded;
    _notify(
      p.studentId,
      'Payment refunded',
      'Your payment for ${p.course} was refunded to your original payment method.',
    );
    notifyListeners();
  }

  // ---------- complaints / admin ----------
  List<Complaint> complaintsFor(String userId) =>
      complaints.where((c) => c.fromUserId == userId).toList()
        ..sort((a, b) => b.date.compareTo(a.date));

  /// Submit a complaint; generates the unique ticket number.
  Complaint submitComplaint({
    required String fromUserId,
    required String category,
    required String subject,
    required String description,
    String? attachmentName,
    String? relatedUserId,
    ComplaintPriority priority = ComplaintPriority.medium,
  }) {
    final n = 1001 + complaints.length;
    final c = Complaint(
      id: 'cmp_${DateTime.now().millisecondsSinceEpoch}',
      ticketNumber: 'HAMNA-CMP-$n',
      fromUserId: fromUserId,
      category: category,
      subject: subject,
      description: description,
      attachmentName: attachmentName,
      relatedUserId: relatedUserId,
      priority: priority,
      status: ComplaintStatus.newTicket,
      date: DateTime.now(),
      history: ['Ticket HAMNA-CMP-$n created'],
    );
    complaints.add(c);
    _fireWrite('complaint:${c.id}', () => _pushComplaint(c));
    _notify(
      fromUserId,
      'Complaint received',
      'Your complaint ticket ${c.ticketNumber} has been created.',
    );
    notifyListeners();
    return c;
  }

  void addComplaint(Complaint c) {
    complaints.add(c);
    notifyListeners();
  }

  void setComplaintStatus(String id, ComplaintStatus status) {
    final c = complaints.firstWhere((x) => x.id == id);
    c.status = status;
    c.history.add('Status: ${complaintStatusLabel(status)}');
    if (c.backendId != null) {
      const backendStatus = {
        ComplaintStatus.newTicket: 'new',
        ComplaintStatus.assigned: 'assigned',
        ComplaintStatus.inProgress: 'in_progress',
        ComplaintStatus.pending: 'pending',
        ComplaintStatus.escalated: 'escalated',
        ComplaintStatus.resolved: 'resolved',
        ComplaintStatus.reopened: 'reopened',
        ComplaintStatus.closed: 'closed',
      };
      _fireWrite(
        'complaintStatus:${c.id}',
        () => supabase.update('complaints', 'id=eq.${c.backendId}', {
          'status': backendStatus[status],
        }),
      );
    }
    notifyListeners();
  }

  void resolveComplaint(String id) =>
      setComplaintStatus(id, ComplaintStatus.resolved);

  void assignTeacher(String studentId, String teacherId) {
    final s = studentByUserId(studentId);
    s.teacherId = teacherId;
    _notify(
      studentId,
      'Teacher assigned',
      'You have been assigned to ${userById(teacherId).name}.',
    );
    _notify(
      teacherId,
      'Student assigned',
      '${userById(studentId).name} has been assigned to you.',
    );
    notifyListeners();
  }

  void suspendUser(String userId, bool suspend) {
    userById(userId).suspended = suspend;
    notifyListeners();
  }

  void markNotificationsRead(String uid) {
    for (final n in notifications) {
      if (n.userId == uid || n.userId == 'all') n.read = true;
    }
    final bid = backendIdFor(uid);
    if (bid != null && uid == currentUser?.id) {
      _fireWrite(
        'notificationsRead:$uid',
        () => supabase.update(
          'notifications',
          'user_id=eq.$bid&read_at=is.null',
          {'read_at': DateTime.now().toUtc().toIso8601String()},
        ),
      );
    }
    notifyListeners();
  }

  // ---------- profiles (FINAL spec sections 4 & 12) ----------
  void updateTeacherProfile(
    String teacherId, {
    String? name,
    String? country,
    String? bio,
    int? experienceYears,
    List<String>? qualifications,
    List<String>? skills,
    List<String>? courses,
    List<String>? languages,
    List<String>? timings,
  }) {
    final u = userById(teacherId);
    if (name != null && name.trim().isNotEmpty) u.name = name.trim();
    if (country != null && country.trim().isNotEmpty) {
      u.country = country.trim();
    }
    final t = teacherByUserId(teacherId);
    if (bio != null) t.bio = bio;
    if (experienceYears != null) t.experienceYears = experienceYears;
    if (qualifications != null) t.qualifications = qualifications;
    if (skills != null) t.skills = skills;
    if (courses != null) t.courses = courses;
    if (languages != null) t.languages = languages;
    if (timings != null) t.timings = timings;
    if (teacherId == currentUser?.id) {
      _fireWrite('profile:$teacherId', () => _pushProfileDetails(u));
    }
    notifyListeners();
  }

  /// Profile picture upload — SEPARATE from identity documents.
  void setProfilePicture(String userId, String fileName) {
    final u = userById(userId);
    u.profilePhoto = fileName;
    if (u.role == Role.teacher) teacherByUserId(userId).profilePhoto = fileName;
    if (u.role == Role.student) studentByUserId(userId).profilePhoto = fileName;
    notifyListeners();
  }

  /// Identity document upload — SEPARATE from profile picture.
  /// Submitting (or re-submitting) puts verification back to pending;
  /// the decision is made on the web portals in production.
  void submitIdentityDocuments(
    String teacherId, {
    required String documentType,
    String? frontPhoto,
    String? backPhoto,
    String? bFormPhoto,
  }) {
    final t = teacherByUserId(teacherId);
    t.identityDocumentType = documentType;
    t.identityFrontPhoto = frontPhoto;
    t.identityBackPhoto = backPhoto;
    t.identityBFormPhoto = bFormPhoto;
    t.identityVerificationStatus = VerificationStatus.pending;
    void rec(TeacherDocumentKind kind, String? file) {
      if (file == null || file.isEmpty) return;
      _upsertDocumentRecord(
        teacherId,
        TeacherDocumentRecord(
          kind: kind,
          status: VerificationStatus.pending,
          fileName: file,
          submittedAt: DateTime.now(),
        ),
      );
    }

    rec(TeacherDocumentKind.idCardFront, frontPhoto);
    rec(TeacherDocumentKind.idCardBack, backPhoto);
    rec(TeacherDocumentKind.bForm, bFormPhoto);
    _notify(
      teacherId,
      'Identity documents submitted',
      'Your identity verification is pending review.',
    );
    notifyListeners();
  }

  /// Face verification submission after the on-device liveness steps
  /// pass. The captured photo goes to the PRIVATE identity-documents
  /// bucket under the teacher's own folder, a teacher_documents row is
  /// recorded, and face_verification_status becomes 'pending' for
  /// admin/HR review — the app never marks a teacher face-verified
  /// itself. Returns an error message, or null on success.
  Future<void> _clearQueuedDocument(
    AppUser me,
    TeacherDocumentKind kind,
  ) async {
    final queued = pendingTeacherDocumentUploads
        .where(
          (e) =>
              e.email.toLowerCase() == me.email.toLowerCase() && e.kind == kind,
        )
        .toList();
    for (final item in queued) {
      await _repository.deletePendingDocument(item.localPath);
    }
    pendingTeacherDocumentUploads.removeWhere(
      (e) => e.email.toLowerCase() == me.email.toLowerCase() && e.kind == kind,
    );
  }

  Future<String?> submitFaceVerificationPhoto(
    Uint8List jpegBytes, {
    String? roundId,
    String? queueId,
  }) async {
    final me = currentUser;
    if (me == null || me.role != Role.teacher) {
      return 'Only a signed-in teacher can do face verification.';
    }
    if (_documentApproved(me.id, TeacherDocumentKind.faceVerification)) {
      return approvedDocumentLockedMessage;
    }
    if (roundId == null) {
      // Collection step only: staged on the phone until final Submit.
      final queued = await queueRegistrationTeacherDocuments(me, {
        TeacherDocumentKind.faceVerification: PickedFile(
          name: 'face-verification.jpg',
          mimeType: 'image/jpeg',
          bytes: jpegBytes,
        ),
      });
      return queued > 0
          ? stagedDocumentMessage
          : 'Could not save this photo on the phone. Please try again.';
    }
    if (!AppConfig.hasBackend || !supabase.hasSession) {
      return 'Please log in again, then press final Submit.';
    }
    final authId = supabase.authUserId;
    if (authId == null) {
      return 'Backend session incomplete. Please log in again.';
    }
    final path =
        '$authId/face-verification-${queueId ?? DateTime.now().millisecondsSinceEpoch}.jpg';
    final photo = await compressPhotoForUpload(jpegBytes);
    try {
      // Same path on every attempt: upload upserts and the scan RPC
      // is idempotent, so retrying a dropped connection is safe.
      await withUploadRetry(() async {
        await supabase.uploadObject(
          'identity-documents',
          path,
          photo,
          'image/jpeg',
        );
        await supabase.rpc('submit_face_verification_scan', {
          'p_storage_path': path,
          'p_scan_metadata': {'liveness_passed': true, 'source': 'camera'},
          'p_round_id': roundId,
        });
      }, byteLength: photo.length);
    } catch (e) {
      return documentUploadErrorMessage(e);
    }
    final t = teacherByUserId(me.id);
    t.faceVerificationStatus = VerificationStatus.pending;
    t.faceVerificationPhotoPath = path;
    t.faceVerified = false; // management approves onboarding within 1 day
    await _clearQueuedDocument(me, TeacherDocumentKind.faceVerification);
    _upsertDocumentRecord(
      me.id,
      TeacherDocumentRecord(
        kind: TeacherDocumentKind.faceVerification,
        status: VerificationStatus.pending,
        storagePath: path,
        submittedAt: DateTime.now(),
      ),
    );
    _notify(
      me.id,
      'Face verification under review',
      'Submitted with your documents; approval within 1 day.',
    );
    notifyListeners();
    return null;
  }

  // ---------- teacher documents + under-review flow ----------
  /// All document records for a teacher, merging stored records with
  /// legacy fields (registration attachments, identity photos, face
  /// verification status) so nothing submitted earlier disappears.
  Map<TeacherDocumentKind, TeacherDocumentRecord> teacherDocumentsFor(
    String teacherId,
  ) {
    final t = teacherByUserId(teacherId);
    final app = applicationFor(teacherId);
    final out = <TeacherDocumentKind, TeacherDocumentRecord>{
      for (final d in t.documents) d.kind: d,
    };
    void legacy(
      TeacherDocumentKind kind,
      String? fileName, [
      VerificationStatus status = VerificationStatus.notSubmitted,
    ]) {
      if (fileName == null || fileName.isEmpty) return;
      out.putIfAbsent(
        kind,
        () => TeacherDocumentRecord(
          kind: kind,
          status: status,
          fileName: fileName,
        ),
      );
    }

    legacy(
      TeacherDocumentKind.idCardFront,
      t.identityFrontPhoto ?? app?.idFrontPhoto,
    );
    legacy(
      TeacherDocumentKind.idCardBack,
      t.identityBackPhoto ?? app?.idBackPhoto,
    );
    legacy(TeacherDocumentKind.bForm, t.identityBFormPhoto ?? app?.bFormPhoto);
    legacy(TeacherDocumentKind.profilePicture, t.profilePhoto);
    legacy(TeacherDocumentKind.cv, app?.cvFile);
    legacy(
      TeacherDocumentKind.introVideo,
      (t.introVideoUrl != null && t.introVideoUrl!.isNotEmpty)
          ? t.introVideoUrl
          : app?.introVideoFile,
    );
    if (app != null && app.previousProof.isNotEmpty) {
      legacy(
        TeacherDocumentKind.priorTeachingProof,
        app.previousProof.join(', '),
      );
    }
    // Queued registration bytes are NOT under review until uploaded.
    final owner = users.where((u) => u.id == teacherId).firstOrNull;
    if (owner != null) {
      for (final q in pendingTeacherDocumentUploads.where(
        (e) => e.email.toLowerCase() == owner.email.toLowerCase(),
      )) {
        // An approved document stays locked: a copy staged earlier
        // must never cover it up and reopen it in the UI.
        if (out[q.kind]?.status == VerificationStatus.verified) continue;
        out[q.kind] = TeacherDocumentRecord(
          kind: q.kind,
          status: VerificationStatus.queued,
          fileName: q.fileName,
          submittedAt: q.queuedAt,
        );
      }
    }
    if (t.faceVerificationStatus != VerificationStatus.notSubmitted) {
      out.putIfAbsent(
        TeacherDocumentKind.faceVerification,
        () => TeacherDocumentRecord(
          kind: TeacherDocumentKind.faceVerification,
          status: t.faceVerificationStatus,
          storagePath: t.faceVerificationPhotoPath,
        ),
      );
    }
    return out;
  }

  DocumentsSummary documentsSummaryFor(String teacherId) => summarizeDocuments(
    teacherDocumentsFor(teacherId),
    teacherByUserId(teacherId).identityDocumentType,
    courses: teacherByUserId(teacherId).courses,
  );

  /// Approved (locked) in what the app already knows, including the
  /// legacy face-status field. The database trigger stays the real
  /// gate; this keeps every screen and staging path closed too.
  bool _documentApproved(String teacherId, TeacherDocumentKind kind) {
    final t = teachers.where((t) => t.userId == teacherId).firstOrNull;
    if (t == null) return false;
    if (kind == TeacherDocumentKind.faceVerification &&
        t.faceVerificationStatus == VerificationStatus.verified) {
      return true;
    }
    return t.documents.any(
      (d) => d.kind == kind && d.status == VerificationStatus.verified,
    );
  }

  void _upsertDocumentRecord(String teacherId, TeacherDocumentRecord rec) {
    final t = teacherByUserId(teacherId);
    t.documents.removeWhere((d) => d.kind == rec.kind);
    t.documents.add(rec);
  }

  /// Teacher chooses ID card or B-Form as identity document.
  void setIdentityDocumentType(String teacherId, String type) {
    teacherByUserId(teacherId).identityDocumentType = type;
    notifyListeners();
  }

  /// Submit (or resubmit) one document: upload real bytes to its
  /// private bucket under {auth_user_id}/…, record a pending
  /// teacher_documents row, then show Under review locally. On any
  /// failure nothing is marked submitted. Returns error or null.
  /// Camera-scanned identity document: upload the scan picture, then
  /// the backend auto-approves it (no gallery, no facial matching).
  Future<String?> submitIdentityDocumentScan(
    TeacherDocumentKind kind,
    Uint8List jpegBytes, {
    String? roundId,
    String? queueId,
  }) async {
    final me = currentUser;
    if (me == null || me.role != Role.teacher) {
      return 'Only a signed-in teacher can submit documents.';
    }
    if (!kind.isIdentity) return 'Not an identity document.';
    if (_documentApproved(me.id, kind)) {
      return approvedDocumentLockedMessage;
    }
    if (roundId == null) {
      final queued = await queueRegistrationTeacherDocuments(me, {
        kind: PickedFile(
          name: '${kind.backendType}-scan.jpg',
          mimeType: 'image/jpeg',
          bytes: jpegBytes,
        ),
      });
      return queued > 0
          ? stagedDocumentMessage
          : 'Could not save this scan on the phone. Please try again.';
    }
    if (!AppConfig.hasBackend || !supabase.hasSession) {
      return 'Please log in again, then press final Submit.';
    }
    final authId = supabase.authUserId;
    if (authId == null) {
      return 'Backend session incomplete. Please log in again.';
    }
    final path =
        '$authId/${kind.backendType}-scan-${queueId ?? DateTime.now().millisecondsSinceEpoch}.jpg';
    // 1600px keeps ID-card text legible for review.
    final photo = await compressPhotoForUpload(
      jpegBytes,
      maxDimension: 1600,
      quality: 82,
    );
    try {
      await withUploadRetry(() async {
        await supabase.uploadObject(
          'identity-documents',
          path,
          photo,
          'image/jpeg',
        );
        await supabase.rpc('submit_identity_document_scan', {
          'p_identity_kind': kind.identityKind,
          'p_document_type': kind.backendType,
          'p_storage_path': path,
          'p_scan_metadata': {'source': 'camera_scan'},
          'p_round_id': roundId,
        });
      }, byteLength: photo.length);
    } catch (e) {
      return documentUploadErrorMessage(e);
    }
    await _clearQueuedDocument(me, kind);
    _upsertDocumentRecord(
      me.id,
      TeacherDocumentRecord(
        kind: kind,
        status: VerificationStatus.verified,
        fileName: 'camera scan',
        storagePath: path,
        submittedAt: DateTime.now(),
      ),
    );
    final t = teacherByUserId(me.id);
    t.identityDocumentType = kind.identityKind == 'national_id'
        ? 'id_card'
        : kind.identityKind;
    t.identityVerificationStatus = VerificationStatus.verified;
    _notify(
      me.id,
      '${kind.label} approved',
      'Your scanned identity document was approved automatically.',
    );
    notifyListeners();
    return null;
  }

  int pendingTeacherDocumentCountFor(String email) =>
      pendingTeacherDocumentUploads
          .where((e) => e.email.toLowerCase() == email.toLowerCase())
          .length;

  /// Persist registration attachment bytes in app-private storage.
  /// They are queued, NOT submitted/under review, until a confirmed
  /// backend session uploads them. Returns how many were queued.
  Future<int> queueRegistrationTeacherDocuments(
    AppUser user,
    Map<TeacherDocumentKind, PickedFile> files,
  ) async {
    var queued = 0;
    for (final entry in files.entries) {
      if (documentFileTypeError(
            entry.key,
            entry.value.name,
            entry.value.mimeType,
          ) !=
          null) {
        continue; // wrong type (e.g. video as profile photo): never queue
      }
      if (_documentApproved(user.id, entry.key)) {
        continue; // approved is locked: never stage a replacement
      }
      final id =
          '${DateTime.now().millisecondsSinceEpoch}-${entry.key.backendType}';
      final localPath = await _repository.savePendingDocument(
        id,
        entry.value.bytes,
      );
      if (localPath == null) continue;
      final replaced = pendingTeacherDocumentUploads
          .where(
            (e) =>
                e.email.toLowerCase() == user.email.toLowerCase() &&
                e.kind == entry.key,
          )
          .toList();
      for (final old in replaced) {
        await _repository.deletePendingDocument(old.localPath);
      }
      pendingTeacherDocumentUploads.removeWhere(
        (e) =>
            e.email.toLowerCase() == user.email.toLowerCase() &&
            e.kind == entry.key,
      );
      pendingTeacherDocumentUploads.add(
        PendingTeacherDocumentUpload(
          id: id,
          email: user.email,
          kind: entry.key,
          fileName: entry.value.name,
          mimeType: entry.value.mimeType,
          localPath: localPath,
          queuedAt: DateTime.now(),
        ),
      );
      _upsertDocumentRecord(
        user.id,
        TeacherDocumentRecord(
          kind: entry.key,
          status: VerificationStatus.queued,
          fileName: entry.value.name,
          submittedAt: DateTime.now(),
        ),
      );
      queued++;
    }
    if (queued > 0) {
      teacherByUserId(user.id).identityVerificationStatus =
          VerificationStatus.queued;
    }
    notifyListeners();
    return queued;
  }

  /// Upload queued registration documents once this teacher has a
  /// confirmed backend session (registration with session, or first
  /// login after email confirmation). Returns uploaded count.
  Future<int> flushPendingTeacherDocuments(
    AppUser user, {
    String? roundId,
    List<String>? errors,
  }) async {
    // Staged documents never upload one by one in the background:
    // only the final Submit, inside its server round, flushes them.
    if (roundId == null) return 0;
    if (user.role != Role.teacher ||
        !AppConfig.hasBackend ||
        !supabase.hasSession ||
        supabase.authUserId == null) {
      return 0;
    }
    if (user.backendId != null && user.backendId != supabase.authUserId) {
      return 0;
    }
    user.backendId = supabase.authUserId;
    var uploaded = 0;
    final queued = pendingTeacherDocumentUploads
        .where((e) => e.email.toLowerCase() == user.email.toLowerCase())
        .toList();
    for (final item in queued) {
      final bytes = await _repository.loadPendingDocument(item.localPath);
      if (bytes == null) {
        // Bytes are gone (app data cleared): drop the stale queue entry
        // so My Documents honestly shows Not submitted for re-upload.
        pendingTeacherDocumentUploads.remove(item);
        final t = teacherByUserId(user.id);
        t.documents.removeWhere(
          (d) => d.kind == item.kind && d.status == VerificationStatus.queued,
        );
        _notify(
          user.id,
          '${item.kind.label} needs re-upload',
          'The queued file could not be found on this device. Please submit it again in My Documents / Verification.',
        );
        continue;
      }
      // Identity/face scans must go through their scan RPCs (auto-
      // approval + status), not the generic pending-document upload.
      final String? error;
      if (item.kind.isIdentity) {
        error = await submitIdentityDocumentScan(
          item.kind,
          bytes,
          roundId: roundId,
          queueId: item.id,
        );
      } else if (item.kind == TeacherDocumentKind.faceVerification) {
        error = await submitFaceVerificationPhoto(
          bytes,
          roundId: roundId,
          queueId: item.id,
        );
      } else {
        error = await _uploadTeacherDocumentFor(
          user,
          item.kind,
          PickedFile(
            name: item.fileName,
            mimeType: item.mimeType,
            bytes: bytes,
          ),
          queueId: item.id,
          roundId: roundId,
        );
      }
      if (error == null) {
        uploaded++;
      } else if (error != approvedDocumentLockedMessage) {
        errors?.add(error);
      }
      if (error == approvedDocumentLockedMessage) {
        // Approved since queueing: it must not reopen, so the queued
        // copy is dropped instead of retrying forever.
        await _clearQueuedDocument(user, item.kind);
      }
    }
    if (queued.isNotEmpty) notifyListeners();
    return uploaded;
  }

  /// Backend count/credit for one document type (null when there is
  /// no backend session — queued submissions are gated by the
  /// database when they finally upload).
  Future<Map<String, dynamic>?> documentSubmissionStatus(
    TeacherDocumentKind kind,
  ) async {
    if (!AppConfig.hasBackend || !supabase.hasSession) return null;
    try {
      final res = await supabase.rpc('my_document_submission_status', {
        'p_document_type': kind.backendType,
      });
      return res is Map ? Map<String, dynamic>.from(res) : null;
    } catch (_) {
      return null;
    }
  }

  String get _localDate {
    final n = DateTime.now();
    return '${n.year.toString().padLeft(4, '0')}-'
        '${n.month.toString().padLeft(2, '0')}-'
        '${n.day.toString().padLeft(2, '0')}';
  }

  /// Daily liveness check due? Null on network/backend error: the
  /// caller gives grace and never locks a teacher out for our server
  /// or their connection. Only after onboarding face approval.
  Future<bool?> dailyFaceCheckDue() async {
    if (!hasBackendSession || currentUser?.role != Role.teacher) return false;
    try {
      final res = await supabase.rpc('my_daily_face_status', {
        'p_local_date': _localDate,
      });
      if (res is! Map) return null;
      return res['onboarding_approved'] == true && res['done_today'] != true;
    } catch (_) {
      return null;
    }
  }

  /// Record today's liveness photo privately for management. This
  /// proves a live face was presented; it is NOT biometric
  /// same-person recognition. No fee, onboarding document untouched.
  Future<String?> recordDailyFaceCheck(Uint8List jpegBytes) async {
    final authId = supabase.authUserId;
    if (!hasBackendSession || authId == null) {
      return 'Please log in again and retry the daily face check.';
    }
    final path = '$authId/daily-face-$_localDate.jpg';
    final photo = await compressPhotoForUpload(jpegBytes);
    try {
      await withUploadRetry(() async {
        await supabase.uploadObject(
          'identity-documents',
          path,
          photo,
          'image/jpeg',
        );
        await supabase.rpc('record_daily_face_check', {
          'p_storage_path': path,
          'p_local_date': _localDate,
        });
      }, byteLength: photo.length);
      return null;
    } catch (e) {
      return documentUploadErrorMessage(e);
    }
  }

  Future<Map<String, dynamic>?> documentRoundStatus() async {
    if (!AppConfig.hasBackend || !supabase.hasSession) return null;
    try {
      final res = await supabase.rpc('my_document_round_status', {});
      return res is Map ? Map<String, dynamic>.from(res) : null;
    } catch (_) {
      return null;
    }
  }

  /// ONE final Submit: begin/reuse the server round, upload every
  /// staged document into it, then mark it submitted. A retry reuses
  /// the same open round and deterministic storage paths, so it can
  /// never duplicate rows or consume a second credit.
  Future<String?> submitDocumentRound() async {
    final me = currentUser;
    if (me == null || me.role != Role.teacher) {
      return 'Only a signed-in teacher can submit documents.';
    }
    if (!hasBackendSession) {
      return 'Please log in again, then press final Submit. '
          'Your documents are saved on this phone.';
    }
    String roundId;
    try {
      final res = await supabase.rpc('begin_document_round', {});
      roundId = res is Map ? '${res['round_id'] ?? ''}' : '';
      if (roundId.isEmpty) return 'Submission could not be started.';
    } catch (e) {
      return documentUploadErrorMessage(e);
    }
    final errors = <String>[];
    await flushPendingTeacherDocuments(me, roundId: roundId, errors: errors);
    if (errors.isNotEmpty) {
      // Round stays open; uploaded documents stay uploaded, the rest
      // stay staged. Pressing Submit again finishes the same round.
      return errors.first;
    }
    try {
      await supabase.rpc('submit_document_round', {'p_round_id': roundId});
    } catch (e) {
      return documentUploadErrorMessage(e);
    }
    await refreshTeacherDocuments();
    notifyListeners();
    return null;
  }

  /// Pay the fixed $5 fee for one complete document round. The
  /// amount and the "is a fee even due" check are server-side; the
  /// unlock credit appears only after the server verifies the Stripe
  /// payment (webhook, or PaymentIntent reconciliation). Returns an
  /// error message, or null once the credit is really in the database.
  Future<String?> payDocumentRoundFee() async {
    if (kPlayStoreBuild) {
      return 'The \$5 document fee cannot be paid in the Play Store '
          'version yet. Please contact the academy.';
    }
    if (!hasBackendSession) {
      return 'Please log in again before paying. No money was taken.';
    }
    Future<Map<String, dynamic>> call() async {
      final res = await supabase.callFunction('stripe-create-payment-intent', {
        'payment_type': 'teacher_document_fee',
        'description': 'Document resubmission fee — all documents',
      });
      if (res is Map) return Map<String, dynamic>.from(res);
      throw const StripePaymentException('Payment could not be started.');
    }

    // Phase 1: create/reconcile the intent. The sheet has not been
    // shown, so a failure here took NO money (2026-12-12: this call
    // threw on the phone over Latin-1 body encoding and was wrongly
    // reported as an unconfirmed payment).
    Map<String, dynamic> intent;
    try {
      intent = await call();
    } on StripePaymentException catch (e) {
      return e.message;
    } catch (e) {
      return paymentNotStartedMessage(e);
    }
    if (intent['already_paid'] != true) {
      final secret = intent['client_secret'];
      if (secret is! String || secret.isEmpty) {
        return 'Payment could not be started. No money was taken.';
      }
      // Phase 2: Stripe sheet. Cancel/decline messages come from
      // StripeService and already say no money was taken.
      try {
        await StripeService.payWithClientSecret(secret);
      } on StripePaymentException catch (e) {
        return e.message;
      }
      // Phase 3: sheet succeeded, so money may really have been
      // taken. Only now is "do not pay again" honest.
      try {
        intent = await call();
      } catch (e) {
        debugPrint('document fee reconciliation failed: $e');
        return paymentConfirmationPendingMessage;
      }
    }
    final status = await documentRoundStatus();
    if (status?['has_credit'] == true || status?['open_round_id'] != null) {
      return null;
    }
    return paymentConfirmationPendingMessage;
  }

  /// Collection step: validate and stage on this phone. Nothing
  /// uploads until the one final Submit (submitDocumentRound).
  Future<String?> submitTeacherDocument(
    TeacherDocumentKind kind,
    PickedFile file,
  ) async {
    final me = currentUser;
    if (me == null || me.role != Role.teacher) {
      return 'Only a signed-in teacher can submit documents.';
    }
    if (_documentApproved(me.id, kind)) {
      return approvedDocumentLockedMessage;
    }
    final wrongType = documentFileTypeError(kind, file.name, file.mimeType);
    if (wrongType != null) return wrongType;
    final tooLarge = documentTooLargeMessage(file.bytes.length);
    if (tooLarge != null) return tooLarge;
    final queued = await queueRegistrationTeacherDocuments(me, {kind: file});
    return queued > 0
        ? stagedDocumentMessage
        : 'Could not save this file on the phone. Please try again.';
  }

  Future<String?> _uploadTeacherDocumentFor(
    AppUser me,
    TeacherDocumentKind kind,
    PickedFile file, {
    String? queueId,
    String? roundId,
  }) async {
    if (roundId == null) return stagedDocumentMessage;
    if (!AppConfig.hasBackend || !supabase.hasSession) {
      return 'First confirm your email from the message we sent, '
          'then log in again and submit your documents.';
    }
    final authId = supabase.authUserId;
    if (authId == null) {
      return 'Backend session incomplete. Please log in again.';
    }
    final tooLarge = documentTooLargeMessage(file.bytes.length);
    if (tooLarge != null) return tooLarge;
    var bytes = file.bytes;
    var mimeType = file.mimeType;
    var ext = file.name.contains('.')
        ? file.name.split('.').last.toLowerCase()
        : 'bin';
    if (kind == TeacherDocumentKind.profilePicture &&
        mimeType.startsWith('image/')) {
      final compressed = await compressPhotoForUpload(bytes);
      if (!identical(compressed, bytes)) {
        bytes = compressed;
        mimeType = 'image/jpeg';
        ext = 'jpg';
      }
    }
    final suffix = queueId ?? '${DateTime.now().millisecondsSinceEpoch}';
    final path = '$authId/${kind.backendType}-$suffix.$ext';
    try {
      await withUploadRetry(() async {
        await supabase.uploadObject(kind.bucket, path, bytes, mimeType);
        final existing = await supabase.select(
          'teacher_documents',
          query:
              'select=id&teacher_id=eq.$authId&document_type=eq.${kind.backendType}&storage_path=eq.${Uri.encodeQueryComponent(path)}&limit=1',
        );
        if (existing is! List || existing.isEmpty) {
          await supabase.insert('teacher_documents', {
            'teacher_id': authId,
            'document_type': kind.backendType,
            'storage_bucket': kind.bucket,
            'storage_path': path,
            'verification_status': 'pending',
            'round_id': roundId,
          });
        }
      }, byteLength: bytes.length);
    } catch (e) {
      return documentUploadErrorMessage(e);
    }
    // Upload confirmed: clear any queued copy of this document.
    final queued = pendingTeacherDocumentUploads
        .where(
          (e) =>
              e.email.toLowerCase() == me.email.toLowerCase() && e.kind == kind,
        )
        .toList();
    for (final item in queued) {
      await _repository.deletePendingDocument(item.localPath);
    }
    pendingTeacherDocumentUploads.removeWhere(
      (e) => e.email.toLowerCase() == me.email.toLowerCase() && e.kind == kind,
    );
    _upsertDocumentRecord(
      me.id,
      TeacherDocumentRecord(
        kind: kind,
        status: VerificationStatus.pending,
        fileName: file.name,
        storagePath: path,
        submittedAt: DateTime.now(),
      ),
    );
    final t = teacherByUserId(me.id);
    switch (kind) {
      case TeacherDocumentKind.idCardFront:
        t.identityFrontPhoto = file.name;
        t.identityDocumentType = 'id_card';
        t.identityVerificationStatus = VerificationStatus.pending;
      case TeacherDocumentKind.idCardBack:
        t.identityBackPhoto = file.name;
        t.identityDocumentType = 'id_card';
        t.identityVerificationStatus = VerificationStatus.pending;
      case TeacherDocumentKind.bForm:
        t.identityBFormPhoto = file.name;
        t.identityDocumentType = 'b_form';
        t.identityVerificationStatus = VerificationStatus.pending;
      case TeacherDocumentKind.profilePicture:
        t.profilePhoto = file.name;
        me.profilePhoto = file.name;
      case TeacherDocumentKind.introVideo:
        t.introVideoUrl = file.name;
      default:
        break;
    }
    _notify(
      me.id,
      '${kind.label} submitted',
      'Your ${kind.label.toLowerCase()} is under review.',
    );
    // Email is backend-outbox only (migration 20261213006700); the
    // client must not also send it once a provider is configured.
    notifyListeners();
    return null;
  }

  /// Pull latest review decisions from the backend (admin/HR approve
  /// or reject on the web portals). Latest row per document type wins.
  Future<void> refreshTeacherDocuments() async {
    final me = currentUser;
    if (me == null || me.role != Role.teacher) return;
    if (!AppConfig.hasBackend || !supabase.hasSession) return;
    final authId = supabase.authUserId;
    if (authId == null) return;
    try {
      final rows = await supabase.select(
        'teacher_documents',
        query:
            'select=document_type,verification_status,storage_path,rejection_reason,created_at&teacher_id=eq.$authId&order=created_at.desc',
      );
      if (rows is! List) return;
      final seen = <TeacherDocumentKind>{};
      // Approved wins over any newer pending row that predates the
      // approved lock; otherwise latest row wins (query is desc).
      final ordered = rows.whereType<Map>().toList()
        ..sort((a, b) {
          final aa = a['verification_status'] == 'approved' ? 0 : 1;
          final bb = b['verification_status'] == 'approved' ? 0 : 1;
          return aa.compareTo(bb);
        });
      for (final r in ordered) {
        final kind = teacherDocumentKindFromBackend(
          '${r['document_type'] ?? ''}',
        );
        if (kind == null || !seen.add(kind)) continue;
        final status = verificationStatusFromBackend(
          r['verification_status'] as String?,
        );
        _upsertDocumentRecord(
          me.id,
          TeacherDocumentRecord(
            kind: kind,
            status: status,
            storagePath: r['storage_path'] as String?,
            submittedAt: DateTime.tryParse('${r['created_at'] ?? ''}'),
            rejectionReason: r['rejection_reason'] as String?,
          ),
        );
        if (kind == TeacherDocumentKind.faceVerification) {
          final t = teacherByUserId(me.id);
          t.faceVerificationStatus = status;
          t.faceVerified = status == VerificationStatus.verified;
        }
        if (kind.isIdentity) {
          teacherByUserId(me.id).identityVerificationStatus = status;
        }
      }
      notifyListeners();
    } catch (_) {
      // Offline: keep local records; statuses refresh next open.
    }
  }

  void updateStudentProfile(
    String studentId, {
    String? name,
    String? country,
    String? preferredLanguage,
    String? teacherGenderPreference,
    String? course,
    String? preferredTiming,
    double? monthlyBudget,
    int? age,
    List<String>? wantedCourses,
    String? studyCategory,
  }) {
    final u = userById(studentId);
    if (name != null && name.trim().isNotEmpty) u.name = name.trim();
    if (country != null && country.trim().isNotEmpty) {
      u.country = country.trim();
    }
    if (preferredLanguage != null) u.preferredLanguage = preferredLanguage;
    final st = studentByUserId(studentId);
    if (preferredLanguage != null) st.preferredLanguage = preferredLanguage;
    if (teacherGenderPreference != null) {
      st.teacherGenderPreference = teacherGenderPreference;
    }
    if (course != null) st.course = course;
    if (preferredTiming != null) st.preferredTiming = preferredTiming;
    if (monthlyBudget != null) st.monthlyBudget = monthlyBudget;
    if (age != null && age >= 4 && age <= 100) st.age = age;
    if (wantedCourses != null && wantedCourses.isNotEmpty) {
      st.wantedCourses = orderedWantedCourses(wantedCourses);
      if (st.course.trim().isEmpty) st.course = st.wantedCourses.first;
    }
    if (studyCategoryOrNull(studyCategory) != null) {
      st.studyCategory = studyCategory;
    }
    if (studentId == currentUser?.id) {
      _fireWrite('profile:$studentId', () => _pushProfileDetails(u));
    }
    notifyListeners();
  }

  // ---------- teacher bank account (FINAL spec section 10) ----------
  BankAccount? bankAccountFor(String teacherId) {
    for (final b in bankAccounts) {
      if (b.teacherId == teacherId) return b;
    }
    return null;
  }

  /// Add or change bank details. Any change requires re-verification:
  /// status returns to pending until management verifies on the web.
  BankAccount saveBankAccount({
    required String teacherId,
    required String bankName,
    required String accountHolderName,
    required String accountNumber,
    required String bankCountry,
    String swiftBic = '',
  }) {
    final existing = bankAccountFor(teacherId);
    if (existing == null) {
      final b = BankAccount(
        id: 'bank_$teacherId',
        teacherId: teacherId,
        bankName: bankName,
        accountHolderName: accountHolderName,
        accountNumber: accountNumber,
        bankCountry: bankCountry,
        swiftBic: swiftBic,
        verificationStatus: VerificationStatus.pending,
      );
      bankAccounts.add(b);
      _notify(
        teacherId,
        'Bank account added',
        'Your bank account ${b.maskedAccountNumber} is pending verification.',
      );
      notifyListeners();
      return b;
    }
    existing.bankName = bankName;
    existing.accountHolderName = accountHolderName;
    existing.accountNumber = accountNumber;
    existing.bankCountry = bankCountry;
    existing.swiftBic = swiftBic;
    existing.verificationStatus = VerificationStatus.pending;
    _notify(
      teacherId,
      'Bank details changed',
      'Changed bank details must be verified again before withdrawals.',
    );
    notifyListeners();
    return existing;
  }

  // ---------- browse teachers (FINAL spec section 13) ----------
  /// Browse search + filters over the real backend public rows.
  /// All the rules live in teacher_search.dart: approved + live +
  /// active only, the search bar looks through name, headline, bio,
  /// courses/subjects and spoken languages, and rating/timings
  /// filters only pass teachers with real reviews / duty hours.
  List<TeacherProfile> filterTeachers({
    String query = '',
    String? country,
    String? language,
    String? gender,
    String? course,
    bool kidsOnly = false,
    double? minRating,
    int? minExperienceYears,
    bool hasAvailableTimings = false,
    bool blueTickOnly = false,
  }) => filterTeacherProfiles(
    teachers,
    userById,
    TeacherSearchFilters(
      query: query,
      country: country,
      language: language,
      gender: gender,
      course: course,
      kidsOnly: kidsOnly,
      minRating: minRating,
      minExperienceYears: minExperienceYears,
      hasAvailableTimings: hasAvailableTimings,
      blueTickOnly: blueTickOnly,
    ),
    hasBlueTick: (t) => isBlueTickTeacher(t.userId),
  );

  // ---------- live class + absent invitation (FINAL spec Part 4) ----------
  void startClass(String classId) {
    final c = classes.firstWhere((x) => x.id == classId);
    c.startedAt = DateTime.now();
    notifyListeners();
  }

  void endClass(String classId) {
    final c = classes.firstWhere((x) => x.id == classId);
    c.endedAt = DateTime.now();
    if (c.startedAt != null) {
      c.actualDurationMin = c.endedAt!
          .difference(c.startedAt!)
          .inMinutes
          .clamp(1, 600);
    }
    notifyListeners();
  }

  /// "Call Student": sends an in-app class invitation (quick meeting).
  /// Recorded with time; never presented as a phone call.
  ClassInvitation inviteAbsentStudent(String classId) {
    final c = classes.firstWhere((x) => x.id == classId);
    final inv = ClassInvitation(
      id: 'inv_${DateTime.now().millisecondsSinceEpoch}',
      classId: classId,
      teacherId: c.teacherId,
      studentId: c.studentId,
      sentAt: DateTime.now(),
      meetingId: c.zoomMeetingId,
    );
    classInvitations.add(inv);
    final teacherBid = backendIdFor(c.teacherId);
    final studentBid = backendIdFor(c.studentId);
    if (teacherBid != null && studentBid != null) {
      _fireWrite(
        'invitation:${inv.id}',
        () => supabase.insert('absent_call_invitations', {
          if (c.backendId != null) 'session_id': c.backendId,
          'teacher_id': teacherBid,
          'student_id': studentBid,
          'status': 'sent',
        }),
      );
    }
    _notify(
      c.studentId,
      'Class invitation',
      '${userById(c.teacherId).name} is waiting in your ${c.course} class. Tap Join Class to enter.',
    );
    notifyListeners();
    return inv;
  }

  List<ClassInvitation> invitationsForClass(String classId) =>
      classInvitations.where((i) => i.classId == classId).toList()
        ..sort((a, b) => b.sentAt.compareTo(a.sentAt));

  // ---------- live support (FINAL spec Part 11) ----------
  List<SupportSession> supportSessionsFor(String userId) =>
      supportSessions.where((x) => x.userId == userId).toList()
        ..sort((a, b) => b.startedAt.compareTo(a.startedAt));

  SupportSession requestLiveSupport(String userId, {String? firstMessage}) {
    final session = SupportSession(
      id: 'sup_${DateTime.now().millisecondsSinceEpoch}',
      userId: userId,
      status: SupportSessionStatus.waiting,
      startedAt: DateTime.now(),
      messages: [
        SupportMessage(
          id: 'supm_${DateTime.now().millisecondsSinceEpoch}',
          sender: 'agent',
          text:
              'Assalamu Alaikum! Your live support request is recorded. An agent will reply here when live support is connected.',
          time: DateTime.now(),
        ),
      ],
    );
    if (firstMessage != null && firstMessage.trim().isNotEmpty) {
      session.messages.add(
        SupportMessage(
          id: 'supm_${DateTime.now().millisecondsSinceEpoch}_u',
          sender: 'user',
          text: firstMessage.trim(),
          time: DateTime.now(),
        ),
      );
    }
    supportSessions.add(session);
    _fireWrite('support:${session.id}', () => _pushSupportSession(session));
    notifyListeners();
    return session;
  }

  void sendSupportMessage(
    String sessionId,
    String text, {
    String? attachmentName,
  }) {
    final session = supportSessions.firstWhere((x) => x.id == sessionId);
    if (session.status == SupportSessionStatus.ended) return;
    final userMsg = SupportMessage(
      id: 'supm_${DateTime.now().millisecondsSinceEpoch}',
      sender: 'user',
      text: text,
      time: DateTime.now(),
      attachmentName: attachmentName,
    );
    session.messages.add(userMsg);
    _fireWrite(
      'supportMessage:${userMsg.id}',
      () => _pushSupportMessage(session, userMsg),
    );
    session.messages.add(
      SupportMessage(
        id: 'supm_${DateTime.now().millisecondsSinceEpoch}_a',
        sender: 'agent',
        text:
            'Your message is saved in this support session. Agent replies appear here once live support is connected.',
        time: DateTime.now(),
      ),
    );
    notifyListeners();
  }

  void endSupportSession(String sessionId, {int? rating}) {
    final session = supportSessions.firstWhere((x) => x.id == sessionId);
    session.status = SupportSessionStatus.ended;
    session.endedAt = DateTime.now();
    if (rating != null) session.rating = rating.clamp(1, 5);
    if (session.backendId != null) {
      _fireWrite(
        'supportEnd:${session.id}',
        () =>
            supabase.update('support_sessions', 'id=eq.${session.backendId}', {
              'status': 'closed',
              'ended_at': DateTime.now().toUtc().toIso8601String(),
              if (session.rating != null) 'rating': session.rating,
            }),
      );
    }
    notifyListeners();
  }

  // ---------- student payments: teacher-set fee, receipts ----------
  /// Local bookkeeping AFTER Stripe has really taken the teacher-set
  /// fee: payment record, fee enrollment, receipt. There is no plan
  /// and no fallback price -- [paidAmount] is what the server
  /// charged (or the synced teacher-set fee), and without one this
  /// refuses instead of inventing an amount. Students have no
  /// subscription. The student's notification carries no amount.
  PaymentRecord recordStudentFeePayment({
    required String studentId,
    required String teacherId,
    String paymentMethodId = '',
    String? backendPaymentId,
    String? receiptNumber,
    double? paidAmount,
  }) {
    final student = studentByUserId(studentId);
    final fee = paidAmount ?? student.teacherSetFee;
    if (fee == null || fee <= 0) {
      throw StateError('No teacher-set fee exists for this student.');
    }
    final record = recordPayment(
      studentId: studentId,
      teacherId: teacherId,
      amount: fee,
      course: student.course,
      paymentMethodId: paymentMethodId,
      backendPaymentId: backendPaymentId,
      receiptNumber: receiptNumber,
    );
    enrollments.add(
      StudentEnrollment(
        id: 'enr_${DateTime.now().millisecondsSinceEpoch}',
        studentId: studentId,
        teacherId: teacherId,
        course: student.course,
        feeAmount: fee,
        startDate: DateTime.now(),
      ),
    );
    student.teacherId = teacherId;
    messagingSubscribers.add(studentId);
    _notify(
      studentId,
      'Payment confirmed',
      'Your fee payment for ${student.course} is confirmed. '
          'Receipt ${record.receiptNumber}.',
    );
    _notify(
      teacherId,
      'Student paid',
      '${userById(studentId).name} paid the fee for ${student.course}.',
    );
    notifyListeners();
    return record;
  }

  /// Local bookkeeping for a pending payment Stripe has now taken.
  /// [paidAmount] is the server-charged teacher-set amount; the old
  /// pending row's amount is only a last resort for the local record
  /// and is never sent to the server.
  PaymentRecord? payPendingPayment(
    String paymentId, {
    String paymentMethodId = '',
    String? backendPaymentId,
    String? receiptNumber,
    double? paidAmount,
  }) {
    final matches = payments.where((x) => x.id == paymentId);
    if (matches.isEmpty) return null;
    final old = matches.first;
    if (old.status != PaymentStatus.pending) return null;
    final record = recordPayment(
      studentId: old.studentId,
      teacherId: old.teacherId,
      amount: paidAmount ?? old.amount,
      course: old.course,
      paymentMethodId: paymentMethodId,
      backendPaymentId: backendPaymentId,
      receiptNumber: receiptNumber,
    );
    old.status = PaymentStatus.succeeded;
    _notify(
      old.studentId,
      'Payment confirmed',
      'Your pending payment is now paid. Receipt ${record.receiptNumber}.',
    );
    notifyListeners();
    return record;
  }

  Conversation getOrCreateConversation(String a, String b, String title) {
    for (final c in conversations) {
      if (c.participantIds.contains(a) && c.participantIds.contains(b)) {
        return c;
      }
    }
    final c = Conversation(
      id: 'cv_${DateTime.now().millisecondsSinceEpoch}',
      participantIds: [a, b],
      title: title,
      kind: 'teacher-student',
    );
    conversations.add(c);
    _fireWrite('conversation:${c.id}', () => _ensureBackendConversation(c));
    notifyListeners();
    return c;
  }

  // ---------- reviews & feedback ----------
  List<Review> reviewsForTeacher(String teacherId) =>
      reviews.where((r) => r.teacherId == teacherId).toList()
        ..sort((a, b) => b.date.compareTo(a.date));

  double averageTeacherRating(String teacherId) {
    final list = reviewsForTeacher(teacherId);
    if (list.isEmpty) return teacherByUserId(teacherId).rating;
    return list.fold(0.0, (sum, r) => sum + r.stars) / list.length;
  }

  /// Student reviews a teacher (stars + written review).
  /// Contact details in the text are blocked by the privacy filter.
  bool addTeacherReview({
    required String studentId,
    required String teacherId,
    required double stars,
    required String text,
  }) {
    final student = users.where((u) => u.id == studentId).firstOrNull;
    if (student == null || student.role != Role.student) return false;
    if (text.trim().isEmpty || stars < 1 || stars > 5) return false;
    if (checkPrivacy(text).blocked) return false;
    final review = Review(
      id: 'rev_${DateTime.now().millisecondsSinceEpoch}',
      teacherId: teacherId,
      studentId: studentId,
      stars: stars,
      text: text.trim(),
      date: DateTime.now(),
    );
    reviews.add(review);
    _fireWrite(
      'review:${review.id}',
      () => _pushReview(review, 'student_to_teacher'),
    );
    final t = teacherByUserId(teacherId);
    t.reviewsCount = reviewsForTeacher(teacherId).length;
    t.rating = averageTeacherRating(teacherId);
    _notify(
      teacherId,
      'New review',
      '${student.name} rated you ${stars.toStringAsFixed(0)} stars.',
    );
    notifyListeners();
    return true;
  }

  List<StudentFeedback> feedbackForStudent(String studentId) =>
      studentFeedback.where((f) => f.studentId == studentId).toList()
        ..sort((a, b) => b.date.compareTo(a.date));

  /// Teacher gives feedback on their own student. No contact details.
  bool addStudentFeedback({
    required String teacherId,
    required String studentId,
    required double stars,
    required String text,
  }) {
    final teacher = users.where((u) => u.id == teacherId).firstOrNull;
    if (teacher == null || teacher.role != Role.teacher) return false;
    final st = students.where((x) => x.userId == studentId).firstOrNull;
    if (st == null || st.teacherId != teacherId) return false;
    if (text.trim().isEmpty || stars < 1 || stars > 5) return false;
    if (checkPrivacy(text).blocked) return false;
    final feedback = StudentFeedback(
      id: 'fb_${DateTime.now().millisecondsSinceEpoch}',
      teacherId: teacherId,
      studentId: studentId,
      stars: stars,
      text: text.trim(),
      date: DateTime.now(),
    );
    studentFeedback.add(feedback);
    _fireWrite('feedback:${feedback.id}', () => _pushFeedback(feedback));
    _notify(
      studentId,
      'Teacher feedback',
      '${teacher.name} gave you feedback (${stars.toStringAsFixed(0)} stars).',
    );
    notifyListeners();
    return true;
  }

  // ---------- required contact number ----------
  bool hasRequiredContactNumber(String userId) {
    final n = userById(userId).phoneNumber;
    return n != null && n.trim().length >= 8;
  }

  /// Sets the required contact number (country code + number).
  /// Admin-only record: never visible to the other party in the app.
  bool setContactNumber(String userId, String countryCode, String number) {
    if (!isValidContactNumber(countryCode, number)) return false;
    final u = userById(userId);
    u.phoneNumber = fullContactNumber(countryCode, number);
    if (userId == currentUser?.id) {
      _fireWrite('profile:$userId', () => _pushProfileDetails(u));
    }
    notifyListeners();
    return true;
  }

  // ---------- Google sign-in (Supabase Auth OAuth) ----------
  /// Role chosen on the Register screen before Google sign-up; used to
  /// pre-select the role on the completion screen.
  Role? googlePreferredRole;

  /// Google account waiting for role + contact-number completion.
  ({String backendId, String email, String name, Role backendRole})?
  pendingGoogleProfile;

  /// Starts Google sign-in: checks the provider is really enabled in
  /// Supabase Auth first (honest setup-required when the Google
  /// client ID/secret are missing), then opens the browser.
  Future<GoogleAuthResult> startGoogleSignIn({Role? preferredRole}) async {
    if (preferredRole != null) googlePreferredRole = preferredRole;
    if (!AppConfig.hasBackend) return GoogleAuthResult.setupRequired;
    try {
      final settings = await supabase.authSettings();
      if (!googleProviderEnabled(settings)) {
        return GoogleAuthResult.setupRequired;
      }
    } catch (_) {
      return GoogleAuthResult.failed;
    }
    final opened = await LinksService.openUrl(
      googleAuthorizeUrl(AppConfig.supabaseUrl),
    );
    return opened ? GoogleAuthResult.launched : GoogleAuthResult.failed;
  }

  /// Handles the OAuth deep-link callback. Existing accounts with a
  /// contact number sign straight in (teacher MFA still applies);
  /// new Google accounts must complete role + required contact number.
  Future<GoogleAuthResult> handleGoogleCallback(Uri uri) async {
    final callback = parseGoogleCallback(uri);
    if (callback == null) return GoogleAuthResult.failed;
    if (!callback.isSuccess) return GoogleAuthResult.failed;
    supabase.adoptOAuthSession(callback.accessToken!, callback.refreshToken);
    try {
      final auth = await supabase.authUser();
      final authId = supabase.authUserId;
      if (authId == null || auth is! Map) {
        supabase.clearSession();
        return GoogleAuthResult.failed;
      }
      final email = '${auth['email'] ?? ''}';
      final meta = auth['user_metadata'];
      final googleName = meta is Map
          ? '${meta['full_name'] ?? meta['name'] ?? ''}'
          : '';
      final rows = _rows(
        await supabase.select(
          'profiles',
          query: 'select=*&id=eq.$authId&limit=1',
        ),
      );
      if (rows.isEmpty) {
        supabase.clearSession();
        return GoogleAuthResult.failed;
      }
      final profile = rows.first;
      final role = roleFromBackend(profile['role']);
      if (role == null || accountStatusBlocksLogin(profile['account_status'])) {
        supabase.clearSession();
        return GoogleAuthResult.accountBlocked;
      }
      final contacts = _rows(
        await supabase.select(
          'profile_contacts',
          query: 'select=user_id&user_id=eq.$authId&limit=1',
        ),
      );
      var local = users
          .where(
            (u) =>
                u.backendId == authId ||
                u.email.toLowerCase() == email.toLowerCase(),
          )
          .firstOrNull;
      if (contacts.isEmpty && (local?.phoneNumber ?? '').isEmpty) {
        pendingGoogleProfile = (
          backendId: authId,
          email: email,
          name: googleName.isNotEmpty
              ? googleName
              : '${profile['full_name'] ?? ''}',
          backendRole: role,
        );
        notifyListeners();
        return GoogleAuthResult.needsProfileCompletion;
      }
      // A display/public stub (no email) is not a cached account:
      // this phone has none of the user's own data yet.
      final waitForFirstPull = local == null || local.email.isEmpty;
      if (local == null) {
        local = userFromProfileRow(
          profile,
          passwordHash: PasswordHasher.hash(email, 'google:$authId'),
        );
        users.add(local);
      }
      // Backend role wins over any stale cached role (as above).
      local.role = role;
      local
        ..backendId = authId
        ..emailVerified = true
        ..accountStatus = '${profile['account_status'] ?? ''}'
        ..suspended = false;
      if (googleName.isNotEmpty && local.name.isEmpty) {
        local.name = googleName;
      }
      _ensureLocalRoleProfile(local);
      if (local.role == Role.teacher) {
        final factors = MfaFactor.listFromUserJson(auth);
        local.mfaEnrolled = verifiedTotpFactor(factors) != null;
        if (mfaChallengeRequired(factors, aalFromJwt(supabase.userJwt))) {
          _pendingMfaUser = local;
          _pendingMfaFactorId = verifiedTotpFactor(factors)!.id;
          _pendingMfaWaitForFirstPull = waitForFirstPull;
          notifyListeners();
          return GoogleAuthResult.mfaRequired;
        }
      } else {
        local.mfaEnrolled = false;
      }
      await _finishLogin(local, waitForFirstPull: waitForFirstPull);
      return GoogleAuthResult.success;
    } catch (_) {
      supabase.clearSession();
      return GoogleAuthResult.failed;
    }
  }

  /// Completes a new Google account: role selection (teacher/student)
  /// + required contact number with country code, saved via the
  /// complete_oauth_profile RPC (first-completion only on the server).
  Future<GoogleAuthResult> completeGoogleProfile({
    required Role role,
    required String countryCode,
    required String number,
    String country = '',
    int? studentAge,
    String? studyCategory,
    List<String> wantedCourses = const [],
  }) async {
    final pending = pendingGoogleProfile;
    if (pending == null || !supabase.hasSession) {
      return GoogleAuthResult.failed;
    }
    if (!isValidContactNumber(countryCode, number)) {
      return GoogleAuthResult.failed;
    }
    if (role == Role.student &&
        (studentAge == null || studentAge < 4 || studentAge > 100)) {
      return GoogleAuthResult.failed;
    }
    try {
      await supabase.rpc('complete_oauth_profile', {
        'requested_role': role.name,
        'phone_country_code': countryCode,
        'phone_number': number.replaceAll(RegExp(r'[^0-9]'), ''),
        'student_age': role == Role.student ? studentAge : null,
      });
    } catch (_) {
      return GoogleAuthResult.failed;
    }
    var local = users
        .where((u) => u.backendId == pending.backendId)
        .firstOrNull;
    if (local == null) {
      local = AppUser(
        id: 'u_${DateTime.now().millisecondsSinceEpoch}',
        name: pending.name,
        email: pending.email,
        password: PasswordHasher.hash(
          pending.email,
          'google:${pending.backendId}',
        ),
        role: role,
        country: country.isEmpty ? 'Pakistan' : country,
        timezone: 'Asia/Karachi',
        avatarColor: 0xFF0B1F3A,
        emailVerified: true,
        phoneNumber: fullContactNumber(countryCode, number),
        backendId: pending.backendId,
      );
      users.add(local);
    } else {
      local.phoneNumber = fullContactNumber(countryCode, number);
    }
    _ensureLocalRoleProfile(local);
    if (role == Role.student && studentAge != null) {
      studentByUserId(local.id).age = studentAge;
    }
    if (role == Role.student && wantedCourses.isNotEmpty) {
      final st = studentByUserId(local.id);
      st.wantedCourses = orderedWantedCourses(wantedCourses);
      st.studyCategory = studyCategoryOrNull(studyCategory);
      if (st.course.trim().isEmpty) st.course = st.wantedCourses.first;
      // Push category + courses before the login pull.
      local.backendSyncPending = true;
    }
    pendingGoogleProfile = null;
    googlePreferredRole = null;
    // Just-completed account: no reliable local cache, pull first.
    await _finishLogin(local, waitForFirstPull: true);
    return GoogleAuthResult.success;
  }

  // ---------- teacher duty hours ----------
  /// Sets the teacher's duty hours per weekday, updates the profile
  /// timing labels, and saves to teacher_availability (write-through
  /// with offline queue like other backend writes).
  bool setTeacherDuty(String teacherId, List<TeacherDutySlot> slots) {
    final valid = slots.where((s) => s.isValid).toList()
      ..sort(
        (a, b) => a.weekday != b.weekday
            ? a.weekday.compareTo(b.weekday)
            : a.startMinutes.compareTo(b.startMinutes),
      );
    final t = teacherByUserId(teacherId);
    t.dutySlots = valid;
    t.timings = dutyTimingLabels(valid);
    if (teacherId == currentUser?.id) {
      _fireWrite('duty:$teacherId', () => _pushTeacherDuty(teacherId));
    }
    notifyListeners();
    return true;
  }

  Future<void> _pushTeacherDuty(String teacherId) async {
    final bid = backendIdFor(teacherId) ?? supabase.authUserId;
    if (bid == null || !supabase.hasSession) {
      throw StateError('No backend session for duty sync.');
    }
    final t = teacherByUserId(teacherId);
    await supabase.delete('teacher_availability', 'teacher_id=eq.$bid');
    for (final slot in t.dutySlots) {
      await supabase.insert('teacher_availability', dutySlotRow(bid, slot));
    }
  }

  /// Pulls duty hours for [backendTeacherIds] into local profiles
  /// (own profile + browse teachers) and refreshes timing labels.
  Future<void> _pullTeacherDuty(Set<String> backendTeacherIds) async {
    if (backendTeacherIds.isEmpty) return;
    final rows = _rows(
      await supabase.select(
        'teacher_availability',
        query:
            'select=*&is_active=eq.true'
            '&teacher_id=in.(${backendTeacherIds.join(',')})'
            '&order=weekday,start_time',
      ),
    );
    final byTeacher = <String, List<TeacherDutySlot>>{};
    for (final r in rows) {
      final slot = dutySlotFromRow(r);
      if (slot != null) {
        byTeacher.putIfAbsent('${r['teacher_id']}', () => []).add(slot);
      }
    }
    for (final entry in byTeacher.entries) {
      final localId = localIdForBackend(entry.key);
      final t = teachers.where((x) => x.userId == localId).firstOrNull;
      if (t == null) continue;
      t.dutySlots = entry.value;
      t.timings = dutyTimingLabels(entry.value);
    }
  }

  // App-event email is backend-outbox only (migration
  // 20261213006700): welcome, documents submitted, payment and
  // subscription receipts, trial booked, teacher approved/rejected
  // and payout status are all covered there. The client deliberately
  // has no send-app-email call, so configuring a provider cannot
  // double-send. Local in-app notifications below stay immediate UI
  // feedback only.

  void _notify(String userId, String title, String body) {
    notifications.add(
      AppNotification(
        id: 'ntf_${DateTime.now().millisecondsSinceEpoch}_${notifications.length}',
        userId: userId,
        title: title,
        body: body,
        time: DateTime.now(),
      ),
    );
  }
}

/// One pending email-OTP request.
class _OtpEntry {
  final String code;
  final DateTime expiresAt;
  int attempts = 0;
  _OtpEntry({required this.code, required this.expiresAt});
}
