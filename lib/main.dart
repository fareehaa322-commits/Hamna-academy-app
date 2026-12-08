// HAMNA International Quran Academy
// Learn Quran. Teach Quran. Grow Together.
// Demo build: local sample data, simulated payments & Zoom (see README.md).
import 'package:flutter/material.dart';
import 'app_state.dart';
import 'theme.dart';
import 'screens/splash_screen.dart';
import 'screens/login_screen.dart';
import 'screens/home_shell.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const HamnaApp());
}

class HamnaApp extends StatelessWidget {
  const HamnaApp({super.key});

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: AppState.instance,
      builder: (context, _) {
        return MaterialApp(
          title: 'HAMNA International Quran Academy',
          debugShowCheckedModeBanner: false,
          theme: hamnaTheme(),
          home: AppState.instance.currentUser == null
              ? const SplashScreen()
              : const HomeShell(),
          routes: {
            '/login': (_) => const LoginScreen(),
            '/home': (_) => const HomeShell(),
          },
        );
      },
    );
  }
}
