"use strict";
/* Phase43E (2026-12-18) single-language rule — dictionary + guard layer.
   Load AFTER phase37b (last i18n layer), defer, before </body>.
   Owner order: Create Account/Sign Up/Login and the whole site show ONLY
   the selected language at a time (default English), never English+Urdu
   together; switching converts the entire form/site.

   What this file does:
   (1) Storage guard: leresta-ui-lang is the one selected language.
       tuvio-lang is forced to the same value, so no stale Urdu base can
       leak into ar/zh/ms (patched app.js also derives from ui-lang).
   (2) html lang/dir set from the selected language (RTL for ur/ar).
   (3) Exact-match rows [EN, UR, AR, ZH, MS] for: every t()/tt() string
       the existing corpus (phase2-7 + 34b + 35b + 36b patterns + 37b)
       did not cover in ar/zh/ms (59 strings measured 2026-12-18 over
       4,039 unique EN literals), the new Phase43E card/settings strings,
       and hardcoded-English gating notes. Same mechanism as 34b/35b/37b:
       whole text nodes + placeholder/aria-label/title attributes,
       MutationObserver ticks. Unknown text is left unchanged.
   Payments-OFF / record-only / opening-soon qualifiers are preserved in
   every translation. HAMNA untouched/unlinked, Quran is only a subject
   category, noindex/robots/canonical never touched, no hreflang.
   Translations are NOT native-speaker reviewed. */
