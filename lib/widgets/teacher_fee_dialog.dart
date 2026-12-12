// Teacher fee selection (2026-12-12): the teacher records the fee
// discussed/confirmed with one student -- how many dollars, what the
// student wants to study, and the classes per week. Used from chat
// (where the fee is discussed) and from My Students. The fee is live
// ONLY after the backend RPC accepts it; a server refusal is shown
// as-is and nothing changes locally. Students never see this dialog.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../localization.dart';
import '../models.dart';
import 'common.dart';

/// Course options for the selector: the full catalogue, plus any
/// admin-added name the student asked for that this build does not
/// know yet (it still resolves to a backend course row).
List<String> teacherFeeCourseOptions(List<String> wanted) => [
  ...kAllCourses,
  ...wanted.where((c) => c.trim().isNotEmpty && !kAllCourses.contains(c)),
];

/// Default course: the course of an existing fee stays selected (an
/// edit must not silently switch the student), otherwise the first
/// course the student asked to study.
String teacherFeeDefaultCourse(StudentProfile? profile, List<String> wanted) {
  final options = teacherFeeCourseOptions(wanted);
  if (profile != null &&
      profile.assignmentBackendId != null &&
      options.contains(profile.course)) {
    return profile.course;
  }
  for (final c in wanted) {
    if (options.contains(c)) return c;
  }
  if (profile != null && options.contains(profile.course)) {
    return profile.course;
  }
  return options.first;
}

Future<void> showTeacherFeeDialog(
  BuildContext context, {
  required AppUser teacher,
  required AppUser student,

  /// What the student asked to study, when the caller knows it fresher
  /// than the local profile (chat counterpart). Empty = local profile.
  List<String> wantedCourses = const [],
}) async {
  final state = AppState.instance;
  final profile = state.students
      .where((s) => s.userId == student.id)
      .firstOrNull;
  final wanted = wantedCourses.isNotEmpty
      ? wantedCourses
      : (profile?.displayWantedCourses ?? const <String>[]);
  var course = teacherFeeDefaultCourse(profile, wanted);
  var classesPerWeek = profile?.feeClassesPerWeek ?? 4;
  if (!kClassesPerWeekOptions.contains(classesPerWeek)) classesPerWeek = 4;
  final feeCtrl = TextEditingController(
    // Only a fee this teacher really set is prefilled -- never a
    // standard price, a plan or the teacher's profile fee.
    text: profile?.teacherSetFee == null
        ? ''
        : profile!.teacherSetFee!.toStringAsFixed(2),
  );
  var busy = false;
  String? error;

  await showDialog<void>(
    context: context,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setLocal) => AlertDialog(
        title: Text(tr('Set student fee')),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                tr(
                  'Add the fee confirmed with ${student.name} and what '
                  'they want to study. It goes live only after the '
                  'server saves it, and you can change it later.',
                ),
              ),
              if (wanted.isNotEmpty) ...[
                const SizedBox(height: 10),
                Text(
                  '${tr('Courses / subjects wanted')}: ${wanted.join(', ')}',
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
              ],
              const SizedBox(height: 14),
              DropdownButtonFormField<String>(
                initialValue: course,
                isExpanded: true,
                decoration: InputDecoration(
                  labelText: tr('What the student wants to study'),
                ),
                items: [
                  for (final c in teacherFeeCourseOptions(wanted))
                    DropdownMenuItem(
                      value: c,
                      child: Text(
                        tr(c),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                ],
                onChanged: busy
                    ? null
                    : (v) => setLocal(() => course = v ?? course),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: feeCtrl,
                enabled: !busy,
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                ),
                decoration: InputDecoration(
                  labelText: tr('Confirmed monthly fee (USD \$)'),
                  prefixText: '\$ ',
                ),
              ),
              const SizedBox(height: 12),
              DropdownButtonFormField<int>(
                initialValue: classesPerWeek,
                isExpanded: true,
                decoration: InputDecoration(labelText: tr('Classes per week')),
                items: [
                  for (final n in kClassesPerWeekOptions)
                    DropdownMenuItem(
                      value: n,
                      child: Text(tr('$n classes/week')),
                    ),
                ],
                onChanged: busy
                    ? null
                    : (v) =>
                          setLocal(() => classesPerWeek = v ?? classesPerWeek),
              ),
              if (error != null) ...[
                const SizedBox(height: 12),
                Text(
                  error!,
                  style: TextStyle(color: Theme.of(ctx).colorScheme.error),
                ),
              ],
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: busy ? null : () => Navigator.pop(ctx),
            child: Text(tr('Cancel')),
          ),
          ElevatedButton(
            onPressed: busy
                ? null
                : () async {
                    final fee = double.tryParse(
                      feeCtrl.text.trim().replaceAll(',', ''),
                    );
                    if (!isValidTeacherSetFee(fee)) {
                      setLocal(
                        () => error =
                            'Enter the confirmed monthly fee in dollars '
                            '(at least \$${kMinTeacherSetFeeUsd.toStringAsFixed(2)}).',
                      );
                      return;
                    }
                    setLocal(() {
                      busy = true;
                      error = null;
                    });
                    try {
                      await state.setStudentFeeBackend(
                        teacherId: teacher.id,
                        studentId: student.id,
                        course: course,
                        feeUsd: fee!,
                        classesPerWeek: classesPerWeek,
                      );
                      if (!ctx.mounted) return;
                      Navigator.pop(ctx);
                      if (context.mounted) {
                        showSnack(
                          context,
                          'Fee set: \$${fee.toStringAsFixed(2)}/month for '
                          '${student.name} — $course, $classesPerWeek '
                          'classes/week. Live now.',
                        );
                      }
                    } catch (e) {
                      // Honest server reason, dialog stays open, and
                      // nothing was changed locally.
                      if (ctx.mounted) {
                        setLocal(() {
                          busy = false;
                          error = e is StateError ? e.message : '$e';
                        });
                      }
                    }
                  },
            child: Text(tr(busy ? 'Saving…' : 'Set fee — live now')),
          ),
        ],
      ),
    ),
  );
  feeCtrl.dispose();
}
