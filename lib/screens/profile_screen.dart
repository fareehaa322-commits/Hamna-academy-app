// My Profile / My Account (FINAL spec sections 4 & 12).
// Profile picture upload and identity document upload are separate.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../file_picker_service.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'attendance_screen.dart';
import 'bank_account_screen.dart';
import 'complaints_screen.dart';
import 'earnings_screen.dart';
import 'email_verification_screen.dart';
import 'face_verification_screen.dart';
import 'language_screen.dart';
import 'live_support_screen.dart';
import 'login_screen.dart';
import 'notifications_screen.dart';
import 'payments_screen.dart';
import 'points_wallet_screen.dart';
import 'support_tickets_screen.dart';
import 'contact_us_screen.dart';
import 'policies_screen.dart';
import 'support_chatbot_screen.dart';
import 'teacher_duty_screen.dart';
import 'security_settings_screen.dart';
import 'student_cards_screen.dart';
import 'teacher_documents_screen.dart';
import 'teacher_subscription_screen.dart';
import 'zoom_screen.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null) {
          return const Scaffold(body: Center(child: Text('Please log in.')));
        }
        final isTeacher = me.role == Role.teacher;
        final teacher = isTeacher ? state.teacherByUserId(me.id) : null;
        final student = isTeacher ? null : state.studentByUserId(me.id);
        return Scaffold(
          appBar: AppBar(title: const Text('My Profile')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      children: [
                        AvatarCircle(
                            name: me.name, color: me.avatarColor, radius: 40),
                        const SizedBox(height: 10),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(me.name,
                                style: const TextStyle(
                                    fontSize: 20, fontWeight: FontWeight.w800)),
                            if (isTeacher &&
                                state.hasActiveAppSubscription(me.id))
                              Padding(
                                padding: const EdgeInsets.only(left: 6),
                                child: Icon(Icons.verified,
                                    size: 22,
                                    color: state.isBlueTickTeacher(me.id)
                                        ? const Color(0xFF1D9BF0)
                                        : Colors.white),
                              ),
                          ],
                        ),
                        Text('${roleLabel(me.role)} • ${me.country}',
                            style:
                                const TextStyle(color: HamnaColors.textMuted)),
                        const SizedBox(height: 6),
                        chip(me.emailVerified
                            ? 'Email verified'
                            : 'Email not verified'),
                        if (me.profilePhoto != null)
                          Text('Profile picture: ${me.profilePhoto}',
                              style: const TextStyle(
                                  color: HamnaColors.textMuted, fontSize: 12)),
                      ],
                    ),
                  ),
                ),
                if (!state.hasRequiredContactNumber(me.id))
                  Card(
                    color: const Color(0xFFFFF8E1),
                    child: ListTile(
                      leading: const Icon(Icons.phone_outlined),
                      title: const Text('Contact number required'),
                      subtitle: const Text(
                          'Add your country code + number to complete your profile. It is never shown to the other party.'),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => _editProfile(context, me),
                    ),
                  ),
                const SectionTitle(title: 'My Account'),
                MenuTile(
                  icon: Icons.photo_camera_outlined,
                  title: 'Profile Picture',
                  subtitle: me.profilePhoto ?? 'Upload profile picture',
                  onTap: () async {
                    final picked = await FilePickerService.pickFile();
                    if (picked == null) {
                      if (context.mounted) {
                        showSnack(context, 'No picture selected.',
                            error: true);
                      }
                      return;
                    }
                    state.setProfilePicture(me.id, picked);
                    if (context.mounted) {
                      showSnack(context, 'Profile picture updated.');
                    }
                  },
                ),
                MenuTile(
                  icon: Icons.edit_outlined,
                  title: 'Edit profile',
                  onTap: () => _editProfile(context, me),
                ),
                if (!me.emailVerified)
                  MenuTile(
                    icon: Icons.mark_email_read_outlined,
                    title: 'Verify my email (OTP)',
                    onTap: () => pushScreen(
                        context, const EmailVerificationScreen()),
                  ),
                if (isTeacher && teacher != null) ...[
                  const SectionTitle(title: 'Teacher profile'),
                  _info('Teaching experience',
                      '${teacher.experienceYears} years'),
                  _info('Qualifications', teacher.qualifications.join(', ')),
                  _info('Skills', teacher.skills.join(', ')),
                  _info('Courses', teacher.courses.join(', ')),
                  _info('Teaching languages', teacher.languages.join(', ')),
                  _info('Available timings', teacher.timings.join(' • ')),
                  _info('Verification status',
                      teacher.verificationStatusLabel),
                  _info('Referral code', teacher.referralCode),
                  MenuTile(
                    icon: Icons.folder_open_outlined,
                    title: 'My Documents / Verification',
                    subtitle:
                        'ID card / B-Form, profile photo, CV, intro video, face verification — ${state.documentsSummaryFor(me.id).bannerTitle}',
                    onTap: () =>
                        pushScreen(context, const TeacherDocumentsScreen()),
                  ),
                  MenuTile(
                    icon: Icons.badge_outlined,
                    title: 'Identity Verification / Upload ID',
                    subtitle:
                        'Separate from profile picture • ${teacher.verificationStatusLabel}',
                    onTap: () =>
                        pushScreen(context, const TeacherDocumentsScreen()),
                  ),
                  MenuTile(
                    icon: Icons.face_retouching_natural_outlined,
                    title: 'Face Verification',
                    subtitle:
                        'Liveness check with camera • ${teacher.faceVerificationStatusLabel}',
                    onTap: () =>
                        pushScreen(context, const FaceVerificationScreen()),
                  ),
                  MenuTile(
                    icon: Icons.schedule_outlined,
                    title: 'My Duty Hours',
                    subtitle: teacher.timings.isEmpty
                        ? 'Set your duty hours per day'
                        : teacher.timings.join(' • '),
                    onTap: () =>
                        pushScreen(context, const TeacherDutyScreen()),
                  ),
                  MenuTile(
                    icon: Icons.workspace_premium_outlined,
                    title: 'Subscription Plans / My Plan',
                    onTap: () => pushScreen(
                        context, const TeacherSubscriptionScreen()),
                  ),
                  MenuTile(
                    icon: Icons.video_settings_outlined,
                    title: 'Zoom Integration',
                    subtitle: teacher.zoomConnected
                        ? 'Connected: ${teacher.zoomAccountEmail ?? ''}'
                        : 'Not connected',
                    onTap: () => pushScreen(context, const ZoomScreen()),
                  ),
                  MenuTile(
                    icon: Icons.attach_money,
                    title: 'My Earnings / My Withdrawals',
                    onTap: () => pushScreen(context, const EarningsScreen()),
                  ),
                  MenuTile(
                    icon: Icons.account_balance_outlined,
                    title: 'Bank Account Details',
                    onTap: () =>
                        pushScreen(context, const BankAccountScreen()),
                  ),
                ],
                if (!isTeacher && student != null) ...[
                  const SectionTitle(title: 'Student profile'),
                  _info('Country', me.country),
                  _info('Preferred language', student.preferredLanguage),
                  _info('Preferred teacher gender',
                      student.teacherGenderPreference),
                  _info('Course', student.course),
                  _info('Preferred class timing', student.preferredTiming),
                  _info('Monthly budget', money(student.monthlyBudget)),
                  _info('Progress',
                      '${student.progressPercent.toStringAsFixed(0)}% • ${student.lessonsCompleted} lessons'),
                  MenuTile(
                    icon: Icons.credit_card,
                    title: 'My Cards / Save Card',
                    subtitle: state.cardsForStudent(me.id).isEmpty
                        ? 'Add your card to pay your fee'
                        : state
                            .cardsForStudent(me.id)
                            .map((c) => '${c.brand} ${c.maskedNumber}')
                            .join(' • '),
                    onTap: () =>
                        pushScreen(context, const StudentCardsScreen()),
                  ),
                  MenuTile(
                    icon: Icons.payments_outlined,
                    title: 'Pay Fee / Payment History',
                    onTap: () => pushScreen(context, const PaymentsScreen()),
                  ),
                ],
                if (!isTeacher) ...[
                  const SectionTitle(title: 'Teacher feedback for me'),
                  if (state.feedbackForStudent(me.id).isEmpty)
                    const Text('No teacher feedback yet.'),
                  for (final f in state.feedbackForStudent(me.id))
                    Card(
                      child: ListTile(
                        leading: const Icon(Icons.star, color: HamnaColors.gold),
                        title: Text('${f.stars.toStringAsFixed(0)} / 5'),
                        subtitle: Text(f.text),
                      ),
                    ),
                ],
                const SectionTitle(title: 'More'),
                MenuTile(
                  icon: Icons.language,
                  title: 'Change Language',
                  onTap: () => pushScreen(context, const LanguageScreen()),
                ),
                MenuTile(
                  icon: Icons.lock_outline,
                  title: 'Change Password',
                  onTap: () =>
                      pushScreen(context, const SecuritySettingsScreen()),
                ),
                // Authenticator is teacher-only; students log in with
                // email + password only.
                if (isTeacher)
                  MenuTile(
                    icon: Icons.shield_outlined,
                    title: 'Security / Authenticator App',
                    subtitle: me.mfaEnrolled
                        ? 'Authenticator enabled — code required at login'
                        : 'Add 2-step login on top of your email',
                    onTap: () =>
                        pushScreen(context, const SecuritySettingsScreen()),
                  ),
                MenuTile(
                  icon: Icons.fact_check_outlined,
                  title: 'Attendance',
                  onTap: () => pushScreen(context, const AttendanceScreen()),
                ),
                MenuTile(
                  icon: Icons.notifications_outlined,
                  title: 'Notifications',
                  onTap: () =>
                      pushScreen(context, const NotificationsScreen()),
                ),
                if (isTeacher)
                  MenuTile(
                    icon: Icons.stars_outlined,
                    title: 'Points Wallet',
                    subtitle:
                        'Balance: ${state.pointsBalance ?? 0} points • New chat: ${state.chatOpeningCost} points',
                    onTap: () =>
                        pushScreen(context, const PointsWalletScreen()),
                  ),
                MenuTile(
                  icon: Icons.confirmation_number_outlined,
                  title: 'Support Tickets',
                  onTap: () =>
                      pushScreen(context, const SupportTicketsScreen()),
                ),
                MenuTile(
                  icon: Icons.report_problem_outlined,
                  title: 'Complaints',
                  onTap: () => pushScreen(context, const ComplaintsScreen()),
                ),
                MenuTile(
                  icon: Icons.support_agent,
                  title: 'Live Support',
                  onTap: () => pushScreen(context, const LiveSupportScreen()),
                ),
                MenuTile(
                  icon: Icons.support_agent,
                  title: 'Support Chat',
                  subtitle: 'Chatbot first, then live agent / call us',
                  onTap: () =>
                      pushScreen(context, const SupportChatbotScreen()),
                ),
                MenuTile(
                  icon: Icons.contact_mail_outlined,
                  title: 'Contact Us',
                  subtitle: 'UK +44 7453 421819',
                  onTap: () => pushScreen(context, const ContactUsScreen()),
                ),
                MenuTile(
                  icon: Icons.privacy_tip_outlined,
                  title: 'Policies',
                  subtitle:
                      'Privacy, Refund/Return, Terms & Conditions, Account Deletion',
                  onTap: () => pushScreen(context, const PoliciesScreen()),
                ),
                const SizedBox(height: 16),
                OutlinedButton.icon(
                  icon: const Icon(Icons.logout, color: HamnaColors.red),
                  label: const Text('Logout',
                      style: TextStyle(color: HamnaColors.red)),
                  onPressed: () async {
                    final ok = await showConfirm(
                        context, 'Logout', 'Are you sure you want to logout?');
                    if (ok == true && context.mounted) {
                      AppState.instance.logout();
                      Navigator.of(context).pushAndRemoveUntil(
                        MaterialPageRoute(builder: (_) => const LoginScreen()),
                        (route) => false,
                      );
                    }
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _info(String label, String value) {
    return Card(
      child: ListTile(
        title: Text(label,
            style: const TextStyle(
                color: HamnaColors.textMuted, fontWeight: FontWeight.w700)),
        subtitle: Text(value.isEmpty ? '—' : value,
            style: const TextStyle(
                color: HamnaColors.textDark, fontWeight: FontWeight.w600)),
      ),
    );
  }

  Future<void> _editProfile(BuildContext context, AppUser me) async {
    final state = AppState.instance;
    final nameCtrl = TextEditingController(text: me.name);
    final countryCtrl = TextEditingController(text: me.country);
    final extraCtrl = TextEditingController(
        text: me.role == Role.teacher
            ? state.teacherByUserId(me.id).bio
            : state.studentByUserId(me.id).preferredTiming);
    var countryCode = '+92';
    final numberCtrl = TextEditingController();
    final existing = me.phoneNumber ?? '';
    for (final c in kCountryCodes) {
      if (existing.startsWith(c)) {
        countryCode = c;
        numberCtrl.text = existing.substring(c.length).trim();
      }
    }
    final budgetCtrl = TextEditingController(
        text: me.role == Role.student
            ? state.studentByUserId(me.id).monthlyBudget.toStringAsFixed(0)
            : '');
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Edit profile'),
        content: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(
                  controller: nameCtrl,
                  decoration: const InputDecoration(labelText: 'Name')),
              TextField(
                  controller: countryCtrl,
                  decoration: const InputDecoration(labelText: 'Country')),
              TextField(
                  controller: extraCtrl,
                  decoration: InputDecoration(
                      labelText: me.role == Role.teacher
                          ? 'Bio / teaching experience'
                          : 'Preferred class timing')),
              Row(
                children: [
                  SizedBox(
                    width: 100,
                    child: DropdownButtonFormField<String>(
                      initialValue: countryCode,
                      decoration:
                          const InputDecoration(labelText: 'Code'),
                      items: kCountryCodes
                          .map((c) =>
                              DropdownMenuItem(value: c, child: Text(c)))
                          .toList(),
                      onChanged: (v) => countryCode = v ?? '+92',
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: TextField(
                        controller: numberCtrl,
                        keyboardType: TextInputType.phone,
                        decoration: const InputDecoration(
                            labelText: 'Contact number (required)')),
                  ),
                ],
              ),
              if (me.role == Role.student)
                TextField(
                    controller: budgetCtrl,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(
                        labelText: 'Monthly budget (USD)')),
            ],
          ),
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
    if (ok == true) {
      if (!state.setContactNumber(me.id, countryCode, numberCtrl.text)) {
        if (context.mounted) {
          showSnack(context,
              'Contact number is required: country code + valid number.',
              error: true);
        }
      } else if (me.role == Role.teacher) {
        state.updateTeacherProfile(me.id,
            name: nameCtrl.text,
            country: countryCtrl.text,
            bio: extraCtrl.text);
      } else {
        state.updateStudentProfile(me.id,
            name: nameCtrl.text,
            country: countryCtrl.text,
            preferredTiming: extraCtrl.text,
            monthlyBudget: double.tryParse(budgetCtrl.text.trim()));
      }
      if (context.mounted) showSnack(context, 'Profile updated.');
    }
    nameCtrl.dispose();
    countryCtrl.dispose();
    extraCtrl.dispose();
    budgetCtrl.dispose();
    numberCtrl.dispose();
  }

}
