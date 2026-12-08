// Contact Us page: UK number + academy email, tap-to-call / email.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../links_service.dart';
import '../policies.dart';
import '../support_chatbot.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'support_chatbot_screen.dart';

/// Contact emails by purpose (no CEO email, per academy direction).
const List<({String email, String purpose})> kContactEmails = [
  (
    email: 'info@hamnainternationalquranacademy.com',
    purpose: 'General enquiries & admissions',
  ),
  (
    email: 'support@hamnainternationalquranacademy.com',
    purpose: 'Student & parent support',
  ),
  (
    email: 'admin@hamnainternationalquranacademy.com',
    purpose: 'Administration & accounts',
  ),
  (
    email: 'hr@hamnainternationalquranacademy.com',
    purpose: 'Teacher applications & HR',
  ),
];

class ContactUsScreen extends StatelessWidget {
  const ContactUsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Contact Us')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'HAMNA International Quran Academy',
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w800,
                color: HamnaColors.navy,
              ),
            ),
            const Text(
              'Live 1-on-1 Quran classes online for kids and adults.',
              style: TextStyle(color: HamnaColors.textMuted),
            ),
            const SizedBox(height: 16),
            Card(
              child: ListTile(
                leading: const Icon(
                  Icons.call_outlined,
                  color: HamnaColors.navy,
                ),
                title: const Text(kSupportCallNumberDisplay),
                subtitle: const Text('UK — tap to call'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () async {
                  final ok = await LinksService.dial(kSupportCallNumberDial);
                  if (!ok && context.mounted) {
                    showSnack(
                      context,
                      'Could not open the dialer. Please call $kSupportCallNumberDisplay.',
                      error: true,
                    );
                  }
                },
              ),
            ),
            for (final entry in kContactEmails)
              Card(
                child: ListTile(
                  leading: const Icon(
                    Icons.email_outlined,
                    color: HamnaColors.navy,
                  ),
                  title: Text(entry.email),
                  subtitle: Text(entry.purpose),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () async {
                    final ok = await LinksService.openUrl(
                      'mailto:${entry.email}',
                    );
                    if (!ok && context.mounted) {
                      await Clipboard.setData(
                        ClipboardData(text: entry.email),
                      );
                      if (context.mounted) {
                        showSnack(context, 'Email address copied.');
                      }
                    }
                  },
                ),
              ),
            const SizedBox(height: 12),
            GoldButton(
              label: 'Support chat',
              icon: Icons.support_agent,
              onPressed: () =>
                  pushScreen(context, const SupportChatbotScreen()),
            ),
            const SizedBox(height: 16),
            const Text(
              kPolicyEntity,
              style: TextStyle(color: HamnaColors.textMuted),
            ),
          ],
        ),
      ),
    );
  }
}
