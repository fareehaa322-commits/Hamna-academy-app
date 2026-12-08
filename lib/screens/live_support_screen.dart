// Live Support (FINAL spec Part 11) — separate from Complaints.
// Agent replies come from the backend/web portals when connected;
// until then sessions are recorded and shown honestly.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../file_picker_service.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';

class LiveSupportScreen extends StatefulWidget {
  final String? initialSessionId;
  const LiveSupportScreen({super.key, this.initialSessionId});
  @override
  State<LiveSupportScreen> createState() => _LiveSupportScreenState();
}

class _LiveSupportScreenState extends State<LiveSupportScreen> {
  final _ctrl = TextEditingController();
  String? _activeId;

  @override
  void initState() {
    super.initState();
    _activeId = widget.initialSessionId;
  }

  @override
  void dispose() {
    _ctrl.dispose();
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
          return const Scaffold(body: Center(child: Text('Please log in.')));
        }
        final sessions = state.supportSessionsFor(me.id);
        final active = _activeId == null
            ? null
            : sessions.where((x) => x.id == _activeId).firstOrNull;
        return Scaffold(
          appBar: AppBar(title: const Text('Live Support')),
          body: Column(
            children: [
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        'Chat with a support agent. This is separate from Complaints.',
                        style: TextStyle(color: HamnaColors.textMuted),
                      ),
                      const SizedBox(height: 12),
                      if (active == null ||
                          active.status == SupportSessionStatus.ended)
                        GoldButton(
                          label: 'Request live support agent',
                          icon: Icons.support_agent,
                          onPressed: () {
                            final s = state.requestLiveSupport(me.id);
                            setState(() => _activeId = s.id);
                          },
                        ),
                      if (active != null) ...[
                        const SectionTitle(title: 'Support chat'),
                        for (final m in active.messages)
                          Align(
                            alignment: m.sender == 'user'
                                ? Alignment.centerRight
                                : Alignment.centerLeft,
                            child: Container(
                              margin: const EdgeInsets.symmetric(vertical: 4),
                              padding: const EdgeInsets.all(12),
                              constraints: const BoxConstraints(maxWidth: 320),
                              decoration: BoxDecoration(
                                color: m.sender == 'user'
                                    ? HamnaColors.goldSoft
                                    : Colors.white,
                                border:
                                    Border.all(color: HamnaColors.cardBorder),
                                borderRadius: BorderRadius.circular(14),
                              ),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                      m.sender == 'user'
                                          ? 'You'
                                          : 'Support agent',
                                      style: const TextStyle(
                                          fontSize: 11,
                                          fontWeight: FontWeight.w800,
                                          color: HamnaColors.textMuted)),
                                  Text(m.text),
                                  if (m.attachmentName != null)
                                    Text('📎 ${m.attachmentName}',
                                        style: const TextStyle(
                                            color: HamnaColors.textMuted)),
                                  Text(fmtTime(m.time),
                                      style: const TextStyle(
                                          fontSize: 11,
                                          color: HamnaColors.textMuted)),
                                ],
                              ),
                            ),
                          ),
                        if (active.status != SupportSessionStatus.ended)
                          OutlinedButton.icon(
                            icon: const Icon(Icons.call_end_outlined),
                            label: const Text('End support session'),
                            onPressed: () => _endWithRating(active.id),
                          )
                        else if (active.rating != null)
                          Text('You rated this support: ${active.rating}/5',
                              style:
                                  const TextStyle(fontWeight: FontWeight.w700)),
                      ],
                      const SectionTitle(title: 'Chat history'),
                      if (sessions.isEmpty)
                        const Text('No support sessions yet.',
                            style: TextStyle(color: HamnaColors.textMuted)),
                      for (final s in sessions)
                        Card(
                          child: ListTile(
                            leading: const Icon(Icons.support_agent,
                                color: HamnaColors.navy),
                            title: Text(
                                '${fmtDate(s.startedAt)} ${fmtTime(s.startedAt)}'),
                            subtitle: Text(
                                '${s.messages.length} messages${s.rating != null ? ' • Rated ${s.rating}/5' : ''}'),
                            trailing: chip(s.status.name),
                            onTap: () => setState(() => _activeId = s.id),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
              if (active != null &&
                  active.status != SupportSessionStatus.ended)
                SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(12, 6, 12, 12),
                    child: Row(
                      children: [
                        IconButton(
                          icon: const Icon(Icons.image_outlined),
                          tooltip: 'Send screenshot',
                          onPressed: () async {
                            final picked =
                                await FilePickerService.pickFile();
                            if (picked == null) return;
                            state.sendSupportMessage(
                                active.id, 'Screenshot attached',
                                attachmentName: picked);
                          },
                        ),
                        Expanded(
                          child: TextField(
                            controller: _ctrl,
                            decoration: const InputDecoration(
                                hintText: 'Message support…'),
                            onSubmitted: (_) => _send(active.id),
                          ),
                        ),
                        IconButton(
                          icon: const Icon(Icons.send, color: HamnaColors.navy),
                          onPressed: () => _send(active.id),
                        ),
                      ],
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }

  void _send(String sessionId) {
    final text = _ctrl.text.trim();
    if (text.isEmpty) return;
    AppState.instance.sendSupportMessage(sessionId, text);
    _ctrl.clear();
  }

  Future<void> _endWithRating(String sessionId) async {
    var rating = 5;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => AlertDialog(
          title: const Text('End support session'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('Rate the support service:'),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  for (var i = 1; i <= 5; i++)
                    IconButton(
                      icon: Icon(i <= rating ? Icons.star : Icons.star_border,
                          color: HamnaColors.gold),
                      onPressed: () => setLocal(() => rating = i),
                    ),
                ],
              ),
            ],
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(ctx, false),
                child: const Text('Cancel')),
            ElevatedButton(
                onPressed: () => Navigator.pop(ctx, true),
                child: const Text('End & rate')),
          ],
        ),
      ),
    );
    if (ok == true) {
      AppState.instance.endSupportSession(sessionId, rating: rating);
      if (mounted) showSnack(context, 'Support session ended. JazakAllah!');
    }
  }
}
