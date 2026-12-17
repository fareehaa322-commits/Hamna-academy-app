"use strict";
/* Phase 4 (2026-12-17): AR/ZH/MS translation continuation, recruiter
   members wired into job-action permissions (hiring board + invite
   acceptance), safe message attachments (private bucket), subject/city
   landing pages from real counts, hiring packages record-only +
   contact-credit admin rules, error-alert thresholds in admin ops,
   guardian conversation visibility, data export + deletion request,
   unsaved-changes warning, hreflang tags.
   Payments OFF, home tuition OFF, verification fee OFF — unchanged.
   Backend: migration 0024_phase4.sql (Tuvio project only). */
(function () {
  const uiLang = () => {
    const l = localStorage.getItem("leresta-ui-lang") || "en";
    return ["en", "ur", "ar", "zh", "ms"].includes(l) ? l : "en";
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const api = () => window.TuvioFunctional?.api;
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

  /* Extra AR/ZH/MS dictionary, phase 4 batch: [EN, AR, ZH, MS]. */
  const ROWS4 = [
["Purchased credits, free/promo credits and earnings are separate balances; promo credits are spent first and cannot be cashed out. Your first 3 offers as an approved tutor are free once in your lifetime (they do not reset daily or monthly); a lead that is invalid, spam, or unread after 7 days can be refunded by admin. Every account got 100 free credits. Sending an offer to a student requirement costs 10 credits; replies inside a conversation are free. Claim 10 free credits every day below. Buying credits and Premium membership open when payments open — no price is charged and no card is asked.", "الرصيد المشترى والرصيد المجاني/الترويجي والأرباح أرصدة منفصلة؛ يُنفق الرصيد الترويجي أولًا ولا يمكن صرفه نقدًا. أول 3 عروض لك كمعلم معتمد مجانية مرة واحدة في العمر (لا تتجدد يوميًا أو شهريًا)؛ ويمكن للمشرف ردّ رصيد طلب غير صالح أو مزعج أو غير مقروء بعد 7 أيام. حصل كل حساب على 100 رصيد مجاني. إرسال عرض إلى طلب طالب يكلف 10 أرصدة؛ والردود داخل المحادثة مجانية. طالب بـ10 أرصدة مجانية كل يوم أدناه. شراء الرصيد وعضوية Premium يفتحان عند فتح المدفوعات — لا يُخصم أي سعر ولا تُطلب أي بطاقة.", "购买积分、免费/促销积分和收益是分开的余额；促销积分先使用且不能提现。作为已批准导师，您的前3次报价终身免费一次（不会每日或每月重置）；无效、垃圾或7天未读的线索可由管理员退还。每个账户都获得了100免费积分。向学生需求发送报价需10积分；对话内回复免费。在下方每天领取10免费积分。购买积分和 Premium 会员将在支付开通时开放——不收取任何费用，也不要求银行卡。", "Kredit dibeli, kredit percuma/promo dan pendapatan ialah baki berasingan; kredit promo dibelanjakan dahulu dan tidak boleh ditunaikan. 3 tawaran pertama anda sebagai tutor diluluskan adalah percuma sekali seumur hidup (tidak ditetapkan semula harian atau bulanan); lead yang tidak sah, spam, atau tidak dibaca selepas 7 hari boleh dipulangkan oleh admin. Setiap akaun mendapat 100 kredit percuma. Menghantar tawaran kepada keperluan pelajar berharga 10 kredit; balasan dalam perbualan adalah percuma. Tuntut 10 kredit percuma setiap hari di bawah. Pembelian kredit dan keahlian Premium dibuka apabila pembayaran dibuka — tiada harga dikenakan dan tiada kad diminta."],
["Your institute's own teachers teach the lessons. Add each teacher here — name, subjects, languages, photo, experience and fee if you want. Teachers show on your public institute listing only while your institute is approved. Students can message you or book a lesson with a named teacher. If a teacher later makes their own tutor account, linking the two is a future option — it is not done automatically.", "معلمو معهدك هم من يدرّسون الدروس. أضف كل معلم هنا — الاسم والمواد واللغات والصورة والخبرة والرسوم إن أردت. يظهر المعلمون في إدراج معهدك العام فقط أثناء اعتماد معهدك. يمكن للطلاب مراسلتك أو حجز درس مع معلم محدد. إذا أنشأ معلم لاحقًا حساب معلم خاصًا به، فربط الحسابين خيار مستقبلي — لا يتم تلقائيًا.", "您机构自己的教师负责授课。在此处添加每位教师——姓名、科目、语言、照片、经验和费用（如愿意）。只有在您的机构获批期间，教师才会显示在您的公开机构列表中。学生可以给您发消息或预订指定教师的课程。如果教师日后创建自己的导师账户，关联两个账户是未来选项——不会自动完成。", "Guru institut anda sendiri mengajar pelajaran. Tambah setiap guru di sini — nama, subjek, bahasa, foto, pengalaman dan yuran jika anda mahu. Guru muncul pada penyenaraian awam institut anda hanya semasa institut anda diluluskan. Pelajar boleh mesej anda atau tempah pelajaran dengan guru tertentu. Jika guru kemudian membuat akaun tutor sendiri, memautkan kedua-duanya ialah pilihan masa depan — ia tidak dibuat secara automatik."],
["Hiring pipeline: shortlist, interview, then mark hired or declined. Private notes are visible only to you and admin. Contact unlock is record-only while payments are OFF — no credits are deducted and no contact details are revealed; keep contact inside Leresta messages.", "سلسلة التوظيف: اختر القائمة المختصرة، قابل، ثم ضع علامة تم التوظيف أو مرفوض. الملاحظات الخاصة مرئية لك وللمشرف فقط. فتح جهة الاتصال للسجل فقط أثناء إيقاف المدفوعات — لا يُخصم رصيد ولا تُكشف بيانات الاتصال؛ أبقِ التواصل داخل رسائل Leresta.", "招聘流程：筛选、面试，然后标记已录用或已拒绝。私人备注仅您和管理员可见。支付关闭期间，联系方式解锁仅作记录——不扣除积分，也不透露联系方式；请在 Leresta 消息内联系。", "Saluran pengambilan: senarai pendek, temu duga, kemudian tandakan diambil bekerja atau ditolak. Nota peribadi hanya kelihatan kepada anda dan admin. Membuka hubungan adalah rekod sahaja semasa pembayaran DIMATIKAN — tiada kredit ditolak dan tiada butiran hubungan didedahkan; kekalkan hubungan dalam mesej Leresta."],
["Courses on Leresta are taught by approved independent tutors and institutes, plus HAMNA International Quran Academy as a separate academy inside Leresta. Pick a subject to find tutors, or post a requirement and compare offers. Home tuition is OFF — lessons are online.", "تُدرَّس الدورات على Leresta من قبل معلمين مستقلين ومعاهد معتمدة، إضافة إلى أكاديمية حمزة الدولية للقرآن كأكاديمية منفصلة داخل Leresta. اختر مادة للعثور على معلمين، أو انشر طلبًا وقارن العروض. التدريس المنزلي متوقف — الدروس عبر الإنترنت.", "Leresta 上的课程由已批准的独立导师和机构教授，另有 HAMNA 国际古兰经学院作为 Leresta 内的独立学院。选择科目查找导师，或发布需求并比较报价。家教已关闭——课程在线进行。", "Kursus di Leresta diajar oleh tutor bebas dan institut yang diluluskan, serta HAMNA International Quran Academy sebagai akademi berasingan dalam Leresta. Pilih subjek untuk mencari tutor, atau siarkan keperluan dan bandingkan tawaran. Tuisyen di rumah DIMATIKAN — pelajaran adalah dalam talian."],
["Invite by email. No email is sent until email sending is connected; they accept here after registering with that same email. Active manager/hr/recruiter can move stages, coordinator interviews only, finance read-only.", "ادعُ بالبريد الإلكتروني. لا يُرسل أي بريد حتى يتم توصيل إرسال البريد؛ يقبلون هنا بعد التسجيل بنفس البريد. يمكن للمدير/الموارد البشرية/المجنّد النشط نقل المراحل، والمنسق للمقابلات فقط، والمالية للقراءة فقط.", "通过电子邮件邀请。邮件发送连接前不会发送任何邮件；他们用同一邮箱注册后在此接受。活跃的经理/人事/招聘人员可移动阶段，协调员仅可安排面试，财务仅可查看。", "Jemput melalui e-mel. Tiada e-mel dihantar sehingga penghantaran e-mel disambungkan; mereka menerima di sini selepas mendaftar dengan e-mel yang sama. Pengurus/hr/perekrut aktif boleh mengalihkan peringkat, penyelaras temu duga sahaja, kewangan baca sahaja."],
["Payments are OFF: requesting a package records interest only. No credits are added, no money is taken and no contact details are revealed. Contact requests cost the credits shown and are also record-only today.", "المدفوعات متوقفة: طلب حزمة يسجل الاهتمام فقط. لا يُضاف رصيد ولا يُؤخذ مال ولا تُكشف بيانات الاتصال. طلبات الاتصال تكلف الرصيد المعروض وهي أيضًا للسجل فقط اليوم.", "支付已关闭：请求套餐仅记录意向。不添加积分、不收取金钱、不透露联系方式。联系请求需所示积分，今天也仅作记录。", "Pembayaran DIMATIKAN: meminta pakej hanya merekod minat. Tiada kredit ditambah, tiada wang diambil dan tiada butiran hubungan didedahkan. Permintaan hubungan berharga kredit yang ditunjukkan dan juga rekod sahaja hari ini."],
["HAMNA International Quran Academy sits inside Leresta as a separate academy with live 1-on-1 Quran classes and one free trial class. Payments are opening soon — no money is taken on this site today.", "تقع أكاديمية حمزة الدولية للقرآن داخل Leresta كأكاديمية منفصلة بدروس قرآن مباشرة فردية ودرس تجريبي مجاني واحد. المدفوعات تفتح قريبًا — لا يُؤخذ أي مال على هذا الموقع اليوم.", "HAMNA 国际古兰经学院位于 Leresta 内，是一所独立学院，提供直播一对一古兰经课程和一节免费试听课。支付即将开放——今天本网站不收取任何金钱。", "HAMNA International Quran Academy berada dalam Leresta sebagai akademi berasingan dengan kelas Quran langsung 1-untuk-1 dan satu kelas percubaan percuma. Pembayaran dibuka tidak lama lagi — tiada wang diambil di laman ini hari ini."],
["Cities appear here only when a real approved tutor, approved institute or open job names that city. Online lessons work from anywhere — city pages help families who prefer a local teacher.", "تظهر المدن هنا فقط عندما يذكر معلم معتمد حقيقي أو معهد معتمد أو وظيفة مفتوحة تلك المدينة. الدروس عبر الإنترنت تعمل من أي مكان — صفحات المدن تساعد العائلات التي تفضل معلمًا محليًا.", "只有当真实的已批准导师、已批准机构或开放职位提到该城市时，城市才会出现在此处。在线课程可在任何地方进行——城市页面帮助偏好本地教师的家庭。", "Bandar muncul di sini hanya apabila tutor diluluskan sebenar, institut diluluskan atau kerja terbuka menamakan bandar itu. Pelajaran dalam talian berfungsi dari mana-mana — halaman bandar membantu keluarga yang lebih suka guru tempatan."],
["This board opens for an academy/company owner and for active team members (manager, hr, recruiter, coordinator, finance). Finance is read-only; coordinator can schedule interviews only.", "تفتح هذه اللوحة لمالك أكاديمية/شركة ولأعضاء الفريق النشطين (مدير، موارد بشرية، مجنّد، منسق، مالية). المالية للقراءة فقط؛ والمنسق يمكنه جدولة المقابلات فقط.", "此面板向学院/公司所有者和活跃团队成员（经理、人事、招聘人员、协调员、财务）开放。财务仅可查看；协调员仅可安排面试。", "Papan ini dibuka untuk pemilik akademi/syarikat dan ahli pasukan aktif (pengurus, hr, perekrut, penyelaras, kewangan). Kewangan baca sahaja; penyelaras boleh menjadualkan temu duga sahaja."],
["Download a copy of your own Leresta records (profile, requirements, offers, bookings, messages you sent, credits). Other people's contact details and documents are never included.", "نزّل نسخة من سجلات Leresta الخاصة بك (الملف، الطلبات، العروض، الحجوزات، الرسائل التي أرسلتها، الرصيد). بيانات اتصال الآخرين ومستنداتهم لا تُضمَّن أبدًا.", "下载您自己的 Leresta 记录副本（资料、需求、报价、预订、您发送的消息、积分）。他人的联系方式和文件永不包含在内。", "Muat turun salinan rekod Leresta anda sendiri (profil, keperluan, tawaran, tempahan, mesej yang anda hantar, kredit). Butiran hubungan dan dokumen orang lain tidak pernah disertakan."],
["Attachments are private to this conversation. A guardian linked to this conversation can also see them. Files are not virus-scanned (no scanner is configured yet) — only open attachments from people you know. Never attach identity documents, passwords or payment details.", "المرفقات خاصة بهذه المحادثة. يمكن لولي الأمر المرتبط بهذه المحادثة رؤيتها أيضًا. لا ترفق أبدًا مستندات هوية أو كلمات مرور أو تفاصيل دفع.", "附件仅限此对话。关联此对话的监护人也可以查看。切勿附加身份证件、密码或付款详情。", "Lampiran adalah peribadi untuk perbualan ini. Penjaga yang dipautkan ke perbualan ini juga boleh melihatnya. Jangan sekali-kali lampirkan dokumen identiti, kata laluan atau butiran pembayaran."],
["Invite a recruiter by email. The invite is recorded here; no email is sent until email sending is connected. They accept after registering with that same email.", "ادعُ مجنّدًا بالبريد الإلكتروني. تُسجل الدعوة هنا؛ لا يُرسل أي بريد حتى يتم توصيل إرسال البريد. يقبلون بعد التسجيل بنفس البريد.", "通过电子邮件邀请招聘人员。邀请记录在此处；邮件发送连接前不会发送任何邮件。他们用同一邮箱注册后接受。", "Jemput perekrut melalui e-mel. Jemputan direkodkan di sini; tiada e-mel dihantar sehingga penghantaran e-mel disambungkan. Mereka menerima selepas mendaftar dengan e-mel yang sama."],
["This page is ready and counts only real, approved profiles. Nothing is invented: when a tutor or institute is approved for this page, they will appear here.", "هذه الصفحة جاهزة وتعدّ فقط الملفات الحقيقية المعتمدة. لا شيء مختلق: عندما يُعتمد معلم أو معهد لهذه الصفحة، سيظهر هنا.", "此页面已准备好，仅统计真实的已批准资料。没有任何虚构：当导师或机构为此页面获批时，他们将出现在此处。", "Halaman ini sedia dan hanya mengira profil sebenar yang diluluskan. Tiada apa yang direka: apabila tutor atau institut diluluskan untuk halaman ini, mereka akan muncul di sini."],
["One contact request costs this many credits when payments open. Today every request is record-only: nothing is deducted and no contact details are revealed.", "يكلف طلب اتصال واحد هذا العدد من الرصيد عندما تفتح المدفوعات. اليوم كل طلب للسجل فقط: لا يُخصم شيء ولا تُكشف بيانات الاتصال.", "支付开放后，一次联系请求需这么多积分。今天每个请求仅作记录：不扣除任何东西，也不透露联系方式。", "Satu permintaan hubungan berharga sebanyak kredit ini apabila pembayaran dibuka. Hari ini setiap permintaan adalah rekod sahaja: tiada apa ditolak dan tiada butiran hubungan didedahkan."],
["Deletion is reviewed by admin first so bookings, credits and records are handled safely; it is not instant and nothing is deleted by this button alone.", "يراجع المشرف الحذف أولًا حتى تُعالج الحجوزات والرصيد والسجلات بأمان؛ ليس فوريًا ولا يُحذف شيء بهذا الزر وحده.", "删除先由管理员审核，以便安全处理预订、积分和记录；它不是即时的，仅靠此按钮不会删除任何内容。", "Pemadaman disemak oleh admin dahulu supaya tempahan, kredit dan rekod dikendalikan dengan selamat; ia tidak serta-merta dan tiada apa dipadam oleh butang ini sahaja."],
["Every subject below is a real page. Counts show only approved tutors, approved institutes and open jobs — zero means none yet, never a made-up number.", "كل مادة أدناه صفحة حقيقية. تُظهر الأعداد فقط المعلمين المعتمدين والمعاهد المعتمدة والوظائف المفتوحة — الصفر يعني لا أحد بعد، أبدًا رقم مختلق.", "下方每个科目都是真实页面。计数仅显示已批准导师、已批准机构和开放职位——零表示尚无，绝不是虚构数字。", "Setiap subjek di bawah ialah halaman sebenar. Kiraan menunjukkan hanya tutor diluluskan, institut diluluskan dan kerja terbuka — sifar bermakna belum ada, bukan nombor rekaan."],
["Payments, home tuition and verification fee stay OFF until owner approval and testing — this page cannot switch them on.", "تبقى المدفوعات والتدريس المنزلي ورسوم التحقق متوقفة حتى موافقة المالك والاختبار — هذه الصفحة لا يمكنها تشغيلها.", "支付、家教和验证费在所有者批准和测试前保持关闭——此页面无法将其开启。", "Pembayaran, tuisyen di rumah dan yuran pengesahan kekal DIMATIKAN sehingga kelulusan pemilik dan ujian — halaman ini tidak boleh menghidupkannya."],
["Guardian view: you can read this conversation and its attachments. Only the learner and tutor can send messages.", "عرض ولي الأمر: يمكنك قراءة هذه المحادثة ومرفقاتها. يمكن للطالب والمعلم فقط إرسال الرسائل.", "监护人视图：您可以阅读此对话及其附件。只有学生和导师可以发送消息。", "Pandangan penjaga: anda boleh membaca perbualan ini dan lampirannya. Hanya pelajar dan tutor boleh menghantar mesej."],
["Phone push reminders are opening soon; this list is live in your dashboard and notifications.", "تذكيرات الدفع عبر الهاتف تفتح قريبًا؛ هذه القائمة مباشرة في لوحتك وإشعاراتك.", "手机推送提醒即将开放；此列表在您的面板和通知中实时显示。", "Peringatan tolakan telefon dibuka tidak lama lagi; senarai ini langsung dalam papan pemuka dan pemberitahuan anda."],
["priority matching, featured requirement, Premium badge. Optional; buying opens with payments.", "مطابقة ذات أولوية، طلب مميز، شارة Premium. اختياري؛ الشراء يفتح مع المدفوعات.", "优先匹配、精选需求、Premium 徽章。可选；购买随支付开放。", "padanan keutamaan, keperluan ditampilkan, lencana Premium. Pilihan; pembelian dibuka dengan pembayaran."],
["everything in Pro, top ranking group, earliest access to new requirements, Featured discount.", "كل شيء في Pro، مجموعة ترتيب عليا، وصول أبكر إلى الطلبات الجديدة، خصم المميز.", "Pro 的全部内容、最高排名组、最早访问新需求、精选折扣。", "semua dalam Pro, kumpulan kedudukan teratas, akses terawal kepada keperluan baharu, diskaun Ditampilkan."],
["Create roles, tick permissions, assign them to users. Only the CEO / super admin can do this.", "أنشئ الأدوار، ضع علامة على الأذونات، عيّنها للمستخدمين. يمكن للرئيس التنفيذي / المشرف العام فقط فعل ذلك.", "创建角色、勾选权限、分配给用户。只有 CEO / 超级管理员可以这样做。", "Cipta peranan, tandakan kebenaran, tetapkan kepada pengguna. Hanya CEO / super admin boleh berbuat demikian."],
["Only approved profiles appear in search. If something is missing, you are told what and why.", "تظهر الملفات المعتمدة فقط في البحث. إذا نقص شيء، تُخبر بما هو ولماذا.", "只有已批准的资料出现在搜索中。如果缺少什么，您会被告知是什么以及为什么。", "Hanya profil diluluskan muncul dalam carian. Jika sesuatu tiada, anda diberitahu apa dan mengapa."],
["Unique codes, reward after a paid lesson and refund window, anti-abuse caps. Future feature.", "رموز فريدة، مكافأة بعد درس مدفوع وفترة استرداد، حدود مكافحة إساءة. ميزة مستقبلية.", "唯一代码、付费课程后奖励和退款窗口、防滥用上限。未来功能。", "Kod unik, ganjaran selepas pelajaran berbayar dan tempoh bayaran balik, had anti-penyalahgunaan. Ciri masa depan."],
["Contact details are never shown here. Register as a tutor and get approved to send an offer.", "بيانات الاتصال لا تظهر هنا أبدًا. سجل كمعلم واحصل على الاعتماد لإرسال عرض.", "联系方式永不在此显示。注册为导师并获批后发送报价。", "Butiran hubungan tidak pernah ditunjukkan di sini. Daftar sebagai tutor dan diluluskan untuk menghantar tawaran."],
["No approved tutors match yet — the marketplace is still filling. Post a requirement instead.", "لا معلمين معتمدين مطابقين بعد — السوق ما زال يمتلئ. انشر طلبًا بدلًا من ذلك.", "尚无匹配的已批准导师——市场仍在充实中。请改为发布需求。", "Tiada tutor diluluskan sepadan lagi — pasaran masih diisi. Siarkan keperluan sebaliknya."],
["Request account deletion? Admin will review it first; your account is not deleted instantly.", "طلب حذف الحساب؟ سيراجعه المشرف أولًا؛ حسابك لا يُحذف فورًا.", "请求删除账户？管理员将先审核；您的账户不会立即删除。", "Minta pemadaman akaun? Admin akan menyemaknya dahulu; akaun anda tidak dipadam serta-merta."],
["The database checks this too, so reviews cannot be written for lessons that never happened.", "تتحقق قاعدة البيانات من ذلك أيضًا، فلا يمكن كتابة تقييمات لدروس لم تحدث أبدًا.", "数据库也会检查这一点，因此无法为从未发生的课程撰写评价。", "Pangkalan data menyemak ini juga, jadi ulasan tidak boleh ditulis untuk pelajaran yang tidak pernah berlaku."],
["Your tutor profile is not approved yet, so the database may refuse this offer until it is.", "ملفك كمعلم غير معتمد بعد، لذا قد ترفض قاعدة البيانات هذا العرض حتى يُعتمد.", "您的导师资料尚未获批，因此数据库可能拒绝此报价，直到获批为止。", "Profil tutor anda belum diluluskan, jadi pangkalan data mungkin menolak tawaran ini sehingga ia diluluskan."],
["Private lesson links, times in each person's time zone, and bookings that cannot overlap.", "روابط دروس خاصة، أوقات في المنطقة الزمنية لكل شخص، وحجوزات لا يمكن أن تتداخل.", "私人课程链接、每人时区的时间，以及不能重叠的预订。", "Pautan pelajaran peribadi, masa dalam zon masa setiap orang, dan tempahan yang tidak boleh bertindih."],
["Contact number and documents are never shown here. Contact stays inside Leresta messages.", "رقم الاتصال والمستندات لا تظهر هنا أبدًا. يبقى التواصل داخل رسائل Leresta.", "联系电话和文件永不在此显示。联系保持在 Leresta 消息内。", "Nombor hubungan dan dokumen tidak pernah ditunjukkan di sini. Hubungan kekal dalam mesej Leresta."],
["Who may use Leresta, account rules, and what the platform is and is not responsible for.", "من يمكنه استخدام Leresta، قواعد الحساب، وما المنصة مسؤولة عنه وما ليست مسؤولة عنه.", "谁可以使用 Leresta、账户规则，以及平台负责和不负责的事项。", "Siapa boleh menggunakan Leresta, peraturan akaun, dan apa yang platform bertanggungjawab dan tidak bertanggungjawab."],
["When requirements open, yours and the tutor offers answering them will be compared here.", "عندما تفتح الطلبات، ستُقارن طلباتك وعروض المعلمين المجيبة عليها هنا.", "需求开放后，您的需求和回应它们的导师报价将在此处比较。", "Apabila keperluan dibuka, keperluan anda dan tawaran tutor yang menjawabnya akan dibandingkan di sini."],
["Payments are currently OFF (opening soon). No charge was made and no card was asked for.", "المدفوعات متوقفة حاليًا (تفتح قريبًا). لم يُخصم أي مبلغ ولم تُطلب أي بطاقة.", "支付目前已关闭（即将开放）。未收取任何费用，也未要求银行卡。", "Pembayaran kini DIMATIKAN (dibuka tidak lama lagi). Tiada caj dibuat dan tiada kad diminta."],
["Payment confirmed by the server. Thank you — your receipt is in Payment history below.", "أكد الخادم الدفع. شكرًا — إيصالك في سجل المدفوعات أدناه.", "服务器已确认付款。谢谢——您的收据在下方付款历史中。", "Pembayaran disahkan oleh pelayan. Terima kasih — resit anda dalam sejarah Pembayaran di bawah."],
["Offered by this tutor (terms agreed with the tutor; no free-trial promise by Leresta)", "يقدمه هذا المعلم (الشروط متفق عليها مع المعلم؛ لا وعد بدرس تجريبي مجاني من Leresta)", "由该导师提供（条款与导师商定；Leresta 不承诺免费试听）", "Ditawarkan oleh tutor ini (terma dipersetujui dengan tutor; tiada janji percubaan percuma oleh Leresta)"],
["It may not exist, or it has not been approved. Unapproved institutes are never shown.", "قد لا يوجد، أو لم يُعتمد بعد. المعاهد غير المعتمدة لا تظهر أبدًا.", "它可能不存在，或尚未获批。未批准的机构永不显示。", "Ia mungkin tidak wujud, atau belum diluluskan. Institut tidak diluluskan tidak pernah ditunjukkan."],
["Subject, level, language, price range and time zone. Only approved tutors are shown.", "المادة، المستوى، اللغة، نطاق السعر والمنطقة الزمنية. يظهر المعلمون المعتمدون فقط.", "科目、级别、语言、价格范围和时区。仅显示已批准导师。", "Subjek, tahap, bahasa, julat harga dan zon masa. Hanya tutor diluluskan ditunjukkan."],
["Payments are opening soon: approving here records the decision only, no money moves.", "المدفوعات تفتح قريبًا: الاعتماد هنا يسجل القرار فقط، لا يتحرك مال.", "支付即将开放：在此处批准仅记录决定，不移动金钱。", "Pembayaran dibuka tidak lama lagi: meluluskan di sini hanya merekod keputusan, tiada wang bergerak."],
["Create, edit, publish or schedule articles. Daily posting helps Google find Leresta.", "أنشئ المقالات أو حررها أو انشرها أو جدولها. النشر اليومي يساعد Google على العثور على Leresta.", "创建、编辑、发布或安排文章。每日发布有助于 Google 找到 Leresta。", "Cipta, edit, terbitkan atau jadualkan artikel. Penyiaran harian membantu Google mencari Leresta."],
["It may not exist, or it has not been approved. Unapproved profiles are never shown.", "قد لا يوجد، أو لم يُعتمد بعد. الملفات غير المعتمدة لا تظهر أبدًا.", "它可能不存在，或尚未获批。未批准的资料永不显示。", "Ia mungkin tidak wujud, atau belum diluluskan. Profil tidak diluluskan tidak pernah ditunjukkan."],
["I offer a trial lesson (terms are mine to agree — no free-trial promise by Leresta)", "أقدم درسًا تجريبيًا (الشروط لي لأتفق عليها — لا وعد بدرس تجريبي مجاني من Leresta)", "我提供试听课（条款由我商定——Leresta 不承诺免费试听）", "Saya menawarkan pelajaran percubaan (terma saya untuk dipersetujui — tiada janji percubaan percuma oleh Leresta)"],
["100 free credits on signup + 10 free every day. Replies in a conversation are free.", "100 رصيد مجاني عند التسجيل + 10 مجانية كل يوم. الردود في محادثة مجانية.", "注册得100免费积分 + 每天10免费。对话内回复免费。", "100 kredit percuma semasa daftar + 10 percuma setiap hari. Balasan dalam perbualan adalah percuma."],
["The database enforces the same rule, so this is not only hidden in the interface.", "تفرض قاعدة البيانات نفس القاعدة، لذا ليس مخفيًا في الواجهة فقط.", "数据库执行同一规则，因此这不仅仅隐藏在界面中。", "Pangkalan data menguatkuasakan peraturan yang sama, jadi ini bukan hanya disembunyikan dalam antara muka."],
["No promise of students or income — anyone who promises that is selling something", "لا وعد بطلاب أو دخل — من يعد بذلك يبيع شيئًا", "不承诺学生或收入——承诺的人在卖东西", "Tiada janji pelajar atau pendapatan — sesiapa yang menjanjikan itu menjual sesuatu"],
["Three journeys, one rule: nothing public until a real profile has been reviewed.", "ثلاث رحلات، قاعدة واحدة: لا شيء عام حتى يُراجع ملف حقيقي.", "三段旅程，一条规则：真实资料审核前没有任何公开内容。", "Tiga perjalanan, satu peraturan: tiada apa awam sehingga profil sebenar disemak."],
["Commission, payout timing, currencies and the payment provider — none final yet.", "العمولة وتوقيت الدفع والعملات ومزود الدفع — لا شيء نهائي بعد.", "佣金、付款时间、货币和支付提供商——均未最终确定。", "Komisen, masa pembayaran, mata wang dan penyedia pembayaran — tiada yang muktamad lagi."],
["e.g. Keep up with school maths, prepare for an exam in June, speak confidently…", "مثال: مواكبة رياضيات المدرسة، التحضير لامتحان في يونيو، التحدث بثقة…", "例如：跟上学校数学、准备六月考试、自信地说话…", "cth. Ikuti matematik sekolah, bersedia untuk peperiksaan pada Jun, bercakap dengan yakin…"],
["design stage. No accounts, checks, messages or payments run on this site today.", "مرحلة التصميم. لا حسابات أو فحوص أو رسائل أو مدفوعات تعمل على هذا الموقع اليوم.", "设计阶段。今天本网站没有账户、审核、消息或支付运行。", "peringkat reka bentuk. Tiada akaun, semakan, mesej atau pembayaran berjalan di laman ini hari ini."],
["Request only — the institute confirms. No payment is taken here (opening soon).", "طلب فقط — المعهد يؤكد. لا يُؤخذ دفع هنا (يفتح قريبًا).", "仅请求——机构确认。此处不收取付款（即将开放）。", "Permintaan sahaja — institut mengesahkan. Tiada pembayaran diambil di sini (dibuka tidak lama lagi)."],
["once in your lifetime as an approved tutor — they never reset daily or monthly.", "مرة واحدة في حياتك كمعلم معتمد — لا تتجدد يوميًا أو شهريًا أبدًا.", "作为已批准导师终身一次——永不每日或每月重置。", "sekali seumur hidup anda sebagai tutor diluluskan — ia tidak pernah ditetapkan semula harian atau bulanan."],
["Today's post is published. Well done — daily posting helps Google find Leresta.", "نُشر منشور اليوم. أحسنت — النشر اليومي يساعد Google على العثور على Leresta.", "今天的文章已发布。做得好——每日发布有助于 Google 找到 Leresta。", "Catatan hari ini diterbitkan. Syabas — penyiaran harian membantu Google mencari Leresta."],
["The server recorded this payment as failed/cancelled. No benefit was activated.", "سجل الخادم هذا الدفع كفاشل/ملغي. لم تُفعَّل أي ميزة.", "服务器将此付款记录为失败/取消。未激活任何权益。", "Pelayan merekod pembayaran ini sebagai gagal/dibatalkan. Tiada manfaat diaktifkan."],
["A design preview with honest empty states — no account, no data, nothing live.", "معاينة تصميم بحالات فارغة صادقة — لا حساب، لا بيانات، لا شيء مباشر.", "带诚实空状态的设计预览——无账户、无数据、无任何上线内容。", "Pratonton reka bentuk dengan keadaan kosong jujur — tiada akaun, tiada data, tiada apa langsung."],
["Booking request saved. The tutor still has to accept it; no payment was taken.", "حُفظ طلب الحجز. ما زال على المعلم قبوله؛ لم يُؤخذ أي دفع.", "预订请求已保存。导师仍需接受；未收取付款。", "Permintaan tempahan disimpan. Tutor masih perlu menerimanya; tiada pembayaran diambil."],
["Nothing is invented to fill this page, and no students or income are promised.", "لا شيء مختلق لملء هذه الصفحة، ولا يُوعد بطلاب أو دخل.", "没有虚构内容填充此页面，也不承诺学生或收入。", "Tiada apa direka untuk mengisi halaman ini, dan tiada pelajar atau pendapatan dijanjikan."],
["No availability slots yet. Save the profile first if the database asks for it.", "لا فترات توفر بعد. احفظ الملف أولًا إذا طلبت قاعدة البيانات ذلك.", "尚无可用时段。如果数据库要求，请先保存资料。", "Tiada slot ketersediaan lagi. Simpan profil dahulu jika pangkalan data memintanya."],
["You are offline. Check your connection — nothing you submit now will be saved.", "أنت غير متصل. تحقق من اتصالك — لن يُحفظ شيء ترسله الآن.", "您已离线。检查连接——您现在提交的内容不会保存。", "Anda luar talian. Semak sambungan anda — tiada apa yang anda hantar sekarang akan disimpan."],
["Points are credited only after the server confirms payment (verified webhook).", "تُضاف النقاط فقط بعد تأكيد الخادم للدفع (webhook موثق).", "积分仅在服务器确认付款后计入（已验证 webhook）。", "Mata dikreditkan hanya selepas pelayan mengesahkan pembayaran (webhook disahkan)."],
["An admin checks the requirement, matching tutors send offers, you accept one.", "يتحقق مشرف من الطلب، يرسل المعلمون المطابقون عروضًا، تقبل واحدًا.", "管理员检查需求，匹配的导师发送报价，您接受一个。", "Admin menyemak keperluan, tutor sepadan menghantar tawaran, anda menerima satu."],
["Profile submitted for review. It is not in search until an admin approves it.", "قُدم الملف للمراجعة. ليس في البحث حتى يعتمده مشرف.", "资料已提交审核。管理员批准前不在搜索中。", "Profil dihantar untuk semakan. Ia tiada dalam carian sehingga admin meluluskannya."],
["Subscription payment opens later. CEO/admin can grant Premium manually today.", "دفع الاشتراك يفتح لاحقًا. يمكن للرئيس التنفيذي/المشرف منح Premium يدويًا اليوم.", "订阅付款稍后开放。CEO/管理员今天可手动授予 Premium。", "Pembayaran langganan dibuka kemudian. CEO/admin boleh memberi Premium secara manual hari ini."],
["Guardian accounts, contact restrictions, reporting, blocking and escalation.", "حسابات ولي الأمر، قيود الاتصال، الإبلاغ، الحظر والتصعيد.", "监护人账户、联系限制、举报、屏蔽和升级。", "Akaun penjaga, sekatan hubungan, laporan, sekat dan peningkatan."],
["Intro video uploaded — sign in as a learner/guardian to watch it in the app.", "رُفع فيديو التعريف — سجل كطالب/ولي أمر لمشاهدته في التطبيق.", "介绍视频已上传——以学生/监护人身份登录在应用中观看。", "Video pengenalan dimuat naik — log masuk sebagai pelajar/penjaga untuk menontonnya dalam aplikasi."],
["days (Premium: 50% discount). Replies inside a conversation are always free.", "أيام (Premium: خصم 50%). الردود داخل محادثة مجانية دائمًا.", "天（Premium：50%折扣）。对话内回复始终免费。", "hari (Premium: diskaun 50%). Balasan dalam perbualan sentiasa percuma."],
["Describe what you need in four short steps. This preview publishes nothing.", "صف ما تحتاجه في أربع خطوات قصيرة. هذه المعاينة لا تنشر شيئًا.", "用四个简短步骤描述您的需求。此预览不发布任何内容。", "Terangkan apa yang anda perlukan dalam empat langkah pendek. Pratonton ini tidak menerbitkan apa-apa."],
["Notice periods for learners and tutors, and what happens to the lesson fee.", "فترات الإشعار للطلاب والمعلمين، وما يحدث لرسوم الدرس.", "学生和导师的通知期，以及课程费会怎样。", "Tempoh notis untuk pelajar dan tutor, dan apa berlaku kepada yuran pelajaran."],
["Teacher saved. Teachers show publicly only while the institute is approved.", "حُفظ المعلم. يظهر المعلمون علنًا فقط أثناء اعتماد المعهد.", "教师已保存。仅当机构获批时教师才公开显示。", "Guru disimpan. Guru ditunjukkan secara awam hanya semasa institut diluluskan."],
["It may have closed or never existed. Open jobs are listed on the Jobs page.", "قد يكون أُغلق أو لم يوجد أبدًا. الوظائف المفتوحة مدرجة في صفحة الوظائف.", "它可能已关闭或从不存在。开放职位列在职位页面。", "Ia mungkin telah ditutup atau tidak pernah wujud. Kerja terbuka disenaraikan di halaman Kerja."],
["Planned protections, stated as plans — not as protections already running.", "حمايات مخططة، مذكورة كخطط — لا كحمايات تعمل بالفعل.", "计划中的保护，以计划形式说明——不是已运行的保护。", "Perlindungan dirancang, dinyatakan sebagai rancangan — bukan perlindungan yang sudah berjalan."],
["What data is collected, why, who can see it, and how to delete an account.", "ما البيانات التي تُجمع، ولماذا، ومن يمكنه رؤيتها، وكيفية حذف حساب.", "收集什么数据、为什么、谁能看到，以及如何删除账户。", "Data apa dikumpul, mengapa, siapa boleh melihatnya, dan cara memadam akaun."],
["Accounts are not open yet. This is the planned first step, shown honestly.", "الحسابات غير مفتوحة بعد. هذه الخطوة الأولى المخططة، معروضة بصدق.", "账户尚未开放。这是计划的第一步，诚实展示。", "Akaun belum dibuka. Ini langkah pertama dirancang, ditunjukkan dengan jujur."],
["The learner compares offers and chooses. Keep contact inside the platform.", "يقارن الطالب العروض ويختار. أبقِ التواصل داخل المنصة.", "学生比较报价并选择。保持联系在平台内。", "Pelajar membandingkan tawaran dan memilih. Kekalkan hubungan dalam platform."],
["New offers, bookings, messages, reviews and requirements will appear here.", "ستظهر العروض والحجوزات والرسائل والتقييمات والطلبات الجديدة هنا.", "新报价、预订、消息、评价和需求将出现在此处。", "Tawaran, tempahan, mesej, ulasan dan keperluan baharu akan muncul di sini."],
["credits (Premium tutors pay half). Promoting your listing (Featured) costs", "رصيد (معلمو Premium يدفعون النصف). ترويج إدراجك (مميز) يكلف", "积分（Premium 导师付一半）。推广您的列表（精选）需", "kredit (tutor Premium bayar separuh). Mempromosikan penyenaraian anda (Ditampilkan) berharga"],
["User suspended. Their listing is hidden and existing bookings are flagged.", "عُلّق المستخدم. إدراجه مخفي والحجوزات الحالية معلّمة.", "用户已暂停。其列表已隐藏，现有预订已标记。", "Pengguna digantung. Penyenaraiannya disembunyikan dan tempahan sedia ada ditandakan."],
["Plain rules, published before launch. The same order applies to everyone.", "قواعد بسيطة، منشورة قبل الإطلاق. نفس الترتيب ينطبق على الجميع.", "简单规则，发布前公布。相同顺序适用于所有人。", "Peraturan mudah, diterbitkan sebelum pelancaran. Susunan sama terpakai untuk semua."],
["This page does not exist or has moved. Nothing is broken in your account.", "هذه الصفحة غير موجودة أو نُقلت. لا شيء مكسور في حسابك.", "此页面不存在或已移动。您的账户没有任何损坏。", "Halaman ini tidak wujud atau telah berpindah. Tiada apa rosak dalam akaun anda."],
["Filter approved profiles by subject, level, language, budget and checks.", "رشّح الملفات المعتمدة حسب المادة والمستوى واللغة والميزانية والفحوص.", "按科目、级别、语言、预算和审核筛选已批准资料。", "Tapis profil diluluskan mengikut subjek, tahap, bahasa, bajet dan semakan."],
["I consent to lesson recording (default OFF; recording only with consent)", "أوافق على تسجيل الدرس (متوقف افتراضيًا؛ التسجيل فقط بالموافقة)", "我同意录制课程（默认关闭；仅经同意录制）", "Saya bersetuju rakaman pelajaran (DIMATIKAN secara lalai; rakaman hanya dengan persetujuan)"],
["Lesson fee is set by the tutor and shown on the profile before you book.", "رسوم الدرس يحددها المعلم وتظهر في الملف قبل الحجز.", "课程费由导师设定，预订前显示在资料中。", "Yuran pelajaran ditetapkan oleh tutor dan ditunjukkan pada profil sebelum anda menempah."],
["Private — only you and admin. Every admin view/download is logged below.", "خاص — أنت والمشرف فقط. كل عرض/تنزيل للمشرف مسجل أدناه.", "私密——仅您和管理员。管理员每次查看/下载都记录在下方。", "Peribadi — anda dan admin sahaja. Setiap paparan/muat turun admin direkod di bawah."],
["Your previous payment is already confirmed, so no new payment was taken.", "دفعك السابق مؤكد بالفعل، لذا لم يُؤخذ دفع جديد.", "您之前的付款已确认，因此未收取新付款。", "Pembayaran anda sebelumnya sudah disahkan, jadi tiada pembayaran baharu diambil."],
["New articles will appear here. Admin publishes from Blog posts (daily).", "ستظهر مقالات جديدة هنا. ينشر المشرف من منشورات المدونة (يوميًا).", "新文章将出现在此处。管理员从博客文章发布（每日）。", "Artikel baharu akan muncul di sini. Admin menerbitkan dari catatan Blog (harian)."],
["You are logged in, but no Leresta profile exists for this account yet.", "أنت مسجل الدخول، لكن لا يوجد ملف Leresta لهذا الحساب بعد.", "您已登录，但此账户尚无 Leresta 资料。", "Anda log masuk, tetapi tiada profil Leresta untuk akaun ini lagi."],
["Search approved tutors, or post a requirement and compare real offers.", "ابحث عن معلمين معتمدين، أو انشر طلبًا وقارن عروضًا حقيقية.", "搜索已批准导师，或发布需求并比较真实报价。", "Cari tutor diluluskan, atau siarkan keperluan dan bandingkan tawaran sebenar."],
["Your profile is approved. Answer requirements where you genuinely fit.", "ملفك معتمد. أجب عن الطلبات التي تناسبك حقًا.", "您的资料已获批。回答您真正适合的需求。", "Profil anda diluluskan. Jawab keperluan yang anda benar-benar sesuai."],
["No completed lessons yet, so no earnings to show. Nothing is invented.", "لا دروس مكتملة بعد، لذا لا أرباح لعرضها. لا شيء مختلق.", "尚无完成课程，因此没有收益可显示。没有任何虚构。", "Tiada pelajaran selesai lagi, jadi tiada pendapatan untuk ditunjukkan. Tiada apa direka."],
["No homework or progress notes yet. The tutor adds these after lessons.", "لا واجبات أو ملاحظات تقدم بعد. يضيفها المعلم بعد الدروس.", "尚无作业或进度备注。导师在课程后添加。", "Tiada kerja rumah atau nota kemajuan lagi. Tutor menambah ini selepas pelajaran."],
["Payments are not set up yet; no card details are ever asked for here.", "المدفوعات غير معدة بعد؛ لا تُطلب تفاصيل بطاقة هنا أبدًا.", "支付尚未设置；此处永不要求银行卡详情。", "Pembayaran belum disediakan; butiran kad tidak pernah diminta di sini."],
["A booking appears here only from a real request or an accepted offer.", "يظهر حجز هنا فقط من طلب حقيقي أو عرض مقبول.", "预订仅从真实请求或已接受报价出现在此处。", "Tempahan muncul di sini hanya dari permintaan sebenar atau tawaran diterima."],
["No reviews yet. A review is only possible after a completed booking.", "لا تقييمات بعد. التقييم ممكن فقط بعد حجز مكتمل.", "尚无评价。评价仅在预订完成后可能。", "Tiada ulasan lagi. Ulasan hanya mungkin selepas tempahan selesai."],
["Not added yet — the tutor adds the private link; students only Join.", "لم يُضف بعد — يضيف المعلم الرابط الخاص؛ الطلاب ينضمون فقط.", "尚未添加——导师添加私人链接；学生仅加入。", "Belum ditambah — tutor menambah pautan peribadi; pelajar hanya Sertai."],
["Nothing on this page is approved, in force or legally reviewed yet.", "لا شيء في هذه الصفحة معتمد أو ساري أو مراجع قانونيًا بعد.", "此页面没有任何内容已获批、生效或经法律审核。", "Tiada apa di halaman ini diluluskan, berkuat kuasa atau disemak undang-undang lagi."],
["Organisation profile, roster and admissions. Manual approval first.", "ملف المنظمة والقائمة والقبول. الاعتماد اليدوي أولًا.", "组织资料、名册和招生。先手动批准。", "Profil organisasi, senarai dan kemasukan. Kelulusan manual dahulu."],
["Files uploaded. Documents are private and waiting for admin review.", "رُفعت الملفات. المستندات خاصة وتنتظر مراجعة المشرف.", "文件已上传。文件私密，等待管理员审核。", "Fail dimuat naik. Dokumen peribadi dan menunggu semakan admin."],
["An account is only needed to message or book — not to look around.", "الحساب مطلوب فقط للمراسلة أو الحجز — لا للنظر حولك.", "账户仅用于发消息或预订——浏览不需要。", "Akaun hanya diperlukan untuk mesej atau tempah — bukan untuk melihat-lihat."],
["Admissions that come through Leresta are tracked in one dashboard.", "القبول الذي يأتي عبر Leresta يُتتبع في لوحة واحدة.", "通过 Leresta 的招生在一个面板中跟踪。", "Kemasukan yang datang melalui Leresta dijejak dalam satu papan pemuka."],
["If this email has an account, a password reset link is on its way.", "إذا كان لهذا البريد حساب، رابط إعادة تعيين كلمة المرور في الطريق.", "如果此邮箱有账户，密码重置链接正在发送。", "Jika e-mel ini mempunyai akaun, pautan tetapan semula kata laluan dalam perjalanan."],
["Documents uploaded. They are private and waiting for admin review.", "رُفعت المستندات. هي خاصة وتنتظر مراجعة المشرف.", "文件已上传。它们私密，等待管理员审核。", "Dokumen dimuat naik. Ia peribadi dan menunggu semakan admin."],
["When an employer invites you to an interview, it will appear here.", "عندما يدعوك صاحب عمل لمقابلة، ستظهر هنا.", "当雇主邀请您面试时，它将出现在此处。", "Apabila majikan menjemput anda ke temu duga, ia akan muncul di sini."],
["Level, language, budget and more filters are on the results page.", "المستوى واللغة والميزانية ومزيد من المرشحات في صفحة النتائج.", "级别、语言、预算和更多筛选在结果页面。", "Tahap, bahasa, bajet dan lebih banyak penapis di halaman hasil."],
["When a refund applies, who decides, and how disputes are handled.", "متى ينطبق الاسترداد، من يقرر، وكيف تُعالج النزاعات.", "退款何时适用、谁决定，以及争议如何处理。", "Apabila bayaran balik terpakai, siapa memutuskan, dan cara pertikaian dikendalikan."],
["This page belongs to your account, so it only opens after log in.", "هذه الصفحة تخص حسابك، لذا تفتح فقط بعد تسجيل الدخول.", "此页面属于您的账户，因此仅登录后打开。", "Halaman ini milik akaun anda, jadi ia hanya dibuka selepas log masuk."],
["Nothing is in the database list yet — an admin must add it first.", "لا شيء في قائمة قاعدة البيانات بعد — يجب على مشرف إضافته أولًا.", "数据库列表中尚无内容——管理员必须先添加。", "Tiada apa dalam senarai pangkalan data lagi — admin mesti menambahnya dahulu."],
["A person reviews it; unapproved profiles never appear in search.", "يراجعه شخص؛ الملفات غير المعتمدة لا تظهر في البحث أبدًا.", "由真人审核；未批准资料永不出现在搜索中。", "Seseorang menyemaknya; profil tidak diluluskan tidak pernah muncul dalam carian."],
["Send offers where you fit; ignore the rest without penalty talk.", "أرسل عروضًا حيث تناسب؛ تجاهل الباقي دون حديث عقوبة.", "在适合处发送报价；忽略其余，无惩罚之说。", "Hantar tawaran di mana anda sesuai; abaikan selebihnya tanpa cakap penalti."],
["Documents checked — give blue Verified badge (only with Approve)", "فُحصت المستندات — امنح شارة موثّق الزرقاء (فقط مع الاعتماد)", "文件已审核——给予蓝色已验证徽章（仅与批准一起）", "Dokumen disemak — beri lencana Disahkan biru (hanya dengan Lulus)"],
["Sign in with your HAMNA account below to see your own class fee.", "سجل بحساب HAMNA أدناه لرؤية رسوم فصلك الخاصة.", "在下方用您的 HAMNA 账户登录查看自己的课程费。", "Log masuk dengan akaun HAMNA anda di bawah untuk melihat yuran kelas anda sendiri."],
["admissions that come through Leresta are recorded, not guessed.", "القبول الذي يأتي عبر Leresta يُسجل، لا يُخمن.", "通过 Leresta 的招生被记录，而非猜测。", "kemasukan yang datang melalui Leresta direkod, bukan diteka."],
["Independent tutor status, conduct, checks and profile approval.", "حالة المعلم المستقل والسلوك والفحوص واعتماد الملف.", "独立导师身份、行为、审核和资料批准。", "Status tutor bebas, kelakuan, semakan dan kelulusan profil."],
["One level is applied to all chosen subjects in this basic form.", "يُطبق مستوى واحد على كل المواد المختارة في هذا النموذج الأساسي.", "在此基本表格中，一个级别适用于所有选定科目。", "Satu tahap terpakai untuk semua subjek dipilih dalam borang asas ini."],
["everything in Starter, higher ranking, half-price lead credits.", "كل شيء في Starter، ترتيب أعلى، رصيد طلبات بنصف السعر.", "Starter 的全部内容、更高排名、半价线索积分。", "semua dalam Starter, kedudukan lebih tinggi, kredit lead separuh harga."],
["It may not exist, or it is still a draft / scheduled for later.", "قد لا يوجد، أو ما زال مسودة / مجدولًا لاحقًا.", "它可能不存在，或仍是草稿/安排稍后。", "Ia mungkin tidak wujud, atau masih draf / dijadualkan kemudian."],
["Private lesson link, your own time zone, clear booking states.", "رابط درس خاص، منطقتك الزمنية، حالات حجز واضحة.", "私人课程链接、您的时区、清晰的预订状态。", "Pautan pelajaran peribadi, zon masa anda sendiri, keadaan tempahan jelas."],
["What exists today, what does not, and where each answer lives.", "ما يوجد اليوم، وما لا يوجد، وأين تعيش كل إجابة.", "今天有什么、没有什么，以及每个答案在哪里。", "Apa wujud hari ini, apa tidak, dan di mana setiap jawapan berada."],
["Countries you teach students from — select as many as you want", "الدول التي تدرّس طلابًا منها — اختر بقدر ما تريد", "您教授学生的国家——想选多少选多少", "Negara anda mengajar pelajar dari — pilih sebanyak yang anda mahu"],
["Message a tutor or institute, or open Messages from a booking.", "راسل معلمًا أو معهدًا، أو افتح الرسائل من حجز.", "给导师或机构发消息，或从预订打开消息。", "Mesej tutor atau institut, atau buka Mesej dari tempahan."],
["Working name — domain and trademark checks are still pending.", "اسم عمل — فحوص النطاق والعلامة التجارية ما زالت معلقة.", "工作名称——域名和商标检查仍待定。", "Nama kerja — semakan domain dan tanda dagangan masih belum selesai."],
["Booking requests are sent from a learner or guardian account.", "طلبات الحجز تُرسل من حساب طالب أو ولي أمر.", "预订请求从学生或监护人账户发送。", "Permintaan tempahan dihantar dari akaun pelajar atau penjaga."],
["Your subjects, rate, languages and hours, in your time zone.", "موادك وسعرك ولغاتك وساعاتك، في منطقتك الزمنية.", "您的科目、费用、语言和时间，按您的时区。", "Subjek, kadar, bahasa dan jam anda, dalam zon masa anda."],
["Payout and commission rules will be published before launch.", "ستُنشر قواعد الدفع والعمولة قبل الإطلاق.", "付款和佣金规则将在发布前公布。", "Peraturan pembayaran dan komisen akan diterbitkan sebelum pelancaran."],
["Courses and a tutor roster, only with approved people on it.", "دورات وقائمة معلمين، فقط بأشخاص معتمدين فيها.", "课程和教师名册，仅包含已批准人员。", "Kursus dan senarai tutor, hanya dengan orang diluluskan di dalamnya."],
["100 free credits on signup and 10 free every day. Your first", "100 رصيد مجاني عند التسجيل و10 مجانية كل يوم. أول", "注册得100免费积分，每天10免费。您的前", "100 kredit percuma semasa daftar dan 10 percuma setiap hari. Pertama anda"],
["Every policy is still a draft. See the list and its status.", "كل سياسة ما زالت مسودة. انظر القائمة وحالتها.", "每项政策仍是草稿。查看列表及其状态。", "Setiap polisi masih draf. Lihat senarai dan statusnya."],
["Who are you? Student, tutor, institute, or guardian/parent.", "من أنت؟ طالب، معلم، معهد، أو ولي أمر/والد.", "您是谁？学生、导师、机构，还是监护人/家长。", "Siapa anda? Pelajar, tutor, institut, atau penjaga/ibu bapa."],
["No public phone numbers or identity documents on profiles.", "لا أرقام هواتف عامة أو مستندات هوية على الملفات.", "资料上没有公开电话号码或身份证件。", "Tiada nombor telefon awam atau dokumen identiti pada profil."],
["Submit for review. Admin checks the listing and documents.", "قدم للمراجعة. يتحقق المشرف من الإدراج والمستندات.", "提交审核。管理员检查列表和文件。", "Hantar untuk semakan. Admin menyemak penyenaraian dan dokumen."],
["Payout request saved for admin review. No money has moved.", "حُفظ طلب الدفع لمراجعة المشرف. لم يتحرك مال.", "付款请求已保存待管理员审核。没有金钱移动。", "Permintaan pembayaran disimpan untuk semakan admin. Tiada wang bergerak."],
["Subject (type it if not listed, or leave the ticked ones)", "المادة (اكتبها إن لم تكن مدرجة، أو اترك المعلّمة)", "科目（如未列出请填写，或保留已勾选的）", "Subjek (taip jika tidak disenaraikan, atau tinggalkan yang ditanda)"],
["Offer accepted and booking created. No payment was taken.", "قُبل العرض وأُنشئ الحجز. لم يُؤخذ أي دفع.", "报价已接受，预订已创建。未收取付款。", "Tawaran diterima dan tempahan dicipta. Tiada pembayaran diambil."],
["Tap one — you can change it before creating the account.", "اضغط واحدًا — يمكنك تغييره قبل إنشاء الحساب.", "点选一个——创建账户前可更改。", "Ketik satu — anda boleh menukarnya sebelum mencipta akaun."],
["offers are FREE — no points. After that, one offer costs", "العروض مجانية — لا نقاط. بعد ذلك، عرض واحد يكلف", "报价免费——不扣点。之后，一次报价需", "tawaran PERCUMA — tiada mata. Selepas itu, satu tawaran berharga"],
["Earnings balance (USD, paid out only when payments open)", "رصيد الأرباح (دولار، يُدفع فقط عندما تفتح المدفوعات)", "收益余额（美元，仅支付开放后付出）", "Baki pendapatan (USD, dibayar hanya apabila pembayaran dibuka)"],
["Describe what you need; approved tutors can send offers.", "صف ما تحتاجه؛ يمكن للمعلمين المعتمدين إرسال عروض.", "描述您的需求；已批准导师可发送报价。", "Terangkan apa yang anda perlukan; tutor diluluskan boleh menghantar tawaran."],
["Checks, children, reviews and disputes, in plain words.", "الفحوص والأطفال والتقييمات والنزاعات، بكلمات بسيطة.", "审核、儿童、评价和争议，用简单的话。", "Semakan, kanak-kanak, ulasan dan pertikaian, dalam kata mudah."],
["Save your tutor profile first, then upload photo/video.", "احفظ ملفك كمعلم أولًا، ثم ارفع الصورة/الفيديو.", "先保存导师资料，然后上传照片/视频。", "Simpan profil tutor anda dahulu, kemudian muat naik foto/video."],
["Only PDF, JPG, PNG, WebP or text files can be attached.", "يمكن إرفاق ملفات PDF أو JPG أو PNG أو WebP أو نص فقط.", "仅可附加 PDF、JPG、PNG、WebP 或文本文件。", "Hanya fail PDF, JPG, PNG, WebP atau teks boleh dilampirkan."],
["listings are reviewed by a person, not auto-published.", "الإدراجات يراجعها شخص، لا تُنشر تلقائيًا.", "列表由真人审核，不自动发布。", "penyenaraian disemak oleh seseorang, bukan diterbitkan automatik."],
["Each staff member sees only the work assigned to them.", "كل موظف يرى فقط العمل المعين له.", "每位员工仅看到分配给他们的工作。", "Setiap kakitangan melihat hanya kerja yang ditugaskan kepada mereka."],
["Metrics are admin/CEO only — enforced by the database.", "المقاييس للمشرف/الرئيس التنفيذي فقط — تفرضها قاعدة البيانات.", "指标仅限管理员/CEO——由数据库强制。", "Metrik admin/CEO sahaja — dikuatkuasakan oleh pangkalan data."],
["Finance maker/checker (record-only while payments OFF)", "مالية صانع/مدقق (للسجل فقط أثناء إيقاف المدفوعات)", "财务制单/审核（支付关闭期间仅记录）", "Kewangan pembuat/penyemak (rekod sahaja semasa pembayaran DIMATIKAN)"],
["No saved cards. Only the last 4 digits are ever shown.", "لا بطاقات محفوظة. تظهر آخر 4 أرقام فقط أبدًا.", "不保存银行卡。仅显示最后4位数字。", "Tiada kad disimpan. Hanya 4 digit terakhir pernah ditunjukkan."],
["Languages — select as many as this teacher teaches in", "اللغات — اختر بقدر ما يدرّس به هذا المعلم", "语言——选择该教师授课的任意多种", "Bahasa — pilih sebanyak yang guru ini mengajar dalam"],
["Save your institute listing first, then add teachers.", "احفظ إدراج معهدك أولًا، ثم أضف المعلمين.", "先保存机构列表，然后添加教师。", "Simpan penyenaraian institut anda dahulu, kemudian tambah guru."],
["Searching, posting a requirement and messaging: free.", "البحث ونشر طلب والمراسلة: مجاني.", "搜索、发布需求和发消息：免费。", "Mencari, menyiarkan keperluan dan mesej: percuma."],
["e.g. For your own students only; do not redistribute.", "مثال: لطلابك فقط؛ لا تعيد التوزيع.", "例如：仅供您的学生；请勿再分发。", "cth. Untuk pelajar anda sahaja; jangan edarkan semula."],
["Attach a file (PDF, JPG, PNG, WebP or text, max 5 MB)", "أرفق ملفًا (PDF، JPG، PNG، WebP أو نص، بحد أقصى 5 MB)", "附加文件（PDF、JPG、PNG、WebP 或文本，最大 5 MB）", "Lampirkan fail (PDF, JPG, PNG, WebP atau teks, maks 5 MB)"],
["No invented reviews to make a new profile look busy.", "لا تقييمات مختلقة لجعل ملف جديد يبدو مشغولًا.", "没有虚构评价让新资料显得忙碌。", "Tiada ulasan rekaan untuk membuat profil baharu kelihatan sibuk."],
["Manual approval first, then profiles and admissions.", "الاعتماد اليدوي أولًا، ثم الملفات والقبول.", "先手动批准，然后资料和招生。", "Kelulusan manual dahulu, kemudian profil dan kemasukan."],
["Check the address, or start again from a page below.", "تحقق من العنوان، أو ابدأ مجددًا من صفحة أدناه.", "检查地址，或从下方页面重新开始。", "Semak alamat, atau mula semula dari halaman di bawah."],
["Download opened in a new tab (link valid 5 minutes).", "فُتح التنزيل في علامة تبويب جديدة (الرابط صالح 5 دقائق).", "下载在新标签页打开（链接有效5分钟）。", "Muat turun dibuka dalam tab baharu (pautan sah 5 minit)."],
["The planned tutor journey, with no income promises.", "رحلة المعلم المخططة، دون وعود دخل.", "计划中的导师旅程，无收入承诺。", "Perjalanan tutor dirancang, tanpa janji pendapatan."],
["This suspension is permanent unless admin lifts it.", "هذا التعليق دائم ما لم يرفعه المشرف.", "此暂停是永久的，除非管理员解除。", "Penggantungan ini kekal melainkan admin mengangkatnya."],
["Use the email and password of your Leresta account.", "استخدم بريد وكلمة مرور حساب Leresta الخاص بك.", "使用您的 Leresta 账户邮箱和密码。", "Gunakan e-mel dan kata laluan akaun Leresta anda."],
["Publish date/time (empty = now; future = scheduled)", "تاريخ/وقت النشر (فارغ = الآن؛ مستقبل = مجدول)", "发布日期/时间（空=现在；未来=已安排）", "Tarikh/masa terbit (kosong = sekarang; masa depan = dijadualkan)"],
["Nothing matches — because nothing is published yet", "لا شيء يطابق — لأنه لا شيء منشور بعد", "没有匹配——因为尚无任何发布", "Tiada apa sepadan — kerana tiada apa diterbitkan lagi"],
["Your next offer is FREE — no points will be taken.", "عرضك التالي مجاني — لن تُؤخذ نقاط.", "您的下一次报价免费——不扣点。", "Tawaran anda seterusnya PERCUMA — tiada mata diambil."],
["Request payout (admin reviews; no money moves yet)", "اطلب الدفع (يراجع المشرف؛ لا مال يتحرك بعد)", "请求付款（管理员审核；尚无金钱移动）", "Minta pembayaran (admin menyemak; tiada wang bergerak lagi)"],
["Requests, scheduled lessons and their real status.", "الطلبات والدروس المجدولة وحالتها الحقيقية.", "请求、已安排课程及其真实状态。", "Permintaan, pelajaran dijadualkan dan status sebenar mereka."],
["Finance — marketplace vs academy (Leresta records)", "المالية — السوق مقابل الأكاديمية (سجلات Leresta)", "财务——市场与学院（Leresta 记录）", "Kewangan — pasaran vs akademi (rekod Leresta)"],
["so families can compare without chasing messages.", "حتى تقارن العائلات دون مطاردة الرسائل.", "以便家庭无需追逐消息即可比较。", "supaya keluarga boleh membandingkan tanpa mengejar mesej."],
["Identity and qualifications, submitted privately.", "الهوية والمؤهلات، مقدمة بشكل خاص.", "身份和资格，私下提交。", "Identiti dan kelayakan, dihantar secara peribadi."],
["No payment is taken; payments are not set up yet.", "لا يُؤخذ دفع؛ المدفوعات غير معدة بعد.", "不收取付款；支付尚未设置。", "Tiada pembayaran diambil; pembayaran belum disediakan."],
["Lesson languages — select as many as you teach in", "لغات الدرس — اختر بقدر ما تدرّس به", "授课语言——选择您授课的任意多种", "Bahasa pelajaran — pilih sebanyak yang anda mengajar dalam"],
["Subjects — select as many as this teacher teaches", "المواد — اختر بقدر ما يدرّسه هذا المعلم", "科目——选择该教师教授的任意多门", "Subjek — pilih sebanyak yang guru ini mengajar"],
["Check it the way a matching tutor would read it.", "تحقق منه كما سيقرأه معلم مطابق.", "以匹配导师阅读的方式检查它。", "Semaknya seperti tutor sepadan akan membacanya."],
["Reviews exist only where a lesson was completed.", "التقييمات موجودة فقط حيث اكتمل درس.", "评价仅存在于已完成课程处。", "Ulasan wujud hanya di mana pelajaran selesai."],
["Describe what you need and compare tutor offers.", "صف ما تحتاجه وقارن عروض المعلمين.", "描述您的需求并比较导师报价。", "Terangkan apa yang anda perlukan dan bandingkan tawaran tutor."],
["standard listing, free leads + credits as above.", "إدراج قياسي، طلبات مجانية + رصيد كما أعلاه.", "标准列表、免费线索 + 如上积分。", "penyenaraian standard, lead percuma + kredit seperti di atas."],
["HAMNA Academy lessons paid through the platform:", "دروس أكاديمية HAMNA المدفوعة عبر المنصة:", "通过平台支付的 HAMNA 学院课程：", "Pelajaran Akademi HAMNA dibayar melalui platform:"],
["Daily posting: no blog post published today yet.", "النشر اليومي: لا منشور مدونة منشور اليوم بعد.", "每日发布：今天尚无博客文章发布。", "Penyiaran harian: tiada catatan blog diterbitkan hari ini lagi."],
["booking(s) flagged — a participant is suspended.", "حجز/حجوزات معلّمة — مشارك معلّق.", "个预订已标记——参与者被暂停。", "tempahan ditandakan — peserta digantung."],
["Business settings — commission, credits, toggles", "إعدادات العمل — العمولة، الرصيد، المفاتيح", "业务设置——佣金、积分、开关", "Tetapan perniagaan — komisen, kredit, togol"],
["No custom roles yet. Create the first one above.", "لا أدوار مخصصة بعد. أنشئ الأول أعلاه.", "尚无自定义角色。在上方创建第一个。", "Tiada peranan tersuai lagi. Cipta yang pertama di atas."],
["No alert threshold is breached right now.", "لا حد تنبيه مخترق الآن.", "目前没有警报阈值被突破。", "Tiada ambang amaran dilanggar sekarang."],
["Attachment must be 5 MB or smaller.", "يجب أن يكون المرفق 5 MB أو أصغر.", "附件必须为 5 MB 或更小。", "Lampiran mesti 5 MB atau lebih kecil."],
["Private note (team + admin only)", "ملاحظة خاصة (الفريق + المشرف فقط)", "私人备注（仅团队+管理员）", "Nota peribadi (pasukan + admin sahaja)"],
["Contact requests (record only)", "طلبات الاتصال (للسجل فقط)", "联系请求（仅记录）", "Permintaan hubungan (rekod sahaja)"],
["Edit thresholds & hiring rules", "حرر الحدود وقواعد التوظيف", "编辑阈值和招聘规则", "Edit ambang & peraturan pengambilan"],
["Request contact (record only)", "اطلب الاتصال (للسجل فقط)", "请求联系（仅记录）", "Minta hubungan (rekod sahaja)"],
["Meeting link (https, private)", "رابط الاجتماع (https، خاص)", "会议链接（https，私密）", "Pautan mesyuarat (https, peribadi)"],
["No approved listings here yet", "لا إدراجات معتمدة هنا بعد", "此处尚无已批准列表", "Tiada penyenaraian diluluskan di sini lagi"],
["Hiring packages (record only)", "حزم التوظيف (للسجل فقط)", "招聘套餐（仅记录）", "Pakej pengambilan (rekod sahaja)"],
["Request package (record only)", "اطلب حزمة (للسجل فقط)", "请求套餐（仅记录）", "Minta pakej (rekod sahaja)"],
["No packages configured yet.", "لا حزم معدة بعد.", "尚无配置套餐。", "Tiada pakej dikonfigurasi lagi."],
["Credits per contact request", "الرصيد لكل طلب اتصال", "每次联系请求的积分", "Kredit setiap permintaan hubungan"],
["Hiring packages (JSON list)", "حزم التوظيف (قائمة JSON)", "招聘套餐（JSON 列表）", "Pakej pengambilan (senarai JSON)"],
["Verification expiring count", "عدد التحقق المنتهي", "到期验证计数", "Kiraan pengesahan tamat"],
["verification expiring 30d", "تحقق ينتهي خلال 30 يومًا", "30天内到期的验证", "pengesahan tamat 30 hari"],
["Team invitations for you", "دعوات فريق لك", "给您的团队邀请", "Jemputan pasukan untuk anda"],
["Request account deletion", "اطلب حذف الحساب", "请求删除账户", "Minta pemadaman akaun"],
["Operations & monitoring", "العمليات والمراقبة", "运营与监控", "Operasi & pemantauan"],
["Your role on this board", "دورك على هذه اللوحة", "您在此面板的角色", "Peranan anda pada papan ini"],
["Download my data (JSON)", "نزّل بياناتي (JSON)", "下载我的数据（JSON）", "Muat turun data saya (JSON)"],
["Error-alert thresholds", "حدود تنبيه الأخطاء", "错误警报阈值", "Ambang amaran ralat"],
["Backup max age (hours)", "أقصى عمر للنسخة الاحتياطية (ساعات)", "备份最大年龄（小时）", "Umur maksimum sandaran (jam)"],
["Interview date & time", "تاريخ ووقت المقابلة", "面试日期和时间", "Tarikh & masa temu duga"],
["credits, not deducted", "رصيد، لم يُخصم", "积分，未扣除", "kredit, tidak ditolak"],
["Hiring rules & alerts", "قواعد التوظيف والتنبيهات", "招聘规则与警报", "Peraturan pengambilan & amaran"],
["Message to candidate", "رسالة إلى المرشح", "给候选人的消息", "Mesej kepada calon"],
["View in tutor search", "اعرض في بحث المعلمين", "在导师搜索中查看", "Lihat dalam carian tutor"],
["Contact-credit rules", "قواعد رصيد الاتصال", "联系积分规则", "Peraturan kredit hubungan"],
["approved institutes", "معاهد معتمدة", "已批准机构", "institut diluluskan"],
["No jobs posted yet.", "لا وظائف منشورة بعد.", "尚无发布职位。", "Tiada kerja disiarkan lagi."],
["No hiring board yet", "لا لوحة توظيف بعد", "尚无招聘面板", "Tiada papan pengambilan lagi"],
["No applicants yet.", "لا متقدمين بعد.", "尚无申请人。", "Tiada pemohon lagi."],
["Schedule interview", "جدول مقابلة", "安排面试", "Jadualkan temu duga"],
["No recruiters yet.", "لا مجنّدين بعد.", "尚无招聘人员。", "Tiada perekrut lagi."],
["backup age (hours)", "عمر النسخة الاحتياطية (ساعات)", "备份年龄（小时）", "umur sandaran (jam)"],
["Errors in 24 hours", "أخطاء في 24 ساعة", "24小时内错误", "Ralat dalam 24 jam"],
["Deletion requested", "طُلب الحذف", "已请求删除", "Pemadaman diminta"],
["Recruiters / team", "المجنّدون / الفريق", "招聘人员 / 团队", "Perekrut / pasukan"],
["Tutors by subject", "معلمون حسب المادة", "按科目找导师", "Tutor mengikut subjek"],
["Accept invitation", "اقبل الدعوة", "接受邀请", "Terima jemputan"],
["Teach on Leresta", "درّس على Leresta", "在 Leresta 授课", "Mengajar di Leresta"],
["Cancel interview", "ألغِ المقابلة", "取消面试", "Batalkan temu duga"],
["Related subjects", "مواد ذات صلة", "相关科目", "Subjek berkaitan"],
["Errors last hour", "أخطاء الساعة الأخيرة", "过去一小时错误", "Ralat jam lepas"],
["Errors in 1 hour", "أخطاء في ساعة واحدة", "1小时内错误", "Ralat dalam 1 jam"],
["Team invitations", "دعوات الفريق", "团队邀请", "Jemputan pasukan"],
["Recruiter email", "بريد المجنّد", "招聘人员邮箱", "E-mel perekrut"],
["approved tutors", "معلمون معتمدون", "已批准导师", "tutor diluluskan"],
["contact unlocks", "فتح جهات اتصال", "联系解锁", "membuka hubungan"],
["Save thresholds", "احفظ الحدود", "保存阈值", "Simpan ambang"],
["Mark completed", "ضع علامة مكتمل", "标记完成", "Tandakan selesai"],
["Tutors by city", "معلمون حسب المدينة", "按城市找导师", "Tutor mengikut bandar"],
["Subject tutors", "معلمو المادة", "科目导师", "Tutor subjek"],
["Record invite", "سجل الدعوة", "记录邀请", "Rekod jemputan"],
["last 24 hours", "آخر 24 ساعة", "过去24小时", "24 jam lepas"],
["Hiring stage", "مرحلة التوظيف", "招聘阶段", "Peringkat pengambilan"],
["All subjects", "كل المواد", "全部科目", "Semua subjek"],
["Attachments", "المرفقات", "附件", "Lampiran"],
["City tutors", "معلمو المدينة", "城市导师", "Tutor bandar"],
["Save stage", "احفظ المرحلة", "保存阶段", "Simpan peringkat"],
["All cities", "كل المدن", "全部城市", "Semua bandar"],
["Save rules", "احفظ القواعد", "保存规则", "Simpan peraturan"],
["Attachment", "مرفق", "附件", "Lampiran"],
["Interview", "مقابلة", "面试", "Temu duga"],
["None yet.", "لا شيء بعد.", "尚无。", "Tiada lagi."],
["open jobs", "وظائف مفتوحة", "开放职位", "kerja terbuka"],
["read-only", "للقراءة فقط", "仅查看", "baca sahaja"],
["Your data", "بياناتك", "您的数据", "Data anda"],
["Declined", "مرفوض", "已拒绝", "Ditolak"],
["Recorded", "سُجل", "已记录", "Direkod"],
["Applied", "مقدَّم", "已申请", "Dipohon"],
["Revoke", "اسحب", "撤销", "Tarik balik"],
["Alerts", "التنبيهات", "警报", "Amaran"],
["Hired", "تم التوظيف", "已录用", "Diambil bekerja"],
["days", "أيام", "天", "hari"],
  ];
  const EXTRA4 = { ar: {}, zh: {}, ms: {} };
  ROWS4.forEach(([en, ar, zh, ms]) => { EXTRA4.ar[en] = ar; EXTRA4.zh[en] = zh; EXTRA4.ms[en] = ms; });
  function translate4() {
    const lang = uiLang(); const dict = EXTRA4[lang];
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
  }

  /* hreflang alternates for the 5 UI languages (same URL, ?lang hint kept
     out of canonical; pre-launch noindex still applies site-wide). */
  function hreflang() {
    if (document.querySelector('link[rel="alternate"][hreflang="ar"]')) return;
    const base = "https://app.hamnainternationalquranacademy.com" + location.pathname;
    ["en", "ur", "ar", "zh", "ms", "x-default"].forEach((l) => {
      const link = document.createElement("link");
      link.rel = "alternate"; link.hreflang = l; link.href = base;
      document.head.appendChild(link);
    });
  }

  /* Unsaved-changes warning: any form edited but not submitted. */
  let dirtyForm = false;
  document.addEventListener("input", (e) => { if (e.target.closest?.("form")) dirtyForm = true; }, true);
  document.addEventListener("submit", () => { dirtyForm = false; }, true);
  window.addEventListener("beforeunload", (e) => {
    if (!dirtyForm) return;
    e.preventDefault(); e.returnValue = "";
  });

  /* ---------- subject / city landing pages (real counts only) ---------- */
  const tutorCard = (x) => `<div class="card"><h4>${esc(x.display_name || "")}
    ${x.verified_badge ? `<span class="status-pill">${esc(tt("Verified", "تصدیق شدہ"))}</span>` : ""}</h4>
    <p class="fn-meta">${esc([x.city, x.country_code].filter(Boolean).join(", "))}</p>
    ${x.headline ? `<p>${esc(x.headline)}</p>` : ""}
    <p class="fn-meta">${esc((x.subjects || []).join(", "))}</p>
    ${x.hourly_rate != null ? `<p><b>${esc(x.currency || "USD")} ${esc(x.hourly_rate)}</b></p>` : ""}
    <p><a href="/tutors">${esc(tt("View in tutor search", "استاد تلاش میں دیکھیں"))}</a></p></div>`;
  const countsLine = (d) => `${esc(d.tutor_count ?? d.tutors ?? 0)} ${esc(tt("approved tutors", "منظور شدہ اساتذہ"))} ·
    ${esc(d.institute_count ?? d.institutes ?? 0)} ${esc(tt("approved institutes", "منظور شدہ ادارے"))} ·
    ${esc(d.open_jobs ?? 0)} ${esc(tt("open jobs", "کھلے کام"))}`;
  const honestEmpty = () => `<div class="empty"><h3>${esc(tt("No approved listings here yet", "یہاں ابھی کوئی منظور شدہ لسٹنگ نہیں"))}</h3>
    <p>${esc(tt("This page is ready and counts only real, approved profiles. Nothing is invented: when a tutor or institute is approved for this page, they will appear here.", "یہ صفحہ تیار ہے اور صرف اصل منظور شدہ پروفائل گنتا ہے۔ کچھ فرضی نہیں: جب کوئی استاد یا ادارہ اس صفحے کے لیے منظور ہوگا تو یہاں نظر آئے گا۔"))}</p>
    <div class="fn-actions"><a class="btn btn-primary" href="/post">${esc(tt("Post a requirement", "ضرورت شائع کریں"))}</a>
    <a class="btn btn-ghost" href="/become">${esc(tt("Teach on Leresta", "Leresta پر پڑھائیں"))}</a></div></div>`;

  async function mountSubjects(el) {
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const d = await rpc("tuvio_landing_index");
      const byCat = {};
      (d.subjects || []).forEach((s) => { (byCat[s.category] = byCat[s.category] || []).push(s); });
      el.innerHTML = `<p>${esc(tt("Every subject below is a real page. Counts show only approved tutors, approved institutes and open jobs — zero means none yet, never a made-up number.", "نیچے ہر مضمون اصل صفحہ ہے۔ گنتی صرف منظور شدہ اساتذہ، منظور شدہ ادارے اور کھلے کام دکھاتی ہے — صفر کا مطلب ابھی کوئی نہیں، فرضی نمبر کبھی نہیں۔"))}</p>
      ${Object.entries(byCat).map(([cat, rows]) => `<h3 style="margin-top:24px">${esc(cat)}</h3>
        <div class="grid grid-3">${rows.map((s) => `<div class="card"><h4><a href="/subjects/${encodeURIComponent(s.slug)}">${esc(s.name)}</a></h4>
          <p class="fn-meta">${countsLine(s)}</p></div>`).join("")}</div>`).join("")}`;
    } catch (e) { el.innerHTML = errHtml(e); }
    translate4();
  }
  async function mountSubjectLanding(el) {
    const slug = (typeof route === "function" ? route().param : "") || "";
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const d = await rpc("tuvio_landing_subject", { p_slug: slug });
      if (!d) { el.innerHTML = honestEmpty(); translate4(); return; }
      document.title = `${d.name} tutors — Leresta`;
      el.innerHTML = `<p class="fn-meta">${esc(d.category || "")}</p>
        <p>${countsLine(d)}</p>
        ${(d.tutors || []).length ? `<div class="grid grid-3">${d.tutors.map(tutorCard).join("")}</div>` : honestEmpty()}
        ${(d.related || []).length ? `<h3 style="margin-top:24px">${esc(tt("Related subjects", "متعلقہ مضامین"))}</h3>
          <p>${d.related.map((r) => `<a href="/subjects/${encodeURIComponent(r.slug)}">${esc(r.name)}</a>`).join(" · ")}</p>` : ""}
        <p><a href="/subjects">${esc(tt("All subjects", "تمام مضامین"))}</a> · <a href="/cities">${esc(tt("Tutors by city", "شہر کے مطابق اساتذہ"))}</a></p>`;
    } catch (e) { el.innerHTML = errHtml(e); }
    translate4();
  }
  async function mountCities(el) {
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const d = await rpc("tuvio_landing_index");
      const cities = d.cities || [];
      el.innerHTML = `<p>${esc(tt("Cities appear here only when a real approved tutor, approved institute or open job names that city. Online lessons work from anywhere — city pages help families who prefer a local teacher.", "شہر یہاں صرف تب آتا ہے جب اصل منظور شدہ استاد، منظور شدہ ادارہ یا کھلا کام اس شہر کا نام لے۔ آن لائن اسباق کہیں سے بھی ہوتے ہیں — شہر صفحات ان خاندانوں کے لیے ہیں جو مقامی استاد چاہتے ہیں۔"))}</p>
      ${cities.length ? `<div class="grid grid-3">${cities.map((c) => `<div class="card">
        <h4><a href="/cities/${encodeURIComponent(c.city)}${c.country_code ? `?country=${encodeURIComponent(c.country_code)}` : ""}">${esc(c.city)}${c.country_code ? `, ${esc(c.country_code)}` : ""}</a></h4>
        <p class="fn-meta">${countsLine(c)}</p></div>`).join("")}</div>` : honestEmpty()}`;
    } catch (e) { el.innerHTML = errHtml(e); }
    translate4();
  }
  async function mountCityLanding(el) {
    const r = typeof route === "function" ? route() : { param: "", q: new URLSearchParams() };
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const d = await rpc("tuvio_landing_city",
        { p_city: r.param, p_country_code: r.q.get("country") || null });
      document.title = `Tutors in ${r.param} — Leresta`;
      el.innerHTML = `<p>${countsLine(d)}</p>
        ${(d.tutors || []).length ? `<div class="grid grid-3">${d.tutors.map(tutorCard).join("")}</div>` : honestEmpty()}
        <p><a href="/cities">${esc(tt("All cities", "تمام شہر"))}</a> · <a href="/subjects">${esc(tt("Tutors by subject", "مضمون کے مطابق اساتذہ"))}</a></p>`;
    } catch (e) { el.innerHTML = errHtml(e); }
    translate4();
  }

  /* ---------- hiring board: owner + permitted team members ---------- */
  const STAGES = ["applied", "shortlisted", "interview", "hired", "declined"];
  const stageLabel = (s) => ({ applied: tt("Applied", "درخواست"), shortlisted: tt("Shortlisted", "منتخب"),
    interview: tt("Interview", "انٹرویو"), hired: tt("Hired", "ملازمت ملی"),
    declined: tt("Declined", "مسترد") }[s] || s);

  async function mountHiring4(el) {
    const st = state();
    if (!st.user) { el.innerHTML = `<p class="note">${esc(tt("Log in first", "پہلے لاگ اِن کریں"))}</p>`; return; }
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const [board, invites, settings] = await Promise.all([
        rpc("tuvio_my_hiring_board").catch(() => null),
        rpc("tuvio_my_recruiter_invites").catch(() => []),
        db().from("tuvio_settings").select("value").eq("key", "business_settings").maybeSingle()
          .then((r) => r.data?.value || {}).catch(() => ({}))]);
      const role = board?.role || null;
      const canStage = ["owner", "manager", "hr", "recruiter"].includes(role);
      const canInterview = canStage || role === "coordinator";
      const packages = settings.hiring_packages || [];
      const contactCredits = settings.contact_credits ?? settings.lead_credits ?? 10;
      const offers = board?.offers || []; const reqs = board?.requirements || [];
      const interviews = board?.interviews || []; const members = board?.members || [];
      const byReq = {}; offers.forEach((o) => { (byReq[o.requirement_id] = byReq[o.requirement_id] || []).push(o); });
      const byOffer = {}; interviews.forEach((i) => { (byOffer[i.offer_id] = byOffer[i.offer_id] || []).push(i); });
      el.innerHTML = `
      ${(invites || []).length ? `<div class="form-card"><h3>${esc(tt("Team invitations for you", "آپ کے لیے ٹیم دعوتیں"))}</h3>
        ${invites.map((i) => `<p class="fn-meta">${esc(i.institute_name || "")} · ${esc(i.member_role)}
          <button class="btn btn-primary btn-sm" type="button" data-accept-invite="${esc(i.member_id)}">${esc(tt("Accept invitation", "دعوت قبول کریں"))}</button></p>`).join("")}
        <p class="fn-meta" role="status"></p></div>` : ""}
      ${!role ? `<div class="empty"><h3>${esc(tt("No hiring board yet", "ابھی ملازمت بورڈ نہیں"))}</h3>
        <p>${esc(tt("This board opens for an academy/company owner and for active team members (manager, hr, recruiter, coordinator, finance). Finance is read-only; coordinator can schedule interviews only.", "یہ بورڈ اکیڈمی/کمپنی مالک اور فعال ٹیم ارکان (منیجر، ایچ آر، بھرتی کنندہ، کوآرڈینیٹر، فنانس) کے لیے کھلتا ہے۔ فنانس صرف دیکھ سکتا ہے؛ کوآرڈینیٹر صرف انٹرویو مقرر کر سکتا ہے۔"))}</p></div>`
      : `<p class="fn-meta">${esc(tt("Your role on this board", "اس بورڈ پر آپ کا کردار"))}: <b>${esc(role)}</b>
        ${role === "finance" ? `· ${esc(tt("read-only", "صرف دیکھنا"))}` : ""}</p>
      ${reqs.length ? reqs.map((r) => `<div class="list-card">
        <h4>${esc(r.subject_text || "")} <span class="status-pill">${esc(r.status)}</span></h4>
        ${(byReq[r.id] || []).length ? byReq[r.id].map((o) => `<div class="list-card" style="margin:10px 0">
          <p><b>${esc(o.currency || "")} ${esc(o.rate ?? "")}</b> <span class="status-pill">${esc(stageLabel(o.hiring_stage || "applied"))}</span>
          ${o.hired_at ? `<span class="fn-meta">${esc(tt("Hired", "ملازمت ملی"))}: ${esc(when(o.hired_at))}</span>` : ""}</p>
          <p>${esc(o.message || "")}</p>
          ${canStage ? `<form data-stage="${esc(o.id)}"><div class="form-grid">
            <div class="field"><label>${esc(tt("Hiring stage", "ملازمت مرحلہ"))}
              <select name="stage">${STAGES.map((s) => `<option value="${s}" ${s === (o.hiring_stage || "applied") ? "selected" : ""}>${esc(stageLabel(s))}</option>`).join("")}</select></label></div>
            <div class="field"><label>${esc(tt("Private note (team + admin only)", "نجی نوٹ (صرف ٹیم + ایڈمن)"))}
              <input name="note" maxlength="2000"></label></div>
          </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${esc(tt("Save stage", "مرحلہ محفوظ کریں"))}</button>
          <button class="btn btn-ghost btn-sm" type="button" data-unlock="${esc(o.tutor_id)}" data-offer="${esc(o.id)}">${esc(tt("Request contact (record only)", "رابطہ درخواست (صرف ریکارڈ)"))} · ${esc(contactCredits)} ${esc(tt("credits", "کریڈٹ"))}</button></div>
          <p class="fn-meta" role="status"></p></form>` : ""}
          ${canInterview ? `<form data-interview="${esc(o.id)}"><div class="form-grid">
            <div class="field"><label>${esc(tt("Interview date & time", "انٹرویو تاریخ و وقت"))} *
              <input name="when" type="datetime-local" required></label></div>
            <div class="field"><label>${esc(tt("Minutes", "منٹ"))}
              <input name="mins" type="number" min="10" max="240" value="30"></label></div>
            <div class="field"><label>${esc(tt("Meeting link (https, private)", "میٹنگ لنک (https، نجی)"))}
              <input name="link" type="url" placeholder="https://"></label></div>
            <div class="field"><label>${esc(tt("Message to candidate", "امیدوار کو پیغام"))}
              <input name="msg" maxlength="2000"></label></div>
          </div><div class="form-actions"><button class="btn btn-outline btn-sm" type="submit">${esc(tt("Schedule interview", "انٹرویو مقرر کریں"))}</button></div>
          <p class="fn-meta" role="status"></p></form>` : ""}
          ${(byOffer[o.id] || []).map((i) => `<p class="fn-meta">📅 ${esc(when(i.scheduled_at))} · ${esc(i.duration_minutes)} ${esc(tt("minutes", "منٹ"))}
            · <span class="status-pill">${esc(i.status)}</span>
            ${canInterview && ["invited", "accepted"].includes(i.status) ? `<button class="btn btn-ghost btn-sm" type="button" data-int-done="${esc(i.id)}">${esc(tt("Mark completed", "مکمل نشان زد کریں"))}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-int-cancel="${esc(i.id)}">${esc(tt("Cancel interview", "انٹرویو منسوخ کریں"))}</button>` : ""}</p>`).join("")}
        </div>`).join("") : `<p class="fn-meta">${esc(tt("No applicants yet.", "ابھی کوئی درخواست گزار نہیں۔"))}</p>`}
      </div>`).join("") : `<p class="fn-meta">${esc(tt("No jobs posted yet.", "ابھی کوئی کام شائع نہیں ہوا۔"))}</p>`}
      <div class="form-card"><h3>${esc(tt("Recruiters / team", "بھرتی کنندگان / ٹیم"))}</h3>
      ${role === "owner" ? `<p class="sub">${esc(tt("Invite by email. No email is sent until email sending is connected; they accept here after registering with that same email. Active manager/hr/recruiter can move stages, coordinator interviews only, finance read-only.", "ای میل سے مدعو کریں۔ ای میل بھیجنا جڑنے تک کوئی ای میل نہیں جاتی؛ وہ اسی ای میل سے رجسٹر کر کے یہاں قبول کرتے ہیں۔ فعال منیجر/ایچ آر/بھرتی کنندہ مرحلہ بدل سکتا ہے، کوآرڈینیٹر صرف انٹرویو، فنانس صرف دیکھنا۔"))}</p>
      <form id="p4-recruit"><div class="form-grid">
        <div class="field"><label>${esc(tt("Recruiter email", "بھرتی کنندہ ای میل"))} *<input name="email" type="email" required></label></div>
        <div class="field"><label>${esc(tt("Role", "کردار"))}<select name="role">
          ${["recruiter", "manager", "hr", "coordinator", "finance"].map((r) => `<option>${r}</option>`).join("")}</select></label></div>
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${esc(tt("Record invite", "دعوت درج کریں"))}</button></div>
      <p class="fn-meta" role="status"></p></form>` : ""}
      ${members.length ? members.map((m) => `<p class="fn-meta">${esc(m.invited_email)} · ${esc(m.member_role)}
        · <span class="status-pill">${esc(m.status)}</span>
        ${role === "owner" && m.status !== "revoked" ? `<button class="btn btn-ghost btn-sm" type="button" data-revoke="${esc(m.id)}">${esc(tt("Revoke", "واپس لیں"))}</button>` : ""}</p>`).join("")
        : `<p class="fn-meta">${esc(tt("No recruiters yet.", "ابھی کوئی بھرتی کنندہ نہیں۔"))}</p>`}</div>
      <div class="list-card"><h3>${esc(tt("Hiring packages (record only)", "ملازمت پیکیجز (صرف ریکارڈ)"))}</h3>
      <p class="fn-meta">${esc(tt("Payments are OFF: requesting a package records interest only. No credits are added, no money is taken and no contact details are revealed. Contact requests cost the credits shown and are also record-only today.", "ادائیگیاں بند ہیں: پیکیج درخواست صرف دلچسپی درج کرتی ہے۔ کوئی کریڈٹ نہیں ملتا، کوئی رقم نہیں لی جاتی اور رابطہ تفصیلات ظاہر نہیں ہوتیں۔ رابطہ درخواست کی قیمت دکھائے گئے کریڈٹ ہے اور آج وہ بھی صرف ریکارڈ ہے۔"))}</p>
      ${packages.length ? packages.map((p) => `<p class="fn-meta"><b>${esc(p.name || p.key)}</b> ·
        ${esc(p.credits)} ${esc(tt("credits", "کریڈٹ"))} · $${esc(p.price_usd)} · ${esc(p.days)} ${esc(tt("days", "دن"))} ·
        ${esc(p.contact_unlocks)} ${esc(tt("contact unlocks", "رابطہ کھولنا"))}
        ${["owner", "manager", "hr"].includes(role) ? `<button class="btn btn-outline btn-sm" type="button" data-package="${esc(p.key)}">${esc(tt("Request package (record only)", "پیکیج درخواست (صرف ریکارڈ)"))}</button>` : ""}</p>`).join("")
        : `<p class="fn-meta">${esc(tt("No packages configured yet.", "ابھی کوئی پیکیج مقرر نہیں۔"))}</p>`}
      ${(board.package_requests || []).map((p) => `<p class="fn-meta">${esc(when(p.created_at))} · ${esc(p.package_key)}
        · <span class="status-pill">${esc(p.status)}</span> ${esc(p.note || "")}</p>`).join("")}
      <p class="fn-meta" role="status" id="p4-package-status"></p></div>
      <div class="list-card"><h3>${esc(tt("Contact requests (record only)", "رابطہ درخواستیں (صرف ریکارڈ)"))}</h3>
      ${(board.unlocks || []).length ? board.unlocks.map((u) => `<p class="fn-meta">${esc(when(u.created_at))} · ${esc(u.credits_cost)} ${esc(tt("credits", "کریڈٹ"))}
        · <span class="status-pill">${esc(u.status)}</span> ${esc(u.note || "")}</p>`).join("")
        : `<p class="fn-meta">${esc(tt("None yet.", "ابھی کوئی نہیں۔"))}</p>`}</div>`}`;
      el.querySelectorAll("[data-accept-invite]").forEach((b) => b.addEventListener("click", async () => {
        b.disabled = true;
        try { await rpc("tuvio_accept_recruiter_invite", { p_member_id: b.dataset.acceptInvite }); render(false); }
        catch (err) { b.insertAdjacentHTML("afterend", errHtml(err)); b.disabled = false; }
      }));
      el.querySelectorAll("[data-stage]").forEach((form) => form.addEventListener("submit", async (e) => {
        e.preventDefault(); const f = new FormData(form);
        try { await rpc("tuvio_set_hiring_stage", { p_offer_id: form.dataset.stage, p_stage: f.get("stage"), p_note: f.get("note") || null }); render(false); }
        catch (err) { form.querySelector("[role=status]").innerHTML = errHtml(err); }
      }));
      el.querySelectorAll("[data-interview]").forEach((form) => form.addEventListener("submit", async (e) => {
        e.preventDefault(); const f = new FormData(form);
        try {
          await rpc("tuvio_schedule_interview", { p_offer_id: form.dataset.interview,
            p_scheduled_at: new Date(f.get("when")).toISOString(),
            p_duration_minutes: Number(f.get("mins")) || 30,
            p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            p_meeting_link: f.get("link") || null, p_message: f.get("msg") || null });
          render(false);
        } catch (err) { form.querySelector("[role=status]").innerHTML = errHtml(err); }
      }));
      el.querySelectorAll("[data-unlock]").forEach((b) => b.addEventListener("click", async () => {
        b.disabled = true;
        try { const out = await rpc("tuvio_unlock_contact", { p_tutor_id: b.dataset.unlock, p_offer_id: b.dataset.offer });
          b.textContent = `${tt("Recorded", "درج ہو گیا")} (${out.credits_cost} ${tt("credits, not deducted", "کریڈٹ، نہیں کٹے")})`;
        } catch (err) { b.insertAdjacentHTML("afterend", errHtml(err)); b.disabled = false; }
      }));
      const respond = async (id, status) => { await rpc("tuvio_respond_interview", { p_interview_id: id, p_status: status }); render(false); };
      el.querySelectorAll("[data-int-done]").forEach((b) => b.addEventListener("click", () => respond(b.dataset.intDone, "completed")));
      el.querySelectorAll("[data-int-cancel]").forEach((b) => b.addEventListener("click", () => respond(b.dataset.intCancel, "cancelled")));
      el.querySelector("#p4-recruit")?.addEventListener("submit", async (e) => {
        e.preventDefault(); const f = new FormData(e.target);
        try { await rpc("tuvio_invite_recruiter", { p_email: f.get("email"), p_role: f.get("role") }); render(false); }
        catch (err) { e.target.querySelector("[role=status]").innerHTML = errHtml(err); }
      });
      el.querySelectorAll("[data-revoke]").forEach((b) => b.addEventListener("click", async () => {
        await rpc("tuvio_revoke_recruiter", { p_member_id: b.dataset.revoke }); render(false);
      }));
      el.querySelectorAll("[data-package]").forEach((b) => b.addEventListener("click", async () => {
        b.disabled = true;
        try { await rpc("tuvio_request_hiring_package", { p_package_key: b.dataset.package }); render(false); }
        catch (err) { el.querySelector("#p4-package-status").innerHTML = errHtml(err); b.disabled = false; }
      }));
    } catch (e) { el.innerHTML = errHtml(e); }
    translate4();
  }

  /* ---------- admin: hiring rules + alert thresholds ---------- */
  async function mountAdminHiring(el) {
    const st = state();
    if (!["admin", "super_admin"].includes(st.profile?.role)) {
      el.innerHTML = `<p class="note">${esc(tt("This page is for another role", "یہ صفحہ دوسرے کردار کے لیے ہے"))}</p>`; return;
    }
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const [settings, alerts] = await Promise.all([
        db().from("tuvio_settings").select("value").eq("key", "business_settings").maybeSingle()
          .then((r) => r.data?.value || {}),
        rpc("tuvio_alert_status").catch(() => null)]);
      const pkgs = settings.hiring_packages || [];
      const th = alerts?.thresholds || {};
      el.innerHTML = `
      <div class="form-card"><h3>${esc(tt("Contact-credit rules", "رابطہ کریڈٹ اصول"))}</h3>
      <p class="fn-meta">${esc(tt("One contact request costs this many credits when payments open. Today every request is record-only: nothing is deducted and no contact details are revealed.", "ادائیگیاں کھلنے پر ایک رابطہ درخواست کی قیمت اتنے کریڈٹ ہوگی۔ آج ہر درخواست صرف ریکارڈ ہے: کچھ نہیں کٹتا اور رابطہ تفصیلات ظاہر نہیں ہوتیں۔"))}</p>
      <form id="p4-rules"><div class="form-grid">
        <div class="field"><label>${esc(tt("Credits per contact request", "فی رابطہ درخواست کریڈٹ"))}
          <input name="contact_credits" type="number" min="0" max="1000" value="${esc(settings.contact_credits ?? settings.lead_credits ?? 10)}" required></label></div>
        <div class="field"><label>${esc(tt("Hiring packages (JSON list)", "ملازمت پیکیجز (JSON فہرست)"))}
          <textarea name="packages" rows="6" required>${esc(JSON.stringify(pkgs, null, 1))}</textarea></label></div>
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${esc(tt("Save rules", "اصول محفوظ کریں"))}</button></div>
      <p class="fn-meta" role="status"></p></form></div>
      <div class="form-card"><h3>${esc(tt("Error-alert thresholds", "غلطی الرٹ حدیں"))}</h3>
      ${alerts ? `<p class="fn-meta">${esc(tt("Errors last hour", "پچھلے گھنٹے غلطیاں"))}: <b>${esc(alerts.errors_1h)}</b> ·
        ${esc(tt("last 24 hours", "پچھلے 24 گھنٹے"))}: <b>${esc(alerts.errors_24h)}</b> ·
        ${esc(tt("backup age (hours)", "بیک اپ عمر (گھنٹے)"))}: <b>${alerts.backup_age_hours == null ? "—" : esc(Math.round(alerts.backup_age_hours))}</b> ·
        ${esc(tt("verification expiring 30d", "30 دن میں ختم تصدیق"))}: <b>${esc(alerts.verification_expiring_30d)}</b></p>
        ${(alerts.alerts || []).length ? alerts.alerts.map((a) => `<p class="note amber" role="alert">⚠ ${esc(a.kind)}: ${esc(a.value ?? a.value_hours ?? "—")} / ${esc(a.threshold ?? a.threshold_hours ?? "")}</p>`).join("")
          : `<p class="fn-meta">${esc(tt("No alert threshold is breached right now.", "ابھی کوئی الرٹ حد پار نہیں ہوئی۔"))}</p>`}` : ""}
      <form id="p4-thresholds"><div class="form-grid">
        ${[["errors_1h", tt("Errors in 1 hour", "1 گھنٹے میں غلطیاں")],
           ["errors_24h", tt("Errors in 24 hours", "24 گھنٹوں میں غلطیاں")],
           ["backup_max_age_hours", tt("Backup max age (hours)", "بیک اپ زیادہ سے زیادہ عمر (گھنٹے)")],
           ["verification_expiring_30d", tt("Verification expiring count", "ختم ہوتی تصدیق گنتی")]]
          .map(([k, label]) => `<div class="field"><label>${esc(label)}
            <input name="${k}" type="number" min="0" value="${esc(th[k] ?? "")}" required></label></div>`).join("")}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${esc(tt("Save thresholds", "حدیں محفوظ کریں"))}</button></div>
      <p class="fn-meta" role="status"></p></form>
      <p class="fn-meta"><a href="/admin/ops">${esc(tt("Operations & monitoring", "آپریشنز و نگرانی"))}</a></p></div>`;
      el.querySelector("#p4-rules").addEventListener("submit", async (e) => {
        e.preventDefault(); const f = new FormData(e.target);
        try {
          const packages = JSON.parse(f.get("packages"));
          await rpc("tuvio_admin_set_hiring_rules",
            { p_contact_credits: Number(f.get("contact_credits")), p_packages: packages });
          render(false);
        } catch (err) { e.target.querySelector("[role=status]").innerHTML = errHtml(err); }
      });
      el.querySelector("#p4-thresholds").addEventListener("submit", async (e) => {
        e.preventDefault(); const f = new FormData(e.target);
        try {
          await rpc("tuvio_admin_set_alert_thresholds", { p_thresholds: {
            errors_1h: Number(f.get("errors_1h")), errors_24h: Number(f.get("errors_24h")),
            backup_max_age_hours: Number(f.get("backup_max_age_hours")),
            verification_expiring_30d: Number(f.get("verification_expiring_30d")) } });
          render(false);
        } catch (err) { e.target.querySelector("[role=status]").innerHTML = errHtml(err); }
      });
    } catch (e) { el.innerHTML = errHtml(e); }
    translate4();
  }

  /* Alerts strip appended to admin ops. */
  async function enhanceOps() {
    if ((typeof route === "function" ? route().page : "") !== "admin/ops") return;
    const host = document.querySelector("#fn-main");
    if (!host || host.querySelector("#p4-alerts")) return;
    try {
      const a = await rpc("tuvio_alert_status");
      const div = document.createElement("div");
      div.className = "list-card"; div.id = "p4-alerts";
      div.innerHTML = `<h3>${esc(tt("Alerts", "الرٹس"))}</h3>
        ${(a.alerts || []).length ? a.alerts.map((x) => `<p class="note amber" role="alert">⚠ ${esc(x.kind)}: ${esc(x.value ?? (x.value_hours == null ? "—" : Math.round(x.value_hours)))} / ${esc(x.threshold ?? x.threshold_hours ?? "")}</p>`).join("")
          : `<p class="fn-meta">${esc(tt("No alert threshold is breached right now.", "ابھی کوئی الرٹ حد پار نہیں ہوئی۔"))}</p>`}
        <p class="fn-meta">${esc(tt("Errors last hour", "پچھلے گھنٹے غلطیاں"))}: ${esc(a.errors_1h)} ·
        ${esc(tt("last 24 hours", "پچھلے 24 گھنٹے"))}: ${esc(a.errors_24h)} ·
        <a href="/admin/hiring">${esc(tt("Edit thresholds & hiring rules", "حدیں و ملازمت اصول بدلیں"))}</a></p>`;
      host.appendChild(div); translate4();
    } catch { /* ops page already shows its own errors */ }
  }

  /* ---------- message attachments + guardian read-only ---------- */
  const ATTACH_MIME = ["application/pdf", "image/jpeg", "image/png", "image/webp", "text/plain"];
  async function enhanceMessages4() {
    if ((typeof route === "function" ? route().page : "") !== "messages") return;
    const st = state(); if (!st.user || !db()) return;
    const convId = new URLSearchParams(location.search).get("conversation");
    const form = document.querySelector("#fn-send");
    if (!convId || document.querySelector("#p4-attachments")) return;
    let conv = null;
    try {
      conv = unwrap(await db().from("tuvio_conversations").select("*").eq("id", convId).maybeSingle());
    } catch { /* RLS decides */ }
    const isGuardianOnly = conv && conv.guardian_id === st.user.id
      && conv.learner_id !== st.user.id && conv.tutor_id !== st.user.id;
    const host = form?.closest(".list-card") || document.querySelector(".chat-pane .list-card");
    if (!host) return;
    const box = document.createElement("div");
    box.id = "p4-attachments";
    let rows = [];
    try {
      rows = unwrap(await db().from("tuvio_message_attachments").select("*")
        .eq("conversation_id", convId).order("created_at")) || [];
    } catch { rows = []; }
    box.innerHTML = `${isGuardianOnly ? `<p class="note">${esc(tt("Guardian view: you can read this conversation and its attachments. Only the learner and tutor can send messages.", "سرپرست منظر: آپ یہ گفتگو اور اس کے منسلکات پڑھ سکتے ہیں۔ پیغام صرف طالب علم اور استاد بھیج سکتے ہیں۔"))}</p>` : ""}
      ${rows.length ? `<h4>${esc(tt("Attachments", "منسلکات"))}</h4>${rows.map((a) => `<p class="fn-meta">📎
        <button class="btn btn-ghost btn-sm" type="button" data-attach-open="${esc(a.storage_path)}">${esc(a.file_name)}</button>
        · ${esc(Math.max(1, Math.round(a.size_bytes / 1024)))} KB · ${esc(when(a.created_at))} · ${esc(tt("not virus-scanned", "وائرس اسکین نہیں ہوا"))}</p>`).join("")}` : ""}`;
    host.appendChild(box);
    if (isGuardianOnly && form) form.remove();
    if (form && !isGuardianOnly && !form.querySelector("[name=p4file]")) {
      const field = document.createElement("div");
      field.className = "field";
      field.innerHTML = `<label>${esc(tt("Attach a file (PDF, JPG, PNG, WebP or text, max 5 MB)", "فائل منسلک کریں (PDF، JPG، PNG، WebP یا متن، زیادہ سے زیادہ 5 MB)"))}
        <input type="file" name="p4file" accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,application/pdf,image/jpeg,image/png,image/webp,text/plain"></label>
        <p class="fn-meta">${esc(tt("Attachments are private to this conversation. A guardian linked to this conversation can also see them. Files are not virus-scanned (no scanner is configured yet) — only open attachments from people you know. Never attach identity documents, passwords or payment details.", "منسلکات اس گفتگو تک نجی ہیں۔ اس گفتگو سے جڑا سرپرست بھی انہیں دیکھ سکتا ہے۔ شناختی دستاویزات، پاس ورڈ یا ادائیگی تفصیلات کبھی منسلک نہ کریں۔"))}</p>
        <p class="fn-meta" role="status" id="p4-attach-status"></p>`;
      form.insertBefore(field, form.querySelector(".form-actions"));
      const body = form.querySelector("[name=body]");
      if (body) body.required = false;
    }
    box.querySelectorAll("[data-attach-open]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        const d = unwrap(await db().storage.from("tuvio-message-attachments")
          .createSignedUrl(b.dataset.attachOpen, 300));
        if (d?.signedUrl) window.open(d.signedUrl, "_blank", "noopener");
      } catch (err) { b.insertAdjacentHTML("afterend", errHtml(err)); }
      b.disabled = false;
    }));
    translate4();
  }
  /* Intercept send when a file is chosen (capture phase, before the
     plain-text handler): message first, then private upload + register. */
  document.addEventListener("submit", async (e) => {
    const form = e.target;
    if (!form || form.id !== "fn-send") return;
    const file = form.querySelector("[name=p4file]")?.files?.[0];
    if (!file) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    const status = form.querySelector("#p4-attach-status");
    const st = state();
    const convId = new URLSearchParams(location.search).get("conversation");
    try {
      if (!ATTACH_MIME.includes(file.type)) throw new Error(tt("Only PDF, JPG, PNG, WebP or text files can be attached.", "صرف PDF، JPG، PNG، WebP یا متن فائل منسلک ہو سکتی ہے۔"));
      if (file.size > 5242880) throw new Error(tt("Attachment must be 5 MB or smaller.", "منسلک 5 MB یا اس سے چھوٹا ہو۔"));
      const text = (form.querySelector("[name=body]")?.value || "").trim()
        || `${tt("Attachment", "منسلک")}: ${file.name}`;
      const msg = await api().sendMessage(convId, st.user.id, text);
      const safe = String(file.name || "file").replace(/[^A-Za-z0-9._-]/g, "_");
      const path = `${convId}/${st.user.id}/${Date.now()}-${safe}`;
      unwrap(await db().storage.from("tuvio-message-attachments").upload(path, file, { upsert: false }));
      await rpc("tuvio_register_message_attachment", { p_message_id: msg.id, p_storage_path: path,
        p_file_name: file.name, p_mime_type: file.type, p_size_bytes: file.size });
      dirtyForm = false;
      render(false);
    } catch (err) {
      if (status) status.innerHTML = errHtml(err);
    }
  }, true);

  /* ---------- account data export + deletion request (settings) ---------- */
  async function enhanceSettings() {
    const page = typeof route === "function" ? route().page : "";
    if (!["settings", "profile", "learner/profile"].includes(page)) return;
    const st = state(); if (!st.user) return;
    const host = document.querySelector("#fn-main") || document.querySelector("main .wrap");
    if (!host || host.querySelector("#p4-account-data")) return;
    const div = document.createElement("div");
    div.className = "list-card"; div.id = "p4-account-data";
    div.innerHTML = `<h3>${esc(tt("Your data", "آپ کا ڈیٹا"))}</h3>
      <p class="fn-meta">${esc(tt("Download a copy of your own Leresta records (profile, requirements, offers, bookings, messages you sent, credits). Other people's contact details and documents are never included.", "اپنے Leresta ریکارڈ کی کاپی ڈاؤن لوڈ کریں (پروفائل، ضرورتیں، پیشکشیں، بکنگز، آپ کے بھیجے پیغامات، کریڈٹ)۔ دوسروں کے رابطہ تفصیلات اور دستاویزات کبھی شامل نہیں ہوتیں۔"))}</p>
      <div class="fn-actions">
        <button class="btn btn-outline btn-sm" type="button" id="p4-export">${esc(tt("Download my data (JSON)", "میرا ڈیٹا ڈاؤن لوڈ کریں (JSON)"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" id="p4-delete">${esc(tt("Request account deletion", "اکاؤنٹ حذف کی درخواست"))}</button>
      </div>
      <p class="fn-meta">${esc(tt("Deletion is reviewed by admin first so bookings, credits and records are handled safely; it is not instant and nothing is deleted by this button alone.", "حذف پہلے ایڈمن دیکھتا ہے تاکہ بکنگز، کریڈٹ اور ریکارڈ محفوظ طریقے سے سنبھلیں؛ یہ فوری نہیں اور صرف اس بٹن سے کچھ حذف نہیں ہوتا۔"))}</p>
      <p class="fn-meta" role="status" id="p4-data-status"></p>`;
    host.appendChild(div);
    div.querySelector("#p4-export").addEventListener("click", async (e) => {
      e.target.disabled = true;
      try {
        const data = await rpc("tuvio_export_my_data");
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "leresta-my-data.json";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      } catch (err) { div.querySelector("#p4-data-status").innerHTML = errHtml(err); }
      e.target.disabled = false;
    });
    div.querySelector("#p4-delete").addEventListener("click", async (e) => {
      if (!window.confirm(tt("Request account deletion? Admin will review it first; your account is not deleted instantly.",
        "اکاؤنٹ حذف کی درخواست؟ ایڈمن پہلے دیکھے گا؛ اکاؤنٹ فوری حذف نہیں ہوگا۔"))) return;
      e.target.disabled = true;
      try {
        const out = await rpc("tuvio_request_account_deletion", { p_reason: null });
        div.querySelector("#p4-data-status").textContent =
          `${tt("Deletion requested", "حذف درخواست درج")} · ${out.status} · ${when(out.created_at)}`;
      } catch (err) { div.querySelector("#p4-data-status").innerHTML = errHtml(err); e.target.disabled = false; }
    });
    translate4();
  }

  /* ---------- routes ---------- */
  const P4 = {
    "subjects": [tt("Tutors by subject", "مضمون کے مطابق اساتذہ"), mountSubjects],
    "subject-landing": [tt("Subject tutors", "مضمون اساتذہ"), mountSubjectLanding],
    "cities": [tt("Tutors by city", "شہر کے مطابق اساتذہ"), mountCities],
    "city-landing": [tt("City tutors", "شہر اساتذہ"), mountCityLanding],
    "admin/hiring": [tt("Hiring rules & alerts", "ملازمت اصول و الرٹس"), mountAdminHiring]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P4).forEach(([name, [title]]) => {
      PAGES[name] = () => pageHead(title, title, "") +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p4Wrapped) {
    window.TuvioFunctional.__p4Wrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P4[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P4[page][1](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      if (page === "institute/hiring") {
        const el = document.querySelector("#fn-main");
        if (el) { try { await mountHiring4(el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const role = state().profile?.role;
    const nav = document.querySelector(".side nav");
    if (nav && role) {
      const add = (href, label) => {
        if (nav.querySelector(`a[href="/${href}"],a[href="#/${href}"]`)) return;
        const a = document.createElement("a");
        a.href = "/" + href; a.textContent = label; nav.appendChild(a);
      };
      if (["admin", "super_admin"].includes(role)) add("admin/hiring", tt("Hiring rules & alerts", "ملازمت اصول و الرٹس"));
      if (role !== "institute") add("institute/hiring", tt("Team invitations", "ٹیم دعوتیں"));
    }
  }
  function tick() {
    hreflang(); navAdditions(); translate4();
    enhanceMessages4(); enhanceOps(); enhanceSettings();
  }
  new MutationObserver(() => { clearTimeout(window.__p4T); window.__p4T = setTimeout(tick, 140); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 300); setTimeout(tick, 1200);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && (P4[startPage] || startPage === "institute/hiring")) render(false);
  window.LerestaPhase4 = { dictCounts: Object.fromEntries(
    Object.entries(EXTRA4).map(([k, v]) => [k, Object.keys(v).length])), translate4 };
})();
