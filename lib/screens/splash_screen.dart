// Splash / start screen: academy logo on WHITE background.
// No custom permissions page: on first launch only the phone's own
// system Allow popups are shown, then the app continues to login.
import 'dart:async';
import '../localization.dart';

import 'package:flutter/material.dart';

import '../logo_asset.dart';
import '../permissions_service.dart';
import '../theme.dart';
import 'language_screen.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    Timer(const Duration(seconds: 2), () async {
      if (!mounted) return;
      final done = await PermissionsService.firstLaunchDone();
      if (!done) {
        // System Allow popups only — no in-app permissions list page.
        await PermissionsService.request(
            kAppPermissions.map((p) => p.key).toList());
        await PermissionsService.setFirstLaunchDone();
      }
      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const LanguageScreen()),
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            HamnaLogo(size: 260),
            SizedBox(height: 20),
            Text(tr('HAMNA International Quran Academy'),
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                color: HamnaColors.navy,
              ),
            ),
            SizedBox(height: 8),
            Text(tr('Learn Quran. Teach Quran. Grow Together.'),
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 14, color: HamnaColors.textMuted),
            ),
            SizedBox(height: 40),
            SizedBox(
              width: 28,
              height: 28,
              child: CircularProgressIndicator(
                color: HamnaColors.gold,
                strokeWidth: 3,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
