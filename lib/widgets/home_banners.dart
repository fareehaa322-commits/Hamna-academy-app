// Rotating home banners: a separate set for teachers and for students,
// in the user's selected language (only the app's 4 languages:
// English, Arabic, Chinese, Malay). Auto-rotates, swipeable, with dots.
//
// MONEY HOLD: no commission percent and no referral/bonus amount is
// promised here. The teacher share and any student referral bonus are
// set by the academy (backend settings) and shown in Earnings / the
// app only once the academy has set them.
import 'dart:async';

import 'package:flutter/material.dart';

import '../localization.dart';
import '../models.dart';
import '../theme.dart';

class BannerCopy {
  final IconData icon;
  final String title;
  final String body;

  /// True for the banner that also shows the user's own referral code.
  final bool showsReferralCode;
  const BannerCopy(
    this.icon,
    this.title,
    this.body, {
    this.showsReferralCode = false,
  });
}

const _teacherIcons = [
  Icons.card_giftcard_outlined,
  Icons.payments_outlined,
  Icons.verified_outlined,
  Icons.chat_bubble_outline,
  Icons.people_outline,
];
const _studentIcons = [
  Icons.school_outlined,
  Icons.video_call_outlined,
  Icons.menu_book_outlined,
  Icons.card_giftcard_outlined,
  Icons.schedule_outlined,
];

// (title, body) per banner, per language. Keep the 4 languages in the
// same order so banner i means the same thing in every language.
const _teacherText = <String, List<(String, String)>>{
  'English': [
    (
      'Your referral code',
      'Share your code with a new student. When they join with it, the referral is recorded on your account.',
    ),
    (
      'How earning works',
      'Students pay their fee in the app. Your share is set by the academy and shown in Earnings before payout.',
    ),
    (
      'Documents & blue tick',
      'Complete your documents and face verification. The blue tick appears only after academy approval.',
    ),
    (
      'Points & chat',
      'Use chat points to message students in the app, and reply promptly to keep the conversation open.',
    ),
    (
      'New students every day',
      'Student profiles rotate daily. Check New Students and send requests within your plan.',
    ),
  ],
  'Arabic': [
    (
      'رمز الإحالة الخاص بك',
      'شارك رمزك مع طالب جديد. عند انضمامه به، تُسجَّل الإحالة في حسابك.',
    ),
    (
      'كيف تعمل الأرباح',
      'يدفع الطلاب رسومهم في التطبيق. تُحدِّد الأكاديمية حصتك وتظهر في قسم الأرباح قبل الدفع.',
    ),
    (
      'المستندات والعلامة الزرقاء',
      'أكمل مستنداتك والتحقق من الوجه. تظهر العلامة الزرقاء فقط بعد موافقة الأكاديمية.',
    ),
    (
      'النقاط والمحادثة',
      'استخدم نقاط المحادثة لمراسلة الطلاب في التطبيق، ورد بسرعة لإبقاء المحادثة مفتوحة.',
    ),
    (
      'طلاب جدد كل يوم',
      'تتناوب ملفات الطلاب يومياً. تحقق من الطلاب الجدد وأرسل الطلبات ضمن خطتك.',
    ),
  ],
  'Chinese': [
    ('您的推荐码', '把您的推荐码分享给新学生。他们用此码加入时，推荐会记录在您的账户中。'),
    ('收入如何运作', '学生在应用内支付学费。您的份额由学院设定，并在付款前显示在“收入”中。'),
    ('文件与蓝标', '完成您的文件和人脸验证。蓝标只会在学院批准后显示。'),
    ('积分与聊天', '使用聊天积分在应用内联系学生，并及时回复以保持对话开启。'),
    ('每天都有新学生', '学生资料每天轮换。查看“新学生”，在您的套餐范围内发送请求。'),
  ],
  'Malay': [
    (
      'Kod rujukan anda',
      'Kongsikan kod anda dengan pelajar baharu. Apabila mereka menyertai dengan kod itu, rujukan direkodkan pada akaun anda.',
    ),
    (
      'Cara pendapatan berfungsi',
      'Pelajar membayar yuran dalam aplikasi. Bahagian anda ditetapkan oleh akademi dan ditunjukkan dalam Pendapatan sebelum bayaran.',
    ),
    (
      'Dokumen & tanda biru',
      'Lengkapkan dokumen dan pengesahan wajah anda. Tanda biru hanya muncul selepas kelulusan akademi.',
    ),
    (
      'Mata & sembang',
      'Gunakan mata sembang untuk menghantar mesej kepada pelajar dalam aplikasi, dan balas dengan segera.',
    ),
    (
      'Pelajar baharu setiap hari',
      'Profil pelajar bergilir setiap hari. Semak Pelajar Baharu dan hantar permintaan dalam pelan anda.',
    ),
  ],
};

