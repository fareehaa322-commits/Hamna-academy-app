// After Google sign-up: choose Teacher/Student and give the required
// contact number (country code + number, admin-only record).
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../localization.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/student_course_picker.dart';
import 'home_shell.dart';
import 'login_screen.dart';

class GoogleCompleteProfileScreen extends StatefulWidget {
  const GoogleCompleteProfileScreen({super.key});

  @override
  State<GoogleCompleteProfileScreen> createState() =>
      _GoogleCompleteProfileScreenState();
}

class _GoogleCompleteProfileScreenState
    extends State<GoogleCompleteProfileScreen> {
  late Role _role;
  String _countryCode = '+92';
  final _numberCtrl = TextEditingController();
  final _countryCtrl = TextEditingController();
  final _ageCtrl = TextEditingController();
  bool _busy = false;
  String? _studyCategory;
  Set<String> _wantedCourses = {};
  bool _coursesConfirmed = false;

  @override
  void initState() {
    super.initState();
    final state = AppState.instance;
    _role =
        state.googlePreferredRole ??
        state.pendingGoogleProfile?.backendRole ??
        Role.student;
  }

  @override
  void dispose() {
    _numberCtrl.dispose();
    _countryCtrl.dispose();
    _ageCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!isValidContactNumber(_countryCode, _numberCtrl.text.trim())) {
      showSnack(
        context,
        'Contact number is required: choose country code and enter a valid number.',
        error: true,
      );
      return;
    }
    final studentAge = int.tryParse(_ageCtrl.text.trim());
    if (_role == Role.student &&
        (studentAge == null || studentAge < 4 || studentAge > 100)) {
      showSnack(context, 'Please enter a valid age (4–100).', error: true);
      return;
    }
    if (_role == Role.student) {
      final courseError = studentCourseSelectionError(
        _studyCategory,
        _wantedCourses,
      );
      if (courseError != null) {
        showSnack(context, courseError, error: true);
        return;
      }
      if (!_coursesConfirmed) {
        final ok = await confirmStudentCourseSelection(
          context,
          _studyCategory,
          _wantedCourses,
        );
        if (!mounted || !ok) return;
        _coursesConfirmed = true;
      }
    }
    setState(() => _busy = true);
    final result = await AppState.instance.completeGoogleProfile(
      role: _role,
      countryCode: _countryCode,
      number: _numberCtrl.text.trim(),
      country: _countryCtrl.text.trim(),
      studentAge: _role == Role.student ? studentAge : null,
      studyCategory: _role == Role.student ? _studyCategory : null,
      wantedCourses: _role == Role.student
          ? orderedWantedCourses(_wantedCourses)
          : const [],
    );
    if (!mounted) return;
    setState(() => _busy = false);
    if (result == GoogleAuthResult.success) {
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(builder: (_) => const HomeShell()),
        (route) => false,
      );
    } else {
      showSnack(
        context,
        'Could not complete your profile. Check your internet and try again.',
        error: true,
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final pending = AppState.instance.pendingGoogleProfile;
    return Scaffold(
      appBar: AppBar(title: Text(tr('Complete your profile'))),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              pending == null
                  ? 'Google sign-in'
                  : 'Welcome${pending.name.isEmpty ? '' : ', ${pending.name}'}!',
              style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                color: HamnaColors.navy,
              ),
            ),
            if (pending != null)
              Text(
                pending.email,
                style: const TextStyle(color: HamnaColors.textMuted),
              ),
            const SectionTitle(title: 'I am registering as'),
            Wrap(
              spacing: 8,
              children: [
                for (final r in [Role.student, Role.teacher])
                  ChoiceChip(
                    label: Text(roleLabel(r)),
                    selected: _role == r,
                    onSelected: (_) => setState(() => _role = r),
                  ),
              ],
            ),
            const SizedBox(height: 16),
            if (_role == Role.student) ...[
              StudentCoursePicker(
                category: _studyCategory,
                selected: _wantedCourses,
                onChanged: (category, selected) => setState(() {
                  _studyCategory = category;
                  _wantedCourses = selected;
                  _coursesConfirmed = false;
                }),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: _ageCtrl,
                keyboardType: TextInputType.number,
                inputFormatters: [
                  FilteringTextInputFormatter.digitsOnly,
                  LengthLimitingTextInputFormatter(3),
                ],
                decoration: InputDecoration(
                  labelText: tr('Student age (required)'),
                  helperText: tr('Please enter a valid age (4–100).'),
                  prefixIcon: Icon(Icons.cake_outlined),
                ),
              ),
              const SizedBox(height: 14),
            ],
            TextField(
              controller: _countryCtrl,
              decoration: InputDecoration(
                labelText: tr('Country'),
                prefixIcon: Icon(Icons.public),
              ),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                SizedBox(
                  width: 110,
                  child: DropdownButtonFormField<String>(
                    initialValue: _countryCode,
                    decoration: InputDecoration(labelText: tr('Country code')),
                    items: kCountryCodes
                        .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                        .toList(),
                    onChanged: (v) => setState(() => _countryCode = v ?? '+92'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: TextField(
                    controller: _numberCtrl,
                    keyboardType: TextInputType.phone,
                    decoration: InputDecoration(
                      labelText: tr('Contact number (required)'),
                      prefixIcon: Icon(Icons.phone_outlined),
                    ),
                  ),
                ),
              ],
            ),
            Text(
              tr(
                'Required for every teacher and student. Kept for admin/verification records only — never shown between teacher and student.',
              ),
              style: TextStyle(fontSize: 12, color: Colors.grey),
            ),
            const SizedBox(height: 20),
            GoldButton(
              label: _busy ? 'Please wait…' : 'Complete & continue',
              icon: Icons.check_circle_outline,
              onPressed: _busy ? null : _submit,
            ),
            TextButton(
              onPressed: () {
                AppState.instance.logout();
                Navigator.of(context).pushAndRemoveUntil(
                  MaterialPageRoute(builder: (_) => const LoginScreen()),
                  (route) => false,
                );
              },
              child: Text(tr('Cancel')),
            ),
          ],
        ),
      ),
    );
  }
}
