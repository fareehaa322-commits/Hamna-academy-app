// In-app step-by-step guides (same guidance as the teacher PDF,
// 2026-12-09): Authenticator OTP setup and Zoom setup. Guidance
// only — no secret keys are stored or shown in the app.
import 'package:flutter/material.dart';
import '../localization.dart';

import '../theme.dart';

class GuideStep {
  final String title;
  final String body;
  final String bodyUrdu;
  const GuideStep(this.title, this.body, this.bodyUrdu);
}

class GuideScreen extends StatelessWidget {
  final String title;
  final String intro;
  final List<GuideStep> steps;
  const GuideScreen({
    super.key,
    required this.title,
    required this.intro,
    required this.steps,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(intro, style: const TextStyle(color: HamnaColors.textMuted)),
          const SizedBox(height: 16),
          for (var i = 0; i < steps.length; i++)
            Card(
              margin: const EdgeInsets.only(bottom: 12),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    CircleAvatar(
                      radius: 16,
                      backgroundColor: HamnaColors.green,
                      child: Text(
                        tr('${i + 1}'),
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            steps[i].title,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(steps[i].body),
                          const SizedBox(height: 6),
                          Text(
                            steps[i].bodyUrdu,
                            style: const TextStyle(
                              color: HamnaColors.textMuted,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class AuthenticatorGuideScreen extends StatelessWidget {
  const AuthenticatorGuideScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const GuideScreen(
      title: 'Authenticator Guide',
      intro:
          'How to add the Authenticator OTP code to your teacher login, '
          'step by step. / Authenticator کوڈ لگانے کا مکمل طریقہ۔',
      steps: [
        GuideStep(
          'Install Google Authenticator',
          'Open the Play Store on your mobile. Search "Google '
              'Authenticator" at the top and press the blue Install '
              'button. When it is installed, open it and keep it ready.',
          'موبائل میں Play Store کھولیں۔ اوپر سرچ میں Google Authenticator '
              'لکھیں۔ نیلے رنگ کے Install بٹن کو دبائیں۔',
        ),
        GuideStep(
          'Open Security in the HAMNA app',
          'Open the HAMNA app and go to the Profile tab at the bottom. '
              'Scroll down and under More press '
              '"Security / Authenticator App".',
          'HAMNA ایپ کھولیں اور نیچے Profile والے ٹیب پر جائیں۔ نیچے '
              'اسکرول کریں۔ More کے نیچے Security / Authenticator App '
              'کو دبائیں۔',
        ),
        GuideStep(
          'Press "Set up authenticator app"',
          'Press the gold "Set up authenticator app" button. If it asks '
              '"Confirm your password", write your password and press '
              'Continue.',
          'سنہرے رنگ کے Set up authenticator app بٹن کو دبائیں۔ اگر '
              'Confirm your password آئے تو اپنا پاس ورڈ لکھ کر Continue '
              'دبائیں۔',
        ),
        GuideStep(
          'QR code and Secret will appear',
          'A QR code and, below it, a Secret will appear on the screen. '
              'If you have only one mobile the QR cannot be scanned, so '
              'press "Copy secret".',
          'اسکرین پر QR کوڈ اور نیچے Secret لکھا آئے گا۔ اگر موبائل ایک '
              'ہی ہے تو QR اسکین نہیں ہو سکتا، اس لیے Copy secret دبائیں۔',
        ),
        GuideStep(
          'Add it in Google Authenticator',
          'Open Google Authenticator and press the blue + button at the '
              'bottom. Then press "Enter a setup key".',
          'Google Authenticator کھولیں اور نیچے نیلے + بٹن کو دبائیں۔ '
              'پھر Enter a setup key کو دبائیں۔',
        ),
        GuideStep(
          'Paste the Secret there',
          'In Account name write "HAMNA Academy". In "Your key" paste '
              'the Secret you copied. Then press the blue Add button. '
              'A six-digit code will now show.',
          'Account name میں HAMNA Academy لکھیں۔ Your key میں کاپی کیا '
              'ہوا Secret پیسٹ کریں۔ پھر نیلے Add بٹن کو دبائیں۔ اب چھ '
              'ہندسوں کا کوڈ نظر آئے گا۔',
        ),
        GuideStep(
          'Write the code back in the HAMNA app',
          'Come back to the HAMNA app. In "6-digit authenticator code" '
              'write the same six digits and press the gold '
              '"Confirm & enable" button. The code changes every 30 '
              'seconds, so write it quickly.',
          'HAMNA ایپ میں واپس آئیں۔ 6-digit authenticator code میں وہی '
              'چھ ہندسے لکھیں۔ سنہرا Confirm & enable بٹن دبائیں۔ کوڈ ہر '
              'تیس سیکنڈ میں بدلتا ہے، جلدی لکھیں۔',
        ),
        GuideStep(
          'Done! Code asked at every login',
          'Now after your password the Authenticator code will also be '
              'asked every time. Never tell this code or the Secret to '
              'anyone. Before changing your mobile, always inform the '
              'admin first.',
          'اب ہر بار پاس ورڈ کے بعد Authenticator code بھی مانگا جائے '
              'گا۔ یہ کوڈ اور Secret کسی کو نہ بتائیں۔ موبائل بدلنے سے '
              'پہلے ایڈمن کو ضرور بتائیں۔',
        ),
      ],
    );
  }
}

class ZoomGuideScreen extends StatelessWidget {
  const ZoomGuideScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const GuideScreen(
      title: 'Zoom Setup Guide',
      intro:
          'How Zoom is set up, step by step. The academy admin connects '
          'the academy Zoom account; a teacher may also connect their '
          'own Zoom in My Classes → Zoom Integration. Zoom is the '
          'fallback if the in-app call does not work. / '
          'Zoom ان ایپ کال نہ چلے تو متبادل ہے۔',
      steps: [
        GuideStep(
          'Open the Zoom website and Sign In',
          'In the browser open marketplace.zoom.us. Use the blue '
              'Sign In button at the top to enter the academy Zoom '
              'account.',
          'براؤزر میں marketplace.zoom.us کھولیں۔ اوپر نیلے Sign In بٹن '
              'سے اکیڈمی کے Zoom اکاؤنٹ میں داخل ہوں۔',
        ),
        GuideStep(
          'Open Build App from Develop',
          'Press Develop at the top right. In the menu that opens, '
              'press Build App.',
          'اوپر دائیں طرف Develop کو دبائیں۔ کھلنے والے مینو میں '
              'Build App کو دبائیں۔',
        ),
        GuideStep(
          'Choose Server-to-Server OAuth',
          'In the Server-to-Server OAuth box press the blue Create '
              'button. This type is for creating academy class meetings.',
          'Server-to-Server OAuth والے خانے میں نیلا Create بٹن دبائیں۔ '
              'یہی قسم اکیڈمی کی کلاس میٹنگ بنانے کے لیے ہے۔',
        ),
        GuideStep(
          'Write the app name',
          'In App name write "HAMNA Academy" and press the blue Create '
              'button. On the next Basic information screen fill the '
              'details and press the blue Next button.',
          'App name میں HAMNA Academy لکھیں اور نیلا Create بٹن دبائیں۔ '
              'اگلی اسکرین Basic information پر معلومات بھر کر نیلا Next '
              'بٹن دبائیں۔',
        ),
        GuideStep(
          'The three keys are found here',
          'On the App credentials screen you will see Account ID, '
              'Client ID and Client Secret. Copy each one with the copy '
              'button beside it. All three are secret.',
          'App credentials والی اسکرین پر Account ID, Client ID اور '
              'Client Secret نظر آئیں گے۔ ہر ایک کے سامنے کاپی والے بٹن '
              'سے کاپی کریں۔ یہ تینوں خفیہ ہیں۔',
        ),
        GuideStep(
          'Add meeting permissions',
          'On the Scopes screen press the blue Add Scopes button. '
              'Select the meeting write permissions for creating '
              'meetings, then press Done and the blue Next button. '
              'Names may differ slightly.',
          'Scopes والی اسکرین پر نیلا Add Scopes بٹن دبائیں۔ میٹنگ '
              'بنانے والی meeting write اجازتیں منتخب کریں، پھر Done اور '
              'نیلا Next دبائیں۔',
        ),
        GuideStep(
          'Activate the app',
          'On the Activation screen press the blue "Activate your app" '
              'button. When "Status: Activated" appears at the top, '
              'this part is complete.',
          'Activation والی اسکرین پر نیلا Activate your app بٹن دبائیں۔ '
              'اوپر Status: Activated آ جائے تو یہ حصہ مکمل ہے۔',
        ),
        GuideStep(
          'Where do the keys get pasted?',
          'These three keys are only put in the secure server settings: '
              'ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID and ZOOM_CLIENT_SECRET. '
              'Never send them on WhatsApp, chat or email. The admin '
              'puts them in securely himself.',
          'یہ تینوں Keys صرف محفوظ سرور سیٹنگز میں لگیں گی۔ یہ واٹس '
              'ایپ، چیٹ یا ای میل پر کبھی نہ بھیجیں۔',
        ),
        GuideStep(
          'Connected will show in the app',
          'After setup is complete, opening My Classes → Zoom Integration '
              'in the HAMNA app will show Connected. Before that, '
              '"Setup required: Zoom is not connected yet" is normal — '
              'do not worry.',
          'سیٹ اپ مکمل ہونے کے بعد HAMNA ایپ میں Zoom Integration '
              'کھولیں تو Connected لکھا آئے گا۔ اس سے پہلے Setup required '
              'آنا معمول کی بات ہے۔',
        ),
      ],
    );
  }
}