const _studentText = <String, List<(String, String)>>{
  'English': [
    (
      'First class free',
      'Book a free trial class, meet your teacher, and only then choose a plan.',
    ),
    (
      'Live 1-on-1 classes',
      'Personal live classes in the app, with attendance and progress you can see.',
    ),
    (
      'Courses for every level',
      'Noorani Qaida, Nazra, Tajweed, Hifz, Islamic Studies and Arabic Language.',
    ),
    (
      'Your referral code',
      'Share your code with family and friends. Their joining is recorded; any bonus is set by the academy and shown in the app if enabled.',
    ),
    (
      'Learn in your own time',
      'Verified teachers, class times in your local time, and reminders before class.',
    ),
  ],
  'Arabic': [
    (
      'الحصة الأولى مجاناً',
      'احجز حصة تجريبية مجانية، وتعرّف على معلمك، ثم اختر الخطة.',
    ),
    (
      'حصص مباشرة فردية',
      'حصص مباشرة شخصية في التطبيق، مع حضور وتقدّم يمكنك رؤيتهما.',
    ),
    (
      'دورات لكل المستويات',
      'القاعدة النورانية، الناظرة، التجويد، الحفظ، الدراسات الإسلامية واللغة العربية.',
    ),
    (
      'رمز الإحالة الخاص بك',
      'شارك رمزك مع العائلة والأصدقاء. يُسجَّل انضمامهم؛ وأي مكافأة تُحدِّدها الأكاديمية وتظهر في التطبيق إذا فُعِّلت.',
    ),
    (
      'تعلّم في وقتك',
      'معلمون موثّقون، وأوقات حصص بتوقيتك المحلي، وتذكيرات قبل الحصة.',
    ),
  ],
  'Chinese': [
    ('第一节课免费', '预约免费试听课，先认识您的老师，然后再选择套餐。'),
    ('一对一直播课程', '应用内的个人直播课程，出勤和进度一目了然。'),
    ('适合每个水平的课程', 'Noorani Qaida、Nazra、Tajweed、Hifz、伊斯兰研究和阿拉伯语。'),
    ('您的推荐码', '把您的推荐码分享给家人和朋友。他们的加入会被记录；任何奖励由学院设定，启用后会显示在应用中。'),
    ('按您的时间学习', '经过验证的老师、按您当地时间显示的课程时间，以及课前提醒。'),
  ],
  'Malay': [
    (
      'Kelas pertama percuma',
      'Tempah kelas percubaan percuma, kenali guru anda, kemudian pilih pelan.',
    ),
    (
      'Kelas langsung 1-ke-1',
      'Kelas langsung peribadi dalam aplikasi, dengan kehadiran dan kemajuan yang boleh anda lihat.',
    ),
    (
      'Kursus untuk setiap tahap',
      'Noorani Qaida, Nazra, Tajweed, Hifz, Pengajian Islam dan Bahasa Arab.',
    ),
    (
      'Kod rujukan anda',
      'Kongsikan kod anda dengan keluarga dan rakan. Penyertaan mereka direkodkan; sebarang bonus ditetapkan oleh akademi dan ditunjukkan dalam aplikasi jika diaktifkan.',
    ),
    (
      'Belajar mengikut masa anda',
      'Guru yang disahkan, masa kelas dalam masa tempatan anda, dan peringatan sebelum kelas.',
    ),
  ],
};

