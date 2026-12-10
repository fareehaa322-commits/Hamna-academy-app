// Teachers list (approved teachers only) + StudentsScreen for teachers.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'booking_screen.dart';
import 'chat_detail_screen.dart';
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

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<TeacherProfile> _filtered(AppState state) {
    var list = state.filterTeachers(
      query: _query,
      country: _countryFilter,
      language: _languageFilter,
      gender: _genderFilter,
      course: _courseFilter,
    );
    if (_kidsOnly) {
      list = list
          .where(
            (t) => t.courses.any(
              (c) =>
                  c.toLowerCase().contains('kids') ||
                  c.toLowerCase().contains('qaida') ||
                  c.toLowerCase().contains('children'),
            ),
          )
          .toList();
    }
    if (_query.trim().isNotEmpty) {
      final q = _query.trim().toLowerCase();
      list = list
          .where(
            (t) =>
                state.userById(t.userId).name.toLowerCase().contains(q) ||
                t.courses.any((c) => c.toLowerCase().contains(q)),
          )
          .toList();
    }
    // Rank by plan: $20+ (blue tick) first, then Starter, then others.
    list.sort((a, b) {
      double fee(TeacherProfile t) =>
          state.teacherAppSubscription(t.userId)?.monthlyFee ?? 0;
      return fee(b).compareTo(fee(a));
    });
    return list;
  }

  Widget _filterDropdown(
    String label,
    String value,
    List<String> options,
    ValueChanged<String> onChanged,
  ) {
    return Expanded(
      child: DropdownButtonFormField<String>(
        initialValue: value,
        isExpanded: true,
        decoration: InputDecoration(labelText: label, isDense: true),
        items: options
            .map((o) => DropdownMenuItem(value: o, child: Text(o)))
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
                  Text('Browse Teachers', style: hamnaHeading(24)),
                  const SizedBox(height: 2),
                  const Text(
                    'Choose a qualified tutor for you',
                    style: TextStyle(color: HamnaColors.textMuted),
                  ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 10),
              child: TextField(
                controller: _searchCtrl,
                decoration: const InputDecoration(
                  hintText: 'Search by name or subject...',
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
                    label: const Text('All'),
                    selected: _genderFilter == 'All' && !_kidsOnly,
                    onSelected: (_) => setState(() {
                      _genderFilter = 'All';
                      _kidsOnly = false;
                    }),
                  ),
                  ChoiceChip(
                    label: const Text('Male'),
                    selected: _genderFilter == 'Male' && !_kidsOnly,
                    onSelected: (_) => setState(() {
                      _genderFilter = 'Male';
                      _kidsOnly = false;
                    }),
                  ),
                  ChoiceChip(
                    label: const Text('Female'),
                    selected: _genderFilter == 'Female' && !_kidsOnly,
                    onSelected: (_) => setState(() {
                      _genderFilter = 'Female';
                      _kidsOnly = false;
                    }),
                  ),
                  ChoiceChip(
                    label: const Text('Kids'),
                    selected: _kidsOnly,
                    onSelected: (_) => setState(() => _kidsOnly = true),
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
                        label: Text(c),
                        selected: _courseFilter == c,
                        onSelected: (_) => setState(() => _courseFilter = c),
                      ),
                    ),
                ],
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
              child: Row(
                children: [
                  _filterDropdown(
                    'Country',
                    _countryFilter,
                    [
                      'All',
                      ...{
                        for (final t in state.teachers)
                          state.userById(t.userId).country,
                      },
                    ],
                    (v) => setState(() => _countryFilter = v),
                  ),
                  const SizedBox(width: 8),
                  _filterDropdown(
                    'Language',
                    _languageFilter,
                    ['All', ...kTeachingLanguages],
                    (v) => setState(() => _languageFilter = v),
                  ),
                  const SizedBox(width: 8),
                  _filterDropdown('Gender', _genderFilter, [
                    'All',
                    'Male',
                    'Female',
                  ], (v) => setState(() => _genderFilter = v)),
                ],
              ),
            ),
            Expanded(
              child: teachers.isEmpty
                  ? const Center(
                      child: Text(
                        'No teachers match your search.',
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
                                                    fontWeight:
                                                        FontWeight.w700,
                                                    color: HamnaColors.navy,
                                                  ),
                                                ),
                                              ),
                                              if (state
                                                  .isTeacherVerified(t.userId))
                                                Padding(
                                                  padding:
                                                      const EdgeInsets.only(left: 4),
                                                  child: Icon(Icons.verified,
                                                      size: 18,
                                                      color: state.isBlueTickTeacher(t.userId)
                                                          ? const Color(0xFF1D9BF0)
                                                          : Colors.white),
                                                ),
                                            ],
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
                                                '${t.rating.toStringAsFixed(1)} (${t.reviewsCount})',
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
                                    Text(
                                      '\$${t.monthlyFee.toStringAsFixed(0)}/mo',
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w800,
                                        color: HamnaColors.navy,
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
                                  '${user.country} • ${user.gender} • ${t.experienceYears} years experience • ${t.languages.join(', ')}',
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
                                        child: const Text('View profile'),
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
                                        child: const Text('Book Trial'),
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
          appBar: AppBar(title: const Text('Browse Teachers')),
          body: SafeArea(child: body),
        );
      },
    );
  }
}

