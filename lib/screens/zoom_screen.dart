// HAMNA Academy — Zoom live classes.
//
// Teachers connect their OWN Zoom account here: they paste their Zoom
// Server-to-Server OAuth Account ID / Client ID / Client Secret, the
// backend verifies them with Zoom and stores them encrypted (Vault).
// The values are never shown back. Class meetings are then created on
// the teacher's own Zoom; if a teacher has not connected one, the
// academy Zoom account (server secrets) is used as fallback.
import 'package:flutter/material.dart';
import '../localization.dart';
import '../models.dart';
import '../app_state.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'classes_screen.dart' show showZoomDialog;
import 'guide_screen.dart';

class ZoomScreen extends StatefulWidget {
  const ZoomScreen({super.key});

  @override
  State<ZoomScreen> createState() => _ZoomScreenState();
}

class _ZoomScreenState extends State<ZoomScreen> {
  Map<String, dynamic>? _status; // null = checking / cannot check
  bool _checking = true;
  bool _saving = false;
  bool _showSecret = false;
  final _accountId = TextEditingController();
  final _clientId = TextEditingController();
  final _clientSecret = TextEditingController();

  @override
  void initState() {
    super.initState();
    _refresh();
  }

  @override
  void dispose() {
    _accountId.dispose();
    _clientId.dispose();
    _clientSecret.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    final status = await AppState.instance.zoomStatus();
    if (mounted) {
      setState(() {
        _status = status;
        _checking = false;
      });
    }
  }

  bool get _ownConnected => _status?['own_connected'] == true;
  bool get _academyConfigured => _status?['academy_configured'] == true;
  bool get _configured => _ownConnected || _academyConfigured;

  Future<void> _save() async {
    if (_accountId.text.trim().isEmpty ||
        _clientId.text.trim().isEmpty ||
        _clientSecret.text.trim().isEmpty) {
      _snack(
        tr('Please enter your Zoom Account ID, Client ID and Client Secret.'),
      );
      return;
    }
    setState(() => _saving = true);
    final error = await AppState.instance.saveZoomCredentials(
      accountId: _accountId.text,
      clientId: _clientId.text,
      clientSecret: _clientSecret.text,
    );
    if (!mounted) return;
    setState(() => _saving = false);
    if (error == null) {
      _accountId.clear();
      _clientId.clear();
      _clientSecret.clear();
      _snack(
        tr(
          'Your Zoom is connected. Your classes will now be created on your own Zoom account.',
        ),
      );
      await _refresh();
    } else {
      _snack(tr(error));
    }
  }

  Future<void> _disconnect() async {
    setState(() => _saving = true);
    final error = await AppState.instance.disconnectZoomCredentials();
    if (!mounted) return;
    setState(() => _saving = false);
    _snack(error == null ? tr('Your Zoom has been disconnected.') : tr(error));
    if (error == null) await _refresh();
  }

