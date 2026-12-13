// App localization: English source strings translated to Arabic,
// Chinese and Malay. Language choice is persisted in the app snapshot
// (see AppState) and drives MaterialApp locale + text direction.
import 'package:flutter/widgets.dart';

import 'l10n_ar.dart';
import 'l10n_ms.dart';
import 'l10n_zh.dart';

const kAppLanguages = ['English', 'Arabic', 'Chinese', 'Malay'];

/// Native display names shown in the language picker.
const kLanguageNativeNames = {
  'English': 'English',
  'Arabic': 'العربية',
  'Chinese': '中文',
  'Malay': 'Bahasa Melayu',
};

final ValueNotifier<String> appLanguage = ValueNotifier<String>('English');

Locale localeForLanguage(String language) => switch (language) {
  'Arabic' => const Locale('ar'),
  'Chinese' => const Locale('zh'),
  'Malay' => const Locale('ms'),
  _ => const Locale('en'),
};

bool isRtlLanguage(String language) => language == 'Arabic';

Map<String, String> _dictionaryFor(String language) => switch (language) {
  'Arabic' => {...kArabicStrings, ..._extraArabic},
  'Chinese' => {...kChineseStrings, ..._extraChinese},
  'Malay' => {...kMalayStrings, ..._extraMalay},
  _ => const {},
};

