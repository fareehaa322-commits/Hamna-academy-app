// Splash screen — navy background with gold crescent/book emblem.
import 'dart:async';

import 'package:flutter/material.dart';

import '../theme.dart';
import 'login_screen.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    Timer(const Duration(seconds: 2), () {
      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => const LoginScreen()),
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: HamnaColors.navy,
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            // Gold crescent/book emblem (no image assets).
            Stack(
              alignment: Alignment.center,
              children: [
                Container(
                  width: 120,
                  height: 120,
                  decoration: const BoxDecoration(
                    color: HamnaColors.gold,
                    shape: BoxShape.circle,
                  ),
                ),
                Container(
                  width: 96,
                  height: 96,
                  decoration: const BoxDecoration(
                    color: HamnaColors.navy,
                    shape: BoxShape.circle,
                  ),
                ),
                const Icon(
                  Icons.menu_book,
                  size: 56,
                  color: HamnaColors.gold,
                ),
              ],
            ),
            const SizedBox(height: 28),
            const Text(
              'HAMNA',
              style: TextStyle(
                fontSize: 34,
                fontWeight: FontWeight.w800,
                color: Colors.white,
                letterSpacing: 6,
              ),
            ),
            const Text(
              'International Quran Academy',
              style: TextStyle(
                fontSize: 17,
                fontWeight: FontWeight.w600,
                color: HamnaColors.goldLight,
              ),
            ),
            const SizedBox(height: 16),
            const Text(
              'Learn Quran. Teach Quran. Grow Together.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 14, color: Colors.white70),
            ),
            const SizedBox(height: 48),
            const SizedBox(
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
