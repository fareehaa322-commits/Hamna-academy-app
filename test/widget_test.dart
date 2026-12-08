// Widget smoke tests for HAMNA Academy.
import 'package:flutter_test/flutter_test.dart';

import 'package:hamna_quran_academy/main.dart';

void main() {
  testWidgets('Splash shows academy name and tagline', (tester) async {
    await tester.pumpWidget(const HamnaApp());
    await tester.pump(const Duration(milliseconds: 500));
    expect(find.text('HAMNA'), findsOneWidget);
    expect(find.text('International Quran Academy'), findsOneWidget);
    expect(find.text('Learn Quran. Teach Quran. Grow Together.'), findsOneWidget);
    // Let the splash timer fire so no timer is pending at teardown.
    await tester.pump(const Duration(seconds: 3));
    await tester.pumpAndSettle();
  });

  testWidgets('Login screen appears after splash', (tester) async {
    await tester.pumpWidget(const HamnaApp());
    await tester.pump(const Duration(seconds: 3));
    await tester.pumpAndSettle();
    expect(find.text('Login'), findsWidgets);
    expect(find.text('Demo accounts — tap to fill'), findsOneWidget);
  });
}
