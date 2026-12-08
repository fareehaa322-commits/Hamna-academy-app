// Parent dashboard: children with teacher/progress/attendance,
// payment history for children, chat shortcut and complaint form.
// ChatListScreen is built by the other agent.
import 'package:flutter/material.dart';

import '../../app_state.dart';
import '../../models.dart';
import '../../theme.dart';
import '../../widgets/common.dart';
import '../attendance_screen.dart';
import '../chat_list_screen.dart';

class ParentDashboard extends StatelessWidget {
  const ParentDashboard({super.key});

  String _money(double v) => '\$${v.toStringAsFixed(2)}';

  Future<void> _complaintDialog(BuildContext context, String parentId) async {
    final aboutCtrl = TextEditingController();
    final textCtrl = TextEditingController();
    final submitted = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Submit a complaint'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: aboutCtrl,
              decoration: const InputDecoration(
                  labelText: 'About (teacher name or topic)'),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: textCtrl,
              maxLines: 4,
              decoration: const InputDecoration(
                  labelText: 'What happened?'),
            ),
          ],
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancel')),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Submit'),
          ),
        ],
      ),
    );
    final about = aboutCtrl.text.trim();
    final text = textCtrl.text.trim();
    aboutCtrl.dispose();
    textCtrl.dispose();
    if (submitted != true) return;
    if (about.isEmpty || text.isEmpty) {
      if (context.mounted) {
        showSnack(context, 'Please fill in both fields.', error: true);
      }
      return;
    }
    AppState.instance.addComplaint(Complaint(
      id: 'cp_${DateTime.now().millisecondsSinceEpoch}',
      fromUserId: parentId,
      about: about,
      text: text,
      date: DateTime.now(),
    ));
    if (context.mounted) {
      showSnack(context, 'Complaint submitted. Admin will review it.');
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null) {
          return const Center(child: Text('Please sign in.'));
        }
        final children = state.childrenOf(me.id);
        final childIds = children.map((c) => c.userId).toSet();
        final childPayments = state.payments
            .where((p) => childIds.contains(p.studentId))
            .toList()
          ..sort((a, b) => b.date.compareTo(a.date));

        return SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Assalamu Alaikum, ${me.name}',
                style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    color: HamnaColors.navy),
              ),
              const SizedBox(height: 4),
              const Text(
                "Your children's learning at a glance",
                style: TextStyle(color: HamnaColors.textMuted),
              ),
              const SizedBox(height: 16),
              const SectionTitle(title: 'My children'),
              if (children.isEmpty)
                const Text('No children linked to this account yet.',
                    style: TextStyle(color: HamnaColors.textMuted)),
              for (final child in children)
                _childCard(context, state, child),
              const SectionTitle(title: 'Payment history'),
              if (childPayments.isEmpty)
                const Text('No payments yet.',
                    style: TextStyle(color: HamnaColors.textMuted)),
              for (final p in childPayments.take(5))
                Card(
                  child: ListTile(
                    leading: const Icon(Icons.receipt_long,
                        color: HamnaColors.navy),
                    title: Text(
                        '${state.userById(p.studentId).name} — ${p.course}',
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle:
                        Text('${fmtDate(p.date)} • ${p.method}'),
                    trailing: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(_money(p.amount),
                            style: const TextStyle(
                                fontWeight: FontWeight.w800)),
                        chip(p.status.name),
                      ],
                    ),
                  ),
                ),
              const SizedBox(height: 20),
              GoldButton(
                label: 'Message Teachers',
                icon: Icons.chat_bubble_outline,
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                        builder: (_) => const ChatListScreen()),
                  );
                },
              ),
              const SizedBox(height: 10),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: () => _complaintDialog(context, me.id),
                  icon: const Icon(Icons.report_problem_outlined),
                  label: const Text('Submit a Complaint'),
                ),
              ),
              const SizedBox(height: 16),
            ],
          ),
        );
      },
    );
  }

  Widget _childCard(
      BuildContext context, AppState state, StudentProfile child) {
    final childUser = state.userById(child.userId);
    final teacherUser = child.teacherId == null
        ? null
        : state.userById(child.teacherId!);
    final childClasses = state.classesForStudent(child.userId);
    final completed =
        childClasses.where((c) => c.status == ClassStatus.completed).length;
    final attended =
        childClasses.where((c) => c.attended).length;
    final attendancePct =
        completed == 0 ? 0 : (attended * 100 / completed).round();
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                AvatarCircle(
                    name: childUser.name, color: childUser.avatarColor),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(childUser.name,
                          style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                              color: HamnaColors.navy)),
                      Text(
                        teacherUser == null
                            ? 'No teacher assigned'
                            : 'Teacher: ${teacherUser.name}',
                        style: const TextStyle(
                            color: HamnaColors.textMuted),
                      ),
                    ],
                  ),
                ),
                chip(child.level),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                const Text('Progress',
                    style: TextStyle(fontWeight: FontWeight.w700)),
                Text('${child.progressPercent.toStringAsFixed(0)}%',
                    style: const TextStyle(fontWeight: FontWeight.w700)),
              ],
            ),
            const SizedBox(height: 6),
            LinearProgressIndicator(
              value: child.progressPercent / 100,
              backgroundColor: HamnaColors.cardBorder,
              color: HamnaColors.gold,
              minHeight: 8,
            ),
            const SizedBox(height: 10),
            Text(
              '${child.course} • ${child.currentSurah} • ${child.lessonsCompleted} lessons',
              style: const TextStyle(color: HamnaColors.textMuted),
            ),
            const SizedBox(height: 4),
            Text(
              'Attendance: $attended of $completed completed classes ($attendancePct%)',
              style: const TextStyle(color: HamnaColors.textMuted),
            ),
            const SizedBox(height: 4),
            Builder(builder: (_) {
              final held = childClasses
                  .where((c) => c.attendance == AttendanceStatus.notHeld)
                  .length;
              return Text(
                child.teacherId == null
                    ? 'Monthly fee: not assigned yet'
                    : 'Monthly fee set by teacher: \$${state.effectiveFeeFor(child.userId, child.teacherId!).toStringAsFixed(2)}/month${child.teacherSetFee != null ? ' (agreed in chat, live now)' : ''} • Classes not held: $held',
                style: const TextStyle(color: HamnaColors.textMuted),
              );
            }),
            const SizedBox(height: 8),
            Align(
              alignment: Alignment.centerRight,
              child: TextButton.icon(
                onPressed: () {
                  Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => const AttendanceScreen()));
                },
                icon: const Icon(Icons.fact_check, size: 16),
                label: const Text('View attendance'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
