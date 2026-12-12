// Announcements: audience filtering, empty state, 4-language labels,
// picture, and the menu option for both roles. Rows here are test
// fixtures only — the app itself has no seed/sample announcement and
// the backend table starts empty.
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:hamna_quran_academy/announcements.dart';
import 'package:hamna_quran_academy/localization.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/screens/announcements_screen.dart';
import 'package:hamna_quran_academy/screens/home_shell.dart';
import 'package:hamna_quran_academy/theme.dart';
import 'fixture.dart';

final _now = DateTime(2026, 12, 12, 12);

Announcement _a(
  String id,
  String audience, {
  bool active = true,
  DateTime? starts,
  DateTime? ends,
  DateTime? created,
  String? picture,
}) => Announcement(
  id: id,
  audience: audience,
  title: 'Title $id',
  body: 'Body $id',
  picturePath: picture,
  isActive: active,
  startsAt: starts,
  endsAt: ends,
  createdAt: created ?? _now,
);

final _rows = [
  _a('teacher', 'teacher'),
  _a('student', 'student'),
  _a('all', 'all', created: _now.add(const Duration(hours: 1))),
  _a('inactive', 'all', active: false),
  _a('future', 'all', starts: _now.add(const Duration(days: 1))),
  _a('expired', 'all', ends: _now.subtract(const Duration(hours: 1))),
];

void main() {
  tearDown(() => appLanguage.value = 'English');

  test('teacher sees teachers + everyone, never students-only', () {
    final list = announcementsForRole(_rows, Role.teacher, now: _now);
    expect(list.map((a) => a.id), ['all', 'teacher']); // newest first
  });

  test('student sees students + everyone, never teachers-only', () {
    final list = announcementsForRole(_rows, Role.student, now: _now);
    expect(list.map((a) => a.id), ['all', 'student']);
  });

  test('inactive, future and expired announcements stay hidden', () {
    for (final role in Role.values) {
      final ids = announcementsForRole(_rows, role, now: _now).map((a) => a.id);
      expect(ids, isNot(contains('inactive')));
      expect(ids, isNot(contains('future')));
      expect(ids, isNot(contains('expired')));
    }
  });

  test('row parsing keeps management words and drops malformed rows', () {
    final a = Announcement.fromRow({
      'id': 'x1',
      'audience': 'all',
      'title': 'Ramadan timings — Classes',
      'body': 'As written by management.',
      'picture_path': 'x1/pic.jpg',
      'is_active': true,
      'created_at': '2026-12-12T06:00:00Z',
    });
    expect(a?.title, 'Ramadan timings — Classes');
    expect(a?.picturePath, 'x1/pic.jpg');
    expect(Announcement.fromRow({'id': 'x', 'audience': 'parents'}), isNull);
    expect(Announcement.fromRow(null), isNull);
    expect(Announcement.fromRow('nope'), isNull);
  });

  test('UI labels exist in all 4 app languages only', () {
    const keys = [
      'Announcements',
      'No announcements yet.',
      'Academy announcements will appear here.',
      'For teachers',
      'For students',
      'For everyone',
    ];
    for (final language in ['Arabic', 'Chinese', 'Malay']) {
      appLanguage.value = language;
      for (final key in keys) {
        expect(tr(key), isNot(key), reason: '$language missing $key');
      }
    }
    appLanguage.value = 'English';
    expect(tr('Announcements'), 'Announcements');
  });

  testWidgets('empty backend shows the honest empty state', (tester) async {
    await tester.pumpWidget(
      MaterialApp(home: AnnouncementsScreen(loader: () async => const [])),
    );
    await tester.pumpAndSettle();
    expect(find.text('Announcements'), findsOneWidget);
    expect(find.text('No announcements yet.'), findsOneWidget);
    expect(
      find.text('Academy announcements will appear here.'),
      findsOneWidget,
    );
  });

  testWidgets('announcement card shows picture, chip and raw text', (
    tester,
  ) async {
    final png = base64Decode(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=',
    );
    await tester.pumpWidget(
      MaterialApp(
        theme: hamnaDarkTheme(),
        home: AnnouncementsScreen(
          loader: () async => [_a('one', 'all', picture: 'one/pic.png')],
          pictureLoader: (_) async => png,
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Title one'), findsOneWidget);
    expect(find.text('Body one'), findsOneWidget);
    expect(find.text('For everyone'), findsOneWidget);
    expect(find.byType(Image), findsOneWidget);
  });

  testWidgets('dashboard bar hides when empty, shows latest otherwise', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(body: AnnouncementBar(loader: () async => const [])),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Announcements'), findsNothing);

    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: AnnouncementBar(
            key: const ValueKey('latest'),
            loader: () async =>
                announcementsForRole(_rows, Role.student, now: _now),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('Announcements'), findsOneWidget);
    expect(find.text('Title all'), findsOneWidget); // latest only
    expect(find.text('Title teacher'), findsNothing);
  });

  for (final who in ['student1@test.dev', 'teacher1@test.dev']) {
    testWidgets('menu has Announcements for $who', (tester) async {
      final state = buildFixture();
      state.login(who, who.startsWith('student') ? 'student123' : 'teacher123');
      await tester.pumpWidget(const MaterialApp(home: HomeShell()));
      await tester.pump();
      await tester.tap(find.byIcon(Icons.menu));
      await tester.pumpAndSettle();
      expect(find.text('Announcements'), findsOneWidget);
      expect(find.byIcon(Icons.campaign_outlined), findsOneWidget);
    });
  }
}
