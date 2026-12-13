// Separate detail page for a new (unassigned) student, opened by tapping
// the student card in the New Students list. Shows ID, name, profile
// picture, course studying, age, country, language and timing.
// Never shows email, phone number or fee.
import 'dart:typed_data';

import 'package:flutter/material.dart';

import '../app_state.dart';
import '../localization.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

/// Student profile picture with initials fallback (blank names fall back
/// to the student ID, so the circle is never empty).
class StudentAvatar extends StatelessWidget {
  final NewStudentListing student;
  final double radius;
  const StudentAvatar({super.key, required this.student, this.radius = 24});

  @override
  Widget build(BuildContext context) {
    final path = student.profilePicturePath?.trim() ?? '';
    if (path.startsWith('http')) {
      return CircleAvatar(
        radius: radius,
        backgroundColor: HamnaColors.navy,
        backgroundImage: NetworkImage(path),
        onBackgroundImageError: (_, __) {},
        child: _initials(),
      );
    }
    if (path.isEmpty) {
      return CircleAvatar(
        radius: radius,
        backgroundColor: const Color(0xFF0B6B3A),
        child: _initials(),
      );
    }
    return FutureBuilder<Uint8List?>(
      future: AppState.instance.studentPhotoBytes(path),
      builder: (context, snap) {
        final bytes = snap.data;
        return CircleAvatar(
          radius: radius,
          backgroundColor: const Color(0xFF0B6B3A),
          backgroundImage: bytes == null ? null : MemoryImage(bytes),
          child: bytes == null ? _initials() : null,
        );
      },
    );
  }

  Widget _initials() {
    final name = student.displayName;
    final initials = name
        .split(' ')
        .where((w) => w.isNotEmpty)
        .take(2)
        .map((w) => w[0])
        .join()
        .toUpperCase();
    return Text(
      initials.isEmpty ? 'S' : initials,
      style: TextStyle(
        color: Colors.white,
        fontWeight: FontWeight.w700,
        fontSize: radius * 0.7,
      ),
    );
  }
}

class NewStudentDetailScreen extends StatelessWidget {
  final NewStudentListing student;
  const NewStudentDetailScreen({super.key, required this.student});

  Widget _row(IconData icon, String label, String value) {
    if (value.trim().isEmpty) return const SizedBox.shrink();
    return Card(
      child: ListTile(
        leading: Icon(icon, color: HamnaColors.navy),
        title: Text(
          tr(label),
          style: const TextStyle(color: HamnaColors.textMuted, fontSize: 13),
        ),
        subtitle: Text(
          tr(value),
          style: const TextStyle(
            fontWeight: FontWeight.w700,
            fontSize: 16,
            color: Colors.black87,
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final ns = student;
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final gender = ns.preferredTeacherGender.trim().toLowerCase();
        return Scaffold(
          appBar: AppBar(title: Text(tr('Student details'))),
          body: SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Center(child: StudentAvatar(student: ns, radius: 48)),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Flexible(
                        child: Text(
                          ns.displayName,
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                      const SizedBox(width: 6),
                      const BlueTick(size: 22),
                    ],
                  ),
                  if (ns.publicId.isNotEmpty)
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          '${tr('Student ID')}: ${ns.publicId}',
                          style: const TextStyle(color: HamnaColors.textMuted),
                        ),
                        const SizedBox(width: 4),
                        const BlueTick(size: 15),
                      ],
                    ),
                  const SizedBox(height: 16),
                  _row(Icons.badge_outlined, 'Student ID', ns.publicId),
                  _row(
                    Icons.category_outlined,
                    'Study category',
                    tr(studyCategoryLabel(ns.studyCategory)),
                  ),
                  _row(
                    Icons.school_outlined,
                    'What they want to study',
                    ns.coursesLabel,
                  ),
                  _row(
                    Icons.menu_book_outlined,
                    'Courses / subjects wanted',
                    ns.coursesLabel,
                  ),
                  _row(
                    Icons.cake_outlined,
                    'Age',
                    ns.ageYears == null ? '' : '${ns.ageYears}',
                  ),
                  _row(Icons.public, 'Country', ns.country),
                  _row(Icons.language, 'Language', ns.preferredLanguage),
                  _row(Icons.schedule, 'Preferred timing', ns.preferredTiming),
                  _row(Icons.access_time, 'Timezone', ns.timezone),
                  _row(
                    Icons.schedule,
                    'Student local time',
                    ns.localTime.isEmpty
                        ? ''
                        : '${ns.localTime}${ns.timezone.isEmpty ? '' : ' (${ns.timezone})'}',
                  ),
                  _row(
                    Icons.access_time_filled,
                    'Pakistan time',
                    ns.pakistanTime,
                  ),
                  _row(
                    Icons.person_outline,
                    'Preferred teacher type',
                    gender == 'male'
                        ? 'Male'
                        : gender == 'female'
                        ? 'Female'
                        : '',
                  ),
                  _row(
                    Icons.calendar_today_outlined,
                    'Joined',
                    ns.createdAt == null ? '' : fmtDate(ns.createdAt!),
                  ),
                  const SizedBox(height: 16),
                  ElevatedButton(
                    onPressed:
                        ns.alreadyRequested ||
                                    (state.currentTeacherRequestBlockMessage ==
                                            null &&
                                        state.studentRequestsRemainingToday <= 0)
                        ? null
                        : () async {
                            final err = await state.sendStudentRequest(ns);
                            if (!context.mounted) return;
                            showSnack(
                              context,
                              err ?? 'Request sent to ${ns.displayName}.',
                              error: err != null,
                            );
                          },
                    child: Text(
                      tr(ns.alreadyRequested ? 'Requested' : 'Send request'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}
