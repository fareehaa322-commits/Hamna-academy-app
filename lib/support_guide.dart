// Built-in support guidance knowledge base (2026-12-11): solve the
// problem inside the support chat itself, in the user's own language.
// This is a thorough on-device knowledge base with keyword/intent
// matching — NOT live AI (no AI API/key exists in this app), and it
// never claims to be. No student private details or phone numbers
// appear here. Unresolved problems escalate to the live-agent ticket.
// Classes run on the in-app call first, with Zoom as the fallback in
// My Classes (restored 2026-12-12 — never remove Zoom).

enum SupportLanguage { english, urdu, arabic, chinese, malay }

extension SupportLanguageInfo on SupportLanguage {
  String get label => switch (this) {
    SupportLanguage.english => 'English',
    SupportLanguage.urdu => 'اردو',
    SupportLanguage.arabic => 'العربية',
    SupportLanguage.chinese => '中文',
    SupportLanguage.malay => 'Bahasa Melayu',
  };
}

/// App UI language ('English'/'Arabic'/'Chinese'/'Malay') to support
/// language. Urdu is available in support even though the app UI has
/// four languages.
SupportLanguage supportLanguageForApp(String appLanguage) =>
    switch (appLanguage) {
      'Arabic' => SupportLanguage.arabic,
      'Chinese' => SupportLanguage.chinese,
      'Malay' => SupportLanguage.malay,
      'Urdu' => SupportLanguage.urdu,
      _ => SupportLanguage.english,
    };

/// Detect the language of a typed message; falls back to [selected].
SupportLanguage detectSupportLanguage(String text, SupportLanguage selected) {
  if (RegExp(r'[一-鿿]').hasMatch(text)) return SupportLanguage.chinese;
  if (RegExp(r'[ٹڈڑےہھں]').hasMatch(text)) return SupportLanguage.urdu;
  if (RegExp(r'[؀-ۿ]').hasMatch(text)) {
    // Arabic script without Urdu letters: Urdu words still win.
    if (RegExp(r'(نہیں|میرا|مجھے|کیسے|دستاویز|کلاس)').hasMatch(text)) {
      return SupportLanguage.urdu;
    }
    return SupportLanguage.arabic;
  }
  final t = text.toLowerCase();
  if (RegExp(
    r'\b(saya|tidak|tak boleh|masalah|dokumen|panggilan|kelas|bayaran|log masuk|kamera)\b',
  ).hasMatch(t)) {
    return SupportLanguage.malay;
  }
  if (RegExp(
    r'\b(mera|nahi|nahin|kaise|kyun|dastave|masla|galti|kharab)\b',
  ).hasMatch(t)) {
    return SupportLanguage.urdu;
  }
  return selected;
}

enum SupportTopic {
  documents,
  idScanFace,
  loginOtp,
  callProblem,
  cameraMic,
  classNotification,
  subscriptionPoints,
  paymentFailed,
  blueTick,
  classesAttendance,
}

const Map<SupportTopic, List<String>> _keywords = {
  SupportTopic.documents: [
    'document',
    'approved',
    'locked',
    'rejected',
    'resubmit',
    'upload',
    'cv',
    'intro video',
    'b-form',
    'b form',
    'دستاویز',
    'منظور',
    'مسترد',
    'مستند',
    'مرفوض',
    'مقفل',
    '文件',
    '已批准',
    '被拒绝',
    'dokumen',
    'diluluskan',
    'ditolak',
  ],
  SupportTopic.idScanFace: [
    'id scan',
    'scan',
    'face verification',
    'face',
    'passport',
    'driving licence',
    'liveness',
    'اسکین',
    'چہرہ',
    'شناختی',
    'مسح',
    'الوجه',
    'الهوية',
    '扫描',
    '人脸',
    '身份证',
    'imbas',
    'wajah',
    'kad pengenalan',
  ],
  SupportTopic.loginOtp: [
    'login',
    'log in',
    'otp',
    'code not',
    'email confirm',
    'password',
    'sign in',
    'لاگ ان',
    'کوڈ',
    'ای میل',
    'تسجيل الدخول',
    'رمز',
    'البريد',
    '登录',
    '验证码',
    '邮箱',
    'log masuk',
    'kata laluan',
    'emel',
  ],
  SupportTopic.callProblem: [
    'call not',
    'not connecting',
    'connecting',
    'zoom',
    'ringing',
    'missed call',
    'net off',
    'internet off',
    'no ring',
    'call problem',
    'call fail',
    'کال نہیں',
    'کنیکٹ',
    'رنگنگ',
    'نیٹ',
    'المكالمة',
    'لا تتصل',
    'رنين',
    '通话',
    '连不上',
    '未接',
    'panggilan',
    'tidak bersambung',
    'terlepas',
  ],
  SupportTopic.cameraMic: [
    'camera',
    'mic',
    'microphone',
    'permission',
    'black screen',
    'no video',
    'no sound',
    'کیمرہ',
    'مائیک',
    'اجازت',
    'الكاميرا',
    'الميكروفون',
    'إذن',
    '摄像头',
    '麦克风',
    '权限',
    'kamera',
    'mikrofon',
    'kebenaran',
  ],
  SupportTopic.classNotification: [
    'notification',
    'reminder',
    '10 minutes',
    'alarm',
    'نوٹیفکیشن',
    'یاد دہانی',
    'إشعار',
    'تذكير',
    '通知',
    '提醒',
    'notifikasi',
    'peringatan',
  ],
  SupportTopic.subscriptionPoints: [
    'subscription',
    'points',
    'chat limit',
    'messages limit',
    'plan',
    'starter',
    'premium',
    'سبسکرپشن',
    'پوائنٹس',
    'الاشتراك',
    'نقاط',
    '订阅',
    '积分',
    'langganan',
    'mata',
  ],
  SupportTopic.paymentFailed: [
    'payment failed',
    'card declined',
    'charged',
    'refund',
    'pay failed',
    'payment problem',
    'ادائیگی ناکام',
    'پیمنٹ',
    'فشل الدفع',
    'استرداد',
    '支付失败',
    '退款',
    'bayaran gagal',
    'bayaran',
  ],
  SupportTopic.blueTick: [
    'blue tick',
    'verified badge',
    'profile not',
    'profile live',
    'بلیو ٹک',
    'پروفائل',
    'العلامة الزرقاء',
    'الملف',
    '蓝标',
    '资料',
    'tanda biru',
    'profil',
  ],
  SupportTopic.classesAttendance: [
    'attendance',
    'trial complete',
    'class missing',
    'schedule class',
    'join class',
    'حاضری',
    'کلاس نہیں',
    'الحضور',
    'الحصة',
    '考勤',
    '课程不见',
    'kehadiran',
    'kelas hilang',
  ],
};

