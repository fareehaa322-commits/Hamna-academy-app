// My Documents profile-picture fix (screenshots 2026-12-12 15:52 /
// 15:53 PKT): a wrong-type legacy .mp4 must read as action needed,
// never Under review; a large gallery photo is compressed before
// any size check; cancelled / too large / wrong type / picker error
// are distinct; the button says Change picture; an approved
// picture/face is locked everywhere.
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/document_upload.dart';
import 'package:hamna_quran_academy/file_picker_service.dart';
import 'package:hamna_quran_academy/localization.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/screens/face_verification_screen.dart';
import 'package:hamna_quran_academy/screens/settings_screen.dart';
import 'package:hamna_quran_academy/screens/teacher_documents_screen.dart';
import 'package:hamna_quran_academy/teacher_documents.dart';

import 'fixture.dart';

TeacherDocumentRecord rec(
  TeacherDocumentKind kind,
  VerificationStatus status, {
  String? storagePath,
  String? fileName,
}) => TeacherDocumentRecord(
  kind: kind,
  status: status,
  storagePath: storagePath,
  fileName: fileName,
  submittedAt: DateTime(2026, 12, 12),
);

final legacyMp4 = rec(
  TeacherDocumentKind.profilePicture,
  VerificationStatus.pending,
  storagePath: 'auth-id/profile_picture-1.mp4',
);

