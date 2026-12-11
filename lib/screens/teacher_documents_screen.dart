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

  @override
  void initState() {
    super.initState();
    // Pull latest admin/HR decisions from the backend.
    () async {
      final me = AppState.instance.currentUser;
      if (me != null) {
        await AppState.instance.flushPendingTeacherDocuments(me);
      }
      await AppState.instance.refreshTeacherDocuments();
    }();
  }

  Future<void> _submit(TeacherDocumentKind kind) async {
    if (!await ensureDocumentFeePaid(context, kind)) return;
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
    setState(() => _busyKind = kind);
    final error = await AppState.instance.submitTeacherDocument(kind, picked);
    if (!mounted) return;
    setState(() => _busyKind = null);
    showSnack(
      context,
      error ?? '${kind.label} submitted — under review.',
      error: error != null && !isQueuedDocumentMessage(error),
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
            SizedBox(
              width: double.infinity,
              child: OutlinedButton.icon(
                onPressed: locked || _busyKind != null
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
                            ? 'Submit'
                            : 'Resubmit'),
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
                const SectionTitle(title: 'Identity document'),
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
                const SectionTitle(title: 'Required documents'),
                for (final kind in mandatory.where((k) => !k.isIdentity))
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
