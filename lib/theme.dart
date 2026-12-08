// HAMNA Academy — brand theme: Navy Blue, White, Gold.
import 'package:flutter/material.dart';

class HamnaColors {
  static const navy = Color(0xFF0B1F3A);
  static const navyLight = Color(0xFF14305A);
  static const navyMid = Color(0xFF1E3A5F);
  static const gold = Color(0xFFC9A227);
  static const goldLight = Color(0xFFE7C65A);
  static const goldSoft = Color(0xFFF7EFD2);
  static const white = Colors.white;
  static const background = Color(0xFFF6F7F9);
  static const cardBorder = Color(0xFFE4E7EC);
  static const textDark = Color(0xFF101828);
  static const textMuted = Color(0xFF667085);
  static const green = Color(0xFF067647);
  static const greenSoft = Color(0xFFECFDF3);
  static const red = Color(0xFFB42318);
  static const redSoft = Color(0xFFFEF3F2);
  static const amber = Color(0xFFB54708);
  static const amberSoft = Color(0xFFFFFAEB);
}

ThemeData hamnaTheme() {
  final base = ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(
      seedColor: HamnaColors.navy,
      primary: HamnaColors.navy,
      secondary: HamnaColors.gold,
      surface: Colors.white,
    ),
    scaffoldBackgroundColor: HamnaColors.background,
    fontFamily: 'Roboto',
    appBarTheme: const AppBarTheme(
      backgroundColor: HamnaColors.navy,
      foregroundColor: Colors.white,
      centerTitle: true,
      elevation: 0,
      titleTextStyle: TextStyle(
          fontSize: 18, fontWeight: FontWeight.w700, color: Colors.white),
    ),
  );
  return base.copyWith(
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: HamnaColors.navy,
        foregroundColor: Colors.white,
        minimumSize: const Size.fromHeight(50),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: HamnaColors.navy,
        side: const BorderSide(color: HamnaColors.navy),
        minimumSize: const Size.fromHeight(50),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: Colors.white,
      border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: HamnaColors.cardBorder)),
      enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: HamnaColors.cardBorder)),
      focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: HamnaColors.gold, width: 2)),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
    ),
    cardTheme: CardThemeData(
      color: Colors.white,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: const BorderSide(color: HamnaColors.cardBorder),
      ),
      margin: const EdgeInsets.symmetric(vertical: 6),
    ),
    bottomNavigationBarTheme: const BottomNavigationBarThemeData(
      backgroundColor: Colors.white,
      selectedItemColor: HamnaColors.navy,
      unselectedItemColor: HamnaColors.textMuted,
      selectedLabelStyle: TextStyle(fontWeight: FontWeight.w600, fontSize: 12),
      type: BottomNavigationBarType.fixed,
      elevation: 8,
    ),
    chipTheme: const ChipThemeData(
      backgroundColor: HamnaColors.goldSoft,
      labelStyle: TextStyle(color: HamnaColors.navy, fontWeight: FontWeight.w600),
      side: BorderSide(color: HamnaColors.gold),
    ),
  );
}
