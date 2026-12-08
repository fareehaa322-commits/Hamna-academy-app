// Authenticator (TOTP MFA) pure logic — Supabase Auth MFA.
// Enrollment/challenge/verify happen against Supabase Auth
// (/auth/v1/factors…); this file only models factors and decides when
// a login must step up to AAL2. No codes are generated or checked
// locally — verification is always done by the backend.
import 'dart:convert';

class MfaFactor {
  final String id;
  final String type; // 'totp'
  final String status; // 'verified' | 'unverified'
  final String? friendlyName;

  const MfaFactor({
    required this.id,
    required this.type,
    required this.status,
    this.friendlyName,
  });

  bool get isVerifiedTotp => type == 'totp' && status == 'verified';

  factory MfaFactor.fromJson(Map<String, dynamic> j) => MfaFactor(
        id: '${j['id'] ?? ''}',
        type: '${j['factor_type'] ?? j['type'] ?? ''}',
        status: '${j['status'] ?? ''}',
        friendlyName: j['friendly_name'] as String?,
      );

  static List<MfaFactor> listFromUserJson(dynamic userJson) {
    if (userJson is! Map) return const [];
    final factors = userJson['factors'];
    if (factors is! List) return const [];
    return factors
        .whereType<Map<String, dynamic>>()
        .map(MfaFactor.fromJson)
        .toList();
  }
}

/// The verified TOTP factor a login must challenge, if any.
MfaFactor? verifiedTotpFactor(List<MfaFactor> factors) {
  for (final f in factors) {
    if (f.isVerifiedTotp) return f;
  }
  return null;
}

/// A login needs the authenticator step when the account has a verified
/// TOTP factor but the current session is only AAL1.
bool mfaChallengeRequired(List<MfaFactor> factors, String? aal) =>
    verifiedTotpFactor(factors) != null && aal != 'aal2';

/// Authenticator codes are exactly 6 digits.
bool isValidTotpCode(String code) =>
    RegExp(r'^\d{6}$').hasMatch(code.trim());

/// Reads the `aal` claim from a Supabase access token (JWT) without
/// verifying the signature — only used to decide whether to prompt for
/// the authenticator code; the backend enforces AAL for real.
String? aalFromJwt(String? jwt) {
  if (jwt == null) return null;
  final parts = jwt.split('.');
  if (parts.length != 3) return null;
  try {
    var payload = parts[1].replaceAll('-', '+').replaceAll('_', '/');
    while (payload.length % 4 != 0) {
      payload += '=';
    }
    final decoded = jsonDecode(utf8.decode(base64Decode(payload)));
    if (decoded is Map && decoded['aal'] is String) {
      return decoded['aal'] as String;
    }
  } catch (_) {
    return null;
  }
  return null;
}

/// Groups a TOTP secret for manual entry into an authenticator app.
String groupSecret(String secret) {
  final clean = secret.replaceAll(RegExp(r'\s+'), '').toUpperCase();
  final chunks = <String>[];
  for (var i = 0; i < clean.length; i += 4) {
    chunks.add(clean.substring(i, i + 4 > clean.length ? clean.length : i + 4));
  }
  return chunks.join(' ');
}

// Authenticator is TEACHER-ONLY (user correction): students log in
// with email/username + password only, no authenticator enrollment or
// challenge. Teachers keep TOTP with change/reset ability.
bool authenticatorAppliesToRole(String roleName) => roleName == 'teacher';

/// A teacher may change/reset the authenticator only after confirming
/// the current 6-digit code (or password re-auth when no code is
/// available because the session is already AAL2).
bool canChangeAuthenticator({
  required String roleName,
  required bool hasVerifiedFactor,
  required bool currentCodeConfirmed,
}) =>
    authenticatorAppliesToRole(roleName) &&
    hasVerifiedFactor &&
    currentCodeConfirmed;
