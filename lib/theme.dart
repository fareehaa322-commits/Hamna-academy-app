// HAMNA Academy — brand theme: deep Green, Gold, cream/white.
// Matches the academy's chosen design reference (green & gold,
// clean, easy to use): elegant serif display headings, clean sans
// body, rounded cards, green gradient primary buttons.
import 'package:flutter/material.dart';

export 'package:flutter/material.dart' show ThemeMode;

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

/// User's Light / Dark / System choice (Settings). Default Light, so
/// existing users keep the confirmed cream design until they change
/// it. Persisted in the app snapshot exactly like the language
/// choice (see AppState.setAppThemeMode / _snapshot).
final ValueNotifier<ThemeMode> appThemeMode = ValueNotifier<ThemeMode>(
  ThemeMode.light,
);

String themeModeName(ThemeMode mode) => mode.name;

/// Unknown / missing values fall back to Light (never crash on an old
/// or hand-edited snapshot).
ThemeMode themeModeFromName(Object? name) => switch (name) {
  'dark' => ThemeMode.dark,
  'system' => ThemeMode.system,
  _ => ThemeMode.light,
};

/// Is dark actually on screen right now? [platform] is injectable for
/// tests; normally the phone's own brightness decides System.
bool hamnaDarkActive({ThemeMode? mode, Brightness? platform}) => switch (mode ??
    appThemeMode.value) {
  ThemeMode.dark => true,
  ThemeMode.light => false,
  ThemeMode.system =>
    (platform ??
            WidgetsBinding.instance.platformDispatcher.platformBrightness) ==
        Brightness.dark,
};

/// Dark palette: the same deep green + gold identity, not grey/black.
/// Cream text on green-black keeps the academy look readable.
class HamnaDarkColors {
  static const background = Color(0xFF0B1712);
  static const surface = Color(0xFF14261E);
  static const surfaceRaised = Color(0xFF182B22);
  static const border = Color(0xFF2A4036);
  static const text = Color(0xFFF2EBD9);
  static const textMuted = Color(0xFFA8B8AE);
  static const greenTint = Color(0xFF1B3A2C);
  static const heading = Color(0xFFE3C878); // goldLight
}

/// Body text / accent for the few context-free helpers that hardcoded
/// HamnaColors.textDark / navyMid (invisible on a dark card).
Color hamnaBodyTextColor() =>
    hamnaDarkActive() ? HamnaDarkColors.text : HamnaColors.textDark;
Color hamnaAccentColor() =>
    hamnaDarkActive() ? HamnaColors.goldLight : HamnaColors.navyMid;

TextStyle _heading(double size, Color color) => TextStyle(
  fontFamily: hamnaSerif,
  fontSize: size,
  fontWeight: FontWeight.w700,
  color: color,
  height: 1.15,
);

/// Serif heading. With no explicit [color] it follows the active
/// theme (deep green on cream, gold on green-black), so the many
/// screens that call this without a context stay readable in dark.
/// Callers on green hero cards pass white explicitly and are unchanged.
TextStyle hamnaHeading(double size, {Color? color}) => _heading(
  size,
  color ?? (hamnaDarkActive() ? HamnaDarkColors.heading : HamnaColors.navy),
);

/// Confirmed light theme (cream + green + gold). Unchanged look.
ThemeData hamnaTheme() => _hamnaTheme(dark: false);

/// Dark theme: same green/gold identity on green-black, cream text.
ThemeData hamnaDarkTheme() => _hamnaTheme(dark: true);

