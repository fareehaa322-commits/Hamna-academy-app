// Teacher activation, Blue Tick display and academy-weekend rules.
//
// Canonical teacher activation (backend correction, 2026-12-13):
// profiles.account_status = 'active' AND
// teacher_profiles.application_status = 'approved'.
// teacher_profiles.is_live is public-profile visibility only. It is
// retained by the app, but it is never required for student requests
// or teacher chat.
import 'models.dart';
import 'teacher_documents.dart';

const String kAccountApproved = 'Account Approved';
const String kAccountNotApproved = 'Account Not Approved';
const String kTeacherAccountActiveBody =
    'Your account is active. Student requests and teacher chat are enabled.';
const String kTeacherProfileVisibilityOff =
    'Public profile visibility is currently off. This does not block '
    'student requests or teacher chat.';
const String kDocumentsIncomplete = 'Documents incomplete';
const String kDocumentsIncompleteBody =
    'Complete and submit your required documents. Student requests '
    'and teacher chat will open after approval.';
const String kTeacherWaitingTitle = '24 hours waiting / Account not active';
const String kTeacherWaitingBody =
    'Approval normally takes up to 24 hours on working days. Document '
    'approval and human live chat are closed on Saturday and Sunday. '
    'Student requests and teacher chat will open after approval.';
const String kCorrectionNeeded = 'Correction needed';
const String kCorrectDocumentAgain =
    'Please correct this document and submit it again.';
const String kCorrectDocumentsAgain =
    'Please check your documents, correct what is needed, and submit again.';
const String kRequestsChatAfterApproval =
    'Student requests and teacher chat will open after approval.';
const String kAccountNotActive = 'Account not active';
const String kTeacherAccountNotActiveBody =
    'Your account is not active. Student requests and teacher chat are '
    'unavailable. Please use Support Tickets if you need help.';
const String kTeacherRequestBlockedMessage =
    'Your teacher account is not approved and active yet. Student '
    'requests are unavailable until approval.';
const String kTeacherChatBlockedMessage =
    'Your teacher account is not approved and active yet. Teacher '
    'chat is unavailable until approval.';
const String kTeacherNotApprovedMessage =
    'Your teacher account is not approved and active yet. Student '
    'requests and teacher chat are unavailable until approval.';
const String kReason = 'Reason';
const String kBlueTickGranted = 'Granted';
const String kBlueTickPending = 'Pending';
const String kBlueTickNotGranted = 'Not granted';
const String kBlueTickRemoved = 'Removed';
const String kBlueTickNeedsActiveAccount =
    'Blue Tick opens only after your account is approved and active.';
const String kBlueTickNeedsEligiblePlan =
    'Blue Tick application needs an active Pro or Premium plan, unless '
    'a tick is already granted on your account.';
const String kBlueTickApplicationSent = 'Blue Tick application sent.';
const String kBlueTickApplyBlockedMessage =
    'Only an approved and active teacher with an active Pro or Premium '
    'plan can apply for a Blue Tick.';
const String kBlueTickAlreadyGranted = 'Blue Tick is already granted.';
const String kBlueTickAlreadyPending =
    'Blue Tick application is already pending.';
const String kHumanLiveChatWeekendClosed =
    'Human live chat is closed on Saturday and Sunday (Pakistan time).';
const String kWeekendBuiltInSupportBody =
    'Built-in support guidance is available here. It is not live AI. '
    'Support Tickets remain open, and document approval is also closed '
    'on Saturday and Sunday.';
const String kWeekendLiveSupportBody =
    'Use the built-in support guidance or Support Tickets. The guidance '
    'is not live AI. Document approval is also closed on Saturday and '
    'Sunday.';
const String kBuiltInSupportGuidance = 'Built-in support guidance';
const String kLiveChatClosedWeekend = 'Live chat closed this weekend.';
const String kVerifyEmailNext =
    'Next, verify your email with the 6-digit code.';
const String kTeacherWelcomeNotificationBody =
    'Complete your documents. Student requests and teacher chat will '
    'open after approval.';

/// A teacher-facing activation error whose text can be shown exactly
/// as written (unlike StateError, which adds a technical prefix).
class TeacherActivationException implements Exception {
  final String message;
  const TeacherActivationException(this.message);

