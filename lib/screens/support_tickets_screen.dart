// Support Tickets — HAM-YYYY-000001, department/category/status/history.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

class SupportTicketsScreen extends StatefulWidget {
  const SupportTicketsScreen({super.key});
  @override
  State<SupportTicketsScreen> createState() => _SupportTicketsScreenState();
}

class _SupportTicketsScreenState extends State<SupportTicketsScreen> {
  bool _busy = false;

  Future<void> _create() async {
    var department = kSupportDepartments.first;
    var category = kSupportTicketCategories.first;
    var priority = 'normal';
    final subject = TextEditingController();
    final description = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => AlertDialog(
          title: Text(tr('New support ticket')),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButtonFormField<String>(
                  initialValue: department,
                  decoration: InputDecoration(labelText: tr('Department')),
                  items: kSupportDepartments
                      .map((d) => DropdownMenuItem(value: d, child: Text(d)))
                      .toList(),
                  onChanged: (v) =>
                      setLocal(() => department = v ?? department),
                ),
                DropdownButtonFormField<String>(
                  initialValue: category,
                  decoration: InputDecoration(labelText: tr('Category')),
                  items: kSupportTicketCategories
                      .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                      .toList(),
                  onChanged: (v) => setLocal(() => category = v ?? category),
                ),
                DropdownButtonFormField<String>(
                  initialValue: priority,
                  decoration: InputDecoration(labelText: tr('Priority')),
                  items: const ['low', 'normal', 'high', 'urgent']
                      .map((p) => DropdownMenuItem(value: p, child: Text(p)))
                      .toList(),
                  onChanged: (v) => setLocal(() => priority = v ?? priority),
                ),
                TextField(
                  controller: subject,
                  decoration: InputDecoration(labelText: tr('Subject')),
                ),
                TextField(
                  controller: description,
                  maxLines: 4,
                  decoration: InputDecoration(labelText: tr('Description')),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx, false),
                child: Text(tr('Cancel'))),
            ElevatedButton(
                onPressed: () => Navigator.pop(ctx, true),
                child: Text(tr('Submit ticket'))),
          ],
        ),
      ),
    );
    if (ok != true || !mounted) return;
    if (subject.text.trim().isEmpty || description.text.trim().isEmpty) {
      showSnack(context, 'Subject and description are required.',
          error: true);
      return;
    }
    setState(() => _busy = true);
    try {
      final ticket = await AppState.instance.createSupportTicketBackend(
        department: department,
        category: category,
        subject: subject.text.trim(),
        description: description.text.trim(),
        priority: priority,
      );
      if (mounted) {
        showSnack(context, 'Ticket ${ticket.ticketNumber} created.');
      }
    } catch (e) {
      if (mounted) showSnack(context, '$e', error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _comment(SupportTicket ticket, {bool reopen = false}) async {
    final ctrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(tr(reopen ? 'Reopen ticket' : 'Add reply')),
        content: TextField(
          controller: ctrl,
          maxLines: 3,
          decoration: InputDecoration(labelText: tr('Message')),
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: Text(tr('Cancel'))),
          ElevatedButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: Text(tr(reopen ? 'Reopen' : 'Send'))),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    setState(() => _busy = true);
    try {
      await AppState.instance.updateSupportTicketBackend(
        ticket.id,
        status: reopen ? 'reopened' : null,
        note: ctrl.text.trim().isEmpty ? null : ctrl.text.trim(),
      );
      if (mounted) showSnack(context, 'Ticket updated.');
    } catch (e) {
      if (mounted) showSnack(context, '$e', error: true);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        return Scaffold(
          appBar: AppBar(title: Text(tr('Support Tickets'))),
          floatingActionButton: FloatingActionButton.extended(
            onPressed: _busy ? null : _create,
            icon: const Icon(Icons.add),
            label: Text(tr('New ticket')),
          ),
          body: RefreshIndicator(
            onRefresh: () => state.refreshFromBackend(),
            child: state.supportTickets.isEmpty
                ? ListView(
                    children: [
                      Padding(
                        padding: EdgeInsets.all(24),
                        child: Text(tr('No support tickets yet. Tap New ticket to contact the academy.')),
                      ),
                    ],
                  )
                : ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      for (final t in state.supportTickets)
                        Card(
                          child: ExpansionTile(
                            leading: const Icon(Icons.confirmation_number_outlined,
                                color: HamnaColors.navyMid),
                            title: Text(tr('${t.ticketNumber} — ${t.subject}')),
                            subtitle: Text(tr('${t.department} • ${t.category} • ${t.statusLabel} • ${fmtDate(t.date)}')),
                            children: [
                              ListTile(title: Text(t.description)),
                              if (t.resolutionNotes != null)
                                ListTile(
                                  title: Text(tr('Resolution')),
                                  subtitle: Text(t.resolutionNotes!),
                                ),
                              for (final h in t.history)
                                ListTile(
                                  dense: true,
                                  leading: const Icon(Icons.history, size: 18),
                                  title: Text(h),
                                ),
                              OverflowBar(
                                children: [
                                  TextButton(
                                    onPressed:
                                        _busy ? null : () => _comment(t),
                                    child: Text(tr('Reply')),
                                  ),
                                  if (t.status == 'resolved' ||
                                      t.status == 'closed')
                                    TextButton(
                                      onPressed: _busy
                                          ? null
                                          : () => _comment(t, reopen: true),
                                      child: Text(tr('Reopen')),
                                    ),
                                ],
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
