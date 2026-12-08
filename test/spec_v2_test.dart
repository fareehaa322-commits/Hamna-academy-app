// SPEC v2 tests for HAMNA Academy (no device needed).
// Covers: roles & HR/CEO logins, app plans, approval SLA, cutting,
// email OTP, assignment priority, saved cards / dual-save / no-PAN,
// number privacy, attendance, referrals, teacher-set fees, messaging
// quota, live location, chat attachments, payment-first ordering,
// switchable payment provider (Stripe / Play Billing), Save Card helpers,
// non-Quran courses, and the CEO/HR dashboard widgets.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/app_state.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/screens/dashboards/ceo_dashboard.dart';
import 'package:hamna_quran_academy/screens/dashboards/hr_dashboard.dart';
import 'package:hamna_quran_academy/screens/privacy_policy_screen.dart';
import 'package:hamna_quran_academy/screens/save_card_screen.dart';

final _state = AppState.instance;

/// No 13–19 digit run anywhere — i.e. no full card number (PAN) and no
/// middle digits. A lone 4-digit last4 is fine.
bool _hasPanLikeRun(String s) =>
    RegExp(r'\d[\d -]{12,18}\d').hasMatch(s);

AppUser _freshStudent(String id) {
  final user = AppUser(
    id: id,
    name: 'Test Student $id',
    email: '$id@test.example',
    password: 'test123',
    role: Role.student,
    country: 'Pakistan',
    timezone: 'Asia/Karachi',
    avatarColor: 0xFF0B1F3A,
  );
  _state.registerStudent(
    user,
    StudentProfile(
      userId: id,
      age: 10,
      level: 'Beginner',
      course: 'Noorani Qaida',
    ),
  );
  return user;
}

