// Privacy Policy screen (SPEC v2, Google Play requirement).
// Shown inside the app and linked from the login and profile screens.
// The Play store listing also needs this policy hosted at a public URL —
// that URL is set at upload time (see README.md "Google Play upload").
import 'package:flutter/material.dart';

import '../theme.dart';

const String kPrivacyPolicyText = '''
HAMNA International Quran Academy — Privacy Policy

Last updated: 8 December 2026

1. Who we are
HAMNA International Quran Academy provides live 1-on-1 Quran and general-subject classes online for kids and adults. Contact: info@hamnainternationalquranacademy.com, UK +44 7453 421819, USA +1 409 995 1037.

2. What we collect
• Account details you give us at registration: name, age, email (Gmail), country and time zone, course/subject wanted, and teacher gender preference.
• Teacher applications: ID card (front and back) or B-Form, profile photo, CV, intro video, mobile number, and previous-teaching proof. These are used only for verification and approval.
• Mobile numbers are collected for admin and verification records only. They are never shown to other users, never appear in chat or on profiles, and are visible to admin staff only.
• Class, attendance, payment and chat records needed to run your classes.

3. Phone numbers are never shared
A teacher cannot see a student's number and a student cannot see a teacher's number. Phone numbers, email addresses and links are blocked from chat messages, captions and file names. This is a hard limit in the app.

4. Children
Classes are for learners aged 4 and above. A parent or guardian registers children, manages their account, and can see their classes, attendance and payments. We do not use children's data for advertising.

5. Payments and cards
Payments are taken inside the app. On Google Play builds, in-app digital subscriptions are billed through Google Play Billing, as Google Play requires. On the website and direct-APK builds, payments are processed by Stripe through Stripe PaymentSheet.
When you save a card, the card number is entered in Stripe's secure field and goes straight to Stripe — it never passes through our code or our database. We store only the card record Stripe returns: PaymentMethod ID, brand, last 4 digits, expiry, cardholder name, country, funding type, fingerprint and billing details. The full card number (including the middle digits) is never stored or displayed anywhere — not even in the Stripe Dashboard, which masks it by design. Your CVC is never stored.
Every payment is written to our own database record first; our dashboard reads payment history from our database. Stripe holds its own copy separately.

6. Live location
Live-location sharing in chat is optional, per message, and lasts only as long as you choose (15 minutes, 1 hour or 8 hours). In the demo it uses a simulated location; the live app uses your device location only while sharing is active.

7. What we do not do
We never sell your data. We never show your phone number to other users. We never store full card numbers. We do not run advertising inside the app.

8. Your rights
You can ask for a copy of your data, ask us to correct it, or ask us to delete your account and its data by emailing info@hamnainternationalquranacademy.com. Deleting an account removes the student's classes, chats and saved cards from our records (payment records are kept only as long as the law requires).

9. Changes
If this policy changes, we will show the new version in the app before it takes effect.
''';

class PrivacyPolicyScreen extends StatelessWidget {
  const PrivacyPolicyScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Privacy Policy')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'HAMNA International Quran Academy',
              style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  color: HamnaColors.navy),
            ),
            const SizedBox(height: 4),
            const Text(
              'Learn Quran. Teach Quran. Grow Together.',
              style: TextStyle(color: HamnaColors.textMuted),
            ),
            const SizedBox(height: 16),
            const Text(kPrivacyPolicyText),
            const SizedBox(height: 16),
            const Text(
              'Questions? Email info@hamnainternationalquranacademy.com',
              style: TextStyle(fontWeight: FontWeight.w700),
            ),
          ],
        ),
      ),
    );
  }
}