/// Teacher-only problems (documents, ID scan, teacher subscription/
/// points, blue tick): a student is never offered these chips or
/// answers, so teacher prices and document fees stay off student
/// pages. [teacher] null = signed out / unknown, keep everything.
const Set<SupportTopic> kTeacherOnlySupportTopics = {
  SupportTopic.documents,
  SupportTopic.idScanFace,
  SupportTopic.subscriptionPoints,
  SupportTopic.blueTick,
};

List<SupportTopic> supportTopicsFor({bool? teacher}) => [
  for (final t in SupportTopic.values)
    if (teacher != false || !kTeacherOnlySupportTopics.contains(t)) t,
];

/// Intent match; more specific (longer) keyword hits win, so
/// "call not connecting" beats a generic "class".
SupportTopic? matchSupportTopic(String message, {bool? teacher}) {
  final t = message.toLowerCase();
  SupportTopic? best;
  var bestScore = 0;
  for (final entry in _keywords.entries) {
    if (teacher == false && kTeacherOnlySupportTopics.contains(entry.key)) {
      continue;
    }
    var score = 0;
    for (final k in entry.value) {
      if (t.contains(k)) score += k.length;
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry.key;
    }
  }
  return best;
}

const Map<SupportTopic, Map<SupportLanguage, String>> _titles = {
  SupportTopic.documents: {
    SupportLanguage.english: 'Documents: approved / rejected / \$5',
    SupportLanguage.urdu: 'دستاویزات: منظور / مسترد / \$5',
    SupportLanguage.arabic: 'المستندات: مقبولة / مرفوضة / \$5',
    SupportLanguage.chinese: '文件：已批准/被拒绝/\$5',
    SupportLanguage.malay: 'Dokumen: lulus / ditolak / \$5',
  },
  SupportTopic.idScanFace: {
    SupportLanguage.english: 'ID scan / face verification',
    SupportLanguage.urdu: 'ID اسکین / چہرے کی تصدیق',
    SupportLanguage.arabic: 'مسح الهوية / التحقق من الوجه',
    SupportLanguage.chinese: '身份证扫描/人脸验证',
    SupportLanguage.malay: 'Imbas ID / pengesahan wajah',
  },
  SupportTopic.loginOtp: {
    SupportLanguage.english: 'Login / OTP code / email',
    SupportLanguage.urdu: 'لاگ ان / کوڈ / ای میل',
    SupportLanguage.arabic: 'تسجيل الدخول / الرمز / البريد',
    SupportLanguage.chinese: '登录/验证码/邮箱',
    SupportLanguage.malay: 'Log masuk / kod OTP / emel',
  },
  SupportTopic.callProblem: {
    SupportLanguage.english: 'Call not connecting / no ringing',
    SupportLanguage.urdu: 'کال کنیکٹ نہیں / رنگنگ نہیں',
    SupportLanguage.arabic: 'المكالمة لا تتصل / لا رنين',
    SupportLanguage.chinese: '通话连不上/没有铃声',
    SupportLanguage.malay: 'Panggilan tidak bersambung',
  },
  SupportTopic.cameraMic: {
    SupportLanguage.english: 'Camera / mic permission',
    SupportLanguage.urdu: 'کیمرہ / مائیک کی اجازت',
    SupportLanguage.arabic: 'إذن الكاميرا / الميكروفون',
    SupportLanguage.chinese: '摄像头/麦克风权限',
    SupportLanguage.malay: 'Kebenaran kamera / mikrofon',
  },
  SupportTopic.classNotification: {
    SupportLanguage.english: 'Class notification (10 minutes)',
    SupportLanguage.urdu: 'کلاس نوٹیفکیشن (10 منٹ پہلے)',
    SupportLanguage.arabic: 'إشعار الحصة (10 دقائق)',
    SupportLanguage.chinese: '课程通知（提前10分钟）',
    SupportLanguage.malay: 'Notifikasi kelas (10 minit)',
  },
  SupportTopic.subscriptionPoints: {
    SupportLanguage.english: 'Subscription / points / chat',
    SupportLanguage.urdu: 'سبسکرپشن / پوائنٹس / چیٹ',
    SupportLanguage.arabic: 'الاشتراك / النقاط / الدردشة',
    SupportLanguage.chinese: '订阅/积分/聊天',
    SupportLanguage.malay: 'Langganan / mata / sembang',
  },
  SupportTopic.paymentFailed: {
    SupportLanguage.english: 'Payment failed',
    SupportLanguage.urdu: 'ادائیگی ناکام',
    SupportLanguage.arabic: 'فشل الدفع',
    SupportLanguage.chinese: '支付失败',
    SupportLanguage.malay: 'Bayaran gagal',
  },
  SupportTopic.blueTick: {
    SupportLanguage.english: 'Profile / blue tick',
    SupportLanguage.urdu: 'پروفائل / بلیو ٹک',
    SupportLanguage.arabic: 'الملف الشخصي / العلامة الزرقاء',
    SupportLanguage.chinese: '资料/蓝标',
    SupportLanguage.malay: 'Profil / tanda biru',
  },
  SupportTopic.classesAttendance: {
    SupportLanguage.english: 'Trial / classes / attendance',
    SupportLanguage.urdu: 'ٹرائل / کلاسز / حاضری',
    SupportLanguage.arabic: 'التجريبية / الحصص / الحضور',
    SupportLanguage.chinese: '试听/课程/考勤',
    SupportLanguage.malay: 'Percubaan / kelas / kehadiran',
  },
};

