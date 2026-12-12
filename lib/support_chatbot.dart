// Support chatbot — rule-based, on-device answers (English + Urdu).
// This is NOT an AI assistant and never claims to be one: it matches
// common questions to fixed academy answers, then offers a live agent
// and the single UK calling number.
import 'models.dart';
import 'support_guide.dart';

/// The ONE calling number shown in support: UK only (user instruction).
/// No Pakistan / USA number appears anywhere in the support area.
const String kSupportCallNumberDisplay = '+44 7453 421819';
const String kSupportCallNumberDial = '+447453421819';

enum ChatbotTopic {
  greeting,
  courses,
  fees,
  freeTrial,
  timings,
  payment,
  teacherDocuments,
  teacherDuty,
  authenticator,
  googleSignIn,
  liveAgent,
  callUs,
  supportGuide,
  unknown,
}

class ChatbotReply {
  final ChatbotTopic topic;
  final String text;

  /// True when the user should be offered the live-agent escalation.
  final bool offerLiveAgent;
  const ChatbotReply(this.topic, this.text, {this.offerLiveAgent = false});
}

bool _isUrdu(String text) =>
    RegExp(r'[\u0600-\u06FF]').hasMatch(text) ||
    RegExp(
      r'\b(assalam|salam|fees kitni|kitni fees|qimat|muft|trial class|class kab|waqt|adaigi|payment kaise|documents kya|dastavezat)\b',
      caseSensitive: false,
    ).hasMatch(text);

bool _has(String text, List<String> needles) {
  final t = text.toLowerCase();
  return needles.any(t.contains);
}

/// Quick-question chips shown under the chatbot greeting.
/// Quick questions for a role: students are not offered the teacher
/// documents chip.
List<String> chatbotQuickQuestionsFor(Role? role) => [
  for (final q in kChatbotQuickQuestions)
    if (role != Role.student || !q.startsWith('Teacher documents')) q,
];

const List<String> kChatbotQuickQuestions = [
  'Which courses do you offer?',
  'What are the fees?',
  'How does the free trial work?',
  'Class timings?',
  'How do I pay?',
  'Teacher documents / verification?',
  'کورسز کون سے ہیں؟',
  'فیس کتنی ہے؟',
];

String chatbotGreeting({bool urdu = false}) => urdu
    ? 'السلام علیکم! میں HAMNA Academy کا support chatbot ہوں۔ '
          'کورسز، فیس، فری ٹرائل، کلاس کے اوقات یا payment کے بارے میں پوچھیں۔ '
          'اگر جواب نہ ملے تو نیچے سے live agent سے بات کریں یا ہمیں call کریں۔'
    : 'Assalamu Alaikum! I am the HAMNA Academy support chatbot. '
          'Ask me about courses, fees, the free trial, class timings or '
          'payment. If I cannot help, tap "Talk to live agent" below or '
          'call us.';

