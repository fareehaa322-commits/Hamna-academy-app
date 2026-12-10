// Contact Us page (2026-12-09): only support@ and info@ emails;
// Pakistan / UK / USA numbers; WhatsApp is the UK number.
import 'package:flutter/material.dart';
import '../localization.dart';
import 'package:flutter/services.dart';

import '../links_service.dart';
import '../policies.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'support_chatbot_screen.dart';

/// Contact emails — only these two (2026-12-09 direction).
const List<({String email, String purpose})> kContactEmails = [
  (
    email: 'support@hamnainternationalquranacademy.com',
    purpose: 'Student & parent support',
  ),
  (
    email: 'info@hamnainternationalquranacademy.com',
    purpose: 'General enquiries & admissions',
  ),
];

/// Contact numbers by country. WhatsApp is the UK number.
const List<({String country, String display, String dial})>
    kContactNumbers = [
  (country: 'Pakistan', display: '+92 316 6306682', dial: '+923166306682'),
  (country: 'United Kingdom', display: '+44 7453 421819', dial: '+447453421819'),
  (country: 'United States', display: '+1 409 995 1037', dial: '+14099951037'),
];

const String kWhatsAppDisplay = '+44 7453 421819';
const String kWhatsAppUrl = 'https://wa.me/447453421819';

class ContactUsScreen extends StatelessWidget {
  const ContactUsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(tr('Contact Us'))),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(tr('HAMNA International Quran Academy'),
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.w800,
                color: HamnaColors.navy,
              ),
            ),
            Text(tr('Live 1-on-1 Quran classes online for kids and adults.'),
              style: TextStyle(color: HamnaColors.textMuted),
            ),
            const SizedBox(height: 16),
            const SectionTitle(title: 'Call us'),
            for (final n in kContactNumbers)
              Card(
                child: ListTile(
                  leading: const Icon(
                    Icons.call_outlined,
                    color: HamnaColors.navy,
                  ),
                  title: Text(n.display,
                      style: const TextStyle(fontWeight: FontWeight.w700)),
                  subtitle: Text(tr('${n.country} — tap to call')),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () async {
                    final ok = await LinksService.dial(n.dial);
                    if (!ok && context.mounted) {
                      showSnack(
                        context,
                        'Could not open the dialer. Please call ${n.display}.',
                        error: true,
                      );
                    }
                  },
                ),
              ),
            Card(
              child: ListTile(
                leading: const Icon(
                  Icons.chat_outlined,
                  color: HamnaColors.green,
                ),
                title: const Text(kWhatsAppDisplay,
                    style: TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text(tr('WhatsApp (UK) — tap to message')),
                trailing: const Icon(Icons.chevron_right),
                onTap: () async {
                  final ok = await LinksService.openUrl(kWhatsAppUrl);
                  if (!ok && context.mounted) {
                    showSnack(
                      context,
                      'Could not open WhatsApp. Please message $kWhatsAppDisplay.',
                      error: true,
                    );
                  }
                },
              ),
            ),
            const SectionTitle(title: 'Email us'),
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
              label: tr('Support chat'),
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
