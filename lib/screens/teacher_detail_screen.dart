// Teacher detail: profile, reviews, free-trial booking and fee payment.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../models.dart';
import '../links_service.dart';
import '../teacher_documents.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'booking_screen.dart';
import 'chat_detail_screen.dart';
import 'fee_payment_screen.dart';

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

  void _payFee(BuildContext context) {
    final me = AppState.instance.currentUser;
    if (me == null || me.role != Role.student) {
      showSnack(context, 'Only students pay the fee. Sign in as a student.',
          error: true);
      return;
    }
    pushScreen(context, FeePaymentScreen(teacherId: widget.teacherUserId));
  }

  Future<void> _writeReview(BuildContext context) async {
    final me = AppState.instance.currentUser;
    if (me == null || me.role != Role.student) {
      showSnack(context, 'Only students can review teachers.', error: true);
      return;
    }
    var stars = 5.0;
    final ctrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => AlertDialog(
          title: Text(tr('Review this teacher')),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  for (var i = 1; i <= 5; i++)
                    IconButton(
                      icon: Icon(i <= stars ? Icons.star : Icons.star_border,
                          color: HamnaColors.gold),
                      onPressed: () => setLocal(() => stars = i.toDouble()),
                    ),
                ],
              ),
              TextField(
                controller: ctrl,
                maxLines: 3,
                decoration: InputDecoration(
                    labelText: tr('Written review (no contact details)')),
              ),
            ],
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx, false),
                child: Text(tr('Cancel'))),
            ElevatedButton(
                onPressed: () => Navigator.pop(ctx, true),
                child: Text(tr('Save review'))),
          ],
        ),
      ),
    );
    if (ok == true) {
      final saved = AppState.instance.addTeacherReview(
        studentId: me.id,
        teacherId: widget.teacherUserId,
        stars: stars,
        text: ctrl.text.trim(),
      );
      if (context.mounted) {
        showSnack(
            context,
            saved
                ? 'Review saved.'
                : 'Review not saved — remove contact details and add text.',
            error: !saved);
      }
    }
    ctrl.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final teacher = state.teacherByUserId(widget.teacherUserId);
        final user = state.userById(widget.teacherUserId);
        final reviews = state.reviewsForTeacher(widget.teacherUserId);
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
                            radius: 34,
                            photoPath:
                                user.profilePhoto ?? teacher.profilePhoto),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Flexible(
                                    child: Text(user.name,
                                        style: const TextStyle(
                                            fontSize: 18,
                                            fontWeight: FontWeight.w800,
                                            color: HamnaColors.navy)),
                                  ),
                                  if (state.isBlueTickTeacher(
                                      widget.teacherUserId))
                                    const Padding(
                                      padding: EdgeInsets.only(left: 6),
                                      child: BlueTick(size: 20),
                                    ),
                                ],
                              ),
                              if ((user.publicId ?? '').isNotEmpty)
                                Text(
                                    '${tr('Teacher ID')}: ${user.publicId}',
                                    style: const TextStyle(
                                        color: HamnaColors.textMuted,
                                        fontSize: 12)),
                              if (state.isBlueTickTeacher(
                                  widget.teacherUserId))
                                Text(tr('Verified teacher'),
                                    style: TextStyle(
                                        color: Color(0xFF1D9BF0),
                                        fontWeight: FontWeight.w700,
                                        fontSize: 12)),
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  _stars(state.averageTeacherRating(widget.teacherUserId)),
                                  const SizedBox(width: 6),
                                  Text(tr('${state.averageTeacherRating(widget.teacherUserId).toStringAsFixed(1)} (${reviews.length} reviews)')),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Text(tr('${user.country} • ${user.gender} • ${teacher.experienceYears} years experience • ${teacher.studentsCount} students'),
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
                const SectionTitle(title: 'Previous experience'),
                Text(
                  teacher.previousExperience.trim().isNotEmpty
                      ? teacher.previousExperience
                      : '${teacher.experienceYears} years of teaching experience.',
                ),
                Builder(builder: (_) {
                  final introRecord = teacher.documents
                      .where((d) =>
                          d.kind == TeacherDocumentKind.introVideo)
                      .firstOrNull;
                  final approved = teacher.status == TeacherStatus.approved &&
                      (introRecord?.status ==
                              VerificationStatus.verified ||
                          (teacher.introVideoUrl ?? '').startsWith('http'));
                  if (!approved) return const SizedBox.shrink();
                  final url = teacher.introVideoUrl ?? '';
                  return Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const SectionTitle(title: 'Intro video'),
                      if (url.startsWith('http'))
                        OutlinedButton.icon(
                          icon: const Icon(Icons.play_circle_outline),
                          label: Text(tr('Watch intro video')),
                          onPressed: () => LinksService.openUrl(url),
                        )
                      else
                        Text(tr('Intro video approved and available on request.')),
                    ],
                  );
                }),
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
                const SectionTitle(title: 'Skills'),
                Wrap(spacing: 6, runSpacing: 4, children: teacher.skills.map((c) => chip(c)).toList()),
                const SectionTitle(title: 'Teaching languages'),
                Wrap(spacing: 6, runSpacing: 4, children: teacher.languages.map((c) => chip(c)).toList()),
                const SectionTitle(title: 'Available timings'),
                ...teacher.timings.map((t) => _bullet(t)),
                const SectionTitle(title: 'Monthly fee'),
                Text(tr('\$${teacher.monthlyFee.toStringAsFixed(2)} / month'),
                  style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      color: HamnaColors.navy),
                ),
                const SizedBox(height: 4),
                Text(tr('The fee is set by the teacher — it can be agreed in chat and goes live immediately.'),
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
                        child: Text(tr('Your agreed fee: \$${agreed.teacherSetFee!.toStringAsFixed(2)}/month — set in chat, live now.'),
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
                Text(tr('Long-press to copy.'),
                  style:
                      TextStyle(fontSize: 12, color: HamnaColors.textMuted),
                ),
                const SectionTitle(title: 'Reviews'),
                if (reviews.isEmpty)
                  Text(tr('No reviews yet.'),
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
                if (isStudent) ...[
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    icon: const Icon(Icons.rate_review_outlined),
                    label: Text(tr('Write a review')),
                    onPressed: () => _writeReview(context),
                  ),
                ],
                const SizedBox(height: 20),
                GoldButton(
                  label: tr('Book Free Trial'),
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
                if (isStudent)
                  SizedBox(
                    width: double.infinity,
                    child: OutlinedButton.icon(
                      onPressed: () async {
                        try {
                          final conv =
                              await AppState.instance.openConversationBackend(
                            widget.teacherUserId,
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
                      icon: const Icon(Icons.chat_bubble_outline),
                      label: Text(tr('Message teacher')),
                    ),
                  ),
                const SizedBox(height: 10),
                SizedBox(
                  width: double.infinity,
                  child: ElevatedButton.icon(
                    onPressed: () => _payFee(context),
                    icon: const Icon(Icons.payments_outlined),
                    label: Text(tr('Choose plan & pay fee')),
                  ),
                ),
                if (!isStudent)
                  Padding(
                    padding: EdgeInsets.only(top: 10),
                    child: Text(tr('Note: only students book trials and pay the fee.'),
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
          Text(tr('•  '), style: TextStyle(color: HamnaColors.gold)),
          Expanded(child: Text(text)),
        ],
      ),
    );
  }
}
