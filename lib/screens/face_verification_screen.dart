// Teacher Face Verification: real liveness check with the front
// camera + on-device face detection (ML Kit). Guided steps — look
// straight, turn head left, turn head right, smile — must all pass
// before the verification photo is captured. The photo is uploaded to
// private storage and reviewed by admin/HR; the app never approves
// identity itself.
import 'dart:io';
import '../localization.dart';

import 'package:camera/camera.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:google_mlkit_face_detection/google_mlkit_face_detection.dart';

import '../app_state.dart';
import '../face_verification.dart';
import '../permissions_service.dart';
import '../teacher_documents.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/document_fee.dart';

class FaceVerificationScreen extends StatefulWidget {
  const FaceVerificationScreen({super.key});

  @override
  State<FaceVerificationScreen> createState() => _FaceVerificationScreenState();
}

class _FaceVerificationScreenState extends State<FaceVerificationScreen> {
  final _liveness = LivenessController();
  final _detector = FaceDetector(
    options: FaceDetectorOptions(
      enableClassification: true, // smile + eyes-open probabilities
      enableLandmarks: true,
      performanceMode: FaceDetectorMode.fast,
      minFaceSize: 0.15,
    ),
  );

  CameraController? _camera;
  bool _starting = true;
  bool _permissionDenied = false;
  bool _processingFrame = false;
  bool _capturing = false;
  Uint8List? _capturedPhoto;
  bool _submitting = false;

  @override
  void initState() {
    super.initState();
    _start();
  }

  @override
  void dispose() {
    _camera?.dispose();
    _detector.close();
    super.dispose();
  }

  Future<void> _start() async {
    setState(() {
      _starting = true;
      _permissionDenied = false;
    });
    final granted = await PermissionsService.request(['camera']);
    if (granted['camera'] == false) {
      if (mounted) {
        setState(() {
          _starting = false;
          _permissionDenied = true;
        });
      }
      return;
    }
    try {
      final cameras = await availableCameras();
      final front = cameras.firstWhere(
        (c) => c.lensDirection == CameraLensDirection.front,
        orElse: () => cameras.first,
      );
      final controller = CameraController(
        front,
        ResolutionPreset.medium,
        enableAudio: false,
        imageFormatGroup: Platform.isIOS
            ? ImageFormatGroup.bgra8888
            : ImageFormatGroup.nv21,
      );
      await controller.initialize();
      if (!mounted) {
        await controller.dispose();
        return;
      }
      _camera = controller;
      await controller.startImageStream(_onFrame);
      if (mounted) setState(() => _starting = false);
    } on CameraException catch (e) {
      if (!mounted) return;
      setState(() {
        _starting = false;
        _permissionDenied =
            e.code == 'CameraAccessDenied' ||
            e.code == 'CameraAccessDeniedWithoutPrompt' ||
            e.code == 'CameraAccessRestricted';
      });
      if (!_permissionDenied) {
        showSnack(
          context,
          'Camera could not start: ${e.description}',
          error: true,
        );
      }
    } catch (_) {
      if (mounted) setState(() => _starting = false);
    }
  }

  Future<void> _onFrame(CameraImage image) async {
    if (_processingFrame || _liveness.isComplete || _capturing) return;
    _processingFrame = true;
    try {
      final input = _toInputImage(image);
      if (input == null) return;
      final faces = await _detector.processImage(input);
      if (!mounted) return;
      final observation = faces.isEmpty
          ? FaceObservation.none
          : FaceObservation(
              faceCount: faces.length,
              headEulerAngleY: faces.first.headEulerAngleY,
              headEulerAngleX: faces.first.headEulerAngleX,
              smilingProbability: faces.first.smilingProbability,
              leftEyeOpenProbability: faces.first.leftEyeOpenProbability,
              rightEyeOpenProbability: faces.first.rightEyeOpenProbability,
            );
      final done = _liveness.feed(observation);
      if (mounted) setState(() {});
      if (done) await _capturePhoto();
    } catch (_) {
      // A bad frame must not break verification; next frame retries.
    } finally {
      _processingFrame = false;
    }
  }

  InputImage? _toInputImage(CameraImage image) {
    final camera = _camera?.description;
    if (camera == null) return null;
    final rotation = InputImageRotationValue.fromRawValue(
      camera.sensorOrientation,
    );
    if (rotation == null) return null;
    final format = InputImageFormatValue.fromRawValue(image.format.raw);
    if (format == null) return null;
    final bytes = WriteBuffer();
    for (final plane in image.planes) {
      bytes.putUint8List(plane.bytes);
    }
    return InputImage.fromBytes(
      bytes: bytes.done().buffer.asUint8List(),
      metadata: InputImageMetadata(
        size: Size(image.width.toDouble(), image.height.toDouble()),
        rotation: rotation,
        format: format,
        bytesPerRow: image.planes.first.bytesPerRow,
      ),
    );
  }

