// Registration: Teacher or Student only (FINAL spec).
// Teacher onboarding collects: ID card (front + back) OR B-Form,
// profile photo, CV, intro video (optional), mobile number, previous
// teaching proof (optional), face verification.
// Student onboarding collects: name, age, Gmail, country/timezone,
// course/subject wanted, teacher gender preference, mobile (optional,
// admin records only). Accounts persist in the data layer;
// email-OTP verification uses Supabase Auth when connected.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../localization.dart';

import '../app_state.dart';
import '../models.dart';
import '../document_upload.dart';
import '../teacher_activation.dart';
import '../teacher_documents.dart';
import '../file_picker_service.dart';
import '../widgets/common.dart';
import '../widgets/google_sign_in_button.dart';
import '../widgets/student_course_picker.dart';
import 'email_verification_screen.dart';
import 'login_screen.dart';
import 'policies_screen.dart';

const _timezones = [
  'Asia/Karachi',
  'America/New_York',
  'Europe/London',
  'America/Toronto',
  'Australia/Sydney',
];

const _genderPreferences = ['Any', 'Male', 'Female'];

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  Role _role = Role.student;
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _countryCtrl = TextEditingController();
  final _mobileCtrl = TextEditingController();
  String _timezone = _timezones.first;
  String _countryCode = '+92';
  String _gender = 'Female';
  String _preferredLanguage = 'English';
  String _preferredTiming = 'Evening';
  final _referralCtrl = TextEditingController();
  final Set<String> _selectedLanguages = {'English', 'Urdu'};
  final _skillsCtrl = TextEditingController();

  // Student-only fields.
  final _ageCtrl = TextEditingController();
  String? _studyCategory;
  Set<String> _wantedCourses = {};
  bool _coursesConfirmed = false;
  String _genderPreference = _genderPreferences.first;

  // Teacher-only fields.
  final _bioCtrl = TextEditingController();
  final _experienceCtrl = TextEditingController();
  final _feeCtrl = TextEditingController();
  final _timingsCtrl = TextEditingController();
  final Set<String> _selectedCourses = {};
  String _idDocType = 'id_card'; // 'id_card' or 'b_form'
  final _idFrontCtrl = TextEditingController();
  final _idBackCtrl = TextEditingController();
  final _bFormCtrl = TextEditingController();
  final _profilePhotoCtrl = TextEditingController();
  final _cvCtrl = TextEditingController();
  final _introVideoCtrl = TextEditingController();
  final _teacherMobileCtrl = TextEditingController();
  final _previousProofCtrl = TextEditingController();

  bool _busy = false;
  final Map<TeacherDocumentKind, PickedFile> _pickedDocuments = {};

  @override
  void initState() {
    super.initState();
    // While the form is being filled, not after Register is pressed.
    AppState.instance.prefetchCoursesForSignup();
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    _countryCtrl.dispose();
    _mobileCtrl.dispose();
    _ageCtrl.dispose();
    _bioCtrl.dispose();
    _experienceCtrl.dispose();
    _feeCtrl.dispose();
    _timingsCtrl.dispose();
    _idFrontCtrl.dispose();
    _idBackCtrl.dispose();
    _bFormCtrl.dispose();
    _profilePhotoCtrl.dispose();
    _cvCtrl.dispose();
    _introVideoCtrl.dispose();
    _teacherMobileCtrl.dispose();
    _previousProofCtrl.dispose();
    _referralCtrl.dispose();
    _skillsCtrl.dispose();
    super.dispose();
  }

  /// Real file pick via Android document picker (platform channel).
  Future<void> _attach(
    TextEditingController ctrl,
    String label,
    TeacherDocumentKind kind,
  ) async {
    // Real bytes, not just a file name: registration must be able to
    // upload the document itself once a backend session exists.
    // Same picker as My Documents: a large gallery photo is resized
    // on the phone before any size check, and cancelled / too large /
    // wrong type / could-not-open are told apart plainly.
    final prepared = await pickTeacherDocument(kind);
    final picked = prepared.file;
    if (picked == null) {
      if (mounted && prepared.message != null) {
        showSnack(context, prepared.message!, error: prepared.isError);
      }
      return;
    }
    setState(() {
      ctrl.text = picked.name;
      _pickedDocuments[kind] = picked;
    });
    if (mounted) showSnack(context, 'Attached: ${picked.name}');
  }

  Future<void> _showDone(
    String title,
    String body, {
    String? verifyEmail,
  }) async {
    var choseVerification = false;
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title),
        content: Text(body),
        actions: [
          if (verifyEmail != null)
            ElevatedButton(
              onPressed: () {
                choseVerification = true;
                Navigator.pop(ctx);
                Navigator.of(context).pushReplacement(
                  MaterialPageRoute(
                    builder: (_) =>
                        EmailVerificationScreen(initialEmail: verifyEmail),
                  ),
                );
              },
              child: Text(tr('Verify email now')),
            ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx),
            child: Text(tr('OK')),
          ),
        ],
      ),
    );
    if (!mounted) return;
    if (!choseVerification) {
      Navigator.of(
        context,
      ).pushReplacement(MaterialPageRoute(builder: (_) => const LoginScreen()));
    }
  }

  String _backendNote(RegistrationBackendResult r) => switch (r) {
    RegistrationBackendResult.synced =>
      'Your account is saved on the academy server.',
    RegistrationBackendResult.emailConfirmationPending =>
      'Please confirm your email from the message we sent; your details sync to the server after your first confirmed login.',
    RegistrationBackendResult.alreadyRegistered =>
      'A server account already exists for this email — please log in to link it.',
    RegistrationBackendResult.pendingRetry =>
      'You are registered on this device. Server sync is pending (no connection?) and will retry automatically when you log in.',
    RegistrationBackendResult.notConfigured =>
      'You are registered on this device. Server sync is pending.',
  };

  Future<void> _submit() async {
    final name = _nameCtrl.text.trim();
    final email = _emailCtrl.text.trim();
    final password = _passwordCtrl.text;
    final country = _countryCtrl.text.trim();
    if (name.isEmpty || email.isEmpty || password.isEmpty) {
      showSnack(
        context,
        'Please fill in name, email and password.',
        error: true,
      );
      return;
    }
    if (password.length < 6) {
      showSnack(
        context,
        'Password must be at least 6 characters.',
        error: true,
      );
      return;
    }
    final number = _role == Role.teacher
        ? _teacherMobileCtrl.text.trim()
        : _mobileCtrl.text.trim();
    if (!isValidContactNumber(_countryCode, number)) {
      showSnack(
        context,
        'Contact number is required: choose country code and enter a valid number.',
        error: true,
      );
      return;
    }
    if (AppState.instance.users.any(
      (u) => u.email.toLowerCase() == email.toLowerCase(),
    )) {
      showSnack(
        context,
        'An account with this email already exists.',
        error: true,
      );
      return;
    }
    final mobile = fullContactNumber(_countryCode, number);

    if (_role == Role.teacher) {
      await _submitTeacher(name, email, password, country, mobile);
      return;
    }

    if (_role == Role.student) {
      final age = int.tryParse(_ageCtrl.text.trim());
      if (age == null || age < 4 || age > 100) {
        showSnack(context, 'Please enter a valid age (4–100).', error: true);
        return;
      }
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
      final wanted = orderedWantedCourses(_wantedCourses);
      final refCode = _referralCtrl.text.trim();
      // A code may belong to a teacher OR to another student.
      final ref = refCode.isEmpty
          ? null
          : await AppState.instance.resolveReferralCode(refCode);
      if (!mounted) return;
      final refTeacher = ref?.role == Role.teacher
          ? AppState.instance.teacherByReferralCode(refCode)
          : null;
      if (refCode.isNotEmpty && ref == null) {
        showSnack(
          context,
          'Reference code not found. Please check the code or leave it empty.',
          error: true,
        );
        return;
      }
      setState(() => _busy = true);
      final id = 'u_${DateTime.now().millisecondsSinceEpoch}';
      final user = AppUser(
        id: id,
        name: name,
        email: email,
        password: password,
        role: Role.student,
        country: country.isEmpty ? 'Pakistan' : country,
        timezone: _timezone,
        avatarColor: 0xFF0B1F3A,
        phoneNumber: mobile,
        gender: _gender,
        preferredLanguage: _preferredLanguage,
      );
      final profile = StudentProfile(
        userId: id,
        age: age,
        level: 'Beginner',
        // Reference student belongs to that same teacher.
        teacherId: refTeacher?.userId,
        source: refTeacher == null
            ? StudentSource.academy
            : StudentSource.teacherReferral,
        referredByTeacherId: refTeacher?.userId,
        course: wanted.first,
        wantedCourses: wanted,
        studyCategory: _studyCategory,
        teacherGenderPreference: _genderPreference,
        preferredLanguage: _preferredLanguage,
        preferredTiming: _preferredTiming,
        monthlyBudget: 0,
      );
      if (ref != null && ref.role == Role.student) {
        AppState.instance.applyStudentReferral(profile, ref);
      }
      AppState.instance.registerStudent(user, profile);
      final backend = await AppState.instance.syncRegistrationToBackend(
        user,
        password,
      );
      if (!mounted) return;
      setState(() => _busy = false);
      _showDone(
        'Welcome, $name!',
        'Your student account is created. ${_backendNote(backend)} You asked for ${wanted.join(', ')} with a $_genderPreference teacher. Next, verify your Gmail with a 6-digit OTP code.',
        verifyEmail: email,
      );
      return;
    }
  }

  Future<void> _submitTeacher(
    String name,
    String email,
    String password,
    String country,
    String mobile,
  ) async {
    final experience = int.tryParse(_experienceCtrl.text.trim());
    final fee = double.tryParse(_feeCtrl.text.trim());
    if (_bioCtrl.text.trim().isEmpty ||
        experience == null ||
        fee == null ||
        _selectedCourses.isEmpty) {
      showSnack(
        context,
        'For teachers: please add a bio, experience years, a monthly fee and at least one course.',
        error: true,
      );
      return;
    }
    // Mandatory documents: ID card (front + back) OR B-Form, mobile number.
    final idOk = _idDocType == 'id_card'
        ? _pickedDocuments.containsKey(TeacherDocumentKind.idCardFront) &&
              _pickedDocuments.containsKey(TeacherDocumentKind.idCardBack)
        : _pickedDocuments.containsKey(TeacherDocumentKind.bForm);
    if (!idOk) {
      showSnack(
        context,
        _idDocType == 'id_card'
            ? 'Please attach your ID card front and back photos.'
            : 'Please attach your B-Form photo.',
        error: true,
      );
      return;
    }
    // Intro video is optional (user rule 2026-12-12); it never blocks signup.
    if (mobile.isEmpty) {
      showSnack(context, 'Please enter your mobile number.', error: true);
      return;
    }
    setState(() => _busy = true);
    final id = 'u_${DateTime.now().millisecondsSinceEpoch}';
    // Name-based short code (e.g. BILAL); the backend confirms the
    // final unique code on sync, so the message below reads the
    // profile, not this local first guess.
    final referral = AppState.instance.teacherReferralCode(name);
    final user = AppUser(
      id: id,
      name: name,
      email: email,
      password: password,
      role: Role.teacher,
      country: country.isEmpty ? 'Pakistan' : country,
      timezone: _timezone,
      avatarColor: 0xFF0B1F3A,
      phoneNumber: mobile,
      gender: _gender,
    );
    final profile = TeacherProfile(
      userId: id,
      bio: _bioCtrl.text.trim(),
      qualifications: const [],
      certificates: const [],
      experienceYears: experience,
      courses: _selectedCourses.toList(),
      monthlyFee: fee,
      timings: _timingsCtrl.text.trim().isEmpty
          ? ['Mon–Fri 4:00–6:00 PM']
          : [_timingsCtrl.text.trim()],
      introVideoUrl: _introVideoCtrl.text.trim(),
      status: TeacherStatus.pending,
      rating: 0,
      reviewsCount: 0,
      referralCode: referral,
      faceVerified: false,
      languages: kTeachingLanguages.where(_selectedLanguages.contains).toList(),
      skills: _skillsCtrl.text
          .split(',')
          .map((e) => e.trim())
          .where((e) => e.isNotEmpty)
          .toList(),
      profilePhoto: _profilePhotoCtrl.text.trim().isEmpty
          ? null
          : _profilePhotoCtrl.text.trim(),
      identityDocumentType: _idDocType,
      identityFrontPhoto: _idFrontCtrl.text.trim().isEmpty
          ? null
          : _idFrontCtrl.text.trim(),
      identityBackPhoto: _idBackCtrl.text.trim().isEmpty
          ? null
          : _idBackCtrl.text.trim(),
      identityBFormPhoto: _bFormCtrl.text.trim().isEmpty
          ? null
          : _bFormCtrl.text.trim(),
      identityVerificationStatus: VerificationStatus.queued,
    );
    AppState.instance.registerTeacher(user, profile);
    AppState.instance.submitTeacherApplication(
      TeacherApplication(
        userId: id,
        idDocumentType: _idDocType,
        idFrontPhoto: _idFrontCtrl.text.trim().isEmpty
            ? null
            : _idFrontCtrl.text.trim(),
        idBackPhoto: _idBackCtrl.text.trim().isEmpty
            ? null
            : _idBackCtrl.text.trim(),
        bFormPhoto: _bFormCtrl.text.trim().isEmpty
            ? null
            : _bFormCtrl.text.trim(),
        profilePhoto: _profilePhotoCtrl.text.trim().isEmpty
            ? null
            : _profilePhotoCtrl.text.trim(),
        cvFile: _cvCtrl.text.trim().isEmpty ? null : _cvCtrl.text.trim(),
        introVideoFile: _introVideoCtrl.text.trim(),
        mobileNumber: mobile,
        previousProof: _previousProofCtrl.text.trim().isEmpty
            ? const []
            : _previousProofCtrl.text
                  .split(',')
                  .map((e) => e.trim())
                  .where((e) => e.isNotEmpty)
                  .toList(),
        faceVerified: false,
        submittedAt: DateTime.now(),
      ),
    );
    // Copying the picked files into app storage (an intro video can
    // be up to 30 MB, written with flush) used to finish completely
    // before the signup call even started. The two are independent —
    // staged documents only upload inside the final Submit round,
    // never at registration — so run the local copy and the network
    // signup together and wait for both before reporting anything.
    final queuedFuture = AppState.instance.queueRegistrationTeacherDocuments(
      user,
      _pickedDocuments,
    );
    final backend = await AppState.instance.syncRegistrationToBackend(
      user,
      password,
    );
    final queued = await queuedFuture;
    if (!mounted) return;
    setState(() => _busy = false);
    final stillQueued = AppState.instance.pendingTeacherDocumentCountFor(email);
    final uploaded = queued - stillQueued;
    final notUploaded = _pickedDocuments.length - uploaded;
    // Same email-code offer as a student, but only when a backend
    // account really exists. An already-registered email goes to
    // login; an offline/pending signup has no code to verify yet.
    final verifyEmail =
        backend == RegistrationBackendResult.synced ||
            backend == RegistrationBackendResult.emailConfirmationPending
        ? email
        : null;
    final verifyNote = verifyEmail == null ? '' : ' ${tr(kVerifyEmailNext)}';
    if (notUploaded == 0 && uploaded > 0) {
      _showDone(
        'Application submitted — documents under review',
        'Thank you, $name! ${_backendNote(backend)} Your documents were uploaded and are now UNDER REVIEW. After login, open My Documents / Verification to see each document status and complete face verification. Your referral code is ${profile.referralCode}.$verifyNote',
        verifyEmail: verifyEmail,
      );
    } else {
      _showDone(
        'Application saved — documents not uploaded yet',
        'Thank you, $name! ${_backendNote(backend)} $notUploaded document(s) are not uploaded yet; added files are safely stored on this phone and are NOT under review yet. Confirm your email, log in, complete all documents in My Documents / Verification (profile photo first, intro video optional), then press the one final Submit button. Your referral code is ${profile.referralCode}.$verifyNote',
        verifyEmail: verifyEmail,
      );
    }
  }

  Widget _attachRow({
    required String label,
    required TextEditingController ctrl,
    required TeacherDocumentKind kind,
  }) {
    return Row(
      children: [
        Expanded(
          child: TextField(
            controller: ctrl,
            readOnly: true,
            decoration: InputDecoration(
              labelText: label,
              prefixIcon: const Icon(Icons.attach_file),
            ),
          ),
        ),
        const SizedBox(width: 8),
        OutlinedButton(
          onPressed: () => _attach(ctrl, label, kind),
          child: Text(tr('Attach')),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final isTeacher = _role == Role.teacher;
    final isStudent = _role == Role.student;
    return Scaffold(
      appBar: AppBar(title: Text(tr('Create Account'))),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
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
            if (isStudent) ...[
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
            ],
            TextField(
              controller: _nameCtrl,
              decoration: InputDecoration(
                labelText: tr('Full name'),
                prefixIcon: Icon(Icons.person_outline),
              ),
            ),
            const SizedBox(height: 14),
            TextField(
              controller: _emailCtrl,
              keyboardType: TextInputType.emailAddress,
              decoration: InputDecoration(
                labelText: tr('Gmail address'),
                prefixIcon: Icon(Icons.email_outlined),
              ),
            ),
            const SizedBox(height: 14),
            TextField(
              controller: _passwordCtrl,
              obscureText: true,
              decoration: InputDecoration(
                labelText: tr('Password'),
                prefixIcon: Icon(Icons.lock_outline),
              ),
            ),
            const SizedBox(height: 14),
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
                    controller: isTeacher ? _teacherMobileCtrl : _mobileCtrl,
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
            SizedBox(height: 14),
            DropdownButtonFormField<String>(
              initialValue: _gender,
              decoration: InputDecoration(labelText: tr('Gender')),
              items: [
                DropdownMenuItem(value: 'Male', child: Text(tr('Male'))),
                DropdownMenuItem(value: 'Female', child: Text(tr('Female'))),
              ],
              onChanged: (v) => setState(() => _gender = v ?? 'Female'),
            ),
            const SizedBox(height: 14),
            DropdownButtonFormField<String>(
              initialValue: _timezone,
              decoration: InputDecoration(
                labelText: tr('Timezone'),
                prefixIcon: Icon(Icons.access_time),
              ),
              items: _timezones
                  .map((z) => DropdownMenuItem(value: z, child: Text(z)))
                  .toList(),
              onChanged: (v) {
                if (v != null) setState(() => _timezone = v);
              },
            ),
            if (isStudent) ...[
              const SectionTitle(title: 'Student details'),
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
              Text(
                tr('Teacher gender preference'),
                style: TextStyle(fontWeight: FontWeight.w700),
              ),
              SizedBox(height: 8),
              Wrap(
                spacing: 8,
                children: _genderPreferences
                    .map(
                      (g) => ChoiceChip(
                        label: Text(g),
                        selected: _genderPreference == g,
                        onSelected: (_) =>
                            setState(() => _genderPreference = g),
                      ),
                    )
                    .toList(),
              ),
              SizedBox(height: 14),
              DropdownButtonFormField<String>(
                initialValue: _preferredLanguage,
                decoration: InputDecoration(
                  labelText: tr('Preferred language'),
                ),
                items: kTeachingLanguages
                    .map((l) => DropdownMenuItem(value: l, child: Text(tr(l))))
                    .toList(),
                onChanged: (v) =>
                    setState(() => _preferredLanguage = v ?? 'English'),
              ),
              SizedBox(height: 14),
              DropdownButtonFormField<String>(
                initialValue: _preferredTiming,
                decoration: InputDecoration(
                  labelText: tr('Preferred class timing'),
                ),
                items: [
                  DropdownMenuItem(
                    value: 'Morning',
                    child: Text(tr('Morning')),
                  ),
                  DropdownMenuItem(
                    value: 'Afternoon',
                    child: Text(tr('Afternoon')),
                  ),
                  DropdownMenuItem(
                    value: 'Evening',
                    child: Text(tr('Evening')),
                  ),
                  DropdownMenuItem(value: 'Night', child: Text(tr('Night'))),
                ],
                onChanged: (v) =>
                    setState(() => _preferredTiming = v ?? 'Evening'),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _referralCtrl,
                textCapitalization: TextCapitalization.characters,
                decoration: InputDecoration(
                  labelText: tr('Teacher reference code (optional)'),
                  helperText: tr(
                    'If a teacher gave you a reference code, enter it here — you will be assigned to that teacher.',
                  ),
                  prefixIcon: Icon(Icons.qr_code_2_outlined),
                ),
              ),
            ],
            if (isTeacher) ...[
              const SectionTitle(title: 'Teacher details'),
              TextField(
                controller: _bioCtrl,
                maxLines: 3,
                decoration: InputDecoration(
                  labelText: tr('Short bio'),
                  prefixIcon: Icon(Icons.description_outlined),
                ),
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _experienceCtrl,
                      keyboardType: TextInputType.number,
                      decoration: InputDecoration(
                        labelText: tr('Experience (years)'),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: TextField(
                      controller: _feeCtrl,
                      keyboardType: const TextInputType.numberWithOptions(
                        decimal: true,
                      ),
                      decoration: InputDecoration(
                        labelText: tr('Monthly fee (\$)'),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _timingsCtrl,
                decoration: InputDecoration(
                  labelText: tr('Timings (e.g. Mon–Fri 4:00–6:00 PM)'),
                  prefixIcon: Icon(Icons.schedule),
                ),
              ),
              const SizedBox(height: 14),
              Text(
                tr('Courses I can teach'),
                style: TextStyle(fontWeight: FontWeight.w700),
              ),
              Text(
                tr(
                  'Select all that apply — Tarjuma/Tafseer teachers can also select Quran and Arabic Language.',
                ),
                style: TextStyle(fontSize: 12, color: Colors.grey),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 4,
                children: kAllCourses.map((c) {
                  final selected = _selectedCourses.contains(c);
                  return FilterChip(
                    label: Text(c),
                    selected: selected,
                    onSelected: (v) {
                      setState(() {
                        if (v) {
                          _selectedCourses.add(c);
                        } else {
                          _selectedCourses.remove(c);
                        }
                      });
                    },
                  );
                }).toList(),
              ),
              if (_selectedCourses.any(requiresAalimCertificate)) ...[
                const SizedBox(height: 8),
                Text(
                  tr(
                    'Tarjuma, Tafseer and other Islamic sciences can only be taught by an Aalim. Please upload your Aalim certificate in My Documents / Verification after registration.',
                  ),
                  style: const TextStyle(color: Colors.red),
                ),
              ],
              const SizedBox(height: 14),
              Text(
                tr('Teaching languages'),
                style: TextStyle(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                runSpacing: 4,
                children: kTeachingLanguages.map((l) {
                  final selected = _selectedLanguages.contains(l);
                  return FilterChip(
                    label: Text(tr(l)),
                    selected: selected,
                    onSelected: (v) => setState(() {
                      if (v) {
                        _selectedLanguages.add(l);
                      } else {
                        _selectedLanguages.remove(l);
                      }
                    }),
                  );
                }).toList(),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _skillsCtrl,
                decoration: InputDecoration(
                  labelText: tr('Skills (comma separated)'),
                ),
              ),
              const SectionTitle(title: 'Identity documents (mandatory)'),
              Text(
                tr(
                  'ID card front + back, OR a B-Form if you have no ID card. One of the two is mandatory.',
                ),
                style: TextStyle(fontSize: 12, color: Colors.grey),
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 8,
                children: [
                  ChoiceChip(
                    label: Text(tr('ID card')),
                    selected: _idDocType == 'id_card',
                    onSelected: (_) => setState(() => _idDocType = 'id_card'),
                  ),
                  ChoiceChip(
                    label: Text(tr('B-Form')),
                    selected: _idDocType == 'b_form',
                    onSelected: (_) => setState(() => _idDocType = 'b_form'),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              if (_idDocType == 'id_card') ...[
                _attachRow(
                  label: tr('ID card — front photo'),
                  ctrl: _idFrontCtrl,
                  kind: TeacherDocumentKind.idCardFront,
                ),
                const SizedBox(height: 12),
                _attachRow(
                  label: tr('ID card — back photo'),
                  ctrl: _idBackCtrl,
                  kind: TeacherDocumentKind.idCardBack,
                ),
              ] else
                _attachRow(
                  label: tr('B-Form photo'),
                  ctrl: _bFormCtrl,
                  kind: TeacherDocumentKind.bForm,
                ),
              const SizedBox(height: 12),
              _attachRow(
                label: tr('Profile photo'),
                ctrl: _profilePhotoCtrl,
                kind: TeacherDocumentKind.profilePicture,
              ),
              const SizedBox(height: 12),
              _attachRow(
                label: tr('CV'),
                ctrl: _cvCtrl,
                kind: TeacherDocumentKind.cv,
              ),
              const SizedBox(height: 12),
              _attachRow(
                label: tr('Intro video (optional)'),
                ctrl: _introVideoCtrl,
                kind: TeacherDocumentKind.introVideo,
              ),
              const SizedBox(height: 12),
              _attachRow(
                label: tr('Previous teaching proof (optional)'),
                ctrl: _previousProofCtrl,
                kind: TeacherDocumentKind.priorTeachingProof,
              ),
              const SizedBox(height: 12),
              Card(
                child: ListTile(
                  leading: Icon(Icons.face_retouching_natural_outlined),
                  title: Text(tr('Face verification')),
                  subtitle: Text(
                    'After registration, complete the real face '
                    'verification (liveness steps with camera) from '
                    'My Profile → Face Verification.',
                  ),
                ),
              ),
              const SizedBox(height: 8),
              Card(
                child: Padding(
                  padding: EdgeInsets.all(14),
                  child: Text(
                    tr(
                      'Your application will be reviewed and you will be notified of the decision.',
                    ),
                    style: TextStyle(fontWeight: FontWeight.w600),
                  ),
                ),
              ),
            ],
            const SizedBox(height: 24),
            GoldButton(
              label: _busy
                  ? 'Submitting…'
                  : isTeacher
                  ? 'Submit Teacher Application'
                  : 'Register',
              icon: Icons.how_to_reg,
              onPressed: _busy ? null : _submit,
            ),
            const SizedBox(height: 10),
            GoogleSignInButton(
              preferredRole: _role,
              label: tr('Sign up with Google'),
            ),
            const SizedBox(height: 8),
            TextButton(
              onPressed: () {
                Navigator.of(context).pushReplacement(
                  MaterialPageRoute(builder: (_) => const LoginScreen()),
                );
              },
              child: Text(tr('Already have an account? Login')),
            ),
            TextButton(
              onPressed: () => pushScreen(context, const PoliciesScreen()),
              child: Text(tr('Policies (Privacy, Refund, Terms & Conditions)')),
            ),
          ],
        ),
      ),
    );
  }
}
