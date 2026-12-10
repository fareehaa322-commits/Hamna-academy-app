import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/screens/new_student_detail_screen.dart';

void main() {
  test('blank student name falls back to public ID, never blank', () {
    final ns = NewStudentListing(
      studentBackendId: 'x',
      publicId: 'HAM-3E535294',
      name: '  ',
    );
    expect(ns.displayName, 'HAM-3E535294');
    final named = NewStudentListing(
      studentBackendId: 'y',
      publicId: 'HAM-77140DD3',
      name: 'zain',
    );
    expect(named.displayName, 'zain');
  });

  testWidgets('detail page shows ID, course, age, country, language, timing',
      (tester) async {
    final ns = NewStudentListing(
      studentBackendId: 'x',
      publicId: 'HAM-3E535294',
      name: '',
      country: 'United Kingdom',
      timezone: 'Europe/London',
      preferredLanguage: 'English',
      courseName: 'Tajweed',
      ageYears: 9,
      preferredTiming: '5 PM',
      preferredTeacherGender: 'female',
      localTime: '7:00 AM',
      pakistanTime: '12:00 PM',
      createdAt: DateTime(2026, 12, 10),
    );
    await tester.pumpWidget(
      MaterialApp(home: NewStudentDetailScreen(student: ns)),
    );
    await tester.pump();
    expect(find.text('HAM-3E535294'), findsWidgets);
    expect(find.textContaining('Student ID'), findsWidgets);
    expect(find.text('Tajweed'), findsWidgets);
    expect(find.textContaining('7:00 AM'), findsOneWidget);
    expect(find.text('12:00 PM'), findsOneWidget);
    expect(find.text('9'), findsOneWidget);
    // Every student shows the blue tick (name + ID).
    expect(find.byIcon(Icons.verified), findsNWidgets(2));
    expect(find.text('United Kingdom'), findsOneWidget);
    expect(find.text('English'), findsOneWidget);
    expect(find.text('5 PM'), findsOneWidget);
    expect(find.text('Female'), findsOneWidget);
    // No fee / email / phone anywhere on the page.
    expect(find.textContaining('@'), findsNothing);
    expect(find.textContaining('\$'), findsNothing);
  });
}
// (times covered in detail test data below via listing fields)
