// HAMNA International Quran Academy
// Learn Quran. Teach Quran. Grow Together.
// Production app: persistent local repository + Supabase backend
// (configured via --dart-define; see README.md).
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'app_state.dart';
import 'links_service.dart';
import 'localization.dart';
import 'models.dart';
import 'stripe_service.dart';
import 'theme.dart';
import 'widgets/common.dart';
import 'screens/google_complete_profile_screen.dart';
import 'screens/splash_screen.dart';
import 'screens/login_screen.dart';
import 'screens/home_shell.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await AppState.instance.loadPersisted();
  // Play build: digital goods use Google Play Billing, never Stripe.
  if (!kPlayStoreBuild) await StripeService.init();
  runApp(const HamnaApp());
}

class HamnaApp extends StatefulWidget {
  const HamnaApp({super.key});

  @override
  State<HamnaApp> createState() => _HamnaAppState();
}

class _HamnaAppState extends State<HamnaApp> {
  final _navigatorKey = GlobalKey<NavigatorState>();

  @override
  void initState() {
    super.initState();
    // Google sign-in OAuth callback deep links.
    LinksService.init(_handleDeepLink).then((initial) {
      if (initial != null) _handleDeepLink(initial);
    });
  }

  Future<void> _handleDeepLink(Uri uri) async {
    final result = await AppState.instance.handleGoogleCallback(uri);
    final nav = _navigatorKey.currentState;
    if (nav == null) return;
    switch (result) {
      case GoogleAuthResult.success:
        nav.pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const HomeShell()),
          (route) => false,
        );
      case GoogleAuthResult.needsProfileCompletion:
        nav.pushAndRemoveUntil(
          MaterialPageRoute(
            builder: (_) => const GoogleCompleteProfileScreen(),
          ),
          (route) => false,
        );
      case GoogleAuthResult.mfaRequired:
        // Login screen prompts for the teacher authenticator code.
        nav.pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const LoginScreen()),
          (route) => false,
        );
      case GoogleAuthResult.accountBlocked:
        nav.pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const LoginScreen()),
          (route) => false,
        );
        final ctx = nav.context;
        if (ctx.mounted) {
          showSnack(
            ctx,
            'This account cannot sign in to the mobile app. Please contact the academy.',
            error: true,
          );
        }
      default:
        break;
    }
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: Listenable.merge([
        AppState.instance,
        appLanguage,
        appThemeMode,
      ]),
      builder: (context, _) {
        return MaterialApp(
          navigatorKey: _navigatorKey,
          title: 'HAMNA International Quran Academy',
          debugShowCheckedModeBanner: false,
          theme: hamnaTheme(),
          darkTheme: hamnaDarkTheme(),
          themeMode: appThemeMode.value,
          locale: localeForLanguage(appLanguage.value),
          localizationsDelegates: const [
            GlobalMaterialLocalizations.delegate,
            GlobalWidgetsLocalizations.delegate,
            GlobalCupertinoLocalizations.delegate,
          ],
          supportedLocales: const [
            Locale('en'),
            Locale('ar'),
            Locale('zh'),
            Locale('ms'),
          ],
          builder: (context, child) => Directionality(
            textDirection: isRtlLanguage(appLanguage.value)
                ? TextDirection.rtl
                : TextDirection.ltr,
            child: child ?? const SizedBox.shrink(),
          ),
          home: AppState.instance.currentUser == null
              ? const SplashScreen()
              : const HomeShell(),
          routes: {
            '/login': (_) => const LoginScreen(),
            '/home': (_) => const HomeShell(),
          },
        );
      },
    );
  }
}
