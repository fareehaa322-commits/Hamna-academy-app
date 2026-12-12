// My Documents / Verification — the single place where a teacher
// submits every document (ID card front+back OR B-Form, profile
// photo, CV, intro video, face verification, optional proof) and
// sees each document's review status: Not submitted / Under review /
// Approved / Rejected (with reason). Approval is admin/HR on the web
// portals; the app never approves its own documents.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../file_picker_service.dart';
import '../models.dart';
import '../teacher_documents.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/document_fee.dart';
import 'face_verification_screen.dart';
import 'identity_scan_screen.dart';

class TeacherDocumentsScreen extends StatefulWidget {
  const TeacherDocumentsScreen({super.key});

  @override
  State<TeacherDocumentsScreen> createState() => _TeacherDocumentsScreenState();
}

class _TeacherDocumentsScreenState extends State<TeacherDocumentsScreen> {
  TeacherDocumentKind? _busyKind;
  final _experienceCtrl = TextEditingController();
  bool _experienceLoaded = false;
  bool _finalBusy = false;
  Map<String, dynamic>? _roundStatus;

  Future<void> _loadRound() async {
    final r = await AppState.instance.documentRoundStatus();
    if (mounted) setState(() => _roundStatus = r);
  }

  Future<void> _finalSubmit() async {
    if (!await ensureDocumentRoundFeePaid(context)) return;
    if (!mounted) return;
    setState(() => _finalBusy = true);
    final error = await AppState.instance.submitDocumentRound();
    await _loadRound();
    if (!mounted) return;
    setState(() => _finalBusy = false);
    showSnack(
      context,
      error ??
          'All documents submitted together. Scans are checked '
              'automatically; the rest are under review.',
      error: error != null,
    );
  }

  @override
  void initState() {
    super.initState();
    // Pull latest admin/HR decisions from the backend.
    () async {
      await AppState.instance.refreshTeacherDocuments();
      await _loadRound();
    }();
  }

  Future<void> _submit(TeacherDocumentKind kind) async {
    // Pick and validate FIRST: nobody pays the $5 fee and then
    // finds the file was the wrong type (2026-12-12 .mp4 profile
    // photo), and a wrong file never uses up a free submission.
    final picked = await FilePickerService.pickFileWithBytes();
    if (picked == null) {
      if (mounted) {
        showSnack(
          context,
          'No file selected (or file too large).',
          error: true,
        );
      }
      return;
    }
    final wrongType = documentFileTypeError(kind, picked.name, picked.mimeType);
    if (wrongType != null) {
      if (mounted) showSnack(context, wrongType, error: true);
      return;
    }
    if (!mounted) return;
    setState(() => _busyKind = kind);
    final error = await AppState.instance.submitTeacherDocument(kind, picked);
    if (!mounted) return;
    setState(() => _busyKind = null);
    showSnack(
      context,
      error ?? stagedDocumentMessage,
      error:
          error != null &&
          !isQueuedDocumentMessage(error) &&
          !isStagedDocumentMessage(error),
    );
  }

  Color _chipColor(VerificationStatus s) => switch (s) {
    VerificationStatus.notSubmitted => HamnaColors.textMuted,
    VerificationStatus.queued => const Color(0xFFB54708),
    VerificationStatus.pending => const Color(0xFFB54708),
    VerificationStatus.verified => HamnaColors.green,
    VerificationStatus.rejected => HamnaColors.red,
  };

  Widget _statusChip(VerificationStatus s) => Chip(
    label: Text(
      documentStatusChipLabel(s),
      style: TextStyle(
        color: _chipColor(s),
        fontWeight: FontWeight.w700,
        fontSize: 12,
      ),
    ),
    side: BorderSide(color: _chipColor(s)),
    backgroundColor: Colors.transparent,
    visualDensity: VisualDensity.compact,
  );

