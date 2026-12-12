// Login screen. FINAL spec: ONLY Teacher and Student sign in.
import 'dart:async';
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../logo_asset.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/google_sign_in_button.dart';
import 'email_verification_screen.dart';
import 'forgot_password_screen.dart';
import 'home_shell.dart';
import 'policies_screen.dart';
import 'register_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  bool _obscure = true;
  bool _busy = false;
  bool _remember = true;

  @override
  void initState() {
    super.initState();
    // Warm the course-id cache (and the keep-alive connection) while
    // the email/password are being typed, so the post-login pull
    // does not start with that GET.
    unawaited(AppState.instance.prefetchCoursesForSignup());
    // Teacher Google sign-in may arrive here waiting on the
    // authenticator code.
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && AppState.instance.hasPendingMfaLogin) {
        _askAuthenticatorCode();
      }
    });
  }

  @override
  void dispose() {
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  Future<void> _login() async {
    final email = _emailCtrl.text.trim();
    final password = _passwordCtrl.text;
    if (email.isEmpty || password.isEmpty) {
      showSnack(context, 'Please enter your email and password.', error: true);
      return;
    }
    setState(() => _busy = true);
    final result = await AppState.instance.loginAsync(email, password);
    if (!mounted) return;
    setState(() => _busy = false);
    switch (result) {
      case LoginResult.success:
        Navigator.of(
          context,
        ).pushReplacement(MaterialPageRoute(builder: (_) => const HomeShell()));
      case LoginResult.mfaRequired:
        await _askAuthenticatorCode();
      case LoginResult.mfaUnavailable:
        showSnack(
          context,
          'Authenticator check could not reach the server. Check your internet and try again.',
          error: true,
        );
      case LoginResult.invalidCredentials:
        showSnack(
          context,
          'Wrong email or password. Please try again.',
          error: true,
        );
      case LoginResult.accountBlocked:
        showSnack(
          context,
          'This account cannot sign in to the mobile app (suspended, or a management account). Please contact the academy.',
          error: true,
        );
    }
  }

  /// Second step after email + password when an authenticator app is
  /// enrolled on the account.
  Future<void> _askAuthenticatorCode() async {
    final ctrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: Text(tr('Authenticator code')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(tr('Enter the 6-digit code from your authenticator app.')),
            TextField(
              controller: ctrl,
              keyboardType: TextInputType.number,
              maxLength: 6,
              autofocus: true,
              decoration: InputDecoration(labelText: tr('6-digit code')),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: Text(tr('Cancel')),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(tr('Verify')),
          ),
        ],
      ),
    );
    if (!mounted) {
      ctrl.dispose();
      return;
    }
    if (ok != true) {
      AppState.instance.cancelPendingMfaLogin();
      ctrl.dispose();
      return;
    }
    setState(() => _busy = true);
    final verified = await AppState.instance.verifyMfaLogin(ctrl.text);
    ctrl.dispose();
    if (!mounted) return;
    setState(() => _busy = false);
    if (verified) {
      Navigator.of(
        context,
      ).pushReplacement(MaterialPageRoute(builder: (_) => const HomeShell()));
    } else {
      showSnack(
        context,
        'Wrong authenticator code. Please log in again.',
        error: true,
      );
      AppState.instance.cancelPendingMfaLogin();
    }
  }

  @override
  Widget build(BuildContext context) {
    // Design reference: cream background, academy logo, serif
    // "Welcome Back", green gradient Login, Continue with Google.
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: 12),
              const Center(child: HamnaLogo(size: 150)),
              const SizedBox(height: 20),
              Text(tr('Welcome Back'),
                textAlign: TextAlign.center,
                style: hamnaHeading(30),
              ),
              const SizedBox(height: 6),
              Text(tr('Login to continue your\nQuran journey'),
                textAlign: TextAlign.center,
                style: TextStyle(color: HamnaColors.textMuted, height: 1.4),
              ),
              const SizedBox(height: 26),
              TextField(
                controller: _emailCtrl,
                keyboardType: TextInputType.emailAddress,
                decoration: InputDecoration(
                  labelText: tr('Email Address'),
                  prefixIcon: Icon(Icons.email_outlined),
                ),
              ),
              const SizedBox(height: 14),
              TextField(
                controller: _passwordCtrl,
                obscureText: _obscure,
                decoration: InputDecoration(
                  labelText: tr('Password'),
                  prefixIcon: const Icon(Icons.lock_outline),
                  suffixIcon: IconButton(
                    icon: Icon(
                      _obscure ? Icons.visibility_off : Icons.visibility,
                    ),
                    onPressed: () => setState(() => _obscure = !_obscure),
                  ),
                ),
                onSubmitted: (_) => _login(),
              ),
              Row(
                children: [
                  Checkbox(
                    value: _remember,
                    onChanged: (v) => setState(() => _remember = v ?? true),
                  ),
                  Text(tr('Remember me')),
                  const Spacer(),
                  TextButton(
                    onPressed: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(
                          builder: (_) => const ForgotPasswordScreen(),
                        ),
                      );
                    },
                    child: Text(tr('Forgot Password?')),
                  ),
                ],
              ),
              const SizedBox(height: 6),
              GoldButton(
                label: _busy ? 'Signing in…' : 'Login',
                icon: Icons.arrow_forward,
                onPressed: _busy ? null : _login,
              ),
              const SizedBox(height: 18),
              Row(
                children: [
                  Expanded(child: Divider()),
                  Padding(
                    padding: EdgeInsets.symmetric(horizontal: 12),
                    child: Text(tr('or continue with'),
                      style: TextStyle(color: HamnaColors.textMuted),
                    ),
                  ),
                  Expanded(child: Divider()),
                ],
              ),
              const SizedBox(height: 14),
              const GoogleSignInButton(),
              const SizedBox(height: 20),
              Text(tr("Don't have an account?"),
                textAlign: TextAlign.center,
                style: TextStyle(color: HamnaColors.textMuted),
              ),
              TextButton(
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const RegisterScreen()),
                  );
                },
                child: Text(tr('Create Account'),
                  style: TextStyle(fontSize: 16),
                ),
              ),
              TextButton(
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => const EmailVerificationScreen(),
                    ),
                  );
                },
                child: Text(tr('Verify your email (OTP)')),
              ),
              TextButton(
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const PoliciesScreen()),
                  );
                },
                child: Text(tr('Policies (Privacy, Refund, Terms & Conditions)'),
                ),
              ),
              const SizedBox(height: 14),
              Text(tr('Learn  •  Recite  •  Reflect'),
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: HamnaColors.gold,
                  fontWeight: FontWeight.w600,
                  letterSpacing: 0.5,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'hamnainternationalquranacademy.com\n'
                'info@hamnainternationalquranacademy.com',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: HamnaColors.textMuted,
                  fontSize: 12,
                  height: 1.5,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
