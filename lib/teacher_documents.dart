// Teacher documents + under-review flow (pure logic, unit-tested).
//
// Every document a teacher must submit lives in ONE place
// (My Documents / Verification): ID card front+back OR B-Form,
// profile photo, CV, intro video, face verification, plus the
// optional prior-teaching proof / other document types that exist in
// the backend document_type enum. Each document carries its own
// review status: Not submitted → Under review (pending) → Approved /
// Rejected (with reason). Teachers can only submit; approval is
// admin/HR on the web portals — never in the app.
import 'models.dart';

enum TeacherDocumentKind {
  idCardFront,
  idCardBack,
  passport,
  drivingLicence,
  bForm,
  profilePicture,
  cv,
  introVideo,
  faceVerification,
  priorTeachingProof,
  aalimCertificate,
  other,
}

extension TeacherDocumentKindInfo on TeacherDocumentKind {
  /// Backend public.document_type enum value.
  String get backendType => switch (this) {
    TeacherDocumentKind.idCardFront => 'id_card_front',
    TeacherDocumentKind.idCardBack => 'id_card_back',
    TeacherDocumentKind.passport => 'passport',
    TeacherDocumentKind.drivingLicence => 'driving_licence',
    TeacherDocumentKind.bForm => 'b_form',
    TeacherDocumentKind.profilePicture => 'profile_picture',
    TeacherDocumentKind.cv => 'cv',
    TeacherDocumentKind.introVideo => 'intro_video',
    TeacherDocumentKind.faceVerification => 'face_verification',
    TeacherDocumentKind.priorTeachingProof => 'prior_teaching_proof',
    TeacherDocumentKind.aalimCertificate => 'aalim_certificate',
    TeacherDocumentKind.other => 'other',
  };

  /// Private Supabase storage bucket (profile pictures are the only
  /// public bucket, needed for student browsing).
  String get bucket => switch (this) {
    TeacherDocumentKind.idCardFront ||
    TeacherDocumentKind.idCardBack ||
    TeacherDocumentKind.passport ||
    TeacherDocumentKind.drivingLicence ||
    TeacherDocumentKind.bForm ||
    TeacherDocumentKind.faceVerification ||
    TeacherDocumentKind.priorTeachingProof ||
    TeacherDocumentKind.aalimCertificate ||
    TeacherDocumentKind.other => 'identity-documents',
    TeacherDocumentKind.profilePicture => 'teacher-profile-pictures',
    TeacherDocumentKind.cv => 'teacher-cvs',
    TeacherDocumentKind.introVideo => 'intro-videos',
  };

  String get label => switch (this) {
    TeacherDocumentKind.idCardFront => 'National ID card — front scan',
    TeacherDocumentKind.idCardBack => 'National ID card — back scan',
    TeacherDocumentKind.passport => 'Passport scan',
    TeacherDocumentKind.drivingLicence => 'Driving licence scan',
    TeacherDocumentKind.bForm => 'B-Form scan',
    TeacherDocumentKind.profilePicture => 'Profile photo',
    TeacherDocumentKind.cv => 'CV',
    TeacherDocumentKind.introVideo => 'Intro video',
    TeacherDocumentKind.faceVerification => 'Face verification',
    TeacherDocumentKind.priorTeachingProof =>
      'Prior teaching proof / certificates',
    TeacherDocumentKind.aalimCertificate =>
      'Aalim certificate (required for Tarjuma, Tafseer and other Islamic sciences)',
    TeacherDocumentKind.other => 'Other document',
  };

  bool get isIdentity =>
      this == TeacherDocumentKind.idCardFront ||
      this == TeacherDocumentKind.idCardBack ||
      this == TeacherDocumentKind.passport ||
      this == TeacherDocumentKind.drivingLicence ||
      this == TeacherDocumentKind.bForm;

  /// Backend identity kind for the camera-scan RPC.
  String get identityKind => switch (this) {
    TeacherDocumentKind.idCardFront ||
    TeacherDocumentKind.idCardBack => 'national_id',
    TeacherDocumentKind.passport => 'passport',
    TeacherDocumentKind.drivingLicence => 'driving_licence',
    _ => 'b_form',
  };

  bool get isOptional =>
      this == TeacherDocumentKind.priorTeachingProof ||
      this == TeacherDocumentKind.other;
}

