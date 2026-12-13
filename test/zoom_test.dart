import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/app_state.dart';
import 'package:hamna_quran_academy/localization.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/screens/class_detail_screen.dart';
import 'package:hamna_quran_academy/screens/classes_screen.dart';
import 'package:hamna_quran_academy/screens/home_shell.dart';
import 'package:hamna_quran_academy/screens/zoom_screen.dart';
import 'package:hamna_quran_academy/support_guide.dart';
import 'package:hamna_quran_academy/widgets/common.dart';

import 'fixture.dart';

void _tall(WidgetTester tester) {
  tester.view.physicalSize = const Size(800, 1800);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
}

void main() {
  test('ZoomException carries honest setup message', () {
    const e = ZoomException('Zoom setup required');
    expect(e.toString(), contains('setup required'));
  });

  test('ensureZoomMeeting fails honestly without backend session', () async {
    final c = ClassSession(
      id: 'cls1',
      teacherId: 't1',
      studentId: 's1',
      course: 'Nazra',
      dateTime: DateTime.now(),
      timezone: 'UTC',
      zoomLink: '',
      zoomMeetingId: '',
      backendId: '00000000-0000-0000-0000-000000000001',
    );
    await expectLater(
      AppState.instance.ensureZoomMeeting(c),
      throwsA(isA<ZoomException>()),
    );
    // No fake meeting link is invented.
    expect(c.zoomLink, isEmpty);
    expect(c.zoomMeetingId, isEmpty);
  });

  test('saveZoomCredentials fails honestly without backend session', () async {
    final error = await AppState.instance.saveZoomCredentials(
      accountId: 'acc123456',
      clientId: 'cid123456',
      clientSecret: 'secret123456',
    );
    expect(error, isNotNull);
    expect(error, contains('log in'));
  });

  test('zoomStatus is null without backend session', () async {
    expect(await AppState.instance.zoomStatus(), isNull);
  });

  test('support guidance keeps Zoom fallback in every language', () {
    for (final language in SupportLanguage.values) {
      final call = supportGuideAnswer(SupportTopic.callProblem, language);
      final classes = supportGuideAnswer(
        SupportTopic.classesAttendance,
        language,
      );
      expect(call, contains('Zoom'), reason: '$language call guidance');
      expect(classes, contains('Zoom'), reason: '$language class guidance');
      expect(call.toLowerCase(), isNot(contains('no zoom link is needed')));
    }
  });

  // Build 48950031456 regression: the user tested it and found no
  // Zoom — ZoomScreen existed, but there was no drawer item and the
  // only card sat under the class list (and the student cards).
  testWidgets('teacher drawer has Zoom and opens the credential form', (
    tester,
  ) async {
    _tall(tester);
    final state = buildFixture();
    state.classes.clear(); // no scheduled class: Zoom must still show
    state.login('teacher1@test.dev', 'teacher123');
    await tester.pumpWidget(const MaterialApp(home: HomeShell()));
    await tester.pump();
    await tester.tap(find.byIcon(Icons.menu));
    await tester.pumpAndSettle();

    final drawerZoom = find.descendant(
      of: find.byType(Drawer),
      matching: find.text('Zoom Integration'),
    );
    expect(drawerZoom, findsOneWidget);
    expect(find.text('HAMNA 1.0.2 (3)'), findsOneWidget);
    await tester.tap(drawerZoom);
    await tester.pumpAndSettle();

    expect(find.byType(ZoomScreen), findsOneWidget);
    expect(find.byKey(const Key('zoom-account-id')), findsOneWidget);
    expect(find.byKey(const Key('zoom-client-id')), findsOneWidget);
    expect(find.byKey(const Key('zoom-client-secret')), findsOneWidget);
    expect(find.text('Account ID'), findsOneWidget);
    expect(find.text('Client ID'), findsOneWidget);
    expect(find.text('Client Secret'), findsOneWidget);
    final secret = tester.widget<TextField>(
      find.byKey(const Key('zoom-client-secret')),
    );
    expect(secret.obscureText, isTrue);
    expect(secret.controller!.text, isEmpty); // never shown back
    expect(find.text('Zoom Setup Guide'), findsOneWidget);
  });

  // User correction 2026-12-12 15:51: Zoom setup is inside TEACHER
  // only. A student must have no Zoom drawer entry whatsoever.
  testWidgets('student drawer has NO Zoom entry', (tester) async {
    _tall(tester);
    final state = buildFixture();
    state.classes.clear();
    state.login('student1@test.dev', 'student123');
    await tester.pumpWidget(const MaterialApp(home: HomeShell()));
    await tester.pump();
    await tester.tap(find.byIcon(Icons.menu));
    await tester.pumpAndSettle();

    expect(find.text('Zoom Integration'), findsNothing);
    expect(find.text('Zoom class (fallback)'), findsNothing);
    expect(find.textContaining('Zoom'), findsNothing);
  });

  testWidgets('student reaching ZoomScreen gets guard, no form/guide', (
    tester,
  ) async {
    _tall(tester);
    final state = buildFixture();
    state.login('student1@test.dev', 'student123');
    await tester.pumpWidget(const MaterialApp(home: ZoomScreen()));
    await tester.pump(const Duration(seconds: 1));

    expect(find.byKey(const Key('zoom-teachers-only')), findsOneWidget);
    expect(find.textContaining('available to teachers only'), findsOneWidget);
    expect(find.byKey(const Key('zoom-account-id')), findsNothing);
    expect(find.byKey(const Key('zoom-client-id')), findsNothing);
    expect(find.byKey(const Key('zoom-client-secret')), findsNothing);
    expect(find.byType(TextField), findsNothing);
    expect(find.text('Zoom Setup Guide'), findsNothing);
    expect(find.text('Connect your own Zoom'), findsNothing);
  });

  testWidgets('My Classes shows Zoom at the top with no class scheduled', (
    tester,
  ) async {
    _tall(tester);
    final state = buildFixture();
    state.classes.clear();
    state.login('teacher1@test.dev', 'teacher123');
    await tester.pumpWidget(const MaterialApp(home: ClassesScreen()));
    await tester.pump();

    final card = find.byKey(const Key('zoom-top-card'));
    expect(card, findsOneWidget);
    // Above the Ongoing/Upcoming/Completed tabs, not under the list.
    expect(
      tester.getTopLeft(card).dy,
      lessThan(tester.getTopLeft(find.text('Upcoming')).dy),
    );
    expect(find.textContaining('No class scheduled yet'), findsOneWidget);
    expect(find.textContaining('Client Secret'), findsOneWidget);

    await tester.tap(find.byKey(const Key('zoom-top-button')));
    await tester.pumpAndSettle();
    expect(find.byType(ZoomScreen), findsOneWidget);
    expect(find.byKey(const Key('zoom-account-id')), findsOneWidget);
  });

  testWidgets('top Zoom card names the next class time and its button', (
    tester,
  ) async {
    _tall(tester);
    final state = buildFixture();
    final cls = state.classes.first; // scheduled, starts in 2 hours
    state.login('teacher1@test.dev', 'teacher123');
    await tester.pumpWidget(const MaterialApp(home: ClassesScreen()));
    await tester.pump(const Duration(seconds: 1)); // persistence debounce

    expect(find.textContaining('Next class:'), findsOneWidget);
    expect(find.textContaining(fmtTime(cls.dateTime)), findsWidgets);
    expect(find.textContaining('${cls.durationMin} min'), findsWidgets);
    // Start on Zoom is in the top card even though today's class is
    // hidden by the default Upcoming tab.
    expect(
      find.descendant(
        of: find.byKey(const Key('zoom-top-card')),
        matching: find.text('Start on Zoom'),
      ),
      findsOneWidget,
    );
  });

  testWidgets('student My Classes: no top setup, Join only on class', (
    tester,
  ) async {
    _tall(tester);
    final state = buildFixture();
    // Upcoming (not today) scheduled class, visible in default tab.
    state.classes.first.dateTime = DateTime.now().add(const Duration(days: 2));
    state.login('student1@test.dev', 'student123');
    await tester.pumpWidget(const MaterialApp(home: ClassesScreen()));
    await tester.pump(const Duration(seconds: 1));

    expect(find.byKey(const Key('zoom-top-card')), findsNothing);
    expect(find.byKey(const Key('zoom-top-button')), findsNothing);
    expect(find.text('Zoom Integration'), findsNothing);
    expect(find.text('Open Zoom'), findsNothing);
    expect(find.textContaining('Client Secret'), findsNothing);
    expect(find.text('Join on Zoom'), findsOneWidget);
  });

  testWidgets('student with no class sees no Zoom at all in My Classes', (
    tester,
  ) async {
    _tall(tester);
    final state = buildFixture();
    state.classes.clear();
    state.login('student1@test.dev', 'student123');
    await tester.pumpWidget(const MaterialApp(home: ClassesScreen()));
    await tester.pump(const Duration(seconds: 1));
    expect(find.textContaining('Zoom'), findsNothing);
  });

  testWidgets('class detail: student Join only, teacher also setup', (
    tester,
  ) async {
    _tall(tester);
    final state = buildFixture();
    state.login('student1@test.dev', 'student123');
    await tester.pumpWidget(
      const MaterialApp(home: ClassDetailScreen(classId: 'cls1')),
    );
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('Join on Zoom'), findsOneWidget);
    expect(find.text('Zoom Integration'), findsNothing);
    expect(find.text('Zoom Setup Guide'), findsNothing);

    state.logout();
    state.login('teacher1@test.dev', 'teacher123');
    await tester.pumpWidget(
      const MaterialApp(home: ClassDetailScreen(classId: 'cls1')),
    );
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('Start on Zoom'), findsOneWidget);
    expect(find.text('Zoom Integration'), findsOneWidget);
  });

  testWidgets('no Zoom join for a completed/cancelled class', (tester) async {
    final state = buildFixture();
    state.classes.first.status = ClassStatus.completed;
    state.login('student1@test.dev', 'student123');
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ZoomClassButton(classSession: state.classes.first),
        ),
      ),
    );
    await tester.pump(const Duration(seconds: 1));
    expect(find.text('Join on Zoom'), findsNothing);
  });

  test('new Zoom strings exist in Arabic, Chinese and Malay', () {
    const strings = [
      'Zoom Integration is available to teachers only. ',
      'Next class',
      'Account ID, Client ID and Client Secret — connect once and each '
          'class Zoom meeting is created automatically at that class time.',
      'If the in-app call does not work, join the same class on Zoom at '
          'the class time shown here.',
      'No class scheduled yet. Zoom stays here and the class time will '
          'show when a class is scheduled.',
      'Each class Zoom meeting is created automatically with that class '
          'date, time and duration.',
      'Zoom could not be reached. Please try again in a few minutes.',
    ];
    for (final language in ['Arabic', 'Chinese', 'Malay']) {
      appLanguage.value = language;
      for (final source in strings) {
        expect(tr(source), isNot(source), reason: '$language: $source');
      }
    }
    appLanguage.value = 'English';
  });

  testWidgets('teacher Home itself shows Zoom, no menu needed', (
    tester,
  ) async {
    _tall(tester);
    final state = buildFixture();
    state.classes.clear();
    state.login('teacher1@test.dev', 'teacher123');
    await tester.pumpWidget(const MaterialApp(home: HomeShell()));
    await tester.pump();
    expect(find.byKey(const Key('zoom-home-button')), findsOneWidget);
    await tester.tap(find.byKey(const Key('zoom-home-button')));
    await tester.pumpAndSettle();
    expect(find.byType(ZoomScreen), findsOneWidget);
    expect(find.byKey(const Key('zoom-account-id')), findsOneWidget);
  });
}
