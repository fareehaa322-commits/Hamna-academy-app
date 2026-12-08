// Unit tests for HAMNA Academy demo logic (no device needed).
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/app_state.dart';
import 'package:hamna_quran_academy/models.dart';

void main() {
  group('Privacy filter', () {
    test('blocks phone numbers', () {
      expect(checkPrivacy('Call me on +92 300 1234567').blocked, isTrue);
      expect(checkPrivacy('my number is 03001234567').blocked, isTrue);
    });
    test('blocks emails', () {
      expect(checkPrivacy('email me at a@b.com').blocked, isTrue);
    });
    test('blocks links and WhatsApp moves', () {
      expect(checkPrivacy('see https://example.com').blocked, isTrue);
      expect(checkPrivacy('message me on WhatsApp').blocked, isTrue);
    });
    test('allows normal messages', () {
      expect(checkPrivacy('Assalamu Alaikum, please revise pages 12-14.').blocked, isFalse);
    });
  });

  group('Commission engine', () {
    final state = AppState.instance;
    test('academy-provided: 20% academy / 80% teacher', () {
      expect(state.academyCut(40, StudentSource.academy), 8);
      expect(state.teacherCut(40, StudentSource.academy), 32);
    });
    test('teacher-provided: 5% academy / 95% teacher', () {
      expect(state.academyCut(40, StudentSource.teacherReferral), 2);
      expect(state.teacherCut(40, StudentSource.teacherReferral), 38);
    });
    test('admin can change rates', () {
      final old = state.commission.academyProvidedAcademyPct;
      state.commission.academyProvidedAcademyPct = 25;
      expect(state.academyCut(40, StudentSource.academy), 10);
      state.commission.academyProvidedAcademyPct = old;
    });
  });

  group('Seed data', () {
    final state = AppState.instance;
    test('has 5 teachers, 10 students, 3 parents, 1 admin', () {
      expect(state.teachers.length, 5);
      expect(state.students.length, 10);
      expect(state.users.where((u) => u.role == Role.parent).length, 3);
      expect(state.users.where((u) => u.role == Role.admin).length, 1);
    });
    test('4 teachers approved, 1 pending', () {
      expect(state.teachers.where((t) => t.status == TeacherStatus.approved).length, 4);
      expect(state.teachers.where((t) => t.status == TeacherStatus.pending).length, 1);
    });
    test('demo login works for every role', () {
      expect(state.login('admin@hamnaacademy.com', 'admin123'), isTrue);
      state.logout();
      expect(state.login('bilal@hamnaacademy.com', 'teacher123'), isTrue);
      state.logout();
      expect(state.login('ayaan@example.com', 'student123'), isTrue);
      state.logout();
      expect(state.login('ahmed.raza@example.com', 'parent123'), isTrue);
      state.logout();
      expect(state.login('admin@hamnaacademy.com', 'wrong'), isFalse);
    });
    test('every teacher has a unique referral code', () {
      final codes = state.teachers.map((t) => t.referralCode).toSet();
      expect(codes.length, state.teachers.length);
    });
    test('zoom links are generated for classes', () {
      expect(state.classes.every((c) => c.zoomLink.startsWith('https://zoom.us/j/')), isTrue);
    });
  });
}
