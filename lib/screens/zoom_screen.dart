// HAMNA Academy — Zoom fallback (restored 2026-12-12, superseding the
// 2026-12-10 removal). The in-app call stays primary; every class also
// has a Zoom option in the same place if the in-app call does not work.
// Meetings are created server-side by the zoom-create-meeting Edge
// Function: the teacher's own Zoom (encrypted in Supabase Vault) first,
// the academy Zoom account as fallback. No fake link is ever shown —
// while neither account is connected this says "setup required".
import 'package:flutter/material.dart';
import '../app_state.dart';
import '../links_service.dart';
import '../localization.dart';
import '../models.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'guide_screen.dart';

/// Open the real Zoom meeting for [c] (host URL for the teacher, join
/// URL for the student), or show the honest server error.
Future<void> openZoomClass(BuildContext context, ClassSession c) async {
  final messenger = ScaffoldMessenger.of(context);
  messenger.showSnackBar(SnackBar(content: Text(tr('Opening Zoom class…'))));
  try {
    final url = await AppState.instance.ensureZoomMeeting(c);
    final ok = await LinksService.openUrl(url);
    messenger.hideCurrentSnackBar();
    if (!ok && context.mounted) {
      showSnack(
        context,
        'Zoom link is ready but could not be opened on this phone. '
        'Please install or update the Zoom app and try again.',
        error: true,
      );
    }
  } on ZoomException catch (e) {
    messenger.hideCurrentSnackBar();
    if (context.mounted) showSnack(context, e.message, error: true);
  } catch (_) {
    messenger.hideCurrentSnackBar();
    if (context.mounted) {
      showSnack(
        context,
        'Zoom class could not be opened. Please try again.',
        error: true,
      );
    }
  }
}

/// Clearly visible Zoom fallback button for a class.
class ZoomClassButton extends StatelessWidget {
  final ClassSession classSession;
  const ZoomClassButton({super.key, required this.classSession});

  @override
  Widget build(BuildContext context) {
    // Only an existing scheduled/rescheduled class has a Zoom join.
    if (classSession.status != ClassStatus.scheduled &&
        classSession.status != ClassStatus.rescheduled) {
      return const SizedBox.shrink();
    }
    final isTeacher = AppState.instance.currentUser?.role == Role.teacher;
    return OutlinedButton.icon(
      onPressed: () => openZoomClass(context, classSession),
      icon: const Icon(Icons.videocam_outlined, size: 19),
      label: Text(tr(isTeacher ? 'Start on Zoom' : 'Join on Zoom')),
    );
  }
}

class ZoomScreen extends StatefulWidget {
  const ZoomScreen({super.key});
  @override
  State<ZoomScreen> createState() => _ZoomScreenState();
}

