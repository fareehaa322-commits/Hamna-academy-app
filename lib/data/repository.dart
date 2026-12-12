// Data layer (production): Supabase-shaped repository + persistent
// local repository.
//
// Backend: Supabase (Postgres + Auth email OTP + Storage + Edge
// Functions for Stripe/Zoom). Project URL and ANON key come from
// --dart-define=SUPABASE_URL / SUPABASE_ANON_KEY only. The service-role
// key must NEVER be in the app.
//
// Until the Supabase project is created and configured, the app runs on
// the persistent local repository (real accounts/records stored on the
// device) and live external services show honest "setup required"
// states. Connecting Supabase does not require rewriting screens:
// AppState talks to this layer.
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';

import '../config.dart';
import '../google_auth.dart';

abstract class AppRepository {
  Future<Map<String, dynamic>?> loadSnapshot();
  Future<void> saveSnapshot(Map<String, dynamic> snapshot);

  /// App-private queue storage for registration document bytes that
  /// cannot upload until email confirmation creates a session.
  Future<String?> savePendingDocument(String id, Uint8List bytes);
  Future<Uint8List?> loadPendingDocument(String localPath);
  Future<void> deletePendingDocument(String localPath);
}

/// Persistent on-device repository (JSON file in the app documents dir).
class LocalRepository implements AppRepository {
  static const _channel = MethodChannel('hamna/storage');
  File? _file;
  String? _documentsDir;

  Future<File?> _resolveFile() async {
    if (_file != null) return _file;
    try {
      final dir = await _channel.invokeMethod<String>('documentsPath');
      if (dir == null) return null;
      _documentsDir = dir;
      _file = File('$dir/hamna_app_state.json');
      return _file;
    } on MissingPluginException {
      return null; // tests / unsupported platform: in-memory only
    } on PlatformException {
      return null;
    }
  }

  @override
  Future<Map<String, dynamic>?> loadSnapshot() async {
    final f = await _resolveFile();
    if (f == null || !await f.exists()) return null;
    try {
      final decoded = jsonDecode(await f.readAsString());
      return decoded is Map<String, dynamic> ? decoded : null;
    } catch (_) {
      return null;
    }
  }

  Future<String?> _resolveDocumentsDir() async {
    if (_documentsDir != null) return _documentsDir;
    await _resolveFile();
    return _documentsDir;
  }

  @override
  Future<String?> savePendingDocument(String id, Uint8List bytes) async {
    final dir = await _resolveDocumentsDir();
    if (dir == null) return null;
    final safeId = id.replaceAll(RegExp(r'[^A-Za-z0-9_-]'), '_');
    final queueDir = Directory('$dir/pending_teacher_documents');
    await queueDir.create(recursive: true);
    final file = File('${queueDir.path}/$safeId.bin');
    await file.writeAsBytes(bytes, flush: true);
    return file.path;
  }

  @override
  Future<Uint8List?> loadPendingDocument(String localPath) async {
    if (localPath.isEmpty) return null;
    final file = File(localPath);
    if (!await file.exists()) return null;
    final bytes = await file.readAsBytes();
    return bytes.isEmpty ? null : bytes;
  }

  @override
  Future<void> deletePendingDocument(String localPath) async {
    if (localPath.isEmpty) return;
    try {
      final file = File(localPath);
      if (await file.exists()) await file.delete();
    } catch (_) {}
  }

  @override
  Future<void> saveSnapshot(Map<String, dynamic> snapshot) async {
    final f = await _resolveFile();
    if (f == null) return;
    try {
      await f.writeAsString(jsonEncode(snapshot), flush: true);
    } catch (_) {
      // Persistence failure must not crash the UI; next change retries.
    }
  }
}

/// An HTTP response with status >= 400 from Supabase. Carries the
/// status so callers can tell a server decision (401/403/413/5xx)
/// apart from a real network failure instead of blaming the internet.
class SupabaseHttpException extends HttpException {
  SupabaseHttpException(this.statusCode, String message) : super(message);
  final int statusCode;
}

/// JSON request body as UTF-8 bytes. NEVER use HttpClientRequest
/// .write(String) here: its default encoding is Latin-1, so any
/// character outside Latin-1 (the em dash in "Document resubmission
/// fee \u2014 Profile photo", Urdu/Arabic/Chinese names and chat text)
/// throws "Contains invalid characters" on the phone before the
/// request is even sent (2026-12-12 document-fee failure).
Uint8List encodeJsonRequestBody(Object? body) => utf8.encode(jsonEncode(body));

