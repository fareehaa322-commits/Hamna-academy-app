// Camera scan for identity documents (national ID, passport, driving
// licence, B-Form). The picture is collected from the camera scan
// itself — gallery upload is not offered for identity documents.
import 'package:camera/camera.dart';
import '../localization.dart';
import 'package:flutter/material.dart';

import '../app_state.dart';
import '../permissions_service.dart';
import '../teacher_documents.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/document_fee.dart';

class IdentityScanScreen extends StatefulWidget {
  final TeacherDocumentKind kind;
  const IdentityScanScreen({super.key, required this.kind});

  @override
  State<IdentityScanScreen> createState() => _IdentityScanScreenState();
}

class _IdentityScanScreenState extends State<IdentityScanScreen> {
  CameraController? _camera;
  bool _starting = true;
  bool _busy = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _start();
  }

  @override
  void dispose() {
    _camera?.dispose();
    super.dispose();
  }

  Future<void> _start() async {
    final granted = await PermissionsService.request(['camera']);
    if (granted['camera'] == false) {
      if (mounted) {
        setState(() {
          _starting = false;
          _error = 'Camera permission is required to scan your document.';
        });
      }
      return;
    }
    try {
      final cameras = await availableCameras();
      final back = cameras.firstWhere(
        (c) => c.lensDirection == CameraLensDirection.back,
        orElse: () => cameras.first,
      );
      final controller = CameraController(
        back,
        ResolutionPreset.high,
        enableAudio: false,
      );
      await controller.initialize();
      if (!mounted) {
        await controller.dispose();
        return;
      }
      setState(() {
        _camera = controller;
        _starting = false;
      });
    } catch (_) {
      if (mounted) {
        setState(() {
          _starting = false;
          _error = 'Camera unavailable on this device.';
        });
      }
    }
  }

  Future<void> _scan() async {
    final controller = _camera;
    if (controller == null || _busy) return;
    if (!await ensureDocumentFeePaid(context, widget.kind)) return;
    if (!mounted) return;
    setState(() => _busy = true);
    try {
      final shot = await controller.takePicture();
      final bytes = await shot.readAsBytes();
      final error = await AppState.instance.submitIdentityDocumentScan(
        widget.kind,
        bytes,
      );
      if (!mounted) return;
      if (isQueuedDocumentMessage(error)) {
        showSnack(context, error!);
        Navigator.of(context).pop(true);
      } else if (error != null) {
        showSnack(context, error, error: true);
      } else {
        showSnack(
          context,
          '${widget.kind.label} scanned and approved automatically.',
        );
        Navigator.of(context).pop(true);
      }
    } catch (_) {
      if (mounted) {
        showSnack(context, 'Scan failed. Please try again.', error: true);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final controller = _camera;
    return Scaffold(
      appBar: AppBar(title: Text(tr('Scan — ${widget.kind.label}'))),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text(
              'Hold your document inside the frame in good light. '
              'The picture is collected from this camera scan and '
              'approved automatically within seconds.',
              style: TextStyle(color: HamnaColors.textMuted),
            ),
            const SizedBox(height: 12),
            Expanded(
              child: _starting
                  ? const Center(child: CircularProgressIndicator())
                  : _error != null
                  ? Center(child: Text(_error!))
                  : controller == null || !controller.value.isInitialized
                  ? Center(
                      child: Text(tr('Camera unavailable on this device.')),
                    )
                  : ClipRRect(
                      borderRadius: BorderRadius.circular(16),
                      child: CameraPreview(controller),
                    ),
            ),
            const SizedBox(height: 12),
            GoldButton(
              label: _busy ? 'Scanning…' : 'Scan document',
              icon: Icons.document_scanner_outlined,
              onPressed: _busy || controller == null ? null : _scan,
            ),
          ],
        ),
      ),
    );
  }
}
