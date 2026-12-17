"use strict";
/* Phase 36B (2026-12-18): interpolated template-literal translation layer.
   Load AFTER phase35b. Exact-match dictionaries (34b/35b) cannot hit a
   rendered sentence with inserted values ("5 credits", "Tutors in Lahore",
   "Free: this is more than 12 hours..."). This layer matches whole text
   nodes / attributes / document.title / meta description against anchored
   sentence patterns and re-renders them in UR/AR/ZH/MS, keeping inserted
   values verbatim (bidi-isolated with FSI/PDI in RTL). No innerHTML is
   ever built from captured text, so HTML/escaping cannot break; unknown
   text falls back to English unchanged. Also translates the static
   ROUTE_META / seo-shell title+description strings dynamically per UI
   language. No hreflang is added (one URL, localStorage language switch;
   same-URL alternates would be untruthful), robots/noindex untouched,
   payments OFF wording preserved, HAMNA stays separate/unlinked,
   Quran is only a subject category. Translations not native-reviewed. */
(function () {
  const LANGS = ["en", "ur", "ar", "zh", "ms"];
  const uiLang = () => {
    let l = "en";
    try { l = localStorage.getItem("leresta-ui-lang") || localStorage.getItem("tuvio-lang") || "en"; } catch (e) { /* private mode */ }
    return LANGS.includes(l) ? l : "en";
  };
  const RTL = { ur: true, ar: true };
  /* Bidi-isolate an inserted value in RTL so names/numbers/dates cannot
     reorder the surrounding sentence. Existing isolates are stripped. */
  const iso = (v, lang) => {
    const s = String(v).replace(/[\u2066-\u2069]/g, "");
    return RTL[lang] ? "\u2068" + s + "\u2069" : s;
  };

  /* ---- static title / meta-description / static-paragraph rows ----
     [EN, UR, AR, ZH, MS]. Sources: app.js ROUTE_META, index.html and
     seo/*.html shells, phase1.js payments-page static paragraphs. */
  const META36 = [
  ["Leresta — Learn without limits | Find tutors and institutes worldwide","Leresta — بغیر حد کے سیکھیں | دنیا بھر کے استاد اور ادارے تلاش کریں","Leresta — تعلّم بلا حدود | اعثر على معلمين ومعاهد حول العالم","Leresta — 学习无极限 | 查找全球导师与机构","Leresta — Belajar tanpa had | Cari tutor dan institut di seluruh dunia"],
  ["Leresta — Learn without limits","Leresta — بغیر حد کے سیکھیں","Leresta — تعلّم بلا حدود","Leresta — 学习无极限","Leresta — Belajar tanpa had"],
  ["Find tutors — Leresta","استاد تلاش کریں — Leresta","ابحث عن معلمين — Leresta","查找导师 — Leresta","Cari tutor — Leresta"],
  ["Institutes — Leresta","ادارے — Leresta","المعاهد — Leresta","机构 — Leresta","Institut — Leresta"],
  ["Open requirements — Leresta","کھلی ضروریات — Leresta","المتطلبات المفتوحة — Leresta","开放需求 — Leresta","Keperluan terbuka — Leresta"],
  ["Post a requirement — Leresta","ضرورت شائع کریں — Leresta","انشر متطلبًا — Leresta","发布需求 — Leresta","Siarkan keperluan — Leresta"],
  ["Become a tutor — Leresta","استاد بنیں — Leresta","كن معلمًا — Leresta","成为导师 — Leresta","Jadi tutor — Leresta"],
  ["How it works — Leresta","یہ کیسے کام کرتا ہے — Leresta","كيف يعمل — Leresta","运作方式 — Leresta","Cara ia berfungsi — Leresta"],
  ["Pricing — Leresta","قیمتیں — Leresta","الأسعار — Leresta","价格 — Leresta","Harga — Leresta"],
  ["Blog — Leresta","بلاگ — Leresta","المدونة — Leresta","博客 — Leresta","Blog — Leresta"],
  ["Page not found — Leresta","صفحہ نہیں ملا — Leresta","الصفحة غير موجودة — Leresta","页面未找到 — Leresta","Halaman tidak dijumpai — Leresta"],
  ["404 — Page not found | Leresta","404 — صفحہ نہیں ملا | Leresta","404 — الصفحة غير موجودة | Leresta","404 — 页面未找到 | Leresta","404 — Halaman tidak dijumpai | Leresta"],
  ["Payments — Leresta","ادائیگیاں — Leresta","المدفوعات — Leresta","付款 — Leresta","Bayaran — Leresta"],
  ["Help centre — Leresta","مدد مرکز — Leresta","مركز المساعدة — Leresta","帮助中心 — Leresta","Pusat bantuan — Leresta"],
  ["Trust & safety — Leresta","اعتماد اور حفاظت — Leresta","الثقة والسلامة — Leresta","信任与安全 — Leresta","Kepercayaan & keselamatan — Leresta"],
  ["Policies — Leresta","پالیسیاں — Leresta","السياسات — Leresta","政策 — Leresta","Dasar — Leresta"],
  ["Log in — Leresta","لاگ اِن — Leresta","تسجيل الدخول — Leresta","登录 — Leresta","Log masuk — Leresta"],
  ["How ranking works — Leresta","درجہ بندی کیسے ہوتی ہے — Leresta","كيف يعمل الترتيب — Leresta","排名方式 — Leresta","Cara kedudukan berfungsi — Leresta"],
  ["Sign up — Leresta","سائن اپ — Leresta","إنشاء حساب — Leresta","注册 — Leresta","Daftar — Leresta"],
  ["Job detail — Leresta","کام کی تفصیل — Leresta","تفاصيل المهمة — Leresta","需求详情 — Leresta","Butiran kerja — Leresta"],
  ["Resource store — Leresta","وسیلہ اسٹور — Leresta","متجر الموارد — Leresta","资源商店 — Leresta","Kedai sumber — Leresta"],
  ["About Leresta","Leresta کے بارے میں","حول Leresta","关于 Leresta","Tentang Leresta"],
  ["Tutors by city — Leresta","شہر کے مطابق استاد — Leresta","المعلمون حسب المدينة — Leresta","按城市查找导师 — Leresta","Tutor mengikut bandar — Leresta"],
  ["Contact — Leresta","رابطہ — Leresta","اتصل بنا — Leresta","联系我们 — Leresta","Hubungi — Leresta"],
  ["Courses — Leresta","کورسز — Leresta","الدورات — Leresta","课程 — Leresta","Kursus — Leresta"],
  ["Tutors by subject — Leresta","مضمون کے مطابق استاد — Leresta","المعلمون حسب المادة — Leresta","按科目查找导师 — Leresta","Tutor mengikut subjek — Leresta"],
  ["Find the right tutor for the way you learn: Quran and Islamic studies, school and college subjects, IT and software, languages and skills — online, in your language and time zone.","اپنے سیکھنے کے انداز کے مطابق صحیح استاد تلاش کریں: قرآن و اسلامی مطالعہ، اسکول و کالج کے مضامین، آئی ٹی و سافٹ ویئر، زبانیں اور مہارتیں — آن لائن، آپ کی زبان اور ٹائم زون میں۔","اعثر على المعلم المناسب لطريقة تعلّمك: القرآن والدراسات الإسلامية، ومواد المدرسة والجامعة، وتقنية المعلومات والبرمجيات، واللغات والمهارات — عبر الإنترنت، بلغتك ومنطقتك الزمنية.","找到适合你学习方式的导师：古兰经与伊斯兰研究、学校与大学科目、IT 与软件、语言与技能——在线授课，使用你的语言和时区。","Cari tutor yang sesuai dengan cara anda belajar: Quran dan pengajian Islam, subjek sekolah dan kolej, IT dan perisian, bahasa dan kemahiran — dalam talian, dalam bahasa dan zon masa anda."],
  ["Search tutors and institutes by subject, language, country and city. Verified profiles, Featured listings, lessons in your time zone.","مضمون، زبان، ملک اور شہر کے مطابق استاد اور ادارے تلاش کریں۔ تصدیق شدہ پروفائل، نمایاں فہرستیں، آپ کے ٹائم زون میں اسباق۔","ابحث عن المعلمين والمعاهد حسب المادة واللغة والدولة والمدينة. ملفات موثقة، وقوائم مميزة، ودروس في منطقتك الزمنية.","按科目、语言、国家和城市搜索导师与机构。已验证的资料、精选列表、按你的时区上课。","Cari tutor dan institut mengikut subjek, bahasa, negara dan bandar. Profil disahkan, penyenaraian Pilihan, pelajaran dalam zon masa anda."],
  ["Search independent tutors by subject, level, lesson language, country, city and budget. Compare approved profiles and book in your time zone.","مضمون، درجہ، سبق کی زبان، ملک، شہر اور بجٹ کے مطابق آزاد استاد تلاش کریں۔ منظور شدہ پروفائل کا موازنہ کریں اور اپنے ٹائم زون میں بک کریں۔","ابحث عن معلمين مستقلين حسب المادة والمستوى ولغة الدرس والدولة والمدينة والميزانية. قارن الملفات المعتمدة واحجز في منطقتك الزمنية.","按科目、水平、授课语言、国家、城市和预算搜索独立导师。比较已批准的资料，并按你的时区预订。","Cari tutor bebas mengikut subjek, tahap, bahasa pelajaran, negara, bandar dan bajet. Bandingkan profil yang diluluskan dan tempah dalam zon masa anda."],
  ["Schools, academies and institutes on Leresta, listed only after manual approval.","Leresta پر اسکول، اکیڈمیاں اور ادارے، صرف دستی منظوری کے بعد درج ہوتے ہیں۔","المدارس والأكاديميات والمعاهد على Leresta، تُدرج فقط بعد الموافقة اليدوية.","Leresta 上的学校、学院与机构，仅在人工批准后列出。","Sekolah, akademi dan institut di Leresta, disenaraikan hanya selepas kelulusan manual."],
  ["Learner requirements tutors can respond to with offers.","طلبہ کی ضروریات جن پر استاد پیشکش دے سکتے ہیں۔","متطلبات المتعلمين التي يمكن للمعلمين الرد عليها بعروض.","学员需求，导师可提交报价回应。","Keperluan pelajar yang boleh dijawab tutor dengan tawaran."],
  ["Open learner requirements anyone can browse: subject, level, mode, place and budget. No contact details shown; tutors apply after registration and approval.","کھلی طلبہ ضروریات جو کوئی بھی دیکھ سکتا ہے: مضمون، درجہ، طریقہ، جگہ اور بجٹ۔ رابطہ تفصیلات نہیں دکھتیں؛ استاد رجسٹریشن اور منظوری کے بعد درخواست دیتے ہیں۔","متطلبات متعلمين مفتوحة يمكن لأي شخص تصفحها: المادة والمستوى والطريقة والمكان والميزانية. لا تُعرض بيانات الاتصال؛ يتقدم المعلمون بعد التسجيل والموافقة.","任何人可浏览的开放学员需求：科目、水平、方式、地点和预算。不显示联系方式；导师在注册并获批后申请。","Keperluan pelajar terbuka yang boleh dilayari sesiapa: subjek, tahap, mod, tempat dan bajet. Tiada butiran hubungan ditunjukkan; tutor memohon selepas pendaftaran dan kelulusan."],
  ["Describe what you want to learn and compare tutor offers.","بتائیں آپ کیا سیکھنا چاہتے ہیں اور استادوں کی پیشکشوں کا موازنہ کریں۔","صِف ما تريد تعلّمه وقارن عروض المعلمين.","描述你想学的内容，比较导师报价。","Terangkan apa yang anda ingin pelajari dan bandingkan tawaran tutor."],
  ["Describe what you want to learn and compare offers from approved tutors. Free to post; no tutor is assigned to you.","بتائیں آپ کیا سیکھنا چاہتے ہیں اور منظور شدہ استادوں کی پیشکشوں کا موازنہ کریں۔ شائع کرنا مفت ہے؛ کوئی استاد آپ پر مسلط نہیں ہوتا۔","صِف ما تريد تعلّمه وقارن عروض المعلمين المعتمدين. النشر مجاني؛ ولا يُفرض عليك أي معلم.","描述你想学的内容，比较已批准导师的报价。免费发布；不会为你指派导师。","Terangkan apa yang anda ingin pelajari dan bandingkan tawaran tutor yang diluluskan. Percuma untuk disiarkan; tiada tutor ditugaskan kepada anda."],
  ["Teach on Leresta: profile, document checks, offers, credits and subscriptions explained.","Leresta پر پڑھائیں: پروفائل، دستاویز جانچ، پیشکشیں، کریڈٹ اور سبسکرپشن کی وضاحت۔","درّس على Leresta: شرح الملف وفحص المستندات والعروض والأرصدة والاشتراكات.","在 Leresta 教学：资料、文件审核、报价、积分与订阅说明。","Mengajar di Leresta: profil, semakan dokumen, tawaran, kredit dan langganan diterangkan."],
  ["Teach on Leresta: approved profile, document checks, offers, credits and subscriptions explained in plain numbers.","Leresta پر پڑھائیں: منظور شدہ پروفائل، دستاویز جانچ، پیشکشیں، کریڈٹ اور سبسکرپشن آسان اعداد میں سمجھائے گئے۔","درّس على Leresta: شرح الملف المعتمد وفحص المستندات والعروض والأرصدة والاشتراكات بأرقام واضحة.","在 Leresta 教学：已批准资料、文件审核、报价、积分与订阅以清楚的数字说明。","Mengajar di Leresta: profil diluluskan, semakan dokumen, tawaran, kredit dan langganan diterangkan dalam angka yang jelas."],
  ["How Leresta works for learners, tutors and institutes, step by step.","طلبہ، استادوں اور اداروں کے لیے Leresta قدم بہ قدم کیسے کام کرتا ہے۔","كيف يعمل Leresta للمتعلمين والمعلمين والمعاهد، خطوة بخطوة.","Leresta 如何为学员、导师与机构运作，逐步说明。","Cara Leresta berfungsi untuk pelajar, tutor dan institut, langkah demi langkah."],
  ["Credits, free leads, Premium and teacher subscription plans on Leresta. Payments are currently OFF.","Leresta پر کریڈٹ، مفت لیڈز، Premium اور استاد سبسکرپشن پلان۔ ادائیگیاں فی الحال بند ہیں۔","الأرصدة والعملاء المجانيون وPremium وخطط اشتراك المعلمين على Leresta. المدفوعات متوقفة حاليًا.","Leresta 的积分、免费线索、Premium 与教师订阅计划。付款目前关闭。","Kredit, petunjuk percuma, Premium dan pelan langganan guru di Leresta. Bayaran kini DITUTUP."],
  ["Leresta pricing in plain numbers: 10 credits per lead, 3 free lifetime leads, lead refund rules, Student Premium $49, teacher plans $4.99/$9.99/$19.99, a single 15% marketplace commission. Payments opening soon.","Leresta کی قیمتیں آسان اعداد میں: فی لیڈ 10 کریڈٹ، 3 مفت تاحیات لیڈز، لیڈ واپسی کے اصول، طالب علم Premium $49، استاد پلان $4.99/$9.99/$19.99، واحد 15% مارکیٹ کمیشن۔ ادائیگیاں جلد کھلیں گی۔","أسعار Leresta بأرقام واضحة: 10 أرصدة لكل عميل محتمل، و3 عملاء مجانيين مدى الحياة، وقواعد استرداد العملاء، وPremium للطالب $49، وخطط المعلم $4.99/$9.99/$19.99، وعمولة سوق واحدة 15%. المدفوعات تُفتح قريبًا.","Leresta 价格以清楚数字说明：每条线索 10 积分、3 条终身免费线索、线索退款规则、学生 Premium $49、教师计划 $4.99/$9.99/$19.99、单一 15% 平台佣金。付款即将开放。","Harga Leresta dalam angka jelas: 10 kredit setiap petunjuk, 3 petunjuk percuma seumur hidup, peraturan bayaran balik petunjuk, Premium Pelajar $49, pelan guru $4.99/$9.99/$19.99, satu komisen pasaran 15%. Bayaran akan dibuka tidak lama lagi."],
  ["Guides and news about learning with tutors: Quran, school, IT, languages and skills.","استادوں سے سیکھنے کی رہنمائی اور خبریں: قرآن، اسکول، آئی ٹی، زبانیں اور مہارتیں۔","أدلة وأخبار حول التعلم مع المعلمين: القرآن والمدرسة وتقنية المعلومات واللغات والمهارات.","与导师学习的指南与资讯：古兰经、学校、IT、语言与技能。","Panduan dan berita tentang belajar dengan tutor: Quran, sekolah, IT, bahasa dan kemahiran."],
  ["This page is not part of Leresta. Quran is a subject category on Leresta — find Quran tutors or post a requirement.","یہ صفحہ Leresta کا حصہ نہیں۔ قرآن Leresta پر ایک مضمون کی قسم ہے — قرآن کے استاد تلاش کریں یا ضرورت شائع کریں۔","هذه الصفحة ليست جزءًا من Leresta. القرآن فئة مادة على Leresta — ابحث عن معلمي قرآن أو انشر متطلبًا.","此页面不属于 Leresta。古兰经是 Leresta 上的一个科目类别——查找古兰经导师或发布需求。","Halaman ini bukan sebahagian daripada Leresta. Quran ialah kategori subjek di Leresta — cari tutor Quran atau siarkan keperluan."],
  ["This page is not part of Leresta. HAMNA International Quran Academy is separate from Leresta. Quran is a subject category on Leresta — find Quran tutors or post a requirement.","یہ صفحہ Leresta کا حصہ نہیں۔ HAMNA International Quran Academy، Leresta سے الگ ہے۔ قرآن Leresta پر ایک مضمون کی قسم ہے — قرآن کے استاد تلاش کریں یا ضرورت شائع کریں۔","هذه الصفحة ليست جزءًا من Leresta. أكاديمية HAMNA International Quran Academy منفصلة عن Leresta. القرآن فئة مادة على Leresta — ابحث عن معلمي قرآن أو انشر متطلبًا.","此页面不属于 Leresta。HAMNA International Quran Academy 与 Leresta 相互独立。古兰经是 Leresta 上的一个科目类别——查找古兰经导师或发布需求。","Halaman ini bukan sebahagian daripada Leresta. HAMNA International Quran Academy berasingan daripada Leresta. Quran ialah kategori subjek di Leresta — cari tutor Quran atau siarkan keperluan."],
  ["Payment providers, credits, commission and subscription plans. All payments are currently OFF (opening soon); no money is taken.","ادائیگی فراہم کنندگان، کریڈٹ، کمیشن اور سبسکرپشن پلان۔ تمام ادائیگیاں فی الحال بند ہیں (جلد کھلیں گی)؛ کوئی رقم نہیں لی جاتی۔","مزودو الدفع والأرصدة والعمولة وخطط الاشتراك. جميع المدفوعات متوقفة حاليًا (تُفتح قريبًا)؛ ولا يُؤخذ أي مال.","付款服务商、积分、佣金与订阅计划。所有付款目前关闭（即将开放）；不收取任何款项。","Penyedia bayaran, kredit, komisen dan pelan langganan. Semua bayaran kini DITUTUP (akan dibuka tidak lama lagi); tiada wang diambil."],
  ["Payment providers, credits, commission and subscription plans on Leresta. Payments are opening soon; no money is taken today.","Leresta پر ادائیگی فراہم کنندگان، کریڈٹ، کمیشن اور سبسکرپشن پلان۔ ادائیگیاں جلد کھلیں گی؛ آج کوئی رقم نہیں لی جاتی۔","مزودو الدفع والأرصدة والعمولة وخطط الاشتراك على Leresta. المدفوعات تُفتح قريبًا؛ ولا يُؤخذ أي مال اليوم.","Leresta 的付款服务商、积分、佣金与订阅计划。付款即将开放；今天不收取任何款项。","Penyedia bayaran, kredit, komisen dan pelan langganan di Leresta. Bayaran akan dibuka tidak lama lagi; tiada wang diambil hari ini."],
  ["Answers and support routes for Leresta learners, tutors and institutes.","Leresta کے طلبہ، استادوں اور اداروں کے لیے جوابات اور مدد کے راستے۔","إجابات وطرق دعم لمتعلمي Leresta ومعلميه ومعاهده.","为 Leresta 学员、导师与机构提供的解答与支持渠道。","Jawapan dan laluan sokongan untuk pelajar, tutor dan institut Leresta."],
  ["Verification, child safety, blocking, reporting and moderation on Leresta.","Leresta پر تصدیق، بچوں کی حفاظت، بلاک، رپورٹ اور نگرانی۔","التحقق وسلامة الأطفال والحظر والإبلاغ والإشراف على Leresta.","Leresta 的验证、儿童安全、屏蔽、举报与审核。","Pengesahan, keselamatan kanak-kanak, sekatan, laporan dan penyederhanaan di Leresta."],
  ["Draft Leresta policies: terms, privacy, refunds, cancellation and safeguarding.","Leresta کی مسودہ پالیسیاں: شرائط، رازداری، واپسی، منسوخی اور تحفظ۔","سياسات Leresta المسودة: الشروط والخصوصية والاسترداد والإلغاء والحماية.","Leresta 政策草案：条款、隐私、退款、取消与保障。","Dasar draf Leresta: terma, privasi, bayaran balik, pembatalan dan perlindungan."],
  ["Leresta policies: terms, privacy, refunds, cancellation and safeguarding.","Leresta کی پالیسیاں: شرائط، رازداری، واپسی، منسوخی اور تحفظ۔","سياسات Leresta: الشروط والخصوصية والاسترداد والإلغاء والحماية.","Leresta 政策：条款、隐私、退款、取消与保障。","Dasar Leresta: terma, privasi, bayaran balik, pembatalan dan perlindungan."],
  ["Log in to your Leresta account.","اپنے Leresta اکاؤنٹ میں لاگ اِن کریں۔","سجّل الدخول إلى حسابك في Leresta.","登录你的 Leresta 账户。","Log masuk ke akaun Leresta anda."],
  ["Log in to your Leresta account: bookings, messages, requirements and offers.","اپنے Leresta اکاؤنٹ میں لاگ اِن کریں: بکنگ، پیغامات، ضروریات اور پیشکشیں۔","سجّل الدخول إلى حسابك في Leresta: الحجوزات والرسائل والمتطلبات والعروض.","登录你的 Leresta 账户：预订、消息、需求与报价。","Log masuk ke akaun Leresta anda: tempahan, mesej, keperluan dan tawaran."],
  ["How tutors are ordered in Leresta search: relevance and verified checks first, Featured placements always labelled. No pure pay-to-rank.","Leresta تلاش میں استادوں کی ترتیب: مطابقت اور تصدیق شدہ جانچ پہلے، نمایاں جگہ ہمیشہ واضح نشان کے ساتھ۔ صرف ادائیگی سے درجہ نہیں ملتا۔","كيف يُرتَّب المعلمون في بحث Leresta: الصلة والفحوص الموثقة أولًا، والمواضع المميزة موسومة دائمًا. لا ترتيب بالدفع فقط.","导师在 Leresta 搜索中的排序：相关性与已验证审核优先，精选位置始终标注。不能仅靠付费排名。","Cara tutor disusun dalam carian Leresta: kaitan dan semakan disahkan dahulu, penempatan Pilihan sentiasa dilabel. Tiada kedudukan hanya dengan bayaran."],
  ["Create a Leresta account as a student, teacher, parent/guardian, academy or company.","طالب علم، استاد، والد/سرپرست، اکیڈمی یا کمپنی کے طور پر Leresta اکاؤنٹ بنائیں۔","أنشئ حساب Leresta كطالب أو معلم أو ولي أمر أو أكاديمية أو شركة.","以学生、教师、家长/监护人、学院或公司身份创建 Leresta 账户。","Cipta akaun Leresta sebagai pelajar, guru, ibu bapa/penjaga, akademi atau syarikat."],
  ["Create a Leresta account as a student, teacher, parent/guardian, academy or company. Two short steps; contact number stays private.","طالب علم، استاد، والد/سرپرست، اکیڈمی یا کمپنی کے طور پر Leresta اکاؤنٹ بنائیں۔ دو مختصر مرحلے؛ رابطہ نمبر نجی رہتا ہے۔","أنشئ حساب Leresta كطالب أو معلم أو ولي أمر أو أكاديمية أو شركة. خطوتان قصيرتان؛ ويبقى رقم الاتصال خاصًا.","以学生、教师、家长/监护人、学院或公司身份创建 Leresta 账户。两个简短步骤；联系号码保持私密。","Cipta akaun Leresta sebagai pelajar, guru, ibu bapa/penjaga, akademi atau syarikat. Dua langkah ringkas; nombor hubungan kekal peribadi."],
  ["Open learning requirement: subject, level, mode, place, budget and how to apply. Contact details are never shown.","کھلی تعلیمی ضرورت: مضمون، درجہ، طریقہ، جگہ، بجٹ اور درخواست کا طریقہ۔ رابطہ تفصیلات کبھی نہیں دکھتیں۔","متطلب تعلم مفتوح: المادة والمستوى والطريقة والمكان والميزانية وكيفية التقديم. لا تُعرض بيانات الاتصال أبدًا.","开放学习需求：科目、水平、方式、地点、预算与申请方法。绝不显示联系方式。","Keperluan pembelajaran terbuka: subjek, tahap, mod, tempat, bajet dan cara memohon. Butiran hubungan tidak pernah ditunjukkan."],
  ["Approved learning resources from Leresta tutors and institutes. Free resources download now; paid checkout opens when payments open.","Leresta کے استادوں اور اداروں کے منظور شدہ تعلیمی وسائل۔ مفت وسائل ابھی ڈاؤن لوڈ کریں؛ بامعاوضہ خریداری ادائیگیاں کھلنے پر ہوگی۔","موارد تعليمية معتمدة من معلمي Leresta ومعاهده. الموارد المجانية تُنزَّل الآن؛ ويُفتح الدفع عند فتح المدفوعات.","来自 Leresta 导师与机构的已批准学习资源。免费资源可立即下载；付费结账将在付款开放后开启。","Sumber pembelajaran diluluskan daripada tutor dan institut Leresta. Sumber percuma boleh dimuat turun sekarang; pembayaran berbayar dibuka apabila bayaran dibuka."],
  ["Approved learning resources from Leresta tutors and institutes. Free resources download now; paid checkout opens when payments open — no money is taken today.","Leresta کے استادوں اور اداروں کے منظور شدہ تعلیمی وسائل۔ مفت وسائل ابھی ڈاؤن لوڈ کریں؛ بامعاوضہ خریداری ادائیگیاں کھلنے پر ہوگی — آج کوئی رقم نہیں لی جاتی۔","موارد تعليمية معتمدة من معلمي Leresta ومعاهده. الموارد المجانية تُنزَّل الآن؛ ويُفتح الدفع عند فتح المدفوعات — ولا يُؤخذ أي مال اليوم.","来自 Leresta 导师与机构的已批准学习资源。免费资源可立即下载；付费结账将在付款开放后开启——今天不收取任何款项。","Sumber pembelajaran diluluskan daripada tutor dan institut Leresta. Sumber percuma boleh dimuat turun sekarang; pembayaran berbayar dibuka apabila bayaran dibuka — tiada wang diambil hari ini."],
  ["Leresta connects learners, independent tutors and institutes worldwide, with Quran is a subject category on Leresta, like Maths or English. Payments are opening soon; no money is taken today.","Leresta دنیا بھر کے طلبہ، آزاد استادوں اور اداروں کو جوڑتا ہے، جہاں قرآن ریاضی یا انگریزی کی طرح ایک مضمون کی قسم ہے۔ ادائیگیاں جلد کھلیں گی؛ آج کوئی رقم نہیں لی جاتی۔","يربط Leresta المتعلمين والمعلمين المستقلين والمعاهد حول العالم، حيث القرآن فئة مادة مثل الرياضيات أو الإنجليزية. المدفوعات تُفتح قريبًا؛ ولا يُؤخذ أي مال اليوم.","Leresta 连接全球学员、独立导师与机构，其中古兰经与数学或英语一样是一个科目类别。付款即将开放；今天不收取任何款项。","Leresta menghubungkan pelajar, tutor bebas dan institut di seluruh dunia, dengan Quran sebagai kategori subjek seperti Matematik atau Bahasa Inggeris. Bayaran akan dibuka tidak lama lagi; tiada wang diambil hari ini."],
  ["Browse Leresta tutors by city. A city appears only when a real approved tutor, approved institute or open job names it. Online lessons work from anywhere.","شہر کے مطابق Leresta کے استاد دیکھیں۔ شہر صرف تب آتا ہے جب کوئی حقیقی منظور شدہ استاد، ادارہ یا کھلا کام اسے نامزد کرے۔ آن لائن اسباق کہیں سے بھی ہو سکتے ہیں۔","تصفح معلمي Leresta حسب المدينة. لا تظهر المدينة إلا عندما يسميها معلم معتمد حقيقي أو معهد معتمد أو مهمة مفتوحة. الدروس عبر الإنترنت تعمل من أي مكان.","按城市浏览 Leresta 导师。只有当真实已批准导师、机构或开放需求提及某城市时，该城市才会出现。在线课程可从任何地方进行。","Layari tutor Leresta mengikut bandar. Bandar hanya muncul apabila tutor diluluskan sebenar, institut diluluskan atau kerja terbuka menamakannya. Pelajaran dalam talian berfungsi dari mana-mana sahaja."],
  ["Browse Leresta tutors by subject: Quran and Islamic studies, school and college subjects, IT, languages and skills. Counts show only approved tutors, institutes and open jobs.","مضمون کے مطابق Leresta کے استاد دیکھیں: قرآن و اسلامی مطالعہ، اسکول و کالج مضامین، آئی ٹی، زبانیں اور مہارتیں۔ گنتی صرف منظور شدہ استادوں، اداروں اور کھلے کاموں کی ہے۔","تصفح معلمي Leresta حسب المادة: القرآن والدراسات الإسلامية، ومواد المدرسة والجامعة، وتقنية المعلومات، واللغات والمهارات. تُظهر الأعداد فقط المعلمين والمعاهد المعتمدة والمهام المفتوحة.","按科目浏览 Leresta 导师：古兰经与伊斯兰研究、学校与大学科目、IT、语言与技能。计数仅显示已批准导师、机构与开放需求。","Layari tutor Leresta mengikut subjek: Quran dan pengajian Islam, subjek sekolah dan kolej, IT, bahasa dan kemahiran. Kiraan menunjukkan hanya tutor dan institut diluluskan serta kerja terbuka."],
  ["Contact Leresta through in-app support after logging in. Never share phone numbers, passwords or child details, and never pay outside the platform.","لاگ اِن کے بعد ایپ کے اندر مدد کے ذریعے Leresta سے رابطہ کریں۔ فون نمبر، پاس ورڈ یا بچے کی تفصیلات کبھی نہ دیں، اور پلیٹ فارم سے باہر کبھی ادائیگی نہ کریں۔","اتصل بـ Leresta عبر الدعم داخل التطبيق بعد تسجيل الدخول. لا تشارك أبدًا أرقام الهواتف أو كلمات المرور أو تفاصيل الأطفال، ولا تدفع أبدًا خارج المنصة.","登录后通过应用内支持联系 Leresta。切勿分享电话号码、密码或儿童信息，也切勿在平台外付款。","Hubungi Leresta melalui sokongan dalam aplikasi selepas log masuk. Jangan sekali-kali berkongsi nombor telefon, kata laluan atau butiran kanak-kanak, dan jangan bayar di luar platform."],
  ["Online courses and subjects on Leresta: Quran and Islamic studies, school and college subjects, IT, languages and skills, taught by approved tutors and institutes. Home tuition is OFF.","Leresta پر آن لائن کورسز اور مضامین: قرآن و اسلامی مطالعہ، اسکول و کالج مضامین، آئی ٹی، زبانیں اور مہارتیں، منظور شدہ استادوں اور اداروں کے ذریعے۔ ہوم ٹیوشن بند ہے۔","دورات ومواد عبر الإنترنت على Leresta: القرآن والدراسات الإسلامية، ومواد المدرسة والجامعة، وتقنية المعلومات، واللغات والمهارات، يدرّسها معلمون ومعاهد معتمدة. الدروس المنزلية متوقفة.","Leresta 在线课程与科目：古兰经与伊斯兰研究、学校与大学科目、IT、语言与技能，由已批准导师与机构授课。家庭辅导已关闭。","Kursus dan subjek dalam talian di Leresta: Quran dan pengajian Islam, subjek sekolah dan kolej, IT, bahasa dan kemahiran, diajar oleh tutor dan institut diluluskan. Tuisyen di rumah DITUTUP."],
  /* phase1.js payments-page static paragraphs (not in t() corpus) */
  ["Student Premium & teacher plans","طالب علم Premium اور استاد پلان","Premium للطالب وخطط المعلم","学生 Premium 与教师计划","Premium Pelajar & pelan guru"],
  ["Prices below read live from admin settings. Buying is OFF until payments open and the owner approves live charges — admin can grant Premium manually today. Plans renew monthly, can be cancelled any time before renewal, and access continues until the paid period expires; no plan auto-charges while payments are OFF.","نیچے قیمتیں ایڈمن ترتیبات سے براہ راست آتی ہیں۔ خریداری ادائیگیاں کھلنے اور مالک کی اصل چارج منظوری تک بند ہے — ایڈمن آج دستی طور پر Premium دے سکتا ہے۔ پلان ماہانہ تجدید ہوتے ہیں، تجدید سے پہلے کسی بھی وقت منسوخ ہو سکتے ہیں، اور رسائی ادا شدہ مدت ختم ہونے تک رہتی ہے؛ ادائیگیاں بند رہنے تک کوئی پلان خودکار چارج نہیں کرتا۔","تُقرأ الأسعار أدناه مباشرة من إعدادات المشرف. الشراء متوقف حتى تُفتح المدفوعات ويوافق المالك على الرسوم الفعلية — ويمكن للمشرف منح Premium يدويًا اليوم. تتجدد الخطط شهريًا، ويمكن إلغاؤها في أي وقت قبل التجديد، ويستمر الوصول حتى انتهاء الفترة المدفوعة؛ ولا توجد خطة تخصم تلقائيًا أثناء توقف المدفوعات.","以下价格直接读取管理员设置。购买功能关闭，直至付款开放且所有者批准实际收费——管理员今天可手动授予 Premium。计划按月续订，可在续订前随时取消，访问持续至付费期结束；付款关闭期间任何计划都不会自动扣费。","Harga di bawah dibaca terus daripada tetapan admin. Pembelian DITUTUP sehingga bayaran dibuka dan pemilik meluluskan caj sebenar — admin boleh memberi Premium secara manual hari ini. Pelan diperbaharui setiap bulan, boleh dibatalkan pada bila-bila masa sebelum pembaharuan, dan akses berterusan sehingga tempoh berbayar tamat; tiada pelan mencaj secara automatik semasa bayaran DITUTUP."],
  ["Payments opening soon","ادائیگیاں جلد کھلیں گی","المدفوعات تُفتح قريبًا","付款即将开放","Bayaran akan dibuka tidak lama lagi"],
  ["Enabled only after provider eligibility, testing and owner approval.","صرف فراہم کنندہ اہلیت، جانچ اور مالک منظوری کے بعد فعال ہوگا۔","يُفعَّل فقط بعد أهلية المزود والاختبار وموافقة المالك.","仅在服务商资格、测试与所有者批准后启用。","Diaktifkan hanya selepas kelayakan penyedia, ujian dan kelulusan pemilik."],
  ["Teacher payout — Pakistan bank","استاد ادائیگی — پاکستانی بینک","دفع المعلم — بنك باكستاني","教师提现 — 巴基斯坦银行","Bayaran guru — bank Pakistan"],
  ["record only","صرف ریکارڈ","سجل فقط","仅记录","rekod sahaja"],
  ["Tutors request payout from Earnings & payout in their dashboard. Admin review records the decision; no money moves until payments open.","استاد اپنے ڈیش بورڈ میں آمدنی و ادائیگی سے ادائیگی مانگتے ہیں۔ ایڈمن جائزہ فیصلہ درج کرتا ہے؛ ادائیگیاں کھلنے تک کوئی رقم نہیں چلتی۔","يطلب المعلمون الدفع من الأرباح والدفع في لوحتهم. يسجل مراجعة المشرف القرار؛ ولا يتحرك أي مال حتى تُفتح المدفوعات.","导师在其仪表板的收益与提现中申请提现。管理员审核记录决定；付款开放前不转移任何款项。","Tutor meminta bayaran daripada Pendapatan & bayaran dalam papan pemuka mereka. Semakan admin merekodkan keputusan; tiada wang bergerak sehingga bayaran dibuka."],
  ["Earnings & payout","آمدنی و ادائیگی","الأرباح والدفع","收益与提现","Pendapatan & bayaran"]
  ];
  const META = { ur: {}, ar: {}, zh: {}, ms: {} };
  META36.forEach(([en, ur, ar, zh, ms]) => { META.ur[en] = ur; META.ar[en] = ar; META.zh[en] = zh; META.ms[en] = ms; });

  /* ---- status values rendered raw (pending_review, PAUSED, ...) ---- */
  const STATUS = {
    pending: ["زیر التوا","قيد الانتظار","待处理","menunggu"],
    pending_review: ["جائزے کے منتظر","بانتظار المراجعة","待审核","menunggu semakan"],
    in_review: ["جائزے میں","قيد المراجعة","审核中","dalam semakan"],
    approved: ["منظور شدہ","معتمد","已批准","diluluskan"],
    rejected: ["مسترد","مرفوض","已拒绝","ditolak"],
    active: ["فعال","نشط","活跃","aktif"],
    paused: ["رکا ہوا","متوقف مؤقتًا","已暂停","dijeda"],
    suspended: ["معطل","موقوف","已暂停使用","digantung"],
    deactivated: ["غیر فعال","معطّل","已停用","dinyahaktifkan"],
    cancelled: ["منسوخ","ملغي","已取消","dibatalkan"],
    canceled: ["منسوخ","ملغي","已取消","dibatalkan"],
    completed: ["مکمل","مكتمل","已完成","selesai"],
    expired: ["میعاد ختم","منتهي","已过期","tamat tempoh"],
    draft: ["مسودہ","مسودة","草稿","draf"],
    published: ["شائع شدہ","منشور","已发布","diterbitkan"],
    queued: ["قطار میں","في الانتظار","排队中","beratur"],
    failed: ["ناکام","فشل","失败","gagal"],
    paid: ["ادا شدہ","مدفوع","已付款","dibayar"],
    unpaid: ["غیر ادا شدہ","غير مدفوع","未付款","belum dibayar"],
    refunded: ["واپس شدہ","مسترد","已退款","dibayar balik"],
    waived: ["معاف","معفى","已免除","diketepikan"],
    open: ["کھلا","مفتوح","开放","terbuka"],
    closed: ["بند","مغلق","已关闭","ditutup"],
    verified: ["تصدیق شدہ","موثق","已验证","disahkan"],
    not_checked: ["جانچ نہیں ہوئی","لم يُفحص","未检查","belum disemak"],
    setup_required: ["ترتیب درکار ہے","الإعداد مطلوب","需要设置","persediaan diperlukan"],
    record_only: ["صرف ریکارڈ","سجل فقط","仅记录","rekod sahaja"]
  };
  const statusWord = (v, lang) => {
    const key = String(v).trim().toLowerCase().replace(/[\s-]+/g, "_");
    const row = STATUS[key];
    if (!row) return null;
    return row[{ ur: 0, ar: 1, zh: 2, ms: 3 }[lang]];
  };

  /* ---- count nouns: "5 credits" is one text node exact-match misses ---- */
  const NOUNS = {
    credit: ["کریڈٹ","رصيد","积分","kredit"], credits: ["کریڈٹ","أرصدة","积分","kredit"],
    "promo credit": ["پرومو کریڈٹ","رصيد ترويجي","促销积分","kredit promosi"],
    "promo credits": ["پرومو کریڈٹ","أرصدة ترويجية","促销积分","kredit promosi"],
    seat: ["نشست","مقعد","座位","tempat"], seats: ["نشستیں","مقاعد","座位","tempat"],
    "seat(s)": ["نشست(یں)","مقعد/مقاعد","座位","tempat"],
    lesson: ["سبق","درس","课程","pelajaran"], lessons: ["اسباق","دروس","课程","pelajaran"],
    tutor: ["استاد","معلم","导师","tutor"], tutors: ["استاد","معلمون","导师","tutor"],
    student: ["طالب علم","طالب","学生","pelajar"], students: ["طلبہ","طلاب","学生","pelajar"],
    learner: ["طالب علم","متعلم","学员","pelajar"], learners: ["طلبہ","متعلمون","学员","pelajar"],
    review: ["جائزہ","تقييم","评价","ulasan"], reviews: ["جائزے","تقييمات","评价","ulasan"],
    offer: ["پیشکش","عرض","报价","tawaran"], offers: ["پیشکشیں","عروض","报价","tawaran"],
    row: ["قطار","صف","行","baris"], rows: ["قطاریں","صفوف","行","baris"],
    day: ["دن","يوم","天","hari"], days: ["دن","أيام","天","hari"],
    hour: ["گھنٹہ","ساعة","小时","jam"], hours: ["گھنٹے","ساعات","小时","jam"],
    minute: ["منٹ","دقيقة","分钟","minit"], minutes: ["منٹ","دقائق","分钟","minit"],
    min: ["منٹ","دقيقة","分钟","minit"],
    "free lead": ["مفت لیڈ","عميل مجاني","免费线索","petunjuk percuma"],
    "free leads": ["مفت لیڈز","عملاء مجانيون","免费线索","petunjuk percuma"],
    "free offer": ["مفت پیشکش","عرض مجاني","免费报价","tawaran percuma"],
    "free offers": ["مفت پیشکشیں","عروض مجانية","免费报价","tawaran percuma"],
    "approved tutor profile": ["منظور شدہ استاد پروفائل","ملف معلم معتمد","已批准导师资料","profil tutor diluluskan"],
    "approved tutor profiles": ["منظور شدہ استاد پروفائلز","ملفات معلمين معتمدة","已批准导师资料","profil tutor diluluskan"],
    job: ["کام","مهمة","需求","kerja"], jobs: ["کام","مهام","需求","kerja"],
    institute: ["ادارہ","معهد","机构","institut"], institutes: ["ادارے","معاهد","机构","institut"],
    course: ["کورس","دورة","课程","kursus"], courses: ["کورسز","دورات","课程","kursus"],
    message: ["پیغام","رسالة","消息","mesej"], messages: ["پیغامات","رسائل","消息","mesej"],
    notification: ["اطلاع","إشعار","通知","pemberitahuan"], notifications: ["اطلاعات","إشعارات","通知","pemberitahuan"],
    booking: ["بکنگ","حجز","预订","tempahan"], bookings: ["بکنگز","حجوزات","预订","tempahan"],
    requirement: ["ضرورت","متطلب","需求","keperluan"], requirements: ["ضروریات","متطلبات","需求","keperluan"],
    resource: ["وسیلہ","مورد","资源","sumber"], resources: ["وسائل","موارد","资源","sumber"],
    referral: ["حوالہ","إحالة","推荐","rujukan"], referrals: ["حوالے","إحالات","推荐","rujukan"],
    strike: ["اسٹرائک","إنذار","违规记次","amaran"], strikes: ["اسٹرائکس","إنذارات","违规记次","amaran"]
  };
  const nounWord = (v, lang) => {
    const row = NOUNS[String(v).trim().toLowerCase()];
    return row ? row[{ ur: 0, ar: 1, zh: 2, ms: 3 }[lang]] : null;
  };

  /* ---- "Label: value" nodes (status/date/name inserted after a label) ---- */
  const LABELS = {
    status: ["حالت","الحالة","状态","Status"], edit: ["ترمیم","تعديل","编辑","Sunting"],
    ref: ["حوالہ","المرجع","编号","Ruj"], actor: ["کرنے والا","الفاعل","操作者","Pelaku"],
    org: ["ادارہ","المنظمة","机构","Organisasi"], staff: ["عملہ","الموظفون","员工","Kakitangan"],
    debit: ["ڈیبٹ","مدين","借方","Debit"], credit: ["کریڈٹ","دائن","贷方","Kredit"],
    actual: ["اصل","الفعلي","实际","Sebenar"], expected: ["متوقع","المتوقع","预期","Dijangka"],
    "new time": ["نیا وقت","الوقت الجديد","新时间","Masa baharu"],
    "remove filter": ["فلٹر ہٹائیں","إزالة المرشح","移除筛选","Buang penapis"],
    turn: ["TURN","TURN","TURN","TURN"],
    proposed: ["تجویز کردہ","المقترح","建议","Dicadangkan"]
  };
  const labelWord = (v, lang) => {
    const row = LABELS[String(v).trim().toLowerCase()];
    return row ? row[{ ur: 0, ar: 1, zh: 2, ms: 3 }[lang]] : null;
  };

  /* ---- anchored sentence patterns. {1}.. = inserted values, kept
     verbatim and bidi-isolated in RTL. Order: specific before generic. ---- */
  const P = (re, ur, ar, zh, ms, opts) => ({ re, t: { ur, ar, zh, ms }, opts: opts || {} });
  const PATTERNS = [
  P(/^Tutors in (.+?) — Leresta$/, "{1} میں استاد — Leresta", "المعلمون في {1} — Leresta", "{1} 的导师 — Leresta", "Tutor di {1} — Leresta"),
  P(/^(.+?) tutors — Leresta$/, "{1} کے استاد — Leresta", "معلمو {1} — Leresta", "{1} 导师 — Leresta", "Tutor {1} — Leresta"),
  P(/^Find approved (.+?) tutors and institutes on Leresta: compare profiles, lesson languages and time zones, or post a requirement\. Counts show real approved listings only\.$/,
    "Leresta پر منظور شدہ {1} کے استاد اور ادارے تلاش کریں: پروفائل، سبق کی زبانیں اور ٹائم زون کا موازنہ کریں، یا ضرورت شائع کریں۔ گنتی صرف حقیقی منظور شدہ فہرستوں کی ہے۔",
    "ابحث عن معلمي ومعاهد {1} المعتمدة على Leresta: قارن الملفات ولغات الدروس والمناطق الزمنية، أو انشر متطلبًا. تُظهر الأعداد القوائم المعتمدة الحقيقية فقط.",
    "在 Leresta 查找已批准的 {1} 导师与机构：比较资料、授课语言与时区，或发布需求。计数仅显示真实已批准列表。",
    "Cari tutor dan institut {1} yang diluluskan di Leresta: bandingkan profil, bahasa pelajaran dan zon masa, atau siarkan keperluan. Kiraan menunjukkan penyenaraian diluluskan sebenar sahaja."),
  P(/^Find approved tutors and institutes in (.+?) on Leresta, or learn online from anywhere\. Counts show real approved listings only\.$/,
    "Leresta پر {1} میں منظور شدہ استاد اور ادارے تلاش کریں، یا کہیں سے بھی آن لائن سیکھیں۔ گنتی صرف حقیقی منظور شدہ فہرستوں کی ہے۔",
    "ابحث عن المعلمين والمعاهد المعتمدة في {1} على Leresta، أو تعلّم عبر الإنترنت من أي مكان. تُظهر الأعداد القوائم المعتمدة الحقيقية فقط.",
    "在 Leresta 查找 {1} 已批准的导师与机构，或从任何地方在线学习。计数仅显示真实已批准列表。",
    "Cari tutor dan institut diluluskan di {1} di Leresta, atau belajar dalam talian dari mana-mana sahaja. Kiraan menunjukkan penyenaraian diluluskan sebenar sahaja."),
  /* credits / promotion / referrals / leads */
  P(/^Promote — ([\d,.]+) credits \/ ([\d,.]+) days$/, "پروموٹ کریں — {1} کریڈٹ / {2} دن", "روّج — {1} رصيد / {2} يوم", "推广 — {1} 积分 / {2} 天", "Promosikan — {1} kredit / {2} hari"),
  P(/^Promoted listings carry a clearly labelled Featured — sponsored badge; promotion does not change search order\. It costs ([\d,.]+) credits for ([\d,.]+) days\. Your credit balance is ([\d,.]+)\. Credits are free right now \(100 on signup \+ 10 daily\); buying credits with money opens when payments open\. Promotion ends by itself on the date below — nothing to switch off\.$/,
    "پروموٹڈ لسٹنگ پر واضح Featured — اشتہاری بیج لگتا ہے؛ پروموشن تلاش کی ترتیب نہیں بدلتی۔ اس کی قیمت {2} دن کے لیے {1} کریڈٹ ہے۔ آپ کا کریڈٹ بیلنس {3} ہے۔ کریڈٹ ابھی مفت ہیں (سائن اپ پر 100 + روزانہ 10)؛ پیسوں سے کریڈٹ خریدنا ادائیگیاں کھلنے پر ہوگا۔ پروموشن نیچے دی گئی تاریخ پر خود ختم ہو جاتی ہے — بند کرنے کی ضرورت نہیں۔",
    "تحمل القوائم المروّجة شارة مميزة — إعلان موسومة بوضوح؛ ولا يغيّر الترويج ترتيب البحث. يكلف {1} رصيدًا لمدة {2} يوم. رصيدك الحالي {3}. الأرصدة مجانية الآن (100 عند التسجيل + 10 يوميًا)؛ وشراء الأرصدة بالمال يُفتح عند فتح المدفوعات. ينتهي الترويج تلقائيًا في التاريخ أدناه — لا حاجة لإيقافه.",
    "推广列表带有明确标注的精选——赞助徽章；推广不会改变搜索顺序。费用为 {1} 积分，持续 {2} 天。你的积分余额为 {3}。积分目前免费（注册 100 + 每日 10）；付款开放后才能用钱购买积分。推广会在下方日期自动结束——无需关闭。",
    "Penyenaraian yang dipromosikan membawa lencana Pilihan — ditaja yang dilabel jelas; promosi tidak mengubah susunan carian. Kosnya {1} kredit untuk {2} hari. Baki kredit anda ialah {3}. Kredit percuma sekarang (100 semasa daftar + 10 setiap hari); membeli kredit dengan wang dibuka apabila bayaran dibuka. Promosi tamat sendiri pada tarikh di bawah — tiada apa perlu dimatikan."),
  P(/^Only approved tutors can apply, by sending an offer within Leresta\. Your first ([\d,.]+) offers are free; after that one offer costs ([\d,.]+) credits\. Invalid, spam or unread-after-7-days leads are refunded\. Contact details are never shown here and must stay inside the platform\.$/,
    "صرف منظور شدہ استاد Leresta کے اندر پیشکش بھیج کر درخواست دے سکتے ہیں۔ آپ کی پہلی {1} پیشکشیں مفت ہیں؛ اس کے بعد ایک پیشکش پر {2} کریڈٹ لگتے ہیں۔ غلط، spam یا 7 دن نہ پڑھی لیڈ واپس ہوتی ہے۔ رابطہ تفصیلات یہاں کبھی نہیں دکھائی جاتیں اور پلیٹ فارم کے اندر رہنا ضروری ہے۔",
    "يمكن للمعلمين المعتمدين فقط التقديم بإرسال عرض داخل Leresta. أول {1} عروض لك مجانية؛ وبعد ذلك تكلف العرض الواحد {2} رصيدًا. تُسترد العملاء غير الصالحين أو المزعجين أو غير المقروئين بعد 7 أيام. لا تُعرض بيانات الاتصال هنا أبدًا ويجب أن تبقى داخل المنصة.",
    "只有已批准导师才能在 Leresta 内发送报价申请。你的前 {1} 次报价免费；之后每次报价花费 {2} 积分。无效、垃圾或 7 天未读的线索将退款。此处绝不显示联系方式，且必须留在平台内。",
    "Hanya tutor diluluskan boleh memohon dengan menghantar tawaran dalam Leresta. {1} tawaran pertama anda percuma; selepas itu satu tawaran berharga {2} kredit. Petunjuk tidak sah, spam atau tidak dibaca selepas 7 hari dibayar balik. Butiran hubungan tidak pernah ditunjukkan di sini dan mesti kekal dalam platform."),
  P(/^You get ([\d,.]+) promo credits and the person who joins gets ([\d,.]+) promo credits, (.+?)\. Promo credits can be spent on Leresta and can never be withdrawn as cash\. Limits: ([\d,.]+) rewarded referrals per 30 days, ([\d,.]+) in total\. You cannot refer yourself, and one referral is recorded per account\.$/,
    "آپ کو {1} پرومو کریڈٹ ملتے ہیں اور شامل ہونے والے کو {2} پرومو کریڈٹ، {3}۔ پرومو کریڈٹ Leresta پر خرچ ہو سکتے ہیں اور نقد کبھی نہیں نکل سکتے۔ حد: ہر 30 دن میں {4} انعامی حوالے، کل {5}۔ آپ خود کو حوالہ نہیں دے سکتے، اور فی اکاؤنٹ ایک حوالہ درج ہوتا ہے۔",
    "تحصل على {1} رصيد ترويجي ويحصل الشخص المنضم على {2} رصيد ترويجي، {3}. يمكن إنفاق الأرصدة الترويجية على Leresta ولا يمكن سحبها نقدًا أبدًا. الحدود: {4} إحالات مكافأة كل 30 يومًا، و{5} في المجموع. لا يمكنك إحالة نفسك، وتُسجل إحالة واحدة لكل حساب.",
    "你获得 {1} 促销积分，加入者获得 {2} 促销积分，{3}。促销积分可在 Leresta 使用，绝不能提现。限额：每 30 天 {4} 次奖励推荐，总计 {5} 次。你不能推荐自己，每个账户只记录一次推荐。",
    "Anda mendapat {1} kredit promosi dan orang yang menyertai mendapat {2} kredit promosi, {3}. Kredit promosi boleh dibelanjakan di Leresta dan tidak boleh dikeluarkan sebagai tunai. Had: {4} rujukan ber ganjaran setiap 30 hari, {5} keseluruhannya. Anda tidak boleh merujuk diri sendiri, dan satu rujukan direkodkan setiap akaun."),
  P(/^([\d,.]+) free leads included, then ([\d,.]+) credits per lead$/, "{1} مفت لیڈز شامل، پھر فی لیڈ {2} کریڈٹ", "{1} عملاء مجانيون مشمولون، ثم {2} رصيدًا لكل عميل", "包含 {1} 条免费线索，之后每条线索 {2} 积分", "{1} petunjuk percuma disertakan, kemudian {2} kredit setiap petunjuk"),
  P(/^Credit price (.+?) each$/, "کریڈٹ قیمت {1} فی عدد", "سعر الرصيد {1} لكل واحد", "积分价格每个 {1}", "Harga kredit {1} setiap satu"),
  P(/^Free-leads period: your first ([\d,.]+) leads\/offers are free; after that one lead costs ([\d,.]+) credits \((.+?) at (.+?)\/credit\)\. Invalid, spam or unread-after-7-days leads are refunded under the lead-refund rule\. A single marketplace commission of ([\d,.]+)% applies only to payments processed through the platform once payments open\.$/,
    "مفت لیڈز مدت: آپ کی پہلی {1} لیڈز/پیشکشیں مفت ہیں؛ اس کے بعد ایک لیڈ پر {2} کریڈٹ لگتے ہیں ({3}، فی کریڈٹ {4})۔ غلط، spam یا 7 دن نہ پڑھی لیڈز لیڈ واپسی اصول کے تحت واپس ہوتی ہیں۔ واحد مارکیٹ کمیشن {5}% صرف ادائیگیاں کھلنے کے بعد پلیٹ فارم سے ہونے والی ادائیگیوں پر لگتا ہے۔",
    "فترة العملاء المجانيين: أول {1} عملاء/عروض لك مجانية؛ وبعد ذلك يكلف العميل الواحد {2} رصيدًا ({3} بسعر {4}/رصيد). تُسترد العملاء غير الصالحين أو المزعجين أو غير المقروئين بعد 7 أيام وفق قاعدة استرداد العملاء. تنطبق عمولة سوق واحدة {5}% فقط على المدفوعات المعالجة عبر المنصة بعد فتح المدفوعات.",
    "免费线索期：你的前 {1} 条线索/报价免费；之后每条线索花费 {2} 积分（{3}，每积分 {4}）。无效、垃圾或 7 天未读的线索按线索退款规则退款。单一平台佣金 {5}% 仅适用于付款开放后通过平台处理的付款。",
    "Tempoh petunjuk percuma: {1} petunjuk/tawaran pertama anda percuma; selepas itu satu petunjuk berharga {2} kredit ({3} pada {4}/kredit). Petunjuk tidak sah, spam atau tidak dibaca selepas 7 hari dibayar balik di bawah peraturan bayaran balik petunjuk. Satu komisen pasaran {5}% hanya terpakai kepada bayaran yang diproses melalui platform selepas bayaran dibuka."),
  P(/^Your credit balance is ([\d,.]+)\.?$/, "آپ کا کریڈٹ بیلنس {1} ہے۔", "رصيدك الحالي {1}.", "你的积分余额为 {1}。", "Baki kredit anda ialah {1}."),
  P(/^Seller royalty is ([\d,.]+)% of a priced resource \(admin-configurable\), recorded per claim in a ledger\. Payments are OFF today: no money is taken, no royalty is paid out, and a refund request is recorded only — execution is refused until payments open\. Every download re-checks your entitlement and the resource status on the server and is logged; a resource suspended after a copyright review cannot be downloaded until restored\.$/,
    "فروخت کنندہ رائلٹی بامعاوضہ وسیلے کا {1}% ہے (ایڈمن بدل سکتا ہے) اور ہر دعوے پر لیجر میں درج ہوتی ہے۔ ادائیگیاں آج بند ہیں: کوئی رقم نہیں لی جاتی، رائلٹی ادا نہیں ہوتی، اور واپسی درخواست صرف درج ہوتی ہے — ادائیگیاں کھلنے تک عمل سے انکار ہے۔ ہر ڈاؤن لوڈ پر سرور پر آپ کی اہلیت اور وسیلے کی حالت دوبارہ جانچی اور درج کی جاتی ہے؛ کاپی رائٹ جائزے کے بعد معطل وسیلہ بحالی تک ڈاؤن لوڈ نہیں ہو سکتا۔",
    "عائد البائع {1}% من مورد مدفوع (قابل للضبط من المشرف)، ويُسجل لكل مطالبة في دفتر. المدفوعات متوقفة اليوم: لا يُؤخذ مال، ولا يُدفع عائد، وطلب الاسترداد يُسجل فقط — ويُرفض التنفيذ حتى تُفتح المدفوعات. كل تنزيل يعيد فحص استحقاقك وحالة المورد على الخادم ويُسجل؛ والمورد الموقوف بعد مراجعة حقوق النشر لا يمكن تنزيله حتى يُستعاد.",
    "卖家版税为付费资源的 {1}%（管理员可配置），每笔申领记录在账本中。付款今天关闭：不收取款项，不支付版税，退款请求仅作记录——付款开放前拒绝执行。每次下载都会在服务器上重新检查你的权限与资源状态并记录；版权审核后被暂停的资源在恢复前无法下载。",
    "Royalti penjual ialah {1}% daripada sumber berbayar (boleh dikonfigurasi admin), direkodkan setiap tuntutan dalam lejar. Bayaran DITUTUP hari ini: tiada wang diambil, tiada royalti dibayar, dan permintaan bayaran balik hanya direkodkan — pelaksanaan ditolak sehingga bayaran dibuka. Setiap muat turun menyemak semula kelayakan anda dan status sumber pada pelayan dan direkodkan; sumber yang digantung selepas semakan hak cipta tidak boleh dimuat turun sehingga dipulihkan."),
  /* scheduling / fees / errors */
  P(/^Free: this is more than ([\d,.]+) hours before the lesson\.$/, "مفت: یہ سبق سے {1} گھنٹے سے زیادہ پہلے ہے۔", "مجاني: هذا قبل الدرس بأكثر من {1} ساعة.", "免费：这比课程开始提前超过 {1} 小时。", "Percuma: ini lebih daripada {1} jam sebelum pelajaran."),
  P(/^Lessons cannot be changed within ([\d,.]+) hours of the start\. Please contact the other party or support\.$/,
    "اسباق آغاز سے {1} گھنٹے کے اندر تبدیل نہیں ہو سکتے۔ براہ کرم دوسرے فریق یا مدد سے رابطہ کریں۔",
    "لا يمكن تغيير الدروس خلال {1} ساعة من البدء. يرجى الاتصال بالطرف الآخر أو الدعم.",
    "课程开始前 {1} 小时内不能更改。请联系对方或支持团队。",
    "Pelajaran tidak boleh ditukar dalam masa {1} jam sebelum bermula. Sila hubungi pihak lain atau sokongan."),
  P(/^Late (?:change|reschedule) fee: (.+?) \(([\d,.]+)% of the lesson price, capped\)\.$/,
    "تاخیر سے تبدیلی فیس: {1} (سبق قیمت کا {2}%، حد کے ساتھ)۔",
    "رسوم التغيير المتأخر: {1} ({2}% من سعر الدرس، بحد أقصى).",
    "迟改费用：{1}（课程价格的 {2}%，有上限）。",
    "Fi pertukaran lewat: {1} ({2}% daripada harga pelajaran, dihadkan)."),
  P(/^Late (?:change|reschedule) fee: (.+?) \(([\d,.]+)% of the lesson price\)\.$/,
    "تاخیر سے تبدیلی فیس: {1} (سبق قیمت کا {2}%)۔",
    "رسوم التغيير المتأخر: {1} ({2}% من سعر الدرس).",
    "迟改费用：{1}（课程价格的 {2}%）。",
    "Fi pertukaran lewat: {1} ({2}% daripada harga pelajaran)."),
  P(/^New time: (.+?) \(([\d,.]+) minutes\)\. The other party will be notified\.$/,
    "نیا وقت: {1} ({2} منٹ)۔ دوسرے فریق کو اطلاع دی جائے گی۔",
    "الوقت الجديد: {1} ({2} دقيقة). سيُبلَّغ الطرف الآخر.",
    "新时间：{1}（{2} 分钟）。将通知对方。",
    "Masa baharu: {1} ({2} minit). Pihak lain akan dimaklumkan."),
  P(/^That time is not available for this tutor \((.+?)\)\. Please choose another time\.$/,
    "یہ وقت اس استاد کے لیے دستیاب نہیں ({1})۔ براہ کرم دوسرا وقت چنیں۔",
    "هذا الوقت غير متاح لهذا المعلم ({1}). يرجى اختيار وقت آخر.",
    "该时间此导师不可用（{1}）。请选择其他时间。",
    "Masa itu tidak tersedia untuk tutor ini ({1}). Sila pilih masa lain."),
  P(/^File is too large \(max (.+?)\)\.$/, "فائل بہت بڑی ہے (زیادہ سے زیادہ {1})۔", "الملف كبير جدًا (الحد الأقصى {1}).", "文件过大（最大 {1}）。", "Fail terlalu besar (maksimum {1})."),
  P(/^File type (.+?) is not allowed here\. Allowed: (.+?)\.$/,
    "فائل قسم {1} یہاں اجازت نہیں۔ اجازت شدہ: {2}۔",
    "نوع الملف {1} غير مسموح هنا. المسموح: {2}.",
    "此处不允许文件类型 {1}。允许：{2}。",
    "Jenis fail {1} tidak dibenarkan di sini. Dibenarkan: {2}."),
  P(/^Not valid ISO country codes: (.+?)\. Fix them before saving — nothing was changed\.$/,
    "درست ISO ملکی کوڈ نہیں: {1}۔ محفوظ کرنے سے پہلے درست کریں — کچھ تبدیل نہیں ہوا۔",
    "رموز دول ISO غير صالحة: {1}. أصلحها قبل الحفظ — لم يتغير شيء.",
    "无效的 ISO 国家代码：{1}。保存前请修正——未做任何更改。",
    "Kod negara ISO tidak sah: {1}. Betulkan sebelum menyimpan — tiada apa diubah."),
  /* names / titles / taxonomy admin */
  P(/^Deleted "(.+?)"\.$/, "\"{1}\" حذف ہو گیا۔", "حُذف \"{1}\".", "已删除“{1}”。", "\"{1}\" dipadam."),
  P(/^Saved "(.+?)" \((.+?)\)\.$/, "\"{1}\" محفوظ ہو گیا ({2})۔", "حُفظ \"{1}\" ({2}).", "已保存“{1}”（{2}）。", "\"{1}\" disimpan ({2})."),
  P(/^"(.+?)" is active again\.$/, "\"{1}\" دوبارہ فعال ہو گیا۔", "\"{1}\" نشط مجددًا.", "“{1}”已重新启用。", "\"{1}\" aktif semula."),
  P(/^"(.+?)" deactivated: hidden from public lists and new selection; existing records unchanged\.$/,
    "\"{1}\" غیر فعال: عوامی فہرستوں اور نئے انتخاب سے چھپا؛ موجودہ ریکارڈ تبدیل نہیں ہوئے۔",
    "\"{1}\" عُطّل: مخفي من القوائم العامة والاختيار الجديد؛ والسجلات الحالية دون تغيير.",
    "“{1}”已停用：从公开列表与新选择中隐藏；现有记录不变。",
    "\"{1}\" dinyahaktifkan: tersembunyi daripada senarai awam dan pilihan baharu; rekod sedia ada tidak berubah."),
  P(/^"(.+?)" is in use \((.+?)\)\. Deactivating hides it from new selection but keeps existing records\. Continue\?$/,
    "\"{1}\" استعمال میں ہے ({2})۔ غیر فعال کرنے سے یہ نئے انتخاب سے چھپ جائے گا مگر موجودہ ریکارڈ رہیں گے۔ جاری رکھیں؟",
    "\"{1}\" قيد الاستخدام ({2}). التعطيل يخفيه من الاختيار الجديد لكنه يبقي السجلات الحالية. متابعة؟",
    "“{1}”正在使用（{2}）。停用会将其从新选择中隐藏，但保留现有记录。继续吗？",
    "\"{1}\" sedang digunakan ({2}). Penyahaktifan menyembunyikannya daripada pilihan baharu tetapi mengekalkan rekod sedia ada. Teruskan?"),
  P(/^Delete "(.+?)" permanently\? Type (.+?) to confirm\.$/,
    "\"{1}\" مستقل حذف کریں؟ تصدیق کے لیے {2} لکھیں۔",
    "حذف \"{1}\" نهائيًا؟ اكتب {2} للتأكيد.",
    "永久删除“{1}”？输入 {2} 确认。",
    "Padam \"{1}\" secara kekal? Taip {2} untuk sahkan."),
  P(/^Sunset (.+?)\? Old apps on it will be told to upgrade\.$/,
    "{1} بند کریں؟ اس پر پرانی ایپس کو اپ گریڈ کا کہا جائے گا۔",
    "إنهاء {1}؟ ستُبلَّغ التطبيقات القديمة عليه بالترقية.",
    "停用 {1}？使用它的旧应用将被告知升级。",
    "Tamatkan {1}? Aplikasi lama padanya akan diberitahu untuk naik taraf."),
  P(/^Saved \(policy v(.+?)\)\.$/, "محفوظ ہو گئی (پالیسی v{1})۔", "حُفظ (السياسة v{1}).", "已保存（政策 v{1}）。", "Disimpan (dasar v{1})."),
  P(/^Correction saved \(v(.+?)\)\. The requirement is back with an admin for review; it will be published only after approval\.$/,
    "تصحیح محفوظ ہو گئی (v{1})۔ ضرورت جائزے کے لیے ایڈمن کے پاس واپس ہے؛ صرف منظوری کے بعد شائع ہوگی۔",
    "حُفظ التصحيح (v{1}). عاد المتطلب إلى المشرف للمراجعة؛ ولن يُنشر إلا بعد الموافقة.",
    "修正已保存（v{1}）。需求已回到管理员处审核；仅在批准后发布。",
    "Pembetulan disimpan (v{1}). Keperluan kembali kepada admin untuk semakan; ia hanya diterbitkan selepas kelulusan."),
  P(/^Decision recorded\. Requirement is now (.+?); the owner was notified\.$/,
    "فیصلہ درج ہو گیا۔ ضرورت اب {1} ہے؛ مالک کو اطلاع دی گئی۔",
    "سُجل القرار. المتطلب الآن {1}؛ وأُبلغ المالك.",
    "决定已记录。需求现在为 {1}；已通知所有者。",
    "Keputusan direkodkan. Keperluan kini {1}; pemilik telah dimaklumkan.", { statusCapture: 1 }),
  P(/^Proposal sent for CEO decision; it expires (.+?)\. Nothing has changed yet\.$/,
    "تجویز سی ای او فیصلے کے لیے بھیجی گئی؛ اس کی میعاد {1} ختم ہوگی۔ ابھی کچھ تبدیل نہیں ہوا۔",
    "أُرسل الاقتراح لقرار الرئيس التنفيذي؛ وينتهي في {1}. لم يتغير شيء بعد.",
    "提案已发送供 CEO 决定；将于 {1} 到期。目前尚无任何变化。",
    "Cadangan dihantar untuk keputusan CEO; ia tamat pada {1}. Tiada apa berubah lagi."),
  P(/^You are accepting offer version (.+?)\. If the tutor changes the terms first, this will be refused so you can review the new terms\. No payment is taken; payments stay OFF\.$/,
    "آپ پیشکش ورژن {1} قبول کر رہے ہیں۔ اگر استاد پہلے شرائط بدل دے تو یہ مسترد ہو جائے گا تاکہ آپ نئی شرائط دیکھ سکیں۔ کوئی ادائیگی نہیں لی جاتی؛ ادائیگیاں بند رہتی ہیں۔",
    "أنت تقبل إصدار العرض {1}. إذا غيّر المعلم الشروط أولًا، سيُرفض هذا لتتمكن من مراجعة الشروط الجديدة. لا يُؤخذ أي دفع؛ وتبقى المدفوعات متوقفة.",
    "你正在接受报价版本 {1}。如果导师先更改条款，此操作将被拒绝，以便你查看新条款。不收取任何付款；付款保持关闭。",
    "Anda menerima tawaran versi {1}. Jika tutor menukar terma dahulu, ini akan ditolak supaya anda boleh menyemak terma baharu. Tiada bayaran diambil; bayaran kekal DITUTUP."),
  P(/^Revising offer version (.+?); saving creates a new version\.?$/,
    "پیشکش ورژن {1} میں تبدیلی؛ محفوظ کرنے سے نیا ورژن بنے گا۔",
    "مراجعة إصدار العرض {1}؛ والحفظ ينشئ إصدارًا جديدًا.",
    "正在修订报价版本 {1}；保存将创建新版本。",
    "Menyemak tawaran versi {1}; menyimpan mencipta versi baharu."),
  P(/^Accept version (.+?) \(no payment taken\)$/,
    "ورژن {1} قبول کریں (کوئی ادائیگی نہیں لی گئی)",
    "قبول الإصدار {1} (لم يُؤخذ أي دفع)",
    "接受版本 {1}（未收取付款）",
    "Terima versi {1} (tiada bayaran diambil)"),
  P(/^You are posting as a (.+?)\. Jobs appear on the public Jobs board \(subject, level, mode, place and budget only — never your contact details\)\. Approved tutors apply with offers; shortlist the applicants you like, then accept one to create a booking\.$/,
    "آپ {1} کے طور پر شائع کر رہے ہیں۔ کام عوامی Jobs بورڈ پر آتے ہیں (صرف مضمون، درجہ، طریقہ، جگہ اور بجٹ — رابطہ تفصیلات کبھی نہیں)۔ منظور شدہ استاد پیشکشوں سے درخواست دیتے ہیں؛ پسندیدہ درخواست گزار منتخب کریں، پھر ایک کو قبول کر کے بکنگ بنائیں۔",
    "أنت تنشر بصفتك {1}. تظهر المهام على لوحة المهام العامة (المادة والمستوى والطريقة والمكان والميزانية فقط — ولا تظهر بيانات اتصالك أبدًا). يتقدم المعلمون المعتمدون بعروض؛ اختر المتقدمين الذين يعجبونك، ثم اقبل واحدًا لإنشاء حجز.",
    "你正以 {1} 身份发布。需求会出现在公开需求板上（仅科目、水平、方式、地点与预算——绝不显示你的联系方式）。已批准导师以报价申请；筛选你喜欢的申请者，然后接受一位以创建预订。",
    "Anda menyiarkan sebagai {1}. Kerja muncul di papan Kerja awam (subjek, tahap, mod, tempat dan bajet sahaja — tidak pernah butiran hubungan anda). Tutor diluluskan memohon dengan tawaran; senarai pendek pemohon yang anda suka, kemudian terima satu untuk mencipta tempahan."),
  /* MFA / account */
  P(/^Protect your (.+?) account with Google Authenticator \(or Microsoft Authenticator \/ any TOTP app\)\. After setup, log in asks for your password and then a 6-digit code from the app\.$/,
    "Google Authenticator (یا Microsoft Authenticator / کوئی بھی TOTP app) سے اپنے {1} اکاؤنٹ کی حفاظت کریں۔ ترتیب کے بعد لاگ اِن پر پاس ورڈ کے بعد app کا 6 ہندسوں کا کوڈ بھی مانگا جائے گا۔",
    "احمِ حسابك في {1} باستخدام Google Authenticator (أو Microsoft Authenticator / أي تطبيق TOTP). بعد الإعداد، يطلب تسجيل الدخول كلمة المرور ثم رمزًا من 6 أرقام من التطبيق.",
    "使用 Google Authenticator（或 Microsoft Authenticator / 任何 TOTP 应用）保护你的 {1} 账户。设置后，登录会要求密码，然后要求应用中的 6 位代码。",
    "Lindungi akaun {1} anda dengan Google Authenticator (atau Microsoft Authenticator / mana-mana aplikasi TOTP). Selepas persediaan, log masuk meminta kata laluan anda dan kemudian kod 6 digit daripada aplikasi."),
  P(/^Enter the 6-digit code from Google Authenticator for your (.+?) account\. Your dashboard opens after this check\.$/,
    "اپنے {1} اکاؤنٹ کے لیے Google Authenticator کا 6 ہندسوں کا کوڈ لکھیں۔ اس جانچ کے بعد ڈیش بورڈ کھلے گا۔",
    "أدخل الرمز المكون من 6 أرقام من Google Authenticator لحسابك في {1}. تفتح لوحتك بعد هذا الفحص.",
    "输入 Google Authenticator 中你 {1} 账户的 6 位代码。此检查后将打开你的仪表板。",
    "Masukkan kod 6 digit daripada Google Authenticator untuk akaun {1} anda. Papan pemuka anda dibuka selepas semakan ini."),
  /* exports / downloads / pagination */
  P(/^Downloading page ([\d,.]+) of ([\d,.]+)…$/, "صفحہ {1} از {2} ڈاؤن لوڈ ہو رہا ہے…", "جارٍ تنزيل الصفحة {1} من {2}…", "正在下载第 {1} 页，共 {2} 页…", "Memuat turun halaman {1} daripada {2}…"),
  P(/^Page ([\d,.]+) of ([\d,.]+)$/, "صفحہ {1} از {2}", "الصفحة {1} من {2}", "第 {1} 页，共 {2} 页", "Halaman {1} daripada {2}"),
  P(/^Downloaded ([\d,.]+) rows \(truncated at the ([\d,.]+) cap of ([\d,.]+)\)\. This download was audit-logged\.$/,
    "{1} قطاریں ڈاؤن لوڈ ہوئیں ({3} میں سے {2} حد پر کٹی ہوئی)۔ یہ ڈاؤن لوڈ آڈٹ میں درج ہوا۔",
    "نُزّلت {1} صفوف (مقتطعة عند حد {2} من {3}). سُجل هذا التنزيل في التدقيق.",
    "已下载 {1} 行（在 {3} 中的 {2} 上限处截断）。此下载已记入审计日志。",
    "{1} baris dimuat turun (dipotong pada had {2} daripada {3}). Muat turun ini direkodkan dalam audit."),
  P(/^Downloaded ([\d,.]+) rows\. This download was audit-logged\.$/,
    "{1} قطاریں ڈاؤن لوڈ ہوئیں۔ یہ ڈاؤن لوڈ آڈٹ میں درج ہوا۔",
    "نُزّلت {1} صفوف. سُجل هذا التنزيل في التدقيق.",
    "已下载 {1} 行。此下载已记入审计日志。",
    "{1} baris dimuat turun. Muat turun ini direkodkan dalam audit."),
  P(/^Export job created for (.+?): ([\d,.]+) rows match, capped at ([\d,.]+)\. It processes in the background \(every 5 minutes(?:, or Process now below)?\) and expires (.+?)\.$/,
    "{1} کے لیے ایکسپورٹ جاب بن گئی: {2} قطاریں ملتی ہیں، حد {3}۔ یہ پس منظر میں چلے گی (ہر 5 منٹ) اور میعاد {4} ختم ہوگی۔",
    "أُنشئت مهمة تصدير لـ {1}: تطابق {2} صفوف، بحد أقصى {3}. تُعالج في الخلفية (كل 5 دقائق) وتنتهي في {4}.",
    "已为 {1} 创建导出任务：匹配 {2} 行，上限 {3}。它在后台处理（每 5 分钟），将于 {4} 到期。",
    "Kerja eksport dicipta untuk {1}: {2} baris sepadan, dihadkan pada {3}. Ia diproses di latar belakang (setiap 5 minit) dan tamat pada {4}."),
  P(/^Export job created for (.+?): ([\d,.]+) rows match\. It processes in the background \(every 5 minutes(?:, or Process now below)?\) and expires (.+?)\.$/,
    "{1} کے لیے ایکسپورٹ جاب بن گئی: {2} قطاریں ملتی ہیں۔ یہ پس منظر میں چلے گی (ہر 5 منٹ) اور میعاد {3} ختم ہوگی۔",
    "أُنشئت مهمة تصدير لـ {1}: تطابق {2} صفوف. تُعالج في الخلفية (كل 5 دقائق) وتنتهي في {3}.",
    "已为 {1} 创建导出任务：匹配 {2} 行。它在后台处理（每 5 分钟），将于 {3} 到期。",
    "Kerja eksport dicipta untuk {1}: {2} baris sepadan. Ia diproses di latar belakang (setiap 5 minit) dan tamat pada {3}."),
  P(/^\(truncated at the ([\d,.]+) cap of ([\d,.]+)\)$/, "({2} میں سے {1} حد پر کٹا ہوا)", "(مقتطع عند حد {1} من {2})", "（在 {2} 中的 {1} 上限处截断）", "(dipotong pada had {1} daripada {2})"),
  /* marketplace / moderation / ops */
  P(/^Open now: ([\d,.]+) job\(s\) — ([\d,.]+) from employers\/institutes, ([\d,.]+) from individual learners\. Institutes publicly listed: ([\d,.]+)\.$/,
    "ابھی کھلے: {1} کام — {2} آجروں/اداروں سے، {3} انفرادی طلبہ سے۔ عوامی درج ادارے: {4}۔",
    "مفتوحة الآن: {1} مهمة — {2} من أصحاب العمل/المعاهد، و{3} من متعلمين أفراد. المعاهد المدرجة علنًا: {4}.",
    "现在开放：{1} 个需求——{2} 个来自雇主/机构，{3} 个来自个人学员。公开列出的机构：{4}。",
    "Terbuka sekarang: {1} kerja — {2} daripada majikan/institut, {3} daripada pelajar individu. Institut disenaraikan secara awam: {4}."),
  P(/^Escalated ([\d,.]+) takedown\(s\), ([\d,.]+) counter-notice\(s\)\.$/,
    "{1} ٹیک ڈاؤن، {2} جوابی نوٹس بڑھا دیے گئے۔",
    "صُعّدت {1} إزالة و{2} إشعار مضاد.",
    "已升级 {1} 个下架、{2} 个反通知。",
    "{1} penurunan dan {2} notis balas dinaikkan."),
  P(/^([\d,.]+) abandoned\/expired object\(s\) queued for purge \(Storage API purge is setup_required\)\.$/,
    "{1} چھوڑی/میعاد ختم اشیاء ہٹانے کی قطار میں ہیں (Storage API ہٹانا setup_required ہے)۔",
    "{1} عناصر مهجورة/منتهية في انتظار الحذف (حذف Storage API يتطلب الإعداد).",
    "{1} 个已放弃/过期对象排队等待清除（Storage API 清除需要设置）。",
    "{1} objek terbiar/tamat tempoh beratur untuk dibersihkan (pembersihan Storage API memerlukan persediaan)."),
  P(/^Counter-notice\/appeal window ([\d,.]+) days; admin review SLA ([\d,.]+) hours; warning at ([\d,.]+) strikes, account suspension at ([\d,.]+) upheld takedowns within ([\d,.]+) days\. The resource stays suspended and blocked during counter-notice and appeal review\.$/,
    "جوابی نوٹس/اپیل مدت {1} دن؛ ایڈمن جائزہ SLA {2} گھنٹے؛ {3} اسٹرائکس پر انتباہ، {5} دن میں {4} برقرار ٹیک ڈاؤن پر اکاؤنٹ معطلی۔ وسیلہ جوابی نوٹس اور اپیل جائزے کے دوران معطل اور بند رہتا ہے۔",
    "نافذة الإشعار المضاد/الاستئناف {1} يوم؛ وSLA مراجعة المشرف {2} ساعة؛ والتحذير عند {3} إنذارات، وتعليق الحساب عند {4} إزالات مؤيدة خلال {5} يوم. يبقى المورد موقوفًا ومحظورًا أثناء مراجعة الإشعار المضاد والاستئناف.",
    "反通知/申诉窗口 {1} 天；管理员审核 SLA {2} 小时；{3} 次违规记次时警告，{5} 天内 {4} 次维持下架时暂停账户。资源在反通知与申诉审核期间保持暂停与屏蔽。",
    "Tempoh notis balas/rayuan {1} hari; SLA semakan admin {2} jam; amaran pada {3} amaran, penggantungan akaun pada {4} penurunan yang dikekalkan dalam {5} hari. Sumber kekal digantung dan disekat semasa semakan notis balas dan rayuan."),
  P(/^Waiting past expiry right now: ([\d,.]+) team invite\(s\), ([\d,.]+) ownership transfer\(s\)\. The next hourly run expires them, notifies the inviter\/owner\/recipient in-app, and writes an audit record\. Accepted invites and active members are never touched, and no payment is taken\.$/,
    "اس وقت میعاد گزرنے کے بعد منتظر: {1} ٹیم دعوتیں، {2} ملکیت منتقلیاں۔ اگلا گھنٹہ وار رن انہیں ختم کرے گا، دعوت دینے والے/مالک/وصول کنندہ کو ایپ میں اطلاع دے گا، اور آڈٹ ریکارڈ لکھے گا۔ قبول شدہ دعوتیں اور فعال ارکان کبھی متاثر نہیں ہوتے، اور کوئی ادائیگی نہیں لی جاتی۔",
    "في الانتظار بعد الانتهاء الآن: {1} دعوة فريق، و{2} نقل ملكية. سينهيها التشغيل الساعي التالي، ويُبلغ الداعي/المالك/المستلم داخل التطبيق، ويكتب سجل تدقيق. لا تُمس الدعوات المقبولة والأعضاء النشطون أبدًا، ولا يُؤخذ أي دفع.",
    "目前过期后等待中：{1} 个团队邀请、{2} 个所有权转移。下一次每小时运行将使其过期，在应用内通知邀请者/所有者/接收者，并写入审计记录。已接受的邀请与活跃成员绝不受影响，且不收取任何付款。",
    "Menunggu selepas tamat tempoh sekarang: {1} jemputan pasukan, {2} pemindahan pemilikan. Larian setiap jam seterusnya akan menamatkannya, memaklumkan penjemput/pemilik/penerima dalam aplikasi, dan menulis rekod audit. Jemputan diterima dan ahli aktif tidak pernah disentuh, dan tiada bayaran diambil."),
  P(/^Hourly sweep (.+?) UTC — (.+?)\.$/, "ہر گھنٹے خودکار صفائی {1} UTC — {2}۔", "المسح الساعي {1} UTC — {2}.", "每小时清理 {1} UTC — {2}。", "Sapuan setiap jam {1} UTC — {2}.", { statusCapture: 2 }),
  P(/^Check done: (.+?), action (.+?)\.$/, "جانچ مکمل: {1}، کارروائی {2}۔", "اكتمل الفحص: {1}، الإجراء {2}.", "检查完成：{1}，操作 {2}。", "Semakan selesai: {1}, tindakan {2}."),
  P(/^Verified run recorded\. Scheduler action: (.+?)\.$/, "تصدیق شدہ رن درج ہو گیا۔ شیڈیولر کارروائی: {1}۔", "سُجل التشغيل الموثق. إجراء المجدول: {1}.", "已记录验证运行。调度器操作：{1}。", "Larian disahkan direkodkan. Tindakan penjadual: {1}."),
  P(/^Settings saved\. Scheduler action: (.+?)\.$/, "ترتیبات محفوظ ہو گئیں۔ شیڈیولر کارروائی: {1}۔", "حُفظت الإعدادات. إجراء المجدول: {1}.", "设置已保存。调度器操作：{1}。", "Tetapan disimpan. Tindakan penjadual: {1}."),
  P(/^On, allowlist: employer jobs are public only in (.+?)\.$/,
    "آن، اجازت فہرست: آجر کی ملازمتیں صرف {1} میں عوامی ہیں۔",
    "مفعّل، قائمة السماح: مهام أصحاب العمل عامة فقط في {1}.",
    "已开启，白名单：雇主需求仅在 {1} 公开。",
    "Hidup, senarai benarkan: kerja majikan awam hanya di {1}."),
  P(/^On, blocklist: employer jobs are public everywhere except (.+?)\.$/,
    "آن، روک فہرست: آجر کی ملازمتیں {1} کے سوا ہر جگہ عوامی ہیں۔",
    "مفعّل، قائمة الحظر: مهام أصحاب العمل عامة في كل مكان عدا {1}.",
    "已开启，黑名单：雇主需求除 {1} 外处处公开。",
    "Hidup, senarai sekat: kerja majikan awam di mana-mana kecuali {1}."),
  P(/^Premium \((.+?)\)$/, "Premium ({1})", "Premium ({1})", "Premium（{1}）", "Premium ({1})"),
  P(/^([\d,.]+) buffer ([\d,.]+)\/([\d,.]+) min, capacity ([\d,.]+), daily ([\d,.]+)$/,
    "{1} بفر {2}/{3} منٹ، گنجائش {4}، روزانہ {5}",
    "{1} احتياطي {2}/{3} دقيقة، السعة {4}، يوميًا {5}",
    "{1} 缓冲 {2}/{3} 分钟，容量 {4}，每日 {5}",
    "{1} penimbal {2}/{3} minit, kapasiti {4}, harian {5}"),
  P(/^Defaults saved: buffer ([\d,.]+)\/([\d,.]+) min, capacity ([\d,.]+), daily ([\d,.]+)\.?$/,
    "ڈیفالٹ محفوظ: بفر {1}/{2} منٹ، گنجائش {3}، روزانہ {4}۔",
    "حُفظت الإعدادات الافتراضية: احتياطي {1}/{2} دقيقة، السعة {3}، يوميًا {4}.",
    "默认已保存：缓冲 {1}/{2} 分钟，容量 {3}，每日 {4}。",
    "Lalai disimpan: penimbal {1}/{2} minit, kapasiti {3}, harian {4}."),
  P(/^v(.+?) · base ([\d,.]+) · min ([\d,.]+) · max ([\d,.]+) · free ([\d,.]+) · (.+)$/,
    "v{1} · بنیاد {2} · کم {3} · زیادہ {4} · مفت {5} · {6}",
    "v{1} · الأساس {2} · الأدنى {3} · الأقصى {4} · مجاني {5} · {6}",
    "v{1} · 基础 {2} · 最低 {3} · 最高 {4} · 免费 {5} · {6}",
    "v{1} · asas {2} · min {3} · maks {4} · percuma {5} · {6}"),
  P(/^(.+?): grace ([\d,.]+), expired ([\d,.]+), cancelled ([\d,.]+)$/,
    "{1}: مہلت {2}، میعاد ختم {3}، منسوخ {4}",
    "{1}: سماح {2}، منتهي {3}، ملغي {4}",
    "{1}：宽限 {2}，已过期 {3}，已取消 {4}",
    "{1}: tangguh {2}, tamat tempoh {3}, dibatalkan {4}"),
  P(/^org (.+?) · staff (.+?)$/, "ادارہ {1} · عملہ {2}", "المنظمة {1} · الموظفون {2}", "机构 {1} · 员工 {2}", "Organisasi {1} · kakitangan {2}"),
  P(/^(.+?) · (.+?) · actor (.+?)$/, "{1} · {2} · کرنے والا {3}", "{1} · {2} · الفاعل {3}", "{1} · {2} · 操作者 {3}", "{1} · {2} · pelaku {3}"),
  P(/^· proposed (.+?)…$/, "· تجویز کردہ {1}…", "· المقترح {1}…", "· 建议 {1}…", "· dicadangkan {1}…"),
  P(/^Premium \((.+?)\) (.+)$/, "Premium ({1}) {2}", "Premium ({1}) {2}", "Premium（{1}）{2}", "Premium ({1}) {2}"),
  P(/^admin review SLA ([\d,.]+) hours;?$/, "ایڈمن جائزہ SLA {1} گھنٹے؛", "SLA مراجعة المشرف {1} ساعة؛", "管理员审核 SLA {1} 小时；", "SLA semakan admin {1} jam;"),
  P(/^Counter-notice\/appeal window ([\d,.]+) days;?$/, "جوابی نوٹس/اپیل مدت {1} دن؛", "نافذة الإشعار المضاد/الاستئناف {1} يوم؛", "反通知/申诉窗口 {1} 天；", "Tempoh notis balas/rayuan {1} hari;"),
  P(/^(.+?) — (.+?) · enabled: (.+?) · secret in Vault: (.+?) · replay window (.+?)s$/,
    "{1} — {2} · فعال: {3} · Vault میں راز: {4} · دوبارہ چلانے کی مدت {5} سیکنڈ",
    "{1} — {2} · مفعّل: {3} · السر في Vault: {4} · نافذة الإعادة {5} ثانية",
    "{1} — {2} · 已启用：{3} · Vault 中的密钥：{4} · 重放窗口 {5} 秒",
    "{1} — {2} · diaktifkan: {3} · rahsia dalam Vault: {4} · tempoh main semula {5}s"),
  P(/^📎 (.+?) · (.+?) KB · (.+?) · (.+?)$/, "📎 {1} · {2} KB · {3} · {4}", "📎 {1} · {2} KB · {3} · {4}", "📎 {1} · {2} KB · {3} · {4}", "📎 {1} · {2} KB · {3} · {4}", { statusCapture: 4 }),
  P(/^, capped at ([\d,.]+)$/, "، حد {1}", "، بحد أقصى {1}", "，上限 {1}", ", dihadkan pada {1}")
  ];

  const NUM = "[\\d][\\d,.]*";
  function renderPattern(pat, m, lang) {
    const tpl = pat.t[lang];
    if (!tpl) return null;
    for (let i = 1; i < m.length; i++) {
      if (m[i] != null && (m[i].length > 240 || /[\u0000]/.test(m[i]))) return null;
    }
    return tpl.replace(/\{(\d+)\}/g, (_, n) => {
      let v = m[Number(n)] == null ? "" : m[Number(n)];
      if (pat.opts.statusCapture === Number(n)) v = statusWord(v, lang) || v;
      return iso(v, lang);
    });
  }
  /* Translate one rendered string. ctx.statusish: parent looks like a
     status pill/badge, so a bare status word may be translated. Returns
     null when nothing matches (caller keeps English: safe fallback). */
  function translateText(raw, lang, ctx) {
    if (!raw || lang === "en" || !META[lang]) return null;
    const text = String(raw).trim().replace(/\s+/g, " ");
    if (!text || text.length > 4000) return null;
    if (META[lang][text] && META[lang][text] !== text) return META[lang][text];
    for (const pat of PATTERNS) {
      const m = pat.re.exec(text);
      if (m) { const out = renderPattern(pat, m, lang); if (out && out !== text) return out; }
    }
    let m;
    /* seats left/remaining */
    if ((m = new RegExp("^(" + NUM + ")\\s+seat(?:\\(s\\))?s?\\s+(?:left|remaining)\\.?$").exec(text))) {
      const w = { ur: "نشستیں باقی", ar: "مقاعد متبقية", zh: "剩余座位", ms: "tempat tinggal" }[lang];
      return iso(m[1], lang) + " " + w;
    }
    /* count + noun, optional trailing punctuation */
    if ((m = new RegExp("^(" + NUM + ")\\s+([A-Za-z][A-Za-z ()/]{0,40}?)([.!]?)$").exec(text))) {
      const w = nounWord(m[2], lang);
      if (w) return iso(m[1], lang) + " " + w + (m[3] ? (lang === "ur" ? "۔" : m[3]) : "");
    }
    /* count of count (+ optional noun) */
    if ((m = new RegExp("^(" + NUM + ")\\s+of\\s+(" + NUM + ")(?:\\s+([A-Za-z][A-Za-z ()]{0,30}?))?\\.?$").exec(text))) {
      const w = m[3] ? nounWord(m[3], lang) : null;
      if (!m[3] || w) {
        const of = { ur: "از", ar: "من", zh: "/", ms: "daripada" }[lang];
        return iso(m[1], lang) + " " + of + " " + iso(m[2], lang) + (w ? " " + w : "");
      }
    }
    /* ratio count/count noun (seats taken, progress) */
    if ((m = new RegExp("^(" + NUM + ")\\s*/\\s*(" + NUM + ")\\s+([A-Za-z][A-Za-z ()]{0,30}?)$").exec(text))) {
      const w = nounWord(m[3], lang);
      if (w) return iso(m[1], lang) + "/" + iso(m[2], lang) + " " + w;
    }
    /* Label: value (value may be a status, date or name) */
    if ((m = /^([A-Za-z][A-Za-z ]{0,24}):\s+(.+)$/.exec(text))) {
      const w = labelWord(m[1], lang);
      if (w && m[2].length <= 240) return w + ": " + iso(statusWord(m[2], lang) || m[2], lang);
    }
    if ((m = /^(ref|debit|credit|actual|expected)\s+(.+)$/i.exec(text))) {
      const w = labelWord(m[1], lang);
      if (w && m[2].length <= 240) return w + " " + iso(m[2], lang);
    }
    /* bare status value in a pill/badge, or snake_case status anywhere */
    if ((ctx && ctx.statusish) || /^[a-z]+(?:_[a-z]+)+$/.test(text)) {
      const w = statusWord(text, lang);
      if (w) return w;
    }
    /* known fragments inside a longer node (one pass, word-bounded) */
    const FRAG = [
      [/\bopening soon\b/i, { ur: "جلد کھلے گا", ar: "يُفتح قريبًا", zh: "即将开放", ms: "akan dibuka tidak lama lagi" }],
      [/\brecord only\b/i, { ur: "صرف ریکارڈ", ar: "سجل فقط", zh: "仅记录", ms: "rekod sahaja" }],
      [/\bsetup_required\b/, { ur: "ترتیب درکار ہے", ar: "الإعداد مطلوب", zh: "需要设置", ms: "persediaan diperlukan" }]
    ];
    for (const [re, words] of FRAG) {
      if (re.test(text) && words[lang]) return text.replace(re, words[lang]);
    }
    return null;
  }

  let translating = false;
  const seen = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  function translate36() {
    const lang = uiLang();
    if (lang === "en" || translating || typeof document === "undefined" || !document.body) return;
    translating = true;
    try {
      const titleOut = translateText(document.title, lang);
      if (titleOut) document.title = titleOut;
      /* Dynamic title/meta only: robots, canonical and hreflang are never
         touched, so noindex stays and no false alternate is claimed. */
      document.querySelectorAll(
        'meta[name="description"],meta[property="og:title"],meta[property="og:description"],' +
        'meta[name="twitter:title"],meta[name="twitter:description"]').forEach((el) => {
        const v = el.getAttribute("content");
        const out = v && translateText(v, lang);
        if (out) el.setAttribute("content", out);
      });
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walk.nextNode()) nodes.push(walk.currentNode);
      nodes.forEach((node) => {
        const raw = node.nodeValue;
        if (!raw || !raw.trim()) return;
        if (seen && seen.get(node) === raw) return;
        const parent = node.parentElement;
        if (!parent || /^(SCRIPT|STYLE|TEXTAREA|CODE)$/.test(parent.tagName)) return;
        if (parent.closest && parent.closest("[data-no-i18n],[contenteditable='true'],.ui-lang-select")) return;
        const cls = String(parent.className || "");
        const out = translateText(raw, lang, { statusish: /pill|badge|status|chip/.test(cls) });
        if (out) {
          const lead = (raw.match(/^\s*/) || [""])[0];
          const trail = (raw.match(/\s*$/) || [""])[0];
          node.nodeValue = lead + out + trail;
          if (seen) seen.set(node, node.nodeValue);
        } else if (seen) seen.set(node, raw);
      });
      document.querySelectorAll("[placeholder],[aria-label],[title]").forEach((el) => {
        ["placeholder", "aria-label", "title"].forEach((attr) => {
          const v = el.getAttribute(attr);
          const out = v && translateText(v, lang);
          if (out) el.setAttribute(attr, out);
        });
      });
    } finally { translating = false; }
  }
  if (typeof document !== "undefined" && typeof window !== "undefined") {
    let timer = null;
    const tick = () => { clearTimeout(timer); timer = setTimeout(translate36, 60); };
    window.addEventListener("hashchange", tick);
    window.addEventListener("popstate", tick);
    document.addEventListener("DOMContentLoaded", tick);
    const observe = () => {
      if (document.body) new MutationObserver(tick)
        .observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    if (document.body) observe();
    else document.addEventListener("DOMContentLoaded", observe);
    setTimeout(translate36, 100);
    setTimeout(translate36, 800);
    setTimeout(translate36, 2000);
    window.LerestaPhase36b = {
      patterns: PATTERNS.length, metaRows: META36.length,
      nouns: Object.keys(NOUNS).length, statuses: Object.keys(STATUS).length,
      translate: translate36, translateText
    };
  }
})();
