// Security settings: authenticator app (TOTP MFA) on top of email +
// password login, via Supabase Auth MFA. Enroll → scan QR / enter
// secret in an authenticator app → confirm with a 6-digit code. Once
// enabled, every login requires the authenticator code after the
// password. Codes are verified by the backend only.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:qr_flutter/qr_flutter.dart';

import '../app_state.dart';
import '../models.dart';
import '../mfa.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'guide_screen.dart';

class SecuritySettingsScreen extends StatefulWidget {
  const SecuritySettingsScreen({super.key});

  @override
  State<SecuritySettingsScreen> createState() =>
      _SecuritySettingsScreenState();
}

class _SecuritySettingsScreenState extends State<SecuritySettingsScreen> {
  bool _loading = true;
  bool _busy = false;
  List<MfaFactor> _factors = const [];

  // Pending enrollment being confirmed.
  String? _enrollFactorId;
  String? _enrollSecret;
  String? _enrollUri;
  final _codeCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _refresh();
  }

  @override
  void dispose() {
    _codeCtrl.dispose();
    super.dispose();
  }

  Future<void> _refresh() async {
    final state = AppState.instance;
    if (state.supabase.hasSession) {
      _factors = await state.mfaFactors();
    }
    if (mounted) setState(() => _loading = false);
  }

  Future<bool> _ensureSession() async {
    final state = AppState.instance;
    if (state.supabase.hasSession) return true;
    final ctrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Confirm your password'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text(
                'Needed once to manage authenticator security on your account.'),
            TextField(
              controller: ctrl,
              obscureText: true,
              decoration: const InputDecoration(labelText: 'Password'),
            ),
          ],
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancel')),
          ElevatedButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Continue')),
        ],
      ),
    );
    final password = ok == true ? ctrl.text : null;
    ctrl.dispose();
    if (password == null) return false;
    final done = await state.ensureBackendSession(password);
    if (!done && mounted) {
      showSnack(context,
          'Sign-in failed. Check your password and internet connection.',
          error: true);
    }
    return done;
  }

  Future<void> _startEnrollment() async {
    if (!await _ensureSession()) return;
    setState(() => _busy = true);
    final res = await AppState.instance.startMfaEnrollment();
    if (!mounted) return;
    setState(() => _busy = false);
    final totp = res?['totp'];
    if (res == null || totp is! Map) {
      showSnack(context,
          'Could not start authenticator setup. Please try again.',
          error: true);
      return;
    }
    setState(() {
      _enrollFactorId = res['id'] as String?;
      _enrollSecret = totp['secret'] as String?;
      _enrollUri = totp['uri'] as String?;
    });
  }

  Future<void> _confirmEnrollment() async {
    final factorId = _enrollFactorId;
    if (factorId == null) return;
    if (!isValidTotpCode(_codeCtrl.text)) {
      showSnack(context, 'Enter the 6-digit code from your authenticator app.',
          error: true);
      return;
    }
    setState(() => _busy = true);
    final ok =
        await AppState.instance.confirmMfaEnrollment(factorId, _codeCtrl.text);
    if (!mounted) return;
    setState(() => _busy = false);
    if (ok) {
      setState(() {
        _enrollFactorId = null;
        _enrollSecret = null;
        _enrollUri = null;
        _codeCtrl.clear();
      });
      await _refresh();
      if (mounted) {
        showSnack(context,
            'Authenticator enabled. Login will now ask for the code after your password.');
      }
    } else {
      showSnack(context, 'Wrong code. Please try again.', error: true);
    }
  }

  Future<String?> _askCurrentCode(String title) async {
    final ctrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text(
                'Enter the current 6-digit code from your authenticator app to confirm.'),
            TextField(
              controller: ctrl,
              keyboardType: TextInputType.number,
              maxLength: 6,
              autofocus: true,
              decoration:
                  const InputDecoration(labelText: '6-digit code'),
            ),
          ],
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Cancel')),
          ElevatedButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Confirm')),
        ],
      ),
    );
    final code = ok == true ? ctrl.text.trim() : null;
    ctrl.dispose();
    return code;
  }

  /// Change/reset: confirm current code, remove old factor, enroll new.
  Future<void> _change(MfaFactor factor) async {
    if (!await _ensureSession()) return;
    final code = await _askCurrentCode('Change authenticator');
    if (code == null) return;
    setState(() => _busy = true);
    final res =
        await AppState.instance.changeAuthenticator(factor.id, code);
    if (!mounted) return;
    setState(() => _busy = false);
    final totp = res?['totp'];
    if (res == null || totp is! Map) {
      showSnack(context,
          'Could not change authenticator. Check the current code and try again.',
          error: true);
      await _refresh();
      return;
    }
    setState(() {
      _enrollFactorId = res['id'] as String?;
      _enrollSecret = totp['secret'] as String?;
      _enrollUri = totp['uri'] as String?;
    });
    showSnack(context,
        'Old authenticator removed. Scan the new QR code and confirm.');
  }

  Future<void> _disable(MfaFactor factor) async {
    final ok = await showConfirm(context, 'Disable authenticator?',
        'Login will no longer ask for an authenticator code.');
    if (ok != true) return;
    if (!await _ensureSession()) return;
    final code = await _askCurrentCode('Disable authenticator');
    if (code == null) return;
    setState(() => _busy = true);
    final confirmed =
        await AppState.instance.verifyCurrentMfaCode(factor.id, code);
    final done = confirmed && await AppState.instance.disableMfa(factor.id);
    if (!mounted) return;
    setState(() => _busy = false);
    if (done) {
      await _refresh();
      if (mounted) showSnack(context, 'Authenticator disabled.');
    } else {
      showSnack(context,
          'Could not disable. You may need to log in again with your authenticator code first.',
          error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final me = AppState.instance.currentUser;
    // Authenticator is teacher-only; students log in with email +
    // password only and never see enrollment.
    if (me != null && me.role != Role.teacher) {
      return Scaffold(
        appBar: AppBar(title: const Text('Security')),
        body: const Padding(
          padding: EdgeInsets.all(16),
          child: Card(
            child: ListTile(
              leading: Icon(Icons.shield_outlined, color: HamnaColors.green),
              title: Text('No authenticator needed'),
              subtitle: Text(
                  'Students log in with email and password only. The authenticator app is for teachers.'),
            ),
          ),
        ),
      );
    }
    final verified = verifiedTotpFactor(_factors);
    final enabled = verified != null || (me?.mfaEnrolled ?? false);
    return Scaffold(
      appBar: AppBar(title: const Text('Security')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Card(
                    child: ListTile(
                      leading: Icon(
                        enabled
                            ? Icons.verified_user
                            : Icons.shield_outlined,
                        color:
                            enabled ? HamnaColors.green : HamnaColors.amber,
                      ),
                      title: const Text('Authenticator app (2-step login)'),
                      subtitle: Text(enabled
                          ? 'Enabled — login asks for a 6-digit code after your password.'
                          : 'Not enabled. Add an authenticator app on top of your email login.'),
                    ),
                  ),
                  const SizedBox(height: 12),
                  OutlinedButton.icon(
                    icon: const Icon(Icons.menu_book_outlined),
                    label: const Text(
                        'Authenticator Guide — step by step (English / اردو)'),
                    onPressed: () => Navigator.of(context).push(
                      MaterialPageRoute(
                          builder: (_) =>
                              const AuthenticatorGuideScreen()),
                    ),
                  ),
                  const SizedBox(height: 12),
                  if (_enrollFactorId != null) ...[
                    const Text(
                      '1. Scan this QR code with your authenticator app '
                      '(Google Authenticator, Microsoft Authenticator, etc.), '
                      'or enter the secret manually.\n'
                      '2. Enter the 6-digit code it shows.',
                    ),
                    const SizedBox(height: 12),
                    if (_enrollUri != null)
                      Center(
                        child: QrImageView(
                          data: _enrollUri!,
                          size: 220,
                          backgroundColor: Colors.white,
                        ),
                      ),
                    if (_enrollSecret != null) ...[
                      const SizedBox(height: 12),
                      SelectableText(
                        'Secret: ${groupSecret(_enrollSecret!)}',
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                            fontWeight: FontWeight.w700, letterSpacing: 1),
                      ),
                      TextButton.icon(
                        icon: const Icon(Icons.copy, size: 16),
                        label: const Text('Copy secret'),
                        onPressed: () {
                          Clipboard.setData(
                              ClipboardData(text: _enrollSecret!));
                          showSnack(context, 'Secret copied.');
                        },
                      ),
                    ],
                    const SizedBox(height: 8),
                    TextField(
                      controller: _codeCtrl,
                      keyboardType: TextInputType.number,
                      maxLength: 6,
                      decoration: const InputDecoration(
                        labelText: '6-digit authenticator code',
                        prefixIcon: Icon(Icons.pin_outlined),
                      ),
                    ),
                    GoldButton(
                      label: _busy ? 'Verifying…' : 'Confirm & enable',
                      icon: Icons.check_circle_outline,
                      onPressed: _busy ? null : _confirmEnrollment,
                    ),
                    TextButton(
                      onPressed: _busy
                          ? null
                          : () => setState(() {
                                _enrollFactorId = null;
                                _enrollSecret = null;
                                _enrollUri = null;
                              }),
                      child: const Text('Cancel setup'),
                    ),
                  ] else if (verified != null) ...[
                    GoldButton(
                      label: _busy ? 'Please wait…' : 'Change authenticator',
                      icon: Icons.autorenew_outlined,
                      onPressed: _busy ? null : () => _change(verified),
                    ),
                    const SizedBox(height: 8),
                    OutlinedButton.icon(
                      icon: const Icon(Icons.remove_moderator_outlined,
                          color: HamnaColors.red),
                      label: const Text('Disable authenticator',
                          style: TextStyle(color: HamnaColors.red)),
                      onPressed: _busy ? null : () => _disable(verified),
                    ),
                  ] else ...[
                    GoldButton(
                      label: _busy
                          ? 'Please wait…'
                          : 'Set up authenticator app',
                      icon: Icons.qr_code_2_outlined,
                      onPressed: _busy ? null : _startEnrollment,
                    ),
                  ],
                ],
              ),
            ),
    );
  }
}
