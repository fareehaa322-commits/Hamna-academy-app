// "Continue with Google" button (login + registration). Fails
// honestly with setup-required until the Google provider is enabled
// in Supabase Auth settings.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../google_auth.dart';
import '../models.dart';
import 'common.dart';

class GoogleSignInButton extends StatefulWidget {
  /// Role pre-selected on the Register screen, if any.
  final Role? preferredRole;
  final String label;
  const GoogleSignInButton(
      {super.key, this.preferredRole, this.label = 'Continue with Google'});

  @override
  State<GoogleSignInButton> createState() => _GoogleSignInButtonState();
}

class _GoogleSignInButtonState extends State<GoogleSignInButton> {
  bool _busy = false;

  Future<void> _tap() async {
    setState(() => _busy = true);
    final result = await AppState.instance.startGoogleSignIn(
      preferredRole: widget.preferredRole,
    );
    if (!mounted) return;
    setState(() => _busy = false);
    switch (result) {
      case GoogleAuthResult.launched:
        showSnack(context, 'Opening Google sign-in…');
      case GoogleAuthResult.setupRequired:
        showSnack(context, kGoogleSetupRequiredMessage, error: true);
      default:
        showSnack(
          context,
          'Google sign-in could not start. Check your internet and try again.',
          error: true,
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    return OutlinedButton.icon(
      icon: const Icon(Icons.account_circle_outlined),
      label: Text(_busy ? 'Please wait…' : widget.label),
      onPressed: _busy ? null : _tap,
    );
  }
}
