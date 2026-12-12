// Round face-circle geometry: the circle fits the stage with a branded
// border, and the camera preview covers it undistorted in portrait and
// landscape (so only the face area shows, nothing stretched).
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/face_verification.dart';

void main() {
  group('faceCircleDiameter', () {
    test('92% of the shorter side, either orientation', () {
      expect(faceCircleDiameter(358, 500), closeTo(358 * 0.92, 0.001));
      expect(faceCircleDiameter(700, 240), closeTo(240 * 0.92, 0.001));
      expect(faceCircleDiameter(300, 300), closeTo(276, 0.001));
    });
    test('empty or unbounded stage draws nothing', () {
      expect(faceCircleDiameter(0, 500), 0);
      expect(faceCircleDiameter(358, 0), 0);
      expect(faceCircleDiameter(double.infinity, 500), 0);
    });
  });

  group('facePreviewCoverSize', () {
    test('portrait 16:9 sensor: full width, taller than circle', () {
      final s = facePreviewCoverSize(
        diameter: 300,
        sensorAspectRatio: 16 / 9,
        landscape: false,
      );
      expect(s.width, 300);
      expect(s.height, closeTo(300 * 16 / 9, 0.001));
    });
    test('landscape 16:9 sensor: full height, wider than circle', () {
      final s = facePreviewCoverSize(
        diameter: 300,
        sensorAspectRatio: 16 / 9,
        landscape: true,
      );
      expect(s.height, 300);
      expect(s.width, closeTo(300 * 16 / 9, 0.001));
    });
    test('always covers the circle and keeps the preview aspect', () {
      for (final ratio in [4 / 3, 16 / 9, 1.0, 21 / 9]) {
        for (final landscape in [true, false]) {
          final s = facePreviewCoverSize(
            diameter: 280,
            sensorAspectRatio: ratio,
            landscape: landscape,
          );
          expect(s.width, greaterThanOrEqualTo(280));
          expect(s.height, greaterThanOrEqualTo(280));
          expect(
            s.width / s.height,
            closeTo(landscape ? ratio : 1 / ratio, 0.0001),
          );
        }
      }
    });
    test('unknown aspect falls back to 4:3, never zero/NaN', () {
      for (final bad in [0.0, -1.0, double.nan, double.infinity]) {
        final s = facePreviewCoverSize(
          diameter: 300,
          sensorAspectRatio: bad,
          landscape: false,
        );
        expect(s.width, 300);
        expect(s.height, closeTo(400, 0.001));
      }
    });
  });
}