  Future<void> _capturePhoto() async {
    final controller = _camera;
    if (controller == null || _capturing) return;
    _capturing = true;
    try {
      await controller.stopImageStream();
      final shot = await controller.takePicture();
      final bytes = await shot.readAsBytes();
      if (mounted) setState(() => _capturedPhoto = bytes);
    } catch (_) {
      if (mounted) {
        showSnack(
          context,
          'Photo capture failed. Please try again. / تصویر نہیں بن سکی، دوبارہ کوشش کریں۔',
          error: true,
        );
        _liveness.reset();
        await controller.startImageStream(_onFrame);
        setState(() {});
      }
    } finally {
      _capturing = false;
    }
  }

  Future<void> _retake() async {
    setState(() {
      _capturedPhoto = null;
      _liveness.reset();
    });
    await _camera?.startImageStream(_onFrame);
  }

  Future<void> _submit() async {
    final photo = _capturedPhoto;
    if (photo == null) return;
    final state = AppState.instance;
    setState(() => _submitting = true);
    // Backend session is required for the private upload.
    if (!state.supabase.hasSession) {
      final password = await _askPassword();
      if (password == null || !await state.ensureBackendSession(password)) {
        if (mounted) {
          setState(() => _submitting = false);
          showSnack(
            context,
            'Backend sign-in failed. Check your password and internet.',
            error: true,
          );
        }
        return;
      }
    }
    if (!mounted ||
        !await ensureDocumentFeePaid(
          context,
          TeacherDocumentKind.faceVerification,
        )) {
      if (mounted) setState(() => _submitting = false);
      return;
    }
    final error = await state.submitFaceVerificationPhoto(photo);
    if (!mounted) return;
    setState(() => _submitting = false);
    if (isQueuedDocumentMessage(error)) {
      showSnack(context, error!);
      Navigator.of(context).pop();
    } else if (error != null) {
      showSnack(context, error, error: true);
    } else {
      showSnack(
        context,
        'Face verification approved automatically. / چہرے کی تصدیق خودکار طور پر منظور ہو گئی۔',
      );
      Navigator.of(context).pop();
    }
  }

  Future<String?> _askPassword() async {
    final ctrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(tr('Confirm your password')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(tr('Needed once to upload your verification photo securely.')),
            TextField(
              controller: ctrl,
              obscureText: true,
              decoration: InputDecoration(labelText: tr('Password')),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: Text(tr('Cancel')),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: Text(tr('Continue')),
          ),
        ],
      ),
    );
    final value = ok == true ? ctrl.text : null;
    ctrl.dispose();
    return value;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(tr('Face Verification'))),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Real face verification: follow the steps on screen. '
              'Your photo is checked by the academy team against your ID. '
              '/ اصل چہرے کی تصدیق: اسکرین کے مراحل پر عمل کریں۔',
              style: TextStyle(color: HamnaColors.textMuted),
            ),
            const SizedBox(height: 12),
            Expanded(child: _body()),
          ],
        ),
      ),
    );
  }

  Widget _body() {
    if (_starting) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_permissionDenied) {
      return Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Icon(
            Icons.no_photography_outlined,
            size: 56,
            color: HamnaColors.red,
          ),
          const SizedBox(height: 12),
          const Text(
            'Camera permission is required for face verification. '
            'Please allow camera access and try again.\n'
            'چہرے کی تصدیق کے لیے کیمرے کی اجازت ضروری ہے۔',
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 16),
          GoldButton(
            label: tr('Allow camera / اجازت دیں'),
            icon: Icons.camera_alt_outlined,
            onPressed: _start,
          ),
        ],
      );
    }
    final photo = _capturedPhoto;
    if (photo != null) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Expanded(
            child: ClipRRect(
              borderRadius: BorderRadius.circular(16),
              child: Image.memory(photo, fit: BoxFit.cover),
            ),
          ),
          const SizedBox(height: 12),
          Text(
            tr('All liveness steps passed. Submit this photo for review?'),
            textAlign: TextAlign.center,
            style: TextStyle(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 12),
          if (_submitting) ...[
            const LinearProgressIndicator(),
            const SizedBox(height: 8),
            const Text(
              'Uploading… please keep the app open. On slow internet '
              'this can take a minute. / اپ لوڈ ہو رہا ہے، ایپ بند نہ کریں۔',
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 12),
          ],
          GoldButton(
            label: _submitting ? 'Submitting…' : 'Submit for review',
            icon: Icons.verified_user_outlined,
            onPressed: _submitting ? null : _submit,
          ),
          TextButton(
            onPressed: _submitting ? null : _retake,
            child: Text(tr('Retake / دوبارہ کریں')),
          ),
        ],
      );
    }
    final controller = _camera;
    if (controller == null || !controller.value.isInitialized) {
      return Center(child: Text(tr('Camera unavailable on this device.')));
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Expanded(
          child: ClipRRect(
            borderRadius: BorderRadius.circular(16),
            child: CameraPreview(controller),
          ),
        ),
        const SizedBox(height: 12),
        LinearProgressIndicator(value: _liveness.progress.clamp(0, 1)),
        const SizedBox(height: 10),
        Text(
          _liveness.step.instruction,
          textAlign: TextAlign.center,
          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 4),
        Text(
          _liveness.guidance,
          textAlign: TextAlign.center,
          style: const TextStyle(color: HamnaColors.textMuted),
        ),
      ],
    );
  }
}