  void _snack(String message) {
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(message)));
  }

  List<ClassSession> _upcomingMeetings(AppUser user) {
    final state = AppState.instance;
    final all = user.role == Role.teacher
        ? state.classesForTeacher(user.id)
        : state.classesForStudent(user.id);
    return all
        .where(
          (c) =>
              c.status == ClassStatus.scheduled ||
              c.status == ClassStatus.rescheduled,
        )
        .toList();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final user = AppState.instance.currentUser;
        if (user == null) {
          return Scaffold(
            appBar: AppBar(title: Text(tr('Zoom Integration'))),
            body: Center(child: Text(tr('Please log in.'))),
          );
        }
        final isTeacher = user.role == Role.teacher;
        final meetings = _upcomingMeetings(user);
        return Scaffold(
          appBar: AppBar(title: Text(tr('Zoom Integration'))),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SectionTitle(title: 'Zoom connection'),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Icon(
                              _configured ? Icons.check_circle : Icons.link_off,
                              color: _configured
                                  ? HamnaColors.green
                                  : HamnaColors.amber,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                _checking
                                    ? tr('Checking Zoom connection…')
                                    : _ownConnected
                                    ? tr('Your Zoom is connected')
                                    : _academyConfigured
                                    ? tr('Zoom connected')
                                    : tr('Zoom setup required'),
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          _ownConnected
                              ? tr(
                                  'Your classes are created on your own Zoom account. Tap Start on a class below.',
                                )
                              : _academyConfigured
                              ? tr(
                                  'Class meetings are created automatically on the academy Zoom account. Tap Start/Join on a class below.',
                                )
                              : isTeacher
                              ? tr(
                                  'Connect your own Zoom below and your classes will be created on your Zoom account.',
                                )
                              : tr(
                                  'Zoom is not connected yet. Once your teacher connects Zoom, Join will open your class meeting.',
                                ),
                          style: const TextStyle(color: Colors.grey),
                        ),
                      ],
                    ),
                  ),
                ),
                if (isTeacher) ...[
                  const SectionTitle(title: 'Connect your own Zoom'),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            tr(
                              '1. Go to marketplace.zoom.us and sign in with your Zoom account.\n2. Develop > Build App > Server-to-Server OAuth, name it HAMNA Academy.\n3. Add scope meeting:write:meeting:admin and Activate the app.\n4. Paste your Account ID, Client ID and Client Secret here.',
                            ),
                            style: const TextStyle(color: Colors.grey),
                          ),
                          const SizedBox(height: 12),
                          TextField(
                            controller: _accountId,
                            autocorrect: false,
                            enableSuggestions: false,
                            decoration: InputDecoration(
                              labelText: tr('Zoom Account ID'),
                              border: const OutlineInputBorder(),
                            ),
                          ),
                          const SizedBox(height: 12),
                          TextField(
                            controller: _clientId,
                            autocorrect: false,
                            enableSuggestions: false,
                            decoration: InputDecoration(
                              labelText: tr('Zoom Client ID'),
                              border: const OutlineInputBorder(),
                            ),
                          ),
                          const SizedBox(height: 12),
                          TextField(
                            controller: _clientSecret,
                            autocorrect: false,
                            enableSuggestions: false,
                            obscureText: !_showSecret,
                            decoration: InputDecoration(
                              labelText: tr('Zoom Client Secret'),
                              border: const OutlineInputBorder(),
                              suffixIcon: IconButton(
                                icon: Icon(
                                  _showSecret
                                      ? Icons.visibility_off
                                      : Icons.visibility,
                                ),
                                onPressed: () =>
                                    setState(() => _showSecret = !_showSecret),
                              ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            tr(
                              'Your keys are verified with Zoom, stored encrypted on the server, and never shown again. Do not share them with anyone.',
                            ),
                            style: const TextStyle(
                              fontSize: 12,
                              color: Colors.grey,
                            ),
                          ),
                          const SizedBox(height: 12),
                          SizedBox(
                            width: double.infinity,
                            child: ElevatedButton.icon(
                              icon: _saving
                                  ? const SizedBox(
                                      width: 18,
                                      height: 18,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                      ),
                                    )
                                  : const Icon(Icons.link),
                              label: Text(
                                tr(
                                  _ownConnected
                                      ? 'Update my Zoom keys'
                                      : 'Connect my Zoom',
                                ),
                              ),
                              onPressed: _saving ? null : _save,
                            ),
                          ),
                          if (_ownConnected) ...[
                            const SizedBox(height: 8),
                            SizedBox(
                              width: double.infinity,
                              child: OutlinedButton.icon(
                                icon: const Icon(Icons.link_off),
                                label: Text(tr('Disconnect my Zoom')),
                                onPressed: _saving ? null : _disconnect,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ],
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  icon: const Icon(Icons.menu_book_outlined),
                  label: Text(
                    tr('Zoom Setup Guide — step by step (English / اردو)'),
                  ),
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const ZoomGuideScreen()),
                  ),
                ),
                const SectionTitle(title: 'Upcoming meetings'),
                if (meetings.isEmpty)
                  Text(
                    tr('No upcoming meetings.'),
                    style: const TextStyle(color: Colors.grey),
                  )
                else
                  for (final c in meetings)
                    Card(
                      child: ListTile(
                        leading: const CircleAvatar(
                          backgroundColor: HamnaColors.goldSoft,
                          child: Icon(
                            Icons.video_call,
                            color: HamnaColors.navy,
                          ),
                        ),
                        title: Text(
                          c.course,
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        subtitle: Text(
                          '${fmtDate(c.dateTime)} • ${fmtTime(c.dateTime)}',
                        ),
                        trailing: ElevatedButton(
                          onPressed: () => showZoomDialog(context, c),
                          child: Text(tr(isTeacher ? 'Start Class' : 'Join')),
                        ),
                      ),
                    ),
                const SizedBox(height: 12),
                Text(
                  tr(
                    'Meetings are auto-created when classes are scheduled. No duplicates.',
                  ),
                  style: const TextStyle(fontSize: 12, color: Colors.grey),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
