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
    TeacherDocumentKind.introVideo => 'Intro video (optional)',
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
      this == TeacherDocumentKind.introVideo ||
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
  VerificationStatus.queued => 'Added — not submitted yet',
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
  // Own profile photo first, always.
  TeacherDocumentKind.profilePicture,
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
  TeacherDocumentKind.cv,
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
  // Display status, not the raw row: a wrong-type legacy row (the
  // .mp4 "profile photo", 2026-12-12) is missing/action-needed,
  // never under review.
  VerificationStatus statusOf(TeacherDocumentKind k) =>
      documentDisplayStatus(k, records[k]);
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

/// User 2026-12-12 (supersedes per-document fees): first 2 complete
/// submission rounds free, then ONE $5 total per round. Server gates.
const int kFreeDocumentSubmissions = 2;
const int kDocumentResubmissionFeeCents = 500;

/// User 2026-12-11 evening: an approved document must not reopen —
/// no resubmit/replace/scan/redo and no $5 bypass. The database
/// trigger (DOCUMENT_APPROVED_LOCKED) is the real gate.
bool documentApprovedLocked(VerificationStatus status) =>
    status == VerificationStatus.verified;

const String approvedDocumentLockedMessage =
    'Approved — locked. This document is approved and cannot be '
    'submitted again.';

/// Manual picture-match review (user 2026-12-12): management compares
/// the ID card front, profile photo and live face photo by eye. There
/// is no automatic matching and no similarity number. If a picture is
/// rejected (for example "Picture does not match ID card"), the teacher
/// sees that exact reason here and can do it again through the existing
/// document rounds: first 2 complete rounds free, then one $5 per round.
const String rejectedDocumentResubmitMessage =
    'You can do this again: add it again below, complete anything else '
    'that is missing, then press the final Submit button at the bottom. '
    'The first 2 complete submissions are free; after that one \$5 '
    'payment covers all documents in the submission.';

/// File-type validation (2026-12-12: a WhatsApp .mp4 video was
/// accepted as a Profile photo, used up a free submission, and the
/// next try then asked for the $5 fee). Checked when the file is
/// picked, BEFORE any fee is collected or anything uploads. Existing
/// submitted rows are untouched. Returns a simple message, or null
/// when the file type fits the document.
/// 'image' / 'video' / 'document' / 'unknown'. Extension decides
/// when it is a known one (picker MIME types are often
/// application/octet-stream); otherwise fall back to MIME, so a
/// normal gallery photo with an odd or missing extension still
/// counts as a photo when the phone says image/*.
String documentFileCategory(String fileName, String mimeType) {
  const imageExts = {'jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'};
  const videoExts = {'mp4', 'mov', 'm4v', 'webm', 'mkv', '3gp'};
  const docExts = {'pdf', 'doc', 'docx'};
  final ext = fileName.contains('.')
      ? fileName.split('.').last.toLowerCase().trim()
      : '';
  final mime = mimeType.toLowerCase().split(';').first.trim();
  if (imageExts.contains(ext)) return 'image';
  if (videoExts.contains(ext)) return 'video';
  if (docExts.contains(ext)) return 'document';
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime == 'application/pdf' ||
      mime == 'application/msword' ||
      mime.contains('wordprocessingml')) {
    return 'document';
  }
  return 'unknown';
}

bool documentFileIsImage(String fileName, String mimeType) =>
    documentFileCategory(fileName, mimeType) == 'image';

String? documentFileTypeError(
  TeacherDocumentKind kind,
  String fileName,
  String mimeType,
) {
  final category = documentFileCategory(fileName, mimeType);
  final (Set<String> allowed, String wanted) = switch (kind) {
    TeacherDocumentKind.profilePicture ||
    TeacherDocumentKind.faceVerification ||
    TeacherDocumentKind.idCardFront ||
    TeacherDocumentKind.idCardBack ||
    TeacherDocumentKind.passport ||
    TeacherDocumentKind.drivingLicence ||
    TeacherDocumentKind.bForm => ({'image'}, 'a photo (JPG or PNG)'),
    TeacherDocumentKind.cv => ({'document'}, 'a PDF or Word document'),
    TeacherDocumentKind.introVideo => ({'video'}, 'a video (MP4)'),
    TeacherDocumentKind.priorTeachingProof ||
    TeacherDocumentKind.aalimCertificate => (
      {'image', 'document'},
      'a photo or PDF',
    ),
    TeacherDocumentKind.other => (
      {'image', 'document', 'video'},
      'a photo, PDF or video',
    ),
  };
  if (allowed.contains(category)) return null;
  final got = switch (category) {
    'video' => ', not a video',
    'image' => ', not a photo',
    'document' => ', not a document file',
    _ => '',
  };
  return '${kind.label} must be $wanted$got. '
      'Nothing was uploaded and no money was taken.';
}

/// Submit-together flow (user 2026-12-12): own profile photo FIRST,
/// complete every required document + face verification on the phone,
/// then ONE final Submit. First 2 submitted rounds free, then ONE $5
/// total per round. Approved types stay locked/excluded.
const String stagedDocumentMessage =
    'Added on this phone. Complete all documents, then press the '
    'final Submit button at the bottom.';

bool isStagedDocumentMessage(String? m) => m == stagedDocumentMessage;

/// Honest explanation for a wrong-type file our earlier app version
/// accepted. The money side is unchanged: legacy rows are zero
/// submission rounds, so replacing one is never charged as a 3rd
/// per-document try.
const String invalidLegacyDocumentMessage =
    'This file is the wrong type and does not count. '
    'Please add the correct file - you will not be '
    'charged for our earlier mistake.';