/// Upload timeout scaled to size: a 400 KB face photo on slow 4G
/// gets a full minute, a large intro video proportionally more
/// (about 25 KB/s worst case), capped at 15 minutes.
Duration uploadTimeoutFor(int byteLength) {
  final seconds = 60 + byteLength ~/ (25 * 1024);
  return Duration(seconds: seconds > 900 ? 900 : seconds);
}

/// Supabase client (REST/Auth/Storage/Edge Functions) using only the
/// anon key + the signed-in user's JWT. RLS policies on the backend
/// enforce per-user access; this client never bypasses them.
class SupabaseRepository {
  SupabaseRepository({String? url, String? anonKey})
    : url = url ?? AppConfig.supabaseUrl,
      anonKey = anonKey ?? AppConfig.supabaseAnonKey;

  final String url;
  final String anonKey;
  String? userJwt;
  String? refreshToken;
  String? authUserId; // Supabase Auth user id of the signed-in session

  /// ONE keep-alive client for every call. This used to create and
  /// close a fresh HttpClient per request, so each call paid a new
  /// DNS + TCP + TLS handshake to Supabase — on a phone in Pakistan
  /// that is roughly 0.3-1s per call, and signup / first login make
  /// many calls back to back. Reusing the connection removes that
  /// from every call after the first. Never closed: it lives as long
  /// as the app, idle sockets are dropped by [HttpClient.idleTimeout].
  final HttpClient _http = HttpClient()
    ..connectionTimeout = const Duration(seconds: 20)
    ..idleTimeout = const Duration(seconds: 90);

  bool get isConfigured => url.isNotEmpty && anonKey.isNotEmpty;

  Map<String, String> get _headers => {
    'apikey': anonKey,
    'Authorization': 'Bearer ${userJwt ?? anonKey}',
    'Content-Type': 'application/json; charset=utf-8',
  };

  /// One automatic session refresh on 401: access tokens expire
  /// after about an hour, and the app only refreshed at startup, so
  /// a teacher submitting later got a bogus failure. Auth calls
  /// themselves are never retried this way.
  Future<T> _withSessionRefresh<T>(
    Future<T> Function() action, {
    bool isAuthCall = false,
  }) async {
    try {
      return await action();
    } on SupabaseHttpException catch (e) {
      if (e.statusCode != 401 ||
          isAuthCall ||
          refreshToken == null ||
          refreshToken!.isEmpty) {
        rethrow;
      }
      await _refreshOnce();
      return action();
    }
  }

  Future<void>? _refreshInFlight;

  /// Concurrent calls (signup now runs independent writes together)
  /// can all hit 401 at once; refresh tokens rotate, so parallel
  /// refreshes could invalidate each other. They share one refresh.
  Future<void> _refreshOnce() => _refreshInFlight ??= refreshSession()
      .then((_) {})
      .whenComplete(() => _refreshInFlight = null);

  Future<dynamic> _request(
    String method,
    String path, {
    Object? body,
    Map<String, String>? extraHeaders,
  }) => _withSessionRefresh(
    () => _requestOnce(method, path, body: body, extraHeaders: extraHeaders),
    isAuthCall: path.startsWith('/auth/v1/'),
  );

  Future<dynamic> _requestOnce(
    String method,
    String path, {
    Object? body,
    Map<String, String>? extraHeaders,
  }) async {
    if (!isConfigured) {
      throw StateError('Supabase is not configured (setup required).');
    }
    final req = await _http
        .openUrl(method, Uri.parse('$url$path'))
        .timeout(const Duration(seconds: 20));
    _headers.forEach(req.headers.set);
    extraHeaders?.forEach(req.headers.set);
    if (body != null) {
      final bytes = encodeJsonRequestBody(body);
      req.contentLength = bytes.length;
      req.add(bytes);
    }
    final res = await req.close().timeout(const Duration(seconds: 20));
    // The body had no timeout at all: a stalled response hung the
    // screen forever instead of failing with a retryable error.
    final text = await res
        .transform(utf8.decoder)
        .join()
        .timeout(const Duration(seconds: 20));
    if (res.statusCode >= 400) {
      throw SupabaseHttpException(
        res.statusCode,
        'Supabase $method $path -> ${res.statusCode}: $text',
      );
    }
    final decoded = text.isEmpty ? null : jsonDecode(text);
    // Only Auth responses may set the session identity; a REST row
    // also has an `id` and must never overwrite authUserId.
    if (path.startsWith('/auth/v1/')) _captureSession(decoded);
    return decoded;
  }

