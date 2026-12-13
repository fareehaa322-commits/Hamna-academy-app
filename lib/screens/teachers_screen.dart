// Teachers list (approved teachers only) + StudentsScreen for teachers.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../daily_rotation.dart';
import '../models.dart';
import '../teacher_search.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/teacher_fee_dialog.dart';
import 'booking_screen.dart';
import 'chat_detail_screen.dart';
import 'new_student_detail_screen.dart';
import 'teacher_detail_screen.dart';

class TeachersScreen extends StatefulWidget {
  const TeachersScreen({super.key, this.standalone = false});

  /// True when pushed as its own page (needs its own Scaffold);
  /// false when shown as a tab inside HomeShell.
  final bool standalone;

  @override
  State<TeachersScreen> createState() => _TeachersScreenState();
}

class _TeachersScreenState extends State<TeachersScreen> {
  final _searchCtrl = TextEditingController();
  String _query = '';
  String _courseFilter = 'All';
  String _countryFilter = 'All';
  String _languageFilter = 'All';
  String _genderFilter = 'All';
  bool _kidsOnly = false;
  double? _minRating;
  int? _minExperience;
  bool _timingsOnly = false;
  bool _blueTickOnly = false;

  TeacherSearchFilters get _filters => TeacherSearchFilters(
    query: _query,
    country: _countryFilter,
    language: _languageFilter,
    gender: _genderFilter,
    course: _courseFilter,
    kidsOnly: _kidsOnly,
    minRating: _minRating,
    minExperienceYears: _minExperience,
    hasAvailableTimings: _timingsOnly,
    blueTickOnly: _blueTickOnly,
  );

  void _clearFilters() => setState(() {
    _searchCtrl.clear();
    _query = '';
    _courseFilter = 'All';
    _countryFilter = 'All';
    _languageFilter = 'All';
    _genderFilter = 'All';
    _kidsOnly = false;
    _minRating = null;
    _minExperience = null;
    _timingsOnly = false;
    _blueTickOnly = false;
  });

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<TeacherProfile> _filtered(AppState state) {
    // One filter pass over the real backend public rows (approved +
    // live + active): the search bar, spoken language, gender,
    // course/subject, country, rating, experience, timings and blue
    // tick all apply together. The old code re-filtered the search
    // text by name/course after a name-only pass, so searching a
    // subject or a language could never find anybody.
    final f = _filters;
    final list = state.filterTeachers(
      query: f.query,
      country: f.country,
      language: f.language,
      gender: f.gender,
      course: f.course,
      kidsOnly: f.kidsOnly,
      minRating: f.minRating,
      minExperienceYears: f.minExperienceYears,
      hasAvailableTimings: f.hasAvailableTimings,
      blueTickOnly: f.blueTickOnly,
    );
    // Rank by plan: Premium/Pro (priority visibility) first. Inside the
    // same plan tier the real profiles rotate by day, so the same teacher
    // is not shown first every day.
    double fee(TeacherProfile t) =>
        state.teacherAppSubscription(t.userId)?.monthlyFee ?? 0;
    final tiers = <double, List<TeacherProfile>>{};
    for (final t in list) {
      tiers.putIfAbsent(fee(t), () => []).add(t);
    }
    final fees = tiers.keys.toList()..sort((a, b) => b.compareTo(a));
    return [for (final f in fees) ...dailyRotated(tiers[f]!, (t) => t.userId)];
  }

