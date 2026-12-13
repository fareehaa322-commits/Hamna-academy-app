import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/app_state.dart';
import 'package:hamna_quran_academy/config.dart';
import 'package:hamna_quran_academy/data/backend_sync.dart';
import 'package:hamna_quran_academy/data/serialization.dart';
import 'package:hamna_quran_academy/localization.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/screens/live_support_screen.dart';
import 'package:hamna_quran_academy/screens/support_chatbot_screen.dart';
import 'package:hamna_quran_academy/teacher_activation.dart';
import 'package:hamna_quran_academy/teacher_documents.dart';
import 'package:hamna_quran_academy/widgets/teacher_activation_banner.dart';

import 'fixture.dart';

void main() {
  late AppState state;

  setUp(() => state = buildFixture());
  tearDown(() => appLanguage.value = 'English');

  void useTeacher(String id) => state.currentUser = state.userById(id);

  void setDocuments(
    String teacherId,
    Map<TeacherDocumentKind, TeacherDocumentRecord> records,
  ) {
    final profile = state.teacherByUserId(teacherId);
    profile.documents = [
      for (final kind in mandatoryDocumentKinds(
        profile.identityDocumentType,
        courses: profile.courses,
      ))
        records[kind] ??
            TeacherDocumentRecord(
              kind: kind,
              status: VerificationStatus.pending,
            ),
    ];
  }

  void tall(WidgetTester tester) {
    tester.view.physicalSize = const Size(900, 1700);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
  }

  group('canonical activation', () {
    test('active account + approved application only; version is 1.0.2', () {
      expect(AppConfig.appVersionLabel, '1.0.2 (3)');
      expect(
        teacherAccountIsActive(
          accountStatus: 'active',
          applicationStatus: TeacherStatus.approved,
        ),
        isTrue,
      );
      expect(
        teacherAccountIsActive(
          accountStatus: 'pending_verification',
          applicationStatus: TeacherStatus.approved,
        ),
        isFalse,
      );
      expect(
        teacherAccountIsActive(
          accountStatus: 'active',
          applicationStatus: TeacherStatus.pending,
        ),
        isFalse,
      );
      expect(
        teacherAccountIsActive(
          accountStatus: '',
          applicationStatus: TeacherStatus.approved,
        ),
        isFalse,
      );
    });

    test(
      'banner states cover incomplete, waiting, correction and inactive',
      () {
        TeacherActivationState derive({
          String account = 'pending_verification',
          TeacherStatus application = TeacherStatus.pending,
          DocumentsOverall docs = DocumentsOverall.actionNeeded,
          bool suspended = false,
        }) => teacherActivationState(
          accountStatus: account,
          applicationStatus: application,
          documentsOverall: docs,
          suspended: suspended,
        );

        expect(derive(), TeacherActivationState.documentsIncomplete);
        expect(
          derive(docs: DocumentsOverall.underReview),
          TeacherActivationState.waiting,
        );
        expect(
          derive(docs: DocumentsOverall.verified),
          TeacherActivationState.waiting,
        );
        expect(
          derive(application: TeacherStatus.approved),
          TeacherActivationState.waiting,
        );
        expect(
          derive(docs: DocumentsOverall.rejected),
          TeacherActivationState.correctionNeeded,
        );
        expect(
          derive(application: TeacherStatus.rejected),
          TeacherActivationState.correctionNeeded,
        );
        expect(derive(account: 'disabled'), TeacherActivationState.notActive);
        expect(derive(suspended: true), TeacherActivationState.notActive);
        expect(
          derive(account: 'active', application: TeacherStatus.approved),
          TeacherActivationState.active,
        );
      },
    );

    test('is_live is retained but does not lock an active teacher', () {
      final profile = state.teacherByUserId('t1')..isLive = false;
      useTeacher('t1');
      expect(profile.isLive, isFalse);
      expect(state.isTeacherAccountActive('t1'), isTrue);
      expect(state.currentTeacherRequestBlockMessage, isNull);
      expect(state.teacherChatBlockMessage('t1'), isNull);
      expect(
        state.sendMessage('cv1', 't1', 'Assalamu Alaikum').blocked,
        isFalse,
      );
    });

    test('backend mapping and serialization retain account/live/tick', () {
      final user = userFromProfileRow({
        'id': 'teacher-backend',
        'full_name': 'Teacher',
        'email': 'teacher@test.dev',
        'role': 'teacher',
        'account_status': 'active',
        'country': 'Pakistan',
        'timezone': 'Asia/Karachi',
      });
      expect(user.accountStatus, 'active');

      final own = teacherProfileFromOwnRow(
        {
          'application_status': 'approved',
          'is_live': false,
          'has_blue_tick': true,
        },
        't1',
        const [],
      );
      expect(own.status, TeacherStatus.approved);
      expect(own.isLive, isFalse);
      expect(own.hasBlueTick, isTrue);

      final publicUser = userFromTeacherPublicRow({
        'user_id': 'public-teacher',
        'full_name': 'Public Teacher',
      });
      final publicProfile = teacherProfileFromPublicRow({
        'user_id': 'public-teacher',
        'has_blue_tick': true,
      }, const []);
      expect(publicUser.accountStatus, 'active');
      expect(publicProfile.status, TeacherStatus.approved);
      expect(publicProfile.isLive, isTrue);

      final restoredUser = userFromJson(
        userToJson(user).cast<String, dynamic>(),
      );
      final restoredTeacher = teacherFromJson(
        teacherToJson(own).cast<String, dynamic>(),
      );
      expect(restoredUser.accountStatus, 'active');
      expect(restoredTeacher.isLive, isFalse);
      expect(restoredTeacher.hasBlueTick, isTrue);
    });
  });

  group('client gates', () {
    setUp(() {
      state.userById('t2').accountStatus = 'pending_verification';
      useTeacher('t2');
      state.conversations.add(
        Conversation(
          id: 'cv-pending',
          participantIds: const ['t2', 's1'],
          title: 'Student One',
          kind: 'teacher-student',
          backendId: '11111111-1111-1111-1111-111111111111',
        ),
      );
    });

    test('requests, opening chat and sending chat explain the gate', () async {
      expect(
        await state.sendStudentRequest(
          NewStudentListing(studentBackendId: 'student', name: 'Student'),
        ),
        kTeacherRequestBlockedMessage,
      );
      await expectLater(
        state.openConversationBackend('s1', 'Student One'),
        throwsA(isA<TeacherActivationException>()),
      );
      final blocked = state.sendMessage('cv-pending', 't2', 'Hello');
      expect(blocked.blocked, isTrue);
      expect(blocked.reason, kTeacherChatBlockedMessage);
    });

    test('student sender and support are unaffected', () {
      expect(state.sendMessage('cv-pending', 's1', 'Hello').blocked, isFalse);
      final support = state.requestLiveSupport('t2');
      state.sendSupportMessage(support.id, 'I need help with documents');
      expect(support.messages.any((m) => m.text.contains('documents')), isTrue);
    });

    test('pending chat retry cannot bypass activation', () async {
      state.messages.add(
        ChatMessage(
          id: 'queued-teacher-message',
          conversationId: 'cv-pending',
          senderId: 't2',
          text: 'Queued',
          time: DateTime(2026, 12, 13),
        ),
      );
      state.pendingBackendWrites.add('chat:queued-teacher-message');
      state.supabase.userJwt = 'test-session';
      await state.retryPendingBackendWrites();
      expect(
        state.pendingBackendWrites,
        contains('chat:queued-teacher-message'),
      );
      expect(state.lastSyncError, contains(kTeacherChatBlockedMessage));
      expect(
        state.messages
            .singleWhere((m) => m.id == 'queued-teacher-message')
            .backendId,
        isNull,
      );
    });
  });

  group('Blue Tick', () {
    test('pure display and apply rules', () {
      BlueTickDisplay display({
        bool active = true,
        bool backend = false,
        String status = 'none',
        bool eligible = false,
      }) => blueTickDisplay(
        accountActive: active,
        backendHasBlueTick: backend,
        applicationStatus: status,
        eligibleActivePlan: eligible,
      );

      expect(display(active: false, backend: true), BlueTickDisplay.notGranted);
      expect(display(backend: true), BlueTickDisplay.granted);
      expect(
        display(status: 'approved', eligible: true),
        BlueTickDisplay.granted,
      );
      expect(display(status: 'approved'), BlueTickDisplay.notGranted);
      expect(display(status: 'pending'), BlueTickDisplay.pending);
      expect(display(status: 'revoked'), BlueTickDisplay.removed);
      expect(display(status: 'rejected'), BlueTickDisplay.removed);
      expect(display(), BlueTickDisplay.notGranted);

      expect(
        canApplyForBlueTick(
          accountActive: true,
          backendHasBlueTick: false,
          applicationStatus: 'none',
          eligibleActivePlan: true,
        ),
        isTrue,
      );
      expect(
        canApplyForBlueTick(
          accountActive: false,
          backendHasBlueTick: false,
          applicationStatus: 'none',
          eligibleActivePlan: true,
        ),
        isFalse,
      );
      expect(
        canApplyForBlueTick(
          accountActive: true,
          backendHasBlueTick: false,
          applicationStatus: 'none',
          eligibleActivePlan: false,
        ),
        isFalse,
      );
    });

    test(
      'pending free tick is ineffective, then effective after approval',
      () async {
        useTeacher('t2');
        state.userById('t2').accountStatus = 'pending_verification';
        state.teacherByUserId('t2').hasBlueTick = true;
        state.buyTeacherSubscription('t2', 'Starter');
        expect(state.blueTickDisplayFor('t2'), BlueTickDisplay.notGranted);
        expect(state.isBlueTickTeacher('t2'), isFalse);
        expect(state.canCurrentTeacherApplyBlueTick, isFalse);
        expect(await state.applyBlueTick(), kBlueTickApplyBlockedMessage);

        state.userById('t2').accountStatus = 'active';
        state.teacherByUserId('t2').status = TeacherStatus.approved;
        expect(state.blueTickDisplayFor('t2'), BlueTickDisplay.granted);
        expect(state.isBlueTickTeacher('t2'), isTrue);
      },
    );
  });

  test('backend TEACHER_NOT_APPROVED becomes friendly copy', () {
    expect(
      teacherActivationMessageForBackendError(
        'PostgrestException: TEACHER_NOT_APPROVED',
      ),
      kTeacherNotApprovedMessage,
    );
    expect(teacherActivationMessageForBackendError('other'), isNull);
  });

  test('account review requires profile, identity, CV and face', () {
    expect(mandatoryDocumentKinds(null), [
      TeacherDocumentKind.profilePicture,
      TeacherDocumentKind.idCardFront,
      TeacherDocumentKind.idCardBack,
      TeacherDocumentKind.cv,
      TeacherDocumentKind.faceVerification,
    ]);
    expect(
      mandatoryDocumentKinds('passport'),
      containsAll([
        TeacherDocumentKind.profilePicture,
        TeacherDocumentKind.passport,
        TeacherDocumentKind.cv,
        TeacherDocumentKind.faceVerification,
      ]),
    );
  });

  test('academy weekend uses fixed Pakistan UTC+5 boundaries', () {
    // 2026-12-11 is Friday; 19:00 UTC is Saturday 00:00 in Pakistan.
    expect(isAcademyWeekend(DateTime.utc(2026, 12, 11, 18, 59)), isFalse);
    expect(isAcademyWeekend(DateTime.utc(2026, 12, 11, 19)), isTrue);
    expect(isAcademyWeekend(DateTime.utc(2026, 12, 13, 18, 59)), isTrue);
    expect(isAcademyWeekend(DateTime.utc(2026, 12, 13, 19)), isFalse);
  });

  group('activation banner', () {
    Future<void> pumpBanner(WidgetTester tester) async {
      tall(tester);
      await tester.pumpWidget(
        const MaterialApp(home: Scaffold(body: TeacherActivationBanner())),
      );
      await tester.pump();
    }

    testWidgets('student sees no banner', (tester) async {
      state.currentUser = state.userById('s1');
      await pumpBanner(tester);
      expect(find.byKey(const Key('teacher-activation-banner')), findsNothing);
    });

    testWidgets('active but not live is approved and enabled', (tester) async {
      useTeacher('t1');
      state.teacherByUserId('t1').isLive = false;
      await pumpBanner(tester);
      expect(find.text(kAccountApproved), findsOneWidget);
      expect(find.text(kTeacherAccountActiveBody), findsOneWidget);
      expect(find.text(kTeacherProfileVisibilityOff), findsOneWidget);
      expect(find.text('Blue Tick status: Not granted'), findsOneWidget);
    });

    testWidgets('incomplete documents', (tester) async {
      useTeacher('t2');
      state.userById('t2').accountStatus = 'pending_verification';
      await pumpBanner(tester);
      expect(find.text(kAccountNotApproved), findsOneWidget);
      expect(find.text(kDocumentsIncomplete), findsOneWidget);
      expect(
        find.byKey(const Key('teacher-activation-documents')),
        findsOneWidget,
      );
    });

    testWidgets('submitted documents show exact waiting copy', (tester) async {
      useTeacher('t2');
      state.userById('t2').accountStatus = 'pending_verification';
      setDocuments('t2', const {});
      await pumpBanner(tester);
      expect(find.text(kTeacherWaitingTitle), findsOneWidget);
      expect(find.text(kTeacherWaitingBody), findsOneWidget);
      expect(
        find.byKey(const Key('teacher-activation-documents')),
        findsOneWidget,
      );
    });

    testWidgets('correction shows reasons and a generic fallback', (
      tester,
    ) async {
      useTeacher('t2');
      state.userById('t2').accountStatus = 'pending_verification';
      setDocuments('t2', {
        TeacherDocumentKind.profilePicture: TeacherDocumentRecord(
          kind: TeacherDocumentKind.profilePicture,
          status: VerificationStatus.rejected,
          rejectionReason: 'Photo is blurred',
        ),
        TeacherDocumentKind.cv: TeacherDocumentRecord(
          kind: TeacherDocumentKind.cv,
          status: VerificationStatus.rejected,
        ),
      });
      await pumpBanner(tester);
      expect(find.text(kCorrectionNeeded), findsOneWidget);
      expect(find.text('Profile photo: Photo is blurred'), findsOneWidget);
      expect(find.text('CV: $kCorrectDocumentAgain'), findsOneWidget);
      expect(
        find.byKey(const Key('teacher-activation-documents')),
        findsOneWidget,
      );
    });
  });

  testWidgets('backend Blue Tick removal reason is shown', (tester) async {
    tall(tester);
    useTeacher('t1');
    state.blueTickStatus = 'revoked';
    state.blueTickReason = 'Profile needs updating';
    await tester.pumpWidget(
      const MaterialApp(home: Scaffold(body: TeacherActivationBanner())),
    );
    await tester.pump();
    expect(find.text('Blue Tick status: Removed'), findsOneWidget);
    expect(find.text('Reason: Profile needs updating'), findsOneWidget);
  });

  group('weekend support UI', () {
    testWidgets('chatbot stays in built-in guidance and creates no session', (
      tester,
    ) async {
      tall(tester);
      state.currentUser = state.userById('s1');
      await tester.pumpWidget(
        MaterialApp(
          home: SupportChatbotScreen(now: DateTime.utc(2026, 12, 12, 10)),
        ),
      );
      await tester.pump();
      expect(find.text(kHumanLiveChatWeekendClosed), findsOneWidget);
      expect(find.text(kWeekendBuiltInSupportBody), findsOneWidget);
      expect(find.text('Support Tickets'), findsOneWidget);
      await tester.tap(find.text('Talk to live agent'));
      await tester.pump();
      expect(state.supportSessions, isEmpty);
      expect(find.byType(SupportChatbotScreen), findsOneWidget);
      expect(find.textContaining('not live AI'), findsWidgets);
    });

    testWidgets('direct live support is closed, history readable', (
      tester,
    ) async {
      tall(tester);
      state.currentUser = state.userById('s1');
      state.supportSessions.add(
        SupportSession(
          id: 'old-support',
          userId: 's1',
          startedAt: DateTime(2026, 12, 10),
          messages: [
            SupportMessage(
              id: 'old-message',
              sender: 'agent',
              text: 'Earlier support reply',
              time: DateTime(2026, 12, 10),
            ),
          ],
        ),
      );
      await tester.pumpWidget(
        MaterialApp(
          home: LiveSupportScreen(
            initialSessionId: 'old-support',
            now: DateTime.utc(2026, 12, 13, 10),
          ),
        ),
      );
      await tester.pump();
      expect(
        find.byKey(const Key('live-support-weekend-closed')),
        findsOneWidget,
      );
      expect(find.text(kWeekendLiveSupportBody), findsOneWidget);
      expect(find.text(kBuiltInSupportGuidance), findsOneWidget);
      expect(find.text('Support Tickets'), findsOneWidget);
      expect(find.text('Earlier support reply'), findsOneWidget);
      expect(find.text('Request live support agent'), findsNothing);
      final composer = tester.widget<TextField>(
        find.byKey(const Key('live-support-composer')),
      );
      expect(composer.enabled, isFalse);
      expect(state.supportSessions.length, 1);
    });

    testWidgets('weekday live support can still be requested', (tester) async {
      tall(tester);
      state.currentUser = state.userById('s1');
      await tester.pumpWidget(
        MaterialApp(
          home: LiveSupportScreen(now: DateTime.utc(2026, 12, 14, 10)),
        ),
      );
      await tester.pump();
      expect(find.text('Request live support agent'), findsOneWidget);
      expect(
        find.byKey(const Key('live-support-weekend-closed')),
        findsNothing,
      );
    });
  });

  test('all new static strings exist in Arabic, Chinese and Malay', () {
    const strings = [
      kAccountApproved,
      kAccountNotApproved,
      kTeacherAccountActiveBody,
      kTeacherProfileVisibilityOff,
      kDocumentsIncomplete,
      kDocumentsIncompleteBody,
      kTeacherWaitingTitle,
      kTeacherWaitingBody,
      kCorrectionNeeded,
      kCorrectDocumentAgain,
      kCorrectDocumentsAgain,
      kRequestsChatAfterApproval,
      kAccountNotActive,
      kTeacherAccountNotActiveBody,
      kTeacherRequestBlockedMessage,
      kTeacherChatBlockedMessage,
      kTeacherNotApprovedMessage,
      kReason,
      kBlueTickGranted,
      kBlueTickPending,
      kBlueTickNotGranted,
      kBlueTickRemoved,
      kBlueTickNeedsActiveAccount,
      kBlueTickNeedsEligiblePlan,
      kBlueTickApplicationSent,
      kBlueTickApplyBlockedMessage,
      kBlueTickAlreadyGranted,
      kBlueTickAlreadyPending,
      kHumanLiveChatWeekendClosed,
      kWeekendBuiltInSupportBody,
      kWeekendLiveSupportBody,
      kBuiltInSupportGuidance,
      kLiveChatClosedWeekend,
      kVerifyEmailNext,
      kTeacherWelcomeNotificationBody,
      'My Documents',
      'National ID card — front scan',
      'National ID card — back scan',
      'Passport scan',
      'Driving licence scan',
      'B-Form scan',
      'Aalim certificate (required for Tarjuma, Tafseer and other Islamic sciences)',
    ];
    for (final language in ['Arabic', 'Chinese', 'Malay']) {
      appLanguage.value = language;
      for (final source in strings) {
        expect(tr(source), isNot(source), reason: '$language: $source');
      }
    }
  });
}
