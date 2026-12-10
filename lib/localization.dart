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
  'MY ACCOUNT': 'حسابي', 'PAYMENTS': 'المدفوعات', 'CLASSES': 'الحصص',
  'TEACHER': 'المعلم', 'SUPPORT': 'الدعم',
  'Teacher account': 'حساب المعلم', 'Student account': 'حساب الطالب',
  'My Earnings / Withdrawals': 'أرباحي / السحوبات',
  'My Students / New Students': 'طلابي / طلاب جدد',
  'Documents / Verification': 'المستندات / التحقق',
  'Are you sure you want to logout?': 'هل أنت متأكد أنك تريد تسجيل الخروج؟',
  'Next': 'التالي', 'Save': 'حفظ', 'Login': 'تسجيل الدخول',
  'Online': 'متصل الآن', 'Last seen recently': 'آخر ظهور مؤخراً',
  'Last seen today at': 'آخر ظهور اليوم في', 'Last seen yesterday at': 'آخر ظهور أمس في',
  'Last seen': 'آخر ظهور', 'Student ID': 'رقم الطالب', 'Teacher ID': 'رقم المعلم',
  'Role': 'الدور', 'Studying': 'يدرس', 'Teaching': 'يدرّس', 'Age': 'العمر',
  'Country': 'البلد', 'Language': 'اللغة', 'Preferred timing': 'الوقت المفضل',
  'Headline': 'العنوان', 'About': 'نبذة', 'Experience': 'الخبرة', 'years': 'سنوات',
  'Teaching languages': 'لغات التدريس', 'Your local time': 'وقتك المحلي',
  'Their local time': 'وقتهم المحلي', 'Sent': 'تم الإرسال', 'Delivered': 'تم التسليم', 'Read': 'تمت القراءة',
};
const _extraChinese = {
  'MY ACCOUNT': '我的账户', 'PAYMENTS': '付款', 'CLASSES': '课程',
  'TEACHER': '教师', 'SUPPORT': '支持',
  'Teacher account': '教师账户', 'Student account': '学生账户',
  'My Earnings / Withdrawals': '我的收入 / 提现',
  'My Students / New Students': '我的学生 / 新学生',
  'Documents / Verification': '文件 / 验证',
  'Are you sure you want to logout?': '确定要退出登录吗？',
  'Next': '下一步', 'Save': '保存', 'Login': '登录',
  'Online': '在线', 'Last seen recently': '最近在线',
  'Last seen today at': '今天最后在线', 'Last seen yesterday at': '昨天最后在线',
  'Last seen': '最后在线', 'Student ID': '学生编号', 'Teacher ID': '教师编号',
  'Role': '身份', 'Studying': '正在学习', 'Teaching': '教授课程', 'Age': '年龄',
  'Country': '国家', 'Language': '语言', 'Preferred timing': '偏好时间',
  'Headline': '简介标题', 'About': '关于', 'Experience': '经验', 'years': '年',
  'Teaching languages': '教学语言', 'Your local time': '您的当地时间',
  'Their local time': '对方的当地时间', 'Sent': '已发送', 'Delivered': '已送达', 'Read': '已读',
};
const _extraMalay = {
  'MY ACCOUNT': 'AKAUN SAYA', 'PAYMENTS': 'PEMBAYARAN', 'CLASSES': 'KELAS',
  'TEACHER': 'GURU', 'SUPPORT': 'SOKONGAN',
  'Teacher account': 'Akaun guru', 'Student account': 'Akaun pelajar',
  'My Earnings / Withdrawals': 'Pendapatan / Pengeluaran Saya',
  'My Students / New Students': 'Pelajar Saya / Pelajar Baharu',
  'Documents / Verification': 'Dokumen / Pengesahan',
  'Are you sure you want to logout?': 'Adakah anda pasti mahu log keluar?',
  'Next': 'Seterusnya', 'Save': 'Simpan', 'Login': 'Log masuk',
  'Online': 'Dalam talian', 'Last seen recently': 'Terakhir dilihat baru-baru ini',
  'Last seen today at': 'Terakhir dilihat hari ini pada', 'Last seen yesterday at': 'Terakhir dilihat semalam pada',
  'Last seen': 'Terakhir dilihat', 'Student ID': 'ID Pelajar', 'Teacher ID': 'ID Guru',
  'Role': 'Peranan', 'Studying': 'Sedang belajar', 'Teaching': 'Mengajar', 'Age': 'Umur',
  'Country': 'Negara', 'Language': 'Bahasa', 'Preferred timing': 'Masa pilihan',
  'Headline': 'Tajuk profil', 'About': 'Perihal', 'Experience': 'Pengalaman', 'years': 'tahun',
  'Teaching languages': 'Bahasa pengajaran', 'Your local time': 'Masa tempatan anda',
  'Their local time': 'Masa tempatan mereka', 'Sent': 'Dihantar', 'Delivered': 'Disampaikan', 'Read': 'Dibaca',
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
