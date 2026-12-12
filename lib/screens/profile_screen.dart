// My Profile / My Account (FINAL spec sections 4 & 12).
// Profile picture upload and identity document upload are separate.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../localization.dart';

import '../app_state.dart';
import '../models.dart';
import '../teacher_documents.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/student_course_picker.dart';
import '../widgets/teacher_referral_card.dart';
import 'attendance_screen.dart';
import 'bank_account_screen.dart';
import 'complaints_screen.dart';
import 'earnings_screen.dart';
import 'email_verification_screen.dart';
import 'face_verification_screen.dart';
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
import 'settings_screen.dart';
import 'student_cards_screen.dart';
import 'teacher_documents_screen.dart';
import 'teacher_subscription_screen.dart';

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
          return Scaffold(body: Center(child: Text(tr('Please log in.'))));
        }
        final isTeacher = me.role == Role.teacher;
        final teacher = isTeacher ? state.teacherByUserId(me.id) : null;
        final student = isTeacher ? null : state.studentByUserId(me.id);
        return Scaffold(
          appBar: AppBar(title: Text(tr('My Profile'))),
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
                          name: me.name,
                          color: me.avatarColor,
                          radius: 40,
                          photoPath:
                              me.profilePhoto ??
                              (isTeacher ? teacher?.profilePhoto : null),
                        ),
                        const SizedBox(height: 10),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Text(
                              me.name,
                              style: const TextStyle(
                                fontSize: 20,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            if (!isTeacher || state.isBlueTickTeacher(me.id))
                              const Padding(
                                padding: EdgeInsets.only(left: 6),
                                child: BlueTick(size: 22),
                              ),
                          ],
                        ),
                        if ((me.publicId ?? '').isNotEmpty)
                          Text(
                            '${tr(isTeacher ? 'Teacher ID' : 'Student ID')}: ${me.publicId}',
                            style: const TextStyle(
                              color: HamnaColors.textMuted,
                            ),
                          ),
                        Text(
                          tr('${roleLabel(me.role)} • ${me.country}'),
                          style: const TextStyle(color: HamnaColors.textMuted),
                        ),
                        const SizedBox(height: 6),
                        chip(
                          me.emailVerified
                              ? 'Email verified'
                              : 'Email not verified',
                        ),
                        if (me.profilePhoto != null)
                          Text(
                            tr('Profile picture: ${me.profilePhoto}'),
                            style: const TextStyle(
                              color: HamnaColors.textMuted,
                              fontSize: 12,
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
                if (!state.hasRequiredContactNumber(me.id))
                  Card(
                    color: const Color(0xFFFFF8E1),
                    child: ListTile(
                      leading: const Icon(Icons.phone_outlined),
                      title: Text(tr('Contact number required')),
                      subtitle: Text(
                        tr(
                          'Add your country code + number to complete your profile. It is never shown to the other party.',
                        ),
                      ),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => _editProfile(context, me),
                    ),
                  ),
                if (!isTeacher && student != null && student.age <= 0)
                  Card(
                    color: const Color(0xFFFFF8E1),
                    child: ListTile(
                      leading: const Icon(Icons.cake_outlined),
                      title: Text(tr('Student age (required)')),
                      subtitle: Text(tr('Please enter a valid age (4–100).')),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => _editProfile(context, me),
                    ),
                  ),
                const SectionTitle(title: 'My Account'),
                MenuTile(
                  icon: Icons.edit_outlined,
                  title: 'Edit profile',
                  onTap: () => _editProfile(context, me),
                ),
                if (!me.emailVerified)
                  MenuTile(
                    icon: Icons.mark_email_read_outlined,
                    title: 'Verify my email (OTP)',
                    onTap: () =>
                        pushScreen(context, const EmailVerificationScreen()),
                  ),
                if (isTeacher && teacher != null) ...[
                  const SectionTitle(title: 'Teacher profile'),
                  _info(
                    'Teaching experience',
                    '${teacher.experienceYears} years',
                  ),
                  _info('Qualifications', teacher.qualifications.join(', ')),
                  _info('Skills', teacher.skills.join(', ')),
                  _info('Courses', teacher.courses.join(', ')),
                  _info('Teaching languages', teacher.languages.join(', ')),
                  _info('Available timings', teacher.timings.join(' • ')),
                  _info('Verification status', teacher.verificationStatusLabel),
                  // Same clear card as the dashboard: big code, Copy, Share.
                  TeacherReferralCard(code: teacher.referralCode),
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
                  Builder(
                    builder: (context) {
                      // Approved face verification is locked: no
                      // camera, no redo, from here either.
                      final faceLocked =
                          state
                                  .teacherDocumentsFor(
                                    me.id,
                                  )[TeacherDocumentKind.faceVerification]
                                  ?.status ==
                              VerificationStatus.verified ||
                          teacher.faceVerificationStatus ==
                              VerificationStatus.verified;
                      return MenuTile(
                        icon: faceLocked
                            ? Icons.lock_outline
                            : Icons.face_retouching_natural_outlined,
                        title: 'Face Verification',
                        subtitle: faceLocked
                            ? approvedDocumentLockedMessage
                            : 'Liveness check with camera • ${teacher.faceVerificationStatusLabel}',
                        onTap: () => faceLocked
                            ? showSnack(context, approvedDocumentLockedMessage)
                            : pushScreen(
                                context,
                                const FaceVerificationScreen(),
                              ),
                      );
                    },
                  ),
                  MenuTile(
                    icon: Icons.schedule_outlined,
                    title: 'My Duty Hours',
                    subtitle: teacher.timings.isEmpty
                        ? 'Set your duty hours per day'
                        : teacher.timings.join(' • '),
                    onTap: () => pushScreen(context, const TeacherDutyScreen()),
                  ),
                  MenuTile(
                    icon: Icons.workspace_premium_outlined,
                    title: 'Subscription Plans / My Plan',
                    onTap: () =>
                        pushScreen(context, const TeacherSubscriptionScreen()),
                  ),
                  MenuTile(
                    icon: Icons.attach_money,
                    title: 'My Earnings / My Withdrawals',
                    onTap: () => pushScreen(context, const EarningsScreen()),
                  ),
                  MenuTile(
                    icon: Icons.account_balance_outlined,
                    title: 'Bank Account Details',
                    onTap: () => pushScreen(context, const BankAccountScreen()),
                  ),
                ],
                if (!isTeacher && student != null) ...[
                  const SectionTitle(title: 'Student profile'),
                  _info('Age', student.age > 0 ? '${student.age}' : ''),
                  _info('Country', me.country),
                  _info('Preferred language', student.preferredLanguage),
                  _info(
                    'Preferred teacher gender',
                    student.teacherGenderPreference,
                  ),
                  if (student.studyCategory != null)
                    _info(
                      tr('Study category'),
                      tr(studyCategoryLabel(student.studyCategory)),
                    ),
                  _info(
                    tr('Courses / subjects wanted'),
                    student.displayWantedCourses.join(', '),
                  ),
                  _info('Course', student.course),
                  _info('Preferred class timing', student.preferredTiming),
                  _info(
                    'Progress',
                    '${student.progressPercent.toStringAsFixed(0)}% • ${student.lessonsCompleted} lessons',
                  ),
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
                    Text(tr('No teacher feedback yet.')),
                  for (final f in state.feedbackForStudent(me.id))
                    Card(
                      child: ListTile(
                        leading: const Icon(
                          Icons.star,
                          color: HamnaColors.gold,
                        ),
                        title: Text(tr('${f.stars.toStringAsFixed(0)} / 5')),
                        subtitle: Text(f.text),
                      ),
                    ),
                ],
                const SectionTitle(title: 'More'),
                MenuTile(
                  icon: Icons.settings_outlined,
                  title: 'Settings',
                  subtitle: 'Profile picture / DP, password, language',
                  onTap: () => pushScreen(context, const SettingsScreen()),
                ),
                MenuTile(
                  icon: Icons.fact_check_outlined,
                  title: 'Attendance',
                  onTap: () => pushScreen(context, const AttendanceScreen()),
                ),
                MenuTile(
                  icon: Icons.notifications_outlined,
                  title: 'Notifications',
                  onTap: () => pushScreen(context, const NotificationsScreen()),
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
                  label: Text(
                    tr('Logout'),
                    style: TextStyle(color: HamnaColors.red),
                  ),
                  onPressed: () async {
                    final ok = await showConfirm(
                      context,
                      'Logout',
                      'Are you sure you want to logout?',
                    );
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
        title: Text(
          label,
          style: const TextStyle(
            color: HamnaColors.textMuted,
            fontWeight: FontWeight.w700,
          ),
        ),
        subtitle: Text(
          value.isEmpty ? '—' : value,
          style: TextStyle(
            color: hamnaBodyTextColor(),
            fontWeight: FontWeight.w600,
          ),
        ),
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
          : state.studentByUserId(me.id).preferredTiming,
    );
    final ageCtrl = TextEditingController(
      text: me.role == Role.student && state.studentByUserId(me.id).age > 0
          ? '${state.studentByUserId(me.id).age}'
          : '',
    );
    final selectedCourses = me.role == Role.teacher
        ? state.teacherByUserId(me.id).courses.toSet()
        : <String>{};
    final selectedLanguages = me.role == Role.teacher
        ? state.teacherByUserId(me.id).languages.toSet()
        : <String>{};
    // Student choices: legacy profiles (no category yet) start from
    // the group their single course belongs to.
    final ownStudent = me.role == Role.student
        ? state.studentByUserId(me.id)
        : null;
    var wantedCourses = <String>{
      ...?ownStudent?.displayWantedCourses.where(kAllCourses.contains),
    };
    String? studyCategory =
        ownStudent?.studyCategory ??
        (wantedCourses.isEmpty
            ? null
            : wantedCourses.any(kGeneralSubjects.contains) &&
                  wantedCourses.any(kCourses.contains)
            ? kStudyBoth
            : wantedCourses.any(kGeneralSubjects.contains)
            ? kStudySchool
            : kStudyIslamic);
    var coursesTouched = false;
    var countryCode = '+92';
    final numberCtrl = TextEditingController();
    final existing = me.phoneNumber ?? '';
    for (final c in kCountryCodes) {
      if (existing.startsWith(c)) {
        countryCode = c;
        numberCtrl.text = existing.substring(c.length).trim();
      }
    }
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          title: Text(tr('Edit profile')),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: nameCtrl,
                  decoration: InputDecoration(labelText: tr('Name')),
                ),
                TextField(
                  controller: countryCtrl,
                  decoration: InputDecoration(labelText: tr('Country')),
                ),
                if (me.role == Role.student)
                  TextField(
                    controller: ageCtrl,
                    keyboardType: TextInputType.number,
                    inputFormatters: [
                      FilteringTextInputFormatter.digitsOnly,
                      LengthLimitingTextInputFormatter(3),
                    ],
                    decoration: InputDecoration(
                      labelText: tr('Student age (required)'),
                    ),
                  ),
                TextField(
                  controller: extraCtrl,
                  decoration: InputDecoration(
                    labelText: me.role == Role.teacher
                        ? 'Bio / teaching experience'
                        : 'Preferred class timing',
                  ),
                ),
                if (me.role == Role.student) ...[
                  const SizedBox(height: 14),
                  StudentCoursePicker(
                    category: studyCategory,
                    selected: wantedCourses,
                    onChanged: (category, selected) => setDialogState(() {
                      studyCategory = category;
                      wantedCourses = selected;
                      coursesTouched = true;
                    }),
                  ),
                ],
                if (me.role == Role.teacher) ...[
                  const SizedBox(height: 14),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      tr('Courses I can teach'),
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      tr(
                        'Select all that apply — Tarjuma/Tafseer teachers can also select Quran and Arabic Language.',
                      ),
                      style: const TextStyle(fontSize: 12, color: Colors.grey),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 4,
                    children: kAllCourses.map((c) {
                      return FilterChip(
                        label: Text(tr(c)),
                        selected: selectedCourses.contains(c),
                        onSelected: (v) => setDialogState(() {
                          if (v) {
                            selectedCourses.add(c);
                          } else {
                            selectedCourses.remove(c);
                          }
                        }),
                      );
                    }).toList(),
                  ),
                  if (selectedCourses.any(requiresAalimCertificate)) ...[
                    const SizedBox(height: 8),
                    Text(
                      tr(
                        'Tarjuma, Tafseer and other Islamic sciences can only be taught by an Aalim. Please upload your Aalim certificate in My Documents / Verification after registration.',
                      ),
                      style: const TextStyle(color: Colors.red),
                    ),
                  ],
                  const SizedBox(height: 14),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      tr('Teaching languages'),
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 8,
                    runSpacing: 4,
                    children: kTeachingLanguages.map((l) {
                      return FilterChip(
                        label: Text(tr(l)),
                        selected: selectedLanguages.contains(l),
                        onSelected: (v) => setDialogState(() {
                          if (v) {
                            selectedLanguages.add(l);
                          } else {
                            selectedLanguages.remove(l);
                          }
                        }),
                      );
                    }).toList(),
                  ),
                ],
                Row(
                  children: [
                    SizedBox(
                      width: 100,
                      child: DropdownButtonFormField<String>(
                        initialValue: countryCode,
                        decoration: InputDecoration(labelText: tr('Code')),
                        items: kCountryCodes
                            .map(
                              (c) => DropdownMenuItem(value: c, child: Text(c)),
                            )
                            .toList(),
                        onChanged: (v) => countryCode = v ?? '+92',
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextField(
                        controller: numberCtrl,
                        keyboardType: TextInputType.phone,
                        decoration: InputDecoration(
                          labelText: tr('Contact number (required)'),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: Text(tr('Cancel')),
            ),
            ElevatedButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: Text(tr('Save')),
            ),
          ],
        ),
      ),
    );
    if (ok == true) {
      var saved = false;
      final studentAge = int.tryParse(ageCtrl.text.trim());
      if (me.role == Role.teacher && selectedCourses.isEmpty) {
        if (context.mounted) {
          showSnack(context, 'Please select at least one course.', error: true);
        }
      } else if (me.role == Role.student &&
          (studentAge == null || studentAge < 4 || studentAge > 100)) {
        if (context.mounted) {
          showSnack(context, 'Please enter a valid age (4–100).', error: true);
        }
      } else if (me.role == Role.student &&
          coursesTouched &&
          studentCourseSelectionError(studyCategory, wantedCourses) != null) {
        if (context.mounted) {
          showSnack(
            context,
            studentCourseSelectionError(studyCategory, wantedCourses)!,
            error: true,
          );
        }
      } else if (!state.setContactNumber(me.id, countryCode, numberCtrl.text)) {
        if (context.mounted) {
          showSnack(
            context,
            'Contact number is required: country code + valid number.',
            error: true,
          );
        }
      } else if (me.role == Role.teacher) {
        state.updateTeacherProfile(
          me.id,
          name: nameCtrl.text,
          country: countryCtrl.text,
          bio: extraCtrl.text,
          courses: kAllCourses.where(selectedCourses.contains).toList(),
          languages: kTeachingLanguages
              .where(selectedLanguages.contains)
              .toList(),
        );
        saved = true;
      } else {
        state.updateStudentProfile(
          me.id,
          name: nameCtrl.text,
          country: countryCtrl.text,
          preferredTiming: extraCtrl.text,
          age: studentAge,
          wantedCourses: coursesTouched
              ? orderedWantedCourses(wantedCourses)
              : null,
          studyCategory: coursesTouched ? studyCategory : null,
        );
        saved = true;
      }
      if (saved && context.mounted) {
        showSnack(context, 'Profile updated.');
      }
    }
    nameCtrl.dispose();
    countryCtrl.dispose();
    extraCtrl.dispose();
    numberCtrl.dispose();
    ageCtrl.dispose();
  }
}
