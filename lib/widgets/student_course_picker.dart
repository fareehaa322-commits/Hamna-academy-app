// Student signup, first question: Quran & Islamic Education, School
// Education, or Both — then one or more courses/subjects (2, 3 or
// more are fine). Used by registration, Google profile completion
// and profile edit so every route asks exactly the same thing.
// Course names stay in English (existing app pattern); the category
// and all guidance are translated into the app's 4 languages.
import 'package:flutter/material.dart';

import '../localization.dart';
import '../models.dart';

class StudentCoursePicker extends StatelessWidget {
  final String? category;
  final Set<String> selected;
  final void Function(String? category, Set<String> selected) onChanged;
  const StudentCoursePicker({
    super.key,
    required this.category,
    required this.selected,
    required this.onChanged,
  });

  static const _options = [
    (
      kStudyIslamic,
      Icons.menu_book_outlined,
      'Quran & Islamic Education',
      'Quran, Tajweed, Hifz and Islamic studies',
    ),
    (
      kStudySchool,
      Icons.school_outlined,
      'School Education',
      'School subjects such as Mathematics, English and Science',
    ),
    (
      kStudyBoth,
      Icons.library_books_outlined,
      'Both',
      'Quran & Islamic Education and school subjects together',
    ),
  ];

  void _pickCategory(String value) {
    // Keep choices that still belong to the new category only.
    final allowed = coursesForStudyCategory(value).toSet();
    onChanged(value, selected.where(allowed.contains).toSet());
  }

  Widget _chips(List<String> courses) => Wrap(
    spacing: 8,
    runSpacing: 4,
    children: courses.map((c) {
      return FilterChip(
        label: Text(c),
        selected: selected.contains(c),
        onSelected: (v) {
          final next = {...selected};
          if (v) {
            next.add(c);
          } else {
            next.remove(c);
          }
          onChanged(category, next);
        },
      );
    }).toList(),
  );

  Widget _group(String title, List<String> courses) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      const SizedBox(height: 12),
      Text(tr(title), style: const TextStyle(fontWeight: FontWeight.w700)),
      const SizedBox(height: 8),
      _chips(courses),
    ],
  );

  @override
  Widget build(BuildContext context) {
    final chosen = orderedWantedCourses(selected);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          tr('What would you like to study?'),
          style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 4),
        Text(
          tr('Choose one option, then select one or more courses or subjects.'),
          style: const TextStyle(fontSize: 12, color: Colors.grey),
        ),
        const SizedBox(height: 8),
        RadioGroup<String>(
          groupValue: category,
          onChanged: (v) {
            if (v != null) _pickCategory(v);
          },
          child: Column(
            children: [
              for (final (value, icon, title, body) in _options)
                Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: RadioListTile<String>(
                    value: value,
                    secondary: Icon(icon),
                    title: Text(
                      tr(title),
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(tr(body)),
                  ),
                ),
            ],
          ),
        ),
        if (category == null)
          Text(
            tr('Please choose what you would like to study first.'),
            style: const TextStyle(fontSize: 12, color: Colors.grey),
          )
        else ...[
          Text(
            tr('Select one or more — you can choose 2, 3 or more.'),
            style: const TextStyle(fontSize: 12, color: Colors.grey),
          ),
          if (category != kStudySchool)
            _group('Quran & Islamic Education', kCourses),
          if (category != kStudyIslamic)
            _group('School subjects', kGeneralSubjects),
          const SizedBox(height: 12),
          Text(
            tr('Your selected courses / subjects'),
            style: const TextStyle(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 4),
          Text(
            chosen.isEmpty
                ? tr('No course or subject selected yet.')
                : chosen.join(', '),
          ),
        ],
      ],
    );
  }
}

/// Error text for an incomplete choice, or null when it is valid.
String? studentCourseSelectionError(String? category, Set<String> selected) {
  if (studyCategoryOrNull(category) == null) {
    return 'Please choose Quran & Islamic Education, School Education or Both.';
  }
  if (!isValidStudentCourseSelection(category, selected)) {
    return 'Please select at least one course or subject.';
  }
  return null;
}

/// Ask the student to confirm the category and every course/subject
/// before the account is created / saved.
Future<bool> confirmStudentCourseSelection(
  BuildContext context,
  String? category,
  Set<String> selected,
) async {
  final chosen = orderedWantedCourses(selected);
  final ok = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      title: Text(tr('Confirm your selection')),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            tr(studyCategoryLabel(category)),
            style: const TextStyle(fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 8),
          for (final c in chosen)
            Padding(
              padding: const EdgeInsets.only(bottom: 4),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(Icons.check_circle_outline, size: 18),
                  const SizedBox(width: 8),
                  Expanded(child: Text(c)),
                ],
              ),
            ),
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(ctx, false),
          child: Text(tr('Change selection')),
        ),
        ElevatedButton(
          onPressed: () => Navigator.pop(ctx, true),
          child: Text(tr('Confirm')),
        ),
      ],
    ),
  );
  return ok == true;
}
