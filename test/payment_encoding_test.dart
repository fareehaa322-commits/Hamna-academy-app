import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/data/repository.dart';
import 'package:hamna_quran_academy/payment_messages.dart';
import 'package:hamna_quran_academy/teacher_documents.dart';

void main() {
  test('exact 2026-12-12 document-fee payload encodes as UTF-8', () {
    const body = {
      'payment_type': 'teacher_document_fee',
      'document_type': 'profile_picture',
      'description': 'Document resubmission fee — Profile photo',
    };
    // This is what HttpClientRequest.write(String) did by default,
    // and the exact error the user saw. It must never be the path again.
    expect(() => latin1.encode(jsonEncode(body)), throwsArgumentError);
    final bytes = encodeJsonRequestBody(body);
    expect(jsonDecode(utf8.decode(bytes)), body);
  });

  test('quotes, Urdu, Arabic and Chinese bodies round-trip', () {
    const bodies = [
      {'description': 'Fee "quoted" — it\'s fine'},
      {'name': 'حافظ محمد بلال', 'note': 'قرآن کلاس'},
      {'name': 'محمد', 'course': 'التجويد'},
      {'name': '老师', 'note': '古兰经课程'},
      {'payment_type': 'student_fee', 'description': 'Nazra — قرآن'},
      {'payment_type': 'teacher_subscription', 'description': 'Pro — plan'},
      {'payment_type': 'teacher_points', 'description': '550 points — چیٹ'},
    ];
    for (final b in bodies) {
      expect(jsonDecode(utf8.decode(encodeJsonRequestBody(b))), b);
    }
  });

  test('not-started message never leaks raw payload or stack text', () {
    final e = ArgumentError(
      'Contains invalid characters.: '
      '"{\\"payment_type\\":\\"teacher_document_fee\\"}"',
    );
    final m = paymentNotStartedMessage(e);
    expect(m, contains('No money was taken'));
    expect(m, isNot(contains('payment_type')));
    expect(m, isNot(contains('{')));
    expect(m, isNot(contains('Do not pay again')));
  });

  test('server and network not-started messages stay simple', () {
    expect(
      paymentNotStartedMessage(
        SupabaseHttpException(502, 'Supabase POST /x -> 502: {"detail":"raw"}'),
      ),
      allOf(
        contains('502'),
        contains('No money was taken'),
        isNot(contains('raw')),
      ),
    );
    expect(
      paymentNotStartedMessage(const SocketException('failed host lookup')),
      contains('No money was taken'),
    );
    expect(
      paymentNotStartedMessage('document_approved_locked'),
      approvedDocumentLockedMessage,
    );
    expect(paymentConfirmationPendingMessage, contains('Do not pay again'));
  });

  test(
    'profile photo rejects the exact WhatsApp video from the screenshot',
    () {
      final m = documentFileTypeError(
        TeacherDocumentKind.profilePicture,
        'VID-20261210-WA0272.mp4',
        'video/mp4',
      );
      expect(m, isNotNull);
      expect(m, contains('photo'));
      expect(m, contains('no money was taken'));
      expect(
        documentFileTypeError(
          TeacherDocumentKind.profilePicture,
          'me.jpg',
          'image/jpeg',
        ),
        isNull,
      );
      expect(
        documentFileTypeError(
          TeacherDocumentKind.profilePicture,
          'IMG_1',
          'image/png',
        ),
        isNull,
      );
    },
  );

  test('ID images only, CV pdf/doc, intro video only', () {
    expect(
      documentFileTypeError(
        TeacherDocumentKind.idCardFront,
        'id.pdf',
        'application/pdf',
      ),
      isNotNull,
    );
    expect(
      documentFileTypeError(
        TeacherDocumentKind.idCardBack,
        'id.png',
        'image/png',
      ),
      isNull,
    );
    expect(
      documentFileTypeError(
        TeacherDocumentKind.cv,
        'cv.pdf',
        'application/pdf',
      ),
      isNull,
    );
    expect(
      documentFileTypeError(
        TeacherDocumentKind.cv,
        'cv.docx',
        'application/octet-stream',
      ),
      isNull,
    );
    expect(
      documentFileTypeError(TeacherDocumentKind.cv, 'cv.mp4', 'video/mp4'),
      isNotNull,
    );
    expect(
      documentFileTypeError(
        TeacherDocumentKind.introVideo,
        'intro.mp4',
        'video/mp4',
      ),
      isNull,
    );
    expect(
      documentFileTypeError(
        TeacherDocumentKind.introVideo,
        'intro.jpg',
        'image/jpeg',
      ),
      isNotNull,
    );
    expect(
      documentFileTypeError(
        TeacherDocumentKind.aalimCertificate,
        'c.pdf',
        'application/pdf',
      ),
      isNull,
    );
  });
}
