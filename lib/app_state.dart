// HAMNA Academy — central demo store (ChangeNotifier).
// All data is in-memory sample data. In production this layer is replaced by
// Supabase/PostgreSQL calls (see BACKEND-INTEGRATION.md).
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'models.dart';
import 'data/seed.dart';

class PrivacyCheck {
  final bool blocked;
  final String reason;
  const PrivacyCheck(this.blocked, this.reason);
}

/// Detects phone numbers, emails, URLs and other contact details.
/// Demo implementation of the in-app privacy filter.
/// Numbers are blocked in every spelling: plain digits, spaced/dashed
/// groups ("0300 123 4567", "+92-300-1234567"). A candidate run only counts
/// as a number when it holds 9+ digits, so dates and page numbers pass.
PrivacyCheck checkPrivacy(String text) {
  final phoneCandidate = RegExp(r'\+?\d[\d\s\-().]{5,}\d');
  final email = RegExp(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}');
  final url = RegExp(r'(https?://|www\.)\S+');
  final whatsapp = RegExp(r'whats?app|telegram|signal|imo', caseSensitive: false);
  if (email.hasMatch(text)) {
    return const PrivacyCheck(true, 'Email addresses are not allowed in chat.');
  }
  final phoneMatch = phoneCandidate.firstMatch(text);
  if (phoneMatch != null) {
    final digits =
        phoneMatch.group(0)!.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.length >= 9) {
      return const PrivacyCheck(true, 'Phone numbers are not allowed in chat.');
    }
  }
  if (url.hasMatch(text)) {
    return const PrivacyCheck(true, 'Links are not allowed in chat.');
  }
  if (whatsapp.hasMatch(text)) {
    return const PrivacyCheck(
        true, 'Please do not ask to move the conversation to another app.');
  }
  return const PrivacyCheck(false, '');
}

