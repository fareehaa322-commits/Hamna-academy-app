// HR dashboard (SPEC v2): teacher approvals, teacher list, student
// assignment. Assignment follows the subscription rule — teachers with an
// active app subscription get priority (more students).
import 'package:flutter/material.dart';

import '../../app_state.dart';
import '../../models.dart';
import '../../theme.dart';
import '../../widgets/common.dart';
import '../admin/teachers_approval_screen.dart';
import '../attendance_screen.dart';
import '../subscriptions_screen.dart';

class HrDashboard extends StatelessWidget {
  const HrDashboard({super.key});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        final pending = state.pendingApplications;
        final teachers = state.teachers;
        final approved =
            teachers.where((t) => t.status == TeacherStatus.approved).length;
        final unassigned =
            state.students.where((s) => s.teacherId == null).toList();
        final activeSubs = state.teacherSubscriptions
            .where((s) => s.active)
            .length;

        return SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Assalamu Alaikum, ${me?.name ?? 'HR'}',
                style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: HamnaColors.navy),
              ),
              const SizedBox(height: 4),
              const Text(
                'HR dashboard — teachers & assignments',
                style: TextStyle(color: HamnaColors.textMuted),
              ),
              const SizedBox(height: 16),
              GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                crossAxisSpacing: 10,
                mainAxisSpacing: 10,
                childAspectRatio: 1.6,
                children: [
                  StatCard(
                      label: 'Pending approvals',
                      value: '${pending.length}',
                      icon: Icons.pending_actions,
                      color: HamnaColors.amber),
                  StatCard(
                      label: 'Approved teachers',
                      value: '$approved',
                      icon: Icons.verified,
                      color: HamnaColors.green),
                  StatCard(
                      label: 'Unassigned students',
                      value: '${unassigned.length}',
                      icon: Icons.person_add),
                  StatCard(
                      label: 'Active subscriptions',
                      value: '$activeSubs',
                      icon: Icons.subscriptions),
                ],
              ),
              const SectionTitle(title: 'Approvals needing a decision'),
              if (pending.isEmpty)
                const Text('No applications waiting.',
                    style: TextStyle(color: HamnaColors.textMuted))
              else
                for (final app in pending)
                  Card(
                    child: ListTile(
                      leading: AvatarCircle(
                          name: state.userById(app.userId).name,
                          color: state.userById(app.userId).avatarColor),
                      title: Text(state.userById(app.userId).name,
                          style:
                              const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text(
                          '${app.idDocumentLabel} • ${app.slaLabel(DateTime.now())}'),
                      trailing: chip(app.isSlaOverdue(DateTime.now())
                          ? 'Overdue'
                          : 'Pending'),
                      onTap: () => Navigator.of(context).push(
                          MaterialPageRoute(
                              builder: (_) =>
                                  const TeachersApprovalScreen())),
                    ),
                  ),
              const SectionTitle(title: 'Quick actions'),
              _actionCard(
                context,
                icon: Icons.how_to_reg,
                title: 'Teacher Approvals',
                subtitle: '${pending.length} application(s) waiting',
                onTap: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => const TeachersApprovalScreen())),
              ),
              _actionCard(
                context,
                icon: Icons.subscriptions,
                title: 'Subscriptions',
                subtitle: 'Plans \$10 / \$20 / \$30 — who is active',
                onTap: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => const SubscriptionsScreen())),
              ),
              _actionCard(
                context,
                icon: Icons.fact_check,
                title: 'Attendance',
                subtitle: 'Which classes happened and which did not',
                onTap: () => Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => const AttendanceScreen())),
              ),
              const SectionTitle(title: 'Teachers by assignment priority'),
              const Text(
                'Teachers with an active subscription are listed first — they get more students.',
                style: TextStyle(fontSize: 12, color: Colors.grey),
              ),
              const SizedBox(height: 8),
              for (final t in state.teachersByAssignmentPriority())
                Card(
                  child: ListTile(
                    leading: AvatarCircle(
                        name: state.userById(t.userId).name,
                        color: state.userById(t.userId).avatarColor),
                    title: Text(state.userById(t.userId).name,
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text(
                        '${t.courses.join(', ')} • ${t.studentsCount} students'),
                    trailing:
                        chip(state.assignmentPriorityLabel(t.userId)),
                  ),
                ),
              const SectionTitle(title: 'Unassigned students'),
              if (unassigned.isEmpty)
                const Text('Every student has a teacher.',
                    style: TextStyle(color: HamnaColors.textMuted))
              else
                for (final s in unassigned)
                  _AssignStudentCard(student: s),
            ],
          ),
        );
      },
    );
  }

  Widget _actionCard(BuildContext context,
      {required IconData icon,
      required String title,
      required String subtitle,
      required VoidCallback onTap}) {
    return Card(
      child: ListTile(
        leading: Icon(icon, color: HamnaColors.navy),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Text(subtitle),
        trailing: const Icon(Icons.chevron_right, color: HamnaColors.navy),
        onTap: onTap,
      ),
    );
  }
}

class _AssignStudentCard extends StatefulWidget {
  final StudentProfile student;
  const _AssignStudentCard({required this.student});

  @override
  State<_AssignStudentCard> createState() => _AssignStudentCardState();
}

class _AssignStudentCardState extends State<_AssignStudentCard> {
  String? _selectedTeacherId;

  @override
  Widget build(BuildContext context) {
    final state = AppState.instance;
    final student = widget.student;
    // Priority order: subscribed teachers first.
    final options = state.teachersByAssignmentPriority();
    _selectedTeacherId ??= options.isEmpty ? null : options.first.userId;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(state.userById(student.userId).name,
                style:
                    const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
            Text(
                '${student.course} (${courseCategoryLabel(student.course)}) • ${student.level} • prefers ${student.teacherGenderPreference} teacher'),
            const SizedBox(height: 10),
            DropdownButtonFormField<String>(
              isExpanded: true,
              initialValue: _selectedTeacherId,
              decoration:
                  const InputDecoration(labelText: 'Assign to teacher'),
              items: options
                  .map((t) => DropdownMenuItem(
                        value: t.userId,
                        child: Text(
                          '${state.userById(t.userId).name} — ${state.assignmentPriorityLabel(t.userId)}',
                          overflow: TextOverflow.ellipsis,
                        ),
                      ))
                  .toList(),
              onChanged: (v) => setState(() => _selectedTeacherId = v),
            ),
            const SizedBox(height: 10),
            GoldButton(
              label: 'Assign teacher',
              icon: Icons.person_add,
              onPressed: _selectedTeacherId == null
                  ? null
                  : () {
                      state.assignTeacher(
                          student.userId, _selectedTeacherId!);
                      showSnack(context,
                          '${state.userById(student.userId).name} assigned to ${state.userById(_selectedTeacherId!).name}.');
                    },
            ),
          ],
        ),
      ),
    );
  }
}
