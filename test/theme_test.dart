// Light / Dark / System theme: persistence, palette, Settings picker.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:hamna_quran_academy/app_state.dart';
import 'package:hamna_quran_academy/localization.dart';
import 'package:hamna_quran_academy/screens/settings_screen.dart';
import 'package:hamna_quran_academy/theme.dart';
import 'fixture.dart';

void main() {
  tearDown(() {
    appThemeMode.value = ThemeMode.light;
    appLanguage.value = 'English';
  });

  test('theme mode names round-trip, junk falls back to light', () {
    for (final mode in ThemeMode.values) {
      expect(themeModeFromName(themeModeName(mode)), mode);
    }
    expect(themeModeFromName(null), ThemeMode.light);
    expect(themeModeFromName('neon'), ThemeMode.light);
    expect(themeModeFromName(3), ThemeMode.light);
  });

  test('system follows the phone, light/dark do not', () {
    expect(
      hamnaDarkActive(mode: ThemeMode.system, platform: Brightness.dark),
      isTrue,
    );
    expect(
      hamnaDarkActive(mode: ThemeMode.system, platform: Brightness.light),
      isFalse,
    );
    expect(
      hamnaDarkActive(mode: ThemeMode.light, platform: Brightness.dark),
      isFalse,
    );
    expect(
      hamnaDarkActive(mode: ThemeMode.dark, platform: Brightness.light),
      isTrue,
    );
  });

  test('theme choice persists through snapshot apply (like language)', () {
    final state = AppState.instance;
    state.resetForTest();
    expect(appThemeMode.value, ThemeMode.light); // confirmed default
    state.loadFixtureForTest({'appThemeMode': 'dark'});
    expect(appThemeMode.value, ThemeMode.dark);
    state.loadFixtureForTest({'appThemeMode': 'system'});
    expect(appThemeMode.value, ThemeMode.system);
    // An old snapshot without the key must not clobber the choice.
    state.loadFixtureForTest(const {});
    expect(appThemeMode.value, ThemeMode.system);
    state.loadFixtureForTest({'appThemeMode': 'junk'});
    expect(appThemeMode.value, ThemeMode.light);
    state.setAppThemeMode(ThemeMode.dark);
    expect(appThemeMode.value, ThemeMode.dark);
  });

  test('light look unchanged, dark is green-black with readable text', () {
    final light = hamnaTheme();
    expect(light.brightness, Brightness.light);
    expect(light.scaffoldBackgroundColor, HamnaColors.background);
    expect(light.cardTheme.color, Colors.white);
    expect(light.textTheme.bodyMedium!.color, HamnaColors.textDark);

    final dark = hamnaDarkTheme();
    expect(dark.brightness, Brightness.dark);
    expect(dark.scaffoldBackgroundColor, HamnaDarkColors.background);
    expect(dark.cardTheme.color, isNot(Colors.white));
    expect(dark.inputDecorationTheme.fillColor, isNot(Colors.white));
    expect(dark.bottomNavigationBarTheme.backgroundColor, isNot(Colors.white));
    expect(dark.dialogTheme.backgroundColor, isNot(Colors.white));
    // Cream text must be far brighter than the card it sits on.
    expect(
      dark.textTheme.bodyMedium!.color!.computeLuminance() -
          dark.cardTheme.color!.computeLuminance(),
      greaterThan(0.5),
    );
    // Gold heading, not the deep green that vanished on dark.
    expect(dark.textTheme.headlineSmall!.color, HamnaDarkColors.heading);
  });

  test('hamnaHeading follows the active theme, explicit colour wins', () {
    appThemeMode.value = ThemeMode.light;
    expect(hamnaHeading(18).color, HamnaColors.navy);
    appThemeMode.value = ThemeMode.dark;
    expect(hamnaHeading(18).color, HamnaDarkColors.heading);
    expect(hamnaHeading(18, color: Colors.white).color, Colors.white);
  });

  test('theme labels translated in Arabic, Chinese and Malay', () {
    for (final lang in ['Arabic', 'Chinese', 'Malay']) {
      appLanguage.value = lang;
      for (final source in [
        'Theme',
        'Light',
        'Dark',
        'System',
        'Light, dark or follow your phone',
      ]) {
        expect(tr(source), isNot(source), reason: '$lang: $source');
      }
    }
  });

  testWidgets('Settings theme picker switches to dark and back', (
    tester,
  ) async {
    final state = buildFixture();
    state.login('teacher1@test.dev', 'teacher123');
    await tester.pumpWidget(
      MaterialApp(
        theme: hamnaTheme(),
        darkTheme: hamnaDarkTheme(),
        home: const SettingsScreen(),
      ),
    );
    await tester.pump();
    await tester.scrollUntilVisible(
      find.text('Dark'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('Theme'), findsOneWidget);
    expect(find.text('System'), findsOneWidget);
    await tester.tap(find.text('Dark'));
    await tester.pump(const Duration(milliseconds: 400));
    expect(appThemeMode.value, ThemeMode.dark);
    await tester.tap(find.text('Light'));
    await tester.pump(const Duration(milliseconds: 400));
    expect(appThemeMode.value, ThemeMode.light);
  });
}