String demoZoomLink(String meetingId) => 'https://zoom.us/j/$meetingId';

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
    _loadSeed();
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
  late List<Subscription> subscriptions;
  late List<WithdrawalRequest> withdrawals;
  late List<Complaint> complaints;
  late List<Review> reviews;
  late List<ReportedChat> reportedChats;
  late List<TeacherApplication> teacherApplications;
  late List<TeacherSubscription> teacherSubscriptions;
  late List<SavedCard> savedCards;
  CommissionSettings commission = CommissionSettings();
  AppSettings settings = AppSettings();

  // Free-messaging quota tracking (SPEC v2): messages sent while on the
  // free tier, per user. Users with a paid subscription (or staff) are not
  // counted here.
  final Map<String, int> freeMessagesSent = {};
  // Users who bought a messaging/app plan (students & parents).
  final Set<String> messagingSubscribers = {};

  // Simulated email-OTP store (demo only). In production the code is sent
  // by the email provider and verified server-side.
  final Map<String, _OtpEntry> _otpEntries = {};
  final Set<String> _verifiedEmails = {};

  // Simulated Zoom token storage (demo only).
  final Map<String, String> zoomTokens = {}; // teacherId -> fake token

  void _loadSeed() {
    final s = buildSeed();
    users = s.users;
    teachers = s.teachers;
    students = s.students;
    classes = s.classes;
    trials = s.trials;
    conversations = s.conversations;
    messages = s.messages;
    notifications = s.notifications;
    payments = s.payments;
    subscriptions = s.subscriptions;
    withdrawals = s.withdrawals;
    complaints = s.complaints;
    reviews = s.reviews;
    reportedChats = s.reportedChats;
    teacherApplications = s.teacherApplications;
    teacherSubscriptions = s.teacherSubscriptions;
    savedCards = s.savedCards;
    for (final u in users) {
      if (u.emailVerified) _verifiedEmails.add(u.email.toLowerCase());
    }
  }

  // ---------- lookups ----------
  AppUser userById(String id) => users.firstWhere((u) => u.id == id,
      orElse: () => users.first);
  TeacherProfile teacherByUserId(String uid) =>
      teachers.firstWhere((t) => t.userId == uid);
  StudentProfile studentByUserId(String uid) =>
      students.firstWhere((s) => s.userId == uid);
  List<StudentProfile> childrenOf(String parentId) =>
      students.where((s) => s.parentId == parentId).toList();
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
      .where((m) =>
          m.conversationId == convId && m.senderId != uid && !m.reported)
      .length;
  List<AppNotification> notificationsFor(String uid) => notifications
      .where((n) => n.userId == uid || n.userId == 'all')
      .toList()
    ..sort((a, b) => b.time.compareTo(a.time));
  int unreadNotifications(String uid) =>
      notificationsFor(uid).where((n) => !n.read).length;

  // ---------- auth (demo) ----------
  bool login(String email, String password) {
    final u = users.where(
        (x) => x.email.toLowerCase() == email.trim().toLowerCase());
    if (u.isEmpty) return false;
    if (u.first.password != password) return false;
    if (u.first.suspended) return false;
    currentUser = u.first;
    notifyListeners();
    return true;
  }

  void logout() {
    currentUser = null;
    notifyListeners();
  }

  // ---------- email OTP verification (demo, simulated sending) ----------
  /// Sends a 6-digit OTP to [email]. Demo mode: the code is returned so the
  /// UI can show it ("Demo mode — your code is …"). In production the code
  /// is emailed by the provider and never returned to the client.
  /// Codes are valid for 10 minutes and allow 5 attempts.
  String requestEmailOtp(String email, {Duration validFor = const Duration(minutes: 10)}) {
    final code = (100000 + Random().nextInt(900000)).toString();
    _otpEntries[email.trim().toLowerCase()] = _OtpEntry(
      code: code,
      expiresAt: DateTime.now().add(validFor),
    );
    return code;
  }

  /// Verifies a code. Returns true only when the code matches, has not
  /// expired and the attempt limit was not exceeded. A successful check
  /// marks the email verified.
  bool verifyEmailOtp(String email, String code) {
    final key = email.trim().toLowerCase();
    final entry = _otpEntries[key];
    if (entry == null) return false;
    if (entry.attempts >= 5) return false;
    entry.attempts += 1;
    if (DateTime.now().isAfter(entry.expiresAt)) return false;
    if (entry.code != code.trim()) return false;
    _otpEntries.remove(key);
    _verifiedEmails.add(key);
    for (final u in users) {
      if (u.email.toLowerCase() == key) u.emailVerified = true;
    }
    notifyListeners();
    return true;
  }

  bool isEmailVerified(String email) =>
      _verifiedEmails.contains(email.trim().toLowerCase());

  bool get hasPendingOtp => _otpEntries.isNotEmpty;

  // ---------- profile ----------
  /// Forces a UI refresh (used after direct field edits from admin screens).
  void refresh() => notifyListeners();

  void updateProfile(String userId, {String? name, String? country}) {
    final u = userById(userId);
    if (name != null && name.trim().isNotEmpty) u.name = name.trim();
    if (country != null && country.trim().isNotEmpty) {
      u.country = country.trim();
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
        .where((p) =>
            p.teacherId == teacherUserId && p.status == PaymentStatus.succeeded)
        .fold(0.0, (sum, p) => sum + p.teacherShare);
  }

  double teacherPendingPayout(String teacherUserId) {
    final earned = teacherEarnings(teacherUserId);
    final withdrawn = withdrawals
        .where((w) =>
            w.teacherId == teacherUserId &&
            (w.status == WithdrawalStatus.approved ||
                w.status == WithdrawalStatus.paid))
        .fold(0.0, (sum, w) => sum + w.amount);
    return (earned - withdrawn).clamp(0, double.infinity);
  }

  double monthlyRevenue() {
    final now = DateTime.now();
    return payments
        .where((p) =>
            p.status == PaymentStatus.succeeded &&
            p.date.year == now.year &&
            p.date.month == now.month)
        .fold(0.0, (s, p) => s + p.amount);
  }

  double monthlyAcademyCommission() {
    final now = DateTime.now();
    return payments
        .where((p) =>
            p.status == PaymentStatus.succeeded &&
            p.date.year == now.year &&
            p.date.month == now.month)
        .fold(0.0, (s, p) => s + p.academyCommission);
  }

  // ---------- teacher flows ----------
  void approveTeacher(String teacherUserId, bool approve) {
    final t = teacherByUserId(teacherUserId);
    t.status =
        approve ? TeacherStatus.approved : TeacherStatus.rejected;
    _notify(
        teacherUserId,
        approve ? 'Profile approved' : 'Profile not approved',
        approve
            ? 'Your teacher profile is now public. Students can find and book you.'
            : 'Your profile was not approved. Please contact admin support.');
    notifyListeners();
  }

  void setTeacherStatus(String teacherUserId, TeacherStatus st) {
    teacherByUserId(teacherUserId).status = st;
    notifyListeners();
  }

  void registerTeacher(AppUser user, TeacherProfile profile) {
    users.add(user);
    teachers.add(profile);
    _notify('admin1', 'New teacher application',
        '${user.name} applied as a teacher. Review pending applications.');
    notifyListeners();
  }

  // ---------- teacher onboarding applications (SPEC v2) ----------
  void submitTeacherApplication(TeacherApplication application) {
    teacherApplications.removeWhere((a) => a.userId == application.userId);
    teacherApplications.add(application);
    _notify('admin1', 'New teacher application',
        '${userById(application.userId).name} submitted documents for approval. Decision due within 1 day.');
    notifyListeners();
  }

  TeacherApplication? applicationFor(String userId) {
    for (final a in teacherApplications) {
      if (a.userId == userId) return a;
    }
    return null;
  }

  List<TeacherApplication> get pendingApplications => teacherApplications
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
            : 'Your profile was not approved. Please contact admin support.');
    notifyListeners();
  }

  // ---------- app subscriptions (SPEC v2: Basic $10 / Standard $20 /
  // Unlimited $30) ----------
  TeacherSubscription? teacherAppSubscription(String teacherId) {
    for (final s in teacherSubscriptions) {
      if (s.teacherId == teacherId) return s;
    }
    return null;
  }

  bool hasActiveAppSubscription(String teacherId) =>
      teacherAppSubscription(teacherId)?.active ?? false;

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

  String assignmentPriorityLabel(String teacherId) => switch (assignmentPriority(teacherId)) {
        2 => 'Priority — active subscription',
        1 => 'Standard — no active subscription',
        _ => 'Not approved',
      };

  /// Approved teachers ordered for student assignment: subscribed teachers
  /// first, then the rest (SPEC v2 rule).
  List<TeacherProfile> teachersByAssignmentPriority() {
    final approved =
        teachers.where((t) => t.status == TeacherStatus.approved).toList();
    approved.sort((a, b) =>
        assignmentPriority(b.userId).compareTo(assignmentPriority(a.userId)));
    return approved;
  }

  // ---------- saved cards (CEO + Super Admin only) ----------
  /// DUAL-SAVE (SPEC v2): when PaymentSheet tokenises a card, the Stripe
  /// vault keeps the card for charging AND our database stores the full
  /// card record (this method) at the same moment, so the CEO / Super
  /// Admin dashboard reads card details from OUR database and never needs
  /// Stripe. In production the Edge Function writes the row after
  /// PaymentSheet confirms; here it is recorded in the demo store.
  /// A card with the same PaymentMethod ID is never stored twice.
  void saveCard(SavedCard card) {
    if (savedCards.any((c) => c.stripePaymentMethodId == card.stripePaymentMethodId)) {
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

  bool cardsVisibleTo(AppUser user) =>
      user.role == Role.admin || user.role == Role.ceo;

  List<SavedCard> cardsForStudent(String studentId) =>
      savedCards.where((c) => c.ownerUserId == studentId).toList();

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

  void connectZoom(String teacherUserId, String zoomEmail) {
    final t = teacherByUserId(teacherUserId);
    t.zoomConnected = true;
    t.zoomAccountEmail = zoomEmail;
    zoomTokens[teacherUserId] =
        'simulated_token_${teacherUserId}_${DateTime.now().millisecondsSinceEpoch}';
    notifyListeners();
  }

  void disconnectZoom(String teacherUserId) {
    final t = teacherByUserId(teacherUserId);
    t.zoomConnected = false;
    t.zoomAccountEmail = null;
    zoomTokens.remove(teacherUserId);
    notifyListeners();
  }

  // ---------- student flows ----------
  void bookTrial(TrialBooking b) {
    trials.add(b);
    // auto-create a Zoom meeting for the trial (simulated)
    final meetingId = '8${(100000000 + trials.length * 137).toString()}';
    classes.add(ClassSession(
      id: 'cls_trial_${b.id}',
      teacherId: b.teacherId,
      studentId: b.studentId,
      course: b.course,
      dateTime: b.dateTime,
      timezone: userById(b.studentId).timezone,
      durationMin: 30,
      zoomLink: demoZoomLink(meetingId),
      zoomMeetingId: meetingId,
    ));
    _notify(b.teacherId, 'New trial class booked',
        '${userById(b.studentId).name} booked a free trial (${b.course}).');
    _notify('admin1', 'Trial class booked',
        '${userById(b.studentId).name} booked a trial with ${userById(b.teacherId).name}.');
    notifyListeners();
  }

  void confirmTrial(String trialId) {
    trials.firstWhere((t) => t.id == trialId).status = BookingStatus.confirmed;
    notifyListeners();
  }

  // ---------- payments: OUR database FIRST (SPEC v2) ----------
  /// The payment provider for this build (Play Billing on Play builds,
  /// Stripe elsewhere), unless overridden in settings.
  PaymentProvider get activePaymentProvider =>
      settings.paymentProviderOverride ?? defaultPaymentProvider();

  /// Records a payment in OUR database FIRST, then (in production) confirms
  /// it with the payment provider.
  ///
  /// Ordering rule (user requirement): every payment is written to OUR
  /// database/app record FIRST — the CEO / Super Admin dashboard payment
  /// history (amount, date, student, teacher, card used, status) reads
  /// from OUR database and never depends on opening Stripe. Stripe holds
  /// its own copy separately. The write and the provider charge are one
  /// transaction: in production the Edge Function inserts the row, then
  /// charges Stripe / Play Billing, then updates the row's status. If the
  /// provider charge fails, our record is marked failed — never deleted.
  /// In this demo the provider step is simulated as succeeded.
  PaymentRecord recordPayment({
    required String studentId,
    required String teacherId,
    required double amount,
    required String course,
    String paymentMethodId = '',
    String? method,
  }) {
    final card = paymentMethodId.isEmpty
        ? null
        : cardsForStudent(studentId)
            .where((c) => c.stripePaymentMethodId == paymentMethodId)
            .firstOrNull;
    final methodLabel = method ??
        (activePaymentProvider == PaymentProvider.playBilling
            ? 'Google Play Billing (simulated)'
            : card == null
                ? 'Stripe (simulated)'
                : 'Stripe ${card.maskedNumber} (simulated)');
    final student = students
        .where((s) => s.userId == studentId)
        .firstOrNull;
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
    );
    payments.add(record);
    notifyListeners();
    return record;
  }

  void subscribe(String studentId, String teacherId, String course,
      double fee, String plan) {
    final student = studentByUserId(studentId);
    final teacher = teacherCut(fee, student.source);
    subscriptions.add(Subscription(
      id: 'sub_${DateTime.now().millisecondsSinceEpoch}',
      studentId: studentId,
      teacherId: teacherId,
      course: course,
      monthlyFee: fee,
      startDate: DateTime.now(),
      plan: plan,
    ));
    // Payment written to OUR database first (see recordPayment).
    recordPayment(
      studentId: studentId,
      teacherId: teacherId,
      amount: fee,
      course: course,
    );
    student.teacherId = teacherId;
    student.course = course;
    // create recurring weekly class placeholders (next 4 weeks)
    final now = DateTime.now();
    for (var i = 0; i < 4; i++) {
      final dt = now.add(Duration(days: 7 * i + 2));
      final mid = '8${(200000000 + i * 911 + studentId.hashCode.abs() % 1000).toString()}';
      classes.add(ClassSession(
        id: 'cls_${DateTime.now().millisecondsSinceEpoch}_$i',
        teacherId: teacherId,
        studentId: studentId,
        course: course,
        dateTime: DateTime(dt.year, dt.month, dt.day, 16, 0),
        timezone: userById(studentId).timezone,
        durationMin: 30,
        zoomLink: demoZoomLink(mid),
        zoomMeetingId: mid,
      ));
    }
    _notify(teacherId, 'New student subscribed',
        '${userById(studentId).name} subscribed to $course. Your share: \$${teacher.toStringAsFixed(2)}.');
    notifyListeners();
  }

  void markAttendance(String classId, bool attended, String notes) {
    recordAttendance(
        classId, attended ? AttendanceStatus.attended : AttendanceStatus.notHeld,
        notes: notes);
  }

  /// Records hazri for a class (SPEC v2): attended = the class happened and
  /// the student attended (progress +1 lesson); notHeld = the class did not
  /// happen. Teachers, students and parents all read the same record.
  void recordAttendance(String classId, AttendanceStatus status,
      {String notes = ''}) {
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
    notifyListeners();
  }

  List<ClassSession> classesWithAttendanceFor(AppUser user) {
    final all = switch (user.role) {
      Role.teacher => classesForTeacher(user.id),
      Role.student => classesForStudent(user.id),
      Role.parent => childrenOf(user.id)
          .expand((s) => classesForStudent(s.userId))
          .toList()
        ..sort((a, b) => a.dateTime.compareTo(b.dateTime)),
      Role.admin || Role.hr || Role.ceo => [...classes]
        ..sort((a, b) => a.dateTime.compareTo(b.dateTime)),
    };
    return all;
  }

  // ---------- student registration (SPEC v2 onboarding) ----------
  void registerStudent(AppUser user, StudentProfile profile) {
    users.add(user);
    students.add(profile);
    _notify('admin1', 'New student registered',
        '${user.name} joined (${profile.course}).');
    notifyListeners();
  }

  void registerUser(AppUser user) {
    users.add(user);
    notifyListeners();
  }

  // ---------- number privacy (SPEC v2 — strict) ----------
  /// Phone numbers are admin/verification records only. A number is visible
  /// only to its owner and to staff (Super Admin, HR, CEO) — never to the
  /// other party (teacher ↔ student) and never in chat or on profiles.
  bool phoneVisibleTo(AppUser viewer, AppUser owner) {
    if (viewer.id == owner.id) return true;
    return viewer.role == Role.admin ||
        viewer.role == Role.hr ||
        viewer.role == Role.ceo;
  }

  /// The number, or a placeholder when the viewer may not see it.
  String visiblePhone(AppUser viewer, AppUser owner) {
    if (!phoneVisibleTo(viewer, owner)) return 'Hidden — admin only';
    return owner.phoneNumber ?? 'Not provided';
  }

  // ---------- referrals (SPEC v2) ----------
  bool isReferralCodeUnique(String code) =>
      !teachers.any((t) => t.referralCode == code);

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
      .where((s) =>
          s.source == StudentSource.teacherReferral &&
          s.referredByTeacherId == teacherId)
      .toList();

  /// Reward earned from referred students (their teacher share, at the
  /// configurable referral reward %).
  double referralRewardEarned(String teacherId) {
    return payments
        .where((p) =>
            p.teacherId == teacherId &&
            p.status == PaymentStatus.succeeded &&
            studentByUserId(p.studentId).source ==
                StudentSource.teacherReferral)
        .fold(0.0, (s, p) => s + p.teacherShare);
  }

  // ---------- teacher-set student fees (SPEC v2, USD) ----------
  /// The teacher sets (or changes) a student's monthly fee from their
  /// portal; it goes live immediately. Only the student's own teacher can
  /// set it. Returns false when the fee is invalid or the teacher is not
  /// the student's teacher.
  bool setStudentFee(String teacherId, String studentId, double fee) {
    if (fee <= 0 || fee > 10000) return false;
    final s = studentByUserId(studentId);
    if (s.teacherId != teacherId) return false;
    s.teacherSetFee = fee;
    _notify(studentId, 'Your monthly fee was updated',
        '${userById(teacherId).name} set your fee to \$${fee.toStringAsFixed(2)}/month. It is live now.');
    notifyListeners();
    return true;
  }

  /// The live fee for a student: the teacher-set fee when one exists,
  /// otherwise the teacher's standard monthly fee.
  double effectiveFeeFor(String studentId, String teacherId) {
    final s = studentByUserId(studentId);
    return s.teacherSetFee ?? teacherByUserId(teacherId).monthlyFee;
  }

  // ---------- free messaging quota (SPEC v2) ----------
  /// Staff and subscribed users message without limits. A teacher with an
  /// active app subscription has access; students/parents need a bought
  /// messaging plan after their free quota.
  bool hasMessagingAccess(String userId) {
    final u = userById(userId);
    if (u.role == Role.admin || u.role == Role.hr || u.role == Role.ceo) {
      return true;
    }
    if (u.role == Role.teacher && hasActiveAppSubscription(userId)) {
      return true;
    }
    return messagingSubscribers.contains(userId);
  }

  /// Free messages left for a user, or -1 when messaging is unlimited.
  int messagesRemaining(String userId) {
    if (hasMessagingAccess(userId)) return -1;
    final used = freeMessagesSent[userId] ?? 0;
    return (settings.freeMessageQuota - used).clamp(0, settings.freeMessageQuota);
  }

  bool canMessage(String userId) =>
      hasMessagingAccess(userId) || messagesRemaining(userId) > 0;

  /// Buys a paid plan (Basic $10 / Standard $20 / Unlimited $30) and
  /// unlocks unlimited messaging. The payment is recorded in OUR database
  /// first (see recordPayment) — demo, no real charge. The provider used
  /// is [activePaymentProvider]: Google Play Billing on Play builds,
  /// Stripe on web / direct-APK builds.
  void buyMessagingPlan(String userId, String planName) {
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
    _notify(userId, 'Subscription active',
        'Your $planName plan is active. Unlimited messaging unlocked. Paid via ${activePaymentProvider.label} (demo).');
    notifyListeners();
  }

  /// Admin/CEO can change the free quota (backend-configurable in production).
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
    _notify(c.studentId, 'Class rescheduled',
        'Your ${c.course} class with ${userById(c.teacherId).name} moved to ${newTime.day}/${newTime.month} at ${newTime.hour}:${newTime.minute.toString().padLeft(2, '0')}.');
    notifyListeners();
  }

  void cancelClass(String classId) {
    classes.firstWhere((x) => x.id == classId).status = ClassStatus.cancelled;
    notifyListeners();
  }

  // ---------- chat ----------
  PrivacyCheck sendMessage(String convId, String senderId, String text) {
    // Free-messaging quota (SPEC v2): once the free messages are used up
    // and there is no paid subscription, messaging locks.
    if (!canMessage(senderId)) {
      return PrivacyCheck(
          true,
          'Free messaging limit reached (${settings.freeMessageQuota} free messages). Subscribe to a plan (Basic \$10 / Standard \$20 / Unlimited \$30) to keep messaging.');
    }
    final check = checkPrivacy(text);
    if (check.blocked) return check;
    messages.add(ChatMessage(
      id: 'msg_${DateTime.now().millisecondsSinceEpoch}',
      conversationId: convId,
      senderId: senderId,
      text: text,
      time: DateTime.now(),
    ));
    if (!hasMessagingAccess(senderId)) {
      freeMessagesSent[senderId] = (freeMessagesSent[senderId] ?? 0) + 1;
    }
    final conv = conversations.firstWhere((c) => c.id == convId);
    for (final p in conv.participantIds) {
      if (p != senderId) {
        _notify(p, 'New message',
            '${userById(senderId).name}: ${text.length > 60 ? '${text.substring(0, 60)}…' : text}');
      }
    }
    notifyListeners();
    return check;
  }

  /// Sends a picture (gallery), file or voice message (simulated in demo).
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
    if (!canMessage(senderId)) {
      return PrivacyCheck(
          true,
          'Free messaging limit reached (${settings.freeMessageQuota} free messages). Subscribe to a plan (Basic \$10 / Standard \$20 / Unlimited \$30) to keep messaging.');
    }
    if (caption.trim().isNotEmpty) {
      final captionCheck = checkPrivacy(caption);
      if (captionCheck.blocked) return captionCheck;
    }
    final nameCheck = checkPrivacy(attachmentName);
    if (nameCheck.blocked) return nameCheck;
    messages.add(ChatMessage(
      id: 'msg_${DateTime.now().millisecondsSinceEpoch}',
      conversationId: convId,
      senderId: senderId,
      text: caption,
      time: DateTime.now(),
      kind: kind,
      attachmentName: attachmentName,
      durationSeconds: durationSeconds,
    ));
    if (!hasMessagingAccess(senderId)) {
      freeMessagesSent[senderId] = (freeMessagesSent[senderId] ?? 0) + 1;
    }
    final conv = conversations.firstWhere((c) => c.id == convId);
    final label = switch (kind) {
      ChatMessageKind.image => 'Photo',
      ChatMessageKind.file => 'File: $attachmentName',
      ChatMessageKind.voice =>
        'Voice message (${durationSeconds ?? 0}s)',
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
  /// Demo mode uses a simulated location (Lahore) — no real GPS is read.
  /// Sharing is opt-in per message and lasts [minutes] (default 60).
  PrivacyCheck sendLiveLocation(
    String convId,
    String senderId, {
    int minutes = 60,
  }) {
    if (!canMessage(senderId)) {
      return PrivacyCheck(
          true,
          'Free messaging limit reached (${settings.freeMessageQuota} free messages). Subscribe to a plan (Basic \$10 / Standard \$20 / Unlimited \$30) to keep messaging.');
    }
    final until = DateTime.now().add(Duration(minutes: minutes));
    messages.add(ChatMessage(
      id: 'msg_${DateTime.now().millisecondsSinceEpoch}',
      conversationId: convId,
      senderId: senderId,
      text: 'Live location',
      time: DateTime.now(),
      kind: ChatMessageKind.location,
      latitude: 31.5204, // simulated — Lahore (demo)
      longitude: 74.3587, // simulated — Lahore (demo)
      liveUntil: until,
    ));
    if (!hasMessagingAccess(senderId)) {
      freeMessagesSent[senderId] = (freeMessagesSent[senderId] ?? 0) + 1;
    }
    final conv = conversations.firstWhere((c) => c.id == convId);
    for (final p in conv.participantIds) {
      if (p != senderId) {
        _notify(p, 'Live location shared',
            '${userById(senderId).name} shared their live location for $minutes minutes (simulated).');
      }
    }
    notifyListeners();
    return const PrivacyCheck(false, '');
  }

  void reportMessage(String messageId, String convId, String by, String reason) {
    final m = messages.firstWhere((x) => x.id == messageId);
    m.reported = true;
    reportedChats.add(ReportedChat(
      id: 'rep_${DateTime.now().millisecondsSinceEpoch}',
      messageId: messageId,
      conversationId: convId,
      reportedBy: by,
      reason: reason,
      date: DateTime.now(),
    ));
    _notify('admin1', 'Chat message reported',
        '${userById(by).name} reported a message. Review in Reported Chats.');
    notifyListeners();
  }

  // ---------- finance ----------
  void requestWithdrawal(String teacherId, double amount) {
    withdrawals.add(WithdrawalRequest(
      id: 'wd_${DateTime.now().millisecondsSinceEpoch}',
      teacherId: teacherId,
      amount: amount,
      date: DateTime.now(),
    ));
    _notify('admin1', 'Withdrawal request',
        '${userById(teacherId).name} requested a payout of \$${amount.toStringAsFixed(2)}.');
    notifyListeners();
  }

  void decideWithdrawal(String id, bool approve) {
    final w = withdrawals.firstWhere((x) => x.id == id);
    w.status = approve ? WithdrawalStatus.approved : WithdrawalStatus.rejected;
    _notify(w.teacherId, approve ? 'Payout approved' : 'Payout declined',
        'Your payout request of \$${w.amount.toStringAsFixed(2)} was ${approve ? 'approved' : 'declined'}.');
    notifyListeners();
  }

  void refundPayment(String paymentId) {
    final p = payments.firstWhere((x) => x.id == paymentId);
    p.status = PaymentStatus.refunded;
    _notify(p.studentId, 'Payment refunded',
        'Your payment of \$${p.amount.toStringAsFixed(2)} for ${p.course} was refunded.');
    notifyListeners();
  }

  // ---------- complaints / admin ----------
  void addComplaint(Complaint c) {
    complaints.add(c);
    _notify('admin1', 'New complaint',
        '${userById(c.fromUserId).name} submitted a complaint about ${c.about}.');
    notifyListeners();
  }

  void resolveComplaint(String id) {
    complaints.firstWhere((c) => c.id == id).status = ComplaintStatus.resolved;
    notifyListeners();
  }

  void assignTeacher(String studentId, String teacherId) {
    final s = studentByUserId(studentId);
    s.teacherId = teacherId;
    _notify(studentId, 'Teacher assigned',
        'You have been assigned to ${userById(teacherId).name}.');
    _notify(teacherId, 'Student assigned',
        '${userById(studentId).name} has been assigned to you.');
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
    notifyListeners();
  }

  void _notify(String userId, String title, String body) {
    notifications.add(AppNotification(
      id: 'ntf_${DateTime.now().millisecondsSinceEpoch}_${notifications.length}',
      userId: userId,
      title: title,
      body: body,
      time: DateTime.now(),
    ));
  }
}

/// One pending email-OTP code (demo store).
class _OtpEntry {
  final String code;
  final DateTime expiresAt;
  int attempts = 0;
  _OtpEntry({required this.code, required this.expiresAt});
}
