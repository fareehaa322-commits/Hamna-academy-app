// Support chatbot + live-agent escalation, UK-number-only support,
// Google sign-in state, teacher-only authenticator (change/reset),
// teacher duty hours, policy pages and Contact Us.
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/app_state.dart';
import 'package:hamna_quran_academy/config.dart';
import 'package:hamna_quran_academy/data/backend_sync.dart';
import 'package:hamna_quran_academy/google_auth.dart';
import 'package:hamna_quran_academy/mfa.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/policies.dart';
import 'package:hamna_quran_academy/screens/contact_us_screen.dart';
import 'package:hamna_quran_academy/screens/home_shell.dart';
import 'package:hamna_quran_academy/screens/login_screen.dart';
import 'package:hamna_quran_academy/screens/policies_screen.dart';
import 'package:hamna_quran_academy/screens/security_settings_screen.dart';
import 'package:hamna_quran_academy/screens/support_chatbot_screen.dart';
import 'package:hamna_quran_academy/support_chatbot.dart';

import 'fixture.dart';

void main() {
  late AppState state;
  setUp(() {
    state = buildFixture();
    state.disablePersistenceForTest();
  });

  group('Support chatbot answers', () {
    test('courses, fees, trial, timings, payment, documents', () {
      expect(chatbotAnswer('Which courses?').topic, ChatbotTopic.courses);
      expect(
        chatbotAnswer('Which courses?').text,
        contains('Noorani Qaida'),
      );
      final fees = chatbotAnswer('What are the fees?');
      expect(fees.topic, ChatbotTopic.fees);
      expect(fees.text, contains('agreed with your teacher'));
      expect(fees.text, isNot(contains('\$')));
      expect(chatbotAnswer('free trial?').topic, ChatbotTopic.freeTrial);
      expect(chatbotAnswer('class timings?').topic, ChatbotTopic.timings);
      expect(chatbotAnswer('how do I pay by card?').topic,
          ChatbotTopic.payment);
      expect(chatbotAnswer('teacher ID card documents?').topic,
          ChatbotTopic.supportGuide); // KB solves it in chat
    });

    test('Urdu answers', () {
      final fees = chatbotAnswer('فیس کتنی ہے؟');
      expect(fees.topic, ChatbotTopic.fees);
      expect(fees.text, contains('فیس'));
      expect(fees.text, isNot(contains('\$')));
      expect(chatbotAnswer('کورسز کون سے ہیں؟').topic, ChatbotTopic.courses);
    });

    test('unknown offers live agent; greeting talks first', () {
      final unknown = chatbotAnswer('xyzzy plugh');
      expect(unknown.topic, ChatbotTopic.unknown);
      expect(unknown.offerLiveAgent, isTrue);
      expect(chatbotGreeting(), contains('support chatbot'));
    });

    test('authenticator answer is teacher-only', () {
      expect(
        chatbotAnswer('authenticator code?', role: Role.student).text,
        contains('do not need an authenticator'),
      );
      expect(
        chatbotAnswer('authenticator code?', role: Role.teacher).text,
        contains('teachers only'),
      );
    });
  });

  group('UK-number-only support', () {
    test('only the UK number is in support answers', () {
      for (final q in ['call number?', 'xyzzy', 'live agent']) {
        final text = chatbotAnswer(q).text;
        expect(text, isNot(contains('+92')));
        expect(text, isNot(contains('+1 409')));
      }
      expect(kSupportCallNumberDisplay, '+44 7453 421819');
      expect(chatbotAnswer('call number?').text,
          contains('+44 7453 421819'));
    });

    testWidgets('chatbot screen: greeting first, live agent, UK call',
        (tester) async {
      state.login('student1@test.dev', 'student123');
      await tester.pumpWidget(
        // Monday in Pakistan: human live chat is closed Sat/Sun, so
        // this escalation test must not depend on the run date.
        MaterialApp(
          home: SupportChatbotScreen(now: DateTime.utc(2026, 12, 14, 10)),
        ),
      );
      expect(find.textContaining('support chatbot'), findsWidgets);
      expect(find.text('Talk to live agent'), findsOneWidget);
      expect(find.textContaining('+44 7453 421819'), findsWidgets);
      expect(find.textContaining('+92'), findsNothing);
      // Escalation creates a waiting live-support session.
      await tester.tap(find.text('Talk to live agent'));
      await tester.pumpAndSettle();
      final sessions = state.supportSessionsFor('s1');
      expect(sessions, isNotEmpty);
      expect(sessions.first.status, SupportSessionStatus.waiting);
    });

    testWidgets('chat in bottom bar, support inside menu (2026-12-09)',
        (tester) async {
      state.login('teacher1@test.dev', 'teacher123');
      await tester.pumpWidget(const MaterialApp(home: HomeShell()));
      await tester.pump();
      // Chat is a bottom-navigation tab; no floating Support button.
      expect(find.text('Chat'), findsOneWidget);
      expect(find.text('Support chat'), findsNothing);
      expect(find.text('Classes'), findsWidgets);
    });
  });

  group('Google sign-in', () {
    test('authorize URL + callback parsing', () {
      final url = googleAuthorizeUrl('https://example.supabase.co/');
      expect(url, contains('/auth/v1/authorize?provider=google'));
      expect(url, contains(Uri.encodeComponent(kGoogleRedirectUri)));
      final ok = parseGoogleCallback(
        Uri.parse(
          '$kGoogleRedirectUri#access_token=abc&refresh_token=def',
        ),
      );
      expect(ok?.isSuccess, isTrue);
      expect(ok?.accessToken, 'abc');
      final err = parseGoogleCallback(
        Uri.parse('$kGoogleRedirectUri?error=access_denied'),
      );
      expect(err?.isSuccess, isFalse);
      expect(parseGoogleCallback(Uri.parse('https://example.com')), isNull);
    });

    test('provider disabled state is honest setup-required', () {
      expect(
        googleProviderEnabled({
          'external': {'google': false, 'email': true},
        }),
        isFalse,
      );
      expect(
        googleProviderEnabled({
          'external': {'google': true},
        }),
        isTrue,
      );
      expect(ServiceGateways.googleSignIn, ServiceStatus.setupRequired);
      expect(kGoogleSetupRequiredMessage, contains('setup required'));
    });

    testWidgets('Continue with Google on login', (tester) async {
      await tester.pumpWidget(const MaterialApp(home: LoginScreen()));
      expect(find.text('Continue with Google'), findsOneWidget);
      expect(find.textContaining('Policies'), findsWidgets);
    });
  });

  group('Authenticator teacher-only + change', () {
    test('role gate and change decision', () {
      expect(authenticatorAppliesToRole('teacher'), isTrue);
      expect(authenticatorAppliesToRole('student'), isFalse);
      expect(
        canChangeAuthenticator(
          roleName: 'teacher',
          hasVerifiedFactor: true,
          currentCodeConfirmed: true,
        ),
        isTrue,
      );
      expect(
        canChangeAuthenticator(
          roleName: 'teacher',
          hasVerifiedFactor: true,
          currentCodeConfirmed: false,
        ),
        isFalse,
      );
      expect(
        canChangeAuthenticator(
          roleName: 'student',
          hasVerifiedFactor: true,
          currentCodeConfirmed: true,
        ),
        isFalse,
      );
    });

    test('student login never blocked by authenticator flag', () {
      final student = state.userById('s1');
      student.mfaEnrolled = true;
      expect(state.login('student1@test.dev', 'student123'), isTrue);
      state.logout();
      final teacher = state.userById('t1');
      teacher.mfaEnrolled = true;
      expect(state.login('teacher1@test.dev', 'teacher123'), isFalse);
    });

    testWidgets('security screen hides enrollment for students',
        (tester) async {
      state.login('student1@test.dev', 'student123');
      await tester.pumpWidget(
        const MaterialApp(home: SecuritySettingsScreen()),
      );
      expect(find.textContaining('No authenticator needed'), findsOneWidget);
      expect(find.textContaining('Set up authenticator'), findsNothing);
    });
  });

  group('Teacher duty hours', () {
    test('set duty updates profile timings + backend row mapping', () {
      final ok = state.setTeacherDuty('t1', const [
        TeacherDutySlot(weekday: 1, startMinutes: 960, endMinutes: 1080),
        TeacherDutySlot(weekday: 3, startMinutes: 600, endMinutes: 720),
        TeacherDutySlot(weekday: 9, startMinutes: 0, endMinutes: 60),
      ]);
      expect(ok, isTrue);
      final t = state.teacherByUserId('t1');
      expect(t.dutySlots.length, 2);
      expect(t.timings.first, contains('Monday'));
      expect(t.timings.first, contains('4:00 PM'));
      final row = dutySlotRow('bid', t.dutySlots.first);
      expect(row['weekday'], 1);
      expect(row['start_time'], '16:00:00');
      expect(row['end_time'], '18:00:00');
      final back = dutySlotFromRow({
        'weekday': 5,
        'start_time': '09:30:00',
        'end_time': '11:00:00',
        'timezone': 'Asia/Karachi',
        'is_active': true,
      });
      expect(back?.dayLabel, 'Friday');
      expect(back?.label, contains('9:30 AM'));
    });
  });

  group('Policies + Contact Us', () {
    test('all policy pages present with academy content', () {
      expect(
        kPolicyDocuments.map((d) => d.title),
        containsAll([
          'Privacy Policy',
          'Refund / Return Policy',
          'Terms & Conditions',
          'Account & Data Deletion',
        ]),
      );
      final all = kPolicyDocuments.map((d) => d.text).join('\n');
      expect(all, contains('Hamna International Quran Academy LLC'));
      expect(all, contains('Montana, USA'));
      expect(all, contains('+44 7453 421819'));
      expect(all, contains('HamnaInternationalQuranAcademy@gmail.com'));
      expect(all, contains('agreed with the teacher'));
      expect(all, isNot(contains('\$30')));
      expect(all, isNot(contains('\$50')));
      expect(all, contains('Stripe'));
      expect(all, contains('aged 4'));
      expect(all, contains('parent or guardian'));
    });

    test('contact emails by purpose, no CEO email', () {
      expect(
        kContactEmails.map((e) => e.email),
        [
          'support@hamnainternationalquranacademy.com',
          'info@hamnainternationalquranacademy.com',
        ],
      );
      expect(
        kContactEmails.any((e) => e.email.startsWith('ceo@')),
        isFalse,
      );
    });

    testWidgets('policies + contact screens render', (tester) async {
      await tester.pumpWidget(const MaterialApp(home: PoliciesScreen()));
      expect(find.text('Privacy Policy'), findsOneWidget);
      expect(find.text('Refund / Return Policy'), findsOneWidget);
      expect(find.text('Terms & Conditions'), findsOneWidget);
      expect(find.text('Account & Data Deletion'), findsOneWidget);
      expect(find.text('Contact Us'), findsOneWidget);
      expect(find.text('Taxes'), findsNothing);
      await tester.pumpWidget(const MaterialApp(home: ContactUsScreen()));
      expect(find.textContaining('+44 7453 421819'), findsWidgets);
      expect(
        find.text('support@hamnainternationalquranacademy.com'),
        findsOneWidget,
      );
      expect(find.textContaining('+92 316 6306682'), findsWidgets);
      expect(find.textContaining('+1 409 995 1037'), findsWidgets);
    });
  });
}
