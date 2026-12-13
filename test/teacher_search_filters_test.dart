import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/app_state.dart';
import 'package:hamna_quran_academy/data/backend_sync.dart';
import 'package:hamna_quran_academy/localization.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/screens/teachers_screen.dart';
import 'package:hamna_quran_academy/teacher_search.dart';

import 'fixture.dart';

void main() {
  late AppState state;
  setUp(() {
    state = buildFixture();
    void add(
      String id,
      String name, {
      String gender = 'Female',
      String country = 'Malaysia',
      String accountStatus = 'active',
      TeacherStatus status = TeacherStatus.approved,
      bool isLive = true,
      String headline = '',
      String bio = '',
      List<String> courses = const ['Quran with Tajweed'],
      List<String> languages = const ['English'],
      double rating = 0,
      int reviews = 0,
      int experience = 4,
      List<String> timings = const [],
      bool blueTick = false,
    }) {
      state.users.add(
        AppUser(
          id: id,
          name: name,
          email: '',
          password: '',
          role: Role.teacher,
          country: country,
          timezone: 'UTC',
          avatarColor: 0xFF0B1F3A,
          accountStatus: accountStatus,
          gender: gender,
        ),
      );
      state.teachers.add(
        TeacherProfile(
          userId: id,
          headline: headline,
          bio: bio,
          qualifications: const [],
          certificates: const [],
          experienceYears: experience,
          courses: courses,
          monthlyFee: 0,
          timings: timings,
          status: status,
          isLive: isLive,
          rating: rating,
          reviewsCount: reviews,
          referralCode: '',
          languages: languages,
          hasBlueTick: blueTick,
        ),
      );
    }

    add(
      'zh1',
      'Mei Teacher',
      headline: 'Gentle Tajweed coach',
      bio: 'Teaches children patiently',
      courses: ['Quran with Tajweed', 'Mathematics'],
      languages: ['Chinese', 'Malay'],
      rating: 4.8,
      reviews: 12,
      experience: 9,
      timings: ['Monday 4:00 PM-6:00 PM'],
      blueTick: true,
    );
    add(
      'ur1',
      'Ahmad Teacher',
      gender: 'Male',
      country: 'Pakistan',
      courses: ['Noorani Qaida', 'Science'],
      languages: ['اردو', 'English'],
      experience: 2,
    );
    add('pending1', 'Pending Teacher', status: TeacherStatus.pending);
    add('inactive1', 'Inactive Teacher', accountStatus: 'pending_verification');
    add('hidden1', 'Hidden Teacher', isLive: false);
  });
  tearDown(() => appLanguage.value = 'English');

  List<String> ids(List<TeacherProfile> l) => l.map((t) => t.userId).toList();

  test('spoken languages are exactly five; Urdu is not an app language', () {
    expect(kTeachingLanguages, [
      'English',
      'Arabic',
      'Chinese',
      'Malay',
      'Urdu',
    ]);
    expect(kAppLanguages, ['English', 'Arabic', 'Chinese', 'Malay']);
    expect(canonicalSpokenLanguage('Mandarin'), 'Chinese');
    expect(canonicalSpokenLanguage('Bahasa Melayu'), 'Malay');
    expect(canonicalSpokenLanguages(['中文', 'Chinese', 'Hindi']), [
      'Chinese',
      'Hindi',
    ]);
  });

  test('approved + live + active only', () {
    expect(ids(state.filterTeachers()), containsAll(['t1', 'zh1', 'ur1']));
    expect(ids(state.filterTeachers()), isNot(contains('pending1')));
    expect(ids(state.filterTeachers()), isNot(contains('inactive1')));
    expect(ids(state.filterTeachers()), isNot(contains('hidden1')));
    expect(ids(state.filterTeachers()), isNot(contains('t2')));
  });

  test('language, gender, course/subject and country filters combine', () {
    expect(ids(state.filterTeachers(language: 'Chinese')), ['zh1']);
    expect(ids(state.filterTeachers(language: 'Malay')), ['zh1']);
    expect(
      ids(state.filterTeachers(language: 'Urdu')),
      containsAll(['t1', 'ur1']),
    );
    expect(state.filterTeachers(language: 'Arabic'), isEmpty);
    expect(ids(state.filterTeachers(course: 'Mathematics')), contains('zh1'));
    expect(ids(state.filterTeachers(course: 'Science')), ['ur1']);
    expect(
      ids(
        state.filterTeachers(
          language: 'Chinese',
          gender: 'Female',
          country: 'Malaysia',
        ),
      ),
      ['zh1'],
    );
    expect(state.filterTeachers(language: 'Chinese', gender: 'Male'), isEmpty);
    expect(ids(state.filterTeachers(kidsOnly: true)), ['ur1']);
  });

  test('search bar: name, headline, bio, course, subject, language', () {
    expect(ids(state.filterTeachers(query: 'mei')), ['zh1']);
    expect(ids(state.filterTeachers(query: 'gentle')), ['zh1']);
    expect(ids(state.filterTeachers(query: 'patiently')), ['zh1']);
    expect(ids(state.filterTeachers(query: 'mathematics')), contains('zh1'));
    expect(ids(state.filterTeachers(query: 'Chinese')), ['zh1']);
    expect(ids(state.filterTeachers(query: '中文')), ['zh1']);
    expect(ids(state.filterTeachers(query: 'chinese tajweed')), ['zh1']);
    expect(state.filterTeachers(query: 'chinese science'), isEmpty);
    expect(
      ids(state.filterTeachers(query: 'اردو')),
      containsAll(['t1', 'ur1']),
    );
  });

  test('rating, experience, timings and blue tick use real data only', () {
    expect(ids(state.filterTeachers(minRating: 4.5)), ['zh1']);
    // An unrated teacher (rating 0, no reviews) never passes.
    expect(ids(state.filterTeachers(minRating: 3.0)), ['zh1']);
    expect(
      ids(state.filterTeachers(minExperienceYears: 5)),
      containsAll(['t1', 'zh1']),
    );
    expect(
      ids(state.filterTeachers(hasAvailableTimings: true)),
      contains('zh1'),
    );
    expect(
      ids(state.filterTeachers(hasAvailableTimings: true)),
      isNot(contains('ur1')),
    );
    expect(ids(state.filterTeachers(blueTickOnly: true)), ['zh1']);
    expect(const TeacherSearchFilters().isEmpty, isTrue);
    expect(const TeacherSearchFilters(language: 'Urdu').isEmpty, isFalse);
  });

  test('backend public row carries headline, languages, gender, courses', () {
    final row = <String, dynamic>{
      'user_id': 'b1',
      'full_name': 'Backend Teacher',
      'gender': 'female',
      'headline': 'Hifz specialist',
      'bio': 'Bio',
      'teaching_languages': ['Mandarin', 'Urdu'],
      'experience_years': 7,
      'country': 'China',
      'timezone': 'Asia/Shanghai',
      'avg_rating': 4.5,
      'review_count': 3,
      'has_blue_tick': false,
    };
    final t = teacherProfileFromPublicRow(row, ['Hifz-ul-Quran', 'Science']);
    final u = userFromTeacherPublicRow(row);
    expect(t.headline, 'Hifz specialist');
    expect(t.languages, ['Chinese', 'Urdu']);
    expect(u.gender, 'Female');
    expect(u.accountStatus, 'active');
    expect(teacherMatchesQuery(t, u, 'hifz chinese'), isTrue);
    // What the teacher selects is exactly what is pushed to the backend.
    expect(teacherProfileDetailsRow(t, u)['teaching_languages'], [
      'Chinese',
      'Urdu',
    ]);
  });

  test('new filter strings and language names in all 4 app languages', () {
    const keys = [
      'English',
      'Arabic',
      'Chinese',
      'Malay',
      'Urdu',
      'Spoken language',
      'Course / subject',
      'Minimum rating',
      'Experience (years)',
      'Has available timings',
      'Blue tick only',
      'Clear filters',
      'Search name, course, subject or language...',
    ];
    for (final lang in ['Arabic', 'Chinese', 'Malay']) {
      appLanguage.value = lang;
      for (final k in keys) {
        expect(tr(k), isNot(k), reason: '$lang: $k');
      }
    }
  });

  testWidgets('browse UI: search works and Clear filters restores', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(900, 1800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(
      const MaterialApp(home: TeachersScreen(standalone: true)),
    );
    await tester.pumpAndSettle();
    expect(find.text('Spoken language'), findsOneWidget);
    expect(find.text('Course / subject'), findsOneWidget);
    expect(find.text('Minimum rating'), findsOneWidget);
    expect(find.text('Mei Teacher'), findsOneWidget);

    await tester.enterText(find.byType(TextField).first, 'Chinese');
    await tester.pumpAndSettle();
    expect(find.text('Mei Teacher'), findsOneWidget);
    expect(find.text('Ahmad Teacher'), findsNothing);
    expect(find.text('Clear filters'), findsOneWidget);

    await tester.tap(find.text('Clear filters'));
    await tester.pumpAndSettle();
    expect(find.text('Ahmad Teacher'), findsOneWidget);
    expect(find.text('Clear filters'), findsNothing);
  });
}
