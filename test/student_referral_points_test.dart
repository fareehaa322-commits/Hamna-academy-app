// Student referral points: conditional banner copy with no amount,
// backend-confirmed balance only, separate from teacher chat points.
// The crediting rules themselves are backend-only
// (20261212005800_student_referral_points.sql, disabled/unset).
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:hamna_quran_academy/localization.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/screens/dashboards/student_dashboard.dart';
import 'package:hamna_quran_academy/widgets/home_banners.dart';
import 'fixture.dart';

void main() {
  test('student referral banner is index 3 and conditional in 4 languages', () {
    // Index 2 is Quran & school education; index 3 carries the code.
    final english = bannersFor(Role.student, 'English');
    expect(english[2].title, 'Quran & school education');
    expect(english[2].showsReferralCode, isFalse);
    expect(english[3].title, 'Your referral code');
    expect(english[3].showsReferralCode, isTrue);

    const conditional = {
      'English': ('If the academy enables referral points', 'points'),
      'Arabic': ('إذا', 'نقاط'),
      'Chinese': ('如果', '积分'),
      'Malay': ('Jika', 'mata'),
    };
    for (final lang in kAppLanguages) {
      final banner = bannersFor(Role.student, lang)[3];
      expect(banner.showsReferralCode, isTrue, reason: lang);
      expect(banner.body, contains(conditional[lang]!.$1), reason: lang);
      expect(banner.body, contains(conditional[lang]!.$2), reason: lang);
      // No amount, rate, percent or currency is promised.
      final text = '${banner.title} ${banner.body}';
      expect(RegExp(r'[0-9]').hasMatch(text), isFalse, reason: text);
      expect(text.contains('%'), isFalse, reason: text);
      expect(text.contains(r'$'), isFalse, reason: text);
    }
  });

  test('student points balance starts unknown and clears on logout/reset', () {
    final state = buildFixture();
    expect(state.studentPointsBalance, isNull);
    // Separate from the teacher chat-points balance.
    state.pointsBalance = 999;
    expect(state.studentPointsBalance, isNull);
    state.studentPointsBalance = 37;
    expect(state.pointsBalance, 999);

    state.currentUser = state.userById('s1');
    state.logout();
    expect(state.studentPointsBalance, isNull);

    state.studentPointsBalance = 37;
    state.resetForTest();
    expect(state.studentPointsBalance, isNull);
  });

  testWidgets('dashboard referral card shows — unknown, then the balance', (
    tester,
  ) async {
    final state = buildFixture();
    state.currentUser = state.userById('s1');
    tester.view.physicalSize = const Size(900, 3000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      const MaterialApp(home: Scaffold(body: StudentDashboard())),
    );
    // Let the fixture's persistence timer fire.
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.text('Points balance: —'), findsOneWidget);
    expect(find.text(state.studentByUserId('s1').referralCode), findsWidgets);

    state.studentPointsBalance = 37;
    await tester.pumpWidget(
      const MaterialApp(home: Scaffold(body: StudentDashboard())),
    );
    await tester.pump();
    expect(find.text('Points balance: 37'), findsOneWidget);
    await tester.pumpWidget(const SizedBox()); // cancel banner timer
  });
}