List<BannerCopy> bannersFor(Role role, String language) {
  final lang = kAppLanguages.contains(language) ? language : 'English';
  final teacher = role == Role.teacher;
  final text = (teacher ? _teacherText : _studentText)[lang]!;
  final icons = teacher ? _teacherIcons : _studentIcons;
  return [
    for (var i = 0; i < text.length; i++)
      BannerCopy(
        icons[i],
        text[i].$1,
        text[i].$2,
        // Teacher banner 1 and student banner 4 carry the code.
        showsReferralCode: teacher ? i == 0 : i == 3,
      ),
  ];
}

/// Auto-rotating, swipeable banner carousel with dots.
class HomeBanners extends StatefulWidget {
  final Role role;

  /// The signed-in user's own referral code ('' while not assigned yet).
  final String referralCode;
  const HomeBanners({super.key, required this.role, this.referralCode = ''});

  @override
  State<HomeBanners> createState() => _HomeBannersState();
}

class _HomeBannersState extends State<HomeBanners> {
  final _controller = PageController();
  Timer? _timer;
  int _page = 0;
  static const _interval = Duration(seconds: 4);

  @override
  void initState() {
    super.initState();
    _restartTimer();
  }

  void _restartTimer() {
    _timer?.cancel();
    _timer = Timer.periodic(_interval, (_) {
      if (!mounted || !_controller.hasClients) return;
      final count = bannersFor(widget.role, appLanguage.value).length;
      _controller.animateToPage(
        (_page + 1) % count,
        duration: const Duration(milliseconds: 400),
        curve: Curves.easeOut,
      );
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<String>(
      valueListenable: appLanguage,
      builder: (context, language, _) {
        final banners = bannersFor(widget.role, language);
        return Column(
          children: [
            SizedBox(
              height: 150,
              child: PageView.builder(
                controller: _controller,
                itemCount: banners.length,
                onPageChanged: (i) {
                  setState(() => _page = i);
                  _restartTimer(); // a swipe gets a full interval
                },
                itemBuilder: (context, i) => _bannerCard(banners[i]),
              ),
            ),
            const SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                for (var i = 0; i < banners.length; i++)
                  GestureDetector(
                    onTap: () {
                      _restartTimer();
                      _controller.animateToPage(
                        i,
                        duration: const Duration(milliseconds: 300),
                        curve: Curves.easeOut,
                      );
                    },
                    child: Container(
                      width: i == _page ? 20 : 8,
                      height: 8,
                      margin: const EdgeInsets.symmetric(horizontal: 3),
                      decoration: BoxDecoration(
                        color: i == _page
                            ? HamnaColors.gold
                            : HamnaColors.cardBorder,
                        borderRadius: BorderRadius.circular(4),
                      ),
                    ),
                  ),
              ],
            ),
          ],
        );
      },
    );
  }

  Widget _bannerCard(BannerCopy banner) {
    final code = widget.referralCode.trim();
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.symmetric(horizontal: 2),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: HamnaColors.heroGradient,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: HamnaColors.gold.withValues(alpha: 0.55)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: HamnaColors.gold.withValues(alpha: 0.18),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Icon(banner.icon, color: HamnaColors.goldLight, size: 26),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  banner.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 17,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 4),
                Flexible(
                  child: Text(
                    banner.body,
                    style: const TextStyle(
                      color: Colors.white70,
                      fontSize: 13,
                      height: 1.3,
                    ),
                  ),
                ),
                if (banner.showsReferralCode && code.isNotEmpty) ...[
                  const SizedBox(height: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 4,
                    ),
                    decoration: BoxDecoration(
                      color: HamnaColors.gold,
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: SelectableText(
                      code,
                      style: const TextStyle(
                        color: HamnaColors.greenDeep,
                        fontSize: 13,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 1.2,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}
