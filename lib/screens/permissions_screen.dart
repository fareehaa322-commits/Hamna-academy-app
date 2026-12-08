// First-launch permission flow: asked first, with clear reasons.
// Denying is fine — the user continues and the feature asks again later.
import 'package:flutter/material.dart';

import '../logo_asset.dart';
import '../permissions_service.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'login_screen.dart';

class PermissionsScreen extends StatefulWidget {
  const PermissionsScreen({super.key});
  @override
  State<PermissionsScreen> createState() => _PermissionsScreenState();
}

class _PermissionsScreenState extends State<PermissionsScreen> {
  Map<String, bool> _status = {};
  bool _busy = false;

  static const _icons = {
    'camera': Icons.photo_camera_outlined,
    'microphone': Icons.mic_none_outlined,
    'notifications': Icons.notifications_outlined,
    'location': Icons.location_on_outlined,
    'photos': Icons.photo_library_outlined,
    'files': Icons.folder_open_outlined,
  };

  @override
  void initState() {
    super.initState();
    PermissionsService.check().then((m) {
      if (mounted) setState(() => _status = m);
    });
  }

  Future<void> _continue() async {
    await PermissionsService.setFirstLaunchDone();
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(builder: (_) => const LoginScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Center(child: HamnaLogo(size: 130)),
              const SizedBox(height: 8),
              const Text(
                'Permissions',
                textAlign: TextAlign.center,
                style: TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.w800,
                    color: HamnaColors.navy),
              ),
              const SizedBox(height: 6),
              const Text(
                'HAMNA Academy needs these permissions for live classes, '
                'chat and uploads. You can allow them now, or continue and '
                'allow later when a feature needs them.',
                textAlign: TextAlign.center,
                style: TextStyle(color: HamnaColors.textMuted),
              ),
              const SizedBox(height: 18),
              for (final p in kAppPermissions)
                Card(
                  child: ListTile(
                    leading: Icon(_icons[p.key] ?? Icons.lock_outline,
                        color: HamnaColors.navy),
                    title: Text(p.title,
                        style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text(p.reason),
                    trailing: _status[p.key] == true
                        ? chip('Allowed')
                        : OutlinedButton(
                            onPressed: _busy
                                ? null
                                : () async {
                                    setState(() => _busy = true);
                                    final m = await PermissionsService
                                        .request([p.key]);
                                    if (mounted) {
                                      setState(() {
                                        _status = {..._status, ...m};
                                        _busy = false;
                                      });
                                    }
                                  },
                            child: const Text('Allow'),
                          ),
                  ),
                ),
              const SizedBox(height: 16),
              GoldButton(
                label: _busy ? 'Please wait…' : 'Allow all permissions',
                icon: Icons.verified_user_outlined,
                onPressed: _busy
                    ? null
                    : () async {
                        setState(() => _busy = true);
                        final m = await PermissionsService.request(
                            kAppPermissions.map((p) => p.key).toList());
                        if (mounted) {
                          setState(() {
                            _status = {..._status, ...m};
                            _busy = false;
                          });
                        }
                      },
              ),
              const SizedBox(height: 10),
              OutlinedButton(
                onPressed: _busy ? null : _continue,
                child: const Text('Continue'),
              ),
              const SizedBox(height: 8),
              const Text(
                'If you deny a permission, that feature will ask again when '
                'you use it. Nothing is shared without your action.',
                textAlign: TextAlign.center,
                style: TextStyle(color: HamnaColors.textMuted, fontSize: 12),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
