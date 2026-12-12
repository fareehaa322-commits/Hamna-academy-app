// Teacher-document upload resilience: photo compression, transient
// retries and HONEST error messages.
//
// 2026-12-12 lesson: every failure used to be shown as "Upload
// failed. Check your internet and try again." — including a server
// trigger rejecting the database row after the photo had uploaded
// fine ten times. A server/permission error must never be labelled
// an internet problem again.
import 'dart:async';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';

import 'data/repository.dart';
import 'file_picker_service.dart';
import 'teacher_documents.dart';

const String documentFeeRequiredMessage =
    'The first 2 complete document submissions are free. '
    'This complete submission needs one \$5 payment for all documents.';

/// Supabase free-tier storage rejects objects over 50 MB; stop a
/// little earlier with a clear message instead of a long doomed
/// upload on mobile data.
const int kMaxDocumentUploadBytes = 45 * 1024 * 1024;

String? documentTooLargeMessage(int bytes) => bytes > kMaxDocumentUploadBytes
    ? 'This file is too large (${(bytes / 1048576).toStringAsFixed(0)} MB, '
          'maximum 45 MB). Please use a smaller / shorter file. '
          'Nothing was uploaded.'
    : null;

/// Errors worth retrying automatically: dropped connection, timeout,
/// rate limit, server 5xx. Never a 4xx decision (locked, fee,
/// permission, too large) — retrying those cannot help.
bool isTransientUploadError(Object e) {
  if (e is SocketException || e is TimeoutException) return true;
  if (e is SupabaseHttpException) {
    return e.statusCode == 429 || e.statusCode >= 500;
  }
  // HttpClient connection-closed etc. (no HTTP status received).
  if (e is HttpException || e is HandshakeException) return true;
  return false;
}

/// Run [action], retrying transient failures with backoff. The
/// document submissions are idempotent (same storage path, upsert
/// upload, scan RPCs return the existing row), so a retry after a
/// lost response cannot create a duplicate or consume a fee credit
/// twice. Large files are not re-sent automatically.
Future<T> withUploadRetry<T>(
  Future<T> Function() action, {
  int byteLength = 0,
  List<Duration> backoff = const [Duration(seconds: 2), Duration(seconds: 5)],
  Future<void> Function(Duration) sleep = Future.delayed,
}) async {
  final delays = byteLength > 8 * 1024 * 1024 ? const <Duration>[] : backoff;
  var attempt = 0;
  while (true) {
    try {
      return await action();
    } catch (e) {
      if (attempt >= delays.length || !isTransientUploadError(e)) rethrow;
      debugPrint('document upload transient error, retrying: $e');
      await sleep(delays[attempt]);
      attempt++;
    }
  }
}

/// Simple, accurate message for the teacher. Carries only a safe
/// diagnostic code (HTTP status), never a raw server body or stack.
String documentUploadErrorMessage(Object e) {
  final text = '$e';
  debugPrint('document upload failed: $e');
  if (text.contains('DOCUMENT_APPROVED_LOCKED')) {
    return approvedDocumentLockedMessage;
  }
  if (text.contains('DOCUMENT_FEE_REQUIRED')) {
    return documentFeeRequiredMessage;
  }
  if (text.contains('PROFILE_PHOTO_REQUIRED')) {
    return 'Add your own profile photo first, then submit all documents together.';
  }
  if (text.contains('DOCUMENT_ROUND_REQUIRED') ||
      text.contains('ROUND_EMPTY')) {
    return 'Documents are submitted together with the final Submit button. Please update the app and try again.';
  }
  if (e is TimeoutException) {
    return 'The connection was too slow and the upload timed out. '
        'Nothing was submitted — please try again on a better '
        'connection or Wi-Fi.';
  }
  if (e is SocketException || e is HandshakeException) {
    return 'No internet connection reached the server. Nothing was '
        'submitted — check your internet and try again.';
  }
  if (e is SupabaseHttpException) {
    final code = e.statusCode;
    if (code == 413 || text.contains('too large')) {
      return 'This file is too large for the server. Please use a '
          'smaller / shorter file. Nothing was submitted.';
    }
    if (code == 401 || text.contains('JWT expired')) {
      return 'Your login session has expired. Please log out, log in '
          'again, and submit again. Nothing was submitted.';
    }
    if (code == 403) {
      return 'The server refused this submission (permission, code '
          '403). This is not your internet — please contact the '
          'academy with a screenshot.';
    }
    if (code == 429 || code >= 500) {
      return 'The academy server is busy right now (code $code). '
          'Nothing was submitted — please try again in a few minutes.';
    }
    return 'The server rejected this submission (code $code). This '
        'is not your internet — please contact the academy with a '
        'screenshot.';
  }
  if (e is HttpException) {
    return 'The connection dropped during the upload. Nothing was '
        'submitted — please try again.';
  }
  return 'Something went wrong and nothing was submitted. Please '
      'try again, or contact the academy with a screenshot.';
}

const _imagesChannel = MethodChannel('hamna/images');

