// Rotating banners (4 languages, no money promise), deterministic daily
// profile rotation, country search over real listings, student referral.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:hamna_quran_academy/daily_rotation.dart';
import 'package:hamna_quran_academy/localization.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/widgets/home_banners.dart';
import 'fixture.dart';

void main() {
  test('5 banners per role in exactly the 4 app languages', () {
    for (final lang in kAppLanguages) {
      for (final role in Role.values) {
        final banners = bannersFor(role, lang);
        expect(banners.length, 5, reason: '$role $lang');
        expect(
          banners.every((b) => b.title.isNotEmpty && b.body.isNotEmpty),
          isTrue,
        );
        expect(banners.where((b) => b.showsReferralCode).length, 1);
      }
    }
    // Separate sets, and an unknown language falls back to English
    // (no fifth language is introduced).
    expect(
      bannersFor(Role.teacher, 'English').first.title,
      isNot(bannersFor(Role.student, 'English').first.title),
    );
    expect(
      bannersFor(Role.student, 'Urdu').first.title,
      bannersFor(Role.student, 'English').first.title,
    );
    for (final lang in ['Arabic', 'Chinese', 'Malay']) {
      expect(
        bannersFor(Role.teacher, lang).first.title,
        isNot(bannersFor(Role.teacher, 'English').first.title),
      );
    }
  });

  test('banners promise no percent and no bonus amount', () {
    for (final lang in kAppLanguages) {
      for (final role in Role.values) {
        for (final b in bannersFor(role, lang)) {
          final text = '${b.title} ${b.body}';
          expect(text.contains('%'), isFalse, reason: text);
          expect(text.contains(r'$'), isFalse, reason: text);
          expect(
            RegExp(r'\b(80|90|95)\b').hasMatch(text),
            isFalse,
            reason: text,
          );
        }
      }
    }
  });

  testWidgets('banner carousel swipes, shows dots and own code', (
    tester,
  ) async {
    appLanguage.value = 'English';
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: HomeBanners(role: Role.teacher, referralCode: 'AB1234'),
        ),
      ),
    );
    expect(find.text('Your referral code'), findsOneWidget);
    expect(find.text('AB1234'), findsOneWidget);
    await tester.fling(find.byType(PageView), const Offset(-400, 0), 800);
    await tester.pumpAndSettle();
    expect(find.text('How earning works'), findsOneWidget);
    // Auto-rotate after the interval.
    await tester.pump(const Duration(seconds: 5));
    await tester.pumpAndSettle();
    expect(find.text('How earning works'), findsNothing);
    await tester.pumpWidget(const SizedBox()); // cancel timer
  });

  test('daily rotation: same day stable, next day different, same items', () {
    final ids = [for (var i = 0; i < 12; i++) 'student-$i'];
    final day1 = dailyRotated(ids, (e) => e, date: DateTime(2026, 12, 12, 9));
    final day1Late = dailyRotated(
      ids,
      (e) => e,
      date: DateTime(2026, 12, 12, 23),
    );
    final day2 = dailyRotated(ids, (e) => e, date: DateTime(2026, 12, 13));
    expect(day1, day1Late);
    expect(day1, isNot(day2));
    expect(day1.toSet(), ids.toSet());
    expect(day2.toSet(), ids.toSet());
    expect(dailyRotated(<String>[], (e) => e), isEmpty);
  });

  test('country search keeps a country with no real student empty', () {
    final listings = [
      NewStudentListing(
        studentBackendId: 'a',
        name: 'A',
        country: 'United Kingdom',
      ),
      NewStudentListing(studentBackendId: 'b', name: 'B', country: 'Canada'),
    ];
    List<NewStudentListing> search(String q) => listings
        .where((n) => n.country.toLowerCase().contains(q.toLowerCase()))
        .toList();
    expect(search('kingdom').single.studentBackendId, 'a');
    expect(search('Australia'), isEmpty);
    // Listing model carries no email/phone at all (compile-time shape):
    // only the student's own uploaded picture path, here none.
    expect(listings.first.profilePicturePath, isNull);
  });

  test('every student gets a unique own referral code', () {
    final state = buildFixture();
    final codes = state.students.map((s) => s.referralCode).toList();
    expect(codes.every((c) => c.isNotEmpty), isTrue);
    expect(codes.toSet().length, codes.length);
    expect(
      codes.any((c) => state.teachers.any((t) => t.referralCode == c)),
      isFalse,
    );
  });

  test(
    'signup code resolves student referrer; attribution, no credit',
    () async {
      final state = buildFixture();
      final referrer = state.studentByUserId('s1');
      final ref = await state.resolveReferralCode(
        referrer.referralCode.toLowerCase(),
      );
      expect(ref?.role, Role.student);
      expect(ref?.localUserId, 's1');
      expect((await state.resolveReferralCode('HAMNA-T1'))?.role, Role.teacher);

      final profile = StudentProfile(
        userId: 's9',
        age: 9,
        level: 'Beginner',
        course: 'Nazra Quran',
      );
      final paymentsBefore = state.payments.length;
      state.applyStudentReferral(profile, ref!);
      expect(profile.source, StudentSource.studentReferral);
      expect(profile.referredByStudentId, 's1');
      expect(profile.pendingReferralCode, referrer.referralCode);
      expect(profile.teacherId, isNull);
      expect(state.payments.length, paymentsBefore); // nothing credited
      // A student referral must not change the teacher commission split.
      expect(
        state.commission.academyPctFor(StudentSource.studentReferral),
        state.commission.academyPctFor(StudentSource.academy),
      );
    },
  );
}