class _ZoomScreenState extends State<ZoomScreen> {
  Map<String, dynamic>? _status;
  bool _loading = true;
  bool _saving = false;
  final _accountCtrl = TextEditingController();
  final _clientCtrl = TextEditingController();
  final _secretCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    // Setup/status is teacher only; a student who somehow reaches
    // this screen gets the guard message and no status fetch.
    if (AppState.instance.currentUser?.role == Role.teacher) {
      _refresh();
    } else {
      _loading = false;
    }
  }

  @override
  void dispose() {
    _accountCtrl.dispose();
    _clientCtrl.dispose();
    _secretCtrl.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    final status = await AppState.instance.zoomStatus();
    if (!mounted) return;
    setState(() {
      _status = status;
      _loading = false;
    });
  }

  Future<void> _connect() async {
    setState(() => _saving = true);
    final error = await AppState.instance.saveZoomCredentials(
      accountId: _accountCtrl.text,
      clientId: _clientCtrl.text,
      clientSecret: _secretCtrl.text,
    );
    if (!mounted) return;
    setState(() => _saving = false);
    if (error == null) {
      _accountCtrl.clear();
      _clientCtrl.clear();
      _secretCtrl.clear();
      showSnack(context, 'Your Zoom account is connected.');
      await _refresh();
    } else {
      showSnack(context, error, error: true);
    }
  }

  Future<void> _disconnect() async {
    setState(() => _saving = true);
    final error = await AppState.instance.disconnectZoomCredentials();
    if (!mounted) return;
    setState(() => _saving = false);
    if (error == null) {
      showSnack(context, 'Your Zoom account is disconnected.');
      await _refresh();
    } else {
      showSnack(context, error, error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = AppState.instance.currentUser;
    final isTeacher = user?.role == Role.teacher;
    final own = _status?['own_connected'] == true;
    final academy = _status?['academy_configured'] == true;
    if (!isTeacher) {
      // Defence in depth: no keys form, no setup guide, no status.
      return Scaffold(
        appBar: AppBar(title: Text(tr('Zoom Integration'))),
        body: Padding(
          padding: const EdgeInsets.all(16),
          child: Card(
            key: const Key('zoom-teachers-only'),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    tr('Zoom Integration is available to teachers only. '),
                    style: hamnaHeading(16),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    tr(
                      'Zoom for your class depends on your teacher '
                      'or the academy account. Tap Join on Zoom in '
                      'My Classes — if setup is still required, the '
                      'app will tell you honestly.',
                    ),
                    style: const TextStyle(color: HamnaColors.textMuted),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }
    return Scaffold(
      appBar: AppBar(title: Text(tr('Zoom Integration'))),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(
                        Icons.videocam_outlined,
                        color: HamnaColors.navyMid,
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          tr('Zoom class (fallback)'),
                          style: hamnaHeading(16),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    tr(
                      'Classes run on the in-app video call first. If the '
                      'in-app call does not work, open the same class in '
                      'My Classes and tap the Zoom button.',
                    ),
                    style: const TextStyle(color: HamnaColors.textMuted),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    tr(
                      'Each class Zoom meeting is created automatically '
                      'with that class date, time and duration.',
                    ),
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 12),
                  if (_loading)
                    const LinearProgressIndicator()
                  else if (_status == null)
                    Text(
                      tr(
                        'Zoom status could not be checked. '
                        'Please check your internet and try again.',
                      ),
                    )
                  else if (isTeacher && own)
                    Text(
                      tr(
                        'Your own Zoom account is connected. '
                        'Your classes will use it.',
                      ),
                    )
                  else if (academy)
                    Text(tr('The academy Zoom account is connected.'))
                  else if (isTeacher)
                    Text(
                      tr(
                        'Setup required: Zoom is not connected yet. '
                        'Connect your own Zoom below, or wait for the '
                        'academy Zoom account to be connected.',
                      ),
                    )
                  else
                    Text(
                      tr(
                        'Zoom for your class depends on your teacher '
                        'or the academy account. Tap Join on Zoom in '
                        'My Classes — if setup is still required, the '
                        'app will tell you honestly.',
                      ),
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
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      tr(
                        'Paste the three keys from your own Zoom '
                        'Server-to-Server OAuth app. They are checked '
                        'with Zoom, stored encrypted on the server and '
                        'never shown back. Never send them in chat.',
                      ),
                      style: const TextStyle(color: HamnaColors.textMuted),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      key: const Key('zoom-account-id'),
                      controller: _accountCtrl,
                      autocorrect: false,
                      decoration: const InputDecoration(
                        labelText: 'Account ID',
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      key: const Key('zoom-client-id'),
                      controller: _clientCtrl,
                      autocorrect: false,
                      decoration: const InputDecoration(labelText: 'Client ID'),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      key: const Key('zoom-client-secret'),
                      controller: _secretCtrl,
                      autocorrect: false,
                      enableSuggestions: false,
                      obscureText: true,
                      decoration: const InputDecoration(
                        labelText: 'Client Secret',
                      ),
                    ),
                    const SizedBox(height: 14),
                    GoldButton(
                      label: own ? 'Update Zoom keys' : 'Connect Zoom',
                      icon: Icons.link,
                      onPressed: _saving ? null : _connect,
                    ),
                    if (own) ...[
                      const SizedBox(height: 10),
                      OutlinedButton.icon(
                        onPressed: _saving ? null : _disconnect,
                        icon: const Icon(Icons.link_off),
                        label: Text(tr('Disconnect my Zoom')),
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 14),
            OutlinedButton.icon(
              onPressed: () => pushScreen(context, const ZoomGuideScreen()),
              icon: const Icon(Icons.menu_book_outlined),
              label: Text(tr('Zoom Setup Guide')),
            ),
          ],
        ],
      ),
    );
  }
}
