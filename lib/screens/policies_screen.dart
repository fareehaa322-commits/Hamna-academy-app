// Policy pages (Google Play compliance). Each policy is its own
// separate page: Privacy Policy, Refund / Return Policy,
// Terms & Conditions, and Account & Data Deletion. Contact Us is a
// separate page too. Linked from login, registration and
// profile/settings.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../policies.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'contact_us_screen.dart';

/// Index of the separate policy pages. This list only links to each
/// page; no policy text is shown here.
class PoliciesScreen extends StatelessWidget {
  const PoliciesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(tr('Policies'))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(tr('HAMNA International Quran Academy'),
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w800,
              color: HamnaColors.navy,
            ),
          ),
          const SizedBox(height: 12),
          MenuTile(
            icon: Icons.privacy_tip_outlined,
            title: 'Privacy Policy',
            onTap: () => pushScreen(context, const PrivacyPolicyScreen()),
          ),
          MenuTile(
            icon: Icons.assignment_return_outlined,
            title: 'Refund / Return Policy',
            onTap: () => pushScreen(context, const RefundPolicyScreen()),
          ),
          MenuTile(
            icon: Icons.description_outlined,
            title: 'Terms & Conditions',
            onTap: () => pushScreen(context, const TermsConditionsScreen()),
          ),
          MenuTile(
            icon: Icons.delete_outline,
            title: 'Account & Data Deletion',
            onTap: () =>
                pushScreen(context, const AccountDataDeletionScreen()),
          ),
          MenuTile(
            icon: Icons.contact_mail_outlined,
            title: 'Contact Us',
            onTap: () => pushScreen(context, const ContactUsScreen()),
          ),
        ],
      ),
    );
  }
}

/// Privacy Policy page.
class PrivacyPolicyScreen extends StatelessWidget {
  const PrivacyPolicyScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const PolicyScreen(
      document: PolicyDocument('Privacy Policy', kPrivacyPolicyText),
    );
  }
}

/// Refund / Return Policy page.
class RefundPolicyScreen extends StatelessWidget {
  const RefundPolicyScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const PolicyScreen(
      document: PolicyDocument('Refund / Return Policy', kRefundPolicyText),
    );
  }
}

/// Terms & Conditions page.
class TermsConditionsScreen extends StatelessWidget {
  const TermsConditionsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const PolicyScreen(
      document: PolicyDocument('Terms & Conditions', kTermsConditionsText),
    );
  }
}

/// Account & Data Deletion page.
class AccountDataDeletionScreen extends StatelessWidget {
  const AccountDataDeletionScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const PolicyScreen(
      document:
          PolicyDocument('Account & Data Deletion', kAccountDeletionText),
    );
  }
}

/// Shared page layout for one policy document.
class PolicyScreen extends StatelessWidget {
  final PolicyDocument document;
  const PolicyScreen({super.key, required this.document});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(document.title)),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Text(document.text),
      ),
    );
  }
}
