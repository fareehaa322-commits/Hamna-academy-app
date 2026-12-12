import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/teacher_documents.dart';

TeacherDocumentRecord rec(TeacherDocumentKind k, VerificationStatus s) =>
    TeacherDocumentRecord(kind: k, status: s);

Map<TeacherDocumentKind, TeacherDocumentRecord> all(
  VerificationStatus s,
  String identity,
) => {for (final k in mandatoryDocumentKinds(identity)) k: rec(k, s)};

void main() {
  group('teacher documents', () {
    test('mandatory set: ID card front+back by default', () {
      final m = mandatoryDocumentKinds('id_card');
      expect(m, contains(TeacherDocumentKind.idCardFront));
      expect(m, contains(TeacherDocumentKind.idCardBack));
      expect(m, isNot(contains(TeacherDocumentKind.bForm)));
      expect(
        m,
        isNot(contains(TeacherDocumentKind.introVideo)),
      ); // optional 2026-12-12
      expect(m.first, TeacherDocumentKind.profilePicture);
      expect(m, contains(TeacherDocumentKind.faceVerification));
    });

    test('mandatory set: B-Form replaces ID card', () {
      final m = mandatoryDocumentKinds('b_form');
      expect(m, contains(TeacherDocumentKind.bForm));
      expect(m, isNot(contains(TeacherDocumentKind.idCardFront)));
    });

    test('mandatory set: passport and driving licence scan kinds', () {
      expect(
        mandatoryDocumentKinds('passport'),
        contains(TeacherDocumentKind.passport),
      );
      expect(
        mandatoryDocumentKinds('passport'),
        isNot(contains(TeacherDocumentKind.idCardFront)),
      );
      expect(
        mandatoryDocumentKinds('driving_licence'),
        contains(TeacherDocumentKind.drivingLicence),
      );
      expect(TeacherDocumentKind.passport.backendType, 'passport');
      expect(TeacherDocumentKind.drivingLicence.backendType, 'driving_licence');
      expect(TeacherDocumentKind.idCardFront.identityKind, 'national_id');
      expect(TeacherDocumentKind.passport.isIdentity, isTrue);
    });

    test('nothing submitted -> action needed with missing list', () {
      final s = summarizeDocuments({}, 'id_card');
      expect(s.overall, DocumentsOverall.actionNeeded);
      expect(s.missing, contains(TeacherDocumentKind.cv));
      expect(s.bannerBody, contains('CV'));
    });

    test('all mandatory pending -> under review, no 24-hour limit', () {
      final s = summarizeDocuments(
        all(VerificationStatus.pending, 'id_card'),
        'id_card',
      );
      expect(s.overall, DocumentsOverall.underReview);
      expect(s.bannerTitle, 'Documents under review');
      expect(s.bannerBody, isNot(contains('24 hours')));
    });

    test('all mandatory approved -> verified', () {
      final s = summarizeDocuments(
        all(VerificationStatus.verified, 'b_form'),
        'b_form',
      );
      expect(s.overall, DocumentsOverall.verified);
    });

    test('one rejected -> rejected overall, resubmit named', () {
      final records = all(VerificationStatus.pending, 'id_card');
      records[TeacherDocumentKind.idCardFront] = rec(
        TeacherDocumentKind.idCardFront,
        VerificationStatus.rejected,
      );
      final s = summarizeDocuments(records, 'id_card');
      expect(s.overall, DocumentsOverall.rejected);
      expect(s.rejected, [TeacherDocumentKind.idCardFront]);
    });

    test('optional documents do not block under-review', () {
      final records = all(VerificationStatus.pending, 'id_card');
      final s = summarizeDocuments(records, 'id_card');
      expect(s.overall, DocumentsOverall.underReview);
    });

    test('backend mapping: types, buckets, statuses', () {
      expect(TeacherDocumentKind.idCardFront.backendType, 'id_card_front');
      expect(TeacherDocumentKind.introVideo.bucket, 'intro-videos');
      expect(TeacherDocumentKind.cv.bucket, 'teacher-cvs');
      expect(TeacherDocumentKind.idCardFront.bucket, 'identity-documents');
      expect(
        teacherDocumentKindFromBackend('prior_teaching_proof'),
        TeacherDocumentKind.priorTeachingProof,
      );
      expect(
        verificationStatusFromBackend('approved'),
        VerificationStatus.verified,
      );
      expect(
        verificationStatusFromBackend('pending'),
        VerificationStatus.pending,
      );
      expect(
        documentStatusChipLabel(VerificationStatus.pending),
        'Under review',
      );
    });

    test('Aalim courses require Aalim certificate document', () {
      expect(kCourses, contains('Quran Translation (Tarjuma)'));
      expect(kCourses, contains('Tafseer'));
      expect(kAllCourses, contains('Uloom-ul-Quran'));
      expect(requiresAalimCertificate('Tafseer'), isTrue);
      expect(requiresAalimCertificate('Noorani Qaida'), isFalse);
      expect(
        mandatoryDocumentKinds('id_card'),
        isNot(contains(TeacherDocumentKind.aalimCertificate)),
      );
      expect(
        mandatoryDocumentKinds('id_card', courses: ['Tafseer']),
        contains(TeacherDocumentKind.aalimCertificate),
      );
      expect(
        TeacherDocumentKind.aalimCertificate.backendType,
        'aalim_certificate',
      );
      // Tarjuma/Tafseer teachers can also teach Quran + Arabic Language,
      // and Arabic is a selectable teaching language.
      expect(kAllCourses, contains('Arabic Language'));
      expect(requiresAalimCertificate('Arabic Language'), isFalse);
      expect(kTeachingLanguages, contains('Arabic'));
    });

    test('queued registration documents are not under review', () {
      final s = summarizeDocuments(
        all(VerificationStatus.queued, 'id_card'),
        'id_card',
      );
      expect(s.overall, DocumentsOverall.actionNeeded);
      expect(
        documentStatusChipLabel(VerificationStatus.queued),
        contains('not submitted yet'),
      );
      final q = PendingTeacherDocumentUpload(
        id: '1-id_card_front',
        email: 'teacher@example.com',
        kind: TeacherDocumentKind.idCardFront,
        fileName: 'id.jpg',
        mimeType: 'image/jpeg',
        localPath: '/private/pending/1.bin',
        queuedAt: DateTime(2026, 12, 10),
      );
      final back = PendingTeacherDocumentUpload.fromJson(
        q.toJson().cast<String, dynamic>(),
      );
      expect(back.kind, TeacherDocumentKind.idCardFront);
      expect(back.localPath, q.localPath);
    });

    test('queued-before-email-confirmation message is recognised', () {
      expect(isQueuedDocumentMessage(queuedDocumentMessage), isTrue);
      expect(queuedDocumentMessage, contains('Confirm your email'));
      expect(isQueuedDocumentMessage('Upload failed.'), isFalse);
      expect(isQueuedDocumentMessage(null), isFalse);
    });

    test('record JSON round-trip keeps rejection reason', () {
      final r = TeacherDocumentRecord(
        kind: TeacherDocumentKind.cv,
        status: VerificationStatus.rejected,
        fileName: 'cv.pdf',
        submittedAt: DateTime(2026, 12, 8),
        rejectionReason: 'Blurry scan',
      );
      final back = TeacherDocumentRecord.fromJson(
        r.toJson().cast<String, dynamic>(),
      );
      expect(back.kind, TeacherDocumentKind.cv);
      expect(back.status, VerificationStatus.rejected);
      expect(back.rejectionReason, 'Blurry scan');
    });
  });
}