String supportTopicTitle(SupportTopic topic, SupportLanguage language) =>
    _titles[topic]![language]!;

String supportGuideIntro(SupportLanguage language) => switch (language) {
  SupportLanguage.english =>
    'Choose your problem below or type it here — I will explain the '
        'solution step by step in this chat.',
  SupportLanguage.urdu =>
    'نیچے اپنا مسئلہ منتخب کریں یا یہاں لکھیں — میں اسی چیٹ میں قدم بہ '
        'قدم حل بتاؤں گا۔',
  SupportLanguage.arabic =>
    'اختر مشكلتك بالأسفل أو اكتبها هنا — سأشرح الحل خطوة بخطوة في هذه '
        'المحادثة.',
  SupportLanguage.chinese => '请在下方选择您的问题或直接输入，我会在此聊天中逐步说明解决方法。',
  SupportLanguage.malay =>
    'Pilih masalah anda di bawah atau taip di sini — saya akan terangkan '
        'penyelesaiannya langkah demi langkah dalam sembang ini.',
};

String _escalate(SupportLanguage l) => switch (l) {
  SupportLanguage.english =>
    '\n\nStill not solved? Tap "Talk to live agent" below and write what '
        'you tried.',
  SupportLanguage.urdu =>
    '\n\nپھر بھی حل نہ ہو تو نیچے "Talk to live agent" دبائیں اور لکھیں کہ '
        'آپ نے کیا کوشش کی۔',
  SupportLanguage.arabic =>
    '\n\nلم تُحل بعد؟ اضغط "Talk to live agent" بالأسفل واكتب ما جرّبته.',
  SupportLanguage.chinese => '\n\n仍未解决？请点击下方“Talk to live agent”并说明您已尝试的方法。',
  SupportLanguage.malay =>
    '\n\nMasih belum selesai? Ketik "Talk to live agent" di bawah dan '
        'tulis apa yang anda telah cuba.',
};

String supportGuideAnswer(SupportTopic topic, SupportLanguage language) =>
    '${_answers[topic]![language]!}${_escalate(language)}';

