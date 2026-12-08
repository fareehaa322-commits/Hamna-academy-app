// Splash / start screen: academy logo on WHITE background.
// First launch then asks permissions first; later launches go to login.
import 'dart:async';

import 'package:flutter/material.dart';

import '../logo_asset.dart';
import '../permissions_service.dart';
import '../theme.dart';
import 'login_screen.dart';
import 'permissions_screen.dart';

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
      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(
            builder: (_) =>
                done ? const LoginScreen() : const PermissionsScreen()),
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      backgroundColor: Colors.white,
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            HamnaLogo(size: 260),
            SizedBox(height: 20),
            Text(
              'HAMNA International Quran Academy',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                color: HamnaColors.navy,
              ),
            ),
            SizedBox(height: 8),
            Text(
              'Learn Quran. Teach Quran. Grow Together.',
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
