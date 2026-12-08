// External links + deep links via the Android platform channel
// (hamna/links): open a URL in the browser (Google OAuth), open the
// dialer for a phone number, and receive OAuth callback deep links.
// No fake success: returns false when the platform cannot open it.
import 'package:flutter/services.dart';

class LinksService {
  static const _channel = MethodChannel('hamna/links');
  static void Function(Uri uri)? _onDeepLink;

  /// Registers the deep-link callback and returns the link the app was
  /// opened with, if any.
  static Future<Uri?> init(void Function(Uri uri) onDeepLink) async {
    _onDeepLink = onDeepLink;
    _channel.setMethodCallHandler((call) async {
      if (call.method == 'onDeepLink' && call.arguments is String) {
        final uri = Uri.tryParse(call.arguments as String);
        if (uri != null) _onDeepLink?.call(uri);
      }
      return null;
    });
    try {
      final initial = await _channel.invokeMethod<String>('initialLink');
      return initial == null ? null : Uri.tryParse(initial);
    } on MissingPluginException {
      return null;
    } on PlatformException {
      return null;
    }
  }

  static Future<bool> openUrl(String url) async {
    try {
      return await _channel.invokeMethod<bool>('openUrl', {'url': url}) ??
          false;
    } on MissingPluginException {
      return false;
    } on PlatformException {
      return false;
    }
  }

  /// Opens the phone dialer with [number] filled in (user taps call).
  static Future<bool> dial(String number) async {
    try {
      return await _channel.invokeMethod<bool>('dial', {'number': number}) ??
          false;
    } on MissingPluginException {
      return false;
    } on PlatformException {
      return false;
    }
  }
}
