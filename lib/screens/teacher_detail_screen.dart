// Teacher detail: profile, reviews, free-trial booking and subscription.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'booking_screen.dart';

class TeacherDetailScreen extends StatefulWidget {
  final String teacherUserId;
  const TeacherDetailScreen({super.key, required this.teacherUserId});

  @override
  State<TeacherDetailScreen> createState() => _TeacherDetailScreenState();
}

class _TeacherDetailScreenState extends State<TeacherDetailScreen> {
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
          size: 18,
          color: HamnaColors.gold,
        );
      }),
    );
  }

  void _showPlanPicker(
      BuildContext context, TeacherProfile teacher, AppUser teacherUser) {
    final state = AppState.instance;
    final me = state.currentUser;
    if (me == null || me.role != Role.student) {
      showSnack(
          context, 'Only students can subscribe (demo). Sign in as a student.',
          error: true);
      return;
    }
    String course = teacher.courses.first;
    final plans = [
      ('Basic', teacher.monthlyFee * 0.8, '2 classes/week'),
      ('Standard', teacher.monthlyFee, '4 classes/week'),
      ('Premium', teacher.monthlyFee * 1.25, '5 classes/week'),
    ];
    showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: const Text('Choose a plan'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                DropdownButtonFormField<String>(
                  initialValue: course,
                  decoration:
                      const InputDecoration(labelText: 'Course'),
                  items: teacher.courses
                      .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                      .toList(),
                  onChanged: (v) {
                    if (v != null) setDialogState(() => course = v);
                  },
                ),
                const SizedBox(height: 12),
                for (final (name, fee, classes) in plans)
                  Card(
                    child: ListTile(
                      title: Text(name,
                          style: const TextStyle(
                              fontWeight: FontWeight.w700)),
                      subtitle: Text(classes),
                      trailing: Text(
                        '\$${fee.toStringAsFixed(2)}/mo',
                        style: const TextStyle(
                            fontWeight: FontWeight.w800,
                            color: HamnaColors.navy),
                      ),
                      onTap: () {
                        Navigator.pop(ctx);
                        state.subscribe(
                            me.id, teacher.userId, course, fee, name);
                        showSnack(context,
                            'Subscribed to $name plan with ${teacherUser.name} — \$${fee.toStringAsFixed(2)}/month (demo).');
                      },
                    ),
                  ),
                const SizedBox(height: 8),
                const Text(
                  'Demo only — no real payment is taken.',
                  style:
                      TextStyle(fontSize: 12, color: HamnaColors.textMuted),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Cancel'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final teacher = state.teacherByUserId(widget.teacherUserId);
        final user = state.userById(widget.teacherUserId);
        final reviews = state.reviews
            .where((r) => r.teacherId == widget.teacherUserId)
            .toList();
        final me = state.currentUser;
        final isStudent = me?.role == Role.student;

        return Scaffold(
          appBar: AppBar(title: Text(user.name)),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        AvatarCircle(
                            name: user.name,
                            color: user.avatarColor,
                            radius: 34),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(user.name,
                                  style: const TextStyle(
                                      fontSize: 18,
                                      fontWeight: FontWeight.w800,
                                      color: HamnaColors.navy)),
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  _stars(teacher.rating),
                                  const SizedBox(width: 6),
                                  Text(
                                      '${teacher.rating.toStringAsFixed(1)} (${teacher.reviewsCount} reviews)'),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Text(
                                '${teacher.experienceYears} years experience • ${teacher.studentsCount} students',
                                style: const TextStyle(
                                    color: HamnaColors.textMuted),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                if (teacher.zoomConnected)
                  Padding(
                    padding: const EdgeInsets.only(top: 10),
                    child: chip('Zoom connected'),
                  ),
                const SectionTitle(title: 'About'),
                Text(teacher.bio),
                const SectionTitle(title: 'Qualifications'),
                ...teacher.qualifications
                    .map((q) => _bullet(q)),
                const SectionTitle(title: 'Certificates'),
                ...teacher.certificates.map((c) => _bullet(c)),
                const SectionTitle(title: 'Courses'),
                Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: teacher.courses.map((c) => chip(c)).toList(),
                ),
                const SectionTitle(title: 'Timings'),
                ...teacher.timings.map((t) => _bullet(t)),
                const SectionTitle(title: 'Monthly fee'),
                Text(
                  '\$${teacher.monthlyFee.toStringAsFixed(2)} / month',
                  style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      color: HamnaColors.navy),
                ),
                const SizedBox(height: 4),
                const Text(
                  'The fee is set by the teacher — it can be agreed in chat and goes live immediately.',
                  style: TextStyle(
                      fontSize: 12, color: HamnaColors.textMuted),
                ),
                if (isStudent && me != null)
                  Builder(builder: (_) {
                    final agreed = state.students
                        .where((p) =>
                            p.userId == me.id &&
                            p.teacherId == widget.teacherUserId &&
                            p.teacherSetFee != null)
                        .firstOrNull;
                    if (agreed == null) return const SizedBox.shrink();
                    return Padding(
                      padding: const EdgeInsets.only(top: 10),
                      child: Container(
                        width: double.infinity,
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: HamnaColors.goldSoft,
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Text(
                          'Your agreed fee: \$${agreed.teacherSetFee!.toStringAsFixed(2)}/month — set in chat, live now.',
                          style: const TextStyle(
                              fontWeight: FontWeight.w700,
                              color: HamnaColors.navy),
                        ),
                      ),
                    );
                  }),
                const SectionTitle(title: 'Referral code'),
                SelectableText(
                  teacher.referralCode,
                  style: const TextStyle(
                      fontWeight: FontWeight.w700, color: HamnaColors.navy),
                ),
                const Text(
                  'Long-press to copy.',
                  style:
                      TextStyle(fontSize: 12, color: HamnaColors.textMuted),
                ),
                const SectionTitle(title: 'Reviews'),
                if (reviews.isEmpty)
                  const Text('No reviews yet.',
                      style: TextStyle(color: HamnaColors.textMuted)),
                for (final r in reviews)
                  Card(
                    child: ListTile(
                      leading: AvatarCircle(
                          name: state.userById(r.studentId).name,
                          color: state.userById(r.studentId).avatarColor),
                      title: Row(
                        children: [
                          _stars(r.stars),
                          const SizedBox(width: 6),
                          Text(r.stars.toStringAsFixed(1),
                              style: const TextStyle(fontSize: 12)),
                        ],
                      ),
                      subtitle: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(state.userById(r.studentId).name,
                              style: const TextStyle(
                                  fontWeight: FontWeight.w600)),
                          Text(r.text),
                          Text(fmtDate(r.date),
                              style: const TextStyle(
                                  fontSize: 12,
                                  color: HamnaColors.textMuted)),
                        ],
                      ),
                    ),
                  ),
                const SizedBox(height: 20),
                GoldButton(
                  label: 'Book Free Trial',
                  icon: Icons.calendar_today,
                  onPressed: () {
                    Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => BookingScreen(
                            teacherUserId: widget.teacherUserId),
                      ),
                    );
                  },
                ),
                const SizedBox(height: 10),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: () =>
                        _showPlanPicker(context, teacher, user),
                    icon: const Icon(Icons.subscriptions),
                    label: const Text('Subscribe'),
                  ),
                ),
                if (!isStudent)
                  const Padding(
                    padding: EdgeInsets.only(top: 10),
                    child: Text(
                      'Note: only students can subscribe (demo). Sign in as a student to subscribe.',
                      style: TextStyle(
                          fontSize: 12, color: HamnaColors.textMuted),
                    ),
                  ),
                const SizedBox(height: 16),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _bullet(String text) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('•  ', style: TextStyle(color: HamnaColors.gold)),
          Expanded(child: Text(text)),
        ],
      ),
    );
  }
}
