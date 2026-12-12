// Teacher referral code (2026-12-12): every teacher has one, clearly
// visible with Copy/Share, name-based and short for NEW codes, and a
// code already assigned (however old/long) still resolves unchanged.
// No percent/dollar/bonus figure anywhere in the referral card.
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:hamna_quran_academy/localization.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/teacher_referral_code.dart';
import 'package:hamna_quran_academy/widgets/home_banners.dart';
import 'package:hamna_quran_academy/widgets/teacher_referral_card.dart';
import 'fixture.dart';

void main() {
  group('new teacher code format', () {
    test('name-based, not a big/long random code', () {
      expect(teacherReferralNameBase('Hafiz Muhammad Bilal'), 'BILAL');
      expect(teacherReferralNameBase('Fareeha Ashraf'), 'FAREEH');
      expect(teacherReferralNameBase('Qari Umar Farooq'), 'UMAR');
      expect(teacherReferralNameBase('Ali Khan'), 'ALIK');
      expect(teacherReferralNameBase('Muhammad'), 'MUHAMM');
      expect(teacherReferralNameBase('Abdurrahman Siddiqui'), 'ABDURR');
      // Arabic-script-only name: academy fallback, never phone/email.
      expect(teacherReferralNameBase('بلال'), 'HAMNA');
      expect(teacherReferralNameBase(''), 'HAMNA');
    });

    test('4-6 chars, uppercase simple, name only', () {
      for (final name in [
        'Hafiz Muhammad Bilal',
        'Ali',
        'Ana',
        'Bo',
        'Fareeha Ashraf',
        'Abdurrahman Siddiqui',
        "Maryam bint-e-Abdullah",
        'بلال',
      ]) {
        final code = nameBasedTeacherReferralCode(name, isTaken: (_) => false);
        expect(code.length, inInclusiveRange(4, 6), reason: name);
        expect(RegExp(r'^[A-Z]+[0-9]*$').hasMatch(code), isTrue, reason: code);
        // Backend referral_codes check constraint.
        expect(RegExp(r'^[A-Z0-9-]{4,32}$').hasMatch(code), isTrue);
      }
    });

    test('collision: name, then name+2, +3, still within 6', () {
      final taken = {'BILAL'};
      expect(
        nameBasedTeacherReferralCode('Bilal Ahmed', isTaken: taken.contains),
        'BILAL2',
      );
      taken.add('BILAL2');
      expect(
        nameBasedTeacherReferralCode('Bilal Khan', isTaken: taken.contains),
        'BILAL3',
      );
      // 6-letter name: trimmed only enough for the number.
      expect(
        nameBasedTeacherReferralCode(
          'Abdurrahman',
          isTaken: (c) => c == 'ABDURR',
        ),
        'ABDUR2',
      );
      // Many same names still get distinct short codes.
      final all = <String>{};
      for (var i = 0; i < 30; i++) {
        all.add(nameBasedTeacherReferralCode('Bilal', isTaken: all.contains));
      }
      expect(all.length, 30);
      expect(all.every((c) => c.length <= 6), isTrue);
    });
  });

  group('existing codes are not broken', () {
    test('old long code still resolves to its teacher', () async {
      final state = buildFixture();
      state.teacherByUserId('t1').referralCode = 'HAMNA-TEACHER-123456';
      expect(state.teacherByReferralCode('hamna-teacher-123456')?.userId, 't1');
      final ref = await state.resolveReferralCode('HAMNA-TEACHER-123456');
      expect(ref?.role, Role.teacher);
      expect(ref?.localUserId, 't1');
      // Earlier 2-letters + 4-digits code too.
      state.teacherByUserId('t2').referralCode = 'HA4821';
      expect((await state.resolveReferralCode('ha4821'))?.localUserId, 't2');
    });

    test('registration keeps an assigned code, fills a missing one', () {
      final state = buildFixture();
      TeacherProfile profile(String id, String code) => TeacherProfile(
        userId: id,
        bio: '',
        qualifications: const [],
        certificates: const [],
        experienceYears: 1,
        courses: const [],
        monthlyFee: 0,
        timings: const [],
        referralCode: code,
        languages: const [],
      );
      AppUser user(String id, String name) => AppUser(
        id: id,
        name: name,
        email: '$id@test.dev',
        password: 'x',
        role: Role.teacher,
        country: 'Pakistan',
        timezone: 'Asia/Karachi',
        avatarColor: 0xFF0B1F3A,
      );
      state.registerTeacher(
        user('t3', 'Bilal Ahmed'),
        profile('t3', 'HAMNA-TEACHER-123456'),
      );
      expect(state.teacherByUserId('t3').referralCode, 'HAMNA-TEACHER-123456');
      state.registerTeacher(
        user('t4', 'Hafiz Muhammad Bilal'),
        profile('t4', ''),
      );
      expect(state.teacherByUserId('t4').referralCode, 'BILAL');
      // Same name again, and a code a student holds is avoided too.
      state.registerTeacher(user('t5', 'Bilal Khan'), profile('t5', ''));
      expect(state.teacherByUserId('t5').referralCode, 'BILAL2');
      final studentCode = state.students.first.referralCode;
      expect(state.isReferralCodeUnique(studentCode), isFalse);
    });
  });

  group('visibility', () {
    testWidgets('card shows the code with Copy and Share, no money figure', (
      tester,
    ) async {
      appLanguage.value = 'English';
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(body: TeacherReferralCard(code: 'BILAL')),
        ),
      );
      expect(find.text('My referral code'), findsOneWidget);
      expect(find.text('BILAL'), findsOneWidget);
      expect(find.text('Copy'), findsOneWidget);
      expect(find.text('Share'), findsOneWidget);
      final shown = tester
          .widgetList<Text>(find.byType(Text))
          .map((t) => t.data ?? '')
          .join(' ');
      expect(shown.contains('%'), isFalse);
      expect(shown.contains(r'$'), isFalse);
      expect(shown.toLowerCase().contains('bonus'), isFalse);
    });

    testWidgets('card in all 4 languages, code itself unchanged', (
      tester,
    ) async {
      const titles = {
        'English': 'My referral code',
        'Arabic': 'رمز الإحالة الخاص بي',
        'Chinese': '我的推荐码',
        'Malay': 'Kod rujukan saya',
      };
      const copies = {
        'English': 'Copy',
        'Arabic': 'نسخ',
        'Chinese': '复制',
        'Malay': 'Salin',
      };
      for (final lang in kAppLanguages) {
        appLanguage.value = lang;
        await tester.pumpWidget(
          MaterialApp(
            // Keyed by language: the card is const, so an unkeyed pump
            // would keep the previous language's build.
            home: Scaffold(
              body: TeacherReferralCard(key: ValueKey(lang), code: 'BILAL'),
            ),
          ),
        );
        expect(find.text(titles[lang]!), findsOneWidget, reason: lang);
        expect(find.text(copies[lang]!), findsOneWidget, reason: lang);
        expect(find.text('BILAL'), findsOneWidget, reason: lang);
      }
      appLanguage.value = 'English';
    });

    testWidgets('teacher banner still carries the same code', (tester) async {
      appLanguage.value = 'English';
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: HomeBanners(role: Role.teacher, referralCode: 'BILAL'),
          ),
        ),
      );
      expect(find.text('BILAL'), findsOneWidget);
      await tester.pumpWidget(const SizedBox()); // cancel rotate timer
    });

    test('dashboard near the top and My Profile both use the card', () {
      final dashboard = File(
        'lib/screens/dashboards/teacher_dashboard.dart',
      ).readAsStringSync();
      final profile = File(
        'lib/screens/profile_screen.dart',
      ).readAsStringSync();
      expect(
        dashboard,
        contains('TeacherReferralCard(code: profile.referralCode)'),
      );
      expect(
        profile,
        contains('TeacherReferralCard(code: teacher.referralCode)'),
      );
      // Above the earnings stats, not buried at the bottom.
      expect(
        dashboard.indexOf('TeacherReferralCard('),
        lessThan(dashboard.indexOf('Total earnings')),
      );
      // No unconfirmed referral percent left on the dashboard.
      expect(dashboard.contains('referralRewardPct'), isFalse);
    });
  });

  test('app asks the backend to ensure its own teacher code', () {
    final state = File('lib/app_state.dart').readAsStringSync();
    expect(state, contains("rpc('ensure_my_teacher_referral_code'"));
    // An assigned backend code wins unchanged; it is never regenerated.
    expect(state, contains('The backend code wins, unchanged'));
  });

  // The backend migrations live beside the app in the academy workspace,
  // not in the app repository that CI checks out on its own. Assert the
  // SQL invariants whenever the migration is there; in an isolated app
  // checkout this is an honest skip, not a pass and not a missing file.
  final migration = File(
    '../supabase/migrations/20261212006500_teacher_referral_codes.sql',
  );
  test(
    'migration backfills and ensures, rewrites no existing code',
    () {
      final sql = migration.readAsStringSync();
      expect(sql, contains('ensure_my_teacher_referral_code'));
      expect(sql, contains('teacher_profiles_referral_code'));
      expect(sql, contains('student_referral_codes')); // cross-table unique
      expect(sql, contains('pg_advisory_xact_lock'));
      // No statement updates/deletes assigned codes or attributions, and
      // no commission/reward setting is touched.
      expect(RegExp(r'update public\.referral_codes').hasMatch(sql), isFalse);
      expect(sql.contains('delete from public.referral'), isFalse);
      expect(sql.contains('referral_reward_percent'), isFalse);
      expect(sql.contains('app_settings'), isFalse);
    },
    skip: migration.existsSync()
        ? false
        : 'backend migration is not part of the app repository',
  );
}
