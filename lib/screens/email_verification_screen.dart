// Email OTP verification (SPEC v2).
// Students verify with a code sent to their Gmail (mobile OTP comes later).
// Demo mode: sending is simulated and the code is shown on screen in a
// "Demo mode" banner — in production the code is emailed by the provider
// and never shown in the app. Codes are 6 digits, valid 10 minutes.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../widgets/common.dart';

class EmailVerificationScreen extends StatefulWidget {
  final String? initialEmail;
  const EmailVerificationScreen({super.key, this.initialEmail});

  @override
  State<EmailVerificationScreen> createState() =>
      _EmailVerificationScreenState();
}

class _EmailVerificationScreenState extends State<EmailVerificationScreen> {
  final _emailCtrl = TextEditingController();
  final _codeCtrl = TextEditingController();
  bool _codeSent = false;
  String? _demoCode;
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _emailCtrl.text = widget.initialEmail ??
        AppState.instance.currentUser?.email ??
        '';
  }

  @override
  void dispose() {
    _emailCtrl.dispose();
    _codeCtrl.dispose();
    super.dispose();
  }

  void _sendCode() {
    final email = _emailCtrl.text.trim();
    if (email.isEmpty || !email.contains('@')) {
      showSnack(context, 'Please enter a valid Gmail address.',
          error: true);
      return;
    }
    setState(() => _busy = true);
    final code = AppState.instance.requestEmailOtp(email);
    setState(() {
      _busy = false;
      _codeSent = true;
      _demoCode = code;
    });
    showSnack(context, 'Verification code sent to $email (demo).');
  }

  void _verify() {
    final email = _emailCtrl.text.trim();
    final code = _codeCtrl.text.trim();
    if (code.length != 6) {
      showSnack(context, 'Enter the 6-digit code.', error: true);
      return;
    }
    final ok = AppState.instance.verifyEmailOtp(email, code);
    if (!mounted) return;
    if (ok) {
      showDialog<void>(
        context: context,
        barrierDismissible: false,
        builder: (ctx) => AlertDialog(
          title: const Text('Email verified'),
          content: Text('$email is now verified. You can use all app features.'),
          actions: [
            ElevatedButton(
              onPressed: () {
                Navigator.pop(ctx);
                Navigator.pop(context);
              },
              child: const Text('Done'),
            ),
          ],
        ),
      );
    } else {
      showSnack(
          context,
          'Wrong or expired code. Check the code and try again, or resend it.',
          error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final alreadyVerified = AppState.instance
        .isEmailVerified(_emailCtrl.text.trim());
    return Scaffold(
      appBar: AppBar(title: const Text('Verify your email')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'We will send a 6-digit code to your Gmail. Enter it below to verify your email.',
              style: TextStyle(fontSize: 15),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _emailCtrl,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(
                labelText: 'Gmail address',
                prefixIcon: Icon(Icons.email_outlined),
              ),
              onChanged: (_) => setState(() {}),
            ),
            const SizedBox(height: 14),
            GoldButton(
              label: _busy
                  ? 'Sending…'
                  : _codeSent
                      ? 'Resend code'
                      : 'Send verification code',
              icon: Icons.mail_outline,
              onPressed: _busy ? null : _sendCode,
            ),
            if (_codeSent) ...[
              const SizedBox(height: 16),
              Card(
                color: const Color(0xFFFFF8E1),
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Demo mode — simulated email',
                          style: TextStyle(fontWeight: FontWeight.w800)),
                      const SizedBox(height: 4),
                      Text(
                          'In production this code is emailed to you. For this demo your code is: ${_demoCode ?? '••••••'}'),
                      const SizedBox(height: 4),
                      const Text(
                        'Codes are valid for 10 minutes.',
                        style: TextStyle(fontSize: 12, color: Colors.grey),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: _codeCtrl,
                keyboardType: TextInputType.number,
                maxLength: 6,
                decoration: const InputDecoration(
                  labelText: '6-digit code',
                  prefixIcon: Icon(Icons.lock_outline),
                  counterText: '',
                ),
                onSubmitted: (_) => _verify(),
              ),
              const SizedBox(height: 14),
              GoldButton(
                label: 'Verify code',
                icon: Icons.verified,
                onPressed: _verify,
              ),
            ],
            if (alreadyVerified) ...[
              const SizedBox(height: 16),
              const Card(
                child: Padding(
                  padding: EdgeInsets.all(16),
                  child: Row(
                    children: [
                      Icon(Icons.check_circle, color: Colors.green),
                      SizedBox(width: 8),
                      Expanded(
                          child: Text('This email is already verified.')),
                    ],
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