/// Shrink a camera photo for slow mobile data while keeping review
/// quality (face 1280px, ID scan 1600px so card text stays legible).
/// Native Android JPEG re-encode with EXIF rotation applied; on any
/// platform/failure, or if the result is not smaller, the original
/// bytes are used unchanged.
Future<Uint8List> compressPhotoForUpload(
  Uint8List bytes, {
  int maxDimension = 1280,
  int quality = 80,
  bool centerSquare = false,
}) async {
  if (!centerSquare && bytes.length < 200 * 1024) return bytes;
  try {
    final out = await _imagesChannel.invokeMethod<Uint8List>('compressJpeg', {
      'bytes': bytes,
      'maxDimension': maxDimension,
      'quality': quality,
      'centerSquare': centerSquare,
    });
    if (out != null &&
        out.isNotEmpty &&
        (centerSquare || out.length < bytes.length)) {
      return out;
    }
  } catch (_) {
    // Tests / iOS / decode failure: original photo still uploads.
  }
  return bytes;
}

/// Plain picker messages (2026-12-12): cancelling is not an error,
/// a file the phone could not open is not "too large", and neither
/// is the old red "No file selected (or file too large)."
const String filePickCancelledMessage = 'No file was chosen. Nothing changed.';
const String filePickErrorMessage =
    'That file could not be opened on this phone. Nothing was '
    'added - please choose the file again, or choose another copy '
    'of it.';
const String documentTooLargeUnknownSizeMessage =
    'This file is too large (maximum 45 MB). Please use a smaller / '
    'shorter file. Nothing was uploaded.';

/// Longest side kept when a picked photo is resized on the phone:
/// a profile picture needs no more than the face photo, a document
/// photo keeps extra detail so management can read it.
int documentImageMaxDimension(TeacherDocumentKind kind) =>
    kind == TeacherDocumentKind.profilePicture ? 1280 : 1600;

/// One picked document, ready to stage, or the plain reason it is
/// not. [isError] is false for a cancel, so the screen never shows
/// a red banner because the teacher simply went back.
class PreparedDocumentPick {
  final PickedFile? file;
  final String? message;
  final bool isError;
  const PreparedDocumentPick.ready(this.file) : message = null, isError = false;
  const PreparedDocumentPick.notReady(this.message, {this.isError = true})
    : file = null;
}

typedef DocumentImageCompressor =
    Future<Uint8List> Function(Uint8List bytes, int maxDimension);

Future<Uint8List> _compressDocumentImage(Uint8List bytes, int maxDimension) =>
    compressPhotoForUpload(bytes, maxDimension: maxDimension);

/// Turn a picker result into a document that can be staged.
///
/// Order matters and is unit-tested:
/// 1. cancelled / too large / could-not-open stay distinct;
/// 2. wrong type is refused before anything else (a video is never
///    compressed into a "photo", and nothing uploads or is charged);
/// 3. a photo is resized/re-encoded on the phone BEFORE the size
///    check — natively while picking when the phone can, here as the
///    fallback — so a normal high-resolution gallery photo is not
///    rejected for size;
/// 4. only what is still over the limit after that is too large.
Future<PreparedDocumentPick> preparePickedDocument(
  TeacherDocumentKind kind,
  FilePickResult result, {
  DocumentImageCompressor compressor = _compressDocumentImage,
}) async {
  switch (result.outcome) {
    case FilePickOutcome.cancelled:
      return const PreparedDocumentPick.notReady(
        filePickCancelledMessage,
        isError: false,
      );
    case FilePickOutcome.tooLarge:
      final size = result.sizeBytes;
      return PreparedDocumentPick.notReady(
        (size == null ? null : documentTooLargeMessage(size)) ??
            documentTooLargeUnknownSizeMessage,
      );
    case FilePickOutcome.error:
      return const PreparedDocumentPick.notReady(filePickErrorMessage);
    case FilePickOutcome.picked:
      break;
  }
  var file = result.file;
  if (file == null) {
    return const PreparedDocumentPick.notReady(filePickErrorMessage);
  }
  final wrongType = documentFileTypeError(kind, file.name, file.mimeType);
  if (wrongType != null) return PreparedDocumentPick.notReady(wrongType);
  if (!file.imageCompressed && documentFileIsImage(file.name, file.mimeType)) {
    final compressed = await compressor(
      file.bytes,
      documentImageMaxDimension(kind),
    );
    if (compressed.isNotEmpty && !identical(compressed, file.bytes)) {
      final base = file.name.contains('.')
          ? file.name.substring(0, file.name.lastIndexOf('.'))
          : file.name;
      file = PickedFile(
        name: '${base.isEmpty ? 'photo' : base}.jpg',
        mimeType: 'image/jpeg',
        bytes: compressed,
        imageCompressed: true,
      );
    }
  }
  final tooLarge = documentTooLargeMessage(file.bytes.length);
  if (tooLarge != null) return PreparedDocumentPick.notReady(tooLarge);
  return PreparedDocumentPick.ready(file);
}

/// Open the phone picker for one teacher document and prepare the
/// result. A profile photo picker shows pictures only, so a video
/// cannot be chosen for it again; other documents keep the full
/// picker (a CV saved by another app is not always labelled PDF)
/// and are type-checked in [preparePickedDocument].
Future<PreparedDocumentPick> pickTeacherDocument(
  TeacherDocumentKind kind,
) async {
  final result = await FilePickerService.pickFileDetailed(
    maxBytes: kMaxDocumentUploadBytes,
    compressImages: true,
    imageMaxDimension: documentImageMaxDimension(kind),
    mimeTypes: kind == TeacherDocumentKind.profilePicture
        ? const ['image/*']
        : null,
  );
  return preparePickedDocument(kind, result);
}
