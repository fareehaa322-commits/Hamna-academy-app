// The teacher's own referral code, shown plainly on the teacher
// dashboard and in My Profile (the rotating banner shows it too, but
// a banner rotates away — this card does not). Copy and Share use the
// clipboard / system share sheet the app already has.
//
// MONEY HOLD: no commission percent, dollar or bonus figure is shown
// here. The teacher share is unconfirmed and academy-set in the
// backend; this card only says the referral is recorded.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../localization.dart';
import '../share_service.dart';
import '../theme.dart';
import 'common.dart';

class TeacherReferralCard extends StatelessWidget {
  final String code;
  const TeacherReferralCard({super.key, required this.code});

  @override
  Widget build(BuildContext context) {
    final value = code.trim();
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.card_giftcard, color: HamnaColors.gold),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    tr('My referral code'),
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 10),
            // The code itself, large and selectable. '—' only while the
            // account has not synced one yet; never an invented code.
            SelectableText(
              value.isEmpty ? '—' : value,
              style: TextStyle(
                fontSize: 24,
                fontWeight: FontWeight.w900,
                letterSpacing: 2,
                color: hamnaAccentColor(),
              ),
            ),
            const SizedBox(height: 6),
            Text(
              tr(
                value.isEmpty
                    ? 'Your referral code will appear here after sync.'
                    : 'Share this code with a new student. When they join with it, the referral is recorded on your account.',
              ),
              style: const TextStyle(color: HamnaColors.textMuted),
            ),
            if (value.isNotEmpty) ...[
              const SizedBox(height: 12),
              Wrap(
                spacing: 10,
                children: [
                  OutlinedButton.icon(
                    onPressed: () async {
                      await Clipboard.setData(ClipboardData(text: value));
                      if (context.mounted) {
                        showSnack(context, 'Referral code copied.');
                      }
                    },
                    icon: const Icon(Icons.copy_outlined),
                    label: Text(tr('Copy')),
                  ),
                  ElevatedButton.icon(
                    onPressed: () => ShareService.shareText(
                      '${tr('My referral code')}: $value\n'
                      'HAMNA International Quran Academy\n'
                      'https://HamnaInternationalQuranAcademy.com',
                      subject: 'HAMNA International Quran Academy',
                    ),
                    icon: const Icon(Icons.share_outlined),
                    label: Text(tr('Share')),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
