// Teacher face verification — liveness step state machine (pure logic,
// unit-tested). A plain selfie is NOT enough: the teacher must complete
// guided steps detected on-device (exactly one face, look straight,
// turn head to each side, smile) before the verification photo is
// captured and sent for admin review. Identity match against the ID
// card photo is decided by admin/HR on the web portals — the app never
// auto-approves identity.

/// One frame of face-detection output, reduced to what liveness needs.
class FaceObservation {
  final int faceCount;
  final double? headEulerAngleY; // head turn left/right, degrees
  final double? headEulerAngleX; // head tilt up/down, degrees
  final double? smilingProbability; // 0..1
  final double? leftEyeOpenProbability; // 0..1
  final double? rightEyeOpenProbability; // 0..1

  const FaceObservation({
    required this.faceCount,
    this.headEulerAngleY,
    this.headEulerAngleX,
    this.smilingProbability,
    this.leftEyeOpenProbability,
    this.rightEyeOpenProbability,
  });

  static const none = FaceObservation(faceCount: 0);
}

enum LivenessStep { lookStraight, turnLeft, turnRight, smile, done }

extension LivenessStepText on LivenessStep {
  String get instruction => switch (this) {
    LivenessStep.lookStraight =>
      'Look straight at the camera / کیمرے کی طرف سیدھا دیکھیں',
    LivenessStep.turnLeft =>
      'Slowly turn your head to your left / سر آہستہ بائیں طرف گھمائیں',
    LivenessStep.turnRight =>
      'Now turn your head to your right / اب سر دائیں طرف گھمائیں',
    LivenessStep.smile => 'Smile / مسکرائیں',
    LivenessStep.done => 'All steps complete / تمام مراحل مکمل',
  };
}

/// Sequential liveness checker. Each step must be held for
/// [requiredFrames] consecutive good frames before advancing, so a
/// single lucky frame (or a photo held up to the camera) cannot pass.
class LivenessController {
  LivenessController({this.requiredFrames = 3});

  final int requiredFrames;

  LivenessStep _step = LivenessStep.lookStraight;
  int _heldFrames = 0;
  double? _firstTurnSign; // sign of head-turn angle seen in turnLeft
  String _guidance = 'Position your face in the frame.';

  LivenessStep get step => _step;
  bool get isComplete => _step == LivenessStep.done;
  String get guidance => _guidance;

  /// 0..1 progress across the four steps (for the progress bar).
  double get progress =>
      (_step.index + (_heldFrames / requiredFrames).clamp(0, 1)) / 4;

  void reset() {
    _step = LivenessStep.lookStraight;
    _heldFrames = 0;
    _firstTurnSign = null;
    _guidance = 'Position your face in the frame.';
  }

  /// Feed one detected frame. Returns true when all steps are complete.
  bool feed(FaceObservation o) {
    if (isComplete) return true;
    if (o.faceCount == 0) {
      _heldFrames = 0;
      _guidance =
          'No face detected. Face the camera in good light. / چہرہ نظر نہیں آ رہا، روشنی میں کیمرے کے سامنے آئیں۔';
      return false;
    }
    if (o.faceCount > 1) {
      _heldFrames = 0;
      _guidance =
          'More than one face detected. Only you should be in the frame. / ایک سے زیادہ چہرے ہیں، صرف آپ فریم میں ہوں۔';
      return false;
    }
    if (_stepSatisfied(o)) {
      _heldFrames++;
      _guidance = 'Good, hold still… / ٹھیک ہے، رکے رہیں…';
      if (_heldFrames >= requiredFrames) {
        _heldFrames = 0;
        _step = LivenessStep.values[_step.index + 1];
        _guidance = _step.instruction;
      }
    } else {
      _heldFrames = 0;
      _guidance = _step.instruction;
    }
    return isComplete;
  }

  bool _stepSatisfied(FaceObservation o) {
    final y = o.headEulerAngleY;
    final x = o.headEulerAngleX;
    switch (_step) {
      case LivenessStep.lookStraight:
        // Facing the camera, eyes open.
        if (y == null || y.abs() > 12) return false;
        if (x != null && x.abs() > 18) return false;
        final l = o.leftEyeOpenProbability;
        final r = o.rightEyeOpenProbability;
        if (l != null && l < 0.4) return false;
        if (r != null && r < 0.4) return false;
        return true;
      case LivenessStep.turnLeft:
        // Front-camera mirroring flips the sign of the turn angle
        // between devices, so accept a clear turn either way here and
        // require the opposite turn in the next step.
        if (y == null || y.abs() < 22) return false;
        _firstTurnSign = y.sign;
        return true;
      case LivenessStep.turnRight:
        if (y == null || y.abs() < 22) return false;
        return _firstTurnSign == null || y.sign != _firstTurnSign;
      case LivenessStep.smile:
        if (y != null && y.abs() > 20) return false;
        final s = o.smilingProbability;
        return s != null && s > 0.65;
      case LivenessStep.done:
        return true;
    }
  }
}

// ── Round face-circle geometry (pure, unit-tested) ──────────────────
// The circle is a preview-only clip: ML Kit still receives the full,
// untouched camera image stream, and liveness uses only head angles
// and smile/eye probabilities (no bounding-box coordinates), so the
// circular clip cannot change detection.

/// Diameter of the centred face circle inside the available stage:
/// 92% of the shorter side, so a branded border always remains around
/// it. Non-finite or empty constraints give 0 (nothing to draw).
double faceCircleDiameter(double maxWidth, double maxHeight) {
  if (!maxWidth.isFinite || !maxHeight.isFinite) return 0;
  final shorter = maxWidth < maxHeight ? maxWidth : maxHeight;
  return shorter <= 0 ? 0 : shorter * 0.92;
}

/// Size the camera preview must be laid out at so it *covers* a circle
/// of [diameter] with no distortion and no empty gaps: the shorter
/// preview side equals the diameter and the rest is centre-cropped by
/// the circular clip. [sensorAspectRatio] is the camera's landscape
/// width/height; in portrait the preview is shown rotated, so the
/// ratio inverts — exactly as the camera plugin's CameraPreview does.
/// An unknown/invalid ratio falls back to 4:3.
({double width, double height}) facePreviewCoverSize({
  required double diameter,
  required double sensorAspectRatio,
  required bool landscape,
}) {
  final sensor = (sensorAspectRatio.isFinite && sensorAspectRatio > 0)
      ? sensorAspectRatio
      : 4 / 3;
  final aspect = landscape ? sensor : 1 / sensor;
  return aspect >= 1
      ? (width: diameter * aspect, height: diameter)
      : (width: diameter, height: diameter / aspect);
}
