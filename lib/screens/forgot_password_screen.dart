// Forgot password / password reset with email OTP (Supabase Auth).
// Until the backend is configured, sending shows setup required.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../config.dart';
import '../widgets/common.dart';

class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key});
  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _email = TextEditingController();
  final _code = TextEditingController();
  final _password = TextEditingController();
  bool _sent = false;
  bool _busy = false;

  @override
  void dispose() {
    _email.dispose();
    _code.dispose();
    _password.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final connected = AppState.instance.emailOtpConnected;
    return Scaffold(
      appBar: AppBar(title: Text(tr('Forgot Password'))),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(tr('Enter your account email. We will send a 6-digit reset code.'),
            ),
            if (!connected) ...[
              const SizedBox(height: 16),
              const Card(
                color: Color(0xFFFFF8E1),
                child: Padding(
                  padding: EdgeInsets.all(14),
                  child: Text(
                    'Setup required: password reset email is not connected yet. '
                    'It will work once the academy backend is configured.',
                    style: TextStyle(fontWeight: FontWeight.w600),
                  ),
                ),
              ),
            ],
            const SizedBox(height: 16),
            TextField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              decoration: InputDecoration(
                labelText: tr('Email'),
                prefixIcon: Icon(Icons.email_outlined),
              ),
            ),
            const SizedBox(height: 14),
            GoldButton(
              label: _busy ? 'Sending…' : 'Send reset code',
              icon: Icons.mark_email_read_outlined,
              onPressed: _busy
                  ? null
                  : () async {
                      setState(() => _busy = true);
                      final ok = await AppState.instance
                          .requestPasswordReset(_email.text);
                      if (!context.mounted) return;
                      setState(() {
                        _busy = false;
                        _sent = ok;
                      });
                      showSnack(
                          context,
                          ok
                              ? 'Reset code sent to your email.'
                              : connected
                                  ? 'No Teacher or Student account found for this email.'
                                  : ServiceGateways.setupRequiredMessage,
                          error: !ok);
                    },
            ),
            if (_sent) ...[
              const SizedBox(height: 18),
              TextField(
                controller: _code,
                keyboardType: TextInputType.number,
                decoration: InputDecoration(
                  labelText: tr('6-digit code'),
                  prefixIcon: Icon(Icons.pin_outlined),
                ),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _password,
                obscureText: true,
                decoration: InputDecoration(
                  labelText: tr('New password (min 6 characters)'),
                  prefixIcon: Icon(Icons.lock_outline),
                ),
              ),
              const SizedBox(height: 16),
              GoldButton(
                label: tr('Reset password'),
                icon: Icons.lock_reset,
                onPressed: () async {
                  final ok = await AppState.instance
                      .resetPassword(_email.text, _code.text, _password.text);
                  if (!context.mounted) return;
                  if (ok) {
                    showSnack(context,
                        'Password reset. Please log in with your new password.');
                    Navigator.of(context).pop();
                  } else {
                    showSnack(context,
                        'Wrong/expired code or password too short.',
                        error: true);
                  }
                },
              ),
            ],
          ],
        ),
      ),
    );
  }
}
