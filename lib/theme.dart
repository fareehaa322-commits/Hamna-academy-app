// HAMNA Academy — brand theme: deep Green, Gold, cream/white.
// Matches the academy's chosen design reference (green & gold,
// clean, easy to use): elegant serif display headings, clean sans
// body, rounded cards, green gradient primary buttons.
import 'package:flutter/material.dart';

class HamnaColors {
  // Deep academy green (primary). `navy`/`navyLight`/`navyMid` keep
  // their historical names so every existing screen recolors to the
  // green & gold design without per-screen rewrites.
  static const navy = Color(0xFF0A4D33);
  static const navyLight = Color(0xFF0E6B45);
  static const navyMid = Color(0xFF085C3C);
  static const greenDeep = Color(0xFF063B28);
  static const greenBright = Color(0xFF0E8A55);
  static const gold = Color(0xFFC19A3D);
  static const goldLight = Color(0xFFE3C878);
  static const goldSoft = Color(0xFFF7EFD2);
  static const white = Colors.white;
  static const background = Color(0xFFFBF7EE); // cream
  static const cardBorder = Color(0xFFE9DFC8);
  static const textDark = Color(0xFF14231C);
  static const textMuted = Color(0xFF6B7A70);
  static const green = Color(0xFF067647);
  static const greenSoft = Color(0xFFE6F4EC);
  static const red = Color(0xFFB42318);
  static const redSoft = Color(0xFFFEF3F2);
  static const amber = Color(0xFFB54708);
  static const amberSoft = Color(0xFFFFFAEB);

  /// Green gradient used by primary buttons and hero cards.
  static const greenGradient = LinearGradient(
    colors: [Color(0xFF0E8A55), Color(0xFF065F3F)],
    begin: Alignment.centerLeft,
    end: Alignment.centerRight,
  );

  /// Deep green gradient for greeting / Continue Learning cards.
  static const heroGradient = LinearGradient(
    colors: [Color(0xFF0B5C3D), Color(0xFF063B28)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );

  /// Gold gradient for card visuals.
  static const goldGradient = LinearGradient(
    colors: [Color(0xFFE3C878), Color(0xFFB98A2F)],
    begin: Alignment.topLeft,
    end: Alignment.bottomRight,
  );
}

const hamnaSerif = 'HamnaSerif';
const hamnaSans = 'HamnaSans';

TextStyle hamnaHeading(double size, {Color color = HamnaColors.navy}) =>
    TextStyle(
      fontFamily: hamnaSerif,
      fontSize: size,
      fontWeight: FontWeight.w700,
      color: color,
      height: 1.15,
    );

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
    fontFamily: hamnaSans,
    appBarTheme: const AppBarTheme(
      backgroundColor: HamnaColors.background,
      foregroundColor: HamnaColors.navy,
      centerTitle: false,
      elevation: 0,
      scrolledUnderElevation: 0,
      titleTextStyle: TextStyle(
        fontFamily: hamnaSerif,
        fontSize: 20,
        fontWeight: FontWeight.w700,
        color: HamnaColors.navy,
      ),
    ),
  );
  final text = base.textTheme;
  return base.copyWith(
    textTheme: text.copyWith(
      displayLarge: hamnaHeading(32),
      displayMedium: hamnaHeading(28),
      headlineLarge: hamnaHeading(26),
      headlineMedium: hamnaHeading(22),
      headlineSmall: hamnaHeading(20),
      titleLarge: hamnaHeading(19),
      titleMedium: const TextStyle(
        fontFamily: hamnaSans,
        fontSize: 16,
        fontWeight: FontWeight.w700,
        color: HamnaColors.textDark,
      ),
      bodyLarge: const TextStyle(
        fontFamily: hamnaSans,
        fontSize: 16,
        color: HamnaColors.textDark,
      ),
      bodyMedium: const TextStyle(
        fontFamily: hamnaSans,
        fontSize: 14,
        color: HamnaColors.textDark,
      ),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: HamnaColors.navyMid,
        foregroundColor: Colors.white,
        minimumSize: const Size.fromHeight(52),
        elevation: 0,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        textStyle: const TextStyle(
          fontFamily: hamnaSans,
          fontSize: 16,
          fontWeight: FontWeight.w600,
        ),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: HamnaColors.navy,
        side: const BorderSide(color: HamnaColors.cardBorder),
        backgroundColor: Colors.white,
        minimumSize: const Size.fromHeight(50),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        textStyle: const TextStyle(
          fontFamily: hamnaSans,
          fontSize: 15,
          fontWeight: FontWeight.w600,
        ),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: HamnaColors.navyMid,
        textStyle: const TextStyle(
          fontFamily: hamnaSans,
          fontWeight: FontWeight.w600,
        ),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: Colors.white,
      hintStyle: const TextStyle(color: HamnaColors.textMuted),
      labelStyle: const TextStyle(color: HamnaColors.textMuted),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: HamnaColors.cardBorder),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: HamnaColors.cardBorder),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: const BorderSide(color: HamnaColors.navyMid, width: 1.6),
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
    ),
    cardTheme: CardThemeData(
      color: Colors.white,
      elevation: 1,
      shadowColor: const Color(0x1A063B28),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: const BorderSide(color: HamnaColors.cardBorder),
      ),
      margin: const EdgeInsets.symmetric(vertical: 6),
    ),
    bottomNavigationBarTheme: const BottomNavigationBarThemeData(
      backgroundColor: Colors.white,
      selectedItemColor: HamnaColors.navyMid,
      unselectedItemColor: HamnaColors.textMuted,
      selectedLabelStyle: TextStyle(
        fontFamily: hamnaSans,
        fontWeight: FontWeight.w700,
        fontSize: 12,
      ),
      unselectedLabelStyle: TextStyle(fontFamily: hamnaSans, fontSize: 12),
      type: BottomNavigationBarType.fixed,
      elevation: 10,
    ),
    floatingActionButtonTheme: const FloatingActionButtonThemeData(
      backgroundColor: HamnaColors.navyMid,
      foregroundColor: Colors.white,
      elevation: 4,
    ),
    chipTheme: ChipThemeData(
      backgroundColor: Colors.white,
      selectedColor: HamnaColors.navyMid,
      labelStyle: const TextStyle(
        fontFamily: hamnaSans,
        color: HamnaColors.textDark,
        fontWeight: FontWeight.w600,
      ),
      secondaryLabelStyle: const TextStyle(
        fontFamily: hamnaSans,
        color: Colors.white,
        fontWeight: FontWeight.w600,
      ),
      side: const BorderSide(color: HamnaColors.cardBorder),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      showCheckmark: false,
    ),
    checkboxTheme: CheckboxThemeData(
      fillColor: WidgetStateProperty.resolveWith(
        (states) => states.contains(WidgetState.selected)
            ? HamnaColors.navyMid
            : Colors.white,
      ),
      side: const BorderSide(color: HamnaColors.cardBorder),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(5)),
    ),
    dividerTheme: const DividerThemeData(color: HamnaColors.cardBorder),
    progressIndicatorTheme: const ProgressIndicatorThemeData(
      color: HamnaColors.gold,
      linearTrackColor: HamnaColors.cardBorder,
    ),
  );
}