ThemeData _hamnaTheme({required bool dark}) {
  final bg = dark ? HamnaDarkColors.background : HamnaColors.background;
  final surface = dark ? HamnaDarkColors.surface : Colors.white;
  final inputFill = dark ? HamnaDarkColors.surfaceRaised : Colors.white;
  final border = dark ? HamnaDarkColors.border : HamnaColors.cardBorder;
  final textColor = dark ? HamnaDarkColors.text : HamnaColors.textDark;
  final muted = dark ? HamnaDarkColors.textMuted : HamnaColors.textMuted;
  final heading = dark ? HamnaDarkColors.heading : HamnaColors.navy;
  // Filled green actions keep white text in both themes; dark uses a
  // slightly brighter green so the button separates from the page.
  final action = dark ? HamnaColors.navyLight : HamnaColors.navyMid;
  final accentText = dark ? HamnaColors.goldLight : HamnaColors.navyMid;
  final base = ThemeData(
    useMaterial3: true,
    brightness: dark ? Brightness.dark : Brightness.light,
    colorScheme: ColorScheme.fromSeed(
      seedColor: HamnaColors.navy,
      brightness: dark ? Brightness.dark : Brightness.light,
      primary: dark ? HamnaColors.greenBright : HamnaColors.navy,
      secondary: dark ? HamnaColors.goldLight : HamnaColors.gold,
      surface: surface,
      onSurface: textColor,
      error: dark ? const Color(0xFFF97066) : HamnaColors.red,
    ),
    scaffoldBackgroundColor: bg,
    canvasColor: bg,
    fontFamily: hamnaSans,
    appBarTheme: AppBarTheme(
      backgroundColor: bg,
      foregroundColor: dark ? HamnaDarkColors.text : HamnaColors.navy,
      centerTitle: false,
      elevation: 0,
      scrolledUnderElevation: 0,
      titleTextStyle: TextStyle(
        fontFamily: hamnaSerif,
        fontSize: 20,
        fontWeight: FontWeight.w700,
        color: heading,
      ),
    ),
  );
  final text = base.textTheme;
  TextStyle body(double size, {FontWeight? weight, Color? color}) => TextStyle(
    fontFamily: hamnaSans,
    fontSize: size,
    fontWeight: weight,
    color: color ?? textColor,
  );
  return base.copyWith(
    textTheme: text.copyWith(
      displayLarge: _heading(32, heading),
      displayMedium: _heading(28, heading),
      headlineLarge: _heading(26, heading),
      headlineMedium: _heading(22, heading),
      headlineSmall: _heading(20, heading),
      titleLarge: _heading(19, heading),
      titleMedium: body(16, weight: FontWeight.w700),
      titleSmall: body(14, weight: FontWeight.w700),
      bodyLarge: body(16),
      bodyMedium: body(14),
      bodySmall: body(12, color: muted),
      labelLarge: body(14, weight: FontWeight.w600),
      labelMedium: body(12, weight: FontWeight.w600),
    ),
    iconTheme: IconThemeData(color: textColor),
    listTileTheme: ListTileThemeData(textColor: textColor, iconColor: muted),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: action,
        foregroundColor: Colors.white,
        disabledBackgroundColor: dark ? HamnaDarkColors.border : null,
        disabledForegroundColor: muted,
        minimumSize: const Size(0, 52),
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
        foregroundColor: dark ? HamnaDarkColors.text : HamnaColors.navy,
        side: BorderSide(color: border),
        backgroundColor: surface,
        minimumSize: const Size(0, 50),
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
        foregroundColor: accentText,
        textStyle: const TextStyle(
          fontFamily: hamnaSans,
          fontWeight: FontWeight.w600,
        ),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: inputFill,
      hintStyle: TextStyle(color: muted),
      labelStyle: TextStyle(color: muted),
      prefixIconColor: muted,
      suffixIconColor: muted,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide(color: border),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide(color: border),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(14),
        borderSide: BorderSide(
          color: dark ? HamnaColors.goldLight : HamnaColors.navyMid,
          width: 1.6,
        ),
      ),
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
    ),
    cardTheme: CardThemeData(
      color: surface,
      elevation: 1,
      shadowColor: dark ? Colors.black54 : const Color(0x1A063B28),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(color: border),
      ),
      margin: const EdgeInsets.symmetric(vertical: 6),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: surface,
      titleTextStyle: _heading(19, heading),
      contentTextStyle: body(15, color: textColor),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
    ),
    drawerTheme: DrawerThemeData(backgroundColor: bg),
    bottomSheetTheme: BottomSheetThemeData(backgroundColor: surface),
    popupMenuTheme: PopupMenuThemeData(
      color: surface,
      textStyle: body(14),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
    ),
    bottomNavigationBarTheme: BottomNavigationBarThemeData(
      backgroundColor: surface,
      selectedItemColor: accentText,
      unselectedItemColor: muted,
      selectedLabelStyle: const TextStyle(
        fontFamily: hamnaSans,
        fontWeight: FontWeight.w700,
        fontSize: 12,
      ),
      unselectedLabelStyle: const TextStyle(
        fontFamily: hamnaSans,
        fontSize: 12,
      ),
      type: BottomNavigationBarType.fixed,
      elevation: 10,
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: surface,
      indicatorColor: dark ? HamnaDarkColors.greenTint : HamnaColors.greenSoft,
    ),
    floatingActionButtonTheme: FloatingActionButtonThemeData(
      backgroundColor: action,
      foregroundColor: Colors.white,
      elevation: 4,
    ),
    chipTheme: ChipThemeData(
      backgroundColor: surface,
      selectedColor: action,
      disabledColor: dark ? HamnaDarkColors.border : null,
      labelStyle: TextStyle(
        fontFamily: hamnaSans,
        color: textColor,
        fontWeight: FontWeight.w600,
      ),
      secondaryLabelStyle: const TextStyle(
        fontFamily: hamnaSans,
        color: Colors.white,
        fontWeight: FontWeight.w600,
      ),
      side: BorderSide(color: border),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      showCheckmark: false,
    ),
    checkboxTheme: CheckboxThemeData(
      fillColor: WidgetStateProperty.resolveWith(
        (states) => states.contains(WidgetState.selected) ? action : surface,
      ),
      checkColor: const WidgetStatePropertyAll(Colors.white),
      side: BorderSide(color: border),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(5)),
    ),
    radioTheme: RadioThemeData(
      fillColor: WidgetStateProperty.resolveWith(
        (states) => states.contains(WidgetState.selected) ? accentText : muted,
      ),
    ),
    dividerTheme: DividerThemeData(color: border),
    progressIndicatorTheme: ProgressIndicatorThemeData(
      color: dark ? HamnaColors.goldLight : HamnaColors.gold,
      linearTrackColor: border,
    ),
  );
}
