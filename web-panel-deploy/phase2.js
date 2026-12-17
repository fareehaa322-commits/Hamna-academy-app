"use strict";
/* Phase 2 (2026-12-17): AR/ZH/MS translation expansion, public job detail
   /jobs/:id, employer workflow (institute jobs + applicant shortlist),
   resource store P2 basics, org-type registration field, a11y helpers.
   Payments OFF, home tuition OFF, verification fee OFF — unchanged.
   Backend: migration 0022_phase2.sql (Tuvio project only). */
(function () {
  const uiLang = () => {
    const l = localStorage.getItem("leresta-ui-lang") || "en";
    return ["en", "ur", "ar", "zh", "ms"].includes(l) ? l : "en";
  };
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const api = () => window.TuvioFunctional?.api;
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);

  /* Extra AR/ZH/MS dictionary: [EN, AR, ZH, MS]. Exact-match leaf text,
     placeholders, aria-labels and titles. Measured against the t() corpus
     in app/functional/phase1/nextphase/payments/mfa (see phase2 report). */
  const ROWS = [
    ["All","الكل","全部","Semua"],["Any","أي","任意","Mana-mana"],["Day","يوم","天","Hari"],
    ["Days","أيام","天","Hari"],["From","من","从","Dari"],["Goal","الهدف","目标","Matlamat"],
    ["Help","مساعدة","帮助","Bantuan"],["Kind","النوع","类型","Jenis"],["Late","متأخر","迟到","Lewat"],
    ["Male","ذكر","男","Lelaki"],["Mode","الطريقة","方式","Mod"],["Name","الاسم","姓名","Nama"],
    ["Rate","السعر","费率","Kadar"],["Role","الدور","角色","Peranan"],["Sort","ترتيب","排序","Susun"],
    ["Type","النوع","类型","Jenis"],["User","مستخدم","用户","Pengguna"],["Intro","مقدمة","简介","Pengenalan"],
    ["Learn","تعلّم","学习","Belajar"],["Notes","ملاحظات","备注","Nota"],["Offer","عرض","报价","Tawaran"],
    ["Reset","إعادة تعيين","重置","Set semula"],["Share","مشاركة","分享","Kongsi"],["Staff","الموظفون","员工","Kakitangan"],
    ["Teach","علّم","教学","Mengajar"],["Tutor","معلم","教师","Tutor"],["Until","حتى","直到","Sehingga"],
    ["years","سنوات","年","tahun"],["Absent","غائب","缺席","Tidak hadir"],["Action","إجراء","操作","Tindakan"],
    ["Closed","مغلق","已关闭","Ditutup"],["Delete","حذف","删除","Padam"],["Female","أنثى","女","Perempuan"],
    ["Friday","الجمعة","星期五","Jumaat"],["Lesson","درس","课程","Pelajaran"],["Monday","الاثنين","星期一","Isnin"],
    ["Posted","نُشر","已发布","Disiarkan"],["Rating","التقييم","评分","Penilaian"],["Reason","السبب","原因","Sebab"],
    ["Reject","رفض","拒绝","Tolak"],["Remove","إزالة","移除","Buang"],["Status","الحالة","状态","Status"],
    ["Sunday","الأحد","星期日","Ahad"],["Tutors","المعلمون","教师","Tutor"],["credit","نقطة","积分","kredit"],
    ["hidden","مخفي","隐藏","tersembunyi"],["joined","انضم","已加入","menyertai"],["lesson","درس","课程","pelajaran"],
    ["unread","غير مقروء","未读","belum dibaca"],["Account","الحساب","账户","Akaun"],["Approve","اعتماد","批准","Luluskan"],
    ["Article","مقال","文章","Artikel"],["Booking","حجز","预订","Tempahan"],["Learner","طالب","学生","Pelajar"],
    ["Listing","إدراج","列表","Penyenaraian"],["Message","رسالة","消息","Mesej"],["Minutes","دقائق","分钟","Minit"],
    ["Present","حاضر","出席","Hadir"],["Reviews","التقييمات","评价","Ulasan"],["Sort by","ترتيب حسب","排序方式","Susun ikut"],
    ["Tuesday","الثلاثاء","星期二","Selasa"],["Unblock","إلغاء الحظر","取消拉黑","Nyahsekat"],["credits","نقاط","积分","kredit"],
    ["minutes","دقائق","分钟","minit"],["not yet","ليس بعد","尚未","belum lagi"],["reviews","تقييمات","评价","ulasan"],
    ["teacher","معلم","教师","guru"],["Accepted","مقبول","已接受","Diterima"],["Add slot","إضافة وقت","添加时段","Tambah slot"],
    ["Audience","الجمهور","受众","Penonton"],["CEO home","صفحة الرئيس التنفيذي","CEO 主页","Laman CEO"],
    ["Category","الفئة","类别","Kategori"],["Decision","القرار","决定","Keputusan"],["Describe","صِف","描述","Huraikan"],
    ["Disputed","متنازع عليه","有争议","Dipertikaikan"],["Disputes","النزاعات","争议","Pertikaian"],
    ["Earnings","الأرباح","收入","Pendapatan"],["Evenings","الأمسيات","晚上","Petang"],["Everyone","الجميع","所有人","Semua orang"],
    ["Flexible","مرن","灵活","Fleksibel"],["Headline","العنوان","标题","Tajuk"],["Journeys","الرحلات","旅程","Perjalanan"],
    ["My child","طفلي","我的孩子","Anak saya"],["Per hour","في الساعة","每小时","Sejam"],["Per week","في الأسبوع","每周","Seminggu"],
    ["Policies","السياسات","政策","Polisi"],["Refunded","تم الاسترداد","已退款","Dibayar balik"],["Reported","تم الإبلاغ","已举报","Dilaporkan"],
    ["Reporter","المُبلِّغ","举报人","Pelapor"],["Reviewed","تمت مراجعته","已审核","Disemak"],["Saturday","السبت","星期六","Sabtu"],
    ["Save job","حفظ الوظيفة","保存职位","Simpan kerja"],["Subjects","المواد","科目","Subjek"],["Thursday","الخميس","星期四","Khamis"],
    ["accounts","حسابات","账户","akaun"],["selected","محدد","已选","dipilih"],["All modes","كل الطرق","全部方式","Semua mod"],
    ["Analytics","التحليلات","分析","Analitik"],["Budget to","الميزانية إلى","预算至","Bajet hingga"],["Clear all","مسح الكل","清除全部","Kosongkan semua"],
    ["Copy link","نسخ الرابط","复制链接","Salin pautan"],["Dashboard","لوحة التحكم","面板","Papan pemuka"],["Edit post","تحرير المنشور","编辑文章","Sunting siaran"],
    ["Edit role","تحرير الدور","编辑角色","Sunting peranan"],["Education","التعليم","教育","Pendidikan"],["Favourite","المفضلة","收藏","Kegemaran"],
    ["Full time","دوام كامل","全职","Sepenuh masa"],["Languages","اللغات","语言","Bahasa"],["Mark read","وضع علامة مقروء","标为已读","Tanda dibaca"],
    ["My offers","عروضي","我的报价","Tawaran saya"],["Next step","الخطوة التالية","下一步","Langkah seterusnya"],["Not shown","غير معروض","未显示","Tidak ditunjuk"],
    ["Part time","دوام جزئي","兼职","Separuh masa"],["Per month","شهريًا","每月","Sebulan"],["Price USD","السعر بالدولار","价格（美元）","Harga USD"],
    ["Questions","الأسئلة","问题","Soalan"],["Recording","التسجيل","录制","Rakaman"],["Requested","مطلوب","已请求","Diminta"],
    ["Save post","حفظ المنشور","保存文章","Simpan siaran"],["Save role","حفظ الدور","保存角色","Simpan peranan"],["Scheduled","مجدول","已安排","Dijadualkan"],
    ["Suspended","موقوف","已暂停","Digantung"],["Time zone","المنطقة الزمنية","时区","Zon masa"],["Unpublish","إلغاء النشر","取消发布","Nyahsiar"],
    ["Wednesday","الأربعاء","星期三","Rabu"],["Your goal","هدفك","您的目标","Matlamat anda"],["Your name","اسمك","您的姓名","Nama anda"],
    ["Your rate","سعرك","您的费率","Kadar anda"],["consented","وافق","已同意","bersetuju"],["free left","مجانية متبقية","剩余免费","percuma tinggal"],
    ["permanent","دائم","永久","kekal"],["published","منشور","已发布","disiarkan"],["submitted","مُرسل","已提交","dihantar"],
    ["Admin home","صفحة المشرف","管理员主页","Laman admin"],["Admissions","القبول","招生","Kemasukan"],["All tutors","كل المعلمين","全部教师","Semua tutor"],
    ["Attendance","الحضور","出勤","Kehadiran"],["Audit logs","سجلات التدقيق","审计日志","Log audit"],["Engagement","نوع الارتباط","聘用类型","Penglibatan"],
    ["Experience","الخبرة","经验","Pengalaman"],["Fee period","فترة الرسوم","收费周期","Tempoh yuran"],["For tutors","للمعلمين","教师专区","Untuk tutor"],
    ["My credits","نقاطي","我的积分","Kredit saya"],["My lessons","دروسي","我的课程","Pelajaran saya"],["No reports","لا بلاغات","暂无举报","Tiada laporan"],
    ["Save draft","حفظ المسودة","保存草稿","Simpan draf"],["Send offer","إرسال العرض","发送报价","Hantar tawaran"],["Start date","تاريخ البدء","开始日期","Tarikh mula"],
    ["Teacher ID","معرّف المعلم","教师编号","ID guru"],["You choose","أنت تختار","由您选择","Anda pilih"],["Your offer","عرضك","您的报价","Tawaran anda"],
    ["Your pages","صفحاتك","您的页面","Halaman anda"],["free leads","عملاء مجانيون","免费线索","petunjuk percuma"],["local time","التوقيت المحلي","当地时间","waktu tempatan"],
    ["per lesson","لكل درس","每节课","setiap pelajaran"],["About / bio","نبذة","简介","Tentang / bio"],["Add teacher","إضافة معلم","添加教师","Tambah guru"],
    ["Agreed rate","السعر المتفق عليه","约定费率","Kadar dipersetujui"],["Any subject","أي مادة","任意科目","Mana-mana subjek"],["Assigned to","مُسند إلى","分配给","Ditugaskan kepada"],
    ["Author name","اسم المؤلف","作者姓名","Nama penulis"],["Budget from","الميزانية من","预算从","Bajet dari"],["Create post","إنشاء منشور","创建文章","Cipta siaran"],
    ["Create role","إنشاء دور","创建角色","Cipta peranan"],["Delete role","حذف الدور","删除角色","Padam peranan"],["Description","الوصف","描述","Penerangan"],
    ["Get started","ابدأ","开始使用","Mula"],["Join lesson","انضم إلى الدرس","加入课程","Sertai pelajaran"],["Lesson link","رابط الدرس","课程链接","Pautan pelajaran"],
    ["Lesson type","نوع الدرس","课程类型","Jenis pelajaran"],["Link copied","تم نسخ الرابط","链接已复制","Pautan disalin"],["Min. rating","الحد الأدنى للتقييم","最低评分","Penilaian min."],
    ["My settings","إعداداتي","我的设置","Tetapan saya"],["Not checked","لم يُفحص","未检查","Tidak disemak"],["Nothing yet","لا شيء بعد","暂无内容","Tiada lagi"],
    ["Offers sent","العروض المرسلة","已发送报价","Tawaran dihantar"],["Post saved.","تم حفظ المنشور.","文章已保存。","Siaran disimpan."],
    ["Publish now","انشر الآن","立即发布","Siarkan sekarang"],["Register as","سجّل بصفة","注册为","Daftar sebagai"],["Requirement","الطلب","需求","Keperluan"],
    ["Role saved.","تم حفظ الدور.","角色已保存。","Peranan disimpan."],["Save review","حفظ التقييم","保存评价","Simpan ulasan"],["Search jobs","ابحث في الوظائف","搜索职位","Cari kerja"],
    ["Send ticket","إرسال التذكرة","发送工单","Hantar tiket"],["Start again","ابدأ من جديد","重新开始","Mula semula"],["Super Admin","المشرف العام","超级管理员","Super Admin"],
    ["Your review","تقييمك","您的评价","Ulasan anda"],["credits for","نقاط مقابل","积分换取","kredit untuk"],["not created","لم يُنشأ","未创建","tidak dicipta"],
    ["All articles","كل المقالات","全部文章","Semua artikel"],["All bookings","كل الحجوزات","全部预订","Semua tempahan"],["Conversation","المحادثة","对话","Perbualan"],
    ["Credits cost","تكلفة النقاط","积分费用","Kos kredit"],["Draft saved.","تم حفظ المسودة.","草稿已保存。","Draf disimpan."],
    ["Featured now","مميز الآن","当前精选","Pilihan sekarang"],["Find a tutor","ابحث عن معلم","寻找教师","Cari tutor"],["Hide filters","إخفاء عوامل التصفية","隐藏筛选","Sembunyi penapis"],
    ["Home tuition","الدروس المنزلية","上门授课","Tuition di rumah"],["Institute ID","معرّف المعهد","机构编号","ID institut"],["Lesson types","أنواع الدروس","课程类型","Jenis pelajaran"],
    ["Log in first","سجّل الدخول أولًا","请先登录","Log masuk dahulu"],["More filters","المزيد من عوامل التصفية","更多筛选","Lagi penapis"],["Newest first","الأحدث أولًا","最新优先","Terbaru dahulu"],
    ["No users yet","لا مستخدمين بعد","暂无用户","Tiada pengguna lagi"],["Offer saved.","تم حفظ العرض.","报价已保存。","Tawaran disimpan."],
    ["Open reports","البلاغات المفتوحة","待处理举报","Laporan terbuka"],["Other person","الشخص الآخر","对方","Orang lain"],["Our teachers","معلمونا","我们的教师","Guru kami"],
    ["Rate not set","السعر غير محدد","未设置费率","Kadar tidak ditetapkan"],["Read article","اقرأ المقال","阅读文章","Baca artikel"],["Requirements","الطلبات","需求","Keperluan"],
    ["Save profile","حفظ الملف","保存资料","Simpan profil"],["Save teacher","حفظ المعلم","保存教师","Simpan guru"],["Sign up free","سجّل مجانًا","免费注册","Daftar percuma"],
    ["Suspend user","إيقاف المستخدم","暂停用户","Gantung pengguna"],["Teach online","علّم عبر الإنترنت","在线教学","Mengajar dalam talian"],["Terms of use","شروط الاستخدام","使用条款","Syarat penggunaan"],
    ["Trial lesson","درس تجريبي","试听课","Pelajaran percubaan"],["Tutor gender","جنس المعلم","教师性别","Jantina tutor"],["Tutor roster","قائمة المعلمين","教师名册","Senarai tutor"],
    ["User account","حساب المستخدم","用户账户","Akaun pengguna"],["not open yet","غير متاح بعد","尚未开放","belum dibuka"],
    ["1 trial class","درس تجريبي واحد","1 节试听课","1 kelas percubaan"],["A small group","مجموعة صغيرة","小组","Kumpulan kecil"],
    ["Add a teacher","إضافة معلم","添加教师","Tambah guru"],["Approve tutor","اعتماد المعلم","批准教师","Luluskan tutor"],
    ["Book a lesson","احجز درسًا","预订课程","Tempah pelajaran"],["Browse tutors","تصفح المعلمين","浏览教师","Layari tutor"],
    ["Budget period","فترة الميزانية","预算周期","Tempoh bajet"],["Check pending","الفحص قيد الانتظار","检查待处理","Semakan menunggu"],
    ["Choose a role","اختر دورًا","选择角色","Pilih peranan"],["Clear filters","مسح عوامل التصفية","清除筛选","Kosongkan penapis"],
    ["Create a role","إنشاء دور","创建角色","Cipta peranan"],["Draft status.","حالة المسودة.","草稿状态。","Status draf."],
    ["Grant Premium","منح بريميوم","授予高级会员","Berikan Premium"],["Grant credits","منح نقاط","授予积分","Berikan kredit"],
    ["Live payments","المدفوعات المباشرة","实时付款","Pembayaran langsung"],["New blog post","منشور جديد","新文章","Siaran blog baharu"],
    ["Newest tutors","أحدث المعلمين","最新教师","Tutor terbaru"],["No offers yet","لا عروض بعد","暂无报价","Tiada tawaran lagi"],
    ["No posts yet.","لا منشورات بعد.","暂无文章。","Tiada siaran lagi."],["Open bookings","الحجوزات المفتوحة","待处理预订","Tempahan terbuka"],
    ["Owner ID card","بطاقة هوية المالك","所有者身份证","Kad ID pemilik"],["Post deleted.","تم حذف المنشور.","文章已删除。","Siaran dipadam."],
    ["Premium first","بريميوم أولًا","高级优先","Premium dahulu"],["Preview only.","معاينة فقط.","仅预览。","Pratonton sahaja."],
    ["Profile photo","صورة الملف","头像","Foto profil"],["Profile views","مشاهدات الملف","资料浏览量","Tontonan profil"],
    ["Refund policy","سياسة الاسترداد","退款政策","Polisi bayaran balik"],["Remove filter","إزالة عامل التصفية","移除筛选","Buang penapis"],
    ["Review saved.","تم حفظ التقييم.","评价已保存。","Ulasan disimpan."],["Role deleted.","تم حذف الدور.","角色已删除。","Peranan dipadam."],
    ["Save decision","حفظ القرار","保存决定","Simpan keputusan"],["Search tutors","ابحث عن معلمين","搜索教师","Cari tutor"],
    ["Send an offer","إرسال عرض","发送报价","Hantar tawaran"],["Teaching mode","طريقة التدريس","教学方式","Mod pengajaran"],
    ["Ticket saved.","تم حفظ التذكرة.","工单已保存。","Tiket disimpan."],["Trial offered","يُقدَّم درس تجريبي","提供试听","Percubaan ditawarkan"],
    ["Tutor Premium","معلم بريميوم","高级教师","Tutor Premium"],["Tutor account","حساب المعلم","教师账户","Akaun tutor"],
    ["Tutor preview","معاينة المعلم","教师预览","Pratonton tutor"],["Tutor profile","ملف المعلم","教师资料","Profil tutor"],
    ["Verified only","الموثّقون فقط","仅已验证","Disahkan sahaja"],["About teaching","عن التدريس","关于教学","Tentang pengajaran"],
    ["All institutes","كل المعاهد","全部机构","Semua institut"],["App navigation","تنقل التطبيق","应用导航","Navigasi aplikasi"],
    ["Bookings total","إجمالي الحجوزات","预订总数","Jumlah tempahan"],["Built-in roles","الأدوار المدمجة","内置角色","Peranan terbina"],
    ["Check rejected","رُفض الفحص","检查被拒","Semakan ditolak"],["Children first","الأطفال أولًا","儿童优先","Kanak-kanak dahulu"],
    ["Class provider","مزود الدرس","课程平台","Penyedia kelas"],["Compare offers","قارن العروض","比较报价","Bandingkan tawaran"],
    ["Country / city","الدولة / المدينة","国家/城市","Negara / bandar"],["Create account","إنشاء حساب","创建账户","Cipta akaun"],
    ["Credit balance","رصيد النقاط","积分余额","Baki kredit"],["Credit history","سجل النقاط","积分记录","Sejarah kredit"],
    ["Credits to add","النقاط المراد إضافتها","要添加的积分","Kredit untuk ditambah"],["Draft (hidden)","مسودة (مخفية)","草稿（隐藏）","Draf (tersembunyi)"],
    ["For institutes","للمعاهد","机构专区","Untuk institut"],["Highest budget","أعلى ميزانية","最高预算","Bajet tertinggi"],
    ["Highest rating","أعلى تقييم","最高评分","Penilaian tertinggi"],["Honest ranking","ترتيب صادق","诚实排名","Kedudukan jujur"],
    ["Identity check","فحص الهوية","身份检查","Semakan identiti"],["Institute name","اسم المعهد","机构名称","Nama institut"],
    ["Institute page","صفحة المعهد","机构页面","Halaman institut"],["Lesson minutes","دقائق الدرس","课程分钟数","Minit pelajaran"],
    ["Listing status","حالة الإدراج","列表状态","Status penyenaraian"],["Log in to book","سجّل الدخول للحجز","登录预订","Log masuk untuk tempah"],
    ["Many languages","لغات عديدة","多种语言","Banyak bahasa"],["New password *","كلمة مرور جديدة *","新密码 *","Kata laluan baharu *"],
    ["No lead refund","لا استرداد للعملاء","不退线索费","Tiada bayaran balik petunjuk"],["Online lessons","دروس عبر الإنترنت","在线课程","Pelajaran dalam talian"],
    ["Page not found","الصفحة غير موجودة","页面未找到","Halaman tidak dijumpai"],["Privacy policy","سياسة الخصوصية","隐私政策","Polisi privasi"],
    ["Profile saved.","تم حفظ الملف.","资料已保存。","Profil disimpan."],["Profile status","حالة الملف","资料状态","Status profil"],
    ["Remove teacher","إزالة المعلم","移除教师","Buang guru"],["Reviewer note:","ملاحظة المراجع:","审核备注：","Nota penyemak:"],
    ["Search by name","ابحث بالاسم","按姓名搜索","Cari ikut nama"],["Similar tutors","معلمون مشابهون","相似教师","Tutor serupa"],
    ["Support hours:","ساعات الدعم:","支持时间：","Waktu sokongan:"],["Teaching modes","طرق التدريس","教学方式","Mod pengajaran"],
    ["User restored.","تمت استعادة المستخدم.","用户已恢复。","Pengguna dipulihkan."],["Users overview","نظرة عامة على المستخدمين","用户概览","Gambaran pengguna"],
    ["Verified badge","شارة التوثيق","验证徽章","Lencana disahkan"],["Who are you? *","من أنت؟ *","您是？*","Siapa anda? *"],
    ["Write a review","اكتب تقييمًا","写评价","Tulis ulasan"],["Your time zone","منطقتك الزمنية","您的时区","Zon masa anda"],
    ["Admin dashboard","لوحة المشرف","管理员面板","Papan pemuka admin"],["Assignment help","مساعدة الواجبات","作业辅导","Bantuan tugasan"],
    ["Change password","تغيير كلمة المرور","修改密码","Tukar kata laluan"],["Check completed","اكتمل الفحص","检查已完成","Semakan selesai"],
    ["Contact support","اتصل بالدعم","联系支持","Hubungi sokongan"],["Decision saved.","تم حفظ القرار.","决定已保存。","Keputusan disimpan."],
    ["Fee low to high","السعر من الأقل إلى الأعلى","费用从低到高","Yuran rendah ke tinggi"],["Finding a tutor","العثور على معلم","寻找教师","Mencari tutor"],
    ["I want to learn","أريد أن أتعلم","我想学习","Saya mahu belajar"],["I want to teach","أريد أن أعلّم","我想教学","Saya mahu mengajar"],
    ["Latest articles","أحدث المقالات","最新文章","Artikel terkini"],["Learner account","حساب الطالب","学生账户","Akaun pelajar"],
    ["Lesson language","لغة الدرس","课程语言","Bahasa pelajaran"],["Most experience","الأكثر خبرة","经验最多","Paling berpengalaman"],
    ["No articles yet","لا مقالات بعد","暂无文章","Tiada artikel lagi"],["No bookings yet","لا حجوزات بعد","暂无预订","Tiada tempahan lagi"],
    ["No listings yet","لا إدراجات بعد","暂无列表","Tiada penyenaraian lagi"],["No tickets yet.","لا تذاكر بعد.","暂无工单。","Tiada tiket lagi."],
    ["Note (optional)","ملاحظة (اختياري)","备注（可选）","Nota (pilihan)"],["Offers accepted","العروض المقبولة","已接受报价","Tawaran diterima"],
    ["Offers received","العروض المستلمة","已收到报价","Tawaran diterima"],["Open my profile","افتح ملفي","打开我的资料","Buka profil saya"],
    ["Payout requests","طلبات الدفع","提现请求","Permintaan pembayaran"],["Preferred times","الأوقات المفضلة","偏好时间","Masa pilihan"],
    ["Rate per lesson","السعر لكل درس","每节课费用","Kadar setiap pelajaran"],["Report updated.","تم تحديث البلاغ.","举报已更新。","Laporan dikemas kini."],
    ["Request changes","طلب تغييرات","要求修改","Minta perubahan"],["Save assignment","حفظ الواجب","保存作业","Simpan tugasan"],
    ["Save attendance","حفظ الحضور","保存出勤","Simpan kehadiran"],["Search the list","ابحث في القائمة","搜索列表","Cari senarai"],
    ["Send reset link","إرسال رابط إعادة التعيين","发送重置链接","Hantar pautan set semula"],["Student preview","معاينة الطالب","学生预览","Pratonton pelajar"],
    ["Subject offered","المادة المقدمة","提供科目","Subjek ditawarkan"],["Support tickets","تذاكر الدعم","支持工单","Tiket sokongan"],
    ["Teacher listing","إدراج المعلم","教师列表","Penyenaraian guru"],["Teacher profile","ملف المعلم","教师资料","Profil guru"],
    ["Tutor agreement","اتفاقية المعلم","教师协议","Perjanjian tutor"],["Tutor analytics","تحليلات المعلم","教师分析","Analitik tutor"],
    ["Tutor approvals","اعتمادات المعلمين","教师批准","Kelulusan tutor"],["Tutor dashboard","لوحة المعلم","教师面板","Papan pemuka tutor"],
    ["Who is learning","من يتعلم","谁在学习","Siapa yang belajar"],["Assign this role","إسناد هذا الدور","分配此角色","Tugaskan peranan ini"],
    ["Booked time zone","المنطقة الزمنية للحجز","预订时区","Zon masa tempahan"],["Checks completed","اكتملت الفحوصات","检查已完成","Semakan selesai"],
    ["Common questions","أسئلة شائعة","常见问题","Soalan lazim"],["Enough for about","يكفي لحوالي","约足够","Cukup untuk kira-kira"],
    ["Favourite tutors","المعلمون المفضلون","收藏的教师","Tutor kegemaran"],["Forgot password?","نسيت كلمة المرور؟","忘记密码？","Lupa kata laluan?"],
    ["Free offers left","العروض المجانية المتبقية","剩余免费报价","Tawaran percuma tinggal"],["Go to Admin home","اذهب إلى صفحة المشرف","前往管理员主页","Pergi ke laman admin"],
    ["How credits work","كيف تعمل النقاط","积分如何运作","Cara kredit berfungsi"],["How it will work","كيف سيعمل","运作方式","Cara ia berfungsi"],
    ["Lead refund rule","قاعدة استرداد العملاء","线索退款规则","Peraturan bayaran balik petunjuk"],["Lesson languages","لغات الدرس","课程语言","Bahasa pelajaran"],
    ["Level / language","المستوى / اللغة","级别/语言","Tahap / bahasa"],["Menu — all pages","القائمة — كل الصفحات","菜单—全部页面","Menu — semua halaman"],
    ["My tutor profile","ملف المعلم الخاص بي","我的教师资料","Profil tutor saya"],["New announcement","إعلان جديد","新公告","Pengumuman baharu"],
    ["No audit entries","لا إدخالات تدقيق","暂无审计记录","Tiada entri audit"],["Profile approval","اعتماد الملف","资料批准","Kelulusan profil"],
    ["Profile strength","قوة الملف","资料完整度","Kekuatan profil"],["Profiles waiting","ملفات بانتظار المراجعة","待审核资料","Profil menunggu"],
    ["Remove favourite","إزالة من المفضلة","取消收藏","Buang kegemaran"],["Remove this role","إزالة هذا الدور","移除此角色","Buang peranan ini"],
    ["Request a lesson","اطلب درسًا","请求课程","Minta pelajaran"],["Save lesson link","حفظ رابط الدرس","保存课程链接","Simpan pautan pelajaran"],
    ["Save offer terms","حفظ شروط العرض","保存报价条款","Simpan syarat tawaran"],["Save preferences","حفظ التفضيلات","保存偏好","Simpan pilihan"],
    ["Save requirement","حفظ الطلب","保存需求","Simpan keperluan"],["Step 1 of 2 — who you are + email","الخطوة 1 من 2 — من أنت + البريد","第 1/2 步—身份+邮箱","Langkah 1/2 — siapa anda + e-mel"],
    ["Step 2 of 2 — where you are (contact stays private)","الخطوة 2 من 2 — أين أنت (الاتصال يبقى خاصًا)","第 2/2 步—所在地（联系方式保密）","Langkah 2/2 — di mana anda (hubungan kekal peribadi)"],
    ["Please write a correct email address.","يرجى كتابة بريد إلكتروني صحيح.","请填写正确的邮箱地址。","Sila tulis alamat e-mel yang betul."],
    ["Password must be at least 8 characters.","يجب أن تكون كلمة المرور 8 أحرف على الأقل.","密码至少 8 个字符。","Kata laluan mesti sekurang-kurangnya 8 aksara."],
    ["Create my account","إنشاء حسابي","创建我的账户","Cipta akaun saya"],["Sign up — create your account","سجّل — أنشئ حسابك","注册—创建账户","Daftar — cipta akaun anda"],
    ["Already have an account?","لديك حساب بالفعل؟","已有账户？","Sudah ada akaun?"],["Check your email","تحقق من بريدك","请查收邮箱","Semak e-mel anda"],
    ["You are already logged in","أنت مسجل الدخول بالفعل","您已登录","Anda sudah log masuk"],["My dashboard","لوحتي","我的面板","Papan pemuka saya"],
    ["Finish your profile","أكمل ملفك","完成您的资料","Selesaikan profil anda"],["Save profile","حفظ الملف","保存资料","Simpan profil"],
    ["Organisation type","نوع المنظمة","组织类型","Jenis organisasi"],["Organisation type *","نوع المنظمة *","组织类型 *","Jenis organisasi *"],
    ["Company / employer","شركة / صاحب عمل","公司/雇主","Syarikat / majikan"],["School","مدرسة","学校","Sekolah"],["Other","أخرى","其他","Lain-lain"],
    ["Resource store","متجر الموارد","资源商店","Kedai sumber"],["My resources","مواردي","我的资源","Sumber saya"],
    ["Job detail","تفاصيل الوظيفة","职位详情","Butiran kerja"],["View job details","عرض تفاصيل الوظيفة","查看职位详情","Lihat butiran kerja"],
    ["Shortlist","القائمة المختصرة","入围","Senarai pendek"],["Shortlisted","في القائمة المختصرة","已入围","Disenarai pendek"],
    ["Remove from shortlist","إزالة من القائمة المختصرة","移出入围名单","Buang dari senarai pendek"],["Applicants","المتقدمون","申请人","Pemohon"],
    ["Post a job","انشر وظيفة","发布职位","Siarkan kerja"],["Employer jobs","وظائف صاحب العمل","雇主职位","Kerja majikan"],
    ["Payments are OFF","المدفوعات متوقفة","付款已关闭","Pembayaran DITUTUP"],["Free resource","مورد مجاني","免费资源","Sumber percuma"],
    ["Download","تنزيل","下载","Muat turun"],["Claim","احصل عليه","领取","Tuntut"],["Submit for approval","إرسال للاعتماد","提交批准","Hantar untuk kelulusan"],
    ["Title","العنوان","标题","Tajuk"],["Licence","الترخيص","许可证","Lesen"],["Preview","معاينة","预览","Pratonton"],
    ["Seller","البائع","卖家","Penjual"],["Library","المكتبة","资料库","Perpustakaan"],["No resources yet","لا موارد بعد","暂无资源","Tiada sumber lagi"],
    ["Something went wrong. Please try again.","حدث خطأ. يرجى المحاولة مرة أخرى.","出错了，请重试。","Sesuatu tidak kena. Sila cuba lagi."],
    ["Please complete country, city, your name and contact number (step 2).","يرجى إكمال الدولة والمدينة والاسم ورقم الاتصال (الخطوة 2).","请完成国家、城市、姓名和联系电话（第 2 步）。","Sila lengkapkan negara, bandar, nama dan nombor hubungan (langkah 2)."],
    ["Sign-in failed. Check your email and password, and confirm your email if asked.","فشل تسجيل الدخول. تحقق من بريدك وكلمة المرور وأكّد بريدك إن طُلب.","登录失败。请检查邮箱和密码，并按要求确认邮箱。","Log masuk gagal. Semak e-mel dan kata laluan, dan sahkan e-mel jika diminta."],
    ["This page is for another role","هذه الصفحة لدور آخر","此页面属于其他角色","Halaman ini untuk peranan lain"],
    ["Loading…","جارٍ التحميل…","加载中…","Memuatkan…"],["That did not work.","لم ينجح ذلك.","操作失败。","Tidak berjaya."],
    ["No open requirements right now","لا طلبات مفتوحة الآن","目前没有开放需求","Tiada keperluan terbuka sekarang"],
    ["Register as a tutor to apply","سجّل كمعلم للتقديم","注册为教师以申请","Daftar sebagai tutor untuk memohon"],
    ["Contact details are never shown here.","لا تُعرض تفاصيل الاتصال هنا أبدًا.","此处从不显示联系方式。","Butiran hubungan tidak pernah ditunjukkan di sini."],
    ["Eligibility","الأهلية","资格","Kelayakan"],["Lead cost","تكلفة العميل","线索费用","Kos petunjuk"],
    ["Apply","تقديم","申请","Mohon"],["Back to jobs","عودة إلى الوظائف","返回职位","Kembali ke kerja"],
    ["Posted by","نشره","发布者","Disiarkan oleh"],["Learner requirement","طلب طالب","学生需求","Keperluan pelajar"],
    ["Employer job","وظيفة صاحب عمل","雇主职位","Kerja majikan"],["Academy job","وظيفة أكاديمية","学院职位","Kerja akademi"],
    ["Report this job","الإبلاغ عن هذه الوظيفة","举报此职位","Laporkan kerja ini"],["Save","حفظ","保存","Simpan"],
    ["Search","بحث","搜索","Cari"],["Filters","عوامل التصفية","筛选","Penapis"],["Any level","أي مستوى","任意级别","Mana-mana tahap"],
    ["Any language","أي لغة","任意语言","Mana-mana bahasa"],["Online","عبر الإنترنت","在线","Dalam talian"],
    ["Assignment help","مساعدة الواجبات","作业辅导","Bantuan tugasan"],["Budget","الميزانية","预算","Bajet"],
    ["Currency","العملة","货币","Mata wang"],["Country","الدولة","国家","Negara"],["City","المدينة","城市","Bandar"],
    ["Subject","المادة","科目","Subjek"],["Level","المستوى","级别","Tahap"],["Language","اللغة","语言","Bahasa"],
    ["Email","البريد الإلكتروني","邮箱","E-mel"],["Password","كلمة المرور","密码","Kata laluan"],["Full name","الاسم الكامل","姓名","Nama penuh"],
    ["Contact number","رقم الاتصال","联系电话","Nombor hubungan"],["Referral code (optional)","رمز الإحالة (اختياري)","推荐码（可选）","Kod rujukan (pilihan)"],
    ["Welcome back","مرحبًا بعودتك","欢迎回来","Selamat kembali"],["Forgot password","نسيت كلمة المرور","忘记密码","Lupa kata laluan"],
    ["Send reset link","إرسال رابط إعادة التعيين","发送重置链接","Hantar pautan set semula"],
    ["No messages yet","لا رسائل بعد","暂无消息","Tiada mesej lagi"],["No notifications yet","لا إشعارات بعد","暂无通知","Tiada pemberitahuan lagi"],
    ["Mark all read","وضع علامة مقروء على الكل","全部标为已读","Tanda semua dibaca"],["Unread","غير مقروء","未读","Belum dibaca"],
    ["Upcoming lessons","الدروس القادمة","即将上课","Pelajaran akan datang"],["Past lessons","الدروس السابقة","过去课程","Pelajaran lepas"],
    ["Cancel booking","إلغاء الحجز","取消预订","Batal tempahan"],["Reschedule","إعادة جدولة","改期","Jadual semula"],
    ["Write a review","اكتب تقييمًا","写评价","Tulis ulasan"],["Submit review","إرسال التقييم","提交评价","Hantar ulasan"],
    ["Report","إبلاغ","举报","Lapor"],["Block","حظر","拉黑","Sekat"],["Unblock","إلغاء الحظر","取消拉黑","Nyahsekat"],
    ["Support","الدعم","支持","Sokongan"],["Open a ticket","افتح تذكرة","创建工单","Buka tiket"],
    ["Settings saved.","تم حفظ الإعدادات.","设置已保存。","Tetapan disimpan."],["Profile updated.","تم تحديث الملف.","资料已更新。","Profil dikemas kini."],
    ["Please fill in all required fields.","يرجى ملء كل الحقول المطلوبة.","请填写所有必填项。","Sila isi semua medan wajib."],
    ["Invalid email address.","بريد إلكتروني غير صحيح.","邮箱地址无效。","Alamat e-mel tidak sah."],
    ["Network error. Check your connection and try again.","خطأ في الشبكة. تحقق من اتصالك وحاول مرة أخرى.","网络错误，请检查连接后重试。","Ralat rangkaian. Semak sambungan dan cuba lagi."],
    ["Session expired. Please log in again.","انتهت الجلسة. سجّل الدخول مرة أخرى.","会话已过期，请重新登录。","Sesi tamat. Sila log masuk semula."],
    ["You do not have permission to do that.","ليس لديك إذن لفعل ذلك.","您没有权限执行此操作。","Anda tiada kebenaran untuk itu."],
    ["Not found.","غير موجود.","未找到。","Tidak dijumpai."],["Try again","حاول مرة أخرى","重试","Cuba lagi"],
    ["Close","إغلاق","关闭","Tutup"],["Confirm","تأكيد","确认","Sahkan"],["Yes","نعم","是","Ya"],["No","لا","否","Tidak"],
    ["Edit","تحرير","编辑","Sunting"],["View","عرض","查看","Lihat"],["Add","إضافة","添加","Tambah"],["Update","تحديث","更新","Kemas kini"],
    ["Create","إنشاء","创建","Cipta"],["Publish","نشر","发布","Siarkan"],["Draft","مسودة","草稿","Draf"],
    ["Approved","معتمد","已批准","Diluluskan"],["Rejected","مرفوض","已拒绝","Ditolak"],["Pending","قيد الانتظار","待处理","Menunggu"],
    ["Completed","مكتمل","已完成","Selesai"],["Cancelled","ملغي","已取消","Dibatalkan"],["Open","مفتوح","开放","Terbuka"],
    ["Free","مجاني","免费","Percuma"],["month","شهر","月","bulan"],["year","سنة","年","tahun"],["hour","ساعة","小时","jam"],
    ["week","أسبوع","周","minggu"],["per month","شهريًا","每月","sebulan"],["per hour","في الساعة","每小时","sejam"],
    ["Home","الرئيسية","首页","Laman utama"],["Find tutors","ابحث عن معلم","寻找教师","Cari tutor"],["Institutes","المعاهد","机构","Institut"],
    ["Jobs","الوظائف","职位","Kerja"],["Pricing","الأسعار","价格","Harga"],["Blog","المدونة","博客","Blog"],
    ["Become a tutor","كن معلمًا","成为教师","Jadi tutor"],["Log in","تسجيل الدخول","登录","Log masuk"],["Sign up","إنشاء حساب","注册","Daftar"],
    ["Menu","القائمة","菜单","Menu"],["Payments","المدفوعات","付款","Pembayaran"],["Help centre","مركز المساعدة","帮助中心","Pusat bantuan"],
    ["Trust & safety","الثقة والسلامة","信任与安全","Kepercayaan & keselamatan"],["How it works","كيف يعمل","运作方式","Cara ia berfungsi"],
    ["Post a requirement","انشر طلبًا","发布需求","Hantar keperluan"],["Overview","نظرة عامة","概览","Gambaran keseluruhan"],
    ["My profile","ملفي","我的资料","Profil saya"],["Notifications","الإشعارات","通知","Pemberitahuan"],["Credits","النقاط","积分","Kredit"],
    ["Earnings & payout","الأرباح والدفع","收入与提现","Pendapatan & pembayaran"],["My requirements","طلباتي","我的需求","Keperluan saya"],
    ["Offers","العروض","报价","Tawaran"],["Favourites","المفضلة","收藏","Kegemaran"],["Documents","المستندات","文件","Dokumen"],
    ["Availability","التوفر","可用时间","Ketersediaan"],["Admin","المشرف","管理员","Admin"],["Users & roles","المستخدمون والأدوار","用户与角色","Pengguna & peranan"],
    ["Reports","التقارير","举报","Laporan"],["Announcements","الإعلانات","公告","Pengumuman"],["Cancel","إلغاء","取消","Batal"],
    ["Submit","إرسال","提交","Hantar"],["Send","إرسال","发送","Hantar"],["Back","رجوع","返回","Kembali"],["Next","التالي","下一步","Seterusnya"],
    ["Continue","متابعة","继续","Teruskan"],["Student / Learner","طالب","学生","Pelajar"],["Tutor / Teacher","معلم","教师","Tutor / Guru"],
    ["Institute","معهد","机构","Institut"],["Guardian / Parent","ولي الأمر","家长/监护人","Penjaga / Ibu bapa"],
    ["Who are you?","من أنت؟","您是？","Siapa anda?"],["Create free account","إنشاء حساب مجاني","免费注册","Daftar percuma"],
    ["Student","طالب","学生","Pelajar"],["Teacher","معلم","教师","Guru"],["Parent","ولي أمر","家长","Ibu bapa"],
    ["Academy","أكاديمية","学院","Akademi"],["Company","شركة","公司","Syarikat"],["Verified","موثّق","已验证","Disahkan"],
    ["Featured","مميز","精选","Pilihan"],["Coming soon","قريبًا","即将推出","Akan datang"],["Opening soon","يفتح قريبًا","即将开放","Dibuka tidak lama lagi"],
    ["Classroom","الفصل الدراسي","教室","Bilik darjah"],["Log out","تسجيل الخروج","退出登录","Log keluar"],
    ["Join class","انضم إلى الدرس","加入课程","Sertai kelas"],["Book","احجز","预订","Tempah"],["Request","اطلب","请求","Minta"],
    ["Accept","قبول","接受","Terima"],["Decline","رفض","拒绝","Tolak"],["Review","تقييم","评价","Ulasan"]
  ];
  const EXTRA = { ar: {}, zh: {}, ms: {} };
  ROWS.forEach(([en, ar, zh, ms]) => { EXTRA.ar[en] = ar; EXTRA.zh[en] = zh; EXTRA.ms[en] = ms; });

  function translateExtra() {
    const lang = uiLang();
    document.documentElement.lang = lang;
    document.documentElement.dir = (lang === "ur" || lang === "ar") ? "rtl" : "ltr";
    const dict = EXTRA[lang];
    if (!dict) return;
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach((node) => {
      const raw = node.nodeValue;
      const key = raw.trim();
      if (!key || !dict[key]) return;
      const parent = node.parentElement;
      if (!parent || /^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(parent.tagName)) return;
      node.nodeValue = raw.replace(key, dict[key]);
    });
    document.querySelectorAll("[placeholder],[aria-label],[title]").forEach((el) => {
      ["placeholder", "aria-label", "title"].forEach((attr) => {
        const v = el.getAttribute(attr);
        if (v && dict[v.trim()]) el.setAttribute(attr, dict[v.trim()]);
      });
    });
    document.querySelectorAll("option").forEach((el) => {
      const key = el.textContent.trim();
      if (dict[key]) el.textContent = dict[key];
    });
  }

  /* a11y: every form control gets an accessible name; images get alt. */
  function a11yFixes() {
    document.querySelectorAll("input,select,textarea").forEach((el) => {
      if (el.type === "hidden" || el.getAttribute("aria-label") || el.getAttribute("aria-labelledby")) return;
      const labelled = el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (labelled || el.closest("label")) return;
      const hint = el.getAttribute("placeholder") || el.name || el.type || "field";
      el.setAttribute("aria-label", hint.replace(/([a-z])([A-Z])/g, "$1 $2"));
    });
    document.querySelectorAll("img:not([alt])").forEach((img) => img.setAttribute("alt", ""));
    document.querySelectorAll("button:not([aria-label])").forEach((b) => {
      if (!b.textContent.trim()) b.setAttribute("aria-label", b.title || "Button");
    });
  }

  /* Registration: organisation-type field appears for institute role and
     is preselected from ?org=academy|company (footer/header links). */
  function orgTypeField() {
    const form = document.querySelector("#fn-register, #fn-profile");
    if (!form || form.querySelector("[name='orgType']")) return;
    const role = form.querySelector("input[name='role']:checked")?.value;
    const wrap = document.createElement("div");
    wrap.className = "field full"; wrap.id = "org-type-wrap";
    const preset = new URLSearchParams(location.search).get("org") || "academy";
    wrap.innerHTML = `<label for="org-type">${esc(tt("Organisation type", "ادارے کی قسم"))} *</label>
      <select id="org-type" name="orgType">
        ${[["academy", tt("Academy", "اکیڈمی")], ["company", tt("Company / employer", "کمپنی / آجر")],
           ["school", tt("School", "اسکول")], ["other", tt("Other", "دیگر")]]
          .map(([v, l]) => `<option value="${v}" ${v === preset ? "selected" : ""}>${esc(l)}</option>`).join("")}
      </select>
      <p class="fn-meta">${esc(tt("Academy and company accounts are stored separately. Companies can post jobs and shortlist applicants; academies list teachers and courses.",
        "اکیڈمی اور کمپنی اکاؤنٹس الگ محفوظ ہوتے ہیں۔ کمپنیاں کام شائع کر کے درخواست گزار منتخب کر سکتی ہیں؛ اکیڈمیاں اساتذہ اور کورسز درج کرتی ہیں۔"))}</p>`;
    const grid = form.querySelector(".form-grid");
    if (grid) grid.appendChild(wrap);
    const sync = () => {
      const r = form.querySelector("input[name='role']:checked")?.value;
      wrap.style.display = r === "institute" ? "" : "none";
    };
    form.querySelectorAll("input[name='role']").forEach((r) => r.addEventListener("change", sync));
    sync();
    if (role === "institute") sync();
  }

  const pageHead = (crumb, h1, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${crumb}</p>
    <h1>${h1}</h1><p class="lead">${lead}</p></div></section>`;
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b>
    ${esc(e?.message || String(e || ""))}</p>`;
  const when = (iso) => { try { return new Date(iso).toLocaleDateString(uiLang(), { dateStyle: "medium" }); } catch { return ""; } };
  const budgetText = (r) => (r.budget_min == null && r.budget_max == null) ? "—"
    : `${r.currency || ""} ${r.budget_min ?? ""}–${r.budget_max ?? ""} / ${r.budget_period || "hour"}`;
  const entityLabel = (t) => ({ company: tt("Employer job", "آجر کا کام"), academy: tt("Academy job", "اکیڈمی کا کام"),
    school: tt("School job", "اسکول کا کام"), institute: tt("Institute job", "ادارے کا کام"),
    other: tt("Organisation job", "تنظیم کا کام") }[t] || tt("Learner requirement", "طالب علم کی ضرورت"));

  /* ---------- public job detail /jobs/:id ---------- */
  async function mountJobDetail(el) {
    const id = (typeof route === "function" ? route().param : "") ||
      location.pathname.split("/").filter(Boolean)[1] || "";
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    let job = null;
    try { job = await api().publicJob(id); } catch (e) { el.innerHTML = errHtml(e); return; }
    if (!job) {
      el.innerHTML = `<div class="empty"><h3>${esc(tt("This job is not available", "یہ کام دستیاب نہیں"))}</h3>
        <p>${esc(tt("It may have closed or never existed. Open jobs are listed on the Jobs page.",
          "یہ بند ہو چکا ہو سکتا ہے یا کبھی موجود نہیں تھا۔ کھلے کام Jobs صفحے پر درج ہیں۔"))}</p>
        <div class="row"><a class="btn btn-primary" href="/jobs">${esc(tt("Back to jobs", "کاموں پر واپس"))}</a></div></div>`;
      return;
    }
    document.title = `${job.subject_text || "Job"} — Leresta`;
    const st = state();
    const isTutor = st.profile?.role === "tutor";
    el.innerHTML = `<div class="list-card job-detail">
      <p><span class="status-pill">${esc(entityLabel(job.entity_type))}</span>
      ${job.entity_name ? `<span class="status-pill">✓ ${esc(job.entity_name)}</span>` : ""}</p>
      <h2>${esc(job.subject_text || tt("Requirement", "ضرورت"))}</h2>
      <dl class="kv">
        <div><dt>${esc(tt("Level / language", "درجہ / زبان"))}</dt><dd>${esc([job.level, job.language_code].filter(Boolean).join(" · ") || "—")}</dd></div>
        <div><dt>${esc(tt("Mode / place", "طریقہ / جگہ"))}</dt><dd>${esc([job.mode || "online", [job.city, job.country_code].filter(Boolean).join(", ")].filter(Boolean).join(" · "))}</dd></div>
        <div><dt>${esc(tt("Budget", "بجٹ"))}</dt><dd>${esc(budgetText(job))}</dd></div>
        <div><dt>${esc(tt("Engagement", "ارتباط"))}</dt><dd>${esc((job.engagement || "flexible").replace(/_/g, " "))}</dd></div>
        <div><dt>${esc(tt("Time zone", "ٹائم زون"))}</dt><dd>${esc(job.timezone || "—")}</dd></div>
        <div><dt>${esc(tt("Start date", "آغاز کی تاریخ"))}</dt><dd>${esc(job.start_date || "—")}</dd></div>
        <div><dt>${esc(tt("Posted", "شائع ہوا"))}</dt><dd>${esc(when(job.created_at))}</dd></div>
      </dl>
      <h3>${esc(tt("Eligibility & lead cost", "اہلیت اور لیڈ قیمت"))}</h3>
      <p>${esc(tt(`Only approved tutors can apply, by sending an offer within Leresta. Your first ${job.free_leads} offers are free; after that one offer costs ${job.lead_credits} credits. Invalid, spam or unread-after-7-days leads are refunded. Contact details are never shown here and must stay inside the platform.`,
        `صرف منظور شدہ اساتذہ Leresta کے اندر پیشکش بھیج کر درخواست دے سکتے ہیں۔ پہلی ${job.free_leads} پیشکشیں مفت ہیں؛ اس کے بعد ایک پیشکش پر ${job.lead_credits} کریڈٹ لگتے ہیں۔ غلط، spam یا 7 دن نہ پڑھی لیڈ واپس ہوتی ہے۔ رابطہ تفصیلات یہاں کبھی نہیں دکھائی جاتیں اور پلیٹ فارم کے اندر رہنا ضروری ہے۔`))}</p>
      <div class="fn-actions">
        ${isTutor
          ? `<a class="btn btn-primary" href="#/tutor/make-offer?id=${encodeURIComponent(job.id)}">${esc(tt("Send an offer", "پیشکش بھیجیں"))}</a>`
          : `<a class="btn btn-primary" href="#/register?role=tutor">${esc(tt("Register as a tutor to apply", "درخواست کے لیے استاد رجسٹر کریں"))}</a>
             <a class="btn btn-ghost" href="#/login">${esc(tt("Log in", "لاگ اِن"))}</a>`}
        <a class="btn btn-ghost" href="/jobs">${esc(tt("Back to jobs", "کاموں پر واپس"))}</a>
      </div>
      <p class="fn-meta">${esc(tt("Something wrong with this job? Report it from Support after logging in — never send money or documents outside Leresta.",
        "اس کام میں کچھ غلط ہے؟ لاگ اِن کے بعد Support سے رپورٹ کریں — Leresta سے باہر کبھی رقم یا دستاویزات نہ بھیجیں۔"))}</p>
    </div>`;
    translateExtra();
  }

  /* ---------- employer: institute jobs + applicants shortlist ---------- */
  async function mountEmployerJobs(el) {
    const st = state();
    if (!st.user) { el.innerHTML = `<p class="note">${esc(tt("Log in first", "پہلے لاگ اِن کریں"))}</p>`; return; }
    if (st.profile?.role !== "institute") {
      el.innerHTML = `<p class="note">${esc(tt("This page is for academy/company accounts.", "یہ صفحہ اکیڈمی/کمپنی اکاؤنٹس کے لیے ہے۔"))}</p>`; return;
    }
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const [reqs, offersBundle] = await Promise.all([
        api().myRequirements(st.user.id),
        api().offersForMyRequirements(st.user.id).catch(() => ({ offers: [] }))]);
      const offers = offersBundle.offers || [];
      const byReq = {};
      offers.forEach((o) => { (byReq[o.requirement_id] = byReq[o.requirement_id] || []).push(o); });
      const orgType = st.profile.org_type || "academy";
      el.innerHTML = `
      <p class="note">${esc(tt(`You are posting as a ${orgType}. Jobs appear on the public Jobs board (subject, level, mode, place and budget only — never your contact details). Approved tutors apply with offers; shortlist the applicants you like, then accept one to create a booking.`,
        `آپ ${orgType} کے طور پر شائع کر رہے ہیں۔ کام عوامی Jobs بورڈ پر آتے ہیں (صرف مضمون، درجہ، طریقہ، جگہ اور بجٹ — رابطہ تفصیلات کبھی نہیں)۔ منظور شدہ اساتذہ پیشکشوں سے درخواست دیتے ہیں؛ پسندیدہ درخواست گزار منتخب کریں، پھر ایک کو قبول کر کے بکنگ بنائیں۔`))}</p>
      <div class="form-card"><h3>${esc(tt("Post a job", "کام شائع کریں"))}</h3>
      <form id="p2-job"><div class="form-grid">
        <div class="field"><label for="p2-subject">${esc(tt("Subject", "مضمون"))} *</label>
          <input id="p2-subject" name="subjectText" required maxlength="120"></div>
        <div class="field"><label for="p2-level">${esc(tt("Level", "درجہ"))}</label>
          <select id="p2-level" name="level">${["primary","secondary","gcse","alevel","university","adult"]
            .map((l) => `<option value="${l}">${l}</option>`).join("")}</select></div>
        <div class="field"><label for="p2-eng">${esc(tt("Engagement", "ارتباط"))}</label>
          <select id="p2-eng" name="engagement"><option value="flexible">${esc(tt("Flexible", "لچکدار"))}</option>
          <option value="part_time">${esc(tt("Part time", "جز وقتی"))}</option>
          <option value="full_time">${esc(tt("Full time", "کل وقتی"))}</option></select></div>
        <div class="field"><label for="p2-bmin">${esc(tt("Budget from", "بجٹ از"))}</label>
          <input id="p2-bmin" name="budgetMin" type="number" min="0" step="any"></div>
        <div class="field"><label for="p2-bmax">${esc(tt("Budget to", "بجٹ تک"))}</label>
          <input id="p2-bmax" name="budgetMax" type="number" min="0" step="any"></div>
        <div class="field"><label for="p2-cur">${esc(tt("Currency", "کرنسی"))}</label>
          <select id="p2-cur" name="currency">${["USD","GBP","EUR","PKR","AED","CAD","AUD"]
            .map((c) => `<option>${c}</option>`).join("")}</select></div>
        <div class="field"><label for="p2-period">${esc(tt("Budget period", "بجٹ مدت"))}</label>
          <select id="p2-period" name="budgetPeriod"><option value="hour">hour</option>
          <option value="week">week</option><option value="month">month</option></select></div>
        <div class="field"><label for="p2-city">${esc(tt("City", "شہر"))}</label>
          <input id="p2-city" name="city" maxlength="120" value="${esc(st.profile.city || "")}"></div>
        <div class="field full"><label for="p2-goals">${esc(tt("Job description (private — approved tutors only)", "کام کی تفصیل (نجی — صرف منظور شدہ اساتذہ)"))}</label>
          <textarea id="p2-goals" name="goals" maxlength="4000"></textarea></div>
      </div><div class="form-actions"><button class="btn btn-primary" type="submit">${esc(tt("Post a job", "کام شائع کریں"))}</button></div>
      <p class="fn-meta" id="p2-job-msg" role="status"></p></form></div>
      <h3 style="margin-top:28px">${esc(tt("My jobs & applicants", "میرے کام اور درخواست گزار"))}</h3>
      ${reqs.length ? reqs.map((r) => `<div class="list-card">
        <h4>${esc(r.subject_text || "")} <span class="status-pill">${esc(r.status)}</span>
        <a href="/jobs/${encodeURIComponent(r.id)}">${esc(tt("View job details", "تفصیل دیکھیں"))}</a></h4>
        <p class="fn-meta">${esc(budgetText(r))} · ${esc(when(r.created_at))}</p>
        ${(byReq[r.id] || []).length ? (byReq[r.id]).map((o) => `<div class="list-card" style="margin:10px 0">
          <p><b>${esc(o.currency || "")} ${esc(o.rate ?? "")}</b> / ${esc(o.lesson_minutes || 60)} ${esc(tt("minutes", "منٹ"))}
          <span class="status-pill">${esc(o.status)}</span>
          ${o.shortlisted_at ? `<span class="status-pill">★ ${esc(tt("Shortlisted", "منتخب"))}</span>` : ""}</p>
          <p>${esc(o.message || "")}</p>
          <div class="fn-actions">
            <button class="btn btn-outline btn-sm" type="button" data-shortlist="${esc(o.id)}" data-on="${o.shortlisted_at ? "0" : "1"}">
              ${esc(o.shortlisted_at ? tt("Remove from shortlist", "منتخب فہرست سے ہٹائیں") : tt("Shortlist", "منتخب کریں"))}</button>
            <a class="btn btn-ghost btn-sm" href="#/learner/offers">${esc(tt("Compare offers", "پیشکشوں کا موازنہ"))}</a>
          </div></div>`).join("")
        : `<p class="fn-meta">${esc(tt("No applicants yet.", "ابھی کوئی درخواست گزار نہیں۔"))}</p>`}
      </div>`).join("")
      : `<p class="fn-meta">${esc(tt("No jobs posted yet.", "ابھی کوئی کام شائع نہیں ہوا۔"))}</p>`}`;
      el.querySelector("#p2-job").addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const msg = el.querySelector("#p2-job-msg");
        try {
          await api().createRequirement(st.user.id, {
            subjectText: f.get("subjectText"), level: f.get("level"),
            engagement: f.get("engagement"), budgetMin: f.get("budgetMin"),
            budgetMax: f.get("budgetMax"), currency: f.get("currency"),
            budgetPeriod: f.get("budgetPeriod"), city: f.get("city"),
            countryCode: st.profile.country_code || null,
            timezone: st.profile.timezone || null, goals: f.get("goals"), mode: "online" });
          msg.textContent = tt("Job posted. It is now on the public Jobs board.", "کام شائع ہو گیا۔ اب یہ عوامی Jobs بورڈ پر ہے۔");
          setTimeout(() => render(false), 600);
        } catch (err) { msg.innerHTML = errHtml(err); }
      });
      el.querySelectorAll("[data-shortlist]").forEach((b) => b.addEventListener("click", async () => {
        b.disabled = true;
        try { await api().shortlistOffer(b.dataset.shortlist, b.dataset.on === "1"); render(false); }
        catch (err) { b.insertAdjacentHTML("afterend", errHtml(err)); b.disabled = false; }
      }));
    } catch (e) { el.innerHTML = errHtml(e); }
    translateExtra();
  }

  /* ---------- resource store ---------- */
  async function mountResources(el) {
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const [rows, mine] = await Promise.all([
        api().publicResources(),
        state().user ? api().myEntitlements(state().user.id).catch(() => []) : []]);
      const owned = new Set(mine.map((x) => String(x.resource_id)));
      el.innerHTML = `<p class="note">${esc(tt("Approved resources from Leresta tutors and institutes. Free resources download straight away. Paid resources: payments are OFF, so claiming one today only records your interest — no money is taken and the file unlocks when payments open.",
        "Leresta اساتذہ اور اداروں کے منظور شدہ وسائل۔ مفت وسائل فوراً ڈاؤن لوڈ ہوتے ہیں۔ بامعاوضہ وسائل: ادائیگیاں بند ہیں، اس لیے آج حاصل کرنا صرف دلچسپی درج کرتا ہے — کوئی رقم نہیں لی جاتی اور فائل ادائیگی کھلنے پر کھلے گی۔"))}</p>
      ${state().user && ["tutor", "institute"].includes(state().profile?.role)
        ? `<p><a class="btn btn-outline btn-sm" href="/resources/mine">${esc(tt("My resources", "میرے وسائل"))}</a></p>` : ""}
      ${rows.length ? `<div class="grid grid-3">${rows.map((r) => `<div class="card">
        <h3>${esc(r.title)}</h3>
        <p class="fn-meta">${esc([r.subject_text, r.level, r.language_code].filter(Boolean).join(" · "))}</p>
        <p>${esc(r.description || "")}</p>
        ${r.preview_text ? `<details><summary>${esc(tt("Preview", "جھلک"))}</summary><p>${esc(r.preview_text)}</p></details>` : ""}
        <p><span class="price">${Number(r.price_usd) === 0 ? esc(tt("Free", "مفت")) : "USD " + esc(r.price_usd)}</span>
        <span class="fn-meta"> · ${esc(tt("Seller", "فروخت کنندہ"))}: ${esc(r.seller_name || "")}</span></p>
        ${r.licence ? `<p class="fn-meta">${esc(tt("Licence", "لائسنس"))}: ${esc(r.licence)}</p>` : ""}
        <div class="fn-actions">${state().user
          ? `<button class="btn btn-primary btn-sm" type="button" data-claim="${esc(r.id)}" ${owned.has(String(r.id)) ? "disabled" : ""}>
               ${esc(owned.has(String(r.id)) ? tt("In your library", "آپ کی لائبریری میں") : Number(r.price_usd) === 0 ? tt("Download", "ڈاؤن لوڈ") : tt("Claim (record only)", "حاصل کریں (صرف ریکارڈ)"))}</button>`
          : `<a class="btn btn-primary btn-sm" href="#/login">${esc(tt("Log in", "لاگ اِن"))}</a>`}</div>
        <p class="fn-meta" data-claim-msg="${esc(r.id)}" role="status"></p></div>`).join("")}</div>`
      : `<div class="empty"><h3>${esc(tt("No resources yet", "ابھی کوئی وسائل نہیں"))}</h3>
         <p>${esc(tt("Nothing is invented to fill this store. When a tutor or institute resource is approved, it will appear here.",
           "اس اسٹور کو بھرنے کے لیے کچھ فرض نہیں کیا جاتا۔ جب استاد یا ادارے کا وسیلہ منظور ہوگا تو یہاں آئے گا۔"))}</p></div>`}`;
      el.querySelectorAll("[data-claim]").forEach((b) => b.addEventListener("click", async () => {
        b.disabled = true;
        const msg = el.querySelector(`[data-claim-msg="${CSS.escape(b.dataset.claim)}"]`);
        try {
          const out = await api().claimResource(b.dataset.claim);
          if (out?.downloadable && out.file_path) {
            const client = window.TuvioAPI?.browserClient?.();
            const { data } = await client.storage.from("tuvio-resources")
              .createSignedUrl(out.file_path, 300);
            if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener");
            if (msg) msg.textContent = tt("Download opened in a new tab (link valid 5 minutes).", "ڈاؤن لوڈ نئے ٹیب میں کھل گیا (لنک 5 منٹ کارآمد)۔");
          } else if (msg) msg.textContent = out?.note || "";
          b.textContent = tt("In your library", "آپ کی لائبریری میں");
        } catch (err) { if (msg) msg.innerHTML = errHtml(err); b.disabled = false; }
      }));
    } catch (e) { el.innerHTML = errHtml(e); }
    translateExtra();
  }

  async function mountMyResources(el) {
    const st = state();
    if (!st.user) { el.innerHTML = `<p class="note">${esc(tt("Log in first", "پہلے لاگ اِن کریں"))}</p>`; return; }
    if (!["tutor", "institute", "admin", "super_admin"].includes(st.profile?.role)) {
      el.innerHTML = `<p class="note">${esc(tt("Only tutors and institutes can sell resources.", "صرف اساتذہ اور ادارے وسائل فروخت کر سکتے ہیں۔"))}</p>`; return;
    }
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const rows = await api().myResources(st.user.id);
      el.innerHTML = `<div class="form-card"><h3>${esc(tt("Submit a resource", "وسیلہ جمع کرائیں"))}</h3>
      <p class="sub">${esc(tt("Admin approves every resource before it appears in the store. Editing an approved resource sends it back for review. Paid checkout is OFF — a price today only records buyer interest.",
        "ایڈمن ہر وسیلے کی منظوری دیتا ہے تب وہ اسٹور میں آتا ہے۔ منظور شدہ وسیلہ بدلنے سے وہ دوبارہ جائزے میں جاتا ہے۔ بامعاوضہ خرید بند ہے — آج قیمت صرف خریدار کی دلچسپی درج کرتی ہے۔"))}</p>
      <form id="p2-res"><div class="form-grid">
        <div class="field"><label for="p2-rtitle">${esc(tt("Title", "عنوان"))} *</label>
          <input id="p2-rtitle" name="title" required maxlength="160"></div>
        <div class="field"><label for="p2-rsubject">${esc(tt("Subject", "مضمون"))}</label>
          <input id="p2-rsubject" name="subjectText" maxlength="120"></div>
        <div class="field"><label for="p2-rlevel">${esc(tt("Level", "درجہ"))}</label>
          <input id="p2-rlevel" name="level" maxlength="60"></div>
        <div class="field"><label for="p2-rprice">${esc(tt("Price USD (0 = free)", "قیمت USD (0 = مفت)"))}</label>
          <input id="p2-rprice" name="priceUsd" type="number" min="0" step="any" value="0"></div>
        <div class="field"><label for="p2-rfile">${esc(tt("File (PDF/image/zip, private)", "فائل (PDF/تصویر/zip، نجی)"))}</label>
          <input id="p2-rfile" name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp,application/zip,text/plain"></div>
        <div class="field full"><label for="p2-rdesc">${esc(tt("Description", "تفصیل"))}</label>
          <textarea id="p2-rdesc" name="description" maxlength="4000"></textarea></div>
        <div class="field full"><label for="p2-rpreview">${esc(tt("Preview text", "جھلک کا متن"))}</label>
          <textarea id="p2-rpreview" name="previewText" maxlength="4000"></textarea></div>
        <div class="field full"><label for="p2-rlicence">${esc(tt("Licence", "لائسنس"))}</label>
          <input id="p2-rlicence" name="licence" maxlength="1000"
            placeholder="${esc(tt("e.g. For your own students only; do not redistribute.", "مثلاً صرف اپنے طلبہ کے لیے؛ آگے نہ بانٹیں۔"))}"></div>
      </div><div class="form-actions">
        <button class="btn btn-ghost" type="submit" value="draft">${esc(tt("Save draft", "مسودہ محفوظ کریں"))}</button>
        <button class="btn btn-primary" type="submit" value="submit">${esc(tt("Submit for approval", "منظوری کے لیے جمع کرائیں"))}</button>
      </div><p class="fn-meta" id="p2-res-msg" role="status"></p></form></div>
      <h3 style="margin-top:28px">${esc(tt("My resources", "میرے وسائل"))}</h3>
      ${rows.length ? rows.map((r) => `<div class="list-card"><h4>${esc(r.title)}
        <span class="status-pill">${esc(r.status)}</span></h4>
        <p class="fn-meta">USD ${esc(r.price_usd)} · ${esc(when(r.created_at))}
        ${r.review_reason ? " · " + esc(r.review_reason) : ""}</p></div>`).join("")
      : `<p class="fn-meta">${esc(tt("No resources yet", "ابھی کوئی وسائل نہیں"))}</p>`}`;
      el.querySelector("#p2-res").addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = new FormData(e.target);
        const msg = el.querySelector("#p2-res-msg");
        try {
          let filePath = null;
          const file = f.get("file");
          if (file?.size) filePath = await api().uploadFile("tuvio-resources", st.user.id, file);
          await api().saveResource(st.user.id, { title: f.get("title"),
            subjectText: f.get("subjectText"), level: f.get("level"),
            priceUsd: f.get("priceUsd"), description: f.get("description"),
            previewText: f.get("previewText"), licence: f.get("licence"),
            filePath, submit: e.submitter?.value === "submit" });
          msg.textContent = tt("Resource saved.", "وسیلہ محفوظ ہو گیا۔");
          setTimeout(() => render(false), 600);
        } catch (err) { msg.innerHTML = errHtml(err); }
      });
    } catch (e) { el.innerHTML = errHtml(e); }
    translateExtra();
  }

  async function mountAdminResources(el) {
    const st = state();
    if (!["admin", "super_admin"].includes(st.profile?.role)) {
      el.innerHTML = `<p class="note">${esc(tt("This page is for another role", "یہ صفحہ دوسرے کردار کے لیے ہے"))}</p>`; return;
    }
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const rows = await api().adminResources();
      el.innerHTML = rows.length ? rows.map((r) => `<div class="list-card">
        <h4>${esc(r.title)} <span class="status-pill">${esc(r.status)}</span></h4>
        <p>${esc(r.description || "")}</p>
        <p class="fn-meta">USD ${esc(r.price_usd)} · ${esc([r.subject_text, r.level].filter(Boolean).join(" · "))} · ${esc(when(r.created_at))}</p>
        <form data-res-review="${esc(r.id)}"><div class="form-grid">
          <div class="field"><label>${esc(tt("Decision", "فیصلہ"))}
            <select name="decision"><option value="approved">${esc(tt("Approve", "منظور کریں"))}</option>
            <option value="rejected">${esc(tt("Reject", "مسترد کریں"))}</option>
            <option value="suspended">${esc(tt("Suspend", "معطل کریں"))}</option></select></label></div>
          <div class="field"><label>${esc(tt("Reason / note", "وجہ / نوٹ"))}
            <input name="reason" maxlength="500"></label></div>
        </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${esc(tt("Save decision", "فیصلہ محفوظ کریں"))}</button></div></form>
      </div>`).join("")
      : `<div class="empty"><h3>${esc(tt("No resources waiting for review", "جائزے کے منتظر کوئی وسائل نہیں"))}</h3></div>`;
      el.querySelectorAll("[data-res-review]").forEach((form) =>
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const f = new FormData(form);
          try { await api().adminReviewResource(form.dataset.resReview, f.get("decision"), f.get("reason")); render(false); }
          catch (err) { form.insertAdjacentHTML("beforeend", errHtml(err)); }
        }));
    } catch (e) { el.innerHTML = errHtml(e); }
    translateExtra();
  }

  /* ---------- routes ---------- */
  const P2 = {
    "job-detail": [tt("Job detail", "کام کی تفصیل"), mountJobDetail],
    "resources": [tt("Resource store", "وسائل اسٹور"), mountResources],
    "resources/mine": [tt("My resources", "میرے وسائل"), mountMyResources],
    "institute/jobs": [tt("Employer jobs", "آجر کے کام"), mountEmployerJobs],
    "admin/resources": [tt("Resource approvals", "وسائل منظوریاں"), mountAdminResources]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P2).forEach(([name, [title]]) => {
      PAGES[name] = () => pageHead(title, title, "") +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p2Wrapped) {
    window.TuvioFunctional.__p2Wrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P2[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P2[page][1](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }

  function navAdditions() {
    const role = state().profile?.role;
    const nav = document.querySelector(".side nav");
    if (nav && role) {
      const add = (href, label) => {
        if (nav.querySelector(`a[href="#/${href}"]`)) return;
        const a = document.createElement("a");
        a.href = "#/" + href; a.textContent = label; nav.appendChild(a);
      };
      if (role === "institute") add("institute/jobs", tt("Employer jobs", "آجر کے کام"));
      if (["tutor", "institute"].includes(role)) add("resources/mine", tt("My resources", "میرے وسائل"));
      if (["admin", "super_admin"].includes(role)) add("admin/resources", tt("Resource approvals", "وسائل منظوریاں"));
    }
  }
  function tick() { orgTypeField(); a11yFixes(); navAdditions(); translateExtra(); }
  new MutationObserver(() => { clearTimeout(window.__p2T); window.__p2T = setTimeout(tick, 80); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 200); setTimeout(tick, 1000);
  if (typeof render === "function" &&
      ["job-detail", "resources", "resources/mine", "institute/jobs", "admin/resources"]
        .includes(typeof route === "function" ? route().page : "")) render(false);
  window.LerestaPhase2 = { dictCounts: Object.fromEntries(
    Object.entries(EXTRA).map(([k, v]) => [k, Object.keys(v).length])), translateExtra };
})();
