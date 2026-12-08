// HAMNA Academy — Admin: complaints & reported chats screen.
import 'package:flutter/material.dart';
import '../../models.dart';
import '../../app_state.dart';
import '../../widgets/common.dart';

class ComplaintsScreen extends StatelessWidget {
  const ComplaintsScreen({super.key});

  String _complaintLabel(ComplaintStatus s) => switch (s) {
        ComplaintStatus.open => 'Open',
        ComplaintStatus.inReview => 'In review',
        ComplaintStatus.resolved => 'Resolved',
      };

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final complaints = [...state.complaints]
          ..sort((a, b) => b.date.compareTo(a.date));
        final reported = [...state.reportedChats]
          ..sort((a, b) => b.date.compareTo(a.date));
        final openCount = complaints
            .where((c) => c.status != ComplaintStatus.resolved)
            .length;

        return Scaffold(
          appBar: AppBar(title: const Text('Complaints & Reports')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('$openCount open complaint${openCount == 1 ? '' : 's'} • '
                    '${reported.where((r) => !r.resolved).length} unresolved reported chats',
                    style: const TextStyle(color: Colors.grey)),
                const SectionTitle(title: 'Complaints'),
                if (complaints.isEmpty)
                  const Text('No complaints.',
                      style: TextStyle(color: Colors.grey))
                else
                  for (final c in complaints)
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(c.about,
                                      style: const TextStyle(
                                          fontWeight: FontWeight.w800)),
                                ),
                                chip(_complaintLabel(c.status)),
                              ],
                            ),
                            const SizedBox(height: 4),
                            Text('From: ${state.userById(c.fromUserId).name} • ${fmtDate(c.date)}',
                                style: const TextStyle(
                                    fontSize: 12, color: Colors.grey)),
                            const SizedBox(height: 6),
                            Text(c.text),
                            if (c.status != ComplaintStatus.resolved) ...[
                              const SizedBox(height: 10),
                              ElevatedButton.icon(
                                onPressed: () async {
                                  final ok = await showConfirm(
                                      context,
                                      'Resolve complaint',
                                      'Mark this complaint as resolved?');
                                  if (ok == true && context.mounted) {
                                    state.resolveComplaint(c.id);
                                    showSnack(
                                        context, 'Complaint resolved.');
                                  }
                                },
                                icon: const Icon(Icons.check),
                                label: const Text('Resolve'),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ),
                const SectionTitle(title: 'Reported chats'),
                const Text(
                  'Moderation actions are logged (demo). Reported messages are shown for review; resolving one marks it in the moderation log.',
                  style: TextStyle(fontSize: 12, color: Colors.grey),
                ),
                const SizedBox(height: 8),
                if (reported.isEmpty)
                  const Text('No reported chats.',
                      style: TextStyle(color: Colors.grey))
                else
                  for (final r in reported)
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text('Reported by: ${state.userById(r.reportedBy).name}',
                                      style: const TextStyle(
                                          fontWeight: FontWeight.w700)),
                                ),
                                chip(r.resolved ? 'Resolved' : 'Open'),
                              ],
                            ),
                            Text('Reason: ${r.reason}',
                                style: const TextStyle(
                                    fontSize: 12, color: Colors.grey)),
                            Text('${fmtDate(r.date)} • ${timeAgo(r.date)}',
                                style: const TextStyle(
                                    fontSize: 12, color: Colors.grey)),
                            const SizedBox(height: 6),
                            Text(
                              () {
                                try {
                                  return '"${state.messages.firstWhere((m) => m.id == r.messageId).text}"';
                                } catch (_) {
                                  return '(Message text unavailable)';
                                }
                              }(),
                              style: const TextStyle(
                                  fontStyle: FontStyle.italic),
                            ),
                            if (!r.resolved) ...[
                              const SizedBox(height: 10),
                              ElevatedButton.icon(
                                onPressed: () async {
                                  final ok = await showConfirm(
                                      context,
                                      'Resolve report',
                                      'Mark this reported chat as resolved?');
                                  if (ok == true && context.mounted) {
                                    r.resolved = true;
                                    state.refresh();
                                    showSnack(context,
                                        'Reported chat marked resolved (demo).');
                                  }
                                },
                                icon: const Icon(Icons.check),
                                label: const Text('Resolve'),
                              ),
                            ],
                          ],
                        ),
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