// --- StudentsScreen: teacher's assigned students (FINAL spec section 7). ---
class StudentsScreen extends StatelessWidget {
  const StudentsScreen({super.key, this.standalone = false});

  final bool standalone;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null || me.role != Role.teacher) {
          return const Center(child: Text('Teacher account required.'));
        }
        final mine = state.students
            .where((st) => st.teacherId == me.id)
            .toList();
        final trials = state.trialsForTeacher(me.id);
        final body = SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SectionTitle(title: 'My Students'),
              if (mine.isEmpty)
                const Text(
                  'No students assigned yet.',
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
              for (final st in mine) _studentCard(context, state, me, st),
              const SectionTitle(title: 'New students (trial requests)'),
              if (trials.isEmpty)
                const Text(
                  'No new student requests.',
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
              for (final t in trials)
                Card(
                  child: ListTile(
                    leading: const Icon(
                      Icons.calendar_today,
                      color: HamnaColors.navy,
                    ),
                    title: Text(
                      '${state.userById(t.studentId).name} • ${t.course}',
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(
                      '${fmtDate(t.dateTime)} ${fmtTime(t.dateTime)} • ${t.confirmationCode}',
                    ),
                    trailing: t.status == BookingStatus.pending
                        ? ElevatedButton(
                            onPressed: () {
                              state.confirmTrial(t.id);
                              showSnack(context, 'Trial confirmed.');
                            },
                            child: const Text('Confirm'),
                          )
                        : chip(t.status.name),
                  ),
                ),
            ],
          ),
        );
        if (!standalone) return body;
        return Scaffold(
          appBar: AppBar(title: const Text('My Students')),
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
        title: Text(
          user.name,
          style: const TextStyle(fontWeight: FontWeight.w700),
        ),
        subtitle: Text(
          '${st.course} • ${st.level} • Progress ${st.progressPercent.toStringAsFixed(0)}%',
        ),
        children: [
          ListTile(
            title: Text(
              'Course: ${st.course} (${courseCategoryLabel(st.course)})\n'
              'Level: ${st.level} • Age: ${st.age}\n'
              'Current surah: ${st.currentSurah} • Lessons: ${st.lessonsCompleted}\n'
              'Attendance: $attended attended of ${classes.length} classes\n'
              'Fee: ${money(state.effectiveFeeFor(st.userId, me.id))}/month',
            ),
            subtitle: Text(
              classes.isEmpty
                  ? 'No classes scheduled.'
                  : 'Schedule: ${classes.take(3).map((c) => '${fmtDate(c.dateTime)} ${fmtTime(c.dateTime)}').join(' • ')}',
            ),
          ),
          if (feedback.isNotEmpty)
            ListTile(
              title: const Text('Your feedback on this student'),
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
                    label: const Text('Message'),
                    onPressed: () async {
                      final ok = await showConfirm(
                        context,
                        'Start chat',
                        'Starting a new chat costs ${state.chatOpeningCost} points. '
                            'Your balance is ${state.pointsBalance ?? 0} points. '
                            'If this chat is already open, no points are charged. '
                            'Each chat allows ${state.chatMessageLimit} messages.',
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
                    label: const Text('Give feedback'),
                    onPressed: () => _feedbackDialog(context, me, st),
                  ),
                ),
              ],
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
            'Feedback — ${AppState.instance.userById(st.userId).name}',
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
                decoration: const InputDecoration(
                  labelText: 'Written feedback (no contact details)',
                ),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Save feedback'),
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
