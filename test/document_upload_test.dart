import 'dart:async';
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/data/repository.dart';
import 'package:hamna_quran_academy/document_upload.dart';
import 'package:hamna_quran_academy/teacher_documents.dart';

void main() {
  group('honest document upload errors', () {
    test('server trigger rejection is never blamed on the internet', () {
      // The real 2026-12-12 face-verification failure.
      final m = documentUploadErrorMessage(
        SupabaseHttpException(
          400,
          'Supabase POST /rest/v1/rpc/submit_face_verification_scan '
          '-> 400: {"message":"Teachers cannot approve or verify '
          'their own documents"}',
        ),
      );
      expect(m, contains('not your internet'));
      expect(m, contains('400'));
      expect(m, isNot(contains('Check your internet')));
      expect(m, isNot(contains('Teachers cannot')));
    });

    test('locked, fee, permission, session, size and busy are distinct', () {
      expect(
        documentUploadErrorMessage(
          SupabaseHttpException(400, 'DOCUMENT_APPROVED_LOCKED: x'),
        ),
        approvedDocumentLockedMessage,
      );
      expect(
        documentUploadErrorMessage(
          SupabaseHttpException(400, 'DOCUMENT_FEE_REQUIRED: x'),
        ),
        contains('\$5'),
      );
      expect(
        documentUploadErrorMessage(SupabaseHttpException(403, 'rls')),
        contains('permission'),
      );
      expect(
        documentUploadErrorMessage(SupabaseHttpException(401, 'JWT expired')),
        contains('log in'),
      );
      expect(
        documentUploadErrorMessage(SupabaseHttpException(413, 'x')),
        contains('too large'),
      );
      expect(
        documentUploadErrorMessage(SupabaseHttpException(503, 'x')),
        contains('busy'),
      );
    });

    test('only real network failures mention the connection', () {
      expect(
        documentUploadErrorMessage(const SocketException('no route')),
        contains('internet'),
      );
      expect(
        documentUploadErrorMessage(TimeoutException('slow')),
        contains('too slow'),
      );
    });
  });

  group('upload retry', () {
    test('transient errors retry with backoff, then succeed', () async {
      var calls = 0;
      final slept = <Duration>[];
      final out = await withUploadRetry(() async {
        calls++;
        if (calls < 3) throw const SocketException('dropped');
        return 'ok';
      }, sleep: (d) async => slept.add(d));
      expect(out, 'ok');
      expect(calls, 3);
      expect(slept, const [Duration(seconds: 2), Duration(seconds: 5)]);
    });

    test('server decisions are never retried', () async {
      for (final code in [400, 401, 403, 413]) {
        var calls = 0;
        await expectLater(
          withUploadRetry(() async {
            calls++;
            throw SupabaseHttpException(code, 'no');
          }, sleep: (_) async {}),
          throwsA(isA<SupabaseHttpException>()),
        );
        expect(calls, 1, reason: 'code $code');
      }
    });

    test('5xx retries; large videos are not auto-resent', () async {
      var calls = 0;
      await expectLater(
        withUploadRetry(() async {
          calls++;
          throw SupabaseHttpException(503, 'busy');
        }, sleep: (_) async {}),
        throwsA(isA<SupabaseHttpException>()),
      );
      expect(calls, 3);
      calls = 0;
      await expectLater(
        withUploadRetry(
          () async {
            calls++;
            throw const SocketException('dropped');
          },
          byteLength: 20 * 1024 * 1024,
          sleep: (_) async {},
        ),
        throwsA(isA<SocketException>()),
      );
      expect(calls, 1);
    });
  });

  test('size guard and scaled upload timeout', () {
    expect(documentTooLargeMessage(400 * 1024), isNull);
    expect(documentTooLargeMessage(60 * 1024 * 1024), contains('45 MB'));
    expect(uploadTimeoutFor(400 * 1024).inSeconds, greaterThanOrEqualTo(60));
    expect(
      uploadTimeoutFor(10 * 1024 * 1024),
      greaterThan(uploadTimeoutFor(400 * 1024)),
    );
    expect(uploadTimeoutFor(45 * 1024 * 1024).inSeconds, 900);
  });

  test('compression leaves small photos and test platform untouched', () async {
    final small = Uint8List(100 * 1024);
    expect(identical(await compressPhotoForUpload(small), small), isTrue);
    // No native channel in tests: original bytes, never a failure.
    final big = Uint8List(500 * 1024);
    expect(identical(await compressPhotoForUpload(big), big), isTrue);
  });
}