  @override
  String toString() => message;
}

/// Backend gate code (migration 20261213006700) -> the same friendly
/// activation copy the client gates show, never the raw code.
String? teacherActivationMessageForBackendError(String text) =>
    text.contains('TEACHER_NOT_APPROVED') ? kTeacherNotApprovedMessage : null;

enum TeacherActivationState {
  active,
  documentsIncomplete,
  waiting,
  correctionNeeded,
  notActive,
}

bool teacherAccountIsActive({
  required String accountStatus,
  required TeacherStatus applicationStatus,
}) =>
    accountStatus.trim().toLowerCase() == 'active' &&
    applicationStatus == TeacherStatus.approved;

/// The one state shown in the global teacher banner.
///
/// Documents that are all approved, or an approved application whose
/// account status has not become active yet, are still "waiting":
/// neither fact on its own activates requests or chat.
TeacherActivationState teacherActivationState({
  required String accountStatus,
  required TeacherStatus applicationStatus,
  required DocumentsOverall documentsOverall,
  bool suspended = false,
}) {
  if (teacherAccountIsActive(
    accountStatus: accountStatus,
    applicationStatus: applicationStatus,
  )) {
    return TeacherActivationState.active;
  }
  final account = accountStatus.trim().toLowerCase();
  if (suspended ||
      account == 'suspended' ||
      account == 'disabled' ||
      applicationStatus == TeacherStatus.suspended) {
    return TeacherActivationState.notActive;
  }
  if (applicationStatus == TeacherStatus.rejected ||
      documentsOverall == DocumentsOverall.rejected) {
    return TeacherActivationState.correctionNeeded;
  }
  if (applicationStatus == TeacherStatus.approved ||
      documentsOverall == DocumentsOverall.underReview ||
      documentsOverall == DocumentsOverall.verified) {
    return TeacherActivationState.waiting;
  }
  return TeacherActivationState.documentsIncomplete;
}

enum BlueTickDisplay { granted, pending, notGranted, removed }

extension BlueTickDisplayLabel on BlueTickDisplay {
  String get label => switch (this) {
    BlueTickDisplay.granted => kBlueTickGranted,
    BlueTickDisplay.pending => kBlueTickPending,
    BlueTickDisplay.notGranted => kBlueTickNotGranted,
    BlueTickDisplay.removed => kBlueTickRemoved,
  };
}

/// Separate Blue Tick status. A tick is shown only for an approved,
/// active account: either the backend already grants it (including an
/// existing free tick, which becomes effective only after approval),
/// or the application is approved and an eligible Pro/Premium plan is
/// active. Starter/no plan never creates a tick by itself.
BlueTickDisplay blueTickDisplay({
  required bool accountActive,
  required bool backendHasBlueTick,
  required String applicationStatus,
  required bool eligibleActivePlan,
}) {
  final status = applicationStatus.trim().toLowerCase();
  if (accountActive &&
      (backendHasBlueTick || (status == 'approved' && eligibleActivePlan))) {
    return BlueTickDisplay.granted;
  }
  if (status == 'pending' || status == 'under_review') {
    return BlueTickDisplay.pending;
  }
  if (status == 'revoked' ||
      status == 'rejected' ||
      status == 'removed' ||
      status == 'declined') {
    return BlueTickDisplay.removed;
  }
  return BlueTickDisplay.notGranted;
}

bool canApplyForBlueTick({
  required bool accountActive,
  required bool backendHasBlueTick,
  required String applicationStatus,
  required bool eligibleActivePlan,
}) {
  final status = applicationStatus.trim().toLowerCase();
  return accountActive &&
      eligibleActivePlan &&
      !backendHasBlueTick &&
      (status.isEmpty || status == 'none');
}

/// Academy time is Pakistan time: fixed UTC+5, with no daylight
/// saving. The input may be UTC or any local instant; only the instant
/// matters.
DateTime academyTime(DateTime instant) =>
    instant.toUtc().add(const Duration(hours: 5));

bool isAcademyWeekend([DateTime? now]) {
  final weekday = academyTime(now ?? DateTime.now()).weekday;
  return weekday == DateTime.saturday || weekday == DateTime.sunday;
}