  Widget _documentRow(
    TeacherDocumentKind kind,
    TeacherDocumentRecord? record, {
    required bool mandatory,
  }) {
    final status = record?.status ?? VerificationStatus.notSubmitted;
    final isFace = kind == TeacherDocumentKind.faceVerification;
    final locked = documentApprovedLocked(status);
    final meNow = AppState.instance.currentUser;
    final allRecords = meNow == null
        ? const <TeacherDocumentKind, TeacherDocumentRecord>{}
        : AppState.instance.teacherDocumentsFor(meNow.id);
    final blockedByPhoto =
        kind != TeacherDocumentKind.profilePicture &&
        !profilePhotoReady(allRecords);
    final invalidPending =
        status == VerificationStatus.pending &&
        !documentRecordPresent(kind, record);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    kind.label,
                    style: const TextStyle(
                      fontWeight: FontWeight.w800,
                      color: HamnaColors.navy,
                    ),
                  ),
                ),
                _statusChip(status),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              tr(mandatory ? 'Mandatory' : 'Optional'),
              style: const TextStyle(
                color: HamnaColors.textMuted,
                fontSize: 12,
              ),
            ),
            if (record?.fileName != null)
              Text(
                tr('File: ${record!.fileName}'),
                style: const TextStyle(
                  color: HamnaColors.textMuted,
                  fontSize: 12,
                ),
              ),
            if (record?.submittedAt != null)
              Text(
                tr('Submitted: ${fmtDate(record!.submittedAt!)}'),
                style: const TextStyle(
                  color: HamnaColors.textMuted,
                  fontSize: 12,
                ),
              ),
            if (status == VerificationStatus.rejected &&
                record?.rejectionReason != null &&
                record!.rejectionReason!.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text(
                  tr('Reason: ${record.rejectionReason}'),
                  style: const TextStyle(color: HamnaColors.red, fontSize: 12),
                ),
              ),
            if (status == VerificationStatus.rejected)
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text(
                  tr(rejectedDocumentResubmitMessage),
                  style: const TextStyle(
                    color: HamnaColors.textMuted,
                    fontSize: 12,
                  ),
                ),
              ),
            const SizedBox(height: 10),
            if (locked)
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text(
                  tr(approvedDocumentLockedMessage),
                  style: const TextStyle(
                    color: HamnaColors.green,
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            if (invalidPending)
              const Padding(
                padding: EdgeInsets.only(top: 4),
                child: Text(
                  'This file is the wrong type and does not count. '
                  'Please add the correct file - you will not be '
                  'charged for our earlier mistake.',
                  style: TextStyle(color: HamnaColors.red, fontSize: 12),
                ),
              ),
            if (blockedByPhoto)
              const Padding(
                padding: EdgeInsets.only(top: 4),
                child: Text(
                  'Add your own profile photo first.',
                  style: TextStyle(color: HamnaColors.textMuted, fontSize: 12),
                ),
              ),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                onPressed: locked || _busyKind != null || blockedByPhoto
                    ? null
                    : () {
                        if (isFace) {
                          pushScreen(context, const FaceVerificationScreen());
                        } else if (kind.isIdentity) {
                          pushScreen(context, IdentityScanScreen(kind: kind));
                        } else {
                          _submit(kind);
                        }
                      },
                icon: _busyKind == kind
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : Icon(
                        locked
                            ? Icons.lock_outline
                            : isFace
                            ? Icons.face_retouching_natural_outlined
                            : kind.isIdentity
                            ? Icons.document_scanner_outlined
                            : Icons.upload_file_outlined,
                      ),
                label: Text(
                  locked
                      ? 'Approved — locked'
                      : isFace
                      ? (status == VerificationStatus.notSubmitted
                            ? 'Start face verification'
                            : 'Redo face verification')
                      : kind.isIdentity
                      ? (status == VerificationStatus.notSubmitted
                            ? 'Scan with camera'
                            : 'Scan again')
                      : (status == VerificationStatus.notSubmitted
                            ? 'Add document'
                            : 'Change document'),
                ),
              ),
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
        final me = state.currentUser;
        if (me == null || me.role != Role.teacher) {
          return Scaffold(
            body: Center(child: Text(tr('Teachers only. Please log in.'))),
          );
        }
        final teacher = state.teacherByUserId(me.id);
        final records = state.teacherDocumentsFor(me.id);
        final summary = state.documentsSummaryFor(me.id);
        final identityType = teacher.identityDocumentType ?? 'id_card';
        final mandatory = mandatoryDocumentKinds(
          identityType,
          courses: teacher.courses,
        );
        final bannerColor = switch (summary.overall) {
          DocumentsOverall.verified => HamnaColors.greenSoft,
          DocumentsOverall.rejected => HamnaColors.redSoft,
          DocumentsOverall.underReview => HamnaColors.goldSoft,
          DocumentsOverall.actionNeeded => const Color(0xFFFFF8E1),
        };
        return Scaffold(
          appBar: AppBar(title: Text(tr('My Documents / Verification'))),
          body: RefreshIndicator(
            onRefresh: state.refreshTeacherDocuments,
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                Card(
                  color: bannerColor,
                  child: ListTile(
                    leading: Icon(
                      summary.overall == DocumentsOverall.verified
                          ? Icons.verified_outlined
                          : summary.overall == DocumentsOverall.underReview
                          ? Icons.hourglass_top_outlined
                          : Icons.assignment_late_outlined,
                      color: HamnaColors.navy,
                    ),
                    title: Text(
                      summary.bannerTitle,
                      style: const TextStyle(fontWeight: FontWeight.w800),
                    ),
                    subtitle: Text(summary.bannerBody),
                  ),
                ),
                const SectionTitle(title: '1. Your profile photo (first)'),
                const Text(
                  'Your own profile photo is mandatory and comes first '
                  '- in hijab or otherwise. A photo only, not a video. '
                  'Then complete all documents and face verification, '
                  'and press the one final Submit button at the bottom.',
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
                const SizedBox(height: 8),
                _documentRow(
                  TeacherDocumentKind.profilePicture,
                  records[TeacherDocumentKind.profilePicture],
                  mandatory: true,
                ),
                const SectionTitle(title: '2. Identity document'),
                const Text(
                  'Choose one and scan it with your camera: national ID '
                  'card (front + back), passport, driving licence or '
                  'B-Form. Scanned documents are approved automatically.',
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  children: [
                    for (final (value, label) in const [
                      ('id_card', 'National ID'),
                      ('passport', 'Passport'),
                      ('driving_licence', 'Driving licence'),
                      ('b_form', 'B-Form'),
                    ])
                      ChoiceChip(
                        label: Text(label),
                        selected: identityType == value,
                        onSelected: (_) =>
                            state.setIdentityDocumentType(me.id, value),
                      ),
                  ],
                ),
                const SizedBox(height: 12),
                if (identityType == 'b_form')
                  _documentRow(
                    TeacherDocumentKind.bForm,
                    records[TeacherDocumentKind.bForm],
                    mandatory: true,
                  )
                else if (identityType == 'passport')
                  _documentRow(
                    TeacherDocumentKind.passport,
                    records[TeacherDocumentKind.passport],
                    mandatory: true,
                  )
                else if (identityType == 'driving_licence')
                  _documentRow(
                    TeacherDocumentKind.drivingLicence,
                    records[TeacherDocumentKind.drivingLicence],
                    mandatory: true,
                  )
                else ...[
                  _documentRow(
                    TeacherDocumentKind.idCardFront,
                    records[TeacherDocumentKind.idCardFront],
                    mandatory: true,
                  ),
                  _documentRow(
                    TeacherDocumentKind.idCardBack,
                    records[TeacherDocumentKind.idCardBack],
                    mandatory: true,
                  ),
                ],
                const SectionTitle(
                  title: '3. Required documents and face verification',
                ),
                for (final kind in mandatory.where(
                  (k) =>
                      !k.isIdentity && k != TeacherDocumentKind.profilePicture,
                ))
                  _documentRow(kind, records[kind], mandatory: true),
                const SectionTitle(title: 'Previous experience'),
                const Text(
                  'Mention your previous teaching experience — where you '
                  'taught, for how long, and which courses. This is shown '
                  'on your teacher profile after approval.',
                  style: TextStyle(color: HamnaColors.textMuted),
                ),
                const SizedBox(height: 8),
                Builder(
                  builder: (_) {
                    if (!_experienceLoaded) {
                      _experienceCtrl.text = teacher.previousExperience;
                      _experienceLoaded = true;
                    }
                    return TextField(
                      controller: _experienceCtrl,
                      maxLines: 3,
                      decoration: InputDecoration(
                        labelText: tr('Previous experience'),
                        hintText: tr(
                          'e.g. 3 years teaching Noorani Qaida and Nazra online to kids in the UK and USA',
                        ),
                      ),
                    );
                  },
                ),
                const SizedBox(height: 8),
                OutlinedButton.icon(
                  icon: const Icon(Icons.save_outlined),
                  label: Text(tr('Save previous experience')),
                  onPressed: () {
                    state.setPreviousExperience(me.id, _experienceCtrl.text);
                    showSnack(context, 'Previous experience saved.');
                  },
                ),
                const SectionTitle(title: 'CV template — what to include'),
                const Card(
                  child: Padding(
                    padding: EdgeInsets.all(14),
                    child: Text(
                      'Your CV should contain:\n'
                      '1. Full name (same as ID card) and country\n'
                      '2. Qualifications (Hifz, Tajweed, Ijazah, degrees)\n'
                      '3. Previous teaching experience (where, how long)\n'
                      '4. Courses you can teach\n'
                      '5. Languages you can teach in\n'
                      '6. Certificates\n'
                      'Do not write your phone number or email in the CV '
                      'shown to students.',
                    ),
                  ),
                ),
                const SectionTitle(title: 'Optional documents'),
                for (final kind in TeacherDocumentKind.values.where(
                  (k) => k.isOptional,
                ))
                  _documentRow(kind, records[kind], mandatory: false),
                const SectionTitle(title: '4. Final Submit - all together'),
                Builder(
                  builder: (_) {
                    final missing = missingDocumentKinds(mandatory, records);
                    final staged = state.pendingTeacherDocumentCountFor(
                      me.email,
                    );
                    final open = _roundStatus?['open_round_id'] != null;
                    final can = canFinalSubmitDocuments(
                      mandatory: mandatory,
                      records: records,
                      stagedCount: staged,
                      openRound: open,
                    );
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          missing.isEmpty
                              ? 'Checklist complete. Approved documents stay '
                                    'locked and are not sent again. The first '
                                    '2 complete submissions are free; after '
                                    'that one \$5 payment covers all documents.'
                              : 'Still missing: ${missing.map((k) => k.label).join(', ')}.',
                          style: const TextStyle(color: HamnaColors.textMuted),
                        ),
                        const SizedBox(height: 10),
                        GoldButton(
                          label: _finalBusy
                              ? 'Submitting all documents...'
                              : 'Submit all documents',
                          icon: Icons.send_outlined,
                          onPressed: can && !_finalBusy ? _finalSubmit : null,
                        ),
                      ],
                    );
                  },
                ),
                const SizedBox(height: 12),
                const Text(
                  'Your documents are checked carefully — face photo, '
                  'ID card and name, intro video and CV. Pull down to '
                  'refresh your status.',
                  style: TextStyle(color: HamnaColors.textMuted, fontSize: 12),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

/// Overall verification banner for the teacher dashboard; tapping
/// opens My Documents / Verification.
class DocumentsBanner extends StatelessWidget {
  const DocumentsBanner({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppState.instance;
    final me = state.currentUser;
    if (me == null || me.role != Role.teacher) return const SizedBox.shrink();
    final summary = state.documentsSummaryFor(me.id);
    final color = switch (summary.overall) {
      DocumentsOverall.verified => HamnaColors.greenSoft,
      DocumentsOverall.rejected => HamnaColors.redSoft,
      DocumentsOverall.underReview => HamnaColors.goldSoft,
      DocumentsOverall.actionNeeded => const Color(0xFFFFF8E1),
    };
    return Card(
      color: color,
      child: ListTile(
        leading: const Icon(
          Icons.folder_open_outlined,
          color: HamnaColors.navy,
        ),
        title: Text(
          tr('My Documents — ${summary.bannerTitle}'),
          style: const TextStyle(fontWeight: FontWeight.w800),
        ),
        subtitle: Text(summary.bannerBody),
        trailing: const Icon(Icons.chevron_right),
        onTap: () => pushScreen(context, const TeacherDocumentsScreen()),
      ),
    );
  }
}
