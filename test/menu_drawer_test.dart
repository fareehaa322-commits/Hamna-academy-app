// Three-lines (hamburger) menu: sectioned drawer, role-appropriate.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:hamna_quran_academy/screens/home_shell.dart';
import 'fixture.dart';

void main() {
  testWidgets('hamburger menu opens sectioned drawer for student',
      (tester) async {
    final state = buildFixture();
    state.login('student1@test.dev', 'student123');
    await tester.pumpWidget(const MaterialApp(home: HomeShell()));
    await tester.pump();

    expect(find.byIcon(Icons.menu), findsOneWidget);
    await tester.tap(find.byIcon(Icons.menu));
    await tester.pumpAndSettle();

    expect(find.text('MY ACCOUNT'), findsOneWidget);
    expect(find.text('My Profile'), findsWidgets);
    expect(find.text('PAYMENTS'), findsOneWidget);
    expect(find.text('My Cards'), findsWidgets);
    expect(find.text('CLASSES'), findsOneWidget);
    await tester.scrollUntilVisible(find.text('SUPPORT'), 120,
        scrollable: find.byType(Scrollable).last);
    expect(find.text('SUPPORT'), findsOneWidget);
    // Teacher-only items stay hidden for students.
    expect(find.text('Subscription Plans'), findsNothing);
    expect(find.text('Documents / Verification'), findsNothing);
  });

  testWidgets('hamburger menu shows teacher sections for teacher',
      (tester) async {
    final state = buildFixture();
    state.login('teacher1@test.dev', 'teacher123');
    await tester.pumpWidget(const MaterialApp(home: HomeShell()));
    await tester.pump();

    await tester.tap(find.byIcon(Icons.menu));
    await tester.pumpAndSettle();

    expect(find.text('Subscription Plans'), findsOneWidget);
    await tester.scrollUntilVisible(
        find.text('Documents / Verification'), 120,
        scrollable: find.byType(Scrollable).last);
    expect(find.text('TEACHER'), findsOneWidget);
    expect(find.text('Documents / Verification'), findsOneWidget);
    expect(find.text('My Cards'), findsNothing);
  });
}
