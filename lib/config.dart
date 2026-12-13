// Production configuration (compile-time environment).
// Defaults point at the live HAMNA Supabase project (anon/publishable key,
// RLS-protected client key). Override at build time if needed:
//   flutter build apk --dart-define=SUPABASE_URL=https://<project>.supabase.co
//   --dart-define=SUPABASE_ANON_KEY=<anon key>  (never the service-role key)
//   --dart-define=STRIPE_PUBLISHABLE_KEY=pk_live_...
//   --dart-define=ZOOM_SDK_KEY=...
// Secret keys NEVER belong in the app; they live on the backend.
class AppConfig {
  /// Shown in the menu so a phone screenshot proves WHICH build is
  /// installed (2026-12-13: every build was 1.0.0+1 and test
  /// signing changes each run, so an old app could stay installed
  /// with no way to tell). Keep in sync with pubspec version.
  static const String appVersionLabel = '1.0.1 (2)';
  static const String supabaseUrl = String.fromEnvironment('SUPABASE_URL',
      defaultValue: 'https://ibwmivrnruzjcarxyhop.supabase.co');
  static const String supabaseAnonKey = String.fromEnvironment(
      'SUPABASE_ANON_KEY',
      defaultValue: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlid21pdnJucnV6amNhcnh5aG9wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3MTkzODksImV4cCI6MjExMjI5NTM4OX0.6umM53LsAD_NRKL3fucBosTcWofmc0_BtGpRMWdWbGE');
  // Optional override for Edge Functions base (defaults to <url>/functions/v1).
  static const String apiBaseUrl = String.fromEnvironment('API_BASE_URL');
  static const String stripePublishableKey = String.fromEnvironment(
      'STRIPE_PUBLISHABLE_KEY',
      defaultValue:
          'pk_live_51UPhubHthQ72qUCNPTQrc1ow9f9HILPrbrcbAAMi5Xvt2L7uimomv0uLwy2dw27MPNAK6pUAl82KzNhlLzNLxITy003GAPKRLL');
  static const String zoomSdkKey = String.fromEnvironment('ZOOM_SDK_KEY');
  static const String playBillingProductPrefix =
      String.fromEnvironment('PLAY_BILLING_PREFIX', defaultValue: 'hamna_');

  static bool get hasBackend => supabaseUrl.isNotEmpty && supabaseAnonKey.isNotEmpty;
  static bool get hasStripe => stripePublishableKey.isNotEmpty;
  static bool get hasZoom => zoomSdkKey.isNotEmpty;

  /// Google sign-in needs the Google provider enabled in Supabase Auth
  /// settings (Google client ID/secret). The app also checks the live
  /// /auth/v1/settings on tap and fails honestly until then.
  static const bool googleSignInConfigured =
      bool.fromEnvironment('GOOGLE_SIGN_IN_ENABLED');
}

/// External service connection state. The app never fakes success for a
/// service that is not connected; it surfaces "setup required" instead.
enum ServiceStatus { connected, setupRequired }

class ServiceGateways {
  static ServiceStatus get backend =>
      AppConfig.hasBackend ? ServiceStatus.connected : ServiceStatus.setupRequired;
  static ServiceStatus get stripePayments =>
      !const bool.fromEnvironment('PLAY_BUILD') &&
              AppConfig.hasStripe &&
              AppConfig.hasBackend
          ? ServiceStatus.connected
          : ServiceStatus.setupRequired;
  // Zoom credentials live server-side (Supabase secrets); the app asks
  // the backend (zoom-create-meeting status) whether Zoom is configured.
  static ServiceStatus get zoomClasses =>
      AppConfig.hasBackend
          ? ServiceStatus.connected
          : ServiceStatus.setupRequired;
  static ServiceStatus get emailOtp => backend;
  static ServiceStatus get googleSignIn =>
      AppConfig.googleSignInConfigured && AppConfig.hasBackend
          ? ServiceStatus.connected
          : ServiceStatus.setupRequired;
  static ServiceStatus get liveSupportAgents => backend;
  static ServiceStatus get bankPayouts => backend;

  static const String setupRequiredMessage =
      'Setup required: this service is not connected yet. '
      'It will work once the academy backend/credentials are configured.';
}
