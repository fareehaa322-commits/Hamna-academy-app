// Short referral codes, reference-student assignment lookup, blue tick gate.
import 'package:flutter_test/flutter_test.dart';

import 'package:hamna_quran_academy/models.dart';
import 'fixture.dart';

void main() {
  test('short referral code is 6 chars and unique', () {
    final state = buildFixture();
    final code = state.shortReferralCode('Hafiz Muhammad Bilal');
    expect(code.length, 6);
    expect(state.isReferralCodeUnique(code), isTrue);
  });

  test('teacher lookup by referral code (case-insensitive)', () {
    final state = buildFixture();
    expect(state.teacherByReferralCode('hamna-t1')?.userId, 't1');
    expect(state.teacherByReferralCode('NOPE99'), isNull);
    expect(state.teacherByReferralCode(''), isNull);
  });

  test('blue tick only when identity + face verification approved', () {
    final state = buildFixture();
    // Fixture t1 identity verified but face not approved -> no tick.
    expect(state.isTeacherVerified('t1'), isFalse);
    state.teacherByUserId('t1').faceVerificationStatus =
        VerificationStatus.verified;
    expect(state.isTeacherVerified('t1'), isTrue);
    expect(state.isTeacherVerified('t2'), isFalse);
  });
}