  /// Records the access token / auth user id from an Auth response
  /// (sign-in, OTP verify, MFA verify) so later calls run as the user.
  void _captureSession(dynamic decoded) {
    if (decoded is Map) {
      final token = decoded['access_token'];
      if (token is String && token.isNotEmpty) userJwt = token;
      final refresh = decoded['refresh_token'];
      if (refresh is String && refresh.isNotEmpty) refreshToken = refresh;
      final user = decoded['user'];
      if (user is Map && user['id'] is String) {
        authUserId = user['id'] as String;
      } else if (decoded['id'] is String && decoded['aud'] != null) {
        // signUp with email confirmation pending / GET /auth/v1/user
        // return the bare user object (no session yet).
        authUserId = decoded['id'] as String;
      }
    }
  }

  bool get hasSession => userJwt != null && userJwt!.isNotEmpty;

  void clearSession() {
    userJwt = null;
    refreshToken = null;
    authUserId = null;
  }

  /// Adopts a session delivered by an OAuth deep-link callback
  /// (Google sign-in). The caller must verify it via [authUser].
  void adoptOAuthSession(String accessToken, String? refresh) {
    userJwt = accessToken;
    refreshToken = refresh;
    authUserId = null;
  }

  /// Public Auth settings (which providers are enabled). Used to fail
  /// honestly when Google sign-in is not configured yet.
  Future<dynamic> authSettings() => _request('GET', '/auth/v1/settings');

  // --- Auth: email OTP (Supabase Auth) ---
  Future<void> sendEmailOtp(String email) => _request(
    'POST',
    // redirect_to: without it Supabase falls back to the Auth Site URL
    // (academy homepage) after the email link is tapped.
    '/auth/v1/otp?redirect_to=${Uri.encodeComponent(kGoogleRedirectUri)}',
    body: {'email': email, 'create_user': true},
  );

  Future<dynamic> verifyEmailOtp(String email, String token) => _request(
    'POST',
    '/auth/v1/verify',
    body: {'type': 'email', 'email': email, 'token': token},
  );

  /// Creates a Supabase Auth account. [metadata] becomes
  /// raw_user_meta_data; the handle_new_user trigger reads
  /// {role, full_name} and creates profiles + teacher/student_profiles.
  /// With email confirmation on, the response is the bare user object
  /// with NO session — callers must not claim a signed-in sync then.
  Future<dynamic> signUp(
    String email,
    String password, {
    Map<String, Object?> metadata = const {},
  }) => _request(
    'POST',
    // redirect_to: confirmation link must return to the app deep link,
    // not the Auth Site URL (academy homepage).
    '/auth/v1/signup?redirect_to=${Uri.encodeComponent(kGoogleRedirectUri)}',
    body: {
      'email': email,
      'password': password,
      if (metadata.isNotEmpty) 'data': metadata,
    },
  );

  Future<dynamic> signIn(String email, String password) => _request(
    'POST',
    '/auth/v1/token?grant_type=password',
    body: {'email': email, 'password': password},
  );

  /// Refresh a persisted session after an app restart. Throws when the
  /// refresh token is expired/revoked; caller clears it and asks the
  /// user to log in again (queued documents stay queued).
  Future<dynamic> refreshSession() {
    final token = refreshToken;
    if (token == null || token.isEmpty) {
      throw StateError('No refresh token saved.');
    }
    return _request(
      'POST',
      '/auth/v1/token?grant_type=refresh_token',
      body: {'refresh_token': token},
    );
  }

  /// Current Auth user, including enrolled MFA factors.
  Future<dynamic> authUser() => _request('GET', '/auth/v1/user');

  /// Sets a new password for the signed-in Auth user (after OTP verify).
  Future<dynamic> updateAuthPassword(String password) =>
      _request('PUT', '/auth/v1/user', body: {'password': password});

  // --- Auth MFA: authenticator app (TOTP) ---
  /// Starts TOTP enrollment. Response: {id, type, totp:{qr_code,
  /// secret, uri}} — show the QR/secret in an authenticator app, then
  /// challenge + verify to activate the factor.
  Future<dynamic> mfaEnrollTotp(String friendlyName) => _request(
    'POST',
    '/auth/v1/factors',
    body: {'factor_type': 'totp', 'friendly_name': friendlyName},
  );

  Future<dynamic> mfaChallenge(String factorId) =>
      _request('POST', '/auth/v1/factors/$factorId/challenge', body: {});

