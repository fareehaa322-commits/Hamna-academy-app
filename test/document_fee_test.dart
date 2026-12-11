import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/teacher_documents.dart';

void main() {
  test('1st and 2nd submission of a document are free', () {
    expect(
      documentFeeRequired(priorSubmissions: 0, hasPaidCredit: false),
      isFalse,
    );
    expect(
      documentFeeRequired(priorSubmissions: 1, hasPaidCredit: false),
      isFalse,
    );
  });

  test('3rd and later need the \$5 fee unless a credit is paid', () {
    expect(kDocumentResubmissionFeeCents, 500);
    expect(
      documentFeeRequired(priorSubmissions: 2, hasPaidCredit: false),
      isTrue,
    );
    expect(
      documentFeeRequired(priorSubmissions: 5, hasPaidCredit: false),
      isTrue,
    );
    expect(
      documentFeeRequired(priorSubmissions: 2, hasPaidCredit: true),
      isFalse,
    );
  });

  test('per-document independence: counts are per type, never pooled', () {
    // CV submitted twice, intro video never: only CV is gated. The
    // database counts rows per (teacher, document_type) the same way.
    final counts = {
      TeacherDocumentKind.cv: 2,
      TeacherDocumentKind.introVideo: 0,
      TeacherDocumentKind.idCardFront: 1,
    };
    bool gated(TeacherDocumentKind k) => documentFeeRequired(
      priorSubmissions: counts[k] ?? 0,
      hasPaidCredit: false,
    );
    expect(gated(TeacherDocumentKind.cv), isTrue);
    expect(gated(TeacherDocumentKind.introVideo), isFalse);
    expect(gated(TeacherDocumentKind.idCardFront), isFalse);
    expect(
      TeacherDocumentKind.values.map((k) => k.backendType).toSet(),
      hasLength(TeacherDocumentKind.values.length),
    );
  });
}
