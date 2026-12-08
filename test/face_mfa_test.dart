// Face-verification liveness state machine + authenticator (TOTP MFA)
// pure logic.
import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/face_verification.dart';
import 'package:hamna_quran_academy/mfa.dart';

FaceObservation face({
  double y = 0,
  double x = 0,
  double smile = 0.1,
  double eyes = 0.9,
}) =>
    FaceObservation(
      faceCount: 1,
      headEulerAngleY: y,
      headEulerAngleX: x,
      smilingProbability: smile,
      leftEyeOpenProbability: eyes,
      rightEyeOpenProbability: eyes,
    );

void feedTimes(LivenessController c, FaceObservation o, [int n = 3]) {
  for (var i = 0; i < n; i++) {
    c.feed(o);
  }
}

void main() {
  group('LivenessController', () {
    test('full sequence passes: straight, turn, opposite turn, smile', () {
      final c = LivenessController();
      feedTimes(c, face());
      expect(c.step, LivenessStep.turnLeft);
      feedTimes(c, face(y: -30));
      expect(c.step, LivenessStep.turnRight);
      feedTimes(c, face(y: 30));
      expect(c.step, LivenessStep.smile);
      feedTimes(c, face(smile: 0.9));
      expect(c.isComplete, isTrue);
      expect(c.progress, 1);
    });

    test('mirrored turn signs also pass (front camera)', () {
      final c = LivenessController();
      feedTimes(c, face());
      feedTimes(c, face(y: 28)); // "left" seen with opposite sign
      expect(c.step, LivenessStep.turnRight);
      feedTimes(c, face(y: -28));
      expect(c.step, LivenessStep.smile);
    });

    test('same-side turn twice does not pass turnRight', () {
      final c = LivenessController();
      feedTimes(c, face());
      feedTimes(c, face(y: -30));
      feedTimes(c, face(y: -35), 6);
      expect(c.step, LivenessStep.turnRight);
      expect(c.isComplete, isFalse);
    });

    test('no face and multiple faces block progress', () {
      final c = LivenessController();
      c.feed(FaceObservation.none);
      expect(c.step, LivenessStep.lookStraight);
      expect(c.guidance, contains('No face'));
      c.feed(const FaceObservation(faceCount: 2));
      expect(c.guidance, contains('More than one face'));
      feedTimes(c, face(), 2);
      c.feed(FaceObservation.none); // breaks the hold
      feedTimes(c, face(), 2);
      expect(c.step, LivenessStep.lookStraight);
    });

    test('a still photo (no smile, no turns) cannot complete', () {
      final c = LivenessController();
      feedTimes(c, face(smile: 0.95), 10);
      expect(c.step, LivenessStep.turnLeft);
      expect(c.isComplete, isFalse);
    });

    test('eyes closed fails look-straight; weak smile fails smile step',
        () {
      final c = LivenessController();
      feedTimes(c, face(eyes: 0.1), 5);
      expect(c.step, LivenessStep.lookStraight);
      feedTimes(c, face());
      feedTimes(c, face(y: -30));
      feedTimes(c, face(y: 30));
      feedTimes(c, face(smile: 0.4), 5);
      expect(c.step, LivenessStep.smile);
    });
  });

  group('MFA logic', () {
    const verified = MfaFactor(id: 'f1', type: 'totp', status: 'verified');
    const unverified =
        MfaFactor(id: 'f2', type: 'totp', status: 'unverified');

    test('challenge required only for verified TOTP at AAL1', () {
      expect(mfaChallengeRequired([verified], 'aal1'), isTrue);
      expect(mfaChallengeRequired([verified], null), isTrue);
      expect(mfaChallengeRequired([verified], 'aal2'), isFalse);
      expect(mfaChallengeRequired([unverified], 'aal1'), isFalse);
      expect(mfaChallengeRequired(const [], 'aal1'), isFalse);
    });

    test('factor parsing from Auth user JSON', () {
      final factors = MfaFactor.listFromUserJson({
        'id': 'u1',
        'factors': [
          {
            'id': 'f1',
            'factor_type': 'totp',
            'status': 'verified',
            'friendly_name': 'HAMNA Academy app'
          },
          {'id': 'f2', 'factor_type': 'phone', 'status': 'verified'},
        ],
      });
      expect(factors.length, 2);
      expect(verifiedTotpFactor(factors)?.id, 'f1');
      expect(MfaFactor.listFromUserJson(null), isEmpty);
      expect(MfaFactor.listFromUserJson({'factors': 'x'}), isEmpty);
    });

    test('code format validation', () {
      expect(isValidTotpCode('123456'), isTrue);
      expect(isValidTotpCode(' 123456 '), isTrue);
      expect(isValidTotpCode('12345'), isFalse);
      expect(isValidTotpCode('1234567'), isFalse);
      expect(isValidTotpCode('12a456'), isFalse);
      expect(isValidTotpCode(''), isFalse);
    });

    test('aal claim read from JWT', () {
      String jwt(Map<String, Object?> claims) {
        String enc(Object? v) =>
            base64Url.encode(utf8.encode(jsonEncode(v))).replaceAll('=', '');
        return '${enc({'alg': 'HS256'})}.${enc(claims)}.sig';
      }

      expect(aalFromJwt(jwt({'aal': 'aal2'})), 'aal2');
      expect(aalFromJwt(jwt({'sub': 'u1'})), isNull);
      expect(aalFromJwt('not-a-jwt'), isNull);
      expect(aalFromJwt(null), isNull);
    });

    test('secret grouping for manual entry', () {
      expect(groupSecret('abcd efgh ijkl'), 'ABCD EFGH IJKL');
      expect(groupSecret('ABC'), 'ABC');
    });
  });
}
