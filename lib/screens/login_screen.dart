// Login screen with tap-to-fill demo accounts.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'email_verification_screen.dart';
import 'home_shell.dart';
import 'privacy_policy_screen.dart';
import 'register_screen.dart';

class _DemoAccount {
  final String label;
  final String email;
  final String password;
  final IconData icon;
  const _DemoAccount(this.label, this.email, this.password, this.icon);
}

const _demoAccounts = [
  _DemoAccount('Super Admin', 'admin@hamnaacademy.com', 'admin123',
      Icons.admin_panel_settings),
  _DemoAccount('HR Manager', 'hr@hamnaacademy.com', 'hr123',
      Icons.people_outline),
  _DemoAccount(
      'CEO', 'ceo@hamnaacademy.com', 'ceo123', Icons.business_center),
  _DemoAccount(
      'Teacher', 'bilal@hamnaacademy.com', 'teacher123', Icons.school),
  _DemoAccount('Student', 'ayaan@example.com', 'student123', Icons.book),
  _DemoAccount(
      'Parent', 'ahmed.raza@example.com', 'parent123', Icons.family_restroom),
];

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

  @override
  void dispose() {
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  void _fill(_DemoAccount account) {
    setState(() {
      _emailCtrl.text = account.email;
      _passwordCtrl.text = account.password;
    });
  }

  void _login() {
    final email = _emailCtrl.text.trim();
    final password = _passwordCtrl.text;
    if (email.isEmpty || password.isEmpty) {
      showSnack(context, 'Please enter your email and password.',
          error: true);
      return;
    }
    setState(() => _busy = true);
    final ok = AppState.instance.login(email, password);
    setState(() => _busy = false);
    if (!mounted) return;
    if (ok) {
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const HomeShell()),
      );
    } else {
      showSnack(context, 'Wrong email or password. Please try again.',
          error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HamnaColors.navy,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: 24),
              const Icon(Icons.menu_book, size: 64, color: HamnaColors.gold),
              const SizedBox(height: 12),
              const Text(
                'HAMNA Academy',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 26,
                  fontWeight: FontWeight.w800,
                  color: Colors.white,
                ),
              ),
              const Text(
                'International Quran Academy',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 14, color: HamnaColors.goldLight),
              ),
              const SizedBox(height: 32),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        'Welcome back',
                        style: TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w800,
                          color: HamnaColors.navy,
                        ),
                      ),
                      const SizedBox(height: 4),
                      const Text(
                        'Sign in to continue learning.',
                        style: TextStyle(color: HamnaColors.textMuted),
                      ),
                      const SizedBox(height: 20),
                      TextField(
                        controller: _emailCtrl,
                        keyboardType: TextInputType.emailAddress,
                        decoration: const InputDecoration(
                          labelText: 'Email',
                          prefixIcon: Icon(Icons.email_outlined),
                        ),
                      ),
                      const SizedBox(height: 14),
                      TextField(
                        controller: _passwordCtrl,
                        obscureText: _obscure,
                        decoration: InputDecoration(
                          labelText: 'Password',
                          prefixIcon: const Icon(Icons.lock_outline),
                          suffixIcon: IconButton(
                            icon: Icon(_obscure
                                ? Icons.visibility_off
                                : Icons.visibility),
                            onPressed: () =>
                                setState(() => _obscure = !_obscure),
                          ),
                        ),
                        onSubmitted: (_) => _login(),
                      ),
                      const SizedBox(height: 20),
                      GoldButton(
                        label: _busy ? 'Signing in…' : 'Login',
                        icon: Icons.login,
                        onPressed: _busy ? null : _login,
                      ),
                      const SizedBox(height: 8),
                      TextButton(
                        onPressed: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                                builder: (_) => const RegisterScreen()),
                          );
                        },
                        child: const Text(
                            "Don't have an account? Register here"),
                      ),
                      TextButton(
                        onPressed: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                                builder: (_) =>
                                    const EmailVerificationScreen()),
                          );
                        },
                        child: const Text('Verify your email (OTP)'),
                      ),
                      TextButton(
                        onPressed: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                                builder: (_) =>
                                    const PrivacyPolicyScreen()),
                          );
                        },
                        child: const Text('Privacy Policy'),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 20),
              const Text(
                'Demo accounts — tap to fill',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: Colors.white70,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 10),
              ..._demoAccounts.map(
                (a) => Card(
                  color: HamnaColors.navyLight,
                  child: ListTile(
                    leading: Icon(a.icon, color: HamnaColors.gold),
                    title: Text(
                      a.label,
                      style: const TextStyle(
                          color: Colors.white, fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(
                      a.email,
                      style: const TextStyle(color: Colors.white70),
                    ),
                    trailing: const Icon(Icons.touch_app,
                        color: HamnaColors.goldLight),
                    onTap: () => _fill(a),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
