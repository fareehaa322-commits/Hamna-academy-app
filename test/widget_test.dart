// Widget smoke tests for HAMNA Academy.
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:hamna_quran_academy/main.dart';

void main() {
  setUp(() {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(
            const MethodChannel('hamna/permissions'), (call) async {
      if (call.method == 'firstLaunchDone') return true;
      if (call.method == 'check') return <String, bool>{};
      return null;
    });
  });
  testWidgets('Splash shows academy name and tagline', (tester) async {
    await tester.pumpWidget(const HamnaApp());
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('HAMNA International Quran Academy'), findsOneWidget);
    expect(find.text('Learn Quran. Teach Quran. Grow Together.'), findsOneWidget);
    // Let the splash timer fire so no timer is pending at teardown.
    await tester.pump(const Duration(seconds: 3));
    await tester.pump(const Duration(milliseconds: 500));
  });

  testWidgets('Language first, then login after splash', (tester) async {
    await tester.pumpWidget(const HamnaApp());
    await tester.pump(const Duration(seconds: 3));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    await tester.pump();
    expect(find.text('Choose your language'), findsOneWidget);
    await tester.tap(find.text('Next'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('Login'), findsWidgets);
    expect(find.textContaining('Demo'), findsNothing);
  });
}
