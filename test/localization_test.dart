import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/app_state.dart';
import 'package:hamna_quran_academy/localization.dart';
import 'package:hamna_quran_academy/main.dart';
import 'package:hamna_quran_academy/screens/language_screen.dart';
import 'package:hamna_quran_academy/screens/login_screen.dart';

void main() {
  tearDown(() => appLanguage.value = 'English');

  test('tr translates core UI in Arabic, Chinese and Malay', () {
    for (final lang in ['Arabic', 'Chinese', 'Malay']) {
      appLanguage.value = lang;
      for (final source in [
        'Choose your language',
        'Settings',
        'Change Language',
        'Home',
        'Classes',
        'Chat',
        'Profile',
        'Points Wallet',
        'Support Tickets',
        'Password',
      ]) {
        expect(tr(source), isNot(source), reason: '$lang: $source');
      }
    }
    appLanguage.value = 'English';
    expect(tr('Settings'), 'Settings');
  });

  test('language persists through snapshot apply', () {
    final state = AppState.instance;
    state.resetForTest();
    state.loadFixtureForTest({'appLanguage': 'Chinese'});
    expect(appLanguage.value, 'Chinese');
    expect(isRtlLanguage('Arabic'), isTrue);
    expect(localeForLanguage('Malay').languageCode, 'ms');
  });

  testWidgets('picking Chinese on language screen translates login',
      (tester) async {
    AppState.instance.resetForTest();
    await tester.pumpWidget(const MaterialApp(home: LanguageScreen()));
    await tester.tap(find.text('中文'));
    await tester.pump();
    expect(find.text(tr('Choose your language')), findsOneWidget);
    await tester.tap(find.text(tr('Next')));
    await tester.pumpAndSettle();
    expect(find.byType(LoginScreen), findsOneWidget);
    expect(find.text('Password'), findsNothing);
  });

  testWidgets('Arabic app is RTL', (tester) async {
    AppState.instance.resetForTest();
    AppState.instance.setAppLanguage('Arabic');
    await tester.pumpWidget(const HamnaApp());
    await tester.pump(const Duration(milliseconds: 500));
    final ctx = tester.element(find.byType(Scaffold).first);
    expect(Directionality.of(ctx), TextDirection.rtl);
    await tester.pump(const Duration(seconds: 3));
    await tester.pump(const Duration(milliseconds: 500));
  });
}
