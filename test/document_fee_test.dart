import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/teacher_documents.dart';

TeacherDocumentRecord rec(
  TeacherDocumentKind k,
  VerificationStatus s, [
  String? path,
]) => TeacherDocumentRecord(kind: k, status: s, storagePath: path);

void main() {
  test('rounds: first 2 complete submissions free, then one \$5 total', () {
    expect(kDocumentResubmissionFeeCents, 500);
    expect(
      documentRoundFeeRequired(submittedRounds: 0, hasPaidCredit: false),
      isFalse,
    );
    expect(
      documentRoundFeeRequired(submittedRounds: 1, hasPaidCredit: false),
      isFalse,
    );
    expect(
      documentRoundFeeRequired(submittedRounds: 2, hasPaidCredit: false),
      isTrue,
    );
    expect(
      documentRoundFeeRequired(submittedRounds: 5, hasPaidCredit: false),
      isTrue,
    );
    // One credit covers the whole round; retry with the round open
    // never asks again (server consumes the credit once at creation).
    expect(
      documentRoundFeeRequired(submittedRounds: 2, hasPaidCredit: true),
      isFalse,
    );
    expect(
      documentRoundFeeRequired(
        submittedRounds: 2,
        hasPaidCredit: false,
        openRound: true,
      ),
      isFalse,
    );
  });

  test('profile photo first; legacy mp4 does not count; video optional', () {
    final m = mandatoryDocumentKinds('id_card');
    expect(m.first, TeacherDocumentKind.profilePicture);
    expect(m, isNot(contains(TeacherDocumentKind.introVideo)));
    expect(TeacherDocumentKind.introVideo.isOptional, isTrue);
    final legacy = {
      TeacherDocumentKind.profilePicture: rec(
        TeacherDocumentKind.profilePicture,
        VerificationStatus.pending,
        'u/profile/VID-20261210-WA0272.mp4',
      ),
    };
    expect(profilePhotoReady(legacy), isFalse);
    expect(
      missingDocumentKinds(m, legacy),
      contains(TeacherDocumentKind.profilePicture),
    );
  });

  test('final Submit only when complete; approved excluded; no video ok', () {
    final m = mandatoryDocumentKinds('id_card');
    final records = <TeacherDocumentKind, TeacherDocumentRecord>{
      TeacherDocumentKind.profilePicture: rec(
        TeacherDocumentKind.profilePicture,
        VerificationStatus.queued,
      ),
      TeacherDocumentKind.faceVerification: rec(
        TeacherDocumentKind.faceVerification,
        VerificationStatus.verified,
      ),
    };
    expect(
      canFinalSubmitDocuments(mandatory: m, records: records, stagedCount: 1),
      isFalse,
    );
    for (final k in m) {
      records.putIfAbsent(k, () => rec(k, VerificationStatus.queued));
    }
    // No intro video at all: still submittable.
    expect(
      canFinalSubmitDocuments(mandatory: m, records: records, stagedCount: 4),
      isTrue,
    );
    expect(documentApprovedLocked(VerificationStatus.verified), isTrue);
    // Nothing staged and no open round: nothing to submit.
    expect(
      canFinalSubmitDocuments(mandatory: m, records: records, stagedCount: 0),
      isFalse,
    );
    // Open round retry can finish.
    expect(
      canFinalSubmitDocuments(
        mandatory: m,
        records: records,
        stagedCount: 0,
        openRound: true,
      ),
      isTrue,
    );
  });
}
