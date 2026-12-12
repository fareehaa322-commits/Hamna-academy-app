// Student study category (Islamic / School / Both) + multi-select
// wanted courses, banners showing school education too.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/data/backend_sync.dart';
import 'package:hamna_quran_academy/data/serialization.dart';
import 'package:hamna_quran_academy/localization.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/widgets/home_banners.dart';
import 'package:hamna_quran_academy/widgets/student_course_picker.dart';

void main() {
  test('category groups: 17 Islamic, 5 school, 22 both', () {
    expect(coursesForStudyCategory(kStudyIslamic), kCourses);
    expect(coursesForStudyCategory(kStudySchool), kGeneralSubjects);
    expect(coursesForStudyCategory(kStudyBoth), kAllCourses);
    expect(kCourses.length, 17);
    expect(kGeneralSubjects.length, 5);
    expect(coursesForStudyCategory(null), isEmpty);
    expect(studyCategoryOrNull('bogus'), isNull);
  });

  test('validation: at least one, 2-3+ allowed, both = one total', () {
    expect(isValidStudentCourseSelection(null, ['Hifz-ul-Quran']), isFalse);
    expect(isValidStudentCourseSelection(kStudyIslamic, []), isFalse);
    expect(
      isValidStudentCourseSelection(kStudyIslamic, ['Mathematics']),
      isFalse,
    );
    expect(
      isValidStudentCourseSelection(kStudySchool, ['Mathematics', 'Science']),
      isTrue,
    );
    expect(
      isValidStudentCourseSelection(kStudyBoth, [
        'Hifz-ul-Quran',
        'Mathematics',
        'Science',
        'English Language',
      ]),
      isTrue,
    );
    // Both needs one in total, not one per group.
    expect(isValidStudentCourseSelection(kStudyBoth, ['Science']), isTrue);
    expect(studentCourseSelectionError(null, {}), isNotNull);
    expect(studentCourseSelectionError(kStudyBoth, {'Science'}), isNull);
  });

  test('ordering de-duplicates and keeps admin-added names', () {
    expect(
      orderedWantedCourses([
        'Science',
        'Hifz-ul-Quran',
        'Science',
        'Geography',
      ]),
      ['Hifz-ul-Quran', 'Science', 'Geography'],
    );
  });

  test('serialization round trip + legacy fallback', () {
    final s = StudentProfile(
      userId: 'u1',
      age: 10,
      level: 'Beginner',
      course: 'Hifz-ul-Quran',
      wantedCourses: ['Hifz-ul-Quran', 'Mathematics'],
      studyCategory: kStudyBoth,
    );
    final back = studentFromJson(studentToJson(s).cast<String, dynamic>());
    expect(back.wantedCourses, ['Hifz-ul-Quran', 'Mathematics']);
    expect(back.studyCategory, kStudyBoth);
    expect(back.course, 'Hifz-ul-Quran'); // single assigned course untouched
    final legacy = studentFromJson({
      'userId': 'u2',
      'age': 9,
      'course': 'Noorani Qaida',
    });
    expect(legacy.wantedCourses, ['Noorani Qaida']);
    expect(legacy.studyCategory, isNull);
  });

  test('backend rows: category dual-write, Memorization is not Hifz', () {
    expect(appCourseName('Quran Memorization'), 'Quran Memorization');
    expect(appCourseName('Hifz-ul-Quran'), 'Hifz-ul-Quran');
    final s = StudentProfile(
      userId: 'u1',
      age: 10,
      level: 'Beginner',
      course: 'Science',
      wantedCourses: ['Science'],
      studyCategory: kStudySchool,
    );
    final u = AppUser(
      id: 'u1',
      name: 'A',
      email: 'a@example.com',
      password: 'x',
      role: Role.student,
      country: 'Pakistan',
      timezone: 'Asia/Karachi',
      avatarColor: 0,
    );
    final row = studentProfileDetailsRow(s, u, 'course-id');
    expect(row['study_category'], 'school');
    expect(row['preferred_course_id'], 'course-id');
    final synced = studentProfileFromOwnRow(
      {'age_years': 10, 'study_category': 'both'},
      'u1',
      'Science',
      wantedCourses: ['Science', 'Hifz-ul-Quran'],
    );
    expect(synced.wantedCourses, ['Hifz-ul-Quran', 'Science']);
    expect(synced.studyCategory, kStudyBoth);
  });

  test('listing falls back to single course', () {
    expect(
      NewStudentListing(
        studentBackendId: '1',
      name: 'A',
        courseName: 'Science',
      ).displayCourses,
      ['Science'],
    );
    final ns = NewStudentListing(
      studentBackendId: '1',
      name: 'A',
      courseName: 'Science',
      courseNames: ['Hifz-ul-Quran', 'Science'],
      studyCategory: kStudyBoth,
    );
    expect(ns.coursesLabel, 'Hifz-ul-Quran, Science');
  });

  test('category/UI strings translated in ar/zh/ms, banners show school', () {
    const keys = [
      'What would you like to study?',
      'Quran & Islamic Education',
      'School Education',
      'Both',
      'School subjects',
      'Confirm your selection',
      'Please select at least one course or subject.',
      'Study category',
      'Courses / subjects wanted',
    ];
    for (final lang in ['Arabic', 'Chinese', 'Malay']) {
      appLanguage.value = lang;
      for (final k in keys) {
        expect(tr(k), isNot(k), reason: '$lang $k');
      }
    }
    appLanguage.value = 'English';
    for (final lang in kAppLanguages) {
      final student = bannersFor(Role.student, lang);
      final teacher = bannersFor(Role.teacher, lang);
      expect(student.length, 5);
      expect(teacher.length, 5);
      // Referral indices unchanged.
      expect(student[3].showsReferralCode, isTrue);
      expect(teacher[0].showsReferralCode, isTrue);
      expect(student.where((b) => b.showsReferralCode).length, 1);
    }
    final en = bannersFor(Role.student, 'English')[2];
    expect(en.body, contains('Islamic Studies'));
    expect(en.body, contains('Mathematics'));
    expect(en.body, contains('both'));
    expect(
      bannersFor(Role.teacher, 'English')[4].body,
      contains('school subjects'),
    );
    for (final lang in kAppLanguages) {
      for (final b in [
        ...bannersFor(Role.student, lang),
        ...bannersFor(Role.teacher, lang),
      ]) {
        expect('${b.title} ${b.body}', isNot(contains('%')));
        expect('${b.title} ${b.body}', isNot(contains('\$')));
      }
    }
  });

  testWidgets('picker asks category first, then multi-select', (t) async {
    appLanguage.value = 'English';
    String? category;
    var selected = <String>{};
    await t.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) => SingleChildScrollView(
              child: StudentCoursePicker(
                category: category,
                selected: selected,
                onChanged: (c, s) => setState(() {
                  category = c;
                  selected = s;
                }),
              ),
            ),
          ),
        ),
      ),
    );
    expect(find.text('What would you like to study?'), findsOneWidget);
    expect(find.text('Mathematics'), findsNothing); // no chips before category
    await t.tap(find.text('Both'));
    await t.pumpAndSettle();
    expect(category, kStudyBoth);
    for (final name in ['Hifz-ul-Quran', 'Mathematics', 'Science']) {
      await t.ensureVisible(find.widgetWithText(FilterChip, name));
      await t.tap(find.widgetWithText(FilterChip, name));
      await t.pumpAndSettle();
    }
    expect(selected, {'Hifz-ul-Quran', 'Mathematics', 'Science'});
    // Switching to school prunes the Islamic choice.
    await t.ensureVisible(find.text('School Education'));
    await t.tap(find.text('School Education'));
    await t.pumpAndSettle();
    expect(selected, {'Mathematics', 'Science'});
  });

  testWidgets('confirmation dialog lists selection', (t) async {
    appLanguage.value = 'English';
    bool? result;
    await t.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (context) => ElevatedButton(
              onPressed: () async {
                result = await confirmStudentCourseSelection(
                  context,
                  kStudyBoth,
                  {'Mathematics', 'Hifz-ul-Quran'},
                );
              },
              child: const Text('go'),
            ),
          ),
        ),
      ),
    );
    await t.tap(find.text('go'));
    await t.pumpAndSettle();
    expect(find.text('Confirm your selection'), findsOneWidget);
    expect(find.text('Mathematics'), findsOneWidget);
    await t.tap(find.text('Confirm'));
    await t.pumpAndSettle();
    expect(result, isTrue);
  });
}
