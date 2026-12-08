// Teachers list (approved teachers only) + StudentsScreen for teachers.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'teacher_detail_screen.dart';

class TeachersScreen extends StatefulWidget {
  const TeachersScreen({super.key});

  @override
  State<TeachersScreen> createState() => _TeachersScreenState();
}

class _TeachersScreenState extends State<TeachersScreen> {
  final _searchCtrl = TextEditingController();
  String _query = '';
  String _courseFilter = 'All';

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  List<TeacherProfile> _filtered(AppState state) {
    final q = _query.trim().toLowerCase();
    return state.teachers.where((t) {
      if (t.status != TeacherStatus.approved) return false;
      final user = state.userById(t.userId);
      final matchesQuery = q.isEmpty ||
          user.name.toLowerCase().contains(q) ||
          t.courses.any((c) => c.toLowerCase().contains(q));
      final matchesCourse =
          _courseFilter == 'All' || t.courses.contains(_courseFilter);
      return matchesQuery && matchesCourse;
    }).toList();
  }

  Widget _stars(double rating) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: List.generate(5, (i) {
        final filled = rating >= i + 1;
        final half = !filled && rating > i;
        return Icon(
          filled
              ? Icons.star
              : half
                  ? Icons.star_half
                  : Icons.star_border,
          size: 16,
          color: HamnaColors.gold,
        );
      }),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final teachers = _filtered(state);
        return Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
              child: TextField(
                controller: _searchCtrl,
                decoration: const InputDecoration(
                  hintText: 'Search by name or course',
                  prefixIcon: Icon(Icons.search),
                ),
                onChanged: (v) => setState(() => _query = v),
              ),
            ),
            SizedBox(
              height: 44,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                children: [
                  for (final c in ['All', ...kCourses])
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: ChoiceChip(
                        label: Text(c),
                        selected: _courseFilter == c,
                        onSelected: (_) =>
                            setState(() => _courseFilter = c),
                      ),
                    ),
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
                                        radius: 26),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            user.name,
                                            style: const TextStyle(
                                              fontSize: 16,
                                              fontWeight: FontWeight.w700,
                                              color: HamnaColors.navy,
                                            ),
                                          ),
                                          Row(
                                            children: [
                                              _stars(t.rating),
                                              const SizedBox(width: 6),
                                              Text(
                                                '${t.rating.toStringAsFixed(1)} (${t.reviewsCount})',
                                                style: const TextStyle(
                                                    fontSize: 12,
                                                    color: HamnaColors
                                                        .textMuted),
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
                                  children:
                                      t.courses.map((c) => chip(c)).toList(),
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  t.timings.join(' • '),
                                  style: const TextStyle(
                                      fontSize: 12,
                                      color: HamnaColors.textMuted),
                                ),
                                const SizedBox(height: 10),
                                SizedBox(
                                  width: double.infinity,
                                  child: OutlinedButton.icon(
                                    onPressed: () {
                                      Navigator.of(context).push(
                                        MaterialPageRoute(
                                          builder: (_) => TeacherDetailScreen(
                                              teacherUserId: t.userId),
                                        ),
                                      );
                                    },
                                    icon: const Icon(Icons.visibility),
                                    label: const Text('View profile'),
                                  ),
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
      },
    );
  }
}

// --- StudentsScreen: shown to teachers instead of TeachersScreen. ---
class StudentsScreen extends StatelessWidget {
  const StudentsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null) {
          return const Center(child: Text('Please sign in.'));
        }
        final mine = state.students
            .where((s) => s.teacherId == me.id)
            .toList();
        if (mine.isEmpty) {
          return const Center(
            child: Text(
              'No students assigned yet.',
              style: TextStyle(color: HamnaColors.textMuted),
            ),
          );
        }
        return ListView.builder(
          padding: const EdgeInsets.all(16),
          itemCount: mine.length,
          itemBuilder: (context, i) {
            final s = mine[i];
            final user = state.userById(s.userId);
            return Card(
              child: ListTile(
                leading: AvatarCircle(
                    name: user.name, color: user.avatarColor),
                title: Text(user.name,
                    style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('${s.course} • ${s.level} • ${s.lessonsCompleted} lessons'),
                    const SizedBox(height: 6),
                    LinearProgressIndicator(
                      value: s.progressPercent / 100,
                      backgroundColor: HamnaColors.cardBorder,
                      color: HamnaColors.gold,
                    ),
                    const SizedBox(height: 4),
                    Text('${s.progressPercent.toStringAsFixed(0)}% complete',
                        style: const TextStyle(fontSize: 12)),
                  ],
                ),
                isThreeLine: true,
                trailing:
                    const Icon(Icons.chevron_right, color: HamnaColors.navy),
                onTap: () {
                  showDialog<void>(
                    context: context,
                    builder: (ctx) => AlertDialog(
                      title: Text(user.name),
                      content: Column(
                        mainAxisSize: MainAxisSize.min,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Course: ${s.course}'),
                          Text('Level: ${s.level}'),
                          Text('Age: ${s.age}'),
                          Text('Current surah: ${s.currentSurah}'),
                          Text('Lessons completed: ${s.lessonsCompleted}'),
                          Text(
                              'Progress: ${s.progressPercent.toStringAsFixed(0)}%'),
                          const SizedBox(height: 8),
                          LinearProgressIndicator(
                            value: s.progressPercent / 100,
                            backgroundColor: HamnaColors.cardBorder,
                            color: HamnaColors.gold,
                          ),
                        ],
                      ),
                      actions: [
                        ElevatedButton(
                          onPressed: () => Navigator.pop(ctx),
                          child: const Text('Close'),
                        ),
                      ],
                    ),
                  );
                },
              ),
            );
          },
        );
      },
    );
  }
}
