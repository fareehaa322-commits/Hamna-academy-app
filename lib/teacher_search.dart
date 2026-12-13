// Teacher browse search + filters (2026-12-13).
//
// Pure filtering over the REAL rows the backend public view returned
// (public.teacher_public_profiles: approved + live + active only,
// with teaching_languages, gender, headline, bio and real review
// rating; courses come from teacher_courses, timings from
// teacher_availability). Nothing here invents a teacher, a language,
// a rating or a timing: a teacher who only stored English is found
// under English only, an unrated teacher never passes a rating
// filter, and there is deliberately NO price filter because the
// public view carries no teacher fee (fees are teacher-set per
// student after the trial).
import 'models.dart';

/// Minimum-rating choices. A rating only counts when real published
/// reviews back it.
const List<double> kTeacherRatingFilters = [4.5, 4.0, 3.0];

/// Minimum experience choices, in years, from the stored profile.
const List<int> kTeacherExperienceFilters = [3, 5, 10];

class TeacherSearchFilters {
  const TeacherSearchFilters({
    this.query = '',
    this.country,
    this.language,
    this.gender,
    this.course,
    this.kidsOnly = false,
    this.minRating,
    this.minExperienceYears,
    this.hasAvailableTimings = false,
    this.blueTickOnly = false,
  });

  final String query;

  /// 'All' or null means no restriction, for every field below.
  final String? country;
  final String? language; // one of kTeachingLanguages
  final String? gender; // 'Male' / 'Female'
  final String? course; // one of kAllCourses (Quran + school subjects)
  final bool kidsOnly;
  final double? minRating;
  final int? minExperienceYears;
  final bool hasAvailableTimings;
  final bool blueTickOnly;

  bool get isEmpty =>
      query.trim().isEmpty &&
      _unset(country) &&
      _unset(language) &&
      _unset(gender) &&
      _unset(course) &&
      !kidsOnly &&
      minRating == null &&
      minExperienceYears == null &&
      !hasAvailableTimings &&
      !blueTickOnly;

  static bool _unset(String? v) => v == null || v.isEmpty || v == 'All';
}

/// A teacher may be browsed only when the backend says approved, live
/// and active. The public view already enforces this; the client
/// repeats it so a stale cached row can never reappear in browse.
bool isBrowsableTeacher(TeacherProfile t, AppUser u) =>
    t.status == TeacherStatus.approved &&
    t.isLive &&
    u.accountStatus.trim().toLowerCase() == 'active' &&
    !u.suspended;

/// Everything the search bar looks through for one teacher: name,
/// public ID, headline, bio, courses/subjects, spoken languages (in
/// every recognised spelling, so "Chinese", "Mandarin" and "中文"
/// all find a Chinese-speaking teacher), skills, qualifications,
/// country and gender.
String teacherSearchText(TeacherProfile t, AppUser u) => [
  u.name,
  u.publicId ?? '',
  t.headline,
  t.bio,
  ...t.courses,
  for (final l in t.languages) ...spokenLanguageSearchTerms(l),
  ...t.skills,
  ...t.qualifications,
  u.country,
  u.gender,
].join(' ').toLowerCase();

/// Every word typed must be found, so "chinese tajweed" narrows to
/// Chinese-speaking Tajweed teachers instead of widening the list.
bool teacherMatchesQuery(TeacherProfile t, AppUser u, String query) {
  final words = query
      .trim()
      .toLowerCase()
      .split(RegExp(r'\s+'))
      .where((w) => w.isNotEmpty);
  if (words.isEmpty) return true;
  final text = teacherSearchText(t, u);
  return words.every(text.contains);
}

bool _teachesKids(TeacherProfile t) => t.courses.any((c) {
  final name = c.toLowerCase();
  return name.contains('kids') ||
      name.contains('qaida') ||
      name.contains('children');
});

bool teacherMatchesFilters(
  TeacherProfile t,
  AppUser u,
  TeacherSearchFilters f, {
  bool Function(TeacherProfile)? hasBlueTick,
}) {
  if (!isBrowsableTeacher(t, u)) return false;
  if (!teacherMatchesQuery(t, u, f.query)) return false;
  if (!TeacherSearchFilters._unset(f.country) &&
      u.country.trim().toLowerCase() != f.country!.trim().toLowerCase()) {
    return false;
  }
  if (!TeacherSearchFilters._unset(f.language)) {
    final wanted = canonicalSpokenLanguage(f.language!);
    if (wanted == null ||
        !t.languages.any((l) => canonicalSpokenLanguage(l) == wanted)) {
      return false;
    }
  }
  if (!TeacherSearchFilters._unset(f.gender) &&
      u.gender.trim().toLowerCase() != f.gender!.trim().toLowerCase()) {
    return false;
  }
  if (!TeacherSearchFilters._unset(f.course) &&
      !t.courses.any(
        (c) => c.trim().toLowerCase() == f.course!.trim().toLowerCase(),
      )) {
    return false;
  }
  if (f.kidsOnly && !_teachesKids(t)) return false;
  // Real reviews only: the public view reports rating 0 with no
  // reviews, and that must never read as a rated teacher.
  if (f.minRating != null && (t.reviewsCount <= 0 || t.rating < f.minRating!)) {
    return false;
  }
  if (f.minExperienceYears != null &&
      t.experienceYears < f.minExperienceYears!) {
    return false;
  }
  if (f.hasAvailableTimings &&
      t.timings.where((x) => x.trim().isNotEmpty).isEmpty &&
      t.dutySlots.where((s) => s.isValid).isEmpty) {
    return false;
  }
  if (f.blueTickOnly && !(hasBlueTick?.call(t) ?? t.hasBlueTick)) {
    return false;
  }
  return true;
}

List<TeacherProfile> filterTeacherProfiles(
  Iterable<TeacherProfile> teachers,
  AppUser Function(String userId) userById,
  TeacherSearchFilters filters, {
  bool Function(TeacherProfile)? hasBlueTick,
}) => teachers
    .where(
      (t) => teacherMatchesFilters(
        t,
        userById(t.userId),
        filters,
        hasBlueTick: hasBlueTick,
      ),
    )
    .toList();
