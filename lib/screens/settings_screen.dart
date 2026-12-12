// Settings — reached from the three-dots menu and from Profile.
// Profile picture / DP, password, language and related account
// settings live only here.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../app_state.dart';
import '../file_picker_service.dart';
import '../models.dart';
import '../teacher_documents.dart';
import '../share_service.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'language_screen.dart';
import 'notifications_screen.dart';
import 'policies_screen.dart';
import 'security_settings_screen.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        final state = AppState.instance;
        final me = state.currentUser;
        if (me == null) {
          return Scaffold(body: Center(child: Text(tr('Please log in.'))));
        }
        final isTeacher = me.role == Role.teacher;
        // A teacher's approved profile picture is locked everywhere,
        // Settings included: no picker, no change (2026-12-12).
        // Students have no verified picture and keep their DP.
        final pictureLocked =
            isTeacher &&
            state
                    .teacherDocumentsFor(
                      me.id,
                    )[TeacherDocumentKind.profilePicture]
                    ?.status ==
                VerificationStatus.verified;
        return Scaffold(
          appBar: AppBar(title: Text(tr('Settings'))),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const SectionTitle(title: 'Profile'),
                MenuTile(
                  icon: pictureLocked
                      ? Icons.lock_outline
                      : Icons.photo_camera_outlined,
                  title: 'Change Profile Picture / DP',
                  subtitle: pictureLocked
                      ? approvedDocumentLockedMessage
                      : me.profilePhoto ?? 'Upload profile picture',
                  onTap: () async {
                    if (pictureLocked) {
                      showSnack(context, approvedDocumentLockedMessage);
                      return;
                    }
                    final picked = await FilePickerService.pickFile();
                    if (picked == null) {
                      if (context.mounted) {
                        showSnack(context, 'No picture selected.', error: true);
                      }
                      return;
                    }
                    state.setProfilePicture(me.id, picked);
                    if (context.mounted) {
                      showSnack(context, 'Profile picture updated.');
                    }
                  },
                ),
                const SectionTitle(title: 'Account'),
                MenuTile(
                  icon: Icons.lock_outline,
                  title: 'Change Password',
                  onTap: () => _changePassword(context),
                ),
                // Authenticator is teacher-only; students log in with
                // email + password only.
                if (isTeacher)
                  MenuTile(
                    icon: Icons.shield_outlined,
                    title: 'Security / Authenticator App',
                    subtitle: me.mfaEnrolled
                        ? 'Authenticator enabled — code required at login'
                        : 'Add 2-step login on top of your email',
                    onTap: () =>
                        pushScreen(context, const SecuritySettingsScreen()),
                  ),
                const SectionTitle(title: 'App'),
                const _ThemePicker(),
                MenuTile(
                  icon: Icons.language,
                  title: 'Change Language',
                  subtitle: selectedAppLanguage,
                  onTap: () => pushScreen(
                    context,
                    const LanguageScreen(fromSettings: true),
                  ),
                ),
                MenuTile(
                  icon: Icons.share,
                  title: 'Share App',
                  subtitle: 'Share HAMNA Academy with family and friends',
                  onTap: () => ShareService.shareApp(),
                ),
                MenuTile(
                  icon: Icons.notifications_outlined,
                  title: 'Notifications',
                  onTap: () => pushScreen(context, const NotificationsScreen()),
                ),
                MenuTile(
                  icon: Icons.privacy_tip_outlined,
                  title: 'Policies',
                  subtitle:
                      'Privacy, Refund/Return, Terms & Conditions, Account Deletion',
                  onTap: () => pushScreen(context, const PoliciesScreen()),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<void> _changePassword(BuildContext context) async {
    final newCtrl = TextEditingController();
    final confirmCtrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(tr('Change Password')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: newCtrl,
              obscureText: true,
              decoration: InputDecoration(labelText: tr('New password')),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: confirmCtrl,
              obscureText: true,
              decoration: InputDecoration(
                labelText: tr('Confirm new password'),
              ),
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
            child: Text(tr('Save')),
          ),
        ],
      ),
    );
    if (ok != true) return;
    if (newCtrl.text.trim().length < 6) {
      if (context.mounted) {
        showSnack(
          context,
          'Password must be at least 6 characters.',
          error: true,
        );
      }
      return;
    }
    if (newCtrl.text != confirmCtrl.text) {
      if (context.mounted) {
        showSnack(context, 'Passwords do not match.', error: true);
      }
      return;
    }
    final done = await AppState.instance.changePassword(newCtrl.text);
    if (context.mounted) {
      showSnack(
        context,
        done
            ? 'Password changed.'
            : 'Could not change password. Please log in again and retry.',
        error: !done,
      );
    }
  }
}

/// Light / Dark / System. Applies immediately to the whole app and
/// persists in the app snapshot (same route as the language choice).
class _ThemePicker extends StatelessWidget {
  const _ThemePicker();

  @override
  Widget build(BuildContext context) {
    final selected = appThemeMode.value;
    const options = [
      (ThemeMode.light, 'Light', Icons.light_mode_outlined),
      (ThemeMode.dark, 'Dark', Icons.dark_mode_outlined),
      (ThemeMode.system, 'System', Icons.phone_android_outlined),
    ];
    return Card(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.palette_outlined, size: 20),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        tr('Theme'),
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      Text(
                        tr('Light, dark or follow your phone'),
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final (mode, label, icon) in options)
                  ChoiceChip(
                    avatar: Icon(
                      icon,
                      size: 18,
                      color: selected == mode ? Colors.white : null,
                    ),
                    label: Text(
                      tr(label),
                      style: selected == mode
                          ? const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w600,
                            )
                          : null,
                    ),
                    selected: selected == mode,
                    onSelected: (_) => AppState.instance.setAppThemeMode(mode),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
