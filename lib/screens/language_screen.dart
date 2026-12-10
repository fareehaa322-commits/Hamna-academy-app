// Language first: ask language before anything else, then Next.
import 'package:flutter/material.dart';
import 'login_screen.dart';

const kAppLanguages = ['English', 'Arabic', 'Chinese', 'Malay'];
String selectedAppLanguage = 'English';

class LanguageScreen extends StatefulWidget {
  final bool fromSettings;
  const LanguageScreen({super.key, this.fromSettings = false});
  @override
  State<LanguageScreen> createState() => _LanguageScreenState();
}

class _LanguageScreenState extends State<LanguageScreen> {
  String _selected = selectedAppLanguage;
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('Choose your language',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
            const SizedBox(height: 24),
            RadioGroup<String>(
              groupValue: _selected,
              onChanged: (v) => setState(() => _selected = v!),
              child: Column(
                children: [
                  for (final lang in kAppLanguages)
                    Card(
                      child: RadioListTile<String>(
                        title: Text(lang),
                        value: lang,
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            ElevatedButton(
              onPressed: () {
                selectedAppLanguage = _selected;
                if (widget.fromSettings) {
                  Navigator.of(context).pop();
                } else {
                  Navigator.of(context).pushReplacement(
                    MaterialPageRoute(builder: (_) => const LoginScreen()),
                  );
                }
              },
              child: Text(widget.fromSettings ? 'Save' : 'Next'),
            ),
          ],
        ),
      ),
    );
  }
}