void main() {
  group('Roles', () {
    test('six roles exist with labels (admin is the Super Admin)', () {
      expect(Role.values.length, 6);
      expect(roleLabel(Role.hr), 'HR Manager');
      expect(roleLabel(Role.ceo), 'CEO');
      expect(roleLabel(Role.admin), 'Super Admin');
      expect(roleLabel(Role.teacher), 'Quran Teacher');
    });
    test('HR and CEO demo logins work', () {
      expect(_state.login('hr@hamnaacademy.com', 'hr123'), isTrue);
      expect(_state.currentUser?.role, Role.hr);
      _state.logout();
      expect(_state.login('ceo@hamnaacademy.com', 'ceo123'), isTrue);
      expect(_state.currentUser?.role, Role.ceo);
      _state.logout();
    });
  });

  group('App subscription plans', () {
    test('Basic \$10 / Standard \$20 / Unlimited \$30', () {
      expect(kAppPlans.length, 3);
      expect(appPlanByName('Basic')?.monthlyFee, 10);
      expect(appPlanByName('Standard')?.monthlyFee, 20);
      expect(appPlanByName('Unlimited')?.monthlyFee, 30);
      expect(appPlanByName('Premium'), isNull);
    });
  });

  group('Teacher approval SLA', () {
    test('decision due within 24h of submission', () {
      final now = DateTime.now();
      final app = TeacherApplication(
        userId: 't-new',
        idDocumentType: 'id_card',
        idFrontPhoto: 'id_front.jpg',
        idBackPhoto: 'id_back.jpg',
        profilePhoto: 'profile.jpg',
        cvFile: 'cv.pdf',
        introVideoFile: 'intro.mp4',
        mobileNumber: '+92 300 1112233',
        faceVerified: true,
        submittedAt: now.subtract(const Duration(hours: 6)),
      );
      expect(app.slaDueAt.difference(now).inHours, inInclusiveRange(17, 18));
      expect(app.isSlaOverdue(now), isFalse);
      expect(app.slaHoursLeft(now), inInclusiveRange(17, 18));
    });
    test('overdue after 24h without a decision', () {
      final now = DateTime.now();
      final app = TeacherApplication(
        userId: 't-late',
        idDocumentType: 'b_form',
        bFormPhoto: 'b_form.jpg',
        profilePhoto: 'profile.jpg',
        cvFile: 'cv.pdf',
        introVideoFile: 'intro.mp4',
        mobileNumber: '+92 300 1112233',
        submittedAt: now.subtract(const Duration(hours: 25)),
      );
      expect(app.isSlaOverdue(now), isTrue);
      expect(app.slaLabel(now), contains('Overdue'));
    });
    test('submit + approve flows through AppState', () {
      final user = AppUser(
        id: 't-spec',
        name: 'Spec Teacher',
        email: 'spec@test.example',
        password: 'test123',
        role: Role.teacher,
        country: 'Pakistan',
        timezone: 'Asia/Karachi',
        avatarColor: 0xFF0B1F3A,
      );
      _state.registerTeacher(
        user,
        TeacherProfile(
          userId: 't-spec',
          bio: 'Test teacher',
          qualifications: ['Hifz'],
          certificates: [],
          experienceYears: 3,
          courses: ['Noorani Qaida'],
          monthlyFee: 30,
          timings: ['Mon–Fri 4–6 PM'],
          referralCode: 'SPEC-0001',
        ),
      );
      _state.submitTeacherApplication(TeacherApplication(
        userId: 't-spec',
        idDocumentType: 'id_card',
        idFrontPhoto: 'id_front.jpg',
        idBackPhoto: 'id_back.jpg',
        profilePhoto: 'profile.jpg',
        cvFile: 'cv.pdf',
        introVideoFile: 'intro.mp4',
        mobileNumber: '+92 300 1112233',
        faceVerified: true,
        submittedAt: DateTime.now(),
      ));
      expect(_state.applicationFor('t-spec'), isNotNull);
      expect(_state.pendingApplications.any((a) => a.userId == 't-spec'),
          isTrue);
      _state.decideApplication('t-spec', true);
      expect(_state.teacherByUserId('t-spec').status,
          TeacherStatus.approved);
      expect(_state.teacherByUserId('t-spec').faceVerified, isTrue);
      expect(_state.applicationFor('t-spec')?.decidedAt, isNotNull);
    });
  });

  group('Payment cutting', () {
    test('defaults are bank 9% + academy 6% = 15% total', () {
      final c = CommissionSettings();
      expect(c.bankFeePct, 9);
      expect(c.academyFeePct, 6);
      expect(c.totalCutPct, 15);
      expect(c.bankCut(20), 1.8);
      expect(c.academyFee(20), 1.2);
      expect(c.totalCut(20), 3.0);
      expect(c.teacherNet(20), 17.0);
    });
    test('updateCuttingSettings validates and restores', () {
      expect(_state.updateCuttingSettings(10, 5), isTrue);
      expect(_state.commission.totalCutPct, 15);
      expect(_state.updateCuttingSettings(60, 50), isFalse);
      expect(_state.updateCuttingSettings(-1, 5), isFalse);
      expect(_state.updateCuttingSettings(9, 6), isTrue);
    });
  });

  group('Email OTP', () {
    test('code is 6 digits, correct code verifies, wrong fails', () {
      final code = _state.requestEmailOtp('otp1@test.example');
      expect(code.length, 6);
      expect(int.tryParse(code), isNotNull);
      expect(_state.verifyEmailOtp('otp1@test.example', '000000'), isFalse);
      expect(_state.verifyEmailOtp('otp1@test.example', code), isTrue);
      expect(_state.isEmailVerified('otp1@test.example'), isTrue);
    });
    test('expired code fails', () {
      final code = _state.requestEmailOtp('otp2@test.example',
          validFor: Duration.zero);
      expect(_state.verifyEmailOtp('otp2@test.example', code), isFalse);
    });
    test('5 wrong attempts lock the code', () {
      final code = _state.requestEmailOtp('otp3@test.example');
      for (var i = 0; i < 5; i++) {
        expect(_state.verifyEmailOtp('otp3@test.example', '000000'), isFalse);
      }
      expect(_state.verifyEmailOtp('otp3@test.example', code), isFalse);
    });
  });

  group('Assignment priority', () {
    test('active subscription > inactive > not approved', () {
      // Seed: t1 Standard active, t4 Basic inactive, t5 pending approval.
      expect(_state.assignmentPriority('t1'), 2);
      expect(_state.assignmentPriority('t4'), 1);
      expect(_state.assignmentPriority('t5'), 0);
      expect(_state.assignmentPriorityLabel('t1'),
          contains('active subscription'));
    });
  });

  group('Saved cards — dual-save and no-PAN rule', () {
    test('saveCard stores the full record; duplicate PaymentMethod skipped',
        () {
      final before = _state.savedCards.length;
      final card = SavedCard(
        id: 'card_spec1',
        ownerUserId: 's1',
        stripePaymentMethodId: 'pm_spec_test_1',
        brand: 'Visa',
        last4: '4242',
        expiryMonth: 8,
        expiryYear: 2028,
        cardholderName: 'Test User',
        country: 'US',
        funding: 'credit',
        fingerprint: 'fpr_spec1',
        billingEmail: 's1@test.example',
        wallet: 'apple_pay',
      );
      _state.saveCard(card);
      expect(_state.savedCards.length, before + 1);
      expect(_state.cardForPaymentMethod('pm_spec_test_1')?.last4, '4242');
      _state.saveCard(card); // duplicate PaymentMethod ID: ignored
      expect(_state.savedCards.length, before + 1);
    });
    test('no full PAN or middle digits in any stored or displayed string',
        () {
      for (final c in _state.savedCards) {
        expect(c.last4.length, 4);
        expect(_hasPanLikeRun(c.maskedNumber), isFalse);
        expect(_hasPanLikeRun(c.displayDetails), isFalse);
        expect(c.displayDetails, contains('••••'));
        expect(c.displayDetails, contains(c.last4));
      }
    });
    test('cards visible to admin and CEO only', () {
      final admin = _state.userById('admin1');
      final ceo = _state.users.firstWhere((u) => u.role == Role.ceo);
      final teacher = _state.userById('t1');
      final student = _state.userById('s1');
      expect(_state.cardsVisibleTo(admin), isTrue);
      expect(_state.cardsVisibleTo(ceo), isTrue);
      expect(_state.cardsVisibleTo(teacher), isFalse);
      expect(_state.cardsVisibleTo(student), isFalse);
    });
    test('Save Card helpers derive brand + last4, never the full number',
        () {
      expect(cardBrandFromNumber('4242424242424242'), 'Visa');
      expect(cardBrandFromNumber('5555555555555555'), 'Mastercard');
      expect(cardBrandFromNumber('378282246310005'), 'Amex');
      expect(last4FromNumber('4242 4242 4242 4242'), '4242');
      expect(last4FromNumber('378282246310005'), '0005');
    });
  });

  group('Number privacy', () {
    test('phone visible to self and staff only', () {
      final teacher = _state.userById('t1');
      final student = _state.userById('s1');
      final admin = _state.userById('admin1');
      final hr = _state.users.firstWhere((u) => u.role == Role.hr);
      final ceo = _state.users.firstWhere((u) => u.role == Role.ceo);
      expect(_state.phoneVisibleTo(teacher, student), isFalse);
      expect(_state.phoneVisibleTo(student, teacher), isFalse);
      expect(_state.phoneVisibleTo(admin, teacher), isTrue);
      expect(_state.phoneVisibleTo(hr, student), isTrue);
      expect(_state.phoneVisibleTo(ceo, student), isTrue);
      expect(_state.phoneVisibleTo(teacher, teacher), isTrue);
      expect(_state.visiblePhone(student, teacher), 'Hidden — admin only');
    });
    test('privacy filter blocks spaced/dashed numbers, allows dates', () {
      expect(checkPrivacy('call 0300 123 4567').blocked, isTrue);
      expect(checkPrivacy('call 0300-123-4567').blocked, isTrue);
      expect(checkPrivacy('call +92 300 1234567').blocked, isTrue);
      expect(checkPrivacy('see you on 12-14 March, page 42.').blocked,
          isFalse);
      expect(checkPrivacy('Assalamu Alaikum, revise pages 12-14.').blocked,
          isFalse);
    });
    test('privacy filter blocks numbers in file names', () {
      expect(checkPrivacy('notes_03001234567.pdf').blocked, isTrue);
      expect(checkPrivacy('homework_notes.pdf').blocked, isFalse);
    });
  });

  group('Attendance (hazri)', () {
    test('attended marks class completed and adds progress', () {
      final cls = _state.classes
          .firstWhere((c) => c.attendance == AttendanceStatus.pending);
      final student = _state.studentByUserId(cls.studentId);
      final lessonsBefore = student.lessonsCompleted;
      _state.recordAttendance(cls.id, AttendanceStatus.attended);
      expect(cls.status, ClassStatus.completed);
      expect(cls.attendance, AttendanceStatus.attended);
      expect(student.lessonsCompleted, lessonsBefore + 1);
    });
    test('not held marks class notHeld without progress', () {
      final cls = _state.classes.firstWhere(
          (c) => c.attendance == AttendanceStatus.pending);
      final student = _state.studentByUserId(cls.studentId);
      final lessonsBefore = student.lessonsCompleted;
      _state.recordAttendance(cls.id, AttendanceStatus.notHeld);
      expect(cls.status, ClassStatus.notHeld);
      expect(cls.attendance, AttendanceStatus.notHeld);
      expect(student.lessonsCompleted, lessonsBefore);
    });
  });

  group('Referrals', () {
    test('reward % defaults to 95 and is configurable', () {
      expect(_state.commission.referralRewardPct, 95);
      final old = _state.commission.referralRewardPct;
      _state.commission.referralRewardPct = 90;
      expect(_state.commission.referralRewardPct, 90);
      _state.commission.referralRewardPct = old;
    });
    test('referral codes are unique; collisions get a suffix', () {
      expect(_state.isReferralCodeUnique('HAMNA-BILAL'), isFalse);
      expect(_state.isReferralCodeUnique('BRAND-NEW-9999'), isTrue);
      expect(_state.uniqueReferralCode('HAMNA-BILAL'), 'HAMNA-BILAL-2');
    });
  });

  group('Teacher-set student fees', () {
    test('teacher sets fee, student sees it live', () {
      // Seed: s1's teacher is t2; s1 already has a teacher-set fee of $25.
      expect(_state.setStudentFee('t2', 's1', 25), isTrue);
      expect(_state.effectiveFeeFor('s1', 't2'), 25);
      expect(_state.setStudentFee('t2', 's1', 35), isTrue);
      expect(_state.effectiveFeeFor('s1', 't2'), 35);
    });
    test('invalid fee and wrong teacher are rejected', () {
      expect(_state.setStudentFee('t2', 's1', 0), isFalse);
      expect(_state.setStudentFee('t2', 's1', 20000), isFalse);
      expect(_state.setStudentFee('t1', 's1', 25), isFalse);
    });
    test('no teacher-set fee falls back to the standard fee', () {
      final t1Fee = _state.teacherByUserId('t1').monthlyFee;
      expect(_state.effectiveFeeFor('s2', 't1'), t1Fee);
    });
  });

  group('Free messaging quota', () {
    test('default quota is 3; 3 sends pass, the 4th locks', () {
      expect(_state.settings.freeMessageQuota, 3);
      final user = _freshStudent('sq1');
      expect(_state.messagesRemaining(user.id), 3);
      for (var i = 0; i < 3; i++) {
        final check =
            _state.sendMessage('cv1', user.id, 'Test message ${i + 1}');
        expect(check.blocked, isFalse);
      }
      expect(_state.messagesRemaining(user.id), 0);
      expect(_state.canMessage(user.id), isFalse);
      final blocked = _state.sendMessage('cv1', user.id, 'One more');
      expect(blocked.blocked, isTrue);
      expect(blocked.reason, contains('Free messaging limit'));
      expect(blocked.reason, contains('Subscribe'));
    });
    test('buying a plan unlocks unlimited messaging and records payment',
        () {
      final user = _freshStudent('sq2');
      final paymentsBefore = _state.payments.length;
      _state.buyMessagingPlan(user.id, 'Basic');
      expect(_state.hasMessagingAccess(user.id), isTrue);
      expect(_state.messagesRemaining(user.id), -1);
      expect(_state.payments.length, paymentsBefore + 1);
      final last = _state.payments.last;
      expect(last.amount, 10);
      expect(last.course, contains('Basic'));
    });
    test('quota is configurable by admin', () {
      expect(_state.updateFreeMessageQuota(5), isTrue);
      expect(_state.settings.freeMessageQuota, 5);
      expect(_state.updateFreeMessageQuota(-1), isFalse);
      expect(_state.updateFreeMessageQuota(101), isFalse);
      expect(_state.updateFreeMessageQuota(3), isTrue);
    });
    test('staff message without limits', () {
      expect(_state.hasMessagingAccess('admin1'), isTrue);
      expect(_state.messagesRemaining('admin1'), -1);
    });
  });

  group('Live location', () {
    test('shares a live location message with expiry', () {
      final user = _freshStudent('sq3');
      final before =
          _state.messagesFor('cv1').where((m) => m.senderId == user.id).length;
      final check = _state.sendLiveLocation('cv1', user.id, minutes: 60);
      expect(check.blocked, isFalse);
      final sent = _state.messagesFor('cv1').where((m) =>
          m.senderId == user.id && m.kind == ChatMessageKind.location);
      expect(sent.length, before + 1);
      final loc = sent.last;
      expect(loc.latitude, isNotNull);
      expect(loc.longitude, isNotNull);
      expect(loc.liveUntil, isNotNull);
      expect(loc.liveUntil!.isAfter(DateTime.now()), isTrue);
      expect(loc.isLocationLive, isTrue);
    });
  });

  group('Chat attachments', () {
    test('photo, file and voice messages send with kinds', () {
      final user = _freshStudent('sq4');
      expect(
          _state
              .sendAttachment('cv1', user.id, ChatMessageKind.image,
                  'photo_from_gallery.jpg',
                  caption: 'My homework photo')
              .blocked,
          isFalse);
      expect(
          _state
              .sendAttachment('cv1', user.id, ChatMessageKind.file,
                  'homework_notes.pdf')
              .blocked,
          isFalse);
      expect(
          _state
              .sendAttachment('cv1', user.id, ChatMessageKind.voice,
                  'voice_message.m4a',
                  durationSeconds: 12)
              .blocked,
          isFalse);
      final mine = _state.messagesFor('cv1').where((m) =>
          m.senderId == user.id &&
          m.kind != ChatMessageKind.text &&
          m.kind != ChatMessageKind.location);
      expect(mine.length, 3);
      expect(mine.map((m) => m.kind),
          containsAll([ChatMessageKind.image, ChatMessageKind.file, ChatMessageKind.voice]));
    });
    test('phone number in caption or file name is blocked', () {
      final user = _freshStudent('sq5');
      expect(
          _state
              .sendAttachment('cv1', user.id, ChatMessageKind.image,
                  'photo.jpg',
                  caption: 'call me 03001234567')
              .blocked,
          isTrue);
      expect(
          _state
              .sendAttachment('cv1', user.id, ChatMessageKind.file,
                  'notes_03001234567.pdf')
              .blocked,
          isTrue);
    });
  });

  group('Payment-first ordering', () {
    test('recordPayment writes to OUR database first, with card used', () {
      final before = _state.payments.length;
      final record = _state.recordPayment(
        studentId: 's1',
        teacherId: 't1',
        amount: 40,
        course: 'Tajweed',
        paymentMethodId: 'pm_1AbC2dEfGhIjKlMn',
      );
      expect(_state.payments.length, before + 1);
      expect(_state.payments.last.id, record.id);
      expect(record.status, PaymentStatus.succeeded);
      expect(record.amount, 40);
      expect(record.course, 'Tajweed');
      expect(record.paymentMethodId, 'pm_1AbC2dEfGhIjKlMn');
      expect(record.method, contains('4242'));
      expect(_hasPanLikeRun(record.method), isFalse);
    });
    test('dashboard history reads from OUR database, never Stripe', () {
      // The CEO/Admin dashboard renders state.payments directly; a payment
      // recorded here is visible immediately with no Stripe call.
      final record = _state.recordPayment(
        studentId: 's2',
        teacherId: 't2',
        amount: 30,
        course: 'Nazra',
      );
      expect(
          _state.payments.any((p) =>
              p.id == record.id &&
              p.studentId == 's2' &&
              p.teacherId == 't2' &&
              p.amount == 30),
          isTrue);
    });
  });

  group('Payment provider switch', () {
    test('default provider is Stripe on this (non-Play) build', () {
      expect(defaultPaymentProvider(), PaymentProvider.stripe);
      expect(_state.activePaymentProvider, PaymentProvider.stripe);
      expect(_state.activePaymentProvider.label, 'Stripe');
    });
    test('override switches to Google Play Billing and back', () {
      _state.settings.paymentProviderOverride = PaymentProvider.playBilling;
      expect(_state.activePaymentProvider, PaymentProvider.playBilling);
      expect(_state.activePaymentProvider.label, 'Google Play Billing');
      _state.settings.paymentProviderOverride = null;
      expect(_state.activePaymentProvider, PaymentProvider.stripe);
    });
  });

  group('Non-Quran courses', () {
    test('general subjects are offered alongside Quran courses', () {
      expect(kGeneralSubjects, contains('Mathematics'));
      expect(kAllCourses, containsAll(['Noorani Qaida', 'Mathematics', 'Science']));
      expect(courseCategory('Noorani Qaida'), CourseCategory.quran);
      expect(courseCategory('Mathematics'), CourseCategory.general);
      expect(courseCategoryLabel('Science'), 'General');
      expect(courseCategoryLabel('Quran with Tajweed'), 'Quran');
    });
  });

  group('SPEC v2 widgets', () {
    testWidgets('CEO dashboard shows saved cards, never a Stripe link',
        (tester) async {
      _state.login('ceo@hamnaacademy.com', 'ceo123');
      await tester.pumpWidget(
          const MaterialApp(home: Scaffold(body: CeoDashboard())));
      await tester.pumpAndSettle();
      expect(find.textContaining('Saved cards'), findsWidgets);
      expect(find.textContaining('4242'), findsWidgets);
      expect(find.textContaining('View full details in Stripe'),
          findsNothing);
      _state.logout();
    });
    testWidgets('HR dashboard renders', (tester) async {
      _state.login('hr@hamnaacademy.com', 'hr123');
      await tester.pumpWidget(
          const MaterialApp(home: Scaffold(body: HrDashboard())));
      await tester.pumpAndSettle();
      expect(find.textContaining('HR'), findsWidgets);
      _state.logout();
    });
    testWidgets('Save Card screen renders with secure-field note',
        (tester) async {
      await tester.pumpWidget(
          const MaterialApp(home: SaveCardScreen()));
      await tester.pumpAndSettle();
      expect(find.text('Save Card'), findsWidgets);
      expect(find.textContaining('Secured by Stripe'), findsOneWidget);
      expect(find.textContaining('never passes through our code'),
          findsOneWidget);
    });
    testWidgets('Privacy Policy screen renders', (tester) async {
      await tester.pumpWidget(
          const MaterialApp(home: PrivacyPolicyScreen()));
      await tester.pumpAndSettle();
      expect(find.text('Privacy Policy'), findsWidgets);
      expect(find.textContaining('never stored or displayed anywhere'),
          findsOneWidget);
    });
  });
}
