"use strict";
/* Phase 35b (2026-12-18): AR/ZH/MS completion dictionary.
   Exact-match runtime dictionary [EN, UR, AR, ZH, MS], load AFTER phase34b.
   Covers every remaining t()/tt() literal string from the Phase 34 recount
   (denominator incl. phase34a) plus phase35a course-detail strings.
   Payments stay OFF, HAMNA separate, noindex untouched, qualifiers preserved.
   Translations not native-speaker reviewed. */
(function () {
  const LANGS = ["en", "ur", "ar", "zh", "ms"];
  const uiLang = () => {
    let l = "en";
    try { l = localStorage.getItem("leresta-ui-lang") || localStorage.getItem("tuvio-lang") || "en"; } catch (e) {}
    return LANGS.includes(l) ? l : "en";
  };
  const ROWS35 = [
 [
  "Status",
  "حالت",
  "الحالة",
  "状态",
  "Status"
 ],
 [
  "Admin",
  "ایڈمن",
  "المشرف",
  "管理员",
  "Pentadbir"
 ],
 [
  "Tutor",
  "استاد",
  "المعلم",
  "教师",
  "Tutor"
 ],
 [
  "Blog",
  "بلاگ",
  "المدونة",
  "博客",
  "Blog"
 ],
 [
  "promo",
  "مفت",
  "ترويجي",
  "促销",
  "promosi"
 ],
 [
  "CEO",
  "سی ای او",
  "الرئيس التنفيذي",
  "首席执行官",
  "CEO"
 ],
 [
  "as a learner or guardian to request a seat.",
  "طالب علم یا سرپرست کے طور پر نشست مانگنے کے لیے۔",
  "كمتعلم أو ولي أمر لطلب مقعد.",
  "作为学员或监护人申请名额。",
  "sebagai pelajar atau penjaga untuk memohon tempat."
 ],
 [
  "Include soft-deleted (needs soft-delete permission)",
  "نرم حذف شدہ شامل کریں",
  "تضمين المحذوفة حذفًا مؤقتًا (يتطلب إذن الحذف المؤقت)",
  "包括已软删除项（需要软删除权限）",
  "Sertakan yang dipadam lembut (memerlukan kebenaran padam lembut)"
 ],
 [
  "No substitute requests or assignments for you right now.",
  "ابھی آپ کے لیے متبادل کی کوئی درخواست نہیں۔",
  "لا توجد طلبات بديل أو تعيينات لك الآن.",
  "目前没有给您的代课请求或分配。",
  "Tiada permintaan pengganti atau tugasan untuk anda sekarang."
 ],
 [
  "Paid plans never buy search rank, so results are ordered by relevance.",
  "ادائیگی والا پلان تلاش کی ترتیب نہیں خرید سکتا، اس لیے نتائج مطابقت سے ہیں۔",
  "الخطط المدفوعة لا تشتري أبدًا ترتيب البحث، لذا تُرتَّب النتائج حسب الملاءمة.",
  "付费计划绝不会购买搜索排名，因此结果按相关性排序。",
  "Pelan berbayar tidak pernah membeli kedudukan carian, jadi hasil disusun mengikut kesesuaian."
 ],
 [
  "Offer accepted at the current version. The lesson is booked; no payment was taken.",
  "پیشکش موجودہ ورژن پر قبول ہو گئی۔ سبق طے ہو گیا؛ کوئی ادائیگی نہیں لی گئی۔",
  "قُبل العرض بالإصدار الحالي. حُجز الدرس؛ ولم تُؤخذ أي دفعة.",
  "已按当前版本接受报价。课程已预订；未收取任何付款。",
  "Tawaran diterima pada versi semasa. Pelajaran telah ditempah; tiada bayaran diambil."
 ],
 [
  "Home tuition is not open yet, so home tutors cannot be listed. Online tutors are available.",
  "ہوم ٹیوشن ابھی کھلی نہیں، اس لیے گھر والے اساتذہ درج نہیں ہو سکتے۔ آن لائن اساتذہ دستیاب ہیں۔",
  "الدروس المنزلية غير مفتوحة بعد، لذا لا يمكن إدراج المعلمين المنزليين. المعلمون عبر الإنترنت متاحون.",
  "家庭辅导尚未开放，因此无法列出家庭教师。在线教师可供选择。",
  "Tuisyen di rumah belum dibuka, jadi tutor di rumah tidak boleh disenaraikan. Tutor dalam talian tersedia."
 ],
 [
  "Fees are grouped by currency first — amounts in different currencies are never compared or converted.",
  "فیس پہلے کرنسی کے حساب سے گروپ ہے — مختلف کرنسیوں کی رقم کا موازنہ یا تبدیلی نہیں ہوتی۔",
  "تُجمَّع الرسوم حسب العملة أولًا — ولا تُقارن أو تُحوَّل المبالغ بعملات مختلفة أبدًا.",
  "费用先按货币分组——不同货币的金额绝不比较或换算。",
  "Yuran dikumpulkan mengikut mata wang dahulu — amaun dalam mata wang berbeza tidak pernah dibandingkan atau ditukar."
 ],
 [
  "DAU/WAU/MAU, funnel and cohorts from real first-party events and records — definitions shown, nothing invented.",
  "اصل first-party events اور ریکارڈ سے DAU/WAU/MAU، funnel اور cohorts — تعریفیں ساتھ، کچھ ایجاد نہیں۔",
  "DAU/WAU/MAU والقمع والمجموعات من أحداث وسجلات حقيقية من الطرف الأول — التعريفات معروضة، ولا شيء مختلق.",
  "DAU/WAU/MAU、漏斗和群组来自真实的第一方事件和记录——已显示定义，未编造任何内容。",
  "DAU/WAU/MAU, corong dan kohort daripada peristiwa dan rekod pihak pertama sebenar — definisi ditunjukkan, tiada yang direka."
 ],
 [
  "Only real profiles that passed review are listed, so this list can honestly be empty. Nothing is invented to fill it.",
  "صرف جائزے سے گزرے اصل پروفائلز درج ہوتے ہیں، اس لیے یہ فہرست سچائی سے خالی ہو سکتی ہے۔ اسے بھرنے کے لیے کچھ فرض نہیں کیا جاتا۔",
  "فقط الملفات الحقيقية التي اجتازت المراجعة تُدرج، لذا قد تكون هذه القائمة فارغة بصدق. لا يُختلق شيء لملئها.",
  "仅列出通过审核的真实资料，因此此列表可能确实为空。不会编造内容来填充。",
  "Hanya profil sebenar yang lulus semakan disenaraikan, jadi senarai ini memang boleh kosong. Tiada yang direka untuk mengisinya."
 ],
 [
  "Menu",
  "مینو",
  "القائمة",
  "菜单",
  "Menu"
 ],
 [
  "Memo",
  "نوٹ",
  "مذكرة",
  "备忘录",
  "Memo"
 ],
 [
  "tutor",
  "استاد",
  "المعلم",
  "教师",
  "tutor"
 ],
 [
  "Trend",
  "رجحان",
  "الاتجاه",
  "趋势",
  "Trend"
 ],
 [
  "Format",
  "فارمیٹ",
  "التنسيق",
  "格式",
  "Format"
 ],
 [
  "Status:",
  "حالت:",
  "الحالة:",
  "状态：",
  "Status:"
 ],
 [
  "Platform",
  "پلیٹ فارم",
  "المنصة",
  "平台",
  "Platform"
 ],
 [
  "platform",
  "پلیٹ فارم",
  "المنصة",
  "平台",
  "platform"
 ],
 [
  "Checksum",
  "چیک سم",
  "المجموع الاختباري",
  "校验和",
  "Checksum"
 ],
 [
  "Affiliate",
  "ایفیلیٹ",
  "الشريك التابع",
  "联盟成员",
  "Afiliasi"
 ],
 [
  "Super Admin",
  "سپر ایڈمن",
  "المشرف الأعلى",
  "超级管理员",
  "Pentadbir Super"
 ],
 [
  "Purge done:",
  "صفائی مکمل:",
  "اكتمل التطهير:",
  "清除完成：",
  "Pembersihan selesai:"
 ],
 [
  "tutor is in",
  "استاد کا ٹائم زون",
  "المعلم في",
  "教师位于",
  "tutor berada di"
 ],
 [
  "Tutor Premium",
  "استاد Premium",
  "المعلم Premium",
  "教师 Premium",
  "Tutor Premium"
 ],
 [
  "Claim today's",
  "آج کے لیں",
  "طالب بحصة اليوم",
  "领取今日的",
  "Tuntut yang hari ini"
 ],
 [
  "Current terms",
  "موجودہ شرائط",
  "الشروط الحالية",
  "当前条款",
  "Terma semasa"
 ],
 [
  "Offer history",
  "پیشکش تاریخ",
  "سجل العروض",
  "报价历史",
  "Sejarah tawaran"
 ],
 [
  "sessions/week",
  "سیشن فی ہفتہ",
  "حصص/أسبوع",
  "课次/周",
  "sesi/minggu"
 ],
 [
  "All languages",
  "تمام زبانیں",
  "كل اللغات",
  "所有语言",
  "Semua bahasa"
 ],
 [
  "Ledger totals",
  "لیجر مجموعے",
  "مجاميع دفتر الأستاذ",
  "账本总计",
  "Jumlah lejar"
 ],
 [
  "qualification",
  "قابلیت",
  "المؤهل",
  "资格",
  "kelayakan"
 ],
 [
  "Credit refund",
  "کریڈٹ ریفنڈ",
  "استرداد الرصيد",
  "积分退款",
  "Bayaran balik kredit"
 ],
 [
  "Download JSON",
  "JSON ڈاؤن لوڈ",
  "تنزيل JSON",
  "下载 JSON",
  "Muat turun JSON"
 ],
 [
  "Current links",
  "موجودہ لنک",
  "الروابط الحالية",
  "当前链接",
  "Pautan semasa"
 ],
 [
  "HR interviews",
  "HR انٹرویو",
  "مقابلات الموارد البشرية",
  "人力资源面试",
  "Temu duga HR"
 ],
 [
  "Date and time",
  "تاریخ اور وقت",
  "التاريخ والوقت",
  "日期和时间",
  "Tarikh dan masa"
 ],
 [
  "Whole account",
  "پورا اکاؤنٹ",
  "الحساب بالكامل",
  "整个账户",
  "Keseluruhan akaun"
 ],
 [
  "today there is",
  "وہاں آج",
  "اليوم يوجد",
  "今天有",
  "hari ini terdapat"
 ],
 [
  "Ready to join.",
  "تیار ہے۔",
  "جاهز للانضمام.",
  "准备加入。",
  "Bersedia untuk menyertai."
 ],
 [
  "soft-deletable",
  "نرم حذف ممکن",
  "قابل للحذف المؤقت",
  "可软删除",
  "boleh dipadam lembut"
 ],
 [
  "Series history",
  "سیریز تاریخ",
  "سجل السلسلة",
  "系列历史",
  "Sejarah siri"
 ],
 [
  "Due (optional)",
  "آخری تاریخ (اختیاری)",
  "الاستحقاق (اختياري)",
  "截止日期（可选）",
  "Tarikh akhir (pilihan)"
 ],
 [
  "Feedback sent.",
  "رائے بھیج دی گئی۔",
  "أُرسلت الملاحظات.",
  "反馈已发送。",
  "Maklum balas dihantar."
 ],
 [
  "Publish report",
  "رپورٹ شائع کریں",
  "نشر التقرير",
  "发布报告",
  "Terbitkan laporan"
 ],
 [
  "Load analytics",
  "Analytics لوڈ کریں",
  "تحميل التحليلات",
  "加载分析",
  "Muatkan analitik"
 ],
 [
  "Tutor declined",
  "استاد نے انکار کیا",
  "رفض المعلم",
  "教师已拒绝",
  "Tutor menolak"
 ],
 [
  "Assign a tutor",
  "استاد assign کریں",
  "تعيين معلم",
  "分配教师",
  "Tugaskan tutor"
 ],
 [
  "See applicants",
  "درخواست گزار دیکھیں",
  "عرض المتقدمين",
  "查看申请人",
  "Lihat pemohon"
 ],
 [
  "Invited member",
  "مدعو رکن",
  "عضو مدعو",
  "受邀成员",
  "Ahli dijemput"
 ],
 [
  "invite pending",
  "دعوت pending",
  "الدعوة قيد الانتظار",
  "邀请待处理",
  "jemputan menunggu"
 ],
 [
  "Execution note",
  "Execution نوٹ",
  "ملاحظة التنفيذ",
  "执行备注",
  "Nota pelaksanaan"
 ],
 [
  "Reference type",
  "حوالے کی قسم",
  "نوع المرجع",
  "参考类型",
  "Jenis rujukan"
 ],
 [
  "Save SLA hours",
  "SLA گھنٹے محفوظ کریں",
  "حفظ ساعات SLA",
  "保存 SLA 小时",
  "Simpan jam SLA"
 ],
 [
  "Unsuspend user",
  "معطلی ختم کریں",
  "إلغاء إيقاف المستخدم",
  "解除用户暂停",
  "Nyahtangguh pengguna"
 ],
 [
  "Case reopened.",
  "کیس دوبارہ کھل گیا۔",
  "أُعيد فتح الحالة.",
  "案件已重新开启。",
  "Kes dibuka semula."
 ],
 [
  "Minimum client",
  "کم از کم ایپ",
  "الحد الأدنى للعميل",
  "最低客户端",
  "Klien minimum"
 ],
 [
  "Expiry minutes",
  "مدت منٹ",
  "دقائق الانتهاء",
  "到期分钟",
  "Minit tamat tempoh"
 ],
 [
  "Not marked yet",
  "ابھی نشان نہیں لگا",
  "لم يُعلَّم بعد",
  "尚未标记",
  "Belum ditanda"
 ],
 [
  "Cancel session",
  "سیشن منسوخ کریں",
  "إلغاء الجلسة",
  "取消课程",
  "Batalkan sesi"
 ],
 [
  "Tutor user ID:",
  "استاد کی ID:",
  "معرّف مستخدم المعلم:",
  "教师用户 ID：",
  "ID pengguna tutor:"
 ],
 [
  "schedule (UTC)",
  "شیڈول (UTC)",
  "الجدول (UTC)",
  "日程 (UTC)",
  "jadual (UTC)"
 ],
 [
  "Save lead days",
  "پیشگی دن محفوظ کریں",
  "حفظ أيام المهلة",
  "保存提前天数",
  "Simpan hari pendahuluan"
 ],
 [
  "your lead days",
  "آپ کے پیشگی دن",
  "أيام المهلة الخاصة بك",
  "您的提前天数",
  "hari pendahuluan anda"
 ],
 [
  "Upload intents",
  "اپلوڈ اجازتیں",
  "نوايا التحميل",
  "上传意图",
  "Niat muat naik"
 ],
 [
  "New start time",
  "نیا آغاز وقت",
  "وقت بدء جديد",
  "新开始时间",
  "Masa mula baharu"
 ],
 [
  "New export job",
  "نئی ایکسپورٹ جاب",
  "مهمة تصدير جديدة",
  "新导出任务",
  "Kerja eksport baharu"
 ],
 [
  "Dismiss report",
  "رپورٹ مسترد کریں",
  "رفض التقرير",
  "驳回报告",
  "Tolak laporan"
 ],
 [
  "Execute refund",
  "ریفنڈ نافذ کریں",
  "تنفيذ الاسترداد",
  "执行退款",
  "Laksanakan bayaran balik"
 ],
 [
  "latest passing",
  "آخری کامیاب",
  "أحدث ناجح",
  "最新通过",
  "terkini yang lulus"
 ],
 [
  "timeline notes",
  "timeline نوٹس",
  "ملاحظات الجدول الزمني",
  "时间线备注",
  "nota garis masa"
 ],
 [
  "Reconciliation",
  "مفاہمت",
  "التسوية",
  "对账",
  "Penyesuaian"
 ],
 [
  "Credit account",
  "Credit اکاؤنٹ",
  "حساب الرصيد",
  "积分账户",
  "Akaun kredit"
 ],
 [
  "counter-notice",
  "جوابی نوٹس",
  "إشعار مضاد",
  "反通知",
  "notis balas"
 ],
 [
  "active strikes",
  "فعال اسٹرائکس",
  "الإنذارات النشطة",
  "有效警告",
  "amaran aktif"
 ],
 [
  "Apply decision",
  "فیصلہ لاگو کریں",
  "تطبيق القرار",
  "应用决定",
  "Gunakan keputusan"
 ],
 [
  "Strike history",
  "اسٹرائک تاریخ",
  "سجل الإنذارات",
  "警告历史",
  "Sejarah amaran"
 ],
 [
  "Latest passing",
  "آخری کامیاب",
  "أحدث ناجح",
  "最新通过",
  "Terkini yang lulus"
 ],
 [
  "proposed start",
  "تجویز کردہ آغاز",
  "البدء المقترح",
  "建议开始",
  "mula yang dicadangkan"
 ],
 [
  "Enroll request",
  "داخلہ درخواست",
  "طلب التسجيل",
  "报名请求",
  "Permintaan pendaftaran"
 ],
 [
  "Institute note",
  "ادارے کا نوٹ",
  "ملاحظة المعهد",
  "机构备注",
  "Nota institut"
 ],
 [
  "Link my signup",
  "میرا سائن اپ جوڑیں",
  "ربط تسجيلي",
  "关联我的注册",
  "Pautkan pendaftaran saya"
 ],
 [
  "Decision note:",
  "نوٹ:",
  "ملاحظة القرار:",
  "决定备注：",
  "Nota keputusan:"
 ],
 [
  "Dispute ticket",
  "تنازع ٹکٹ",
  "تذكرة نزاع",
  "争议工单",
  "Tiket pertikaian"
 ],
 [
  "New note text:",
  "نیا نوٹ:",
  "نص ملاحظة جديد:",
  "新备注文本：",
  "Teks nota baharu:"
 ],
 [
  "open record(s)",
  "کھلا ریکارڈ",
  "سجل/سجلات مفتوحة",
  "未结记录",
  "rekod terbuka"
 ],
 [
  "breaches FR/res",
  "خلاف ورزی",
  "انتهاكات FR/res",
  "FR/res 违规",
  "pelanggaran FR/res"
 ],
 [
  "Requirement age",
  "ضرورت کی عمر",
  "عمر الطلب",
  "需求时长",
  "Usia keperluan"
 ],
 [
  "Exact lead cost",
  "اصل lead قیمت",
  "تكلفة العميل المحتمل الدقيقة",
  "确切线索费用",
  "Kos petunjuk tepat"
 ],
 [
  "Base lead price",
  "بنیادی lead قیمت",
  "سعر العميل المحتمل الأساسي",
  "基础线索价格",
  "Harga petunjuk asas"
 ],
 [
  "Free trial days",
  "مفت آزمائشی دن",
  "أيام التجربة المجانية",
  "免费试用天数",
  "Hari percubaan percuma"
 ],
 [
  "Run purge check",
  "صفائی جانچ چلائیں",
  "تشغيل فحص التطهير",
  "运行清除检查",
  "Jalankan semakan pembersihan"
 ],
 [
  "Soft-delete row",
  "ریکارڈ نرم حذف کریں",
  "حذف الصف حذفًا مؤقتًا",
  "软删除行",
  "Padam lembut baris"
 ],
 [
  "Extend by weeks",
  "کتنے ہفتے بڑھائیں",
  "التمديد بالأسابيع",
  "按周延长",
  "Lanjutkan mengikut minggu"
 ],
 [
  "Decision saved:",
  "فیصلہ محفوظ:",
  "حُفظ القرار:",
  "决定已保存：",
  "Keputusan disimpan:"
 ],
 [
  "Save correction",
  "تصحیح محفوظ کریں",
  "حفظ التصحيح",
  "保存更正",
  "Simpan pembetulan"
 ],
 [
  "Assign homework",
  "ہوم ورک دیں",
  "تعيين واجب منزلي",
  "布置作业",
  "Berikan kerja rumah"
 ],
 [
  "Submit homework",
  "ہوم ورک جمع کرائیں",
  "تسليم الواجب المنزلي",
  "提交作业",
  "Hantar kerja rumah"
 ],
 [
  "Cancel homework",
  "ہوم ورک منسوخ کریں",
  "إلغاء الواجب المنزلي",
  "取消作业",
  "Batalkan kerja rumah"
 ],
 [
  "Progress report",
  "پیش رفت رپورٹ",
  "تقرير التقدم",
  "进度报告",
  "Laporan kemajuan"
 ],
 [
  "Holiday (block)",
  "چھٹی (روکیں)",
  "عطلة (حظر)",
  "假期（屏蔽）",
  "Cuti (sekat)"
 ],
 [
  "From (optional)",
  "سے (اختیاری)",
  "من (اختياري)",
  "起（可选）",
  "Dari (pilihan)"
 ],
 [
  "Text (optional)",
  "متن (اختیاری)",
  "النص (اختياري)",
  "文本（可选）",
  "Teks (pilihan)"
 ],
 [
  "Create campaign",
  "مہم بنائیں",
  "إنشاء حملة",
  "创建活动",
  "Cipta kempen"
 ],
 [
  "See my bookings",
  "میری bookings",
  "عرض حجوزاتي",
  "查看我的预订",
  "Lihat tempahan saya"
 ],
 [
  "Assigned tutors",
  "Assign کردہ استاد",
  "المعلمون المعيَّنون",
  "已分配教师",
  "Tutor yang ditugaskan"
 ],
 [
  "Invite by email",
  "ای میل سے دعوت",
  "الدعوة بالبريد الإلكتروني",
  "通过电子邮件邀请",
  "Jemput melalui e-mel"
 ],
 [
  "Cancel transfer",
  "منتقلی منسوخ کریں",
  "إلغاء التحويل",
  "取消转让",
  "Batalkan pemindahan"
 ],
 [
  "Member removed.",
  "رکن ہٹا دیا گیا۔",
  "أُزيل العضو.",
  "成员已移除。",
  "Ahli dialih keluar."
 ],
 [
  "Welcome credits",
  "خوش آمدید کریڈٹ",
  "أرصدة الترحيب",
  "欢迎积分",
  "Kredit alu-aluan"
 ],
 [
  "Automatic sweep",
  "خودکار sweep",
  "مسح تلقائي",
  "自动清理",
  "Sapuan automatik"
 ],
 [
  "credits expired",
  "کریڈٹ ختم",
  "انتهت الأرصدة",
  "积分已过期",
  "kredit tamat tempoh"
 ],
 [
  "Proposal totals",
  "تجاویز کا مجموعہ",
  "مجاميع المقترحات",
  "提案总计",
  "Jumlah cadangan"
 ],
 [
  "Priority saved.",
  "ترجیح محفوظ ہو گئی۔",
  "حُفظت الأولوية.",
  "优先级已保存。",
  "Keutamaan disimpan."
 ],
 [
  "Case escalated.",
  "کیس escalate ہو گیا۔",
  "صُعِّدت الحالة.",
  "案件已升级。",
  "Kes dinaikkan."
 ],
 [
  "Revoke reason *",
  "منسوخی وجہ *",
  "سبب الإلغاء *",
  "撤销原因 *",
  "Sebab pembatalan *"
 ],
 [
  "Upload purposes",
  "اپلوڈ مقاصد",
  "أغراض التحميل",
  "上传目的",
  "Tujuan muat naik"
 ],
 [
  "Choose a tutor…",
  "استاد منتخب کریں…",
  "اختر معلمًا…",
  "选择教师…",
  "Pilih tutor…"
 ],
 [
  "Admin lead days",
  "ایڈمن پیشگی دن",
  "أيام مهلة المشرف",
  "管理员提前天数",
  "Hari pendahuluan pentadbir"
 ],
 [
  "No uploads yet.",
  "ابھی کوئی اپلوڈ نہیں۔",
  "لا توجد تحميلات بعد.",
  "暂无上传。",
  "Tiada muat naik lagi."
 ],
 [
  "Regular session",
  "باقاعدہ سیشن",
  "جلسة منتظمة",
  "常规课程",
  "Sesi biasa"
 ],
 [
  "Rate on profile",
  "فیس پروفائل پر ہے",
  "السعر في الملف الشخصي",
  "费率见资料",
  "Harga pada profil"
 ],
 [
  "Export progress",
  "ایکسپورٹ پیش رفت",
  "تقدم التصدير",
  "导出进度",
  "Kemajuan eksport"
 ],
 [
  "Category filter",
  "زمرہ فلٹر",
  "مرشح الفئة",
  "类别筛选",
  "Penapis kategori"
 ],
 [
  "Decision reason",
  "فیصلے کی وجہ",
  "سبب القرار",
  "决定原因",
  "Sebab keputusan"
 ],
 [
  "Approve & apply",
  "منظور کریں اور نافذ کریں",
  "الموافقة والتطبيق",
  "批准并应用",
  "Luluskan & gunakan"
 ],
 [
  "Approved tutors",
  "منظور شدہ اساتذہ",
  "المعلمون المعتمدون",
  "已批准教师",
  "Tutor yang diluluskan"
 ],
 [
  "learner no-show",
  "طالب علم غیر حاضر",
  "عدم حضور المتعلم",
  "学员未出席",
  "pelajar tidak hadir"
 ],
 [
  "completion rate",
  "تکمیل شرح",
  "معدل الإكمال",
  "完成率",
  "kadar penyelesaian"
 ],
 [
  "No-show learner",
  "طالب علم غیر حاضر",
  "متعلم لم يحضر",
  "未出席学员",
  "Pelajar tidak hadir"
 ],
 [
  "Reopen incident",
  "Incident دوبارہ کھولیں",
  "إعادة فتح الحادثة",
  "重新开启事件",
  "Buka semula insiden"
 ],
 [
  "Change severity",
  "شدت بدلیں",
  "تغيير الخطورة",
  "更改严重程度",
  "Tukar tahap keterukan"
 ],
 [
  "critical active",
  "سنگین فعال",
  "حرج نشط",
  "严重且活跃",
  "kritikal aktif"
 ],
 [
  "Incidents & ops",
  "Incidents اور نگرانی",
  "الحوادث والعمليات",
  "事件与运营",
  "Insiden & operasi"
 ],
 [
  "Ledger accounts",
  "لیجر اکاؤنٹس",
  "حسابات دفتر الأستاذ",
  "账本账户",
  "Akaun lejar"
 ],
 [
  "Counter-notices",
  "جوابی نوٹس",
  "الإشعارات المضادة",
  "反通知",
  "Notis balas"
 ],
 [
  "latest verified",
  "آخری verified",
  "أحدث موثّق",
  "最新已验证",
  "terkini disahkan"
 ],
 [
  "re-notify every",
  "دوبارہ اطلاع ہر",
  "إعادة الإشعار كل",
  "重新通知间隔：每",
  "maklumkan semula setiap"
 ],
 [
  "Course requests",
  "کورس درخواستیں",
  "طلبات الدورات",
  "课程请求",
  "Permintaan kursus"
 ],
 [
  "No fraud flags.",
  "کوئی flag نہیں۔",
  "لا توجد علامات احتيال.",
  "无欺诈标记。",
  "Tiada tanda penipuan."
 ],
 [
  "Remove the city",
  "شہر ہٹائیں",
  "إزالة المدينة",
  "移除城市",
  "Alih keluar bandar"
 ],
 [
  "money moved: no",
  "رقم نہیں گئی",
  "تحركت الأموال: لا",
  "资金已转移：否",
  "wang bergerak: tidak"
 ],
 [
  "Learner user ID",
  "لرنر یوزر آئی ڈی",
  "معرّف مستخدم المتعلم",
  "学员用户 ID",
  "ID pengguna pelajar"
 ],
 [
  "Approved course",
  "منظور شدہ کورس",
  "دورة معتمدة",
  "已批准课程",
  "Kursus diluluskan"
 ],
 [
  "Timezone (IANA)",
  "ٹائم زون",
  "المنطقة الزمنية (IANA)",
  "时区 (IANA)",
  "Zon masa (IANA)"
 ],
 [
  "Private HR note",
  "نجی HR نوٹ",
  "ملاحظة موارد بشرية خاصة",
  "私人人力资源备注",
  "Nota HR peribadi"
 ],
 [
  "dispute tickets",
  "تنازع ٹکٹ",
  "تذاكر النزاع",
  "争议工单",
  "tiket pertikaian"
 ],
 [
  "Search learners",
  "لرنر تلاش کریں",
  "البحث عن المتعلمين",
  "搜索学员",
  "Cari pelajar"
 ],
 [
  "Subject scarcity",
  "مضمون کی کمی",
  "ندرة المادة",
  "科目稀缺",
  "Kekurangan subjek"
 ],
 [
  "Premium discount",
  "Premium رعایت",
  "خصم Premium",
  "Premium 折扣",
  "Diskaun Premium"
 ],
 [
  "Start free trial",
  "مفت آزمائش شروع کریں",
  "بدء التجربة المجانية",
  "开始免费试用",
  "Mulakan percubaan percuma"
 ],
 [
  "Subject contains",
  "مضمون",
  "المادة تحتوي",
  "科目包含",
  "Subjek mengandungi"
 ],
 [
  "Check alerts now",
  "اب الرٹس چیک کریں",
  "فحص التنبيهات الآن",
  "立即检查提醒",
  "Semak amaran sekarang"
 ],
 [
  "Classes per week",
  "کلاسز / ہفتہ",
  "الحصص في الأسبوع",
  "每周课程数",
  "Kelas seminggu"
 ],
 [
  "Save TURN config",
  "محفوظ کریں",
  "حفظ إعدادات TURN",
  "保存 TURN 配置",
  "Simpan konfigurasi TURN"
 ],
 [
  "Consent recorded",
  "اجازت درج ہے",
  "سُجِّلت الموافقة",
  "已记录同意",
  "Persetujuan direkodkan"
 ],
 [
  "Only this lesson",
  "صرف یہ کلاس",
  "هذا الدرس فقط",
  "仅此课程",
  "Pelajaran ini sahaja"
 ],
 [
  "Grade (optional)",
  "گریڈ (اختیاری)",
  "الصف (اختياري)",
  "年级（可选）",
  "Gred (pilihan)"
 ],
 [
  "No homework yet.",
  "ابھی کوئی ہوم ورک نہیں۔",
  "لا يوجد واجب منزلي بعد.",
  "暂无作业。",
  "Tiada kerja rumah lagi."
 ],
 [
  "My lesson series",
  "میری کلاس سیریز",
  "سلسلة دروسي",
  "我的课程系列",
  "Siri pelajaran saya"
 ],
 [
  "Exception saved.",
  "استثنا محفوظ ہو گئی۔",
  "حُفظ الاستثناء.",
  "例外已保存。",
  "Pengecualian disimpan."
 ],
 [
  "Run expiry sweep",
  "میعاد ختم مہمات بند کریں",
  "تشغيل مسح الانتهاء",
  "运行到期清理",
  "Jalankan sapuan tamat tempoh"
 ],
 [
  "not measured yet",
  "ابھی ناپا نہیں گیا",
  "لم يُقَس بعد",
  "尚未测量",
  "belum diukur"
 ],
 [
  "Actor definition",
  "Actor کی تعریف",
  "تعريف الفاعل",
  "参与者定义",
  "Definisi aktor"
 ],
 [
  "Retention (days)",
  "Retention (دن)",
  "الاحتفاظ (أيام)",
  "保留期（天）",
  "Pengekalan (hari)"
 ],
 [
  "Booking requests",
  "Booking درخواستیں",
  "طلبات الحجز",
  "预订请求",
  "Permintaan tempahan"
 ],
 [
  "Assign tutor for",
  "استاد assign کریں:",
  "تعيين معلم لـ",
  "为以下分配教师",
  "Tugaskan tutor untuk"
 ],
 [
  "Accept ownership",
  "ملکیت قبول کریں",
  "قبول الملكية",
  "接受所有权",
  "Terima pemilikan"
 ],
 [
  "Transfer pending",
  "منتقلی pending",
  "التحويل قيد الانتظار",
  "转让待处理",
  "Pemindahan menunggu"
 ],
 [
  "Transfer history",
  "منتقلی کی تاریخ",
  "سجل التحويل",
  "转让历史",
  "Sejarah pemindahan"
 ],
 [
  "Remove shortlist",
  "Shortlist ہٹائیں",
  "إزالة القائمة المختصرة",
  "移除候选名单",
  "Alih keluar senarai pendek"
 ],
 [
  "Accept applicant",
  "درخواست گزار قبول کریں",
  "قبول المتقدم",
  "接受申请人",
  "Terima pemohon"
 ],
 [
  "Granted by admin",
  "ایڈمن نے دیے",
  "مُنحت بواسطة المشرف",
  "由管理员授予",
  "Diberikan oleh pentadbir"
 ],
 [
  "Free credit lots",
  "مفت کریڈٹ کی تفصیل",
  "دفعات الأرصدة المجانية",
  "免费积分批次",
  "Lot kredit percuma"
 ],
 [
  "Active free lots",
  "فعال مفت lots",
  "دفعات مجانية نشطة",
  "有效免费批次",
  "Lot percuma aktif"
 ],
 [
  "with expiry date",
  "ختم ہونے کی تاریخ والے",
  "مع تاريخ انتهاء",
  "带到期日期",
  "dengan tarikh tamat tempoh"
 ],
 [
  "Referral rewards",
  "حوالہ انعامات",
  "مكافآت الإحالة",
  "推荐奖励",
  "Ganjaran rujukan"
 ],
 [
  "Execution note *",
  "Execution نوٹ *",
  "ملاحظة التنفيذ *",
  "执行备注 *",
  "Nota pelaksanaan *"
 ],
 [
  "SLA hours saved.",
  "SLA گھنٹے محفوظ ہو گئے۔",
  "حُفظت ساعات SLA.",
  "SLA 小时已保存。",
  "Jam SLA disimpan."
 ],
 [
  "Moderation & SLA",
  "Moderation اور SLA",
  "الإشراف وSLA",
  "审核与 SLA",
  "Moderasi & SLA"
 ],
 [
  "logins last hour",
  "پچھلے گھنٹے کے لاگ اِن",
  "عمليات تسجيل الدخول في الساعة الماضية",
  "过去一小时登录",
  "log masuk sejam lepas"
 ],
 [
  "Edit group class",
  "گروپ کلاس میں تبدیلی",
  "تعديل الحصة الجماعية",
  "编辑团体课",
  "Edit kelas kumpulan"
 ],
 [
  "Checkout preview",
  "چیک آؤٹ پیش منظر",
  "معاينة الدفع",
  "结账预览",
  "Pratonton pembayaran"
 ],
 [
  "on this checkout",
  "اس چیک آؤٹ پر",
  "في عملية الدفع هذه",
  "在此次结账中",
  "pada pembayaran ini"
 ],
 [
  "Renewal invoices",
  "تجدید انوائس",
  "فواتير التجديد",
  "续订发票",
  "Invois pembaharuan"
 ],
 [
  "Lifecycle status",
  "حالت",
  "حالة دورة الحياة",
  "生命周期状态",
  "Status kitaran hayat"
 ],
 [
  "Past due — grace",
  "واجب الادا — رعایت",
  "متأخر — فترة سماح",
  "已逾期 — 宽限期",
  "Tertunggak — tempoh ihsan"
 ],
 [
  "cancelled at end",
  "آخر پر منسوخ",
  "يُلغى في النهاية",
  "在期末取消",
  "dibatalkan pada akhir"
 ],
 [
  "invoices created",
  "انوائس بنیں",
  "فواتير أُنشئت",
  "已创建发票",
  "invois dicipta"
 ],
 [
  "receipts created",
  "رسیدیں بنیں",
  "إيصالات أُنشئت",
  "已创建收据",
  "resit dicipta"
 ],
 [
  "In-app reminders",
  "ایپ کے اندر یاد دہانی",
  "تذكيرات داخل التطبيق",
  "应用内提醒",
  "Peringatan dalam aplikasi"
 ],
 [
  "Recent reminders",
  "حالیہ یاد دہانیاں",
  "التذكيرات الأخيرة",
  "最近提醒",
  "Peringatan terkini"
 ],
 [
  "Lead days saved.",
  "پیشگی دن محفوظ ہو گئے۔",
  "حُفظت أيام المهلة.",
  "提前天数已保存。",
  "Hari pendahuluan disimpan."
 ],
 [
  "Check time & fee",
  "وقت اور فیس دیکھیں",
  "التحقق من الوقت والرسوم",
  "查看时间和费用",
  "Semak masa & yuran"
 ],
 [
  "Edit requirement",
  "طلب بدلیں",
  "تعديل الطلب",
  "编辑需求",
  "Edit keperluan"
 ],
 [
  "Previous version",
  "پچھلا ورژن",
  "الإصدار السابق",
  "上一版本",
  "Versi sebelumnya"
 ],
 [
  "Learner age band",
  "طالب علم کی عمر کا درجہ",
  "الفئة العمرية للمتعلم",
  "学员年龄段",
  "Kumpulan umur pelajar"
 ],
 [
  "truncated at cap",
  "حد پر کٹا ہوا",
  "مقطوع عند الحد",
  "在上限处截断",
  "dipotong pada had"
 ],
 [
  "Your export jobs",
  "آپ کی ایکسپورٹ جابز",
  "مهام التصدير الخاصة بك",
  "您的导出任务",
  "Kerja eksport anda"
 ],
 [
  "Class (optional)",
  "کلاس (اختیاری)",
  "الحصة (اختياري)",
  "课程（可选）",
  "Kelas (pilihan)"
 ],
 [
  "Pending decision",
  "فیصلہ باقی",
  "قرار قيد الانتظار",
  "待决定",
  "Keputusan menunggu"
 ],
 [
  "Priority support",
  "ترجیحی سپورٹ",
  "دعم ذو أولوية",
  "优先支持",
  "Sokongan keutamaan"
 ],
 [
  "Nothing waiting.",
  "کچھ منتظر نہیں۔",
  "لا شيء في الانتظار.",
  "没有待处理事项。",
  "Tiada yang menunggu."
 ],
 [
  "Tutors submitted",
  "اساتذہ جمع شدہ",
  "المعلمون المقدَّمون",
  "已提交教师",
  "Tutor dihantar"
 ],
 [
  "Open by category",
  "کھلی بلحاظ زمرہ",
  "المفتوحة حسب الفئة",
  "按类别列出的未结项",
  "Terbuka mengikut kategori"
 ],
 [
  "Class waitlisted",
  "کلاس انتظار",
  "الحصة في قائمة الانتظار",
  "课程已列入候补",
  "Kelas dalam senarai menunggu"
 ],
 [
  "Suspend resource",
  "وسیلہ معطل کریں",
  "إيقاف المورد",
  "暂停资源",
  "Gantung sumber"
 ],
 [
  "Restore resource",
  "وسیلہ بحال کریں",
  "استعادة المورد",
  "恢复资源",
  "Pulihkan sumber"
 ],
 [
  "Takedown reports",
  "ٹیک ڈاؤن رپورٹس",
  "تقارير الإزالة",
  "下架报告",
  "Laporan penurunan"
 ],
 [
  "Resolve incident",
  "Incident حل کریں",
  "حل الحادثة",
  "解决事件",
  "Selesaikan insiden"
 ],
 [
  "Open an incident",
  "Incident کھولیں",
  "فتح حادثة",
  "开启事件",
  "Buka insiden"
 ],
 [
  "Open exceptions:",
  "کھلی خامیاں:",
  "استثناءات مفتوحة:",
  "未结例外：",
  "Pengecualian terbuka:"
 ],
 [
  "Oversight trends",
  "نگرانی رجحان",
  "اتجاهات الإشراف",
  "监督趋势",
  "Trend pengawasan"
 ],
 [
  "Duration (weeks)",
  "مدت (ہفتے)",
  "المدة (أسابيع)",
  "时长（周）",
  "Tempoh (minggu)"
 ],
 [
  "User ID to grant",
  "صارف ID",
  "معرّف المستخدم لمنحه",
  "要授予的用户 ID",
  "ID pengguna untuk diberikan"
 ],
 [
  "Remove the level",
  "درجہ ہٹائیں",
  "إزالة المستوى",
  "移除级别",
  "Alih keluar tahap"
 ],
 [
  "Credits (points)",
  "کریڈٹس (پوائنٹس)",
  "الأرصدة (النقاط)",
  "积分（点数）",
  "Kredit (mata)"
 ],
 [
  "author-only edit",
  "صرف مصنف",
  "تعديل للمؤلف فقط",
  "仅作者可编辑",
  "edit penulis sahaja"
 ],
 [
  "Super Admin / CEO",
  "سپر ایڈمن / CEO",
  "المشرف الأعلى / الرئيس التنفيذي",
  "超级管理员 / 首席执行官",
  "Pentadbir Super / CEO"
 ],
 [
  "budget not stated",
  "بجٹ نہیں لکھا",
  "الميزانية غير مذكورة",
  "未说明预算",
  "bajet tidak dinyatakan"
 ],
 [
  "Sign in to enroll",
  "داخلے کے لیے سائن ان کریں",
  "سجّل الدخول للتسجيل",
  "登录以报名",
  "Log masuk untuk mendaftar"
 ],
 [
  "Price USD / month",
  "قیمت USD / ماہ",
  "السعر بالدولار الأمريكي / شهر",
  "价格 美元/月",
  "Harga USD / bulan"
 ],
 [
  "recording storage",
  "ریکارڈنگ",
  "تخزين التسجيلات",
  "录制存储",
  "storan rakaman"
 ],
 [
  "Turn classroom ON",
  "آن کریں",
  "تشغيل الفصل الدراسي",
  "开启课堂",
  "Hidupkan bilik darjah"
 ],
 [
  "Find Quran tutors",
  "قرآن کے اساتذہ تلاش کریں",
  "العثور على معلمي قرآن",
  "寻找古兰经教师",
  "Cari tutor al-Quran"
 ],
 [
  "Consent recorded.",
  "اجازت درج ہو گئی۔",
  "سُجِّلت الموافقة.",
  "同意已记录。",
  "Persetujuan direkodkan."
 ],
 [
  "Key numbers (KPI)",
  "اہم اعداد (KPI)",
  "الأرقام الرئيسية (KPI)",
  "关键数字 (KPI)",
  "Angka utama (KPI)"
 ],
 [
  "Lessons by status",
  "حالت کے مطابق کلاسیں",
  "الدروس حسب الحالة",
  "按状态列出的课程",
  "Pelajaran mengikut status"
 ],
 [
  "Clear all windows",
  "تمام اوقات ختم کریں",
  "مسح كل النوافذ",
  "清除所有时间段",
  "Kosongkan semua tetingkap"
 ],
 [
  "No campaigns yet.",
  "ابھی کوئی مہم نہیں۔",
  "لا توجد حملات بعد.",
  "暂无活动。",
  "Tiada kempen lagi."
 ],
 [
  "vs previous stage",
  "پچھلے مرحلے سے",
  "مقابل المرحلة السابقة",
  "与上一阶段相比",
  "berbanding peringkat sebelumnya"
 ],
 [
  "Cancel assignment",
  "Assignment منسوخ کریں",
  "إلغاء التعيين",
  "取消分配",
  "Batalkan tugasan"
 ],
 [
  "Assign this tutor",
  "یہ استاد assign کریں",
  "تعيين هذا المعلم",
  "分配此教师",
  "Tugaskan tutor ini"
 ],
 [
  "Accept applicants",
  "درخواست گزار قبول کریں",
  "قبول المتقدمين",
  "接受申请人",
  "Terima pemohon"
 ],
 [
  "New owner's email",
  "نئے مالک کی ای میل",
  "البريد الإلكتروني للمالك الجديد",
  "新所有者的电子邮件",
  "E-mel pemilik baharu"
 ],
 [
  "Message applicant",
  "درخواست گزار کو پیغام",
  "مراسلة المتقدم",
  "给申请人发消息",
  "Mesej pemohon"
 ],
 [
  "Late cancel fee %",
  "تاخیر منسوخی فیس %",
  "رسم الإلغاء المتأخر %",
  "迟取消费用 %",
  "Yuran pembatalan lewat %"
 ],
 [
  "Your own referral",
  "آپ کا اپنا حوالہ",
  "إحالتك الخاصة",
  "您自己的推荐",
  "Rujukan anda sendiri"
 ],
 [
  "Report this reply",
  "اس جواب کی شکایت کریں",
  "الإبلاغ عن هذا الرد",
  "举报此回复",
  "Laporkan balasan ini"
 ],
 [
  "Decision reason *",
  "فیصلے کی وجہ *",
  "سبب القرار *",
  "决定原因 *",
  "Sebab keputusan *"
 ],
 [
  "No audit entries.",
  "کوئی آڈٹ اندراج نہیں۔",
  "لا توجد إدخالات تدقيق.",
  "无审计记录。",
  "Tiada entri audit."
 ],
 [
  "Queue at a glance",
  "قطار کا خلاصہ",
  "نظرة سريعة على قائمة الانتظار",
  "队列概览",
  "Barisan sepintas lalu"
 ],
 [
  "Resolution reason",
  "حل کی وجہ",
  "سبب الحل",
  "解决原因",
  "Sebab penyelesaian"
 ],
 [
  "Reports + tickets",
  "رپورٹس + ٹکٹ",
  "التقارير + التذاكر",
  "报告 + 工单",
  "Laporan + tiket"
 ],
 [
  "Cancel enrollment",
  "داخلہ منسوخ کریں",
  "إلغاء التسجيل",
  "取消报名",
  "Batalkan pendaftaran"
 ],
 [
  "Waitlist position",
  "انتظار نمبر",
  "موضع قائمة الانتظار",
  "候补位置",
  "Kedudukan senarai menunggu"
 ],
 [
  "renewals recorded",
  "درج تجدیدیں",
  "التجديدات المسجلة",
  "已记录续订",
  "pembaharuan direkodkan"
 ],
 [
  "Fee (record only)",
  "فیس (صرف ریکارڈ)",
  "الرسوم (للتسجيل فقط)",
  "费用（仅记录）",
  "Yuran (rekod sahaja)"
 ],
 [
  "Institute classes",
  "ادارے کی کلاسیں",
  "حصص المعهد",
  "机构课程",
  "Kelas institut"
 ],
 [
  "Use in class form",
  "کلاس فارم میں استعمال کریں",
  "الاستخدام في نموذج الحصة",
  "在课程表单中使用",
  "Gunakan dalam borang kelas"
 ],
 [
  "Allocate learners",
  "طلبہ شامل کریں",
  "تخصيص المتعلمين",
  "分配学员",
  "Peruntukkan pelajar"
 ],
 [
  "Save meeting link",
  "میٹنگ لنک محفوظ کریں",
  "حفظ رابط الاجتماع",
  "保存会议链接",
  "Simpan pautan mesyuarat"
 ],
 [
  "Generate sessions",
  "سیشن بنائیں",
  "إنشاء الجلسات",
  "生成课程",
  "Jana sesi"
 ],
 [
  "Renewal scheduler",
  "تجدید شیڈیولر",
  "مجدول التجديد",
  "续订调度器",
  "Penjadual pembaharuan"
 ],
 [
  "invoice lead days",
  "انوائس پیشگی دن",
  "أيام مهلة الفاتورة",
  "发票提前天数",
  "hari pendahuluan invois"
 ],
 [
  "Lead days (admin)",
  "پیشگی دن (ایڈمن)",
  "أيام المهلة (المشرف)",
  "提前天数（管理员）",
  "Hari pendahuluan (pentadbir)"
 ],
 [
  "Reschedule lesson",
  "سبق کا وقت بدلیں",
  "إعادة جدولة الدرس",
  "重新安排课程",
  "Jadualkan semula pelajaran"
 ],
 [
  "Assign substitute",
  "متبادل مقرر کریں",
  "تعيين بديل",
  "分配代课教师",
  "Tugaskan pengganti"
 ],
 [
  "Remove substitute",
  "متبادل ہٹائیں",
  "إزالة البديل",
  "移除代课教师",
  "Alih keluar pengganti"
 ],
 [
  "Add extra session",
  "اضافی سیشن شامل کریں",
  "إضافة جلسة إضافية",
  "添加额外课程",
  "Tambah sesi tambahan"
 ],
 [
  "Book trial lesson",
  "آزمائشی سبق بک کریں",
  "حجز درس تجريبي",
  "预订试听课",
  "Tempah pelajaran percubaan"
 ],
 [
  "Log in to contact",
  "رابطے کے لیے لاگ اِن کریں",
  "سجّل الدخول للتواصل",
  "登录以联系",
  "Log masuk untuk menghubungi"
 ],
 [
  "Decline applicant",
  "درخواست گزار سے انکار کریں",
  "رفض المتقدم",
  "拒绝申请人",
  "Tolak pemohon"
 ],
 [
  "Create export job",
  "ایکسپورٹ جاب بنائیں",
  "إنشاء مهمة تصدير",
  "创建导出任务",
  "Cipta kerja eksport"
 ],
 [
  "Expires in (days)",
  "میعاد (دن)",
  "ينتهي خلال (أيام)",
  "到期天数",
  "Tamat dalam (hari)"
 ],
 [
  "Decision requests",
  "فیصلے کی درخواستیں",
  "طلبات القرار",
  "决定请求",
  "Permintaan keputusan"
 ],
 [
  "Approvals backlog",
  "منظوریوں کی قطار",
  "تراكم الموافقات",
  "待批准积压",
  "Tunggakan kelulusan"
 ],
 [
  "Documents by kind",
  "دستاویزات بلحاظ قسم",
  "المستندات حسب النوع",
  "按类型列出的文件",
  "Dokumen mengikut jenis"
 ],
 [
  "Changes requested",
  "تبدیلی درکار",
  "طُلبت تغييرات",
  "已要求更改",
  "Perubahan diminta"
 ],
 [
  "median resolution",
  "درمیانی حل",
  "متوسط الحل",
  "解决中位数",
  "penyelesaian median"
 ],
 [
  "Classes by status",
  "کلاسیں بلحاظ حالت",
  "الحصص حسب الحالة",
  "按状态列出的课程",
  "Kelas mengikut status"
 ],
 [
  "Add timeline note",
  "Timeline نوٹ شامل کریں",
  "إضافة ملاحظة للجدول الزمني",
  "添加时间线备注",
  "Tambah nota garis masa"
 ],
 [
  "Incident register",
  "Incident رجسٹر",
  "سجل الحوادث",
  "事件登记簿",
  "Daftar insiden"
 ],
 [
  "No workload data.",
  "بوجھ کا ڈیٹا نہیں۔",
  "لا توجد بيانات عبء عمل.",
  "无工作量数据。",
  "Tiada data beban kerja."
 ],
 [
  "Incident severity",
  "Incident شدت",
  "خطورة الحادثة",
  "事件严重程度",
  "Keterukan insiden"
 ],
 [
  "Sessions per week",
  "سیشن فی ہفتہ",
  "الجلسات في الأسبوع",
  "每周课程数",
  "Sesi seminggu"
 ],
 [
  "Affiliate program",
  "ایفیلیٹ پروگرام",
  "برنامج الشركاء التابعين",
  "联盟计划",
  "Program afiliasi"
 ],
 [
  "Candidate user ID",
  "امیدوار ID",
  "معرّف مستخدم المرشح",
  "候选人用户 ID",
  "ID pengguna calon"
 ],
 [
  "Loading HR depth…",
  "لوڈ ہو رہا ہے…",
  "جارٍ تحميل عمق الموارد البشرية…",
  "正在加载人力资源深度…",
  "Memuatkan kedalaman HR…"
 ],
 [
  "Lead pricing rules",
  "Lead قیمت کے قواعد",
  "قواعد تسعير العملاء المحتملين",
  "线索定价规则",
  "Peraturan harga petunjuk"
 ],
 [
  "Turn classroom OFF",
  "بند کریں",
  "إيقاف الفصل الدراسي",
  "关闭课堂",
  "Matikan bilik darjah"
 ],
 [
  "History preserved.",
  "تاریخ محفوظ ہے۔",
  "حُفظ السجل.",
  "历史记录已保留。",
  "Sejarah dipelihara."
 ],
 [
  "Homework assigned.",
  "ہوم ورک دے دیا گیا۔",
  "عُيّن الواجب المنزلي.",
  "作业已布置。",
  "Kerja rumah diberikan."
 ],
 [
  "Submitted (attempt",
  "جمع ہو گیا (کوشش",
  "سُلّم (المحاولة",
  "已提交（尝试",
  "Dihantar (percubaan"
 ],
 [
  "Attendance history",
  "حاضری تاریخ",
  "سجل الحضور",
  "出勤历史",
  "Sejarah kehadiran"
 ],
 [
  "Reject with reason",
  "وجہ کے ساتھ مسترد کریں",
  "الرفض مع ذكر السبب",
  "附原因拒绝",
  "Tolak dengan sebab"
 ],
 [
  "Ends (max 90 days)",
  "ختم (زیادہ سے زیادہ 90 دن)",
  "ينتهي (بحد أقصى 90 يومًا)",
  "结束（最多 90 天）",
  "Berakhir (maksimum 90 hari)"
 ],
 [
  "Top page templates",
  "اہم صفحات",
  "أهم قوالب الصفحات",
  "热门页面模板",
  "Templat halaman teratas"
 ],
 [
  "Recent assignments",
  "حالیہ assignments",
  "التعيينات الأخيرة",
  "最近分配",
  "Tugasan terkini"
 ],
 [
  "Assignment history",
  "Assignment تاریخ",
  "سجل التعيينات",
  "分配历史",
  "Sejarah tugasan"
 ],
 [
  "My assigned tutors",
  "میرے assign کردہ استاد",
  "معلميّ المعيَّنون",
  "我分配的教师",
  "Tutor yang ditugaskan kepada saya"
 ],
 [
  "Message applicants",
  "درخواست گزاروں کو پیغام",
  "مراسلة المتقدمين",
  "给申请人发消息",
  "Mesej pemohon"
 ],
 [
  "Ownership transfer",
  "ملکیت کی منتقلی",
  "نقل الملكية",
  "所有权转让",
  "Pemindahan pemilikan"
 ],
 [
  "Transfer declined.",
  "منتقلی سے انکار کر دیا۔",
  "رُفض النقل.",
  "转让已拒绝。",
  "Pemindahan ditolak."
 ],
 [
  "Shortlist updated.",
  "Shortlist اپ ڈیٹ ہو گئی۔",
  "حُدّثت القائمة المختصرة.",
  "候选名单已更新。",
  "Senarai pendek dikemas kini."
 ],
 [
  "Grant free credits",
  "مفت کریڈٹ دیں",
  "منح أرصدة مجانية",
  "授予免费积分",
  "Berikan kredit percuma"
 ],
 [
  "Late cancel action",
  "تاخیر منسوخی پر عمل",
  "إجراء الإلغاء المتأخر",
  "迟取消处理",
  "Tindakan pembatalan lewat"
 ],
 [
  "Allow + record fee",
  "اجازت + فیس درج",
  "السماح + تسجيل الرسوم",
  "允许 + 记录费用",
  "Benarkan + rekod yuran"
 ],
 [
  "Recent fee records",
  "حالیہ فیس ریکارڈ",
  "سجلات الرسوم الأخيرة",
  "最近费用记录",
  "Rekod yuran terkini"
 ],
 [
  "Your promo credits",
  "آپ کے پرومو کریڈٹ",
  "أرصدتك الترويجية",
  "您的促销积分",
  "Kredit promosi anda"
 ],
 [
  "Rewarded referrals",
  "انعام یافتہ حوالے",
  "الإحالات المكافأة",
  "已奖励推荐",
  "Rujukan diberi ganjaran"
 ],
 [
  "Payments in system",
  "سسٹم میں ادائیگیاں",
  "المدفوعات في النظام",
  "系统中的付款",
  "Bayaran dalam sistem"
 ],
 [
  "resolution (hours)",
  "حل (گھنٹے)",
  "الحل (ساعات)",
  "解决（小时）",
  "penyelesaian (jam)"
 ],
 [
  "Rate limit reached",
  "حد پوری ہو گئی",
  "بُلغ حد المعدل",
  "已达到速率限制",
  "Had kadar dicapai"
 ],
 [
  "Server rate limits",
  "سرور کی حدیں",
  "حدود معدل الخادم",
  "服务器速率限制",
  "Had kadar pelayan"
 ],
 [
  "Paused (seat held)",
  "روکا گیا (نشست محفوظ)",
  "متوقف مؤقتًا (المقعد محفوظ)",
  "已暂停（名额保留）",
  "Dijeda (tempat dipegang)"
 ],
 [
  "Your group classes",
  "آپ کی گروپ کلاسیں",
  "حصصك الجماعية",
  "您的团体课",
  "Kelas kumpulan anda"
 ],
 [
  "Lifecycle settings",
  "لائف سائیکل ترتیبات",
  "إعدادات دورة الحياة",
  "生命周期设置",
  "Tetapan kitaran hayat"
 ],
 [
  "Subscription kept.",
  "سبسکرپشن جاری رکھی گئی۔",
  "أُبقي على الاشتراك.",
  "订阅已保留。",
  "Langganan dikekalkan."
 ],
 [
  "Attendance marked.",
  "حاضری لگ گئی۔",
  "سُجّل الحضور.",
  "出勤已标记。",
  "Kehadiran ditanda."
 ],
 [
  "reminder lead days",
  "یاد دہانی پیشگی دن",
  "أيام مهلة التذكير",
  "提醒提前天数",
  "hari pendahuluan peringatan"
 ],
 [
  "Confirm reschedule",
  "تبدیلی کی تصدیق کریں",
  "تأكيد إعادة الجدولة",
  "确认重新安排",
  "Sahkan penjadualan semula"
 ],
 [
  "Substitute teacher",
  "متبادل استاد",
  "معلم بديل",
  "代课教师",
  "Guru pengganti"
 ],
 [
  "Choose substitute…",
  "متبادل منتخب کریں…",
  "اختر بديلًا…",
  "选择代课教师…",
  "Pilih pengganti…"
 ],
 [
  "Request substitute",
  "متبادل کی درخواست",
  "طلب بديل",
  "申请代课教师",
  "Minta pengganti"
 ],
 [
  "Extra session date",
  "اضافی سیشن کی تاریخ",
  "تاريخ الجلسة الإضافية",
  "额外课程日期",
  "Tarikh sesi tambahan"
 ],
 [
  "learners allocated",
  "طلبہ شامل",
  "المتعلمون المخصَّصون",
  "已分配学员",
  "pelajar diperuntukkan"
 ],
 [
  "Add another window",
  "ایک اور وقت شامل کریں",
  "إضافة نافذة أخرى",
  "添加另一个时间段",
  "Tambah tetingkap lain"
 ],
 [
  "Save as draft only",
  "صرف مسودہ محفوظ کریں",
  "الحفظ كمسودة فقط",
  "仅保存为草稿",
  "Simpan sebagai draf sahaja"
 ],
 [
  "Individual learner",
  "انفرادی طالب علم",
  "متعلم فردي",
  "个人学员",
  "Pelajar individu"
 ],
 [
  "Contact this tutor",
  "اس استاد سے رابطہ",
  "التواصل مع هذا المعلم",
  "联系此教师",
  "Hubungi tutor ini"
 ],
 [
  "Invalid time range",
  "غلط وقت",
  "نطاق وقت غير صالح",
  "无效时间范围",
  "Julat masa tidak sah"
 ],
 [
  "Open employer jobs",
  "کھلی آجر ملازمتیں",
  "وظائف أصحاب العمل المفتوحة",
  "未结雇主职位",
  "Kerja majikan terbuka"
 ],
 [
  "Approved & applied",
  "منظور اور نافذ",
  "تمت الموافقة والتطبيق",
  "已批准并应用",
  "Diluluskan & digunakan"
 ],
 [
  "Cancel my proposal",
  "میری تجویز منسوخ کریں",
  "إلغاء مقترحي",
  "取消我的提案",
  "Batalkan cadangan saya"
 ],
 [
  "Propose a decision",
  "فیصلے کی تجویز",
  "اقتراح قرار",
  "提议决定",
  "Cadangkan keputusan"
 ],
 [
  "tutor no-show rate",
  "استاد غیر حاضری شرح",
  "معدل عدم حضور المعلم",
  "教师未出席率",
  "kadar tutor tidak hadir"
 ],
 [
  "Payments by status",
  "ادائیگیاں بلحاظ حالت",
  "المدفوعات حسب الحالة",
  "按状态列出的付款",
  "Bayaran mengikut status"
 ],
 [
  "Invoices by status",
  "انوائس بلحاظ حالت",
  "الفواتير حسب الحالة",
  "按状态列出的发票",
  "Invois mengikut status"
 ],
 [
  "Your original work",
  "آپ کا اصل کام",
  "عملك الأصلي",
  "您的原创作品",
  "Karya asal anda"
 ],
 [
  "No refund requests",
  "کوئی ریفنڈ درخواست نہیں",
  "لا توجد طلبات استرداد",
  "无退款请求",
  "Tiada permintaan bayaran balik"
 ],
 [
  "Resource takedowns",
  "وسیلہ ٹیک ڈاؤن",
  "عمليات إزالة الموارد",
  "资源下架",
  "Penurunan sumber"
 ],
 [
  "Integration status",
  "Integration کی حالت",
  "حالة التكامل",
  "集成状态",
  "Status integrasi"
 ],
 [
  "Incident resolved.",
  "Incident حل ہو گیا۔",
  "حُلّت الحادثة.",
  "事件已解决。",
  "Insiden diselesaikan."
 ],
 [
  "Incident reopened.",
  "Incident دوبارہ کھل گیا۔",
  "أُعيد فتح الحادثة.",
  "事件已重新开启。",
  "Insiden dibuka semula."
 ],
 [
  "Run reconciliation",
  "مفاہمت چلائیں",
  "تشغيل التسوية",
  "运行对账",
  "Jalankan penyesuaian"
 ],
 [
  "No counter-notices",
  "کوئی جوابی نوٹس نہیں",
  "لا توجد إشعارات مضادة",
  "无反通知",
  "Tiada notis balas"
 ],
 [
  "Per-staff workload",
  "فی عملہ بوجھ",
  "عبء العمل لكل موظف",
  "每位员工工作量",
  "Beban kerja setiap kakitangan"
 ],
 [
  "Recent backup runs",
  "حالیہ backup runs",
  "عمليات النسخ الاحتياطي الأخيرة",
  "最近备份运行",
  "Larian sandaran terkini"
 ],
 [
  "Verified institute",
  "تصدیق شدہ ادارہ",
  "معهد موثّق",
  "已验证机构",
  "Institut disahkan"
 ],
 [
  "approved course(s)",
  "منظور شدہ کورس",
  "دورة/دورات معتمدة",
  "已批准课程",
  "kursus diluluskan"
 ],
 [
  "My course requests",
  "میری کورس درخواستیں",
  "طلبات دوراتي",
  "我的课程请求",
  "Permintaan kursus saya"
 ],
 [
  "Message (optional)",
  "پیغام (اختیاری)",
  "الرسالة (اختياري)",
  "消息（可选）",
  "Mesej (pilihan)"
 ],
 [
  "Submit application",
  "درخواست بھیجیں",
  "تقديم الطلب",
  "提交申请",
  "Hantar permohonan"
 ],
 [
  "Recent conversions",
  "حالیہ تبدیلیاں",
  "التحويلات الأخيرة",
  "最近转化",
  "Penukaran terkini"
 ],
 [
  "Affiliates (admin)",
  "ایفیلیٹس (admin)",
  "الشركاء التابعون (المشرف)",
  "联盟成员（管理员）",
  "Afiliasi (pentadbir)"
 ],
 [
  "Resolve as present",
  "حاضر قرار دیں",
  "الحسم كحاضر",
  "判定为出席",
  "Selesaikan sebagai hadir"
 ],
 [
  "Attendance dispute",
  "حاضری تنازع",
  "نزاع الحضور",
  "出勤争议",
  "Pertikaian kehadiran"
 ],
 [
  "Refunds & disputes",
  "ریفنڈ اور تنازعات",
  "عمليات الاسترداد والنزاعات",
  "退款与争议",
  "Bayaran balik & pertikaian"
 ],
 [
  "Back to my billing",
  "میری بلنگ پر واپس",
  "العودة إلى فوترتي",
  "返回我的账单",
  "Kembali ke pengebilan saya"
 ],
 [
  "Unlink from course",
  "کورس سے الگ کریں",
  "إلغاء الربط من الدورة",
  "取消与课程的关联",
  "Nyahpaut daripada kursus"
 ],
 [
  "Ends on (optional)",
  "اختتام",
  "ينتهي في (اختياري)",
  "结束日期（可选）",
  "Berakhir pada (pilihan)"
 ],
 [
  "Min fee per lesson",
  "فی سبق کم از کم فیس",
  "الحد الأدنى للرسوم لكل درس",
  "每课最低费用",
  "Yuran minimum setiap pelajaran"
 ],
 [
  "Max fee per lesson",
  "فی سبق زیادہ سے زیادہ فیس",
  "الحد الأقصى للرسوم لكل درس",
  "每课最高费用",
  "Yuran maksimum setiap pelajaran"
 ],
 [
  "No new lead charge.",
  "کوئی نیا lead چارج نہیں۔",
  "لا توجد رسوم عميل محتمل جديدة.",
  "无新的线索费用。",
  "Tiada caj petunjuk baharu."
 ],
 [
  "Enrollment requests",
  "داخلے کی درخواستیں",
  "طلبات التسجيل",
  "报名请求",
  "Permintaan pendaftaran"
 ],
 [
  "Browse all subjects",
  "تمام مضامین دیکھیں",
  "تصفح كل المواد",
  "浏览所有科目",
  "Layari semua subjek"
 ],
 [
  "Cancel whole series",
  "پوری سیریز منسوخ کریں",
  "إلغاء السلسلة بالكامل",
  "取消整个系列",
  "Batalkan keseluruhan siri"
 ],
 [
  "Approve replacement",
  "تبدیلی منظور کریں",
  "الموافقة على الاستبدال",
  "批准替换",
  "Luluskan penggantian"
 ],
 [
  "Unavailable (block)",
  "غیر دستیاب (روکیں)",
  "غير متاح (حظر)",
  "不可用（屏蔽）",
  "Tidak tersedia (sekat)"
 ],
 [
  "Sponsored placement",
  "اشتہاری جگہ",
  "موضع مدعوم إعلانيًا",
  "赞助展示",
  "Kedudukan ditaja"
 ],
 [
  "Privacy & retention",
  "پرائیویسی و retention",
  "الخصوصية والاحتفاظ",
  "隐私与保留",
  "Privasi & pengekalan"
 ],
 [
  "No assignments yet.",
  "ابھی کوئی assignment نہیں۔",
  "لا توجد تعيينات بعد.",
  "暂无分配。",
  "Tiada tugasan lagi."
 ],
 [
  "Manage team members",
  "ٹیم ارکان کا انتظام",
  "إدارة أعضاء الفريق",
  "管理团队成员",
  "Urus ahli pasukan"
 ],
 [
  "Balance (protected)",
  "بیلنس (محفوظ)",
  "الرصيد (محمي)",
  "余额（受保护）",
  "Baki (dilindungi)"
 ],
 [
  "Cancel this lesson?",
  "یہ سبق منسوخ کریں؟",
  "إلغاء هذا الدرس؟",
  "取消此课程？",
  "Batalkan pelajaran ini?"
 ],
 [
  "Mark tutor no-show?",
  "استاد کو غیر حاضر درج کریں؟",
  "تعليم المعلم كغير حاضر؟",
  "将教师标记为未出席？",
  "Tandakan tutor tidak hadir?"
 ],
 [
  "Free window (hours)",
  "مفت مدت (گھنٹے)",
  "نافذة مجانية (ساعات)",
  "免费时段（小时）",
  "Tetingkap percuma (jam)"
 ],
 [
  "No fee records yet.",
  "ابھی کوئی فیس ریکارڈ نہیں۔",
  "لا توجد سجلات رسوم بعد.",
  "暂无费用记录。",
  "Tiada rekod yuran lagi."
 ],
 [
  "evidence references",
  "ثبوت حوالے",
  "مراجع الأدلة",
  "证据参考",
  "rujukan bukti"
 ],
 [
  "Resolve with reason",
  "وجہ کے ساتھ حل کریں",
  "الحل مع ذكر السبب",
  "附原因解决",
  "Selesaikan dengan sebab"
 ],
 [
  "contact fingerprint",
  "رابطہ فنگر پرنٹ",
  "بصمة التواصل",
  "联系指纹",
  "cap jari hubungan"
 ],
 [
  "Current period ends",
  "موجودہ مدت ختم",
  "تنتهي الفترة الحالية",
  "当前周期结束",
  "Tempoh semasa berakhir"
 ],
 [
  "see My enrollments.",
  "میرے داخلے دیکھیں۔",
  "راجع تسجيلاتي.",
  "查看我的报名。",
  "lihat Pendaftaran saya."
 ],
 [
  "Total due (preview)",
  "کل واجب (پیش منظر)",
  "إجمالي المستحق (معاينة)",
  "应付总额（预览）",
  "Jumlah perlu dibayar (pratonton)"
 ],
 [
  "Record-only receipt",
  "ریکارڈ رسید",
  "إيصال للتسجيل فقط",
  "仅记录收据",
  "Resit rekod sahaja"
 ],
 [
  "grace reminder days",
  "رعایت یاد دہانی دن",
  "أيام تذكير فترة السماح",
  "宽限提醒天数",
  "hari peringatan ihsan"
 ],
 [
  "Substitute accepted",
  "متبادل نے قبول کر لیا",
  "قبل البديل",
  "代课教师已接受",
  "Pengganti menerima"
 ],
 [
  "Substitute assigned",
  "متبادل مقرر کر دیا گیا",
  "عُيّن البديل",
  "已分配代课教师",
  "Pengganti ditugaskan"
 ],
 [
  "Substitute declined",
  "متبادل نے انکار کر دیا",
  "رفض البديل",
  "代课教师已拒绝",
  "Pengganti menolak"
 ],
 [
  "Extra session added",
  "اضافی سیشن شامل ہو گیا",
  "أُضيفت جلسة إضافية",
  "已添加额外课程",
  "Sesi tambahan ditambah"
 ],
 [
  "Country market mode",
  "ملکی مارکیٹ موڈ",
  "وضع سوق الدولة",
  "国家市场模式",
  "Mod pasaran negara"
 ],
 [
  "Proposal cancelled.",
  "تجویز منسوخ ہو گئی۔",
  "أُلغي المقترح.",
  "提案已取消。",
  "Cadangan dibatalkan."
 ],
 [
  "Documents submitted",
  "دستاویزات جمع شدہ",
  "المستندات المقدَّمة",
  "已提交文件",
  "Dokumen dihantar"
 ],
 [
  "Oldest open tickets",
  "سب سے پرانے کھلے ٹکٹ",
  "أقدم التذاكر المفتوحة",
  "最早的未结工单",
  "Tiket terbuka tertua"
 ],
 [
  "Oldest open reports",
  "سب سے پرانی کھلی رپورٹس",
  "أقدم التقارير المفتوحة",
  "最早的未结报告",
  "Laporan terbuka tertua"
 ],
 [
  "No takedown reports",
  "کوئی ٹیک ڈاؤن رپورٹ نہیں",
  "لا توجد تقارير إزالة",
  "无下架报告",
  "Tiada laporan penurunan"
 ],
 [
  "Error logs & alerts",
  "Error logs اور alerts",
  "سجلات الأخطاء والتنبيهات",
  "错误日志与提醒",
  "Log ralat & amaran"
 ],
 [
  "Owner (super admin)",
  "مالک (super admin)",
  "المالك (المشرف الأعلى)",
  "所有者（超级管理员）",
  "Pemilik (pentadbir super)"
 ],
 [
  "No incidents match.",
  "کوئی incident نہیں ملا۔",
  "لا توجد حوادث مطابقة.",
  "没有匹配的事件。",
  "Tiada insiden yang sepadan."
 ],
 [
  "No events received.",
  "کوئی event نہیں آیا۔",
  "لا توجد أحداث مستلمة.",
  "未收到任何事件。",
  "Tiada peristiwa diterima."
 ],
 [
  "File counter-notice",
  "جوابی نوٹس جمع کریں",
  "تقديم إشعار مضاد",
  "提交反通知",
  "Failkan notis balas"
 ],
 [
  "Save policy numbers",
  "پالیسی اعداد محفوظ کریں",
  "حفظ أرقام السياسة",
  "保存政策数字",
  "Simpan nombor dasar"
 ],
 [
  "No series returned.",
  "کوئی سلسلہ نہیں ملا۔",
  "لم يتم إرجاع أي سلسلة.",
  "未返回任何系列。",
  "Tiada siri dikembalikan."
 ],
 [
  "verified-only basis",
  "صرف verified بنیاد",
  "على أساس التحقق فقط",
  "仅以已验证为基础",
  "atas dasar disahkan sahaja"
 ],
 [
  "Record verified run",
  "Verified run درج کریں",
  "تسجيل التشغيل الموثّق",
  "记录已验证的运行",
  "Rekod larian yang disahkan"
 ],
 [
  "Stale after (hours)",
  "کتنے گھنٹے بعد پرانا",
  "يصبح قديمًا بعد (ساعات)",
  "过期时间（小时）后",
  "Menjadi lapuk selepas (jam)"
 ],
 [
  "Admin course review",
  "ایڈمن کورس جائزہ",
  "مراجعة الإدارة للدورة",
  "管理员课程审核",
  "Semakan kursus pentadbir"
 ],
 [
  "My stats (own only)",
  "میرے اعداد",
  "إحصائياتي (خاصتي فقط)",
  "我的统计（仅限本人）",
  "Statistik saya (milik sendiri sahaja)"
 ],
 [
  "Commission % (0–50)",
  "کمیشن %",
  "العمولة % (0–50)",
  "佣金 % (0–50)",
  "Komisen % (0–50)"
 ],
 [
  "No ledger rows yet.",
  "ابھی لیجر خالی ہے۔",
  "لا توجد صفوف دفتر أستاذ بعد.",
  "暂无账本行。",
  "Belum ada baris lejar."
 ],
 [
  "Your finance access",
  "آپ کی رسائی",
  "وصولك إلى المالية",
  "您的财务访问权限",
  "Akses kewangan anda"
 ],
 [
  "Submit for checking",
  "جانچ کے لیے بھیجیں",
  "إرسال للفحص",
  "提交检查",
  "Hantar untuk semakan"
 ],
 [
  "Booking fee records",
  "بکنگ فیس ریکارڈ",
  "سجلات رسوم الحجز",
  "预订费记录",
  "Rekod yuran tempahan"
 ],
 [
  "New contract record",
  "نیا معاہدہ ریکارڈ",
  "سجل عقد جديد",
  "新合同记录",
  "Rekod kontrak baharu"
 ],
 [
  "See billing records",
  "بلنگ ریکارڈ دیکھیں",
  "عرض سجلات الفوترة",
  "查看账单记录",
  "Lihat rekod pengebilan"
 ],
 [
  "Sold out — waitlist",
  "نشستیں ختم — انتظار کی فہرست",
  "نفدت الأماكن — قائمة الانتظار",
  "已售罄 — 候补名单",
  "Habis dijual — senarai menunggu"
 ],
 [
  "No public plans yet.",
  "ابھی کوئی عوامی پلان نہیں۔",
  "لا توجد خطط عامة بعد.",
  "暂无公开计划。",
  "Belum ada pelan awam."
 ],
 [
  "Save package version",
  "پیکیج محفوظ کریں",
  "حفظ إصدار الحزمة",
  "保存套餐版本",
  "Simpan versi pakej"
 ],
 [
  "Find available tutor",
  "دستیاب استاد",
  "العثور على مدرّس متاح",
  "查找可用教师",
  "Cari tutor yang tersedia"
 ],
 [
  "Budget (record-only)",
  "بجٹ (صرف ریکارڈ)",
  "الميزانية (للتسجيل فقط)",
  "预算（仅记录）",
  "Bajet (rekod sahaja)"
 ],
 [
  "My job / requirement",
  "میری نوکری / ضرورت",
  "وظيفتي / متطلبي",
  "我的工作 / 需求",
  "Pekerjaan / keperluan saya"
 ],
 [
  "Advertise on Leresta",
  "Leresta پر اشتہار",
  "الإعلان على Leresta",
  "在 Leresta 上投放广告",
  "Iklan di Leresta"
 ],
 [
  "Accepted — scheduled",
  "قبول — شیڈول",
  "مقبول — مجدول",
  "已接受 — 已安排",
  "Diterima — dijadualkan"
 ],
 [
  "Show eligible tutors",
  "اہل استاد دکھائیں",
  "إظهار المدرّسين المؤهلين",
  "显示符合条件的教师",
  "Tunjukkan tutor yang layak"
 ],
 [
  "Team invites for you",
  "آپ کے لیے ٹیم دعوتیں",
  "دعوات الفريق لك",
  "给您的团队邀请",
  "Jemputan pasukan untuk anda"
 ],
 [
  "Shortlist applicants",
  "Shortlist",
  "إدراج المتقدمين في القائمة المختصرة",
  "筛选候选人",
  "Senarai pendek pemohon"
 ],
 [
  "Expired free credits",
  "ختم شدہ مفت کریڈٹ",
  "الاعتمادات المجانية المنتهية",
  "已过期的免费积分",
  "Kredit percuma tamat tempoh"
 ],
 [
  "Run expiry sweep now",
  "ابھی expiry چلائیں",
  "تشغيل مسح انتهاء الصلاحية الآن",
  "立即运行过期清理",
  "Jalankan sapuan tamat tempoh sekarang"
 ],
 [
  "Granted. New balance",
  "دے دیے گئے۔ نیا بیلنس",
  "تم المنح. الرصيد الجديد",
  "已授予。新余额",
  "Diberikan. Baki baharu"
 ],
 [
  "no payments recorded",
  "کوئی ادائیگی درج نہیں",
  "لا توجد مدفوعات مسجلة",
  "无已记录付款",
  "tiada pembayaran direkodkan"
 ],
 [
  "policy actions (30d)",
  "پالیسی کارروائیاں (30 دن)",
  "إجراءات السياسة (30 يومًا)",
  "政策操作（30天）",
  "tindakan dasar (30 hari)"
 ],
 [
  "Browse group classes",
  "گروپ کلاسیں دیکھیں",
  "تصفح الحصص الجماعية",
  "浏览团体课程",
  "Layari kelas kumpulan"
 ],
 [
  "Create a group class",
  "گروپ کلاس بنائیں",
  "إنشاء حصة جماعية",
  "创建团体课程",
  "Cipta kelas kumpulan"
 ],
 [
  "No waiting requests.",
  "کوئی منتظر درخواست نہیں۔",
  "لا توجد طلبات انتظار.",
  "没有等待中的请求。",
  "Tiada permintaan menunggu."
 ],
 [
  "Keep my subscription",
  "سبسکرپشن جاری رکھیں",
  "الاحتفاظ باشتراكي",
  "保留我的订阅",
  "Kekalkan langganan saya"
 ],
 [
  "Revoke at period end",
  "مدت آخر پر منسوخ",
  "الإلغاء عند انتهاء الفترة",
  "期末撤销",
  "Batalkan pada akhir tempoh"
 ],
 [
  "Grace days (default)",
  "رعایت دن (طے شدہ)",
  "أيام السماح (افتراضي)",
  "宽限天数（默认）",
  "Hari tangguh (lalai)"
 ],
 [
  "attendance allocated",
  "حاضری شامل",
  "تم تخصيص الحضور",
  "已分配出勤",
  "kehadiran diperuntukkan"
 ],
 [
  "Lesson language code",
  "سبق کی زبان کوڈ",
  "رمز لغة الدرس",
  "课程语言代码",
  "Kod bahasa pelajaran"
 ],
 [
  "Edit & review status",
  "تبدیلی اور جائزہ حالت",
  "حالة التحرير والمراجعة",
  "编辑与审核状态",
  "Status edit & semakan"
 ],
 [
  "visible publicly now",
  "اب عوامی طور پر نظر آ رہی ہیں",
  "ظاهر للعامة الآن",
  "现在公开可见",
  "kelihatan umum sekarang"
 ],
 [
  "Institutes submitted",
  "ادارے جمع شدہ",
  "المعاهد المقدَّمة",
  "已提交的机构",
  "Institusi dihantar"
 ],
 [
  "Sessions next 7 days",
  "اگلے 7 دن کے سیشن",
  "الجلسات خلال 7 أيام قادمة",
  "未来 7 天的课程",
  "Sesi 7 hari akan datang"
 ],
 [
  "Good-faith statement",
  "نیک نیتی کا بیان",
  "بيان حسن النية",
  "诚信声明",
  "Pernyataan niat baik"
 ],
 [
  "Timeline note added.",
  "Timeline نوٹ شامل ہوا۔",
  "تمت إضافة ملاحظة الجدول الزمني.",
  "已添加时间线备注。",
  "Nota garis masa ditambah."
 ],
 [
  "My own original work",
  "میرا اپنا اصل کام",
  "عملي الأصلي الخاص",
  "我自己的原创作品",
  "Karya asal saya sendiri"
 ],
 [
  "Counter-notice queue",
  "جوابی نوٹس قطار",
  "قائمة انتظار الإشعارات المضادة",
  "反通知队列",
  "Baris gilir notis balas"
 ],
 [
  "Backup needs action.",
  "Backup پر کارروائی درکار ہے۔",
  "النسخ الاحتياطي يحتاج إلى إجراء.",
  "备份需要处理。",
  "Sandaran memerlukan tindakan."
 ],
 [
  "My affiliate account",
  "میرا ایفیلیٹ اکاؤنٹ",
  "حسابي التابع",
  "我的联盟账户",
  "Akaun sekutu saya"
 ],
 [
  "Currency (3 letters)",
  "کرنسی",
  "العملة (3 أحرف)",
  "货币（3 个字母）",
  "Mata wang (3 huruf)"
 ],
 [
  "Remove the fee range",
  "فیس کی حد ہٹائیں",
  "إزالة نطاق الرسوم",
  "移除费用范围",
  "Alih keluar julat yuran"
 ],
 [
  "Issued (record only)",
  "جاری (صرف ریکارڈ)",
  "تم الإصدار (للتسجيل فقط)",
  "已发行（仅记录）",
  "Dikeluarkan (rekod sahaja)"
 ],
 [
  "Recorded — no charge",
  "ریکارڈ — کوئی چارج نہیں",
  "تم التسجيل — لا رسوم",
  "已记录 — 不收费",
  "Direkodkan — tiada caj"
 ],
 [
  "Issue receipt record",
  "رسید ریکارڈ جاری کریں",
  "إصدار سجل إيصال",
  "开具收据记录",
  "Keluarkan rekod resit"
 ],
 [
  "Linked group classes",
  "منسلک گروپ کلاسیں",
  "الحصص الجماعية المرتبطة",
  "已关联的团体课程",
  "Kelas kumpulan berkaitan"
 ],
 [
  "Link course to class",
  "کورس کو کلاس سے منسلک کریں",
  "ربط الدورة بالحصة",
  "将课程关联到班级",
  "Pautkan kursus ke kelas"
 ],
 [
  "Billing & next class",
  "بلنگ اور اگلی کلاس",
  "الفوترة والحصة التالية",
  "账单与下一节课",
  "Pengebilan & kelas seterusnya"
 ],
 [
  "Tutor search filters",
  "استاد تلاش فلٹرز",
  "عوامل تصفية بحث المدرّسين",
  "教师搜索筛选器",
  "Penapis carian tutor"
 ],
 [
  "Checking join window…",
  "جانچ ہو رہی ہے…",
  "جارٍ التحقق من نافذة الانضمام…",
  "正在检查加入时间窗口…",
  "Menyemak tetingkap sertai…"
 ],
 [
  "Institutes on Leresta",
  "Leresta پر ادارے",
  "المعاهد على Leresta",
  "Leresta 上的机构",
  "Institusi di Leresta"
 ],
 [
  "Register an institute",
  "ادارہ رجسٹر کریں",
  "تسجيل معهد",
  "注册机构",
  "Daftar institusi"
 ],
 [
  "Correct attendance to",
  "حاضری درست کریں",
  "تصحيح الحضور إلى",
  "将出勤更正为",
  "Betulkan kehadiran kepada"
 ],
 [
  "Booking ID (optional)",
  "بکنگ ID (اختیاری)",
  "معرّف الحجز (اختياري)",
  "预订 ID（可选）",
  "ID tempahan (pilihan)"
 ],
 [
  "No open requirements.",
  "کوئی کھلی ضرورت نہیں۔",
  "لا توجد متطلبات مفتوحة.",
  "没有开放的需求。",
  "Tiada keperluan terbuka."
 ],
 [
  "Checking eligibility…",
  "اہلیت جانچی جا رہی ہے…",
  "جارٍ التحقق من الأهلية…",
  "正在检查资格…",
  "Menyemak kelayakan…"
 ],
 [
  "please respond before",
  "جواب دیں",
  "يرجى الرد قبل",
  "请在以下时间前回复",
  "sila balas sebelum"
 ],
 [
  "Enter an email first.",
  "پہلے ای میل لکھیں۔",
  "أدخل بريدًا إلكترونيًا أولًا.",
  "请先输入电子邮件。",
  "Masukkan e-mel dahulu."
 ],
 [
  "OFF — nothing expires",
  "آف — کچھ ختم نہیں ہوتا",
  "إيقاف — لا ينتهي شيء",
  "已关闭 — 无任何过期",
  "MATI — tiada yang tamat tempoh"
 ],
 [
  "Recent credit history",
  "حالیہ کریڈٹ ہسٹری",
  "سجل الاعتمادات الأخير",
  "最近的积分历史",
  "Sejarah kredit terkini"
 ],
 [
  "missing source/reason",
  "source/reason غائب",
  "المصدر/السبب مفقود",
  "缺少来源/原因",
  "sumber/sebab tiada"
 ],
 [
  "Mark learner no-show?",
  "طالب علم کو غیر حاضر درج کریں؟",
  "وضع علامة غياب على المتعلم؟",
  "将学员标记为未到场？",
  "Tandakan pelajar tidak hadir?"
 ],
 [
  "Late reschedule fee %",
  "تاخیر تبدیلی فیس %",
  "رسوم إعادة الجدولة المتأخرة %",
  "迟改期费 %",
  "Yuran penjadualan semula lewat %"
 ],
 [
  "Learner no-show fee %",
  "طالب علم غیر حاضری فیس %",
  "رسوم غياب المتعلم %",
  "学员未到场费 %",
  "Yuran pelajar tidak hadir %"
 ],
 [
  "Reason for dismissing",
  "خارج کرنے کی وجہ",
  "سبب الرفض",
  "驳回原因",
  "Sebab penolakan"
 ],
 [
  "Request sent. Status:",
  "درخواست بھیج دی گئی۔ حالت:",
  "تم إرسال الطلب. الحالة:",
  "请求已发送。状态：",
  "Permintaan dihantar. Status:"
 ],
 [
  "paid through (record)",
  "مدت ختم (ریکارڈ)",
  "مدفوع حتى (سجل)",
  "已付至（记录）",
  "dibayar sehingga (rekod)"
 ],
 [
  "Upload intents so far",
  "اب تک اپلوڈ اجازتیں",
  "نوايا الرفع حتى الآن",
  "至今的上传意图",
  "Niat muat naik setakat ini"
 ],
 [
  "Loading API versions…",
  "API ورژن لوڈ ہو رہے ہیں…",
  "جارٍ تحميل إصدارات API…",
  "正在加载 API 版本…",
  "Memuatkan versi API…"
 ],
 [
  "Show all admins' jobs",
  "تمام ایڈمنز کی جابز دکھائیں",
  "إظهار وظائف جميع المسؤولين",
  "显示所有管理员的工作",
  "Tunjukkan pekerjaan semua pentadbir"
 ],
 [
  "Send for CEO decision",
  "CEO فیصلے کے لیے بھیجیں",
  "الإرسال لقرار الرئيس التنفيذي",
  "发送给 CEO 决策",
  "Hantar untuk keputusan CEO"
 ],
 [
  "Approvals backlog age",
  "منظوریوں کی قطار کی عمر",
  "عمر تراكم الموافقات",
  "审批积压时长",
  "Usia tunggakan kelulusan"
 ],
 [
  "CEO decisions pending",
  "CEO فیصلے باقی",
  "قرارات الرئيس التنفيذي المعلقة",
  "待处理的 CEO 决策",
  "Keputusan CEO menunggu"
 ],
 [
  "Oldest tutors waiting",
  "سب سے پرانے منتظر اساتذہ",
  "أقدم المدرّسين المنتظرين",
  "等待最久的教师",
  "Tutor menunggu paling lama"
 ],
 [
  "median first response",
  "درمیانی پہلا جواب",
  "متوسط أول رد (وسيط)",
  "首次回复中位数",
  "median respons pertama"
 ],
 [
  "Plan requests pending",
  "پلان درخواستیں باقی",
  "طلبات الخطة المعلقة",
  "待处理的计划请求",
  "Permintaan pelan menunggu"
 ],
 [
  "Over-capacity classes",
  "گنجائش سے زیادہ کلاسیں",
  "حصص فوق السعة",
  "超容量班级",
  "Kelas melebihi kapasiti"
 ],
 [
  "Oldest class requests",
  "سب سے پرانی کلاس درخواستیں",
  "أقدم طلبات الحصص",
  "最早的课程请求",
  "Permintaan kelas paling lama"
 ],
 [
  "Stale backup warning.",
  "پرانے backup کی تنبیہ۔",
  "تحذير النسخ الاحتياطي القديم.",
  "备份过期警告。",
  "Amaran sandaran lapuk."
 ],
 [
  "Recent webhook events",
  "حالیہ webhook events",
  "أحداث webhook الأخيرة",
  "最近的 webhook 事件",
  "Peristiwa webhook terkini"
 ],
 [
  "Enabled (record-only)",
  "فعال",
  "مفعّل (للتسجيل فقط)",
  "已启用（仅记录）",
  "Diaktifkan (rekod sahaja)"
 ],
 [
  "Overdue takedown SLAs",
  "زائد المیعاد ٹیک ڈاؤن SLA",
  "اتفاقيات مستوى خدمة الإزالة المتأخرة",
  "已逾期的下架 SLA",
  "SLA penurunan lewat tempoh"
 ],
 [
  "Finance (counts only)",
  "مالیات (صرف گنتی)",
  "المالية (الأعداد فقط)",
  "财务（仅计数）",
  "Kewangan (kiraan sahaja)"
 ],
 [
  "No versions recorded.",
  "کوئی ورژن درج نہیں۔",
  "لا توجد إصدارات مسجلة.",
  "无已记录版本。",
  "Tiada versi direkodkan."
 ],
 [
  "Offer version history",
  "پیشکش ورژن تاریخ",
  "سجل إصدارات العرض",
  "优惠版本历史",
  "Sejarah versi tawaran"
 ],
 [
  "Settled (record only)",
  "طے شدہ (صرف ریکارڈ)",
  "تمت التسوية (للتسجيل فقط)",
  "已结算（仅记录）",
  "Diselesaikan (rekod sahaja)"
 ],
 [
  "No renewal scheduled.",
  "کوئی تجدید مقرر نہیں۔",
  "لا يوجد تجديد مجدول.",
  "未安排续订。",
  "Tiada pembaharuan dijadualkan."
 ],
 [
  "Schedule an interview",
  "انٹرویو طے کریں",
  "جدولة مقابلة",
  "安排面试",
  "Jadualkan temu duga"
 ],
 [
  "CEO role is read-only.",
  "CEO کردار صرف پڑھنے کے لیے ہے۔",
  "دور الرئيس التنفيذي للقراءة فقط.",
  "CEO 角色为只读。",
  "Peranan CEO adalah baca sahaja."
 ],
 [
  "free credits every day",
  "مفت کریڈٹ روزانہ",
  "اعتمادات مجانية كل يوم",
  "每天免费积分",
  "kredit percuma setiap hari"
 ],
 [
  "Not claimed yet today.",
  "آج ابھی نہیں لیے۔",
  "لم يتم المطالبة بها بعد اليوم.",
  "今天尚未领取。",
  "Belum dituntut hari ini."
 ],
 [
  "credits added. Balance",
  "کریڈٹ شامل۔ بیلنس",
  "تمت إضافة الاعتمادات. الرصيد",
  "积分已添加。余额",
  "kredit ditambah. Baki"
 ],
 [
  "Plan key (a-z, 0-9, _)",
  "پلان کلید",
  "مفتاح الخطة (a-z, 0-9, _)",
  "计划键 (a-z, 0-9, _)",
  "Kunci pelan (a-z, 0-9, _)"
 ],
 [
  "Run expiry/grace sweep",
  "میعاد/گریس سویپ",
  "تشغيل مسح انتهاء الصلاحية/السماح",
  "运行过期/宽限清理",
  "Jalankan sapuan tamat tempoh/tangguh"
 ],
 [
  "Nobody has joined yet.",
  "ابھی کوئی شامل نہیں ہوا۔",
  "لم ينضم أحد بعد.",
  "尚无人加入。",
  "Belum ada sesiapa menyertai."
 ],
 [
  "Public listing consent",
  "عوامی فہرست کی اجازت",
  "موافقة الإدراج العام",
  "公开列表同意",
  "Persetujuan penyenaraian awam"
 ],
 [
  "Score 0–100 (optional)",
  "اسکور 0–100 (اختیاری)",
  "النتيجة 0–100 (اختياري)",
  "分数 0–100（可选）",
  "Skor 0–100 (pilihan)"
 ],
 [
  "You are now the owner.",
  "اب آپ مالک ہیں۔",
  "أنت الآن المالك.",
  "您现在是所有者。",
  "Anda kini pemilik."
 ],
 [
  "Write a message first.",
  "پہلے پیغام لکھیں۔",
  "اكتب رسالة أولًا.",
  "请先写一条消息。",
  "Tulis mesej dahulu."
 ],
 [
  "Credit policy & ledger",
  "کریڈٹ پالیسی اور Ledger",
  "سياسة الاعتمادات ودفتر الأستاذ",
  "积分政策与账本",
  "Dasar kredit & lejar"
 ],
 [
  "Automatic breach sweep",
  "خودکار breach sweep",
  "مسح الخروقات التلقائي",
  "自动违规清理",
  "Sapuan pelanggaran automatik"
 ],
 [
  "first response (hours)",
  "پہلا جواب (گھنٹے)",
  "أول رد (ساعات)",
  "首次回复（小时）",
  "respons pertama (jam)"
 ],
 [
  "Run grace/expiry sweep",
  "رعایت/اختتام sweep چلائیں",
  "تشغيل مسح السماح/انتهاء الصلاحية",
  "运行宽限/过期清理",
  "Jalankan sapuan tangguh/tamat tempoh"
 ],
 [
  "Revoked (record only).",
  "منسوخ ہو گئی (ریکارڈ)۔",
  "تم الإلغاء (للتسجيل فقط).",
  "已撤销（仅记录）。",
  "Dibatalkan (rekod sahaja)."
 ],
 [
  "Sunset date (optional)",
  "بند ہونے کی تاریخ",
  "تاريخ الإيقاف (اختياري)",
  "停用日期（可选）",
  "Tarikh penamatan (pilihan)"
 ],
 [
  "Offer cost for tutors:",
  "اساتذہ کے لیے پیشکش کی قیمت:",
  "تكلفة العرض للمدرّسين:",
  "教师的优惠费用：",
  "Kos tawaran untuk tutor:"
 ],
 [
  "Available at that time",
  "اس وقت دستیاب",
  "متاح في ذلك الوقت",
  "在该时间可用",
  "Tersedia pada masa itu"
 ],
 [
  "Add substitute teacher",
  "متبادل استاد شامل کریں",
  "إضافة معلم بديل",
  "添加代课教师",
  "Tambah guru pengganti"
 ],
 [
  "substitute(s) teaching",
  "متبادل پڑھا رہے ہیں",
  "بديل/بدلاء يدرّسون",
  "代课教师授课中",
  "pengganti mengajar"
 ],
 [
  "My substitute teaching",
  "میری متبادل تدریس",
  "تدريسي كبديل",
  "我的代课教学",
  "Pengajaran pengganti saya"
 ],
 [
  "Teacher tiers compared",
  "ٹیچر درجوں کا موازنہ",
  "مقارنة مستويات المعلمين",
  "教师等级对比",
  "Tahap guru dibandingkan"
 ],
 [
  "Finance reconciliation",
  "مالی مفاہمت",
  "تسوية المالية",
  "财务对账",
  "Penyesuaian kewangan"
 ],
 [
  "Class places requested",
  "کلاس جگہ درکار",
  "أماكن الحصة المطلوبة",
  "申请的课程名额",
  "Tempat kelas diminta"
 ],
 [
  "active past period end",
  "مدت گزرنے کے بعد فعال",
  "نشط بعد انتهاء الفترة",
  "期满后仍有效",
  "aktif selepas tempoh tamat"
 ],
 [
  "Suspended after review",
  "جائزے کے بعد معطل",
  "موقوف بعد المراجعة",
  "审核后暂停",
  "Digantung selepas semakan"
 ],
 [
  "Seller royalty percent",
  "فروخت کنندہ رائلٹی فیصد",
  "نسبة إتاوة البائع",
  "卖家版税百分比",
  "Peratus royalti penjual"
 ],
 [
  "Severity (super admin)",
  "شدت (super admin)",
  "الخطورة (المسؤول الأعلى)",
  "严重程度（超级管理员）",
  "Keterukan (pentadbir super)"
 ],
 [
  "CEO view is read-only.",
  "CEO منظر صرف پڑھنے کے لیے ہے۔",
  "عرض الرئيس التنفيذي للقراءة فقط.",
  "CEO 视图为只读。",
  "Paparan CEO adalah baca sahaja."
 ],
 [
  "No incidents recorded.",
  "کوئی incident درج نہیں۔",
  "لا توجد حوادث مسجلة.",
  "无已记录事件。",
  "Tiada insiden direkodkan."
 ],
 [
  "Incident acknowledged.",
  "Incident تسلیم ہو گیا۔",
  "تم الإقرار بالحادث.",
  "事件已确认。",
  "Insiden diakui."
 ],
 [
  "Maker note (optional):",
  "نوٹ (اختیاری):",
  "ملاحظة الصانع (اختياري):",
  "制单人备注（可选）：",
  "Nota pembuat (pilihan):"
 ],
 [
  "Hiring (recent offers)",
  "بھرتی",
  "التوظيف (العروض الأخيرة)",
  "招聘（近期优惠）",
  "Pengambilan (tawaran terkini)"
 ],
 [
  "Invoices (record only)",
  "انوائس (صرف ریکارڈ)",
  "الفواتير (للتسجيل فقط)",
  "发票（仅记录）",
  "Invois (rekod sahaja)"
 ],
 [
  "No approved course yet",
  "ابھی کوئی منظور شدہ کورس نہیں",
  "لا توجد دورة معتمدة بعد",
  "尚无已批准课程",
  "Belum ada kursus diluluskan"
 ],
 [
  "Load notes for subject",
  "نوٹس دیکھیں",
  "تحميل ملاحظات المادة",
  "加载科目备注",
  "Muatkan nota untuk subjek"
 ],
 [
  "Next class / trial for",
  "اگلی کلاس / ٹرائل کس کے لیے",
  "الحصة / التجربة التالية لـ",
  "下一节课 / 试听对象",
  "Kelas / percubaan seterusnya untuk"
 ],
 [
  "Back to billing lookup",
  "بلنگ تلاش پر واپس",
  "العودة إلى بحث الفوترة",
  "返回账单查询",
  "Kembali ke carian pengebilan"
 ],
 [
  "Learner billing lookup",
  "لرنر بلنگ تلاش",
  "بحث فوترة المتعلم",
  "学员账单查询",
  "Carian pengebilan pelajar"
 ],
 [
  "Subjects (one or more)",
  "مضامین (ایک یا زیادہ)",
  "المواد (واحدة أو أكثر)",
  "科目（一门或多门）",
  "Subjek (satu atau lebih)"
 ],
 [
  "Load my institute plans",
  "میرے ادارے کے پلان",
  "تحميل خطط معهدي",
  "加载我的机构计划",
  "Muatkan pelan institusi saya"
 ],
 [
  "You left the classroom.",
  "آپ نے کلاس روم چھوڑ دیا۔",
  "لقد غادرت الفصل الدراسي.",
  "您已离开教室。",
  "Anda telah meninggalkan bilik darjah."
 ],
 [
  "Pause reason (optional)",
  "وقفے کی وجہ (اختیاری)",
  "سبب الإيقاف المؤقت (اختياري)",
  "暂停原因（可选）",
  "Sebab jeda (pilihan)"
 ],
 [
  "My replacement requests",
  "میری درخواستیں",
  "طلبات الاستبدال الخاصة بي",
  "我的替换请求",
  "Permintaan penggantian saya"
 ],
 [
  "Show attendance history",
  "حاضری تاریخ دیکھیں",
  "إظهار سجل الحضور",
  "显示出勤历史",
  "Tunjukkan sejarah kehadiran"
 ],
 [
  "Write a progress report",
  "پیش رفت رپورٹ لکھیں",
  "كتابة تقرير تقدم",
  "撰写进度报告",
  "Tulis laporan kemajuan"
 ],
 [
  "Available at that time.",
  "اس وقت دستیاب ہیں۔",
  "متاح في ذلك الوقت.",
  "在该时间可用。",
  "Tersedia pada masa itu."
 ],
 [
  "real logged events only",
  "صرف اصل درج شدہ واقعات",
  "الأحداث المسجلة الحقيقية فقط",
  "仅真实记录的事件",
  "peristiwa log sebenar sahaja"
 ],
 [
  "Expired campaigns ended",
  "میعاد ختم مہمات بند",
  "انتهت الحملات المنتهية",
  "已过期活动已结束",
  "Kempen tamat tempoh telah berakhir"
 ],
 [
  "Total events (all time)",
  "کل events",
  "إجمالي الأحداث (كل الوقت)",
  "事件总数（全部时间）",
  "Jumlah peristiwa (sepanjang masa)"
 ],
 [
  "Events by name (window)",
  "Events بلحاظ نام",
  "الأحداث حسب الاسم (النافذة)",
  "按名称的事件（时间窗口）",
  "Peristiwa mengikut nama (tetingkap)"
 ],
 [
  "Assign / reassign tutor",
  "استاد assign/reassign کریں",
  "تعيين / إعادة تعيين مدرّس",
  "分配 / 重新分配教师",
  "Tetapkan / tetapkan semula tutor"
 ],
 [
  "No approved tutors yet.",
  "ابھی کوئی منظور شدہ استاد نہیں۔",
  "لا يوجد مدرّسون معتمدون بعد.",
  "尚无已批准教师。",
  "Belum ada tutor diluluskan."
 ],
 [
  "Organisation applicants",
  "ادارے کے درخواست گزار",
  "المتقدمون من المنظمات",
  "机构申请者",
  "Pemohon organisasi"
 ],
 [
  "ON for new free credits",
  "نئے مفت کریڈٹ کے لیے آن",
  "مفعّل للاعتمادات المجانية الجديدة",
  "对新免费积分开启",
  "HIDUP untuk kredit percuma baharu"
 ],
 [
  "No credit activity yet.",
  "ابھی کوئی کریڈٹ سرگرمی نہیں۔",
  "لا يوجد نشاط اعتمادات بعد.",
  "尚无积分活动。",
  "Belum ada aktiviti kredit."
 ],
 [
  "Reschedule this lesson?",
  "یہ سبق نئے وقت پر رکھیں؟",
  "إعادة جدولة هذا الدرس؟",
  "重新安排这节课？",
  "Jadualkan semula pelajaran ini?"
 ],
 [
  "make-up class or credit",
  "متبادل کلاس یا کریڈٹ",
  "حصة تعويضية أو اعتماد",
  "补课或积分",
  "kelas gantian atau kredit"
 ],
 [
  "Approved — not executed",
  "منظور — ابھی execute نہیں",
  "معتمد — لم يُنفذ",
  "已批准 — 未执行",
  "Diluluskan — tidak dilaksanakan"
 ],
 [
  "Payout requests waiting",
  "زیر التواء payout درخواستیں",
  "طلبات الدفع المنتظرة",
  "等待中的付款请求",
  "Permintaan pembayaran menunggu"
 ],
 [
  "Include resolved/closed",
  "حل شدہ بھی شامل کریں",
  "تضمين المحلولة/المغلقة",
  "包括已解决/已关闭",
  "Sertakan yang diselesaikan/ditutup"
 ],
 [
  "many logins in one hour",
  "ایک گھنٹے میں کئی لاگ اِن",
  "تسجيلات دخول كثيرة في ساعة واحدة",
  "一小时内多次登录",
  "banyak log masuk dalam satu jam"
 ],
 [
  "Loading security flags…",
  "حفاظتی نشان لوڈ ہو رہے ہیں…",
  "جارٍ تحميل علامات الأمان…",
  "正在加载安全标记…",
  "Memuatkan bendera keselamatan…"
 ],
 [
  "Cancelled at period end",
  "مدت آخر پر منسوخ",
  "أُلغي عند انتهاء الفترة",
  "期末已取消",
  "Dibatalkan pada akhir tempoh"
 ],
 [
  "Due for renewal invoice",
  "تجدید انوائس کے لیے تیار",
  "مستحق لفاتورة التجديد",
  "应开续订发票",
  "Perlu invois pembaharuan"
 ],
 [
  "Download attendance CSV",
  "حاضری CSV ڈاؤن لوڈ کریں",
  "تنزيل CSV الحضور",
  "下载出勤 CSV",
  "Muat turun CSV kehadiran"
 ],
 [
  "Add another substitute…",
  "ایک اور متبادل شامل کریں…",
  "إضافة بديل آخر…",
  "添加另一位代课教师…",
  "Tambah pengganti lain…"
 ],
 [
  "with bookings in window",
  "مدت میں بکنگ والے",
  "مع حجوزات في النافذة",
  "在时间窗口内有预订",
  "dengan tempahan dalam tetingkap"
 ],
 [
  "Plan requests by status",
  "پلان درخواستیں",
  "طلبات الخطة حسب الحالة",
  "按状态的计划请求",
  "Permintaan pelan mengikut status"
 ],
 [
  "No error logs recorded.",
  "کوئی error log درج نہیں۔",
  "لا توجد سجلات أخطاء مسجلة.",
  "无已记录错误日志。",
  "Tiada log ralat direkodkan."
 ],
 [
  "Incident owner updated.",
  "Incident مالک بدل گیا۔",
  "تم تحديث مالك الحادث.",
  "事件所有者已更新。",
  "Pemilik insiden dikemas kini."
 ],
 [
  "No journals posted yet.",
  "ابھی کوئی جرنل نہیں۔",
  "لا توجد قيود منشورة بعد.",
  "尚无已发布日记账。",
  "Belum ada jurnal diterbitkan."
 ],
 [
  "counter-notice deadline",
  "جوابی نوٹس کی آخری تاریخ",
  "الموعد النهائي للإشعار المضاد",
  "反通知截止日期",
  "tarikh akhir notis balas"
 ],
 [
  "Staff with work / staff",
  "کام والا عملہ / عملہ",
  "الموظفون ذوو العمل / الموظفون",
  "有工作的员工 / 员工",
  "Kakitangan dengan kerja / kakitangan"
 ],
 [
  "No staff rows returned.",
  "عملے کی قطاریں نہیں ملیں۔",
  "لم يتم إرجاع صفوف موظفين.",
  "未返回员工行。",
  "Tiada baris kakitangan dikembalikan."
 ],
 [
  "Run staleness check now",
  "ابھی staleness جانچ چلائیں",
  "تشغيل فحص القدم الآن",
  "立即运行过期检查",
  "Jalankan semakan kelapukan sekarang"
 ],
 [
  "Completed at (optional)",
  "مکمل ہونے کا وقت (اختیاری)",
  "اكتمل في (اختياري)",
  "完成时间（可选）",
  "Selesai pada (pilihan)"
 ],
 [
  "Re-notify every (hours)",
  "دوبارہ اطلاع ہر (گھنٹے)",
  "إعادة الإشعار كل (ساعات)",
  "每隔（小时）重新通知",
  "Maklumkan semula setiap (jam)"
 ],
 [
  "Allowlisted event types",
  "اجازت یافتہ اقسام",
  "أنواع الأحداث المسموح بها",
  "允许的事件类型",
  "Jenis peristiwa dibenarkan"
 ],
 [
  "Propose posting (maker)",
  "تجویز کریں",
  "اقتراح النشر (الصانع)",
  "提议发布（制单人）",
  "Cadangkan penerbitan (pembuat)"
 ],
 [
  "No course requests yet.",
  "ابھی کوئی کورس درخواست نہیں۔",
  "لا توجد طلبات دورات بعد.",
  "尚无课程请求。",
  "Belum ada permintaan kursus."
 ],
 [
  "Void reason (required):",
  "وجہ:",
  "سبب الإلغاء (مطلوب):",
  "作废原因（必填）：",
  "Sebab pembatalan (diperlukan):"
 ],
 [
  "Or broaden this search:",
  "یا تلاش وسیع کریں:",
  "أو وسّع هذا البحث:",
  "或扩大此搜索：",
  "Atau luaskan carian ini:"
 ],
 [
  "Resource refund request",
  "وسائل ریفنڈ درخواست",
  "طلب استرداد المورد",
  "资源退款请求",
  "Permintaan bayaran balik sumber"
 ],
 [
  "Institute ID (optional)",
  "انسٹیٹیوٹ ID",
  "معرّف المعهد (اختياري)",
  "机构 ID（可选）",
  "ID institusi (pilihan)"
 ],
 [
  "Open refunds & disputes",
  "کھلے ریفنڈ و تنازع",
  "المبالغ المستردة والنزاعات المفتوحة",
  "未结退款与争议",
  "Bayaran balik & pertikaian terbuka"
 ],
 [
  "No open group class yet",
  "ابھی کوئی کھلی گروپ کلاس نہیں",
  "لا توجد حصة جماعية مفتوحة بعد",
  "尚无开放的团体课程",
  "Belum ada kelas kumpulan terbuka"
 ],
 [
  "Countries (one or more)",
  "ممالک (ایک یا زیادہ)",
  "البلدان (واحد أو أكثر)",
  "国家（一个或多个）",
  "Negara (satu atau lebih)"
 ],
 [
  "Save as new rule version",
  "نئے قاعدہ version کے طور پر محفوظ کریں",
  "حفظ كإصدار قاعدة جديد",
  "保存为新规则版本",
  "Simpan sebagai versi peraturan baharu"
 ],
 [
  "Confirm — send offer for",
  "تصدیق — offer بھیجیں بہ",
  "تأكيد — إرسال العرض لـ",
  "确认 — 发送优惠给",
  "Sahkan — hantar tawaran untuk"
 ],
 [
  "New version of a package",
  "پیکیج کا نیا ورژن",
  "إصدار جديد من حزمة",
  "套餐的新版本",
  "Versi baharu pakej"
 ],
 [
  "Session log (join/leave)",
  "سیشن لاگ",
  "سجل الجلسة (انضمام/مغادرة)",
  "会话日志（加入/离开）",
  "Log sesi (sertai/keluar)"
 ],
 [
  "Cancel reason (optional)",
  "منسوخی کی وجہ (اختیاری)",
  "سبب الإلغاء (اختياري)",
  "取消原因（可选）",
  "Sebab pembatalan (pilihan)"
 ],
 [
  "No replacement requests.",
  "کوئی درخواست نہیں۔",
  "لا توجد طلبات استبدال.",
  "没有替换请求。",
  "Tiada permintaan penggantian."
 ],
 [
  "No finished lessons yet.",
  "ابھی کوئی مکمل کلاس نہیں۔",
  "لا توجد دروس منتهية بعد.",
  "尚无已完成的课程。",
  "Belum ada pelajaran selesai."
 ],
 [
  "No progress reports yet.",
  "ابھی کوئی رپورٹ نہیں۔",
  "لا توجد تقارير تقدم بعد.",
  "尚无进度报告。",
  "Belum ada laporan kemajuan."
 ],
 [
  "Extra availability (add)",
  "اضافی دستیابی (بڑھائیں)",
  "توفر إضافي (إضافة)",
  "额外可用时间（添加）",
  "Ketersediaan tambahan (tambah)"
 ],
 [
  "Cancelled by coordinator",
  "Coordinator نے منسوخ کیا",
  "ألغاه المنسق",
  "协调员已取消",
  "Dibatalkan oleh penyelaras"
 ],
 [
  "Your role after transfer",
  "منتقلی کے بعد آپ کا کردار",
  "دورك بعد النقل",
  "转移后您的角色",
  "Peranan anda selepas pemindahan"
 ],
 [
  "Start ownership transfer",
  "ملکیت کی منتقلی شروع کریں",
  "بدء نقل الملكية",
  "开始所有权转移",
  "Mulakan pemindahan pemilikan"
 ],
 [
  "Purchased (never expire)",
  "خریدے گئے (کبھی ختم نہیں)",
  "مشتراة (لا تنتهي أبدًا)",
  "已购买（永不过期）",
  "Dibeli (tidak pernah tamat tempoh)"
 ],
 [
  "Check my referral reward",
  "میرا حوالہ انعام جانچیں",
  "التحقق من مكافأة إحالتي",
  "查看我的推荐奖励",
  "Semak ganjaran rujukan saya"
 ],
 [
  "Tutor / institute reply:",
  "استاد / ادارے کا جواب:",
  "رد المدرّس / المعهد:",
  "教师 / 机构回复：",
  "Balasan tutor / institusi:"
 ],
 [
  "Respond (first response)",
  "جواب دیں (پہلا جواب)",
  "الرد (أول رد)",
  "回复（首次回复）",
  "Balas (respons pertama)"
 ],
 [
  "First response recorded.",
  "پہلا جواب درج ہو گیا۔",
  "تم تسجيل أول رد.",
  "首次回复已记录。",
  "Respons pertama direkodkan."
 ],
 [
  "Moderation & support SLA",
  "Moderation اور support SLA",
  "اتفاقية مستوى خدمة الإشراف والدعم",
  "审核与支持 SLA",
  "SLA penyederhanaan & sokongan"
 ],
 [
  "Suspicious login pattern",
  "مشکوک لاگ اِن انداز",
  "نمط تسجيل دخول مشبوه",
  "可疑登录模式",
  "Corak log masuk mencurigakan"
 ],
 [
  "Chat messages (per user)",
  "چیٹ پیغامات (فی صارف)",
  "رسائل الدردشة (لكل مستخدم)",
  "聊天消息（每位用户）",
  "Mesej sembang (setiap pengguna)"
 ],
 [
  "login events in 24 hours",
  "24 گھنٹوں میں لاگ اِن",
  "أحداث تسجيل الدخول في 24 ساعة",
  "24 小时内的登录事件",
  "peristiwa log masuk dalam 24 jam"
 ],
 [
  "Done — enrollment is now",
  "ہو گیا — داخلہ اب",
  "تم — التسجيل الآن",
  "完成 — 报名现为",
  "Selesai — pendaftaran kini"
 ],
 [
  "emails queued (not sent)",
  "ای میل قطار (نہیں بھیجی)",
  "رسائل بريد في الانتظار (لم تُرسل)",
  "排队邮件（未发送）",
  "e-mel beratur (tidak dihantar)"
 ],
 [
  "Auto record-only receipt",
  "خودکار ریکارڈ رسید",
  "إيصال تلقائي للتسجيل فقط",
  "自动仅记录收据",
  "Resit rekod sahaja automatik"
 ],
 [
  "No reminders queued yet.",
  "ابھی کوئی یاد دہانی قطار میں نہیں۔",
  "لا توجد تذكيرات في الانتظار بعد.",
  "尚无排队提醒。",
  "Belum ada peringatan beratur."
 ],
 [
  "Choose a new time first.",
  "پہلے نیا وقت چنیں۔",
  "اختر وقتًا جديدًا أولًا.",
  "请先选择新时间。",
  "Pilih masa baharu dahulu."
 ],
 [
  "Sort order (lower first)",
  "ترتیب",
  "ترتيب الفرز (الأقل أولًا)",
  "排序顺序（较小优先）",
  "Susunan (lebih rendah dahulu)"
 ],
 [
  "Oldest documents waiting",
  "سب سے پرانی منتظر دستاویزات",
  "أقدم المستندات المنتظرة",
  "等待最久的文件",
  "Dokumen menunggu paling lama"
 ],
 [
  "Complaint / report queue",
  "شکایت / رپورٹ قطار",
  "قائمة انتظار الشكاوى / التقارير",
  "投诉 / 举报队列",
  "Baris gilir aduan / laporan"
 ],
 [
  "Enrollments & allocation",
  "داخلے و تقسیم",
  "التسجيلات والتخصيص",
  "报名与分配",
  "Pendaftaran & peruntukan"
 ],
 [
  "Upheld — takedown stands",
  "برقرار — ٹیک ڈاؤن قائم",
  "مؤيد — تبقى الإزالة",
  "维持 — 下架有效",
  "Disokong — penurunan kekal"
 ],
 [
  "Repeat-infringer strikes",
  "بار بار خلاف ورزی اسٹرائکس",
  "ضربات المخالف المتكرر",
  "屡次侵权记录",
  "Denda pelanggar berulang"
 ],
 [
  "Resource counter-notices",
  "وسیلہ جوابی نوٹس",
  "الإشعارات المضادة للموارد",
  "资源反通知",
  "Notis balas sumber"
 ],
 [
  "Fresh, but not verified.",
  "تازہ ہے مگر verified نہیں۔",
  "جديد، لكن غير موثّق.",
  "新鲜，但未验证。",
  "Segar, tetapi tidak disahkan."
 ],
 [
  "Approve & post (checker)",
  "منظور کر کے پوسٹ",
  "الموافقة والنشر (المدقق)",
  "批准并发布（审核人）",
  "Luluskan & terbitkan (penyemak)"
 ],
 [
  "No posting requests yet.",
  "ابھی کوئی درخواست نہیں۔",
  "لا توجد طلبات نشر بعد.",
  "尚无发布请求。",
  "Belum ada permintaan penerbitan."
 ],
 [
  "Apply to be an affiliate",
  "ایفیلیٹ درخواست",
  "التقدم لتكون تابعًا",
  "申请成为联盟伙伴",
  "Mohon menjadi sekutu"
 ],
 [
  "Program settings (admin)",
  "پروگرام ترتیبات",
  "إعدادات البرنامج (المسؤول)",
  "计划设置（管理员）",
  "Tetapan program (pentadbir)"
 ],
 [
  "Remove the teaching mode",
  "پڑھانے کا طریقہ ہٹائیں",
  "إزالة وضع التدريس",
  "移除教学模式",
  "Alih keluar mod pengajaran"
 ],
 [
  "Refund & dispute records",
  "ریفنڈ و تنازع ریکارڈ",
  "سجلات الاسترداد والنزاعات",
  "退款与争议记录",
  "Rekod bayaran balik & pertikaian"
 ],
 [
  "View billing (read-only)",
  "بلنگ دیکھیں (صرف مطالعہ)",
  "عرض الفوترة (للقراءة فقط)",
  "查看账单（只读）",
  "Lihat pengebilan (baca sahaja)"
 ],
 [
  "Checking exact lead cost…",
  "اصل lead قیمت جانچی جا رہی ہے…",
  "جارٍ التحقق من تكلفة العميل المحتمل الدقيقة…",
  "正在检查确切线索费用…",
  "Menyemak kos petunjuk tepat…"
 ],
 [
  "Built-in classroom switch",
  "کلاس روم سوئچ",
  "مفتاح الفصل الدراسي المدمج",
  "内置教室开关",
  "Suis bilik darjah terbina dalam"
 ],
 [
  "Replacement queue (admin)",
  "متبادل قطار (ایڈمن)",
  "قائمة انتظار الاستبدال (المسؤول)",
  "替换队列（管理员）",
  "Baris gilir penggantian (pentadbir)"
 ],
 [
  "Edit windows & exceptions",
  "اوقات و استثنائیں بدلیں",
  "تحرير النوافذ والاستثناءات",
  "编辑时间段与例外",
  "Edit tetingkap & pengecualian"
 ],
 [
  "reconciliation mismatches",
  "میل نہ کھانے والے",
  "اختلافات التسوية",
  "对账差异",
  "ketidakpadanan penyesuaian"
 ],
 [
  "Loading referral rewards…",
  "حوالہ انعامات لوڈ ہو رہے ہیں…",
  "جارٍ تحميل مكافآت الإحالة…",
  "正在加载推荐奖励…",
  "Memuatkan ganjaran rujukan…"
 ],
 [
  "No finance proposals yet.",
  "ابھی کوئی مالی تجویز نہیں۔",
  "لا توجد مقترحات مالية بعد.",
  "尚无财务提案。",
  "Belum ada cadangan kewangan."
 ],
 [
  "Rejected. No money moved.",
  "مسترد ہو گئی۔ کوئی رقم نہیں چلی۔",
  "تم الرفض. لم تتحرك أي أموال.",
  "已拒绝。未转移任何资金。",
  "Ditolak. Tiada wang bergerak."
 ],
 [
  "Evidence reference added.",
  "ثبوت حوالہ شامل ہو گیا۔",
  "تمت إضافة مرجع الدليل.",
  "已添加证据参考。",
  "Rujukan bukti ditambah."
 ],
 [
  "Rate limiting switched on",
  "حد بندی آن ہے",
  "تم تشغيل تحديد المعدل",
  "速率限制已开启",
  "Had kadar dihidupkan"
 ],
 [
  "Checkout is not available",
  "چیک آؤٹ دستیاب نہیں",
  "الدفع غير متاح",
  "结账不可用",
  "Pembayaran keluar tidak tersedia"
 ],
 [
  "Save reminder preferences",
  "یاد دہانی ترجیحات محفوظ کریں",
  "حفظ تفضيلات التذكير",
  "保存提醒偏好",
  "Simpan keutamaan peringatan"
 ],
 [
  "Attendance CSV downloaded",
  "حاضری CSV ڈاؤن لوڈ ہو گئی",
  "تم تنزيل CSV الحضور",
  "出勤 CSV 已下载",
  "CSV kehadiran dimuat turun"
 ],
 [
  "No recorded versions yet.",
  "ابھی کوئی ورژن درج نہیں۔",
  "لا توجد إصدارات مسجلة بعد.",
  "尚无已记录版本。",
  "Belum ada versi direkodkan."
 ],
 [
  "Substitute order updated.",
  "متبادل کی ترتیب بدل دی گئی۔",
  "تم تحديث ترتيب البدائل.",
  "代课顺序已更新。",
  "Susunan pengganti dikemas kini."
 ],
 [
  "Employer listings enabled",
  "آجر کی فہرستیں فعال",
  "قوائم أصحاب العمل مفعّلة",
  "雇主列表已启用",
  "Penyenaraian majikan diaktifkan"
 ],
 [
  "No decision requests yet.",
  "ابھی کوئی فیصلے کی درخواست نہیں۔",
  "لا توجد طلبات قرار بعد.",
  "尚无决策请求。",
  "Belum ada permintaan keputusan."
 ],
 [
  "Oldest institutes waiting",
  "سب سے پرانے منتظر ادارے",
  "أقدم المعاهد المنتظرة",
  "等待最久的机构",
  "Institusi menunggu paling lama"
 ],
 [
  "Cancelled (tutor/learner)",
  "منسوخ (استاد/طالب علم)",
  "ملغي (المدرّس/المتعلم)",
  "已取消（教师/学员）",
  "Dibatalkan (tutor/pelajar)"
 ],
 [
  "Payout requests by status",
  "ادائیگی درخواستیں",
  "طلبات الدفع حسب الحالة",
  "按状态的付款请求",
  "Permintaan pembayaran mengikut status"
 ],
 [
  "Finance approvals pending",
  "مالی منظوریاں باقی",
  "موافقات مالية معلقة",
  "待处理财务审批",
  "Kelulusan kewangan menunggu"
 ],
 [
  "tutor allocation coverage",
  "استاد تقسیم کوریج",
  "تغطية تخصيص المدرّسين",
  "教师分配覆盖率",
  "liputan peruntukan tutor"
 ],
 [
  "Acknowledge (record only)",
  "تسلیم کریں (صرف ریکارڈ)",
  "الإقرار (للتسجيل فقط)",
  "确认（仅记录）",
  "Akui (rekod sahaja)"
 ],
 [
  "Incidents & ops oversight",
  "Incidents اور نگرانی",
  "الحوادث والإشراف على العمليات",
  "事件与运营监督",
  "Insiden & pengawasan operasi"
 ],
 [
  "Ledger totals by currency",
  "کرنسی بلحاظ لیجر مجموعہ",
  "إجماليات دفتر الأستاذ حسب العملة",
  "按货币的账本总额",
  "Jumlah lejar mengikut mata wang"
 ],
 [
  "Balances (debit − credit)",
  "بیلنس",
  "الأرصدة (مدين − دائن)",
  "余额（借方 − 贷方）",
  "Baki (debit − kredit)"
 ],
 [
  "Escalate overdue SLAs now",
  "زائد المیعاد SLA ابھی ایسکلیٹ کریں",
  "تصعيد اتفاقيات مستوى الخدمة المتأخرة الآن",
  "立即升级逾期 SLA",
  "Eskalasi SLA lewat tempoh sekarang"
 ],
 [
  "Posted totals by currency",
  "کرنسی بلحاظ مجموعہ",
  "الإجماليات المنشورة حسب العملة",
  "按货币的已发布总额",
  "Jumlah diterbitkan mengikut mata wang"
 ],
 [
  "Online (home tuition OFF)",
  "آن لائن (گھر ٹیوشن بند)",
  "عبر الإنترنت (الدروس المنزلية متوقفة)",
  "在线（家庭辅导已关闭）",
  "Dalam talian (tuisyen rumah MATI)"
 ],
 [
  "Website (https, optional)",
  "ویب سائٹ (اختیاری)",
  "الموقع الإلكتروني (https، اختياري)",
  "网站（https，可选）",
  "Laman web (https, pilihan)"
 ],
 [
  "Reconciliation exceptions",
  "مفاہمت",
  "استثناءات التسوية",
  "对账例外",
  "Pengecualian penyesuaian"
 ],
 [
  "Revoke reason (required):",
  "وجہ:",
  "سبب الإلغاء (مطلوب):",
  "撤销原因（必填）：",
  "Sebab pembatalan (diperlukan):"
 ],
 [
  "Remove the country filter",
  "ملک فلٹر ہٹائیں",
  "إزالة عامل تصفية البلد",
  "移除国家筛选器",
  "Alih keluar penapis negara"
 ],
 [
  "Remove the minimum rating",
  "کم از کم ریٹنگ ہٹائیں",
  "إزالة الحد الأدنى للتقييم",
  "移除最低评分",
  "Alih keluar penilaian minimum"
 ],
 [
  "Payment method & checkout",
  "ادائیگی کا طریقہ و چیک آؤٹ",
  "طريقة الدفع والدفع",
  "付款方式与结账",
  "Kaedah pembayaran & pembayaran keluar"
 ],
 [
  "Export my billing summary",
  "بلنگ خلاصہ برآمد کریں",
  "تصدير ملخص فوترتي",
  "导出我的账单摘要",
  "Eksport ringkasan pengebilan saya"
 ],
 [
  "Duration minutes (10–240)",
  "دورانیہ",
  "مدة الدقائق (10–240)",
  "时长分钟 (10–240)",
  "Minit tempoh (10–240)"
 ],
 [
  "Cancel reason (required):",
  "وجہ:",
  "سبب الإلغاء (مطلوب):",
  "取消原因（必填）：",
  "Sebab pembatalan (diperlukan):"
 ],
 [
  "Paid through / valid until",
  "میعاد تک",
  "مدفوع حتى / صالح حتى",
  "已付至 / 有效期至",
  "Dibayar sehingga / sah sehingga"
 ],
 [
  "Leresta built-in classroom",
  "Leresta کلاس روم",
  "فصل Leresta الدراسي المدمج",
  "Leresta 内置教室",
  "Bilik darjah terbina dalam Leresta"
 ],
 [
  "recording OFF (not stored)",
  "ریکارڈنگ بند",
  "التسجيل متوقف (لا يُخزن)",
  "录制已关闭（不存储）",
  "rakaman MATI (tidak disimpan)"
 ],
 [
  "Dry-run (nothing deleted):",
  "آزمائشی (کچھ حذف نہیں ہوا):",
  "تشغيل تجريبي (لم يُحذف شيء):",
  "试运行（未删除任何内容）：",
  "Larian kering (tiada yang dipadam):"
 ],
 [
  "Activity (DAU / WAU / MAU)",
  "سرگرمی (DAU / WAU / MAU)",
  "النشاط (DAU / WAU / MAU)",
  "活动 (DAU / WAU / MAU)",
  "Aktiviti (DAU / WAU / MAU)"
 ],
 [
  "Visitor sessions by source",
  "ذریعہ بلحاظ sessions",
  "جلسات الزوار حسب المصدر",
  "按来源的访客会话",
  "Sesi pelawat mengikut sumber"
 ],
 [
  "Tutor is not approved yet.",
  "استاد ابھی منظور شدہ نہیں۔",
  "المدرّس غير معتمد بعد.",
  "教师尚未获批准。",
  "Tutor belum diluluskan."
 ],
 [
  "No free credits right now.",
  "اس وقت مفت کریڈٹ نہیں ہیں۔",
  "لا توجد اعتمادات مجانية الآن.",
  "目前没有免费积分。",
  "Tiada kredit percuma sekarang."
 ],
 [
  "Support (ticket) SLA hours",
  "Support SLA گھنٹے",
  "ساعات اتفاقية مستوى خدمة الدعم (التذاكر)",
  "支持（工单）SLA 小时",
  "Jam SLA sokongan (tiket)"
 ],
 [
  "Case resolved with reason.",
  "کیس وجہ کے ساتھ حل ہو گیا۔",
  "تم حل القضية مع ذكر السبب.",
  "案件已解决并注明原因。",
  "Kes diselesaikan dengan sebab."
 ],
 [
  "Contact unlocks (per user)",
  "رابطہ کھولنا (فی صارف)",
  "فتح جهات الاتصال (لكل مستخدم)",
  "联系方式解锁（每位用户）",
  "Pembukaan kenalan (setiap pengguna)"
 ],
 [
  "Download my attendance CSV",
  "میری حاضری CSV",
  "تنزيل CSV حضوري",
  "下载我的出勤 CSV",
  "Muat turun CSV kehadiran saya"
 ],
 [
  "Earliest alternative times",
  "قریب ترین متبادل اوقات",
  "أقرب الأوقات البديلة",
  "最早的备选时间",
  "Masa alternatif terawal"
 ],
 [
  "no expiry run recorded yet",
  "ابھی کوئی رن درج نہیں",
  "لم يتم تسجيل تشغيل انتهاء بعد",
  "尚无过期运行记录",
  "belum ada larian tamat tempoh direkodkan"
 ],
 [
  "Decision reason (required)",
  "فیصلے کی وجہ (لازمی)",
  "سبب القرار (مطلوب)",
  "决策原因（必填）",
  "Sebab keputusan (diperlukan)"
 ],
 [
  "Current sensitive settings",
  "موجودہ حساس ترتیبات",
  "الإعدادات الحساسة الحالية",
  "当前敏感设置",
  "Tetapan sensitif semasa"
 ],
 [
  "Requirements in moderation",
  "ضروریات زیرِ جائزہ",
  "المتطلبات قيد الإشراف",
  "审核中的需求",
  "Keperluan dalam penyederhanaan"
 ],
 [
  "Contact email (admin only)",
  "رابطہ ای میل (صرف ایڈمن)",
  "البريد الإلكتروني للاتصال (المسؤول فقط)",
  "联系邮箱（仅管理员）",
  "E-mel kenalan (pentadbir sahaja)"
 ],
 [
  "Incident severity updated.",
  "Incident شدت بدل گئی۔",
  "تم تحديث خطورة الحادث.",
  "事件严重程度已更新。",
  "Keterukan insiden dikemas kini."
 ],
 [
  "Configure webhook provider",
  "Webhook provider",
  "تكوين مزود webhook",
  "配置 webhook 提供商",
  "Konfigurasikan pembekal webhook"
 ],
 [
  "Open the incident register",
  "Incident رجسٹر کھولیں",
  "فتح سجل الحوادث",
  "打开事件登记簿",
  "Buka daftar insiden"
 ],
 [
  "Save settings and re-check",
  "Settings محفوظ کریں اور دوبارہ جانچیں",
  "حفظ الإعدادات وإعادة التحقق",
  "保存设置并重新检查",
  "Simpan tetapan dan semak semula"
 ],
 [
  "Interested in this course?",
  "اس کورس میں دلچسپی؟",
  "مهتم بهذه الدورة؟",
  "对这门课程感兴趣？",
  "Berminat dengan kursus ini?"
 ],
 [
  "No courses in this status.",
  "اس حالت میں کوئی کورس نہیں۔",
  "لا توجد دورات في هذه الحالة.",
  "此状态下没有课程。",
  "Tiada kursus dalam status ini."
 ],
 [
  "Process completed bookings",
  "مکمل بکنگ پروسیس کریں",
  "معالجة الحجوزات المكتملة",
  "处理已完成的预订",
  "Proses tempahan selesai"
 ],
 [
  "Remove the language filter",
  "زبان فلٹر ہٹائیں",
  "إزالة عامل تصفية اللغة",
  "移除语言筛选器",
  "Alih keluar penapis bahasa"
 ],
 [
  "No upcoming trial request.",
  "کوئی آنے والی ٹرائل درخواست نہیں۔",
  "لا يوجد طلب تجربة قادم.",
  "没有即将到来的试听请求。",
  "Tiada permintaan percubaan akan datang."
 ],
 [
  "TURN relay (setup_required)",
  "TURN",
  "مرحّل TURN (setup_required)",
  "TURN 中继 (setup_required)",
  "Geganti TURN (setup_required)"
 ],
 [
  "Purge due soft-deleted rows",
  "میعاد ختم نرم حذف شدہ صفائی",
  "حذف الصفوف المحذوفة مؤقتًا المستحقة",
  "清除到期的软删除行",
  "Bersihkan baris padam lembut yang perlu"
 ],
 [
  "Reassigned to another tutor",
  "دوسرے استاد کو دیا گیا",
  "أُعيد تعيينه لمدرّس آخر",
  "已重新分配给另一位教师",
  "Ditetapkan semula kepada tutor lain"
 ],
 [
  "Fee cap (% of lesson price)",
  "فیس کی حد (سبق قیمت کا %)",
  "حد الرسوم (% من سعر الدرس)",
  "费用上限（课程价格的 %）",
  "Had yuran (% harga pelajaran)"
 ],
 [
  "Reported — admin will check",
  "شکایت درج — منتظم جانچے گا",
  "تم الإبلاغ — سيتحقق المسؤول",
  "已举报 — 管理员将检查",
  "Dilaporkan — pentadbir akan menyemak"
 ],
 [
  "Finance summary (reconcile)",
  "مالی خلاصہ",
  "ملخص المالية (التسوية)",
  "财务摘要（对账）",
  "Ringkasan kewangan (penyesuaian)"
 ],
 [
  "Breached reports escalated.",
  "Breach رپورٹس escalate ہو گئیں۔",
  "تم تصعيد التقارير المنتهكة.",
  "已升级违规报告。",
  "Laporan dilanggar dieskalasi."
 ],
 [
  "Breached tickets escalated.",
  "Breach ٹکٹ escalate ہو گئے۔",
  "تم تصعيد التذاكر المنتهكة.",
  "已升级违规工单。",
  "Tiket dilanggar dieskalasi."
 ],
 [
  "No evidence references yet.",
  "ابھی کوئی ثبوت حوالہ نہیں۔",
  "لا توجد مراجع أدلة بعد.",
  "尚无证据参考。",
  "Belum ada rujukan bukti."
 ],
 [
  "Limits saved on the server.",
  "حدیں سرور پر محفوظ ہو گئیں۔",
  "تم حفظ الحدود على الخادم.",
  "限制已保存在服务器上。",
  "Had disimpan pada pelayan."
 ],
 [
  "Enrollment requests waiting",
  "منتظر داخلہ درخواستیں",
  "طلبات التسجيل المنتظرة",
  "等待中的报名请求",
  "Permintaan pendaftaran menunggu"
 ],
 [
  "No API versions registered.",
  "کوئی API ورژن درج نہیں۔",
  "لا توجد إصدارات API مسجلة.",
  "无已注册 API 版本。",
  "Tiada versi API didaftarkan."
 ],
 [
  "Class sessions & attendance",
  "کلاس سیشن اور حاضری",
  "جلسات الحصة والحضور",
  "课程时段与出勤",
  "Sesi kelas & kehadiran"
 ],
 [
  "Reminder preferences saved.",
  "یاد دہانی ترجیحات محفوظ ہو گئیں۔",
  "تم حفظ تفضيلات التذكير.",
  "提醒偏好已保存。",
  "Keutamaan peringatan disimpan."
 ],
 [
  "Preview — not published yet",
  "جھلک — ابھی شائع نہیں",
  "معاينة — لم تُنشر بعد",
  "预览 — 尚未发布",
  "Pratonton — belum diterbitkan"
 ],
 [
  "Reason (required to reject)",
  "وجہ (رد کرنے پر لازمی)",
  "السبب (مطلوب للرفض)",
  "原因（拒绝时必填）",
  "Sebab (diperlukan untuk menolak)"
 ],
 [
  "e.g. timetable does not fit",
  "مثلاً وقت مناسب نہیں",
  "مثلًا الجدول الزمني لا يناسب",
  "例如时间表不合适",
  "cth. jadual waktu tidak sesuai"
 ],
 [
  "No bookings in this window.",
  "اس مدت میں کوئی بکنگ نہیں۔",
  "لا توجد حجوزات في هذه النافذة.",
  "此时间窗口内没有预订。",
  "Tiada tempahan dalam tetingkap ini."
 ],
 [
  "Class enrollments by status",
  "کلاس داخلے",
  "تسجيلات الحصة حسب الحالة",
  "按状态的课程报名",
  "Pendaftaran kelas mengikut status"
 ],
 [
  "record-only, no money moved",
  "صرف ریکارڈ، رقم منتقل نہیں ہوئی",
  "للتسجيل فقط، لم تتحرك أموال",
  "仅记录，未转移资金",
  "rekod sahaja, tiada wang bergerak"
 ],
 [
  "Report copyright / takedown",
  "کاپی رائٹ / ٹیک ڈاؤن رپورٹ",
  "الإبلاغ عن حقوق النشر / الإزالة",
  "举报版权 / 下架",
  "Laporkan hak cipta / penurunan"
 ],
 [
  "Backups (real records only)",
  "Backups (صرف اصل ریکارڈ)",
  "النسخ الاحتياطية (السجلات الحقيقية فقط)",
  "备份（仅真实记录）",
  "Sandaran (rekod sebenar sahaja)"
 ],
 [
  "Open exceptions by severity",
  "کھلی مفاہمت خامیاں",
  "الاستثناءات المفتوحة حسب الخطورة",
  "按严重程度的未结例外",
  "Pengecualian terbuka mengikut keterukan"
 ],
 [
  "Recent journals (immutable)",
  "حالیہ جرنل",
  "القيود الأخيرة (غير قابلة للتغيير)",
  "最近日记账（不可更改）",
  "Jurnal terkini (tidak boleh diubah)"
 ],
 [
  "I have a licence/permission",
  "میرے پاس لائسنس/اجازت ہے",
  "لدي ترخيص/إذن",
  "我有许可证/许可",
  "Saya mempunyai lesen/kebenaran"
 ],
 [
  "Oversight trends & workload",
  "نگرانی رجحان و بوجھ",
  "اتجاهات الإشراف وعبء العمل",
  "监督趋势与工作量",
  "Trend pengawasan & beban kerja"
 ],
 [
  "Decision reason (required):",
  "وجہ:",
  "سبب القرار (مطلوب):",
  "决策原因（必填）：",
  "Sebab keputusan (diperlukan):"
 ],
 [
  "No subscription record yet.",
  "ابھی کوئی سبسکرپشن ریکارڈ نہیں۔",
  "لا يوجد سجل اشتراك بعد.",
  "尚无订阅记录。",
  "Belum ada rekod langganan."
 ],
 [
  "Smart search (same filters)",
  "اسمارٹ سرچ (وہی فلٹرز)",
  "البحث الذكي (نفس عوامل التصفية)",
  "智能搜索（相同筛选器）",
  "Carian pintar (penapis sama)"
 ],
 [
  "Done — see My subscriptions.",
  "ہو گیا — میری سبسکرپشنز دیکھیں۔",
  "تم — انظر اشتراكاتي.",
  "完成 — 查看我的订阅。",
  "Selesai — lihat Langganan saya."
 ],
 [
  "Waiting for tutor to confirm",
  "استاد کی تصدیق کا انتظار",
  "في انتظار تأكيد المدرّس",
  "等待教师确认",
  "Menunggu tutor mengesahkan"
 ],
 [
  "Expired without confirmation",
  "تصدیق کے بغیر ختم",
  "انتهى دون تأكيد",
  "未经确认已过期",
  "Tamat tempoh tanpa pengesahan"
 ],
 [
  "No booking requests waiting.",
  "کوئی booking درخواست نہیں۔",
  "لا توجد طلبات حجز منتظرة.",
  "没有等待中的预订请求。",
  "Tiada permintaan tempahan menunggu."
 ],
 [
  "Acknowledge (first response)",
  "تسلیم کریں (پہلا جواب)",
  "الإقرار (أول رد)",
  "确认（首次回复）",
  "Akui (respons pertama)"
 ],
 [
  "Resolution reason (required)",
  "حل کی وجہ (لازمی)",
  "سبب الحل (مطلوب)",
  "解决原因（必填）",
  "Sebab penyelesaian (diperlukan)"
 ],
 [
  "Grant / extend (record only)",
  "عطا / توسیع (ریکارڈ)",
  "المنح / التمديد (للتسجيل فقط)",
  "授予 / 延长（仅记录）",
  "Berikan / lanjutkan (rekod sahaja)"
 ],
 [
  "Approved tutors on your team",
  "آپ کی ٹیم کے منظور شدہ اساتذہ",
  "المدرّسون المعتمدون في فريقك",
  "您团队中已批准的教师",
  "Tutor diluluskan dalam pasukan anda"
 ],
 [
  "emails queued (SMTP blocked)",
  "ای میل قطار (SMTP رکا)",
  "رسائل بريد في الانتظار (SMTP محظور)",
  "排队邮件（SMTP 被阻止）",
  "e-mel beratur (SMTP disekat)"
 ],
 [
  "Edit and resubmit for review",
  "درست کر کے دوبارہ جائزے کو بھیجیں",
  "التحرير وإعادة الإرسال للمراجعة",
  "编辑并重新提交审核",
  "Edit dan hantar semula untuk semakan"
 ],
 [
  "Save correction and resubmit",
  "درستی محفوظ کر کے دوبارہ بھیجیں",
  "حفظ التصحيح وإعادة الإرسال",
  "保存更正并重新提交",
  "Simpan pembetulan dan hantar semula"
 ],
 [
  "Request refund (record only)",
  "ریفنڈ درخواست (صرف ریکارڈ)",
  "طلب استرداد (للتسجيل فقط)",
  "申请退款（仅记录）",
  "Minta bayaran balik (rekod sahaja)"
 ],
 [
  "My library — secure download",
  "میری لائبریری — محفوظ ڈاؤن لوڈ",
  "مكتبتي — تنزيل آمن",
  "我的资料库 — 安全下载",
  "Perpustakaan saya — muat turun selamat"
 ],
 [
  "Resource takedowns & refunds",
  "وسیلہ ٹیک ڈاؤن اور ریفنڈ",
  "إزالات الموارد والمبالغ المستردة",
  "资源下架与退款",
  "Penurunan sumber & bayaran balik"
 ],
 [
  "Checksum (required for pass)",
  "Checksum (کامیاب کے لیے لازمی)",
  "المجموع الاختباري (مطلوب للنجاح)",
  "校验和（通过时必填）",
  "Checksum (diperlukan untuk lulus)"
 ],
 [
  "Table counts JSON (optional)",
  "Table counts JSON (اختیاری)",
  "JSON لأعداد الجداول (اختياري)",
  "表计数 JSON（可选）",
  "JSON kiraan jadual (pilihan)"
 ],
 [
  "No one holds this scope yet.",
  "ابھی کوئی نہیں۔",
  "لا أحد يحمل هذا النطاق بعد.",
  "尚无人持有此范围。",
  "Belum ada sesiapa memegang skop ini."
 ],
 [
  "Remove the curriculum filter",
  "نصاب فلٹر ہٹائیں",
  "إزالة عامل تصفية المنهج",
  "移除课程体系筛选器",
  "Alih keluar penapis kurikulum"
 ],
 [
  "record only, money moved: no",
  "صرف ریکارڈ، رقم نہیں گئی",
  "للتسجيل فقط، تحركت الأموال: لا",
  "仅记录，资金已转移：否",
  "rekod sahaja, wang bergerak: tidak"
 ],
 [
  "Make-up / credit entitlement",
  "میک اپ / کریڈٹ حق",
  "استحقاق التعويض / الاعتماد",
  "补课 / 积分权益",
  "Kelayakan gantian / kredit"
 ],
 [
  "Group class (this institute)",
  "گروپ کلاس (یہی ادارہ)",
  "حصة جماعية (هذا المعهد)",
  "团体课程（本机构）",
  "Kelas kumpulan (institusi ini)"
 ],
 [
  "Manage on Billing & invoices",
  "بلنگ صفحے پر انتظام کریں",
  "الإدارة في الفوترة والفواتير",
  "在账单与发票中管理",
  "Urus pada Pengebilan & invois"
 ],
 [
  "No upcoming confirmed class.",
  "کوئی آنے والی مقرر کلاس نہیں۔",
  "لا توجد حصة مؤكدة قادمة.",
  "没有即将到来的已确认课程。",
  "Tiada kelas disahkan akan datang."
 ],
 [
  "You (observer — nothing sent)",
  "آپ (مشاہد)",
  "أنت (مراقب — لم يُرسل شيء)",
  "您（观察者 — 未发送任何内容）",
  "Anda (pemerhati — tiada dihantar)"
 ],
 [
  "Join with camera & microphone",
  "کیمرہ اور مائیک کے ساتھ شامل ہوں",
  "الانضمام بالكاميرا والميكروفون",
  "使用摄像头和麦克风加入",
  "Sertai dengan kamera & mikrofon"
 ],
 [
  "Request a replacement teacher",
  "متبادل استاد کی درخواست",
  "طلب معلم بديل",
  "申请代课教师",
  "Minta guru pengganti"
 ],
 [
  "File must be 5 MB or smaller.",
  "فائل 5 MB یا اس سے چھوٹی ہو۔",
  "يجب أن يكون الملف 5 MB أو أصغر.",
  "文件必须为 5 MB 或更小。",
  "Fail mestilah 5 MB atau lebih kecil."
 ],
 [
  "Submit for admin approval now",
  "ابھی ایڈمن منظوری کے لیے بھیجیں",
  "الإرسال لموافقة المسؤول الآن",
  "立即提交管理员批准",
  "Hantar untuk kelulusan pentadbir sekarang"
 ],
 [
  "Pending — waiting for checker",
  "زیر التواء — checker کا انتظار",
  "معلق — في انتظار المدقق",
  "待处理 — 等待审核人",
  "Menunggu — menunggu penyemak"
 ],
 [
  "Escalate breached reports now",
  "Breach رپورٹس ابھی escalate کریں",
  "تصعيد التقارير المنتهكة الآن",
  "立即升级违规报告",
  "Eskalasi laporan dilanggar sekarang"
 ],
 [
  "Escalate breached tickets now",
  "Breach ٹکٹ ابھی escalate کریں",
  "تصعيد التذاكر المنتهكة الآن",
  "立即升级违规工单",
  "Eskalasi tiket dilanggar sekarang"
 ],
 [
  "Moderation (report) SLA hours",
  "Moderation SLA گھنٹے",
  "ساعات اتفاقية مستوى خدمة الإشراف (التقارير)",
  "审核（报告）SLA 小时",
  "Jam SLA penyederhanaan (laporan)"
 ],
 [
  "Period ended — renewal needed",
  "مدت ختم — تجدید چاہیے",
  "انتهت الفترة — التجديد مطلوب",
  "期限已结束 — 需要续订",
  "Tempoh tamat — pembaharuan diperlukan"
 ],
 [
  "Renewal invoice (record only)",
  "تجدید انوائس (ریکارڈ)",
  "فاتورة التجديد (للتسجيل فقط)",
  "续订发票（仅记录）",
  "Invois pembaharuan (rekod sahaja)"
 ],
 [
  "Confirm and submit for review",
  "تصدیق کریں اور جائزے کو بھیجیں",
  "التأكيد والإرسال للمراجعة",
  "确认并提交审核",
  "Sahkan dan hantar untuk semakan"
 ],
 [
  "Institute-wide attendance CSV",
  "ادارے بھر کی حاضری CSV",
  "CSV حضور المعهد بأكمله",
  "全机构出勤 CSV",
  "CSV kehadiran seluruh institusi"
 ],
 [
  "Allow all countries (default)",
  "تمام ممالک کی اجازت (طے شدہ)",
  "السماح بجميع البلدان (افتراضي)",
  "允许所有国家（默认）",
  "Benarkan semua negara (lalai)"
 ],
 [
  "Active expiring within 7 days",
  "7 دن میں ختم ہونے والے فعال",
  "نشط ينتهي خلال 7 أيام",
  "7 天内到期的有效项",
  "Aktif tamat tempoh dalam 7 hari"
 ],
 [
  "Refund requests (record-only)",
  "ریفنڈ درخواستیں (صرف ریکارڈ)",
  "طلبات الاسترداد (للتسجيل فقط)",
  "退款请求（仅记录）",
  "Permintaan bayaran balik (rekod sahaja)"
 ],
 [
  "Backup is fresh and verified.",
  "Backup تازہ اور verified ہے۔",
  "النسخ الاحتياطي جديد وموثّق.",
  "备份新鲜且已验证。",
  "Sandaran segar dan disahkan."
 ],
 [
  "Evidence reference (required)",
  "Evidence reference (لازمی)",
  "مرجع الدليل (مطلوب)",
  "证据参考（必填）",
  "Rujukan bukti (diperlukan)"
 ],
 [
  "Posting rules (fixed mapping)",
  "پوسٹنگ قواعد",
  "قواعد النشر (تعيين ثابت)",
  "发布规则（固定映射）",
  "Peraturan penerbitan (pemetaan tetap)"
 ],
 [
  "Ledger journals (record-only)",
  "لیجر",
  "قيود دفتر الأستاذ (للتسجيل فقط)",
  "账本日记账（仅记录）",
  "Jurnal lejar (rekod sahaja)"
 ],
 [
  "Remove the experience minimum",
  "تجربے کی شرط ہٹائیں",
  "إزالة الحد الأدنى للخبرة",
  "移除最低经验要求",
  "Alih keluar minimum pengalaman"
 ],
 [
  "Create renewal invoice record",
  "تجدید انوائس ریکارڈ بنائیں",
  "إنشاء سجل فاتورة تجديد",
  "创建续订发票记录",
  "Cipta rekod invois pembaharuan"
 ],
 [
  "Link courses to group classes",
  "کورسز کو گروپ کلاسوں سے منسلک کریں",
  "ربط الدورات بالحصص الجماعية",
  "将课程关联到团体课程",
  "Pautkan kursus ke kelas kumpulan"
 ],
 [
  "Not publicly listed right now",
  "اس وقت عوامی طور پر درج نہیں",
  "غير مدرج علنًا الآن",
  "目前未公开列出",
  "Tidak disenaraikan secara awam sekarang"
 ],
 [
  "Outcome: completed or no_show",
  "نتیجہ:",
  "النتيجة: مكتمل أو no_show",
  "结果：已完成或 no_show",
  "Hasil: selesai atau no_show"
 ],
 [
  "Lead cost for this requirement",
  "اس ضرورت کی lead قیمت",
  "تكلفة العميل المحتمل لهذا المتطلب",
  "此需求的线索费用",
  "Kos petunjuk untuk keperluan ini"
 ],
 [
  "Reason (at least 3 characters)",
  "وجہ (کم از کم 3 حروف)",
  "السبب (3 أحرف على الأقل)",
  "原因（至少 3 个字符）",
  "Sebab (sekurang-kurangnya 3 aksara)"
 ],
 [
  "Soft-deleted. Restorable until",
  "نرم حذف ہو گیا۔ بحالی تک",
  "حُذف مؤقتًا. قابل للاستعادة حتى",
  "已软删除。可恢复至",
  "Dipadam lembut. Boleh dipulihkan sehingga"
 ],
 [
  "Learner ID (your learner only)",
  "طالب علم ID",
  "معرّف المتعلم (متعلمك فقط)",
  "学员 ID（仅限您的学员）",
  "ID pelajar (pelajar anda sahaja)"
 ],
 [
  "My weekly availability windows",
  "میرے ہفتہ وار دستیابی اوقات",
  "نوافذ توفري الأسبوعية",
  "我的每周可用时间段",
  "Tetingkap ketersediaan mingguan saya"
 ],
 [
  "Cancellation / reschedule fees",
  "منسوخی / تبدیلی کی فیس",
  "رسوم الإلغاء / إعادة الجدولة",
  "取消 / 改期费用",
  "Yuran pembatalan / penjadualan semula"
 ],
 [
  "waitlisted learner(s) promoted",
  "انتظار سے داخل",
  "تمت ترقية المتعلم/المتعلمين في قائمة الانتظار",
  "候补学员已晋升",
  "pelajar senarai menunggu dinaikkan"
 ],
 [
  "Your attendance CSV downloaded",
  "آپ کی حاضری CSV ڈاؤن لوڈ ہو گئی",
  "تم تنزيل CSV حضورك",
  "您的出勤 CSV 已下载",
  "CSV kehadiran anda dimuat turun"
 ],
 [
  "Coming exceptions (your time):",
  "آنے والی تبدیلیاں (آپ کا وقت):",
  "الاستثناءات القادمة (وقتك):",
  "即将到来的例外（您的时间）：",
  "Pengecualian akan datang (masa anda):"
 ],
 [
  "Avg tutor review time (window)",
  "اوسط جائزہ وقت",
  "متوسط وقت مراجعة المدرّس (النافذة)",
  "平均教师审核时间（时间窗口）",
  "Purata masa semakan tutor (tetingkap)"
 ],
 [
  "Support queue & response times",
  "سپورٹ قطار و جواب کا وقت",
  "قائمة انتظار الدعم وأوقات الرد",
  "支持队列与响应时间",
  "Baris gilir sokongan & masa respons"
 ],
 [
  "Fair-use claim (admin decides)",
  "منصفانہ استعمال کا دعویٰ (فیصلہ ایڈمن کا)",
  "ادعاء الاستخدام العادل (يقرر المسؤول)",
  "合理使用主张（管理员决定）",
  "Tuntutan penggunaan adil (pentadbir memutuskan)"
 ],
 [
  "Your counter-notices & appeals",
  "آپ کے جوابی نوٹس اور اپیلیں",
  "إشعاراتك المضادة وطعونك",
  "您的反通知与申诉",
  "Notis balas & rayuan anda"
 ],
 [
  "Preferred link slug (optional)",
  "پسندیدہ slug (اختیاری)",
  "رابط مختصر مفضل (اختياري)",
  "首选链接 slug（可选）",
  "Slug pautan pilihan (pilihan)"
 ],
 [
  "No affiliate applications yet.",
  "ابھی کوئی درخواست نہیں۔",
  "لا توجد طلبات تابعة بعد.",
  "尚无联盟申请。",
  "Belum ada permohonan sekutu."
 ],
 [
  "recorded only, nothing charged",
  "صرف ریکارڈ، کوئی چارج نہیں",
  "سُجل فقط، لم يتم تحصيل شيء",
  "仅记录，未收费",
  "direkodkan sahaja, tiada yang dicaj"
 ],
 [
  "Enter a learner user ID first.",
  "پہلے یوزر آئی ڈی لکھیں۔",
  "أدخل معرّف مستخدم المتعلم أولًا.",
  "请先输入学员用户 ID。",
  "Masukkan ID pengguna pelajar dahulu."
 ],
 [
  "Interviewer user ID (HR scope)",
  "انٹرویو لینے والے کی ID",
  "معرّف مستخدم المقابِل (نطاق الموارد البشرية)",
  "面试官用户 ID（HR 范围）",
  "ID pengguna penemuduga (skop HR)"
 ],
 [
  "Meeting link (https, optional)",
  "میٹنگ لنک",
  "رابط الاجتماع (https، اختياري)",
  "会议链接（https，可选）",
  "Pautan mesyuarat (https, pilihan)"
 ],
 [
  "Find a learner (name or email)",
  "لرنر تلاش کریں (نام یا ای میل)",
  "العثور على متعلم (الاسم أو البريد الإلكتروني)",
  "查找学员（姓名或邮箱）",
  "Cari pelajar (nama atau e-mel)"
 ],
 [
  "Teacher tiers — exact benefits",
  "استاد درجے — درست فوائد",
  "مستويات المعلمين — المزايا الدقيقة",
  "教师等级 — 确切权益",
  "Tahap guru — faedah tepat"
 ],
 [
  "Lesson languages (one or more)",
  "سبق کی زبانیں (ایک یا زیادہ)",
  "لغات الدرس (واحدة أو أكثر)",
  "课程语言（一种或多种）",
  "Bahasa pelajaran (satu atau lebih)"
 ],
 [
  "Respond (starts SLA clock stop)",
  "جواب دیں",
  "الرد (يبدأ إيقاف ساعة SLA)",
  "回复（开始停止 SLA 计时）",
  "Balas (memulakan pemberhentian jam SLA)"
 ],
 [
  "New tutor ID (if none proposed)",
  "نیا استاد ID",
  "معرّف المدرّس الجديد (إذا لم يُقترح أي معرّف)",
  "新导师 ID（如未提议）",
  "ID tutor baharu (jika tiada dicadangkan)"
 ],
 [
  "No attendance changes recorded.",
  "کوئی تبدیلی درج نہیں۔",
  "لم تُسجَّل أي تغييرات في الحضور.",
  "未记录任何考勤变更。",
  "Tiada perubahan kehadiran direkodkan."
 ],
 [
  "Availability enforcement is ON.",
  "دستیابی نفاذ آن ہے۔",
  "إنفاذ التوفر قيد التشغيل (ON).",
  "可用性强制执行已开启（ON）。",
  "Penguatkuasaan ketersediaan HIDUP (ON)."
 ],
 [
  "Allow anonymous usage analytics",
  "گمنام استعمال کے اعداد کی اجازت دیں",
  "السماح بتحليلات الاستخدام المجهولة",
  "允许匿名使用分析",
  "Benarkan analitik penggunaan tanpa nama"
 ],
 [
  "Cancel this pending assignment?",
  "یہ pending assignment منسوخ کریں؟",
  "إلغاء هذا التعيين المعلّق؟",
  "取消此待处理指派？",
  "Batalkan tugasan yang belum selesai ini?"
 ],
 [
  "No coordinator assignments yet.",
  "ابھی کوئی coordinator assignment نہیں۔",
  "لا توجد تعيينات منسّق بعد.",
  "尚无协调员指派。",
  "Belum ada tugasan penyelaras."
 ],
 [
  "Policy is OFF; nothing expires.",
  "پالیسی آف ہے؛ کچھ ختم نہیں ہوتا۔",
  "السياسة متوقفة (OFF)؛ لا شيء ينتهي.",
  "政策已关闭（OFF）；不会有任何内容过期。",
  "Dasar MATI (OFF); tiada apa-apa tamat tempoh."
 ],
 [
  "Fee cap (minor units, 0 = none)",
  "فیس کی حد (چھوٹی اکائی، 0 = کوئی نہیں)",
  "حد الرسوم (الوحدات الصغرى، 0 = لا حد)",
  "费用上限（最小单位，0 = 无上限）",
  "Had yuran (unit kecil, 0 = tiada)"
 ],
 [
  "Policy action reason (required)",
  "پالیسی کارروائی کی وجہ (لازمی)",
  "سبب إجراء السياسة (مطلوب)",
  "政策操作原因（必填）",
  "Sebab tindakan dasar (wajib)"
 ],
 [
  "No security flags in this list.",
  "اس فہرست میں کوئی حفاظتی نشان نہیں۔",
  "لا توجد علامات أمنية في هذه القائمة.",
  "此列表中没有安全标记。",
  "Tiada bendera keselamatan dalam senarai ini."
 ],
 [
  "No subscriptions in this state.",
  "اس حالت میں کوئی سبسکرپشن نہیں۔",
  "لا توجد اشتراكات في هذه الحالة.",
  "此状态下没有订阅。",
  "Tiada langganan dalam keadaan ini."
 ],
 [
  "Run scheduler now (record only)",
  "شیڈیولر ابھی چلائیں (صرف ریکارڈ)",
  "تشغيل المجدول الآن (سجل فقط)",
  "立即运行调度程序（仅记录）",
  "Jalankan penjadual sekarang (rekod sahaja)"
 ],
 [
  "Reminder lead days (comma list)",
  "یاد دہانی پیشگی دن (کوما فہرست)",
  "أيام التذكير المسبقة (قائمة مفصولة بفواصل)",
  "提醒提前天数（逗号分隔列表）",
  "Hari awal peringatan (senarai koma)"
 ],
 [
  "Active (visible and selectable)",
  "فعال",
  "نشط (مرئي وقابل للاختيار)",
  "启用（可见且可选）",
  "Aktif (kelihatan dan boleh dipilih)"
 ],
 [
  "Why is this needed? (rationale)",
  "یہ کیوں ضروری ہے؟",
  "لماذا هذا مطلوب؟ (المبرر)",
  "为什么需要这个？（理由）",
  "Mengapa ini diperlukan? (rasional)"
 ],
 [
  "My royalty ledger (record-only)",
  "میرا رائلٹی ریکارڈ (صرف ریکارڈ)",
  "سجل عوائدي (سجل فقط)",
  "我的版税账本（仅记录）",
  "Lejar royalti saya (rekod sahaja)"
 ],
 [
  "window closed — contact support",
  "مدت ختم — سپورٹ سے رابطہ کریں",
  "أُغلقت النافذة — اتصل بالدعم",
  "窗口已关闭 — 请联系支持",
  "tetingkap ditutup — hubungi sokongan"
 ],
 [
  "Active repeat-infringer strikes",
  "فعال اسٹرائکس",
  "إنذارات نشطة للمخالف المتكرر",
  "有效的重复侵权警告",
  "Amaran aktif pesalah berulang"
 ],
 [
  "No webhook journals posted yet.",
  "ابھی کوئی جرنل نہیں۔",
  "لم تُنشر أي سجلات webhook بعد.",
  "尚未发布任何 webhook 日志。",
  "Belum ada jurnal webhook diterbitkan."
 ],
 [
  "superseded — cannot be accepted",
  "پرانا — قبول نہیں ہو سکتا",
  "مستبدَل — لا يمكن قبوله",
  "已被取代 — 无法接受",
  "digantikan — tidak boleh diterima"
 ],
 [
  "Commission ledger (record-only)",
  "کمیشن لیجر",
  "سجل العمولات (سجل فقط)",
  "佣金账本（仅记录）",
  "Lejar komisen (rekod sahaja)"
 ],
 [
  "Reason (at least 10 characters)",
  "وجہ",
  "السبب (10 أحرف على الأقل)",
  "原因（至少 10 个字符）",
  "Sebab (sekurang-kurangnya 10 aksara)"
 ],
 [
  "Open a support / dispute ticket",
  "سپورٹ / تنازع ٹکٹ کھولیں",
  "فتح تذكرة دعم / نزاع",
  "开启支持/争议工单",
  "Buka tiket sokongan / pertikaian"
 ],
 [
  "Open bookings (join link there)",
  "بکنگز کھولیں (جوائن لنک وہاں)",
  "فتح الحجوزات (رابط الانضمام هناك)",
  "打开预订（加入链接在那里）",
  "Buka tempahan (pautan sertai di sana)"
 ],
 [
  "series: only this lesson changed",
  "سیریز: صرف یہ کلاس بدلی",
  "السلسلة: تغيّر هذا الدرس فقط",
  "系列：仅此课程已更改",
  "siri: hanya pelajaran ini berubah"
 ],
 [
  "This exact price is locked until",
  "یہ اصل قیمت اس وقت تک مقفل ہے",
  "هذا السعر بالضبط مقفل حتى",
  "此确切价格锁定至",
  "Harga tepat ini dikunci sehingga"
 ],
 [
  "Approve (record only, no charge)",
  "منظور کریں (صرف ریکارڈ)",
  "الموافقة (سجل فقط، بدون رسوم)",
  "批准（仅记录，不收费）",
  "Luluskan (rekod sahaja, tiada caj)"
 ],
 [
  "This page is not part of Leresta",
  "یہ صفحہ Leresta کا حصہ نہیں",
  "هذه الصفحة ليست جزءًا من Leresta",
  "此页面不属于 Leresta",
  "Halaman ini bukan sebahagian daripada Leresta"
 ],
 [
  "All future lessons of the series",
  "سیریز کی تمام آئندہ کلاسیں",
  "جميع دروس السلسلة المستقبلية",
  "该系列的所有未来课程",
  "Semua pelajaran masa depan siri ini"
 ],
 [
  "Request sent — an admin decides.",
  "درخواست بھیج دی گئی — ایڈمن فیصلہ کرے گا۔",
  "أُرسل الطلب — يقرر مسؤول.",
  "请求已发送 — 由管理员决定。",
  "Permintaan dihantar — pentadbir membuat keputusan."
 ],
 [
  "Attendance corrections & history",
  "حاضری تصحیح و تاریخ",
  "تصحيحات الحضور وسجله",
  "考勤更正与历史记录",
  "Pembetulan & sejarah kehadiran"
 ],
 [
  "Daily actors (last 30 days, UTC)",
  "روزانہ actors (آخری 30 دن)",
  "الفاعلون اليوميون (آخر 30 يومًا، UTC)",
  "每日活跃用户（过去 30 天，UTC）",
  "Pelaku harian (30 hari terakhir, UTC)"
 ],
 [
  "Reason for declining (optional):",
  "انکار کی وجہ (اختیاری):",
  "سبب الرفض (اختياري):",
  "拒绝原因（可选）：",
  "Sebab menolak (pilihan):"
 ],
 [
  "Admin grants expire after (days)",
  "ایڈمن گرانٹ (دن)",
  "تنتهي منح المسؤول بعد (أيام)",
  "管理员授予在（天）后过期",
  "Pemberian pentadbir tamat selepas (hari)"
 ],
 [
  "No breached reports to escalate.",
  "کوئی breach رپورٹ نہیں۔",
  "لا توجد تقارير متجاوزة للمهلة للتصعيد.",
  "没有超时报告需要升级处理。",
  "Tiada laporan melanggar SLA untuk dinaikkan."
 ],
 [
  "No breached tickets to escalate.",
  "کوئی breach ٹکٹ نہیں۔",
  "لا توجد تذاكر متجاوزة للمهلة للتصعيد.",
  "没有超时工单需要升级处理。",
  "Tiada tiket melanggar SLA untuk dinaikkan."
 ],
 [
  "Reason for dismissing (required)",
  "خارج کرنے کی وجہ (لازمی)",
  "سبب الإلغاء/الرفض (مطلوب)",
  "驳回原因（必填）",
  "Sebab menolak/menutup (wajib)"
 ],
 [
  "No open group classes found yet.",
  "ابھی کوئی کھلی گروپ کلاس نہیں ملی۔",
  "لم يُعثر على فصول جماعية مفتوحة بعد.",
  "尚未找到开放的团体课程。",
  "Belum ditemui kelas berkumpulan terbuka."
 ],
 [
  "Reason (at least 5 characters) *",
  "وجہ (کم از کم 5 حروف) *",
  "السبب (5 أحرف على الأقل) *",
  "原因（至少 5 个字符）*",
  "Sebab (sekurang-kurangnya 5 aksara) *"
 ],
 [
  "Grace reminder days (comma list)",
  "رعایت یاد دہانی دن (کوما فہرست)",
  "أيام تذكير فترة السماح (قائمة مفصولة بفواصل)",
  "宽限期提醒天数（逗号分隔列表）",
  "Hari peringatan tempoh ihsan (senarai koma)"
 ],
 [
  "Not available at that time — why",
  "اس وقت دستیاب نہیں — وجہ",
  "غير متاح في ذلك الوقت — لماذا",
  "该时间不可用 — 原因",
  "Tidak tersedia pada masa itu — mengapa"
 ],
 [
  "Availability enforcement update.",
  "دستیابی نفاذ کی تازہ کاری۔",
  "تحديث إنفاذ التوفر.",
  "可用性强制执行更新。",
  "Kemas kini penguatkuasaan ketersediaan."
 ],
 [
  "Last run that expired something:",
  "آخری رن جس میں کچھ ختم ہوا:",
  "آخر تشغيل انتهى فيه شيء:",
  "上次有内容过期的运行：",
  "Larian terakhir yang menamatkan sesuatu:"
 ],
 [
  "sessions next 7d without a tutor",
  "اگلے 7 دن بغیر استاد سیشن",
  "جلسات الأيام السبعة القادمة بدون مدرّس",
  "未来 7 天无导师的课程",
  "sesi 7 hari akan datang tanpa tutor"
 ],
 [
  "Reconciliation exceptions (open)",
  "مفاہمت خامیاں",
  "استثناءات التسوية (مفتوحة)",
  "对账异常（未处理）",
  "Pengecualian penyelarasan (terbuka)"
 ],
 [
  "Amount (minor units, e.g. cents)",
  "رقم (minor units)",
  "المبلغ (الوحدات الصغرى، مثل السنتات)",
  "金额（最小单位，例如分）",
  "Jumlah (unit kecil, cth. sen)"
 ],
 [
  "Restore resource (strike voided)",
  "وسیلہ بحال (اسٹرائک منسوخ)",
  "استعادة المورد (إلغاء الإنذار)",
  "恢复资源（警告作废）",
  "Pulihkan sumber (amaran dibatalkan)"
 ],
 [
  "Staff workload (aggregates only)",
  "عملے کا بوجھ (صرف مجموعہ)",
  "عبء عمل الموظفين (إجماليات فقط)",
  "员工工作量（仅汇总）",
  "Beban kerja kakitangan (agregat sahaja)"
 ],
 [
  "Unknown — no backup run recorded",
  "نامعلوم — کوئی backup run درج نہیں",
  "غير معروف — لم يُسجَّل أي تشغيل نسخ احتياطي",
  "未知 — 未记录备份运行",
  "Tidak diketahui — tiada larian sandaran direkodkan"
 ],
 [
  "Unknown — no verified backup run",
  "نامعلوم — کوئی verified backup run نہیں",
  "غير معروف — لا يوجد تشغيل نسخ احتياطي موثّق",
  "未知 — 没有已验证的备份运行",
  "Tidak diketahui — tiada larian sandaran yang disahkan"
 ],
 [
  "Posting requests (maker/checker)",
  "درخواستیں",
  "طلبات النشر/الترحيل (الصانع/المراجع)",
  "过账请求（制单/复核）",
  "Permintaan pengeposan (pembuat/penyemak)"
 ],
 [
  "not set (owner approval pending)",
  "مقرر نہیں",
  "غير محدد (بانتظار موافقة المالك)",
  "未设置（等待所有者批准）",
  "tidak ditetapkan (kelulusan pemilik belum selesai)"
 ],
 [
  "Queue counts (real records only)",
  "قطار کے اعداد",
  "أعداد قائمة الانتظار (سجلات حقيقية فقط)",
  "队列计数（仅真实记录）",
  "Kiraan giliran (rekod sebenar sahaja)"
 ],
 [
  "Payout requests (setup required)",
  "ادائیگی درخواستیں",
  "طلبات الدفع (الإعداد مطلوب)",
  "付款请求（需要设置）",
  "Permintaan pembayaran keluar (persediaan diperlukan)"
 ],
 [
  "Set one tutor's buffer & capacity",
  "ایک استاد کے اصول مقرر کریں",
  "تعيين فترة الانتظار والسعة لمدرّس واحد",
  "设置一位导师的缓冲时间和容量",
  "Tetapkan penampan & kapasiti seorang tutor"
 ],
 [
  "Mark completed with this feedback",
  "اس رائے کے ساتھ مکمل قرار دیں",
  "وضع علامة مكتمل مع هذه الملاحظات",
  "以此反馈标记为已完成",
  "Tandakan selesai dengan maklum balas ini"
 ],
 [
  "Signup cohorts by month + country",
  "Signup cohorts بلحاظ مہینہ + ملک",
  "مجموعات التسجيل حسب الشهر + الدولة",
  "按月份 + 国家划分的注册群组",
  "Kohort pendaftaran mengikut bulan + negara"
 ],
 [
  "No assignments yet for this item.",
  "اس کے لیے ابھی کوئی assignment نہیں۔",
  "لا توجد تعيينات بعد لهذا العنصر.",
  "此项目尚无指派。",
  "Belum ada tugasan untuk item ini."
 ],
 [
  "Note (optional, shown in history)",
  "نوٹ (اختیاری)",
  "ملاحظة (اختيارية، تظهر في السجل)",
  "备注（可选，显示在历史记录中）",
  "Nota (pilihan, ditunjukkan dalam sejarah)"
 ],
 [
  "Ownership transfer offered to you",
  "آپ کو ملکیت کی منتقلی کی پیشکش",
  "عُرض عليك نقل الملكية",
  "已向您提供所有权转让",
  "Pemindahan pemilikan ditawarkan kepada anda"
 ],
 [
  "Balance from before expiry policy",
  "پالیسی سے پہلے کا بیلنس",
  "الرصيد من قبل سياسة الانتهاء",
  "过期政策之前的余额",
  "Baki dari sebelum dasar tamat tempoh"
 ],
 [
  "Daily credits expire after (days)",
  "روزانہ کریڈٹ (دن)",
  "تنتهي الاعتمادات اليومية بعد (أيام)",
  "每日积分在（天）后过期",
  "Kredit harian tamat selepas (hari)"
 ],
 [
  "Cancellation / reschedule history",
  "منسوخی / تبدیلی کی تاریخ",
  "سجل الإلغاء / إعادة الجدولة",
  "取消/重新安排历史记录",
  "Sejarah pembatalan / penjadualan semula"
 ],
 [
  "Reward credited as promo credits.",
  "انعام پرومو کریڈٹ کے طور پر مل گیا۔",
  "أُضيفت المكافأة كاعتمادات ترويجية.",
  "奖励已作为促销积分入账。",
  "Ganjaran dikreditkan sebagai kredit promosi."
 ],
 [
  "Why are you reporting this reply?",
  "اس جواب کی شکایت کیوں کر رہے ہیں؟",
  "لماذا تبلّغ عن هذا الرد؟",
  "您为什么举报此回复？",
  "Mengapa anda melaporkan balasan ini?"
 ],
 [
  "Granted (record only, no charge).",
  "عطا ہو گئی (ریکارڈ، کوئی چارج نہیں)۔",
  "مُنح (سجل فقط، بدون رسوم).",
  "已授予（仅记录，不收费）。",
  "Diberikan (rekod sahaja, tiada caj)."
 ],
 [
  "My attendance & upcoming sessions",
  "میری حاضری اور آنے والے سیشن",
  "حضوري والجلسات القادمة",
  "我的考勤与即将到来的课程",
  "Kehadiran saya & sesi akan datang"
 ],
 [
  "queued reminder emails (not sent)",
  "قطار یاد دہانی ای میل (نہیں بھیجی)",
  "رسائل التذكير في قائمة الانتظار (لم تُرسل)",
  "排队中的提醒邮件（未发送）",
  "e-mel peringatan dalam giliran (tidak dihantar)"
 ],
 [
  "truncated — narrow the date range",
  "مختصر — تاریخ کم کریں",
  "مقتطع — ضيّق نطاق التاريخ",
  "已截断 — 请缩小日期范围",
  "dipotong — kecilkan julat tarikh"
 ],
 [
  "Download institute attendance CSV",
  "ادارے کی حاضری CSV ڈاؤن لوڈ کریں",
  "تنزيل CSV حضور المعهد",
  "下载机构考勤 CSV",
  "Muat turun CSV kehadiran institut"
 ],
 [
  "Allowlist — only listed countries",
  "اجازت فہرست — صرف درج ممالک",
  "قائمة السماح — الدول المدرجة فقط",
  "允许列表 — 仅列出的国家/地区",
  "Senarai benarkan — negara tersenarai sahaja"
 ],
 [
  "Download (entitlement re-checked)",
  "ڈاؤن لوڈ (اہلیت دوبارہ جانچی جاتی ہے)",
  "التنزيل (يُعاد التحقق من الاستحقاق)",
  "下载（重新核查资格）",
  "Muat turun (kelayakan disemak semula)"
 ],
 [
  "execution refused, no money moved",
  "عمل مسترد، رقم منتقل نہیں ہوئی",
  "رُفض التنفيذ، لم يتحرك أي مال",
  "执行被拒绝，没有资金转移",
  "pelaksanaan ditolak, tiada wang bergerak"
 ],
 [
  "Authenticator challenge required.",
  "Authenticator کوڈ درکار ہے۔",
  "مطلوب تحدّي المصادقة.",
  "需要身份验证器验证。",
  "Cabaran pengesah diperlukan."
 ],
 [
  "Incident opened and audit-logged.",
  "Incident کھل گیا اور audit میں درج ہوا۔",
  "فُتحت الحادثة وسُجّلت في التدقيق.",
  "事件已开启并记录在审计日志中。",
  "Insiden dibuka dan direkodkan dalam audit."
 ],
 [
  "Uphold takedown (stays suspended)",
  "ٹیک ڈاؤن برقرار (معطل رہے گا)",
  "تأييد الإزالة (يبقى موقوفًا)",
  "维持下架（保持暂停）",
  "Kekalkan penurunan (kekal digantung)"
 ],
 [
  "Current window vs previous window",
  "موجودہ مدت بمقابلہ پچھلی مدت",
  "النافذة الحالية مقابل النافذة السابقة",
  "当前时段与上一时段对比",
  "Tetingkap semasa berbanding tetingkap sebelumnya"
 ],
 [
  "Backup status (real records only)",
  "Backup حالت (صرف اصل ریکارڈ)",
  "حالة النسخ الاحتياطي (سجلات حقيقية فقط)",
  "备份状态（仅真实记录）",
  "Status sandaran (rekod sebenar sahaja)"
 ],
 [
  "Finance approvals (maker/checker)",
  "مالی منظوریاں",
  "موافقات المالية (الصانع/المراجع)",
  "财务批准（制单/复核）",
  "Kelulusan kewangan (pembuat/penyemak)"
 ],
 [
  "Already linked — nothing changed.",
  "پہلے سے منسلک ہے — کوئی تبدیلی نہیں۔",
  "مرتبط بالفعل — لم يتغير شيء.",
  "已关联 — 没有任何更改。",
  "Sudah dipautkan — tiada apa berubah."
 ],
 [
  "Reference code (optional, no PII)",
  "حوالہ کوڈ",
  "رمز المرجع (اختياري، بدون بيانات شخصية)",
  "参考代码（可选，无个人身份信息）",
  "Kod rujukan (pilihan, tiada PII)"
 ],
 [
  "New date/time (YYYY-MM-DDTHH:MM):",
  "نیا وقت:",
  "التاريخ/الوقت الجديد (YYYY-MM-DDTHH:MM):",
  "新日期/时间 (YYYY-MM-DDTHH:MM)：",
  "Tarikh/masa baharu (YYYY-MM-DDTHH:MM):"
 ],
 [
  "Fee low to high (within currency)",
  "فیس کم سے زیادہ (کرنسی کے اندر)",
  "الرسوم من الأقل إلى الأعلى (ضمن العملة)",
  "费用从低到高（同一货币内）",
  "Yuran rendah ke tinggi (dalam mata wang)"
 ],
 [
  "Lead costs are for tutor accounts.",
  "Lead قیمتیں استاد اکاؤنٹس کے لیے ہیں۔",
  "تكاليف العملاء المحتملين لحسابات المدرّسين.",
  "线索费用适用于导师账户。",
  "Kos prospek adalah untuk akaun tutor."
 ],
 [
  "Assign homework and give feedback.",
  "ہوم ورک دیں اور رائے دیں۔",
  "تعيين الواجبات وتقديم الملاحظات.",
  "布置作业并提供反馈。",
  "Berikan kerja rumah dan maklum balas."
 ],
 [
  "That transfer had already expired.",
  "منتقلی ختم ہو چکی تھی۔",
  "كان ذلك النقل قد انتهى بالفعل.",
  "该转让已经过期。",
  "Pemindahan itu telah pun tamat tempoh."
 ],
 [
  "Enter the new owner's email first.",
  "پہلے ای میل لکھیں۔",
  "أدخل بريد المالك الجديد أولًا.",
  "请先输入新所有者的电子邮件。",
  "Masukkan e-mel pemilik baharu dahulu."
 ],
 [
  "free credits expire within 30 days",
  "مفت کریڈٹ 30 دن میں ختم ہوں گے",
  "تنتهي الاعتمادات المجانية خلال 30 يومًا",
  "免费积分在 30 天内过期",
  "kredit percuma tamat dalam 30 hari"
 ],
 [
  "Tutor search (signed-in, per user)",
  "استاد تلاش (لاگ اِن، فی صارف)",
  "بحث المدرّسين (مسجّل الدخول، لكل مستخدم)",
  "导师搜索（已登录，按用户）",
  "Carian tutor (log masuk, setiap pengguna)"
 ],
 [
  "Search subject, class or institute",
  "مضمون، کلاس یا ادارہ تلاش کریں",
  "ابحث عن مادة أو فصل أو معهد",
  "搜索科目、课程或机构",
  "Cari subjek, kelas atau institut"
 ],
 [
  "free leads for new approved tutors",
  "نئے منظور شدہ اساتذہ کے لیے مفت",
  "عملاء محتملون مجانيون للمدرّسين المعتمدين الجدد",
  "为新批准导师提供的免费线索",
  "prospek percuma untuk tutor diluluskan baharu"
 ],
 [
  "Requested — waiting for acceptance",
  "درخواست — قبولیت کا انتظار",
  "مطلوب — بانتظار القبول",
  "已请求 — 等待接受",
  "Diminta — menunggu penerimaan"
 ],
 [
  "Resolution (required, super admin)",
  "حل (لازمی، super admin)",
  "الحل (مطلوب، مسؤول أعلى)",
  "解决方案（必填，超级管理员）",
  "Penyelesaian (wajib, pentadbir super)"
 ],
 [
  "Mistaken identity / wrong resource",
  "غلط شناخت / غلط وسیلہ",
  "هوية خاطئة / مورد خاطئ",
  "身份误认/资源错误",
  "Identiti tersilap / sumber salah"
 ],
 [
  "Submitted — resource stays blocked",
  "جمع — وسیلہ بند رہے گا",
  "أُرسل — يبقى المورد محظورًا",
  "已提交 — 资源保持封锁",
  "Dihantar — sumber kekal disekat"
 ],
 [
  "Revise offer (saves a new version)",
  "پیشکش بدلیں (نیا ورژن محفوظ ہوگا)",
  "مراجعة العرض (يحفظ إصدارًا جديدًا)",
  "修改报价（保存新版本）",
  "Semak semula tawaran (menyimpan versi baharu)"
 ],
 [
  "Keep my subscription (undo cancel)",
  "سبسکرپشن جاری رکھیں",
  "الاحتفاظ باشتراكي (التراجع عن الإلغاء)",
  "保留我的订阅（撤销取消）",
  "Kekalkan langganan saya (batalkan pembatalan)"
 ],
 [
  "Alert me about new tutors (Premium)",
  "نئے ٹیوٹرز کی اطلاع (پریمیم)",
  "نبّهني عن المدرّسين الجدد (Premium)",
  "有新导师时提醒我 (Premium)",
  "Maklumkan saya tentang tutor baharu (Premium)"
 ],
 [
  "Write and publish progress reports.",
  "پیش رفت رپورٹس لکھیں اور شائع کریں۔",
  "كتابة تقارير التقدم ونشرها.",
  "撰写并发布进度报告。",
  "Tulis dan terbitkan laporan kemajuan."
 ],
 [
  "Privacy — anonymous usage analytics",
  "پرائیویسی — گمنام استعمال کے اعداد",
  "الخصوصية — تحليلات الاستخدام المجهولة",
  "隐私 — 匿名使用分析",
  "Privasi — analitik penggunaan tanpa nama"
 ],
 [
  "Expiry ON for new free/promo grants",
  "نئے مفت کریڈٹ کے لیے ختم ہونا آن",
  "الانتهاء قيد التشغيل (ON) للمنح المجانية/الترويجية الجديدة",
  "新免费/促销授予的过期功能已开启 (ON)",
  "Tamat tempoh HIDUP (ON) untuk pemberian percuma/promosi baharu"
 ],
 [
  "Welcome credits expire after (days)",
  "خوش آمدید کریڈٹ (دن)",
  "تنتهي اعتمادات الترحيب بعد (أيام)",
  "欢迎积分在（天）后过期",
  "Kredit alu-aluan tamat selepas (hari)"
 ],
 [
  "Expires after days (blank = policy)",
  "ختم ہونے کے دن (خالی = پالیسی)",
  "ينتهي بعد أيام (فارغ = السياسة)",
  "在若干天后过期（留空 = 按政策）",
  "Tamat selepas hari (kosong = dasar)"
 ],
 [
  "Suspension days (blank = permanent)",
  "معطلی کے دن",
  "أيام الإيقاف (فارغ = دائم)",
  "暂停天数（留空 = 永久）",
  "Hari penggantungan (kosong = kekal)"
 ],
 [
  "new network/device for this account",
  "اس اکاؤنٹ کے لیے نیا نیٹ ورک/ڈیوائس",
  "شبكة/جهاز جديد لهذا الحساب",
  "此账户的新网络/设备",
  "rangkaian/peranti baharu untuk akaun ini"
 ],
 [
  "Recent windows that reached a limit",
  "حالیہ حد پوری کرنے والے وقفے",
  "النوافذ الأخيرة التي وصلت إلى حد",
  "最近达到上限的时段",
  "Tetingkap terkini yang mencapai had"
 ],
 [
  "Tutor marked that date as a holiday",
  "استاد نے اس تاریخ کو چھٹی درج کی ہے",
  "وضع المدرّس علامة على ذلك التاريخ كعطلة",
  "导师将该日期标记为假期",
  "Tutor menandakan tarikh itu sebagai cuti"
 ],
 [
  "Institute attendance CSV downloaded",
  "ادارے کی حاضری CSV ڈاؤن لوڈ ہو گئی",
  "تم تنزيل CSV حضور المعهد",
  "机构考勤 CSV 已下载",
  "CSV kehadiran institut dimuat turun"
 ],
 [
  "Rejected with your reason recorded.",
  "وجہ کے ساتھ مسترد کر دیا گیا۔",
  "رُفض مع تسجيل سببك.",
  "已拒绝，并记录了您的原因。",
  "Ditolak dengan sebab anda direkodkan."
 ],
 [
  "Seller percent (0–100, record-only)",
  "فروخت کنندہ فیصد (0–100، صرف ریکارڈ)",
  "نسبة البائع (0–100، سجل فقط)",
  "卖家百分比（0–100，仅记录）",
  "Peratus penjual (0–100, rekod sahaja)"
 ],
 [
  "Table counts must be a JSON object.",
  "Table counts JSON object ہونا چاہیے۔",
  "يجب أن تكون أعداد الجداول كائن JSON.",
  "表计数必须是 JSON 对象。",
  "Kiraan jadual mestilah objek JSON."
 ],
 [
  "Posted webhook journals (immutable)",
  "پوسٹ شدہ جرنل",
  "سجلات webhook المنشورة (غير قابلة للتغيير)",
  "已发布的 webhook 日志（不可更改）",
  "Jurnal webhook diterbitkan (tidak boleh diubah)"
 ],
 [
  "Nothing charged — payments are OFF.",
  "کوئی چارج نہیں — ادائیگیاں بند ہیں۔",
  "لم يُفرض أي رسم — المدفوعات متوقفة (OFF).",
  "未收取任何费用 — 付款已关闭 (OFF)。",
  "Tiada caj — pembayaran MATI (OFF)."
 ],
 [
  "Reason (required to reject/suspend)",
  "وجہ (مسترد/معطل کے لیے لازمی)",
  "السبب (مطلوب للرفض/الإيقاف)",
  "原因（拒绝/暂停时必填）",
  "Sebab (wajib untuk menolak/menggantung)"
 ],
 [
  "HR depth counts (real records only)",
  "HR اعداد",
  "أعداد عمق HR (سجلات حقيقية فقط)",
  "HR 深度计数（仅真实记录）",
  "Kiraan kedalaman HR (rekod sebenar sahaja)"
 ],
 [
  "checkout is OFF and charges nothing",
  "چیک آؤٹ بند ہے، کوئی چارج نہیں",
  "الدفع متوقف (OFF) ولا يفرض أي رسم",
  "结账已关闭 (OFF)，不收取任何费用",
  "pembayaran keluar MATI (OFF) dan tidak mengenakan caj"
 ],
 [
  "Joined. Waiting for the other party…",
  "شامل ہو گئے۔",
  "انضممت. بانتظار الطرف الآخر…",
  "已加入。正在等待对方…",
  "Telah sertai. Menunggu pihak lain…"
 ],
 [
  "(No windows set — not enforced yet.)",
  "(اوقات درج نہیں — ابھی نافذ نہیں۔)",
  "(لم تُعيَّن نوافذ — لم يُنفَّذ بعد.)",
  "（未设置时段 — 尚未强制执行。）",
  "(Tiada tetingkap ditetapkan — belum dikuatkuasakan.)"
 ],
 [
  "This assignment had already expired.",
  "یہ assignment ختم ہو چکی تھی۔",
  "كان هذا التعيين قد انتهى بالفعل.",
  "此指派已经过期。",
  "Tugasan ini telah pun tamat tempoh."
 ],
 [
  "Refunded credits expire after (days)",
  "واپس ملے کریڈٹ (دن)",
  "تنتهي الاعتمادات المستردة بعد (أيام)",
  "退款积分在（天）后过期",
  "Kredit dikembalikan tamat selepas (hari)"
 ],
 [
  "Tutor search (all visitors together)",
  "استاد تلاش (تمام مہمان مل کر)",
  "بحث المدرّسين (جميع الزوار معًا)",
  "导师搜索（所有访客合计）",
  "Carian tutor (semua pelawat bersama)"
 ],
 [
  "Flag login from a new network/device",
  "نئے نیٹ ورک/ڈیوائس سے لاگ اِن پر نشان",
  "وضع علامة على تسجيل الدخول من شبكة/جهاز جديد",
  "标记来自新网络/设备的登录",
  "Tandakan log masuk dari rangkaian/peranti baharu"
 ],
 [
  "Subscription totals (aggregate only)",
  "سبسکرپشن مجموعہ",
  "إجماليات الاشتراكات (إجمالي فقط)",
  "订阅总计（仅汇总）",
  "Jumlah langganan (agregat sahaja)"
 ],
 [
  "A reason is required when rejecting.",
  "رد کرنے پر وجہ لازمی ہے۔",
  "السبب مطلوب عند الرفض.",
  "拒绝时必须填写原因。",
  "Sebab diperlukan semasa menolak."
 ],
 [
  "No substitutes yet for this session.",
  "اس سیشن کے ابھی کوئی متبادل نہیں۔",
  "لا يوجد بدلاء بعد لهذه الجلسة.",
  "此课程尚无代课老师。",
  "Belum ada pengganti untuk sesi ini."
 ],
 [
  "Blocklist — everywhere except listed",
  "روک فہرست — درج کے سوا ہر جگہ",
  "قائمة الحظر — في كل مكان عدا المدرج",
  "黑名单 — 除列出地区外 everywhere",
  "Senarai sekat — di mana-mana kecuali yang tersenarai"
 ],
 [
  "Amount (record-only, no money moves)",
  "رقم (صرف ریکارڈ، رقم نہیں چلتی)",
  "المبلغ (سجل فقط، لا يتحرك مال)",
  "金额（仅记录，不转移资金）",
  "Jumlah (rekod sahaja, tiada wang bergerak)"
 ],
 [
  "Promotion (Featured) credit discount",
  "پروموشن (Featured) کریڈٹ رعایت",
  "خصم اعتمادات الترويج (Featured)",
  "推广 (Featured) 积分折扣",
  "Diskaun kredit promosi (Featured)"
 ],
 [
  "Reason (required for uphold/restore)",
  "وجہ (برقرار/بحالی کے لیے لازمی)",
  "السبب (مطلوب للتأييد/الاستعادة)",
  "原因（维持/恢复时必填）",
  "Sebab (wajib untuk mengekalkan/memulihkan)"
 ],
 [
  "Enable program (owner rate approval)",
  "پروگرام فعال کریں",
  "تفعيل البرنامج (موافقة المالك على السعر)",
  "启用计划（所有者批准费率）",
  "Aktifkan program (kelulusan kadar pemilik)"
 ],
 [
  "booking fee record(s), recorded only",
  "بکنگ فیس ریکارڈ، صرف ریکارڈ",
  "سجل/سجلات رسوم الحجز، مسجلة فقط",
  "预订费记录，仅记录",
  "rekod yuran tempahan, direkodkan sahaja"
 ],
 [
  "See exact lead cost (locks the price)",
  "اصل lead قیمت دیکھیں (قیمت مقفل ہوگی)",
  "عرض تكلفة العميل المحتمل بالضبط (يقفل السعر)",
  "查看确切线索费用（锁定价格）",
  "Lihat kos prospek tepat (mengunci harga)"
 ],
 [
  "Confirm — send offer FREE (0 credits)",
  "تصدیق — offer مفت بھیجیں (0 کریڈٹ)",
  "تأكيد — إرسال العرض مجانًا (0 اعتمادات)",
  "确认 — 免费发送报价（0 积分）",
  "Sahkan — hantar tawaran PERCUMA (0 kredit)"
 ],
 [
  "Type CANCEL SERIES to confirm (final)",
  "تصدیق کے لیے CANCEL SERIES لکھیں (حتمی)",
  "اكتب CANCEL SERIES للتأكيد (نهائي)",
  "输入 CANCEL SERIES 以确认（最终）",
  "Taip CANCEL SERIES untuk sahkan (akhir)"
 ],
 [
  "Accepting needs owner, manager or HR.",
  "قبول کرنے کے لیے owner/manager/HR چاہیے۔",
  "يحتاج القبول إلى مالك أو مدير أو HR.",
  "接受需要所有者、经理或 HR。",
  "Penerimaan memerlukan pemilik, pengurus atau HR."
 ],
 [
  "legacy rows before full ledger fields",
  "پرانی rows",
  "صفوف قديمة قبل حقول السجل الكاملة",
  "完整账本字段之前的旧行",
  "baris legasi sebelum medan lejar penuh"
 ],
 [
  "Requested — waiting for the institute",
  "درخواست بھیجی گئی — ادارے کے جواب کا انتظار",
  "مطلوب — بانتظار المعهد",
  "已请求 — 等待机构",
  "Diminta — menunggu institut"
 ],
 [
  "Renewal invoice recorded (no charge).",
  "تجدید انوائس درج ہو گئی (کوئی چارج نہیں)۔",
  "سُجّلت فاتورة التجديد (بدون رسوم).",
  "续订发票已记录（不收费）。",
  "Invois pembaharuan direkodkan (tiada caj)."
 ],
 [
  "Weekly availability in your time zone",
  "آپ کے ٹائم زون میں ہفتہ وار دستیابی",
  "التوفر الأسبوعي في منطقتك الزمنية",
  "您所在时区的每周可用时间",
  "Ketersediaan mingguan dalam zon masa anda"
 ],
 [
  "Aggregate export (counts & sums only)",
  "مجموعی ایکسپورٹ (صرف گنتی و مجموعے)",
  "تصدير إجمالي (أعداد ومجاميع فقط)",
  "汇总导出（仅计数和总和）",
  "Eksport agregat (kiraan & jumlah sahaja)"
 ],
 [
  "Reason (required except under review)",
  "وجہ (جائزے کے سوا لازمی)",
  "السبب (مطلوب عدا قيد المراجعة)",
  "原因（审核中除外，必填）",
  "Sebab (wajib kecuali dalam semakan)"
 ],
 [
  "Backup is within the alert threshold.",
  "Backup مقررہ حد کے اندر ہے۔",
  "النسخ الاحتياطي ضمن حد التنبيه.",
  "备份在警报阈值内。",
  "Sandaran berada dalam ambang amaran."
 ],
 [
  "Reopen reason (required, super admin)",
  "دوبارہ کھولنے کی وجہ (لازمی، super admin)",
  "سبب إعادة الفتح (مطلوب، مسؤول أعلى)",
  "重新开启原因（必填，超级管理员）",
  "Sebab buka semula (wajib, pentadbir super)"
 ],
 [
  "Post a balanced journal (record-only)",
  "متوازن جرنل",
  "نشر قيد متوازن (سجل فقط)",
  "发布平衡分录（仅记录）",
  "Poskan jurnal seimbang (rekod sahaja)"
 ],
 [
  "Under review — resource stays blocked",
  "جائزے میں — وسیلہ بند رہے گا",
  "قيد المراجعة — يبقى المورد محظورًا",
  "审核中 — 资源保持封锁",
  "Dalam semakan — sumber kekal disekat"
 ],
 [
  "Statement (why the takedown is wrong)",
  "بیان (ٹیک ڈاؤن کیوں غلط ہے)",
  "البيان (لماذا الإزالة خاطئة)",
  "声明（为何下架是错误的）",
  "Kenyataan (mengapa penurunan itu salah)"
 ],
 [
  "Sign in to see offer version history.",
  "پیشکش ورژن تاریخ دیکھنے کے لیے سائن ان کریں۔",
  "سجّل الدخول لرؤية سجل إصدارات العرض.",
  "登录以查看报价版本历史。",
  "Log masuk untuk melihat sejarah versi tawaran."
 ],
 [
  "Attendance exceptions (open disputes)",
  "حاضری اعتراضات",
  "استثناءات الحضور (نزاعات مفتوحة)",
  "考勤异常（未解决争议）",
  "Pengecualian kehadiran (pertikaian terbuka)"
 ],
 [
  "Server-counted numbers for this period",
  "اس مدت کے سرور گنے اعداد",
  "الأرقام المحسوبة من الخادم لهذه الفترة",
  "本期服务器统计的数字",
  "Nombor dikira pelayan untuk tempoh ini"
 ],
 [
  "Cancel the pending ownership transfer?",
  "منتقلی منسوخ کریں؟",
  "إلغاء نقل الملكية المعلّق؟",
  "取消待处理的所有权转让？",
  "Batalkan pemindahan pemilikan yang belum selesai?"
 ],
 [
  "Execute (record only — no money moves)",
  "Execute کریں (صرف ریکارڈ — رقم نہیں چلتی)",
  "تنفيذ (سجل فقط — لا يتحرك مال)",
  "执行（仅记录 — 不转移资金）",
  "Laksanakan (rekod sahaja — tiada wang bergerak)"
 ],
 [
  "Reference ID (blank for external note)",
  "حوالہ ID",
  "معرّف المرجع (فارغ لملاحظة خارجية)",
  "参考 ID（外部备注则留空）",
  "ID rujukan (kosong untuk nota luar)"
 ],
 [
  "Renewal recorded. Nothing was charged.",
  "تجدید درج ہو گئی۔ کوئی ادائیگی نہیں لی گئی۔",
  "سُجّل التجديد. لم يُفرض أي رسم.",
  "续订已记录。未收取任何费用。",
  "Pembaharuan direkodkan. Tiada caj dikenakan."
 ],
 [
  "Tutor performance (real bookings only)",
  "اساتذہ کی کارکردگی (صرف اصل بکنگ)",
  "أداء المدرّسين (حجوزات حقيقية فقط)",
  "导师表现（仅真实预订）",
  "Prestasi tutor (tempahan sebenar sahaja)"
 ],
 [
  "past sessions with unmarked attendance",
  "گزشتہ سیشن بغیر حاضری نشان",
  "جلسات سابقة بحضور غير معلّم",
  "考勤未标记的过去课程",
  "sesi lepas dengan kehadiran tidak ditandakan"
 ],
 [
  "Withheld by the server (no permission)",
  "سرور نے روکا (اجازت نہیں)",
  "حجبه الخادم (لا إذن)",
  "服务器已保留（无权限）",
  "Ditahan oleh pelayan (tiada kebenaran)"
 ],
 [
  "Check my completed-booking conversions",
  "مکمل بکنگ تبدیلیاں دیکھیں",
  "التحقق من تحويلات حجوزاتي المكتملة",
  "查看我的已完成预订转化",
  "Semak penukaran tempahan selesai saya"
 ],
 [
  "Type and pick; comma for more than one",
  "لکھ کر منتخب کریں؛ ایک سے زیادہ کے لیے کاما",
  "اكتب واختر؛ فاصلة لأكثر من واحد",
  "输入并选择；多个用逗号分隔",
  "Taip dan pilih; koma untuk lebih daripada satu"
 ],
 [
  "Open in tutor directory (same filters)",
  "استاد ڈائریکٹری میں کھولیں (وہی فلٹرز)",
  "فتح في دليل المدرّسين (نفس عوامل التصفية)",
  "在导师目录中打开（相同筛选条件）",
  "Buka dalam direktori tutor (penapis sama)"
 ],
 [
  "Institute ID (only for institute plans)",
  "ادارہ آئی ڈی",
  "معرّف المعهد (لخطط المعاهد فقط)",
  "机构 ID（仅用于机构计划）",
  "ID institut (untuk pelan institut sahaja)"
 ],
 [
  "Internal link (optional, starts with /)",
  "اندرونی لنک (اختیاری)",
  "رابط داخلي (اختياري، يبدأ بـ /)",
  "内部链接（可选，以 / 开头）",
  "Pautan dalaman (pilihan, bermula dengan /)"
 ],
 [
  "Report acknowledged; reporter notified.",
  "رپورٹ تسلیم ہو گئی۔",
  "أُقرّ التقرير؛ أُخطر المبلّغ.",
  "报告已确认；已通知举报人。",
  "Laporan diakui; pelapor dimaklumkan."
 ],
 [
  "Renew 30 days (record only, no payment)",
  "30 دن تجدید (صرف ریکارڈ، ادائیگی نہیں)",
  "تجديد 30 يومًا (سجل فقط، بدون دفع)",
  "续订 30 天（仅记录，无付款）",
  "Perbaharui 30 hari (rekod sahaja, tiada pembayaran)"
 ],
 [
  "Loading availability in your time zone…",
  "آپ کے ٹائم زون میں دستیابی لوڈ ہو رہی ہے…",
  "جارٍ تحميل التوفر في منطقتك الزمنية…",
  "正在加载您所在时区的可用时间…",
  "Memuatkan ketersediaan dalam zon masa anda…"
 ],
 [
  "Organisation invite and transfer expiry",
  "تنظیم کی دعوت و منتقلی کی میعاد",
  "انتهاء دعوة المنظمة ونقلها",
  "组织邀请和转让到期",
  "Tamat tempoh jemputan dan pemindahan organisasi"
 ],
 [
  "number, true/false, rule, or PK, GB, US",
  "عدد، true/false، اصول، یا PK, GB, US",
  "رقم، true/false، قاعدة، أو PK, GB, US",
  "数字、true/false、规则，或 PK, GB, US",
  "nombor, true/false, peraturan, atau PK, GB, US"
 ],
 [
  "Reconciliation exceptions (record-only)",
  "مفاہمت کے استثناء (صرف ریکارڈ)",
  "استثناءات التسوية (سجل فقط)",
  "对账异常（仅记录）",
  "Pengecualian penyelarasan (rekod sahaja)"
 ],
 [
  "Evidence references (1–5, one per line)",
  "ثبوت کے حوالے (1–5، ہر سطر میں ایک)",
  "مراجع الأدلة (1–5، واحد في كل سطر)",
  "证据引用（1–5，每行一个）",
  "Rujukan bukti (1–5, satu setiap baris)"
 ],
 [
  "Draft policy numbers (admin-changeable)",
  "مسودہ پالیسی اعداد (ایڈمن بدل سکتا ہے)",
  "أرقام سياسة مسودة (قابلة للتغيير من المسؤول)",
  "政策草案数字（管理员可更改）",
  "Nombor dasar draf (boleh diubah pentadbir)"
 ],
 [
  "Channel (e.g. YouTube, blog, community)",
  "چینل",
  "القناة (مثل YouTube، مدونة، مجتمع)",
  "渠道（例如 YouTube、博客、社区）",
  "Saluran (cth. YouTube, blog, komuniti)"
 ],
 [
  "You already applied to this requirement.",
  "آپ اس ضرورت پر پہلے ہی درخواست دے چکے ہیں۔",
  "لقد تقدمت بالفعل لهذا المتطلب.",
  "您已申请此需求。",
  "Anda telah pun memohon keperluan ini."
 ],
 [
  "Guardian observe allowed for this lesson",
  "سرپرست کی نگرانی کی اجازت",
  "يُسمح بمراقبة الوصي لهذا الدرس",
  "允许监护人旁听此课程",
  "Pemerhatian penjaga dibenarkan untuk pelajaran ini"
 ],
 [
  "Reason (required, at least 5 characters)",
  "وجہ (لازمی، کم از کم 5 حروف)",
  "السبب (مطلوب، 5 أحرف على الأقل)",
  "原因（必填，至少 5 个字符）",
  "Sebab (wajib, sekurang-kurangnya 5 aksara)"
 ],
 [
  "Policy action recorded and audit-logged.",
  "پالیسی کارروائی درج اور آڈٹ ہو گئی۔",
  "سُجّل إجراء السياسة ودُقّق.",
  "政策操作已记录并审计。",
  "Tindakan dasar direkodkan dan diaudit."
 ],
 [
  "Same contact number on multiple accounts",
  "ایک ہی رابطہ نمبر کئی اکاؤنٹس پر",
  "نفس رقم الاتصال على حسابات متعددة",
  "多个账户使用相同联系电话",
  "Nombor hubungan sama pada berbilang akaun"
 ],
 [
  "Only an admin can change these settings.",
  "صرف ایڈمن یہ ترتیبات بدل سکتا ہے۔",
  "يمكن للمسؤول فقط تغيير هذه الإعدادات.",
  "只有管理员可以更改这些设置。",
  "Hanya pentadbir boleh mengubah tetapan ini."
 ],
 [
  "The uploaded copy is queued for removal.",
  "اپلوڈ شدہ نقل ہٹانے کی قطار میں ہے۔",
  "النسخة المرفوعة في قائمة الانتظار للإزالة.",
  "上传的副本已排队等待移除。",
  "Salinan dimuat naik dalam giliran untuk dialih keluar."
 ],
 [
  "Price (record only — nothing is charged)",
  "قیمت (صرف ریکارڈ — چارج نہیں)",
  "السعر (سجل فقط — لا يُفرض أي رسم)",
  "价格（仅记录 — 不收取任何费用）",
  "Harga (rekod sahaja — tiada caj dikenakan)"
 ],
 [
  "Process + retroactive accrual (explicit)",
  "retroactive سمیت",
  "معالجة + استحقاق بأثر رجعي (صريح)",
  "处理 + 追溯累计（明确）",
  "Proses + akruan retroaktif (eksplisit)"
 ],
 [
  "Contract records (record-only, no money)",
  "معاہدہ ریکارڈ",
  "سجلات العقود (سجل فقط، بدون مال)",
  "合同记录（仅记录，无资金）",
  "Rekod kontrak (rekod sahaja, tiada wang)"
 ],
 [
  "Best match (paid plans never rank first)",
  "بہترین مطابقت (ادائیگی والا پلان کبھی پہلے نہیں)",
  "أفضل تطابق (الخطط المدفوعة لا تحتل المركز الأول أبدًا)",
  "最佳匹配（付费计划永不排名第一）",
  "Padanan terbaik (pelan berbayar tidak pernah pertama)"
 ],
 [
  "Declined — the coordinator will reassign.",
  "انکار — coordinator دوبارہ assign کرے گا۔",
  "رُفض — سيعيد المنسّق التعيين.",
  "已拒绝 — 协调员将重新指派。",
  "Ditolak — penyelaras akan menugaskan semula."
 ],
 [
  "Transfer cancelled. You remain the owner.",
  "منتقلی منسوخ — آپ مالک ہیں۔",
  "أُلغي النقل. تبقى المالك.",
  "转让已取消。您仍是所有者。",
  "Pemindahan dibatalkan. Anda kekal pemilik."
 ],
 [
  "You can message and shortlist applicants.",
  "آپ پیغام اور shortlist کر سکتے ہیں۔",
  "يمكنك مراسلة المتقدمين وإدراجهم في القائمة المختصرة.",
  "您可以向申请人发消息并将其列入候选名单。",
  "Anda boleh menghantar mesej dan menyenarai pendek pemohon."
 ],
 [
  "after the new account's email is verified",
  "نئے اکاؤنٹ کی ای میل تصدیق کے بعد",
  "بعد التحقق من بريد الحساب الجديد",
  "在新账户电子邮件验证后",
  "selepas e-mel akaun baharu disahkan"
 ],
 [
  "Beneficiary user ID (required for payout)",
  "وصول کنندہ user ID (payout کے لیے لازم)",
  "معرّف مستخدم المستفيد (مطلوب للدفع)",
  "受益人用户 ID（付款必填）",
  "ID pengguna penerima (wajib untuk pembayaran keluar)"
 ],
 [
  "No sessions generated yet for this class.",
  "اس کلاس کے سیشن ابھی نہیں بنے۔",
  "لم تُنشأ جلسات بعد لهذا الفصل.",
  "此课程尚未生成课程时段。",
  "Belum ada sesi dijana untuk kelas ini."
 ],
 [
  "Tutor's daily lesson cap is full that day",
  "اس دن استاد کی روزانہ حد پوری ہو چکی ہے",
  "حد دروس المدرّس اليومي ممتلئ في ذلك اليوم",
  "导师当天的每日课程上限已满",
  "Had pelajaran harian tutor penuh pada hari itu"
 ],
 [
  "No tutor is available at that exact time.",
  "اس وقت کوئی استاد دستیاب نہیں۔",
  "لا يوجد مدرّس متاح في ذلك الوقت بالضبط.",
  "该确切时间没有导师可用。",
  "Tiada tutor tersedia pada masa tepat itu."
 ],
 [
  "Copyright, downloads, refunds & royalties",
  "کاپی رائٹ، ڈاؤن لوڈ، ریفنڈ اور رائلٹی",
  "حقوق النشر والتنزيلات والمبالغ المستردة والعوائد",
  "版权、下载、退款与版税",
  "Hak cipta, muat turun, bayaran balik & royalti"
 ],
 [
  "Warning: no authenticator (MFA) enrolled.",
  "انتباہ: کوئی authenticator (MFA) لگا ہوا نہیں ہے۔",
  "تحذير: لم يُسجَّل أي مصادق (MFA).",
  "警告：未注册身份验证器 (MFA)。",
  "Amaran: tiada pengesah (MFA) didaftarkan."
 ],
 [
  "Include tutors without the Verified badge",
  "Verified بیج کے بغیر اساتذہ بھی شامل کریں",
  "تضمين المدرّسين بدون شارة Verified",
  "包括没有 Verified 徽章的导师",
  "Sertakan tutor tanpa lencana Verified"
 ],
 [
  "No course is linked to a group class yet.",
  "ابھی کوئی کورس گروپ کلاس سے منسلک نہیں۔",
  "لم يُربط أي مقرر بفصل جماعي بعد.",
  "尚无课程关联到团体课程。",
  "Belum ada kursus dipautkan ke kelas berkumpulan."
 ],
 [
  "Invite staff (Super Admin approval action)",
  "اسٹاف مدعو کریں",
  "دعوة الموظفين (إجراء موافقة المسؤول الأعلى)",
  "邀请员工（超级管理员批准操作）",
  "Jemput kakitangan (tindakan kelulusan Pentadbir Super)"
 ],
 [
  "Tutors assigned to you by our coordinator.",
  "Coordinator کے assign کردہ استاد۔",
  "مدرّسون عيّنهم لك منسّقنا.",
  "我们的协调员为您指派的导师。",
  "Tutor ditugaskan kepada anda oleh penyelaras kami."
 ],
 [
  "Tutor search (visitor, per network/device)",
  "استاد تلاش (مہمان، فی نیٹ ورک/ڈیوائس)",
  "بحث المدرّسين (زائر، لكل شبكة/جهاز)",
  "导师搜索（访客，按网络/设备）",
  "Carian tutor (pelawat, setiap rangkaian/peranti)"
 ],
 [
  "Substitute teaching & my attendance export",
  "متبادل تدریس اور میری حاضری برآمد",
  "التدريس البديل وتصدير حضوري",
  "代课与我的考勤导出",
  "Pengajaran pengganti & eksport kehadiran saya"
 ],
 [
  "No trial lesson is listed on this profile.",
  "اس پروفائل پر آزمائشی سبق درج نہیں ہے۔",
  "لا يوجد درس تجريبي مدرج في هذا الملف.",
  "此个人资料未列出试听课。",
  "Tiada pelajaran percubaan tersenarai pada profil ini."
 ],
 [
  "Too close to another lesson (tutor buffer)",
  "دوسری کلاس کے بہت قریب ہے (استاد کا وقفہ)",
  "قريب جدًا من درس آخر (فترة انتظار المدرّس)",
  "与另一课程太接近（导师缓冲时间）",
  "Terlalu dekat dengan pelajaran lain (penampan tutor)"
 ],
 [
  "Approved and applied. Payments remain OFF.",
  "منظور اور نافذ ہو گیا۔ ادائیگیاں بند رہیں گی۔",
  "تمت الموافقة والتطبيق. تبقى المدفوعات متوقفة (OFF).",
  "已批准并应用。付款保持关闭 (OFF)。",
  "Diluluskan dan digunakan. Pembayaran kekal MATI (OFF)."
 ],
 [
  "Suspended resources you can counter-notice",
  "معطل وسائل جن پر جوابی نوٹس دے سکتے ہیں",
  "موارد موقوفة يمكنك تقديم إشعار مضاد بشأنها",
  "您可以提交反通知的已暂停资源",
  "Sumber digantung yang anda boleh beri notis balas"
 ],
 [
  "to express interest or request enrollment.",
  "تاکہ دلچسپی یا داخلہ درخواست بھیج سکیں۔",
  "لإبداء الاهتمام أو طلب التسجيل.",
  "以表达兴趣或申请报名。",
  "untuk menyatakan minat atau meminta pendaftaran."
 ],
 [
  "Signup flat (minor units, e.g. 500 = 5.00)",
  "سائن اپ فلیٹ",
  "مبلغ ثابت للتسجيل (وحدات صغرى، مثل 500 = 5.00)",
  "注册固定金额（最小单位，例如 500 = 5.00）",
  "Rata pendaftaran (unit kecil, cth. 500 = 5.00)"
 ],
 [
  "Owner console step after account deletion.",
  "اکاؤنٹ حذف کے بعد مالک کا مرحلہ۔",
  "خطوة وحدة تحكم المالك بعد حذف الحساب.",
  "账户删除后的所有者控制台步骤。",
  "Langkah konsol pemilik selepas pemadaman akaun."
 ],
 [
  "Already claimed today; nothing added again.",
  "آج پہلے ہی لے لیے؛ دوبارہ کچھ شامل نہیں ہوا۔",
  "تمت المطالبة اليوم بالفعل؛ لم يُضف شيء مجددًا.",
  "今天已领取；未再次添加任何内容。",
  "Telah dituntut hari ini; tiada ditambah lagi."
 ],
 [
  "This booking is not accepted/scheduled yet.",
  "یہ بکنگ ابھی منظور نہیں ہوئی۔",
  "هذا الحجز لم يُقبل/يُجدول بعد.",
  "此预订尚未被接受/安排。",
  "Tempahan ini belum diterima/dijadualkan."
 ],
 [
  "Published progress reports from your tutor.",
  "استاد کی شائع شدہ پیش رفت رپورٹس۔",
  "تقارير تقدم منشورة من مدرّسك.",
  "导师发布的进度报告。",
  "Laporan kemajuan diterbitkan daripada tutor anda."
 ],
 [
  "Analytics on (anonymous, first-party only).",
  "Analytics آن ہے (گمنام، صرف first-party)۔",
  "التحليلات قيد التشغيل (مجهولة، طرف أول فقط).",
  "分析已开启（匿名，仅第一方）。",
  "Analitik hidup (tanpa nama, pihak pertama sahaja)."
 ],
 [
  "Lessons assigned to you by our coordinator.",
  "Coordinator کی assign کردہ کلاسز۔",
  "دروس عيّنها لك منسّقنا.",
  "我们的协调员为您指派的课程。",
  "Pelajaran ditugaskan kepada anda oleh penyelaras kami."
 ],
 [
  "Admins only. The server also enforces this.",
  "صرف ایڈمن کے لیے۔",
  "للمسؤولين فقط. يفرض الخادم هذا أيضًا.",
  "仅限管理员。服务器也会强制执行。",
  "Pentadbir sahaja. Pelayan juga menguatkuasakan ini."
 ],
 [
  "support tickets sweep on their own schedule",
  "سپورٹ ٹکٹ اپنی schedule پر sweep ہوتے ہیں",
  "تُمسح تذاكر الدعم وفق جدولها الخاص",
  "支持工单按其自身计划清理",
  "tiket sokongan disapu mengikut jadualnya sendiri"
 ],
 [
  "Email reminders (queued while SMTP blocked)",
  "ای میل یاد دہانی (SMTP رکا ہونے پر قطار)",
  "تذكيرات البريد (في الانتظار أثناء حظر SMTP)",
  "电子邮件提醒（SMTP 受阻时排队）",
  "Peringatan e-mel (dalam giliran semasa SMTP disekat)"
 ],
 [
  "Jobs could not be loaded. Please try again.",
  "کام لوڈ نہیں ہو سکے۔ دوبارہ کوشش کریں۔",
  "تعذر تحميل الوظائف. يرجى المحاولة مجددًا.",
  "无法加载职位。请重试。",
  "Kerja tidak dapat dimuatkan. Sila cuba lagi."
 ],
 [
  "Hourly sweep job not found — check pg_cron.",
  "خودکار صفائی کی جاب نہیں ملی۔",
  "لم يُعثر على مهمة المسح كل ساعة — تحقق من pg_cron.",
  "未找到每小时清理任务 — 请检查 pg_cron。",
  "Kerja sapuan setiap jam tidak ditemui — semak pg_cron."
 ],
 [
  "Search name, slug/code, category or synonym",
  "تلاش",
  "ابحث عن الاسم أو slug/الرمز أو الفئة أو المرادف",
  "搜索名称、slug/代码、类别或同义词",
  "Cari nama, slug/kod, kategori atau sinonim"
 ],
 [
  "Appeal statement (one appeal only; deadline",
  "اپیل بیان (صرف ایک اپیل؛ آخری تاریخ",
  "بيان الاستئناف (استئناف واحد فقط؛ الموعد النهائي",
  "上诉声明（仅一次上诉；截止日期",
  "Kenyataan rayuan (satu rayuan sahaja; tarikh akhir"
 ],
 [
  "Resume result (clashing lessons stay paused)",
  "دوبارہ شروع کا نتیجہ",
  "نتيجة الاستئناف (تبقى الدروس المتعارضة موقوفة)",
  "恢复结果（冲突课程保持暂停）",
  "Keputusan sambung semula (pelajaran bertembung kekal dijeda)"
 ],
 [
  "Rejection reason (the owner will read this):",
  "مسترد کرنے کی وجہ (مالک پڑھے گا):",
  "سبب الرفض (سيقرأه المالك):",
  "拒绝原因（所有者将阅读）：",
  "Sebab penolakan (pemilik akan membaca ini):"
 ],
 [
  "Subject does not match the tutor's subjects.",
  "مضمون استاد کے مضامین سے نہیں ملتا۔",
  "المادة لا تطابق مواد المدرّس.",
  "科目与导师的科目不匹配。",
  "Subjek tidak sepadan dengan subjek tutor."
 ],
 [
  "No team members yet — the owner works alone.",
  "ابھی کوئی ٹیم رکن نہیں۔",
  "لا يوجد أعضاء فريق بعد — يعمل المالك وحده.",
  "尚无团队成员 — 所有者独自工作。",
  "Belum ada ahli pasukan — pemilik bekerja bersendirian."
 ],
 [
  "Invite accepted — you are now a team member.",
  "دعوت قبول — آپ ٹیم رکن ہیں۔",
  "قُبلت الدعوة — أنت الآن عضو في الفريق.",
  "邀请已接受 — 您现在是团队成员。",
  "Jemputan diterima — anda kini ahli pasukan."
 ],
 [
  "Admin expiry policy, sweep and ledger audit.",
  "ایڈمن پالیسی، sweep اور آڈٹ۔",
  "سياسة انتهاء المسؤول والمسح وتدقيق السجل.",
  "管理员过期政策、清理和账本审计。",
  "Dasar tamat tempoh pentadbir, sapuan dan audit lejar."
 ],
 [
  "No classes yet — create the first one below.",
  "ابھی کوئی کلاس نہیں — نیچے پہلی بنائیں۔",
  "لا توجد فصول بعد — أنشئ الأول أدناه.",
  "尚无课程 — 在下方创建第一个。",
  "Belum ada kelas — cipta yang pertama di bawah."
 ],
 [
  "Saved. The switch is live on the server now.",
  "محفوظ ہو گیا۔ سوئچ اب سرور پر لاگو ہے۔",
  "حُفظ. المفتاح يعمل الآن على الخادم.",
  "已保存。开关现已在服务器上生效。",
  "Disimpan. Suis kini aktif pada pelayan."
 ],
 [
  "Latest verified run is within the threshold.",
  "آخری verified run مقررہ حد کے اندر ہے۔",
  "آخر تشغيل موثّق ضمن الحد.",
  "最新已验证运行在阈值内。",
  "Larian disahkan terkini dalam ambang."
 ],
 [
  "Staff scope assignment (admin only, audited)",
  "اسٹاف اسکوپ (صرف admin)",
  "تعيين نطاق الموظفين (للمسؤول فقط، مدقّق)",
  "员工范围指派（仅管理员，已审计）",
  "Tugasan skop kakitangan (pentadbir sahaja, diaudit)"
 ],
 [
  "I deleted this login in Supabase — mark done",
  "لاگ ان حذف کر دیا — done کریں",
  "حذفت هذا تسجيل الدخول في Supabase — ضع علامة منجز",
  "我已在 Supabase 中删除此登录 — 标记完成",
  "Saya memadam log masuk ini dalam Supabase — tandakan selesai"
 ],
 [
  "Assign, submit and give feedback on homework.",
  "ہوم ورک دیں، جمع کرائیں اور رائے دیں۔",
  "تعيين الواجبات وإرسالها وتقديم ملاحظات عليها.",
  "布置、提交作业并提供反馈。",
  "Berikan, hantar dan beri maklum balas kerja rumah."
 ],
 [
  "Budget credits (record-only, nothing charged)",
  "بجٹ کریڈٹ (صرف ریکارڈ)",
  "اعتمادات الميزانية (سجل فقط، لا يُفرض رسم)",
  "预算积分（仅记录，不收费）",
  "Kredit bajet (rekod sahaja, tiada caj)"
 ],
 [
  "You are not a member of any organisation yet.",
  "آپ ابھی کسی ادارے کے رکن نہیں۔",
  "لست عضوًا في أي منظمة بعد.",
  "您尚不是任何组织的成员。",
  "Anda belum menjadi ahli mana-mana organisasi."
 ],
 [
  "Substitute requested — waiting for acceptance",
  "متبادل کی درخواست — قبولیت کا انتظار",
  "طُلب بديل — بانتظار القبول",
  "已请求代课老师 — 等待接受",
  "Pengganti diminta — menunggu penerimaan"
 ],
 [
  "Enrollments & allocation overview (read-only)",
  "داخلے و تقسیم (صرف دیکھنا)",
  "نظرة عامة على التسجيلات والتخصيص (للقراءة فقط)",
  "报名与分配概览（只读）",
  "Gambaran keseluruhan pendaftaran & peruntukan (baca sahaja)"
 ],
 [
  "Reason for reversal (at least 10 characters):",
  "وجہ:",
  "سبب العكس (10 أحرف على الأقل):",
  "撤销原因（至少 10 个字符）：",
  "Sebab pembalikan (sekurang-kurangnya 10 aksara):"
 ],
 [
  "No backup-staleness incident has been opened.",
  "ابھی تک backup-staleness incident نہیں کھلا۔",
  "لم تُفتح أي حادثة قِدم نسخ احتياطي.",
  "尚未开启备份过期事件。",
  "Tiada insiden sandaran lapuk dibuka."
 ],
 [
  "No refund or dispute records on your account.",
  "آپ کے اکاؤنٹ پر کوئی ریفنڈ یا تنازع ریکارڈ نہیں۔",
  "لا توجد سجلات استرداد أو نزاع في حسابك.",
  "您的账户没有退款或争议记录。",
  "Tiada rekod bayaran balik atau pertikaian pada akaun anda."
 ],
 [
  "Admin: view one learner's billing (read-only)",
  "ایڈمن: ایک لرنر کی بلنگ دیکھیں",
  "المسؤول: عرض فوترة متعلم واحد (للقراءة فقط)",
  "管理员：查看一位学习者的账单（只读）",
  "Pentadbir: lihat pengebilan seorang pelajar (baca sahaja)"
 ],
 [
  "Employer listings are currently switched off.",
  "آجر کی فہرستیں اس وقت بند ہیں۔",
  "قوائم أصحاب العمل متوقفة حاليًا.",
  "雇主列表目前已关闭。",
  "Senarai majikan kini dimatikan."
 ],
 [
  "Cancels at period end — no renewal, no charge",
  "مدت کے آخر پر منسوخ — کوئی تجدید یا چارج نہیں",
  "يُلغى في نهاية الفترة — لا تجديد، لا رسوم",
  "在期末取消 — 不续订，不收费",
  "Batal pada akhir tempoh — tiada pembaharuan, tiada caj"
 ],
 [
  "Institute packages (defined by each institute)",
  "اداروں کے پیکیجز",
  "حزم المعاهد (يحددها كل معهد)",
  "机构套餐（由各机构定义）",
  "Pakej institut (ditentukan oleh setiap institut)"
 ],
 [
  "Publish immediately (otherwise saved as draft)",
  "فوراً شائع کریں (ورنہ مسودہ)",
  "النشر فورًا (وإلا حُفظ كمسودة)",
  "立即发布（否则保存为草稿）",
  "Terbitkan serta-merta (jika tidak disimpan sebagai draf)"
 ],
 [
  "Your homework, submissions and tutor feedback.",
  "آپ کا ہوم ورک، جمع شدہ کام اور استاد کی رائے۔",
  "واجباتك وإرسالاتك وملاحظات المدرّس.",
  "您的作业、提交内容和导师反馈。",
  "Kerja rumah, penghantaran dan maklum balas tutor anda."
 ],
 [
  "The tutor's daily lesson cap is full that day.",
  "اس دن استاد کی روزانہ حد پوری ہو چکی ہے۔",
  "حد دروس المدرّس اليومي ممتلئ في ذلك اليوم.",
  "导师当天的每日课程上限已满。",
  "Had pelajaran harian tutor penuh pada hari itu."
 ],
 [
  "Actors by country / language (only when known)",
  "ملک / زبان بلحاظ actors",
  "الفاعلون حسب الدولة / اللغة (عند معرفتها فقط)",
  "按国家/地区/语言划分的活跃用户（仅在已知时）",
  "Pelaku mengikut negara / bahasa (hanya apabila diketahui)"
 ],
 [
  "Language does not match the tutor's languages.",
  "زبان استاد کی زبانوں سے نہیں ملتی۔",
  "اللغة لا تطابق لغات المدرّس.",
  "语言与导师的语言不匹配。",
  "Bahasa tidak sepadan dengan bahasa tutor."
 ],
 [
  "Reason for rejection (at least 10 characters):",
  "وجہ:",
  "سبب الرفض (10 أحرف على الأقل):",
  "拒绝原因（至少 10 个字符）：",
  "Sebab penolakan (sekurang-kurangnya 10 aksara):"
 ],
 [
  "Cancels at period end — no renewal, no charge.",
  "مدت کے آخر پر منسوخ — کوئی تجدید یا چارج نہیں۔",
  "يُلغى في نهاية الفترة — لا تجديد، لا رسوم.",
  "在期末取消 — 不续订，不收费。",
  "Batal pada akhir tempoh — tiada pembaharuan, tiada caj."
 ],
 [
  "Nothing open. No refund or dispute is waiting.",
  "کچھ کھلا نہیں۔",
  "لا شيء مفتوح. لا يوجد استرداد أو نزاع بانتظار.",
  "没有未处理事项。没有等待中的退款或争议。",
  "Tiada apa terbuka. Tiada bayaran balik atau pertikaian menunggu."
 ],
 [
  "Name or email fragment (at least 3 characters)",
  "نام یا ای میل کا حصہ (کم از کم 3 حروف)",
  "جزء من الاسم أو البريد (3 أحرف على الأقل)",
  "姓名或电子邮件片段（至少 3 个字符）",
  "Serpihan nama atau e-mel (sekurang-kurangnya 3 aksara)"
 ],
 [
  "I consent to my public tutor listing on Leresta",
  "میں Leresta پر اپنی عوامی ٹیوٹر فہرست کی اجازت دیتا/دیتی ہوں",
  "أوافق على إدراجي العام كمدرّس على Leresta",
  "我同意在 Leresta 上公开列出我的导师资料",
  "Saya bersetuju dengan penyenaraian tutor awam saya di Leresta"
 ],
 [
  "Not currently listed publicly via an institute.",
  "فی الحال کسی ادارے کے ذریعے عوامی فہرست میں شامل نہیں۔",
  "غير مدرج علنًا حاليًا عبر معهد.",
  "目前未通过机构公开列出。",
  "Tidak disenaraikan secara awam melalui institut pada masa ini."
 ],
 [
  "Date exceptions (holiday / unavailable / extra)",
  "تاریخ کی استثنائیں (چھٹی / غیر دستیاب / اضافی)",
  "استثناءات التاريخ (عطلة / غير متاح / إضافي)",
  "日期例外（假期/不可用/额外）",
  "Pengecualian tarikh (cuti / tidak tersedia / tambahan)"
 ],
 [
  "Tutors available for the whole time you choose.",
  "آپ کے چنے پورے وقت دستیاب استاد۔",
  "مدرّسون متاحون طوال الوقت الذي تختاره.",
  "在您选择的整个时间内可用的导师。",
  "Tutor tersedia untuk keseluruhan masa yang anda pilih."
 ],
 [
  "No applicants yet for this organisation's jobs.",
  "ابھی کوئی درخواست گزار نہیں۔",
  "لا يوجد متقدمون بعد لوظائف هذه المنظمة.",
  "该组织的职位尚无申请人。",
  "Belum ada pemohon untuk kerja organisasi ini."
 ],
 [
  "Subject slug (e.g. mathematics, english, quran)",
  "مضمون slug",
  "slug المادة (مثل mathematics, english, quran)",
  "科目 slug（例如 mathematics, english, quran）",
  "Slug subjek (cth. mathematics, english, quran)"
 ],
 [
  "Extra sessions, substitutes & attendance export",
  "اضافی سیشن، متبادل استاد اور حاضری برآمد",
  "جلسات إضافية وبدلاء وتصدير الحضور",
  "额外课程、代课老师与考勤导出",
  "Sesi tambahan, pengganti & eksport kehadiran"
 ],
 [
  "Availability is not published for this profile.",
  "اس پروفائل کی دستیابی شائع نہیں ہے۔",
  "التوفر غير منشور لهذا الملف.",
  "此个人资料未发布可用时间。",
  "Ketersediaan tidak diterbitkan untuk profil ini."
 ],
 [
  "Slug (optional when creating; fixed afterwards)",
  "سلگ (بناتے وقت اختیاری؛ بعد میں ثابت)",
  "Slug (اختياري عند الإنشاء؛ ثابت بعد ذلك)",
  "Slug（创建时可选；之后固定）",
  "Slug (pilihan semasa mencipta; tetap selepas itu)"
 ],
 [
  "Expenditure amount (expenditure/high-risk only)",
  "خرچ رقم (صرف expenditure/high-risk)",
  "مبلغ المصروفات (المصروفات/عالية المخاطر فقط)",
  "支出金额（仅支出/高风险）",
  "Jumlah perbelanjaan (perbelanjaan/berisiko tinggi sahaja)"
 ],
 [
  "No suspended resource awaiting a counter-notice",
  "کوئی معطل وسیلہ جوابی نوٹس کا منتظر نہیں",
  "لا يوجد مورد موقوف بانتظار إشعار مضاد",
  "没有等待反通知的已暂停资源",
  "Tiada sumber digantung menunggu notis balas"
 ],
 [
  "You can apply again with updated details below.",
  "آپ دوبارہ درخواست دے سکتے ہیں۔",
  "يمكنك التقديم مجددًا بتفاصيل محدثة أدناه.",
  "您可以在下方以更新的详情再次申请。",
  "Anda boleh memohon semula dengan butiran dikemas kini di bawah."
 ],
 [
  "Commission ledger (record-only, no money moved)",
  "کمیشن ریکارڈ",
  "سجل العمولات (سجل فقط، لم يتحرك مال)",
  "佣金账本（仅记录，未转移资金）",
  "Lejar komisen (rekod sahaja, tiada wang bergerak)"
 ],
 [
  "not payable now — payments OFF, money moved: no",
  "ابھی واجب الادا نہیں — ادائیگیاں بند، رقم نہیں گئی",
  "غير مستحق الآن — المدفوعات متوقفة (OFF)، تحرك المال: لا",
  "现在不可支付 — 付款已关闭 (OFF)，资金已转移：否",
  "tidak perlu dibayar sekarang — pembayaran MATI (OFF), wang bergerak: tidak"
 ],
 [
  "Private HR notes (never shown to the candidate)",
  "نجی HR نوٹس",
  "ملاحظات HR خاصة (لا تظهر للمرشح أبدًا)",
  "私人 HR 备注（永不向候选人显示）",
  "Nota HR peribadi (tidak pernah ditunjukkan kepada calon)"
 ],
 [
  "Reset is local midnight in your profile timezone",
  "Reset آپ کے پروفائل timezone میں مقامی آدھی رات کو ہوتا ہے",
  "إعادة التعيين منتصف الليل المحلي في منطقتك الزمنية بالملف",
  "重置时间为您个人资料时区的当地午夜",
  "Set semula ialah tengah malam tempatan dalam zon masa profil anda"
 ],
 [
  "accept the team invite first, then this transfer",
  "پہلے ٹیم دعوت، پھر منتقلی قبول کریں",
  "اقبل دعوة الفريق أولًا، ثم هذا النقل",
  "先接受团队邀请，然后接受此转让",
  "terima jemputan pasukan dahulu, kemudian pemindahan ini"
 ],
 [
  "Nothing changed, so nothing was sent for review.",
  "کوئی تبدیلی نہیں، اس لیے جائزے کو کچھ نہیں بھیجا گیا۔",
  "لم يتغير شيء، لذا لم يُرسل شيء للمراجعة.",
  "没有任何更改，因此未发送任何内容供审核。",
  "Tiada apa berubah, jadi tiada dihantar untuk semakan."
 ],
 [
  "Outside this tutor's weekly availability windows",
  "اس استاد کے ہفتہ وار دستیابی اوقات سے باہر",
  "خارج نوافذ توفر هذا المدرّس الأسبوعية",
  "在此导师的每周可用时段之外",
  "Di luar tetingkap ketersediaan mingguan tutor ini"
 ],
 [
  "Tutor marked themselves unavailable at that time",
  "استاد نے اس وقت خود کو غیر دستیاب درج کیا ہے",
  "وضع المدرّس نفسه غير متاح في ذلك الوقت",
  "导师将自己标记为该时间不可用",
  "Tutor menandakan diri tidak tersedia pada masa itu"
 ],
 [
  "Your proposal — a different checker must decide.",
  "آپ کی تجویز — دوسرا checker فیصلہ کرے گا۔",
  "اقتراحك — يجب أن يقرر مراجع مختلف.",
  "您的提议 — 必须由另一位复核人决定。",
  "Cadangan anda — penyemak berbeza mesti membuat keputusan."
 ],
 [
  "Min fee per lesson (same currency as max budget)",
  "فی سبق کم از کم فیس (وہی کرنسی جو زیادہ سے زیادہ بجٹ کی ہے)",
  "الحد الأدنى لرسوم الدرس (نفس عملة الميزانية القصوى)",
  "每节课最低费用（与最高预算相同货币）",
  "Yuran minimum setiap pelajaran (mata wang sama seperti bajet maksimum)"
 ],
 [
  "in-app notification only; nothing is emailed yet",
  "صرف اندرونی اطلاع",
  "إشعار داخل التطبيق فقط؛ لا يُرسل بريد بعد",
  "仅应用内通知；尚未发送电子邮件",
  "pemberitahuan dalam aplikasi sahaja; tiada e-mel dihantar lagi"
 ],
 [
  "The classroom opens 15 minutes before the lesson.",
  "کلاس روم سبق سے 15 منٹ پہلے کھلتا ہے۔",
  "يُفتح الفصل قبل الدرس بـ 15 دقيقة.",
  "教室在课程开始前 15 分钟开启。",
  "Bilik darjah dibuka 15 minit sebelum pelajaran."
 ],
 [
  "Your role cannot message or shortlist applicants.",
  "آپ کا کردار پیغام/shortlist نہیں کر سکتا۔",
  "لا يمكن لدورك مراسلة المتقدمين أو إدراجهم مختصرًا.",
  "您的角色无法向申请人发消息或将其列入候选名单。",
  "Peranan anda tidak boleh menghantar mesej atau menyenarai pendek pemohon."
 ],
 [
  "no online payment is taken while payments are off",
  "ادائیگی بند ہونے تک آن لائن ادائیگی نہیں لی جاتی",
  "لا تُؤخذ مدفوعات عبر الإنترنت أثناء توقف المدفوعات",
  "付款关闭期间不收取在线付款",
  "tiada pembayaran dalam talian diambil semasa pembayaran dimatikan"
 ],
 [
  "Session cancelled. Active learners were notified.",
  "سیشن منسوخ ہو گیا۔ طلبہ کو اطلاع بھیج دی گئی۔",
  "أُلغيت الجلسة. أُخطر المتعلمون النشطون.",
  "课程已取消。已通知活跃学习者。",
  "Sesi dibatalkan. Pelajar aktif dimaklumkan."
 ],
 [
  "My lead days (comma list, empty = admin defaults)",
  "میرے پیشگی دن (کوما فہرست، خالی = ایڈمن طے شدہ)",
  "أيامي المسبقة (قائمة مفصولة بفواصل، فارغ = افتراضيات المسؤول)",
  "我的提前天数（逗号分隔列表，留空 = 管理员默认值）",
  "Hari awal saya (senarai koma, kosong = lalai pentadbir)"
 ],
 [
  "Declined. The regular teacher keeps that session.",
  "انکار کر دیا۔",
  "رُفض. يحتفظ المدرّس العادي بتلك الجلسة.",
  "已拒绝。常规老师保留该课程。",
  "Ditolak. Guru biasa mengekalkan sesi itu."
 ],
 [
  "Organisation invite & transfer expiry (automatic)",
  "تنظیم کی دعوت اور ملکیت منتقلی کی میعاد (خودکار)",
  "انتهاء دعوة المنظمة ونقلها (تلقائي)",
  "组织邀请与转让到期（自动）",
  "Tamat tempoh jemputan & pemindahan organisasi (automatik)"
 ],
 [
  "Proposed tutor ID (optional, approved tutors only)",
  "تجویز کردہ استاد ID (اختیاری)",
  "معرّف المدرّس المقترح (اختياري، المدرّسون المعتمدون فقط)",
  "提议的导师 ID（可选，仅已批准导师）",
  "ID tutor dicadangkan (pilihan, tutor diluluskan sahaja)"
 ],
 [
  "Time zone (IANA, e.g. Asia/Karachi, Europe/London)",
  "ٹائم زون (مثلاً Asia/Karachi)",
  "المنطقة الزمنية (IANA، مثل Asia/Karachi, Europe/London)",
  "时区 (IANA，例如 Asia/Karachi, Europe/London)",
  "Zon masa (IANA, cth. Asia/Karachi, Europe/London)"
 ],
 [
  "Transfer offered. They can accept it on this page.",
  "منتقلی کی پیشکش ہو گئی۔",
  "عُرض النقل. يمكنهم قبوله في هذه الصفحة.",
  "转让已提供。他们可以在此页面接受。",
  "Pemindahan ditawarkan. Mereka boleh menerimanya di halaman ini."
 ],
 [
  "Applicants to your organisation's jobs. Your role:",
  "آپ کا کردار:",
  "المتقدمون لوظائف منظمتك. دورك:",
  "您组织职位的申请人。您的角色：",
  "Pemohon kerja organisasi anda. Peranan anda:"
 ],
 [
  "Flag suspicious login at this many logins per hour",
  "اتنے لاگ اِن فی گھنٹہ پر مشکوک نشان",
  "وضع علامة على تسجيل دخول مشبوه عند هذا العدد من تسجيلات الدخول في الساعة",
  "当每小时登录达到此次数时标记可疑登录",
  "Tandakan log masuk mencurigakan pada bilangan log masuk sejam ini"
 ],
 [
  "Tutor already has the maximum lessons at that time",
  "استاد کی اس وقت زیادہ سے زیادہ کلاسز پہلے سے ہیں",
  "لدى المدرّس بالفعل الحد الأقصى من الدروس في ذلك الوقت",
  "导师在该时间已有最多课程",
  "Tutor sudah mempunyai pelajaran maksimum pada masa itu"
 ],
 [
  "Payments are OFF, so “paid” is a record-only count.",
  "ادائیگیاں بند ہیں، اس لیے “paid” صرف ریکارڈ کی تعداد ہے۔",
  "المدفوعات متوقفة (OFF)، لذا «مدفوع» عدد سجل فقط.",
  "付款已关闭 (OFF)，因此“已付”仅为记录计数。",
  "Pembayaran MATI (OFF), jadi “dibayar” ialah kiraan rekod sahaja."
 ],
 [
  "Scheduler run finished (record only, nothing sent).",
  "شیڈیولر رن مکمل (صرف ریکارڈ، کچھ نہیں بھیجا گیا)۔",
  "انتهى تشغيل المجدول (سجل فقط، لم يُرسل شيء).",
  "调度程序运行完成（仅记录，未发送任何内容）。",
  "Larian penjadual selesai (rekod sahaja, tiada dihantar)."
 ],
 [
  "Nothing changed — that was already the lesson time.",
  "کچھ نہیں بدلا — یہی وقت تھا۔",
  "لم يتغير شيء — كان ذلك وقت الدرس بالفعل.",
  "没有任何更改 — 那已是课程时间。",
  "Tiada apa berubah — itu sudah masa pelajaran."
 ],
 [
  "Your export contains only your own attendance rows.",
  "آپ کی برآمد میں صرف آپ کی اپنی حاضری ہوتی ہے۔",
  "يحتوي تصديرك على صفوف حضورك فقط.",
  "您的导出仅包含您自己的考勤行。",
  "Eksport anda hanya mengandungi baris kehadiran anda sendiri."
 ],
 [
  "Your Leresta account is suspended; contact support.",
  "آپ کا اکاؤنٹ معطل ہے۔",
  "حسابك على Leresta موقوف؛ اتصل بالدعم.",
  "您的 Leresta 账户已暂停；请联系支持。",
  "Akaun Leresta anda digantung; hubungi sokongan."
 ],
 [
  "Lead-credit discount when applying to a requirement",
  "درخواست پر لیڈ کریڈٹ رعایت",
  "خصم اعتمادات العملاء المحتملين عند التقديم لمتطلب",
  "申请需求时的线索积分折扣",
  "Diskaun kredit prospek semasa memohon keperluan"
 ],
 [
  "No department section is available to this account.",
  "اس اکاؤنٹ کے لیے کوئی شعبہ دستیاب نہیں۔",
  "لا يوجد قسم إدارة متاح لهذا الحساب.",
  "此账户没有可用的部门板块。",
  "Tiada bahagian jabatan tersedia untuk akaun ini."
 ],
 [
  "No learner or guardian account matches that search.",
  "اس تلاش سے کوئی لرنر یا سرپرست اکاؤنٹ نہیں ملا۔",
  "لا يطابق أي حساب متعلم أو وصي ذلك البحث.",
  "没有学习者或监护人账户与该搜索匹配。",
  "Tiada akaun pelajar atau penjaga sepadan dengan carian itu."
 ],
 [
  "Buffer after lesson (minutes, blank = admin default)",
  "کلاس کے بعد وقفہ (منٹ)",
  "فترة الانتظار بعد الدرس (دقائق، فارغ = افتراضي المسؤول)",
  "课程后缓冲时间（分钟，留空 = 管理员默认值）",
  "Penampan selepas pelajaran (minit, kosong = lalai pentadbir)"
 ],
 [
  "Type PURGE to really purge (leave empty for dry-run)",
  "اصل صفائی کے لیے PURGE لکھیں (آزمائش کے لیے خالی چھوڑیں)",
  "اكتب PURGE للحذف النهائي فعلًا (اتركه فارغًا للتشغيل التجريبي)",
  "输入 PURGE 以真正清除（留空为试运行）",
  "Taip PURGE untuk benar-benar membersihkan (kosongkan untuk ujian kering)"
 ],
 [
  "The row becomes visible again. This is audit-logged.",
  "ریکارڈ دوبارہ نظر آئے گا۔ یہ آڈٹ میں درج ہوگا۔",
  "يصبح الصف مرئيًا مجددًا. يُسجّل هذا في التدقيق.",
  "该行将再次可见。此操作会记录在审计中。",
  "Baris menjadi kelihatan semula. Ini direkodkan dalam audit."
 ],
 [
  "Attach a file (optional, private, not virus-scanned)",
  "فائل منسلک کریں (اختیاری، نجی، وائرس اسکین نہیں)",
  "إرفاق ملف (اختياري، خاص، غير مفحوص من الفيروسات)",
  "附加文件（可选、私密、未进行病毒扫描）",
  "Lampirkan fail (pilihan, peribadi, tidak diimbas virus)"
 ],
 [
  "Listing ID (blank for banner; your own ID for tutor)",
  "لسٹنگ ID (بینر کے لیے خالی)",
  "معرّف القائمة (فارغ للافتة؛ معرّفك للمدرّس)",
  "列表 ID（横幅留空；导师填您自己的 ID）",
  "ID penyenaraian (kosong untuk sepanduk; ID anda untuk tutor)"
 ],
 [
  "Team members, roles, invites and ownership transfer.",
  "ٹیم ارکان، کردار اور ملکیت کی منتقلی۔",
  "أعضاء الفريق والأدوار والدعوات ونقل الملكية.",
  "团队成员、角色、邀请和所有权转让。",
  "Ahli pasukan, peranan, jemputan dan pemindahan pemilikan."
 ],
 [
  "This change is not allowed under the current policy.",
  "موجودہ پالیسی کے تحت یہ تبدیلی ممکن نہیں۔",
  "هذا التغيير غير مسموح به بموجب السياسة الحالية.",
  "根据当前政策不允许此更改。",
  "Perubahan ini tidak dibenarkan di bawah dasar semasa."
 ],
 [
  "Reference / entity ID (required for refund & payout)",
  "حوالہ ID (refund/payout کے لیے لازم)",
  "المرجع / معرّف الكيان (مطلوب للاسترداد والدفع)",
  "参考/实体 ID（退款和付款必填）",
  "Rujukan / ID entiti (wajib untuk bayaran balik & pembayaran keluar)"
 ],
 [
  "Seat requests are for learner and guardian accounts.",
  "نشست کی درخواست طالب علم اور سرپرست اکاؤنٹس کے لیے ہے۔",
  "طلبات المقاعد لحسابات المتعلمين والأوصياء.",
  "座位申请适用于学习者和监护人账户。",
  "Permintaan tempat duduk untuk akaun pelajar dan penjaga."
 ],
 [
  "Buffer before lesson (minutes, blank = admin default)",
  "کلاس سے پہلے وقفہ (منٹ، خالی = ایڈمن ڈیفالٹ)",
  "فترة الانتظار قبل الدرس (دقائق، فارغ = افتراضي المسؤول)",
  "课程前缓冲时间（分钟，留空 = 管理员默认值）",
  "Penampan sebelum pelajaran (minit, kosong = lalai pentadbir)"
 ],
 [
  "No rows match. Nothing is invented to fill this list.",
  "کوئی ریکارڈ نہیں ملا۔",
  "لا توجد صفوف مطابقة. لا يُخترع شيء لملء هذه القائمة.",
  "没有匹配行。不会编造内容来填充此列表。",
  "Tiada baris sepadan. Tiada apa dicipta untuk mengisi senarai ini."
 ],
 [
  "Export job cancelled; its partial result was deleted.",
  "ایکسپورٹ جاب منسوخ؛ جزوی نتیجہ حذف کر دیا گیا۔",
  "أُلغيت مهمة التصدير؛ حُذفت نتيجتها الجزئية.",
  "导出任务已取消；其部分结果已删除。",
  "Kerja eksport dibatalkan; hasil separanya dipadam."
 ],
 [
  "Vault secret reference name (never the secret itself)",
  "Vault حوالہ نام",
  "اسم مرجع سر الخزنة (ليس السر نفسه أبدًا)",
  "保险库密钥引用名称（绝不是密钥本身）",
  "Nama rujukan rahsia peti besi (bukan rahsia itu sendiri)"
 ],
 [
  "No invoices yet — none is invented to fill this page.",
  "ابھی کوئی انوائس نہیں۔",
  "لا توجد فواتير بعد — لا يُخترع أي منها لملء هذه الصفحة.",
  "尚无发票 — 不会编造发票来填充此页面。",
  "Belum ada invois — tiada dicipta untuk mengisi halaman ini."
 ],
 [
  "Academy job — never a paid lead, always free to apply.",
  "اکیڈمی کا کام — کبھی paid lead نہیں، درخواست ہمیشہ مفت۔",
  "وظيفة أكاديمية — ليست عميلًا محتملًا مدفوعًا أبدًا، التقديم مجاني دائمًا.",
  "学院职位 — 绝不是付费线索，申请始终免费。",
  "Kerja akademi — tidak pernah prospek berbayar, sentiasa percuma untuk memohon."
 ],
 [
  "Record — unavailable (no recording storage configured)",
  "ریکارڈ — دستیاب نہیں",
  "تسجيل — غير متاح (لم يُهيأ تخزين التسجيلات)",
  "录制 — 不可用（未配置录制存储）",
  "Rakam — tidak tersedia (stor rakaman tidak dikonfigurasikan)"
 ],
 [
  "Message, shortlist and accept applicants by team role.",
  "کردار کے مطابق پیغام، shortlist اور قبول۔",
  "مراسلة المتقدمين وإدراجهم مختصرًا وقبولهم حسب دور الفريق.",
  "按团队角色向申请人发消息、列入候选名单并接受。",
  "Hantar mesej, senarai pendek dan terima pemohon mengikut peranan pasukan."
 ],
 [
  "missing reference/idempotency/balance-after (new rows)",
  "reference/idempotency غائب (نئی rows)",
  "مرجع/idempotency/رصيد بعد مفقود (صفوف جديدة)",
  "缺少参考/idempotency/事后余额（新行）",
  "rujukan/idempotency/baki-selepas hilang (baris baharu)"
 ],
 [
  "Safety pause (immediate, overrides the settings above)",
  "حفاظتی توقف (فوری، اوپر کی ترتیبات پر غالب)",
  "إيقاف أمان (فوري، يتجاوز الإعدادات أعلاه)",
  "安全暂停（立即，覆盖上述设置）",
  "Jeda keselamatan (segera, mengatasi tetapan di atas)"
 ],
 [
  "Language code (e.g. en, ur, zh-Hans; fixed afterwards)",
  "زبان کوڈ",
  "رمز اللغة (مثل en, ur, zh-Hans؛ ثابت بعد ذلك)",
  "语言代码（例如 en, ur, zh-Hans；之后固定）",
  "Kod bahasa (cth. en, ur, zh-Hans; tetap selepas itu)"
 ],
 [
  "Premium badge on tutor profile (never changes ranking)",
  "ٹیوٹر پروفائل پر پریمیم بیج (درجہ بندی نہیں بدلتا)",
  "شارة Premium على ملف المدرّس (لا تغير الترتيب أبدًا)",
  "导师资料上的 Premium 徽章（永不改变排名）",
  "Lencana Premium pada profil tutor (tidak pernah mengubah kedudukan)"
 ],
 [
  "Employer listings are open in selected countries only.",
  "آجر کی فہرستیں صرف منتخب ممالک میں کھلی ہیں۔",
  "قوائم أصحاب العمل مفتوحة في دول مختارة فقط.",
  "雇主列表仅在选定国家/地区开放。",
  "Senarai majikan terbuka di negara terpilih sahaja."
 ],
 [
  "Your plans, benefits, validity and enrollment requests.",
  "آپ کے پلان، فوائد اور میعاد۔",
  "خططك ومزاياك وصلاحيتك وطلبات تسجيلك.",
  "您的计划、权益、有效期和报名申请。",
  "Pelan, faedah, kesahihan dan permintaan pendaftaran anda."
 ],
 [
  "Camera/microphone permission was denied in the browser.",
  "کیمرہ/مائیک کی اجازت نہیں ملی۔",
  "رُفض إذن الكاميرا/الميكروفون في المتصفح.",
  "浏览器中拒绝了摄像头/麦克风权限。",
  "Kebenaran kamera/mikrofon ditolak dalam pelayar."
 ],
 [
  "The tutor already has the maximum lessons at that time.",
  "استاد کی اس وقت زیادہ سے زیادہ کلاسز پہلے سے ہیں۔",
  "لدى المدرّس بالفعل الحد الأقصى من الدروس في ذلك الوقت.",
  "导师在该时间已有最多课程。",
  "Tutor sudah mempunyai pelajaran maksimum pada masa itu."
 ],
 [
  "Only the current owner can start an ownership transfer.",
  "صرف موجودہ مالک منتقلی شروع کر سکتا ہے۔",
  "يمكن للمالك الحالي فقط بدء نقل الملكية.",
  "只有当前所有者可以发起所有权转让。",
  "Hanya pemilik semasa boleh memulakan pemindahan pemilikan."
 ],
 [
  "Remove this team member? Their access ends immediately.",
  "اس رکن کو ہٹائیں؟",
  "إزالة عضو الفريق هذا؟ ينتهي وصوله فورًا.",
  "移除此团队成员？其访问权限将立即结束。",
  "Alih keluar ahli pasukan ini? Akses mereka tamat serta-merta."
 ],
 [
  "CEO can view; changing versions needs an admin account.",
  "CEO دیکھ سکتا ہے؛ تبدیلی کے لیے ایڈمن چاہیے۔",
  "يمكن للرئيس التنفيذي العرض؛ تغيير الإصدارات يحتاج حساب مسؤول.",
  "CEO 可以查看；更改版本需要管理员账户。",
  "CEO boleh melihat; mengubah versi memerlukan akaun pentadbir."
 ],
 [
  "Multiple substitutes & institute-wide attendance export",
  "کئی متبادل استاد اور ادارے بھر کی حاضری برآمد",
  "بدلاء متعددون وتصدير حضور على مستوى المعهد",
  "多位代课老师与全机构考勤导出",
  "Berbilang pengganti & eksport kehadiran seluruh institut"
 ],
 [
  "Synonyms (one per line; ur:… for Urdu, ar:… for Arabic)",
  "مترادف (ہر سطر میں ایک)",
  "مرادفات (واحد في كل سطر؛ ur:… للأردية، ar:… للعربية)",
  "同义词（每行一个；ur:… 表示乌尔都语，ar:… 表示阿拉伯语）",
  "Sinonim (satu setiap baris; ur:… untuk Urdu, ar:… untuk Arab)"
 ],
 [
  "Subjects (pick 1–10; Quran is a subject like any other)",
  "مضامین (1–10 چنیں؛ قرآن بھی عام مضمون ہے)",
  "المواد (اختر 1–10؛ القرآن مادة كأي مادة أخرى)",
  "科目（选择 1–10；古兰经与任何其他科目一样）",
  "Subjek (pilih 1–10; Quran ialah subjek seperti yang lain)"
 ],
 [
  "No group class yet — create one under Institute classes",
  "ابھی کوئی گروپ کلاس نہیں — ادارے کی کلاسوں میں بنائیں",
  "لا يوجد فصل جماعي بعد — أنشئ واحدًا ضمن فصول المعهد",
  "尚无团体课程 — 在机构课程下创建一个",
  "Belum ada kelas berkumpulan — cipta satu di bawah kelas Institut"
 ],
 [
  "Student Premium & teacher tiers (Leresta platform plans)",
  "اسٹوڈنٹ پریمیم اور ٹیچر درجے",
  "Premium للطلاب ودرجات المدرّسين (خطط منصة Leresta)",
  "学生 Premium 与导师等级（Leresta 平台计划）",
  "Premium Pelajar & peringkat tutor (pelan platform Leresta)"
 ],
 [
  "That time is too close to another lesson (tutor buffer).",
  "یہ وقت دوسری کلاس کے بہت قریب ہے (استاد کا وقفہ)۔",
  "ذلك الوقت قريب جدًا من درس آخر (فترة انتظار المدرّس).",
  "该时间与另一课程太接近（导师缓冲时间）。",
  "Masa itu terlalu dekat dengan pelajaran lain (penampan tutor)."
 ],
 [
  "Write a dismissal reason of at least 5 characters first.",
  "پہلے کم از کم 5 حروف کی وجہ لکھیں۔",
  "اكتب سبب إلغاء/رفض من 5 أحرف على الأقل أولًا.",
  "请先填写至少 5 个字符的驳回原因。",
  "Tulis sebab penolakan sekurang-kurangnya 5 aksara dahulu."
 ],
 [
  "I am the guardian and I consent to my child's enrollment",
  "میں سرپرست ہوں اور بچے کے داخلے کی اجازت دیتا ہوں",
  "أنا الوصي وأوافق على تسجيل طفلي",
  "我是监护人，同意我的孩子报名",
  "Saya penjaga dan saya bersetuju dengan pendaftaran anak saya"
 ],
 [
  "Will cancel at period end. Benefits continue until then.",
  "مدت کے آخر پر منسوخ ہوگی۔ فوائد تب تک جاری رہیں گے۔",
  "سيُلغى في نهاية الفترة. تستمر المزايا حتى ذلك الحين.",
  "将在期末取消。权益持续到那时。",
  "Akan batal pada akhir tempoh. Faedah berterusan sehingga itu."
 ],
 [
  "This booking cannot be rescheduled in its current state.",
  "یہ بکنگ موجودہ حالت میں تبدیل نہیں ہو سکتی۔",
  "لا يمكن إعادة جدولة هذا الحجز في حالته الحالية.",
  "此预订在当前状态下无法重新安排。",
  "Tempahan ini tidak boleh dijadualkan semula dalam keadaan semasa."
 ],
 [
  "Employer listings are not available in your country yet.",
  "آجر کی فہرستیں ابھی آپ کے ملک میں دستیاب نہیں ہیں۔",
  "قوائم أصحاب العمل غير متاحة في دولتك بعد.",
  "雇主列表尚未在您的国家/地区提供。",
  "Senarai majikan belum tersedia di negara anda."
 ],
 [
  "Done — only that lesson changed; the series is unchanged.",
  "ہو گیا — صرف وہی کلاس بدلی؛ سیریز برقرار ہے۔",
  "تم — تغير ذلك الدرس فقط؛ السلسلة دون تغيير.",
  "完成 — 仅该课程已更改；系列未更改。",
  "Selesai — hanya pelajaran itu berubah; siri tidak berubah."
 ],
 [
  "Grant, pause, revoke and sweep record-only subscriptions.",
  "گرانٹ، وقفہ، واپسی اور سویپ۔",
  "منح وإيقاف وإلغاء ومسح اشتراكات السجل فقط.",
  "授予、暂停、撤销和清理仅记录订阅。",
  "Berikan, jeda, batalkan dan sapu langganan rekod sahaja."
 ],
 [
  "Academy channel — retired (single marketplace commission)",
  "اکیڈمی چینل — ختم (صرف ایک مارکیٹ پلیس کمیشن)",
  "قناة الأكاديمية — متقاعدة (عمولة سوق واحدة)",
  "学院渠道 — 已停用（单一市场佣金）",
  "Saluran akademi — ditamatkan (komisen pasaran tunggal)"
 ],
 [
  "No weekly windows set — availability is NOT enforced yet.",
  "کوئی ہفتہ وار اوقات درج نہیں — دستیابی ابھی نافذ نہیں۔",
  "لم تُعيَّن نوافذ أسبوعية — التوفر غير مُنفَّذ بعد.",
  "未设置每周时段 — 尚未强制执行可用性。",
  "Tiada tetingkap mingguan ditetapkan — ketersediaan BELUM dikuatkuasakan."
 ],
 [
  "Your proposal — a different finance person must check it.",
  "آپ کی تجویز ہے — کوئی دوسرا مالی فرد اسے جانچے گا۔",
  "اقتراحك — يجب أن يتحقق منه شخص مالي مختلف.",
  "您的提议 — 必须由另一位财务人员核查。",
  "Cadangan anda — orang kewangan berbeza mesti menyemaknya."
 ],
 [
  "The internal reason is too long (500 characters maximum).",
  "اندرونی وجہ بہت لمبی ہے۔",
  "السبب الداخلي طويل جدًا (500 حرف كحد أقصى).",
  "内部原因太长（最多 500 个字符）。",
  "Sebab dalaman terlalu panjang (maksimum 500 aksara)."
 ],
 [
  "Payments, home tuition and the verification fee stay OFF.",
  "ادائیگی، home tuition اور verification fee بند رہیں گے۔",
  "تبقى المدفوعات والدروس المنزلية ورسوم التحقق متوقفة (OFF).",
  "付款、家庭辅导和验证费保持关闭 (OFF)。",
  "Pembayaran, tuisyen rumah dan yuran pengesahan kekal MATI (OFF)."
 ],
 [
  "I am this child's guardian and I consent to this request.",
  "میں اس بچے کا سرپرست ہوں اور اس درخواست کی اجازت دیتا ہوں۔",
  "أنا وصي هذا الطفل وأوافق على هذا الطلب.",
  "我是这个孩子的监护人，同意此申请。",
  "Saya penjaga kanak-kanak ini dan saya bersetuju dengan permintaan ini."
 ],
 [
  "Enter at least 3 characters of the learner name or email.",
  "لرنر کے نام یا ای میل کے کم از کم 3 حروف لکھیں۔",
  "أدخل 3 أحرف على الأقل من اسم المتعلم أو بريده.",
  "请输入学习者姓名或电子邮件的至少 3 个字符。",
  "Masukkan sekurang-kurangnya 3 aksara nama atau e-mel pelajar."
 ],
 [
  "Search is not configured yet, so no tutors can be listed.",
  "تلاش ابھی ترتیب نہیں دی گئی، اس لیے اساتذہ درج نہیں ہو سکتے۔",
  "البحث غير مهيأ بعد، لذا لا يمكن إدراج مدرّسين.",
  "搜索尚未配置，因此无法列出导师。",
  "Carian belum dikonfigurasikan, jadi tiada tutor boleh disenaraikan."
 ],
 [
  "Enter your authenticator code to continue to admin pages.",
  "ایڈمن صفحوں کے لیے authenticator کوڈ درج کریں۔",
  "أدخل رمز المصادقة للمتابعة إلى صفحات المسؤول.",
  "输入您的身份验证器代码以继续进入管理员页面。",
  "Masukkan kod pengesah anda untuk meneruskan ke halaman pentadbir."
 ],
 [
  "Admin scheduling defaults (tutors without their own rules)",
  "ایڈمن ڈیفالٹ اصول",
  "افتراضيات جدولة المسؤول (المدرّسون بدون قواعدهم الخاصة)",
  "管理员排课默认值（没有自有规则的导师）",
  "Lalai penjadualan pentadbir (tutor tanpa peraturan sendiri)"
 ],
 [
  "Save tutor searches; alerts are a Student Premium benefit.",
  "تلاش محفوظ کریں؛ الرٹس پریمیم کا فائدہ ہیں۔",
  "حفظ بحث المدرّسين؛ التنبيهات ميزة Premium للطلاب.",
  "保存导师搜索；提醒是学生 Premium 权益。",
  "Simpan carian tutor; amaran ialah faedah Premium Pelajar."
 ],
 [
  "That tutor already has a pending assignment for this item.",
  "اس استاد کو پہلے سے pending assignment ہے۔",
  "لدى ذلك المدرّس بالفعل تعيين معلّق لهذا العنصر.",
  "该导师对此项目已有待处理指派。",
  "Tutor itu sudah mempunyai tugasan belum selesai untuk item ini."
 ],
 [
  "Message sent to the applicant. Replies appear in Messages.",
  "پیغام بھیج دیا گیا۔",
  "أُرسلت رسالة إلى المتقدم. تظهر الردود في الرسائل.",
  "消息已发送给申请人。回复显示在消息中。",
  "Mesej dihantar kepada pemohon. Balasan muncul dalam Mesej."
 ],
 [
  "Your free and purchased credits, expiry dates and history.",
  "آپ کے کریڈٹ، ختم ہونے کی تاریخیں اور ہسٹری۔",
  "اعتماداتك المجانية والمشتراة وتواريخ انتهائها وسجلها.",
  "您的免费和购买积分、到期日期和历史记录。",
  "Kredit percuma dan dibeli anda, tarikh tamat tempoh dan sejarah."
 ],
 [
  "Unlinked. Existing enrollments in the class are unchanged.",
  "الگ ہو گیا۔ کلاس کے موجودہ داخلے ویسے ہی رہیں گے۔",
  "أُلغي الربط. تسجيلات الفصل الحالية دون تغيير.",
  "已取消关联。课程中的现有报名未更改。",
  "Dinahpaut. Pendaftaran sedia ada dalam kelas tidak berubah."
 ],
 [
  "Not payable now — payments are OFF and no money has moved.",
  "ابھی واجب الادا نہیں — ادائیگیاں بند ہیں، کوئی رقم نہیں گئی۔",
  "غير مستحق الآن — المدفوعات متوقفة (OFF) ولم يتحرك أي مال.",
  "现在不可支付 — 付款已关闭 (OFF)，且未转移任何资金。",
  "Tidak perlu dibayar sekarang — pembayaran MATI (OFF) dan tiada wang bergerak."
 ],
 [
  "Export allowed for this list (max 5000 rows, audit-logged).",
  "اس فہرست کا ایکسپورٹ ممکن ہے (زیادہ سے زیادہ 5000، آڈٹ درج)۔",
  "يُسمح بالتصدير لهذه القائمة (5000 صف كحد أقصى، مسجل في التدقيق).",
  "允许导出此列表（最多 5000 行，记录在审计中）。",
  "Eksport dibenarkan untuk senarai ini (maksimum 5000 baris, direkodkan audit)."
 ],
 [
  "No recurring series yet. Create one from the Schedule page.",
  "ابھی کوئی سیریز نہیں۔ شیڈول صفحے سے بنائیں۔",
  "لا توجد سلسلة متكررة بعد. أنشئ واحدة من صفحة الجدول.",
  "尚无重复系列。从日程页面创建一个。",
  "Belum ada siri berulang. Cipta satu dari halaman Jadual."
 ],
 [
  "Substitute removed. Their history for this session is kept.",
  "متبادل ہٹا دیا گیا۔",
  "أُزيل البديل. يُحتفظ بسجله لهذه الجلسة.",
  "代课老师已移除。其在此课程的历史记录予以保留。",
  "Pengganti dialih keluar. Sejarah mereka untuk sesi ini disimpan."
 ],
 [
  "Note: this class subject is not one of the course subjects.",
  "نوٹ: اس کلاس کا مضمون کورس کے مضامین میں شامل نہیں۔",
  "ملاحظة: مادة هذا الفصل ليست إحدى مواد المقرر.",
  "注意：此课程科目不是该课程的科目之一。",
  "Nota: subjek kelas ini bukan salah satu subjek kursus."
 ],
 [
  "Documents stay private — only you and reviewers. Retention:",
  "دستاویزات نجی رہتی ہیں — صرف آپ اور جائزہ لینے والے۔ رکھنے کی مدت:",
  "تبقى المستندات خاصة — أنت والمراجعون فقط. الاحتفاظ:",
  "文件保持私密 — 仅您和审核人员可见。保留期限：",
  "Dokumen kekal peribadi — hanya anda dan penyemak. Pengekalan:"
 ],
 [
  "Payments/home/fee OFF proof, SMTP, scanner, staging status.",
  "بند گیٹس، SMTP، اسکینر، اسٹیجنگ حالت۔",
  "إثبات توقف المدفوعات/المنزل/الرسوم، SMTP، الماسح، حالة التدريج.",
  "付款/家庭辅导/费用关闭证明、SMTP、扫描器、预发布状态。",
  "Bukti pembayaran/rumah/yuran MATI, SMTP, pengimbas, status peringkat."
 ],
 [
  "Daily cap — lessons per day (blank = no cap / admin default)",
  "روزانہ حد (خالی = کوئی حد نہیں)",
  "الحد اليومي — دروس في اليوم (فارغ = لا حد / افتراضي المسؤول)",
  "每日上限 — 每天课程数（留空 = 无上限/管理员默认值）",
  "Had harian — pelajaran sehari (kosong = tiada had / lalai pentadbir)"
 ],
 [
  "Accepted — the lesson is scheduled and the learner notified.",
  "قبول — کلاس شیڈول ہو گئی۔",
  "قُبل — جُدول الدرس وأُخطر المتعلم.",
  "已接受 — 课程已安排，学习者已收到通知。",
  "Diterima — pelajaran dijadualkan dan pelajar dimaklumkan."
 ],
 [
  "Assign eligible tutors to requirements and booking requests.",
  "اہل استاد assign کریں۔",
  "تعيين مدرّسين مؤهلين للمتطلبات وطلبات الحجز.",
  "为需求和预订申请指派合格导师。",
  "Tugaskan tutor layak kepada keperluan dan permintaan tempahan."
 ],
 [
  "Submitted. An admin will review it before tutors can see it.",
  "جمع ہو گئی۔ اساتذہ کے دیکھنے سے پہلے ایڈمن جائزہ لے گا۔",
  "أُرسل. سيراجعه مسؤول قبل أن يراه المدرّسون.",
  "已提交。管理员将在导师看到之前审核。",
  "Dihantar. Pentadbir akan menyemaknya sebelum tutor dapat melihatnya."
 ],
 [
  "Substitute requested. They accept or decline for themselves.",
  "متبادل کی درخواست بھیج دی گئی۔",
  "طُلب بديل. يقبلون أو يرفضون بأنفسهم.",
  "已请求代课老师。他们自行接受或拒绝。",
  "Pengganti diminta. Mereka menerima atau menolak sendiri."
 ],
 [
  "I am this child's guardian and I consent to this enrollment.",
  "میں اس بچے کا سرپرست ہوں اور اس داخلے کی اجازت دیتا ہوں۔",
  "أنا وصي هذا الطفل وأوافق على هذا التسجيل.",
  "我是这个孩子的监护人，同意此报名。",
  "Saya penjaga kanak-kanak ini dan saya bersetuju dengan pendaftaran ini."
 ],
 [
  "Request a replacement teacher; admins approve from the queue.",
  "متبادل استاد مانگیں؛ ایڈمن قطار سے منظور کرتا ہے۔",
  "طلب مدرّس بديل؛ يوافق المسؤولون من قائمة الانتظار.",
  "申请替代老师；管理员从队列中批准。",
  "Minta guru gantian; pentadbir meluluskan dari giliran."
 ],
 [
  "Accepted. You teach that session and can mark its attendance.",
  "قبول کر لیا۔",
  "قُبل. تدرّس تلك الجلسة ويمكنك وضع علامة حضورها.",
  "已接受。您教授该课程并可标记其考勤。",
  "Diterima. Anda mengajar sesi itu dan boleh menandakan kehadirannya."
 ],
 [
  "Draft — only you can see it. Submit it for review to publish.",
  "مسودہ — صرف آپ دیکھ سکتے ہیں۔ شائع کرنے کے لیے جائزے کو بھیجیں۔",
  "مسودة — أنت فقط تراها. أرسلها للمراجعة للنشر.",
  "草稿 — 只有您能看到。提交审核以发布。",
  "Draf — hanya anda boleh melihatnya. Hantar untuk semakan untuk menerbitkan."
 ],
 [
  "Employer listings are temporarily paused for a safety review.",
  "آجر کی فہرستیں حفاظتی جائزے کے لیے عارضی طور پر رکی ہوئی ہیں۔",
  "قوائم أصحاب العمل موقوفة مؤقتًا لمراجعة أمان.",
  "雇主列表因安全审核暂时暂停。",
  "Senarai majikan dijeda sementara untuk semakan keselamatan."
 ],
 [
  "Assigned tutor user ID (approved tutor on your team; optional)",
  "مقرر استاد کی user ID (اختیاری)",
  "معرّف مستخدم المدرّس المعيّن (مدرّس معتمد في فريقك؛ اختياري)",
  "指派导师的用户 ID（您团队中已批准的导师；可选）",
  "ID pengguna tutor ditugaskan (tutor diluluskan dalam pasukan anda; pilihan)"
 ],
 [
  "Files are not virus-scanned yet (scanner hook not configured).",
  "فائلیں ابھی وائرس اسکین نہیں ہوتیں۔",
  "لا تُفحص الملفات من الفيروسات بعد (خطاف الماسح غير مهيأ).",
  "文件尚未进行病毒扫描（扫描器钩子未配置）。",
  "Fail belum diimbas virus (cangkuk pengimbas tidak dikonfigurasikan)."
 ],
 [
  "Student Premium: up to 10 saved searches with new-tutor alerts.",
  "اسٹوڈنٹ پریمیم: 10 تک محفوظ تلاشیں الرٹس کے ساتھ۔",
  "Premium للطلاب: حتى 10 عمليات بحث محفوظة مع تنبيهات مدرّسين جدد.",
  "学生 Premium：最多 10 个保存的搜索，带新导师提醒。",
  "Premium Pelajar: sehingga 10 carian disimpan dengan amaran tutor baharu."
 ],
 [
  "The join window (until 30 minutes after the lesson) has closed.",
  "شامل ہونے کا وقت ختم ہو گیا ہے۔",
  "أُغلقت نافذة الانضمام (حتى 30 دقيقة بعد الدرس).",
  "加入窗口（课程后 30 分钟内）已关闭。",
  "Tetingkap sertai (sehingga 30 minit selepas pelajaran) telah ditutup."
 ],
 [
  "Consent withdrawn — no longer publicly listed via an institute.",
  "اجازت واپس لے لی گئی — اب ادارے کے ذریعے عوامی فہرست میں شامل نہیں۔",
  "سُحبت الموافقة — لم يعد مدرجًا علنًا عبر معهد.",
  "同意已撤回 — 不再通过机构公开列出。",
  "Persetujuan ditarik balik — tidak lagi disenaraikan secara awam melalui institut."
 ],
 [
  "CEO view is aggregate-only: KPIs below, no row lists or export.",
  "CEO منظر صرف مجموعی ہے۔",
  "عرض الرئيس التنفيذي إجمالي فقط: مؤشرات أدناه، لا قوائم صفوف أو تصدير.",
  "CEO 视图仅为汇总：下方为 KPI，无行列表或导出。",
  "Paparan CEO agregat sahaja: KPI di bawah, tiada senarai baris atau eksport."
 ],
 [
  "TRUNCATED at the 5000-row cap; narrow the filters for the rest.",
  "5000 کی حد پر کٹ گیا؛ فلٹر تنگ کریں۔",
  "مقتطع عند حد 5000 صف؛ ضيّق عوامل التصفية للباقي.",
  "在 5000 行上限处截断；请缩小筛选条件以查看其余内容。",
  "DIPOTONG pada had 5000 baris; kecilkan penapis untuk selebihnya."
 ],
 [
  "Learner ID (your learner only — server checks the relationship)",
  "طالب علم ID",
  "معرّف المتعلم (متعلمك فقط — يتحقق الخادم من العلاقة)",
  "学习者 ID（仅您的学习者 — 服务器核查关系）",
  "ID pelajar (pelajar anda sahaja — pelayan menyemak hubungan)"
 ],
 [
  "waiting for the tutor to accept; the learner has been notified.",
  "استاد کے قبول کرنے کا انتظار ہے؛ طالب علم کو اطلاع دے دی گئی ہے۔",
  "بانتظار قبول المدرّس؛ أُخطر المتعلم.",
  "等待导师接受；学习者已收到通知。",
  "menunggu tutor menerima; pelajar telah dimaklumkan."
 ],
 [
  "Record only. Reminder emails stay queued while SMTP is blocked.",
  "صرف ریکارڈ۔ SMTP رکا ہونے تک یاد دہانی ای میل قطار میں رہتی ہے۔",
  "سجل فقط. تبقى رسائل التذكير في الانتظار أثناء حظر SMTP.",
  "仅记录。SMTP 受阻期间提醒邮件保持排队。",
  "Rekod sahaja. E-mel peringatan kekal dalam giliran semasa SMTP disekat."
 ],
 [
  "Entitlement re-checked; download opened (link valid 5 minutes).",
  "اہلیت دوبارہ جانچی گئی؛ ڈاؤن لوڈ کھل گیا (لنک 5 منٹ)۔",
  "أُعيد التحقق من الاستحقاق؛ فُتح التنزيل (الرابط صالح 5 دقائق).",
  "资格已重新核查；下载已开启（链接有效 5 分钟）。",
  "Kelayakan disemak semula; muat turun dibuka (pautan sah 5 minit)."
 ],
 [
  "Your own workload only, limited to your department permissions.",
  "صرف آپ کا بوجھ، آپ کی شعبہ اجازتوں تک۔",
  "عبء عملك فقط، مقتصر على أذونات إدارتك.",
  "仅您自己的工作量，限于您的部门权限。",
  "Beban kerja anda sendiri sahaja, terhad kepada kebenaran jabatan anda."
 ],
 [
  "Preview only — this institute is not publicly listed right now.",
  "صرف پیش نظارہ — یہ ادارہ اس وقت عوامی طور پر درج نہیں ہے۔",
  "معاينة فقط — هذا المعهد غير مدرج علنًا الآن.",
  "仅预览 — 此机构目前未公开列出。",
  "Pratonton sahaja — institut ini tidak disenaraikan secara awam sekarang."
 ],
 [
  "Correct attendance with a reason; every change stays in history.",
  "وجہ کے ساتھ حاضری درست کریں؛ ہر تبدیلی تاریخ میں رہتی ہے۔",
  "صحّح الحضور بسبب؛ يبقى كل تغيير في السجل.",
  "填写原因更正考勤；每次更改都保留在历史记录中。",
  "Betulkan kehadiran dengan sebab; setiap perubahan kekal dalam sejarah."
 ],
 [
  "Draft saved. Only you can see it until you submit it for review.",
  "مسودہ محفوظ ہو گیا۔ جائزے کو بھیجنے تک صرف آپ دیکھ سکتے ہیں۔",
  "حُفظت المسودة. أنت فقط تراها حتى ترسلها للمراجعة.",
  "草稿已保存。在您提交审核之前只有您能看到。",
  "Draf disimpan. Hanya anda boleh melihatnya sehingga anda menghantarnya untuk semakan."
 ],
 [
  "Countries (ISO codes, comma or space separated, e.g. PK, GB, US)",
  "ممالک (ISO کوڈ، مثلاً PK, GB, US)",
  "الدول (رموز ISO، مفصولة بفواصل أو مسافات، مثل PK, GB, US)",
  "国家/地区（ISO 代码，以逗号或空格分隔，例如 PK, GB, US）",
  "Negara (kod ISO, dipisahkan koma atau ruang, cth. PK, GB, US)"
 ],
 [
  "Your tutor profile must be approved before you can send an offer.",
  "offer بھیجنے سے پہلے آپ کا استاد پروفائل منظور ہونا ضروری ہے۔",
  "يجب اعتماد ملف مدرّسك قبل إرسال عرض.",
  "发送报价前，您的导师资料必须获得批准。",
  "Profil tutor anda mesti diluluskan sebelum anda boleh menghantar tawaran."
 ],
 [
  "Guardian observe is switched off for this lesson by the guardian.",
  "سرپرست کی نگرانی بند ہے۔",
  "مراقبة الوصي متوقفة لهذا الدرس من قبل الوصي.",
  "监护人已关闭此课程的监护人旁听。",
  "Pemerhatian penjaga dimatikan untuk pelajaran ini oleh penjaga."
 ],
 [
  "Tutor already has a lesson at that time (double-booking blocked).",
  "استاد کی اس وقت پہلے سے کلاس ہے۔",
  "لدى المدرّس درس بالفعل في ذلك الوقت (حُظر الحجز المزدوج).",
  "导师在该时间已有课程（已阻止重复预订）。",
  "Tutor sudah mempunyai pelajaran pada masa itu (tempahan berganda disekat)."
 ],
 [
  "Only the current owner can start or cancel an ownership transfer.",
  "صرف موجودہ مالک منتقلی شروع یا منسوخ کر سکتا ہے۔",
  "يمكن للمالك الحالي فقط بدء نقل الملكية أو إلغاؤه.",
  "只有当前所有者可以发起或取消所有权转让。",
  "Hanya pemilik semasa boleh memulakan atau membatalkan pemindahan pemilikan."
 ],
 [
  "Internal reason (optional, team only — not sent to the applicant)",
  "اندرونی وجہ (اختیاری، صرف ٹیم کے لیے — درخواست گزار کو نہیں بھیجی جاتی)",
  "السبب الداخلي (اختياري، للفريق فقط — لا يُرسل إلى المتقدم)",
  "内部原因（可选，仅团队可见 — 不发送给申请人）",
  "Sebab dalaman (pilihan, pasukan sahaja — tidak dihantar kepada pemohon)"
 ],
 [
  "In use — cannot delete, deactivation hides it from new selection.",
  "استعمال میں ہے — حذف نہیں ہو سکتا۔",
  "قيد الاستخدام — لا يمكن الحذف، الإلغاء يخفيه من الاختيار الجديد.",
  "使用中 — 无法删除，停用会使其不在新选择中显示。",
  "Sedang digunakan — tidak boleh dipadam, penyahaktifan menyembunyikannya daripada pilihan baharu."
 ],
 [
  "Log in as the resource seller to file a counter-notice or appeal.",
  "جوابی نوٹس یا اپیل کے لیے فروخت کنندہ کے طور پر لاگ اِن کریں۔",
  "سجّل الدخول كبائع المورد لتقديم إشعار مضاد أو استئناف.",
  "以资源卖家身份登录以提交反通知或上诉。",
  "Log masuk sebagai penjual sumber untuk memfailkan notis balas atau rayuan."
 ],
 [
  "Define your institute's own packages, prices and classes per week.",
  "اپنے ادارے کے پیکیجز خود مقرر کریں۔",
  "حدّد حزم معهدك وأسعاره ودروسه أسبوعيًا.",
  "定义您机构自己的套餐、价格和每周课程。",
  "Tentukan pakej, harga dan kelas seminggu institut anda sendiri."
 ],
 [
  "Complete every item above first — the server checks the same list.",
  "پہلے اوپر کی ہر چیز مکمل کریں — سرور بھی یہی فہرست جانچتا ہے۔",
  "أكمل كل عنصر أعلاه أولًا — يتحقق الخادم من القائمة نفسها.",
  "先完成上方每一项 — 服务器核查同一列表。",
  "Lengkapkan setiap item di atas dahulu — pelayan menyemak senarai yang sama."
 ],
 [
  "Active organisation (everything below shows only this organisation)",
  "فعال ادارہ (نیچے سب کچھ صرف اسی ادارے کا ہے)",
  "المنظمة النشطة (كل ما أدناه يعرض هذه المنظمة فقط)",
  "活跃组织（下方所有内容仅显示此组织）",
  "Organisasi aktif (semua di bawah hanya menunjukkan organisasi ini)"
 ],
 [
  "Pause, resume, extend or cancel a weekly series; full history kept.",
  "ہفتہ وار سیریز روکیں، دوبارہ شروع، بڑھائیں یا منسوخ کریں۔",
  "إيقاف سلسلة أسبوعية أو استئنافها أو تمديدها أو إلغاؤها؛ يُحتفظ بالسجل الكامل.",
  "暂停、恢复、延长或取消每周系列；保留完整历史记录。",
  "Jeda, sambung semula, lanjutkan atau batalkan siri mingguan; sejarah penuh disimpan."
 ],
 [
  "Analytics off. Nothing more will be sent from this account/browser.",
  "Analytics بند ہے۔ اب کچھ نہیں بھیجا جائے گا۔",
  "التحليلات متوقفة. لن يُرسل شيء آخر من هذا الحساب/المتصفح.",
  "分析已关闭。不会再从此账户/浏览器发送任何内容。",
  "Analitik dimatikan. Tiada apa lagi akan dihantar daripada akaun/pelayar ini."
 ],
 [
  "Not qualifying yet — the reward follows the qualifying event above.",
  "ابھی اہل نہیں — انعام اوپر والے واقعے کے بعد ملے گا۔",
  "غير مؤهل بعد — المكافأة تتبع الحدث المؤهِّل أعلاه.",
  "尚未符合资格——奖励将在上述符合资格的事件之后发放。",
  "Belum layak — ganjaran menyusul selepas peristiwa kelayakan di atas."
 ],
 [
  "Approved. Execution is a separate record-only step; no money moved.",
  "منظور ہو گئی۔ Execution الگ ریکارڈ قدم ہے؛ کوئی رقم نہیں چلی۔",
  "تمت الموافقة. التنفيذ خطوة منفصلة للتسجيل فقط؛ لم تتحرك أي أموال.",
  "已批准。执行是单独的仅记录步骤；没有资金转移。",
  "Diluluskan. Pelaksanaan ialah langkah berasingan untuk rekod sahaja; tiada wang bergerak."
 ],
 [
  "No classes yet — create one above, then generate its sessions here.",
  "ابھی کوئی کلاس نہیں — اوپر کلاس بنائیں۔",
  "لا توجد فصول بعد — أنشئ فصلًا أعلاه، ثم أنشئ جلساته هنا.",
  "尚无课程——在上方创建一个，然后在此生成其课次。",
  "Belum ada kelas — cipta satu di atas, kemudian jana sesinya di sini."
 ],
 [
  "Substitute removed. The regular teacher teaches that session again.",
  "متبادل ہٹا دیا گیا۔",
  "تمت إزالة البديل. يدرّس المعلم الأساسي تلك الجلسة مجددًا.",
  "已移除代课老师。常规老师再次教授该课次。",
  "Pengganti dialih keluar. Guru tetap mengajar sesi itu semula."
 ],
 [
  "Nothing matches. Clear the search, or create the first entry above.",
  "کچھ نہیں ملا۔ تلاش صاف کریں یا اوپر نیا شامل کریں۔",
  "لا شيء يطابق. امسح البحث، أو أنشئ أول إدخال أعلاه.",
  "没有匹配项。清除搜索，或在上方创建第一个条目。",
  "Tiada yang sepadan. Kosongkan carian, atau cipta entri pertama di atas."
 ],
 [
  "Export downloaded. It is a record-only summary; no money has moved.",
  "برآمد ڈاؤن لوڈ ہو گئی۔",
  "تم تنزيل التصدير. إنه ملخص للتسجيل فقط؛ لم تتحرك أي أموال.",
  "导出已下载。这是仅记录的摘要；没有资金转移。",
  "Eksport dimuat turun. Ia ringkasan rekod sahaja; tiada wang telah bergerak."
 ],
 [
  "Visible to you as owner/admin only while the employer market is off",
  "آجر مارکیٹ بند ہونے کے دوران صرف مالک/ایڈمن کو نظر آتا ہے",
  "مرئي لك كمالك/مسؤول فقط أثناء إيقاف سوق أصحاب العمل",
  "仅在雇主市场关闭期间对作为所有者/管理员的您可见",
  "Kelihatan kepada anda sebagai pemilik/admin sahaja semasa pasaran majikan dimatikan"
 ],
 [
  "Billing records loaded; open the learner billing page to view them.",
  "بلنگ ریکارڈ لوڈ ہو گئے۔",
  "تم تحميل سجلات الفوترة؛ افتح صفحة فوترة المتعلم لعرضها.",
  "账单记录已加载；打开学习者账单页面查看。",
  "Rekod pengebilan dimuatkan; buka halaman pengebilan pelajar untuk melihatnya."
 ],
 [
  "Admin switch and TURN setup for the built-in classroom. Default off.",
  "ایڈمن سوئچ۔",
  "مفتاح المسؤول وإعداد TURN للفصل الدراسي المدمج. متوقف افتراضيًا.",
  "内置课堂的管理员开关和 TURN 设置。默认关闭。",
  "Suis admin dan persediaan TURN untuk bilik darjah terbina dalam. Lalai dimatikan."
 ],
 [
  "No upcoming accepted/scheduled lessons to request a replacement for.",
  "کوئی آئندہ کلاس نہیں۔",
  "لا توجد دروس قادمة مقبولة/مجدولة لطلب بديل لها.",
  "没有即将到来的已接受/已安排课程可申请替换。",
  "Tiada pelajaran akan datang yang diterima/dijadualkan untuk memohon penggantian."
 ],
 [
  "Applicant accepted — lesson scheduled, job closed. No payment taken.",
  "قبول — کلاس شیڈول ہو گئی۔ ادائیگی نہیں لی گئی۔",
  "تم قبول المتقدم — جُدول الدرس وأُغلقت الوظيفة. لم يُؤخذ أي دفع.",
  "已接受申请者——课程已安排，职位已关闭。未收取付款。",
  "Pemohon diterima — pelajaran dijadualkan, kerja ditutup. Tiada bayaran diambil."
 ],
 [
  "Waiting for admin review. Tutors cannot see it until it is approved.",
  "ایڈمن جائزے کا انتظار ہے۔ منظوری تک اساتذہ نہیں دیکھ سکتے۔",
  "بانتظار مراجعة المسؤول. لا يمكن للمعلمين رؤيته حتى تتم الموافقة عليه.",
  "等待管理员审核。批准前导师无法看到。",
  "Menunggu semakan admin. Tutor tidak boleh melihatnya sehingga diluluskan."
 ],
 [
  "Availability could not be loaded. Message the tutor to agree a time.",
  "دستیابی لوڈ نہیں ہو سکی۔ وقت طے کرنے کے لیے استاد کو پیغام بھیجیں۔",
  "تعذر تحميل التوفر. راسل المعلم للاتفاق على وقت.",
  "无法加载可用时间。请给导师发消息商定时间。",
  "Ketersediaan tidak dapat dimuatkan. Mesej tutor untuk bersetuju masa."
 ],
 [
  "Who invited, accepted, revoked or let expire — org and staff invites.",
  "کس نے مدعو کیا، قبول کیا، واپس لیا یا ختم ہوا۔",
  "من دعا أو قبل أو ألغى أو ترك تنتهي — دعوات المؤسسة والموظفين.",
  "谁邀请、接受、撤销或让其过期——组织和员工邀请。",
  "Siapa yang menjemput, menerima, membatalkan atau membiarkan tamat — jemputan organisasi dan kakitangan."
 ],
 [
  "Already claimed today — claiming again adds nothing. Next claim after",
  "آج پہلے ہی لے لیے — دوبارہ لینے سے کچھ نہیں بڑھے گا۔ اگلا claim بعد",
  "تمت المطالبة اليوم بالفعل — المطالبة مجددًا لا تضيف شيئًا. المطالبة التالية بعد",
  "今天已领取——再次领取不会增加任何内容。下次领取在之后",
  "Sudah dituntut hari ini — menuntut lagi tidak menambah apa-apa. Tuntutan seterusnya selepas"
 ],
 [
  "Evidence references (1–5, one per line: links or document references)",
  "ثبوت کے حوالے (1–5، ہر سطر میں ایک)",
  "مراجع الأدلة (1–5، واحد في كل سطر: روابط أو مراجع مستندات)",
  "证据引用（1–5，每行一个：链接或文件引用）",
  "Rujukan bukti (1–5, satu setiap baris: pautan atau rujukan dokumen)"
 ],
 [
  "Aggregate only: the CEO view shows counts, never names or queue rows.",
  "صرف مجموعی اعداد۔",
  "إجمالي فقط: يعرض عرض الرئيس التنفيذي الأعداد، لا الأسماء أو صفوف القائمة أبدًا.",
  "仅汇总：CEO 视图显示计数，绝不显示姓名或队列行。",
  "Agregat sahaja: paparan CEO menunjukkan kiraan, tidak pernah nama atau baris giliran."
 ],
 [
  "No receipts yet. A receipt here acknowledges a record, not a payment.",
  "ابھی کوئی رسید نہیں۔",
  "لا إيصالات بعد. الإيصال هنا يقر بسجل، لا بدفع.",
  "尚无收据。此处的收据确认的是记录，而非付款。",
  "Belum ada resit. Resit di sini mengakui rekod, bukan bayaran."
 ],
 [
  "No open requirements right now. Nothing is invented to fill this page.",
  "ابھی کوئی کھلی ضرورت نہیں۔",
  "لا متطلبات مفتوحة الآن. لا يُختلق شيء لملء هذه الصفحة.",
  "目前没有开放的需求。不会编造内容来填满此页。",
  "Tiada keperluan terbuka sekarang. Tiada apa direka untuk mengisi halaman ini."
 ],
 [
  "No fee. The learner is entitled to a make-up class or a refund/credit.",
  "کوئی فیس نہیں۔ طالب علم متبادل کلاس یا رقم واپسی/کریڈٹ کا حقدار ہے۔",
  "لا رسوم. يحق للمتعلم حصة تعويضية أو استرداد/رصيد.",
  "无费用。学习者有权获得补课或退款/抵免。",
  "Tiada yuran. Pelajar berhak mendapat kelas ganti atau bayaran balik/kredit."
 ],
 [
  "Tutor filled into the class form above. Save the class to assign them.",
  "استاد اوپر والے فارم میں بھر دیا گیا۔",
  "تم ملء المعلم في نموذج الفصل أعلاه. احفظ الفصل لتعيينه.",
  "导师已填入上方课程表单。保存课程以分配他们。",
  "Tutor diisi ke dalam borang kelas di atas. Simpan kelas untuk menetapkannya."
 ],
 [
  "On, all countries: employer jobs publish and list normally everywhere.",
  "آن، تمام ممالک: آجر کی ملازمتیں ہر جگہ معمول کے مطابق شائع ہوتی ہیں۔",
  "مفعّل، كل البلدان: وظائف أصحاب العمل تُنشر وتُدرج عادة في كل مكان.",
  "开启，所有国家：雇主职位在各地正常发布和列出。",
  "Hidup, semua negara: kerja majikan diterbitkan dan disenaraikan seperti biasa di mana-mana."
 ],
 [
  "Admin or super admin can change the threshold. This view is read-only.",
  "Admin یا super admin حد بدل سکتا ہے۔ یہ منظر صرف پڑھنے کے لیے ہے۔",
  "يمكن للمسؤول أو المسؤول الأعلى تغيير الحد. هذا العرض للقراءة فقط.",
  "管理员或超级管理员可更改阈值。此视图为只读。",
  "Admin atau super admin boleh menukar ambang. Paparan ini baca sahaja."
 ],
 [
  "Evidence reference must be 8-500 characters and not a script/data URL.",
  "Evidence reference 8-500 حروف کا ہو اور script/data URL نہ ہو۔",
  "يجب أن يكون مرجع الدليل 8-500 حرف وألا يكون رابط script/data.",
  "证据引用必须为 8-500 个字符，且不是 script/data URL。",
  "Rujukan bukti mestilah 8-500 aksara dan bukan URL script/data."
 ],
 [
  "Offer revised. A new version was saved; the old version is superseded.",
  "پیشکش بدل گئی۔ نیا ورژن محفوظ ہو گیا؛ پرانا ورژن ختم شدہ ہے۔",
  "تم تعديل العرض. حُفظ إصدار جديد؛ الإصدار القديم مستبدَل.",
  "报价已修订。已保存新版本；旧版本已被取代。",
  "Tawaran disemak. Versi baharu disimpan; versi lama digantikan."
 ],
 [
  "Complete every step, then submit for approval. Documents stay private.",
  "ہر مرحلہ مکمل کر کے منظوری کے لیے جمع کریں۔ دستاویزات نجی رہتی ہیں۔",
  "أكمل كل خطوة، ثم قدّم للموافقة. تبقى المستندات خاصة.",
  "完成每一步，然后提交审批。文件保持私密。",
  "Lengkapkan setiap langkah, kemudian hantar untuk kelulusan. Dokumen kekal peribadi."
 ],
 [
  "Cancel or move one lesson of a weekly series without changing the rest.",
  "ہفتہ وار سیریز کی ایک کلاس منسوخ/منتقل کریں، باقی برقرار۔",
  "ألغِ أو انقل درسًا واحدًا من سلسلة أسبوعية دون تغيير الباقي.",
  "取消或移动每周系列中的一节课而不改变其余课程。",
  "Batalkan atau alihkan satu pelajaran siri mingguan tanpa menukar yang lain."
 ],
 [
  "CEO can view and dismiss flags; changing limits needs an admin account.",
  "CEO نشان دیکھ اور خارج کر سکتا ہے؛ حد بدلنے کے لیے ایڈمن اکاؤنٹ چاہیے۔",
  "يمكن للرئيس التنفيذي عرض العلامات ورفضها؛ تغيير الحدود يحتاج حساب مسؤول.",
  "CEO 可查看和忽略标记；更改限制需要管理员账户。",
  "CEO boleh melihat dan menolak bendera; menukar had memerlukan akaun admin."
 ],
 [
  "Covered by your lifetime free-lead allowance — no credits will be taken.",
  "آپ کی زندگی بھر کی مفت lead سہولت میں شامل — کوئی کریڈٹ نہیں کٹے گا۔",
  "مشمول ببدل العملاء المحتملين المجاني مدى الحياة — لن تُؤخذ أي أرصدة.",
  "包含在您的终身免费线索额度内——不会扣除积分。",
  "Diliputi oleh elaun prospek percuma seumur hidup anda — tiada kredit akan diambil."
 ],
 [
  "Period progress reports with server-counted lesson and homework numbers.",
  "مدت کی پیش رفت رپورٹس سرور گنے اعداد کے ساتھ۔",
  "تقارير تقدم الفترة بأعداد الدروس والواجبات المحسوبة من الخادم.",
  "包含服务器计数的课程和作业数字的期间进度报告。",
  "Laporan kemajuan tempoh dengan bilangan pelajaran dan kerja rumah dikira pelayan."
 ],
 [
  "Invite recorded. Ask them to sign in with that email and open this page.",
  "دعوت درج ہو گئی۔",
  "تم تسجيل الدعوة. اطلب منهم تسجيل الدخول بذلك البريد وفتح هذه الصفحة.",
  "邀请已记录。请他们用该邮箱登录并打开此页。",
  "Jemputan direkodkan. Minta mereka log masuk dengan e-mel itu dan buka halaman ini."
 ],
 [
  "No requirements yet. Post one and tutors can offer after admin approval.",
  "ابھی کوئی طلب نہیں۔ ایک لگائیں، ایڈمن منظوری کے بعد اساتذہ پیشکش کر سکیں گے۔",
  "لا متطلبات بعد. انشر واحدًا ويمكن للمعلمين العرض بعد موافقة المسؤول.",
  "尚无需求。发布一个，管理员批准后导师即可报价。",
  "Belum ada keperluan. Siarkan satu dan tutor boleh membuat tawaran selepas kelulusan admin."
 ],
 [
  "Request recorded — the institute has been notified. Nothing was charged.",
  "درخواست درج ہو گئی — ادارے کو اطلاع مل گئی۔ کوئی چارج نہیں ہوا۔",
  "تم تسجيل الطلب — أُبلغ المعهد. لم يُخصم شيء.",
  "请求已记录——机构已收到通知。未收取任何费用。",
  "Permintaan direkodkan — institut telah dimaklumkan. Tiada caj dikenakan."
 ],
 [
  "Checkout refused as expected — payments are OFF and nothing was charged.",
  "چیک آؤٹ مسترد — ادائیگیاں بند ہیں، کوئی چارج نہیں ہوا۔",
  "رُفض الدفع كما هو متوقع — المدفوعات متوقفة ولم يُخصم شيء.",
  "结账如预期被拒绝——付款已关闭，未收取任何费用。",
  "Pembayaran ditolak seperti dijangka — pembayaran DIMATIKAN dan tiada caj dikenakan."
 ],
 [
  "Platform points, not cash. Buying credits is OFF while payments are OFF.",
  "پلیٹ فارم پوائنٹس، نقد نہیں۔ ادائیگیاں بند ہونے تک کریڈٹ خریدنا بند ہے۔",
  "نقاط المنصة، لا نقد. شراء الأرصدة متوقف أثناء إيقاف المدفوعات.",
  "平台积分，非现金。付款关闭期间购买积分已关闭。",
  "Mata platform, bukan tunai. Pembelian kredit DIMATIKAN semasa pembayaran DIMATIKAN."
 ],
 [
  "While payments are OFF no refund can be executed and no money has moved.",
  "ادائیگیاں بند ہونے تک ریفنڈ نہیں ہو سکتا، کوئی رقم نہیں گئی۔",
  "أثناء إيقاف المدفوعات لا يمكن تنفيذ استرداد ولم تتحرك أي أموال.",
  "付款关闭期间无法执行退款，也没有资金转移。",
  "Semasa pembayaran DIMATIKAN tiada bayaran balik boleh dilaksanakan dan tiada wang bergerak."
 ],
 [
  "Leave this organisation? You will lose access to its jobs and applicants.",
  "یہ ادارہ چھوڑیں؟ اس کے کاموں تک رسائی ختم ہو جائے گی۔",
  "مغادرة هذه المؤسسة؟ ستفقد الوصول إلى وظائفها ومتقدميها.",
  "离开此组织？您将失去对其职位和申请者的访问。",
  "Tinggalkan organisasi ini? Anda akan kehilangan akses kepada kerja dan pemohonnya."
 ],
 [
  "Accept the team invite first (below), then accept the ownership transfer.",
  "پہلے ٹیم دعوت قبول کریں، پھر ملکیت کی منتقلی قبول کریں۔",
  "اقبل دعوة الفريق أولًا (أدناه)، ثم اقبل نقل الملكية.",
  "先接受团队邀请（下方），然后接受所有权转让。",
  "Terima jemputan pasukan dahulu (di bawah), kemudian terima pemindahan pemilikan."
 ],
 [
  "Refund reason (recorded only; no money was taken while payments are OFF):",
  "ریفنڈ کی وجہ (صرف ریکارڈ؛ ادائیگیاں بند ہیں):",
  "سبب الاسترداد (للتسجيل فقط؛ لم تُؤخذ أموال أثناء إيقاف المدفوعات):",
  "退款原因（仅记录；付款关闭期间未收取资金）：",
  "Sebab bayaran balik (direkod sahaja; tiada wang diambil semasa pembayaran DIMATIKAN):"
 ],
 [
  "A passing run needs a valid checksum (md5/sha1/sha256/sha384/sha512 hex).",
  "کامیاب run کے لیے درست checksum چاہیے (md5/sha1/sha256/sha384/sha512 hex)۔",
  "يحتاج التشغيل الناجح مجموعًا اختباريًا صالحًا (md5/sha1/sha256/sha384/sha512 hex).",
  "通过的运行需要有效的校验和（md5/sha1/sha256/sha384/sha512 hex）。",
  "Larian lulus memerlukan checksum sah (md5/sha1/sha256/sha384/sha512 hex)."
 ],
 [
  "I consent to recording (recorded only — nothing is captured or stored yet)",
  "میں ریکارڈنگ کی اجازت دیتا ہوں",
  "أوافق على التسجيل (للتسجيل فقط — لا يُلتقط أو يُخزن شيء بعد)",
  "我同意录制（仅记录——尚未捕获或存储任何内容）",
  "Saya bersetuju dengan rakaman (direkod sahaja — tiada apa ditangkap atau disimpan lagi)"
 ],
 [
  "Outside the tutor's weekly availability windows for the whole lesson time.",
  "پورے کلاس وقت کے لیے استاد کے ہفتہ وار اوقات سے باہر ہے۔",
  "خارج نوافذ توفر المعلم الأسبوعية لوقت الدرس كله.",
  "在整个课程时间内处于导师每周可用时段之外。",
  "Di luar tetingkap ketersediaan mingguan tutor untuk keseluruhan masa pelajaran."
 ],
 [
  "Start ownership transfer to this email? Nothing changes until they accept.",
  "منتقلی شروع کریں؟ قبول کرنے تک کچھ نہیں بدلے گا۔",
  "بدء نقل الملكية إلى هذا البريد؟ لا يتغير شيء حتى يقبلوا.",
  "开始向此邮箱转让所有权？他们接受前不会有任何变化。",
  "Mulakan pemindahan pemilikan ke e-mel ini? Tiada berubah sehingga mereka menerima."
 ],
 [
  "The learner already has a lesson at that time. Please choose another time.",
  "طالب علم کی اس وقت پہلے سے کلاس ہے۔ براہ کرم دوسرا وقت چنیں۔",
  "لدى المتعلم درس في ذلك الوقت بالفعل. يرجى اختيار وقت آخر.",
  "学习者在该时间已有课程。请选择其他时间。",
  "Pelajar sudah mempunyai pelajaran pada masa itu. Sila pilih masa lain."
 ],
 [
  "Safety reason (internal only, required while paused, never shown publicly)",
  "حفاظتی وجہ (صرف اندرونی، توقف کے دوران لازمی، عوامی طور پر کبھی نہیں)",
  "سبب السلامة (داخلي فقط، مطلوب أثناء الإيقاف، لا يُعرض علنًا أبدًا)",
  "安全原因（仅内部，暂停期间必填，绝不公开显示）",
  "Sebab keselamatan (dalaman sahaja, diperlukan semasa dijeda, tidak pernah ditunjukkan awam)"
 ],
 [
  "This panel only displays recorded runs; it cannot create or fake a backup.",
  "یہ panel صرف درج شدہ runs دکھاتا ہے؛ یہ backup بنا یا جعلی دکھا نہیں سکتا۔",
  "تعرض هذه اللوحة التشغيلات المسجلة فقط؛ لا يمكنها إنشاء نسخة احتياطية أو تزييفها.",
  "此面板仅显示已记录的运行；无法创建或伪造备份。",
  "Panel ini hanya memaparkan larian direkod; ia tidak boleh mencipta atau memalsukan sandaran."
 ],
 [
  "Staff preview only — this course is not public until an admin approves it.",
  "صرف عملے کا منظر — ایڈمن منظوری تک یہ کورس عوامی نہیں۔",
  "معاينة للموظفين فقط — هذه الدورة ليست عامة حتى يوافق عليها المسؤول.",
  "仅供员工预览 — 管理员批准前此课程不公开。",
  "Pratonton kakitangan sahaja — kursus ini tidak umum sehingga admin meluluskannya."
 ],
 [
  "Linked. Learners now see this class schedule and seats on the course page.",
  "منسلک ہو گیا۔ اب طالب علم کورس صفحے پر کلاس کا شیڈول اور نشستیں دیکھیں گے۔",
  "تم الربط. يرى المتعلمون الآن جدول هذا الفصل والمقاعد في صفحة الدورة.",
  "已关联。学习者现在可在课程页看到此课程表和座位。",
  "Dipautkan. Pelajar kini melihat jadual kelas dan tempat duduk ini di halaman kursus."
 ],
 [
  "This board shows only this organisation's jobs, applicants, notes and team.",
  "یہ بورڈ صرف اسی ادارے کے کام، درخواست گزار، نوٹ اور ٹیم دکھاتا ہے۔",
  "تعرض هذه اللوحة وظائف هذه المؤسسة ومتقدميها وملاحظاتها وفريقها فقط.",
  "此面板仅显示此组织的职位、申请者、备注和团队。",
  "Papan ini hanya menunjukkan kerja, pemohon, nota dan pasukan organisasi ini."
 ],
 [
  "Capacity — lessons at the same time (1 = one-to-one, blank = admin default)",
  "گنجائش — ایک وقت میں کلاسز",
  "السعة — الدروس في الوقت نفسه (1 = فردي، فارغ = افتراضي المسؤول)",
  "容量——同时进行的课程（1 = 一对一，空白 = 管理员默认）",
  "Kapasiti — pelajaran pada masa sama (1 = satu-ke-satu, kosong = lalai admin)"
 ],
 [
  "Student Premium, teacher tiers, and packages each institute defines itself.",
  "اسٹوڈنٹ پریمیم، ٹیچر درجے، اور ہر ادارے کے اپنے پیکیجز۔",
  "Student Premium ومستويات المعلمين والحزم التي يحددها كل معهد بنفسه.",
  "Student Premium、教师等级以及各机构自行定义的套餐。",
  "Student Premium, peringkat guru, dan pakej yang ditakrifkan setiap institut sendiri."
 ],
 [
  "Paid/record-only placement, admin-approved. Does not change search ranking.",
  "اشتہاری جگہ، ایڈمن منظور شدہ۔ تلاش کی ترتیب نہیں بدلتی۔",
  "موضع مدفوع/للتسجيل فقط، بموافقة المسؤول. لا يغير ترتيب البحث.",
  "付费/仅记录的展示位，经管理员批准。不改变搜索排名。",
  "Penempatan berbayar/rekod sahaja, diluluskan admin. Tidak menukar kedudukan carian."
 ],
 [
  "Meeting link saved. Active learners can see it; waitlisted learners cannot.",
  "میٹنگ لنک محفوظ ہو گیا۔",
  "تم حفظ رابط الاجتماع. يمكن للمتعلمين النشطين رؤيته؛ المنتظرون لا يمكنهم.",
  "会议链接已保存。活跃学习者可查看；候补学习者不能。",
  "Pautan mesyuarat disimpan. Pelajar aktif boleh melihatnya; pelajar senarai menunggu tidak boleh."
 ],
 [
  "Individual learner requirements and ordinary tutor profiles are unaffected.",
  "انفرادی طالب علم درخواستوں اور عام اساتذہ کے پروفائلز پر کوئی اثر نہیں۔",
  "متطلبات المتعلمين الأفراد وملفات المعلمين العادية غير متأثرة.",
  "个人学习者需求和普通导师资料不受影响。",
  "Keperluan pelajar individu dan profil tutor biasa tidak terjejas."
 ],
 [
  "Open the course to express interest — payments are OFF, nothing is charged.",
  "دلچسپی کے لیے کورس کھولیں — ادائیگیاں بند ہیں، کوئی چارج نہیں۔",
  "افتح الدورة لإبداء الاهتمام — المدفوعات متوقفة، لا يُخصم شيء.",
  "打开课程表示兴趣——付款已关闭，不收取费用。",
  "Buka kursus untuk menyatakan minat — pembayaran DIMATIKAN, tiada caj."
 ],
 [
  "An ownership transfer is already pending. Cancel it before starting another.",
  "ایک منتقلی پہلے سے pending ہے۔ پہلے اسے منسوخ کریں۔",
  "نقل ملكية قيد الانتظار بالفعل. ألغه قبل بدء آخر.",
  "已有所有权转让待处理。开始另一个前请取消它。",
  "Pemindahan pemilikan sudah menunggu. Batalkan sebelum memulakan yang lain."
 ],
 [
  "Create group classes, decide enrollment requests and see the private roster.",
  "گروپ کلاسیں بنائیں، درخواستوں کا فیصلہ کریں اور نجی فہرست دیکھیں۔",
  "أنشئ فصولًا جماعية، وقرر طلبات التسجيل واطّلع على القائمة الخاصة.",
  "创建团体课程、决定报名请求并查看私人名单。",
  "Cipta kelas kumpulan, putuskan permintaan pendaftaran dan lihat senarai peribadi."
 ],
 [
  "Substitute assigned and notified. They now mark attendance for that session.",
  "متبادل مقرر کر دیا گیا۔",
  "تم تعيين البديل وإبلاغه. يعلّم الآن حضور تلك الجلسة.",
  "已分配并通知代课老师。他们现在标记该课次的出勤。",
  "Pengganti ditetapkan dan dimaklumkan. Mereka kini menanda kehadiran sesi itu."
 ],
 [
  "Log in to report copyright, download from your library, or request a refund.",
  "کاپی رائٹ رپورٹ، ڈاؤن لوڈ یا ریفنڈ کے لیے لاگ اِن کریں۔",
  "سجّل الدخول للإبلاغ عن حقوق النشر، أو التنزيل من مكتبتك، أو طلب استرداد.",
  "登录以报告版权、从您的库下载或申请退款。",
  "Log masuk untuk melaporkan hak cipta, memuat turun dari pustaka anda, atau meminta bayaran balik."
 ],
 [
  "Unexpected: checkout did not refuse. Nothing was charged here; tell support.",
  "غیر متوقع جواب۔",
  "غير متوقع: لم يرفض الدفع. لم يُخصم شيء هنا؛ أخبر الدعم.",
  "意外：结账未被拒绝。此处未收取费用；请告知支持。",
  "Tidak dijangka: pembayaran tidak menolak. Tiada caj di sini; beritahu sokongan."
 ],
 [
  "You can see the links, but only the institute owner/manager can change them.",
  "آپ لنک دیکھ سکتے ہیں، مگر صرف مالک/مینیجر انہیں بدل سکتا ہے۔",
  "يمكنك رؤية الروابط، لكن مالك/مدير المعهد فقط يمكنه تغييرها.",
  "您可以查看链接，但只有机构所有者/经理可更改。",
  "Anda boleh melihat pautan, tetapi hanya pemilik/pengurus institut boleh menukarnya."
 ],
 [
  "Saved. The requirement is with an admin for review; applicants were notified.",
  "محفوظ ہو گئی۔ طلب ایڈمن جائزے میں ہے؛ پیشکش کرنے والوں کو اطلاع مل گئی۔",
  "تم الحفظ. المتطلب لدى مسؤول للمراجعة؛ أُبلغ المتقدمون.",
  "已保存。需求正在管理员审核中；申请者已收到通知。",
  "Disimpan. Keperluan berada dengan admin untuk semakan; pemohon dimaklumkan."
 ],
 [
  "I declare in good faith that this use is not authorised by the rights holder.",
  "میں نیک نیتی سے اعلان کرتا ہوں کہ یہ استعمال حقوق کے مالک کی اجازت کے بغیر ہے۔",
  "أعلن بحسن نية أن هذا الاستخدام غير مصرح به من صاحب الحقوق.",
  "我真诚声明此使用未经权利人授权。",
  "Saya mengisytiharkan dengan suci hati bahawa penggunaan ini tidak dibenarkan oleh pemegang hak."
 ],
 [
  "Tutors available for the whole time you choose, with reasons and alternatives.",
  "آپ کے چنے پورے وقت دستیاب استاد، وجہ اور متبادل سمیت۔",
  "معلمون متاحون للوقت كله الذي تختاره، مع الأسباب والبدائل.",
  "在您选择的整个时间内可用的导师，附原因和替代方案。",
  "Tutor tersedia untuk keseluruhan masa pilihan anda, dengan sebab dan alternatif."
 ],
 [
  "No payment method on file. No card details are collected or stored on Leresta.",
  "کوئی ادائیگی طریقہ محفوظ نہیں۔ کارڈ تفصیلات جمع نہیں کی جاتیں۔",
  "لا طريقة دفع مسجلة. لا تُجمع تفاصيل البطاقة أو تُخزن على Leresta.",
  "没有存档的付款方式。Leresta 不收集或存储卡详情。",
  "Tiada kaedah bayaran dalam fail. Tiada butiran kad dikumpul atau disimpan di Leresta."
 ],
 [
  "Aggregate only: the CEO view shows counts, never names, rows or private notes.",
  "صرف مجموعی اعداد۔",
  "إجمالي فقط: يعرض عرض الرئيس التنفيذي الأعداد، لا الأسماء أو الصفوف أو الملاحظات الخاصة أبدًا.",
  "仅汇总：CEO 视图显示计数，绝不显示姓名、行或私人备注。",
  "Agregat sahaja: paparan CEO menunjukkan kiraan, tidak pernah nama, baris atau nota peribadi."
 ],
 [
  "This booking uses Zoom/Google Meet — join from the lesson link on your booking.",
  "یہ بکنگ Zoom/Google Meet پر ہے۔",
  "يستخدم هذا الحجز Zoom/Google Meet — انضم من رابط الدرس في حجزك.",
  "此预订使用 Zoom/Google Meet——从预订中的课程链接加入。",
  "Tempahan ini menggunakan Zoom/Google Meet — sertai dari pautan pelajaran pada tempahan anda."
 ],
 [
  "This account cannot list records (aggregate-only or no admin_lists permission).",
  "یہ اکاؤنٹ ریکارڈ فہرست نہیں دیکھ سکتا۔",
  "لا يمكن لهذا الحساب سرد السجلات (إجمالي فقط أو لا إذن admin_lists).",
  "此账户无法列出记录（仅汇总或无 admin_lists 权限）。",
  "Akaun ini tidak boleh menyenaraikan rekod (agregat sahaja atau tiada kebenaran admin_lists)."
 ],
 [
  "No requirements are waiting for review. Nothing is invented to fill this queue.",
  "کوئی طلب جائزے کی منتظر نہیں۔",
  "لا متطلبات بانتظار المراجعة. لا يُختلق شيء لملء هذه القائمة.",
  "没有等待审核的需求。不会编造内容填满此队列。",
  "Tiada keperluan menunggu semakan. Tiada apa direka untuk mengisi giliran ini."
 ],
 [
  "Freshness counts verified runs only (legacy runs without evidence do not count)",
  "تازگی صرف verified runs سے گنی جائے (بغیر evidence پرانے runs نہیں گنے جائیں گے)",
  "تحسب الحداثة التشغيلات الموثقة فقط (التشغيلات القديمة دون دليل لا تُحسب)",
  "新鲜度仅计算已验证的运行（无证据的旧运行不计）",
  "Kesegaran mengira larian disahkan sahaja (larian legasi tanpa bukti tidak dikira)"
 ],
 [
  "This course is not available. It may not be approved yet, or the link is wrong.",
  "یہ کورس دستیاب نہیں۔ شاید ابھی منظور نہیں ہوا، یا لنک غلط ہے۔",
  "هذه الدورة غير متاحة. ربما لم تُعتمد بعد، أو الرابط غير صحيح.",
  "此课程不可用。可能尚未批准，或链接有误。",
  "Kursus ini tidak tersedia. Ia mungkin belum diluluskan, atau pautan salah."
 ],
 [
  "Accepting an applicant needs the owner, manager or HR role in this organisation.",
  "قبول کرنے کے لیے owner/manager/HR کردار چاہیے۔",
  "قبول متقدم يحتاج دور المالك أو المدير أو HR في هذه المؤسسة.",
  "接受申请者需要此组织的所有者、经理或 HR 角色。",
  "Menerima pemohon memerlukan peranan pemilik, pengurus atau HR dalam organisasi ini."
 ],
 [
  "Accept ownership of this organisation? The current owner stays as a team member.",
  "اس ادارے کی ملکیت قبول کریں؟",
  "قبول ملكية هذه المؤسسة؟ يبقى المالك الحالي عضوًا في الفريق.",
  "接受此组织的所有权？当前所有者将保留为团队成员。",
  "Terima pemilikan organisasi ini? Pemilik semasa kekal sebagai ahli pasukan."
 ],
 [
  "This tutor has not listed weekly availability yet. Message them to agree a time.",
  "اس استاد نے ابھی ہفتہ وار دستیابی درج نہیں کی۔ وقت طے کرنے کے لیے پیغام بھیجیں۔",
  "لم يدرج هذا المعلم التوفر الأسبوعي بعد. راسله للاتفاق على وقت.",
  "此导师尚未列出每周可用时间。发消息商定时间。",
  "Tutor ini belum menyenaraikan ketersediaan mingguan. Mesej mereka untuk bersetuju masa."
 ],
 [
  "No open requirements match these filters. Nothing is invented to fill this list.",
  "ان فلٹرز سے کوئی کھلی ضرورت میل نہیں کھاتی۔ فہرست بھرنے کے لیے کچھ فرض نہیں کیا جاتا۔",
  "لا متطلبات مفتوحة تطابق هذه المرشحات. لا يُختلق شيء لملء هذه القائمة.",
  "没有开放需求符合这些筛选。不会编造内容填满此列表。",
  "Tiada keperluan terbuka sepadan penapis ini. Tiada apa direka untuk mengisi senarai ini."
 ],
 [
  "Substitute assigned and notified. They can now mark attendance for that session.",
  "متبادل مقرر کر دیا گیا۔",
  "تم تعيين البديل وإبلاغه. يمكنه الآن تعليم حضور تلك الجلسة.",
  "已分配并通知代课老师。他们现在可标记该课次出勤。",
  "Pengganti ditetapkan dan dimaklumkan. Mereka kini boleh menanda kehadiran sesi itu."
 ],
 [
  "Record-only while payments are OFF; a second approver must check every proposal.",
  "ریکارڈ صرف؛ دوسرا منظور کنندہ لازم ہے۔",
  "للتسجيل فقط أثناء إيقاف المدفوعات؛ يجب أن يفحص معتمد ثانٍ كل اقتراح.",
  "付款关闭期间仅记录；第二位批准者必须检查每个提案。",
  "Rekod sahaja semasa pembayaran DIMATIKAN; pelulus kedua mesti menyemak setiap cadangan."
 ],
 [
  "The organisation owner changed since this offer, so it can no longer be accepted.",
  "مالک بدل چکا ہے، یہ پیشکش اب قبول نہیں ہو سکتی۔",
  "تغير مالك المؤسسة منذ هذا العرض، فلا يمكن قبوله بعد الآن.",
  "自此报价后组织所有者已变更，因此无法再接受。",
  "Pemilik organisasi telah berubah sejak tawaran ini, jadi ia tidak lagi boleh diterima."
 ],
 [
  "Proposal prepared (pending). A different checker must approve it; no money moved.",
  "تجویز تیار ہو گئی (زیر التواء)۔ کسی دوسرے checker کی منظوری لازم ہے؛ کوئی رقم نہیں چلی۔",
  "تم إعداد الاقتراح (قيد الانتظار). يجب أن يوافق مدقق مختلف؛ لم تتحرك أموال.",
  "提案已准备（待处理）。须由不同审核者批准；没有资金转移。",
  "Cadangan disediakan (menunggu). Penyemak berbeza mesti meluluskannya; tiada wang bergerak."
 ],
 [
  "Review flag only — no account has been banned, suspended or locked automatically.",
  "صرف جائزے کا نشان ہے — کوئی اکاؤنٹ خودکار طور پر بند نہیں ہوا۔",
  "علامة مراجعة فقط — لم يُحظر أو يُعلّق أو يُقفل أي حساب تلقائيًا.",
  "仅审核标记——没有账户被自动封禁、暂停或锁定。",
  "Bendera semakan sahaja — tiada akaun dilarang, digantung atau dikunci secara automatik."
 ],
 [
  "Aggregate export downloaded (counts and sums only). This export was audit-logged.",
  "مجموعی ایکسپورٹ ڈاؤن لوڈ ہو گیا۔ آڈٹ میں درج ہوا۔",
  "تم تنزيل التصدير الإجمالي (أعداد ومجاميع فقط). سُجل هذا التصدير في التدقيق.",
  "汇总导出已下载（仅计数和总和）。此导出已记入审计日志。",
  "Eksport agregat dimuat turun (kiraan dan jumlah sahaja). Eksport ini direkod audit."
 ],
 [
  "CEO view: totals only — no per-staff rows, no finance detail, no contact details.",
  "CEO منظر: صرف مجموعے — فی عملہ قطاریں نہیں، مالی تفصیل نہیں، رابطہ نہیں۔",
  "عرض الرئيس التنفيذي: مجاميع فقط — لا صفوف لكل موظف، لا تفاصيل مالية، لا تفاصيل اتصال.",
  "CEO 视图：仅总计——无每位员工行、无财务详情、无联系方式。",
  "Paparan CEO: jumlah sahaja — tiada baris setiap kakitangan, tiada butiran kewangan, tiada butiran hubungan."
 ],
 [
  "The booking's existing time is used; eligibility is checked for that whole window.",
  "Booking کا موجودہ وقت استعمال ہوگا۔",
  "يُستخدم وقت الحجز الحالي؛ تُفحص الأهلية لتلك النافذة كلها.",
  "使用预订的现有时间；检查整个时段的资格。",
  "Masa sedia ada tempahan digunakan; kelayakan disemak untuk keseluruhan tetingkap itu."
 ],
 [
  "Version registry, deprecation and upload-purpose limits. Admin manages; CEO reads.",
  "ورژن رجسٹری اور اپلوڈ حدود۔ ایڈمن سنبھالتا ہے؛ CEO دیکھتا ہے۔",
  "سجل الإصدارات والإهمال وحدود غرض الرفع. المسؤول يدير؛ الرئيس التنفيذي يقرأ.",
  "版本注册表、弃用和上传用途限制。管理员管理；CEO 阅读。",
  "Daftar versi, penamatan dan had tujuan muat naik. Admin mengurus; CEO membaca."
 ],
 [
  "No approved tutor matches that subject yet. Post a requirement and compare offers.",
  "اس مضمون کے لیے ابھی کوئی منظور شدہ استاد نہیں۔ ضرورت لکھیں اور پیشکشیں دیکھیں۔",
  "لا معلم معتمد يطابق ذلك الموضوع بعد. انشر متطلبًا وقارن العروض.",
  "尚无已批准导师匹配该科目。发布需求并比较报价。",
  "Tiada tutor diluluskan sepadan subjek itu lagi. Siarkan keperluan dan bandingkan tawaran."
 ],
 [
  "Applicant declined. The job stays open for other applicants; no payment was taken.",
  "درخواست گزار سے انکار ہو گیا۔ نوکری کھلی ہے؛ کوئی ادائیگی نہیں لی گئی۔",
  "تم رفض المتقدم. تبقى الوظيفة مفتوحة لمتقدمين آخرين؛ لم يُؤخذ دفع.",
  "已拒绝申请者。职位对其他申请者保持开放；未收取付款。",
  "Pemohon ditolak. Kerja kekal terbuka untuk pemohon lain; tiada bayaran diambil."
 ],
 [
  "Search subject (synonyms work: maths, koran, coding), teacher name or ID (LER-T-…)",
  "مضمون (مترادف بھی: maths, koran, coding)، استاد نام یا ID تلاش کریں",
  "ابحث عن موضوع (المرادفات تعمل: maths, koran, coding)، اسم المعلم أو ID (LER-T-…)",
  "搜索科目（同义词可用：maths, koran, coding）、教师姓名或 ID (LER-T-…)",
  "Cari subjek (sinonim berfungsi: maths, koran, coding), nama guru atau ID (LER-T-…)"
 ],
 [
  "Recorded as executed for the books only. No provider was called and no money moved.",
  "صرف کتابوں کے لیے execute درج ہو گیا۔ کوئی provider نہیں بلایا گیا اور کوئی رقم نہیں چلی۔",
  "سُجل منفذًا للدفاتر فقط. لم يُستدعَ مزود ولم تتحرك أموال.",
  "仅为账簿记录为已执行。未调用提供商，没有资金转移。",
  "Direkodkan sebagai dilaksanakan untuk buku sahaja. Tiada penyedia dipanggil dan tiada wang bergerak."
 ],
 [
  "Weekly windows and date exceptions, enforced when lessons are accepted or scheduled.",
  "ہفتہ وار اوقات و استثنائیں، کلاس قبول/شیڈول پر نافذ۔",
  "نوافذ أسبوعية واستثناءات تواريخ، تُفرض عند قبول الدروس أو جدولتها.",
  "每周时段和日期例外，在接受或安排课程时强制执行。",
  "Tetingkap mingguan dan pengecualian tarikh, dikuatkuasakan apabila pelajaran diterima atau dijadualkan."
 ],
 [
  "after their first completed lesson (not a trial, and not with the referrer as tutor)",
  "ان کے پہلے مکمل سبق کے بعد (آزمائشی سبق نہیں، اور حوالہ دینے والا استاد نہ ہو)",
  "بعد درسهم المكتمل الأول (ليس تجريبيًا، وليس مع المحيل كمعلم)",
  "在他们完成第一节课之后（不是试听课，且推荐人不是导师）",
  "selepas pelajaran pertama mereka yang selesai (bukan percubaan, dan bukan dengan perujuk sebagai tutor)"
 ],
 [
  "That is the current lesson time — nothing would change and no fee would be recorded.",
  "یہی موجودہ وقت ہے — کچھ نہیں بدلے گا اور کوئی فیس درج نہیں ہوگی۔",
  "ذلك وقت الدرس الحالي — لن يتغير شيء ولن تُسجل رسوم.",
  "那是当前课程时间——不会有任何变化，也不会记录费用。",
  "Itu masa pelajaran semasa — tiada akan berubah dan tiada yuran akan direkodkan."
 ],
 [
  "Authenticator verified for this session (aal2); sensitive role grants are permitted.",
  "اس session کے لیے authenticator تصدیق شدہ ہے (aal2)؛ حساس role grants کی اجازت ہے۔",
  "تم التحقق من المصادق لهذه الجلسة (aal2)؛ منح الأدوار الحساسة مسموح.",
  "此会话已验证身份验证器 (aal2)；允许敏感角色授予。",
  "Pengesah disahkan untuk sesi ini (aal2); pemberian peranan sensitif dibenarkan."
 ],
 [
  "Offer revised. A new version was saved; cleared fields are empty in the new version.",
  "پیشکش بدل گئی۔ نیا ورژن محفوظ ہو گیا؛ ختم کیے گئے خانے نئے ورژن میں خالی ہیں۔",
  "تم تعديل العرض. حُفظ إصدار جديد؛ الحقول الممسوحة فارغة في الإصدار الجديد.",
  "报价已修订。已保存新版本；清除的字段在新版本中为空。",
  "Tawaran disemak. Versi baharu disimpan; medan dikosongkan kosong dalam versi baharu."
 ],
 [
  "No subscription yet. See plans and preview the full total before anything is granted.",
  "ابھی کوئی سبسکرپشن نہیں۔ پلان دیکھیں اور عطا سے پہلے مکمل مجموعہ دیکھیں۔",
  "لا اشتراك بعد. اطّلع على الخطط وعاين المجموع الكامل قبل منح أي شيء.",
  "尚无订阅。查看计划并在授予任何内容前预览总计。",
  "Belum ada langganan. Lihat pelan dan pratonton jumlah penuh sebelum apa-apa diberikan."
 ],
 [
  "Applications, clicks, conversions, fraud flags and the record-only commission ledger.",
  "درخواستیں، کلک، تبدیلیاں اور کمیشن ریکارڈ۔",
  "الطلبات والنقرات والتحويلات وعلامات الاحتيال ودفتر العمولة للتسجيل فقط.",
  "申请、点击、转化、欺诈标记和仅记录的佣金账本。",
  "Permohonan, klik, penukaran, bendera penipuan dan lejar komisen rekod sahaja."
 ],
 [
  "Aggregate only: the CEO view shows counts, never names, amounts detail or queue rows.",
  "صرف مجموعی اعداد۔",
  "إجمالي فقط: يعرض عرض الرئيس التنفيذي الأعداد، لا الأسماء أو تفاصيل المبالغ أو صفوف القائمة أبدًا.",
  "仅汇总：CEO 视图显示计数，绝不显示姓名、金额详情或队列行。",
  "Agregat sahaja: paparan CEO menunjukkan kiraan, tidak pernah nama, butiran amaun atau baris giliran."
 ],
 [
  "Jobs, applicants, private notes, interviews and team for the active organisation only.",
  "صرف فعال ادارے کے کام، درخواست گزار، نوٹ، انٹرویو اور ٹیم۔",
  "وظائف ومتقدمون وملاحظات خاصة ومقابلات وفريق للمؤسسة النشطة فقط.",
  "仅活跃组织的职位、申请者、私人备注、面试和团队。",
  "Kerja, pemohon, nota peribadi, temu duga dan pasukan untuk organisasi aktif sahaja."
 ],
 [
  "The invitee accepts after signing in with that email. No password is set or sent here.",
  "مدعو شخص اسی ای میل سے سائن ان کر کے قبول کرتا ہے۔ یہاں کوئی پاس ورڈ نہیں بنتا۔",
  "يقبل المدعو بعد تسجيل الدخول بذلك البريد. لا يُعيّن أو يُرسل كلمة مرور هنا.",
  "受邀者用该邮箱登录后接受。此处不设置或发送密码。",
  "Jemputan diterima selepas log masuk dengan e-mel itu. Tiada kata laluan ditetapkan atau dihantar di sini."
 ],
 [
  "Permission-aware record lists, KPI aggregates, audited export and soft-delete/restore.",
  "اجازت کے مطابق فہرستیں، KPI، آڈٹ ایکسپورٹ اور نرم حذف/بحالی۔",
  "قوائم سجلات واعية بالأذونات، ومجاميع KPI، وتصدير مدقق وحذف ناعم/استعادة.",
  "权限感知的记录列表、KPI 汇总、经审计的导出和软删除/恢复。",
  "Senarai rekod peka kebenaran, agregat KPI, eksport diaudit dan padam lembut/pulih."
 ],
 [
  "Admin or finance access only — enforced by the database. CEO accounts see totals only.",
  "صرف ایڈمن یا مالی رسائی — ڈیٹا بیس نافذ کرتا ہے۔ CEO صرف مجموعہ دیکھتا ہے۔",
  "وصول المسؤول أو المالية فقط — يفرضه قاعدة البيانات. حسابات الرئيس التنفيذي ترى المجاميع فقط.",
  "仅管理员或财务访问——由数据库强制执行。CEO 账户仅看总计。",
  "Akses admin atau kewangan sahaja — dikuatkuasakan pangkalan data. Akaun CEO melihat jumlah sahaja."
 ],
 [
  "Accepted. You are one of the substitutes for that session and can mark its attendance.",
  "قبول کر لیا۔",
  "تم القبول. أنت أحد البدلاء لتلك الجلسة ويمكنك تعليم حضورها.",
  "已接受。您是该课次的代课老师之一，可标记其出勤。",
  "Diterima. Anda salah seorang pengganti sesi itu dan boleh menanda kehadirannya."
 ],
 [
  "A fee range compares only rates already priced in this currency; nothing is converted.",
  "فیس کی حد صرف اسی کرنسی کی فیس سے موازنہ کرتی ہے؛ کچھ تبدیل نہیں ہوتا۔",
  "نطاق الرسوم يقارن فقط الأسعار المسعرة بهذه العملة بالفعل؛ لا يُحوّل شيء.",
  "费用范围仅比较已以此货币定价的费率；不进行转换。",
  "Julat yuran hanya membandingkan kadar yang sudah berharga dalam mata wang ini; tiada ditukar."
 ],
 [
  "Low-response fallback — this requirement has waited with few offers, so applying is free.",
  "کم جواب والا fallback — اس ضرورت پر کم offers آئیں، اس لیے درخواست مفت ہے۔",
  "بديل الاستجابة المنخفضة — انتظر هذا المتطلب بعروض قليلة، فالتقديم مجاني.",
  "低响应备选——此需求等待已久且报价很少，因此申请免费。",
  "Sandaran respons rendah — keperluan ini menunggu dengan sedikit tawaran, jadi memohon adalah percuma."
 ],
 [
  "Messaging applicants needs the owner, manager, HR or recruiter role in this organisation.",
  "پیغام کے لیے owner/manager/HR/recruiter کردار چاہیے۔",
  "مراسلة المتقدمين تحتاج دور المالك أو المدير أو HR أو المجند في هذه المؤسسة.",
  "给申请者发消息需要此组织的所有者、经理、HR 或招聘者角色。",
  "Menghantar mesej pemohon memerlukan peranan pemilik, pengurus, HR atau perekrut dalam organisasi ini."
 ],
 [
  "Your group-class seats: status, waitlist position, pause, cancel and record-only renewal.",
  "آپ کی گروپ کلاس نشستیں: حالت، انتظار نمبر، روکنا، منسوخی اور تجدید۔",
  "مقاعد فصلك الجماعي: الحالة وموضع الانتظار والإيقاف والإلغاء والتجديد للتسجيل فقط.",
  "您的团体课程座位：状态、候补位置、暂停、取消和仅记录的续订。",
  "Tempat kelas kumpulan anda: status, kedudukan senarai menunggu, jeda, batal dan pembaharuan rekod sahaja."
 ],
 [
  "Record only: no amounts, no document upload, no payment. Do not paste ID or bank details.",
  "صرف ریکارڈ؛ کوئی ادائیگی نہیں۔",
  "للتسجيل فقط: لا مبالغ، لا رفع مستندات، لا دفع. لا تلصق ID أو تفاصيل بنكية.",
  "仅记录：无金额、无文件上传、无付款。请勿粘贴 ID 或银行详情。",
  "Rekod sahaja: tiada amaun, tiada muat naik dokumen, tiada bayaran. Jangan tampal ID atau butiran bank."
 ],
 [
  "Admin defaults, per-tutor buffer/capacity, and teacher replacement with history preserved.",
  "ایڈمن ڈیفالٹ، استاد کے اصول، اور تاریخ سمیت استاد تبدیلی۔",
  "افتراضيات المسؤول، وحاجز/سعة كل معلم، واستبدال المعلم مع حفظ التاريخ.",
  "管理员默认、每位导师的缓冲/容量，以及保留历史的教师替换。",
  "Lalai admin, penimbal/kapasiti setiap tutor, dan penggantian guru dengan sejarah terpelihara."
 ],
 [
  "CEO analytics need an admin, CEO or admin_kpi permission. The server refused this account:",
  "CEO analytics کے لیے ایڈمن، CEO یا admin_kpi اجازت چاہیے۔ سرور نے رد کیا:",
  "تحليلات الرئيس التنفيذي تحتاج إذن مسؤول أو رئيس تنفيذي أو admin_kpi. رفض الخادم هذا الحساب:",
  "CEO 分析需要管理员、CEO 或 admin_kpi 权限。服务器拒绝了此账户：",
  "Analitik CEO memerlukan kebenaran admin, CEO atau admin_kpi. Pelayan menolak akaun ini:"
 ],
 [
  "Tutors our coordinator assigned to you. A lesson is confirmed only when the tutor accepts.",
  "Coordinator کے assign کردہ استاد۔ کلاس تبھی پکی ہوگی جب استاد قبول کرے۔",
  "معلمون عيّنهم منسقنا لك. يُؤكد الدرس فقط عندما يقبل المعلم.",
  "我们的协调员为您分配的导师。仅当导师接受时课程才确认。",
  "Tutor yang ditetapkan penyelaras kami kepada anda. Pelajaran disahkan hanya apabila tutor menerima."
 ],
 [
  "Admin only — enforced by the database. Finance and CEO accounts cannot open the scheduler.",
  "صرف ایڈمن — ڈیٹا بیس نافذ کرتا ہے۔ مالی اور CEO اکاؤنٹ شیڈیولر نہیں کھول سکتے۔",
  "المسؤول فقط — يفرضه قاعدة البيانات. حسابات المالية والرئيس التنفيذي لا يمكنها فتح المجدول.",
  "仅管理员——由数据库强制执行。财务和 CEO 账户无法打开调度器。",
  "Admin sahaja — dikuatkuasakan pangkalan data. Akaun kewangan dan CEO tidak boleh membuka penjadual."
 ],
 [
  "Submitted. A reviewer will approve, ask for changes with a reason, or reject with a reason.",
  "جمع ہو گیا۔ جائزہ لینے والا منظور کرے گا، وجہ کے ساتھ تبدیلی مانگے گا، یا وجہ کے ساتھ مسترد کرے گا۔",
  "تم التقديم. سيوافق مراجع، أو يطلب تغييرات بسبب، أو يرفض بسبب.",
  "已提交。审核者将批准、附理由要求修改，或附理由拒绝。",
  "Dihantar. Penyemak akan meluluskan, meminta perubahan dengan sebab, atau menolak dengan sebab."
 ],
 [
  "Online group classes from independent institutes. Request a seat free — no payment is taken.",
  "آزاد اداروں کی آن لائن گروپ کلاسیں۔ مفت نشست مانگیں — ادائیگی نہیں لی جاتی۔",
  "فصول جماعية عبر الإنترنت من معاهد مستقلة. اطلب مقعدًا مجانًا — لا يُؤخذ دفع.",
  "独立机构的在线团体课程。免费申请座位——不收取付款。",
  "Kelas kumpulan dalam talian dari institut bebas. Minta tempat percuma — tiada bayaran diambil."
 ],
 [
  "not enough for this lead; no credits will be taken unless you top up with daily free credits.",
  "اس lead کے لیے کافی نہیں؛ روزانہ مفت کریڈٹ سے بڑھائے بغیر کوئی کریڈٹ نہیں کٹے گا۔",
  "غير كافٍ لهذا العميل المحتمل؛ لن تُؤخذ أرصدة ما لم تشحن بأرصدة مجانية يومية.",
  "不足以支付此线索；除非您用每日免费积分充值，否则不会扣除积分。",
  "tidak cukup untuk prospek ini; tiada kredit akan diambil melainkan anda menambah dengan kredit percuma harian."
 ],
 [
  "Free account: 2 saved searches, no alerts. Saved-search alerts are a Student Premium benefit.",
  "مفت اکاؤنٹ: 2 محفوظ تلاشیں، الرٹس نہیں۔ الرٹس اسٹوڈنٹ پریمیم کا فائدہ ہیں۔",
  "حساب مجاني: بحثان محفوظان، لا تنبيهات. تنبيهات البحث المحفوظ ميزة Student Premium.",
  "免费账户：2 个保存的搜索，无提醒。保存搜索提醒是 Student Premium 权益。",
  "Akaun percuma: 2 carian disimpan, tiada amaran. Amaran carian disimpan ialah manfaat Student Premium."
 ],
 [
  "No cases in this view. Reports and support tickets will appear here with their SLA due times.",
  "اس منظر میں کوئی کیس نہیں۔",
  "لا حالات في هذا العرض. ستظهر التقارير وتذاكر الدعم هنا مع أوقات استحقاق SLA.",
  "此视图中没有案例。报告和支持工单将连同 SLA 到期时间显示在此。",
  "Tiada kes dalam paparan ini. Laporan dan tiket sokongan akan muncul di sini dengan masa tamat SLA."
 ],
 [
  "Your account does not hold this department's permission, so the server withheld this section.",
  "آپ کے اکاؤنٹ کے پاس اس شعبے کی اجازت نہیں، اس لیے سرور نے یہ حصہ روک دیا۔",
  "لا يملك حسابك إذن هذا القسم، فحجب الخادم هذا الجزء.",
  "您的账户没有此部门权限，因此服务器保留了此部分。",
  "Akaun anda tidak memegang kebenaran jabatan ini, jadi pelayan menahan bahagian ini."
 ],
 [
  "Backup status is for admin, super admin and CEO (read-only). The server refused this account:",
  "Backup حالت admin، super admin اور CEO (صرف پڑھنا) کے لیے ہے۔ سرور نے رد کیا:",
  "حالة النسخ الاحتياطي للمسؤول والمسؤول الأعلى والرئيس التنفيذي (قراءة فقط). رفض الخادم هذا الحساب:",
  "备份状态供管理员、超级管理员和 CEO（只读）。服务器拒绝了此账户：",
  "Status sandaran untuk admin, super admin dan CEO (baca sahaja). Pelayan menolak akaun ini:"
 ],
 [
  "Affiliate admin is for admin accounts (CEO sees aggregates). The server refused this account:",
  "یہ صفحہ admin کے لیے ہے۔ سرور نے رد کیا:",
  "إدارة الشركاء التابعين لحسابات المسؤول (الرئيس التنفيذي يرى المجاميع). رفض الخادم هذا الحساب:",
  "联盟管理供管理员账户（CEO 看汇总）。服务器拒绝了此账户：",
  "Admin affiliate untuk akaun admin (CEO melihat agregat). Pelayan menolak akaun ini:"
 ],
 [
  "Cancel now? Benefits end immediately. No charge or refund is involved while payments are OFF.",
  "ابھی منسوخ کریں؟",
  "الإلغاء الآن؟ تنتهي المزايا فورًا. لا خصم أو استرداد أثناء إيقاف المدفوعات.",
  "现在取消？权益立即结束。付款关闭期间不涉及收费或退款。",
  "Batal sekarang? Manfaat tamat serta-merta. Tiada caj atau bayaran balik semasa pembayaran DIMATIKAN."
 ],
 [
  "First-response/resolution targets by priority, breach flags and escalation to the admin queue.",
  "ترجیح کے مطابق اہداف، خلاف ورزی اور ایسکلیشن۔",
  "أهداف الاستجابة الأولى/الحل حسب الأولوية، وعلامات الخرق والتصعيد إلى قائمة المسؤول.",
  "按优先级的首次响应/解决目标、违约标记和升级到管理员队列。",
  "Sasaran respons pertama/penyelesaian mengikut keutamaan, bendera pelanggaran dan eskalasi ke giliran admin."
 ],
 [
  "Joined (no TURN relay configured yet — strict networks may fail). Waiting for the other party…",
  "شامل ہو گئے۔",
  "تم الانضمام (لا مرحّل TURN مهيأ بعد — الشبكات الصارمة قد تفشل). بانتظار الطرف الآخر…",
  "已加入（尚未配置 TURN 中继——严格网络可能失败）。等待对方…",
  "Sertai (tiada geganti TURN dikonfigurasi lagi — rangkaian ketat mungkin gagal). Menunggu pihak lain…"
 ],
 [
  "Approve or reject campaigns with a reason, and read real impression, click and inquiry counts.",
  "وجہ کے ساتھ مہم منظور یا مسترد کریں، اور اصل اعداد دیکھیں.",
  "وافق أو ارفض الحملات بسبب، واقرأ أعداد الانطباعات والنقرات والاستفسارات الحقيقية.",
  "附理由批准或拒绝活动，并查看真实的展示、点击和咨询计数。",
  "Luluskan atau tolak kempen dengan sebab, dan baca kiraan tera, klik dan pertanyaan sebenar."
 ],
 [
  "Coordinator permission required. Ask the CEO/admin to grant the coordinator_assign permission.",
  "Coordinator اجازت درکار ہے۔",
  "إذن المنسق مطلوب. اطلب من الرئيس التنفيذي/المسؤول منح إذن coordinator_assign.",
  "需要协调员权限。请 CEO/管理员授予 coordinator_assign 权限。",
  "Kebenaran penyelaras diperlukan. Minta CEO/admin memberikan kebenaran coordinator_assign."
 ],
 [
  "Change % is a dash when the previous window had no data — growth from nothing is not invented.",
  "جب پچھلی مدت میں ڈیٹا نہ ہو تو تبدیلی % ڈیش ہے — صفر سے نمو نہیں بنائی جاتی۔",
  "تغير % شرطة عندما لم يكن للنافذة السابقة بيانات — النمو من لا شيء لا يُختلق.",
  "当上一时段无数据时变化 % 为破折号——不会编造从无到有的增长。",
  "Perubahan % ialah sengkang apabila tetingkap sebelumnya tiada data — pertumbuhan dari tiada tidak direka."
 ],
 [
  "CEO role is read-only: raw ticket rows stay with Admin/Support. See CEO metrics for aggregates.",
  "CEO کردار صرف پڑھنے کے لیے ہے۔ مجموعی اعداد CEO میٹرکس میں دیکھیں۔",
  "دور الرئيس التنفيذي للقراءة فقط: صفوف التذاكر الخام تبقى مع المسؤول/الدعم. انظر مقاييس الرئيس التنفيذي للمجاميع.",
  "CEO 角色为只读：原始工单行保留给管理员/支持。汇总请看 CEO 指标。",
  "Peranan CEO baca sahaja: baris tiket mentah kekal dengan Admin/Sokongan. Lihat metrik CEO untuk agregat."
 ],
 [
  "Each click uses a fresh idempotency key; a double-submit of the same grant cannot credit twice.",
  "ہر گرانٹ کی الگ idempotency key ہوتی ہے؛ دوہرا جمع ہونے سے دو بار کریڈٹ نہیں ملتا۔",
  "كل نقرة تستخدم مفتاح عدم تكرار جديدًا؛ التقديم المزدوج للمنحة نفسها لا يمكنه الائتمان مرتين.",
  "每次点击使用新的幂等键；同一授予的重复提交不能两次记入。",
  "Setiap klik menggunakan kunci idempotensi baharu; hantaran berganda pemberian sama tidak boleh kredit dua kali."
 ],
 [
  "Counter-notice/appeal queue, repeat-infringer strikes, SLA escalation and draft policy numbers.",
  "جوابی نوٹس/اپیل قطار، اسٹرائکس، SLA ایسکلیشن اور مسودہ پالیسی اعداد۔",
  "قائمة الإشعار المضاد/الاستئناف، وضربات المخالف المتكرر، وتصعيد SLA وأرقام السياسة المسودة.",
  "反通知/申诉队列、重复侵权记过、SLA 升级和政策草案数字。",
  "Giliran notis balas/rayuan, mogok pelanggar berulang, eskalasi SLA dan nombor dasar draf."
 ],
 [
  "Super admin only, with evidence reference and valid checksum. This account cannot record a run.",
  "صرف super admin، evidence reference اور درست checksum کے ساتھ۔ یہ account run درج نہیں کر سکتا۔",
  "المسؤول الأعلى فقط، مع مرجع دليل ومجموع اختباري صالح. لا يمكن لهذا الحساب تسجيل تشغيل.",
  "仅超级管理员，附证据引用和有效校验和。此账户无法记录运行。",
  "Super admin sahaja, dengan rujukan bukti dan checksum sah. Akaun ini tidak boleh merekod larian."
 ],
 [
  "No offers yet. Learners see offers on their own requirements here; tutors see their own offers.",
  "ابھی کوئی پیشکش نہیں۔ سیکھنے والے اپنی طلب پر پیشکشیں یہاں دیکھتے ہیں؛ اساتذہ اپنی پیشکشیں۔",
  "لا عروض بعد. يرى المتعلمون عروض متطلباتهم هنا؛ ويرى المعلمون عروضهم.",
  "尚无报价。学习者在此查看其需求的报价；导师查看自己的报价。",
  "Belum ada tawaran. Pelajar melihat tawaran keperluan mereka di sini; tutor melihat tawaran sendiri."
 ],
 [
  "Your profile is approved and can appear in public search. Critical edits may trigger re-review.",
  "آپ کا پروفائل منظور ہے اور عوامی تلاش میں آ سکتا ہے۔ اہم تبدیلیوں پر دوبارہ جائزہ ہو سکتا ہے۔",
  "ملفك معتمد ويمكن أن يظهر في البحث العام. التعديلات الحرجة قد تطلق إعادة مراجعة.",
  "您的资料已批准，可出现在公开搜索中。关键编辑可能触发重新审核。",
  "Profil anda diluluskan dan boleh muncul dalam carian awam. Suntingan kritikal mungkin mencetuskan semakan semula."
 ],
 [
  "You are not a member of any organisation yet. Create an institute or accept a team invite above.",
  "آپ ابھی کسی ادارے کے رکن نہیں۔",
  "لست عضوًا في أي مؤسسة بعد. أنشئ معهدًا أو اقبل دعوة فريق أعلاه.",
  "您尚未加入任何组织。在上方创建机构或接受团队邀请。",
  "Anda belum ahli mana-mana organisasi. Cipta institut atau terima jemputan pasukan di atas."
 ],
 [
  "If the video does not play, message the tutor within Leresta instead. Never pay outside Leresta.",
  "اگر ویڈیو نہ چلے تو Leresta کے اندر استاد کو پیغام بھیجیں۔ Leresta سے باہر کبھی ادائیگی نہ کریں۔",
  "إن لم يعمل الفيديو، راسل المعلم داخل Leresta بدلًا من ذلك. لا تدفع خارج Leresta أبدًا.",
  "如果视频无法播放，请改为在 Leresta 内给导师发消息。切勿在 Leresta 外付款。",
  "Jika video tidak dimainkan, mesej tutor dalam Leresta. Jangan sesekali bayar di luar Leresta."
 ],
 [
  "Transfer offered and a team invite created. They must accept the invite first, then the transfer.",
  "منتقلی اور ٹیم دعوت درج ہو گئی۔",
  "تم عرض النقل وأُنشئت دعوة فريق. يجب قبول الدعوة أولًا، ثم النقل.",
  "已提出转让并创建团队邀请。他们必须先接受邀请，然后接受转让。",
  "Pemindahan ditawarkan dan jemputan pasukan dicipta. Mereka mesti menerima jemputan dahulu, kemudian pemindahan."
 ],
 [
  "Your plan, benefits, renewal schedule, invoices and receipts. Record-only while payments are OFF.",
  "آپ کا پلان، فوائد، تجدید شیڈول، انوائس اور رسیدیں۔ ادائیگیاں بند ہونے پر صرف ریکارڈ۔",
  "خطتك ومزاياك وجدول التجديد والفواتير والإيصالات. للتسجيل فقط أثناء إيقاف المدفوعات.",
  "您的计划、权益、续订时间表、发票和收据。付款关闭期间仅记录。",
  "Pelan, manfaat, jadual pembaharuan, invois dan resit anda. Rekod sahaja semasa pembayaran DIMATIKAN."
 ],
 [
  "This will hide employer jobs publicly and stop publishing/applications as described. Save anyway?",
  "اس سے آجر ملازمتیں چھپ جائیں گی اور اشاعت/درخواستیں رک جائیں گی۔ پھر بھی محفوظ کریں؟",
  "سيخفي هذا وظائف أصحاب العمل علنًا ويوقف النشر/الطلبات كما وُصف. الحفظ على أي حال؟",
  "这将公开隐藏雇主职位并按说明停止发布/申请。仍要保存吗？",
  "Ini akan menyembunyikan kerja majikan secara awam dan menghentikan penerbitan/permohonan seperti diterangkan. Simpan juga?"
 ],
 [
  "Aggregate platform and support-SLA metrics. The CEO role cannot change settings, users or finance.",
  "مجموعی اعداد۔ CEO ترتیبات، صارفین یا مالیات نہیں بدل سکتا۔",
  "مقاييس المنصة الإجمالية وSLA الدعم. لا يمكن لدور الرئيس التنفيذي تغيير الإعدادات أو المستخدمين أو المالية.",
  "平台和支持 SLA 汇总指标。CEO 角色不能更改设置、用户或财务。",
  "Metrik agregat platform dan SLA sokongan. Peranan CEO tidak boleh menukar tetapan, pengguna atau kewangan."
 ],
 [
  "Daily/monthly active users are not shown: no analytics events exist yet, so no number is invented.",
  "روزانہ/ماہانہ فعال صارفین نہیں دکھائے جاتے: ابھی analytics events موجود نہیں۔",
  "لا تُعرض المستخدمون النشطون يوميًا/شهريًا: لا أحداث تحليلات بعد، فلا يُختلق رقم.",
  "不显示日/月活跃用户：尚无分析事件，因此不编造数字。",
  "Pengguna aktif harian/bulanan tidak ditunjukkan: tiada peristiwa analitik lagi, jadi tiada nombor direka."
 ],
 [
  "Choose email/in-app renewal reminders and your lead days. Emails queue only while SMTP is blocked.",
  "ای میل/ایپ تجدید یاد دہانی اور اپنے پیشگی دن چنیں۔ SMTP رکا ہونے تک ای میل صرف قطار میں رہتی ہے۔",
  "اختر تذكيرات التجديد بالبريد/داخل التطبيق وأيام التقدم. تُقيد الرسائل فقط أثناء حظر SMTP.",
  "选择邮件/应用内续订提醒和提前天数。SMTP 受阻期间邮件仅排队。",
  "Pilih peringatan pembaharuan e-mel/dalam aplikasi dan hari pendahuluan anda. E-mel beratur hanya semasa SMTP disekat."
 ],
 [
  "Lesson rescheduled. The other party has been notified; any fee is only recorded, no payment taken.",
  "سبق کا وقت بدل گیا۔ دوسرے فریق کو اطلاع مل گئی؛ فیس صرف درج ہے، ادائیگی نہیں لی گئی۔",
  "أُعيدت جدولة الدرس. أُبلغ الطرف الآخر؛ أي رسوم تُسجل فقط، لا دفع مأخوذ.",
  "课程已改期。对方已收到通知；任何费用仅记录，未收取付款。",
  "Pelajaran dijadualkan semula. Pihak lain dimaklumkan; sebarang yuran hanya direkodkan, tiada bayaran diambil."
 ],
 [
  "Background exports up to 50,000 rows: permission-gated, audit-logged, results expire after 7 days.",
  "پس منظر ایکسپورٹ 50,000 قطاروں تک؛ اجازت اور آڈٹ کے ساتھ۔",
  "تصديرات خلفية حتى 50,000 صف: مقيدة بالأذونات، مسجلة تدقيقًا، تنتهي النتائج بعد 7 أيام.",
  "后台导出最多 50,000 行：权限控制、审计记录，结果 7 天后过期。",
  "Eksport latar belakang sehingga 50,000 baris: berpagar kebenaran, direkod audit, hasil tamat selepas 7 hari."
 ],
 [
  "Employer listings settings need the platform_settings permission. The server refused this account:",
  "آجر فہرست ترتیبات کے لیے platform_settings اجازت چاہیے۔ سرور نے رد کیا:",
  "إعدادات قوائم أصحاب العمل تحتاج إذن platform_settings. رفض الخادم هذا الحساب:",
  "雇主列表设置需要 platform_settings 权限。服务器拒绝了此账户：",
  "Tetapan penyenaraian majikan memerlukan kebenaran platform_settings. Pelayan menolak akaun ini:"
 ],
 [
  "Incident oversight is for admin, super admin and CEO (read-only). The server refused this account:",
  "Incident نگرانی admin، super admin اور CEO (صرف پڑھنا) کے لیے ہے۔ سرور نے رد کیا:",
  "الإشراف على الحوادث للمسؤول والمسؤول الأعلى والرئيس التنفيذي (قراءة فقط). رفض الخادم هذا الحساب:",
  "事件监督供管理员、超级管理员和 CEO（只读）。服务器拒绝了此账户：",
  "Pengawasan insiden untuk admin, super admin dan CEO (baca sahaja). Pelayan menolak akaun ini:"
 ],
 [
  "Substitute requested. They can accept or decline; until then the regular teacher keeps the session.",
  "متبادل کی درخواست بھیج دی گئی۔",
  "تم طلب البديل. يمكنه القبول أو الرفض؛ حتى ذلك يحتفظ المعلم الأساسي بالجلسة.",
  "已请求代课老师。他们可接受或拒绝；在此之前常规老师保留该课次。",
  "Pengganti diminta. Mereka boleh menerima atau menolak; sehingga itu guru tetap mengekalkan sesi."
 ],
 [
  "No Leresta-classroom bookings yet. Bookings set to Zoom or Google Meet keep using their lesson link.",
  "ابھی کوئی Leresta بکنگ نہیں۔",
  "لا حجوزات فصل Leresta بعد. حجوزات Zoom أو Google Meet تواصل استخدام رابط درسها.",
  "尚无 Leresta 课堂预订。设为 Zoom 或 Google Meet 的预订继续使用其课程链接。",
  "Belum ada tempahan bilik darjah Leresta. Tempahan Zoom atau Google Meet terus menggunakan pautan pelajaran."
 ],
 [
  "Every policy action needs a reason and is audit-logged. Suspending resolves this report as actioned.",
  "ہر پالیسی کارروائی کی وجہ لازمی ہے اور آڈٹ میں درج ہوتی ہے۔",
  "كل إجراء سياسة يحتاج سببًا ويُسجل تدقيقًا. الإيقاف يحل هذا التقرير كمنفذ.",
  "每项政策行动都需要理由并记入审计。暂停将此报告解决为已处理。",
  "Setiap tindakan dasar memerlukan sebab dan direkod audit. Penggantungan menyelesaikan laporan ini sebagai ditindak."
 ],
 [
  "Name and role only — no email, contact number or other PII. Finance columns need finance permission.",
  "صرف نام و کردار — ای میل، رابطہ یا ذاتی معلومات نہیں۔ مالی خانوں کے لیے مالی اجازت درکار ہے۔",
  "الاسم والدور فقط — لا بريد أو رقم اتصال أو بيانات شخصية أخرى. أعمدة المالية تحتاج إذن مالية.",
  "仅姓名和角色——无邮箱、联系电话或其他 PII。财务列需要财务权限。",
  "Nama dan peranan sahaja — tiada e-mel, nombor hubungan atau PII lain. Lajur kewangan memerlukan kebenaran kewangan."
 ],
 [
  "Gap between lessons and how many lessons you can teach at once or per day — enforced by the database.",
  "کلاسز کے درمیان وقفہ اور گنجائش — ڈیٹا بیس نافذ کرتا ہے۔",
  "الفجوة بين الدروس وكم درسًا يمكنك تدريسه دفعة واحدة أو يوميًا — يفرضه قاعدة البيانات.",
  "课程间隔以及您可同时或每天教授多少课程——由数据库强制执行。",
  "Jurang antara pelajaran dan berapa pelajaran boleh diajar serentak atau sehari — dikuatkuasakan pangkalan data."
 ],
 [
  "No tutor is available at that exact time. Try another time, or post a requirement and compare offers.",
  "اس وقت کوئی استاد دستیاب نہیں۔ دوسرا وقت آزمائیں یا ضرورت لکھیں۔",
  "لا معلم متاح في ذلك الوقت بالضبط. جرّب وقتًا آخر، أو انشر متطلبًا وقارن العروض.",
  "该确切时间没有导师可用。尝试其他时间，或发布需求比较报价。",
  "Tiada tutor tersedia pada masa tepat itu. Cuba masa lain, atau siarkan keperluan dan bandingkan tawaran."
 ],
 [
  "CEO decisions are for admin / platform-settings holders and the CEO. The server refused this account:",
  "CEO فیصلے ایڈمن / platform-settings اور CEO کے لیے ہیں۔ سرور نے رد کیا:",
  "قرارات الرئيس التنفيذي لحاملي المسؤول/إعدادات المنصة والرئيس التنفيذي. رفض الخادم هذا الحساب:",
  "CEO 决策供管理员/平台设置持有者和 CEO。服务器拒绝了此账户：",
  "Keputusan CEO untuk pemegang admin/tetapan platform dan CEO. Pelayan menolak akaun ini:"
 ],
 [
  "No analytics events recorded yet, so activity is not measured — shown as “not measured yet”, not zero.",
  "ابھی کوئی analytics event درج نہیں، اس لیے سرگرمی ناپی نہیں گئی۔",
  "لا أحداث تحليلات مسجلة بعد، فالنشاط غير مقاس — يظهر «غير مقاس بعد»، لا صفرًا.",
  "尚无分析事件记录，因此活动未测量——显示为“尚未测量”，而非零。",
  "Tiada peristiwa analitik direkod lagi, jadi aktiviti tidak diukur — ditunjukkan sebagai “belum diukur”, bukan sifar."
 ],
 [
  "Filters run on the server. Contact details are never shown; tutors respond with offers within Leresta.",
  "فلٹر سرور پر چلتے ہیں۔ رابطہ تفصیلات کبھی نہیں دکھائی جاتیں؛ اساتذہ Leresta کے اندر پیشکش بھیجتے ہیں۔",
  "تعمل المرشحات على الخادم. لا تُعرض تفاصيل الاتصال أبدًا؛ يرد المعلمون بعروض داخل Leresta.",
  "筛选在服务器运行。绝不显示联系方式；导师在 Leresta 内以报价回复。",
  "Penapis berjalan di pelayan. Butiran hubungan tidak pernah ditunjukkan; tutor membalas dengan tawaran dalam Leresta."
 ],
 [
  "Money ledger is for finance permission holders (CEO sees aggregates). The server refused this account:",
  "یہ صفحہ finance اجازت والوں کے لیے ہے۔ سرور نے رد کیا:",
  "دفتر الأموال لحاملي إذن المالية (الرئيس التنفيذي يرى المجاميع). رفض الخادم هذا الحساب:",
  "资金账本供财务权限持有者（CEO 看汇总）。服务器拒绝了此账户：",
  "Lejar wang untuk pemegang kebenaran kewangan (CEO melihat agregat). Pelayan menolak akaun ini:"
 ],
 [
  "Export needs the admin_export permission and is audit-logged; CEO keeps the separate aggregate export.",
  "برآمد کے لیے admin_export اجازت درکار ہے اور یہ audit میں درج ہوتی ہے؛ CEO کے لیے الگ مجموعی برآمد ہے۔",
  "التصدير يحتاج إذن admin_export ويُسجل تدقيقًا؛ يحتفظ الرئيس التنفيذي بالتصدير الإجمالي المنفصل.",
  "导出需要 admin_export 权限并记入审计；CEO 保留单独的汇总导出。",
  "Eksport memerlukan kebenaran admin_export dan direkod audit; CEO mengekalkan eksport agregat berasingan."
 ],
 [
  "Child safety: the guardian may observe this lesson receive-only (their camera/microphone are not sent).",
  "سرپرست سبق دیکھ سکتا ہے۔",
  "سلامة الطفل: يجوز للوصي مراقبة هذا الدرس استقبالًا فقط (لا تُرسل كاميرته/ميكروفونه).",
  "儿童安全：监护人可仅接收地观看此课程（不发送其摄像头/麦克风）。",
  "Keselamatan kanak-kanak: penjaga boleh memerhati pelajaran ini terima sahaja (kamera/mikrofon mereka tidak dihantar)."
 ],
 [
  "The tutor marked that date as a holiday, so the lesson was not accepted/scheduled. Choose another date.",
  "استاد نے اس تاریخ کو چھٹی درج کی ہے، اس لیے کلاس قبول/شیڈول نہیں ہوئی۔ دوسری تاریخ چنیں۔",
  "علّم المعلم ذلك التاريخ عطلة، فلم يُقبل/يُجدول الدرس. اختر تاريخًا آخر.",
  "导师将该日期标记为假期，因此课程未被接受/安排。请选择其他日期。",
  "Tutor menanda tarikh itu cuti, jadi pelajaran tidak diterima/dijadualkan. Pilih tarikh lain."
 ],
 [
  "Daily renewal sweep status, run-now and lead days. Admin only. Record only — no charges, no email sent.",
  "روزانہ تجدید sweep حالت، ابھی چلائیں اور پیشگی دن۔ صرف ایڈمن۔ صرف ریکارڈ — کوئی چارج نہیں، ای میل نہیں بھیجی جاتی۔",
  "حالة مسح التجديد اليومي والتشغيل الآن وأيام التقدم. المسؤول فقط. للتسجيل فقط — لا خصوم، لا بريد مرسل.",
  "每日续订扫描状态、立即运行和提前天数。仅管理员。仅记录——无收费、无邮件发送。",
  "Status sapuan pembaharuan harian, jalankan sekarang dan hari pendahuluan. Admin sahaja. Rekod sahaja — tiada caj, tiada e-mel dihantar."
 ],
 [
  "That tutor is not eligible for this lesson (see the reasons in the eligible list). Nothing was assigned.",
  "وہ استاد اس کلاس کے لیے اہل نہیں (وجوہات فہرست میں دیکھیں)۔ کچھ assign نہیں ہوا۔",
  "ذلك المعلم غير مؤهل لهذا الدرس (انظر الأسباب في قائمة المؤهلين). لم يُعيّن شيء.",
  "该导师不符合此课程资格（见合格列表中的原因）。未分配任何内容。",
  "Tutor itu tidak layak untuk pelajaran ini (lihat sebab dalam senarai layak). Tiada ditetapkan."
 ],
 [
  "Shown to tutors as an age band only — never a date of birth. It helps tutors filter jobs by learner age.",
  "اساتذہ کو صرف عمر کا درجہ نظر آئے گا — تاریخ پیدائش کبھی نہیں۔ اس سے اساتذہ عمر کے لحاظ سے طلبات چھانٹ سکتے ہیں۔",
  "يُعرض للمعلمين كنطاق عمر فقط — لا تاريخ ميلاد أبدًا. يساعد المعلمين على تصفية الوظائف حسب عمر المتعلم.",
  "仅以年龄段向导师显示——绝不显示出生日期。帮助导师按学习者年龄筛选职位。",
  "Ditunjukkan kepada tutor sebagai jalur umur sahaja — tidak pernah tarikh lahir. Ia membantu tutor menapis kerja mengikut umur pelajar."
 ],
 [
  "No open exceptions. Run reconciliation to re-check payments, invoices, payouts, webhooks and the ledger.",
  "کوئی کھلی خامی نہیں۔",
  "لا استثناءات مفتوحة. شغّل المطابقة لإعادة فحص المدفوعات والفواتير والدفعات وwebhooks والدفتر.",
  "没有开放的异常。运行对账重新检查付款、发票、支出、webhooks 和账本。",
  "Tiada pengecualian terbuka. Jalankan penyesuaian untuk menyemak semula pembayaran, invois, pembayaran keluar, webhook dan lejar."
 ],
 [
  "Oversight trends are for admin / CEO and department permission holders. The server refused this account:",
  "نگرانی رجحان ایڈمن / CEO اور شعبہ اجازت والوں کے لیے ہیں۔ سرور نے رد کیا:",
  "اتجاهات الإشراف للمسؤول/الرئيس التنفيذي وحاملي أذونات الأقسام. رفض الخادم هذا الحساب:",
  "监督趋势供管理员/CEO 和部门权限持有者。服务器拒绝了此账户：",
  "Trend pengawasan untuk pemegang kebenaran admin/CEO dan jabatan. Pelayan menolak akaun ini:"
 ],
 [
  "That person already owns an institute. One owned institute per account, so ownership cannot move to them.",
  "وہ شخص پہلے سے ایک ادارے کا مالک ہے۔",
  "ذلك الشخص يملك معهدًا بالفعل. معهد مملوك واحد لكل حساب، فلا يمكن نقل الملكية إليه.",
  "该人已拥有一家机构。每个账户一家拥有的机构，因此所有权无法转移给他们。",
  "Orang itu sudah memiliki institut. Satu institut dimiliki setiap akaun, jadi pemilikan tidak boleh berpindah kepada mereka."
 ],
 [
  "No provider configured — setup_required. Ingest fails closed until a provider and its Vault secret exist.",
  "کوئی provider نہیں — setup_required۔",
  "لا مزود مهيأ — setup_required. يفشل الإدخال مغلقًا حتى يوجد مزود وسر Vault الخاص به.",
  "未配置提供商——setup_required。在提供商及其 Vault 密钥存在前，摄入失败关闭。",
  "Tiada penyedia dikonfigurasi — setup_required. Pengambilan gagal tertutup sehingga penyedia dan rahsia Vault-nya wujud."
 ],
 [
  "Webhook posting is for finance permission holders (CEO sees aggregates). The server refused this account:",
  "یہ صفحہ finance اجازت والوں کے لیے ہے۔ سرور نے رد کیا:",
  "نشر webhook لحاملي إذن المالية (الرئيس التنفيذي يرى المجاميع). رفض الخادم هذا الحساب:",
  "Webhook 发布供财务权限持有者（CEO 看汇总）。服务器拒绝了此账户：",
  "Penyiaran webhook untuk pemegang kebenaran kewangan (CEO melihat agregat). Pelayan menolak akaun ini:"
 ],
 [
  "Maker/checker approvals, ledger, reconciliation and payout requests — record-only while payments are off.",
  "مالی منظوریاں، لیجر، مفاہمت اور ادائیگی درخواستیں۔",
  "موافقات الصانع/المدقق والدفتر والمطابقة وطلبات الدفع — للتسجيل فقط أثناء إيقاف المدفوعات.",
  "制作者/审核者批准、账本、对账和支出请求——付款关闭期间仅记录。",
  "Kelulusan pembuat/penyemak, lejar, penyesuaian dan permintaan pembayaran keluar — rekod sahaja semasa pembayaran dimatikan."
 ],
 [
  "Exact, locked lead price for every open requirement — before you apply. Academy jobs are never paid leads.",
  "ہر کھلی ضرورت کی اصل مقفل lead قیمت — درخواست سے پہلے۔ اکیڈمی کے کام کبھی paid leads نہیں۔",
  "سعر عميل محتمل دقيق ومقفل لكل متطلب مفتوح — قبل التقديم. وظائف الأكاديمية ليست عملاء مدفوعين أبدًا.",
  "每个开放需求的准确锁定线索价格——在您申请前。学院职位绝不是付费线索。",
  "Harga prospek tepat dan terkunci untuk setiap keperluan terbuka — sebelum anda memohon. Kerja akademi tidak pernah prospek berbayar."
 ],
 [
  "connection failed; a TURN relay may be needed on this network (setup_required), or use the Zoom/Meet link.",
  "کنکشن ناکام؛ TURN درکار ہو سکتا ہے۔",
  "فشل الاتصال؛ قد يلزم مرحّل TURN على هذه الشبكة (setup_required)، أو استخدم رابط Zoom/Meet.",
  "连接失败；此网络可能需要 TURN 中继 (setup_required)，或使用 Zoom/Meet 链接。",
  "sambungan gagal; geganti TURN mungkin diperlukan pada rangkaian ini (setup_required), atau gunakan pautan Zoom/Meet."
 ],
 [
  "Your browser sends Do Not Track, so nothing is collected from this browser regardless of the switch below.",
  "آپ کا براؤزر Do Not Track بھیجتا ہے، اس لیے اس براؤزر سے کچھ جمع نہیں ہوتا۔",
  "يرسل متصفحك Do Not Track، فلا يُجمع شيء من هذا المتصفح بغض النظر عن المفتاح أدناه.",
  "您的浏览器发送 Do Not Track，因此无论下方开关如何，都不会从此浏览器收集任何内容。",
  "Pelayar anda menghantar Do Not Track, jadi tiada dikumpul dari pelayar ini tanpa mengira suis di bawah."
 ],
 [
  "Free credits are spent earliest-expiry first, so credits close to expiring are used before protected ones.",
  "مفت کریڈٹ پہلے ختم ہونے والے پہلے استعمال ہوتے ہیں۔",
  "تُنفق الأرصدة المجانية الأقرب انتهاءً أولًا، فتُستخدم الأرصدة القريبة من الانتهاء قبل المحمية.",
  "免费积分按最早到期优先使用，因此接近到期的积分在受保护积分之前使用。",
  "Kredit percuma dibelanjakan tamat paling awal dahulu, jadi kredit hampir tamat digunakan sebelum yang dilindungi."
 ],
 [
  "Duplicate-account, suspicious-login and rate-limit flags for admin review. Flags only — no automatic bans.",
  "ایڈمن جائزے کے لیے نقل اکاؤنٹ، مشکوک لاگ اِن اور حد کے نشان۔ صرف نشان — خودکار پابندی نہیں۔",
  "علامات حساب مكرر وتسجيل دخول مشبوه وحد معدل لمراجعة المسؤول. علامات فقط — لا حظر تلقائي.",
  "供管理员审核的重复账户、可疑登录和速率限制标记。仅标记——无自动封禁。",
  "Bendera akaun berganda, log masuk mencurigakan dan had kadar untuk semakan admin. Bendera sahaja — tiada larangan automatik."
 ],
 [
  "You are not a member of any institute yet. Create an institute first, then come back to run group classes.",
  "آپ ابھی کسی ادارے کے رکن نہیں۔ پہلے ادارہ بنائیں۔",
  "لست عضوًا في أي معهد بعد. أنشئ معهدًا أولًا، ثم عد لتشغيل فصول جماعية.",
  "您尚未加入任何机构。先创建机构，然后回来运行团体课程。",
  "Anda belum ahli mana-mana institut. Cipta institut dahulu, kemudian kembali untuk menjalankan kelas kumpulan."
 ],
 [
  "Grant, revoke, grace/expiry sweep and lifecycle settings. Admin/finance only; CEO sees totals. No charges.",
  "عطا، منسوخی، رعایت/اختتام sweep اور ترتیبات۔ صرف ایڈمن/مالی؛ CEO مجموعہ دیکھتا ہے۔ کوئی چارج نہیں۔",
  "المنح والإلغاء ومسح السماح/الانتهاء وإعدادات دورة الحياة. المسؤول/المالية فقط؛ الرئيس التنفيذي يرى المجاميع. لا خصوم.",
  "授予、撤销、宽限/到期扫描和生命周期设置。仅管理员/财务；CEO 看总计。无收费。",
  "Pemberian, pembatalan, sapuan tangguh/tamat dan tetapan kitar hayat. Admin/kewangan sahaja; CEO melihat jumlah. Tiada caj."
 ],
 [
  "You teach this session: you can view the meeting link and mark attendance from the institute classes page.",
  "یہ سیشن آپ پڑھائیں گے۔",
  "تدرّس هذه الجلسة: يمكنك عرض رابط الاجتماع وتعليم الحضور من صفحة فصول المعهد.",
  "您教授此课次：可从机构课程页查看会议链接并标记出勤。",
  "Anda mengajar sesi ini: anda boleh melihat pautan mesyuarat dan menanda kehadiran dari halaman kelas institut."
 ],
 [
  "This applicant is no longer open (already accepted, declined or withdrawn), so it cannot be declined again.",
  "یہ درخواست اب کھلی نہیں رہی۔",
  "هذا المتقدم لم يعد مفتوحًا (قُبل أو رُفض أو سُحب بالفعل)، فلا يمكن رفضه مجددًا.",
  "此申请者不再开放（已接受、拒绝或撤回），因此无法再次拒绝。",
  "Pemohon ini tidak lagi terbuka (sudah diterima, ditolak atau ditarik), jadi tidak boleh ditolak lagi."
 ],
 [
  "Department oversight is for admin / CEO and department permission holders. The server refused this account:",
  "شعبہ نگرانی ایڈمن / CEO اور شعبہ اجازت والوں کے لیے ہے۔ سرور نے رد کیا:",
  "الإشراف على الأقسام للمسؤول/الرئيس التنفيذي وحاملي أذونات الأقسام. رفض الخادم هذا الحساب:",
  "部门监督供管理员/CEO 和部门权限持有者。服务器拒绝了此账户：",
  "Pengawasan jabatan untuk pemegang kebenaran admin/CEO dan jabatan. Pelayan menolak akaun ini:"
 ],
 [
  "No courses yet — create the first one below. It stays a draft until you submit it and an admin approves it.",
  "ابھی کوئی کورس نہیں — نیچے پہلا بنائیں۔ ایڈمن منظوری تک مسودہ رہے گا۔",
  "لا دورات بعد — أنشئ الأولى أدناه. تبقى مسودة حتى تقدمها ويوافق مسؤول.",
  "尚无课程——在下方创建第一个。在您提交且管理员批准前保持草稿。",
  "Belum ada kursus — cipta yang pertama di bawah. Ia kekal draf sehingga anda menghantar dan admin meluluskannya."
 ],
 [
  "Built-in 1-on-1 lesson room for Leresta-provider bookings. Zoom/Google Meet bookings keep their lesson link.",
  "بلٹ اِن کلاس روم۔",
  "غرفة درس فردية مدمجة لحجوزات مزود Leresta. حجوزات Zoom/Google Meet تحتفظ برابط درسها.",
  "Leresta 提供商预订的内置一对一课程室。Zoom/Google Meet 预订保留其课程链接。",
  "Bilik pelajaran 1-ke-1 terbina dalam untuk tempahan penyedia Leresta. Tempahan Zoom/Google Meet mengekalkan pautan pelajaran."
 ],
 [
  "Trial lesson offered by this tutor — terms are agreed with the tutor; Leresta does not promise a free trial.",
  "یہ استاد آزمائشی سبق دیتا ہے — شرائط استاد سے طے ہوں گی؛ Leresta مفت آزمائش کا وعدہ نہیں کرتا۔",
  "درس تجريبي يقدمه هذا المعلم — تُتفق الشروط مع المعلم؛ Leresta لا تعد بتجربة مجانية.",
  "此导师提供的试听课——条款与导师商定；Leresta 不承诺免费试听。",
  "Pelajaran percubaan ditawarkan tutor ini — terma dipersetujui dengan tutor; Leresta tidak menjanjikan percubaan percuma."
 ],
 [
  "Your account can decide proposals below but cannot propose (CEO is read-only apart from explicit approvals).",
  "آپ کا اکاؤنٹ فیصلہ کر سکتا ہے مگر تجویز نہیں (CEO صرف منظوری کے سوا read-only ہے)۔",
  "يمكن لحسابك البت في الاقتراحات أدناه لكن لا يمكنه الاقتراح (الرئيس التنفيذي قراءة فقط عدا الموافقات الصريحة).",
  "您的账户可决定下方提案但不能提案（CEO 除明确批准外为只读）。",
  "Akaun anda boleh memutuskan cadangan di bawah tetapi tidak boleh mencadangkan (CEO baca sahaja selain kelulusan eksplisit)."
 ],
 [
  "Signed-webhook inbox, immutable double-entry ledger and reconciliation — record-only while payments are OFF.",
  "دستخطی webhook، ناقابلِ تبدیلی لیجر اور مفاہمت — ادائیگی بند ہونے تک صرف ریکارڈ۔",
  "صندوق webhook موقّع ودفتر مزدوج القيد غير قابل للتغيير ومطابقة — للتسجيل فقط أثناء إيقاف المدفوعات.",
  "签名 webhook 收件箱、不可变的复式账本和对账——付款关闭期间仅记录。",
  "Peti masuk webhook bertandatangan, lejar dwi-masuk tidak boleh ubah dan penyesuaian — rekod sahaja semasa pembayaran DIMATIKAN."
 ],
 [
  "Create, submit and manage your institute/company courses and course requests. Admin review happens here too.",
  "اپنے ادارے/کمپنی کے کورسز اور درخواستیں بنائیں اور سنبھالیں۔ ایڈمن جائزہ بھی یہیں ہوتا ہے۔",
  "أنشئ وقدم وأدر دورات معهدك/شركتك وطلبات الدورات. مراجعة المسؤول تحدث هنا أيضًا.",
  "创建、提交和管理您的机构/公司课程和课程请求。管理员审核也在此进行。",
  "Cipta, hantar dan urus kursus dan permintaan kursus institut/syarikat anda. Semakan admin juga berlaku di sini."
 ],
 [
  "No plans yet — define your first package below. Your institute sets its own name, price and classes per week.",
  "ابھی کوئی پلان نہیں — نیچے پہلا پیکیج بنائیں۔",
  "لا خطط بعد — عرّف حزمتك الأولى أدناه. يحدد معهدك اسمه وسعره وفصوله أسبوعيًا.",
  "尚无计划——在下方定义您的第一个套餐。您的机构设定自己的名称、价格和每周课程数。",
  "Belum ada pelan — takrifkan pakej pertama anda di bawah. Institut anda menetapkan nama, harga dan kelas seminggu sendiri."
 ],
 [
  "CEO view: counts and ledger totals only. Affiliates, flags, rates and ledger rows are withheld by the server.",
  "CEO منظر: صرف مجموعے۔",
  "عرض الرئيس التنفيذي: أعداد ومجاميع دفتر فقط. الشركاء والعلامات والأسعار وصفوف الدفتر يحجبها الخادم.",
  "CEO 视图：仅计数和账本总计。联盟、标记、费率和账本行由服务器保留。",
  "Paparan CEO: kiraan dan jumlah lejar sahaja. Affiliate, bendera, kadar dan baris lejar ditahan pelayan."
 ],
 [
  "Not enough credits — offer not sent and no credits were taken. Claim daily free credits from the Credits page.",
  "کریڈٹ کافی نہیں — offer نہیں بھیجا گیا اور کوئی کریڈٹ نہیں کٹا۔",
  "أرصدة غير كافية — لم يُرسل العرض ولم تُؤخذ أرصدة. طالب بأرصدة مجانية يومية من صفحة الأرصدة.",
  "积分不足——报价未发送，未扣除积分。从积分页领取每日免费积分。",
  "Kredit tidak cukup — tawaran tidak dihantar dan tiada kredit diambil. Tuntut kredit percuma harian dari halaman Kredit."
 ],
 [
  "Marking a version current moves the previous current to deprecated. The only current version cannot be sunset.",
  "نیا کرنٹ پرانے کو ڈیپریکیٹڈ کر دیتا ہے۔ اکلوتا کرنٹ بند نہیں ہو سکتا۔",
  "تعليم إصدار حاليًا ينقل الحالي السابق إلى مهمل. الإصدار الحالي الوحيد لا يمكن إيقافه.",
  "将版本标记为当前会把先前当前版本移至已弃用。唯一当前版本不能停用。",
  "Menanda versi semasa memindahkan semasa sebelumnya kepada ditamatkan. Satu-satunya versi semasa tidak boleh ditamatkan."
 ],
 [
  "Market and safety switch for employer job listings: on/off, country allow/block lists, immediate safety pause.",
  "آجر ملازمت فہرستوں کے لیے مارکیٹ اور حفاظتی سوئچ۔",
  "مفتاح سوق وسلامة لقوائم وظائف أصحاب العمل: تشغيل/إيقاف، قوائم سماح/حظر بلدان، إيقاف سلامة فوري.",
  "雇主职位列表的市场和安全开关：开/关、国家允许/阻止列表、立即安全暂停。",
  "Suis pasaran dan keselamatan untuk penyenaraian kerja majikan: hidup/mati, senarai benarkan/sekat negara, jeda keselamatan segera."
 ],
 [
  "Some weekly lessons were skipped because they fall outside availability or on a holiday; the rest were created.",
  "کچھ ہفتہ وار کلاسز دستیابی سے باہر/چھٹی کی وجہ سے چھوڑ دی گئیں؛ باقی بن گئیں۔",
  "تُخطيت بعض الدروس الأسبوعية لأنها خارج التوفر أو في عطلة؛ أُنشئ الباقي.",
  "一些每周课程因在可用时间外或假期而跳过；其余已创建。",
  "Sesetengah pelajaran mingguan dilangkau kerana di luar ketersediaan atau cuti; yang lain dicipta."
 ],
 [
  "No attendance recorded yet. When your institute allocates you to a class session and marks it, it appears here.",
  "ابھی حاضری درج نہیں۔",
  "لا حضور مسجل بعد. عندما يخصصك معهدك لجلسة فصل ويعلّمها، تظهر هنا.",
  "尚无出勤记录。当您的机构将您分配到课程并标记时，会显示在此。",
  "Belum ada kehadiran direkod. Apabila institut anda memperuntukkan anda ke sesi kelas dan menandanya, ia muncul di sini."
 ],
 [
  "Subjects and languages: labels, categories, synonyms, order and activation — permission-gated and audit-logged.",
  "مضامین اور زبانیں: نام، زمرے، مترادف، ترتیب اور فعال/غیر فعال۔",
  "المواضيع واللغات: تسميات وفئات ومرادفات وترتيب وتفعيل — مقيدة بالأذونات ومسجلة تدقيقًا.",
  "科目和语言：标签、类别、同义词、顺序和激活——权限控制并记入审计。",
  "Subjek dan bahasa: label, kategori, sinonim, susunan dan pengaktifan — berpagar kebenaran dan direkod audit."
 ],
 [
  "Verified webhook events to record-only ledger journals — maker/checker, exactly once, auto-post OFF by default.",
  "تصدیق شدہ webhook سے ریکارڈ جرنل — maker/checker، ایک بار۔",
  "أحداث webhook موثقة إلى يوميات دفتر للتسجيل فقط — صانع/مدقق، مرة واحدة بالضبط، النشر التلقائي متوقف افتراضيًا.",
  "已验证 webhook 事件到仅记录账本日记——制作者/审核者、恰好一次、自动发布默认关闭。",
  "Peristiwa webhook disahkan ke jurnal lejar rekod sahaja — pembuat/penyemak, tepat sekali, siaran automatik DIMATIKAN secara lalai."
 ],
 [
  "25% lead-credit discount, no badge, standard listing (no search-ranking benefit), free leads + credits as above.",
  "25% لیڈ کریڈٹ رعایت، بیج نہیں، معیاری لسٹنگ (درجہ بندی کا فائدہ نہیں)، مفت لیڈز + کریڈٹ اوپر کے مطابق۔",
  "خصم 25% على أرصدة العملاء المحتملين، لا شارة، قائمة قياسية (لا ميزة ترتيب بحث)، عملاء مجانيون + أرصدة كما أعلاه.",
  "25% 线索积分折扣、无徽章、标准列表（无搜索排名优势）、免费线索 + 上述积分。",
  "Diskaun kredit prospek 25%, tiada lencana, penyenaraian standard (tiada manfaat kedudukan carian), prospek percuma + kredit seperti di atas."
 ],
 [
  "Clear all windows? Availability enforcement switches OFF and you are flagged “availability not set” in matching.",
  "تمام اوقات ختم کریں؟ نفاذ بند ہو جائے گا۔",
  "مسح كل النوافذ؟ يتوقف فرض التوفر وتُعلّم «التوفر غير معيّن» في المطابقة.",
  "清除所有时段？可用性强制将关闭，您在匹配中被标记为“未设置可用性”。",
  "Kosongkan semua tetingkap? Penguatkuasaan ketersediaan dimatikan dan anda dibendera “ketersediaan tidak ditetapkan” dalam pemadanan."
 ],
 [
  "Weekday and local times in your time zone below. No overnight windows; windows on the same day must not overlap.",
  "دن اور مقامی اوقات نیچے والے ٹائم زون میں۔ رات بھر والا وقت نہیں؛ ایک دن کے اوقات آپس میں نہ ٹکرائیں۔",
  "يوم الأسبوع والأوقات المحلية في منطقتك الزمنية أدناه. لا نوافذ ليلية؛ نوافذ اليوم نفسه يجب ألا تتداخل.",
  "下方时区的工作日和本地时间。无通宵时段；同一天的时段不得重叠。",
  "Hari minggu dan masa tempatan dalam zon masa anda di bawah. Tiada tetingkap bermalam; tetingkap hari sama tidak boleh bertindih."
 ],
 [
  "Seat request sent — the institute will approve, waitlist or decline it. See My enrollments. Nothing was charged.",
  "نشست کی درخواست بھیج دی گئی — ادارہ منظور، انتظار یا انکار کرے گا۔ کوئی چارج نہیں ہوا۔",
  "تم إرسال طلب مقعد — سيوافق المعهد أو ينتظر أو يرفض. انظر تسجيلاتي. لم يُخصم شيء.",
  "座位请求已发送——机构将批准、候补或拒绝。见我的报名。未收取费用。",
  "Permintaan tempat dihantar — institut akan meluluskan, senarai menunggu atau menolak. Lihat Pendaftaran saya. Tiada caj."
 ],
 [
  "Learner/tutor messages are also saved to your normal conversation; guardian observer messages stay in-class only.",
  "پیغامات گفتگو میں بھی محفوظ ہوتے ہیں۔",
  "تُحفظ رسائل المتعلم/المعلم أيضًا في محادثتك العادية؛ رسائل الوصي المراقب تبقى داخل الفصل فقط.",
  "学习者/导师消息也保存到您的普通对话；监护人观察者消息仅留在课堂内。",
  "Mesej pelajar/tutor juga disimpan ke perbualan biasa anda; mesej pemerhati penjaga kekal dalam kelas sahaja."
 ],
 [
  "No money is taken now: payments are not open yet. Sending a request costs nothing; the tutor accepts or declines.",
  "ابھی کوئی رقم نہیں لی جاتی: ادائیگیاں ابھی کھلی نہیں ہیں۔ درخواست بھیجنا مفت ہے؛ استاد قبول یا انکار کرے گا۔",
  "لا تُؤخذ أموال الآن: المدفوعات غير مفتوحة بعد. إرسال طلب لا يكلف شيئًا؛ يقبل المعلم أو يرفض.",
  "现在不收取资金：付款尚未开放。发送请求免费；导师接受或拒绝。",
  "Tiada wang diambil sekarang: pembayaran belum dibuka. Menghantar permintaan tidak berkos; tutor menerima atau menolak."
 ],
 [
  "Taxonomy management needs the taxonomy_manage (or platform_settings) permission. The server refused this account:",
  "ٹیکسونومی کے لیے taxonomy_manage اجازت چاہیے۔ سرور نے اس اکاؤنٹ کو رد کیا:",
  "إدارة التصنيف تحتاج إذن taxonomy_manage (أو platform_settings). رفض الخادم هذا الحساب:",
  "分类管理需要 taxonomy_manage（或 platform_settings）权限。服务器拒绝了此账户：",
  "Pengurusan taksonomi memerlukan kebenaran taxonomy_manage (atau platform_settings). Pelayan menolak akaun ini:"
 ],
 [
  "Employer jobs from switched-off markets are not shown here right now, and no jobs are invented to fill this page.",
  "بند مارکیٹوں کی آجر ملازمتیں اس وقت یہاں نہیں دکھائی جاتیں، اور اس صفحے کو بھرنے کے لیے کوئی فرضی ملازمت نہیں بنائی جاتی۔",
  "لا تُعرض وظائف أصحاب عمل الأسواق المتوقفة هنا الآن، ولا تُختلق وظائف لملء هذه الصفحة.",
  "已关闭市场的雇主职位目前不在此显示，也不会编造职位填满此页。",
  "Kerja majikan dari pasaran dimatikan tidak ditunjukkan di sini sekarang, dan tiada kerja direka untuk mengisi halaman ini."
 ],
 [
  "Maker/checker proposals for refunds, payouts and adjustments. Record-only while payments are OFF — no money moves.",
  "Refund، payout اور adjustment کی maker/checker تجاویز۔ ادائیگیاں بند ہونے پر صرف ریکارڈ — کوئی رقم نہیں چلتی۔",
  "اقتراحات صانع/مدقق للاستردادات والدفعات والتعديلات. للتسجيل فقط أثناء إيقاف المدفوعات — لا تتحرك أموال.",
  "退款、支出和调整的制作者/审核者提案。付款关闭期间仅记录——没有资金转移。",
  "Cadangan pembuat/penyemak untuk bayaran balik, pembayaran keluar dan pelarasan. Rekod sahaja semasa pembayaran DIMATIKAN — tiada wang bergerak."
 ],
 [
  "Download your own subscription, invoice, receipt, fee and credits summary. It contains no card or contact details.",
  "اپنا بلنگ خلاصہ ڈاؤن لوڈ کریں۔",
  "نزّل ملخص اشتراكك وفواتيرك وإيصالاتك ورسومك وأرصدتك. لا يحتوي تفاصيل بطاقة أو اتصال.",
  "下载您自己的订阅、发票、收据、费用和积分摘要。不含卡或联系方式。",
  "Muat turun ringkasan langganan, invois, resit, yuran dan kredit anda sendiri. Ia tiada butiran kad atau hubungan."
 ],
 [
  "Read by HR in the same scope only; edited by its author only; never shown to the candidate, tutor, finance or CEO.",
  "صرف اسی اسکوپ کے HR کے لیے۔",
  "يقرأها HR في النطاق نفسه فقط؛ يحررها مؤلفها فقط؛ لا تُعرض أبدًا للمرشح أو المعلم أو المالية أو الرئيس التنفيذي.",
  "仅同一范围的 HR 可读；仅作者可编辑；绝不向候选人、导师、财务或 CEO 显示。",
  "Dibaca HR dalam skop sama sahaja; disunting pengarangnya sahaja; tidak pernah ditunjukkan kepada calon, tutor, kewangan atau CEO."
 ],
 [
  "You do not belong to any organisation yet. Create an institute listing, or accept an invitation sent to your email.",
  "آپ ابھی کسی ادارے کے ممبر نہیں۔ ادارے کی فہرست بنائیں یا اپنی ای میل پر آئی دعوت قبول کریں۔",
  "لا تنتمي إلى أي مؤسسة بعد. أنشئ قائمة معهد، أو اقبل دعوة أُرسلت إلى بريدك.",
  "您尚未属于任何组织。创建机构列表，或接受发送到您邮箱的邀请。",
  "Anda belum tergolong mana-mana organisasi. Cipta penyenaraian institut, atau terima jemputan dihantar ke e-mel anda."
 ],
 [
  "Eligibility changed since assignment, so acceptance was refused. Please decline or ask the coordinator to reassign.",
  "اہلیت بدل گئی ہے، اس لیے قبول نہیں ہوا۔",
  "تغيرت الأهلية منذ التعيين، فرُفض القبول. يرجى الرفض أو اطلب من المنسق إعادة التعيين.",
  "自分配后资格已变化，因此拒绝接受。请拒绝或请协调员重新分配。",
  "Kelayakan berubah sejak penetapan, jadi penerimaan ditolak. Sila tolak atau minta penyelaras menetapkan semula."
 ],
 [
  "You can accept an applicant — that closes the job and schedules the lesson. No payment is taken (payments are off).",
  "آپ درخواست گزار قبول کر سکتے ہیں۔ ادائیگی بند ہے۔",
  "يمكنك قبول متقدم — يغلق ذلك الوظيفة ويجدول الدرس. لا يُؤخذ دفع (المدفوعات متوقفة).",
  "您可以接受申请者——这会关闭职位并安排课程。不收取付款（付款已关闭）。",
  "Anda boleh menerima pemohon — itu menutup kerja dan menjadualkan pelajaran. Tiada bayaran diambil (pembayaran dimatikan)."
 ],
 [
  "HR cannot read or change payments, settlements, ledger or payouts — the server refuses those queues for this scope.",
  "HR ادائیگی یا سیٹلمنٹ نہیں بدل سکتا۔",
  "لا يمكن لـ HR قراءة أو تغيير المدفوعات أو التسويات أو الدفتر أو الدفعات — يرفض الخادم تلك القوائم لهذا النطاق.",
  "HR 不能读取或更改付款、结算、账本或支出——服务器拒绝此范围的这些队列。",
  "HR tidak boleh membaca atau menukar pembayaran, penyelesaian, lejar atau pembayaran keluar — pelayan menolak giliran itu untuk skop ini."
 ],
 [
  "Finance cannot grant roles or staff scopes, and cannot open the HR queues — the server refuses both for this scope.",
  "Finance رول نہیں دے سکتا۔",
  "لا يمكن للمالية منح أدوار أو نطاقات موظفين، ولا فتح قوائم HR — يرفض الخادم كليهما لهذا النطاق.",
  "财务不能授予角色或员工范围，也不能打开 HR 队列——服务器拒绝此范围的两者。",
  "Kewangan tidak boleh memberikan peranan atau skop kakitangan, dan tidak boleh membuka giliran HR — pelayan menolak kedua-duanya untuk skop ini."
 ],
 [
  "The tutor marked themselves unavailable at that time, so the lesson was not accepted/scheduled. Choose another time.",
  "استاد نے اس وقت خود کو غیر دستیاب درج کیا ہے، اس لیے کلاس قبول/شیڈول نہیں ہوئی۔ دوسرا وقت چنیں۔",
  "علّم المعلم نفسه غير متاح في ذلك الوقت، فلم يُقبل/يُجدول الدرس. اختر وقتًا آخر.",
  "导师将自己标记为该时间不可用，因此课程未被接受/安排。请选择其他时间。",
  "Tutor menanda diri tidak tersedia pada masa itu, jadi pelajaran tidak diterima/dijadualkan. Pilih masa lain."
 ],
 [
  "Declining closes this application only. The job stays open, other applicants are untouched, and no payment is taken.",
  "انکار صرف یہ درخواست بند کرتا ہے۔ نوکری کھلی رہتی ہے اور کوئی ادائیگی نہیں لی جاتی۔",
  "الرفض يغلق هذا الطلب فقط. تبقى الوظيفة مفتوحة، والمتقدمون الآخرون دون مساس، ولا يُؤخذ دفع.",
  "拒绝仅关闭此申请。职位保持开放，其他申请者不受影响，不收取付款。",
  "Menolak menutup permohonan ini sahaja. Kerja kekal terbuka, pemohon lain tidak disentuh, dan tiada bayaran diambil."
 ],
 [
  "You are not a member of any institute/company yet. Create one first, then publish courses here after it is approved.",
  "آپ ابھی کسی ادارے/کمپنی کے رکن نہیں۔ پہلے ادارہ بنائیں، منظوری کے بعد یہاں کورس شائع کریں۔",
  "لست عضوًا في أي معهد/شركة بعد. أنشئ واحدًا أولًا، ثم انشر دورات هنا بعد اعتماده.",
  "您尚未加入任何机构/公司。先创建一个，批准后在此发布课程。",
  "Anda belum ahli mana-mana institut/syarikat. Cipta satu dahulu, kemudian terbitkan kursus di sini selepas diluluskan."
 ],
 [
  "You arrived via an affiliate link. If you just signed up, link your signup so the affiliate is credited (record-only).",
  "آپ ایفیلیٹ لنک سے آئے ہیں۔",
  "وصلت عبر رابط شريك تابع. إن سجلت للتو، اربط تسجيلك ليُحتسب للشريك (للتسجيل فقط).",
  "您通过联盟链接到达。如果刚注册，请关联您的注册以便联盟获得记入（仅记录）。",
  "Anda tiba melalui pautan affiliate. Jika baru mendaftar, pautkan pendaftaran anda supaya affiliate dikreditkan (rekod sahaja)."
 ],
 [
  "Accept this applicant? The job closes, other applicants are declined, and the lesson is scheduled. No payment is taken.",
  "اس درخواست گزار کو قبول کریں؟",
  "قبول هذا المتقدم؟ تُغلق الوظيفة، ويُرفض المتقدمون الآخرون، ويُجدول الدرس. لا يُؤخذ دفع.",
  "接受此申请者？职位关闭，其他申请者被拒绝，课程被安排。不收取付款。",
  "Terima pemohon ini? Kerja ditutup, pemohon lain ditolak, dan pelajaran dijadualkan. Tiada bayaran diambil."
 ],
 [
  "Real backup runs, staleness scheduler, managed incident, and verified-run recording. No backup is ever fabricated here.",
  "اصل backup runs، staleness scheduler، managed incident، اور verified run درج کرنا۔ یہاں کبھی جعلی backup نہیں بنایا جاتا۔",
  "تشغيلات نسخ احتياطي حقيقية، ومجدول قدم، وحادث مُدار، وتسجيل تشغيل موثق. لا يُختلق نسخ احتياطي هنا أبدًا.",
  "真实备份运行、陈旧调度器、受管事件和已验证运行记录。此处绝不伪造备份。",
  "Larian sandaran sebenar, penjadual lapuk, insiden terurus, dan rakaman larian disahkan. Tiada sandaran pernah direka di sini."
 ],
 [
  "No webhook events in the inbox — setup_required until a provider and its Vault secret exist and a receiver is deployed.",
  "Inbox خالی ہے — setup_required۔",
  "لا أحداث webhook في الصندوق — setup_required حتى يوجد مزود وسر Vault ومستقبل منشور.",
  "收件箱中无 webhook 事件——在提供商及其 Vault 密钥存在且接收器部署前为 setup_required。",
  "Tiada peristiwa webhook dalam peti masuk — setup_required sehingga penyedia dan rahsia Vault-nya wujud dan penerima digunakan."
 ],
 [
  "25% lead-credit discount at Starter; Pro adds the Premium badge + 50% lead-credit discount. No tier buys search ranking.",
  "Starter پر 25% لیڈ کریڈٹ رعایت؛ Pro میں Premium بیج + 50% لیڈ رعایت۔ کوئی درجہ تلاش کی درجہ بندی نہیں خریدتا۔",
  "خصم 25% على أرصدة العملاء عند Starter؛ Pro يضيف شارة Premium + خصم 50%. لا مستوى يشتري ترتيب البحث.",
  "Starter 享 25% 线索积分折扣；Pro 增加 Premium 徽章 + 50% 线索积分折扣。没有等级能购买搜索排名。",
  "Diskaun kredit prospek 25% di Starter; Pro menambah lencana Premium + diskaun kredit prospek 50%. Tiada peringkat membeli kedudukan carian."
 ],
 [
  "After that, a fresh quote is shown before you confirm — you are never charged a different price without seeing it first.",
  "اس کے بعد تصدیق سے پہلے نیا quote دکھایا جائے گا — دیکھے بغیر مختلف قیمت کبھی نہیں کٹے گی۔",
  "بعد ذلك، يُعرض عرض سعر جديد قبل التأكيد — لا تُخصم بسعر مختلف دون رؤيته أولًا أبدًا.",
  "之后，在您确认前显示新报价——您绝不会在未先看到的情况下被收取不同价格。",
  "Selepas itu, sebut harga baharu ditunjukkan sebelum anda mengesahkan — anda tidak pernah dicaj harga berbeza tanpa melihatnya dahulu."
 ],
 [
  "Only this institute's owner/manager/HR/coordinator and the assigned tutor can see this. Contact numbers are never shown.",
  "یہ صرف اس ادارے کی ٹیم اور مقرر استاد دیکھ سکتے ہیں۔ رابطہ نمبر کبھی نہیں دکھائے جاتے۔",
  "فقط مالك/مدير/HR/منسق هذا المعهد والمعلم المعيّن يمكنهم رؤية هذا. لا تُعرض أرقام الاتصال أبدًا.",
  "只有此机构的所有者/经理/HR/协调员和指定导师可查看。绝不显示联系电话。",
  "Hanya pemilik/pengurus/HR/penyelaras institut ini dan tutor ditetapkan boleh melihat ini. Nombor hubungan tidak pernah ditunjukkan."
 ],
 [
  "Create the actual secret in Supabase Vault under that reference name. Without it, ingest fails closed as setup_required.",
  "اصل secret Vault میں بنائیں؛ اس کے بغیر setup_required۔",
  "أنشئ السر الفعلي في Supabase Vault تحت اسم المرجع ذلك. بدونه، يفشل الإدخال مغلقًا كـ setup_required.",
  "在 Supabase Vault 中以该引用名创建实际密钥。没有它，摄入将以 setup_required 失败关闭。",
  "Cipta rahsia sebenar dalam Supabase Vault di bawah nama rujukan itu. Tanpanya, pengambilan gagal tertutup sebagai setup_required."
 ],
 [
  "Resolution hours must be at least the first-response hours. Changes apply to open cases immediately and are audit-logged.",
  "حل کے گھنٹے پہلے جواب سے کم نہیں ہو سکتے۔ تبدیلی کھلے کیسز پر فوراً لاگو ہوتی ہے۔",
  "يجب أن تكون ساعات الحل على الأقل ساعات الاستجابة الأولى. تنطبق التغييرات على الحالات المفتوحة فورًا وتُسجل تدقيقًا.",
  "解决小时数必须至少为首次响应小时数。更改立即适用于开放案例并记入审计。",
  "Jam penyelesaian mestilah sekurang-kurangnya jam respons pertama. Perubahan terpakai kes terbuka serta-merta dan direkod audit."
 ],
 [
  "a real backup provider/schedule is not connected yet. Run a real backup, then record it below with evidence and checksum.",
  "اصل backup provider/schedule ابھی جڑا نہیں ہے۔ اصل backup چلائیں، پھر نیچے evidence اور checksum کے ساتھ درج کریں۔",
  "مزود/جدول نسخ احتياطي حقيقي غير متصل بعد. شغّل نسخًا احتياطيًا حقيقيًا، ثم سجله أدناه بدليل ومجموع اختباري.",
  "真实备份提供商/计划尚未连接。运行真实备份，然后在下方附证据和校验和记录。",
  "penyedia/jadual sandaran sebenar belum disambungkan. Jalankan sandaran sebenar, kemudian rekodkannya di bawah dengan bukti dan checksum."
 ],
 [
  "Lessons cannot be rescheduled this close to the start under the current policy. Please contact the other party or support.",
  "موجودہ پالیسی کے تحت اتنے قریب وقت تبدیل نہیں ہو سکتا۔ دوسرے فریق یا سپورٹ سے رابطہ کریں۔",
  "لا يمكن إعادة جدولة الدروس بهذا القرب من البدء وفق السياسة الحالية. يرجى الاتصال بالطرف الآخر أو الدعم.",
  "根据当前政策，课程不能在如此接近开始时改期。请联系对方或支持。",
  "Pelajaran tidak boleh dijadualkan semula sedekat ini dengan permulaan bawah dasar semasa. Sila hubungi pihak lain atau sokongan."
 ],
 [
  "Two-person approval for commission, prices, markets and policy; aggregate-only export. Payments can never be enabled here.",
  "کمیشن، قیمت، مارکیٹ اور پالیسی کے لیے دو افراد کی منظوری؛ ادائیگی یہاں آن نہیں ہو سکتی۔",
  "موافقة شخصين على العمولة والأسعار والأسواق والسياسة؛ تصدير إجمالي فقط. لا يمكن تفعيل المدفوعات هنا أبدًا.",
  "佣金、价格、市场和政策的双人批准；仅汇总导出。此处绝不能启用付款。",
  "Kelulusan dua orang untuk komisen, harga, pasaran dan dasar; eksport agregat sahaja. Pembayaran tidak pernah boleh dihidupkan di sini."
 ],
 [
  "Recruitment, interviews, coordinator assignments, replacements and attendance exceptions. No payments or settlement access.",
  "بھرتی، انٹرویو، کوآرڈینیٹر، تبدیلی اور حاضری۔",
  "التوظيف والمقابلات وتعيينات المنسق والاستبدالات واستثناءات الحضور. لا وصول للمدفوعات أو التسوية.",
  "招聘、面试、协调员分配、替换和出勤例外。无付款或结算访问。",
  "Pengambilan, temu duga, penetapan penyelaras, penggantian dan pengecualian kehadiran. Tiada akses pembayaran atau penyelesaian."
 ],
 [
  "This section is for HR-scope staff, institute HR members and admins (CEO sees aggregates). The server refused this account:",
  "سرور نے اس اکاؤنٹ کو رد کیا:",
  "هذا القسم لموظفي نطاق HR وأعضاء HR المعهد والمسؤولين (الرئيس التنفيذي يرى المجاميع). رفض الخادم هذا الحساب:",
  "此部分供 HR 范围员工、机构 HR 成员和管理员（CEO 看汇总）。服务器拒绝了此账户：",
  "Bahagian ini untuk kakitangan skop HR, ahli HR institut dan admin (CEO melihat agregat). Pelayan menolak akaun ini:"
 ],
 [
  "Finance access only — this is enforced by the database (finance_read permission). Ask a super admin to grant a finance role.",
  "یہ صرف مالی رسائی والوں کے لیے ہے — ڈیٹا بیس نافذ کرتا ہے۔ سپر ایڈمن سے مالی کردار مانگیں۔",
  "وصول المالية فقط — يفرضه قاعدة البيانات (إذن finance_read). اطلب من مسؤول أعلى منح دور مالية.",
  "仅财务访问——由数据库强制执行（finance_read 权限）。请超级管理员授予财务角色。",
  "Akses kewangan sahaja — dikuatkuasakan pangkalan data (kebenaran finance_read). Minta super admin memberikan peranan kewangan."
 ],
 [
  "Children have no separate billing account — subscription, payment-due and credits above are this guardian account's records.",
  "بچوں کا الگ بلنگ اکاؤنٹ نہیں — سبسکرپشن وغیرہ اسی سرپرست اکاؤنٹ کے ریکارڈ ہیں۔",
  "لا حساب فوترة منفصل للأطفال — الاشتراك والمستحق والأرصدة أعلاه سجلات حساب الوصي هذا.",
  "儿童没有单独账单账户——上方订阅、应付款和积分是此监护人账户的记录。",
  "Kanak-kanak tiada akaun pengebilan berasingan — langganan, bayaran perlu dan kredit di atas ialah rekod akaun penjaga ini."
 ],
 [
  "Breached cases also escalate automatically every 15 minutes (priority rises one level, admins and the assignee are notified).",
  "Breach کیسز ہر 15 منٹ میں خودکار escalate ہوتے ہیں۔",
  "تتصعد الحالات المخترقة أيضًا تلقائيًا كل 15 دقيقة (ترتفع الأولوية مستوى، ويُبلّغ المسؤولون والمكلّف).",
  "违约案例也每 15 分钟自动升级（优先级提高一级，管理员和受托人收到通知）。",
  "Kes dilanggar juga meningkat automatik setiap 15 minit (keutamaan naik satu tahap, admin dan penerima tugas dimaklumkan)."
 ],
 [
  "Recording is OFF by default and is never captured or stored at present, even if both sides consent (consent is only recorded).",
  "ریکارڈنگ بند ہے اور محفوظ نہیں ہوتی۔",
  "التسجيل متوقف افتراضيًا ولا يُلتقط أو يُخزن حاليًا أبدًا، حتى لو وافق الطرفان (تُسجل الموافقة فقط).",
  "录制默认关闭，目前绝不捕获或存储，即使双方同意（仅记录同意）。",
  "Rakaman DIMATIKAN secara lalai dan tidak pernah ditangkap atau disimpan sekarang, walaupun kedua-dua pihak bersetuju (persetujuan hanya direkodkan)."
 ],
 [
  "Tell us where you will share Leresta. An admin reviews every application. While the program is off, no commission is promised.",
  "بتائیں آپ Leresta کہاں شیئر کریں گے۔ ہر درخواست admin دیکھتا ہے۔",
  "أخبرنا أين ستشارك Leresta. يراجع مسؤول كل طلب. أثناء إيقاف البرنامج، لا تُعد عمولة.",
  "告诉我们您将在何处分享 Leresta。管理员审核每个申请。计划关闭期间，不承诺佣金。",
  "Beritahu kami di mana anda akan berkongsi Leresta. Admin menyemak setiap permohonan. Semasa program dimatikan, tiada komisen dijanjikan."
 ],
 [
  "Submitting only creates a pending proposal. It needs a different checker's approval, and while payments are OFF nothing is paid.",
  "جمع کرنے سے صرف زیر التواء تجویز بنتی ہے۔ کسی دوسرے checker کی منظوری لازم ہے، اور ادائیگیاں بند ہونے پر کچھ ادا نہیں ہوتا۔",
  "التقديم ينشئ اقتراحًا معلقًا فقط. يحتاج موافقة مدقق مختلف، وأثناء إيقاف المدفوعات لا يُدفع شيء.",
  "提交仅创建待处理提案。需要不同审核者批准，付款关闭期间不支付任何费用。",
  "Menghantar hanya mencipta cadangan menunggu. Ia memerlukan kelulusan penyemak berbeza, dan semasa pembayaran DIMATIKAN tiada dibayar."
 ],
 [
  "Export jobs need the admin_export permission (sensitive lists also need admin_export_sensitive). The server refused this account:",
  "ایکسپورٹ جابز کے لیے admin_export اجازت چاہیے۔ سرور نے اس اکاؤنٹ کو رد کیا:",
  "مهام التصدير تحتاج إذن admin_export (القوائم الحساسة تحتاج أيضًا admin_export_sensitive). رفض الخادم هذا الحساب:",
  "导出任务需要 admin_export 权限（敏感列表还需 admin_export_sensitive）。服务器拒绝了此账户：",
  "Kerja eksport memerlukan kebenaran admin_export (senarai sensitif juga memerlukan admin_export_sensitive). Pelayan menolak akaun ini:"
 ],
 [
  "You can see it because you are its owner or an admin. Visitors cannot see this profile while its employer market is switched off.",
  "آپ اسے اس لیے دیکھ سکتے ہیں کہ آپ اس کے مالک یا ایڈمن ہیں۔ جب تک اس کی آجر مارکیٹ بند ہے، زائرین یہ پروفائل نہیں دیکھ سکتے۔",
  "يمكنك رؤيته لأنك مالكه أو مسؤول. لا يمكن للزوار رؤية هذا الملف أثناء إيقاف سوق صاحب العمل.",
  "您可查看因为您是其所有者或管理员。雇主市场关闭期间访客无法看到此资料。",
  "Anda boleh melihatnya kerana anda pemiliknya atau admin. Pelawat tidak boleh melihat profil ini semasa pasaran majikannya dimatikan."
 ],
 [
  "No learners allocated yet. Use Allocate learners — only active enrollments are allocated; paused seats are held but not allocated.",
  "ابھی کوئی طالب علم شامل نہیں۔",
  "لا متعلمون مخصصون بعد. استخدم تخصيص المتعلمين — تُخصص التسجيلات النشطة فقط؛ المقاعد المتوقفة محتجزة غير مخصصة.",
  "尚无分配的学习者。使用分配学习者——仅分配活跃报名；暂停座位保留但不分配。",
  "Belum ada pelajar diperuntukkan. Gunakan Peruntukkan pelajar — hanya pendaftaran aktif diperuntukkan; tempat dijeda dipegang tetapi tidak diperuntukkan."
 ],
 [
  "Day/week department trends, previous-period comparison, per-staff workload and permissioned export — read-only, real records only.",
  "روزانہ/ہفتہ وار شعبہ رجحان، پچھلی مدت موازنہ، فی عملہ بوجھ اور اجازت والی برآمد — صرف دیکھنا، اصل ریکارڈ۔",
  "اتجاهات أقسام يوم/أسبوع، ومقارنة فترة سابقة، وعبء كل موظف وتصدير بإذن — قراءة فقط، سجلات حقيقية فقط.",
  "日/周部门趋势、上一期间比较、每位员工工作量和经许可导出——只读，仅真实记录。",
  "Trend jabatan hari/minggu, perbandingan tempoh sebelumnya, beban kerja setiap kakitangan dan eksport berkebenaran — baca sahaja, rekod sebenar sahaja."
 ],
 [
  "Record-only: the institute is notified inside Leresta. No contact details are shared and no money is taken while payments are OFF.",
  "صرف ریکارڈ: ادارے کو Leresta کے اندر اطلاع ملتی ہے۔ رابطہ تفصیلات نہیں دی جاتیں اور ادائیگی بند ہونے تک رقم نہیں لی جاتی۔",
  "للسجل فقط: يُبلَّغ المعهد داخل Leresta. لا تُشارك بيانات الاتصال ولا يُؤخذ مال بينما المدفوعات متوقفة.",
  "仅记录：机构会在 Leresta 内收到通知。付款关闭期间不分享联系方式，也不收取费用。",
  "Rekod sahaja: institut dimaklumkan dalam Leresta. Butiran hubungan tidak dikongsi dan tiada wang diambil semasa pembayaran DIMATIKAN."
 ],
 [
  "Admin read-only view of one learner's billing. Actions are disabled here; the learner controls cancel/resume on their own account.",
  "ایڈمن صرف مطالعہ منظر۔",
  "عرض مسؤول للقراءة فقط لفوترة متعلم واحد. الإجراءات معطلة هنا؛ يتحكم المتعلم في الإلغاء/الاستئناف في حسابه.",
  "管理员对一位学习者账单的只读视图。此处操作已禁用；学习者在自己账户控制取消/恢复。",
  "Paparan admin baca sahaja pengebilan seorang pelajar. Tindakan dilumpuhkan di sini; pelajar mengawal batal/sambung pada akaun sendiri."
 ],
 [
  "Share Leresta with your audience. Record-only while the program is off — no commission is promised until the owner approves a rate.",
  "اپنے سامعین کے ساتھ Leresta شیئر کریں۔",
  "شارك Leresta مع جمهورك. للتسجيل فقط أثناء إيقاف البرنامج — لا تُعد عمولة حتى يوافق المالك على معدل.",
  "与您的受众分享 Leresta。计划关闭期间仅记录——所有者批准费率前不承诺佣金。",
  "Kongsi Leresta dengan penonton anda. Rekod sahaja semasa program dimatikan — tiada komisen dijanjikan sehingga pemilik meluluskan kadar."
 ],
 [
  "No open group class is linked to this course yet. You can still express interest above and the institute will reply inside Leresta.",
  "ابھی اس کورس سے کوئی کھلی گروپ کلاس منسلک نہیں۔ اوپر دلچسپی ظاہر کریں، ادارہ Leresta کے اندر جواب دے گا۔",
  "لا فصل جماعي مفتوح مرتبط بهذه الدورة بعد. يمكنك إبداء الاهتمام أعلاه وسيرد المعهد داخل Leresta.",
  "尚无开放团体课程与此课程关联。您仍可在上方表示兴趣，机构将在 Leresta 内回复。",
  "Tiada kelas kumpulan terbuka dipautkan ke kursus ini lagi. Anda masih boleh menyatakan minat di atas dan institut akan membalas dalam Leresta."
 ],
 [
  "Reports and tickets in one queue: priority, SLA due times, assignment, evidence references, escalation and resolution with a reason.",
  "رپورٹس اور ٹکٹ ایک قطار میں: ترجیح، SLA وقت، تفویض، ثبوت حوالے، escalation اور وجہ کے ساتھ حل۔",
  "تقارير وتذاكر في قائمة واحدة: أولوية، أوقات استحقاق SLA، تعيين، مراجع أدلة، تصعيد وحل بسبب.",
  "报告和工单在一个队列：优先级、SLA 到期时间、分配、证据引用、升级和附理由解决。",
  "Laporan dan tiket dalam satu giliran: keutamaan, masa tamat SLA, penetapan, rujukan bukti, eskalasi dan penyelesaian dengan sebab."
 ],
 [
  "References only, and only for records involving a party to this case. Private identity/qualification documents can never be attached.",
  "صرف حوالے، اور صرف اس کیس سے متعلق ریکارڈ۔ نجی شناختی دستاویزات کبھی منسلک نہیں ہو سکتیں۔",
  "مراجع فقط، وفقط لسجلات تشمل طرفًا في هذه الحالة. لا يمكن إرفاق مستندات هوية/مؤهلات خاصة أبدًا.",
  "仅引用，且仅涉及此案例一方的记录。绝不能附上私人身份/资格文件。",
  "Rujukan sahaja, dan hanya untuk rekod melibatkan pihak kes ini. Dokumen identiti/kelayakan peribadi tidak pernah boleh dilampirkan."
 ],
 [
  "Payments are OFF and nothing here moves money. These are mismatches/ages over Leresta records to investigate, not charges or payouts.",
  "ادائیگی بند ہے اور یہاں رقم نہیں چلتی۔ یہ ریکارڈ کے فرق ہیں جن کی جانچ درکار ہے۔",
  "المدفوعات متوقفة ولا شيء هنا يحرك أموالًا. هذه عدم تطابقات/أعمار على سجلات Leresta للتحقيق، لا خصوم أو دفعات.",
  "付款已关闭，此处无任何资金转移。这些是 Leresta 记录的不匹配/账龄供调查，不是收费或支出。",
  "Pembayaran DIMATIKAN dan tiada di sini menggerakkan wang. Ini ketidakpadanan/umur atas rekod Leresta untuk disiasat, bukan caj atau pembayaran keluar."
 ],
 [
  "CEO view: totals and counts only. Events, requests, rules and journal lines need a finance permission and are withheld by the server.",
  "CEO منظر: صرف مجموعے۔ تفصیل کے لیے finance اجازت درکار ہے۔",
  "عرض الرئيس التنفيذي: مجاميع وأعداد فقط. الأحداث والطلبات والقواعد وسطور اليومية تحتاج إذن مالية ويحجبها الخادم.",
  "CEO 视图：仅总计和计数。事件、请求、规则和日记行需要财务权限，由服务器保留。",
  "Paparan CEO: jumlah dan kiraan sahaja. Peristiwa, permintaan, peraturan dan baris jurnal memerlukan kebenaran kewangan dan ditahan pelayan."
 ],
 [
  "Versioned dynamic lead pricing: base/min/max, age, demand, budget band and optional subject scarcity, with low-response free fallback.",
  "Version شدہ dynamic lead pricing: base/min/max، عمر، مانگ، بجٹ درجہ اور اختیاری مضمون کمی، کم جواب مفت fallback کے ساتھ۔",
  "تسعير عملاء محتملين ديناميكي بإصدارات: أساس/أدنى/أقصى، عمر، طلب، نطاق ميزانية وندرة موضوع اختيارية، مع بديل مجاني لانخفاض الاستجابة.",
  "版本化动态线索定价：基础/最低/最高、账龄、需求、预算段和可选科目稀缺，附低响应免费备选。",
  "Harga prospek dinamik berversi: asas/min/maks, umur, permintaan, jalur bajet dan kekurangan subjek pilihan, dengan sandaran percuma respons rendah."
 ],
 [
  "Switched ON by admin. Rooms open 15 minutes before to 30 minutes after each lesson, for the learner, tutor and guardian observer only.",
  "آن ہے۔",
  "فعّله المسؤول. تفتح الغرف 15 دقيقة قبل إلى 30 دقيقة بعد كل درس، للمتعلم والمعلم والوصي المراقب فقط.",
  "管理员已开启。房间在每节课前 15 分钟至后 30 分钟开放，仅供学习者、导师和监护人观察者。",
  "Dihidupkan admin. Bilik dibuka 15 minit sebelum hingga 30 minit selepas setiap pelajaran, untuk pelajar, tutor dan pemerhati penjaga sahaja."
 ],
 [
  "Every organisation you own or belong to, with context switching. One organisation never sees another's jobs, applicants, notes or team.",
  "ہر ادارہ جس کے آپ مالک یا ممبر ہیں۔ ایک ادارہ دوسرے کا ڈیٹا نہیں دیکھتا۔",
  "كل مؤسسة تملكها أو تنتمي إليها، مع تبديل السياق. مؤسسة لا ترى وظائف أخرى أو متقدميها أو ملاحظاتها أو فريقها أبدًا.",
  "您拥有或属于的每个组织，可切换上下文。一个组织绝不看另一个的职位、申请者、备注或团队。",
  "Setiap organisasi anda miliki atau sertai, dengan penukaran konteks. Satu organisasi tidak pernah melihat kerja, pemohon, nota atau pasukan lain."
 ],
 [
  "Export is not permitted for this list on your account (separate permission; sensitive lists need the extra one). The server will refuse.",
  "آپ کے اکاؤنٹ کو اس فہرست کا ایکسپورٹ اجازت نہیں؛ سرور رد کرے گا۔",
  "التصدير غير مسموح لهذه القائمة في حسابك (إذن منفصل؛ القوائم الحساسة تحتاج الإضافي). سيرفض الخادم.",
  "您的账户不允许导出此列表（单独权限；敏感列表需要额外权限）。服务器将拒绝。",
  "Eksport tidak dibenarkan untuk senarai ini pada akaun anda (kebenaran berasingan; senarai sensitif memerlukan tambahan). Pelayan akan menolak."
 ],
 [
  "You are one of the substitutes teaching this session: you can view the meeting link and mark attendance from the institute classes page.",
  "آپ اس سیشن کے متبادل اساتذہ میں سے ایک ہیں۔",
  "أنت أحد البدلاء الذين يدرّسون هذه الجلسة: يمكنك عرض رابط الاجتماع وتعليم الحضور من صفحة فصول المعهد.",
  "您是教授此课次的代课老师之一：可从机构课程页查看会议链接并标记出勤。",
  "Anda salah seorang pengganti mengajar sesi ini: anda boleh melihat pautan mesyuarat dan menanda kehadiran dari halaman kelas institut."
 ],
 [
  "Saving an approved course sends it back to admin review before it is public again. No phone, email or address belongs in the description.",
  "منظور شدہ کورس محفوظ کرنے سے وہ دوبارہ ایڈمن جائزے میں جاتا ہے۔ تفصیل میں فون، ای میل یا پتہ نہ لکھیں۔",
  "حفظ دورة معتمدة يعيدها لمراجعة المسؤول قبل أن تصبح عامة مجددًا. لا هاتف أو بريد أو عنوان في الوصف.",
  "保存已批准课程会将其送回管理员审核，然后才再次公开。描述中不应有电话、邮箱或地址。",
  "Menyimpan kursus diluluskan menghantarnya kembali ke semakan admin sebelum awam semula. Tiada telefon, e-mel atau alamat dalam penerangan."
 ],
 [
  "The Leresta classroom is not switched on yet (admin setting, default off). Use the Zoom/Google Meet link on your booking if one was added.",
  "Leresta کلاس روم ابھی آن نہیں ہے۔",
  "فصل Leresta غير مفعّل بعد (إعداد مسؤول، متوقف افتراضيًا). استخدم رابط Zoom/Google Meet في حجزك إن أُضيف.",
  "Leresta 课堂尚未开启（管理员设置，默认关闭）。如已添加，使用预订中的 Zoom/Google Meet 链接。",
  "Bilik darjah Leresta belum dihidupkan (tetapan admin, lalai mati). Gunakan pautan Zoom/Google Meet pada tempahan jika ditambah."
 ],
 [
  "Safety-paused: employer jobs are hidden publicly, cannot be published and cannot receive applications. Drafts and closing jobs still work.",
  "حفاظتی توقف: آجر کی ملازمتیں عوامی طور پر چھپی ہیں، شائع نہیں ہو سکتیں اور درخواستیں نہیں لے سکتیں۔",
  "إيقاف سلامة: وظائف أصحاب العمل مخفية علنًا، لا يمكن نشرها ولا تلقي طلبات. المسودات وإغلاق الوظائف يعملان.",
  "安全暂停：雇主职位公开隐藏，无法发布和接收申请。草稿和关闭职位仍可用。",
  "Dijeda keselamatan: kerja majikan tersembunyi awam, tidak boleh diterbitkan dan tidak boleh menerima permohonan. Draf dan menutup kerja masih berfungsi."
 ],
 [
  "Copyright reports, suspend/restore with reason, refund-request records and the royalty percent. Payments OFF: record-only, no money moves.",
  "کاپی رائٹ رپورٹس، وجہ کے ساتھ معطلی/بحالی، ریفنڈ ریکارڈ اور رائلٹی فیصد۔ ادائیگیاں بند: صرف ریکارڈ۔",
  "تقارير حقوق نشر، إيقاف/استعادة بسبب، سجلات طلب استرداد ونسبة العائد. المدفوعات متوقفة: للتسجيل فقط، لا تتحرك أموال.",
  "版权报告、附理由暂停/恢复、退款请求记录和版税百分比。付款关闭：仅记录，没有资金转移。",
  "Laporan hak cipta, gantung/pulih dengan sebab, rekod permintaan bayaran balik dan peratus royalti. Pembayaran DIMATIKAN: rekod sahaja, tiada wang bergerak."
 ],
 [
  "Approval ages, support times, complaint queue, tutor performance, reconciliation exceptions and enrollments — read-only, real records only.",
  "منظوری عمر، سپورٹ وقت، شکایت قطار، استاد کارکردگی، مفاہمت اور داخلے — صرف دیکھنا، اصل ریکارڈ۔",
  "أعمار الموافقة، أوقات الدعم، قائمة الشكاوى، أداء المعلم، استثناءات المطابقة والتسجيلات — قراءة فقط، سجلات حقيقية فقط.",
  "批准账龄、支持时间、投诉队列、导师表现、对账异常和报名——只读，仅真实记录。",
  "Umur kelulusan, masa sokongan, giliran aduan, prestasi tutor, pengecualian penyesuaian dan pendaftaran — baca sahaja, rekod sebenar sahaja."
 ],
 [
  "Institute profiles from switched-off markets are not shown publicly right now; an institute owner or admin can still see their own profile.",
  "بند مارکیٹوں کے اداروں کے پروفائلز اس وقت عوامی طور پر نہیں دکھائے جاتے؛ ادارے کا مالک یا ایڈمن اپنا پروفائل پھر بھی دیکھ سکتا ہے۔",
  "ملفات معاهد الأسواق المتوقفة لا تُعرض علنًا الآن؛ مالك المعهد أو المسؤول يمكنه رؤية ملفه.",
  "已关闭市场的机构资料目前不公开显示；机构所有者或管理员仍可看自己的资料。",
  "Profil institut dari pasaran dimatikan tidak ditunjukkan awam sekarang; pemilik institut atau admin masih boleh melihat profil sendiri."
 ],
 [
  "Not switched on yet (admin setting, default off). Zoom/Google Meet lessons are unaffected — join those from the lesson link on your booking.",
  "ابھی آن نہیں ہے۔ Zoom/Google Meet متاثر نہیں۔",
  "غير مفعّل بعد (إعداد مسؤول، متوقف افتراضيًا). دروس Zoom/Google Meet غير متأثرة — انضم إليها من رابط الدرس في حجزك.",
  "尚未开启（管理员设置，默认关闭）。Zoom/Google Meet 课程不受影响——从预订课程链接加入。",
  "Belum dihidupkan (tetapan admin, lalai mati). Pelajaran Zoom/Google Meet tidak terjejas — sertainya dari pautan pelajaran pada tempahan anda."
 ],
 [
  "Built-in admin only. Dry-run first: history-protected rows (e.g. a requirement with a booking) are skipped and counted, never force-deleted.",
  "صرف بلٹ اِن ایڈمن۔ پہلے آزمائشی چلائیں؛ تاریخ سے جڑے ریکارڈ چھوڑ دیے جاتے ہیں۔",
  "المسؤول المدمج فقط. تجربة جافة أولًا: الصفوف المحمية بالتاريخ (مثل متطلب بحجز) تُتخطى وتُحسب، لا تُحذف قسرًا أبدًا.",
  "仅内置管理员。先试运行：受历史保护的行（如带预订的需求）跳过并计数，绝不强制删除。",
  "Admin terbina dalam sahaja. Larian kering dahulu: baris dilindungi sejarah (cth. keperluan dengan tempahan) dilangkau dan dikira, tidak pernah dipadam paksa."
 ],
 [
  "New and edited requirements waiting for review. Approve publishes back to its previous status; reject needs a reason and notifies the owner.",
  "نئی اور بدلی ہوئی طلبات جائزے کی منتظر ہیں۔",
  "متطلبات جديدة ومعدلة بانتظار المراجعة. الموافقة تنشر إلى حالتها السابقة؛ الرفض يحتاج سببًا ويُبلغ المالك.",
  "等待审核的新需求和已编辑需求。批准发布回先前状态；拒绝需要理由并通知所有者。",
  "Keperluan baharu dan disunting menunggu semakan. Kelulusan menerbitkan kembali status sebelumnya; penolakan memerlukan sebab dan memaklumkan pemilik."
 ],
 [
  "Your group-class enrollments. Pausing holds your seat. Renewal only extends the recorded period — no payment is taken while payments are off.",
  "آپ کے گروپ کلاس داخلے۔ روکنے سے نشست محفوظ رہتی ہے۔ تجدید صرف ریکارڈ بڑھاتی ہے — ادائیگی نہیں لی جاتی۔",
  "تسجيلات فصلك الجماعي. الإيقاف يحتجز مقعدك. التجديد يمدد الفترة المسجلة فقط — لا يُؤخذ دفع أثناء إيقاف المدفوعات.",
  "您的团体课程报名。暂停保留座位。续订仅延长记录期间——付款关闭期间不收取付款。",
  "Pendaftaran kelas kumpulan anda. Menjeda memegang tempat anda. Pembaharuan hanya memanjangkan tempoh direkod — tiada bayaran diambil semasa pembayaran dimatikan."
 ],
 [
  "Online only while home tuition is off. Opening a class needs an approved institute. No payment is taken from learners while payments are off.",
  "ہوم ٹیوشن بند ہونے تک صرف آن لائن۔ کلاس کھولنے کے لیے منظور شدہ ادارہ چاہیے۔",
  "عبر الإنترنت فقط أثناء إيقاف الدروس المنزلية. فتح فصل يحتاج معهدًا معتمدًا. لا يُؤخذ دفع من المتعلمين أثناء إيقاف المدفوعات.",
  "家庭辅导关闭期间仅在线。开课需要已批准机构。付款关闭期间不向学习者收取付款。",
  "Dalam talian sahaja semasa tuisyen rumah dimatikan. Membuka kelas memerlukan institut diluluskan. Tiada bayaran diambil dari pelajar semasa pembayaran dimatikan."
 ],
 [
  "Fees are recorded only while payments are OFF — nothing is charged. Teacher-missed lessons always give a make-up class or credit, never a fee.",
  "ادائیگی بند ہونے تک فیس صرف درج ہوتی ہے — کچھ وصول نہیں ہوتا۔ استاد کی چھوٹی کلاس پر ہمیشہ متبادل کلاس یا کریڈٹ ملتا ہے، فیس کبھی نہیں۔",
  "تُسجل الرسوم فقط أثناء إيقاف المدفوعات — لا يُخصم شيء. دروس غياب المعلم تعطي دائمًا حصة تعويضية أو رصيدًا، لا رسوم أبدًا.",
  "付款关闭期间费用仅记录——不收取任何费用。教师缺课始终给予补课或抵免，绝不收费。",
  "Yuran direkod sahaja semasa pembayaran DIMATIKAN — tiada dicaj. Pelajaran guru terlepas sentiasa memberi kelas ganti atau kredit, tidak pernah yuran."
 ],
 [
  "Window by lesson start. A dash means no finished bookings/reviews in the window — it is not 0%. Cancelled shows total (by tutor / by learner).",
  "مدت سبق کے آغاز سے۔ ڈیش کا مطلب کوئی مکمل بکنگ نہیں — یہ 0% نہیں۔",
  "النافذة حسب بدء الدرس. الشرطة تعني لا حجوزات/مراجعات منتهية في النافذة — ليست 0%. الملغاة تعرض المجموع (حسب المعلم/المتعلم).",
  "按课程开始的时段。破折号表示时段内无已完成预订/评价——不是 0%。已取消显示总计（按导师/学习者）。",
  "Tetingkap mengikut permulaan pelajaran. Sengkang bermakna tiada tempahan/ulasan selesai dalam tetingkap — bukan 0%. Dibatalkan menunjukkan jumlah (mengikut tutor/pelajar)."
 ],
 [
  "CEO view: totals and counts only. Journal lines, webhook events and exception detail need a finance permission and are withheld by the server.",
  "CEO منظر: صرف مجموعے۔ تفصیل کے لیے finance اجازت درکار ہے۔",
  "عرض الرئيس التنفيذي: مجاميع وأعداد فقط. سطور اليومية وأحداث webhook وتفاصيل الاستثناء تحتاج إذن مالية ويحجبها الخادم.",
  "CEO 视图：仅总计和计数。日记行、webhook 事件和异常详情需要财务权限，由服务器保留。",
  "Paparan CEO: jumlah dan kiraan sahaja. Baris jurnal, peristiwa webhook dan butiran pengecualian memerlukan kebenaran kewangan dan ditahan pelayan."
 ],
 [
  "Incident register, real backup status with stale warning, error logs, integration status, and the authenticator gate for sensitive role grants.",
  "Incident رجسٹر، اصل backup حالت مع پرانے backup تنبیہ، error logs، integration حالت، اور حساس role grants کے لیے authenticator شرط۔",
  "سجل حوادث، حالة نسخ احتياطي حقيقي مع تحذير قدم، سجلات أخطاء، حالة تكامل، وبوابة المصادق لمنح الأدوار الحساسة.",
  "事件登记、带陈旧警告的真实备份状态、错误日志、集成状态，以及敏感角色授予的身份验证器门。",
  "Daftar insiden, status sandaran sebenar dengan amaran lapuk, log ralat, status integrasi, dan pintu pengesah untuk pemberian peranan sensitif."
 ],
 [
  "everything in Pro, Premium badge, 50% lead-credit discount, 50% promotion (Featured) discount and priority support. No tier buys search ranking.",
  "Pro کی سب سہولتیں، Premium بیج، 50% لیڈ رعایت، 50% پروموشن (Featured) رعایت اور ترجیحی سپورٹ۔ کوئی درجہ تلاش کی درجہ بندی نہیں خریدتا۔",
  "كل ما في Pro، شارة Premium، خصم 50% أرصدة عملاء، خصم 50% ترويج (Featured) ودعم أولوية. لا مستوى يشتري ترتيب البحث.",
  "Pro 的全部内容、Premium 徽章、50% 线索积分折扣、50% 推广 (Featured) 折扣和优先支持。没有等级能购买搜索排名。",
  "semua dalam Pro, lencana Premium, diskaun kredit prospek 50%, diskaun promosi (Featured) 50% dan sokongan keutamaan. Tiada peringkat membeli kedudukan carian."
 ],
 [
  "Payments are OFF: grants are record-only entitlements, no charge is made. Paid-through is preserved and never shortened by revoke/status changes.",
  "ادائیگیاں بند ہیں: گرانٹ صرف ریکارڈ ہے، کوئی رقم نہیں لی جاتی۔",
  "المدفوعات متوقفة: المنح استحقاقات للتسجيل فقط، لا خصم. يُحفظ المدفوع حتى ولا يُقصّر أبدًا بالإلغاء/تغيير الحالة.",
  "付款已关闭：授予仅为记录权益，不收费。已付至日期保留，绝不因撤销/状态更改缩短。",
  "Pembayaran DIMATIKAN: pemberian ialah kelayakan rekod sahaja, tiada caj. Dibayar-hingga terpelihara dan tidak pernah dipendekkan oleh pembatalan/perubahan status."
 ],
 [
  "Switched off: employer jobs are hidden publicly, cannot be published and cannot receive applications. Individual learner requests are unaffected.",
  "بند: آجر کی ملازمتیں چھپی ہیں اور شائع نہیں ہو سکتیں۔ انفرادی درخواستوں پر اثر نہیں۔",
  "متوقف: وظائف أصحاب العمل مخفية علنًا، لا يمكن نشرها ولا تلقي طلبات. طلبات المتعلمين الأفراد غير متأثرة.",
  "已关闭：雇主职位公开隐藏，无法发布和接收申请。个人学习者请求不受影响。",
  "Dimatikan: kerja majikan tersembunyi awam, tidak boleh diterbitkan dan tidak boleh menerima permohonan. Permintaan pelajar individu tidak terjejas."
 ],
 [
  "CEO role is read-only: aggregates only. Settings, users and finance changes are refused by the server; approval actions stay with the Super Admin.",
  "CEO کردار صرف پڑھنے کے لیے ہے۔ ترتیبات، صارفین اور مالی تبدیلیاں سرور رد کرتا ہے۔",
  "دور الرئيس التنفيذي قراءة فقط: مجاميع فقط. تغييرات الإعدادات والمستخدمين والمالية يرفضها الخادم؛ إجراءات الموافقة تبقى مع المسؤول الأعلى.",
  "CEO 角色只读：仅汇总。设置、用户和财务更改被服务器拒绝；批准操作保留给超级管理员。",
  "Peranan CEO baca sahaja: agregat sahaja. Perubahan tetapan, pengguna dan kewangan ditolak pelayan; tindakan kelulusan kekal dengan Super Admin."
 ],
 [
  "Declining needs the owner, manager, HR or recruiter role in this organisation. Coordinator, finance and revoked members cannot decline applicants.",
  "انکار کے لیے owner/manager/HR/recruiter کردار چاہیے۔",
  "الرفض يحتاج دور المالك أو المدير أو HR أو المجند في هذه المؤسسة. المنسق والمالية والأعضاء الملغاة لا يمكنهم رفض متقدمين.",
  "拒绝需要此组织的所有者、经理、HR 或招聘者角色。协调员、财务和已撤销成员不能拒绝申请者。",
  "Menolak memerlukan peranan pemilik, pengurus, HR atau perekrut dalam organisasi ini. Penyelaras, kewangan dan ahli dibatalkan tidak boleh menolak pemohon."
 ],
 [
  "A verified run means: passing status, evidence reference, and a valid checksum. Legacy runs without evidence are shown truthfully as not verified.",
  "Verified run کا مطلب ہے: کامیاب حالت، evidence reference، اور درست checksum۔ پرانے runs بغیر evidence کے سچائی سے not verified دکھائے جاتے ہیں۔",
  "التشغيل الموثق يعني: حالة ناجحة ومرجع دليل ومجموع اختباري صالح. التشغيلات القديمة دون دليل تظهر بصدق غير موثقة.",
  "已验证运行意味着：通过状态、证据引用和有效校验和。无证据的旧运行如实显示为未验证。",
  "Larian disahkan bermakna: status lulus, rujukan bukti, dan checksum sah. Larian legasi tanpa bukti ditunjukkan jujur sebagai tidak disahkan."
 ],
 [
  "Only the current version can be accepted. If the tutor revises the offer first, the server refuses the stale version and you review the new terms.",
  "صرف موجودہ ورژن قبول ہو سکتا ہے۔ اگر استاد پہلے پیشکش بدل دے تو سرور پرانا ورژن رد کر دیتا ہے اور آپ نئی شرائط دیکھتے ہیں۔",
  "يمكن قبول الإصدار الحالي فقط. إن عدّل المعلم العرض أولًا، يرفض الخادم الإصدار القديم وتراجع الشروط الجديدة.",
  "只能接受当前版本。如果导师先修订报价，服务器拒绝旧版本，您查看新条款。",
  "Hanya versi semasa boleh diterima. Jika tutor menyemak tawaran dahulu, pelayan menolak versi lapuk dan anda menyemak terma baharu."
 ],
 [
  "Admin operations need an admin, CEO (aggregates only) or a staff role with the admin_lists / admin_kpi permission. The server refused this account:",
  "ایڈمن آپریشنز کے لیے ایڈمن، CEO (صرف مجموعی اعداد) یا admin_lists / admin_kpi اجازت والا اسٹاف رول چاہیے۔ سرور نے اس اکاؤنٹ کو رد کیا:",
  "عمليات المسؤول تحتاج مسؤولًا أو رئيسًا تنفيذيًا (مجاميع فقط) أو دور موظف بإذن admin_lists/admin_kpi. رفض الخادم هذا الحساب:",
  "管理员操作需要管理员、CEO（仅汇总）或具 admin_lists/admin_kpi 权限的员工角色。服务器拒绝了此账户：",
  "Operasi admin memerlukan admin, CEO (agregat sahaja) atau peranan kakitangan dengan kebenaran admin_lists/admin_kpi. Pelayan menolak akaun ini:"
 ],
 [
  "setup_required means the provider is not configured yet; nothing here pretends otherwise. Payments, home tuition and the verification fee stay OFF.",
  "setup_required کا مطلب ہے provider ابھی لگا نہیں؛ یہاں کچھ جعلی نہیں دکھایا جاتا۔ ادائیگی، home tuition اور verification fee بند رہیں گے۔",
  "setup_required يعني المزود غير مهيأ بعد؛ لا شيء هنا يدعي غير ذلك. المدفوعات والدروس المنزلية ورسوم التحقق تبقى متوقفة.",
  "setup_required 表示提供商尚未配置；此处不假装其他。付款、家庭辅导和验证费保持关闭。",
  "setup_required bermakna penyedia belum dikonfigurasi; tiada di sini berpura sebaliknya. Pembayaran, tuisyen rumah dan yuran pengesahan kekal DIMATIKAN."
 ],
 [
  "Only approved tutors linked to this institute are listed — the same rule the server enforces when a class is saved. Contact details are never shown.",
  "صرف اس ادارے سے منسلک منظور شدہ اساتذہ دکھائے جاتے ہیں۔ رابطہ تفصیل کبھی نہیں دکھائی جاتی۔",
  "تُدرج فقط المعلمون المعتمدون المرتبطون بهذا المعهد — القاعدة نفسها التي يفرضها الخادم عند حفظ فصل. لا تُعرض تفاصيل الاتصال أبدًا.",
  "仅列出与此机构关联的已批准导师——服务器保存课程时强制执行的同一规则。绝不显示联系方式。",
  "Hanya tutor diluluskan dipautkan ke institut ini disenaraikan — peraturan sama dikuatkuasakan pelayan apabila kelas disimpan. Butiran hubungan tidak pernah ditunjukkan."
 ],
 [
  "Fees compare only within the chosen currency — nothing is converted. Price sorting groups by currency first. Premium/Featured never change the order.",
  "فیس صرف منتخب کرنسی میں موازنہ ہوتی ہے — کچھ تبدیل نہیں ہوتا۔ قیمت کی ترتیب پہلے کرنسی کے حساب سے گروپ کرتی ہے۔ Premium/Featured ترتیب کبھی نہیں بدلتے۔",
  "تقارن الرسوم داخل العملة المختارة فقط — لا يُحوّل شيء. فرز السعر يجمع حسب العملة أولًا. Premium/Featured لا يغيران الترتيب أبدًا.",
  "费用仅在所选货币内比较——不转换。价格排序先按货币分组。Premium/Featured 绝不改变顺序。",
  "Yuran membandingkan dalam mata wang dipilih sahaja — tiada ditukar. Isihan harga mengumpulkan mengikut mata wang dahulu. Premium/Featured tidak pernah menukar susunan."
 ],
 [
  "This is what approved tutors and the public jobs list will see after an admin approves it. Your name, phone number, email and address are never shown.",
  "ایڈمن منظوری کے بعد منظور شدہ اساتذہ اور عوامی فہرست میں یہی نظر آئے گا۔ آپ کا نام، نمبر، ای میل اور پتا کبھی نہیں دکھایا جاتا۔",
  "هذا ما سيراه المعلمون المعتمدون وقائمة الوظائف العامة بعد موافقة مسؤول. لا يُعرض اسمك أو هاتفك أو بريدك أو عنوانك أبدًا.",
  "这是管理员批准后已批准导师和公开职位列表将看到的内容。绝不显示您的姓名、电话、邮箱或地址。",
  "Ini yang akan dilihat tutor diluluskan dan senarai kerja awam selepas admin meluluskan. Nama, nombor telefon, e-mel dan alamat anda tidak pernah ditunjukkan."
 ],
 [
  "Example at the current 10-credit base lead price: Starter pays 8 credits, Pro and Premium pay 5. Your exact payable is always quoted before you apply.",
  "موجودہ 10 کریڈٹ بنیادی لیڈ قیمت پر مثال: Starter 8 کریڈٹ، Pro اور Premium 5 کریڈٹ۔ آپ کی اصل قابل ادائیگی ہمیشہ درخواست سے پہلے بتائی جاتی ہے۔",
  "مثال بسعر العميل الأساسي الحالي 10 أرصدة: Starter يدفع 8 أرصدة، Pro وPremium يدفعان 5. مستحقك الدقيق يُعرض دائمًا قبل التقديم.",
  "以当前 10 积分基础线索价格为例：Starter 付 8 积分，Pro 和 Premium 付 5。申请前始终报价您的确切应付额。",
  "Contoh pada harga prospek asas semasa 10 kredit: Starter bayar 8 kredit, Pro dan Premium bayar 5. Bayaran tepat anda sentiasa disebut sebelum memohon."
 ],
 [
  "No approved tutor is linked to this institute yet. Invite a tutor to your team or add them as an institute teacher, and they appear here once approved.",
  "ابھی اس ادارے سے کوئی منظور شدہ استاد منسلک نہیں۔",
  "لا معلم معتمد مرتبط بهذا المعهد بعد. ادعُ معلمًا لفريقك أو أضفه معلم معهد، ويظهر هنا بعد اعتماده.",
  "尚无已批准导师与此机构关联。邀请导师加入团队或添加为机构教师，批准后显示在此。",
  "Tiada tutor diluluskan dipautkan ke institut ini lagi. Jemput tutor ke pasukan atau tambah sebagai guru institut, dan mereka muncul di sini selepas diluluskan."
 ],
 [
  "Ranking is relevance only: exact subject, then synonym, then text. Promoted/Premium is labelled, never ranked first. Home tuition is OFF — online only.",
  "درجہ بندی صرف مطابقت پر ہے۔ ہوم ٹیوشن بند ہے — صرف آن لائن۔",
  "الترتيب صلة فقط: موضوع دقيق، ثم مرادف، ثم نص. المروّج/Premium موسوم، لا يُرتب أولًا أبدًا. الدروس المنزلية متوقفة — عبر الإنترنت فقط.",
  "排名仅相关性：确切科目、然后同义词、然后文本。推广/Premium 有标签，绝不排第一。家庭辅导已关闭——仅在线。",
  "Kedudukan relevansi sahaja: subjek tepat, kemudian sinonim, kemudian teks. Dipromosi/Premium dilabel, tidak pernah diutama. Tuisyen rumah DIMATIKAN — dalam talian sahaja."
 ],
 [
  "Each upload starts as a single-use, expiring intent with a server-generated private path. Files are not virus-scanned yet (scanner hook not configured).",
  "ہر اپلوڈ ایک بار استعمال ہونے والی مدت والی اجازت سے شروع ہوتا ہے۔ فائلیں ابھی وائرس اسکین نہیں ہوتیں۔",
  "كل رفع يبدأ نية أحادية الاستخدام منتهية بمسار خاص مولّد خادميًا. الملفات غير مفحوصة فيروسات بعد (خطاف ماسح غير مهيأ).",
  "每次上传始于单次使用、会过期的意图，带服务器生成的私人路径。文件尚未病毒扫描（扫描器钩子未配置）。",
  "Setiap muat naik bermula niat sekali guna, tamat dengan laluan peribadi dijana pelayan. Fail belum diimbas virus (cangkuk pengimbas tidak dikonfigurasi)."
 ],
 [
  "Decline this applicant? Their application closes and they are notified. The job stays open. This cannot be undone — they would need to send a new offer.",
  "اس درخواست گزار سے انکار کریں؟ یہ واپس نہیں ہو سکتا۔",
  "رفض هذا المتقدم؟ يُغلق طلبه ويُبلّغ. تبقى الوظيفة مفتوحة. لا يمكن التراجع — سيحتاج إرسال عرض جديد.",
  "拒绝此申请者？其申请关闭并收到通知。职位保持开放。无法撤销——他们需发送新报价。",
  "Tolak pemohon ini? Permohonan mereka ditutup dan mereka dimaklumkan. Kerja kekal terbuka. Ini tidak boleh diundur — mereka perlu menghantar tawaran baharu."
 ],
 [
  "No export jobs yet. Create one above; it is processed in the background (every 5 minutes, or immediately by an admin) and stays downloadable for 7 days.",
  "ابھی کوئی ایکسپورٹ جاب نہیں۔ اوپر بنائیں؛ پس منظر میں چلے گی اور 7 دن ڈاؤن لوڈ ممکن رہے گا۔",
  "لا مهام تصدير بعد. أنشئ واحدًا أعلاه؛ يُعالج خلفيًا (كل 5 دقائق، أو فورًا بواسطة مسؤول) ويبقى قابلًا للتنزيل 7 أيام.",
  "尚无导出任务。在上方创建一个；后台处理（每 5 分钟，或管理员立即处理），可下载 7 天。",
  "Belum ada kerja eksport. Cipta satu di atas; ia diproses latar belakang (setiap 5 minit, atau serta-merta oleh admin) dan kekal boleh dimuat turun 7 hari."
 ],
 [
  "No subscription record yet. Plans are record-only while payments are OFF — an admin can grant a plan, and checkout below will refuse and charge nothing.",
  "ابھی کوئی سبسکرپشن ریکارڈ نہیں۔",
  "لا سجل اشتراك بعد. الخطط للتسجيل فقط أثناء إيقاف المدفوعات — يمكن لمسؤول منح خطة، والدفع أدناه سيرفض ولا يخصم شيئًا.",
  "尚无订阅记录。付款关闭期间计划仅记录——管理员可授予计划，下方结账将拒绝且不收费。",
  "Belum ada rekod langganan. Pelan rekod sahaja semasa pembayaran DIMATIKAN — admin boleh memberikan pelan, dan pembayaran di bawah akan menolak dan tidak mencaj apa-apa."
 ],
 [
  "The lesson was not created/accepted. Choose a time inside the tutor's availability, or ask the tutor to add an extra-availability exception for that date.",
  "کلاس نہیں بنی/قبول نہیں ہوئی۔ استاد کی دستیابی کے اندر وقت چنیں یا استاد سے اس تاریخ کے لیے اضافی دستیابی شامل کرنے کو کہیں۔",
  "لم يُنشأ/يُقبل الدرس. اختر وقتًا داخل توفر المعلم، أو اطلب من المعلم إضافة استثناء توفر إضافي لذلك التاريخ.",
  "课程未创建/接受。选择导师可用时间内的时间，或请导师为该日期添加额外可用例外。",
  "Pelajaran tidak dicipta/diterima. Pilih masa dalam ketersediaan tutor, atau minta tutor menambah pengecualian ketersediaan tambahan untuk tarikh itu."
 ],
 [
  "Record-only while payments are OFF. No payment provider is connected, nothing here charges or moves money, and a database balance is not custody of funds.",
  "ادائیگی بند ہونے تک صرف ریکارڈ۔ کوئی provider منسلک نہیں، یہاں کچھ charge یا منتقل نہیں ہوتا۔",
  "للتسجيل فقط أثناء إيقاف المدفوعات. لا مزود دفع متصل، لا شيء هنا يخصم أو يحرك أموالًا، ورصيد قاعدة بيانات ليس حضانة أموال.",
  "付款关闭期间仅记录。未连接付款提供商，此处不收费或转移资金，数据库余额不是资金托管。",
  "Rekod sahaja semasa pembayaran DIMATIKAN. Tiada penyedia bayaran disambungkan, tiada di sini mencaj atau menggerakkan wang, dan baki pangkalan data bukan jagaan dana."
 ],
 [
  "Current terms plus every superseded version of offers on your requirements (learner) or your own offers (tutor). Only the current version can be accepted.",
  "موجودہ شرائط اور ہر پرانا ورژن — آپ کی طلب پر پیشکشیں (سیکھنے والا) یا آپ کی اپنی پیشکشیں (استاد)۔ صرف موجودہ ورژن قبول ہو سکتا ہے۔",
  "الشروط الحالية وكل إصدار مستبدل لعروض متطلباتك (متعلم) أو عروضك (معلم). يمكن قبول الإصدار الحالي فقط.",
  "您需求报价（学习者）或您自己的报价（导师）的当前条款和每个被取代版本。只能接受当前版本。",
  "Terma semasa dan setiap versi diganti tawaran keperluan anda (pelajar) atau tawaran sendiri (tutor). Hanya versi semasa boleh diterima."
 ],
 [
  "The row is hidden everywhere and kept 90 days for restore, then purged unless history-protected. This is audit-logged and cannot be done by direct editing.",
  "ریکارڈ ہر جگہ چھپ جائے گا اور 90 دن بحالی کے لیے رکھا جائے گا۔",
  "يُخفى الصف في كل مكان ويُحتفظ 90 يومًا للاستعادة، ثم يُطهّر ما لم محمي بالتاريخ. يُسجل تدقيقًا ولا يمكن بتعديل مباشر.",
  "该行在各处隐藏并保留 90 天以恢复，然后清除，除非受历史保护。记入审计，不能通过直接编辑完成。",
  "Baris disembunyikan di mana-mana dan disimpan 90 hari untuk pulih, kemudian dibersihkan melainkan dilindungi sejarah. Ia direkod audit dan tidak boleh dibuat suntingan langsung."
 ],
 [
  "Only the assigned tutor and this institute's owner/manager/HR/coordinator can see or mark attendance. Child first name only; contact details are never shown.",
  "حاضری صرف مقرر استاد اور ادارے کی ٹیم دیکھ سکتی ہے۔",
  "فقط المعلم المعيّن ومالك/مدير/HR/منسق هذا المعهد يمكنهم رؤية أو تعليم الحضور. اسم الطفل الأول فقط؛ لا تُعرض تفاصيل الاتصال أبدًا.",
  "只有指定导师和此机构的所有者/经理/HR/协调员可查看或标记出勤。仅儿童名字；绝不显示联系方式。",
  "Hanya tutor ditetapkan dan pemilik/pengurus/HR/penyelaras institut ini boleh melihat atau menanda kehadiran. Nama pertama kanak-kanak sahaja; butiran hubungan tidak pernah ditunjukkan."
 ],
 [
  "Times can shift by an hour when either time zone enters or leaves daylight saving time. The booking request always confirms the exact time before the lesson.",
  "جب کسی ٹائم زون میں daylight saving شروع یا ختم ہو تو وقت ایک گھنٹہ بدل سکتا ہے۔ بکنگ درخواست میں سبق سے پہلے درست وقت ہمیشہ تصدیق ہوتا ہے۔",
  "قد تتغير الأوقات ساعة عند دخول أي منطقة زمنية التوقيت الصيفي أو خروجه. طلب الحجز يؤكد دائمًا الوقت الدقيق قبل الدرس.",
  "任一时区进入或退出夏令时时，时间可能偏移一小时。预订请求始终在课程前确认确切时间。",
  "Masa boleh beralih sejam apabila mana-mana zon masa masuk atau keluar waktu jimat siang. Permintaan tempahan sentiasa mengesahkan masa tepat sebelum pelajaran."
 ],
 [
  "Record-only while payments are OFF. The rate stays disabled until the owner approves it; enabling requires a configured rate. No payout provider is connected.",
  "ادائیگی بند ہونے تک صرف ریکارڈ۔ شرح مالک کی منظوری تک بند۔",
  "للتسجيل فقط أثناء إيقاف المدفوعات. يبقى المعدل معطلًا حتى يوافق المالك؛ التفعيل يحتاج معدلًا مهيأً. لا مزود دفع متصل.",
  "付款关闭期间仅记录。费率保持禁用直至所有者批准；启用需要已配置费率。未连接支出提供商。",
  "Rekod sahaja semasa pembayaran DIMATIKAN. Kadar kekal dilumpuhkan sehingga pemilik meluluskan; pengaktifan memerlukan kadar dikonfigurasi. Tiada penyedia pembayaran keluar disambungkan."
 ],
 [
  "Read-only oversight trends and workload from real records. Payments, home tuition and the verification fee stay OFF; finance is counts only and moves no money.",
  "اصل ریکارڈ سے صرف دیکھنے کے رجحان و بوجھ۔ ادائیگی، گھر ٹیوشن اور verification فیس بند ہیں؛ مالیات صرف گنتی ہے۔",
  "اتجاهات إشراف وعبء للقراءة فقط من سجلات حقيقية. المدفوعات والدروس المنزلية ورسوم التحقق تبقى متوقفة؛ المالية أعداد فقط ولا تحرك أموالًا.",
  "来自真实记录的只读监督趋势和工作量。付款、家庭辅导和验证费保持关闭；财务仅计数，不转移资金。",
  "Trend pengawasan dan beban kerja baca sahaja dari rekod sebenar. Pembayaran, tuisyen rumah dan yuran pengesahan kekal DIMATIKAN; kewangan kiraan sahaja dan tidak menggerakkan wang."
 ],
 [
  "No approved courses match yet. Institutes publish courses here after admin review — nothing is listed before that, and no course is invented to fill this page.",
  "ابھی کوئی منظور شدہ کورس نہیں ملا۔ ادارے ایڈمن جائزے کے بعد یہاں کورس شائع کرتے ہیں — اس سے پہلے کچھ درج نہیں ہوتا۔",
  "لا دورات معتمدة تطابق بعد. تنشر المعاهد دورات هنا بعد مراجعة مسؤول — لا يُدرج شيء قبل ذلك، ولا تُختلق دورة لملء الصفحة.",
  "尚无已批准课程匹配。机构在管理员审核后在此发布课程——之前不列出任何内容，不编造课程填满此页。",
  "Tiada kursus diluluskan sepadan lagi. Institut menerbitkan kursus di sini selepas semakan admin — tiada disenaraikan sebelum itu, dan tiada kursus direka untuk mengisi halaman ini."
 ],
 [
  "The invite is recorded here; no email is sent until email sending is connected. They accept after signing in with that same email. Invites expire after 14 days.",
  "دعوت یہاں درج ہوتی ہے؛ ای میل بھیجنا جڑنے تک کوئی ای میل نہیں جاتی۔ وہ اسی ای میل سے سائن ان کر کے قبول کرتے ہیں۔",
  "تُسجل الدعوة هنا؛ لا يُرسل بريد حتى يُوصل إرسال البريد. يقبلون بعد تسجيل الدخول بالبريد نفسه. تنتهي الدعوات بعد 14 يومًا.",
  "邀请记录在此；邮件发送连接前不发送邮件。他们用同一邮箱登录后接受。邀请 14 天后过期。",
  "Jemputan direkodkan di sini; tiada e-mel dihantar sehingga penghantaran e-mel disambungkan. Mereka menerima selepas log masuk e-mel sama. Jemputan tamat selepas 14 hari."
 ],
 [
  "30–3650 days each, or blank for never. Purchased credits can never be set to expire. Changes apply to new grants only — existing balances are never confiscated.",
  "ہر ایک 30–3650 دن، یا خالی یعنی کبھی نہیں۔ تبدیلی صرف نئے کریڈٹ پر لاگو ہوگی۔",
  "30–3650 يومًا لكل، أو فارغ لأبدًا. لا يمكن تعيين الأرصدة المشتراة للانتهاء أبدًا. تنطبق التغييرات على المنح الجديدة فقط — لا تُصادر الأرصدة الحالية أبدًا.",
  "每项 30–3650 天，或空白为永不。购买的积分绝不能设为过期。更改仅适用于新授予——现有余额绝不没收。",
  "30–3650 hari setiap, atau kosong untuk tidak pernah. Kredit dibeli tidak pernah boleh ditetapkan tamat. Perubahan terpakai pemberian baharu sahaja — baki sedia ada tidak pernah dirampas."
 ],
 [
  "Only admin/super_admin can grant or revoke this scope. HR/finance holders and the CEO cannot grant roles. A reason is required and every change is audit-logged.",
  "صرف admin اسکوپ دے یا واپس لے سکتا ہے۔",
  "فقط admin/super_admin يمكنه منح أو إلغاء هذا النطاق. حاملو HR/المالية والرئيس التنفيذي لا يمكنهم منح أدوار. سبب مطلوب وكل تغيير يُسجل تدقيقًا.",
  "只有 admin/super_admin 可授予或撤销此范围。HR/财务持有者和 CEO 不能授予角色。需要理由，每次更改记入审计。",
  "Hanya admin/super_admin boleh memberikan atau membatalkan skop ini. Pemegang HR/kewangan dan CEO tidak boleh memberikan peranan. Sebab diperlukan dan setiap perubahan direkod audit."
 ],
 [
  "Challenge a resource takedown with a counter-notice and evidence; one appeal if upheld. The resource stays blocked during review. Draft policy, not legal advice.",
  "ثبوت کے ساتھ ٹیک ڈاؤن کو چیلنج کریں؛ برقرار رہنے پر ایک اپیل۔ جائزے کے دوران وسیلہ بند رہے گا۔ مسودہ پالیسی، قانونی مشورہ نہیں۔",
  "تحدَّ إزالة مورد بإشعار مضاد ودليل؛ استئناف واحد إن أُيّد. يبقى المورد محظورًا أثناء المراجعة. سياسة مسودة، ليست مشورة قانونية.",
  "以反通知和证据挑战资源下架；如维持，一次申诉。审核期间资源保持封锁。政策草案，非法律建议。",
  "Cabar penurunan sumber dengan notis balas dan bukti; satu rayuan jika dikekalkan. Sumber kekal disekat semasa semakan. Dasar draf, bukan nasihat undang-undang."
 ],
 [
  "Payments are OFF. Invoices here are records only — no money is taken, no card is asked for, and there is no “paid” status until payments open with owner approval.",
  "ادائیگیاں بند ہیں۔ یہاں انوائس صرف ریکارڈ ہیں — کوئی رقم نہیں لی جاتی۔",
  "المدفوعات متوقفة. الفواتير هنا سجلات فقط — لا تُؤخذ أموال، لا تُطلب بطاقة، ولا حالة «مدفوع» حتى تفتح المدفوعات بموافقة المالك.",
  "付款已关闭。此处发票仅记录——不收取资金、不要求卡，付款经所有者批准开放前无“已付”状态。",
  "Pembayaran DIMATIKAN. Invois di sini rekod sahaja — tiada wang diambil, tiada kad diminta, dan tiada status “dibayar” sehingga pembayaran dibuka dengan kelulusan pemilik."
 ],
 [
  "The invite is recorded for 14 days and accepted in-app by that email. Email sending is not live yet, so tell the person to sign in with that email and open this page.",
  "دعوت 14 دن کے لیے درج ہوگی؛ ای میل بھیجنا ابھی live نہیں۔",
  "تُسجل الدعوة 14 يومًا وتُقبل داخل التطبيق بذلك البريد. إرسال البريد غير حي بعد، فأخبر الشخص بتسجيل الدخول بذلك البريد وفتح الصفحة.",
  "邀请记录 14 天，由该邮箱在应用内接受。邮件发送尚未上线，请告知对方用该邮箱登录并打开此页。",
  "Jemputan direkodkan 14 hari dan diterima dalam aplikasi oleh e-mel itu. Penghantaran e-mel belum hidup, jadi beritahu orang itu log masuk e-mel itu dan buka halaman ini."
 ],
 [
  "Homework is between a tutor and their learner (a guardian submits for their child). Files are private and are not virus-scanned — only open files from people you know.",
  "ہوم ورک استاد اور اس کے طالب علم کے درمیان ہے (سرپرست بچے کے لیے جمع کراتا ہے)۔ فائلیں نجی ہیں اور وائرس اسکین نہیں ہوتیں۔",
  "الواجب بين معلم ومتعلمه (يقدم الوصي لطفله). الملفات خاصة وغير مفحوصة فيروسات — افتح فقط ملفات من تعرفهم.",
  "作业在导师与其学习者之间（监护人为孩子提交）。文件私密且未病毒扫描——仅打开认识的人的文件。",
  "Kerja rumah antara tutor dan pelajarnya (penjaga menghantar untuk anak). Fail peribadi dan tidak diimbas virus — buka hanya fail dari orang dikenali."
 ],
 [
  "Sponsored campaigns for tutors, institutes, jobs and banners — admin-approved, clearly labelled, record-only budget while payments are off, and no guaranteed students.",
  "استاد، ادارے، نوکری اور بینر کے لیے Sponsored مہمات — ایڈمن منظور شدہ، واضح اشتہاری، بجٹ صرف ریکارڈ، طالب علم کی کوئی ضمانت نہیں.",
  "حملات ممولة للمعلمين والمعاهد والوظائف واللافتات — بموافقة مسؤول، موسومة بوضوح، ميزانية للتسجيل فقط أثناء إيقاف المدفوعات، ولا ضمان طلاب.",
  "导师、机构、职位和横幅的赞助活动——管理员批准、明确标注、付款关闭期间预算仅记录，且不保证学生。",
  "Kempen ditaja untuk tutor, institut, kerja dan sepanduk — diluluskan admin, dilabel jelas, bajet rekod sahaja semasa pembayaran dimatikan, dan tiada jaminan pelajar."
 ],
 [
  "No recurring-series lessons yet. Create a weekly series on the Schedule page; then you can cancel or move one single lesson here without changing the rest of the series.",
  "ابھی کوئی ہفتہ وار سیریز نہیں۔",
  "لا دروس سلسلة متكررة بعد. أنشئ سلسلة أسبوعية في صفحة الجدول؛ ثم يمكنك إلغاء أو نقل درس واحد هنا دون تغيير بقية السلسلة.",
  "尚无重复系列课程。在日程页创建每周系列；然后可在此取消或移动单节课而不改变系列其余部分。",
  "Belum ada pelajaran siri berulang. Cipta siri mingguan di halaman Jadual; kemudian anda boleh membatalkan atau mengalihkan satu pelajaran di sini tanpa menukar siri lain."
 ],
 [
  "UTC calendar buckets; the final bucket is the current partial period. Counts are real (0 means none happened); a dash means an average/rate has no sample — it is not 0%.",
  "UTC کیلنڈر خانے؛ آخری خانہ موجودہ نامکمل مدت ہے۔ گنتی اصل ہے؛ ڈیش کا مطلب اوسط/شرح کا نمونہ نہیں — یہ 0% نہیں۔",
  "خانات تقويم UTC؛ الخانة الأخيرة الفترة الجزئية الحالية. الأعداد حقيقية (0 يعني لا شيء حدث)؛ الشرطة تعني متوسط/معدل بلا عينة — ليست 0%.",
  "UTC 日历桶；最后一桶是当前部分期间。计数真实（0 表示未发生）；破折号表示平均/比率无样本——不是 0%。",
  "Baldi kalendar UTC; baldi akhir tempoh separa semasa. Kiraan sebenar (0 bermakna tiada berlaku); sengkang bermakna purata/kadar tiada sampel — bukan 0%."
 ],
 [
  "Approved online courses from independent institutes and companies — every subject, Quran included as a subject like any other. Payments are OFF; interest is record-only.",
  "آزاد اداروں اور کمپنیوں کے منظور شدہ آن لائن کورسز — ہر مضمون، قرآن بھی عام مضمون۔ ادائیگیاں بند ہیں؛ دلچسپی صرف ریکارڈ ہے۔",
  "دورات عبر الإنترنت معتمدة من معاهد وشركات مستقلة — كل موضوع، القرآن مشمول كموضوع كأي آخر. المدفوعات متوقفة؛ الاهتمام للتسجيل فقط.",
  "独立机构和公司的已批准在线课程——所有科目，古兰经作为与其他科目一样的科目。付款已关闭；兴趣仅记录。",
  "Kursus dalam talian diluluskan dari institut dan syarikat bebas — setiap subjek, Quran termasuk sebagai subjek seperti lain. Pembayaran DIMATIKAN; minat rekod sahaja."
 ],
 [
  "Payments are OFF: subscriptions here are records only. No charge, no automatic renewal payment, and no money moves. Renewal invoices and receipts are bookkeeping records.",
  "ادائیگیاں بند ہیں: یہاں سبسکرپشن صرف ریکارڈ ہے۔ کوئی چارج، خودکار تجدید ادائیگی یا رقم کی حرکت نہیں۔ تجدید انوائس اور رسید صرف حسابی ریکارڈ ہیں۔",
  "المدفوعات متوقفة: الاشتراكات هنا سجلات فقط. لا خصم، لا دفع تجديد تلقائي، ولا تتحرك أموال. فواتير وإيصالات التجديد سجلات محاسبية.",
  "付款已关闭：此处订阅仅记录。无收费、无自动续订付款、无资金转移。续订发票和收据是簿记记录。",
  "Pembayaran DIMATIKAN: langganan di sini rekod sahaja. Tiada caj, tiada bayaran pembaharuan automatik, dan tiada wang bergerak. Invois dan resit pembaharuan ialah rekod perakaunan."
 ],
 [
  "No names, emails, IDs, contact details or secrets — totals by status and currency, credit sums, current commission/prices and the OFF flags. Every export is audit-logged.",
  "نام، ای میل، ID یا راز نہیں — صرف مجموعے۔ ہر ایکسپورٹ آڈٹ میں درج ہوتا ہے۔",
  "لا أسماء أو بريد أو IDs أو تفاصيل اتصال أو أسرار — مجاميع حسب الحالة والعملة، مجاميع أرصدة، عمولة/أسعار حالية وعلامات الإيقاف. كل تصدير يُسجل تدقيقًا.",
  "无姓名、邮箱、ID、联系方式或秘密——按状态和货币的总计、积分总和、当前佣金/价格和关闭标记。每次导出记入审计。",
  "Tiada nama, e-mel, ID, butiran hubungan atau rahsia — jumlah mengikut status dan mata wang, jumlah kredit, komisen/harga semasa dan bendera DIMATIKAN. Setiap eksport direkod audit."
 ],
 [
  "Quran is a subject category on Leresta, like Maths or English. Quran teachers teach through their own individual tutor accounts, in the same system as every other subject.",
  "قرآن Leresta پر ایک مضمون کی قسم ہے، جیسے ریاضی یا انگریزی۔ قرآن کے اساتذہ اپنے انفرادی ٹیوٹر اکاؤنٹ سے، باقی تمام مضامین کے اسی نظام میں پڑھاتے ہیں۔",
  "القرآن فئة موضوع على Leresta، كالرياضيات أو الإنجليزية. يدرّس معلمو القرآن عبر حسابات معلم فردية، في النظام نفسه ككل موضوع آخر.",
  "古兰经是 Leresta 上的科目类别，如数学或英语。古兰经教师通过个人导师账户教学，与其他科目同一系统。",
  "Quran ialah kategori subjek di Leresta, seperti Matematik atau Bahasa Inggeris. Guru Quran mengajar melalui akaun tutor individu sendiri, dalam sistem sama seperti setiap subjek lain."
 ],
 [
  "Working for or belonging to an institute does not by itself list you publicly on Leresta. Your profile is public only while you consent here; you can withdraw at any time.",
  "کسی ادارے کے لیے کام کرنا یا اس کا رکن ہونا خود بخود آپ کو Leresta پر عوامی طور پر شامل نہیں کرتا۔ آپ کا پروفائل صرف اس وقت عوامی ہے جب آپ یہاں اجازت دیں؛ آپ کسی بھی وقت واپس لے سکتے ہیں۔",
  "العمل لمعهد أو الانتماء إليه لا يدرجك علنًا على Leresta بذاته. ملفك عام فقط أثناء موافقتك هنا؛ يمكنك السحب أي وقت.",
  "为机构工作或属于机构本身不会将您公开列在 Leresta。您的资料仅在您在此同意期间公开；可随时撤回。",
  "Bekerja untuk atau tergolong institut tidak dengan sendiri menyenaraikan anda awam di Leresta. Profil anda awam hanya semasa anda bersetuju di sini; anda boleh menarik bila-bila masa."
 ],
 [
  "Cancelling or moving one lesson below changes only that lesson. The weekly series and every other lesson stay exactly as they are, and the original time is kept in history.",
  "ایک کلاس منسوخ/منتقل کرنے سے صرف وہی کلاس بدلتی ہے؛ باقی سیریز ویسے ہی رہتی ہے۔",
  "إلغاء أو نقل درس أدناه يغير ذلك الدرس فقط. تبقى السلسلة الأسبوعية وكل درس آخر كما هي، ويُحتفظ بالوقت الأصلي في التاريخ.",
  "取消或移动下方一节课仅改变该课。每周系列和每节其他课保持原样，原始时间保留在历史中。",
  "Membatalkan atau mengalihkan satu pelajaran di bawah menukar pelajaran itu sahaja. Siri mingguan dan setiap pelajaran lain kekal seperti asal, dan masa asal disimpan dalam sejarah."
 ],
 [
  "When stale, the scheduler opens or updates one incident and notifies admins; when a fresh verified run is recorded it auto-resolves. It never creates or fabricates a backup.",
  "جب backup پرانا ہو تو scheduler ایک incident کھولتا یا تازہ کرتا ہے اور admins کو اطلاع دیتا ہے؛ تازہ verified run درج ہونے پر خود حل کر دیتا ہے۔ یہ کبھی backup بناتا یا جعلی نہیں دکھاتا۔",
  "عند القدم، يفتح المجدول أو يحدث حادثًا واحدًا ويُبلّغ المسؤولين؛ عند تسجيل تشغيل موثق حديث يحل تلقائيًا. لا ينشئ أو يختلق نسخًا احتياطيًا أبدًا.",
  "陈旧时，调度器打开或更新一个事件并通知管理员；记录新鲜已验证运行时自动解决。绝不创建或伪造备份。",
  "Apabila lapuk, penjadual membuka atau mengemas kini satu insiden dan memaklumkan admin; apabila larian disahkan segar direkodkan ia menyelesaikan automatik. Ia tidak pernah mencipta atau mereka sandaran."
 ],
 [
  "Admin reviews every report and can suspend, dismiss or restore the resource with a reason. You and the seller are notified; your contact details are never shared with the seller.",
  "ایڈمن ہر رپورٹ کا جائزہ لیتا ہے اور وجہ کے ساتھ وسیلہ معطل، مسترد یا بحال کر سکتا ہے۔ آپ کے رابطے کی تفصیل فروخت کنندہ کو نہیں دی جاتی۔",
  "يراجع المسؤول كل تقرير ويمكنه إيقاف المورد أو رفضه أو استعادته بسبب. تُبلّغ أنت والبائع؛ لا تُشارك تفاصيل اتصالك مع البائع أبدًا.",
  "管理员审核每份报告，可附理由暂停、驳回或恢复资源。您和卖家收到通知；您的联系方式绝不与卖家分享。",
  "Admin menyemak setiap laporan dan boleh menggantung, menolak atau memulihkan sumber dengan sebab. Anda dan penjual dimaklumkan; butiran hubungan anda tidak pernah dikongsi dengan penjual."
 ],
 [
  "Group classes are run by independent institutes on Leresta. Requesting a seat is free and takes no payment — the institute approves, waitlists (when full) or rejects each request.",
  "گروپ کلاسیں Leresta پر آزاد ادارے چلاتے ہیں۔ نشست کی درخواست مفت ہے اور کوئی ادائیگی نہیں لی جاتی۔",
  "تدير معاهد مستقلة فصولًا جماعية على Leresta. طلب مقعد مجاني ولا يأخذ دفعًا — يوافق المعهد أو ينتظر (عند الامتلاء) أو يرفض كل طلب.",
  "Leresta 上的团体课程由独立机构运营。申请座位免费且不收取付款——机构批准、候补（满时）或拒绝每个请求。",
  "Kelas kumpulan dijalankan institut bebas di Leresta. Meminta tempat percuma dan tiada bayaran — institut meluluskan, senarai menunggu (apabila penuh) atau menolak setiap permintaan."
 ],
 [
  "Attachment safety: type, size and rate limits are checked by the server, but files are not virus-scanned (no scanner is configured yet). Only open attachments from people you know.",
  "منسلک حفاظت: قسم، سائز اور حد سرور جانچتا ہے، لیکن فائلیں وائرس اسکین نہیں ہوتیں۔ صرف جاننے والوں کی فائلیں کھولیں۔",
  "سلامة المرفقات: يفحص الخادم النوع والحجم وحدود المعدل، لكن الملفات غير مفحوصة فيروسات (لا ماسح مهيأ بعد). افتح فقط مرفقات من تعرفهم.",
  "附件安全：服务器检查类型、大小和速率限制，但文件未病毒扫描（尚未配置扫描器）。仅打开认识的人的附件。",
  "Keselamatan lampiran: jenis, saiz dan had kadar disemak pelayan, tetapi fail tidak diimbas virus (tiada pengimbas dikonfigurasi lagi). Buka hanya lampiran dari orang dikenali."
 ],
 [
  "Two equal lines (debit = credit), posted atomically and immutable afterwards; correct mistakes with a reversal by a different finance checker. Multi-line journals use the same RPC.",
  "دو برابر سطریں، بعد میں تبدیلی نہیں؛ اصلاح reversal سے۔",
  "سطران متساويان (مدين = دائن)، يُنشران ذريًا وغير قابلين للتغيير بعد؛ صحح الأخطاء بعكس بواسطة مدقق مالية مختلف. اليوميات متعددة السطور تستخدم RPC نفسه.",
  "两行相等（借方 = 贷方），原子发布且之后不可变；由不同财务审核者以冲正纠正错误。多行日记使用同一 RPC。",
  "Dua baris sama (debit = kredit), disiarkan atomik dan tidak boleh ubah selepas; betulkan kesilapan dengan pembalikan oleh penyemak kewangan berbeza. Jurnal berbilang baris menggunakan RPC sama."
 ],
 [
  "Payments are OFF and email sending is blocked (SMTP): the scheduler only records renewal invoices/receipts (no charge, money moved: no) and queues reminder emails — nothing is sent.",
  "ادائیگیاں بند ہیں اور ای میل بھیجنا رکا ہوا ہے (SMTP): شیڈیولر صرف تجدید انوائس/رسید درج کرتا ہے (کوئی چارج نہیں) اور یاد دہانی ای میل قطار میں رکھتا ہے — کچھ بھیجا نہیں جاتا۔",
  "المدفوعات متوقفة وإرسال البريد محظور (SMTP): يسجل المجدول فقط فواتير/إيصالات تجديد (لا خصم، أموال متحركة: لا) ويقيد رسائل تذكير — لا يُرسل شيء.",
  "付款已关闭且邮件发送受阻 (SMTP)：调度器仅记录续订发票/收据（无收费、资金转移：否）并排队提醒邮件——不发送任何内容。",
  "Pembayaran DIMATIKAN dan penghantaran e-mel disekat (SMTP): penjadual hanya merekod invois/resit pembaharuan (tiada caj, wang bergerak: tidak) dan beratur e-mel peringatan — tiada dihantar."
 ],
 [
  "Your subscription, renewal, record-only invoices and receipts, payment-due records, refunds, disputes, credits and export. Payments are OFF; no money moves and no card is collected.",
  "آپ کی سبسکرپشن، تجدید، ریکارڈ انوائس و رسید، ریفنڈ، تنازع، کریڈٹس اور برآمد۔ ادائیگیاں بند ہیں۔",
  "اشتراكك وتجديدك وفواتير وإيصالات للتسجيل فقط وسجلات مستحقة واستردادات ونزاعات وأرصدة وتصدير. المدفوعات متوقفة؛ لا تتحرك أموال ولا تُجمع بطاقة.",
  "您的订阅、续订、仅记录发票和收据、应付款记录、退款、争议、积分和导出。付款已关闭；无资金转移，不收集卡。",
  "Langganan, pembaharuan, invois dan resit rekod sahaja, rekod bayaran perlu, bayaran balik, pertikaian, kredit dan eksport anda. Pembayaran DIMATIKAN; tiada wang bergerak dan tiada kad dikumpul."
 ],
 [
  "You stay bookable at any time and are flagged “availability not set” in matching. Set windows below to switch enforcement on; existing lessons are never cancelled by setting windows.",
  "آپ کسی بھی وقت بک ہو سکتے ہیں اور matching میں ”دستیابی درج نہیں“ نظر آئیں گے۔ نیچے اوقات درج کریں تو نفاذ آن ہو جائے گا؛ موجودہ کلاسز منسوخ نہیں ہوں گی۔",
  "تبقى قابلًا للحجز أي وقت وتُعلّم «التوفر غير معيّن» في المطابقة. عيّن نوافذ أدناه لتفعيل الفرض؛ لا تُلغى دروس حالية بتعيين النوافذ أبدًا.",
  "您随时可预订，并在匹配中标记为“未设置可用性”。在下方设置时段以开启强制；设置时段绝不取消现有课程。",
  "Anda kekal boleh ditempah bila-bila masa dan dibendera “ketersediaan tidak ditetapkan” dalam pemadanan. Tetapkan tetingkap di bawah untuk menghidupkan penguatkuasaan; pelajaran sedia ada tidak pernah dibatalkan dengan menetapkan tetingkap."
 ],
 [
  "Sponsored placements are separate from the list below and do not change its order (ranking weight 0). They rotate daily, never by budget. Payments are off, so budgets are record-only.",
  "اشتہاری جگہیں نیچے والی فہرست سے الگ ہیں اور اس کی ترتیب نہیں بدلتیں۔ یہ روزانہ بدلتی ہیں، بجٹ کے حساب سے نہیں۔ ادائیگی بند ہے، بجٹ صرف ریکارڈ کے لیے ہے۔",
  "المواضع الممولة منفصلة عن القائمة أدناه ولا تغير ترتيبها (وزن ترتيب 0). تدور يوميًا، لا حسب الميزانية أبدًا. المدفوعات متوقفة، فالميزانيات للتسجيل فقط.",
  "赞助展示与下方列表分开，不改变其顺序（排名权重 0）。每日轮换，绝不按预算。付款已关闭，预算仅记录。",
  "Penempatan ditaja berasingan dari senarai di bawah dan tidak menukar susunannya (berat kedudukan 0). Ia berputar harian, tidak pernah mengikut bajet. Pembayaran dimatikan, jadi bajet rekod sahaja."
 ],
 [
  "Saving a real change sends the requirement back to admin review; tutors who already offered are notified and their offers stay submitted. Never put a phone number, email or address here.",
  "اصل تبدیلی محفوظ کرنے پر طلب دوبارہ ایڈمن جائزے میں جائے گی؛ پیشکش کرنے والے اساتذہ کو اطلاع ملے گی اور ان کی پیشکشیں رہیں گی۔ یہاں نمبر، ای میل یا پتا کبھی نہ لکھیں۔",
  "حفظ تغيير حقيقي يعيد المتطلب لمراجعة المسؤول؛ يُبلّغ المعلمون الذين عرضوا وتبقى عروضهم مقدمة. لا تضع هاتفًا أو بريدًا أو عنوانًا هنا أبدًا.",
  "保存真实更改将需求送回管理员审核；已报价导师收到通知，报价保持已提交。切勿在此放电话、邮箱或地址。",
  "Menyimpan perubahan sebenar menghantar keperluan kembali ke semakan admin; tutor yang sudah menawarkan dimaklumkan dan tawaran kekal dihantar. Jangan sesekali letak nombor telefon, e-mel atau alamat di sini."
 ],
 [
  "Enforced on the server for search, chat and contact-unlock. Admin accounts are exempt. Anonymous visitors are counted by a hashed network/device fingerprint — no raw IP address is stored.",
  "تلاش، چیٹ اور رابطہ کھولنے پر سرور نافذ کرتا ہے۔ ایڈمن مستثنیٰ ہے۔ مہمانوں کا خام IP محفوظ نہیں ہوتا۔",
  "يُفرض على الخادم للبحث والدردشة وفتح الاتصال. حسابات المسؤول معفاة. يُحسب الزوار المجهولون ببصمة شبكة/جهاز مجزأة — لا يُخزن IP خام.",
  "在服务器上对搜索、聊天和联系解锁强制执行。管理员账户豁免。匿名访客以哈希网络/设备指纹计数——不存储原始 IP。",
  "Dikuatkuasakan di pelayan untuk carian, sembang dan buka kunci hubungan. Akaun admin dikecualikan. Pelawat tanpa nama dikira dengan cap jari rangkaian/peranti dicincang — tiada alamat IP mentah disimpan."
 ],
 [
  "You have a verified authenticator, so sensitive role grants are refused until this session passes the authenticator challenge (aal2). Sign in again and enter the 6-digit code, then retry.",
  "آپ کا authenticator تصدیق شدہ ہے، اس لیے حساس role grants اس وقت تک رد ہوں گے جب تک یہ session authenticator کوڈ (aal2) نہ دے۔ دوبارہ سائن ان کر کے 6 ہندسوں کا کوڈ دیں۔",
  "لديك مصادق موثق، فتُرفض منح الأدوار الحساسة حتى تجتاز هذه الجلسة تحدي المصادق (aal2). سجّل الدخول مجددًا وأدخل رمز 6 أرقام، ثم أعد المحاولة.",
  "您有已验证身份验证器，因此敏感角色授予被拒绝，直至此会话通过身份验证器挑战 (aal2)。重新登录并输入 6 位代码，然后重试。",
  "Anda mempunyai pengesah disahkan, jadi pemberian peranan sensitif ditolak sehingga sesi ini lulus cabaran pengesah (aal2). Log masuk semula dan masukkan kod 6 digit, kemudian cuba lagi."
 ],
 [
  "Record-only while payments are OFF. Only HMAC-verified webhook events can post, exactly once, as a balanced journal — no provider, sandbox or Edge receiver is connected and no money moves.",
  "ادائیگی بند ہونے تک صرف ریکارڈ۔ صرف تصدیق شدہ webhook events، ایک بار، متوازن جرنل کے طور پر۔",
  "للتسجيل فقط أثناء إيقاف المدفوعات. أحداث webhook موثقة HMAC فقط يمكنها النشر، مرة واحدة بالضبط، كيومية متوازنة — لا مزود أو sandbox أو مستقبل Edge متصل ولا تتحرك أموال.",
  "付款关闭期间仅记录。仅 HMAC 验证的 webhook 事件可恰好一次发布为平衡日记——未连接提供商、sandbox 或 Edge 接收器，无资金转移。",
  "Rekod sahaja semasa pembayaran DIMATIKAN. Hanya peristiwa webhook disahkan HMAC boleh disiarkan, tepat sekali, sebagai jurnal seimbang — tiada penyedia, sandbox atau penerima Edge disambungkan dan tiada wang bergerak."
 ],
 [
  "Holiday or unavailable blocks lessons that day/time even inside your windows. Extra adds availability outside your windows for one date. Leave times empty for a full-day holiday/unavailable.",
  "چھٹی یا غیر دستیابی اس دن/وقت کلاس روکتی ہے۔ اضافی ایک تاریخ کے لیے اوقات سے باہر دستیابی بڑھاتا ہے۔ پورے دن کے لیے وقت خالی چھوڑیں۔",
  "العطلة أو غير المتاح يحظر دروس ذلك اليوم/الوقت حتى داخل نوافذك. الإضافي يضيف توفرًا خارج نوافذك لتاريخ واحد. اترك الأوقات فارغة لعطلة/غير متاح يوم كامل.",
  "假期或不可用会阻止该日/时间的课程，即使在您的时段内。额外为一个日期在时段外增加可用性。全天假期/不可用请留空时间。",
  "Cuti atau tidak tersedia menyekat pelajaran hari/masa itu walaupun dalam tetingkap anda. Tambahan menambah ketersediaan luar tetingkap untuk satu tarikh. Biarkan masa kosong untuk cuti/tidak tersedia sehari penuh."
 ],
 [
  "Deprecated versions keep working until their sunset date; unknown or sunset versions are refused by versioned endpoints with an upgrade message. Existing unversioned endpoints are unchanged.",
  "پرانے ورژن بند ہونے کی تاریخ تک چلتے ہیں؛ نامعلوم یا بند ورژن اپڈیٹ پیغام کے ساتھ رد ہوتے ہیں۔",
  "تبقى الإصدارات المهملة تعمل حتى تاريخ إيقافها؛ الإصدارات المجهولة أو المتوقفة ترفضها نقاط نهاية بإصدارات برسالة ترقية. نقاط النهاية غير المصدّرة الحالية دون تغيير.",
  "已弃用版本在停用日期前继续工作；未知或已停用版本被版本化端点以升级消息拒绝。现有无版本端点不变。",
  "Versi ditamatkan terus berfungsi sehingga tarikh tamat; versi tidak diketahui atau ditamatkan ditolak endpoint berversi dengan mesej naik taraf. Endpoint tanpa versi sedia ada tidak berubah."
 ],
 [
  "Isolation: jobs, applicants, private notes and team lists of one organisation are never shown inside another. Switching changes the active organisation on the server, not just on this device.",
  "علیحدگی: ایک ادارے کے کام، درخواست گزار، نجی نوٹ اور ٹیم دوسرے ادارے میں کبھی نہیں دکھتے۔ تبدیلی سرور پر محفوظ ہوتی ہے۔",
  "العزل: وظائف ومتقدمو وملاحظات خاصة وقوائم فريق مؤسسة لا تُعرض داخل أخرى أبدًا. التبديل يغير المؤسسة النشطة على الخادم، لا على هذا الجهاز فقط.",
  "隔离：一个组织的职位、申请者、私人备注和团队列表绝不在另一个内显示。切换更改服务器上的活跃组织，而非仅此设备。",
  "Pengasingan: kerja, pemohon, nota peribadi dan senarai pasukan satu organisasi tidak pernah ditunjukkan dalam lain. Penukaran menukar organisasi aktif di pelayan, bukan hanya peranti ini."
 ],
 [
  "Our coordinator assigned these lessons to you after checking subject, language and your availability for the whole time. Accepting schedules the lesson; declining sends it back for reassignment.",
  "Coordinator نے یہ کلاسز آپ کو assign کی ہیں۔ قبول کرنے سے کلاس شیڈول ہو جائے گی۔",
  "عيّن منسقنا هذه الدروس لك بعد فحص الموضوع واللغة وتوفرك للوقت كله. القبول يجدول الدرس؛ الرفض يعيده لإعادة تعيين.",
  "我们的协调员在检查科目、语言和您整个时间的可用性后为您分配这些课程。接受安排课程；拒绝退回重新分配。",
  "Penyelaras kami menetapkan pelajaran ini kepada anda selepas menyemak subjek, bahasa dan ketersediaan anda keseluruhan masa. Menerima menjadualkan pelajaran; menolak menghantarnya kembali untuk penetapan semula."
 ],
 [
  "Courses are online only — home tuition is OFF. Payments are OFF: prices are shown for information only, expressing interest or requesting enrollment takes no money, and checkout is switched off.",
  "کورسز صرف آن لائن ہیں — گھر ٹیوشن بند ہے۔ ادائیگیاں بند ہیں: قیمتیں صرف معلومات کے لیے ہیں، دلچسپی یا داخلہ درخواست پر کوئی رقم نہیں لی جاتی۔",
  "الدورات عبر الإنترنت فقط — التدريس المنزلي متوقف. المدفوعات متوقفة: الأسعار للمعلومات فقط، وإبداء الاهتمام أو طلب التسجيل لا يأخذ أي مال، والدفع معطّل.",
  "课程仅限在线 — 家庭辅导已关闭。付款已关闭：价格仅供参考，表达兴趣或申请报名不收取任何费用，结账已关闭。",
  "Kursus dalam talian sahaja — tuisyen di rumah DIMATIKAN. Pembayaran DIMATIKAN: harga untuk maklumat sahaja, menyatakan minat atau meminta pendaftaran tidak mengambil wang, dan pembayaran keluar dimatikan."
 ],
 [
  "A lesson must fit fully inside your windows (adjacent windows join up). Windows do not cross midnight — add a window on each day for late-night lessons. Saving replaces all windows below at once.",
  "کلاس مکمل طور پر اوقات کے اندر ہونی چاہیے۔ اوقات آدھی رات پار نہیں کرتے۔ محفوظ کرنے سے تمام اوقات ایک ساتھ بدل جاتے ہیں۔",
  "يجب أن يناسب الدرس نوافذك بالكامل (النوافذ المتجاورة تنضم). النوافذ لا تعبر منتصف الليل — أضف نافذة كل يوم لدروس آخر الليل. الحفظ يستبدل كل النوافذ أدناه دفعة واحدة.",
  "课程必须完全在您的时段内（相邻时段连接）。时段不跨午夜——深夜课程每天添加时段。保存一次替换下方所有时段。",
  "Pelajaran mesti muat sepenuhnya dalam tetingkap anda (tetingkap bersebelahan bercantum). Tetingkap tidak melintasi tengah malam — tambah tetingkap setiap hari untuk pelajaran lewat malam. Menyimpan menggantikan semua tetingkap di bawah serentak."
 ],
 [
  "Sponsored placements are separate from the listings on this page and do not change their order (ranking weight 0). They rotate daily, never by budget. Payments are off, so budgets are record-only.",
  "اشتہاری جگہیں اس صفحے کی فہرست سے الگ ہیں اور اس کی ترتیب نہیں بدلتیں۔ یہ روزانہ بدلتی ہیں، بجٹ کے حساب سے نہیں۔ ادائیگی بند ہے، بجٹ صرف ریکارڈ کے لیے ہے۔",
  "المواضع الممولة منفصلة عن قوائم هذه الصفحة ولا تغير ترتيبها (وزن ترتيب 0). تدور يوميًا، لا حسب الميزانية أبدًا. المدفوعات متوقفة، فالميزانيات للتسجيل فقط.",
  "赞助展示与此页列表分开，不改变顺序（排名权重 0）。每日轮换，绝不按预算。付款已关闭，预算仅记录。",
  "Penempatan ditaja berasingan dari penyenaraian halaman ini dan tidak menukar susunannya (berat kedudukan 0). Ia berputar harian, tidak pernah mengikut bajet. Pembayaran dimatikan, jadi bajet rekod sahaja."
 ],
 [
  "Error contract for app developers: validation = code 22023 with details {error_code, field}; forbidden = 42501; rate limit = 54000 with retry_after_seconds. Branch on codes, never on message text.",
  "ڈویلپرز کے لیے ایرر معاہدہ: 22023 توثیق، 42501 ممنوع، 54000 حد۔",
  "عقد خطأ لمطوري التطبيقات: التحقق = رمز 22023 مع تفاصيل {error_code, field}؛ محظور = 42501؛ حد معدل = 54000 مع retry_after_seconds. تفرع على الرموز، لا نص الرسالة أبدًا.",
  "应用开发者错误契约：验证 = 代码 22023 附详情 {error_code, field}；禁止 = 42501；速率限制 = 54000 附 retry_after_seconds。按代码分支，绝不按消息文本。",
  "Kontrak ralat untuk pembangun aplikasi: pengesahan = kod 22023 dengan butiran {error_code, field}; dilarang = 42501; had kadar = 54000 dengan retry_after_seconds. Cabang pada kod, tidak pernah teks mesej."
 ],
 [
  "Record-only while payments are OFF: preparing, approving and executing here moves no money and edits no balance. A second finance person must approve; nobody can check or execute their own proposal.",
  "ادائیگیاں بند ہونے پر یہ صرف ریکارڈ ہے: یہاں تیاری، منظوری اور execution سے کوئی رقم نہیں چلتی اور کوئی بیلنس نہیں بدلتا۔ دوسرے مالی فرد کی منظوری لازم ہے؛ کوئی اپنی تجویز خود منظور یا execute نہیں کر سکتا۔",
  "للتسجيل فقط أثناء إيقاف المدفوعات: الإعداد والموافقة والتنفيذ هنا لا يحرك أموالًا ولا يحرر رصيدًا. يجب أن يوافق شخص مالية ثانٍ؛ لا أحد يمكنه فحص أو تنفيذ اقتراحه.",
  "付款关闭期间仅记录：此处准备、批准和执行不转移资金也不编辑余额。须第二位财务人员批准；无人可审核或执行自己的提案。",
  "Rekod sahaja semasa pembayaran DIMATIKAN: menyediakan, meluluskan dan melaksanakan di sini tidak menggerakkan wang dan tidak menyunting baki. Orang kewangan kedua mesti meluluskan; tiada siapa boleh menyemak atau melaksanakan cadangan sendiri."
 ],
 [
  "Preview first, then confirm. An admin reviews every requirement before approved tutors can see it and send offers. Never put a phone number, email, address or a child's private details in this form.",
  "پہلے جھلک دیکھیں، پھر تصدیق کریں۔ ہر طلب کا پہلے ایڈمن جائزہ لیتا ہے، پھر منظور شدہ اساتذہ دیکھ کر پیشکش بھیج سکتے ہیں۔ اس فارم میں نمبر، ای میل، پتا یا بچے کی نجی تفصیلات کبھی نہ لکھیں۔",
  "عاين أولًا، ثم أكد. يراجع مسؤول كل متطلب قبل أن يراه المعلمون المعتمدون ويرسلوا عروضًا. لا تضع هاتفًا أو بريدًا أو عنوانًا أو تفاصيل طفل خاصة في هذا النموذج أبدًا.",
  "先预览，然后确认。管理员审核每个需求，然后已批准导师才能看到并发送报价。切勿在此表单放电话、邮箱、地址或儿童私人详情。",
  "Pratonton dahulu, kemudian sahkan. Admin menyemak setiap keperluan sebelum tutor diluluskan melihatnya dan menghantar tawaran. Jangan sesekali letak nombor telefon, e-mel, alamat atau butiran peribadi kanak-kanak dalam borang ini."
 ],
 [
  "Payments are OFF: these are records only — no money has moved, nothing is payable now, no card is asked for or stored, and checkout is switched off. Home tuition and the verification fee are OFF too.",
  "ادائیگیاں بند ہیں: یہ صرف ریکارڈ ہیں — کوئی رقم نہیں گئی، ابھی کچھ واجب الادا نہیں، کارڈ نہیں مانگا جاتا۔",
  "المدفوعات متوقفة: هذه سجلات فقط — لم تتحرك أموال، لا شيء مستحق الآن، لا تُطلب بطاقة أو تُخزن، والدفع متوقف. الدروس المنزلية ورسوم التحقق متوقفة أيضًا.",
  "付款已关闭：这些仅记录——没有资金转移，现在无应付，不要求或存储卡，结账已关闭。家庭辅导和验证费也已关闭。",
  "Pembayaran DIMATIKAN: ini rekod sahaja — tiada wang bergerak, tiada perlu dibayar sekarang, tiada kad diminta atau disimpan, dan pembayaran dimatikan. Tuisyen rumah dan yuran pengesahan juga DIMATIKAN."
 ],
 [
  "A job's market is its own country, else its institute's, else the owner's. With an allowlist, a job with no country is not public. The list is kept even in allow-all mode so switching back is one step.",
  "ملازمت کی مارکیٹ اس کا اپنا ملک ہے، ورنہ ادارے کا، ورنہ مالک کا۔",
  "سوق وظيفة بلدها، وإلا معهدها، وإلا مالكها. مع قائمة سماح، وظيفة بلا بلد ليست عامة. تُحتفظ القائمة حتى في وضع السماح للكل ليكون الرجوع خطوة واحدة.",
  "职位市场是其自己的国家，否则其机构，否则所有者。有允许列表时，无国家的职位不公开。即使在全部允许模式也保留列表，以便一步切换回。",
  "Pasaran kerja ialah negaranya sendiri, jika tidak institutnya, jika tidak pemiliknya. Dengan senarai benarkan, kerja tanpa negara tidak awam. Senarai disimpan walaupun mod benarkan semua supaya kembali satu langkah."
 ],
 [
  "Search shows name, role and status only — never email or contact number. Every search is audit-logged. Pick a learner to open their read-only billing; the user-ID box remains as a fallback where shown.",
  "تلاش میں صرف نام، کردار اور حالت آتی ہے — ای میل یا نمبر کبھی نہیں۔ ہر تلاش آڈٹ میں درج ہوتی ہے۔",
  "يُظهر البحث الاسم والدور والحالة فقط — لا بريد أو رقم اتصال أبدًا. كل بحث يُسجل تدقيقًا. اختر متعلمًا لفتح فوترته للقراءة فقط؛ يبقى صندوق ID المستخدم بديلًا حيث يُعرض.",
  "搜索仅显示姓名、角色和状态——绝不显示邮箱或联系电话。每次搜索记入审计。选择学习者打开其只读账单；用户 ID 框在显示处保留为备选。",
  "Carian menunjukkan nama, peranan dan status sahaja — tidak pernah e-mel atau nombor hubungan. Setiap carian direkod audit. Pilih pelajar untuk membuka pengebilan baca sahaja; kotak ID pengguna kekal sandaran di mana ditunjukkan."
 ],
 [
  "leads are free once in your lifetime. Academy jobs are never paid leads. Older low-response requirements can become free. The exact price for each requirement is quoted below and locked before you apply.",
  "leads زندگی میں ایک بار مفت ہیں۔ اکیڈمی کے کام کبھی paid leads نہیں۔ پرانی کم جواب والی ضرورتیں مفت ہو سکتی ہیں۔ ہر ضرورت کی اصل قیمت نیچے quote کر کے درخواست سے پہلے مقفل کی جاتی ہے۔",
  "العملاء المحتملون مجانيون مرة في حياتك. وظائف الأكاديمية ليست عملاء مدفوعين أبدًا. متطلبات قديمة منخفضة الاستجابة قد تصبح مجانية. السعر الدقيق لكل متطلب يُعرض أدناه ويُقفل قبل التقديم.",
  "线索在您一生中免费一次。学院职位绝不是付费线索。较旧的低响应需求可变为免费。每个需求的确切价格在下方报价并在申请前锁定。",
  "prospek percuma sekali seumur hidup anda. Kerja akademi tidak pernah prospek berbayar. Keperluan respons rendah lebih lama boleh menjadi percuma. Harga tepat setiap keperluan disebut di bawah dan dikunci sebelum anda memohon."
 ],
 [
  "Only record a backup that really ran. Evidence reference (where the backup/export is kept) and checksum are required for a passing run; recording a fresh passing run auto-resolves the staleness incident.",
  "صرف وہی backup درج کریں جو واقعی چلا ہو۔ کامیاب run کے لیے evidence reference (backup/export کہاں رکھا ہے) اور checksum لازمی ہیں؛ تازہ کامیاب run درج کرنے سے staleness incident خود حل ہو جائے گا۔",
  "سجّل فقط نسخًا احتياطيًا جرى فعلًا. مرجع الدليل (حيث يُحتفظ بالنسخ/التصدير) والمجموع الاختباري مطلوبان لتشغيل ناجح؛ تسجيل تشغيل ناجح حديث يحل حادث القدم تلقائيًا.",
  "仅记录真正运行过的备份。通过运行需要证据引用（备份/导出存放处）和校验和；记录新鲜通过运行自动解决陈旧事件。",
  "Rekod hanya sandaran yang benar-benar berjalan. Rujukan bukti (di mana sandaran/eksport disimpan) dan checksum diperlukan untuk larian lulus; merekod larian lulus segar menyelesaikan insiden lapuk automatik."
 ],
 [
  "The old booking stays in history as “replaced”; the new teacher gets the same time. On a recurring series only that one lesson changes teacher. If the new teacher is busy (buffer/capacity), nothing changes.",
  "پرانی بکنگ تاریخ میں رہتی ہے؛ نیا استاد اسی وقت پر آتا ہے۔ سیریز میں صرف وہی ایک کلاس بدلتی ہے۔",
  "يبقى الحجز القديم في التاريخ «مستبدلًا»؛ يحصل المعلم الجديد على الوقت نفسه. في سلسلة متكررة يتغير معلم ذلك الدرس فقط. إن كان المعلم الجديد مشغولًا (حاجز/سعة)، لا يتغير شيء.",
  "旧预订在历史中保留为“已替换”；新教师获得同一时间。重复系列中仅该课换教师。如果新教师忙（缓冲/容量），无任何变化。",
  "Tempahan lama kekal dalam sejarah sebagai “diganti”; guru baharu mendapat masa sama. Pada siri berulang hanya pelajaran itu menukar guru. Jika guru baharu sibuk (penimbal/kapasiti), tiada berubah."
 ],
 [
  "This course runs as the group class(es) below. Seat counts are live (capacity minus enrolled); the class roster is private and never shown. Requesting a seat is free — payments are OFF and nothing is charged.",
  "یہ کورس نیچے دی گئی گروپ کلاس(وں) میں چلتا ہے۔ نشستوں کی تعداد براہ راست ہے؛ کلاس کی فہرست نجی ہے اور کبھی نہیں دکھائی جاتی۔ نشست کی درخواست مفت ہے — ادائیگیاں بند ہیں۔",
  "تجري هذه الدورة كفصل/فصول جماعية أدناه. أعداد المقاعد حية (السعة ناقص المسجلين)؛ قائمة الفصل خاصة ولا تُعرض أبدًا. طلب مقعد مجاني — المدفوعات متوقفة ولا يُخصم شيء.",
  "此课程以下方团体课程运行。座位数实时（容量减已报名）；课程名单私密，绝不显示。申请座位免费——付款已关闭，不收费。",
  "Kursus ini berjalan sebagai kelas kumpulan di bawah. Kiraan tempat hidup (kapasiti tolak didaftarkan); senarai kelas peribadi dan tidak pernah ditunjukkan. Meminta tempat percuma — pembayaran DIMATIKAN dan tiada dicaj."
 ],
 [
  "Lessons can only be accepted/scheduled inside your weekly windows below (plus extra exceptions; holidays block). Requests outside your windows can still arrive, but accepting them will be refused by the server.",
  "کلاسز صرف نیچے دیے ہفتہ وار اوقات کے اندر قبول/شیڈول ہو سکتی ہیں۔ باہر کی درخواستیں آ سکتی ہیں مگر قبول کرنا سرور رد کر دے گا۔",
  "يمكن قبول/جدولة الدروس داخل نوافذك الأسبوعية أدناه فقط (مع استثناءات إضافية؛ العطلات تحظر). طلبات خارج نوافذك قد تصل، لكن قبولها سيرفضه الخادم.",
  "课程只能在下方每周时段内接受/安排（加额外例外；假期阻止）。时段外请求仍可到达，但接受将被服务器拒绝。",
  "Pelajaran hanya boleh diterima/dijadualkan dalam tetingkap mingguan anda di bawah (tambah pengecualian tambahan; cuti menyekat). Permintaan luar tetingkap masih boleh tiba, tetapi menerimanya ditolak pelayan."
 ],
 [
  "Saving applies immediately on the server: publishing, the public jobs list and new applications follow the switch; existing applications and individual learner requests are untouched. Every save is audit-logged.",
  "محفوظ کرتے ہی سرور پر فوری لاگو ہوتا ہے؛ ہر تبدیلی آڈٹ میں درج ہوتی ہے۔",
  "ينطبق الحفظ فورًا على الخادم: النشر وقائمة الوظائف العامة والطلبات الجديدة تتبع المفتاح؛ الطلبات الحالية وطلبات المتعلمين الأفراد دون مساس. كل حفظ يُسجل تدقيقًا.",
  "保存立即在服务器生效：发布、公开职位列表和新申请遵循开关；现有申请和个人学习者请求不受影响。每次保存记入审计。",
  "Menyimpan terpakai serta-merta di pelayan: penerbitan, senarai kerja awam dan permohonan baharu mengikut suis; permohonan sedia ada dan permintaan pelajar individu tidak disentuh. Setiap simpan direkod audit."
 ],
 [
  "Site stays noindex until the owner launch decision. Staging setup steps are documented in staging-config-2026-12-17.md (goal files) — no separate staging project exists yet, and no secrets belong in that document.",
  "مالک کے فیصلے تک noindex رہے گا۔",
  "يبقى الموقع noindex حتى قرار إطلاق المالك. خطوات إعداد staging موثقة في staging-config-2026-12-17.md (ملفات الهدف) — لا مشروع staging منفصل بعد، ولا أسرار في ذلك المستند.",
  "网站在所有者发布决定前保持 noindex。暂存设置步骤记录在 staging-config-2026-12-17.md（目标文件）——尚无单独暂存项目，该文件不应有秘密。",
  "Tapak kekal noindex sehingga keputusan pelancaran pemilik. Langkah persediaan staging didokumenkan dalam staging-config-2026-12-17.md (fail matlamat) — tiada projek staging berasingan lagi, dan tiada rahsia dalam dokumen itu."
 ],
 [
  "Invite a recruiter by email. The invite is recorded here; no email is sent until email sending is connected. They accept after registering with that same email. Invites expire after 14 days; invite again to extend.",
  "بھرتی کنندہ کو ای میل سے مدعو کریں۔ دعوت یہاں درج ہوتی ہے؛ ای میل بھیجنا جڑنے تک کوئی ای میل نہیں جاتی۔ وہ اسی ای میل سے رجسٹر کر کے قبول کرتے ہیں۔ دعوت 14 دن بعد ختم ہو جاتی ہے؛ بڑھانے کے لیے دوبارہ مدعو کریں۔",
  "ادعُ مجندًا بالبريد. تُسجل الدعوة هنا؛ لا يُرسل بريد حتى يُوصل إرسال البريد. يقبلون بعد التسجيل بالبريد نفسه. تنتهي الدعوات بعد 14 يومًا؛ ادعُ مجددًا للتمديد.",
  "通过邮箱邀请招聘者。邀请记录在此；邮件发送连接前不发送邮件。他们用同一邮箱注册后接受。邀请 14 天后过期；再次邀请以延长。",
  "Jemput perekrut melalui e-mel. Jemputan direkodkan di sini; tiada e-mel dihantar sehingga penghantaran e-mel disambungkan. Mereka menerima selepas mendaftar e-mel sama. Jemputan tamat selepas 14 hari; jemput lagi untuk memanjangkan."
 ],
 [
  "Privileged staff accounts must set up Google Authenticator before using admin pages. This protects tutor approvals, roles and settings. Set it up in Settings, then come back — you are not locked out of your account.",
  "بااختیار عملے کے اکاؤنٹ کو ایڈمن صفحے استعمال کرنے سے پہلے Google Authenticator لگانا ہوگا۔ اس سے استاد منظوری، roles اور ترتیبات محفوظ رہتی ہیں۔ Settings میں لگا کر واپس آئیں — آپ کا اکاؤنٹ بند نہیں ہوا۔",
  "يجب أن تعيّن حسابات الموظفين المميزة Google Authenticator قبل استخدام صفحات المسؤول. يحمي هذا موافقات المعلمين والأدوار والإعدادات. عيّنه في الإعدادات، ثم عد — لست مقفلًا من حسابك.",
  "特权员工账户在使用管理员页面前必须设置 Google Authenticator。这保护导师批准、角色和设置。在设置中设置，然后返回——您未被锁在账户外。",
  "Akaun kakitangan istimewa mesti menyediakan Google Authenticator sebelum menggunakan halaman admin. Ini melindungi kelulusan tutor, peranan dan tetapan. Sediakannya dalam Tetapan, kemudian kembali — anda tidak terkunci dari akaun."
 ],
 [
  "Payments are OFF. Everything on this page is a record only: no money has moved, nothing is payable now, no card is asked for or stored, and checkout is switched off. Home tuition and the verification fee are OFF too.",
  "ادائیگیاں بند ہیں۔ اس صفحے پر سب کچھ صرف ریکارڈ ہے: کوئی رقم نہیں گئی، ابھی کچھ واجب الادا نہیں، کارڈ نہیں مانگا جاتا۔",
  "المدفوعات متوقفة. كل ما في هذه الصفحة سجل فقط: لم تتحرك أموال، لا شيء مستحق الآن، لا تُطلب بطاقة أو تُخزن، والدفع متوقف. الدروس المنزلية ورسوم التحقق متوقفة أيضًا.",
  "付款已关闭。此页一切仅记录：没有资金转移，现在无应付，不要求或存储卡，结账已关闭。家庭辅导和验证费也已关闭。",
  "Pembayaran DIMATIKAN. Semua di halaman ini rekod sahaja: tiada wang bergerak, tiada perlu dibayar sekarang, tiada kad diminta atau disimpan, dan pembayaran dimatikan. Tuisyen rumah dan yuran pengesahan juga DIMATIKAN."
 ],
 [
  "Read-only department oversight from real records. Payments, home tuition and the verification fee stay OFF; finance figures are record-only and move no money. Sections your account may not see are withheld by the server.",
  "اصل ریکارڈ سے صرف دیکھنے کی نگرانی۔ ادائیگی، گھر ٹیوشن اور verification فیس بند ہیں؛ مالی اعداد صرف ریکارڈ ہیں۔",
  "إشراف أقسام للقراءة فقط من سجلات حقيقية. المدفوعات والدروس المنزلية ورسوم التحقق تبقى متوقفة؛ أرقام المالية للتسجيل فقط ولا تحرك أموالًا. الأقسام التي قد لا يراها حسابك يحجبها الخادم.",
  "来自真实记录的只读部门监督。付款、家庭辅导和验证费保持关闭；财务数字仅记录，不转移资金。您的账户可能无法看到的部分由服务器保留。",
  "Pengawasan jabatan baca sahaja dari rekod sebenar. Pembayaran, tuisyen rumah dan yuran pengesahan kekal DIMATIKAN; angka kewangan rekod sahaja dan tidak menggerakkan wang. Bahagian akaun anda mungkin tidak lihat ditahan pelayan."
 ],
 [
  "That time is outside the tutor's weekly availability windows, so the lesson was not accepted/scheduled. Choose a time inside the tutor's availability, or ask the tutor to add an extra-availability exception for that date.",
  "یہ وقت استاد کے ہفتہ وار دستیابی اوقات سے باہر ہے، اس لیے کلاس قبول/شیڈول نہیں ہوئی۔ استاد کی دستیابی کے اندر وقت چنیں یا استاد سے اس تاریخ کے لیے اضافی دستیابی شامل کرنے کو کہیں۔",
  "ذلك الوقت خارج نوافذ توفر المعلم الأسبوعية، فلم يُقبل/يُجدول الدرس. اختر وقتًا داخل توفر المعلم، أو اطلب من المعلم إضافة استثناء توفر إضافي لذلك التاريخ.",
  "该时间在导师每周可用时段之外，因此课程未被接受/安排。选择导师可用时间内的时间，或请导师为该日期添加额外可用例外。",
  "Masa itu di luar tetingkap ketersediaan mingguan tutor, jadi pelajaran tidak diterima/dijadualkan. Pilih masa dalam ketersediaan tutor, atau minta tutor menambah pengecualian ketersediaan tambahan untuk tarikh itu."
 ],
 [
  "Market country codes are stored as the approved-markets decision record; switching markets on for learners is a separate step. Unsafe values (payments/home/verification ON, recording default ON) are refused by the server.",
  "ملک کوڈ منظور شدہ مارکیٹوں کا ریکارڈ ہیں؛ مارکیٹ آن کرنا الگ مرحلہ ہے۔ غیر محفوظ قدریں سرور رد کرے گا۔",
  "تُخزن رموز بلدان السوق كسجل قرار الأسواق المعتمدة؛ تفعيل الأسواق للمتعلمين خطوة منفصلة. القيم غير الآمنة (مدفوعات/منزل/تحقق مفعلة، تسجيل افتراضي مفعّل) يرفضها الخادم.",
  "市场国家代码存储为已批准市场决策记录；为学习者开启市场是单独步骤。不安全值（付款/家庭/验证开启、录制默认开启）被服务器拒绝。",
  "Kod negara pasaran disimpan sebagai rekod keputusan pasaran diluluskan; menghidupkan pasaran untuk pelajar langkah berasingan. Nilai tidak selamat (pembayaran/rumah/pengesahan HIDUP, rakaman lalai HIDUP) ditolak pelayan."
 ],
 [
  "Referral rewards are not switched on yet. Referrals are recorded only and no reward is promised. When an admin switches the program on, rewards will be promo credits only — spendable on Leresta, never withdrawable as cash.",
  "حوالہ انعامات ابھی آن نہیں ہیں۔ حوالے صرف درج ہوتے ہیں اور کوئی انعام وعدہ نہیں۔ جب منتظم پروگرام آن کرے گا تو انعام صرف پرومو کریڈٹ ہوگا — Leresta پر خرچ ہو سکے گا، نقد نہیں نکلے گا۔",
  "مكافآت الإحالة غير مفعلة بعد. تُسجل الإحالات فقط ولا تُعد مكافأة. عندما يفعّل مسؤول البرنامج، ستكون المكافآت أرصدة ترويجية فقط — قابلة للإنفاق على Leresta، لا تُسحب نقدًا أبدًا.",
  "推荐奖励尚未开启。推荐仅记录，不承诺奖励。管理员开启计划后，奖励仅为促销积分——可在 Leresta 花费，绝不能提现。",
  "Ganjaran rujukan belum dihidupkan. Rujukan direkod sahaja dan tiada ganjaran dijanjikan. Apabila admin menghidupkan program, ganjaran kredit promosi sahaja — boleh dibelanjakan di Leresta, tidak pernah boleh dikeluarkan tunai."
 ],
 [
  "Ask for a different teacher for one lesson or all future lessons of a series. An admin approves or rejects; the old lessons stay in history as replaced, never deleted. Paused series lessons keep their teacher until resumed.",
  "ایک کلاس یا سیریز کی تمام آئندہ کلاسوں کے لیے دوسرا استاد مانگیں۔ ایڈمن منظور یا رد کرتا ہے؛ پرانی کلاسیں تاریخ میں رہتی ہیں۔",
  "اطلب معلمًا مختلفًا لدرس واحد أو كل دروس سلسلة مستقبلية. يوافق مسؤول أو يرفض؛ تبقى الدروس القديمة في التاريخ مستبدلة، لا تُحذف أبدًا. دروس سلسلة متوقفة تحتفظ بمعلمها حتى الاستئناف.",
  "为一节课或系列所有未来课程申请不同教师。管理员批准或拒绝；旧课程在历史中保留为已替换，绝不删除。暂停系列课程在恢复前保留教师。",
  "Minta guru berbeza untuk satu pelajaran atau semua pelajaran masa depan siri. Admin meluluskan atau menolak; pelajaran lama kekal dalam sejarah diganti, tidak pernah dipadam. Pelajaran siri dijeda mengekalkan guru sehingga disambung."
 ],
 [
  "Leave institute ID empty for platform HR. An institute HR member enters only their own institute ID — the server refuses every other scope, and finance is denied. Overlapping interviews for the same interviewer are refused.",
  "پلیٹ فارم HR کے لیے انسٹیٹیوٹ ID خالی چھوڑیں۔",
  "اترك ID المعهد فارغًا لـ HR المنصة. عضو HR معهد يدخل ID معهده فقط — يرفض الخادم كل نطاق آخر، وتُرفض المالية. مقابلات متداخلة للمقابل نفسه مرفوضة.",
  "平台 HR 请留空机构 ID。机构 HR 成员仅输入自己机构 ID——服务器拒绝所有其他范围，财务被拒绝。同一面试官的重叠面试被拒绝。",
  "Biarkan ID institut kosong untuk HR platform. Ahli HR institut memasukkan ID institut sendiri sahaja — pelayan menolak setiap skop lain, dan kewangan dinafikan. Temu duga bertindih untuk penemu duga sama ditolak."
 ],
 [
  "Connection note: video is peer-to-peer. A TURN relay provider is not configured yet (setup_required), so on some strict office/school networks the video may not connect — use the Zoom/Meet link as backup until TURN is set up.",
  "TURN ابھی ترتیب نہیں دیا گیا۔",
  "ملاحظة اتصال: الفيديو نظير لنظير. مزود مرحّل TURN غير مهيأ بعد (setup_required)، فعلى بعض شبكات مكتب/مدرسة صارمة قد لا يتصل الفيديو — استخدم رابط Zoom/Meet احتياطيًا حتى يُعيّن TURN.",
  "连接说明：视频为点对点。TURN 中继提供商尚未配置 (setup_required)，因此在某些严格办公室/学校网络上视频可能无法连接——在 TURN 设置前使用 Zoom/Meet 链接作备份。",
  "Nota sambungan: video rakan-ke-rakan. Penyedia geganti TURN belum dikonfigurasi (setup_required), jadi pada sesetengah rangkaian pejabat/sekolah ketat video mungkin tidak bersambung — gunakan pautan Zoom/Meet sebagai sandaran sehingga TURN disediakan."
 ],
 [
  "Auto-post is service-role only (future Edge receiver) and defaults OFF; there is no browser auto-post button, so nobody can bypass maker/checker here. Receipts land in suspense until an allocation split is separately approved.",
  "خودکار پوسٹ صرف service-role سے، بطورِ اصل بند۔",
  "النشر التلقائي لدور الخدمة فقط (مستقبل Edge مستقبلي) ومتوقف افتراضيًا؛ لا زر نشر تلقائي في المتصفح، فلا أحد يتجاوز صانع/مدقق هنا. تصل الإيصالات إلى معلق حتى يُعتمد تقسيم تخصيص منفصلًا.",
  "自动发布仅限服务角色（未来 Edge 接收器）且默认关闭；无浏览器自动发布按钮，因此无人可在此绕过制作者/审核者。收据进入暂记，直至单独批准分配拆分。",
  "Siaran automatik peranan perkhidmatan sahaja (penerima Edge masa depan) dan lalai DIMATIKAN; tiada butang siaran automatik pelayar, jadi tiada siapa boleh memintas pembuat/penyemak di sini. Resit masuk suspense sehingga pembahagian peruntukan diluluskan berasingan."
 ],
 [
  "After account deletion is anonymized, the login (auth user) still needs the owner step: Supabase Dashboard → Tuvio project → Authentication → Users → delete that user, then mark done here. This page never deletes logins itself.",
  "حذف کے بعد لاگ ان مالک کو Supabase سے حذف کرنا ہے، پھر یہاں done کریں۔",
  "بعد إخفاء هوية حذف الحساب، ما زال تسجيل الدخول (مستخدم auth) يحتاج خطوة المالك: Supabase Dashboard → مشروع Tuvio → Authentication → Users → احذف ذلك المستخدم، ثم علّم منجزًا هنا. هذه الصفحة لا تحذف تسجيلات دخول بنفسها أبدًا.",
  "账户删除匿名化后，登录 (auth 用户) 仍需要所有者步骤：Supabase Dashboard → Tuvio 项目 → Authentication → Users → 删除该用户，然后在此标记完成。此页绝不自行删除登录。",
  "Selepas pemadaman akaun dianonimkan, log masuk (pengguna auth) masih memerlukan langkah pemilik: Supabase Dashboard → projek Tuvio → Authentication → Users → padam pengguna itu, kemudian tanda selesai di sini. Halaman ini tidak pernah memadam log masuk sendiri."
 ],
 [
  "Suspend removes the resource from the store and blocks entitled downloads; restore re-approves it. Decisions need a reason and are audit-logged; seller and reporter are notified. Refund execution is refused while payments are OFF.",
  "معطلی وسیلہ اسٹور سے ہٹاتی اور ڈاؤن لوڈ روکتی ہے؛ بحالی دوبارہ منظور کرتی ہے۔ فیصلے کے لیے وجہ لازمی اور آڈٹ درج ہوتا ہے۔ ادائیگیاں بند ہونے پر ریفنڈ عمل مسترد ہے۔",
  "الإيقاف يزيل المورد من المتجر ويحظر تنزيلات المستحقين؛ الاستعادة تعيد اعتماده. القرارات تحتاج سببًا وتُسجل تدقيقًا؛ يُبلّغ البائع والمبلّغ. تنفيذ الاسترداد مرفوض أثناء إيقاف المدفوعات.",
  "暂停将资源从商店移除并阻止有权下载；恢复重新批准。决策需要理由并记入审计；卖家和报告者收到通知。付款关闭期间拒绝执行退款。",
  "Penggantungan mengalih sumber dari kedai dan menyekat muat turun berhak; pemulihan meluluskannya semula. Keputusan memerlukan sebab dan direkod audit; penjual dan pelapor dimaklumkan. Pelaksanaan bayaran balik ditolak semasa pembayaran DIMATIKAN."
 ],
 [
  "Sensitive role grants are still allowed so you are not locked out, but each one is audit-logged with this warning. Enroll Google Authenticator in Settings; once enrolled, role grants will require a fresh authenticator code (aal2).",
  "حساس role grants اب بھی ممکن ہیں تاکہ آپ بند نہ ہوں، مگر ہر grant اس انتباہ کے ساتھ audit میں درج ہوگا۔ Settings میں Google Authenticator لگائیں؛ لگنے کے بعد role grants کے لیے تازہ کوڈ (aal2) لازمی ہوگا۔",
  "منح الأدوار الحساسة ما زالت مسموحة حتى لا تُقفل، لكن كل منها يُسجل تدقيقًا بهذا التحذير. سجّل Google Authenticator في الإعدادات؛ بعد التسجيل، ستحتاج منح الأدوار رمز مصادق حديثًا (aal2).",
  "敏感角色授予仍允许，以免您被锁外，但每项都附此警告记入审计。在设置中注册 Google Authenticator；注册后，角色授予将需要新的身份验证器代码 (aal2)。",
  "Pemberian peranan sensitif masih dibenarkan supaya anda tidak terkunci, tetapi setiap satu direkod audit dengan amaran ini. Daftarkan Google Authenticator dalam Tetapan; setelah didaftarkan, pemberian peranan memerlukan kod pengesah segar (aal2)."
 ],
 [
  "Default is OFF. Turning it ON only affects bookings whose provider is the Leresta classroom; Zoom/Google Meet bookings are unchanged. Without a TURN provider, some strict networks cannot connect. Recording is never captured or stored.",
  "پہلے سے بند ہے۔",
  "الافتراضي متوقف. تفعيله يؤثر فقط حجوزات مزودها فصل Leresta؛ حجوزات Zoom/Google Meet دون تغيير. دون مزود TURN، بعض الشبكات الصارمة لا تتصل. لا يُلتقط التسجيل أو يُخزن أبدًا.",
  "默认关闭。开启仅影响提供商为 Leresta 课堂的预订；Zoom/Google Meet 预订不变。没有 TURN 提供商，某些严格网络无法连接。绝不捕获或存储录制。",
  "Lalai DIMATIKAN. Menghidupkannya hanya menjejaskan tempahan penyedianya bilik darjah Leresta; tempahan Zoom/Google Meet tidak berubah. Tanpa penyedia TURN, sesetengah rangkaian ketat tidak boleh bersambung. Rakaman tidak pernah ditangkap atau disimpan."
 ],
 [
  "A tutor writes a report for a period; the numbers (lessons, attendance, homework) are computed by the server from real records. Drafts are visible only to the tutor/admin — the learner/guardian sees a report only after it is published.",
  "استاد مدت کی رپورٹ لکھتا ہے؛ اعداد سرور اصل ریکارڈ سے گنتا ہے۔ مسودہ صرف استاد/ایڈمن دیکھتا ہے؛ شائع ہونے کے بعد ہی طالب علم/سرپرست دیکھتا ہے۔",
  "يكتب معلم تقريرًا لفترة؛ الأعداد (دروس، حضور، واجب) يحسبها الخادم من سجلات حقيقية. المسودات مرئية للمعلم/المسؤول فقط — يرى المتعلم/الوصي تقريرًا فقط بعد نشره.",
  "导师为期间撰写报告；数字（课程、出勤、作业）由服务器从真实记录计算。草稿仅导师/管理员可见——学习者/监护人仅在发布后看到报告。",
  "Tutor menulis laporan untuk tempoh; nombor (pelajaran, kehadiran, kerja rumah) dikira pelayan dari rekod sebenar. Draf kelihatan tutor/admin sahaja — pelajar/penjaga melihat laporan hanya selepas diterbitkan."
 ],
 [
  "Purchased credits never expire. Free credits only expire if the expiry policy was on when they were granted — balances from before the policy never expire, and turning the policy off pauses expiry. Buying credits opens when payments open.",
  "خریدے گئے کریڈٹ کبھی ختم نہیں ہوتے۔ مفت کریڈٹ صرف تب ختم ہوتے ہیں جب ملتے وقت پالیسی آن ہو — پالیسی سے پہلے کا بیلنس کبھی ختم نہیں ہوتا۔",
  "الأرصدة المشتراة لا تنتهي أبدًا. الأرصدة المجانية تنتهي فقط إن كانت سياسة الانتهاء مفعلة عند منحها — أرصدة قبل السياسة لا تنتهي أبدًا، وإيقاف السياسة يوقف الانتهاء. شراء الأرصدة يفتح عند فتح المدفوعات.",
  "购买的积分永不过期。免费积分仅在授予时到期政策开启时过期——政策前余额永不过期，关闭政策暂停到期。购买积分在付款开放时开启。",
  "Kredit dibeli tidak pernah tamat. Kredit percuma hanya tamat jika dasar tamat hidup semasa diberikan — baki sebelum dasar tidak pernah tamat, dan mematikan dasar menjeda tamat. Pembelian kredit dibuka apabila pembayaran dibuka."
 ],
 [
  "Academy jobs are never paid leads — this is enforced in the database and has no off switch. Saving creates a new rule version; quotes already locked keep their price until they expire. Base/free-leads also update the legacy pricing mirrors.",
  "اکیڈمی کے کام کبھی paid leads نہیں — یہ ڈیٹا بیس میں نافذ ہے اور اس کا کوئی off switch نہیں۔ محفوظ کرنے سے نیا قاعدہ version بنتا ہے؛ مقفل quotes اپنی قیمت پر رہتے ہیں۔",
  "وظائف الأكاديمية ليست عملاء مدفوعين أبدًا — يُفرض في قاعدة البيانات ولا مفتاح إيقاف له. الحفظ ينشئ إصدار قاعدة جديدًا؛ العروض المقفلة تحتفظ بسعرها حتى تنتهي. الأساس/العملاء المجانيون يحدثون أيضًا مرايا التسعير القديمة.",
  "学院职位绝不是付费线索——在数据库中强制执行，无关闭开关。保存创建新规则版本；已锁定报价保留价格直至过期。基础/免费线索也更新旧定价镜像。",
  "Kerja akademi tidak pernah prospek berbayar — dikuatkuasakan pangkalan data dan tiada suis mati. Menyimpan mencipta versi peraturan baharu; sebut harga dikunci mengekalkan harga sehingga tamat. Asas/prospek percuma juga mengemas kini cermin harga legasi."
 ],
 [
  "Tutors can correct attendance within 14 days of the lesson; admins any time. A reason is mandatory and every change stays in the history below — nothing is overwritten silently. Learners/guardians can read the full history of their lessons.",
  "استاد 14 دن کے اندر حاضری درست کر سکتا ہے؛ ایڈمن کسی بھی وقت۔ وجہ لازمی ہے اور ہر تبدیلی تاریخ میں رہتی ہے۔",
  "يمكن للمعلمين تصحيح الحضور خلال 14 يومًا من الدرس؛ المسؤولون أي وقت. سبب إلزامي وكل تغيير يبقى في التاريخ أدناه — لا يُكتب فوق شيء بصمت. يمكن للمتعلمين/الأوصياء قراءة تاريخ دروسهم الكامل.",
  "导师可在课程后 14 天内纠正出勤；管理员随时。理由必填，每次更改保留在下方历史中——绝不静默覆盖。学习者/监护人可阅读其课程完整历史。",
  "Tutor boleh membetulkan kehadiran dalam 14 hari pelajaran; admin bila-bila masa. Sebab wajib dan setiap perubahan kekal dalam sejarah di bawah — tiada ditimpa senyap. Pelajar/penjaga boleh membaca sejarah penuh pelajaran mereka."
 ],
 [
  "Enforced by the database when a lesson is accepted, scheduled, held or moved — and shown in tutor matching. A lesson request alone does not reserve a slot; accepting it does. Weekly availability windows are separate and are not checked here.",
  "یہ اصول ڈیٹا بیس نافذ کرتا ہے جب کلاس قبول/شیڈول ہو۔ صرف درخواست جگہ محفوظ نہیں کرتی۔",
  "يُفرض بقاعدة البيانات عند قبول درس أو جدولته أو عقده أو نقله — ويُعرض في مطابقة المعلمين. طلب درس وحده لا يحجز خانة؛ قبوله يفعل. نوافذ التوفر الأسبوعية منفصلة ولا تُفحص هنا.",
  "课程接受、安排、举行或移动时由数据库强制执行——并在导师匹配中显示。仅课程请求不预留时段；接受才预留。每周可用时段分开，此处不检查。",
  "Dikuatkuasakan pangkalan data apabila pelajaran diterima, dijadualkan, diadakan atau dialihkan — dan ditunjukkan dalam pemadanan tutor. Permintaan pelajaran sahaja tidak menempah slot; menerimanya berbuat demikian. Tetingkap ketersediaan mingguan berasingan dan tidak disemak di sini."
 ],
 [
  "If the lesson drops, reopen Bookings and tap Join again inside the join window (15 minutes before to 30 minutes after the lesson). If it still fails, message the other party and contact support — the booking and attendance history stay recorded.",
  "اگر سبق رک جائے تو Bookings دوبارہ کھول کر Join مدت میں دوبارہ Join دبائیں (سبق سے 15 منٹ پہلے سے 30 منٹ بعد تک)۔ پھر بھی نہ چلے تو دوسرے فریق کو پیغام کریں اور support سے رابطہ کریں — بکنگ اور حاضری کا ریکارڈ محفوظ رہتا ہے۔",
  "إن انقطع الدرس، أعد فتح الحجوزات واضغط انضم مجددًا داخل نافذة الانضمام (15 دقيقة قبل إلى 30 دقيقة بعد الدرس). إن فشل، راسل الطرف الآخر واتصل بالدعم — يبقى الحجز وتاريخ الحضور مسجلين.",
  "如果课程掉线，重新打开预订并在加入窗口内（课程前 15 分钟至后 30 分钟）再次点击加入。如果仍失败，给对方发消息并联系支持——预订和出勤历史保持记录。",
  "Jika pelajaran terputus, buka semula Tempahan dan ketik Sertai semula dalam tetingkap sertai (15 minit sebelum hingga 30 minit selepas pelajaran). Jika masih gagal, mesej pihak lain dan hubungi sokongan — tempahan dan sejarah kehadiran kekal direkodkan."
 ],
 [
  "Attendance is marked by your class tutor or institute team. Meeting links appear for active enrollments only. If your period ends, your enrollment expires automatically and you can request a seat again — no payment is taken while payments are off.",
  "حاضری استاد یا ادارے کی ٹیم لگاتی ہے۔ میٹنگ لنک صرف فعال داخلے پر دکھتا ہے۔",
  "يعلّم الحضور معلم فصلك أو فريق المعهد. تظهر روابط الاجتماع للتسجيلات النشطة فقط. إن انتهت فترتك، ينتهي تسجيلك تلقائيًا ويمكنك طلب مقعد مجددًا — لا يُؤخذ دفع أثناء إيقاف المدفوعات.",
  "出勤由您的课程导师或机构团队标记。会议链接仅对活跃报名显示。如果期间结束，报名自动过期，您可再次申请座位——付款关闭期间不收取付款。",
  "Kehadiran ditanda tutor kelas atau pasukan institut anda. Pautan mesyuarat muncul pendaftaran aktif sahaja. Jika tempoh tamat, pendaftaran tamat automatik dan anda boleh meminta tempat semula — tiada bayaran diambil semasa pembayaran dimatikan."
 ],
 [
  "Ranking is relevance and quality only: Premium and Featured are labels and never move a tutor up (paid weight 0). A fee range only compares rates already priced in that same currency; no exchange rate is invented. Contact details are never shown in search.",
  "ترتیب صرف مطابقت اور معیار پر ہے: Premium اور Featured صرف لیبل ہیں، استاد کو اوپر نہیں کرتے (ادا شدہ وزن 0)۔ فیس کی حد صرف اسی کرنسی کی فیس سے موازنہ کرتی ہے؛ کوئی شرحِ مبادلہ فرض نہیں کی جاتی۔ رابطے کی تفصیل تلاش میں کبھی نہیں دکھائی جاتی۔",
  "الترتيب صلة وجودة فقط: Premium وFeatured تسميات ولا تنقل معلمًا للأعلى أبدًا (وزن مدفوع 0). نطاق رسوم يقارن فقط أسعارًا مسعرة بالعملة نفسها؛ لا يُختلق سعر صرف. لا تُعرض تفاصيل الاتصال في البحث أبدًا.",
  "排名仅相关性和质量：Premium 和 Featured 是标签，绝不提升导师（付费权重 0）。费用范围仅比较已以同一货币定价的费率；不编造汇率。搜索中绝不显示联系方式。",
  "Kedudukan relevansi dan kualiti sahaja: Premium dan Featured label dan tidak pernah menaikkan tutor (berat berbayar 0). Julat yuran hanya membandingkan kadar sudah berharga mata wang sama; tiada kadar pertukaran direka. Butiran hubungan tidak pernah ditunjukkan dalam carian."
 ],
 [
  "Only tutors available for the whole requested time are shown — weekly windows, holidays/exceptions, buffers, capacity and daily caps are all checked by the server. Tutors flagged “availability not set” have not set windows yet, so their time is not enforced.",
  "صرف وہ استاد نظر آتے ہیں جو پورے مطلوبہ وقت دستیاب ہوں۔ جن پر ”دستیابی درج نہیں“ ہے انہوں نے ابھی اوقات درج نہیں کیے۔",
  "يُعرض فقط المعلمون المتاحون للوقت المطلوب كله — نوافذ أسبوعية وعطلات/استثناءات وحواجز وسعة وحدود يومية كلها يفحصها الخادم. المعلمون المعلّمون «التوفر غير معيّن» لم يعيّنوا نوافذ بعد، فلا يُفرض وقتهم.",
  "仅显示整个请求时间可用的导师——每周时段、假期/例外、缓冲、容量和每日上限均由服务器检查。标记“未设置可用性”的导师尚未设置时段，因此其时间不强制执行。",
  "Hanya tutor tersedia keseluruhan masa diminta ditunjukkan — tetingkap mingguan, cuti/pengecualian, penimbal, kapasiti dan had harian semua disemak pelayan. Tutor dibendera “ketersediaan tidak ditetapkan” belum menetapkan tetingkap, jadi masa mereka tidak dikuatkuasakan."
 ],
 [
  "Pause frees the tutor's slot; lessons inside the 12-hour cancellation window stay scheduled when a learner pauses/cancels and are reported back. Resuming is per-lesson: a lesson that now clashes stays paused and is listed. Cancel is final. History is never deleted.",
  "وقفے سے استاد کا وقت آزاد ہو جاتا ہے؛ 12 گھنٹے کی حد کے اندر والی کلاسیں برقرار رہتی ہیں۔ منسوخی حتمی ہے۔ تاریخ کبھی حذف نہیں ہوتی۔",
  "الإيقاف يحرر خانة المعلم؛ دروس داخل نافذة إلغاء 12 ساعة تبقى مجدولة عند إيقاف/إلغاء متعلم وتُبلغ. الاستئناف لكل درس: درس يتعارض الآن يبقى متوقفًا ويُدرج. الإلغاء نهائي. لا يُحذف التاريخ أبدًا.",
  "暂停释放导师时段；12 小时取消窗口内的课程在学习者暂停/取消时保持安排并报告。恢复按每节课：现在冲突的课程保持暂停并列出。取消为最终。历史绝不删除。",
  "Menjeda membebaskan slot tutor; pelajaran dalam tetingkap pembatalan 12 jam kekal dijadualkan apabila pelajar menjeda/membatalkan dan dilaporkan. Menyambung setiap pelajaran: pelajaran kini bertembung kekal dijeda dan disenaraikan. Batal muktamad. Sejarah tidak pernah dipadam."
 ],
 [
  "Leresta is an independent marketplace for learners, individual tutors and institutes worldwide. No academy or institute is the official or default institute on Leresta — every academy, institute and company registers as its own independent account, under the same rules.",
  "Leresta دنیا بھر کے طلبہ، انفرادی اساتذہ اور اداروں کے لیے ایک آزاد مارکیٹ پلیس ہے۔ کوئی اکیڈمی یا ادارہ Leresta کا سرکاری یا ڈیفالٹ ادارہ نہیں — ہر اکیڈمی، ادارہ اور کمپنی اپنے آزاد اکاؤنٹ کے طور پر، انہی اصولوں کے تحت رجسٹر ہوتا ہے۔",
  "Leresta سوق مستقل للمتعلمين والمعلمين الأفراد والمعاهد عالميًا. لا أكاديمية أو معهد هو المعهد الرسمي أو الافتراضي على Leresta — كل أكاديمية ومعهد وشركة تسجل حسابًا مستقلًا، بالقواعد نفسها.",
  "Leresta 是面向全球学习者、个人导师和机构的独立市场。没有学院或机构是 Leresta 的官方或默认机构——每个学院、机构和公司以独立账户注册，遵循同一规则。",
  "Leresta ialah pasaran bebas untuk pelajar, tutor individu dan institut di seluruh dunia. Tiada akademi atau institut ialah institut rasmi atau lalai di Leresta — setiap akademi, institut dan syarikat mendaftar akaun bebas sendiri, bawah peraturan sama."
 ],
 [
  "One search for the directory and smart search: subject synonyms (maths, koran, coding), curriculum, level, language, country, city, fee and checks. Online only — home tuition is not open yet. Paid plans never change the order; Featured means sponsored and is always labelled.",
  "ڈائریکٹری اور اسمارٹ سرچ کے لیے ایک ہی تلاش: مضمون کے مترادف، نصاب، درجہ، زبان، ملک، شہر، فیس اور جانچیں۔ صرف آن لائن — ہوم ٹیوشن ابھی کھلی نہیں۔ ادائیگی والا پلان ترتیب نہیں بدلتا؛ Featured مطلب اشتہاری اور ہمیشہ ظاہر ہوتا ہے۔",
  "بحث واحد للدليل والبحث الذكي: مرادفات مواضيع (maths, koran, coding)، منهج، مستوى، لغة، بلد، مدينة، رسوم وفحوص. عبر الإنترنت فقط — الدروس المنزلية غير مفتوحة بعد. الخطط المدفوعة لا تغير الترتيب أبدًا؛ Featured يعني ممولًا وموسوم دائمًا.",
  "目录和智能搜索的单一搜索：科目同义词 (maths, koran, coding)、课程、级别、语言、国家、城市、费用和检查。仅在线——家庭辅导尚未开放。付费计划绝不改变顺序；Featured 表示赞助且始终标注。",
  "Satu carian untuk direktori dan carian pintar: sinonim subjek (maths, koran, coding), kurikulum, tahap, bahasa, negara, bandar, yuran dan semakan. Dalam talian sahaja — tuisyen rumah belum dibuka. Pelan berbayar tidak pernah menukar susunan; Featured bermakna ditaja dan sentiasa dilabel."
 ],
 [
  "File-scanning hook is ready but no scanner provider is connected yet (setup_required). Files stay in private buckets with short signed URLs; rows stay “hook_not_configured” until a real scanner reports. A clean verdict needs the scanner provider name — it cannot be invented here.",
  "فائل اسکینر ابھی منسلک نہیں۔ فائلیں نجی ہیں۔",
  "خطاف فحص ملفات جاهز لكن لا مزود ماسح متصل بعد (setup_required). تبقى الملفات في دلاء خاصة بروابط موقعة قصيرة؛ تبقى الصفوف «hook_not_configured» حتى يبلغ ماسح حقيقي. حكم نظيف يحتاج اسم مزود الماسح — لا يمكن اختلاقه هنا.",
  "文件扫描钩子已准备，但尚未连接扫描器提供商 (setup_required)。文件保留在带短签名 URL 的私人存储桶；行保持“hook_not_configured”直至真实扫描器报告。干净判定需要扫描器提供商名称——不能在此编造。",
  "Cangkuk imbasan fail sedia tetapi tiada penyedia pengimbas disambungkan lagi (setup_required). Fail kekal dalam baldi peribadi dengan URL bertandatangan pendek; baris kekal “hook_not_configured” sehingga pengimbas sebenar melaporkan. Keputusan bersih memerlukan nama penyedia pengimbas — ia tidak boleh direka di sini."
 ],
 [
  "Ranking is relevance and quality only: Premium and Featured are labels and never move a tutor up (paid weight 0); Featured means sponsored. A fee range only compares rates already priced in that same currency; no exchange rate is invented. Contact details are never shown in search.",
  "ترتیب صرف مطابقت اور معیار پر ہے: Premium اور Featured صرف لیبل ہیں، استاد کو اوپر نہیں کرتے (ادا شدہ وزن 0)؛ Featured مطلب اشتہاری۔ فیس کی حد صرف اسی کرنسی کی فیس سے موازنہ کرتی ہے۔ رابطے کی تفصیل تلاش میں کبھی نہیں دکھائی جاتی۔",
  "الترتيب صلة وجودة فقط: Premium وFeatured تسميات ولا تنقل معلمًا للأعلى أبدًا (وزن مدفوع 0)؛ Featured يعني ممولًا. نطاق رسوم يقارن فقط أسعارًا مسعرة بالعملة نفسها؛ لا يُختلق سعر صرف. لا تُعرض تفاصيل الاتصال في البحث أبدًا.",
  "排名仅相关性和质量：Premium 和 Featured 是标签，绝不提升导师（付费权重 0）；Featured 表示赞助。费用范围仅比较已以同一货币定价的费率；不编造汇率。搜索中绝不显示联系方式。",
  "Kedudukan relevansi dan kualiti sahaja: Premium dan Featured label dan tidak pernah menaikkan tutor (berat berbayar 0); Featured bermakna ditaja. Julat yuran hanya membandingkan kadar sudah berharga mata wang sama; tiada kadar pertukaran direka. Butiran hubungan tidak pernah ditunjukkan dalam carian."
 ],
 [
  "Every material change to an offer — price, currency, lesson length, message, proposed start or quote expiry — saves a new immutable version. Superseded versions stay visible for both sides but can never be accepted. Payments stay OFF: accepting books the lesson and takes no payment.",
  "پیشکش کی ہر اہم تبدیلی — قیمت، کرنسی، سبق کی مدت، پیغام، تجویز کردہ آغاز یا ختم ہونے کی تاریخ — نیا ناقابلِ تبدیلی ورژن محفوظ کرتی ہے۔ پرانے ورژن دونوں طرف نظر آتے ہیں مگر قبول نہیں ہو سکتے۔ ادائیگیاں بند ہیں: قبول کرنے سے سبق طے ہوتا ہے، کوئی ادائیگی نہیں لی جاتی۔",
  "كل تغيير جوهري لعرض — سعر، عملة، طول درس، رسالة، بدء مقترح أو انتهاء عرض سعر — يحفظ إصدارًا جديدًا غير قابل للتغيير. تبقى الإصدارات المستبدلة مرئية للطرفين لكن لا يمكن قبولها أبدًا. تبقى المدفوعات متوقفة: القبول يحجز الدرس ولا يأخذ دفعًا.",
  "报价的每项实质更改——价格、货币、课程时长、消息、建议开始或报价过期——保存新的不可变版本。被取代版本对双方可见但绝不能接受。付款保持关闭：接受预订课程且不收取付款。",
  "Setiap perubahan material tawaran — harga, mata wang, panjang pelajaran, mesej, permulaan dicadangkan atau tamat sebut harga — menyimpan versi baharu tidak boleh ubah. Versi diganti kekal kelihatan kedua-dua pihak tetapi tidak pernah boleh diterima. Pembayaran kekal DIMATIKAN: menerima menempah pelajaran dan tiada bayaran."
 ],
 [
  "One filter system for both Smart search (/find) and the tutor directory (/tutors): same filters, same data, same order. Ranking is relevance and quality only — Premium and Featured are labels and never move a tutor up (paid weight 0). Featured listings are sponsored and always labelled.",
  "اسمارٹ سرچ (/find) اور استاد ڈائریکٹری (/tutors) کے لیے ایک ہی فلٹر نظام: وہی فلٹرز، وہی ڈیٹا، وہی ترتیب۔ درجہ بندی صرف مطابقت اور معیار پر ہے — Premium اور Featured صرف لیبل ہیں۔ Featured لسٹنگ اشتہاری ہے اور ہمیشہ ظاہر ہوتی ہے۔",
  "نظام مرشحات واحد للبحث الذكي (/find) ودليل المعلمين (/tutors): مرشحات نفسها، بيانات نفسها، ترتيب نفسه. الترتيب صلة وجودة فقط — Premium وFeatured تسميات ولا تنقل معلمًا للأعلى أبدًا (وزن مدفوع 0). قوائم Featured ممولة وموسومة دائمًا.",
  "智能搜索 (/find) 和导师目录 (/tutors) 的单一筛选系统：相同筛选、相同数据、相同顺序。排名仅相关性和质量——Premium 和 Featured 是标签，绝不提升导师（付费权重 0）。Featured 列表为赞助且始终标注。",
  "Satu sistem penapis untuk Carian pintar (/find) dan direktori tutor (/tutors): penapis sama, data sama, susunan sama. Kedudukan relevansi dan kualiti sahaja — Premium dan Featured label dan tidak pernah menaikkan tutor (berat berbayar 0). Penyenaraian Featured ditaja dan sentiasa dilabel."
 ],
 [
  "Only eligible tutors can be assigned: approved, subject + language + mode match, and available for the whole lesson time with no double-booking. The tutor must still accept; the learner is notified at every step. Assigning a different tutor supersedes a pending assignment (kept in history).",
  "صرف اہل استاد assign ہو سکتے ہیں: منظور شدہ، مضمون + زبان + mode مطابق، اور پورے وقت دستیاب۔ استاد کو قبول کرنا ہوگا؛ ہر مرحلے پر طالب علم کو اطلاع ملے گی۔",
  "يمكن تعيين المعلمين المؤهلين فقط: معتمد، تطابق موضوع + لغة + وضع، ومتاح لوقت الدرس كله دون حجز مزدوج. يجب أن يقبل المعلم؛ يُبلّغ المتعلم كل خطوة. تعيين معلم مختلف يستبدل تعيينًا معلقًا (يُحتفظ في التاريخ).",
  "只能分配合格导师：已批准、科目+语言+模式匹配、整个课程时间可用且无双重预订。导师仍须接受；学习者在每步收到通知。分配不同导师取代待处理分配（保留在历史中）。",
  "Hanya tutor layak boleh ditetapkan: diluluskan, padanan subjek + bahasa + mod, dan tersedia keseluruhan masa pelajaran tanpa tempahan berganda. Tutor mesti menerima; pelajar dimaklumkan setiap langkah. Menetapkan tutor berbeza menggantikan penetapan menunggu (disimpan dalam sejarah)."
 ],
 [
  "Only you, the current owner, can start a transfer. If the person is not a team member yet, a team invite is created and they must accept that first, then accept the transfer. You stay on as a team member with the role you choose. A person who already owns an institute cannot receive another one.",
  "صرف موجودہ مالک منتقلی شروع کر سکتا ہے۔",
  "أنت فقط، المالك الحالي، يمكنك بدء نقل. إن لم يكن الشخص عضو فريق بعد، تُنشأ دعوة فريق ويجب قبولها أولًا، ثم قبول النقل. تبقى عضو فريق بالدور الذي تختاره. شخص يملك معهدًا بالفعل لا يمكنه تلقي آخر.",
  "只有您，当前所有者，可开始转让。如果该人尚不是团队成员，会创建团队邀请，他们必须先接受，然后接受转让。您以所选角色保留为团队成员。已拥有机构的人不能接收另一个。",
  "Hanya anda, pemilik semasa, boleh memulakan pemindahan. Jika orang itu belum ahli pasukan, jemputan pasukan dicipta dan mereka mesti menerimanya dahulu, kemudian menerima pemindahan. Anda kekal ahli pasukan dengan peranan pilihan. Orang sudah memiliki institut tidak boleh menerima lain."
 ],
 [
  "Real numbers only: activity comes from first-party analytics events (anonymous hashed sessions, consent and Do Not Track respected), funnel stages from marketplace records over the same window. Null means not measured yet — no figure is invented. DAU/WAU/MAU only become meaningful after real traffic.",
  "صرف اصل اعداد: سرگرمی first-party analytics events سے (گمنام hashed sessions، رضامندی اور Do Not Track کا احترام)، funnel اسی مدت کے ریکارڈ سے۔ Null کا مطلب ابھی ناپا نہیں گیا — کوئی عدد ایجاد نہیں کیا جاتا۔",
  "أرقام حقيقية فقط: النشاط من أحداث تحليلات طرف أول (جلسات مجزأة مجهولة، موافقة وDo Not Track محترمة)، مراحل قمع من سجلات سوق في النافذة نفسها. Null يعني غير مقاس بعد — لا يُختلق رقم. DAU/WAU/MAU تصبح ذات معنى بعد حركة حقيقية فقط.",
  "仅真实数字：活动来自第一方分析事件（匿名哈希会话，尊重同意和 Do Not Track），漏斗阶段来自同一时段市场记录。Null 表示尚未测量——不编造数字。DAU/WAU/MAU 仅在真实流量后有意义。",
  "Nombor sebenar sahaja: aktiviti dari peristiwa analitik pihak pertama (sesi dicincang tanpa nama, persetujuan dan Do Not Track dihormati), peringkat corong dari rekod pasaran tetingkap sama. Null bermakna belum diukur — tiada angka direka. DAU/WAU/MAU hanya bermakna selepas trafik sebenar."
 ],
 [
  "Correct what the admin flagged, then resubmit. The corrected requirement goes back to admin review and is published only after approval; tutors who already offered are notified and their offers stay submitted. Resubmitting without any change is refused. Never put a phone number, email or address here.",
  "جو بات ایڈمن نے بتائی اسے درست کر کے دوبارہ بھیجیں۔ درست شدہ طلب دوبارہ ایڈمن جائزے میں جائے گی اور منظوری کے بعد ہی شائع ہوگی؛ پیشکش کرنے والے اساتذہ کو اطلاع ملے گی۔ بغیر تبدیلی دوبارہ بھیجنا قبول نہیں ہوگا۔ یہاں نمبر، ای میل یا پتا کبھی نہ لکھیں۔",
  "صحح ما علّمه المسؤول، ثم أعد التقديم. يعود المتطلب المصحح لمراجعة المسؤول ويُنشر فقط بعد الموافقة؛ يُبلّغ المعلمون الذين عرضوا وتبقى عروضهم مقدمة. إعادة التقديم دون تغيير مرفوضة. لا تضع هاتفًا أو بريدًا أو عنوانًا هنا أبدًا.",
  "纠正管理员标记的内容，然后重新提交。纠正后的需求回到管理员审核，批准后才发布；已报价导师收到通知，报价保持已提交。无更改重新提交被拒绝。切勿在此放电话、邮箱或地址。",
  "Betulkan apa admin benderakan, kemudian hantar semula. Keperluan dibetulkan kembali ke semakan admin dan diterbitkan hanya selepas kelulusan; tutor sudah menawarkan dimaklumkan dan tawaran kekal dihantar. Menghantar semula tanpa perubahan ditolak. Jangan sesekali letak nombor telefon, e-mel atau alamat di sini."
 ],
 [
  "Paid plans never buy search ranking: the default order is relevance and quality only (paid weight 0), and no sort option ranks by plan. Featured listings are sponsored and always labelled “Featured — sponsored”. Payments are OFF today — tiers are granted/recorded by admin and no money is taken on this site.",
  "ادائیگی والا پلان تلاش کی درجہ بندی کبھی نہیں خریدتا: ترتیب صرف مطابقت اور معیار پر ہے، اور کوئی ترتیب پلان کے حساب سے نہیں۔ Featured لسٹنگ اشتہاری ہے اور ہمیشہ ”Featured — اشتہاری“ لکھا ہوتا ہے۔ ادائیگیاں بند ہیں — درجے ایڈمن عطا/ریکارڈ کرتا ہے۔",
  "الخطط المدفوعة لا تشتري ترتيب البحث أبدًا: الترتيب الافتراضي صلة وجودة فقط (وزن مدفوع 0)، ولا خيار فرز يرتب حسب الخطة. قوائم Featured ممولة وموسومة دائمًا «Featured — sponsored». المدفوعات متوقفة اليوم — المستويات يمنحها/يسجلها مسؤول ولا تُؤخذ أموال على هذا الموقع.",
  "付费计划绝不购买搜索排名：默认顺序仅相关性和质量（付费权重 0），无排序选项按计划排名。Featured 列表为赞助且始终标注“Featured — sponsored”。付款今日关闭——等级由管理员授予/记录，本站不收取资金。",
  "Pelan berbayar tidak pernah membeli kedudukan carian: susunan lalai relevansi dan kualiti sahaja (berat berbayar 0), dan tiada pilihan isihan mengikut pelan. Penyenaraian Featured ditaja dan sentiasa dilabel “Featured — sponsored”. Pembayaran DIMATIKAN hari ini — peringkat diberikan/direkodkan admin dan tiada wang diambil di tapak ini."
 ],
 [
  "Paste TURN servers as JSON once a provider account exists, e.g. [{\"urls\":\"turn:turn.example.com:3478\",\"username\":\"…\",\"credential\":\"…\"}]. Empty array clears it back to setup_required. Prefer short-lived/ephemeral credentials: configured credentials are handed to authorised lesson parties inside the join window.",
  "TURN سرور JSON۔",
  "الصق خوادم TURN كـ JSON عند وجود حساب مزود، مثل [{\"urls\":\"turn:turn.example.com:3478\",\"username\":\"…\",\"credential\":\"…\"}]. مصفوفة فارغة تمسحه إلى setup_required. فضّل بيانات اعتماد قصيرة العمر/مؤقتة: البيانات المهيأة تُسلّم لأطراف درس مصرحين داخل نافذة الانضمام.",
  "有提供商账户后以 JSON 粘贴 TURN 服务器，例如 [{\"urls\":\"turn:turn.example.com:3478\",\"username\":\"…\",\"credential\":\"…\"}]。空数组将其清除回 setup_required。优先短期/临时凭据：已配置凭据在加入窗口内交给授权课程方。",
  "Tampal pelayan TURN sebagai JSON apabila akaun penyedia wujud, cth. [{\"urls\":\"turn:turn.example.com:3478\",\"username\":\"…\",\"credential\":\"…\"}]. Tatasusunan kosong mengosongkannya kembali setup_required. Utamakan kelayakan jangka pendek/efemeral: kelayakan dikonfigurasi diserahkan kepada pihak pelajaran dibenarkan dalam tetingkap sertai."
 ],
 [
  "Payments are off, so a campaign budget is record-only: nothing is charged or deducted. Advertising never guarantees students, inquiries or sales, never buys the Verified badge, and does not change search ranking (ranking weight is zero). Every served campaign is labelled Sponsored and needs admin approval first.",
  "ادائیگی بند ہے، اس لیے مہم کا بجٹ صرف ریکارڈ کے لیے ہے: کچھ چارج یا کٹوتی نہیں ہوتی۔ اشتہار سے طالب علم، پوچھ گچھ یا فروخت کی کوئی ضمانت نہیں، Verified بیج نہیں ملتا، اور تلاش کی ترتیب نہیں بدلتی۔ ہر مہم پر Sponsored لکھا ہوتا ہے اور پہلے ایڈمن منظوری ضروری ہے.",
  "المدفوعات متوقفة، فميزانية حملة للتسجيل فقط: لا يُخصم أو يُقتطع شيء. الإعلان لا يضمن طلابًا أو استفسارات أو مبيعات أبدًا، ولا يشتري شارة Verified أبدًا، ولا يغير ترتيب البحث (وزن ترتيب صفر). كل حملة معروضة موسومة Sponsored وتحتاج موافقة مسؤول أولًا.",
  "付款已关闭，因此活动预算仅记录：不收费或扣除。广告绝不保证学生、咨询或销售，绝不购买 Verified 徽章，不改变搜索排名（排名权重为零）。每个投放活动标注 Sponsored 且先需管理员批准。",
  "Pembayaran dimatikan, jadi bajet kempen rekod sahaja: tiada dicaj atau ditolak. Pengiklanan tidak pernah menjamin pelajar, pertanyaan atau jualan, tidak pernah membeli lencana Verified, dan tidak menukar kedudukan carian (berat kedudukan sifar). Setiap kempen disajikan dilabel Sponsored dan memerlukan kelulusan admin dahulu."
 ],
 [
  "Leresta is an independent marketplace. Institutes and academies define their own packages and prices; no institute is Leresta's official or default institute. Payments are OFF today — enrollment is recorded and approved by the institute/admin, and no money is taken on this site. Premium never changes search ranking.",
  "Leresta ایک آزاد مارکیٹ پلیس ہے۔ ادارے اپنے پیکیجز اور قیمتیں خود مقرر کرتے ہیں؛ کوئی ادارہ Leresta کا سرکاری یا ڈیفالٹ ادارہ نہیں۔ ادائیگیاں بند ہیں — داخلہ ریکارڈ ہوتا ہے اور ادارہ/ایڈمن منظور کرتا ہے، یہاں کوئی رقم نہیں لی جاتی۔ پریمیم تلاش کی درجہ بندی کبھی نہیں بدلتا۔",
  "Leresta سوق مستقل. تعرّف المعاهد والأكاديميات حزمها وأسعارها؛ لا معهد هو معهد Leresta الرسمي أو الافتراضي. المدفوعات متوقفة اليوم — يُسجل التسجيل ويوافق عليه المعهد/المسؤول، ولا تُؤخذ أموال على هذا الموقع. Premium لا يغير ترتيب البحث أبدًا.",
  "Leresta 是独立市场。机构和学院定义自己的套餐和价格；没有机构是 Leresta 的官方或默认机构。付款今日关闭——报名被记录并由机构/管理员批准，本站不收取资金。Premium 绝不改变搜索排名。",
  "Leresta pasaran bebas. Institut dan akademi mentakrifkan pakej dan harga sendiri; tiada institut ialah institut rasmi atau lalai Leresta. Pembayaran DIMATIKAN hari ini — pendaftaran direkodkan dan diluluskan institut/admin, dan tiada wang diambil di tapak ini. Premium tidak pernah menukar kedudukan carian."
 ],
 [
  "Only this institute's owner/manager can link. The course must be approved and the group class must belong to this same institute — cross-institute linking is refused. Learners then see the class schedule and seats remaining on the course page and request a seat through the normal group-class flow. Payments stay OFF.",
  "صرف اس ادارے کا مالک/مینیجر منسلک کر سکتا ہے۔ کورس منظور شدہ ہو اور گروپ کلاس اسی ادارے کی ہو۔ ادائیگیاں بند رہیں گی۔",
  "فقط مالك/مدير هذا المعهد يمكنه الربط. يجب اعتماد الدورة وأن ينتمي الفصل الجماعي للمعهد نفسه — الربط بين معاهد مرفوض. يرى المتعلمون بعدها جدول الفصل والمقاعد المتبقية في صفحة الدورة ويطلبون مقعدًا بتدفق الفصل الجماعي العادي. تبقى المدفوعات متوقفة.",
  "只有此机构所有者/经理可关联。课程必须已批准，团体课程必须属于同一机构——跨机构关联被拒绝。然后学习者在课程页看到课程表和剩余座位，并通过正常团体课程流程申请座位。付款保持关闭。",
  "Hanya pemilik/pengurus institut ini boleh memautkan. Kursus mesti diluluskan dan kelas kumpulan mesti milik institut sama — pautan antara institut ditolak. Pelajar kemudian melihat jadual kelas dan tempat berbaki di halaman kursus dan meminta tempat melalui aliran kelas kumpulan biasa. Pembayaran kekal DIMATIKAN."
 ],
 [
  "Team roles decide who can work with applicants: owner, manager, HR and recruiter can message and shortlist; only owner, manager and HR can accept an applicant (that closes the job and schedules the lesson). Coordinator and finance cannot message or accept applicants. These rules are enforced by the server, not just hidden here.",
  "ٹیم کردار طے کرتے ہیں کہ کون درخواست گزاروں سے کام کر سکتا ہے۔ یہ اصول سرور پر لاگو ہیں۔",
  "أدوار الفريق تقرر من يعمل مع المتقدمين: المالك والمدير وHR والمجند يمكنهم المراسلة والقائمة المختصرة؛ فقط المالك والمدير وHR يمكنهم قبول متقدم (يغلق الوظيفة ويجدول الدرس). المنسق والمالية لا يمكنهم مراسلة أو قبول متقدمين. يفرض الخادم هذه القواعد، لا تُخفى هنا فقط.",
  "团队角色决定谁可处理申请者：所有者、经理、HR 和招聘者可发消息和入围；只有所有者、经理和 HR 可接受申请者（关闭职位并安排课程）。协调员和财务不能给申请者发消息或接受。这些规则由服务器强制执行，不只是此处隐藏。",
  "Peranan pasukan menentukan siapa boleh bekerja dengan pemohon: pemilik, pengurus, HR dan perekrut boleh mesej dan senarai pendek; hanya pemilik, pengurus dan HR boleh menerima pemohon (menutup kerja dan menjadualkan pelajaran). Penyelaras dan kewangan tidak boleh mesej atau menerima pemohon. Peraturan ini dikuatkuasakan pelayan, bukan hanya disembunyikan di sini."
 ],
 [
  "Sessions are generated from each class's days, start time and time zone (the local start time stays the same across daylight-saving changes). Attendance is allocated to active enrollments only. Enrollments past their period end expire automatically and the next waitlisted learner is promoted; no payment is taken while payments are off.",
  "سیشن کلاس کے دن، وقت اور ٹائم زون سے بنتے ہیں۔ مدت ختم ہونے پر داخلہ خودکار ختم ہو جاتا ہے اور انتظار والا اگلا طالب علم داخل ہو جاتا ہے۔",
  "تُولّد الجلسات من أيام كل فصل ووقت بدئه ومنطقته الزمنية (يبقى وقت البدء المحلي نفسه عبر تغيرات التوقيت الصيفي). يُخصص الحضور للتسجيلات النشطة فقط. التسجيلات بعد نهاية فترتها تنتهي تلقائيًا ويُرقّى المتعلم المنتظر التالي؛ لا يُؤخذ دفع أثناء إيقاف المدفوعات.",
  "课次根据每个课程的星期、开始时间和时区生成（本地开始时间在夏令时变化中保持相同）。出勤仅分配给活跃报名。超过期间结束的报名自动过期，下一位候补学习者晋升；付款关闭期间不收取付款。",
  "Sesi dijana dari hari, masa mula dan zon masa setiap kelas (masa mula tempatan kekal sama merentas perubahan waktu jimat siang). Kehadiran diperuntukkan pendaftaran aktif sahaja. Pendaftaran melepasi akhir tempoh tamat automatik dan pelajar senarai menunggu seterusnya dinaikkan; tiada bayaran diambil semasa pembayaran dimatikan."
 ],
 [
  "Leresta counts page views and searches with its own first-party analytics so the CEO can see real activity (no third-party tracker, no IP address, no email or name, no search text, no child data; only a hashed session id, the page type, and optional country/language). Events are deleted after about 13 months. Do Not Track is always respected.",
  "Leresta صفحات اور تلاش کو اپنے first-party analytics سے گنتا ہے تاکہ CEO اصل سرگرمی دیکھ سکے (کوئی third-party tracker نہیں، IP/ای میل/نام/تلاش کا متن/بچوں کا ڈیٹا نہیں؛ صرف hashed session، صفحے کی قسم اور اختیاری ملک/زبان)۔ Events تقریباً 13 ماہ بعد حذف ہو جاتے ہیں۔",
  "تحسب Leresta مشاهدات الصفحات والبحث بتحليلات طرف أول خاصة ليرى الرئيس التنفيذي نشاطًا حقيقيًا (لا متتبع طرف ثالث، لا IP، لا بريد أو اسم، لا نص بحث، لا بيانات طفل؛ فقط ID جلسة مجزأ ونوع صفحة وبلد/لغة اختيارية). تُحذف الأحداث بعد نحو 13 شهرًا. يُحترم Do Not Track دائمًا.",
  "Leresta 以自己的第一方分析计数页面浏览和搜索，以便 CEO 看到真实活动（无第三方跟踪器、无 IP、无邮箱或姓名、无搜索文本、无儿童数据；仅哈希会话 ID、页面类型和可选国家/语言）。事件约 13 个月后删除。始终尊重 Do Not Track。",
  "Leresta mengira tontonan halaman dan carian dengan analitik pihak pertama sendiri supaya CEO melihat aktiviti sebenar (tiada penjejak pihak ketiga, tiada alamat IP, tiada e-mel atau nama, tiada teks carian, tiada data kanak-kanak; hanya id sesi dicincang, jenis halaman, dan negara/bahasa pilihan). Peristiwa dipadam selepas kira-kira 13 bulan. Do Not Track sentiasa dihormati."
 ],
 [
  "Subjects and languages shown in search, tutor profiles and requirement forms. Deactivating hides an entry from the public and blocks it for new tutor/requirement selection, but never changes existing tutor profiles or requirements. In-use entries cannot be deleted. Every change is audit-logged. Quran is a subject category here, like Maths or Programming.",
  "مضامین اور زبانیں جو تلاش اور پروفائلز میں دکھتی ہیں۔ غیر فعال کرنے سے نئی پسند رک جاتی ہے، پرانے ریکارڈ نہیں بدلتے۔ ہر تبدیلی آڈٹ میں درج ہوتی ہے۔",
  "مواضيع ولغات معروضة في البحث وملفات المعلمين ونماذج المتطلبات. التعطيل يخفي إدخالًا عن العامة ويحظره لاختيار معلم/متطلب جديد، لكن لا يغير ملفات أو متطلبات حالية أبدًا. الإدخالات المستخدمة لا يمكن حذفها. كل تغيير يُسجل تدقيقًا. القرآن فئة موضوع هنا، كالرياضيات أو البرمجة.",
  "搜索、导师资料和需求表单中显示的科目和语言。停用将条目对公众隐藏并阻止新导师/需求选择，但绝不改变现有导师资料或需求。使用中的条目不能删除。每次更改记入审计。古兰经在此是科目类别，如数学或编程。",
  "Subjek dan bahasa ditunjukkan dalam carian, profil tutor dan borang keperluan. Menyahaktifkan menyembunyikan entri dari awam dan menyekatnya untuk pilihan tutor/keperluan baharu, tetapi tidak pernah menukar profil tutor atau keperluan sedia ada. Entri digunakan tidak boleh dipadam. Setiap perubahan direkod audit. Quran kategori subjek di sini, seperti Matematik atau Pengaturcaraan."
 ],
 [
  "Server-side lists: only safe columns are returned (no contact numbers, meeting links, storage paths or message bodies). Export needs its own permission; sensitive lists (users, payments, payouts, audit) need the extra sensitive-export permission, and every export is audit-logged. Soft-deleted rows are hidden everywhere, kept 90 days, then purged unless history-protected.",
  "سرور سائیڈ فہرستیں: صرف محفوظ کالم آتے ہیں۔ ایکسپورٹ کی الگ اجازت ہے؛ حساس فہرستوں کے لیے اضافی اجازت چاہیے اور ہر ایکسپورٹ آڈٹ میں درج ہوتا ہے۔",
  "قوائم جانب خادم: تُعاد أعمدة آمنة فقط (لا أرقام اتصال أو روابط اجتماع أو مسارات تخزين أو أجساد رسائل). التصدير يحتاج إذنه؛ القوائم الحساسة (مستخدمون، مدفوعات، دفعات، تدقيق) تحتاج إذن تصدير حساس إضافي، وكل تصدير يُسجل تدقيقًا. الصفوف المحذوفة ناعمًا مخفية في كل مكان، تُحتفظ 90 يومًا، ثم تُطهّر ما لم محمية بالتاريخ.",
  "服务器端列表：仅返回安全列（无联系电话、会议链接、存储路径或消息正文）。导出需要自己的权限；敏感列表（用户、付款、支出、审计）需要额外敏感导出权限，每次导出记入审计。软删除行在各处隐藏，保留 90 天，然后清除，除非受历史保护。",
  "Senarai sebelah pelayan: hanya lajur selamat dikembalikan (tiada nombor hubungan, pautan mesyuarat, laluan storan atau badan mesej). Eksport memerlukan kebenaran sendiri; senarai sensitif (pengguna, pembayaran, pembayaran keluar, audit) memerlukan kebenaran eksport sensitif tambahan, dan setiap eksport direkod audit. Baris padam lembut disembunyikan di mana-mana, disimpan 90 hari, kemudian dibersihkan melainkan dilindungi sejarah."
 ],
 [
  "Booking requests outside your weekly windows (or on a holiday/unavailable date) are now refused by the server when the request is created, not only when you accept it. Extra-availability exceptions still add one-off times. If you have set no windows, nothing is enforced yet and you are flagged “availability not set” in matching. Institute lessons do not use the institute owner's personal tutor windows.",
  "آپ کے ہفتہ وار اوقات سے باہر (یا چھٹی/غیر دستیابی والی تاریخ پر) بکنگ درخواستیں اب درخواست بنتے وقت ہی سرور رد کر دیتا ہے، صرف قبول کرتے وقت نہیں۔ اضافی دستیابی اب بھی ایک بار کا وقت بڑھاتی ہے۔ اگر اوقات درج نہیں تو ابھی نفاذ نہیں اور matching میں ”دستیابی درج نہیں“ نظر آئیں گے۔",
  "طلبات حجز خارج نوافذك الأسبوعية (أو في عطلة/تاريخ غير متاح) يرفضها الخادم الآن عند إنشاء الطلب، لا عند قبولك فقط. استثناءات التوفر الإضافي ما زالت تضيف أوقاتًا لمرة واحدة. إن لم تعيّن نوافذ، لا يُفرض شيء بعد وتُعلّم «التوفر غير معيّن» في المطابقة. دروس المعهد لا تستخدم نوافذ معلم مالك المعهد الشخصية.",
  "每周时段外（或假期/不可用日期）的预订请求现在在创建请求时被服务器拒绝，而非仅接受时。额外可用例外仍添加一次性时间。如果未设置时段，尚未强制执行任何内容，您在匹配中标记为“未设置可用性”。机构课程不使用机构所有者的个人导师时段。",
  "Permintaan tempahan luar tetingkap mingguan anda (atau cuti/tarikh tidak tersedia) kini ditolak pelayan apabila permintaan dicipta, bukan hanya apabila anda menerimanya. Pengecualian ketersediaan tambahan masih menambah masa sekali. Jika anda belum menetapkan tetingkap, tiada dikuatkuasakan lagi dan anda dibendera “ketersediaan tidak ditetapkan” dalam pemadanan. Pelajaran institut tidak menggunakan tetingkap tutor peribadi pemilik institut."
 ],
 [
  "Large exports run as background jobs (up to 50,000 rows, in 1,000-row chunks) instead of one request. Same safe columns as the instant export on Admin operations — no contact numbers, meeting links, storage paths or message bodies. Sensitive lists (users, payments, payouts, audit) need the extra permission, every create/download is audit-logged, and results expire after 7 days. For 5,000 rows or fewer the instant export is faster.",
  "بڑے ایکسپورٹ پس منظر جاب کے طور پر چلتے ہیں (50,000 تک)۔ وہی محفوظ کالم؛ حساس فہرستوں کے لیے اضافی اجازت؛ نتیجہ 7 دن بعد ختم۔",
  "تصديرات كبيرة تعمل مهام خلفية (حتى 50,000 صف، في قطع 1,000 صف) بدل طلب واحد. أعمدة آمنة نفسها كالتصدير الفوري في عمليات المسؤول — لا أرقام اتصال أو روابط اجتماع أو مسارات تخزين أو أجساد رسائل. القوائم الحساسة (مستخدمون، مدفوعات، دفعات، تدقيق) تحتاج الإذن الإضافي، كل إنشاء/تنزيل يُسجل تدقيقًا، وتنتهي النتائج بعد 7 أيام. لـ 5,000 صف أو أقل التصدير الفوري أسرع.",
  "大型导出作为后台任务运行（最多 50,000 行，以 1,000 行块），而非单个请求。与管理员操作即时导出相同的安全列——无联系电话、会议链接、存储路径或消息正文。敏感列表（用户、付款、支出、审计）需要额外权限，每次创建/下载记入审计，结果 7 天后过期。5,000 行或更少时即时导出更快。",
  "Eksport besar berjalan kerja latar belakang (sehingga 50,000 baris, dalam ketulan 1,000 baris) berbanding satu permintaan. Lajur selamat sama seperti eksport segera Operasi admin — tiada nombor hubungan, pautan mesyuarat, laluan storan atau badan mesej. Senarai sensitif (pengguna, pembayaran, pembayaran keluar, audit) memerlukan kebenaran tambahan, setiap cipta/muat turun direkod audit, dan hasil tamat selepas 7 hari. Untuk 5,000 baris atau kurang eksport segera lebih pantas."
 ],
 [
  "Sensitive changes need two people: an admin proposes, the CEO (or super admin) approves or rejects with a reason — nobody can decide their own proposal. Approval applies only allowlisted settings. Payments, home tuition and the verification fee can never be switched ON here; they stay OFF until owner testing and approval outside this page. The CEO account is otherwise read-only. Expenditure approval is a record only and moves no money.",
  "حساس تبدیلی کے لیے دو افراد چاہئیں: ایڈمن تجویز کرے، CEO منظور یا مسترد کرے — کوئی اپنی تجویز کا فیصلہ نہیں کر سکتا۔ ادائیگی، گھر ٹیوشن اور verification فیس یہاں آن نہیں ہو سکتیں؛ بند رہیں گی۔",
  "التغييرات الحساسة تحتاج شخصين: يقترح مسؤول، يوافق الرئيس التنفيذي (أو المسؤول الأعلى) أو يرفض بسبب — لا أحد يقرر اقتراحه. تنطبق الموافقة على إعدادات مسموحة فقط. المدفوعات والدروس المنزلية ورسوم التحقق لا يمكن تفعيلها هنا أبدًا؛ تبقى متوقفة حتى اختبار المالك وموافقته خارج هذه الصفحة. حساب الرئيس التنفيذي قراءة فقط خلاف ذلك. موافقة الإنفاق سجل فقط ولا تحرك أموالًا.",
  "敏感更改需要两人：管理员提案，CEO（或超级管理员）附理由批准或拒绝——无人决定自己的提案。批准仅适用于允许列表设置。付款、家庭辅导和验证费绝不能在此开启；保持关闭直至所有者在此页外测试和批准。CEO 账户其他为只读。支出批准仅记录，不转移资金。",
  "Perubahan sensitif memerlukan dua orang: admin mencadangkan, CEO (atau super admin) meluluskan atau menolak dengan sebab — tiada siapa memutuskan cadangan sendiri. Kelulusan terpakai tetapan senarai benarkan sahaja. Pembayaran, tuisyen rumah dan yuran pengesahan tidak pernah boleh dihidupkan di sini; ia kekal DIMATIKAN sehingga ujian dan kelulusan pemilik luar halaman ini. Akaun CEO baca sahaja sebaliknya. Kelulusan perbelanjaan rekod sahaja dan tidak menggerakkan wang."
 ],
 [
  "These are the exact benefits the server enforces from your plan: the lead discount is applied in the quote locked before you apply (free-lead allowance and free academy jobs still apply first), the badge shows on your profile, the promotion discount lowers Featured cost, and priority support raises your tickets. No tier buys search ranking. Payments are OFF today — tiers are granted/recorded by admin and no money is taken on this site.",
  "یہ وہی فوائد ہیں جو سرور آپ کے پلان سے نافذ کرتا ہے: لیڈ رعایت درخواست سے پہلے لاک شدہ کوٹ میں لگتی ہے، بیج پروفائل پر نظر آتا ہے، پروموشن رعایت Featured کی لاگت کم کرتی ہے، اور ترجیحی سپورٹ آپ کی ٹکٹ اوپر رکھتی ہے۔ کوئی درجہ تلاش کی درجہ بندی نہیں خریدتا۔ ادائیگیاں بند ہیں — درجے ایڈمن عطا/ریکارڈ کرتا ہے، یہاں رقم نہیں لی جاتی۔",
  "هذه المزايا الدقيقة التي يفرضها الخادم من خطتك: يُطبق خصم العميل في عرض السعر المقفل قبل التقديم (بدل عملاء مجانيين ووظائف أكاديمية مجانية تنطبق أولًا)، تظهر الشارة على ملفك، خصم الترويج يخفض تكلفة Featured، ودعم الأولوية يرفع تذاكرك. لا مستوى يشتري ترتيب البحث. المدفوعات متوقفة اليوم — المستويات يمنحها/يسجلها مسؤول ولا تُؤخذ أموال على هذا الموقع.",
  "这些是服务器从您的计划强制执行的确切权益：线索折扣应用于申请前锁定的报价（免费线索额度和免费学院职位先适用），徽章显示在资料上，推广折扣降低 Featured 成本，优先支持提升工单。没有等级能购买搜索排名。付款今日关闭——等级由管理员授予/记录，本站不收取资金。",
  "Ini manfaat tepat dikuatkuasakan pelayan dari pelan anda: diskaun prospek digunakan dalam sebut harga dikunci sebelum memohon (elaun prospek percuma dan kerja akademi percuma terpakai dahulu), lencana muncul profil anda, diskaun promosi menurunkan kos Featured, dan sokongan keutamaan menaikkan tiket anda. Tiada peringkat membeli kedudukan carian. Pembayaran DIMATIKAN hari ini — peringkat diberikan/direkodkan admin dan tiada wang diambil di tapak ini."
 ],
 [
  "Only tutors available for the whole requested time are listed as available — weekly windows in each tutor's own time zone (daylight-saving correct), holidays/exceptions, buffers, capacity and daily caps are all checked by the server. Tutors who cannot take that time are listed separately with the reason, and if nobody is free you get each tutor's earliest alternative time. Tutors flagged “availability not set” have not set windows yet, so their time is not enforced.",
  "صرف وہ استاد دستیاب نظر آتے ہیں جو پورے مطلوبہ وقت دستیاب ہوں — ہفتہ وار اوقات، چھٹیاں/استثنائیں اور حدود سب سرور جانچتا ہے۔ جو استاد وہ وقت نہیں لے سکتے وہ وجہ سمیت الگ نظر آتے ہیں، اور کوئی دستیاب نہ ہو تو قریب ترین متبادل وقت ملتا ہے۔",
  "يُدرج فقط المعلمون المتاحون للوقت المطلوب كله متاحين — نوافذ أسبوعية في منطقة كل معلم الزمنية (صحيحة توقيت صيفي)، عطلات/استثناءات وحواجز وسعة وحدود يومية كلها يفحصها الخادم. المعلمون الذين لا يمكنهم ذلك الوقت يُدرجون منفصلًا بالسبب، وإن لم يكن أحد حرًا تحصل على أقرب وقت بديل لكل معلم. المعلمون المعلّمون «التوفر غير معيّن» لم يعيّنوا نوافذ بعد، فلا يُفرض وقتهم.",
  "仅整个请求时间可用的导师列为可用——每位导师自己时区的每周时段（夏令时正确）、假期/例外、缓冲、容量和每日上限均由服务器检查。不能该时间的导师附原因单独列出，如果无人空闲，您获得每位导师最早替代时间。标记“未设置可用性”的导师尚未设置时段，因此其时间不强制执行。",
  "Hanya tutor tersedia keseluruhan masa diminta disenaraikan tersedia — tetingkap mingguan zon masa setiap tutor (betul waktu jimat siang), cuti/pengecualian, penimbal, kapasiti dan had harian semua disemak pelayan. Tutor tidak boleh masa itu disenaraikan berasingan dengan sebab, dan jika tiada bebas anda mendapat masa alternatif terawal setiap tutor. Tutor dibendera “ketersediaan tidak ditetapkan” belum menetapkan tetingkap, jadi masa mereka tidak dikuatkuasakan."
 ],
 [
  "A class can have more than one session on the same day at different local times; overlapping times are refused and the local time stays correct across daylight-saving changes. A substitute must be an approved tutor linked to this institute: request one and they accept or decline, or an institute manager assigns one directly. While a substitute is accepted or assigned, they see the meeting link and mark attendance, and the regular teacher cannot mark that session. The CSV export contains names and attendance only — never contact details.",
  "ایک کلاس کے ایک دن میں مختلف مقامی اوقات پر کئی سیشن ہو سکتے ہیں۔ متبادل صرف منظور شدہ اور ادارے سے منسلک استاد ہو سکتا ہے۔ قبولیت کے بعد متبادل حاضری لگاتا ہے اور باقاعدہ استاد اس سیشن کی حاضری نہیں لگا سکتا۔ CSV میں صرف نام اور حاضری ہوتی ہے۔",
  "يمكن لفصل جلسات متعددة اليوم نفسه بأوقات محلية مختلفة؛ الأوقات المتداخلة مرفوضة ويبقى الوقت المحلي صحيحًا عبر تغيرات التوقيت الصيفي. يجب أن يكون البديل معلمًا معتمدًا مرتبطًا بهذا المعهد: اطلب واحدًا فيقبل أو يرفض، أو يعيّن مدير معهد واحدًا مباشرة. أثناء قبول أو تعيين بديل، يرى رابط الاجتماع ويعلّم الحضور، ولا يمكن للمعلم الأساسي تعليم تلك الجلسة. تصدير CSV يحتوي أسماء وحضورًا فقط — لا تفاصيل اتصال أبدًا.",
  "一门课程同一天可在不同本地时间有多个课次；重叠时间被拒绝，本地时间在夏令时变化中保持正确。代课老师必须是与此机构关联的已批准导师：申请一位，他们接受或拒绝，或机构经理直接分配。代课老师接受或分配期间，他们查看会议链接并标记出勤，常规老师不能标记该课次。CSV 导出仅含姓名和出勤——绝不含联系方式。",
  "Kelas boleh mempunyai lebih satu sesi hari sama pada masa tempatan berbeza; masa bertindih ditolak dan masa tempatan kekal betul merentas perubahan waktu jimat siang. Pengganti mesti tutor diluluskan dipautkan institut ini: minta satu dan mereka menerima atau menolak, atau pengurus institut menetapkan terus. Semasa pengganti diterima atau ditetapkan, mereka melihat pautan mesyuarat dan menanda kehadiran, dan guru tetap tidak boleh menanda sesi itu. Eksport CSV mengandungi nama dan kehadiran sahaja — tidak pernah butiran hubungan."
 ],
 [
  "One session can have several substitutes (up to 5), in order. Each requested substitute accepts or declines for themselves; an institute manager can also assign directly. Any accepted or assigned substitute can view the meeting link and mark attendance, and the regular teacher cannot mark that session while at least one substitute is accepted. A substitute who already teaches at that time is refused. The institute-wide CSV covers every class (or one chosen class) and is private to the owner, manager and coordinator; it contains names and attendance only — never contact details.",
  "ایک سیشن کے کئی متبادل ہو سکتے ہیں (زیادہ سے زیادہ 5)۔ ہر متبادل خود قبول یا انکار کرتا ہے۔ قبولیت کے بعد متبادل حاضری لگاتا ہے اور باقاعدہ استاد اس سیشن کی حاضری نہیں لگا سکتا۔ ادارے بھر کی CSV صرف مالک، مینیجر اور کوآرڈینیٹر کے لیے ہے اور اس میں صرف نام اور حاضری ہوتی ہے۔",
  "يمكن لجلسة بدلاء متعددون (حتى 5)، بالترتيب. كل بديل مطلوب يقبل أو يرفض لنفسه؛ يمكن لمدير معهد التعيين مباشرة أيضًا. أي بديل مقبول أو معيّن يمكنه عرض رابط الاجتماع وتعليم الحضور، ولا يمكن للمعلم الأساسي تعليم تلك الجلسة أثناء قبول بديل واحد على الأقل. بديل يدرّس في ذلك الوقت بالفعل مرفوض. CSV المعهد كله يغطي كل فصل (أو فصلًا مختارًا) وخاص بالمالك والمدير والمنسق؛ يحتوي أسماء وحضورًا فقط — لا تفاصيل اتصال أبدًا.",
  "一个课次可有多个代课老师（最多 5 位），按顺序。每位被请求的代课老师为自己接受或拒绝；机构经理也可直接分配。任何已接受或分配的代课老师可查看会议链接并标记出勤，至少一位代课老师接受期间常规老师不能标记该课次。已在该时间教学的代课老师被拒绝。全机构 CSV 涵盖每门课程（或选定一门），仅所有者、经理和协调员私密；仅含姓名和出勤——绝不含联系方式。",
  "Satu sesi boleh mempunyai beberapa pengganti (sehingga 5), mengikut susunan. Setiap pengganti diminta menerima atau menolak untuk diri; pengurus institut juga boleh menetapkan terus. Mana-mana pengganti diterima atau ditetapkan boleh melihat pautan mesyuarat dan menanda kehadiran, dan guru tetap tidak boleh menanda sesi itu semasa sekurang-kurangnya satu pengganti diterima. Pengganti sudah mengajar masa itu ditolak. CSV seluruh institut meliputi setiap kelas (atau satu kelas dipilih) dan peribadi pemilik, pengurus dan penyelaras; ia mengandungi nama dan kehadiran sahaja — tidak pernah butiran hubungan."
 ],
 [
  "That did not work.",
  "یہ کام نہیں ہوا۔",
  "لم ينجح ذلك.",
  "没有成功。",
  "Itu tidak berjaya."
 ],
 [
  "Course cover",
  "کورس کور",
  "غلاف الدورة",
  "课程封面",
  "Kulit kursus"
 ],
 [
  "Beginner",
  "ابتدائی",
  "مبتدئ",
  "初级",
  "Pemula"
 ],
 [
  "Intermediate",
  "درمیانی",
  "متوسط",
  "中级",
  "Pertengahan"
 ],
 [
  "Advanced",
  "اعلیٰ",
  "متقدم",
  "高级",
  "Lanjutan"
 ],
 [
  "All levels",
  "تمام درجے",
  "كل المستويات",
  "所有级别",
  "Semua peringkat"
 ],
 [
  "Fee not listed",
  "فیس درج نہیں",
  "الرسوم غير مذكورة",
  "未列出费用",
  "Yuran tidak disenaraikan"
 ],
 [
  "per course",
  "فی کورس",
  "لكل دورة",
  "每门课程",
  "setiap kursus"
 ],
 [
  "per month",
  "فی ماہ",
  "شهريًا",
  "每月",
  "sebulan"
 ],
 [
  "per week",
  "فی ہفتہ",
  "أسبوعيًا",
  "每周",
  "seminggu"
 ],
 [
  "min",
  "منٹ",
  "دقيقة",
  "分钟",
  "min"
 ],
 [
  "starts",
  "آغاز",
  "يبدأ",
  "开始",
  "bermula"
 ],
 [
  "seat(s) remaining",
  "نشستیں باقی",
  "مقعد متبقٍ",
  "剩余名额",
  "tempat tinggal"
 ],
 [
  "enrolled",
  "داخل",
  "مسجّل",
  "已报名",
  "berdaftar"
 ],
 [
  "capacity",
  "گنجائش",
  "السعة",
  "容量",
  "kapasiti"
 ],
 [
  "waitlisted",
  "انتظار میں",
  "في قائمة الانتظار",
  "候补名单",
  "senarai menunggu"
 ],
 [
  "No open group class is linked yet — express interest and the institute is notified inside Leresta. Payments are OFF, nothing is charged.",
  "ابھی کوئی کھلی گروپ کلاس منسلک نہیں — دلچسپی ظاہر کریں، ادارے کو Leresta کے اندر اطلاع ملے گی۔ ادائیگیاں بند ہیں۔",
  "لا توجد حصة جماعية مفتوحة مرتبطة بعد — أبدِ اهتمامك وسيُبلَّغ المعهد داخل Leresta. المدفوعات متوقفة، لا يُخصم شيء.",
  "尚未关联开放的团体课 — 表达兴趣后，机构会在 Leresta 内收到通知。付款已关闭，不收取任何费用。",
  "Belum ada kelas kumpulan terbuka yang dipautkan — nyatakan minat dan institut dimaklumkan dalam Leresta. Pembayaran DIMATIKAN, tiada caj."
 ],
 [
  "open group class(es)",
  "کھلی گروپ کلاس",
  "حصة جماعية مفتوحة",
  "开放团体课",
  "kelas kumpulan terbuka"
 ],
 [
  "Next start",
  "اگلا آغاز",
  "البداية التالية",
  "下次开始",
  "Permulaan seterusnya"
 ],
 [
  "payments are OFF, nothing is charged",
  "ادائیگیاں بند ہیں، کوئی چارج نہیں",
  "المدفوعات متوقفة، لا يُخصم شيء",
  "付款已关闭，不收取任何费用",
  "pembayaran DIMATIKAN, tiada caj"
 ],
 [
  "Online",
  "آن لائن",
  "عبر الإنترنت",
  "在线",
  "Dalam talian"
 ],
 [
  "weeks",
  "ہفتے",
  "أسابيع",
  "周",
  "minggu"
 ],
 [
  "record only, nothing charged",
  "صرف ریکارڈ، کوئی چارج نہیں",
  "للسجل فقط، لا يُخصم شيء",
  "仅记录，不收取费用",
  "rekod sahaja, tiada caj"
 ],
 [
  "Clean URL",
  "صاف لنک",
  "رابط نظيف",
  "简洁链接",
  "URL bersih"
 ],
 [
  "Group classes & seats",
  "گروپ کلاسز اور نشستیں",
  "الحصص الجماعية والمقاعد",
  "团体课与名额",
  "Kelas kumpulan & tempat"
 ],
 [
  "Express interest / request enrollment",
  "دلچسپی / داخلہ درخواست",
  "أبدِ اهتمامك / اطلب التسجيل",
  "表达兴趣 / 申请报名",
  "Nyatakan minat / minta pendaftaran"
 ],
 [
  "All courses",
  "تمام کورسز",
  "كل الدورات",
  "所有课程",
  "Semua kursus"
 ],
 [
  "Home",
  "ہوم",
  "الرئيسية",
  "首页",
  "Laman utama"
 ],
 [
  "Courses",
  "کورسز",
  "الدورات",
  "课程",
  "Kursus"
 ],
 [
  "Course",
  "کورس",
  "دورة",
  "课程",
  "Kursus"
 ],
 [
  "Loading…",
  "لوڈ ہو رہا ہے…",
  "جارٍ التحميل…",
  "加载中…",
  "Memuatkan…"
 ],
 [
  "Cover image URL (https only; empty = no cover)",
  "کور تصویر لنک (صرف https؛ خالی = کوئی کور نہیں)",
  "رابط صورة الغلاف (https فقط؛ فارغ = بلا غلاف)",
  "封面图片链接（仅 https；留空 = 无封面）",
  "URL imej kulit (https sahaja; kosong = tiada kulit)"
 ],
 [
  "Clean URL slug (lowercase letters, numbers, hyphens)",
  "صاف لنک slug (چھوٹے حروف، نمبر، ہائفن)",
  "الاسم المختصر للرابط النظيف (أحرف صغيرة وأرقام وشرطات)",
  "简洁链接 slug（小写字母、数字、连字符）",
  "Slug URL bersih (huruf kecil, nombor, sempang)"
 ],
 [
  "Changing the cover of an approved course sends it back to admin review before it is public again. Changing only the slug keeps it approved; the old link stops working.",
  "منظور شدہ کورس کا کور بدلنے سے وہ دوبارہ ایڈمن جائزے میں جاتا ہے۔ صرف slug بدلنے سے منظوری رہتی ہے؛ پرانا لنک بند ہو جاتا ہے۔",
  "تغيير غلاف دورة معتمدة يعيدها إلى مراجعة المسؤول قبل أن تصبح عامة مجددًا. تغيير الاسم المختصر فقط يبقيها معتمدة؛ ويتوقف الرابط القديم عن العمل.",
  "更改已批准课程的封面会使其重新进入管理员审核，之后才再次公开。仅更改 slug 则保持批准；旧链接将失效。",
  "Menukar kulit kursus yang diluluskan menghantarnya semula ke semakan admin sebelum ia umum semula. Menukar slug sahaja mengekalkan kelulusan; pautan lama berhenti berfungsi."
 ],
 [
  "Save cover & slug",
  "کور اور slug محفوظ کریں",
  "حفظ الغلاف والاسم المختصر",
  "保存封面与 slug",
  "Simpan kulit & slug"
 ],
 [
  "Regenerate slug from title",
  "عنوان سے slug دوبارہ بنائیں",
  "إعادة إنشاء الاسم المختصر من العنوان",
  "根据标题重新生成 slug",
  "Jana semula slug daripada tajuk"
 ],
 [
  "Course cover & clean URL",
  "کورس کور اور صاف لنک",
  "غلاف الدورة والرابط النظيف",
  "课程封面与简洁链接",
  "Kulit kursus & URL bersih"
 ],
 [
  "Owner/manager only. Each approved course opens at its clean /course/<slug> link with its cover image.",
  "صرف مالک/مینیجر۔ ہر منظور شدہ کورس اپنے صاف /course/<slug> لنک پر کور تصویر کے ساتھ کھلتا ہے۔",
  "للمالك/المدير فقط. كل دورة معتمدة تُفتح عبر رابطها النظيف /course/<slug> مع صورة غلافها.",
  "仅限所有者/管理员。每门已批准课程都在其简洁 /course/<slug> 链接打开，并显示封面图片。",
  "Pemilik/pengurus sahaja. Setiap kursus yang diluluskan dibuka pada pautan bersih /course/<slug> dengan imej kulitnya."
 ],
 [
  "Institute",
  "ادارہ",
  "معهد",
  "机构",
  "Institut"
 ],
 [
  "No courses yet — create one above first.",
  "ابھی کوئی کورس نہیں — پہلے اوپر بنائیں۔",
  "لا دورات بعد — أنشئ واحدة أعلاه أولًا.",
  "尚无课程 — 请先在上方创建。",
  "Belum ada kursus — buat satu di atas dahulu."
 ],
 [
  "Saved.",
  "محفوظ ہو گیا۔",
  "تم الحفظ.",
  "已保存。",
  "Disimpan."
 ],
 [
  "Nothing changed.",
  "کوئی تبدیلی نہیں۔",
  "لم يتغير شيء.",
  "没有变化。",
  "Tiada perubahan."
 ],
 [
  "Back in admin review — not public until re-approved.",
  "دوبارہ ایڈمن جائزے میں — منظوری تک عوامی نہیں۔",
  "عاد إلى مراجعة المسؤول — ليس عامًا حتى يُعتمد مجددًا.",
  "已回到管理员审核 — 重新批准前不公开。",
  "Kembali dalam semakan admin — tidak umum sehingga diluluskan semula."
 ],
 [
  "Reload the page to see the course list updated.",
  "کورس فہرست تازہ دیکھنے کے لیے صفحہ دوبارہ لوڈ کریں۔",
  "أعد تحميل الصفحة لرؤية قائمة الدورات محدّثة.",
  "重新加载页面以查看更新后的课程列表。",
  "Muat semula halaman untuk melihat senarai kursus dikemas kini."
 ]
];
  const DICT35 = { ur: {}, ar: {}, zh: {}, ms: {} };
  ROWS35.forEach(([en, ur, ar, zh, ms]) => {
    DICT35.ur[en] = ur; DICT35.ar[en] = ar; DICT35.zh[en] = zh; DICT35.ms[en] = ms;
  });
  let translating = false;
  function translate35() {
    const lang = uiLang();
    if (lang === "en" || translating || !document.body) return;
    const dict = DICT35[lang];
    if (!dict) return;
    translating = true;
    try {
      if (dict[document.title]) document.title = dict[document.title];
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walk.nextNode()) nodes.push(walk.currentNode);
      nodes.forEach((node) => {
        const raw = node.nodeValue;
        const key = raw.trim();
        if (!key || !dict[key] || dict[key] === key) return;
        const parent = node.parentElement;
        if (!parent || /^(SCRIPT|STYLE|TEXTAREA|OPTION|CODE)$/.test(parent.tagName)) return;
        if (parent.closest("[data-no-i18n],[contenteditable='true']")) return;
        node.nodeValue = raw.replace(key, dict[key]);
      });
      document.querySelectorAll("[placeholder],[aria-label],[title]").forEach((el) => {
        ["placeholder", "aria-label", "title"].forEach((attr) => {
          const v = el.getAttribute(attr);
          if (!v) return;
          const key = v.trim();
          if (dict[key] && dict[key] !== key) el.setAttribute(attr, dict[key]);
        });
      });
      document.querySelectorAll("option").forEach((el) => {
        if (el.closest(".ui-lang-select")) return;
        const key = el.textContent.trim();
        if (key && dict[key] && dict[key] !== key) el.textContent = dict[key];
      });
    } finally { translating = false; }
  }
  let timer = null;
  function tick() { clearTimeout(timer); timer = setTimeout(translate35, 60); }
  window.addEventListener("hashchange", tick);
  window.addEventListener("popstate", tick);
  document.addEventListener("DOMContentLoaded", tick);
  if (document.body) {
    new MutationObserver(tick).observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      new MutationObserver(tick).observe(document.body, { childList: true, subtree: true });
    });
  }
  setTimeout(translate35, 100);
  setTimeout(translate35, 800);
  setTimeout(translate35, 2000);
  window.LerestaPhase35b = {
    rows: ROWS35.length,
    dictCounts: Object.fromEntries(Object.entries(DICT35).map(([k, v]) => [k, Object.keys(v).length])),
    translate: translate35
  };
})();
