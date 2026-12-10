// Complaints (FINAL spec Part 10) — Teacher and Student.
// Submit with category/subject/description/attachment/related user/priority;
// a unique ticket number is generated. Status + history are visible.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../file_picker_service.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

class ComplaintsScreen extends StatefulWidget {
  const ComplaintsScreen({super.key});
  @override
  State<ComplaintsScreen> createState() => _ComplaintsScreenState();
}

class _ComplaintsScreenState extends State<ComplaintsScreen> {
  String _category = kComplaintCategories.first;
  ComplaintPriority _priority = ComplaintPriority.medium;
  String? _relatedId;
  String? _attachmentName;
  final _subject = TextEditingController();
  final _description = TextEditingController();

  @override
  void dispose() {
    _subject.dispose();
    _description.dispose();
    super.dispose();
  }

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
        final related = me.role == Role.student
            ? state.teachers
                .where((t) => t.status == TeacherStatus.approved)
                .map((t) => state.userById(t.userId))
                .toList()
            : state.students
                .where((s) => s.teacherId == me.id)
                .map((s) => state.userById(s.userId))
                .toList();
        final mine = state.complaintsFor(me.id);
        return Scaffold(
          appBar: AppBar(title: Text(tr('Complaints'))),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SectionTitle(title: 'Submit a complaint'),
                DropdownButtonFormField<String>(
                  initialValue: _category,
                  decoration: InputDecoration(labelText: tr('Category')),
                  items: kComplaintCategories
                      .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                      .toList(),
                  onChanged: (v) => setState(() => _category = v!),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _subject,
                  decoration: InputDecoration(labelText: tr('Subject')),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _description,
                  maxLines: 4,
                  decoration: InputDecoration(
                      labelText: tr('Description'), alignLabelWithHint: true),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<String?>(
                  initialValue: _relatedId,
                  decoration: InputDecoration(
                      labelText: me.role == Role.student
                          ? 'Related teacher (optional)'
                          : 'Related student (optional)'),
                  items: [
                    DropdownMenuItem<String?>(
                        value: null, child: Text(tr('None'))),
                    ...related.map((u) => DropdownMenuItem<String?>(
                        value: u.id, child: Text(u.name))),
                  ],
                  onChanged: (v) => setState(() => _relatedId = v),
                ),
                const SizedBox(height: 12),
                Text(tr('Priority'),
                    style: TextStyle(fontWeight: FontWeight.w700)),
                Wrap(
                  spacing: 8,
                  children: ComplaintPriority.values
                      .map((p) => ChoiceChip(
                            label: Text(p.name),
                            selected: _priority == p,
                            onSelected: (_) => setState(() => _priority = p),
                          ))
                      .toList(),
                ),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(Icons.attach_file),
                  title: Text(_attachmentName ?? 'Attach screenshot'),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () async {
                    final picked = await FilePickerService.pickFile();
                    if (picked != null) {
                      setState(() => _attachmentName = picked);
                    }
                  },
                ),
                GoldButton(
                  label: tr('Submit complaint'),
                  icon: Icons.report_problem_outlined,
                  onPressed: () {
                    if (_subject.text.trim().isEmpty ||
                        _description.text.trim().isEmpty) {
                      showSnack(context, 'Please add a subject and description.',
                          error: true);
                      return;
                    }
                    final c = state.submitComplaint(
                      fromUserId: me.id,
                      category: _category,
                      subject: _subject.text.trim(),
                      description: _description.text.trim(),
                      attachmentName: _attachmentName,
                      relatedUserId: _relatedId,
                      priority: _priority,
                    );
                    _subject.clear();
                    _description.clear();
                    setState(() => _attachmentName = null);
                    showSnack(context,
                        'Complaint submitted. Ticket: ${c.ticketNumber}');
                  },
                ),
                const SectionTitle(title: 'My complaints'),
                if (mine.isEmpty)
                  Text(tr('No complaints yet.'),
                      style: TextStyle(color: HamnaColors.textMuted)),
                for (final c in mine)
                  Card(
                    child: ExpansionTile(
                      leading: const Icon(Icons.confirmation_number_outlined,
                          color: HamnaColors.navy),
                      title: Text(tr('${c.ticketNumber} • ${c.subject}'),
                          style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text(tr('${c.category} • Priority: ${c.priority.name} • ${fmtDate(c.date)}')),
                      trailing: chip(complaintStatusLabel(c.status)),
                      children: [
                        ListTile(
                          title: Text(c.description),
                          subtitle: Text([
                            if (c.attachmentName != null)
                              'Attachment: ${c.attachmentName}',
                            'History:',
                            ...c.history.map((h) => '• $h'),
                          ].join('\n')),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }
}