TeacherDocumentKind? teacherDocumentKindFromBackend(String type) {
  for (final k in TeacherDocumentKind.values) {
    if (k.backendType == type) return k;
  }
  return null;
}

/// Backend verification_status → app status ('approved' = verified).
VerificationStatus verificationStatusFromBackend(String? s) => switch (s) {
  'pending' => VerificationStatus.pending,
  'queued' => VerificationStatus.queued,
  'approved' => VerificationStatus.verified,
  'rejected' => VerificationStatus.rejected,
  _ => VerificationStatus.notSubmitted,
};

String documentStatusChipLabel(VerificationStatus s) => switch (s) {
  VerificationStatus.notSubmitted => 'Not submitted',
  VerificationStatus.queued => 'Queued — not uploaded yet',
  VerificationStatus.pending => 'Under review',
  VerificationStatus.verified => 'Approved',
  VerificationStatus.rejected => 'Rejected',
};

/// Shown when a document is picked before the teacher has a
/// confirmed backend session (email not confirmed yet): the bytes are
/// saved on the phone and upload automatically after email
/// confirmation + login — submission is never a dead end.
const String queuedDocumentMessage =
    'Saved on this phone. Confirm your email if needed, then log out '
    'and log in again — this document will upload automatically.';

bool isQueuedDocumentMessage(String? message) =>
    message == queuedDocumentMessage;

class TeacherDocumentRecord {
  final TeacherDocumentKind kind;
  VerificationStatus status;
  String? fileName;
  String? storagePath;
  DateTime? submittedAt;
  String? rejectionReason;

  TeacherDocumentRecord({
    required this.kind,
    this.status = VerificationStatus.notSubmitted,
    this.fileName,
    this.storagePath,
    this.submittedAt,
    this.rejectionReason,
  });

  Map<String, Object?> toJson() => {
    'kind': kind.name,
    'status': status.name,
    'fileName': fileName,
    'storagePath': storagePath,
    'submittedAt': submittedAt?.toIso8601String(),
    'rejectionReason': rejectionReason,
  };

  factory TeacherDocumentRecord.fromJson(Map<String, dynamic> j) =>
      TeacherDocumentRecord(
        kind: TeacherDocumentKind.values.firstWhere(
          (k) => k.name == j['kind'],
          orElse: () => TeacherDocumentKind.other,
        ),
        status: VerificationStatus.values.firstWhere(
          (s) => s.name == j['status'],
          orElse: () => VerificationStatus.notSubmitted,
        ),
        fileName: j['fileName'] as String?,
        storagePath: j['storagePath'] as String?,
        submittedAt: DateTime.tryParse('${j['submittedAt'] ?? ''}'),
        rejectionReason: j['rejectionReason'] as String?,
      );
}

/// Mandatory kinds for the teacher's chosen identity document:
/// ID card front+back OR B-Form, plus profile photo, CV, intro
/// video and face verification.
List<TeacherDocumentKind> mandatoryDocumentKinds(
  String? identityType, {
  List<String> courses = const [],
}) => [
  if (identityType == 'b_form')
    TeacherDocumentKind.bForm
  else if (identityType == 'passport')
    TeacherDocumentKind.passport
  else if (identityType == 'driving_licence')
    TeacherDocumentKind.drivingLicence
  else ...[
    TeacherDocumentKind.idCardFront,
    TeacherDocumentKind.idCardBack,
  ],
  TeacherDocumentKind.profilePicture,
  TeacherDocumentKind.cv,
  TeacherDocumentKind.introVideo,
  TeacherDocumentKind.faceVerification,
  if (courses.any(requiresAalimCertificate))
    TeacherDocumentKind.aalimCertificate,
];

enum DocumentsOverall { actionNeeded, underReview, rejected, verified }

class DocumentsSummary {
  final DocumentsOverall overall;

  /// Mandatory documents still missing (not submitted).
  final List<TeacherDocumentKind> missing;

  /// Mandatory documents rejected (need resubmission).
  final List<TeacherDocumentKind> rejected;

  const DocumentsSummary(
    this.overall, {
    this.missing = const [],
    this.rejected = const [],
  });

  String get bannerTitle => switch (overall) {
    DocumentsOverall.actionNeeded => 'Action needed: submit your documents',
    DocumentsOverall.underReview => 'Documents under review',
    DocumentsOverall.rejected => 'Some documents were rejected',
    DocumentsOverall.verified => 'Verified ✓',
  };