// Drawer / account labels not present in the main string list.
const _extraArabic = {
  // Teacher search filters; Urdu is a spoken/search language only.
  'English': 'الإنجليزية',
  'Arabic': 'العربية',
  'Chinese': 'الصينية',
  'Malay': 'الملايوية',
  'Urdu': 'الأردية',
  'Spoken language': 'لغة التحدث',
  'Course / subject': 'الدورة / المادة',
  'Minimum rating': 'الحد الأدنى للتقييم',
  'Experience (years)': 'الخبرة (بالسنوات)',
  'Has available timings': 'لديه أوقات متاحة',
  'Blue tick only': 'العلامة الزرقاء فقط',
  'Clear filters': 'مسح عوامل التصفية',
  'Search name, course, subject or language...':
      'ابحث بالاسم أو الدورة أو المادة أو اللغة...',
  'Your teacher account is not approved and active yet. Student requests and teacher chat are unavailable until approval.':
      'لم تتم الموافقة على حساب المعلم وتفعيله بعد. طلبات الطلاب ودردشة المعلم غير متاحة حتى الموافقة.',
  'Reason': 'السبب',
  'MY ACCOUNT': 'حسابي',
  'PAYMENTS': 'المدفوعات',
  'CLASSES': 'الحصص',
  'TEACHER': 'المعلم',
  'SUPPORT': 'الدعم',
  'Teacher account': 'حساب المعلم',
  'Student account': 'حساب الطالب',
  'My Earnings / Withdrawals': 'أرباحي / السحوبات',
  'My Students / New Students': 'طلابي / طلاب جدد',
  'Documents / Verification': 'المستندات / التحقق',
  'Are you sure you want to logout?': 'هل أنت متأكد أنك تريد تسجيل الخروج؟',
  'Next': 'التالي',
  'Save': 'حفظ',
  'Login': 'تسجيل الدخول',
  'Online': 'متصل الآن',
  'Last seen recently': 'آخر ظهور مؤخراً',
  'Last seen today at': 'آخر ظهور اليوم في',
  'Last seen yesterday at': 'آخر ظهور أمس في',
  'Last seen': 'آخر ظهور',
  'Student ID': 'رقم الطالب',
  'Teacher ID': 'رقم المعلم',
  'Role': 'الدور',
  'Studying': 'يدرس',
  'Teaching': 'يدرّس',
  'Age': 'العمر',
  'Country': 'البلد',
  'Language': 'اللغة',
  'Preferred timing': 'الوقت المفضل',
  'Headline': 'العنوان',
  'About': 'نبذة',
  'Experience': 'الخبرة',
  'years': 'سنوات',
  'Teaching languages': 'لغات التدريس',
  'Your local time': 'وقتك المحلي',
  'Their local time': 'وقتهم المحلي',
  'Sent': 'تم الإرسال',
  'Delivered': 'تم التسليم',
  'Read': 'تمت القراءة',
  'Voice message': 'رسالة صوتية',
  'Recording': 'جارٍ التسجيل',
  'tap mic to send': 'اضغط الميكروفون للإرسال',
  'Cancel recording': 'إلغاء التسجيل',
  'Stop and send voice message': 'إيقاف وإرسال الرسالة الصوتية',
  'Microphone permission is needed for voice messages.':
      'إذن الميكروفون مطلوب للرسائل الصوتية.',
  'Voice message sent.': 'تم إرسال الرسالة الصوتية.',
  'Play voice message': 'تشغيل الرسالة الصوتية',
  'Stop voice message': 'إيقاف الرسالة الصوتية',
  'Voice message could not be played.': 'تعذر تشغيل الرسالة الصوتية.',
  'Send message': 'إرسال الرسالة',
  'No file selected.': 'لم يتم اختيار ملف.',
  'Photo sent.': 'تم إرسال الصورة.',
  'File sent.': 'تم إرسال الملف.',
  'Arabic Language': 'اللغة العربية',
  'Select all that apply — Tarjuma/Tafseer teachers can also select Quran and Arabic Language.':
      'اختر كل ما ينطبق — يمكن لمعلمي الترجمة والتفسير اختيار القرآن واللغة العربية أيضاً.',
  'Theme': 'المظهر',
  'Light': 'فاتح',
  'Dark': 'داكن',
  'System': 'حسب النظام',
  'Light, dark or follow your phone': 'فاتح أو داكن أو حسب هاتفك',
  'Announcements': 'الإعلانات',
  'No announcements yet.': 'لا توجد إعلانات بعد.',
  'Academy announcements will appear here.': 'ستظهر إعلانات الأكاديمية هنا.',
  'For teachers': 'للمعلمين',
  'For students': 'للطلاب',
  'For everyone': 'للجميع',
  'What would you like to study?': 'ماذا تريد أن تدرس؟',
  'Choose one option, then select one or more courses or subjects.':
      'اختر خياراً واحداً، ثم حدّد دورة أو مادة واحدة أو أكثر.',
  'Quran & Islamic Education': 'القرآن والتعليم الإسلامي',
  'Quran, Tajweed, Hifz and Islamic studies':
      'القرآن والتجويد والحفظ والدراسات الإسلامية',
  'School Education': 'التعليم المدرسي',
  'School subjects such as Mathematics, English and Science':
      'مواد مدرسية مثل الرياضيات والإنجليزية والعلوم',
  'Both': 'كلاهما',
  'Quran & Islamic Education and school subjects together':
      'القرآن والتعليم الإسلامي والمواد المدرسية معاً',
  'Please choose what you would like to study first.':
      'يرجى أولاً اختيار ما تريد دراسته.',
  'Select one or more — you can choose 2, 3 or more.':
      'حدّد واحداً أو أكثر — يمكنك اختيار 2 أو 3 أو أكثر.',
  'School subjects': 'المواد المدرسية',
  'Your selected courses / subjects': 'الدورات / المواد التي اخترتها',
  'No course or subject selected yet.': 'لم يتم اختيار دورة أو مادة بعد.',
  'Please choose Quran & Islamic Education, School Education or Both.':
      'يرجى اختيار القرآن والتعليم الإسلامي أو التعليم المدرسي أو كليهما.',
  'Please select at least one course or subject.':
      'يرجى اختيار دورة أو مادة واحدة على الأقل.',
  'Confirm your selection': 'تأكيد اختيارك',
  'Change selection': 'تغيير الاختيار',
  'Study category': 'نوع الدراسة',
  'Courses / subjects wanted': 'الدورات / المواد المطلوبة',
  'The fee is agreed with your teacher after the free trial.':
      'تُتفق الرسوم مع معلمك بعد الحصة التجريبية المجانية.',
  'Set student fee': 'تعيين رسوم الطالب',
  'What the student wants to study': 'ما يريد الطالب دراسته',
  'Confirmed monthly fee (USD \$)': 'الرسوم الشهرية المؤكدة (دولار)',
  'Classes per week': 'الحصص في الأسبوع',
  'Pay fee': 'دفع الرسوم',
  'My fee': 'رسومي',
  'Fee': 'الرسوم',
  'Share Screen': 'مشاركة الشاشة',
  'Stop Sharing': 'إيقاف المشاركة',
  'Camera Off': 'إيقاف الكاميرا',
  'Camera On': 'تشغيل الكاميرا',
  'Add Person': 'إضافة شخص',
  'Share File': 'مشاركة ملف',
  'Switch Camera': 'تبديل الكاميرا',
  'Report': 'إبلاغ',
  'You are sharing your screen': 'أنت تشارك شاشتك',
  'The other person is sharing their screen': 'الشخص الآخر يشارك شاشته',
  'Start on Zoom': 'البدء على Zoom',
  'Join on Zoom': 'الانضمام على Zoom',
  'Zoom class (fallback)': 'حصة Zoom (بديل)',
  'Zoom Setup Guide': 'دليل إعداد Zoom',
  'Connect your own Zoom': 'صِل Zoom الخاص بك',
  'Connect Zoom': 'توصيل Zoom',
  'Update Zoom keys': 'تحديث مفاتيح Zoom',
  'Disconnect my Zoom': 'فصل Zoom الخاص بي',
  'Opening Zoom class…': 'جارٍ فتح حصة Zoom…',
  'Live class': 'الحصة المباشرة',
  'In-app call first — use Zoom if the in-app call does not work.':
      'مكالمة التطبيق أولاً — استخدم Zoom إن لم تعمل.',
  'In-app call first — Zoom fallback below.':
      'مكالمة التطبيق أولاً — بديل Zoom بالأسفل.',
  'If the in-app call does not work, take this same class on Zoom.':
      'إن لم تعمل مكالمة التطبيق، خذ الحصة نفسها على Zoom.',
  'Connect your own Zoom for class fallback.': 'صِل Zoom الخاص بك كبديل للحصة.',
  'Zoom fallback if the in-app call does not work.':
      'بديل Zoom إن لم تعمل مكالمة التطبيق.',
  'Classes run on the in-app video call first. If the in-app call does not work, open the same class in My Classes and tap the Zoom button.':
      'الحصة أولاً في مكالمة التطبيق. إن لم تعمل، افتح الحصة نفسها في My Classes واضغط زر Zoom.',
  'Setup required: Zoom is not connected yet. Connect your own Zoom below, or wait for the academy Zoom account to be connected.':
      'الإعداد مطلوب: Zoom غير متصل بعد. صِل Zoom الخاص بك بالأسفل أو انتظر توصيل حساب الأكاديمية.',
  'Your own Zoom account is connected. Your classes will use it.':
      'حساب Zoom الخاص بك متصل. ستستخدمه حصصك.',
  'The academy Zoom account is connected.': 'حساب Zoom للأكاديمية متصل.',
  'Zoom status could not be checked. Please check your internet and try again.':
      'تعذر التحقق من حالة Zoom. تحقق من الإنترنت وحاول مجدداً.',
  'Your Zoom account is connected.': 'تم توصيل حساب Zoom الخاص بك.',
  'Your Zoom account is disconnected.': 'تم فصل حساب Zoom الخاص بك.',
  'Zoom class could not be opened. Please try again.':
      'تعذر فتح حصة Zoom. حاول مجدداً.',
  'Zoom link is ready but could not be opened on this phone. Please install or update the Zoom app and try again.':
      'رابط Zoom جاهز لكن تعذر فتحه على هذا الهاتف. ثبّت تطبيق Zoom أو حدّثه وحاول مجدداً.',
  'Zoom for your class depends on your teacher or the academy account. Tap Join on Zoom in My Classes — if setup is still required, the app will tell you honestly.':
      'يعتمد Zoom لحصتك على معلمك أو حساب الأكاديمية. اضغط Join on Zoom في My Classes — إن كان الإعداد مطلوباً سيخبرك التطبيق بصراحة.',
  'Paste the three keys from your own Zoom Server-to-Server OAuth app. They are checked with Zoom, stored encrypted on the server and never shown back. Never send them in chat.':
      'الصق المفاتيح الثلاثة من تطبيق Zoom Server-to-Server OAuth الخاص بك. يتم التحقق منها لدى Zoom وحفظها مشفرة على الخادم ولا تظهر مجدداً. لا ترسلها في الدردشة أبداً.',
  'If the in-app call does not work, take this same class on Zoom. Zoom links are created securely by the academy server.':
      'إن لم تعمل مكالمة التطبيق، خذ الحصة نفسها على Zoom. تُنشأ روابط Zoom بأمان بواسطة خادم الأكاديمية.',
  'If the in-app call had a problem, take this class on Zoom.':
      'إن حدثت مشكلة في مكالمة التطبيق، خذ هذه الحصة على Zoom.',
  'Class is not synced yet. Please reopen the app and try again.':
      'الحصة غير متزامنة بعد. أعد فتح التطبيق وحاول مجدداً.',
  'Account ID, Client ID and Client Secret — connect once and each class Zoom meeting is created automatically at that class time.':
      'Account ID وClient ID وClient Secret — صِل مرة واحدة ويُنشأ اجتماع Zoom لكل حصة تلقائياً في وقت الحصة.',
  'If the in-app call does not work, join the same class on Zoom at the class time shown here.':
      'إن لم تعمل مكالمة التطبيق، انضم إلى الحصة نفسها على Zoom في وقت الحصة الظاهر هنا.',
  'Next class': 'الحصة القادمة',
  'No class scheduled yet. Zoom stays here and the class time will show when a class is scheduled.':
      'لا توجد حصة مجدولة بعد. يبقى Zoom هنا وسيظهر وقت الحصة عند جدولة حصة.',
  'Open Zoom': 'فتح Zoom',
  'Each class Zoom meeting is created automatically with that class date, time and duration.':
      'يُنشأ اجتماع Zoom لكل حصة تلقائياً بتاريخ الحصة ووقتها ومدتها.',
  'Zoom could not be reached. Please try again in a few minutes.':
      'تعذر الوصول إلى Zoom. حاول مجدداً بعد بضع دقائق.',
  'Account Approved': 'تمت الموافقة على الحساب',
  'Account Not Approved': 'لم تتم الموافقة على الحساب',
  'Your account is active. Student requests and teacher chat are enabled.':
      'حسابك نشط. طلبات الطلاب ودردشة المعلم مفعّلة.',
  'Public profile visibility is currently off. This does not block student requests or teacher chat.':
      'ظهور الملف العام متوقف حالياً. هذا لا يمنع طلبات الطلاب أو دردشة المعلم.',
  'Documents incomplete': 'المستندات غير مكتملة',
  'Complete and submit your required documents. Student requests and teacher chat will open after approval.':
      'أكمل مستنداتك المطلوبة وأرسلها. ستفتح طلبات الطلاب ودردشة المعلم بعد الموافقة.',
  '24 hours waiting / Account not active': 'الانتظار 24 ساعة / الحساب غير نشط',
  'Approval normally takes up to 24 hours on working days. Document approval and human live chat are closed on Saturday and Sunday. Student requests and teacher chat will open after approval.':
      'تستغرق الموافقة عادة حتى 24 ساعة في أيام العمل. الموافقة على المستندات والدردشة المباشرة مع شخص مغلقتان يومي السبت والأحد. ستفتح طلبات الطلاب ودردشة المعلم بعد الموافقة.',
  'Correction needed': 'يلزم التصحيح',
  'Please correct this document and submit it again.':
      'يرجى تصحيح هذا المستند وإرساله مرة أخرى.',
  'Please check your documents, correct what is needed, and submit again.':
      'يرجى مراجعة مستنداتك وتصحيح ما يلزم ثم الإرسال مرة أخرى.',
  'Student requests and teacher chat will open after approval.':
      'ستفتح طلبات الطلاب ودردشة المعلم بعد الموافقة.',
  'Account not active': 'الحساب غير نشط',
  'Your account is not active. Student requests and teacher chat are unavailable. Please use Support Tickets if you need help.':
      'حسابك غير نشط. طلبات الطلاب ودردشة المعلم غير متاحة. يرجى استخدام تذاكر الدعم إذا احتجت إلى مساعدة.',
  'Your teacher account is not approved and active yet. Student requests are unavailable until approval.':
      'لم تتم الموافقة على حساب المعلم وتفعيله بعد. طلبات الطلاب غير متاحة حتى الموافقة.',
  'Your teacher account is not approved and active yet. Teacher chat is unavailable until approval.':
      'لم تتم الموافقة على حساب المعلم وتفعيله بعد. دردشة المعلم غير متاحة حتى الموافقة.',
  'Granted': 'ممنوحة',
  'Pending': 'قيد الانتظار',
  'Not granted': 'غير ممنوحة',
  'Removed': 'مُزالة',
  'Blue Tick opens only after your account is approved and active.':
      'تفتح العلامة الزرقاء فقط بعد الموافقة على حسابك وتفعيله.',
  'Blue Tick application needs an active Pro or Premium plan, unless a tick is already granted on your account.':
      'يحتاج طلب العلامة الزرقاء إلى خطة Pro أو Premium نشطة، ما لم تكن العلامة ممنوحة بالفعل لحسابك.',
  'Blue Tick application sent.': 'تم إرسال طلب العلامة الزرقاء.',
  'Only an approved and active teacher with an active Pro or Premium plan can apply for a Blue Tick.':
      'يمكن فقط لمعلم تمت الموافقة عليه وحسابه نشط ولديه خطة Pro أو Premium نشطة أن يتقدم للعلامة الزرقاء.',
  'Blue Tick is already granted.': 'العلامة الزرقاء ممنوحة بالفعل.',
  'Blue Tick application is already pending.':
      'طلب العلامة الزرقاء قيد الانتظار بالفعل.',
  'Human live chat is closed on Saturday and Sunday (Pakistan time).':
      'الدردشة المباشرة مع شخص مغلقة يومي السبت والأحد (بتوقيت باكستان).',
  'Built-in support guidance is available here. It is not live AI. Support Tickets remain open, and document approval is also closed on Saturday and Sunday.':
      'إرشادات الدعم المدمجة متاحة هنا. ليست ذكاءً اصطناعياً مباشراً. تبقى تذاكر الدعم مفتوحة، والموافقة على المستندات مغلقة أيضاً يومي السبت والأحد.',
  'Use the built-in support guidance or Support Tickets. The guidance is not live AI. Document approval is also closed on Saturday and Sunday.':
      'استخدم إرشادات الدعم المدمجة أو تذاكر الدعم. الإرشادات ليست ذكاءً اصطناعياً مباشراً. الموافقة على المستندات مغلقة أيضاً يومي السبت والأحد.',
  'Built-in support guidance': 'إرشادات الدعم المدمجة',
  'Live chat closed this weekend.':
      'الدردشة المباشرة مغلقة في نهاية هذا الأسبوع.',
  'Next, verify your email with the 6-digit code.':
      'بعد ذلك، تحقق من بريدك الإلكتروني باستخدام الرمز المكوّن من 6 أرقام.',
  'Complete your documents. Student requests and teacher chat will open after approval.':
      'أكمل مستنداتك. ستفتح طلبات الطلاب ودردشة المعلم بعد الموافقة.',
  'My Documents': 'مستنداتي',
  'National ID card — front scan': 'بطاقة الهوية الوطنية — مسح الوجه الأمامي',
  'National ID card — back scan': 'بطاقة الهوية الوطنية — مسح الوجه الخلفي',
  'Passport scan': 'مسح جواز السفر',
  'Driving licence scan': 'مسح رخصة القيادة',
  'B-Form scan': 'مسح نموذج B',
  'Aalim certificate (required for Tarjuma, Tafseer and other Islamic sciences)':
      'شهادة عالم (مطلوبة للترجمة والتفسير والعلوم الإسلامية الأخرى)',
};
const _extraChinese = {
  // Teacher search filters; Urdu is a spoken/search language only.
  'English': '英语',
  'Arabic': '阿拉伯语',
  'Chinese': '中文',
  'Malay': '马来语',
  'Urdu': '乌尔都语',
  'Spoken language': '授课语言',
  'Course / subject': '课程 / 科目',
  'Minimum rating': '最低评分',
  'Experience (years)': '经验（年）',
  'Has available timings': '有可用时段',
  'Blue tick only': '仅蓝色对勾',
  'Clear filters': '清除筛选',
  'Search name, course, subject or language...': '搜索姓名、课程、科目或语言...',
  'Your teacher account is not approved and active yet. Student requests and teacher chat are unavailable until approval.':
      '您的教师账户尚未获批并激活。批准前学生请求和教师聊天不可用。',
  'Reason': '原因',
  'MY ACCOUNT': '我的账户',
  'PAYMENTS': '付款',
  'CLASSES': '课程',
  'TEACHER': '教师',
  'SUPPORT': '支持',
  'Teacher account': '教师账户',
  'Student account': '学生账户',
  'My Earnings / Withdrawals': '我的收入 / 提现',
  'My Students / New Students': '我的学生 / 新学生',
  'Documents / Verification': '文件 / 验证',
  'Are you sure you want to logout?': '确定要退出登录吗？',
  'Next': '下一步',
  'Save': '保存',
  'Login': '登录',
  'Online': '在线',
  'Last seen recently': '最近在线',
  'Last seen today at': '今天最后在线',
  'Last seen yesterday at': '昨天最后在线',
  'Last seen': '最后在线',
  'Student ID': '学生编号',
  'Teacher ID': '教师编号',
  'Role': '身份',
  'Studying': '正在学习',
  'Teaching': '教授课程',
  'Age': '年龄',
  'Country': '国家',
  'Language': '语言',
  'Preferred timing': '偏好时间',
  'Headline': '简介标题',
  'About': '关于',
  'Experience': '经验',
  'years': '年',
  'Teaching languages': '教学语言',
  'Your local time': '您的当地时间',
  'Their local time': '对方的当地时间',
  'Sent': '已发送',
  'Delivered': '已送达',
  'Read': '已读',
  'Voice message': '语音消息',
  'Recording': '录音中',
  'tap mic to send': '点击麦克风发送',
  'Cancel recording': '取消录音',
  'Stop and send voice message': '停止并发送语音消息',
  'Microphone permission is needed for voice messages.': '语音消息需要麦克风权限。',
  'Voice message sent.': '语音消息已发送。',
  'Play voice message': '播放语音消息',
  'Stop voice message': '停止语音消息',
  'Voice message could not be played.': '无法播放语音消息。',
  'Send message': '发送消息',
  'No file selected.': '未选择文件。',
  'Photo sent.': '照片已发送。',
  'File sent.': '文件已发送。',
  'Arabic Language': '阿拉伯语',
  'Select all that apply — Tarjuma/Tafseer teachers can also select Quran and Arabic Language.':
      '选择所有适用项——翻译/经注教师也可以选择古兰经和阿拉伯语。',
  'Theme': '主题',
  'Light': '浅色',
  'Dark': '深色',
  'System': '跟随系统',
  'Light, dark or follow your phone': '浅色、深色或跟随手机',
  'Announcements': '公告',
  'No announcements yet.': '暂无公告。',
  'Academy announcements will appear here.': '学院公告将显示在这里。',
  'For teachers': '面向教师',
  'For students': '面向学生',
  'For everyone': '面向所有人',
  'What would you like to study?': '您想学习什么？',
  'Choose one option, then select one or more courses or subjects.':
      '请先选择一项，然后选择一门或多门课程或科目。',
  'Quran & Islamic Education': '古兰经与伊斯兰教育',
  'Quran, Tajweed, Hifz and Islamic studies': '古兰经、诵读规则、背诵和伊斯兰研究',
  'School Education': '学校教育',
  'School subjects such as Mathematics, English and Science': '数学、英语和科学等学校科目',
  'Both': '两者都学',
  'Quran & Islamic Education and school subjects together': '古兰经与伊斯兰教育和学校科目一起学',
  'Please choose what you would like to study first.': '请先选择您想学习的内容。',
  'Select one or more — you can choose 2, 3 or more.':
      '可选择一门或多门——可以选择2门、3门或更多。',
  'School subjects': '学校科目',
  'Your selected courses / subjects': '您选择的课程/科目',
  'No course or subject selected yet.': '尚未选择课程或科目。',
  'Please choose Quran & Islamic Education, School Education or Both.':
      '请选择古兰经与伊斯兰教育、学校教育或两者都学。',
  'Please select at least one course or subject.': '请至少选择一门课程或科目。',
  'Confirm your selection': '确认您的选择',
  'Change selection': '更改选择',
  'Study category': '学习类别',
  'Courses / subjects wanted': '想学的课程/科目',
  'The fee is agreed with your teacher after the free trial.': '费用在免费试听后与老师商定。',
  'Set student fee': '设置学生费用',
  'What the student wants to study': '学生想学的内容',
  'Confirmed monthly fee (USD \$)': '确认的月费（美元）',
  'Classes per week': '每周课数',
  'Pay fee': '支付费用',
  'My fee': '我的费用',
  'Fee': '费用',
  'Share Screen': '共享屏幕',
  'Stop Sharing': '停止共享',
  'Camera Off': '关闭摄像头',
  'Camera On': '打开摄像头',
  'Add Person': '添加人员',
  'Share File': '共享文件',
  'Switch Camera': '切换摄像头',
  'Report': '举报',
  'You are sharing your screen': '您正在共享屏幕',
  'The other person is sharing their screen': '对方正在共享屏幕',
  'Start on Zoom': '在 Zoom 开始',
  'Join on Zoom': '在 Zoom 加入',
  'Zoom class (fallback)': 'Zoom 课程（备用）',
  'Zoom Setup Guide': 'Zoom 设置指南',
  'Connect your own Zoom': '连接您自己的 Zoom',
  'Connect Zoom': '连接 Zoom',
  'Update Zoom keys': '更新 Zoom 密钥',
  'Disconnect my Zoom': '断开我的 Zoom',
  'Opening Zoom class…': '正在打开 Zoom 课程…',
  'Live class': '直播课程',
  'In-app call first — use Zoom if the in-app call does not work.':
      '先用应用内通话 — 不行时用 Zoom。',
  'In-app call first — Zoom fallback below.': '先用应用内通话 — 下方是 Zoom 备用。',
  'If the in-app call does not work, take this same class on Zoom.':
      '如果应用内通话不行，在 Zoom 上同一课程。',
  'Connect your own Zoom for class fallback.': '连接您自己的 Zoom 作为课程备用。',
  'Zoom fallback if the in-app call does not work.': '应用内通话不行时的 Zoom 备用。',
  'Classes run on the in-app video call first. If the in-app call does not work, open the same class in My Classes and tap the Zoom button.':
      '课程先在应用内视频通话进行。如果不行，在 My Classes 打开同一课程并点 Zoom 按钮。',
  'Setup required: Zoom is not connected yet. Connect your own Zoom below, or wait for the academy Zoom account to be connected.':
      '需要设置：Zoom 尚未连接。请在下方连接您自己的 Zoom，或等待学院账户连接。',
  'Your own Zoom account is connected. Your classes will use it.':
      '您自己的 Zoom 账户已连接，课程将使用它。',
  'The academy Zoom account is connected.': '学院 Zoom 账户已连接。',
  'Zoom status could not be checked. Please check your internet and try again.':
      '无法检查 Zoom 状态。请检查网络后重试。',
  'Your Zoom account is connected.': '您的 Zoom 账户已连接。',
  'Your Zoom account is disconnected.': '您的 Zoom 账户已断开。',
  'Zoom class could not be opened. Please try again.': '无法打开 Zoom 课程，请重试。',
  'Zoom link is ready but could not be opened on this phone. Please install or update the Zoom app and try again.':
      'Zoom 链接已准备好，但此手机无法打开。请安装或更新 Zoom 应用后重试。',
  'Zoom for your class depends on your teacher or the academy account. Tap Join on Zoom in My Classes — if setup is still required, the app will tell you honestly.':
      '您的课程 Zoom 取决于教师或学院账户。在 My Classes 点 Join on Zoom — 如果仍需设置，应用会如实提示。',
  'Paste the three keys from your own Zoom Server-to-Server OAuth app. They are checked with Zoom, stored encrypted on the server and never shown back. Never send them in chat.':
      '粘贴您自己 Zoom Server-to-Server OAuth 应用的三个密钥。它们会向 Zoom 验证，加密存储在服务器上且不会再显示。切勿在聊天中发送。',
  'If the in-app call does not work, take this same class on Zoom. Zoom links are created securely by the academy server.':
      '如果应用内通话不行，在 Zoom 上同一课程。Zoom 链接由学院服务器安全创建。',
  'If the in-app call had a problem, take this class on Zoom.':
      '如果应用内通话有问题，在 Zoom 上这节课。',
  'Class is not synced yet. Please reopen the app and try again.':
      '课程尚未同步。请重新打开应用后重试。',
  'Account ID, Client ID and Client Secret — connect once and each class Zoom meeting is created automatically at that class time.':
      'Account ID、Client ID 和 Client Secret — 连接一次，每节课的 Zoom 会议都会在该课程时间自动创建。',
  'If the in-app call does not work, join the same class on Zoom at the class time shown here.':
      '如果应用内通话不行，请在此处显示的课程时间在 Zoom 加入同一课程。',
  'Next class': '下一节课',
  'No class scheduled yet. Zoom stays here and the class time will show when a class is scheduled.':
      '尚未安排课程。Zoom 会留在这里，安排课程后会显示课程时间。',
  'Open Zoom': '打开 Zoom',
  'Each class Zoom meeting is created automatically with that class date, time and duration.':
      '每节课的 Zoom 会议都会按该课程的日期、时间和时长自动创建。',
  'Zoom could not be reached. Please try again in a few minutes.':
      '无法连接 Zoom。请过几分钟再试。',
  'Account Approved': '账户已批准',
  'Account Not Approved': '账户未批准',
  'Your account is active. Student requests and teacher chat are enabled.':
      '您的账户已激活。学生请求和教师聊天已启用。',
  'Public profile visibility is currently off. This does not block student requests or teacher chat.':
      '公开资料目前未显示。这不会阻止学生请求或教师聊天。',
  'Documents incomplete': '文件不完整',
  'Complete and submit your required documents. Student requests and teacher chat will open after approval.':
      '请完成并提交所需文件。批准后将开放学生请求和教师聊天。',
  '24 hours waiting / Account not active': '等待 24 小时 / 账户未激活',
  'Approval normally takes up to 24 hours on working days. Document approval and human live chat are closed on Saturday and Sunday. Student requests and teacher chat will open after approval.':
      '工作日批准通常需要最多 24 小时。周六和周日不处理文件批准和真人在线聊天。批准后将开放学生请求和教师聊天。',
  'Correction needed': '需要更正',
  'Please correct this document and submit it again.': '请更正此文件并重新提交。',
  'Please check your documents, correct what is needed, and submit again.':
      '请检查您的文件，更正需要更正的内容，然后重新提交。',
  'Student requests and teacher chat will open after approval.':
      '批准后将开放学生请求和教师聊天。',
  'Account not active': '账户未激活',
  'Your account is not active. Student requests and teacher chat are unavailable. Please use Support Tickets if you need help.':
      '您的账户未激活。学生请求和教师聊天不可用。如需帮助，请使用客服工单。',
  'Your teacher account is not approved and active yet. Student requests are unavailable until approval.':
      '您的教师账户尚未获批并激活。批准前学生请求不可用。',
  'Your teacher account is not approved and active yet. Teacher chat is unavailable until approval.':
      '您的教师账户尚未获批并激活。批准前教师聊天不可用。',
  'Granted': '已授予',
  'Pending': '待处理',
  'Not granted': '未授予',
  'Removed': '已移除',
  'Blue Tick opens only after your account is approved and active.':
      '只有在您的账户获批并激活后，蓝标才会开放。',
  'Blue Tick application needs an active Pro or Premium plan, unless a tick is already granted on your account.':
      '申请蓝标需要有效的 Pro 或 Premium 计划，除非您的账户已经获得蓝标。',
  'Blue Tick application sent.': '蓝标申请已发送。',
  'Only an approved and active teacher with an active Pro or Premium plan can apply for a Blue Tick.':
      '只有账户已获批并激活、且拥有有效 Pro 或 Premium 计划的教师才能申请蓝标。',
  'Blue Tick is already granted.': '蓝标已经授予。',
  'Blue Tick application is already pending.': '蓝标申请已在待处理中。',
  'Human live chat is closed on Saturday and Sunday (Pakistan time).':
      '周六和周日（巴基斯坦时间）真人在线聊天关闭。',
  'Built-in support guidance is available here. It is not live AI. Support Tickets remain open, and document approval is also closed on Saturday and Sunday.':
      '这里提供内置支持指南。它不是实时 AI。客服工单仍然开放，周六和周日也不处理文件批准。',
  'Use the built-in support guidance or Support Tickets. The guidance is not live AI. Document approval is also closed on Saturday and Sunday.':
      '请使用内置支持指南或客服工单。该指南不是实时 AI。周六和周日也不处理文件批准。',
  'Built-in support guidance': '内置支持指南',
  'Live chat closed this weekend.': '本周末在线聊天关闭。',
  'Next, verify your email with the 6-digit code.': '接下来，请使用 6 位数代码验证您的电子邮件。',
  'Complete your documents. Student requests and teacher chat will open after approval.':
      '请完成您的文件。批准后将开放学生请求和教师聊天。',
  'My Documents': '我的文件',
  'National ID card — front scan': '国民身份证 — 正面扫描',
  'National ID card — back scan': '国民身份证 — 背面扫描',
  'Passport scan': '护照扫描',
  'Driving licence scan': '驾驶执照扫描',
  'B-Form scan': 'B 表扫描',
  'Aalim certificate (required for Tarjuma, Tafseer and other Islamic sciences)':
      '阿利姆证书（翻译、经注和其他伊斯兰科学课程需要）',
};
const _extraMalay = {
  // Teacher search filters; Urdu is a spoken/search language only.
  'English': 'Bahasa Inggeris',
  'Arabic': 'Bahasa Arab',
  'Chinese': 'Bahasa Cina',
  'Malay': 'Bahasa Melayu',
  'Urdu': 'Bahasa Urdu',
  'Spoken language': 'Bahasa pertuturan',
  'Course / subject': 'Kursus / subjek',
  'Minimum rating': 'Penilaian minimum',
  'Experience (years)': 'Pengalaman (tahun)',
  'Has available timings': 'Ada masa tersedia',
  'Blue tick only': 'Tanda biru sahaja',
  'Clear filters': 'Kosongkan penapis',
  'Search name, course, subject or language...':
      'Cari nama, kursus, subjek atau bahasa...',
  'Your teacher account is not approved and active yet. Student requests and teacher chat are unavailable until approval.':
      'Akaun guru anda belum diluluskan dan diaktifkan. Permintaan pelajar dan sembang guru tidak tersedia sehingga kelulusan.',
  'Reason': 'Sebab',
  'MY ACCOUNT': 'AKAUN SAYA',
  'PAYMENTS': 'PEMBAYARAN',
  'CLASSES': 'KELAS',
  'TEACHER': 'GURU',
  'SUPPORT': 'SOKONGAN',
  'Teacher account': 'Akaun guru',
  'Student account': 'Akaun pelajar',
  'My Earnings / Withdrawals': 'Pendapatan / Pengeluaran Saya',
  'My Students / New Students': 'Pelajar Saya / Pelajar Baharu',
  'Documents / Verification': 'Dokumen / Pengesahan',
  'Are you sure you want to logout?': 'Adakah anda pasti mahu log keluar?',
  'Next': 'Seterusnya',
  'Save': 'Simpan',
  'Login': 'Log masuk',
  'Online': 'Dalam talian',
  'Last seen recently': 'Terakhir dilihat baru-baru ini',
  'Last seen today at': 'Terakhir dilihat hari ini pada',
  'Last seen yesterday at': 'Terakhir dilihat semalam pada',
  'Last seen': 'Terakhir dilihat',
  'Student ID': 'ID Pelajar',
  'Teacher ID': 'ID Guru',
  'Role': 'Peranan',
  'Studying': 'Sedang belajar',
  'Teaching': 'Mengajar',
  'Age': 'Umur',
  'Country': 'Negara',
  'Language': 'Bahasa',
  'Preferred timing': 'Masa pilihan',
  'Headline': 'Tajuk profil',
  'About': 'Perihal',
  'Experience': 'Pengalaman',
  'years': 'tahun',
  'Teaching languages': 'Bahasa pengajaran',
  'Your local time': 'Masa tempatan anda',
  'Their local time': 'Masa tempatan mereka',
  'Sent': 'Dihantar',
  'Delivered': 'Disampaikan',
  'Read': 'Dibaca',
  'Voice message': 'Mesej suara',
  'Recording': 'Merakam',
  'tap mic to send': 'ketik mikrofon untuk hantar',
  'Cancel recording': 'Batal rakaman',
  'Stop and send voice message': 'Berhenti dan hantar mesej suara',
  'Microphone permission is needed for voice messages.':
      'Kebenaran mikrofon diperlukan untuk mesej suara.',
  'Voice message sent.': 'Mesej suara dihantar.',
  'Play voice message': 'Main mesej suara',
  'Stop voice message': 'Berhenti mesej suara',
  'Voice message could not be played.': 'Mesej suara tidak dapat dimainkan.',
  'Send message': 'Hantar mesej',
  'No file selected.': 'Tiada fail dipilih.',
  'Photo sent.': 'Foto dihantar.',
  'File sent.': 'Fail dihantar.',
  'Arabic Language': 'Bahasa Arab',
  'Select all that apply — Tarjuma/Tafseer teachers can also select Quran and Arabic Language.':
      'Pilih semua yang berkenaan — guru Tarjuma/Tafseer juga boleh memilih Quran dan Bahasa Arab.',
  'Theme': 'Tema',
  'Light': 'Cerah',
  'Dark': 'Gelap',
  'System': 'Sistem',
  'Light, dark or follow your phone': 'Cerah, gelap atau ikut telefon anda',
  'Announcements': 'Pengumuman',
  'No announcements yet.': 'Belum ada pengumuman.',
  'Academy announcements will appear here.':
      'Pengumuman akademi akan dipaparkan di sini.',
  'For teachers': 'Untuk guru',
  'For students': 'Untuk pelajar',
  'For everyone': 'Untuk semua',
  'What would you like to study?': 'Apakah yang anda ingin pelajari?',
  'Choose one option, then select one or more courses or subjects.':
      'Pilih satu pilihan, kemudian pilih satu atau lebih kursus atau subjek.',
  'Quran & Islamic Education': 'Pendidikan Al-Quran & Islam',
  'Quran, Tajweed, Hifz and Islamic studies':
      'Al-Quran, Tajwid, Hafazan dan Pengajian Islam',
  'School Education': 'Pendidikan Sekolah',
  'School subjects such as Mathematics, English and Science':
      'Subjek sekolah seperti Matematik, Bahasa Inggeris dan Sains',
  'Both': 'Kedua-duanya',
  'Quran & Islamic Education and school subjects together':
      'Pendidikan Al-Quran & Islam dan subjek sekolah bersama',
  'Please choose what you would like to study first.':
      'Sila pilih dahulu apa yang anda ingin pelajari.',
  'Select one or more — you can choose 2, 3 or more.':
      'Pilih satu atau lebih — anda boleh memilih 2, 3 atau lebih.',
  'School subjects': 'Subjek sekolah',
  'Your selected courses / subjects': 'Kursus / subjek pilihan anda',
  'No course or subject selected yet.': 'Belum ada kursus atau subjek dipilih.',
  'Please choose Quran & Islamic Education, School Education or Both.':
      'Sila pilih Pendidikan Al-Quran & Islam, Pendidikan Sekolah atau Kedua-duanya.',
  'Please select at least one course or subject.':
      'Sila pilih sekurang-kurangnya satu kursus atau subjek.',
  'Confirm your selection': 'Sahkan pilihan anda',
  'Change selection': 'Tukar pilihan',
  'Study category': 'Kategori pengajian',
  'Courses / subjects wanted': 'Kursus / subjek yang dikehendaki',
  'The fee is agreed with your teacher after the free trial.':
      'Yuran dipersetujui dengan guru anda selepas percubaan percuma.',
  'Set student fee': 'Tetapkan yuran pelajar',
  'What the student wants to study': 'Apa yang pelajar ingin pelajari',
  'Confirmed monthly fee (USD \$)': 'Yuran bulanan yang disahkan (USD)',
  'Classes per week': 'Kelas seminggu',
  'Pay fee': 'Bayar yuran',
  'My fee': 'Yuran saya',
  'Fee': 'Yuran',
  'Share Screen': 'Kongsi Skrin',
  'Stop Sharing': 'Henti Kongsi',
  'Camera Off': 'Kamera Mati',
  'Camera On': 'Kamera Hidup',
  'Add Person': 'Tambah Orang',
  'Share File': 'Kongsi Fail',
  'Switch Camera': 'Tukar Kamera',
  'Report': 'Lapor',
  'You are sharing your screen': 'Anda sedang berkongsi skrin',
  'The other person is sharing their screen':
      'Orang lain sedang berkongsi skrin',
  'Start on Zoom': 'Mula di Zoom',
  'Join on Zoom': 'Sertai di Zoom',
  'Zoom class (fallback)': 'Kelas Zoom (sandaran)',
  'Zoom Setup Guide': 'Panduan Persediaan Zoom',
  'Connect your own Zoom': 'Sambungkan Zoom anda',
  'Connect Zoom': 'Sambung Zoom',
  'Update Zoom keys': 'Kemas kini kunci Zoom',
  'Disconnect my Zoom': 'Putuskan Zoom saya',
  'Opening Zoom class…': 'Membuka kelas Zoom…',
  'Live class': 'Kelas langsung',
  'In-app call first — use Zoom if the in-app call does not work.':
      'Panggilan aplikasi dahulu — guna Zoom jika tidak boleh.',
  'In-app call first — Zoom fallback below.':
      'Panggilan aplikasi dahulu — sandaran Zoom di bawah.',
  'If the in-app call does not work, take this same class on Zoom.':
      'Jika panggilan aplikasi tidak boleh, ambil kelas yang sama di Zoom.',
  'Connect your own Zoom for class fallback.':
      'Sambungkan Zoom anda untuk sandaran kelas.',
  'Zoom fallback if the in-app call does not work.':
      'Sandaran Zoom jika panggilan aplikasi tidak boleh.',
  'Classes run on the in-app video call first. If the in-app call does not work, open the same class in My Classes and tap the Zoom button.':
      'Kelas dalam panggilan video aplikasi dahulu. Jika tidak boleh, buka kelas yang sama dalam My Classes dan ketik butang Zoom.',
  'Setup required: Zoom is not connected yet. Connect your own Zoom below, or wait for the academy Zoom account to be connected.':
      'Persediaan diperlukan: Zoom belum disambungkan. Sambungkan Zoom anda di bawah, atau tunggu akaun akademi.',
  'Your own Zoom account is connected. Your classes will use it.':
      'Akaun Zoom anda disambungkan. Kelas anda akan menggunakannya.',
  'The academy Zoom account is connected.': 'Akaun Zoom akademi disambungkan.',
  'Zoom status could not be checked. Please check your internet and try again.':
      'Status Zoom tidak dapat disemak. Semak internet dan cuba lagi.',
  'Your Zoom account is connected.': 'Akaun Zoom anda disambungkan.',
  'Your Zoom account is disconnected.': 'Akaun Zoom anda diputuskan.',
  'Zoom class could not be opened. Please try again.':
      'Kelas Zoom tidak dapat dibuka. Cuba lagi.',
  'Zoom link is ready but could not be opened on this phone. Please install or update the Zoom app and try again.':
      'Pautan Zoom sudah sedia tetapi tidak dapat dibuka di telefon ini. Pasang atau kemas kini aplikasi Zoom dan cuba lagi.',
  'Zoom for your class depends on your teacher or the academy account. Tap Join on Zoom in My Classes — if setup is still required, the app will tell you honestly.':
      'Zoom kelas anda bergantung pada guru atau akaun akademi. Ketik Join on Zoom dalam My Classes — jika persediaan masih diperlukan, aplikasi akan memberitahu dengan jujur.',
  'Paste the three keys from your own Zoom Server-to-Server OAuth app. They are checked with Zoom, stored encrypted on the server and never shown back. Never send them in chat.':
      'Tampal tiga kunci daripada aplikasi Zoom Server-to-Server OAuth anda. Ia disemak dengan Zoom, disimpan disulitkan di pelayan dan tidak ditunjukkan semula. Jangan hantar dalam sembang.',
  'If the in-app call does not work, take this same class on Zoom. Zoom links are created securely by the academy server.':
      'Jika panggilan aplikasi tidak boleh, ambil kelas yang sama di Zoom. Pautan Zoom dicipta dengan selamat oleh pelayan akademi.',
  'If the in-app call had a problem, take this class on Zoom.':
      'Jika panggilan aplikasi ada masalah, ambil kelas ini di Zoom.',
  'Class is not synced yet. Please reopen the app and try again.':
      'Kelas belum disegerakkan. Buka semula aplikasi dan cuba lagi.',
  'Account ID, Client ID and Client Secret — connect once and each class Zoom meeting is created automatically at that class time.':
      'Account ID, Client ID dan Client Secret — sambung sekali dan mesyuarat Zoom setiap kelas dicipta secara automatik pada masa kelas itu.',
  'If the in-app call does not work, join the same class on Zoom at the class time shown here.':
      'Jika panggilan aplikasi tidak boleh, sertai kelas yang sama di Zoom pada masa kelas yang ditunjukkan di sini.',
  'Next class': 'Kelas seterusnya',
  'No class scheduled yet. Zoom stays here and the class time will show when a class is scheduled.':
      'Tiada kelas dijadualkan lagi. Zoom kekal di sini dan masa kelas akan ditunjukkan apabila kelas dijadualkan.',
  'Open Zoom': 'Buka Zoom',
  'Each class Zoom meeting is created automatically with that class date, time and duration.':
      'Mesyuarat Zoom setiap kelas dicipta secara automatik dengan tarikh, masa dan tempoh kelas itu.',
  'Zoom could not be reached. Please try again in a few minutes.':
      'Zoom tidak dapat dicapai. Cuba lagi dalam beberapa minit.',
  'Account Approved': 'Akaun Diluluskan',
  'Account Not Approved': 'Akaun Tidak Diluluskan',
  'Your account is active. Student requests and teacher chat are enabled.':
      'Akaun anda aktif. Permintaan pelajar dan sembang guru didayakan.',
  'Public profile visibility is currently off. This does not block student requests or teacher chat.':
      'Keterlihatan profil awam kini dimatikan. Ini tidak menyekat permintaan pelajar atau sembang guru.',
  'Documents incomplete': 'Dokumen tidak lengkap',
  'Complete and submit your required documents. Student requests and teacher chat will open after approval.':
      'Lengkapkan dan hantar dokumen yang diperlukan. Permintaan pelajar dan sembang guru akan dibuka selepas kelulusan.',
  '24 hours waiting / Account not active':
      'Menunggu 24 jam / Akaun tidak aktif',
  'Approval normally takes up to 24 hours on working days. Document approval and human live chat are closed on Saturday and Sunday. Student requests and teacher chat will open after approval.':
      'Kelulusan biasanya mengambil masa sehingga 24 jam pada hari bekerja. Kelulusan dokumen dan sembang langsung dengan manusia ditutup pada Sabtu dan Ahad. Permintaan pelajar dan sembang guru akan dibuka selepas kelulusan.',
  'Correction needed': 'Pembetulan diperlukan',
  'Please correct this document and submit it again.':
      'Sila betulkan dokumen ini dan hantar semula.',
  'Please check your documents, correct what is needed, and submit again.':
      'Sila semak dokumen anda, betulkan yang perlu, dan hantar semula.',
  'Student requests and teacher chat will open after approval.':
      'Permintaan pelajar dan sembang guru akan dibuka selepas kelulusan.',
  'Account not active': 'Akaun tidak aktif',
  'Your account is not active. Student requests and teacher chat are unavailable. Please use Support Tickets if you need help.':
      'Akaun anda tidak aktif. Permintaan pelajar dan sembang guru tidak tersedia. Sila gunakan Tiket Sokongan jika anda memerlukan bantuan.',
  'Your teacher account is not approved and active yet. Student requests are unavailable until approval.':
      'Akaun guru anda belum diluluskan dan diaktifkan. Permintaan pelajar tidak tersedia sehingga kelulusan.',
  'Your teacher account is not approved and active yet. Teacher chat is unavailable until approval.':
      'Akaun guru anda belum diluluskan dan diaktifkan. Sembang guru tidak tersedia sehingga kelulusan.',
  'Granted': 'Diberikan',
  'Pending': 'Menunggu',
  'Not granted': 'Tidak diberikan',
  'Removed': 'Dialih keluar',
  'Blue Tick opens only after your account is approved and active.':
      'Tanda Biru hanya dibuka selepas akaun anda diluluskan dan aktif.',
  'Blue Tick application needs an active Pro or Premium plan, unless a tick is already granted on your account.':
      'Permohonan Tanda Biru memerlukan pelan Pro atau Premium yang aktif, kecuali tanda sudah diberikan pada akaun anda.',
  'Blue Tick application sent.': 'Permohonan Tanda Biru telah dihantar.',
  'Only an approved and active teacher with an active Pro or Premium plan can apply for a Blue Tick.':
      'Hanya guru yang diluluskan dan aktif dengan pelan Pro atau Premium yang aktif boleh memohon Tanda Biru.',
  'Blue Tick is already granted.': 'Tanda Biru sudah diberikan.',
  'Blue Tick application is already pending.':
      'Permohonan Tanda Biru sudah menunggu.',
  'Human live chat is closed on Saturday and Sunday (Pakistan time).':
      'Sembang langsung dengan manusia ditutup pada Sabtu dan Ahad (waktu Pakistan).',
  'Built-in support guidance is available here. It is not live AI. Support Tickets remain open, and document approval is also closed on Saturday and Sunday.':
      'Panduan sokongan terbina dalam tersedia di sini. Ia bukan AI langsung. Tiket Sokongan kekal dibuka, dan kelulusan dokumen juga ditutup pada Sabtu dan Ahad.',
  'Use the built-in support guidance or Support Tickets. The guidance is not live AI. Document approval is also closed on Saturday and Sunday.':
      'Gunakan panduan sokongan terbina dalam atau Tiket Sokongan. Panduan itu bukan AI langsung. Kelulusan dokumen juga ditutup pada Sabtu dan Ahad.',
  'Built-in support guidance': 'Panduan sokongan terbina dalam',
  'Live chat closed this weekend.':
      'Sembang langsung ditutup hujung minggu ini.',
  'Next, verify your email with the 6-digit code.':
      'Seterusnya, sahkan e-mel anda dengan kod 6 digit.',
  'Complete your documents. Student requests and teacher chat will open after approval.':
      'Lengkapkan dokumen anda. Permintaan pelajar dan sembang guru akan dibuka selepas kelulusan.',
  'My Documents': 'Dokumen Saya',
  'National ID card — front scan':
      'Kad pengenalan kebangsaan — imbasan hadapan',
  'National ID card — back scan':
      'Kad pengenalan kebangsaan — imbasan belakang',
  'Passport scan': 'Imbasan pasport',
  'Driving licence scan': 'Imbasan lesen memandu',
  'B-Form scan': 'Imbasan B-Form',
  'Aalim certificate (required for Tarjuma, Tafseer and other Islamic sciences)':
      'Sijil Aalim (diperlukan untuk Tarjuma, Tafseer dan sains Islam lain)',
};

