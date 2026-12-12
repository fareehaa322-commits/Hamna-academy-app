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
};
const _extraChinese = {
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
};
const _extraMalay = {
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