  Widget _filterDropdown(
    String label,
    String value,
    List<String> options,
    ValueChanged<String> onChanged,
  ) {
    final shown = options.contains(value) ? value : 'All';
    return Expanded(
      child: DropdownButtonFormField<String>(
        // Keyed by value: initialValue alone would keep showing the
        // old choice after Clear filters.
        key: ValueKey('$label-$shown'),
        initialValue: shown,
        isExpanded: true,
        decoration: InputDecoration(labelText: tr(label), isDense: true),
        items: options
            .map(
              (o) => DropdownMenuItem(
                value: o,
                child: Text(
                  tr(o),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            )
            .toList(),
        onChanged: (v) => onChanged(v ?? 'All'),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final teachers = _filtered(state);
        final body = Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(tr('Browse Teachers'), style: hamnaHeading(24)),
                  const SizedBox(height: 2),
                  Text(
                    tr('Choose a qualified tutor for you'),
                    style: TextStyle(color: HamnaColors.textMuted),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
              child: TextField(
                controller: _searchCtrl,
                decoration: InputDecoration(
                  hintText: tr('Search name, course, subject or language...'),
                  prefixIcon: Icon(Icons.search),
                ),
                onChanged: (v) => setState(() => _query = v),
              ),
            ),
            // Quick filters exactly as the design reference.
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Wrap(
                spacing: 8,
                children: [
                  ChoiceChip(
                    label: Text(tr('All')),
                    selected: _genderFilter == 'All',
                    onSelected: (_) => setState(() => _genderFilter = 'All'),
                  ),
                  ChoiceChip(
                    label: Text(tr('Male')),
                    selected: _genderFilter == 'Male',
                    onSelected: (_) => setState(() => _genderFilter = 'Male'),
                  ),
                  ChoiceChip(
                    label: Text(tr('Female')),
                    selected: _genderFilter == 'Female',
                    onSelected: (_) => setState(() => _genderFilter = 'Female'),
                  ),
                  ChoiceChip(
                    label: Text(tr('Kids')),
                    selected: _kidsOnly,
                    onSelected: (v) => setState(() => _kidsOnly = v),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 10),
            SizedBox(
              height: 44,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                children: [
                  for (final c in ['All', ...kAllCourses])
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: ChoiceChip(
                        label: Text(c == 'All' ? tr('All') : c),
                        selected: _courseFilter == c,
                        onSelected: (_) => setState(() => _courseFilter = c),
                      ),
                    ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 4),
              child: Column(
                children: [
                  Row(
                    children: [
                      // Spoken / teaching language: exactly English,
                      // Arabic, Chinese, Malay and Urdu. Urdu is a
                      // search language only, never an app language.
                      _filterDropdown(
                        'Spoken language',
                        _languageFilter,
                        ['All', ...kTeachingLanguages],
                        (v) => setState(() => _languageFilter = v),
                      ),
                      const SizedBox(width: 8),
                      _filterDropdown(
                        'Course / subject',
                        _courseFilter,
                        ['All', ...kAllCourses],
                        (v) => setState(() => _courseFilter = v),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      _filterDropdown(
                        'Country',
                        _countryFilter,
                        [
                          'All',
                          ...{
                            for (final t in state.teachers)
                              if (isBrowsableTeacher(
                                    t,
                                    state.userById(t.userId),
                                  ) &&
                                  state
                                      .userById(t.userId)
                                      .country
                                      .trim()
                                      .isNotEmpty)
                                state.userById(t.userId).country.trim(),
                          },
                        ],
                        (v) => setState(() => _countryFilter = v),
                      ),
                      const SizedBox(width: 8),
                      _filterDropdown(
                        'Gender',
                        _genderFilter,
                        ['All', 'Male', 'Female'],
                        (v) => setState(() => _genderFilter = v),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      // Real published reviews / stored experience
                      // only. No price filter: the public view has no
                      // teacher fee to filter by.
                      _filterDropdown(
                        'Minimum rating',
                        _minRating == null
                            ? 'All'
                            : '${_minRating!.toStringAsFixed(1)}+',
                        [
                          'All',
                          for (final r in kTeacherRatingFilters)
                            '${r.toStringAsFixed(1)}+',
                        ],
                        (v) => setState(
                          () => _minRating = v == 'All'
                              ? null
                              : double.parse(v.replaceAll('+', '')),
                        ),
                      ),
                      const SizedBox(width: 8),
                      _filterDropdown(
                        'Experience (years)',
                        _minExperience == null ? 'All' : '$_minExperience+',
                        [
                          'All',
                          for (final y in kTeacherExperienceFilters) '$y+',
                        ],
                        (v) => setState(
                          () => _minExperience = v == 'All'
                              ? null
                              : int.parse(v.replaceAll('+', '')),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 6),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Wrap(
                      spacing: 8,
                      runSpacing: 4,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        FilterChip(
                          label: Text(tr('Has available timings')),
                          selected: _timingsOnly,
                          onSelected: (v) => setState(() => _timingsOnly = v),
                        ),
                        FilterChip(
                          label: Text(tr('Blue tick only')),
                          selected: _blueTickOnly,
                          onSelected: (v) => setState(() => _blueTickOnly = v),
                        ),
                        if (!_filters.isEmpty)
                          TextButton.icon(
                            onPressed: _clearFilters,
                            icon: const Icon(Icons.clear_all, size: 18),
                            label: Text(tr('Clear filters')),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: teachers.isEmpty
                  ? Center(
                      child: Text(
                        tr('No teachers match your search.'),
                        style: TextStyle(color: HamnaColors.textMuted),
                      ),
                    )
                  : ListView.builder(
                      padding: const EdgeInsets.all(16),
                      itemCount: teachers.length,
                      itemBuilder: (context, i) {
                        final t = teachers[i];
                        final user = state.userById(t.userId);
                        return Card(
                          child: Padding(
                            padding: const EdgeInsets.all(14),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Row(
                                  children: [
                                    AvatarCircle(
                                      name: user.name,
                                      color: user.avatarColor,
                                      radius: 26,
                                      photoPath:
                                          user.profilePhoto ?? t.profilePhoto,
                                    ),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Row(
                                            children: [
                                              Flexible(
                                                child: Text(
                                                  user.name,
                                                  style: const TextStyle(
                                                    fontSize: 16,
                                                    fontWeight: FontWeight.w700,
                                                    color: HamnaColors.navy,
                                                  ),
                                                ),
                                              ),
                                              if (state.isBlueTickTeacher(
                                                t.userId,
                                              ))
                                                const Padding(
                                                  padding: EdgeInsets.only(
                                                    left: 4,
                                                  ),
                                                  child: BlueTick(size: 18),
                                                ),
                                            ],
                                          ),
                                          if ((user.publicId ?? '').isNotEmpty)
                                            Text(
                                              '${tr('Teacher ID')}: ${user.publicId}',
                                              style: const TextStyle(
                                                fontSize: 12,
                                                color: HamnaColors.textMuted,
                                              ),
                                            ),
                                          Text(
                                            t.courses.join(' • '),
                                            style: const TextStyle(
                                              fontSize: 12.5,
                                              color: HamnaColors.textMuted,
                                            ),
                                          ),
                                          const SizedBox(height: 2),
                                          Row(
                                            children: [
                                              const Icon(
                                                Icons.star,
                                                size: 16,
                                                color: HamnaColors.gold,
                                              ),
                                              const SizedBox(width: 4),
                                              Text(
                                                tr(
                                                  '${t.rating.toStringAsFixed(1)} (${t.reviewsCount})',
                                                ),
                                                style: const TextStyle(
                                                  fontSize: 12.5,
                                                  fontWeight: FontWeight.w600,
                                                ),
                                              ),
                                              const SizedBox(width: 8),
                                              Text(
                                                user.country,
                                                style: const TextStyle(
                                                  fontSize: 12.5,
                                                  color: HamnaColors.textMuted,
                                                ),
                                              ),
                                            ],
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                                const SizedBox(height: 10),
                                Wrap(
                                  spacing: 6,
                                  runSpacing: 4,
                                  children: t.courses
                                      .map((c) => chip(c))
                                      .toList(),
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  tr(
                                    '${user.country} • ${user.gender} • ${t.experienceYears} years experience • ${t.languages.join(', ')}',
                                  ),
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: HamnaColors.textMuted,
                                  ),
                                ),
                                Text(
                                  'Available: ${t.timings.join(' • ')}',
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: HamnaColors.textMuted,
                                  ),
                                ),
                                const SizedBox(height: 10),
                                Row(
                                  children: [
                                    Expanded(
                                      child: OutlinedButton(
                                        onPressed: () {
                                          Navigator.of(context).push(
                                            MaterialPageRoute(
                                              builder: (_) =>
                                                  TeacherDetailScreen(
                                                    teacherUserId: t.userId,
                                                  ),
                                            ),
                                          );
                                        },
                                        child: Text(tr('View profile')),
                                      ),
                                    ),
                                    const SizedBox(width: 10),
                                    Expanded(
                                      child: ElevatedButton(
                                        onPressed: () {
                                          final me = state.currentUser;
                                          Navigator.of(context).push(
                                            MaterialPageRoute(
                                              builder: (_) =>
                                                  me != null &&
                                                      me.role == Role.student
                                                  ? BookingScreen(
                                                      teacherUserId: t.userId,
                                                    )
                                                  : TeacherDetailScreen(
                                                      teacherUserId: t.userId,
                                                    ),
                                            ),
                                          );
                                        },
                                        child: Text(tr('Book Trial')),
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
            ),
          ],
        );
        if (!widget.standalone) return body;
        return Scaffold(
          appBar: AppBar(title: Text(tr('Browse Teachers'))),
          body: SafeArea(child: body),
        );
      },
    );
  }
}

// --- StudentsScreen: My Students and New Students are separate pages. ---
class StudentsScreen extends StatefulWidget {
  const StudentsScreen({
    super.key,
    this.standalone = false,
    this.initialTab = 0,
  });
  final bool standalone;
  final int initialTab; // 0 = My Students, 1 = New Students
  @override
  State<StudentsScreen> createState() => _StudentsScreenState();
}

class _StudentsScreenState extends State<StudentsScreen> {
  late int _tab = widget.initialTab;
  String _course = 'All';
  String _language = 'All';
  String _teacherType = 'All';
  String _country = 'All';
  final _countrySearchCtrl = TextEditingController();
  String _countryQuery = '';

  @override
  void dispose() {
    _countrySearchCtrl.dispose();
    super.dispose();
  }

  List<String> _options(Iterable<String> values) => [
    'All',
    ...{
      for (final v in values)
        if (v.trim().isNotEmpty) v.trim(),
    },
  ];

  Widget _filter(
    String label,
    String value,
    List<String> options,
    ValueChanged<String> onChanged,
  ) {
    final v = options.contains(value) ? value : 'All';
    return Expanded(
      child: DropdownButtonFormField<String>(
        initialValue: v,
        isExpanded: true,
        decoration: InputDecoration(
          labelText: tr(label),
          isDense: true,
          contentPadding: const EdgeInsets.symmetric(
            horizontal: 12,
            vertical: 12,
          ),
        ),
        items: options
            .map(
              (o) => DropdownMenuItem(
                value: o,
                child: Text(
                  tr(o),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            )
            .toList(),
        onChanged: (x) => onChanged(x ?? 'All'),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null || me.role != Role.teacher) {
          return Center(child: Text(tr('Teacher account required.')));
        }
        final mine = state.students
            .where((st) => st.teacherId == me.id)
            .toList();
        final trials = state.trialsForTeacher(me.id);
        final filtered = state.newStudents.where((ns) {
          if (_course != 'All' && !ns.displayCourses.contains(_course)) {
            return false;
          }
          if (_language != 'All' && ns.preferredLanguage != _language) {
            return false;
          }
          if (_country != 'All' && ns.country != _country) return false;
          // Country search over REAL registered students only: a country
          // with no real student simply stays empty.
          final q = _countryQuery.trim().toLowerCase();
          if (q.isNotEmpty && !ns.country.toLowerCase().contains(q)) {
            return false;
          }
          if (_teacherType != 'All' &&
              ns.preferredTeacherGender.trim().toLowerCase() !=
                  _teacherType.toLowerCase()) {
            return false;
          }
          return true;
        }).toList();
        // Shown profiles rotate by day (same real students, new order).
        final shownNewStudents = dailyRotated(
          filtered,
          (n) => n.studentBackendId,
        );

        final myPage = SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SectionTitle(title: 'My Students'),
              if (mine.isEmpty)
                Text(
                  tr('No students assigned yet.'),
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
              for (final st in mine) _studentCard(context, state, me, st),
            ],
          ),
        );

        final newPage = SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SectionTitle(title: 'New Students'),
              const SizedBox(height: 14),
              TextField(
                controller: _countrySearchCtrl,
                decoration: InputDecoration(
                  hintText: tr('Search students by country...'),
                  prefixIcon: const Icon(Icons.search),
                  isDense: true,
                ),
                onChanged: (v) => setState(() => _countryQuery = v),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  _filter(
                    'Course',
                    _course,
                    _options(state.newStudents.expand((e) => e.displayCourses)),
                    (v) => setState(() => _course = v),
                  ),
                  const SizedBox(width: 8),
                  _filter(
                    'Language',
                    _language,
                    _options(state.newStudents.map((e) => e.preferredLanguage)),
                    (v) => setState(() => _language = v),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  _filter(
                    'Preferred teacher type',
                    _teacherType,
                    const ['All', 'Male', 'Female'],
                    (v) => setState(() => _teacherType = v),
                  ),
                  const SizedBox(width: 8),
                  _filter(
                    'Country / time',
                    _country,
                    _options(state.newStudents.map((e) => e.country)),
                    (v) => setState(() => _country = v),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              if (shownNewStudents.isEmpty)
                Text(
                  tr(
                    _countryQuery.trim().isNotEmpty || _country != 'All'
                        ? 'No registered students in this country yet.'
                        : 'No new students available right now.',
                  ),
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
              for (final ns in shownNewStudents)
                Card(
                  child: InkWell(
                    borderRadius: BorderRadius.circular(16),
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => NewStudentDetailScreen(student: ns),
                      ),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              StudentAvatar(student: ns),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Flexible(
                                          child: Text(
                                            ns.displayName,
                                            maxLines: 1,
                                            softWrap: false,
                                            overflow: TextOverflow.ellipsis,
                                            style: const TextStyle(
                                              fontSize: 16,
                                              fontWeight: FontWeight.w700,
                                            ),
                                          ),
                                        ),
                                        const SizedBox(width: 4),
                                        const BlueTick(size: 17),
                                      ],
                                    ),
                                    if (ns.publicId.isNotEmpty)
                                      Text(
                                        '${tr('Student ID')}: ${ns.publicId}',
                                        maxLines: 1,
                                        softWrap: false,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          fontSize: 12,
                                          color: HamnaColors.textMuted,
                                        ),
                                      ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Text(
                            [
                              if (ns.ageYears != null)
                                '${tr('Age')}: ${ns.ageYears}',
                              if (ns.studyCategory != null)
                                tr(studyCategoryLabel(ns.studyCategory)),
                              if (ns.coursesLabel.isNotEmpty) ns.coursesLabel,
                              if (ns.preferredLanguage.isNotEmpty)
                                ns.preferredLanguage,
                              if (ns.country.isNotEmpty) ns.country,
                            ].join(' \u2022 '),
                            style: const TextStyle(
                              fontSize: 13,
                              color: HamnaColors.textMuted,
                            ),
                          ),
                          if (ns.localTime.isNotEmpty ||
                              ns.pakistanTime.isNotEmpty)
                            Text(
                              [
                                if (ns.localTime.isNotEmpty)
                                  '${tr('Student local time')}: ${ns.localTime}',
                                if (ns.pakistanTime.isNotEmpty)
                                  '${tr('Pakistan time')}: ${ns.pakistanTime}',
                              ].join(' \u2022 '),
                              style: const TextStyle(
                                fontSize: 13,
                                color: HamnaColors.textMuted,
                              ),
                            ),
                          const SizedBox(height: 10),
                          ElevatedButton(
                            onPressed:
                                ns.alreadyRequested ||
                                    (state.currentTeacherRequestBlockMessage ==
                                            null &&
                                        state.studentRequestsRemainingToday <=
                                            0)
                                ? null
                                : () async {
                                    final err = await state.sendStudentRequest(
                                      ns,
                                    );
                                    if (!context.mounted) return;
                                    showSnack(
                                      context,
                                      err ??
                                          'Request sent to ${ns.displayName}.',
                                      error: err != null,
                                    );
                                  },
                            child: Text(
                              tr(
                                ns.alreadyRequested
                                    ? 'Requested'
                                    : 'Send request',
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              const SectionTitle(title: 'New students (trial requests)'),
              if (trials.isEmpty)
                Text(
                  tr('No new student requests.'),
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
              for (final t in trials)
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Icon(
                              Icons.calendar_today,
                              color: HamnaColors.navy,
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '${state.userById(t.studentId).name} \u2022 ${t.course}',
                                    maxLines: 1,
                                    softWrap: false,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    '${fmtDate(t.dateTime)} ${fmtTime(t.dateTime)} \u2022 ${t.confirmationCode}',
                                    maxLines: 1,
                                    softWrap: false,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 13,
                                      color: HamnaColors.textMuted,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 10),
                        if (t.status == BookingStatus.pending)
                          ElevatedButton(
                            onPressed: () {
                              state.confirmTrial(t.id);
                              showSnack(context, 'Trial confirmed.');
                            },
                            child: Text(tr('Confirm')),
                          )
                        else if (t.status == BookingStatus.confirmed)
                          ElevatedButton(
                            onPressed: () async {
                              final err = await state.completeTrial(t.id);
                              if (context.mounted) {
                                showSnack(
                                  context,
                                  err ?? 'Trial completed. Admin notified.',
                                );
                              }
                            },
                            child: Text(tr('Trial completed')),
                          )
                        else
                          Align(
                            alignment: Alignment.centerLeft,
                            child: chip(t.status.name),
                          ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        );

        final body = Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
              child: SegmentedButton<int>(
                segments: [
                  ButtonSegment(value: 0, label: Text(tr('My Students'))),
                  ButtonSegment(value: 1, label: Text(tr('New Students'))),
                ],
                selected: {_tab},
                onSelectionChanged: (v) => setState(() => _tab = v.first),
              ),
            ),
            Expanded(child: _tab == 0 ? myPage : newPage),
          ],
        );
        if (!widget.standalone) return body;
        return Scaffold(
          appBar: AppBar(
            title: Text(tr(_tab == 0 ? 'My Students' : 'New Students')),
          ),
          body: SafeArea(child: body),
        );
      },
    );
  }

  Widget _studentCard(
    BuildContext context,
    AppState state,
    AppUser me,
    StudentProfile st,
  ) {
    final user = state.userById(st.userId);
    final classes = state
        .classesForStudent(st.userId)
        .where((c) => c.teacherId == me.id)
        .toList();
    final attended = classes
        .where((c) => c.attendance == AttendanceStatus.attended)
        .length;
    final feedback = state.feedbackForStudent(st.userId);
    return Card(
      child: ExpansionTile(
        leading: AvatarCircle(name: user.name, color: user.avatarColor),
        title: Row(
          children: [
            Flexible(
              child: Text(
                user.name,
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
            ),
            const SizedBox(width: 4),
            const BlueTick(size: 17),
          ],
        ),
        subtitle: Text(
          tr(
            '${st.course} • ${st.level} • Progress ${st.progressPercent.toStringAsFixed(0)}%',
          ),
        ),
        children: [
          ListTile(
            title: Text(
              'Course: ${st.course} (${courseCategoryLabel(st.course)})\n'
              '${st.studyCategory == null ? '' : '${tr('Study category')}: ${tr(studyCategoryLabel(st.studyCategory))}\n'}'
              '${tr('Courses / subjects wanted')}: ${st.displayWantedCourses.join(', ')}\n'
              'Level: ${st.level} • Age: ${st.age}\n'
              'Current surah: ${st.currentSurah} • Lessons: ${st.lessonsCompleted}\n'
              'Attendance: $attended attended of ${classes.length} classes'
              '${st.teacherSetFee == null ? '' : '\n${tr('Fee you set')}: \$${st.teacherSetFee!.toStringAsFixed(2)}/month${st.feeClassesPerWeek == null ? '' : ' • ${st.feeClassesPerWeek} classes/week'}'}',
            ),
            subtitle: Text(
              classes.isEmpty
                  ? 'No classes scheduled.'
                  : 'Schedule: ${classes.take(3).map((c) => '${fmtDate(c.dateTime)} ${fmtTime(c.dateTime)}').join(' • ')}',
            ),
          ),
          if (feedback.isNotEmpty)
            ListTile(
              title: Text(tr('Your feedback on this student')),
              subtitle: Text(
                feedback
                    .map((f) => '★ ${f.stars.toStringAsFixed(0)} — ${f.text}')
                    .join('\n'),
              ),
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
            child: Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    icon: const Icon(Icons.chat_bubble_outline),
                    label: Text(tr('Message')),
                    onPressed: () async {
                      final activationBlock = state.teacherChatBlockMessage(
                        me.id,
                      );
                      if (activationBlock != null) {
                        showSnack(context, activationBlock, error: true);
                        return;
                      }
                      final ok = await showConfirm(
                        context,
                        'Start chat',
                        'Starting a new chat costs ${state.chatOpeningCost} points. '
                            'Your balance is ${state.pointsBalance ?? 0} points. '
                            'If this chat is already open, no points are charged. '
                            'You can send ${state.chatMessageLimit} messages until the student replies; students have no limit.',
                      );
                      if (ok != true || !context.mounted) return;
                      try {
                        final conv = await state.openConversationBackend(
                          st.userId,
                          user.name,
                        );
                        if (context.mounted) {
                          pushScreen(
                            context,
                            ChatDetailScreen(conversationId: conv.id),
                          );
                        }
                      } catch (e) {
                        if (context.mounted) {
                          showSnack(context, '$e', error: true);
                        }
                      }
                    },
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: OutlinedButton.icon(
                    icon: const Icon(Icons.rate_review_outlined),
                    label: Text(tr('Give feedback')),
                    onPressed: () => _feedbackDialog(context, me, st),
                  ),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
            child: OutlinedButton.icon(
              icon: const Icon(Icons.attach_money),
              label: Text(tr('Set student fee')),
              onPressed: () =>
                  showTeacherFeeDialog(context, teacher: me, student: user),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _feedbackDialog(
    BuildContext context,
    AppUser me,
    StudentProfile st,
  ) async {
    var stars = 5.0;
    final ctrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => AlertDialog(
          title: Text(
            tr('Feedback — ${AppState.instance.userById(st.userId).name}'),
          ),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  for (var i = 1; i <= 5; i++)
                    IconButton(
                      icon: Icon(
                        i <= stars ? Icons.star : Icons.star_border,
                        color: HamnaColors.gold,
                      ),
                      onPressed: () => setLocal(() => stars = i.toDouble()),
                    ),
                ],
              ),
              TextField(
                controller: ctrl,
                maxLines: 3,
                decoration: InputDecoration(
                  labelText: tr('Written feedback (no contact details)'),
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: Text(tr('Cancel')),
            ),
            ElevatedButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: Text(tr('Save feedback')),
            ),
          ],
        ),
      ),
    );
    if (ok == true) {
      final saved = AppState.instance.addStudentFeedback(
        teacherId: me.id,
        studentId: st.userId,
        stars: stars,
        text: ctrl.text.trim(),
      );
      if (context.mounted) {
        showSnack(
          context,
          saved
              ? 'Feedback saved.'
              : 'Feedback not saved — remove contact details and add text.',
          error: !saved,
        );
      }
    }
    ctrl.dispose();
  }
}
