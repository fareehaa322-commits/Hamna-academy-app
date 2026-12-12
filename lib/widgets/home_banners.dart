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
      'Profiles rotate daily. Students may choose Quran & Islamic Education, school subjects, or both — check New Students.',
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
      'تتناوب الملفات يومياً. قد يختار الطلاب القرآن والتعليم الإسلامي أو المواد المدرسية أو كليهما — تحقق من الطلاب الجدد.',
    ),
  ],
  'Chinese': [
    ('您的推荐码', '把您的推荐码分享给新学生。他们用此码加入时，推荐会记录在您的账户中。'),
    ('收入如何运作', '学生在应用内支付学费。您的份额由学院设定，并在付款前显示在“收入”中。'),
    ('文件与蓝标', '完成您的文件和人脸验证。蓝标只会在学院批准后显示。'),
    ('积分与聊天', '使用聊天积分在应用内联系学生，并及时回复以保持对话开启。'),
    ('每天都有新学生', '资料每天轮换。学生可选择古兰经与伊斯兰教育、学校科目，或两者都学——请查看“新学生”。'),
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
      'Profil bergilir setiap hari. Pelajar boleh memilih Pendidikan Al-Quran & Islam, subjek sekolah, atau kedua-duanya — semak Pelajar Baharu.',
    ),
  ],
};

const _studentText = <String, List<(String, String)>>{
  'English': [
    (
      'First class free',
      'Book a free trial class and meet your teacher. The fee is agreed with your teacher after the free trial.',
    ),
    (
      'Live 1-on-1 classes',
      'Personal live classes in the app, with attendance and progress you can see.',
    ),
    (
      'Quran & school education',
      'Quran and Islamic Studies, plus school subjects — Mathematics, English, Science, Urdu and Computer Basics. Choose one, or both.',
    ),
    (
      'Your referral code',
      'Share your code with family and friends. If the academy enables referral points, points go to your balance; any bonus on them is academy-set.',
    ),
    (
      'Learn in your own time',
      'Verified teachers, class times in your local time, and reminders before class.',
    ),
  ],
  'Arabic': [
    (
      'الحصة الأولى مجاناً',
      'احجز حصة تجريبية مجانية وتعرّف على معلمك. تُتفق الرسوم مع معلمك بعد الحصة التجريبية المجانية.',
    ),
    (
      'حصص مباشرة فردية',
      'حصص مباشرة شخصية في التطبيق، مع حضور وتقدّم يمكنك رؤيتهما.',
    ),
    (
      'القرآن والتعليم المدرسي',
      'القرآن والدراسات الإسلامية، إضافة إلى المواد المدرسية — الرياضيات والإنجليزية والعلوم والأردية وأساسيات الحاسوب. اختر واحداً أو كليهما.',
    ),
    (
      'رمز الإحالة الخاص بك',
      'شارك رمزك مع العائلة والأصدقاء. إذا فعّلت الأكاديمية نقاط الإحالة، تُضاف النقاط إلى رصيدك؛ وأي مكافأة عليها تُحدِّدها الأكاديمية.',
    ),
    (
      'تعلّم في وقتك',
      'معلمون موثّقون، وأوقات حصص بتوقيتك المحلي، وتذكيرات قبل الحصة.',
    ),
  ],
  'Chinese': [
    ('第一节课免费', '预约免费试听课，先认识您的老师。费用在免费试听后与老师商定。'),
    ('一对一直播课程', '应用内的个人直播课程，出勤和进度一目了然。'),
    ('古兰经与学校教育', '古兰经和伊斯兰研究，加上学校科目——数学、英语、科学、乌尔都语和计算机基础。可选其一，或两者都学。'),
    ('您的推荐码', '把您的推荐码分享给家人和朋友。如果学院启用推荐积分，积分会加入您的余额；积分的任何奖励由学院设定。'),
    ('按您的时间学习', '经过验证的老师、按您当地时间显示的课程时间，以及课前提醒。'),
  ],
  'Malay': [
    (
      'Kelas pertama percuma',
      'Tempah kelas percubaan percuma dan kenali guru anda. Yuran dipersetujui dengan guru anda selepas percubaan percuma.',
    ),
    (
      'Kelas langsung 1-ke-1',
      'Kelas langsung peribadi dalam aplikasi, dengan kehadiran dan kemajuan yang boleh anda lihat.',
    ),
    (
      'Al-Quran & pendidikan sekolah',
      'Al-Quran dan Pengajian Islam, serta subjek sekolah — Matematik, Bahasa Inggeris, Sains, Urdu dan Asas Komputer. Pilih satu, atau kedua-duanya.',
    ),
    (
      'Kod rujukan anda',
      'Kongsikan kod anda dengan keluarga dan rakan. Jika akademi mengaktifkan mata rujukan, mata masuk ke baki anda; sebarang bonus ditetapkan oleh akademi.',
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