  /// Verifies a 6-digit authenticator code; on success the session is
  /// upgraded to AAL2 and the new tokens are captured.
  Future<dynamic> mfaVerify(String factorId, String challengeId, String code) =>
      _request(
        'POST',
        '/auth/v1/factors/$factorId/verify',
        body: {'challenge_id': challengeId, 'code': code},
      );

  Future<dynamic> mfaUnenroll(String factorId) =>
      _request('DELETE', '/auth/v1/factors/$factorId');

  // --- Storage (private buckets; path convention {user_id}/{file}) ---
  Future<void> uploadObject(
    String bucket,
    String path,
    Uint8List bytes,
    String contentType,
  ) => _withSessionRefresh(
    () => _uploadObjectOnce(bucket, path, bytes, contentType),
  );

  Future<void> _uploadObjectOnce(
    String bucket,
    String path,
    Uint8List bytes,
    String contentType,
  ) async {
    if (!isConfigured) {
      throw StateError('Supabase is not configured (setup required).');
    }
    final req = await _http
        .openUrl('POST', Uri.parse('$url/storage/v1/object/$bucket/$path'))
        .timeout(const Duration(seconds: 30));
    req.headers.set('apikey', anonKey);
    req.headers.set('Authorization', 'Bearer ${userJwt ?? anonKey}');
    req.headers.set('Content-Type', contentType);
    req.headers.set('x-upsert', 'true');
    req.add(bytes);
    final res = await req.close().timeout(uploadTimeoutFor(bytes.length));
    final text = await res
        .transform(utf8.decoder)
        .join()
        .timeout(const Duration(seconds: 30));
    if (res.statusCode >= 400) {
      throw SupabaseHttpException(
        res.statusCode,
        'Supabase storage upload -> ${res.statusCode}: $text',
      );
    }
  }

  Future<Uint8List> downloadObject(String bucket, String path) async {
    if (!isConfigured) {
      throw StateError('Supabase is not configured (setup required).');
    }
    final req = await _http.openUrl(
      'GET',
      Uri.parse('$url/storage/v1/object/$bucket/$path'),
    );
    req.headers.set('apikey', anonKey);
    req.headers.set('Authorization', 'Bearer ${userJwt ?? anonKey}');
    final res = await req.close();
    final bytes = await res.fold<List<int>>(
      <int>[],
      (all, chunk) => all..addAll(chunk),
    );
    if (res.statusCode >= 400) {
      throw SupabaseHttpException(
        res.statusCode,
        'Supabase storage download -> ${res.statusCode}: ${utf8.decode(bytes, allowMalformed: true)}',
      );
    }
    return Uint8List.fromList(bytes);
  }

  // --- PostgREST tables (RLS-protected) ---
  Future<dynamic> select(String table, {String query = 'select=*'}) =>
      _request('GET', '/rest/v1/$table?$query');

  Future<dynamic> insert(String table, Map<String, Object?> row) =>
      _request('POST', '/rest/v1/$table', body: row);

  /// Insert and return the created row(s) (for backend id / ticket no).
  Future<dynamic> insertReturning(String table, Map<String, Object?> row) =>
      _request(
        'POST',
        '/rest/v1/$table',
        body: row,
        extraHeaders: const {'Prefer': 'return=representation'},
      );

  /// Insert-or-update on [onConflict] columns, returning the row(s).
  Future<dynamic> upsert(
    String table,
    Map<String, Object?> row, {
    required String onConflict,
  }) => _request(
    'POST',
    '/rest/v1/$table?on_conflict=$onConflict',
    body: row,
    extraHeaders: const {
      'Prefer': 'resolution=merge-duplicates,return=representation',
    },
  );

  Future<dynamic> update(
    String table,
    String filter,
    Map<String, Object?> row,
  ) => _request('PATCH', '/rest/v1/$table?$filter', body: row);

  Future<dynamic> updateReturning(
    String table,
    String filter,
    Map<String, Object?> row,
  ) => _request(
    'PATCH',
    '/rest/v1/$table?$filter',
    body: row,
    extraHeaders: const {'Prefer': 'return=representation'},
  );

  Future<dynamic> delete(String table, String filter) =>
      _request('DELETE', '/rest/v1/$table?$filter');

  /// Postgres RPC (SECURITY DEFINER functions with their own checks).
  Future<dynamic> rpc(String function, Map<String, Object?> args) =>
      _request('POST', '/rest/v1/rpc/$function', body: args);

  // --- Edge Functions (Stripe / Zoom secrets live server-side) ---
  Future<dynamic> callFunction(String name, Map<String, Object?> body) =>
      _request('POST', '/functions/v1/$name', body: body);
}
