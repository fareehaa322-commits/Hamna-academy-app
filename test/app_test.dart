import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/app_state.dart';
import 'package:hamna_quran_academy/models.dart';

import 'fixture.dart';

void main() {
  group('Privacy filter', () {
    test('blocks phone numbers', () {
      expect(checkPrivacy('call 0300 1234567').blocked, isTrue);
    });
    test('blocks emails', () {
      expect(checkPrivacy('mail me at a@b.com').blocked, isTrue);
    });
    test('blocks links and WhatsApp moves', () {
      expect(checkPrivacy('see https://x.com').blocked, isTrue);
      expect(checkPrivacy('come on whatsapp').blocked, isTrue);
    });
    test('allows normal messages', () {
      expect(checkPrivacy('Assalamu alaikum, class at 5').blocked, isFalse);
    });
  });

  group('Commission engine', () {
    test('academy-provided: 20% academy / 80% teacher', () {
      final c = CommissionSettings();
      expect(c.academyPctFor(StudentSource.academy), 20);
    });
    test('teacher-provided: 5% academy / 95% teacher', () {
      final c = CommissionSettings();
      expect(c.academyPctFor(StudentSource.teacherReferral), 5);
      expect(c.referralRewardPct, 95);
    });
    test('rates are configurable', () {
      final c = CommissionSettings()..academyProvidedAcademyPct = 25;
      expect(c.academyPctFor(StudentSource.academy), 25);
    });
  });

  group('Production start (no seed/demo data)', () {
    test('app state starts empty before any registration', () {
      final state = AppState.instance..resetForTest();
      expect(state.users, isEmpty);
      expect(state.teachers, isEmpty);
      expect(state.students, isEmpty);
      expect(state.payments, isEmpty);
    });

    test('only Teacher and Student roles exist', () {
      expect(Role.values.length, 2);
      expect(Role.values, containsAll([Role.teacher, Role.student]));
    });

    test('registered teacher/student login works, wrong password fails', () {
      final state = buildFixture();
      expect(state.login('teacher1@test.dev', 'teacher123'), isTrue);
      state.logout();
      expect(state.login('student1@test.dev', 'student123'), isTrue);
      state.logout();
      expect(state.login('student1@test.dev', 'wrong'), isFalse);
      expect(state.login('nobody@test.dev', 'student123'), isFalse);
    });

    test('passwords are stored hashed, never plaintext', () {
      final state = buildFixture();
      for (final u in state.users) {
        expect(u.password, startsWith('sha256:'));
        expect(u.password, isNot(contains('teacher123')));
        expect(u.password, isNot(contains('student123')));
      }
    });

    test('every fixture teacher has a unique referral code', () {
      final state = buildFixture();
      final codes = state.teachers.map((t) => t.referralCode).toSet();
      expect(codes.length, state.teachers.length);
    });
  });
}
