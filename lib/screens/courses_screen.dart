// HAMNA Academy — Courses screen.
import 'package:flutter/material.dart';
import '../localization.dart';
import '../models.dart';
import '../app_state.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'teacher_detail_screen.dart';

const Map<String, String> _courseDescriptions = {
  'Noorani Qaida':
      'Learn the Arabic alphabet, joining letters and basic reading rules — the first step for beginners.',
  'Quran Reading':
      'Fluent Quran reading (Nazra) with correct pronunciation, for learners who know the basics.',
  'Quran with Tajweed':
      'Recite the Quran beautifully with full Tajweed rules, makharij and fluency.',
  'Hifz-ul-Quran':
      'Memorise the Holy Quran with a structured Sabaq, Sabqi and Manzil programme.',
  'Quran Memorization':
      'A focused memorisation track for selected Surahs and Juz, at your own pace.',
  'Islamic Studies':
      'Aqeedah, Fiqh, Seerah and Islamic manners for children and adults.',
  'Daily Duas':
      'Essential daily duas and supplications with meanings, for kids and families.',
  'Basic Arabic':
      'Foundations of Arabic — vocabulary, simple sentences and reading, to support Quran learning.',
  'Arabic Language':
      'Learn to speak, read and write Arabic — vocabulary, conversation and grammar for all levels.',
  'Quran Translation (Tarjuma)':
      'Word-by-word and full translation of the Holy Quran. Taught by Aalim teachers only.',
  'Tafseer':
      'Explanation and commentary of the Holy Quran. Taught by Aalim teachers only.',
  'Hadith':
      'Study of the sayings and Sunnah of the Prophet Muhammad ﷺ. Taught by Aalim teachers only.',
  'Fiqh':
      'Islamic jurisprudence — prayer, fasting, zakat and daily rulings. Taught by Aalim teachers only.',
  'Seerah':
      'Life of the Prophet Muhammad ﷺ. Taught by Aalim teachers only.',
  'Aqeedah':
      'Islamic beliefs and creed. Taught by Aalim teachers only.',
  'Arabic Grammar (Sarf & Nahw)':
      'Arabic morphology and syntax to understand the Quran. Taught by Aalim teachers only.',
  'Uloom-ul-Quran':
      'Quranic sciences — revelation, compilation and principles of Tafseer. Taught by Aalim teachers only.',
};

class CoursesScreen extends StatelessWidget {
  const CoursesScreen({super.key});

  void _showTeachers(BuildContext context, String course) {
    final teachers = AppState.instance.teachers
        .where((t) =>
            t.status == TeacherStatus.approved &&
            t.courses.contains(course))
        .toList();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(course,
                  style: const TextStyle(
                      fontSize: 18, fontWeight: FontWeight.w800)),
              const SizedBox(height: 4),
              Text(_courseDescriptions[course] ?? '',
                  style: const TextStyle(color: Colors.grey)),
              const SizedBox(height: 12),
              Text(tr('Approved teachers for this course'),
                  style: TextStyle(fontWeight: FontWeight.w700)),
              const SizedBox(height: 8),
              if (teachers.isEmpty)
                Text(tr('No approved teachers for this course yet.'),
                    style: TextStyle(color: Colors.grey))
              else
                for (final t in teachers)
                  Card(
                    child: ListTile(
                      leading: AvatarCircle(
                          name: AppState.instance.userById(t.userId).name,
                          color: AppState.instance
                              .userById(t.userId)
                              .avatarColor),
                      title: Text(
                          AppState.instance.userById(t.userId).name,
                          style: const TextStyle(
                              fontWeight: FontWeight.w700)),
                      subtitle: Text(tr('${t.experienceYears} yrs experience • \$${t.monthlyFee.toStringAsFixed(0)}/month • ${t.rating} ★')),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () {
                        Navigator.pop(ctx);
                        Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => TeacherDetailScreen(
                                teacherUserId: t.userId),
                          ),
                        );
                      },
                    ),
                  ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        return Scaffold(
          appBar: AppBar(title: Text(tr('Courses'))),
          body: ListView.builder(
            padding: const EdgeInsets.all(12),
            itemCount: kCourses.length,
            itemBuilder: (context, i) {
              final course = kCourses[i];
              final count = AppState.instance.teachers
                  .where((t) =>
                      t.status == TeacherStatus.approved &&
                      t.courses.contains(course))
                  .length;
              return Card(
                child: ListTile(
                  leading: const CircleAvatar(
                    backgroundColor: HamnaColors.goldSoft,
                    child: Icon(Icons.menu_book, color: HamnaColors.navy),
                  ),
                  title: Text(course,
                      style: const TextStyle(fontWeight: FontWeight.w700)),
                  subtitle: Text(
                    '${_courseDescriptions[course] ?? ''}\n$count teacher${count == 1 ? '' : 's'}',
                  ),
                  isThreeLine: true,
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => _showTeachers(context, course),
                ),
              );
            },
          ),
        );
      },
    );
  }
}
