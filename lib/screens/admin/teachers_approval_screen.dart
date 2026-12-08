// HAMNA Academy — Admin: teacher approval screen.
import 'package:flutter/material.dart';
import '../../models.dart';
import '../../app_state.dart';
import '../../widgets/common.dart';

class TeachersApprovalScreen extends StatelessWidget {
  const TeachersApprovalScreen({super.key});

  Widget _teacherCard(BuildContext context, TeacherProfile t) {
    final user = AppState.instance.userById(t.userId);
    final isPending = t.status == TeacherStatus.pending;
    final app = AppState.instance.applicationFor(t.userId);
    final now = DateTime.now();
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                AvatarCircle(name: user.name, color: user.avatarColor),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(user.name,
                          style: const TextStyle(
                              fontSize: 16, fontWeight: FontWeight.w800)),
                      Text('${user.country} • ${user.timezone}',
                          style: const TextStyle(
                              color: Colors.grey, fontSize: 12)),
                    ],
                  ),
                ),
                chip(t.status.name),
              ],
            ),
            const SizedBox(height: 10),
            Text(t.bio, style: const TextStyle(fontSize: 13)),
            const SizedBox(height: 8),
            Text('Courses: ${t.courses.join(', ')}'),
            Text('Monthly fee: \$${t.monthlyFee.toStringAsFixed(2)}'),
            Text('Experience: ${t.experienceYears} years'),
            if (t.certificates.isNotEmpty)
              Text('Certificates: ${t.certificates.join('; ')}'),
            if (t.qualifications.isNotEmpty)
              Text('Qualifications: ${t.qualifications.join('; ')}'),
            if (app != null) ...[
              const SizedBox(height: 10),
              const Text('Submitted documents',
                  style: TextStyle(fontWeight: FontWeight.w800)),
              Text('ID proof: ${app.idDocumentLabel}'),
              if (app.idFrontPhoto != null)
                Text('ID front: ${app.idFrontPhoto}'),
              if (app.idBackPhoto != null)
                Text('ID back: ${app.idBackPhoto}'),
              if (app.bFormPhoto != null)
                Text('B-Form: ${app.bFormPhoto}'),
              if (app.profilePhoto != null)
                Text('Profile photo: ${app.profilePhoto}'),
              if (app.cvFile != null) Text('CV: ${app.cvFile}'),
              if (app.introVideoFile != null)
                Text('Intro video: ${app.introVideoFile}'),
              Text(
                  'Mobile: ${app.mobileNumber} (admin/HR records only)'),
              if (app.previousProof.isNotEmpty)
                Text('Previous proof: ${app.previousProof.join(', ')}'),
              Text(
                  'Face verification: ${app.faceVerified ? 'Done' : 'Not done'}'),
              Text(
                  'Submitted: ${fmtDate(app.submittedAt)} • ${app.slaLabel(now)}'),
              if (app.isSlaOverdue(now))
                const Text('SLA overdue — decide today.',
                    style: TextStyle(
                        color: Colors.red, fontWeight: FontWeight.w700)),
            ],
            if (isPending) ...[
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: ElevatedButton.icon(
                      onPressed: () async {
                        final ok = await showConfirm(context,
                            'Approve teacher', 'Approve ${user.name} as a teacher? Their profile will become public.');
                        if (ok == true && context.mounted) {
                          AppState.instance.decideApplication(t.userId, true);
                          showSnack(context, '${user.name} approved.');
                        }
                      },
                      icon: const Icon(Icons.check),
                      label: const Text('Approve'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: () async {
                        final ok = await showConfirm(context,
                            'Reject teacher', 'Reject ${user.name}\'s teacher application?');
                        if (ok == true && context.mounted) {
                          AppState.instance.decideApplication(t.userId, false);
                          showSnack(context, '${user.name} rejected.');
                        }
                      },
                      icon: const Icon(Icons.close),
                      label: const Text('Reject'),
                      style: OutlinedButton.styleFrom(
                          foregroundColor: Colors.red,
                          side: const BorderSide(color: Colors.red)),
                    ),
                  ),
                ],
              ),
            ],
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
        final pending = state.teachers
            .where((t) => t.status == TeacherStatus.pending)
            .toList();
        final decided = state.teachers
            .where((t) => t.status != TeacherStatus.pending)
            .toList();
        final approved =
            state.teachers.where((t) => t.status == TeacherStatus.approved).length;
        final rejected =
            state.teachers.where((t) => t.status == TeacherStatus.rejected).length;
        return Scaffold(
          appBar: AppBar(title: const Text('Teacher Approvals')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                GridView.count(
                  crossAxisCount: 3,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  childAspectRatio: 1.4,
                  children: [
                    StatCard(
                        label: 'Pending',
                        value: '${pending.length}',
                        icon: Icons.pending_actions),
                    StatCard(
                        label: 'Approved',
                        value: '$approved',
                        icon: Icons.verified),
                    StatCard(
                        label: 'Rejected',
                        value: '$rejected',
                        icon: Icons.cancel),
                  ],
                ),
                const SectionTitle(title: 'Pending approval'),
                if (pending.isEmpty)
                  const Text('No pending applications.',
                      style: TextStyle(color: Colors.grey))
                else
                  for (final t in pending) _teacherCard(context, t),
                const SectionTitle(title: 'Approved & rejected'),
                if (decided.isEmpty)
                  const Text('None yet.',
                      style: TextStyle(color: Colors.grey))
                else
                  for (final t in decided) _teacherCard(context, t),
              ],
            ),
          ),
        );
      },
    );
  }
}