  String get bannerBody => switch (overall) {
    DocumentsOverall.actionNeeded =>
      'Please submit: ${missing.map((k) => k.label).join(', ')}.',
    DocumentsOverall.underReview =>
      'All mandatory documents are submitted and under review. '
          'You will be notified here when a decision is made.',
    DocumentsOverall.rejected =>
      'Please resubmit: ${rejected.map((k) => k.label).join(', ')}.',
    DocumentsOverall.verified =>
      'All your documents are approved. Jazakumullah khairan!',
  };
}

/// Overall verification state from per-document records.
DocumentsSummary summarizeDocuments(
  Map<TeacherDocumentKind, TeacherDocumentRecord> records,
  String? identityType, {
  List<String> courses = const [],
}) {
  final mandatory = mandatoryDocumentKinds(identityType, courses: courses);
  VerificationStatus statusOf(TeacherDocumentKind k) =>
      records[k]?.status ?? VerificationStatus.notSubmitted;
  final missing = mandatory
      .where(
        (k) =>
            statusOf(k) == VerificationStatus.notSubmitted ||
            statusOf(k) == VerificationStatus.queued,
      )
      .toList();
  final rejected = mandatory
      .where((k) => statusOf(k) == VerificationStatus.rejected)
      .toList();
  if (rejected.isNotEmpty) {
    return DocumentsSummary(
      DocumentsOverall.rejected,
      missing: missing,
      rejected: rejected,
    );
  }
  if (missing.isNotEmpty) {
    return DocumentsSummary(DocumentsOverall.actionNeeded, missing: missing);
  }
  if (mandatory.every((k) => statusOf(k) == VerificationStatus.verified)) {
    return const DocumentsSummary(DocumentsOverall.verified);
  }
  return const DocumentsSummary(DocumentsOverall.underReview);
}

/// A registration document whose real bytes are stored in the
/// app-private documents directory until a confirmed backend session
/// exists. Metadata only in the JSON snapshot; bytes stay in [localPath].
class PendingTeacherDocumentUpload {
  final String id;
  final String email;
  final TeacherDocumentKind kind;
  final String fileName;
  final String mimeType;
  final String localPath;
  final DateTime queuedAt;
  const PendingTeacherDocumentUpload({
    required this.id,
    required this.email,
    required this.kind,
    required this.fileName,
    required this.mimeType,
    required this.localPath,
    required this.queuedAt,
  });
  Map<String, Object?> toJson() => {
    'id': id,
    'email': email,
    'kind': kind.name,
    'fileName': fileName,
    'mimeType': mimeType,
    'localPath': localPath,
    'queuedAt': queuedAt.toIso8601String(),
  };
  factory PendingTeacherDocumentUpload.fromJson(Map<String, dynamic> j) =>
      PendingTeacherDocumentUpload(
        id: '${j['id'] ?? ''}',
        email: '${j['email'] ?? ''}',
        kind: TeacherDocumentKind.values.firstWhere(
          (k) => k.name == j['kind'],
          orElse: () => TeacherDocumentKind.other,
        ),
        fileName: '${j['fileName'] ?? 'file'}',
        mimeType: '${j['mimeType'] ?? 'application/octet-stream'}',
        localPath: '${j['localPath'] ?? ''}',
        queuedAt: DateTime.tryParse('${j['queuedAt'] ?? ''}') ?? DateTime.now(),
      );
}

/// User decision 2026-12-11: per document type, the first 2
/// submissions are free; the 3rd and every later submission of that
/// same document needs a verified $5 payment. The database trigger
/// is the real gate; this mirrors it for display/tests only.
const int kFreeDocumentSubmissions = 2;
const int kDocumentResubmissionFeeCents = 500;

bool documentFeeRequired({
  required int priorSubmissions,
  required bool hasPaidCredit,
  bool approved = false,
}) =>
    !approved && priorSubmissions >= kFreeDocumentSubmissions && !hasPaidCredit;

/// User 2026-12-11 evening: an approved document must not reopen —
/// no resubmit/replace/scan/redo and no $5 bypass. The database
/// trigger (DOCUMENT_APPROVED_LOCKED) is the real gate.
bool documentApprovedLocked(VerificationStatus status) =>
    status == VerificationStatus.verified;

const String approvedDocumentLockedMessage =
    'Approved — locked. This document is approved and cannot be '
    'submitted again.';