/// Translate an English UI string into the selected language.
/// Unknown strings (names, user content, long policy text) pass through.
String tr(String source) {
  final language = appLanguage.value;
  if (language == 'English' || source.isEmpty) return source;
  final dict = _dictionaryFor(language);
  final exact = dict[source];
  if (exact != null) return exact;
  // Dynamic strings (interpolated values): translate known fragments,
  // longest first, leaving names/numbers untouched.
  var out = source;
  for (final fragment in _fragments) {
    final translated = dict[fragment];
    if (translated != null && out.contains(fragment)) {
      out = out.replaceAll(fragment, translated);
    }
  }
  return out;
}

const _fragments = [
  'Please log in.',
  'Classes attended',
  'Not held',
  'Monthly fee',
  'Points balance',
  'Daily free reward',
  'messages remaining',
  'Message teacher',
  'Support Tickets',
  'Points Wallet',
  'Browse Teachers',
  'My Classes',
  'My Students',
  'My Profile',
  'Settings',
  'Notifications',
  'Attendance',
  'Classes',
  'Students',
  'Teachers',
  'Teacher',
  'Student',
  'Chat',
  'Home',
  'Profile',
  'Points',
  'Cancel',
  'Confirm',
  'Save',
  'Next',
  'Logout',
  'View',
  'All',
];
