// HAMNA Academy — Admin: manage users screen.
import 'package:flutter/material.dart';
import '../../models.dart';
import '../../app_state.dart';
import '../../widgets/common.dart';

class ManageUsersScreen extends StatefulWidget {
  const ManageUsersScreen({super.key});

  @override
  State<ManageUsersScreen> createState() => _ManageUsersScreenState();
}

class _ManageUsersScreenState extends State<ManageUsersScreen> {
  final _searchCtrl = TextEditingController();
  String _query = '';

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _showUserDetail(BuildContext context, AppUser u) async {
    final state = AppState.instance;
    StudentProfile? student;
    String? currentTeacherId;
    if (u.role == Role.student) {
      try {
        student = state.studentByUserId(u.id);
        currentTeacherId = student.teacherId;
      } catch (_) {
        student = null;
      }
    }
    final approvedTeachers = state.teachers
        .where((t) => t.status == TeacherStatus.approved)
        .toList();
    String? selectedTeacherId = currentTeacherId;

    await showDialog<void>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setDlg) => AlertDialog(
          title: Text(u.name),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Role: ${roleLabel(u.role)}'),
                Text('Country: ${u.country}'),
                Text('Timezone: ${u.timezone}'),
                Text('Status: ${u.suspended ? 'Suspended' : 'Active'}'),
                if (student != null) ...[
                  const SizedBox(height: 8),
                  Text('Course: ${student.course}'),
                  Text('Level: ${student.level}'),
                  Text(
                      'Current teacher: ${student.teacherId == null ? 'None' : state.userById(student.teacherId!).name}'),
                  const SizedBox(height: 12),
                  const Text('Assign / reassign teacher',
                      style: TextStyle(fontWeight: FontWeight.w700)),
                  DropdownButton<String>(
                    isExpanded: true,
                    value: approvedTeachers.any(
                            (t) => t.userId == selectedTeacherId)
                        ? selectedTeacherId
                        : null,
                    hint: const Text('Select a teacher'),
                    items: approvedTeachers
                        .map((t) => DropdownMenuItem<String>(
                              value: t.userId,
                              child: Text(state.userById(t.userId).name),
                            ))
                        .toList(),
                    onChanged: (v) => setDlg(() => selectedTeacherId = v),
                  ),
                ],
              ],
            ),
          ),
          actions: [
            if (u.role == Role.student)
              ElevatedButton(
                onPressed: selectedTeacherId == null
                    ? null
                    : () {
                        state.assignTeacher(u.id, selectedTeacherId!);
                        Navigator.pop(ctx);
                        showSnack(context,
                            '${u.name} assigned to ${state.userById(selectedTeacherId!).name}.');
                      },
                child: const Text('Assign teacher'),
              ),
            ElevatedButton(
              onPressed: () async {
                final ok = await showConfirm(
                  context,
                  u.suspended ? 'Unsuspend user' : 'Suspend user',
                  u.suspended
                      ? 'Restore ${u.name}\'s access?'
                      : 'Suspend ${u.name}? They will not be able to log in.',
                );
                if (ok == true) {
                  state.suspendUser(u.id, !u.suspended);
                  if (context.mounted) {
                    Navigator.pop(ctx);
                    showSnack(context,
                        u.suspended ? '${u.name} unsuspended.' : '${u.name} suspended.');
                  }
                }
              },
              style: ElevatedButton.styleFrom(
                  backgroundColor:
                      u.suspended ? Colors.green : Colors.red),
              child: Text(u.suspended ? 'Unsuspend' : 'Suspend'),
            ),
            TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Close')),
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
        final q = _query.trim().toLowerCase();
        final users = state.users.where((u) {
          if (q.isEmpty) return true;
          return u.name.toLowerCase().contains(q) ||
              u.country.toLowerCase().contains(q) ||
              roleLabel(u.role).toLowerCase().contains(q);
        }).toList();
        return Scaffold(
          appBar: AppBar(title: const Text('Manage Users')),
          body: Column(
            children: [
              Padding(
                padding: const EdgeInsets.all(12),
                child: TextField(
                  controller: _searchCtrl,
                  decoration: const InputDecoration(
                    labelText: 'Search by name, role or country',
                    prefixIcon: Icon(Icons.search),
                  ),
                  onChanged: (v) => setState(() => _query = v),
                ),
              ),
              Expanded(
                child: users.isEmpty
                    ? const Center(
                        child: Text('No users match your search.',
                            style: TextStyle(color: Colors.grey)))
                    : ListView.builder(
                        padding:
                            const EdgeInsets.symmetric(horizontal: 12),
                        itemCount: users.length,
                        itemBuilder: (context, i) {
                          final u = users[i];
                          return Card(
                            child: ListTile(
                              leading: AvatarCircle(
                                  name: u.name, color: u.avatarColor),
                              title: Text(u.name,
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w700)),
                              subtitle: Text(
                                  '${roleLabel(u.role)} • ${u.country}'),
                              trailing: u.suspended
                                  ? chip('Suspended')
                                  : const Icon(Icons.chevron_right),
                              onTap: () => _showUserDetail(context, u),
                            ),
                          );
                        },
                      ),
              ),
            ],
          ),
        );
      },
    );
  }
}