/// A pending backend row or a staged-on-phone file whose type can
/// never count for this document (legacy .mp4 "profile photo",
/// screenshot 2026-12-12 15:52 PKT: it still showed an "Under
/// review" chip and a Submitted date next to the red explanation).
/// Approved rows are never second-guessed here — approved stays
/// locked — and a rejected row already reads as action needed with
/// management's own reason.
bool documentRecordWrongType(
  TeacherDocumentKind kind,
  TeacherDocumentRecord? record,
) {
  if (record == null) return false;
  if (record.status != VerificationStatus.pending &&
      record.status != VerificationStatus.queued) {
    return false;
  }
  final name = record.storagePath ?? record.fileName ?? '';
  if (name.isEmpty) return false;
  return documentFileTypeError(kind, name, '') != null;
}

/// What the teacher should SEE for this document. A wrong-type
/// legacy file is not submitted and not under review, whatever the
/// old row says; everything else shows its real status.
VerificationStatus documentDisplayStatus(
  TeacherDocumentKind kind,
  TeacherDocumentRecord? record,
) => documentRecordWrongType(kind, record)
    ? VerificationStatus.notSubmitted
    : record?.status ?? VerificationStatus.notSubmitted;

/// Status chip for one document row: "Action needed" for a
/// wrong-type legacy file, never "Under review".
String documentRowChipLabel(
  TeacherDocumentKind kind,
  TeacherDocumentRecord? record,
) => documentRecordWrongType(kind, record)
    ? 'Action needed'
    : documentStatusChipLabel(documentDisplayStatus(kind, record));

/// Picker button for a file that is added from the phone (not a
/// camera scan). A picture is a picture, not a document (user
/// 2026-12-12 15:53 PKT): the profile photo button says "Change
/// picture", the intro video "Change video", the CV "Change CV".
/// A wrong-type legacy profile photo asks for the photo again; it
/// does not offer to "change" a valid picture.
String documentPickButtonLabel(
  TeacherDocumentKind kind,
  TeacherDocumentRecord? record,
) {
  final missing =
      documentDisplayStatus(kind, record) == VerificationStatus.notSubmitted;
  return switch (kind) {
    TeacherDocumentKind.profilePicture =>
      missing ? 'Add profile photo' : 'Change picture',
    TeacherDocumentKind.introVideo =>
      missing ? 'Add intro video' : 'Change video',
    TeacherDocumentKind.cv => missing ? 'Add CV' : 'Change CV',
    _ => missing ? 'Add document' : 'Change document',
  };
}

/// Profile-photo guidance (user 2026-12-12): only the teacher's own
/// picture, checked by a person in management. No automatic
/// matching of any kind is used or claimed.
const String profilePhotoGuidance =
    'Your own profile photo is mandatory and comes first '
    '- in hijab or otherwise. A photo only, not a video. '
    'The picture must be only of you: no other person, no group '
    'photo, no logo and no scenery. Management checks the picture '
    'by hand against your ID, and any other picture will not be '
    'approved. Once your picture is approved it is locked and '
    'cannot be changed. Then complete all documents and face '
    'verification, and press the one final Submit button at the '
    'bottom.';

/// A backend row that really counts as present. The legacy .mp4
/// "profile photo" our app wrongly accepted does NOT count and must
/// be replaced with a photo (legacy rows are zero rounds, so this
/// replacement is never charged as a 3rd per-document try).
bool documentRecordPresent(
  TeacherDocumentKind kind,
  TeacherDocumentRecord? record,
) {
  if (record == null) return false;
  if (record.status == VerificationStatus.verified) return true;
  if (record.status != VerificationStatus.pending) return false;
  return !documentRecordWrongType(kind, record);
}

/// Staged on this phone AND the right type: a wrong-type file staged
/// by an older app version must not unlock the other documents or
/// the final Submit.
bool documentStaged(TeacherDocumentRecord? r) =>
    r?.status == VerificationStatus.queued &&
    !documentRecordWrongType(r!.kind, r);

/// Mandatory kinds still missing: not approved, not validly pending,
/// and not staged on this phone.
List<TeacherDocumentKind> missingDocumentKinds(
  List<TeacherDocumentKind> mandatory,
  Map<TeacherDocumentKind, TeacherDocumentRecord> records,
) => mandatory
    .where(
      (k) =>
          !documentRecordPresent(k, records[k]) && !documentStaged(records[k]),
    )
    .toList();

/// Profile photo first: nothing else opens until the teacher's own
/// photo (hijab or otherwise) is present or staged.
bool profilePhotoReady(
  Map<TeacherDocumentKind, TeacherDocumentRecord> records,
) =>
    documentRecordPresent(
      TeacherDocumentKind.profilePicture,
      records[TeacherDocumentKind.profilePicture],
    ) ||
    documentStaged(records[TeacherDocumentKind.profilePicture]);

bool canFinalSubmitDocuments({
  required List<TeacherDocumentKind> mandatory,
  required Map<TeacherDocumentKind, TeacherDocumentRecord> records,
  required int stagedCount,
  bool openRound = false,
}) =>
    profilePhotoReady(records) &&
    missingDocumentKinds(mandatory, records).isEmpty &&
    (stagedCount > 0 || openRound);

/// Rounds, not documents: 2 submitted rounds free, one $5 after.
bool documentRoundFeeRequired({
  required int submittedRounds,
  required bool hasPaidCredit,
  bool openRound = false,
}) => !openRound && submittedRounds >= 2 && !hasPaidCredit;
