// HAMNA Academy — Profile screen.
import 'package:flutter/material.dart';
import '../models.dart';
import '../app_state.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'login_screen.dart';
import 'attendance_screen.dart';
import 'email_verification_screen.dart';
import 'privacy_policy_screen.dart';
import 'subscriptions_screen.dart';
import 'zoom_management_screen.dart';
import 'zoom_screen.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  TeacherProfile? _teacher(String uid) {
    try {
      return AppState.instance.teacherByUserId(uid);
    } catch (_) {
      return null;
    }
  }

  StudentProfile? _student(String uid) {
    try {
      return AppState.instance.studentByUserId(uid);
    } catch (_) {
      return null;
    }
  }

  Future<void> _editProfile(BuildContext context, AppUser user) async {
    final nameCtrl = TextEditingController(text: user.name);
    final countryCtrl = TextEditingController(text: user.country);
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Edit profile'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
                controller: nameCtrl,
                decoration: const InputDecoration(labelText: 'Name')),
            const SizedBox(height: 10),
            TextField(
                controller: countryCtrl,
                decoration: const InputDecoration(labelText: 'Country')),
          ],
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancel')),
          ElevatedButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Save')),
        ],
      ),
    );
    if (ok == true && context.mounted) {
      AppState.instance.updateProfile(user.id,
          name: nameCtrl.text, country: countryCtrl.text);
      showSnack(context, 'Profile updated.');
    }
  }

  Widget _infoRow(String label, String value) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(
                width: 110,
                child: Text(label, style: const TextStyle(color: Colors.grey))),
            Expanded(
                child: Text(value,
                    style: const TextStyle(fontWeight: FontWeight.w600))),
          ],
        ),
      );

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final user = AppState.instance.currentUser;
        if (user == null) {
          return Scaffold(
            appBar: AppBar(title: const Text('Profile')),
            body: const Center(child: Text('Please log in.')),
          );
        }
        final state = AppState.instance;
        Widget roleSection;
        switch (user.role) {
          case Role.teacher:
            final t = _teacher(user.id);
            roleSection = Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SectionTitle(title: 'Teacher profile'),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (t != null) ...[
                          Text(t.bio),
                          const SizedBox(height: 10),
                          _infoRow('Experience', '${t.experienceYears} years'),
                          _infoRow('Courses', t.courses.join(', ')),
                          _infoRow('Monthly fee',
                              '\$${t.monthlyFee.toStringAsFixed(2)}'),
                          _infoRow('Rating',
                              '${t.rating} (${t.reviewsCount} reviews)'),
                          _infoRow('Students', '${t.studentsCount}'),
                          _infoRow('Referral code', t.referralCode),
                          _infoRow('Zoom',
                              t.zoomConnected
                                  ? 'Connected (${t.zoomAccountEmail ?? ''})'
                                  : 'Not connected'),
                          _infoRow('Status', t.status.name),
                          _infoRow('Face verified',
                              t.faceVerified ? 'Yes' : 'No'),
                          _infoRow('Referred students',
                              '${state.referredStudents(user.id).length}'),
                          _infoRow('Referral reward earned',
                              '\$${state.referralRewardEarned(user.id).toStringAsFixed(2)} (${state.commission.referralRewardPct.toStringAsFixed(0)}% share)'),
                          _infoRow('App subscription',
                              state.teacherAppSubscription(user.id) == null
                                  ? 'None'
                                  : '${state.teacherAppSubscription(user.id)!.planName} — ${state.teacherAppSubscription(user.id)!.active ? 'Active' : 'Inactive'}'),
                          _infoRow('Assignment priority',
                              state.assignmentPriorityLabel(user.id)),
                          _infoRow('Total earnings',
                              '\$${state.teacherEarnings(user.id).toStringAsFixed(2)}'),
                          _infoRow('Pending payout',
                              '\$${state.teacherPendingPayout(user.id).toStringAsFixed(2)}'),
                        ] else
                          const Text('No teacher profile found.'),
                      ],
                    ),
                  ),
                ),
              ],
            );
          case Role.student:
            final s = _student(user.id);
            final teacherName = s?.teacherId == null
                ? 'Not assigned yet'
                : state.userById(s!.teacherId!).name;
            roleSection = Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SectionTitle(title: 'My learning'),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (s != null) ...[
                          _infoRow('Level', s.level),
                          _infoRow('Course', s.course),
                          _infoRow('Teacher', teacherName),
                          _infoRow('Current Surah', s.currentSurah),
                          _infoRow(
                              'Lessons completed', '${s.lessonsCompleted}'),
                          _infoRow('Source',
                              s.source == StudentSource.academy
                                  ? 'Academy-provided'
                                  : 'Teacher referral'),
                          _infoRow('Monthly fee (set by teacher)',
                              s.teacherId == null
                                  ? 'Not assigned yet'
                                  : '\$${state.effectiveFeeFor(s.userId, s.teacherId!).toStringAsFixed(2)}/month${s.teacherSetFee != null ? ' — agreed with your teacher, live now' : ''}'),
                          _infoRow('Teacher gender preference',
                              s.teacherGenderPreference),
                          _infoRow('Email verified',
                              state.isEmailVerified(user.email)
                                  ? 'Yes'
                                  : 'No — verify with OTP'),
                          const SizedBox(height: 10),
                          const Text('Progress',
                              style: TextStyle(color: Colors.grey)),
                          const SizedBox(height: 6),
                          LinearProgressIndicator(
                            value: s.progressPercent / 100,
                            backgroundColor: HamnaColors.cardBorder,
                            color: HamnaColors.gold,
                            minHeight: 8,
                          ),
                          const SizedBox(height: 4),
                          Text('${s.progressPercent.toStringAsFixed(0)}% complete'),
                        ] else
                          const Text('No student profile found.'),
                      ],
                    ),
                  ),
                ),
              ],
            );
          case Role.parent:
            final children = state.childrenOf(user.id);
            roleSection = Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SectionTitle(title: 'My children'),
                if (children.isEmpty)
                  const Card(
                      child: Padding(
                          padding: EdgeInsets.all(16),
                          child: Text('No children linked yet.'))),
                for (final child in children)
                  Card(
                    child: ListTile(
                      leading: AvatarCircle(
                          name: state.userById(child.userId).name,
                          color: state.userById(child.userId).avatarColor),
                      title: Text(state.userById(child.userId).name,
                          style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text(
                          '${child.course} • ${child.level} • ${child.progressPercent.toStringAsFixed(0)}% complete'),
                      trailing: Text(
                          'Teacher: ${child.teacherId == null ? '—' : state.userById(child.teacherId!).name}',
                          style: const TextStyle(fontSize: 12)),
                    ),
                  ),
              ],
            );
          case Role.admin:
            final totalRevenue = state.payments
                .where((p) => p.status == PaymentStatus.succeeded)
                .fold(0.0, (s, p) => s + p.amount);
            roleSection = Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SectionTitle(title: 'Academy overview'),
                GridView.count(
                  crossAxisCount: 2,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  childAspectRatio: 1.6,
                  children: [
                    StatCard(
                        label: 'Teachers',
                        value: '${state.teachers.length}',
                        icon: Icons.school),
                    StatCard(
                        label: 'Students',
                        value: '${state.students.length}',
                        icon: Icons.people),
                    StatCard(
                        label: 'Classes',
                        value: '${state.classes.length}',
                        icon: Icons.calendar_month),
                    StatCard(
                        label: 'Total revenue',
                        value: '\$${totalRevenue.toStringAsFixed(0)}',
                        icon: Icons.payments),
                    StatCard(
                        label: 'Pending teachers',
                        value:
                            '${state.teachers.where((t) => t.status == TeacherStatus.pending).length}',
                        icon: Icons.pending_actions),
                    StatCard(
                        label: 'Open complaints',
                        value:
                            '${state.complaints.where((c) => c.status != ComplaintStatus.resolved).length}',
                        icon: Icons.report_problem),
                  ],
                ),
              ],
            );
          case Role.hr:
            roleSection = Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SectionTitle(title: 'HR overview'),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _infoRow('Pending approvals',
                            '${state.pendingApplications.length}'),
                        _infoRow('Approved teachers',
                            '${state.teachers.where((t) => t.status == TeacherStatus.approved).length}'),
                        _infoRow('Unassigned students',
                            '${state.students.where((s) => s.teacherId == null).length}'),
                        _infoRow('Active teacher subscriptions',
                            '${state.teacherSubscriptions.where((s) => s.active).length}'),
                      ],
                    ),
                  ),
                ),
              ],
            );
          case Role.ceo:
            roleSection = Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SectionTitle(title: 'CEO overview'),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _infoRow('Monthly revenue',
                            '\$${state.monthlyRevenue().toStringAsFixed(2)}'),
                        _infoRow('Academy commission (month)',
                            '\$${state.monthlyAcademyCommission().toStringAsFixed(2)}'),
                        _infoRow('Teachers',
                            '${state.teachers.length}'),
                        _infoRow('Students',
                            '${state.students.length}'),
                        _infoRow('Saved cards',
                            '${state.savedCards.length} (see CEO dashboard for details)'),
                      ],
                    ),
                  ),
                ),
              ],
            );
        }

        return Scaffold(
          appBar: AppBar(title: const Text('Profile')),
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
                            radius: 32),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(user.name,
                                  style: const TextStyle(
                                      fontSize: 18,
                                      fontWeight: FontWeight.w800)),
                              Text(roleLabel(user.role),
                                  style: const TextStyle(
                                      color: HamnaColors.gold,
                                      fontWeight: FontWeight.w700)),
                              const SizedBox(height: 4),
                              Text(user.email),
                              Text(
                                  '${user.country} • ${user.timezone}',
                                  style: const TextStyle(
                                      color: Colors.grey, fontSize: 12)),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                roleSection,
                const SizedBox(height: 20),
                GoldButton(
                  label: 'Edit profile',
                  icon: Icons.edit,
                  onPressed: () => _editProfile(context, user),
                ),
                const SizedBox(height: 10),
                ElevatedButton.icon(
                  onPressed: () => Navigator.push(context,
                      MaterialPageRoute(builder: (_) => const ZoomScreen())),
                  icon: const Icon(Icons.video_call),
                  label: const Text('Zoom Integration'),
                ),
                const SizedBox(height: 10),
                ElevatedButton.icon(
                  onPressed: () => Navigator.push(
                      context,
                      MaterialPageRoute(
                          builder: (_) => const ZoomManagementScreen())),
                  icon: const Icon(Icons.video_camera_front),
                  label: const Text('Zoom Management'),
                ),
                const SizedBox(height: 10),
                ElevatedButton.icon(
                  onPressed: () => Navigator.push(
                      context,
                      MaterialPageRoute(
                          builder: (_) => const AttendanceScreen())),
                  icon: const Icon(Icons.fact_check),
                  label: const Text('My Attendance'),
                ),
                const SizedBox(height: 10),
                ElevatedButton.icon(
                  onPressed: () => Navigator.push(
                      context,
                      MaterialPageRoute(
                          builder: (_) => const SubscriptionsScreen())),
                  icon: const Icon(Icons.subscriptions),
                  label: const Text('Subscriptions & Plans'),
                ),
                if (!state.isEmailVerified(user.email)) ...[
                  const SizedBox(height: 10),
                  GoldButton(
                    label: 'Verify my email (OTP)',
                    icon: Icons.verified,
                    onPressed: () => Navigator.push(
                        context,
                        MaterialPageRoute(
                            builder: (_) => EmailVerificationScreen(
                                initialEmail: user.email))),
                  ),
                ],
                const SizedBox(height: 10),
                ElevatedButton.icon(
                  onPressed: () => Navigator.push(
                      context,
                      MaterialPageRoute(
                          builder: (_) => const PrivacyPolicyScreen())),
                  icon: const Icon(Icons.privacy_tip_outlined),
                  label: const Text('Privacy Policy'),
                ),
                const SizedBox(height: 10),
                OutlinedButton.icon(
                  onPressed: () async {
                    final ok = await showConfirm(context, 'Log out',
                        'Are you sure you want to log out?');
                    if (ok == true && context.mounted) {
                      AppState.instance.logout();
                      Navigator.pushReplacement(
                        context,
                        MaterialPageRoute(
                            builder: (_) => const LoginScreen()),
                      );
                    }
                  },
                  icon: const Icon(Icons.logout),
                  label: const Text('Logout'),
                  style: OutlinedButton.styleFrom(
                      foregroundColor: HamnaColors.red,
                      side: const BorderSide(color: HamnaColors.red)),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
