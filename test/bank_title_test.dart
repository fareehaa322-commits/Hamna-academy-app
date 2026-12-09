// Bank account title must match teacher / ID-card name.
import 'package:flutter_test/flutter_test.dart';

import 'package:hamna_quran_academy/screens/bank_account_screen.dart';

void main() {
  test('bank title matching tolerates case and extra middle names', () {
    expect(bankTitleMatchesName('Hafiz Muhammad Bilal', 'Hafiz Muhammad Bilal'),
        isTrue);
    expect(bankTitleMatchesName('MUHAMMAD BILAL', 'Hafiz Muhammad Bilal'),
        isTrue);
    expect(bankTitleMatchesName('Hafsa Khan', 'Hafiz Muhammad Bilal'),
        isFalse);
    expect(bankTitleMatchesName('', 'Hafiz Muhammad Bilal'), isTrue);
  });
}
