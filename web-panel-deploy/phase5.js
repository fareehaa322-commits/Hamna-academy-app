"use strict";
/* Phase 5 (2026-12-17): AR/ZH/MS translation +300 rows, WCAG/a11y fixes
   (labels, focus, keyboard, contrast, live region), performance (deferred
   scripts in index, Stripe lazy-loaded only when payments are enabled,
   lazy images, immutable cache for versioned assets), offer versions /
   revise / expiry, review edit+response+moderation, attendance dispute,
   requirement lifecycle, admin-reviewed deletion execution + retention.
   Payments OFF, home tuition OFF, verification fee OFF — unchanged.
   Backend: migration 0025_phase5.sql (Tuvio project only). */
(function () {
  const uiLang = () => {
    const l = localStorage.getItem("leresta-ui-lang") || "en";
    return ["en", "ur", "ar", "zh", "ms"].includes(l) ? l : "en";
  };
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const when = (iso) => { try { return new Date(iso).toLocaleString(uiLang(), { dateStyle: "medium", timeStyle: "short" }); } catch { return ""; } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const pageHead = (crumb, h1, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${crumb}</p>
    <h1>${h1}</h1><p class="lead">${lead}</p></div></section>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };

  /* Extra AR/ZH/MS dictionary, phase 5 batch: [EN, AR, ZH, MS]. */
  const ROWS5 = [
 [
  "Job description (private — approved tutors only)",
  "وصف الوظيفة (خاص — للمعلمين المعتمدين فقط)",
  "职位描述（私密——仅限已批准导师）",
  "Penerangan kerja (peribadi — tutor diluluskan sahaja)"
 ],
 [
  "Payment submitted — pending server confirmation.",
  "تم إرسال الدفع — بانتظار تأكيد الخادم.",
  "付款已提交——等待服务器确认。",
  "Pembayaran dihantar — menunggu pengesahan pelayan."
 ],
 [
  "Once payments are connected — they are not yet.",
  "عند توصيل المدفوعات — لم يتم بعد.",
  "支付接通后——目前尚未接通。",
  "Apabila pembayaran disambungkan — belum lagi."
 ],
 [
  "Search tutors, post requirements, book lessons.",
  "ابحث عن معلمين، انشر الطلبات، واحجز الدروس.",
  "搜索导师、发布需求、预订课程。",
  "Cari tutor, siarkan keperluan, tempah pelajaran."
 ],
 [
  "This institute has not listed its teachers yet.",
  "لم تُدرج هذه المؤسسة معلميها بعد.",
  "该机构尚未列出其教师。",
  "Institusi ini belum menyenaraikan gurunya."
 ],
 [
  "Your free offers are used. Each offer now costs",
  "انتهت عروضك المجانية. كل عرض الآن يكلف",
  "您的免费报价已用完。现在每次报价需",
  "Tawaran percuma anda habis. Setiap tawaran kini berharga"
 ],
 [
  "Open a tutor profile and tap Save as favourite.",
  "افتح ملف معلم واضغط حفظ كمفضل.",
  "打开导师资料并点按收藏。",
  "Buka profil tutor dan ketik Simpan sebagai kegemaran."
 ],
 [
  "Job posted. It is now on the public Jobs board.",
  "تم نشر الوظيفة. هي الآن على لوحة الوظائف العامة.",
  "职位已发布，现已在公开职位板上。",
  "Kerja disiarkan. Kini di papan Kerja awam."
 ],
 [
  "The institute and its owner are checked first.",
  "يتم فحص المؤسسة ومالكها أولًا.",
  "先审核机构及其所有者。",
  "Institusi dan pemiliknya disemak dahulu."
 ],
 [
  "Show this teacher (when institute is approved)",
  "إظهار هذا المعلم (عند اعتماد المؤسسة)",
  "显示此教师（机构获批后）",
  "Tunjuk guru ini (apabila institusi diluluskan)"
 ],
 [
  "Find a tutor free at a time (overlap matching)",
  "ابحث عن معلم متاح في وقت (مطابقة التداخل)",
  "查找某时间有空的导师（重叠匹配）",
  "Cari tutor lapang pada masa (padanan bertindih)"
 ],
 [
  "Only tutors and institutes can sell resources.",
  "فقط المعلمون والمؤسسات يمكنهم بيع الموارد.",
  "只有导师和机构可以出售资源。",
  "Hanya tutor dan institusi boleh menjual sumber."
 ],
 [
  "Lesson languages — select as many as you want",
  "لغات الدرس — اختر بقدر ما تريد",
  "授课语言——可选任意多项",
  "Bahasa pelajaran — pilih sebanyak yang anda mahu"
 ],
 [
  "Business settings saved. Payments remain OFF.",
  "تم حفظ إعدادات العمل. المدفوعات ما زالت متوقفة.",
  "业务设置已保存。支付仍关闭。",
  "Tetapan perniagaan disimpan. Pembayaran kekal MATI."
 ],
 [
  "Only manually approved institutes are listed.",
  "فقط المؤسسات المعتمدة يدويًا مدرجة.",
  "仅列出经人工批准的机构。",
  "Hanya institusi diluluskan manual disenaraikan."
 ],
 [
  "Search subject, teacher name or ID (LER-T-…)",
  "ابحث بالمادة أو اسم المعلم أو الرقم (LER-T-…)",
  "按科目、教师姓名或编号搜索（LER-T-…）",
  "Cari subjek, nama guru atau ID (LER-T-…)"
 ],
 [
  "Profile, documents, availability and offers.",
  "الملف والمستندات والتوفر والعروض.",
  "资料、文件、空闲时间和报价。",
  "Profil, dokumen, ketersediaan dan tawaran."
 ],
 [
  "Experience and education are not listed yet.",
  "الخبرة والتعليم غير مدرجين بعد.",
  "经验和学历尚未列出。",
  "Pengalaman dan pendidikan belum disenaraikan."
 ],
 [
  "Create the institute account (you are here).",
  "أنشئ حساب المؤسسة (أنت هنا).",
  "创建机构账户（您在此处）。",
  "Cipta akaun institusi (anda di sini)."
 ],
 [
  "Email notifications (start after SMTP setup)",
  "إشعارات البريد (تبدأ بعد إعداد SMTP)",
  "电子邮件通知（SMTP 设置后开始）",
  "Pemberitahuan e-mel (bermula selepas tetapan SMTP)"
 ],
 [
  "Documents stay private — only you and admin.",
  "المستندات تبقى خاصة — أنت والمشرف فقط.",
  "文件保持私密——仅您和管理员可见。",
  "Dokumen kekal peribadi — anda dan admin sahaja."
 ],
 [
  "free offers left — no points will be taken.",
  "عروض مجانية متبقية — لن تُؤخذ نقاط.",
  "剩余免费报价——不会扣除积分。",
  "tawaran percuma tinggal — tiada mata diambil."
 ],
 [
  "Your account, your bookings, your messages.",
  "حسابك وحجوزاتك ورسائلك.",
  "您的账户、预订和消息。",
  "Akaun, tempahan dan mesej anda."
 ],
 [
  "Teach the students who are looking for you",
  "علّم الطلاب الذين يبحثون عنك",
  "教正在寻找您的学生",
  "Ajar pelajar yang mencari anda"
 ],
 [
  "Nothing was saved unless the page says so.",
  "لم يُحفظ شيء ما لم تقل الصفحة ذلك.",
  "除非页面说明，否则未保存任何内容。",
  "Tiada apa disimpan melainkan halaman menyatakannya."
 ],
 [
  "Tick as many as apply — there is no limit.",
  "اختر بقدر ما ينطبق — لا حد.",
  "可选所有适用项——没有上限。",
  "Tanda sebanyak yang berkenaan — tiada had."
 ],
 [
  "Trial lesson offered (tutor decides terms)",
  "درس تجريبي معروض (المعلم يقرر الشروط)",
  "提供试听课（导师决定条件）",
  "Pelajaran percubaan ditawarkan (tutor tentukan syarat)"
 ],
 [
  "Institute registration / business document",
  "تسجيل المؤسسة / مستند العمل",
  "机构注册 / 营业文件",
  "Pendaftaran institusi / dokumen perniagaan"
 ],
 [
  "Languages — select as many as you teach in",
  "اللغات — اختر بقدر ما تدرّس بها",
  "语言——选择您授课的任意多项",
  "Bahasa — pilih sebanyak yang anda ajar"
 ],
 [
  "Preferred method (no account numbers here)",
  "الطريقة المفضلة (لا أرقام حساب هنا)",
  "首选方式（此处不要填账号）",
  "Kaedah pilihan (tiada nombor akaun di sini)"
 ],
 [
  "More interface languages are opening soon.",
  "لغات واجهة أخرى تفتح قريبًا.",
  "更多界面语言即将开放。",
  "Lebih banyak bahasa antara muka akan dibuka."
 ],
 [
  "Refund invalid/spam or unread after 7 days",
  "استرداد غير الصالح/المزعج أو غير المقروء بعد 7 أيام",
  "退还无效/垃圾或7天未读线索",
  "Bayar balik tidak sah/spam atau belum dibaca selepas 7 hari"
 ],
 [
  "No conversations linked to this child yet.",
  "لا محادثات مرتبطة بهذا الطفل بعد.",
  "尚无与此孩子关联的对话。",
  "Tiada perbualan dikaitkan dengan anak ini lagi."
 ],
 [
  "This page is for academy/company accounts.",
  "هذه الصفحة لحسابات الأكاديمية/الشركة.",
  "此页面适用于学院/公司账户。",
  "Halaman ini untuk akaun akademi/syarikat."
 ],
 [
  "No payments recorded for your account yet.",
  "لا مدفوعات مسجلة لحسابك بعد.",
  "您的账户尚无付款记录。",
  "Tiada pembayaran direkodkan untuk akaun anda lagi."
 ],
 [
  "Can I find tutors in different countries?",
  "هل يمكنني إيجاد معلمين في دول مختلفة؟",
  "我能找到不同国家的导师吗？",
  "Bolehkah saya cari tutor di negara berbeza?"
 ],
 [
  "From searching to learning, in four steps",
  "من البحث إلى التعلم، في أربع خطوات",
  "从搜索到学习，只需四步",
  "Daripada mencari kepada belajar, dalam empat langkah"
 ],
 [
  "See learner, tutor and institute journeys",
  "شاهد رحلات المتعلم والمعلم والمؤسسة",
  "查看学员、导师和机构流程",
  "Lihat perjalanan pelajar, tutor dan institusi"
 ],
 [
  "5. Featured (sponsored) — always labelled",
  "5. مميز (مدعوم) — موسوم دائمًا",
  "5. 精选（赞助）——始终标注",
  "5. Pilihan (ditaja) — sentiasa dilabel"
 ],
 [
  "Leresta ID number — search by this number",
  "رقم Leresta — ابحث بهذا الرقم",
  "Leresta 编号——按此编号搜索",
  "Nombor ID Leresta — cari dengan nombor ini"
 ],
 [
  "Only an approved listing can be promoted.",
  "فقط القائمة المعتمدة يمكن ترويجها.",
  "只有已批准的列表才能推广。",
  "Hanya penyenaraian diluluskan boleh dipromosikan."
 ],
 [
  "Marketplace lessons paid through Leresta:",
  "دروس السوق المدفوعة عبر Leresta:",
  "通过 Leresta 付款的市场课程：",
  "Pelajaran pasaran dibayar melalui Leresta:"
 ],
 [
  "Payout decision recorded. No money moved.",
  "تم تسجيل قرار الدفع. لم يتحرك مال.",
  "付款决定已记录。没有资金流动。",
  "Keputusan pembayaran direkodkan. Tiada wang bergerak."
 ],
 [
  "Premium Institute features (one per line)",
  "ميزات المؤسسة المميزة (واحدة في كل سطر)",
  "Premium 机构功能（每行一项）",
  "Ciri Institusi Premium (satu setiap baris)"
 ],
 [
  "A separate Quran academy, inside Leresta",
  "أكاديمية قرآن منفصلة، داخل Leresta",
  "Leresta 内独立的古兰经学院",
  "Akademi Quran berasingan, di dalam Leresta"
 ],
 [
  "Anything a tutor should know? (optional)",
  "أي شيء يجب أن يعرفه المعلم؟ (اختياري)",
  "导师需要知道什么吗？（可选）",
  "Apa-apa yang tutor perlu tahu? (pilihan)"
 ],
 [
  "Only the subject and level are required.",
  "فقط المادة والمستوى مطلوبان.",
  "只需科目和级别。",
  "Hanya subjek dan tahap diperlukan."
 ],
 [
  "No guaranteed students, leads or income.",
  "لا طلاب أو عملاء أو دخل مضمون.",
  "不保证学生、线索或收入。",
  "Tiada pelajar, prospek atau pendapatan dijamin."
 ],
 [
  "The Leresta service is not connected yet",
  "خدمة Leresta غير متصلة بعد",
  "Leresta 服务尚未连接",
  "Perkhidmatan Leresta belum disambungkan"
 ],
 [
  "Select at least one subject, or type it.",
  "اختر مادة واحدة على الأقل، أو اكتبها.",
  "至少选择一门科目，或自行输入。",
  "Pilih sekurang-kurangnya satu subjek, atau taip."
 ],
 [
  "Institute draft saved. It is not public.",
  "تم حفظ مسودة المؤسسة. ليست عامة.",
  "机构草稿已保存。尚未公开。",
  "Draf institusi disimpan. Ia tidak awam."
 ],
 [
  "No institute listings waiting for review",
  "لا قوائم مؤسسات بانتظار المراجعة",
  "没有等待审核的机构列表",
  "Tiada penyenaraian institusi menunggu semakan"
 ],
 [
  "separate profile, CEO / Super Admin only",
  "ملف منفصل، للرئيس التنفيذي / المشرف العام فقط",
  "独立资料，仅限 CEO / 超级管理员",
  "profil berasingan, CEO / Super Admin sahaja"
 ],
 [
  "Permissions — tick what this role may do",
  "الأذونات — اختر ما يمكن لهذا الدور فعله",
  "权限——勾选此角色可做的事",
  "Kebenaran — tanda apa peranan ini boleh buat"
 ],
 [
  "Signed in to the HAMNA payment system as",
  "مسجل الدخول إلى نظام دفع HAMNA باسم",
  "已登录 HAMNA 付款系统，账户为",
  "Log masuk ke sistem pembayaran HAMNA sebagai"
 ],
 [
  "Trust is a design decision, not a badge",
  "الثقة قرار تصميم، لا شارة",
  "信任是设计决策，不是徽章",
  "Kepercayaan ialah keputusan reka bentuk, bukan lencana"
 ],
 [
  "Your rate, your schedule, your subjects",
  "سعرك وجدولك وموادك",
  "您的价格、时间和科目",
  "Kadar, jadual dan subjek anda"
 ],
 [
  "Please add a subject and a level first.",
  "يرجى إضافة مادة ومستوى أولًا.",
  "请先添加科目和级别。",
  "Sila tambah subjek dan tahap dahulu."
 ],
 [
  "Identity and qualification both checked",
  "تم فحص الهوية والمؤهل معًا",
  "身份和资质均已核查",
  "Identiti dan kelayakan kedua-duanya disemak"
 ],
 [
  "not paid here — payments are not set up",
  "غير مدفوع هنا — المدفوعات غير معدة",
  "此处不付款——支付尚未设置",
  "tidak dibayar di sini — pembayaran belum disediakan"
 ],
 [
  "No verification documents uploaded yet.",
  "لا مستندات تحقق مرفوعة بعد.",
  "尚未上传验证文件。",
  "Tiada dokumen pengesahan dimuat naik lagi."
 ],
 [
  "for the tutor before any provider fees.",
  "للمعلم قبل أي رسوم مزود.",
  "在任何服务商费用之前归导师。",
  "untuk tutor sebelum sebarang fi penyedia."
 ],
 [
  "Grant Premium days (manual, no payment)",
  "منح أيام Premium (يدوي، بلا دفع)",
  "授予 Premium 天数（手动，无付款）",
  "Berikan hari Premium (manual, tiada pembayaran)"
 ],
 [
  "Checkout cancelled. No money was taken.",
  "أُلغي الدفع. لم يُؤخذ مال.",
  "结账已取消。没有扣款。",
  "Pembayaran dibatalkan. Tiada wang diambil."
 ],
 [
  "Can't find the right fit? Describe it.",
  "لا تجد المناسب؟ صِفه.",
  "找不到合适的？请描述。",
  "Tidak jumpa yang sesuai? Terangkannya."
 ],
 [
  "accept one offer, then book the lesson",
  "اقبل عرضًا واحدًا، ثم احجز الدرس",
  "接受一个报价，然后预订课程",
  "terima satu tawaran, kemudian tempah pelajaran"
 ],
 [
  "Schools and academies, listed properly",
  "المدارس والأكاديميات، مدرجة بشكل صحيح",
  "学校和学院，规范列出",
  "Sekolah dan akademi, disenaraikan dengan betul"
 ],
 [
  "Countries — select as many as you want",
  "الدول — اختر بقدر ما تريد",
  "国家——可选任意多项",
  "Negara — pilih sebanyak yang anda mahu"
 ],
 [
  "Manage a child's lessons and progress.",
  "إدارة دروس طفل وتقدمه.",
  "管理孩子的课程和进度。",
  "Urus pelajaran dan kemajuan anak."
 ],
 [
  "Free offers used; each offer now costs",
  "انتهت العروض المجانية؛ كل عرض الآن يكلف",
  "免费报价已用完；现在每次报价需",
  "Tawaran percuma habis; setiap tawaran kini berharga"
 ],
 [
  "Subjects — select as many as you teach",
  "المواد — اختر بقدر ما تدرّس",
  "科目——选择您教授的任意多项",
  "Subjek — pilih sebanyak yang anda ajar"
 ],
 [
  "Subjects — select as many as you offer",
  "المواد — اختر بقدر ما تقدم",
  "科目——选择您提供的任意多项",
  "Subjek — pilih sebanyak yang anda tawarkan"
 ],
 [
  "Earnings (agreed rates, not paid here)",
  "الأرباح (أسعار متفق عليها، غير مدفوعة هنا)",
  "收益（约定价格，不在此付款）",
  "Pendapatan (kadar dipersetujui, tidak dibayar di sini)"
 ],
 [
  "Real numbers from the Leresta database",
  "أرقام حقيقية من قاعدة بيانات Leresta",
  "来自 Leresta 数据库的真实数字",
  "Nombor sebenar daripada pangkalan data Leresta"
 ],
 [
  "Straight answers, including “not yet”",
  "إجابات صريحة، بما فيها «ليس بعد»",
  "坦诚回答，包括“尚未”",
  "Jawapan terus, termasuk “belum lagi”"
 ],
 [
  "Subjects — select as many as you want",
  "المواد — اختر بقدر ما تريد",
  "科目——可选任意多项",
  "Subjek — pilih sebanyak yang anda mahu"
 ],
 [
  "This tutor has not written a bio yet.",
  "لم يكتب هذا المعلم نبذة بعد.",
  "该导师尚未填写简介。",
  "Tutor ini belum menulis bio lagi."
 ],
 [
  "No messages in this conversation yet.",
  "لا رسائل في هذه المحادثة بعد.",
  "此对话尚无消息。",
  "Tiada mesej dalam perbualan ini lagi."
 ],
 [
  "Security — Google Authenticator (MFA)",
  "الأمان — Google Authenticator (MFA)",
  "安全——Google Authenticator (MFA)",
  "Keselamatan — Google Authenticator (MFA)"
 ],
 [
  "Points (credits) value — CEO editable",
  "قيمة النقاط (الرصيد) — قابلة لتعديل الرئيس",
  "积分价值——CEO 可编辑",
  "Nilai mata (kredit) — boleh diedit CEO"
 ],
 [
  "Premium Tutor features (one per line)",
  "ميزات المعلم المميز (واحدة في كل سطر)",
  "Premium 导师功能（每行一项）",
  "Ciri Tutor Premium (satu setiap baris)"
 ],
 [
  "No lessons booked for this child yet.",
  "لا دروس محجوزة لهذا الطفل بعد.",
  "尚未为此孩子预订课程。",
  "Tiada pelajaran ditempah untuk anak ini lagi."
 ],
 [
  "Plan not available yet — opening soon",
  "الخطة غير متاحة بعد — تفتح قريبًا",
  "该计划尚不可用——即将开放",
  "Pelan belum tersedia — akan dibuka"
 ],
 [
  "One place for every kind of learning",
  "مكان واحد لكل أنواع التعلم",
  "一处满足各种学习",
  "Satu tempat untuk semua jenis pembelajaran"
 ],
 [
  "Requirements matched to your profile",
  "طلبات مطابقة لملفك",
  "与您资料匹配的需求",
  "Keperluan sepadan dengan profil anda"
 ],
 [
  "Tick as many as you want — no limit.",
  "اختر بقدر ما تريد — لا حد.",
  "可选任意多项——没有上限。",
  "Tanda sebanyak yang anda mahu — tiada had."
 ],
 [
  "About your teaching (80+ characters)",
  "عن تدريسك (80+ حرفًا)",
  "关于您的教学（80字以上）",
  "Tentang pengajaran anda (80+ aksara)"
 ],
 [
  "Gender (optional, for search filter)",
  "الجنس (اختياري، لمرشح البحث)",
  "性别（可选，用于搜索筛选）",
  "Jantina (pilihan, untuk penapis carian)"
 ],
 [
  "No tutor profiles waiting for review",
  "لا ملفات معلمين بانتظار المراجعة",
  "没有等待审核的导师资料",
  "Tiada profil tutor menunggu semakan"
 ],
 [
  "Commission (only when payments open)",
  "العمولة (فقط عند فتح المدفوعات)",
  "佣金（仅支付开放后）",
  "Komisen (hanya apabila pembayaran dibuka)"
 ],
 [
  "published — daily posting for Google",
  "منشور — نشر يومي لجوجل",
  "已发布——每日发布供 Google 索引",
  "diterbitkan — penyiaran harian untuk Google"
 ],
 [
  "Search by Institute ID, name or city",
  "ابحث برقم المؤسسة أو الاسم أو المدينة",
  "按机构编号、名称或城市搜索",
  "Cari mengikut ID Institusi, nama atau bandar"
 ],
 [
  "Tutor ID (UUID from booking/profile)",
  "رقم المعلم (UUID من الحجز/الملف)",
  "导师编号（预订/资料中的 UUID）",
  "ID Tutor (UUID daripada tempahan/profil)"
 ],
 [
  "Verification expiring within 30 days",
  "تحقق ينتهي خلال 30 يومًا",
  "30天内到期的验证",
  "Pengesahan tamat dalam 30 hari"
 ],
 [
  "Enquiries and referrals in one list",
  "الاستفسارات والإحالات في قائمة واحدة",
  "咨询和推荐在一个列表中",
  "Pertanyaan dan rujukan dalam satu senarai"
 ],
 [
  "You see the price before you commit",
  "ترى السعر قبل أن تلتزم",
  "承诺前先看到价格",
  "Anda lihat harga sebelum berkomitmen"
 ],
 [
  "No tutor profiles are published yet",
  "لا ملفات معلمين منشورة بعد",
  "尚未发布导师资料",
  "Tiada profil tutor diterbitkan lagi"
 ],
 [
  "My child (I am the parent/guardian)",
  "طفلي (أنا الوالد/الوصي)",
  "我的孩子（我是家长/监护人）",
  "Anak saya (saya ibu bapa/penjaga)"
 ],
 [
  "Internal only — never a public role",
  "داخلي فقط — ليس دورًا عامًا أبدًا",
  "仅内部——绝非公开角色",
  "Dalaman sahaja — bukan peranan awam"
 ],
 [
  "Intro video (optional, helps trust)",
  "فيديو تعريفي (اختياري، يساعد الثقة)",
  "介绍视频（可选，有助于信任）",
  "Video pengenalan (pilihan, membantu kepercayaan)"
 ],
 [
  "Body * (blank line = new paragraph)",
  "النص * (سطر فارغ = فقرة جديدة)",
  "正文 *（空行 = 新段落）",
  "Isi * (baris kosong = perenggan baharu)"
 ],
 [
  "from tutors who match your filters",
  "من معلمين يطابقون مرشحاتك",
  "来自符合您筛选的导师",
  "daripada tutor yang sepadan penapis anda"
 ],
 [
  "Password * (at least 8 characters)",
  "كلمة المرور * (8 أحرف على الأقل)",
  "密码 *（至少8个字符）",
  "Kata laluan * (sekurang-kurangnya 8 aksara)"
 ],
 [
  "A review needs a completed booking",
  "المراجعة تحتاج حجزًا مكتملًا",
  "评价需要已完成的预订",
  "Ulasan memerlukan tempahan selesai"
 ],
 [
  "After that, one lead (offer) costs",
  "بعد ذلك، عميل واحد (عرض) يكلف",
  "之后，一个线索（报价）需",
  "Selepas itu, satu prospek (tawaran) berharga"
 ],
 [
  "This page belongs to your account.",
  "هذه الصفحة تخص حسابك.",
  "此页面属于您的账户。",
  "Halaman ini milik akaun anda."
 ],
 [
  "Buy Student Premium — USD 49/month",
  "شراء Premium للطالب — 49 دولارًا/شهر",
  "购买学生 Premium——49美元/月",
  "Beli Premium Pelajar — USD 49/bulan"
 ],
 [
  "Booking status timeline (preview)",
  "الجدول الزمني لحالة الحجز (معاينة)",
  "预订状态时间线（预览）",
  "Garis masa status tempahan (pratonton)"
 ],
 [
  "Search, or describe what you need",
  "ابحث، أو صِف ما تحتاج",
  "搜索，或描述您的需求",
  "Cari, atau terangkan keperluan anda"
 ],
 [
  "Schools, academies and institutes",
  "المدارس والأكاديميات والمؤسسات",
  "学校、学院和机构",
  "Sekolah, akademi dan institusi"
 ],
 [
  "Your Leresta account is suspended",
  "حساب Leresta الخاص بك موقوف",
  "您的 Leresta 账户已被暂停",
  "Akaun Leresta anda digantung"
 ],
 [
  "Completed lessons / profile views",
  "دروس مكتملة / مشاهدات الملف",
  "已完成课程 / 资料浏览",
  "Pelajaran selesai / tontonan profil"
 ],
 [
  "Why are you reporting this tutor?",
  "لماذا تبلغ عن هذا المعلم؟",
  "您为何举报此导师？",
  "Mengapa anda melaporkan tutor ini?"
 ],
 [
  "This requirement is not available",
  "هذا الطلب غير متاح",
  "此需求不可用",
  "Keperluan ini tidak tersedia"
 ],
 [
  "Profile saved. It stays approved.",
  "تم حفظ الملف. يبقى معتمدًا.",
  "资料已保存。仍保持批准状态。",
  "Profil disimpan. Ia kekal diluluskan."
 ],
 [
  "Premium membership — opening soon",
  "عضوية Premium — تفتح قريبًا",
  "Premium 会员——即将开放",
  "Keahlian Premium — akan dibuka"
 ],
 [
  "No settings rows could be loaded.",
  "تعذر تحميل صفوف الإعدادات.",
  "无法加载设置行。",
  "Tiada baris tetapan dapat dimuatkan."
 ],
 [
  "Subscription plans — CEO editable",
  "خطط الاشتراك — قابلة لتعديل الرئيس",
  "订阅计划——CEO 可编辑",
  "Pelan langganan — boleh diedit CEO"
 ],
 [
  "Points value & subscription plans",
  "قيمة النقاط وخطط الاشتراك",
  "积分价值与订阅计划",
  "Nilai mata & pelan langganan"
 ],
 [
  "Conversations visible to guardian",
  "محادثات مرئية للوصي",
  "监护人可见的对话",
  "Perbualan boleh dilihat penjaga"
 ],
 [
  "No tutor profile on this account.",
  "لا ملف معلم في هذا الحساب.",
  "此账户没有导师资料。",
  "Tiada profil tutor pada akaun ini."
 ],
 [
  "Reason (at least 10 characters) *",
  "السبب (10 أحرف على الأقل) *",
  "原因（至少10个字符）*",
  "Sebab (sekurang-kurangnya 10 aksara) *"
 ],
 [
  "Student class fee — HAMNA Academy",
  "رسوم دروس الطالب — أكاديمية HAMNA",
  "学生课程费——HAMNA 学院",
  "Yuran kelas pelajar — Akademi HAMNA"
 ],
 [
  "renewal will cancel at period end",
  "التجديد سيُلغى عند نهاية الفترة",
  "续订将在期满时取消",
  "pembaharuan akan dibatalkan pada akhir tempoh"
 ],
 [
  "Can I browse without an account?",
  "هل يمكنني التصفح بلا حساب؟",
  "我可以不用账户浏览吗？",
  "Bolehkah saya layari tanpa akaun?"
 ],
 [
  "e.g. Mathematics, Quran, English",
  "مثال: الرياضيات، القرآن، الإنجليزية",
  "例如：数学、古兰经、英语",
  "cth. Matematik, Quran, Bahasa Inggeris"
 ],
 [
  "Subjects, languages, intro video",
  "المواد واللغات والفيديو التعريفي",
  "科目、语言、介绍视频",
  "Subjek, bahasa, video pengenalan"
 ],
 [
  "What should the lessons achieve?",
  "ماذا يجب أن تحقق الدروس؟",
  "课程应达成什么目标？",
  "Apakah yang pelajaran patut capai?"
 ],
 [
  "No approved tutor profiles match",
  "لا ملفات معلمين معتمدة تطابق",
  "没有匹配的已批准导师资料",
  "Tiada profil tutor diluluskan sepadan"
 ],
 [
  "Not listed in the public profile",
  "غير مدرج في الملف العام",
  "未列在公开资料中",
  "Tidak disenaraikan dalam profil awam"
 ],
 [
  "Lesson start (your local time) *",
  "بداية الدرس (توقيتك المحلي) *",
  "课程开始（您的当地时间）*",
  "Mula pelajaran (masa tempatan anda) *"
 ],
 [
  "Proposed start (your local time)",
  "البداية المقترحة (توقيتك المحلي)",
  "建议开始时间（您的当地时间）",
  "Mula dicadangkan (masa tempatan anda)"
 ],
 [
  "Upcoming classes (reminder list)",
  "الدروس القادمة (قائمة التذكير)",
  "即将到来的课程（提醒列表）",
  "Kelas akan datang (senarai peringatan)"
 ],
 [
  "Verification documents (private)",
  "مستندات التحقق (خاصة)",
  "验证文件（私密）",
  "Dokumen pengesahan (peribadi)"
 ],
 [
  "create roles, assign permissions",
  "إنشاء أدوار وتعيين أذونات",
  "创建角色、分配权限",
  "cipta peranan, tetapkan kebenaran"
 ],
 [
  "accounts — change roles, suspend",
  "حسابات — تغيير الأدوار والإيقاف",
  "账户——更改角色、暂停",
  "akaun — tukar peranan, gantung"
 ],
 [
  "Slug (link) — empty = from title",
  "الرابط (Slug) — فارغ = من العنوان",
  "链接别名——留空 = 由标题生成",
  "Slug (pautan) — kosong = daripada tajuk"
 ],
 [
  "No document access recorded yet.",
  "لا وصول للمستندات مسجل بعد.",
  "尚无文件访问记录。",
  "Tiada akses dokumen direkodkan lagi."
 ],
 [
  "Recent client errors (sanitized)",
  "أخطاء عميل حديثة (منقحة)",
  "近期客户端错误（已脱敏）",
  "Ralat pelanggan terkini (disanitasi)"
 ],
 [
  "Book a time that suits you both",
  "احجز وقتًا يناسبكما",
  "预订适合双方的时间",
  "Tempah masa yang sesuai untuk anda berdua"
 ],
 [
  "subject, level, goal and budget",
  "المادة والمستوى والهدف والميزانية",
  "科目、级别、目标和预算",
  "subjek, tahap, matlamat dan bajet"
 ],
 [
  "Courses and tutors in one place",
  "الدورات والمعلمون في مكان واحد",
  "课程与导师一处汇聚",
  "Kursus dan tutor di satu tempat"
 ],
 [
  "No institutes are published yet",
  "لا مؤسسات منشورة بعد",
  "尚未发布机构",
  "Tiada institusi diterbitkan lagi"
 ],
 [
  "Register and build your profile",
  "سجّل وابنِ ملفك",
  "注册并建立您的资料",
  "Daftar dan bina profil anda"
 ],
 [
  "Receive enquiries and referrals",
  "تلقَّ الاستفسارات والإحالات",
  "接收咨询和推荐",
  "Terima pertanyaan dan rujukan"
 ],
 [
  "Start typing or write your city",
  "ابدأ الكتابة أو اكتب مدينتك",
  "开始输入或填写您的城市",
  "Mula menaip atau tulis bandar anda"
 ],
 [
  "Leresta classroom (coming soon)",
  "فصل Leresta (قريبًا)",
  "Leresta 教室（即将推出）",
  "Bilik darjah Leresta (akan datang)"
 ],
 [
  "This institute is not published",
  "هذه المؤسسة غير منشورة",
  "该机构未发布",
  "Institusi ini tidak diterbitkan"
 ],
 [
  "Accept offer and create booking",
  "قبول العرض وإنشاء حجز",
  "接受报价并创建预订",
  "Terima tawaran dan cipta tempahan"
 ],
 [
  "Promote this listing (Featured)",
  "ترويج هذه القائمة (مميز)",
  "推广此列表（精选）",
  "Promosikan penyenaraian ini (Pilihan)"
 ],
 [
  "days, always labelled Featured.",
  "أيام، موسومة دائمًا كمميز.",
  "天，始终标注为精选。",
  "hari, sentiasa dilabel Pilihan."
 ],
 [
  "Offers: first free, then points",
  "العروض: الأولى مجانية، ثم نقاط",
  "报价：先免费，然后积分",
  "Tawaran: percuma dahulu, kemudian mata"
 ],
 [
  "Premium Institute — monthly USD",
  "مؤسسة Premium — شهري بالدولار",
  "Premium 机构——每月美元",
  "Institusi Premium — bulanan USD"
 ],
 [
  "Grant free promotion (Featured)",
  "منح ترويج مجاني (مميز)",
  "授予免费推广（精选）",
  "Berikan promosi percuma (Pilihan)"
 ],
 [
  "No resources waiting for review",
  "لا موارد بانتظار المراجعة",
  "没有等待审核的资源",
  "Tiada sumber menunggu semakan"
 ],
 [
  "HAMNA teacher sign-in required.",
  "يلزم تسجيل دخول معلم HAMNA.",
  "需要 HAMNA 教师登录。",
  "Log masuk guru HAMNA diperlukan."
 ],
 [
  "Private documents stay private",
  "المستندات الخاصة تبقى خاصة",
  "私密文件保持私密",
  "Dokumen peribadi kekal peribadi"
 ],
 [
  "How Leresta is planned to work",
  "كيف خُطط لعمل Leresta",
  "Leresta 的计划运作方式",
  "Bagaimana Leresta dirancang berfungsi"
 ],
 [
  "reviews from completed lessons",
  "مراجعات من دروس مكتملة",
  "来自已完成课程的评价",
  "ulasan daripada pelajaran selesai"
 ],
 [
  "Photo, intro video & documents",
  "الصورة والفيديو التعريفي والمستندات",
  "照片、介绍视频和文件",
  "Foto, video pengenalan & dokumen"
 ],
 [
  "What happened in the lesson? *",
  "ماذا حدث في الدرس؟ *",
  "课上发生了什么？*",
  "Apa berlaku dalam pelajaran? *"
 ],
 [
  "Subscription plans — Institute",
  "خطط الاشتراك — المؤسسة",
  "订阅计划——机构",
  "Pelan langganan — Institusi"
 ],
 [
  "Checking authenticator status…",
  "فحص حالة المصادقة…",
  "正在检查验证器状态…",
  "Menyemak status pengesah…"
 ],
 [
  "Premium Institute — yearly USD",
  "مؤسسة Premium — سنوي بالدولار",
  "Premium 机构——每年美元",
  "Institusi Premium — tahunan USD"
 ],
 [
  "Make-up class or refund/credit",
  "درس تعويضي أو استرداد/رصيد",
  "补课或退款/积分",
  "Kelas ganti atau bayaran balik/kredit"
 ],
 [
  "Grant credits / free promotion",
  "منح رصيد / ترويج مجاني",
  "授予积分 / 免费推广",
  "Berikan kredit / promosi percuma"
 ],
 [
  "Country code (e.g. PK, GB, US)",
  "رمز الدولة (مثال PK, GB, US)",
  "国家代码（例如 PK、GB、US）",
  "Kod negara (cth. PK, GB, US)"
 ],
 [
  "Guardian-visible conversations",
  "محادثات مرئية للوصي",
  "监护人可见对话",
  "Perbualan boleh dilihat penjaga"
 ],
 [
  "Sign in to pay (HAMNA account)",
  "سجّل الدخول للدفع (حساب HAMNA)",
  "登录付款（HAMNA 账户）",
  "Log masuk untuk bayar (akaun HAMNA)"
 ],
 [
  "Student Premium — USD 49/month",
  "Premium للطالب — 49 دولارًا/شهر",
  "学生 Premium——49美元/月",
  "Premium Pelajar — USD 49/bulan"
 ],
 [
  "Qualification check completed",
  "اكتمل فحص المؤهل",
  "资质核查已完成",
  "Semakan kelayakan selesai"
 ],
 [
  "Get paid through the platform",
  "احصل على الدفع عبر المنصة",
  "通过平台收款",
  "Dibayar melalui platform"
 ],
 [
  "Track admissions and payments",
  "تتبع القبول والمدفوعات",
  "跟踪招生和付款",
  "Jejak kemasukan dan pembayaran"
 ],
 [
  "Time zone (auto from country)",
  "المنطقة الزمنية (تلقائي من الدولة)",
  "时区（根据国家自动）",
  "Zon masa (auto daripada negara)"
 ],
 [
  "This profile is not published",
  "هذا الملف غير منشور",
  "此资料未发布",
  "Profil ini tidak diterbitkan"
 ],
 [
  "None recorded on this profile",
  "لا شيء مسجل في هذا الملف",
  "此资料无记录",
  "Tiada direkodkan pada profil ini"
 ],
 [
  "e.g. 1-to-1, group, exam prep",
  "مثال: فردي، مجموعة، تحضير امتحان",
  "例如：一对一、小组、考试准备",
  "cth. 1-ke-1, kumpulan, persediaan peperiksaan"
 ],
 [
  "Open my public institute page",
  "افتح صفحة مؤسستي العامة",
  "打开我的机构公开页",
  "Buka halaman institusi awam saya"
 ],
 [
  "What it costs — plain numbers",
  "ما التكلفة — أرقام واضحة",
  "费用多少——明码标价",
  "Berapa kosnya — nombor jelas"
 ],
 [
  "Claim today's 10 free credits",
  "طالب بـ10 أرصدة مجانية اليوم",
  "领取今日10免费积分",
  "Tuntut 10 kredit percuma hari ini"
 ],
 [
  "This article is not published",
  "هذا المقال غير منشور",
  "此文章未发布",
  "Artikel ini tidak diterbitkan"
 ],
 [
  "Private — only you and admin.",
  "خاص — أنت والمشرف فقط.",
  "私密——仅您和管理员。",
  "Peribadi — anda dan admin sahaja."
 ],
 [
  "Verification, pause & appeals",
  "التحقق والإيقاف والطعون",
  "验证、暂停与申诉",
  "Pengesahan, jeda & rayuan"
 ],
 [
  "CEO metrics & finance control",
  "مقاييس الرئيس والتحكم المالي",
  "CEO 指标与财务控制",
  "Metrik CEO & kawalan kewangan"
 ],
 [
  "File (PDF/image/zip, private)",
  "ملف (PDF/صورة/zip، خاص)",
  "文件（PDF/图片/zip，私密）",
  "Fail (PDF/imej/zip, peribadi)"
 ],
 [
  "Private note (only you/admin)",
  "ملاحظة خاصة (أنت/المشرف فقط)",
  "私密备注（仅您/管理员）",
  "Nota peribadi (anda/admin sahaja)"
 ],
 [
  "Only approved profiles shown",
  "فقط الملفات المعتمدة معروضة",
  "仅显示已批准资料",
  "Hanya profil diluluskan ditunjuk"
 ],
 [
  "Read the trust & safety plan",
  "اقرأ خطة الثقة والسلامة",
  "阅读信任与安全计划",
  "Baca pelan kepercayaan & keselamatan"
 ],
 [
  "e.g. Lahore, London, Toronto",
  "مثال: لاهور، لندن، تورونتو",
  "例如：拉合尔、伦敦、多伦多",
  "cth. Lahore, London, Toronto"
 ],
 [
  "Budget per lesson (optional)",
  "الميزانية لكل درس (اختياري)",
  "每节课预算（可选）",
  "Bajet setiap pelajaran (pilihan)"
 ],
 [
  "Respond to real requirements",
  "استجب لطلبات حقيقية",
  "回应真实需求",
  "Balas keperluan sebenar"
 ],
 [
  "Sign up and submit documents",
  "سجّل وأرسل المستندات",
  "注册并提交文件",
  "Daftar dan hantar dokumen"
 ],
 [
  "Registration is not open yet",
  "التسجيل غير مفتوح بعد",
  "注册尚未开放",
  "Pendaftaran belum dibuka lagi"
 ],
 [
  "Home tuition is not open yet",
  "التعليم المنزلي غير مفتوح بعد",
  "家教尚未开放",
  "Tuisyen di rumah belum dibuka lagi"
 ],
 [
  "Countries taught / time zone",
  "دول التدريس / المنطقة الزمنية",
  "授课国家 / 时区",
  "Negara diajar / zon masa"
 ],
 [
  "Reviews could not be loaded.",
  "تعذر تحميل المراجعات.",
  "无法加载评价。",
  "Ulasan tidak dapat dimuatkan."
 ],
 [
  "No approved institutes match",
  "لا مؤسسات معتمدة تطابق",
  "没有匹配的已批准机构",
  "Tiada institusi diluluskan sepadan"
 ],
 [
  "At least one lesson language",
  "لغة درس واحدة على الأقل",
  "至少一种授课语言",
  "Sekurang-kurangnya satu bahasa pelajaran"
 ],
 [
  "Level for the subjects below",
  "المستوى للمواد أدناه",
  "以下科目的级别",
  "Tahap untuk subjek di bawah"
 ],
 [
  "Profile photo (JPG/PNG/WebP)",
  "صورة الملف (JPG/PNG/WebP)",
  "资料照片（JPG/PNG/WebP）",
  "Foto profil (JPG/PNG/WebP)"
 ],
 [
  "Private contact (admin only)",
  "تواصل خاص (المشرف فقط)",
  "私密联系方式（仅管理员）",
  "Hubungan peribadi (admin sahaja)"
 ],
 [
  "offers after your free ones.",
  "عروض بعد عروضك المجانية.",
  "免费报价之后的报价。",
  "tawaran selepas tawaran percuma anda."
 ],
 [
  "Completed lessons (as tutor)",
  "دروس مكتملة (كمعلم)",
  "已完成课程（作为导师）",
  "Pelajaran selesai (sebagai tutor)"
 ],
 [
  "e.g. bank transfer, Payoneer",
  "مثال: تحويل بنكي، Payoneer",
  "例如：银行转账、Payoneer",
  "cth. pindahan bank, Payoneer"
 ],
 [
  "Open document (private link)",
  "فتح المستند (رابط خاص)",
  "打开文件（私密链接）",
  "Buka dokumen (pautan peribadi)"
 ],
 [
  "Credits per offer after that",
  "رصيد لكل عرض بعد ذلك",
  "之后每次报价的积分",
  "Kredit setiap tawaran selepas itu"
 ],
 [
  "Credits granted. Balance now",
  "تم منح الرصيد. الرصيد الآن",
  "积分已授予。当前余额",
  "Kredit diberikan. Baki kini"
 ],
 [
  "Excerpt (Google description)",
  "المقتطف (وصف جوجل)",
  "摘要（Google 描述）",
  "Petikan (penerangan Google)"
 ],
 [
  "No post published today yet.",
  "لا منشور منشور اليوم بعد.",
  "今天尚未发布文章。",
  "Tiada siaran diterbitkan hari ini lagi."
 ],
 [
  "Lessons, homework & progress",
  "الدروس والواجب والتقدم",
  "课程、作业与进度",
  "Pelajaran, kerja rumah & kemajuan"
 ],
 [
  "Add homework / progress note",
  "إضافة واجب / ملاحظة تقدم",
  "添加作业 / 进度备注",
  "Tambah kerja rumah / nota kemajuan"
 ],
 [
  "Replace teacher on a booking",
  "استبدال المعلم في حجز",
  "更换预订的教师",
  "Ganti guru pada tempahan"
 ],
 [
  "Schedule & recurring lessons",
  "الجدول والدروس المتكررة",
  "时间表与重复课程",
  "Jadual & pelajaran berulang"
 ],
 [
  "succeeded (server-confirmed)",
  "نجح (مؤكد من الخادم)",
  "成功（服务器已确认）",
  "berjaya (disahkan pelayan)"
 ],
 [
  "Service not configured yet.",
  "الخدمة غير معدة بعد.",
  "服务尚未配置。",
  "Perkhidmatan belum disediakan lagi."
 ],
 [
  "Compare profiles and offers",
  "قارن الملفات والعروض",
  "比较资料和报价",
  "Bandingkan profil dan tawaran"
 ],
 [
  "Learn, then review honestly",
  "تعلّم، ثم راجع بصدق",
  "学习，然后诚实评价",
  "Belajar, kemudian ulas dengan jujur"
 ],
 [
  "International Quran Academy",
  "الأكاديمية الدولية للقرآن",
  "国际古兰经学院",
  "Akademi Quran Antarabangsa"
 ],
 [
  "Standard · 4 classes / week",
  "قياسي · 4 دروس / أسبوع",
  "标准 · 每周4节课",
  "Standard · 4 kelas / minggu"
 ],
 [
  "Nothing has been published.",
  "لم يُنشر شيء.",
  "尚未发布任何内容。",
  "Tiada apa diterbitkan."
 ],
 [
  "Identity and qualifications",
  "الهوية والمؤهلات",
  "身份与资质",
  "Identiti dan kelayakan"
 ],
 [
  "Child safety & safeguarding",
  "سلامة الطفل وحمايته",
  "儿童安全与保护",
  "Keselamatan & perlindungan kanak-kanak"
 ],
 [
  "We could not find that page",
  "لم نتمكن من إيجاد تلك الصفحة",
  "我们找不到该页面",
  "Kami tidak jumpa halaman itu"
 ],
 [
  "Payments are not set up yet",
  "المدفوعات غير معدة بعد",
  "支付尚未设置",
  "Pembayaran belum disediakan lagi"
 ],
 [
  "Not offered on this profile",
  "غير معروض في هذا الملف",
  "此资料未提供",
  "Tidak ditawarkan pada profil ini"
 ],
 [
  "No description written yet.",
  "لا وصف مكتوب بعد.",
  "尚未填写描述。",
  "Tiada penerangan ditulis lagi."
 ],
 [
  "Points value & subscription",
  "قيمة النقاط والاشتراك",
  "积分价值与订阅",
  "Nilai mata & langganan"
 ],
 [
  "Open my public teacher page",
  "افتح صفحة معلمي العامة",
  "打开我的教师公开页",
  "Buka halaman guru awam saya"
 ],
 [
  "Teaching experience details",
  "تفاصيل خبرة التدريس",
  "教学经验详情",
  "Butiran pengalaman mengajar"
 ],
 [
  "Private lesson link (https)",
  "رابط درس خاص (https)",
  "私密课程链接 (https)",
  "Pautan pelajaran peribadi (https)"
 ],
 [
  "How an institute works here",
  "كيف تعمل المؤسسة هنا",
  "机构在此如何运作",
  "Bagaimana institusi berfungsi di sini"
 ],
 [
  "Reason / note for institute",
  "السبب / ملاحظة للمؤسسة",
  "原因 / 给机构的备注",
  "Sebab / nota untuk institusi"
 ],
 [
  "Premium Tutor — monthly USD",
  "معلم Premium — شهري بالدولار",
  "Premium 导师——每月美元",
  "Tutor Premium — bulanan USD"
 ],
 [
  "Credits per lead after free",
  "رصيد لكل عميل بعد المجاني",
  "免费后每个线索的积分",
  "Kredit setiap prospek selepas percuma"
 ],
 [
  "Cancellation notice (hours)",
  "إشعار الإلغاء (ساعات)",
  "取消通知（小时）",
  "Notis pembatalan (jam)"
 ],
 [
  "OFF — payments opening soon",
  "متوقف — المدفوعات تفتح قريبًا",
  "关闭——支付即将开放",
  "MATI — pembayaran akan dibuka"
 ],
 [
  "paused (hidden from search)",
  "موقوف مؤقتًا (مخفي من البحث)",
  "已暂停（搜索中隐藏）",
  "dijeda (tersembunyi daripada carian)"
 ],
 [
  "Replace (history preserved)",
  "استبدال (يُحفظ السجل)",
  "更换（保留历史）",
  "Ganti (sejarah dikekalkan)"
 ],
 [
  "pending — not confirmed yet",
  "قيد الانتظار — غير مؤكد بعد",
  "待处理——尚未确认",
  "menunggu — belum disahkan lagi"
 ],
 [
  "What do you want to learn?",
  "ماذا تريد أن تتعلم؟",
  "您想学什么？",
  "Apa yang anda mahu belajar?"
 ],
 [
  "Manually approved at first",
  "معتمد يدويًا في البداية",
  "初期人工批准",
  "Diluluskan manual pada mulanya"
 ],
 [
  "Checks labelled separately",
  "فحوص موسومة بشكل منفصل",
  "核查分别标注",
  "Semakan dilabel berasingan"
 ],
 [
  "Your time zone, your hours",
  "منطقتك الزمنية وساعاتك",
  "您的时区，您的时间",
  "Zon masa anda, jam anda"
 ],
 [
  "Premium · 5 classes / week",
  "Premium · 5 دروس / أسبوع",
  "Premium · 每周5节课",
  "Premium · 5 kelas / minggu"
 ],
 [
  "Post a requirement instead",
  "انشر طلبًا بدلًا من ذلك",
  "改为发布需求",
  "Siarkan keperluan sebaliknya"
 ],
 [
  "Blog posts (daily posting)",
  "منشورات المدونة (نشر يومي)",
  "博客文章（每日发布）",
  "Siaran blog (penyiaran harian)"
 ],
 [
  "Contact number * (private)",
  "رقم التواصل * (خاص)",
  "联系电话 *（私密）",
  "Nombor hubungan * (peribadi)"
 ],
 [
  "Email for password reset *",
  "بريد إعادة تعيين كلمة المرور *",
  "密码重置邮箱 *",
  "E-mel untuk set semula kata laluan *"
 ],
 [
  "What this teacher has done",
  "ما فعله هذا المعلم",
  "该教师的经历",
  "Apa yang guru ini telah buat"
 ],
 [
  "Documents checked by admin",
  "مستندات فحصها المشرف",
  "管理员已核查文件",
  "Dokumen disemak oleh admin"
 ],
 [
  "No open requirements match",
  "لا طلبات مفتوحة تطابق",
  "没有匹配的开放需求",
  "Tiada keperluan terbuka sepadan"
 ],
 [
  "e.g. children 5-12, adults",
  "مثال: أطفال 5-12، بالغون",
  "例如：5-12岁儿童、成人",
  "cth. kanak-kanak 5-12, dewasa"
 ],
 [
  "Intro video (MP4/WebM/MOV)",
  "فيديو تعريفي (MP4/WebM/MOV)",
  "介绍视频 (MP4/WebM/MOV)",
  "Video pengenalan (MP4/WebM/MOV)"
 ],
 [
  "No documents uploaded yet.",
  "لا مستندات مرفوعة بعد.",
  "尚未上传文件。",
  "Tiada dokumen dimuat naik lagi."
 ],
 [
  "Every account starts here.",
  "كل حساب يبدأ هنا.",
  "每个账户从这里开始。",
  "Setiap akaun bermula di sini."
 ],
 [
  "Subscription plans — Tutor",
  "خطط الاشتراك — المعلم",
  "订阅计划——导师",
  "Pelan langganan — Tutor"
 ],
 [
  "Buy credits — opening soon",
  "شراء رصيد — يفتح قريبًا",
  "购买积分——即将开放",
  "Beli kredit — akan dibuka"
 ],
 [
  "Country / city / time zone",
  "الدولة / المدينة / المنطقة الزمنية",
  "国家 / 城市 / 时区",
  "Negara / bandar / zon masa"
 ],
 [
  "System / platform settings",
  "إعدادات النظام / المنصة",
  "系统 / 平台设置",
  "Tetapan sistem / platform"
 ],
 [
  "Promotion (Featured) price",
  "سعر الترويج (مميز)",
  "推广（精选）价格",
  "Harga promosi (Pilihan)"
 ],
 [
  "Premium Tutor — yearly USD",
  "معلم Premium — سنوي بالدولار",
  "Premium 导师——每年美元",
  "Tutor Premium — tahunan USD"
 ],
 [
  "HAMNA academy commission %",
  "عمولة أكاديمية HAMNA %",
  "HAMNA 学院佣金 %",
  "Komisen akademi HAMNA %"
 ],
 [
  "Cover image URL (optional)",
  "رابط صورة الغلاف (اختياري)",
  "封面图片链接（可选）",
  "URL imej muka depan (pilihan)"
 ],
 [
  "Subjects (comma separated)",
  "المواد (مفصولة بفواصل)",
  "科目（逗号分隔）",
  "Subjek (dipisahkan koma)"
 ],
 [
  "Buy Premium — opening soon",
  "شراء Premium — يفتح قريبًا",
  "购买 Premium——即将开放",
  "Beli Premium — akan dibuka"
 ],
 [
  "Sign out of HAMNA payments",
  "تسجيل الخروج من مدفوعات HAMNA",
  "退出 HAMNA 付款",
  "Log keluar pembayaran HAMNA"
 ],
 [
  "How much do lessons cost?",
  "كم تكلفة الدروس؟",
  "课程费用多少？",
  "Berapa kos pelajaran?"
 ],
 [
  "Can children use Leresta?",
  "هل يمكن للأطفال استخدام Leresta؟",
  "儿童可以使用 Leresta 吗？",
  "Bolehkah kanak-kanak guna Leresta?"
 ],
 [
  "Checked before publishing",
  "يُفحص قبل النشر",
  "发布前核查",
  "Disemak sebelum diterbitkan"
 ],
 [
  "Reviews from real lessons",
  "مراجعات من دروس حقيقية",
  "来自真实课程的评价",
  "Ulasan daripada pelajaran sebenar"
 ],
 [
  "Offers you choose to send",
  "عروض تختار إرسالها",
  "您选择发送的报价",
  "Tawaran yang anda pilih untuk hantar"
 ],
 [
  "Search without an account",
  "ابحث بلا حساب",
  "不用账户搜索",
  "Cari tanpa akaun"
 ],
 [
  "Teach, complete, get paid",
  "علّم وأكمل واحصل على الدفع",
  "教学、完成、收款",
  "Ajar, selesai, dibayar"
 ],
 [
  "Publish approved profiles",
  "نشر الملفات المعتمدة",
  "发布已批准资料",
  "Terbitkan profil diluluskan"
 ],
 [
  "How will you use Leresta?",
  "كيف ستستخدم Leresta؟",
  "您将如何使用 Leresta？",
  "Bagaimana anda akan guna Leresta?"
 ],
 [
  "No account can log in yet",
  "لا حساب يمكنه الدخول بعد",
  "尚无账户可登录",
  "Tiada akaun boleh log masuk lagi"
 ],
 [
  "No requirements or offers",
  "لا طلبات أو عروض",
  "没有需求或报价",
  "Tiada keperluan atau tawaran"
 ],
 [
  "Grant credits / promotion",
  "منح رصيد / ترويج",
  "授予积分 / 推广",
  "Berikan kredit / promosi"
 ],
 [
  "Suspend / unsuspend users",
  "إيقاف / إلغاء إيقاف المستخدمين",
  "暂停 / 取消暂停用户",
  "Gantung / nyahgantung pengguna"
 ],
 [
  "Open teacher ID / profile",
  "فتح رقم / ملف المعلم",
  "打开教师编号 / 资料",
  "Buka ID / profil guru"
 ],
 [
  "Articles are coming soon.",
  "المقالات قادمة قريبًا.",
  "文章即将推出。",
  "Artikel akan datang."
 ],
 [
  "years teaching experience",
  "سنوات خبرة تدريس",
  "年教学经验",
  "tahun pengalaman mengajar"
 ],
 [
  "Age groups / lesson types",
  "الفئات العمرية / أنواع الدروس",
  "年龄组 / 课程类型",
  "Kumpulan umur / jenis pelajaran"
 ],
 [
  "Start (your local time) *",
  "البداية (توقيتك المحلي) *",
  "开始（您的当地时间）*",
  "Mula (masa tempatan anda) *"
 ],
 [
  "That booking is not yours",
  "ذلك الحجز ليس لك",
  "该预订不属于您",
  "Tempahan itu bukan anda punya"
 ],
 [
  "Reason shown to the tutor",
  "سبب يظهر للمعلم",
  "向导师显示的原因",
  "Sebab ditunjuk kepada tutor"
 ],
 [
  "Fee per lesson (optional)",
  "رسوم لكل درس (اختياري)",
  "每节课费用（可选）",
  "Fi setiap pelajaran (pilihan)"
 ],
 [
  "No documents uploaded yet",
  "لا مستندات مرفوعة بعد",
  "尚未上传文件",
  "Tiada dokumen dimuat naik lagi"
 ],
 [
  "Teacher-missed class rule",
  "قاعدة درس فاته المعلم",
  "教师缺课规则",
  "Peraturan kelas terlepas guru"
 ],
 [
  "Student Premium USD/month",
  "Premium للطالب بالدولار/شهر",
  "学生 Premium 美元/月",
  "Premium Pelajar USD/bulan"
 ],
 [
  "Teacher Starter USD/month",
  "معلم Starter بالدولار/شهر",
  "教师 Starter 美元/月",
  "Tutor Starter USD/bulan"
 ],
 [
  "Teacher Premium USD/month",
  "معلم Premium بالدولار/شهر",
  "教师 Premium 美元/月",
  "Tutor Premium USD/bulan"
 ],
 [
  "Subscription plans saved.",
  "تم حفظ خطط الاشتراك.",
  "订阅计划已保存。",
  "Pelan langganan disimpan."
 ],
 [
  "Guardian consent recorded",
  "تم تسجيل موافقة الوصي",
  "监护人同意已记录",
  "Persetujuan penjaga direkodkan"
 ],
 [
  "This job is not available",
  "هذه الوظيفة غير متاحة",
  "此职位不可用",
  "Kerja ini tidak tersedia"
 ],
 [
  "How do I choose a tutor?",
  "كيف أختار معلمًا؟",
  "我如何选择导师？",
  "Bagaimana saya pilih tutor?"
 ],
 [
  "Are all tutors verified?",
  "هل كل المعلمين موثقون؟",
  "所有导师都已验证吗？",
  "Adakah semua tutor disahkan?"
 ],
 [
  "Can I book a free trial?",
  "هل يمكنني حجز تجربة مجانية؟",
  "我可以预订免费试听吗？",
  "Bolehkah saya tempah percubaan percuma?"
 ],
 [
  "Sponsored means labelled",
  "المدعوم يعني موسوم",
  "赞助即标注",
  "Ditaja bermaksud dilabel"
 ],
 [
  "No surprises at checkout",
  "لا مفاجآت عند الدفع",
  "结账无意外费用",
  "Tiada kejutan semasa pembayaran"
 ],
 [
  "That did not work.",
  "لم ينجح ذلك.",
  "没有成功。",
  "Itu tidak berjaya."
 ],
 [
  "Home",
  "الرئيسية",
  "首页",
  "Laman utama"
 ],
 [
  "Please sign in first.",
  "يرجى تسجيل الدخول أولًا.",
  "请先登录。",
  "Sila log masuk dahulu."
 ],
 [
  "Sign in",
  "تسجيل الدخول",
  "登录",
  "Log masuk"
 ],
 [
  "Menu closed.",
  "أُغلقت القائمة.",
  "菜单已关闭。",
  "Menu ditutup."
 ],
 [
  "expires",
  "ينتهي",
  "到期",
  "tamat"
 ],
 [
  "Pause",
  "إيقاف مؤقت",
  "暂停",
  "Jeda"
 ],
 [
  "Close",
  "إغلاق",
  "关闭",
  "Tutup"
 ],
 [
  "Reopen",
  "إعادة فتح",
  "重新打开",
  "Buka semula"
 ],
 [
  "Repost as new",
  "إعادة نشر كجديد",
  "作为新需求重新发布",
  "Siarkan semula sebagai baharu"
 ],
 [
  "No requirements yet. Post one and tutors can offer.",
  "لا طلبات بعد. انشر واحدًا ويمكن للمعلمين العرض.",
  "尚无需求。发布一个，导师即可报价。",
  "Tiada keperluan lagi. Siarkan satu dan tutor boleh tawar."
 ],
 [
  "Requirement updated.",
  "تم تحديث الطلب.",
  "需求已更新。",
  "Keperluan dikemas kini."
 ],
 [
  "A submitted offer can be revised; every version is kept. Once accepted, the terms are fixed and cannot be changed.",
  "يمكن تعديل العرض المرسل؛ يُحفظ كل إصدار. بعد القبول تثبت الشروط ولا تتغير.",
  "已提交报价可修改；每个版本都保留。接受后条款固定，不能更改。",
  "Tawaran dihantar boleh disemak; setiap versi disimpan. Selepas diterima, syarat tetap dan tidak boleh diubah."
 ],
 [
  "minutes",
  "دقائق",
  "分钟",
  "minit"
 ],
 [
  "quote expires",
  "ينتهي العرض",
  "报价到期",
  "tawaran tamat"
 ],
 [
  "New rate",
  "السعر الجديد",
  "新价格",
  "Kadar baharu"
 ],
 [
  "Minutes",
  "الدقائق",
  "分钟",
  "Minit"
 ],
 [
  "Revise offer",
  "تعديل العرض",
  "修改报价",
  "Semak tawaran"
 ],
 [
  "Version history",
  "سجل الإصدارات",
  "版本历史",
  "Sejarah versi"
 ],
 [
  "No offers yet.",
  "لا عروض بعد.",
  "尚无报价。",
  "Tiada tawaran lagi."
 ],
 [
  "Offer revised. A new version was saved.",
  "تم تعديل العرض. حُفظ إصدار جديد.",
  "报价已修改。新版本已保存。",
  "Tawaran disemak. Versi baharu disimpan."
 ],
 [
  "Reviews come only from completed lessons. You can edit your review within 7 days; the tutor can reply once below it.",
  "التقييمات من الدروس المكتملة فقط. يمكنك تعديل تقييمك خلال 7 أيام؛ ويمكن للمعلم الرد أسفله.",
  "评价仅来自已完成课程。您可在7天内编辑评价；导师可在下方回复。",
  "Ulasan hanya daripada pelajaran selesai. Anda boleh edit ulasan dalam 7 hari; tutor boleh balas di bawahnya."
 ],
 [
  "edited",
  "معدّل",
  "已编辑",
  "diedit"
 ],
 [
  "Tutor reply:",
  "رد المعلم:",
  "导师回复：",
  "Balasan tutor:"
 ],
 [
  "Rating",
  "التقييم",
  "评分",
  "Penilaian"
 ],
 [
  "Review",
  "التقييم",
  "评价",
  "Ulasan"
 ],
 [
  "Save edit",
  "حفظ التعديل",
  "保存编辑",
  "Simpan edit"
 ],
 [
  "Your reply",
  "ردك",
  "您的回复",
  "Balasan anda"
 ],
 [
  "Reply",
  "رد",
  "回复",
  "Balas"
 ],
 [
  "No reviews yet.",
  "لا تقييمات بعد.",
  "尚无评价。",
  "Tiada ulasan lagi."
 ],
 [
  "Attendance for your lessons. If a mark is wrong, dispute it within 14 days and admin will check.",
  "حضور دروسك. إذا كان العلامة خاطئة، اعترض خلال 14 يومًا وسيتحقق المشرف.",
  "您的课程出勤。如果标记错误，请在14天内提出异议，管理员会核查。",
  "Kehadiran pelajaran anda. Jika tanda salah, pertikai dalam 14 hari dan admin akan semak."
 ],
 [
  "Lesson",
  "درس",
  "课程",
  "Pelajaran"
 ],
 [
  "not marked",
  "غير مسجل",
  "未标记",
  "tidak ditanda"
 ],
 [
  "disputed",
  "معترض عليه",
  "有异议",
  "dipertikai"
 ],
 [
  "Why is this wrong?",
  "لماذا هذا خاطئ؟",
  "为什么这是错的？",
  "Mengapa ini salah?"
 ],
 [
  "Dispute attendance",
  "اعتراض على الحضور",
  "对出勤提出异议",
  "Pertikai kehadiran"
 ],
 [
  "No lessons yet.",
  "لا دروس بعد.",
  "尚无课程。",
  "Tiada pelajaran lagi."
 ],
 [
  "Disputes waiting for admin",
  "اعتراضات بانتظار المشرف",
  "等待管理员的异议",
  "Pertikaian menunggu admin"
 ],
 [
  "Correct attendance",
  "الحضور الصحيح",
  "正确出勤",
  "Kehadiran yang betul"
 ],
 [
  "Present",
  "حاضر",
  "出席",
  "Hadir"
 ],
 [
  "Late",
  "متأخر",
  "迟到",
  "Lewat"
 ],
 [
  "Absent",
  "غائب",
  "缺席",
  "Tidak hadir"
 ],
 [
  "Excused",
  "بعذر",
  "有正当理由",
  "Bersebab"
 ],
 [
  "Resolve",
  "حل",
  "解决",
  "Selesaikan"
 ],
 [
  "No open disputes.",
  "لا اعتراضات مفتوحة.",
  "没有未解决的异议。",
  "Tiada pertikaian terbuka."
 ],
 [
  "Dispute sent to admin.",
  "أُرسل الاعتراض إلى المشرف.",
  "异议已发送给管理员。",
  "Pertikaian dihantar kepada admin."
 ],
 [
  "Admin only.",
  "للمشرف فقط.",
  "仅限管理员。",
  "Admin sahaja."
 ],
 [
  "Account deletion requests",
  "طلبات حذف الحساب",
  "账户删除请求",
  "Permintaan pemadaman akaun"
 ],
 [
  "Approve first, then execute. Execution anonymizes the profile and removes private contact, children, documents and notifications. Booking and audit history stays with the anonymized profile so records reconcile. Staff accounts cannot be deleted here.",
  "وافق أولًا ثم نفّذ. التنفيذ يجعل الملف مجهولًا ويحذف التواصل الخاص والأطفال والمستندات والإشعارات. يبقى سجل الحجز والتدقيق مع الملف المجهول لتتطابق السجلات. لا يمكن حذف حسابات الموظفين هنا.",
  "先批准再执行。执行会匿名化资料并删除私密联系方式、孩子、文件和通知。预订和审计历史保留在匿名资料下以便对账。员工账户不能在此删除。",
  "Luluskan dahulu, kemudian laksanakan. Pelaksanaan menjadikan profil tanpa nama dan membuang hubungan peribadi, anak, dokumen dan pemberitahuan. Sejarah tempahan dan audit kekal dengan profil tanpa nama supaya rekod sepadan. Akaun staf tidak boleh dipadam di sini."
 ],
 [
  "Unknown",
  "غير معروف",
  "未知",
  "Tidak diketahui"
 ],
 [
  "Approve",
  "موافقة",
  "批准",
  "Luluskan"
 ],
 [
  "Reject",
  "رفض",
  "拒绝",
  "Tolak"
 ],
 [
  "Execute deletion (anonymize)",
  "تنفيذ الحذف (إخفاء الهوية)",
  "执行删除（匿名化）",
  "Laksanakan pemadaman (tanpa nama)"
 ],
 [
  "No deletion requests.",
  "لا طلبات حذف.",
  "没有删除请求。",
  "Tiada permintaan pemadaman."
 ],
 [
  "Data retention",
  "الاحتفاظ بالبيانات",
  "数据保留",
  "Penyimpanan data"
 ],
 [
  "Dry-run first. Only error logs, read notifications and the document-access log are auto-deleted; audit, attachments and identity documents are review-only.",
  "جرّب أولًا. تُحذف تلقائيًا سجلات الأخطاء والإشعارات المقروءة وسجل الوصول للمستندات فقط؛ التدقيق والمرفقات ومستندات الهوية للمراجعة فقط.",
  "先试运行。仅自动删除错误日志、已读通知和文件访问日志；审计、附件和身份文件仅供审查。",
  "Uji dahulu. Hanya log ralat, pemberitahuan dibaca dan log akses dokumen dipadam auto; audit, lampiran dan dokumen identiti untuk semakan sahaja."
 ],
 [
  "Category",
  "الفئة",
  "类别",
  "Kategori"
 ],
 [
  "Keep (days)",
  "الاحتفاظ (أيام)",
  "保留（天）",
  "Simpan (hari)"
 ],
 [
  "Action",
  "الإجراء",
  "操作",
  "Tindakan"
 ],
 [
  "Due now",
  "المستحق الآن",
  "现在到期",
  "Perlu kini"
 ],
 [
  "days",
  "أيام",
  "天",
  "hari"
 ],
 [
  "off",
  "متوقف",
  "关闭",
  "mati"
 ],
 [
  "Save",
  "حفظ",
  "保存",
  "Simpan"
 ],
 [
  "Retention dry-run",
  "تجربة الاحتفاظ",
  "保留试运行",
  "Ujian penyimpanan"
 ],
 [
  "Run retention now",
  "تشغيل الاحتفاظ الآن",
  "立即运行保留清理",
  "Jalankan penyimpanan sekarang"
 ],
 [
  "Review moderation",
  "إشراف التقييمات",
  "评价审核",
  "Penyederhanaan ulasan"
 ],
 [
  "Show",
  "إظهار",
  "显示",
  "Tunjuk"
 ],
 [
  "Hide",
  "إخفاء",
  "隐藏",
  "Sembunyi"
 ],
 [
  "Flag",
  "إبلاغ",
  "标记",
  "Tanda"
 ],
 [
  "Execute this deletion now? The profile will be anonymized and private data removed. This cannot be undone.",
  "تنفيذ هذا الحذف الآن؟ سيصبح الملف مجهولًا وتُحذف البيانات الخاصة. لا يمكن التراجع.",
  "现在执行此删除？资料将匿名化，私密数据将被删除。此操作无法撤销。",
  "Laksanakan pemadaman ini sekarang? Profil akan tanpa nama dan data peribadi dibuang. Ini tidak boleh dibatalkan."
 ],
 [
  "Deletion executed.",
  "تم تنفيذ الحذف.",
  "删除已执行。",
  "Pemadaman dilaksanakan."
 ],
 [
  "Run retention now? Due rows will be deleted.",
  "تشغيل الاحتفاظ الآن؟ ستُحذف الصفوف المستحقة.",
  "现在运行保留清理？到期行将被删除。",
  "Jalankan penyimpanan sekarang? Baris perlu akan dipadam."
 ],
 [
  "My requirements",
  "طلباتي",
  "我的需求",
  "Keperluan saya"
 ],
 [
  "My offers & versions",
  "عروضي وإصداراتها",
  "我的报价与版本",
  "Tawaran & versi saya"
 ],
 [
  "My reviews",
  "تقييماتي",
  "我的评价",
  "Ulasan saya"
 ],
 [
  "Attendance",
  "الحضور",
  "出勤",
  "Kehadiran"
 ],
 [
  "Privacy, deletion & retention",
  "الخصوصية والحذف والاحتفاظ",
  "隐私、删除与保留",
  "Privasi, pemadaman & penyimpanan"
 ],
 [
  "Loading…",
  "جارٍ التحميل…",
  "加载中…",
  "Memuatkan…"
 ]
];
  const EXTRA5 = { ar: {}, zh: {}, ms: {} };
  ROWS5.forEach(([en, ar, zh, ms]) => { EXTRA5.ar[en] = ar; EXTRA5.zh[en] = zh; EXTRA5.ms[en] = ms; });
  function translate5() {
    const dict = EXTRA5[uiLang()];
    if (!dict) return;
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
    nodes.forEach((node) => {
      const raw = node.nodeValue; const key = raw.trim();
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
  }

  /* ---------- WCAG / accessibility + performance enhancements ---------- */
  let liveRegion = null;
  function announce(msg) {
    if (!liveRegion) {
      liveRegion = document.createElement("div");
      liveRegion.className = "sr-only";
      liveRegion.setAttribute("aria-live", "polite");
      liveRegion.setAttribute("role", "status");
      document.body.appendChild(liveRegion);
    }
    liveRegion.textContent = "";
    setTimeout(() => { liveRegion.textContent = msg; }, 60);
  }
  let lastPath = location.pathname;
  let lastFocus = null;
  document.addEventListener("focusin", (e) => {
    if (!e.target.closest?.("#drawer-root")) lastFocus = e.target;
  });
  document.addEventListener("keydown", (e) => {
    const drawer = document.querySelector("#drawer-root .drawer, #drawer-root [role='dialog'], .drawer.open");
    if (e.key === "Escape") {
      const closer = document.querySelector("#drawer-root [data-close], #drawer-root .drawer-close, .modal [data-close]");
      if (closer) { closer.click(); if (lastFocus) lastFocus.focus(); announce(tt("Menu closed.", "مینو بند ہو گیا۔")); }
      return;
    }
    if (e.key === "Tab" && drawer && drawer.offsetParent !== null) {
      const focusables = [...drawer.querySelectorAll("a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex='-1'])")]
        .filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  document.addEventListener("invalid", (e) => {
    e.target.setAttribute("aria-invalid", "true");
  }, true);
  document.addEventListener("input", (e) => {
    if (e.target.removeAttribute) e.target.removeAttribute("aria-invalid");
  }, true);

  function a11yTick() {
    // Route change: move focus to main and announce the page title.
    if (location.pathname !== lastPath) {
      lastPath = location.pathname;
      const main = document.querySelector("#main");
      if (main) main.focus({ preventScroll: true });
      announce(document.title);
    }
    // aria-current on nav links for the current path.
    document.querySelectorAll("nav a[href], .side a[href], #bottom-nav-root a[href]").forEach((a) => {
      try {
        const p = new URL(a.href, location.origin).pathname;
        if (p === location.pathname) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      } catch { /* ignore */ }
    });
    // Icon-only controls get an accessible name; images get alt + lazy load.
    document.querySelectorAll("button, a").forEach((el) => {
      const text = (el.textContent || "").trim();
      if (!text && !el.getAttribute("aria-label") && !el.getAttribute("title")) {
        const hint = el.getAttribute("data-label") || el.className.match(/(close|menu|search|lang|back|next|prev)/i)?.[1];
        if (hint) el.setAttribute("aria-label", hint[0].toUpperCase() + hint.slice(1));
      }
    });
    document.querySelectorAll("img").forEach((img) => {
      if (!img.hasAttribute("alt")) img.setAttribute("alt", "");
      if (!img.hasAttribute("loading")) img.setAttribute("loading", "lazy");
      if (!img.hasAttribute("decoding")) img.setAttribute("decoding", "async");
    });
    // Form controls without a label get one from placeholder/name.
    document.querySelectorAll("input, select, textarea").forEach((el) => {
      if (el.type === "hidden") return;
      const labelled = el.getAttribute("aria-label") || el.getAttribute("aria-labelledby")
        || (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`))
        || el.closest("label");
      if (!labelled) {
        const name = el.getAttribute("placeholder") || el.getAttribute("name") || el.type || "field";
        el.setAttribute("aria-label", name);
      }
      if (el.required) el.setAttribute("aria-required", "true");
    });
    // Landmarks.
    const header = document.querySelector("#site-header");
    if (header && !header.getAttribute("role")) header.setAttribute("role", "banner");
    const footer = document.querySelector("#site-footer");
    if (footer && !footer.getAttribute("role")) footer.setAttribute("role", "contentinfo");
    const main = document.querySelector("#main");
    if (main && !main.getAttribute("role")) main.setAttribute("role", "main");
  }

  /* Stripe.js is only needed when payments are actually enabled; while
     payments are OFF it is not downloaded at all. */
  function lazyStripe() {
    const cfg = window.TuvioConfig || window.LERESTA_CONFIG || {};
    const enabled = cfg.paymentsEnabled === true || cfg.payments_enabled === true;
    if (!enabled || window.Stripe || document.querySelector("script[data-stripe-lazy]")) return;
    const s = document.createElement("script");
    s.src = "https://js.stripe.com/v3";
    s.async = true;
    s.dataset.stripeLazy = "1";
    document.head.appendChild(s);
  }

  /* ---------- my requirements lifecycle ---------- */
  async function mountMyRequirements(el) {
    if (needLogin(el)) return;
    const uid = state().user.id;
    const rows = unwrap(await db().from("tuvio_requirements").select("*")
      .eq("owner_id", uid).order("created_at", { ascending: false }).limit(50)) || [];
    el.innerHTML = `<div id="p5-status" aria-live="polite"></div>` + (rows.length ? rows.map((r) => `
      <article class="card" style="margin-bottom:12px">
        <h3>${esc(r.subject_text)} <span class="tag">${esc(r.status)}</span></h3>
        <p class="fn-meta">${esc(r.level || "")} · ${esc(r.city || "")} · ${esc(when(r.created_at))}${r.expires_at ? " · " + esc(tt("expires", "ختم")) + " " + esc(when(r.expires_at)) : ""}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${r.status === "open" ? `<button class="btn btn-ghost" data-act="pause" data-id="${r.id}">${esc(tt("Pause", "روکیں"))}</button>
          <button class="btn btn-ghost" data-act="close" data-id="${r.id}">${esc(tt("Close", "بند کریں"))}</button>` : ""}
          ${["paused", "closed", "expired"].includes(r.status) ? `<button class="btn btn-ghost" data-act="reopen" data-id="${r.id}">${esc(tt("Reopen", "دوبارہ کھولیں"))}</button>` : ""}
          <button class="btn btn-ghost" data-act="repost" data-id="${r.id}">${esc(tt("Repost as new", "نئے طور پر دوبارہ لگائیں"))}</button>
        </div>
      </article>`).join("")
      : `<p class="lead">${esc(tt("No requirements yet. Post one and tutors can offer.", "ابھی کوئی طلب نہیں۔ ایک لگائیں، اساتذہ پیشکش کر سکیں گے۔"))}</p>`);
    el.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        await rpc("tuvio_requirement_transition", { p_requirement_id: b.dataset.id, p_action: b.dataset.act });
        announce(tt("Requirement updated.", "طلب اپڈیٹ ہو گئی۔"));
        await mountMyRequirements(el);
      } catch (e) { el.querySelector("#p5-status").innerHTML = errHtml(e); b.disabled = false; }
    }));
    translate5();
  }

  /* ---------- offer tools: revise + version history ---------- */
  async function mountOfferTools(el) {
    if (needLogin(el)) return;
    const uid = state().user.id;
    const rows = unwrap(await db().from("tuvio_offers").select("*")
      .eq("tutor_id", uid).order("created_at", { ascending: false }).limit(50)) || [];
    el.innerHTML = `<div id="p5-status" aria-live="polite"></div>
      <p class="lead">${esc(tt("A submitted offer can be revised; every version is kept. Once accepted, the terms are fixed and cannot be changed.", "جمع شدہ پیشکش بدلی جا سکتی ہے؛ ہر ورژن محفوظ رہتا ہے۔ قبول ہونے کے بعد شرائط طے ہو جاتی ہیں اور بدل نہیں سکتیں۔"))}</p>`
      + (rows.length ? rows.map((o) => `
      <article class="card" style="margin-bottom:12px">
        <h3>${esc(o.currency)} ${esc(o.rate)} · ${esc(o.lesson_minutes)} ${esc(tt("minutes", "منٹ"))} <span class="tag">${esc(o.status)}</span></h3>
        <p class="fn-meta">${esc(when(o.created_at))}${o.expires_at ? " · " + esc(tt("quote expires", "پیشکش ختم")) + " " + esc(when(o.expires_at)) : ""}</p>
        <p>${esc(o.message || "")}</p>
        ${o.status === "submitted" ? `<form data-revise="${o.id}" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
          <label>${esc(tt("New rate", "نئی قیمت"))}<input name="rate" type="number" min="0" step="0.01" value="${esc(o.rate)}" required></label>
          <label>${esc(tt("Minutes", "منٹ"))}<input name="minutes" type="number" min="15" max="480" value="${esc(o.lesson_minutes)}" required></label>
          <button class="btn btn-primary" type="submit">${esc(tt("Revise offer", "پیشکش بدلیں"))}</button></form>` : ""}
        <button class="btn btn-ghost" data-versions="${o.id}">${esc(tt("Version history", "ورژن تاریخ"))}</button>
        <div id="versions-${o.id}"></div>
      </article>`).join("")
      : `<p class="lead">${esc(tt("No offers yet.", "ابھی کوئی پیشکش نہیں۔"))}</p>`);
    el.querySelectorAll("[data-revise]").forEach((f) => f.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await rpc("tuvio_revise_offer", { p_offer_id: f.dataset.revise,
          p_rate: Number(f.rate.value), p_lesson_minutes: Number(f.minutes.value) });
        announce(tt("Offer revised. A new version was saved.", "پیشکش بدل گئی۔ نیا ورژن محفوظ ہو گیا۔"));
        await mountOfferTools(el);
      } catch (err) { el.querySelector("#p5-status").innerHTML = errHtml(err); }
    }));
    el.querySelectorAll("[data-versions]").forEach((b) => b.addEventListener("click", async () => {
      const host = el.querySelector(`#versions-${b.dataset.versions}`);
      try {
        const vs = await rpc("tuvio_offer_versions_list", { p_offer_id: b.dataset.versions }) || [];
        host.innerHTML = `<ul>${vs.map((v) => `<li>v${v.version} — ${esc(v.snapshot.currency)} ${esc(v.snapshot.rate)} · ${esc(v.snapshot.status)} · ${esc(when(v.created_at))}</li>`).join("")}</ul>`;
      } catch (err) { host.innerHTML = errHtml(err); }
    }));
    translate5();
  }

  /* ---------- my reviews: edit (7 days) + tutor response ---------- */
  async function mountMyReviews(el) {
    if (needLogin(el)) return;
    const uid = state().user.id;
    const rows = unwrap(await db().from("tuvio_reviews").select("*")
      .or(`reviewer_id.eq.${uid},tutor_id.eq.${uid}`)
      .order("created_at", { ascending: false }).limit(50)) || [];
    el.innerHTML = `<div id="p5-status" aria-live="polite"></div>
      <p class="lead">${esc(tt("Reviews come only from completed lessons. You can edit your review within 7 days; the tutor can reply once below it.", "جائزے صرف مکمل اسباق سے آتے ہیں۔ آپ 7 دن کے اندر اپنا جائزہ بدل سکتے ہیں؛ استاد اس کے نیچے جواب دے سکتا ہے۔"))}</p>`
      + (rows.length ? rows.map((r) => `
      <article class="card" style="margin-bottom:12px">
        <h3>${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)} <span class="tag">${esc(r.moderation_status || "visible")}</span></h3>
        <p>${esc(r.body || "")}</p>
        <p class="fn-meta">${esc(when(r.created_at))}${r.edited_at ? " · " + esc(tt("edited", "ترمیم شدہ")) : ""}</p>
        ${r.response_text ? `<p class="note"><b>${esc(tt("Tutor reply:", "استاد کا جواب:"))}</b> ${esc(r.response_text)}</p>` : ""}
        ${r.reviewer_id === uid ? `<form data-edit="${r.id}" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
          <label>${esc(tt("Rating", "درجہ"))}<input name="rating" type="number" min="1" max="5" value="${r.rating}" required></label>
          <label>${esc(tt("Review", "جائزہ"))}<input name="body" type="text" value="${esc(r.body || "")}" maxlength="4000"></label>
          <button class="btn btn-ghost" type="submit">${esc(tt("Save edit", "ترمیم محفوظ کریں"))}</button></form>` : ""}
        ${r.tutor_id === uid ? `<form data-respond="${r.id}" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
          <label>${esc(tt("Your reply", "آپ کا جواب"))}<input name="response" type="text" maxlength="2000" required></label>
          <button class="btn btn-ghost" type="submit">${esc(tt("Reply", "جواب دیں"))}</button></form>` : ""}
      </article>`).join("")
      : `<p class="lead">${esc(tt("No reviews yet.", "ابھی کوئی جائزہ نہیں۔"))}</p>`);
    const bind = (sel, fn) => el.querySelectorAll(sel).forEach((f) => f.addEventListener("submit", async (e) => {
      e.preventDefault();
      try { await fn(f); await mountMyReviews(el); }
      catch (err) { el.querySelector("#p5-status").innerHTML = errHtml(err); }
    }));
    bind("[data-edit]", (f) => rpc("tuvio_edit_review", { p_review_id: f.dataset.edit,
      p_rating: Number(f.rating.value), p_body: f.body.value }));
    bind("[data-respond]", (f) => rpc("tuvio_respond_review", { p_review_id: f.dataset.respond,
      p_response: f.response.value }));
    translate5();
  }

  /* ---------- attendance + dispute ---------- */
  async function mountAttendance(el) {
    if (needLogin(el)) return;
    const rows = await rpc("tuvio_my_attendance") || [];
    const isAdmin = ["admin", "super_admin"].includes(state().profile?.role);
    let disputes = [];
    if (isAdmin) {
      disputes = unwrap(await db().from("tuvio_bookings")
        .select("id,subject_text,starts_at,attendance,attendance_dispute_reason")
        .not("attendance_disputed_at", "is", null).limit(50)) || [];
    }
    el.innerHTML = `<div id="p5-status" aria-live="polite"></div>
      <p class="lead">${esc(tt("Attendance for your lessons. If a mark is wrong, dispute it within 14 days and admin will check.", "آپ کے اسباق کی حاضری۔ اگر نشان غلط ہو تو 14 دن کے اندر اعتراض کریں، منتظم جانچے گا۔"))}</p>`
      + (rows.length ? rows.map((r) => `
      <article class="card" style="margin-bottom:12px">
        <h3>${esc(r.subject_text || tt("Lesson", "سبق"))} <span class="tag">${esc(r.attendance || tt("not marked", "نشان نہیں"))}</span>${r.disputed ? ` <span class="tag">${esc(tt("disputed", "اعتراض شدہ"))}</span>` : ""}</h3>
        <p class="fn-meta">${esc(when(r.starts_at))} · ${esc(r.status)} · ${esc(r.role_in_booking)}</p>
        ${r.attendance && !r.disputed ? `<form data-dispute="${r.booking_id}" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
          <label>${esc(tt("Why is this wrong?", "یہ غلط کیوں ہے؟"))}<input name="reason" type="text" minlength="5" maxlength="1000" required></label>
          <button class="btn btn-ghost" type="submit">${esc(tt("Dispute attendance", "حاضری پر اعتراض"))}</button></form>` : ""}
      </article>`).join("")
      : `<p class="lead">${esc(tt("No lessons yet.", "ابھی کوئی سبق نہیں۔"))}</p>`)
      + (isAdmin ? `<h2>${esc(tt("Disputes waiting for admin", "منتظم کے منتظر اعتراضات"))}</h2>`
        + (disputes.length ? disputes.map((d) => `
        <article class="card" style="margin-bottom:12px">
          <h3>${esc(d.subject_text || "")} <span class="tag">${esc(d.attendance || "")}</span></h3>
          <p>${esc(d.attendance_dispute_reason || "")}</p>
          <form data-resolve="${d.id}" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
            <label>${esc(tt("Correct attendance", "درست حاضری"))}<select name="attendance">
              <option value="present">${esc(tt("Present", "حاضر"))}</option>
              <option value="late">${esc(tt("Late", "دیر"))}</option>
              <option value="absent">${esc(tt("Absent", "غیر حاضر"))}</option>
              <option value="excused">${esc(tt("Excused", "معذور"))}</option>
            </select></label>
            <button class="btn btn-primary" type="submit">${esc(tt("Resolve", "حل کریں"))}</button>
          </form></article>`).join("")
          : `<p>${esc(tt("No open disputes.", "کوئی کھلا اعتراض نہیں۔"))}</p>`) : "");
    el.querySelectorAll("[data-dispute]").forEach((f) => f.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await rpc("tuvio_dispute_attendance", { p_booking_id: f.dataset.dispute, p_reason: f.reason.value });
        announce(tt("Dispute sent to admin.", "اعتراض منتظم کو بھیج دیا گیا۔"));
        await mountAttendance(el);
      } catch (err) { el.querySelector("#p5-status").innerHTML = errHtml(err); }
    }));
    el.querySelectorAll("[data-resolve]").forEach((f) => f.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await rpc("tuvio_resolve_attendance_dispute", { p_booking_id: f.dataset.resolve, p_attendance: f.attendance.value });
        await mountAttendance(el);
      } catch (err) { el.querySelector("#p5-status").innerHTML = errHtml(err); }
    }));
    translate5();
  }

  /* ---------- admin privacy: deletion execution + retention ---------- */
  async function mountAdminPrivacy(el) {
    if (needLogin(el)) return;
    if (!["admin", "super_admin"].includes(state().profile?.role)) {
      el.innerHTML = `<p class="note amber" role="alert">${esc(tt("Admin only.", "صرف منتظم۔"))}</p>`;
      return;
    }
    const [queue, retention, reviews] = await Promise.all([
      rpc("tuvio_admin_deletion_queue"), rpc("tuvio_retention_status"),
      db().from("tuvio_reviews").select("id,rating,body,moderation_status,created_at")
        .order("created_at", { ascending: false }).limit(30).then(unwrap).catch(() => [])
    ]);
    el.innerHTML = `<div id="p5-status" aria-live="polite"></div>
      <h2>${esc(tt("Account deletion requests", "اکاؤنٹ حذف کی درخواستیں"))}</h2>
      <p class="lead">${esc(tt("Approve first, then execute. Execution anonymizes the profile and removes private contact, children, documents and notifications. Booking and audit history stays with the anonymized profile so records reconcile. Staff accounts cannot be deleted here.", "پہلے منظور کریں، پھر عمل کریں۔ عمل سے پروفائل گمنام ہو جاتا ہے اور نجی رابطہ، بچے، دستاویزات اور اطلاعات حذف ہو جاتے ہیں۔ بکنگ اور آڈٹ تاریخ گمنام پروفائل کے ساتھ رہتی ہے تاکہ ریکارڈ مل سکے۔ عملے کے اکاؤنٹ یہاں حذف نہیں ہو سکتے۔"))}</p>`
      + ((queue || []).length ? queue.map((q) => `
      <article class="card" style="margin-bottom:12px">
        <h3>${esc(q.display_name || tt("Unknown", "نامعلوم"))} <span class="tag">${esc(q.role || "")}</span> <span class="tag">${esc(q.status)}</span></h3>
        <p class="fn-meta">${esc(when(q.created_at))}</p>
        ${q.reason ? `<p>${esc(q.reason)}</p>` : ""}
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${["requested", "in_review"].includes(q.status) ? `
            <button class="btn btn-ghost" data-review="approved" data-id="${q.id}">${esc(tt("Approve", "منظور کریں"))}</button>
            <button class="btn btn-ghost" data-review="rejected" data-id="${q.id}">${esc(tt("Reject", "مسترد کریں"))}</button>` : ""}
          ${q.status === "approved" ? `<button class="btn btn-primary" data-execute="${q.id}">${esc(tt("Execute deletion (anonymize)", "حذف پر عمل کریں (گمنام)"))}</button>` : ""}
        </div>
      </article>`).join("")
      : `<p>${esc(tt("No deletion requests.", "کوئی حذف درخواست نہیں۔"))}</p>`)
      + `<h2>${esc(tt("Data retention", "ڈیٹا رکھنے کی مدت"))}</h2>
      <p class="lead">${esc(tt("Dry-run first. Only error logs, read notifications and the document-access log are auto-deleted; audit, attachments and identity documents are review-only.", "پہلے آزمائشی چلائیں۔ صرف ایرر لاگ، پڑھی اطلاعات اور دستاویز رسائی لاگ خودکار حذف ہوتے ہیں؛ آڈٹ، منسلکات اور شناختی دستاویزات صرف جائزے کے لیے ہیں۔"))}</p>
      <table class="table"><thead><tr><th>${esc(tt("Category", "قسم"))}</th><th>${esc(tt("Keep (days)", "رکھیں (دن)"))}</th><th>${esc(tt("Action", "عمل"))}</th><th>${esc(tt("Due now", "اب واجب"))}</th><th></th></tr></thead>
      <tbody>${(retention || []).map((p) => `<tr><td>${esc(p.category)}</td>
        <td><input type="number" min="30" max="3650" value="${p.retain_days}" data-days="${esc(p.category)}" aria-label="${esc(p.category)} ${esc(tt("days", "دن"))}" style="width:90px"></td>
        <td>${esc(p.action)}${p.enabled ? "" : " (" + esc(tt("off", "بند")) + ")"}</td><td>${esc(p.due_count)}</td>
        <td><button class="btn btn-ghost" data-policy="${esc(p.category)}">${esc(tt("Save", "محفوظ کریں"))}</button></td></tr>`).join("")}</tbody></table>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        <button class="btn btn-ghost" id="p5-retention-dry">${esc(tt("Retention dry-run", "ریٹینشن آزمائش"))}</button>
        <button class="btn btn-primary" id="p5-retention-run">${esc(tt("Run retention now", "ریٹینشن اب چلائیں"))}</button>
      </div><div id="p5-retention-out" aria-live="polite"></div>
      <h2>${esc(tt("Review moderation", "جائزہ نگرانی"))}</h2>`
      + ((reviews || []).length ? reviews.map((r) => `
      <article class="card" style="margin-bottom:12px">
        <h3>${"★".repeat(r.rating)} <span class="tag">${esc(r.moderation_status || "visible")}</span></h3>
        <p>${esc(r.body || "")}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-ghost" data-moderate="visible" data-id="${r.id}">${esc(tt("Show", "دکھائیں"))}</button>
          <button class="btn btn-ghost" data-moderate="hidden" data-id="${r.id}">${esc(tt("Hide", "چھپائیں"))}</button>
          <button class="btn btn-ghost" data-moderate="flagged" data-id="${r.id}">${esc(tt("Flag", "نشان لگائیں"))}</button>
        </div></article>`).join("")
      : `<p>${esc(tt("No reviews yet.", "ابھی کوئی جائزہ نہیں۔"))}</p>`);
    const fail = (e) => { el.querySelector("#p5-status").innerHTML = errHtml(e); };
    el.querySelectorAll("[data-review]").forEach((b) => b.addEventListener("click", async () => {
      try { await rpc("tuvio_review_deletion", { p_request_id: b.dataset.id, p_decision: b.dataset.review }); await mountAdminPrivacy(el); }
      catch (e) { fail(e); }
    }));
    el.querySelectorAll("[data-execute]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm(tt("Execute this deletion now? The profile will be anonymized and private data removed. This cannot be undone.", "اب اس حذف پر عمل کریں؟ پروفائل گمنام ہو جائے گا اور نجی ڈیٹا حذف ہو جائے گا۔ یہ واپس نہیں ہو سکتا۔"))) return;
      try { await rpc("tuvio_execute_deletion", { p_request_id: b.dataset.execute }); announce(tt("Deletion executed.", "حذف پر عمل ہو گیا۔")); await mountAdminPrivacy(el); }
      catch (e) { fail(e); }
    }));
    el.querySelectorAll("[data-policy]").forEach((b) => b.addEventListener("click", async () => {
      const input = el.querySelector(`[data-days="${b.dataset.policy}"]`);
      try { await rpc("tuvio_set_retention_policy", { p_category: b.dataset.policy, p_retain_days: Number(input.value), p_enabled: true }); await mountAdminPrivacy(el); }
      catch (e) { fail(e); }
    }));
    const retentionRun = async (dry) => {
      try {
        const out = await rpc("tuvio_run_retention", { p_dry_run: dry });
        el.querySelector("#p5-retention-out").innerHTML =
          `<p class="note">${esc(JSON.stringify(out))}</p>`;
        if (!dry) await mountAdminPrivacy(el);
      } catch (e) { fail(e); }
    };
    el.querySelector("#p5-retention-dry")?.addEventListener("click", () => retentionRun(true));
    el.querySelector("#p5-retention-run")?.addEventListener("click", () => {
      if (confirm(tt("Run retention now? Due rows will be deleted.", "ریٹینشن اب چلائیں؟ واجب قطاریں حذف ہو جائیں گی۔"))) retentionRun(false);
    });
    el.querySelectorAll("[data-moderate]").forEach((b) => b.addEventListener("click", async () => {
      try { await rpc("tuvio_moderate_review", { p_review_id: b.dataset.id, p_status: b.dataset.moderate }); await mountAdminPrivacy(el); }
      catch (e) { fail(e); }
    }));
    translate5();
  }

  /* ---------- routes ---------- */
  const P5 = {
    "my-requirements": [tt("My requirements", "میری طلبات"), mountMyRequirements],
    "offer-tools": [tt("My offers & versions", "میری پیشکشیں و ورژن"), mountOfferTools],
    "my-reviews": [tt("My reviews", "میرے جائزے"), mountMyReviews],
    "attendance": [tt("Attendance", "حاضری"), mountAttendance],
    "admin/privacy": [tt("Privacy, deletion & retention", "پرائیویسی، حذف و ریٹینشن"), mountAdminPrivacy]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P5).forEach(([name, [title]]) => {
      PAGES[name] = () => pageHead(title, title, "") +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p5Wrapped) {
    window.TuvioFunctional.__p5Wrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P5[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P5[page][1](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const role = state().profile?.role;
    const nav = document.querySelector(".side nav");
    if (!nav || !role) return;
    const add = (href, label) => {
      if (nav.querySelector(`a[href="/${href}"],a[href="#/${href}"]`)) return;
      const a = document.createElement("a");
      a.href = "/" + href; a.textContent = label; nav.appendChild(a);
    };
    add("attendance", tt("Attendance", "حاضری"));
    add("my-reviews", tt("My reviews", "میرے جائزے"));
    if (["learner", "guardian", "institute"].includes(role)) add("my-requirements", tt("My requirements", "میری طلبات"));
    if (role === "tutor") add("offer-tools", tt("My offers & versions", "میری پیشکشیں و ورژن"));
    if (["admin", "super_admin"].includes(role)) add("admin/privacy", tt("Privacy, deletion & retention", "پرائیویسی، حذف و ریٹینشن"));
  }
  function tick() { a11yTick(); navAdditions(); translate5(); lazyStripe(); }
  new MutationObserver(() => { clearTimeout(window.__p5T); window.__p5T = setTimeout(tick, 140); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 300); setTimeout(tick, 1200);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P5[startPage]) render(false);
  window.LerestaPhase5 = { dictCounts: Object.fromEntries(
    Object.entries(EXTRA5).map(([k, v]) => [k, Object.keys(v).length])), translate5, announce };
})();
