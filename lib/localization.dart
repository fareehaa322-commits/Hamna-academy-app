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
