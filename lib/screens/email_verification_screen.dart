// Email OTP verification via Supabase Auth. The code is emailed by the
// backend and never shown in the app. Until Supabase is configured this
// screen shows an honest setup-required state.
import 'package:flutter/material.dart';
import '../localization.dart';
import '../app_state.dart';
import '../config.dart';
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
  bool _busy = false;

  @override
  void initState() {
    super.initState();
    _emailCtrl.text =
        widget.initialEmail ?? AppState.instance.currentUser?.email ?? '';
  }

  @override
  void dispose() {
    _emailCtrl.dispose();
    _codeCtrl.dispose();
    super.dispose();
  }

  Future<void> _sendCode() async {
    final email = _emailCtrl.text.trim();
    if (email.isEmpty || !email.contains('@')) {
      showSnack(context, 'Please enter a valid email address.', error: true);
      return;
    }
    setState(() => _busy = true);
    final ok = await AppState.instance.requestEmailOtp(email);
    if (!mounted) return;
    setState(() {
      _busy = false;
      _codeSent = ok;
    });
    showSnack(context,
        ok ? 'Verification code sent to $email.' : ServiceGateways.setupRequiredMessage,
        error: !ok);
  }

  Future<void> _verify() async {
    final code = _codeCtrl.text.trim();
    if (code.length != 6) {
      showSnack(context, 'Enter the 6-digit code.', error: true);
      return;
    }
    final ok =
        await AppState.instance.verifyEmailOtp(_emailCtrl.text.trim(), code);
    if (!mounted) return;
    if (ok) {
      showSnack(context, 'Email verified.');
      Navigator.of(context).pop();
    } else {
      showSnack(context, 'Wrong or expired code. Try again or resend.',
          error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final connected = AppState.instance.emailOtpConnected;
    final alreadyVerified =
        AppState.instance.isEmailVerified(_emailCtrl.text.trim());
    return Scaffold(
      appBar: AppBar(title: Text(tr('Verify your email'))),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(tr('We will send a 6-digit code to your email. Enter it below to verify your email.'),
              style: TextStyle(fontSize: 15),
            ),
            if (!connected) ...[
              const SizedBox(height: 16),
              const Card(
                color: Color(0xFFFFF8E1),
                child: Padding(
                  padding: EdgeInsets.all(14),
                  child: Text(
                    'Setup required: email verification is not connected yet. '
                    'It will work once the academy backend is configured.',
                    style: TextStyle(fontWeight: FontWeight.w600),
                  ),
                ),
              ),
            ],
            const SizedBox(height: 16),
            TextField(
              controller: _emailCtrl,
              keyboardType: TextInputType.emailAddress,
              decoration: InputDecoration(
                labelText: tr('Email address'),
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
              TextField(
                controller: _codeCtrl,
                keyboardType: TextInputType.number,
                maxLength: 6,
                decoration: InputDecoration(
                  labelText: tr('6-digit code'),
                  prefixIcon: Icon(Icons.lock_outline),
                  counterText: tr(''),
                ),
                onSubmitted: (_) => _verify(),
              ),
              const SizedBox(height: 14),
              GoldButton(
                  label: tr('Verify code'),
                  icon: Icons.verified,
                  onPressed: _verify),
            ],
            if (alreadyVerified) ...[
              const SizedBox(height: 16),
              Card(
                child: Padding(
                  padding: EdgeInsets.all(16),
                  child: Row(
                    children: [
                      Icon(Icons.check_circle, color: Colors.green),
                      SizedBox(width: 8),
                      Expanded(child: Text(tr('This email is already verified.'))),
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