(function () {
  const LANGS = ["en", "ur", "ar", "zh", "ms"];
  const uiLang = () => {
    let l = "en";
    try { l = localStorage.getItem("leresta-ui-lang") ||
      localStorage.getItem("tuvio-lang") || "en"; } catch (e) { /* private mode */ }
    return LANGS.includes(l) ? l : "en";
  };
  const lang = uiLang();
  /* (1)+(2) guard, runs at load before first paint of translated chrome */
  try {
    if (localStorage.getItem("tuvio-lang") !== lang)
      localStorage.setItem("tuvio-lang", lang);
    if (!localStorage.getItem("leresta-ui-lang"))
      localStorage.setItem("leresta-ui-lang", lang);
  } catch (e) { /* private mode: render still follows uiLang() */ }
  if (typeof document !== "undefined") {
    document.documentElement.lang = lang;
    document.documentElement.dir = (lang === "ur" || lang === "ar") ? "rtl" : "ltr";
  }
  if (lang === "en") {
    if (typeof window !== "undefined")
      window.LerestaPhase43e = { lang, rows: 0, translateText: (s) => s };
    return; /* English is the base render: nothing to translate */
  }

  /* ---- exact rows [EN, UR, AR, ZH, MS] ---- */
  const ROWS43E = [
[/* Phase 44 placeholder row — add to ROWS43E in phase43e.js
   (exact-match [EN, UR, AR, ZH, MS]; placeholder attributes are
   translated by the same mechanism as existing rows).
   UR must equal the tt() Urdu in patched phase34a.js/app.js so
   the Urdu render is a no-op replacement. Not native-reviewed. */
["Subject, name or ID…", "مضمون، نام یا ID…", "مادة، اسم أو رقم…",
 "科目、姓名或编号…", "Subjek, nama atau ID…"],],
  ["Super Admin only: you can change any user's role, including making another admin, super admin or the separate CEO account. You cannot change your own role here, so you cannot lock yourself out.","صرف سپر ایڈمن: آپ کسی بھی صارف کا کردار بدل سکتے ہیں، دوسرا ایڈمن، سپر ایڈمن یا الگ CEO اکاؤنٹ بھی بنا سکتے ہیں۔ اپنا کردار یہاں نہیں بدل سکتے، تاکہ خود باہر نہ ہو جائیں۔","المشرف العام فقط: يمكنك تغيير دور أي مستخدم، بما فيه جعل آخر مشرفًا أو مشرفًا عامًا أو حساب CEO المنفصل. لا يمكنك تغيير دورك هنا، لذا لن تحبس نفسك خارجًا.","仅超级管理员：您可以更改任何用户的角色，包括让他人成为管理员、超级管理员或独立的 CEO 账户。您不能在此更改自己的角色，因此不会把自己锁在外面。","Super Admin sahaja: anda boleh menukar peranan mana-mana pengguna, termasuk menjadikan orang lain admin, super admin atau akaun CEO berasingan. Anda tidak boleh menukar peranan sendiri di sini, jadi anda tidak boleh mengunci diri keluar."],
  /* new Phase43E strings (role cards, settings, homepage) */
  ["Student","طالب علم","طالب","学生","Pelajar"],
  ["Teacher","استاد","معلم","教师","Guru"],
  ["Parent","والدین","ولي أمر","家长","Ibu bapa"],
  ["Academy","اکیڈمی","أكاديمية","学院","Akademi"],
  ["Company","کمپنی","شركة","公司","Syarikat"],
  ["Find a tutor and book lessons.","استاد تلاش کریں اور اسباق بُک کریں۔","ابحث عن معلم واحجز الدروس.","寻找教师并预订课程。","Cari tutor dan tempah pelajaran."],
  ["Teach students and receive requests.","طلبہ کو پڑھائیں اور درخواستیں حاصل کریں۔","علّم الطلاب واستقبل الطلبات.","教授学生并接收请求。","Ajar pelajar dan terima permintaan."],
  ["Manage your child's lessons.","اپنے بچے کے اسباق سنبھالیں۔","أدر دروس طفلك.","管理您孩子的课程。","Urus pelajaran anak anda."],
  ["List your academy and its teachers.","اپنی اکیڈمی اور اس کے اساتذہ درج کریں۔","أدرج أكاديميتك ومعلميها.","列出您的学院及其教师。","Senaraikan akademi anda dan gurunya."],
  ["Find tutors for your company or team.","اپنی کمپنی یا ٹیم کے لیے استاد تلاش کریں۔","ابحث عن معلمين لشركتك أو فريقك.","为您的公司或团队寻找教师。","Cari tutor untuk syarikat atau pasukan anda."],
  ["First tell us who you are: student, teacher, parent, academy or company. A child's learning is managed by a parent — never enter a child's private contact details. No identity document or card is asked for here.","پہلے بتائیں آپ کون ہیں: طالب علم، استاد، والدین، اکیڈمی یا کمپنی۔ بچے کی تعلیم والدین کے زیرِ انتظام ہوتی ہے — بچے کی نجی رابطہ تفصیلات کبھی نہ لکھیں۔ یہاں کوئی شناختی دستاویز یا کارڈ نہیں مانگا جاتا۔","أخبرنا أولًا من أنت: طالب أو معلم أو ولي أمر أو أكاديمية أو شركة. تعليم الطفل يديره ولي الأمر — لا تُدخل أبدًا بيانات الاتصال الخاصة بالطفل. لا يُطلب هنا أي مستند هوية أو بطاقة.","先告诉我们您是谁：学生、教师、家长、学院或公司。孩子的学习由家长管理——切勿填写孩子的私人联系方式。此处不索取任何身份证件或银行卡。","Beritahu kami dahulu siapa anda: pelajar, guru, ibu bapa, akademi atau syarikat. Pembelajaran anak diuruskan oleh ibu bapa — jangan sekali-kali masukkan butiran hubungan peribadi anak. Tiada dokumen pengenalan atau kad diminta di sini."],
  ["The whole site shows in the language you choose.","پوری ویب سائٹ آپ کی منتخب زبان میں نظر آئے گی۔","يظهر الموقع بالكامل باللغة التي تختارها.","整个网站将以您选择的语言显示。","Seluruh laman web dipaparkan dalam bahasa pilihan anda."],
  ["English, Urdu, Arabic, Chinese and Malay","انگریزی، اردو، عربی، چینی اور مالائی","الإنجليزية والأوردية والعربية والصينية والملايوية","英语、乌尔都语、阿拉伯语、中文和马来语","Bahasa Inggeris, Urdu, Arab, Cina dan Melayu"],
  ["Language","زبان","اللغة","语言","Bahasa"],
  ["Email","ای میل","البريد الإلكتروني","邮箱","E-mel"],
  ["Urdu","اردو","الأوردية","乌尔都语","Urdu"],
  ["Chinese","چینی","الصينية","中文","Bahasa Cina"],
  ["Scheduled","طے شدہ","مجدول","已安排","Dijadualkan"],
  ["Premium (paid plan)","Premium (ادا شدہ plan)","بريميوم (خطة مدفوعة)","高级版（付费计划）","Premium (pelan berbayar)"],
  ["Opening soon","جلد آ رہا ہے","يُفتح قريبًا","即将开放","Akan dibuka tidak lama lagi"],
  /* hardcoded-English gating notes (phase1 applyGating) */
  ["Home tuition is not open yet","گھر پر ٹیوشن ابھی کھلی نہیں","التعليم المنزلي غير مفتوح بعد","家教尚未开放","Tuisyen di rumah belum dibuka lagi"],
  ["not open yet","ابھی نہیں","غير متاح بعد","尚未开放","belum dibuka"],
  /* corpus gaps measured 2026-12-18 (59 unique EN t()/tt() literals) */
  ["Policies","پالیسیاں","السياسات","政策","Polisi"],
  ["Close menu","مینو بند کریں","إغلاق القائمة","关闭菜单","Tutup menu"],
  ["Messages","پیغامات","الرسائل","消息","Mesej"],
  ["Bookings","بکنگز","الحجوزات","预订","Tempahan"],
  ["Profile","پروفائل","الملف الشخصي","个人资料","Profil"],
  ["Learn without limits","سیکھنے کی کوئی حد نہیں","تعلّم بلا حدود","学习无界限","Belajar tanpa had"],
  ["Register as:","بطور رجسٹر کریں:","سجّل بصفتك:","注册身份：","Daftar sebagai:"],
  ["Popular subjects:","مقبول مضامین:","المواد الشائعة:","热门科目：","Subjek popular:"],
  ["Browse tutors by subject","مضمون کے مطابق استاد دیکھیں","تصفح المعلمين حسب المادة","按科目浏览教师","Layari tutor mengikut subjek"],
  ["Settings","ترتیبات","الإعدادات","设置","Tetapan"],
  ["No messages","کوئی پیغام نہیں","لا رسائل","暂无消息","Tiada mesej"],
  ["Points & subscription","پوائنٹس اور سبسکرپشن","النقاط والاشتراك","积分与订阅","Mata & langganan"],
  ["Selected","منتخب","محدد","已选择","Dipilih"],
  ["No bookings","کوئی بکنگ نہیں","لا حجوزات","暂无预订","Tiada tempahan"],
  [" CEO view is aggregate-only: KPIs below, no row lists or export."," CEO منظر صرف مجموعی ہے: نیچے KPIs، کوئی فہرست یا export نہیں۔"," عرض الرئيس التنفيذي إجمالي فقط: مؤشرات الأداء أدناه، بلا قوائم أو تصدير."," 首席执行官视图仅显示汇总：以下为关键指标，无明细列表或导出。"," Paparan CEO adalah agregat sahaja: KPI di bawah, tiada senarai baris atau eksport."],
  ["CEO analytics need an admin, CEO or admin_kpi permission. The server refused this account: ","CEO analytics کے لیے ایڈمن، CEO یا admin_kpi اجازت چاہیے۔ سرور نے رد کیا: ","تحليلات الرئيس التنفيذي تحتاج إذن مشرف أو رئيس تنفيذي أو admin_kpi. رفض الخادم هذا الحساب: ","首席执行官分析需要管理员、首席执行官或 admin_kpi 权限。服务器拒绝了此账户：","Analitik CEO memerlukan kebenaran admin, CEO atau admin_kpi. Pelayan menolak akaun ini: "],
  ["Applicants to your organisation's jobs. Your role: ","آپ کی تنظیم کی ملازمتوں کے درخواست گزار۔ آپ کا کردار: ","المتقدمون لوظائف مؤسستك. دورك: ","申请贵机构职位的人。您的角色：","Pemohon kerja organisasi anda. Peranan anda: "],
  ["Request sent. Status: ","درخواست بھیج دی گئی۔ حالت: ","أُرسل الطلب. الحالة: ","请求已发送。状态：","Permintaan dihantar. Status: "],
  ["Done — enrollment is now ","ہو گیا — داخلہ اب ","تم — التسجيل الآن ","完成——报名现在为 ","Selesai — pendaftaran kini "],
  ["Class saved: ","کلاس محفوظ ہو گئی: ","حُفظ الدرس: ","课程已保存：","Kelas disimpan: "],
  ["Tutor user ID: ","استاد کی ID: ","معرّف مستخدم المعلم: ","教师用户 ID：","ID pengguna tutor: "],
  ["Open exceptions: ","کھلی خامیاں: ","الاستثناءات المفتوحة: ","未处理异常：","Pengecualian terbuka: "],
  ["Choose a cover image first.","پہلے کور تصویر منتخب کریں۔","اختر صورة غلاف أولًا.","请先选择封面图片。","Pilih imej kulit dahulu."],
  ["Cover image must be JPEG, PNG or WebP.","کور تصویر JPEG، PNG یا WebP ہونی چاہیے۔","يجب أن تكون صورة الغلاف JPEG أو PNG أو WebP.","封面图片必须是 JPEG、PNG 或 WebP。","Imej kulit mesti JPEG, PNG atau WebP."],
  ["Cover image must be at most 5 MB.","کور تصویر زیادہ سے زیادہ 5 MB ہو۔","يجب ألا تتجاوز صورة الغلاف 5 MB.","封面图片不得超过 5 MB。","Imej kulit mestilah paling banyak 5 MB."],
  ["Cover width must be between 320 and 8000 pixels.","کور کی چوڑائی 320 سے 8000 پکسل کے درمیان ہو۔","يجب أن يكون عرض الغلاف بين 320 و8000 بكسل.","封面宽度必须在 320 到 8000 像素之间。","Lebar kulit mestilah antara 320 dan 8000 piksel."],
  ["Cover height must be between 180 and 8000 pixels.","کور کی اونچائی 180 سے 8000 پکسل کے درمیان ہو۔","يجب أن يكون ارتفاع الغلاف بين 180 و8000 بكسل.","封面高度必须在 180 到 8000 像素之间。","Ketinggian kulit mestilah antara 180 dan 8000 piksel."],
  ["Cover shape must be between 1:5 and 5:1 (a wide image works best).","کور کی شکل 1:5 سے 5:1 کے درمیان ہو (چوڑی تصویر بہتر ہے)۔","يجب أن تكون نسبة الغلاف بين 1:5 و5:1 (الصورة العريضة أفضل).","封面比例必须在 1:5 到 5:1 之间（宽图效果最佳）。","Nisbah kulit mestilah antara 1:5 dan 5:1 (imej lebar paling baik)."],
  ["Or upload a cover image (JPEG/PNG/WebP, max 5 MB, at least 320×180)","یا کور تصویر اپ لوڈ کریں (JPEG/PNG/WebP، زیادہ سے زیادہ 5 MB، کم از کم 320×180)","أو ارفع صورة غلاف (JPEG/PNG/WebP، بحد أقصى 5 MB، على الأقل 320×180)","或上传封面图片（JPEG/PNG/WebP，最大 5 MB，至少 320×180）","Atau muat naik imej kulit (JPEG/PNG/WebP, maks 5 MB, sekurang-kurangnya 320×180)"],
  ["Uploaded covers are stored privately and shown publicly only while the course is approved. Changing the cover of an approved course sends it back to admin review. Files are not virus-scanned yet. Payments are OFF — uploading takes no money.","اپ لوڈ شدہ کور نجی طور پر محفوظ رہتا ہے اور صرف منظور شدہ کورس کے ساتھ عوامی دکھتا ہے۔ منظور شدہ کورس کا کور بدلنے سے وہ دوبارہ جائزے میں جاتا ہے۔ فائلوں کی وائرس جانچ ابھی نہیں ہوتی۔ ادائیگی بند ہے — اپ لوڈ پر کوئی رقم نہیں لی جاتی۔","تُحفظ الأغلفة المرفوعة بشكل خاص ولا تظهر علنًا إلا أثناء اعتماد الدورة. تغيير غلاف دورة معتمدة يعيدها إلى مراجعة المشرف. الملفات لا تُفحص من الفيروسات بعد. المدفوعات متوقفة — الرفع لا يأخذ أي مال.","上传的封面私密存储，仅在课程获批期间公开显示。更改已批准课程的封面会将其送回管理员审核。文件尚未进行病毒扫描。付款已关闭——上传不收取任何费用。","Kulit yang dimuat naik disimpan secara peribadi dan ditunjukkan secara umum hanya semasa kursus diluluskan. Menukar kulit kursus yang diluluskan menghantarnya semula untuk semakan admin. Fail belum diimbas virus. Bayaran DIMATIKAN — muat naik tidak mengambil wang."],
  ["Upload cover","کور اپ لوڈ کریں","رفع الغلاف","上传封面","Muat naik kulit"],
  ["Remove uploaded cover","اپ لوڈ شدہ کور ہٹائیں","إزالة الغلاف المرفوع","移除已上传封面","Buang kulit yang dimuat naik"],
  ["Cover saved.","کور محفوظ ہو گیا۔","حُفظ الغلاف.","封面已保存。","Kulit disimpan."],
  ["That image could not be read.","یہ تصویر پڑھی نہیں جا سکی۔","تعذّرت قراءة تلك الصورة.","无法读取该图片。","Imej itu tidak dapat dibaca."],
  ["Uploading…","اپ لوڈ ہو رہا ہے…","جارٍ الرفع…","上传中…","Memuat naik…"],
  ["Quick matches","فوری نتائج","نتائج سريعة","快速匹配","Padanan pantas"],
  ["synonym","مترادف","مرادف","同义词","sinonim"],
  ["The exact server quote differs from the estimate and is the price that applies.","اصل سرور quote تخمینے سے مختلف ہے اور وہی قیمت لاگو ہوگی۔","عرض الخادم الدقيق يختلف عن التقدير وهو السعر المطبق.","服务器确切报价与估算不同，以确切报价为准。","Sebut harga tepat pelayan berbeza daripada anggaran dan itulah harga yang terpakai."],
  ["free leads left","مفت leads باقی","عملاء محتملون مجانيون متبقون","剩余免费线索","baki lead percuma"],
  ["after this lead","اس lead کے بعد","بعد هذا العميل المحتمل","此线索之后","selepas lead ini"],
  ["Estimated lead cost","تخمینی lead قیمت","تكلفة العميل المحتمل التقديرية","线索预估费用","Anggaran kos lead"],
  ["Estimate only — the exact price is quoted and locked by the server before you apply, and can be lower (for example a low-response requirement can become free). You are never charged a different price without seeing it first.","یہ صرف تخمینہ ہے — اصل قیمت درخواست سے پہلے سرور quote کر کے مقفل کرتا ہے اور کم بھی ہو سکتی ہے۔ دیکھے بغیر مختلف قیمت کبھی نہیں کٹے گی۔","تقدير فقط — السعر الدقيق يعرضه الخادم ويثبّته قبل التقديم، ويمكن أن يكون أقل (مثلًا طلب قليل الاستجابة قد يصبح مجانيًا). لن تُحاسب أبدًا بسعر مختلف دون رؤيته أولًا.","仅为估算——确切价格由服务器在您申请前报价并锁定，且可能更低（例如响应少的请求可变为免费）。未经您先查看，绝不会收取不同价格。","Anggaran sahaja — harga tepat disebut dan dikunci oleh pelayan sebelum anda memohon, dan boleh lebih rendah (contohnya keperluan respons rendah boleh menjadi percuma). Anda tidak akan dicaj harga berbeza tanpa melihatnya dahulu."],
  ["Purchased credits, free/promo credits and earnings are separate balances; promo credits are spent first and cannot be cashed out. Buying credits opens when payments open — no price is charged and no card is asked.","خریدے گئے کریڈٹ، مفت/پرومو کریڈٹ اور کمائی الگ بیلنس ہیں؛ پرومو کریڈٹ پہلے خرچ ہوتے ہیں اور نقد نہیں ملتے۔ ادائیگی کھلنے پر کریڈٹ خریدنا کھلے گا — کوئی قیمت نہیں لی جاتی اور کارڈ نہیں مانگا جاتا۔","الأرصدة المشتراة والمجانية/الترويجية والأرباح أرصدة منفصلة؛ تُنفق الترويجية أولًا ولا يمكن صرفها نقدًا. شراء الأرصدة يفتح عند فتح المدفوعات — لا يُحاسب أي سعر ولا تُطلب بطاقة.","购买的积分、免费/促销积分和收入是分开的余额；促销积分先使用且不能提现。购买积分将在付款开放时开放——不收取任何费用，也不索取银行卡。","Kredit yang dibeli, kredit percuma/promo dan pendapatan adalah baki berasingan; kredit promo dibelanjakan dahulu dan tidak boleh ditunaikan. Pembelian kredit dibuka apabila bayaran dibuka — tiada harga dicaj dan tiada kad diminta."],
  ["Balance parts do not add up to the total shown by the server; the server total is the one that applies.","بیلنس کے حصے سرور کے کل سے نہیں ملتے؛ سرور کا کل ہی لاگو ہوگا۔","أجزاء الرصيد لا تجمع إلى الإجمالي الذي يعرضه الخادم؛ إجمالي الخادم هو المطبق.","余额各部分与服务器显示的总额不符；以服务器总额为准。","Bahagian baki tidak menjumlah kepada jumlah yang ditunjukkan pelayan; jumlah pelayan yang terpakai."],
  ["Menu","مینو","القائمة","菜单","Menu"],
  ["Blog","بلاگ","المدونة","博客","Blog"],
  ["Tutor","استاد","المعلم","教师","Tutor"],
  ["Status:","حالت:","الحالة:","状态：","Status:"],
  ["Tutor Premium","استاد Premium","بريميوم المعلم","教师高级版","Tutor Premium"],
  ["Status","حالت","الحالة","状态","Status"],
  ["CEO","CEO","الرئيس التنفيذي","首席执行官","CEO"],
  ["tutor","استاد","معلم","教师","tutor"],
  ["Trend","رجحان","الاتجاه","趋势","Trend"],
  ["Format","فارمیٹ","التنسيق","格式","Format"],
  ["Platform","پلیٹ فارم","المنصة","平台","Platform"],
  ["platform","پلیٹ فارم","المنصة","平台","platform"],
  ["Memo","نوٹ","مذكرة","备忘","Memo"],
  ["Checksum","Checksum","المجموع الاختباري","校验和","Checksum"],
  ["min","منٹ","دقيقة","分钟","min"]
  ];
  const IDX = { ur: 1, ar: 2, zh: 3, ms: 4 }[lang];
  const DICT = new Map();
  for (const row of ROWS43E) if (row[0] && row[IDX]) DICT.set(row[0], row[IDX]);
  const translateText = (s) => DICT.get(String(s)) || null;

  let translating = false;
  function translate43e() {
    if (translating || typeof document === "undefined" || !document.body) return;
    translating = true;
    try {
      document.documentElement.lang = lang;
      document.documentElement.dir = (lang === "ur" || lang === "ar") ? "rtl" : "ltr";
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) { if(node.parentElement&&node.parentElement.closest&&node.parentElement.closest('.wordmark,.notranslate,[translate="no"]'))continue;
        const raw = node.nodeValue;
        if (!raw || !raw.trim()) continue;
        const lead = (raw.match(/^\s*/) || [""])[0];
        const trail = (raw.match(/\s*$/) || [""])[0];
        const out = translateText(raw.trim());
        if (out && out !== raw.trim()) node.nodeValue = lead + out + trail;
      }
      document.querySelectorAll("[placeholder],[aria-label],[title]").forEach((el) => {
        for (const attr of ["placeholder", "aria-label", "title"]) {
          const v = el.getAttribute(attr);
          const out = v && translateText(v.trim());
          if (out && out !== v.trim()) el.setAttribute(attr, out);
        }
      });
    } finally { translating = false; }
  }
  if (typeof window !== "undefined")
    window.LerestaPhase43e = { lang, rows: ROWS43E.length, translateText, translate: translate43e };
  if (typeof document !== "undefined" && typeof window !== "undefined") {
    let timer = null;
    const tick = () => { clearTimeout(timer); timer = setTimeout(translate43e, 60); };
    window.addEventListener("hashchange", tick);
    window.addEventListener("popstate", tick);
    document.addEventListener("DOMContentLoaded", tick);
    const observe = () => {
      if (document.body) new MutationObserver(tick)
        .observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    if (document.body) observe();
    else document.addEventListener("DOMContentLoaded", observe);
    setTimeout(translate43e, 100);
    setTimeout(translate43e, 800);
    setTimeout(translate43e, 2000);
  }
})();