const Map<SupportTopic, Map<SupportLanguage, String>> _answers = {
  SupportTopic.documents: {
    SupportLanguage.english:
        '1) Open My Documents / Verification. Each document has its own '
        'status.\n2) Approved stays approved and is locked — it cannot '
        'be submitted again, and no payment opens it. That is correct, '
        'nothing is broken.\n3) Rejected: read the reason shown, fix that '
        'one document. Profile photo first, complete all documents '
        '(intro video optional), then one final Submit together.\n'
        '4) The first 2 complete submissions are free; after that one '
        '\$5 payment covers ALL documents, not per document.\n5) Under review: wait for '
        'the decision, then pull down to refresh.',
    SupportLanguage.urdu:
        '1) My Documents / Verification کھولیں، ہر دستاویز کا الگ status '
        'ہے۔\n2) جو منظور ہو گئی وہ منظور رہے گی اور locked ہے — دوبارہ '
        'submit نہیں ہوگی اور payment سے بھی نہیں کھلے گی۔ یہ ٹھیک ہے، کوئی '
        'خرابی نہیں۔\n3) مسترد ہو تو وجہ پڑھیں، وہی دستاویز ٹھیک کر کے '
        'دوبارہ شامل کریں۔ پروفائل تصویر پہلے، تمام دستاویزات مکمل کریں '
        '(ویڈیو اختیاری ہے)، پھر ایک ساتھ final Submit کریں۔\n4) پہلی 2 '
        'مکمل submissions free ہیں؛ اس کے بعد سارے documents کے لیے صرف '
        'ایک دفعہ \$5۔\n5) Under '
        'review ہو تو فیصلے کا انتظار کریں اور نیچے کھینچ کر refresh کریں۔',
    SupportLanguage.arabic:
        '1) افتح My Documents / Verification، لكل مستند حالته.\n'
        '2) المقبول يبقى مقبولاً ومقفلاً — لا يُرسل مرة أخرى ولا يفتحه '
        'الدفع. هذا صحيح وليس عطلاً.\n3) المرفوض: اقرأ السبب وأصلح ذلك '
        'المستند. صورة الملف أولاً، أكمل كل المستندات (الفيديو اختياري)، '
        'ثم إرسال نهائي واحد.\n4) أول إرسالين كاملين مجاناً؛ بعد ذلك '
        '\$5 واحدة لكل المستندات.\n5) قيد '
        'المراجعة: انتظر القرار ثم حدّث بالسحب للأسفل.',
    SupportLanguage.chinese:
        '1）打开 My Documents / Verification，每份文件有各自状态。\n'
        '2）已批准的文件保持批准并锁定，不能再次提交，付款也不能解锁。这不是故障。\n'
        '3）被拒绝：查看原因并修正。先添加头像，完成所有文件（视频可选），'
        '然后一次最终提交。\n4）前2次完整提交免费；之后所有文件只付一次\$5。\n'
        '5）审核中：请等待结果，然后下拉刷新。',
    SupportLanguage.malay:
        '1) Buka My Documents / Verification. Setiap dokumen ada status '
        'sendiri.\n2) Yang diluluskan kekal lulus dan dikunci — tidak boleh '
        'dihantar semula dan bayaran tidak membukanya. Ini betul, bukan '
        'rosak.\n3) Ditolak: baca sebabnya, betulkan dokumen itu dan '
        'masukkan semula. Foto profil dahulu, lengkapkan semua dokumen '
        '(video pilihan), kemudian satu Submit akhir.\n4) 2 penghantaran '
        'lengkap pertama percuma; selepas itu satu \$5 untuk semua dokumen.\n'
        '5) Dalam semakan: tunggu keputusan, kemudian tarik ke '
        'bawah untuk muat semula.',
  },
  SupportTopic.idScanFace: {
    SupportLanguage.english:
        '1) Allow camera permission for HAMNA in phone Settings.\n'
        '2) Good light, document flat inside the frame, no shadow or '
        'glare, all four corners visible.\n3) ID front and back are '
        'separate scans (or passport / driving licence / B-Form).\n'
        '4) Face verification: look at the camera and follow each '
        'liveness step slowly, no cap or sunglasses.\n5) Once approved '
        'it locks — you do not scan it again.',
    SupportLanguage.urdu:
        '1) فون Settings میں HAMNA کو camera کی اجازت دیں۔\n2) اچھی روشنی، '
        'دستاویز فریم میں سیدھی، سایہ یا چمک نہ ہو، چاروں کونے نظر آئیں۔\n'
        '3) ID front اور back الگ اسکین ہیں (یا passport / driving licence '
        '/ B-Form)۔\n4) چہرے کی تصدیق میں کیمرے کی طرف دیکھیں اور ہر step '
        'آہستہ کریں، ٹوپی یا چشمہ نہ ہو۔\n5) منظور ہونے کے بعد locked ہے، '
        'دوبارہ اسکین نہیں کرنا۔',
    SupportLanguage.arabic:
        '1) اسمح بالكاميرا لتطبيق HAMNA في إعدادات الهاتف.\n2) إضاءة جيدة، '
        'المستند مسطح داخل الإطار بلا ظل أو لمعان، والزوايا الأربع ظاهرة.\n'
        '3) وجه الهوية وظهرها مسحان منفصلان (أو جواز / رخصة / B-Form).\n'
        '4) التحقق من الوجه: انظر للكاميرا واتبع كل خطوة ببطء بلا قبعة أو '
        'نظارة شمسية.\n5) بعد القبول يُقفل ولا يُمسح مجدداً.',
    SupportLanguage.chinese:
        '1）在手机设置中允许 HAMNA 使用摄像头。\n2）光线充足，文件平放在框内，无阴影反光，四角可见。\n'
        '3）身份证正反面分别扫描（或护照/驾照/B-Form）。\n'
        '4）人脸验证：看着摄像头，慢慢完成每一步，不要戴帽子或墨镜。\n'
        '5）批准后即锁定，无需再次扫描。',
    SupportLanguage.malay:
        '1) Benarkan kamera untuk HAMNA dalam Tetapan telefon.\n2) Cahaya '
        'baik, dokumen rata dalam bingkai, tiada bayang atau silau, empat '
        'penjuru nampak.\n3) ID depan dan belakang imbasan berasingan (atau '
        'pasport / lesen / B-Form).\n4) Pengesahan wajah: pandang kamera '
        'dan ikut setiap langkah perlahan, tanpa topi atau cermin mata '
        'hitam.\n5) Selepas lulus ia dikunci — tidak perlu imbas lagi.',
  },
  SupportTopic.loginOtp: {
    SupportLanguage.english:
        '1) Use the same email you registered with, no extra spaces.\n'
        '2) OTP code: check Inbox and Spam, use the newest 6-digit code '
        'within 10 minutes, then request a new one if needed.\n'
        '3) Email not confirmed: open the confirmation email, tap the '
        'link, then log out and log in again.\n4) Documents saved on the '
        'phone upload automatically after that login.\n5) Wrong password: '
        'use Forgot password and set a new one from the email link.',
    SupportLanguage.urdu:
        '1) وہی ای میل استعمال کریں جس سے register کیا تھا، اضافی space نہ '
        'ہو۔\n2) OTP کوڈ: Inbox اور Spam دیکھیں، تازہ ترین 6 ہندسوں کا کوڈ '
        '10 منٹ کے اندر لگائیں، ضرورت ہو تو نیا منگوائیں۔\n3) ای میل confirm '
        'نہ ہو تو confirmation ای میل کھول کر link دبائیں، پھر logout کر کے '
        'دوبارہ login کریں۔\n4) فون میں محفوظ دستاویزات اس login کے بعد خود '
        'upload ہو جائیں گی۔\n5) Password غلط ہو تو Forgot password سے نیا '
        'بنائیں۔',
    SupportLanguage.arabic:
        '1) استخدم نفس بريد التسجيل بلا مسافات زائدة.\n2) رمز OTP: افحص '
        'الوارد والمهملات، واستخدم أحدث رمز من 6 أرقام خلال 10 دقائق.\n'
        '3) البريد غير مؤكد: افتح رسالة التأكيد واضغط الرابط ثم سجّل الخروج '
        'والدخول مجدداً.\n4) المستندات المحفوظة في الهاتف تُرفع تلقائياً بعد '
        'ذلك.\n5) كلمة مرور خاطئة: استخدم Forgot password.',
    SupportLanguage.chinese:
        '1）使用注册时的邮箱，不要多余空格。\n2）验证码：查看收件箱和垃圾邮件，在10分钟内使用最新6位代码。\n'
        '3）邮箱未确认：打开确认邮件点击链接，然后退出并重新登录。\n'
        '4）保存在手机中的文件会在登录后自动上传。\n5）密码错误：使用 Forgot password 重设。',
    SupportLanguage.malay:
        '1) Guna emel yang sama semasa mendaftar, tanpa ruang tambahan.\n'
        '2) Kod OTP: semak Inbox dan Spam, guna kod 6 digit terbaru dalam '
        '10 minit.\n3) Emel belum disahkan: buka emel pengesahan, ketik '
        'pautan, kemudian log keluar dan log masuk semula.\n4) Dokumen '
        'dalam telefon akan dimuat naik sendiri selepas itu.\n5) Kata '
        'laluan salah: guna Forgot password.',
  },
  SupportTopic.callProblem: {
    SupportLanguage.english:
        'Classes run on the in-app call first; Zoom is the fallback in the same class.\n'
        '1) Both phones: internet on, app open and logged in, latest APK.\n'
        '2) Allow camera, mic and notification permission.\n3) If it stays '
        'on Connecting: end the call, switch Wi-Fi/mobile data, turn off '
        'VPN, and call again.\n4) Net off: the call cannot ring. When the '
        'internet comes back, open the app — a missed-call notification '
        'arrives.\n5) Keep the app open at class time; if the app is '
        'force-stopped, ringing cannot reach the phone yet.\n6) Still not working: open My Classes, open the same class and tap Start/Join on Zoom. If it says setup required, the teacher or academy Zoom is not connected yet — do not use any outside link.',
    SupportLanguage.urdu:
        'کلاس پہلے app کی اپنی کال پر ہوتی ہے؛ اسی کلاس میں Zoom متبادل موجود ہے۔\n'
        '1) دونوں فون: انٹرنیٹ on، app کھلی اور login، تازہ APK۔\n'
        '2) Camera، mic اور notification کی اجازت دیں۔\n3) Connecting پر رک '
        'جائے تو کال بند کریں، Wi-Fi/mobile data بدلیں، VPN بند کریں اور '
        'دوبارہ کال کریں۔\n4) نیٹ off ہو تو کال نہیں بجے گی۔ نیٹ واپس آئے تو '
        'app کھولیں — missed-call notification آئے گی۔\n5) کلاس کے وقت app '
        'کھلی رکھیں؛ app force-stop ہو تو ringing ابھی فون تک نہیں پہنچتی۔\n6) پھر بھی نہ چلے تو My Classes میں اسی کلاس پر Start/Join on Zoom دبائیں۔ Setup required آئے تو استاد یا اکیڈمی کا Zoom ابھی منسلک نہیں — باہر کا لنک استعمال نہ کریں۔',
    SupportLanguage.arabic:
        'الحصة أولاً في مكالمة التطبيق، وZoom بديل في الحصة نفسها.\n1) الهاتفان: '
        'الإنترنت يعمل، التطبيق مفتوح ومسجّل، وأحدث نسخة.\n2) اسمح بالكاميرا '
        'والميكروفون والإشعارات.\n3) إن توقفت عند Connecting: أنهِ المكالمة، '
        'بدّل Wi-Fi/البيانات، أوقف VPN واتصل مجدداً.\n4) بلا إنترنت لا ترن '
        'المكالمة؛ عند عودته افتح التطبيق وسيصل إشعار مكالمة فائتة.\n5) أبقِ '
        'التطبيق مفتوحاً وقت الحصة؛ الإيقاف القسري يمنع الرنين حالياً.\n6) إن لم تعمل: افتح My Classes والحصة نفسها واضغط Start/Join on Zoom. إن ظهر setup required فZoom المعلم أو الأكاديمية غير متصل بعد.',
    SupportLanguage.chinese:
        '课程先在应用内通话进行，同一课程也有 Zoom 备用。\n1）双方手机：网络开启、应用已打开并登录、最新版本。\n'
        '2）允许摄像头、麦克风和通知权限。\n3）卡在 Connecting：挂断，切换 Wi-Fi/移动数据，关闭 VPN 后重拨。\n'
        '4）无网络时无法响铃；网络恢复后打开应用，会收到未接来电通知。\n'
        '5）上课时保持应用打开；强制停止后目前无法响铃。\n6）仍不行：打开 My Classes 中同一课程，点 Start/Join on Zoom。若显示 setup required，教师或学院 Zoom 尚未连接。',
    SupportLanguage.malay:
        'Kelas dalam panggilan aplikasi dahulu; Zoom ialah sandaran dalam kelas yang sama.\n'
        '1) Kedua-dua telefon: internet hidup, aplikasi dibuka dan log '
        'masuk, versi terbaru.\n2) Benarkan kamera, mikrofon dan '
        'notifikasi.\n3) Tersangkut pada Connecting: tamatkan, tukar '
        'Wi-Fi/data, tutup VPN dan panggil semula.\n4) Internet mati: '
        'panggilan tidak berdering. Bila internet kembali, buka aplikasi '
        '— notifikasi panggilan terlepas akan sampai.\n5) Pastikan '
        'aplikasi dibuka waktu kelas; force-stop menghalang deringan buat '
        'masa ini.\n6) Masih tidak boleh: buka My Classes, kelas yang sama, ketik Start/Join on Zoom. Jika setup required, Zoom guru atau akademi belum disambungkan.',
  },
  SupportTopic.cameraMic: {
    SupportLanguage.english:
        '1) Phone Settings → Apps → HAMNA → Permissions: allow Camera, '
        'Microphone and Notifications.\n2) Close other apps using the '
        'camera.\n3) End and restart the call after allowing permission.\n'
        '4) Black video: tap the camera button once and check the front '
        'camera is not covered.\n5) No sound: raise media volume and turn '
        'speaker on in the call.',
    SupportLanguage.urdu:
        '1) فون Settings → Apps → HAMNA → Permissions: Camera، Microphone '
        'اور Notifications allow کریں۔\n2) کیمرہ استعمال کرنے والی دوسری '
        'apps بند کریں۔\n3) اجازت کے بعد کال بند کر کے دوبارہ شروع کریں۔\n'
        '4) ویڈیو کالی ہو تو camera button ایک بار دبائیں اور دیکھیں کیمرہ '
        'ڈھکا نہ ہو۔\n5) آواز نہ ہو تو media volume بڑھائیں اور کال میں '
        'speaker on کریں۔',
    SupportLanguage.arabic:
        '1) الإعدادات ← التطبيقات ← HAMNA ← الأذونات: اسمح بالكاميرا '
        'والميكروفون والإشعارات.\n2) أغلق التطبيقات الأخرى التي تستخدم '
        'الكاميرا.\n3) أنهِ المكالمة وأعدها بعد الإذن.\n4) فيديو أسود: اضغط '
        'زر الكاميرا مرة وتأكد أنها غير مغطاة.\n5) بلا صوت: ارفع مستوى '
        'الصوت وشغّل مكبر الصوت.',
    SupportLanguage.chinese:
        '1）手机设置→应用→HAMNA→权限：允许摄像头、麦克风和通知。\n2）关闭其他使用摄像头的应用。\n'
        '3）授权后挂断并重新拨打。\n4）黑屏：点一次摄像头按钮，确认未被遮挡。\n5）无声：调高媒体音量并打开扬声器。',
    SupportLanguage.malay:
        '1) Tetapan → Apps → HAMNA → Permissions: benarkan Kamera, '
        'Mikrofon dan Notifikasi.\n2) Tutup aplikasi lain yang guna '
        'kamera.\n3) Tamatkan dan mulakan semula panggilan selepas '
        'kebenaran.\n4) Video hitam: ketik butang kamera sekali dan '
        'pastikan tidak tertutup.\n5) Tiada bunyi: naikkan volum dan '
        'hidupkan pembesar suara.',
  },
  SupportTopic.classNotification: {
    SupportLanguage.english:
        '1) Allow notifications for HAMNA, and alarms if the phone asks.\n'
        '2) Open the app once after a class is scheduled so the time '
        'syncs to this phone.\n3) You get a notification 10 minutes before '
        'and ringing at class time.\n4) Turn off battery restriction for '
        'HAMNA; force-stop stops reminders.\n5) Check the class time in the '
        'app — it is shown in your own timezone.',
    SupportLanguage.urdu:
        '1) HAMNA کو notifications اور، فون پوچھے تو، alarms کی اجازت دیں۔\n'
        '2) کلاس طے ہونے کے بعد app ایک بار کھولیں تاکہ وقت اس فون میں sync '
        'ہو جائے۔\n3) 10 منٹ پہلے notification اور کلاس کے وقت ringing '
        'آئے گی۔\n4) HAMNA پر battery restriction بند کریں؛ force-stop سے '
        'reminder رک جاتا ہے۔\n5) App میں کلاس کا وقت دیکھیں — وہ آپ کے اپنے '
        'timezone میں ہے۔',
    SupportLanguage.arabic:
        '1) اسمح بالإشعارات والمنبهات إن طلب الهاتف.\n2) افتح التطبيق مرة بعد '
        'جدولة الحصة ليتزامن الوقت.\n3) إشعار قبل 10 دقائق ورنين وقت الحصة.\n'
        '4) أوقف قيود البطارية عن HAMNA؛ الإيقاف القسري يوقف التذكير.\n5) وقت '
        'الحصة في التطبيق بتوقيتك المحلي.',
    SupportLanguage.chinese:
        '1）允许 HAMNA 通知，手机询问时也允许闹钟。\n2）排课后打开一次应用，使时间同步到手机。\n'
        '3）提前10分钟通知，上课时响铃。\n4）关闭 HAMNA 的电池限制；强制停止会停止提醒。\n5）应用中显示的是您时区的时间。',
    SupportLanguage.malay:
        '1) Benarkan notifikasi dan penggera jika telefon meminta.\n2) Buka '
        'aplikasi sekali selepas kelas dijadualkan supaya masa disegerak.\n'
        '3) Notifikasi 10 minit sebelum dan deringan waktu kelas.\n4) Tutup '
        'sekatan bateri untuk HAMNA; force-stop menghentikan peringatan.\n'
        '5) Masa kelas dalam aplikasi mengikut zon masa anda.',
  },
  SupportTopic.subscriptionPoints: {
    SupportLanguage.english:
        '1) Teachers only: Starter \$4.99, Pro \$9.99, Premium \$19.99 per '
        'month; students have no subscription.\n2) Opening a new chat '
        'costs 10 chat points; continuing the same chat does not.\n3) A '
        'teacher can send up to 6 messages until the student replies; the '
        'student is unlimited.\n4) Benefits start only after the server '
        'verifies payment — wait a minute and reopen the screen.\n5) Points '
        'and student requests are separate balances.',
    SupportLanguage.urdu:
        '1) صرف teachers: Starter \$4.99، Pro \$9.99، Premium \$19.99 ماہانہ؛ '
        'students کی subscription نہیں۔\n2) نئی چیٹ شروع کرنے پر 10 chat '
        'points لگتے ہیں؛ وہی چیٹ جاری رکھنے پر نہیں۔\n3) Teacher طالب علم '
        'کے جواب تک 6 پیغام بھیج سکتا ہے؛ student unlimited ہے۔\n4) فائدے '
        'server کی payment تصدیق کے بعد شروع ہوتے ہیں — ایک منٹ بعد screen '
        'دوبارہ کھولیں۔\n5) Points اور student requests الگ balance ہیں۔',
    SupportLanguage.arabic:
        '1) للمعلمين فقط: Starter \$4.99 وPro \$9.99 وPremium \$19.99 '
        'شهرياً؛ لا اشتراك للطلاب.\n2) فتح دردشة جديدة 10 نقاط؛ متابعة نفس '
        'الدردشة مجاناً.\n3) للمعلم 6 رسائل حتى يرد الطالب؛ الطالب بلا حد.\n'
        '4) المزايا بعد تحقق الخادم من الدفع — انتظر دقيقة وأعد فتح الشاشة.\n'
        '5) النقاط وطلبات الطلاب رصيدان منفصلان.',
    SupportLanguage.chinese:
        '1）仅教师：Starter \$4.99、Pro \$9.99、Premium \$19.99/月；学生无订阅。\n'
        '2）开启新聊天扣10积分；继续同一聊天不扣。\n3）学生回复前教师最多6条；学生不限。\n'
        '4）服务器验证付款后权益生效，请稍等并重开页面。\n5）积分与学生请求是分开的余额。',
    SupportLanguage.malay:
        '1) Guru sahaja: Starter \$4.99, Pro \$9.99, Premium \$19.99 sebulan; '
        'pelajar tiada langganan.\n2) Sembang baharu 10 mata; sambung sembang '
        'sama percuma.\n3) Guru sehingga 6 mesej sebelum pelajar balas; '
        'pelajar tanpa had.\n4) Faedah bermula selepas pelayan sahkan '
        'bayaran — tunggu seminit dan buka semula.\n5) Mata dan permintaan '
        'pelajar baki berasingan.',
  },
  SupportTopic.paymentFailed: {
    SupportLanguage.english:
        '1) Do not pay again straight away if money may have been taken.\n'
        '2) Check card balance, international/online payments on, and '
        'correct expiry.\n3) Reopen the same screen — the server re-checks '
        'an earlier payment before charging again.\n4) If the bank shows a '
        'charge but the app does not, send a live-agent ticket with date '
        'and amount only — never the full card number.',
    SupportLanguage.urdu:
        '1) اگر پیسے کٹنے کا امکان ہو تو فوراً دوبارہ ادائیگی نہ کریں۔\n2) '
        'Card balance، international/online payments on اور expiry دیکھیں۔\n'
        '3) وہی screen دوبارہ کھولیں — server نئی ادائیگی سے پہلے پرانی '
        'دوبارہ جانچتا ہے۔\n4) بینک میں charge نظر آئے اور app میں نہ آئے تو '
        'live-agent ticket میں صرف تاریخ اور رقم لکھیں — پورا card number '
        'کبھی نہیں۔',
    SupportLanguage.arabic:
        '1) لا تدفع مجدداً فوراً إن كان المال قد خُصم.\n2) افحص الرصيد وتفعيل '
        'الدفع الدولي/الإلكتروني وتاريخ الانتهاء.\n3) أعد فتح نفس الشاشة — '
        'الخادم يتحقق من الدفع السابق قبل أي خصم جديد.\n4) إن ظهر الخصم في '
        'البنك دون التطبيق، أرسل تذكرة بالتاريخ والمبلغ فقط — لا رقم البطاقة '
        'الكامل أبداً.',
    SupportLanguage.chinese:
        '1）若可能已扣款，请勿立即重复付款。\n2）检查余额、国际/在线支付是否开启及有效期。\n'
        '3）重开同一页面，服务器会先核查之前的付款。\n4）银行已扣款但应用未显示：工单中只写日期和金额，切勿提供完整卡号。',
    SupportLanguage.malay:
        '1) Jangan bayar semula serta-merta jika wang mungkin telah '
        'ditolak.\n2) Semak baki, bayaran antarabangsa/dalam talian dan '
        'tarikh luput.\n3) Buka semula skrin sama — pelayan menyemak bayaran '
        'terdahulu sebelum mengenakan caj lagi.\n4) Jika bank menunjukkan caj '
        'tetapi aplikasi tidak, tiket dengan tarikh dan jumlah sahaja — '
        'jangan nombor kad penuh.',
  },
  SupportTopic.blueTick: {
    SupportLanguage.english:
        '1) Complete profile photo, courses, timings and documents.\n'
        '2) Blue tick needs Pro or Premium and academy approval; Starter '
        'has no blue tick.\n3) Approved documents stay locked, so a wrong '
        'document cannot be replaced in the app — use a live-agent ticket.\n'
        '4) Pull down to refresh after approval.',
    SupportLanguage.urdu:
        '1) Profile photo، courses، timings اور دستاویزات مکمل کریں۔\n2) '
        'بلیو ٹک کے لیے Pro یا Premium اور academy کی منظوری چاہیے؛ Starter '
        'میں بلیو ٹک نہیں۔\n3) منظور دستاویز locked رہتی ہے، غلط دستاویز app '
        'میں نہیں بدلے گی — live-agent ticket بنائیں۔\n4) منظوری کے بعد نیچے '
        'کھینچ کر refresh کریں۔',
    SupportLanguage.arabic:
        '1) أكمل الصورة والمقررات والأوقات والمستندات.\n2) العلامة الزرقاء '
        'تحتاج Pro أو Premium وموافقة الأكاديمية؛ لا توجد في Starter.\n'
        '3) المستند المقبول مقفل؛ للخطأ استخدم تذكرة وكيل مباشر.\n4) حدّث '
        'بالسحب بعد الموافقة.',
    SupportLanguage.chinese:
        '1）完善头像、课程、时间和文件。\n2）蓝标需要 Pro 或 Premium 及学院批准；Starter 无蓝标。\n'
        '3）已批准文件锁定，错误文件请提交人工工单。\n4）批准后下拉刷新。',
    SupportLanguage.malay:
        '1) Lengkapkan foto, kursus, masa dan dokumen.\n2) Tanda biru perlu '
        'Pro atau Premium dan kelulusan akademi; Starter tiada.\n3) Dokumen '
        'lulus dikunci; untuk kesilapan guna tiket ejen langsung.\n4) Tarik '
        'ke bawah untuk muat semula selepas lulus.',
  },
  SupportTopic.classesAttendance: {
    SupportLanguage.english:
        '1) Open Classes and pull down to refresh; check you are in the '
        'right account.\n2) Only a confirmed trial/class has a meeting '
        'time and reminder.\n3) Join from the class/chat call button at '
        'class time; if the in-app call fails, use the Zoom button in the same class.\n4) Mark attendance after the class; '
        'if the class is missing, note the date and time in a live-agent '
        'ticket (no phone numbers).',
    SupportLanguage.urdu:
        '1) Classes کھول کر نیچے کھینچ کر refresh کریں؛ صحیح account دیکھیں۔\n'
        '2) صرف confirmed trial/class کا وقت اور reminder ہوتا ہے۔\n3) کلاس '
        'کے وقت class/chat کے call button سے شامل ہوں؛ کال نہ چلے تو اسی کلاس کا Zoom بٹن استعمال کریں۔\n'
        '4) کلاس کے بعد حاضری لگائیں؛ کلاس نہ ملے تو live-agent ticket میں '
        'تاریخ اور وقت لکھیں (فون نمبر نہیں)۔',
    SupportLanguage.arabic:
        '1) افتح Classes وحدّث بالسحب؛ تأكد من الحساب الصحيح.\n2) الحصة/'
        'التجريبية المؤكدة فقط لها وقت وتذكير.\n3) انضم من زر مكالمة الحصة/'
        'الدردشة؛ إن فشلت المكالمة استخدم زر Zoom في الحصة نفسها.\n4) سجّل الحضور بعد الحصة؛ إن غابت الحصة '
        'اكتب التاريخ والوقت في تذكرة (بلا أرقام هاتف).',
    SupportLanguage.chinese:
        '1）打开 Classes 下拉刷新，确认账号正确。\n2）只有已确认的试听/课程才有时间和提醒。\n'
        '3）上课时从课程/聊天通话按钮加入；通话失败时用同一课程的 Zoom 按钮。\n4）课后标记考勤；课程不见时工单写日期时间（勿写电话）。',
    SupportLanguage.malay:
        '1) Buka Classes dan tarik ke bawah; pastikan akaun betul.\n2) Hanya '
        'percubaan/kelas yang disahkan ada masa dan peringatan.\n3) Sertai '
        'dari butang panggilan kelas/sembang; jika panggilan gagal guna butang Zoom dalam kelas yang sama.\n4) Tanda '
        'kehadiran selepas kelas; jika kelas hilang, tulis tarikh dan masa '
        'dalam tiket (tanpa nombor telefon).',
  },
};
