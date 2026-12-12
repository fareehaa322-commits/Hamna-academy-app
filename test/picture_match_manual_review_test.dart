// Manual picture-match review (user 2026-12-12). Management compares
// ID front / profile photo / live face photo by eye in the web panel;
// there is no automatic matching. These tests pin the app side: a
// rejected picture shows its reason and can be done again through the
// existing document rounds, an approved document stays locked.
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/teacher_documents.dart';

void main() {
  final mandatory = mandatoryDocumentKinds('id_card');

  Map<TeacherDocumentKind, TeacherDocumentRecord> approvedSet() => {
    for (final k in mandatory)
      k: TeacherDocumentRecord(
        kind: k,
        status: VerificationStatus.verified,
        storagePath: 'teacher/${k.backendType}.jpg',
      ),
  };

  test('mismatch-rejected live face is missing again, reason kept', () {
    final records = approvedSet();
    records[TeacherDocumentKind.faceVerification] = TeacherDocumentRecord(
      kind: TeacherDocumentKind.faceVerification,
      status: VerificationStatus.rejected,
      rejectionReason:
          'Picture does not match ID card. Please submit your own '
          'clear picture again.',
    );
    expect(
      records[TeacherDocumentKind.faceVerification]!.rejectionReason,
      contains('does not match ID'),
    );
    expect(missingDocumentKinds(mandatory, records), [
      TeacherDocumentKind.faceVerification,
    ]);
    // Approved ID / profile stay locked and are not asked for again.
    expect(documentApprovedLocked(records[TeacherDocumentKind.idCardFront]!.status), isTrue);
    expect(
      documentApprovedLocked(
        records[TeacherDocumentKind.profilePicture]!.status,
      ),
      isTrue,
    );
    // Not submittable until the teacher does the face photo again.
    expect(
      canFinalSubmitDocuments(
        mandatory: mandatory,
        records: records,
        stagedCount: 0,
      ),
      isFalse,
    );
    // Redone and staged on the phone -> final Submit opens.
    records[TeacherDocumentKind.faceVerification] = TeacherDocumentRecord(
      kind: TeacherDocumentKind.faceVerification,
      status: VerificationStatus.queued,
    );
    expect(
      canFinalSubmitDocuments(
        mandatory: mandatory,
        records: records,
        stagedCount: 1,
      ),
      isTrue,
    );
  });

  test('rejected profile photo must be re-added first', () {
    final records = approvedSet();
    records[TeacherDocumentKind.profilePicture] = TeacherDocumentRecord(
      kind: TeacherDocumentKind.profilePicture,
      status: VerificationStatus.rejected,
      rejectionReason: 'Picture does not match ID card.',
    );
    expect(profilePhotoReady(records), isFalse);
    expect(
      missingDocumentKinds(mandatory, records),
      contains(TeacherDocumentKind.profilePicture),
    );
    records[TeacherDocumentKind.profilePicture] = TeacherDocumentRecord(
      kind: TeacherDocumentKind.profilePicture,
      status: VerificationStatus.queued,
    );
    expect(profilePhotoReady(records), isTrue);
  });

  test('resubmission uses existing rounds: 2 free, then one \$5', () {
    expect(
      documentRoundFeeRequired(submittedRounds: 1, hasPaidCredit: false),
      isFalse,
    );
    expect(
      documentRoundFeeRequired(submittedRounds: 2, hasPaidCredit: false),
      isTrue,
    );
    expect(
      documentRoundFeeRequired(submittedRounds: 2, hasPaidCredit: true),
      isFalse,
    );
    expect(rejectedDocumentResubmitMessage, contains('do this again'));
    expect(rejectedDocumentResubmitMessage, contains('final Submit'));
    expect(rejectedDocumentResubmitMessage, isNot(contains('%')));
  });
}
