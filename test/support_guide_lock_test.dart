import 'package:flutter_test/flutter_test.dart';
import 'package:hamna_quran_academy/call_alerts_service.dart';
import 'package:hamna_quran_academy/models.dart';
import 'package:hamna_quran_academy/support_chatbot.dart';
import 'package:hamna_quran_academy/support_guide.dart';
import 'package:hamna_quran_academy/teacher_documents.dart';

void main() {
  test('approved document locked, no \$5 bypass; others keep 2 free', () {
    expect(documentApprovedLocked(VerificationStatus.verified), isTrue);
    for (final s in VerificationStatus.values.where(
      (s) => s != VerificationStatus.verified,
    )) {
      expect(documentApprovedLocked(s), isFalse, reason: '$s');
    }
    // Approved never asks for the fee, even after many submissions.
    expect(
      documentFeeRequired(
        priorSubmissions: 5,
        hasPaidCredit: false,
        approved: true,
      ),
      isFalse,
    );
    expect(
      documentFeeRequired(priorSubmissions: 1, hasPaidCredit: false),
      isFalse,
    );
    expect(
      documentFeeRequired(priorSubmissions: 2, hasPaidCredit: false),
      isTrue,
    );
  });

  test('missed call notification: stable id, caller, no number', () {
    final call = {
      'call_id': 'abc-123',
      'caller_name': 'Amina',
      'call_type': 'video',
      'created_at': '2026-12-11T15:00:00Z',
    };
    final a = missedCallNotification(call);
    expect(a.id, missedCallNotification(call).id);
    expect(a.body, contains('Amina'));
    expect(a.body, isNot(contains('+')));
  });

  test('every support topic answered in all 5 languages', () {
    for (final topic in SupportTopic.values) {
      for (final language in SupportLanguage.values) {
        final answer = supportGuideAnswer(topic, language);
        expect(answer.length, greaterThan(80), reason: '$topic $language');
        expect(supportTopicTitle(topic, language), isNotEmpty);
        // No private phone numbers in guidance.
        expect(answer, isNot(contains('+92')));
        expect(answer, isNot(contains('+44')));
      }
    }
    expect(SupportLanguage.values, hasLength(5));
    expect(supportLanguageForApp('Arabic'), SupportLanguage.arabic);
    expect(supportLanguageForApp('Chinese'), SupportLanguage.chinese);
    expect(supportLanguageForApp('Malay'), SupportLanguage.malay);
  });

  test('intent matching across languages, Zoom goes to in-app call', () {
    expect(matchSupportTopic('call not connecting'), SupportTopic.callProblem);
    expect(matchSupportTopic('Zoom not connecting'), SupportTopic.callProblem);
    expect(matchSupportTopic('میری دستاویز منظور ہے'), SupportTopic.documents);
    expect(matchSupportTopic('通话连不上'), SupportTopic.callProblem);
    expect(
      matchSupportTopic('panggilan tidak bersambung'),
      SupportTopic.callProblem,
    );
    expect(matchSupportTopic('المكالمة لا تتصل'), SupportTopic.callProblem);
    expect(matchSupportTopic('payment failed'), SupportTopic.paymentFailed);
    expect(matchSupportTopic('camera permission'), SupportTopic.cameraMic);
    final zoom = chatbotAnswer('Zoom call not connecting');
    expect(zoom.topic, ChatbotTopic.supportGuide);
    expect(zoom.text, contains('no Zoom link is needed'));
  });

  test('language detection: Urdu, Arabic, Chinese, Malay, selected', () {
    expect(
      detectSupportLanguage('میری کال نہیں لگ رہی', SupportLanguage.english),
      SupportLanguage.urdu,
    );
    expect(
      detectSupportLanguage('المكالمة لا تتصل', SupportLanguage.english),
      SupportLanguage.arabic,
    );
    expect(
      detectSupportLanguage('通话连不上', SupportLanguage.english),
      SupportLanguage.chinese,
    );
    expect(
      detectSupportLanguage('saya ada masalah', SupportLanguage.english),
      SupportLanguage.malay,
    );
    expect(
      detectSupportLanguage('call problem', SupportLanguage.urdu),
      SupportLanguage.urdu,
    );
  });
}