/// Answers one user message. [role] tailors teacher-only topics
/// (documents, duty, authenticator).
ChatbotReply chatbotAnswer(
  String message, {
  Role? role,
  SupportLanguage language = SupportLanguage.english,
}) {
  final text = message.trim();
  final urdu = _isUrdu(text);
  final t = text.toLowerCase();
  // Problem-solving knowledge base first, in the user's language, so
  // "call not connecting" gets the fix here instead of a phone number.
  final guideTopic = matchSupportTopic(
    text,
    teacher: role == null ? null : role == Role.teacher,
  );
  if (guideTopic != null) {
    return ChatbotReply(
      ChatbotTopic.supportGuide,
      supportGuideAnswer(guideTopic, detectSupportLanguage(text, language)),
    );
  }

  if (_has(t, ['live agent', 'human', 'agent se', 'ایجنٹ', 'انسان سے'])) {
    return ChatbotReply(
      ChatbotTopic.liveAgent,
      urdu
          ? 'ٹھیک ہے، نیچے "Talk to live agent" دبائیں — آپ کی live support '
                'request بن جائے گی اور agent یہیں جواب دے گا۔'
          : 'Sure — tap "Talk to live agent" below and your live support '
                'request will start; an agent replies there.',
      offerLiveAgent: true,
    );
  }
  if (_has(t, [
    'call',
    'phone number',
    'contact number',
    'کال',
    'نمبر',
    'رابطہ',
  ])) {
    return ChatbotReply(
      ChatbotTopic.callUs,
      urdu
          ? 'آپ ہمیں اس نمبر پر call کر سکتے ہیں: $kSupportCallNumberDisplay '
                '(UK)۔ نیچے call button بھی ہے۔'
          : 'You can call us on $kSupportCallNumberDisplay (UK). '
                'The call button is below.',
    );
  }
  if (_has(t, [
    'course',
    'qaida',
    'nazra',
    'tajweed',
    'hifz',
    'islamic studies',
    'کورس',
    'قاعدہ',
    'ناظرہ',
    'تجوید',
    'حفظ',
  ])) {
    return ChatbotReply(
      ChatbotTopic.courses,
      urdu
          ? 'ہمارے کورسز: Noorani Qaida، Nazra Quran، Quran with Tajweed، '
                'Hifz-ul-Quran اور Islamic Studies۔ کلاسز live 1-on-1 ہوتی ہیں، '
                'بچوں اور بڑوں دونوں کے لیے، male اور female teachers موجود ہیں۔'
          : 'Our courses: Noorani Qaida, Nazra Quran, Quran with Tajweed, '
                'Hifz-ul-Quran and Islamic Studies. Classes are live 1-on-1 '
                'for kids and adults, with male and female teachers.',
    );
  }
  if (_has(t, ['fee', 'price', 'cost', 'charge', 'فیس', 'قیمت', 'کتنے'])) {
    // No price list: the fee is teacher-set per student.
    return ChatbotReply(
      ChatbotTopic.fees,
      urdu
          ? 'فیس مفت trial class کے بعد آپ کے teacher کے ساتھ طے ہوتی ہے؛ '
                'teacher آپ کی فیس، کورس اور ہفتے کی کلاسز app میں set '
                'کرتے ہیں۔ پہلی trial class بالکل free ہے۔'
          : '$kFeeAgreedWithTeacher Your teacher sets your fee, course '
                'and classes per week in the app. The first trial class '
                'is free.',
    );
  }
  if (_has(t, ['trial', 'free class', 'demo', 'ٹرائل', 'مفت'])) {
    return ChatbotReply(
      ChatbotTopic.freeTrial,
      urdu
          ? 'پہلی trial class بالکل free ہے — پوری 30 منٹ کی live class، '
                'کوئی payment details نہیں چاہئیں۔ App میں teacher منتخب کر کے '
                '"Book free trial" دبائیں۔'
          : 'The first trial class is completely free — a full 30-minute '
                'live class, no payment details needed. Pick a teacher in '
                'the app and tap "Book free trial".',
    );
  }
  if (_has(t, ['timing', 'time', 'schedule', 'when', 'اوقات', 'وقت', 'کب'])) {
    return ChatbotReply(
      ChatbotTopic.timings,
      urdu
          ? 'کلاسز آپ کے اپنے timezone کے مطابق طے ہوتی ہیں۔ ہر teacher کے '
                'duty hours اس کی profile پر نظر آتے ہیں؛ trial book کرتے وقت '
                'اپنا پسندیدہ وقت منتخب کریں۔ کلاس 30 منٹ کی ہوتی ہے '
                '(Hifz intensive 45 منٹ)۔'
          : 'Classes are scheduled in your own timezone. Each teacher\'s '
                'duty hours are shown on their profile; choose your '
                'preferred time when booking a trial. Classes are 30 '
                'minutes (Hifz intensive 45 minutes).',
    );
  }
  if (_has(t, [
    'document',
    'id card',
    'b-form',
    'b form',
    'verification',
    'face',
    'دستاویز',
    'شناختی',
    'تصدیق',
  ])) {
    return ChatbotReply(
      ChatbotTopic.teacherDocuments,
      urdu
          ? 'Teachers کو My Documents میں یہ submit کرنا ہوتا ہے: ID card '
                'front + back یا B-Form، profile photo، CV، intro video اور '
                'face verification۔ ہر document کا status نظر آتا ہے — '
                'Under review / Approved / Rejected — اور فیصلہ 1 دن کے اندر '
                'ہوتا ہے۔'
          : 'Teachers submit in My Documents: ID card front + back or '
                'B-Form, profile photo, CV, intro video and face '
                'verification. Each document shows its status — Under '
                'review / Approved / Rejected — with a decision within '
                '1 day.',
    );
  }
  if (_has(t, [
    'pay',
    'payment',
    'card',
    'stripe',
    'ادائیگی',
    'پیمنٹ',
    'کارڈ',
  ])) {
    return ChatbotReply(
      ChatbotTopic.payment,
      urdu
          ? 'Trial کے بعد teacher آپ کی فیس app میں set کرتے ہیں، پھر آپ '
                'card سے fee ادا کریں (My Cards میں card save بھی کر سکتے '
                'ہیں)۔ Stripe تصدیق سے پہلے رقم دکھاتا ہے۔'
          : 'After the trial your teacher sets your fee in the app, then '
                'you pay it by card (you can save a card under My Cards). '
                'Stripe shows the amount before you confirm.',
    );
  }
  if (_has(t, ['duty', 'availability', 'available hours', 'ڈیوٹی'])) {
    return ChatbotReply(
      ChatbotTopic.teacherDuty,
      urdu
          ? 'Teachers اپنی duty hours My Profile → My Duty Hours میں ہر دن '
                'کے حساب سے set کر سکتے ہیں؛ یہ اوقات ان کی profile پر '
                'students کو نظر آتے ہیں۔'
          : 'Teachers set their duty hours per day in My Profile → My '
                'Duty Hours; those hours are shown to students on the '
                'teacher profile.',
    );
  }
  if (_has(t, ['authenticator', 'otp', '2-step', 'two step', 'code'])) {
    return ChatbotReply(
      ChatbotTopic.authenticator,
      role == Role.student
          ? (urdu
                ? 'Students کے لیے authenticator ضروری نہیں — صرف email اور '
                      'password سے login کریں۔ Authenticator صرف teachers '
                      'کے لیے ہے۔'
                : 'Students do not need an authenticator — just log in with '
                      'email and password. The authenticator is for '
                      'teachers only.')
          : (urdu
                ? 'Authenticator صرف teachers کے لیے ہے: My Profile → '
                      'Security میں setup کریں، اور وہیں سے change/reset بھی '
                      'کر سکتے ہیں۔'
                : 'The authenticator is for teachers only: set it up in My '
                      'Profile → Security, where you can also change/reset '
                      'it.'),
    );
  }
  if (_has(t, ['google', 'gmail sign', 'sign up with google'])) {
    return ChatbotReply(
      ChatbotTopic.googleSignIn,
      urdu
          ? 'Login اور Register screen پر "Continue with Google" کا button '
                'ہے۔ Google سے sign up کے بعد اپنا role (Teacher/Student) '
                'اور contact number مکمل کرنا ہوگا۔'
          : 'Use the "Continue with Google" button on the Login or '
                'Register screen. After Google sign-up you complete your '
                'role (Teacher/Student) and contact number.',
    );
  }
  if (_has(t, ['salam', 'assalam', 'hello', 'hi', 'السلام', 'سلام'])) {
    return ChatbotReply(ChatbotTopic.greeting, chatbotGreeting(urdu: urdu));
  }
  return ChatbotReply(
    ChatbotTopic.unknown,
    urdu
        ? 'معذرت، اس کا جواب میرے پاس نہیں۔ کورسز، فیس، فری ٹرائل، کلاس '
              'اوقات یا payment کے بارے میں پوچھیں — یا نیچے سے live agent '
              'سے بات کریں / call کریں: $kSupportCallNumberDisplay'
        : 'Sorry, I do not have an answer for that. Ask about courses, '
              'fees, the free trial, class timings or payment — or talk '
              'to a live agent below / call $kSupportCallNumberDisplay.',
    offerLiveAgent: true,
  );
}
