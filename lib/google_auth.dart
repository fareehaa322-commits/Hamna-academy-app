// Google sign-in (Supabase Auth OAuth) pure helpers.
//
// Flow: the app opens the Supabase authorize URL in the browser;
// Supabase redirects back to [kGoogleRedirectUri] with the session in
// the URL fragment (implicit flow). The deep link is parsed here and
// the session adopted by AppState. If the Google provider is not
// enabled in Supabase Auth settings (no Google client ID/secret), the
// app shows "Google sign-in setup required" — never fake success.

/// Deep-link the app registers for the OAuth callback. Must also be in
/// the Supabase Auth redirect allow-list.
const String kGoogleRedirectUri =
    'com.hamna.hamnaquranacademy://login-callback';

const String kGoogleSetupRequiredMessage =
    'Google sign-in setup required: the Google provider is not enabled '
    'yet in the academy backend (Google client ID/secret must be added '
    'in Supabase Auth settings). Please use email + password for now.';

/// Supabase Auth authorize URL for the Google provider.
String googleAuthorizeUrl(String supabaseUrl) {
  final base = supabaseUrl.replaceAll(RegExp(r'/+$'), '');
  return '$base/auth/v1/authorize?provider=google'
      '&redirect_to=${Uri.encodeComponent(kGoogleRedirectUri)}';
}

/// True when the Supabase /auth/v1/settings payload says the Google
/// provider is enabled.
bool googleProviderEnabled(dynamic settings) {
  if (settings is Map) {
    final external = settings['external'];
    if (external is Map) return external['google'] == true;
  }
  return false;
}

class GoogleCallback {
  final String? accessToken;
  final String? refreshToken;
  final String? error;
  const GoogleCallback({this.accessToken, this.refreshToken, this.error});
  bool get isSuccess =>
      error == null && accessToken != null && accessToken!.isNotEmpty;
}

/// Parses the OAuth callback deep link (fragment or query params).
/// Returns null when [uri] is not our login callback.
GoogleCallback? parseGoogleCallback(Uri uri) {
  if (uri.scheme != 'com.hamna.hamnaquranacademy' ||
      uri.host != 'login-callback') {
    return null;
  }
  final params = <String, String>{...uri.queryParameters};
  if (uri.fragment.isNotEmpty) {
    params.addAll(Uri.splitQueryString(uri.fragment));
  }
  final error = params['error_description'] ?? params['error'];
  return GoogleCallback(
    accessToken: params['access_token'],
    refreshToken: params['refresh_token'],
    error: (error == null || error.isEmpty) ? null : error,
  );
}
