// Language first: ask language before anything else, then Next.
// Selecting a language translates the whole app UI (see localization.dart)
// and the choice is persisted across restarts.
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../localization.dart';
import 'login_screen.dart';

export '../localization.dart' show kAppLanguages;

String get selectedAppLanguage => appLanguage.value;

class LanguageScreen extends StatefulWidget {
  final bool fromSettings;
  const LanguageScreen({super.key, this.fromSettings = false});
  @override
  State<LanguageScreen> createState() => _LanguageScreenState();
}

class _LanguageScreenState extends State<LanguageScreen> {
  String _selected = appLanguage.value;

  void _apply(String language) {
    setState(() => _selected = language);
    AppState.instance.setAppLanguage(language);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(tr('Choose your language'),
                textAlign: TextAlign.center,
                style:
                    const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
            const SizedBox(height: 24),
            RadioGroup<String>(
              groupValue: _selected,
              onChanged: (v) {
                if (v != null) _apply(v);
              },
              child: Column(
                children: [
                  for (final lang in kAppLanguages)
                    Card(
                      child: RadioListTile<String>(
                        title: Text(kLanguageNativeNames[lang] ?? lang),
                        subtitle: Text(lang),
                        value: lang,
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () {
                AppState.instance.setAppLanguage(_selected);
                if (widget.fromSettings) {
                  Navigator.of(context).pop();
                } else {
                  Navigator.of(context).pushReplacement(
                    MaterialPageRoute(builder: (_) => const LoginScreen()),
                  );
                }
              },
              child: Text(tr(widget.fromSettings ? 'Save' : 'Next')),
            ),
          ],
        ),
      ),
    );
  }
}
