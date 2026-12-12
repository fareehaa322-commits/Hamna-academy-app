import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/app_state.dart';
import 'package:hamna_quran_academy/config.dart';
import 'package:hamna_quran_academy/logo_asset.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/permissions_service.dart';
import 'package:hamna_quran_academy/screens/login_screen.dart';
import 'package:hamna_quran_academy/screens/privacy_policy_screen.dart';
import 'package:hamna_quran_academy/screens/save_card_screen.dart';
import 'package:hamna_quran_academy/screens/student_cards_screen.dart';

import 'fixture.dart';

void main() {
  late AppState state;
  setUp(() => state = buildFixture());

  // A fee the backend accepted (assignment id included); tests never
  // invent a plan price, because the app has none.
  void teacherSetFee([double fee = 35]) => state.recordTeacherSetFee(
        teacherId: 't1',
        studentId: 's1',
        course: 'Quran with Tajweed',
        feeUsd: fee,
        classesPerWeek: 4,
        assignmentBackendId: '11111111-1111-1111-1111-111111111111',
      );

  group('Teacher subscription plans', () {
    test('Starter \$4.99 / Pro \$9.99 / Premium \$19.99', () {
      expect(kAppPlans.map((p) => p.name), ['Starter', 'Pro', 'Premium']);
      expect(kAppPlans.map((p) => p.monthlyFee), [4.99, 9.99, 19.99]);
      expect(kAppPlans.map((p) => p.features.length), [5, 10, 15]);
      expect(appPlanByName('Basic')!.name, 'Starter');
      expect(appPlanByName('Standard')!.name, 'Pro');
      expect(appPlanByName('Unlimited')!.name, 'Premium');
    });
    test('plan benefits: points, monthly requests, blue tick', () {
      expect(kAppPlans.map((p) => p.monthlyChatPoints), [100, 500, 1500]);
      expect(kAppPlans.map((p) => p.monthlyStudentRequests), [5, 25, 100]);
      expect(kAppPlans.map((p) => p.blueTickEligible),
          [false, true, true]);
      expect(kAppPlans[2].features,
          containsAll(kAppPlans[1].features));
      expect(kAppPlans[1].features,
          containsAll(kAppPlans[0].features));
      expect(state.monthlyStudentRequestLimitFor('t1'), 0);
      state.buyTeacherSubscription('t1', 'Starter');
      expect(state.monthlyStudentRequestLimitFor('t1'), 5);
      expect(state.isBlueTickTeacher('t1'), isFalse);
      state.buyTeacherSubscription('t1', 'Pro');
      expect(state.monthlyStudentRequestLimitFor('t1'), 25);
      // Blue tick needs Admin approval, not just the plan.
      expect(state.isBlueTickTeacher('t1'), isFalse);
      state.currentUser = state.userById('t1');
      state.blueTickStatus = 'approved';
      expect(state.isBlueTickTeacher('t1'), isTrue);
      state.buyTeacherSubscription('t1', 'Premium');
      expect(state.monthlyStudentRequestLimitFor('t1'), 100);
    });
    test('buy/renew/upgrade and expiry', () {
      expect(state.buyTeacherSubscription('t1', 'Basic'), isTrue);
      expect(state.hasActiveAppSubscription('t1'), isTrue);
      expect(state.buyTeacherSubscription('t1', 'Unlimited'), isTrue);
      expect(state.teacherAppSubscription('t1')!.planName, 'Premium');
      expect(state.teacherSubscriptionPayments('t1'), isNotEmpty);
    });
    test('students have no fee plans: teacher-set bounds only', () {
      expect(kClassesPerWeekOptions, [1, 2, 3, 4, 5, 6, 7]);
      expect(isValidTeacherSetFee(35), isTrue);
      expect(isValidTeacherSetFee(0), isFalse);
      expect(isValidTeacherSetFee(null), isFalse);
      expect(isValidTeacherSetFee(10001), isFalse);
    });
  });

  group('Teacher approval SLA', () {
    test('decision due within 24h', () {
      final app = TeacherApplication(
        userId: 't2', idDocumentType: 'id_card', idFrontPhoto: 'f.jpg',
        idBackPhoto: 'b.jpg', introVideoFile: 'v.mp4',
        mobileNumber: '+20 1001234567', submittedAt: DateTime(2026, 12, 8),
      );
      expect(app.slaDueAt, DateTime(2026, 12, 9));
      expect(app.documentsComplete, isTrue);
    });
  });

  group('Payment cutting', () {
    test('defaults bank 9% + academy 6% = 15%', () {
      expect(state.commission.totalCutPct, 15);
      expect(state.updateCuttingSettings(9, 6), isTrue);
      expect(state.updateCuttingSettings(60, 60), isFalse);
    });
  });

  group('Email OTP (live backend wired)', () {
    test('Supabase backend is configured by default', () async {
      expect(AppConfig.hasBackend, isTrue);
      expect(AppConfig.supabaseUrl, contains('.supabase.co'));
      // No real network in tests: OTP calls fail honestly, never fake success.
      expect(await state.requestEmailOtp('student1@test.dev'), isFalse);
      expect(await state.verifyEmailOtp('student1@test.dev', '123456'),
          isFalse);
      expect(await state.requestPasswordReset('student1@test.dev'), isFalse);
    });
    test('unconnected provider services report setup required', () {
      expect(ServiceGateways.backend, ServiceStatus.connected);
      expect(ServiceGateways.emailOtp, ServiceStatus.connected);
      expect(ServiceGateways.stripePayments, ServiceStatus.connected);
      // Zoom credentials are server-side; backend status check decides.
      expect(ServiceGateways.zoomClasses, ServiceStatus.connected);
    });
  });

  group('Saved cards — dual-save and no-PAN', () {
    test('duplicate PaymentMethod skipped', () {
      final before = state.savedCards.length;
      state.saveCard(const SavedCard(
        id: 'cardX', ownerUserId: 's1', stripePaymentMethodId: 'pm_test_1',
        brand: 'Visa', last4: '4242', expiryMonth: 8, expiryYear: 2028,
      ));
      expect(state.savedCards.length, before);
    });
    test('no full PAN in stored/displayed strings', () {
      final card = state.savedCards.first;
      expect(card.maskedNumber, contains('4242'));
      expect(card.displayDetails, isNot(contains('424242424242')));
    });
    test('cards visible only to owner in app', () {
      expect(state.cardsVisibleTo(state.userById('s1'), 's1'), isTrue);
      expect(state.cardsVisibleTo(state.userById('t1'), 's1'), isFalse);
      expect(state.cardsVisibleTo(state.userById('s2'), 's1'), isFalse);
    });
    test('brand + last4 helpers', () {
      expect(cardBrandFromNumber('4242424242424242'), 'Visa');
      expect(last4FromNumber('4242424242424242'), '4242');
    });
  });

  group('Number privacy + required number', () {
    test('phone visible only to owner in app', () {
      expect(state.phoneVisibleTo(state.userById('s1'), state.userById('s1')),
          isTrue);
      expect(state.phoneVisibleTo(state.userById('t1'), state.userById('s1')),
          isFalse);
      expect(state.visiblePhone(state.userById('t1'), state.userById('s1')),
          isNot(contains('5551234567')));
    });
    test('required number validation with country code', () {
      expect(isValidContactNumber('+92', '3001234567'), isTrue);
      expect(isValidContactNumber('+1', '5551234567'), isTrue);
      expect(isValidContactNumber('+44', '7700123456'), isTrue);
      expect(isValidContactNumber('+92', '12'), isFalse);
      expect(state.hasRequiredContactNumber('s1'), isTrue);
      expect(state.setContactNumber('s2', '+44', '7700999888'), isTrue);
      expect(state.setContactNumber('s2', '+44', '1'), isFalse);
    });
    test('privacy filter blocks numbers in file names', () {
      final check = state.sendAttachment(
          'cv1', 's1', ChatMessageKind.file, 'call_03001234567.pdf');
      expect(check.blocked, isTrue);
    });
  });

  group('Trial booking student-only', () {
    test('student can book, teacher cannot', () {
      final trial = TrialBooking(
        id: 'tr1', studentId: 's1', teacherId: 't1',
        course: 'Quran with Tajweed',
        dateTime: DateTime.now().add(const Duration(days: 1)),
        confirmationCode: 'TRIAL-1',
      );
      expect(state.bookTrial(trial), isTrue);
      final bad = TrialBooking(
        id: 'tr2', studentId: 't1', teacherId: 't2', course: 'Basic Arabic',
        dateTime: DateTime.now(), confirmationCode: 'TRIAL-2',
      );
      expect(state.bookTrial(bad), isFalse);
    });
  });

  group('Student fee payment (no subscription)', () {
    test('teacher-set fee payment creates receipt/history/enrollment', () {
      teacherSetFee(37);
      final record = state.recordStudentFeePayment(
        studentId: 's1', teacherId: 't1',
        paymentMethodId: 'pm_test_1',
      );
      expect(record.amount, 37);
      expect(record.receiptNumber, isNotEmpty);
      expect(state.paymentsForStudent('s1'), contains(record));
      expect(state.enrollments.any((e) => e.studentId == 's1'), isTrue);
      expect(state.hasMessagingAccess('s1'), isTrue);
    });
    test('no teacher-set fee means no fallback price', () {
      expect(
          () => state.recordStudentFeePayment(
              studentId: 's1', teacherId: 't1'),
          throwsStateError);
      teacherSetFee(35);
      final record = state.recordStudentFeePayment(
          studentId: 's1', teacherId: 't1');
      expect(record.amount, 35);
    });
  });

  group('Bank + withdrawals', () {
    test('masking shows only last 4', () {
      expect(maskAccountNumber('PK00TEST12344321'), contains('4321'));
      expect(maskAccountNumber('PK00TEST12344321'),
          isNot(contains('12344321')));
    });
    test('changed bank requires re-verification', () {
      final b = state.saveBankAccount(
        teacherId: 't1', bankName: 'New Bank',
        accountHolderName: 'Teacher One', accountNumber: 'PK00NEW9999',
        bankCountry: 'Pakistan',
      );
      expect(b.verificationStatus, VerificationStatus.pending);
      expect(state.teacherWithdrawableBalance('t1'), 0);
      expect(state.requestWithdrawal('t1', 10), isFalse);
    });
    test('withdrawal requires verified bank and balance', () {
      teacherSetFee();
      state.recordStudentFeePayment(studentId: 's1', teacherId: 't1');
      expect(state.teacherWithdrawableBalance('t1'), greaterThan(0));
      expect(state.requestWithdrawal('t1', 10), isTrue);
      final w = state.withdrawalsFor('t1').first;
      expect(w.status, WithdrawalStatus.processing);
      expect(w.transactionReference, startsWith('WD-'));
      expect(w.destinationMasked, contains('4321'));
    });
  });

  group('Complaints + live support', () {
    test('ticket generated with status/history', () {
      final c = state.submitComplaint(
        fromUserId: 's1', category: 'Class timing', subject: 'Late class',
        description: 'Class started late', relatedUserId: 't1',
        priority: ComplaintPriority.high,
      );
      expect(c.ticketNumber, 'HAMNA-CMP-1001');
      expect(c.status, ComplaintStatus.newTicket);
      state.setComplaintStatus(c.id, ComplaintStatus.inProgress);
      expect(c.history.length, greaterThan(1));
      expect(ComplaintStatus.values.length, 8);
    });
    test('support session waiting, end + rate', () {
      final s = state.requestLiveSupport('s1');
      expect(s.status, SupportSessionStatus.waiting);
      state.sendSupportMessage(s.id, 'Need help');
      state.endSupportSession(s.id, rating: 5);
      expect(s.status, SupportSessionStatus.ended);
      expect(s.rating, 5);
    });
  });

  group('Reviews + feedback', () {
    test('student reviews teacher, average updates, privacy blocked', () {
      expect(
          state.addTeacherReview(
              studentId: 's1', teacherId: 't1', stars: 5, text: 'Great'),
          isTrue);
      expect(
          state.addTeacherReview(
              studentId: 's2', teacherId: 't1', stars: 3, text: 'Good'),
          isTrue);
      expect(state.averageTeacherRating('t1'), 4);
      expect(
          state.addTeacherReview(
              studentId: 's1',
              teacherId: 't1',
              stars: 5,
              text: 'call 03001234567'),
          isFalse);
    });
    test('teacher feedback only own student', () {
      expect(
          state.addStudentFeedback(
              teacherId: 't1', studentId: 's1', stars: 5, text: 'Progress'),
          isTrue);
      expect(
          state.addStudentFeedback(
              teacherId: 't2', studentId: 's1', stars: 5, text: 'No'),
          isFalse);
    });
  });

  group('Chat points limit + attachments + location', () {
    test('student unlimited; teacher 6 until student replies, then resets',
        () {
      // Student has no limit at all.
      for (var i = 0; i < 10; i++) {
        expect(state.sendMessage('cv1', 's1', 'hello $i').blocked, isFalse);
      }
      // Teacher can send 6 after the student's messages.
      for (var i = 0; i < 6; i++) {
        expect(state.sendMessage('cv1', 't1', 'teacher $i').blocked, isFalse);
      }
      expect(state.messagesRemainingInConversation('cv1'), 0);
      expect(state.sendMessage('cv1', 't1', 'seventh').blocked, isTrue);
      // Student can still reply while the teacher is locked...
      expect(state.sendMessage('cv1', 's1', 'reply').blocked, isFalse);
      // ...and that reply resets the teacher's allowance.
      expect(state.messagesRemainingInConversation('cv1'), 6);
      for (var i = 0; i < 6; i++) {
        expect(
            state.sendMessage('cv1', 't1', 'again $i').blocked, isFalse);
      }
      expect(state.sendMessage('cv1', 't1', 'seventh again').blocked,
          isTrue);
    });
    test('attachments and live location with real coordinates', () {
      teacherSetFee();
      state.recordStudentFeePayment(studentId: 's1', teacherId: 't1');
      expect(
          state
              .sendAttachment('cv1', 's1', ChatMessageKind.image, 'photo.jpg')
              .blocked,
          isFalse);
      expect(
          state
              .sendLiveLocation('cv1', 's1',
                  latitude: 31.5, longitude: 74.3, minutes: 60)
              .blocked,
          isFalse);
      final loc = state.messagesFor('cv1').last;
      expect(loc.latitude, 31.5);
      expect(loc.isLocationLive, isTrue);
    });
  });

  group('Attendance + absent invitation', () {
    test('invitation recorded with history', () {
      final inv = state.inviteAbsentStudent('cls1');
      expect(inv.outcome, 'sent');
      expect(state.invitationsForClass('cls1'), contains(inv));
    });
  });

  group('Browse filters', () {
    test('approved only + filters', () {
      expect(state.filterTeachers().map((t) => t.userId), ['t1']);
      expect(state.filterTeachers(language: 'Urdu').length, 1);
      expect(state.filterTeachers(gender: 'Female'), isEmpty);
      expect(state.filterTeachers(course: 'Mathematics').length, 1);
    });
  });

  group('Logo + permissions', () {
    test('white logo bytes decode non-empty', () {
      expect(hamnaLogoBytes.length, greaterThan(1000));
    });
    test('permissions service does not fake granted status', () async {
      final status = await PermissionsService.check();
      // In tests there is no platform channel: unknown/empty, not granted.
      expect(status.values.where((v) => v), isEmpty);
    });
  });

  group('Widgets', () {
    testWidgets('login shows Teacher/Student only, no demo accounts',
        (tester) async {
      await tester.pumpWidget(const MaterialApp(home: LoginScreen()));
      expect(find.text('Welcome Back'), findsOneWidget);
      expect(find.text('Login'), findsOneWidget);
      expect(find.textContaining('Demo'), findsNothing);
      expect(find.textContaining('CEO'), findsNothing);
    });
    testWidgets('student cards screen visible entry', (tester) async {
      state.login('student1@test.dev', 'student123');
      await tester.pumpWidget(
          const MaterialApp(home: StudentCardsScreen()));
      expect(find.textContaining('My Cards'), findsWidgets);
    });
    testWidgets('save card screen renders secure note', (tester) async {
      state.login('student1@test.dev', 'student123');
      await tester.pumpWidget(const MaterialApp(home: SaveCardScreen()));
      expect(find.textContaining('Stripe'), findsWidgets);
    });
    testWidgets('privacy policy renders', (tester) async {
      await tester.pumpWidget(
          const MaterialApp(home: PrivacyPolicyScreen()));
      expect(find.textContaining('Privacy'), findsWidgets);
    });
  });
}
