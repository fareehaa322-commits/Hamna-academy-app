// Live-backend mapping/sync logic: pure conversions + offline queue
// behaviour. No network and no real users are created by these tests.
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/data/backend_sync.dart';
import 'package:hamna_quran_academy/data/serialization.dart';
import 'package:hamna_quran_academy/models.dart';

import 'fixture.dart';

const _uuid = '11111111-2222-3333-4444-555555555555';
const _uuid2 = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

void main() {
  group('phone split for profile_contacts', () {
    test('known country codes, spaced and compact', () {
      expect(splitContactNumber('+92 3001234567'), (
        code: '+92',
        number: '3001234567',
      ));
      expect(splitContactNumber('+923001234567'), (
        code: '+92',
        number: '3001234567',
      ));
      expect(splitContactNumber('+44 7700123456'), (
        code: '+44',
        number: '7700123456',
      ));
      expect(splitContactNumber('+1 5551234567'), (
        code: '+1',
        number: '5551234567',
      ));
      expect(splitContactNumber('+971 501234567'), (
        code: '+971',
        number: '501234567',
      ));
    });
    test('invalid numbers rejected', () {
      expect(splitContactNumber('03001234567'), isNull);
      expect(splitContactNumber('+92 123'), isNull);
      expect(splitContactNumber(null), isNull);
      expect(splitContactNumber(''), isNull);
    });
    test('contact row carries split code/number only', () {
      final row = contactRow(_uuid, '+92 3001234567')!;
      expect(row['phone_country_code'], '+92');
      expect(row['phone_number'], '3001234567');
      expect(row.containsKey('phone_e164'), isFalse);
    });
  });

  group('role / account gates', () {
    test('only teacher/student map; management rejected', () {
      expect(roleFromBackend('teacher'), Role.teacher);
      expect(roleFromBackend('student'), Role.student);
      for (final r in ['ceo', 'admin', 'hr', 'super_admin', 'support_agent']) {
        expect(roleFromBackend(r), isNull, reason: r);
      }
    });
    test('suspended/disabled block login', () {
      expect(accountStatusBlocksLogin('suspended'), isTrue);
      expect(accountStatusBlocksLogin('disabled'), isTrue);
      expect(accountStatusBlocksLogin('active'), isFalse);
      expect(accountStatusBlocksLogin('pending_verification'), isFalse);
    });
  });

  group('signup response parsing (honest states)', () {
    test('session returned -> synced', () {
      final o = parseSignUpResponse({
        'access_token': 'tok',
        'user': {
          'id': _uuid,
          'identities': [
            {'id': 'x'},
          ],
        },
      });
      expect(o.hasSession, isTrue);
      expect(o.userId, _uuid);
      expect(o.emailConfirmationPending, isFalse);
    });
    test('bare user, no session -> email confirmation pending', () {
      final o = parseSignUpResponse({
        'id': _uuid,
        'aud': 'authenticated',
        'identities': [
          {'id': 'x'},
        ],
      });
      expect(o.hasSession, isFalse);
      expect(o.emailConfirmationPending, isTrue);
      expect(o.alreadyRegistered, isFalse);
    });
    test('empty identities -> already registered, not fresh success', () {
      final o = parseSignUpResponse({'id': _uuid, 'identities': []});
      expect(o.alreadyRegistered, isTrue);
      expect(o.emailConfirmationPending, isFalse);
    });
    test('error classification', () {
      expect(
        classifyBackendError(Exception('Invalid login credentials')),
        BackendErrorKind.invalidCredentials,
      );
      expect(
        classifyBackendError(Exception('Email not confirmed')),
        BackendErrorKind.emailNotConfirmed,
      );
      expect(
        classifyBackendError(Exception('SocketException: failed')),
        BackendErrorKind.network,
      );
    });
  });

  group('row builders', () {
    test('teacher profile row: fee cents, languages, skills', () {
      final u = AppUser(
        id: 't',
        name: 'T',
        email: 't@test.dev',
        password: 'x',
        role: Role.teacher,
        country: 'Pakistan',
        timezone: 'Asia/Karachi',
        avatarColor: 0,
        gender: 'Female',
      );
      final t = TeacherProfile(
        userId: 't',
        bio: 'bio',
        qualifications: ['Hafiz'],
        certificates: [],
        experienceYears: 8,
        courses: ['Tajweed'],
        monthlyFee: 40,
        timings: [],
        referralCode: 'R',
        languages: ['English', 'Urdu'],
        skills: ['Tajweed'],
      );
      final row = teacherProfileDetailsRow(t, u);
      expect(row['display_fee_cents'], 4000);
      expect(row['teaching_languages'], ['English', 'Urdu']);
      expect(row['experience_years'], 8);
      expect(profileDetailsRow(u)['gender'], 'female');
    });
    test('student row: budget cents, gender preference, course id', () {
      final u = AppUser(
        id: 's',
        name: 'S',
        email: 's@test.dev',
        password: 'x',
        role: Role.student,
        country: 'UK',
        timezone: 'Europe/London',
        avatarColor: 0,
      );
      final s = StudentProfile(
        userId: 's',
        age: 10,
        level: 'Beginner',
        course: 'Quran Reading',
        teacherGenderPreference: 'Female',
        monthlyBudget: 40,
      );
      final row = studentProfileDetailsRow(s, u, _uuid);
      expect(row['monthly_budget_cents'], 4000);
      expect(row['preferred_teacher_gender'], 'female');
      expect(row['preferred_course_id'], _uuid);
      // 'Any' has no backend enum value and is omitted, not faked.
      s.teacherGenderPreference = 'Any';
      expect(
        studentProfileDetailsRow(
          s,
          u,
          null,
        ).containsKey('preferred_teacher_gender'),
        isFalse,
      );
    });
    test('course name aliases both ways', () {
      expect(appCourseName('Nazra Quran'), 'Quran Reading');
      expect(appCourseName('Tajweed'), 'Quran with Tajweed');
      expect(backendCourseName('Quran Reading'), 'Nazra Quran');
      expect(backendCourseName('Noorani Qaida'), 'Noorani Qaida');
    });
    test('complaint priority medium -> normal; withdrawal requested', () {
      final c = Complaint(
        id: 'c',
        fromUserId: 's',
        category: 'Teacher',
        subject: 'x',
        description: 'y',
        date: DateTime(2026),
      );
      expect(
        complaintRow(reporterBackendId: _uuid, c: c)['priority'],
        'normal',
      );
      final w = withdrawalRow(
        teacherBackendId: _uuid,
        bankAccountBackendId: _uuid2,
        amount: 25.5,
      );
      expect(w['amount_cents'], 2550);
      expect(w['status'], 'requested');
    });
  });

  group('row -> model mapping', () {
    test('public teacher row has no email/phone, approved, fee dollars', () {
      final r = {
        'user_id': _uuid,
        'full_name': 'Teacher A',
        'gender': 'female',
        'country': 'Pakistan',
        'timezone': 'Asia/Karachi',
        'bio': 'bio',
        'qualifications': 'Hafiz\nAlim',
        'skills': ['Tajweed'],
        'teaching_languages': ['English'],
        'experience_years': 8,
        'display_fee_cents': 4000,
        'avg_rating': 4.5,
        'review_count': 3,
      };
      final u = userFromTeacherPublicRow(r);
      expect(u.email, '');
      expect(u.phoneNumber, isNull);
      expect(u.backendId, _uuid);
      final t = teacherProfileFromPublicRow(r, ['Quran with Tajweed']);
      expect(t.status, TeacherStatus.approved);
      expect(t.monthlyFee, 40);
      expect(t.qualifications, ['Hafiz', 'Alim']);
      expect(t.rating, 4.5);
    });
    test('profile row -> cross-device local user with backend id', () {
      final u = userFromProfileRow({
        'id': _uuid,
        'role': 'student',
        'full_name': 'Stu',
        'email': 's@test.dev',
        'country': 'UK',
        'timezone': 'Europe/London',
        'account_status': 'active',
        'email_verified_at': '2026-12-08T00:00:00Z',
      });
      expect(u.id, _uuid);
      expect(u.backendId, _uuid);
      expect(u.emailVerified, isTrue);
      expect(u.suspended, isFalse);
    });
    test('trial/class/notification/complaint statuses', () {
      String resolve(String id) => 'local-$id';
      final trial = trialFromRow(
        {
          'id': _uuid,
          'student_id': _uuid2,
          'teacher_id': _uuid,
          'course_id': 'c1',
          'scheduled_at': '2026-12-10T10:00:00Z',
          'status': 'requested',
        },
        resolve,
        {'c1': 'Noorani Qaida'},
      );
      expect(trial.status, BookingStatus.pending);
      expect(trial.backendId, _uuid);
      expect(trial.course, 'Noorani Qaida');
      expect(classStatusFromBackend('not_held'), ClassStatus.notHeld);
      expect(attendanceFromBackend('present'), AttendanceStatus.attended);
      expect(attendanceToBackend(AttendanceStatus.attended), 'present');
      expect(
        complaintStatusFromBackend('in_progress'),
        ComplaintStatus.inProgress,
      );
      expect(
        supportStatusFromBackend('active'),
        SupportSessionStatus.connected,
      );
      expect(paymentStatusFromBackend('processing'), PaymentStatus.pending);
      expect(
        withdrawalStatusFromBackend('requested'),
        WithdrawalStatus.processing,
      );
      expect(verificationFromBackend('approved'), VerificationStatus.verified);
      expect(teacherStatusFromBackend('under_review'), TeacherStatus.pending);
    });
    test('payment cents + ledger shares; bank masked only', () {
      final p = paymentFromRow(
        {
          'id': _uuid,
          'payer_id': _uuid2,
          'teacher_id': _uuid,
          'amount_cents': 4000,
          'status': 'succeeded',
          'provider': 'stripe',
          'description': 'Standard',
          'receipt_number': 'R1',
          'created_at': '2026-12-08T00:00:00Z',
        },
        (id) => id,
        teacherShare: 34,
        academyCommission: 6,
      );
      expect(p.amount, 40);
      expect(p.teacherShare, 34);
      final b = bankAccountFromRow({
        'id': _uuid,
        'bank_name': 'Bank',
        'account_holder_name': 'T',
        'bank_country': 'Pakistan',
        'account_last4': '4321',
        'account_masked': 'PK36 **** **** **** 4321',
        'verification_status': 'approved',
      }, 't1');
      expect(b.verificationStatus, VerificationStatus.verified);
      expect(b.maskedAccountNumber.contains('4321'), isTrue);
      expect(b.backendId, _uuid);
    });
    test('teacher subscription plan 10-20-30 USD mapping', () {
      final s = subscriptionFromRow(
        {
          'id': _uuid,
          'status': 'active',
          'starts_at': '2026-12-01T00:00:00Z',
          'expires_at': '2999-01-01T00:00:00Z',
        },
        {'name': 'Standard', 'amount_cents': 2000},
        't1',
      );
      expect(s.planName, 'Standard');
      expect(s.monthlyFee, 20);
      expect(s.active, isTrue);
    });
    test('chat message kinds incl live location', () {
      final m = messageFromRow(
        {
          'id': _uuid,
          'sender_id': _uuid2,
          'message_type': 'live_location',
          'body': 'Live location',
          'location_lat': 1.5,
          'location_lng': 2.5,
          'created_at': '2026-12-08T00:00:00Z',
        },
        (id) => id,
        'conv1',
      );
      expect(m.kind, ChatMessageKind.location);
      expect(m.latitude, 1.5);
      expect(messageKindToBackend(ChatMessageKind.location), 'live_location');
    });
  });

  group('dedupe merge', () {
    test('backend row replaces local copy, local-only kept, new appended', () {
      final local = [
        TrialBooking(
          id: 'local1',
          studentId: 's',
          teacherId: 't',
          course: 'X',
          dateTime: DateTime(2026),
          backendId: _uuid,
        ),
        TrialBooking(
          id: 'local2',
          studentId: 's',
          teacherId: 't',
          course: 'Y',
          dateTime: DateTime(2026),
        ),
      ];
      final incoming = [
        TrialBooking(
          id: _uuid,
          studentId: 's',
          teacherId: 't',
          course: 'X',
          dateTime: DateTime(2026),
          status: BookingStatus.confirmed,
          backendId: _uuid,
        ),
        TrialBooking(
          id: _uuid2,
          studentId: 's',
          teacherId: 't',
          course: 'Z',
          dateTime: DateTime(2026),
          backendId: _uuid2,
        ),
      ];
      final added = mergeSynced(
        local,
        incoming,
        (t) => t.backendId,
        (t) => t.id,
      );
      expect(added, 1);
      expect(local.length, 3);
      expect(local.first.status, BookingStatus.confirmed);
      expect(local.any((t) => t.id == 'local2'), isTrue);
    });
  });

  group('serialization of backend fields', () {
    test('user backend id + pending flags round-trip', () {
      final u = AppUser(
        id: 'u1',
        name: 'U',
        email: 'u@test.dev',
        password: 'h',
        role: Role.student,
        country: 'UK',
        timezone: 'Europe/London',
        avatarColor: 0,
        backendId: _uuid,
        backendSyncPending: true,
        emailConfirmationPending: true,
      );
      final back = userFromJson(userToJson(u).cast<String, dynamic>());
      expect(back.backendId, _uuid);
      expect(back.backendSyncPending, isTrue);
      expect(back.emailConfirmationPending, isTrue);
    });
  });

  group('offline write-through queue (no session = no fake success)', () {
    test('trial/complaint/support/review queue instead of claiming sync', () {
      final state = buildFixture();
      state.login('student1@test.dev', 'student123');
      final trial = TrialBooking(
        id: 'tr1',
        studentId: 's1',
        teacherId: 't1',
        course: 'Noorani Qaida',
        dateTime: DateTime.now(),
      );
      expect(state.bookTrial(trial), isTrue);
      expect(trial.backendId, isNull);
      expect(state.pendingBackendWrites, contains('trial:tr1'));

      final c = state.submitComplaint(
        fromUserId: 's1',
        category: 'Other',
        subject: 's',
        description: 'd',
      );
      expect(c.backendId, isNull);
      expect(state.pendingBackendWrites, contains('complaint:${c.id}'));

      final s = state.requestLiveSupport('s1');
      expect(state.pendingBackendWrites, contains('support:${s.id}'));
      state.sendSupportMessage(s.id, 'help');
      expect(
        state.pendingBackendWrites.any((k) => k.startsWith('supportMessage:')),
        isTrue,
      );

      expect(
        state.addTeacherReview(
          studentId: 's1',
          teacherId: 't1',
          stars: 5,
          text: 'Great',
        ),
        isTrue,
      );
      expect(
        state.pendingBackendWrites.any((k) => k.startsWith('review:')),
        isTrue,
      );
      expect(state.hasBackendSession, isFalse);
    });
    test(
      'refresh without backend session keeps local data, sets error',
      () async {
        final state = buildFixture();
        state.login('student1@test.dev', 'student123');
        final before = state.teachers.length;
        expect(await state.refreshFromBackend(), isFalse);
        expect(state.teachers.length, before);
        expect(state.lastSyncError, isNotNull);
      },
    );
  });
}
