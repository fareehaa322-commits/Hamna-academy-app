// Settings: three-dots menu and Profile open Settings; DP, password
// and language live only there.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:hamna_quran_academy/screens/home_shell.dart';
import 'fixture.dart';

void main() {
  testWidgets('three-dots menu opens Settings with DP/password/language',
      (tester) async {
    final state = buildFixture();
    state.login('teacher1@test.dev', 'teacher123');
    await tester.pumpWidget(const MaterialApp(home: HomeShell()));
    await tester.pump();

    expect(find.byIcon(Icons.more_vert), findsOneWidget);
    await tester.tap(find.byIcon(Icons.more_vert));
    await tester.pumpAndSettle();
    expect(find.text('Settings'), findsOneWidget);
    await tester.tap(find.text('Settings'));
    await tester.pumpAndSettle();

    expect(find.text('Change Profile Picture / DP'), findsOneWidget);
    expect(find.text('Change Password'), findsOneWidget);
    expect(find.text('Change Language'), findsOneWidget);
    expect(find.text('Security / Authenticator App'), findsOneWidget);
  });

  testWidgets('profile has Settings tile, not the settings items',
      (tester) async {
    final state = buildFixture();
    state.login('student1@test.dev', 'student123');
    await tester.pumpWidget(
        const MaterialApp(home: HomeShell(initialIndex: 4)));
    await tester.pump(const Duration(milliseconds: 400));

    await tester.scrollUntilVisible(find.text('Settings'), 200,
        scrollable: find.byType(Scrollable).last);
    expect(find.text('Settings'), findsOneWidget);
    expect(find.text('Change Language'), findsNothing);
    expect(find.text('Change Password'), findsNothing);
    expect(find.text('Profile Picture'), findsNothing);
  });
}