FilePickResult picked(String name, String mime, int bytes) => FilePickResult(
  FilePickOutcome.picked,
  file: PickedFile(name: name, mimeType: mime, bytes: Uint8List(bytes)),
);

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  tearDown(() => appLanguage.value = 'English');

  group('wrong-type legacy picture', () {
    test('pending .mp4 is action needed, never under review', () {
      const kind = TeacherDocumentKind.profilePicture;
      expect(documentRecordWrongType(kind, legacyMp4), isTrue);
      expect(
        documentDisplayStatus(kind, legacyMp4),
        VerificationStatus.notSubmitted,
      );
      expect(documentRowChipLabel(kind, legacyMp4), 'Action needed');
      expect(documentPickButtonLabel(kind, legacyMp4), 'Add profile photo');
      expect(documentRecordPresent(kind, legacyMp4), isFalse);
      expect(profilePhotoReady({kind: legacyMp4}), isFalse);
      expect(invalidLegacyDocumentMessage, contains('will not be charged'));
    });

    test('overall summary is action needed, not under review', () {
      final records = {
        for (final k in mandatoryDocumentKinds('id_card'))
          k: rec(k, VerificationStatus.pending),
      };
      records[TeacherDocumentKind.profilePicture] = legacyMp4;
      final s = summarizeDocuments(records, 'id_card');
      expect(s.overall, DocumentsOverall.actionNeeded);
      expect(s.missing, [TeacherDocumentKind.profilePicture]);
      expect(missingDocumentKinds(mandatoryDocumentKinds('id_card'), records), [
        TeacherDocumentKind.profilePicture,
      ]);
      expect(
        canFinalSubmitDocuments(
          mandatory: mandatoryDocumentKinds('id_card'),
          records: records,
          stagedCount: 1,
        ),
        isFalse,
      );
    });

    test('wrong-type staged file does not count as staged', () {
      final queued = rec(
        TeacherDocumentKind.profilePicture,
        VerificationStatus.queued,
        fileName: 'VID-20261212.mp4',
      );
      expect(documentStaged(queued), isFalse);
      expect(
        documentRowChipLabel(TeacherDocumentKind.profilePicture, queued),
        'Action needed',
      );
    });

    test('valid and approved records keep their real status', () {
      const kind = TeacherDocumentKind.profilePicture;
      final jpg = rec(
        kind,
        VerificationStatus.pending,
        storagePath: 'a/profile_picture-1.jpg',
      );
      expect(documentRowChipLabel(kind, jpg), 'Under review');
      expect(documentRecordPresent(kind, jpg), isTrue);
      final approved = rec(
        kind,
        VerificationStatus.verified,
        storagePath: 'a/profile_picture-1.jpg',
      );
      expect(
        documentDisplayStatus(kind, approved),
        VerificationStatus.verified,
      );
      expect(documentApprovedLocked(approved.status), isTrue);
      // Rejected keeps management's reason path, not legacy handling.
      final rejected = rec(
        kind,
        VerificationStatus.rejected,
        storagePath: 'a/profile_picture-1.mp4',
      );
      expect(
        documentDisplayStatus(kind, rejected),
        VerificationStatus.rejected,
      );
    });

    test('button names the thing itself, not always document', () {
      TeacherDocumentRecord valid(TeacherDocumentKind k, String p) =>
          rec(k, VerificationStatus.pending, storagePath: p);
      expect(
        documentPickButtonLabel(
          TeacherDocumentKind.profilePicture,
          valid(TeacherDocumentKind.profilePicture, 'a/p.jpg'),
        ),
        'Change picture',
      );
      expect(
        documentPickButtonLabel(
          TeacherDocumentKind.introVideo,
          valid(TeacherDocumentKind.introVideo, 'a/v.mp4'),
        ),
        'Change video',
      );
      expect(
        documentPickButtonLabel(
          TeacherDocumentKind.cv,
          valid(TeacherDocumentKind.cv, 'a/cv.pdf'),
        ),
        'Change CV',
      );
      expect(
        documentPickButtonLabel(
          TeacherDocumentKind.other,
          valid(TeacherDocumentKind.other, 'a/x.pdf'),
        ),
        'Change document',
      );
      expect(
        documentPickButtonLabel(TeacherDocumentKind.profilePicture, null),
        'Add profile photo',
      );
    });

    test('own-picture-only guidance, manual check, locked after approval', () {
      expect(profilePhotoGuidance, contains('only of you'));
      expect(profilePhotoGuidance, contains('no group'));
      expect(profilePhotoGuidance, contains('by hand'));
      expect(profilePhotoGuidance, contains('will not be approved'));
      expect(profilePhotoGuidance, contains('locked'));
    });
  });

  group('picker preparation', () {
    test('cancelled is plain and not an error; others are distinct', () async {
      final cancelled = await preparePickedDocument(
        TeacherDocumentKind.profilePicture,
        const FilePickResult.cancelled(),
      );
      expect(cancelled.file, isNull);
      expect(cancelled.isError, isFalse);
      expect(cancelled.message, filePickCancelledMessage);

      final tooLarge = await preparePickedDocument(
        TeacherDocumentKind.introVideo,
        const FilePickResult(
          FilePickOutcome.tooLarge,
          sizeBytes: 60 * 1024 * 1024,
        ),
      );
      expect(tooLarge.isError, isTrue);
      expect(tooLarge.message, contains('60 MB'));
      expect(tooLarge.message, contains('45 MB'));

      final unknownSize = await preparePickedDocument(
        TeacherDocumentKind.introVideo,
        const FilePickResult(FilePickOutcome.tooLarge),
      );
      expect(unknownSize.message, documentTooLargeUnknownSizeMessage);

      final error = await preparePickedDocument(
        TeacherDocumentKind.profilePicture,
        const FilePickResult.error(),
      );
      expect(error.message, filePickErrorMessage);
      expect(error.message, isNot(contains('too large')));
      for (final m in [cancelled.message, error.message, tooLarge.message]) {
        expect(m, isNot(contains('No file selected (or file too large)')));
      }
    });

    test('large photo is compressed BEFORE the size check', () async {
      var calls = 0;
      int? seenDimension;
      final prepared = await preparePickedDocument(
        TeacherDocumentKind.profilePicture,
        picked('IMG_0001.HEIC', 'image/heic', 46 * 1024 * 1024),
        compressor: (bytes, maxDimension) async {
          calls++;
          seenDimension = maxDimension;
          expect(bytes.length, greaterThan(kMaxDocumentUploadBytes));
          return Uint8List(300 * 1024);
        },
      );
      expect(calls, 1);
      expect(seenDimension, 1280);
      expect(prepared.message, isNull);
      expect(prepared.file!.name, 'IMG_0001.jpg');
      expect(prepared.file!.mimeType, 'image/jpeg');
      expect(prepared.file!.bytes.length, 300 * 1024);
    });

    test('document photo keeps 1600px; native-compressed not redone', () async {
      int? dim;
      await preparePickedDocument(
        TeacherDocumentKind.aalimCertificate,
        picked('certificate.png', 'image/png', 5 * 1024 * 1024),
        compressor: (bytes, maxDimension) async {
          dim = maxDimension;
          return Uint8List(400 * 1024);
        },
      );
      expect(dim, 1600);

      var calls = 0;
      final native = await preparePickedDocument(
        TeacherDocumentKind.profilePicture,
        FilePickResult(
          FilePickOutcome.picked,
          file: PickedFile(
            name: 'IMG.jpg',
            mimeType: 'image/jpeg',
            bytes: Uint8List(300 * 1024),
            imageCompressed: true,
          ),
        ),
        compressor: (b, d) async {
          calls++;
          return b;
        },
      );
      expect(calls, 0);
      expect(native.file, isNotNull);
    });

    test('wrong type refused first, never compressed into a photo', () async {
      var calls = 0;
      final prepared = await preparePickedDocument(
        TeacherDocumentKind.profilePicture,
        picked('VID.mp4', 'video/mp4', 1024),
        compressor: (b, d) async {
          calls++;
          return b;
        },
      );
      expect(calls, 0);
      expect(prepared.file, isNull);
      expect(prepared.message, contains('not a video'));
      expect(prepared.message, contains('no money was taken'));
    });

    test('still too large after compression, and large PDF, refused', () async {
      final photo = await preparePickedDocument(
        TeacherDocumentKind.profilePicture,
        picked('huge.jpg', 'image/jpeg', 46 * 1024 * 1024),
        compressor: (b, d) async => b, // phone could not decode it
      );
      expect(photo.message, contains('too large'));
      var calls = 0;
      final pdf = await preparePickedDocument(
        TeacherDocumentKind.cv,
        picked('cv.pdf', 'application/pdf', 46 * 1024 * 1024),
        compressor: (b, d) async {
          calls++;
          return b;
        },
      );
      expect(calls, 0);
      expect(pdf.message, contains('too large'));
    });

    test('normal gallery types accepted', () async {
      for (final (name, mime) in [
        ('a.jpg', 'image/jpeg'),
        ('a.jpeg', 'image/jpeg'),
        ('a.png', 'image/png'),
        ('a.webp', 'image/webp'),
        ('a.heic', 'image/heic'),
        ('a.heif', 'image/heif'),
        ('IMG_0002', 'image/jpeg'), // no extension, phone says image
        ('a.bin', 'image/png'),
      ]) {
        final p = await preparePickedDocument(
          TeacherDocumentKind.profilePicture,
          picked(name, mime, 1024),
          compressor: (b, d) async => b,
        );
        expect(p.file, isNotNull, reason: '$name $mime: ${p.message}');
      }
    });

    test('platform channel outcomes and picker arguments', () async {
      const channel = MethodChannel('hamna/files');
      final messenger =
          TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
      Map<Object?, Object?>? args;
      Object? reply;
      messenger.setMockMethodCallHandler(channel, (call) async {
        args = call.arguments as Map<Object?, Object?>;
        return reply;
      });
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));

      reply = {'outcome': 'cancelled'};
      expect(
        (await FilePickerService.pickFileDetailed()).outcome,
        FilePickOutcome.cancelled,
      );
      reply = {'outcome': 'too_large', 'sizeBytes': 60 * 1024 * 1024};
      final big = await FilePickerService.pickFileDetailed();
      expect(big.outcome, FilePickOutcome.tooLarge);
      expect(big.sizeBytes, 60 * 1024 * 1024);
      reply = {'outcome': 'error'};
      expect(
        (await FilePickerService.pickFileDetailed()).outcome,
        FilePickOutcome.error,
      );
      reply = {
        'outcome': 'picked',
        'name': 'IMG.jpg',
        'mimeType': 'image/jpeg',
        'bytes': Uint8List(10),
        'imageCompressed': true,
      };
      final p = await pickTeacherDocument(TeacherDocumentKind.profilePicture);
      expect(p.file!.imageCompressed, isTrue);
      expect(args!['maxBytes'], kMaxDocumentUploadBytes);
      expect(args!['compressImages'], isTrue);
      expect(args!['imageMaxDimension'], 1280);
      expect(args!['mimeTypes'], ['image/*']);
    });
  });

  test('new strings exist in Arabic, Chinese and Malay', () {
    for (final language in ['Arabic', 'Chinese', 'Malay']) {
      appLanguage.value = language;
      for (final s in [
        'Action needed',
        'Add profile photo',
        'Change picture',
        'Change video',
        'Change CV',
        'Approved — locked',
        invalidLegacyDocumentMessage,
        approvedDocumentLockedMessage,
        filePickCancelledMessage,
        filePickErrorMessage,
        documentTooLargeUnknownSizeMessage,
        profilePhotoGuidance,
      ]) {
        expect(tr(s), isNot(s), reason: '$language: $s');
      }
    }
  });

  group('My Documents screen', () {
    const files = MethodChannel('hamna/files');
    const storage = MethodChannel('hamna/storage');
    late Directory tmp;
    var pickCalls = 0;

    setUpAll(() async {
      tmp = await Directory.systemTemp.createTemp('hamna_docs_test');
    });

    void mockChannels(WidgetTester tester, Object? pickReply) {
      pickCalls = 0;
      tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
        storage,
        (call) async => tmp.path,
      );
      tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(files, (
        call,
      ) async {
        pickCalls++;
        return pickReply;
      });
      addTearDown(() {
        tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
          files,
          null,
        );
      });
      tester.view.physicalSize = const Size(1080, 4200);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
    }

    testWidgets('legacy .mp4: action needed, then Add stages a photo', (
      tester,
    ) async {
      mockChannels(tester, {
        'outcome': 'picked',
        'name': 'IMG_0001.jpg',
        'mimeType': 'image/jpeg',
        'bytes': Uint8List(2048),
        'imageCompressed': true,
      });
      final state = buildFixture();
      state.login('teacher1@test.dev', 'teacher123');
      state.teacherByUserId('t1').documents.add(legacyMp4);
      await tester.pumpWidget(
        const MaterialApp(home: TeacherDocumentsScreen()),
      );
      await tester.pump();

      expect(find.text('Action needed'), findsOneWidget);
      expect(find.text('Under review'), findsNothing);
      expect(find.textContaining('Submitted:'), findsNothing);
      expect(find.text(invalidLegacyDocumentMessage), findsOneWidget);
      expect(find.text('Change document'), findsNothing);
      expect(find.text('Add profile photo'), findsOneWidget);

      await tester.tap(find.text('Add profile photo'));
      // Staging writes real bytes to disk: let real IO finish, then
      // flush the fake-async continuations, until the record lands.
      for (var i = 0; i < 20; i++) {
        await tester.runAsync(
          () => Future<void>.delayed(const Duration(milliseconds: 50)),
        );
        await tester.pump();
        if (state
                .teacherDocumentsFor('t1')[TeacherDocumentKind.profilePicture]
                ?.status ==
            VerificationStatus.queued) {
          break;
        }
      }
      expect(pickCalls, 1);
      final staged = state.teacherDocumentsFor(
        't1',
      )[TeacherDocumentKind.profilePicture];
      expect(staged!.status, VerificationStatus.queued);
      expect(staged.fileName, 'IMG_0001.jpg');
      expect(find.text('Change picture'), findsOneWidget);
      await tester.pump(const Duration(seconds: 5));
    });

    testWidgets('cancelled pick is not a red error', (tester) async {
      mockChannels(tester, {'outcome': 'cancelled'});
      final state = buildFixture();
      state.login('teacher1@test.dev', 'teacher123');
      state.teacherByUserId('t1').documents.add(legacyMp4);
      await tester.pumpWidget(
        const MaterialApp(home: TeacherDocumentsScreen()),
      );
      await tester.pump();
      await tester.tap(find.text('Add profile photo'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      expect(find.text(filePickCancelledMessage), findsOneWidget);
      final snack = tester.widget<SnackBar>(find.byType(SnackBar));
      expect(snack.backgroundColor, isNot(const Color(0xFFB42318)));
      expect(
        state
            .teacherDocumentsFor('t1')[TeacherDocumentKind.profilePicture]!
            .storagePath,
        legacyMp4.storagePath,
      );
      await tester.pump(const Duration(seconds: 5));
    });

    testWidgets('approved picture and face stay locked everywhere', (
      tester,
    ) async {
      mockChannels(tester, {'outcome': 'cancelled'});
      final state = buildFixture();
      state.login('teacher1@test.dev', 'teacher123');
      final teacher = state.teacherByUserId('t1');
      teacher.documents.addAll([
        rec(
          TeacherDocumentKind.profilePicture,
          VerificationStatus.verified,
          storagePath: 'a/profile_picture-1.jpg',
        ),
        rec(
          TeacherDocumentKind.faceVerification,
          VerificationStatus.verified,
          storagePath: 'a/face-verification-1.jpg',
        ),
      ]);
      teacher.faceVerificationStatus = VerificationStatus.verified;
      // A copy staged before approval must not reopen the picture.
      state.pendingTeacherDocumentUploads.add(
        PendingTeacherDocumentUpload(
          id: 'old-profile',
          email: 'teacher1@test.dev',
          kind: TeacherDocumentKind.profilePicture,
          fileName: 'new.jpg',
          mimeType: 'image/jpeg',
          localPath: '${tmp.path}/new.bin',
          queuedAt: DateTime(2026, 12, 12),
        ),
      );
      expect(
        state
            .teacherDocumentsFor('t1')[TeacherDocumentKind.profilePicture]!
            .status,
        VerificationStatus.verified,
      );
      // Staging paths refuse too, not only the buttons.
      expect(
        await state.submitTeacherDocument(
          TeacherDocumentKind.profilePicture,
          PickedFile(
            name: 'x.jpg',
            mimeType: 'image/jpeg',
            bytes: Uint8List(8),
          ),
        ),
        approvedDocumentLockedMessage,
      );
      expect(
        await state.submitFaceVerificationPhoto(Uint8List(8)),
        approvedDocumentLockedMessage,
      );

      await tester.pumpWidget(
        const MaterialApp(home: TeacherDocumentsScreen()),
      );
      await tester.pump();
      expect(find.text('Change picture'), findsNothing);
      expect(find.text('Redo face verification'), findsNothing);
      expect(find.text('Approved — locked'), findsAtLeastNWidgets(2));
      for (final element in find.text('Approved — locked').evaluate()) {
        final button = find.ancestor(
          of: find.byWidget(element.widget),
          matching: find.byType(OutlinedButton),
        );
        if (button.evaluate().isNotEmpty) {
          expect(tester.widget<OutlinedButton>(button).onPressed, isNull);
        }
      }
      expect(pickCalls, 0);

      // Face screen itself never starts the camera when approved.
      await tester.pumpWidget(
        const MaterialApp(home: FaceVerificationScreen()),
      );
      await tester.pump();
      expect(find.text(approvedDocumentLockedMessage), findsOneWidget);
      expect(find.byType(CircularProgressIndicator), findsNothing);

      // Settings DP cannot open the picker for an approved picture.
      await tester.pumpWidget(const MaterialApp(home: SettingsScreen()));
      await tester.pump();
      await tester.tap(find.text('Change Profile Picture / DP'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 300));
      expect(pickCalls, 0);
      expect(find.text(approvedDocumentLockedMessage), findsWidgets);
      await tester.pump(const Duration(seconds: 5));
    });
  });
}
