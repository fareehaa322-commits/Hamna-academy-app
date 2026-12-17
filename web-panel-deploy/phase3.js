"use strict";
/* Phase 3 (2026-12-17): AR/ZH/MS body-copy translation expansion,
   employer hiring pipeline (interview/hired/recruiters/contact-credits
   record-only), Courses/About/Contact pages, offline + pagination,
   messaging search/archive/read-receipts, admin ops (error logs,
   feature flags, backup runs, verification expiry).
   Payments OFF, home tuition OFF, verification fee OFF — unchanged.
   Backend: migration 0023_phase3.sql (Tuvio project only). */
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

  /* Extra AR/ZH/MS body-copy dictionary: [EN, AR, ZH, MS]. */
  const ROWS3 = [
["Create an institute account, fill your listing (subjects, languages, country/city, online), upload verification documents privately, and submit. After admin approval your institute shows here with its own Institute ID — with a blue Verified badge if documents were checked — and students can message you inside Leresta.","أنشئ حساب معهد، واملأ إدراجك (المواد، اللغات، البلد/المدينة، عبر الإنترنت)، وارفع مستندات التحقق بشكل خاص، ثم أرسل. بعد موافقة المشرف يظهر معهدك هنا برقم معهد خاص — مع شارة موثّق زرقاء إذا فُحصت المستندات — ويمكن للطلاب مراسلتك داخل Leresta.","创建机构账户，填写您的列表（科目、语言、国家/城市、在线），私下上传验证文件并提交。管理员批准后，您的机构将显示在此处并拥有自己的机构编号——如果文件已审核，还会有蓝色已验证徽章——学生可以在 Leresta 内给您发消息。","Buat akaun institut, isi penyenaraian anda (subjek, bahasa, negara/bandar, dalam talian), muat naik dokumen pengesahan secara peribadi dan hantar. Selepas kelulusan admin, institut anda muncul di sini dengan ID Institut tersendiri — dengan lencana Disahkan biru jika dokumen disemak — dan pelajar boleh mesej anda dalam Leresta."],
["Only an approved profile appears in search. Upload your photo, intro video and documents below — documents stay private (only you and admin). Never send identity documents by chat or email. Identity and qualification check results are recorded by an admin separately; both checked gives the blue Verified badge.","يظهر في البحث فقط الملف المعتمد. ارفع صورتك وفيديو التعريف ومستنداتك أدناه — تبقى المستندات خاصة (أنت والمشرف فقط). لا ترسل مستندات الهوية أبدًا بالمحادثة أو البريد. تُسجَّل نتائج فحص الهوية والمؤهل من المشرف بشكل منفصل؛ وفحصهما معًا يمنح شارة موثّق الزرقاء.","只有已批准的资料才会出现在搜索中。在下方上传您的照片、介绍视频和文件——文件保持私密（仅您和管理员可见）。切勿通过聊天或电子邮件发送身份证件。身份和资格审核结果由管理员分别记录；两者都通过可获得蓝色已验证徽章。","Hanya profil yang diluluskan muncul dalam carian. Muat naik foto, video pengenalan dan dokumen anda di bawah — dokumen kekal peribadi (anda dan admin sahaja). Jangan sekali-kali hantar dokumen identiti melalui sembang atau e-mel. Keputusan semakan identiti dan kelayakan direkodkan oleh admin secara berasingan; kedua-duanya disemak memberi lencana Disahkan biru."],
["This is not a live marketplace: listings, registration, bookings, payments and messaging are not operational, nothing here is sent or stored, and you must not enter personal, payment, identity or child information. Leresta is a provisional working name; brand, domain and trademark checks are pending.","هذا ليس سوقًا مباشرًا: الإدراجات والتسجيل والحجوزات والمدفوعات والمراسلة لا تعمل، ولا يُرسل أو يُحفظ شيء هنا، ويجب ألا تدخل معلومات شخصية أو دفع أو هوية أو طفل. Leresta اسم عمل مؤقت؛ فحوصات العلامة والنطاق والعلامة التجارية قيد الانتظار.","这不是一个实时市场：列表、注册、预订、付款和消息功能均未运行，此处不会发送或存储任何内容，您不得输入个人、付款、身份或儿童信息。Leresta 是临时工作名称；品牌、域名和商标检查尚待完成。","Ini bukan pasaran langsung: penyenaraian, pendaftaran, tempahan, pembayaran dan pemesejan tidak beroperasi, tiada apa dihantar atau disimpan di sini, dan anda tidak boleh memasukkan maklumat peribadi, pembayaran, identiti atau kanak-kanak. Leresta ialah nama kerja sementara; semakan jenama, domain dan tanda dagangan masih menunggu."],
["There is no sign-up form here on purpose: collecting names, emails or documents before the checks, policies and payment rules exist would be the wrong order. When registration opens, contact verification comes first and identity documents are submitted only inside the secure account.","لا يوجد نموذج تسجيل هنا عمدًا: جمع الأسماء أو البريد أو المستندات قبل وجود الفحوصات والسياسات وقواعد الدفع سيكون ترتيبًا خاطئًا. عند فتح التسجيل، يأتي التحقق من التواصل أولًا وتُقدَّم مستندات الهوية فقط داخل الحساب الآمن.","这里故意没有注册表格：在审核、政策和付款规则建立之前收集姓名、电子邮件或文件是错误的顺序。注册开放后，先进行联系方式验证，身份证件仅在安全账户内提交。","Tiada borang pendaftaran di sini dengan sengaja: mengumpul nama, e-mel atau dokumen sebelum semakan, polisi dan peraturan pembayaran wujud ialah urutan yang salah. Apabila pendaftaran dibuka, pengesahan hubungan didahulukan dan dokumen identiti hanya diserahkan dalam akaun selamat."],
["This is a preview of the design. Accounts and requirements are not open yet, so this requirement has not been sent anywhere, no tutor can see it, and nothing you typed left this page. When the service opens, a requirement is checked by an admin before matching tutors can send offers.","هذه معاينة للتصميم. الحسابات والطلبات غير مفتوحة بعد، لذا لم يُرسل هذا الطلب إلى أي مكان، ولا يمكن لأي معلم رؤيته، ولم يغادر ما كتبته هذه الصفحة. عند فتح الخدمة، يفحص المشرف الطلب قبل أن يرسل المعلمون المطابقون عروضهم.","这是设计预览。账户和需求尚未开放，因此此需求未发送到任何地方，没有教师能看到，您输入的内容也没有离开此页面。服务开放后，需求会先经管理员审核，匹配的教师才能发送报价。","Ini pratonton reka bentuk. Akaun dan keperluan belum dibuka, jadi keperluan ini tidak dihantar ke mana-mana, tiada tutor boleh melihatnya, dan apa yang anda taip tidak meninggalkan halaman ini. Apabila perkhidmatan dibuka, keperluan disemak oleh admin sebelum tutor yang sepadan boleh menghantar tawaran."],
["Yes. Public pages, approved tutor profiles and filters can be browsed without an account; an account is needed to post a requirement, book or message. If the banner at the top says the service is not configured yet, listings and accounts are switched off. Payments are not set up yet.","نعم. يمكن تصفح الصفحات العامة وملفات المعلمين المعتمدة وعوامل التصفية دون حساب؛ والحساب مطلوب لنشر طلب أو الحجز أو المراسلة. إذا قال الشريط العلوي إن الخدمة غير مهيأة بعد، فالإدراجات والحسابات مغلقة. المدفوعات غير مهيأة بعد.","是的。无需账户即可浏览公开页面、已批准的教师资料和筛选器；发布需求、预订或发消息需要账户。如果顶部横幅显示服务尚未配置，则列表和账户已关闭。付款尚未设置。","Ya. Halaman awam, profil tutor yang diluluskan dan penapis boleh dilayari tanpa akaun; akaun diperlukan untuk menyiarkan keperluan, menempah atau mesej. Jika sepanduk di atas menyatakan perkhidmatan belum dikonfigurasi, penyenaraian dan akaun dimatikan. Pembayaran belum disediakan."],
["The separate Leresta database project does not exist yet, so accounts, listings, bookings and messages are switched off. Nothing you type here is sent anywhere. When the project exists, its public URL and anon key go into config.js and this page starts working with real data.","يمكن للمعلم إنفاق النقاط ليكون مميزًا لبضعة أيام. تُوسم الإدراجات المميزة بـ«مميز / مروّج» ويجب أن تكون معتمدة وذات صلة. الدفع لا يشتري أبدًا شارة موثّق أو التقييمات أو مكانًا أول مضمونًا في كل بحث — لا يوجد دفع مقابل الترتيب فقط.","教师可以花费积分成为精选几天。精选列表标有“精选/推广”，且仍须已批准且相关。付费永远不能买到已验证徽章、评价或每次搜索的保证第一名——不存在纯付费排名。","Tutor boleh membelanjakan kredit untuk menjadi Pilihan selama beberapa hari. Penyenaraian Pilihan dilabel “Pilihan / Dipromosikan” dan masih mesti diluluskan dan relevan. Membayar tidak sekali-kali membeli lencana Disahkan, ulasan, atau tempat teratas yang dijamin untuk setiap carian — tiada bayar-untuk-kedudukan semata-mata."],
["A tutor can spend credits to be Featured for a few days. Featured listings are labelled “Featured / Promoted” and still must be approved and relevant. Paying never buys the Verified badge, reviews, or a guaranteed top place for every search — there is no pure pay-to-rank.","مشروع قاعدة بيانات Leresta المنفصل غير موجود بعد، لذا الحسابات والإدراجات والحجوزات والرسائل مغلقة. لا يُرسل ما تكتبه هنا إلى أي مكان. عند وجود المشروع، يوضع رابطه العام ومفتاحه العام في config.js وتبدأ هذه الصفحة العمل ببيانات حقيقية.","独立的 Leresta 数据库项目尚不存在，因此账户、列表、预订和消息已关闭。您在此输入的内容不会发送到任何地方。项目存在后，其公开网址和 anon 密钥会放入 config.js，此页面将开始使用真实数据。","Projek pangkalan data Leresta yang berasingan belum wujud, jadi akaun, penyenaraian, tempahan dan mesej dimatikan. Apa yang anda taip di sini tidak dihantar ke mana-mana. Apabila projek wujud, URL awam dan kunci anonnya masuk ke config.js dan halaman ini mula berfungsi dengan data sebenar."],
["Children's learning is planned to be guardian-managed, with no unsupervised child account. Private contact sharing would be restricted, and safeguarding rules need legal review before launch. Never enter a child's private contact details in a requirement or message.","تفرض قاعدة البيانات هذه القواعد: دور له فقط «التحقق من مستندات المعلم» يمكنه اعتماد المستندات لكن لا يمكنه تغيير إعدادات المنصة أو الأدوار. وحدك (الرئيس التنفيذي / المشرف العام) يمكنك إنشاء الأدوار أو تعديلها أو تعيينها — لا يمكن لمشرف عادي منح نفسه صلاحيات أكثر.","数据库强制执行这些规则：仅拥有“审核教师文件”权限的角色可以批准文件，但不能更改平台设置或角色。只有您（CEO/超级管理员）可以创建、编辑或分配角色——普通管理员不能给自己更多权限。","Pangkalan data menguatkuasakan ini: peranan dengan hanya “Sahkan dokumen guru” boleh meluluskan dokumen tetapi tidak boleh menukar tetapan platform atau peranan. Hanya anda (CEO / super admin) boleh mencipta, menyunting atau menetapkan peranan — admin biasa tidak boleh memberi dirinya lebih kebenaran."],
["Rates and any charges will be shown when real listings are available. Before you confirm a booking, the total price, currency, lesson duration and any charges must be shown clearly. Nothing here promises a subscription, free trial, commission rate or payment method.","تعلّم الأطفال مخطط أن يديره ولي الأمر، دون حساب طفل غير خاضع للإشراف. مشاركة التواصل الخاص ستكون مقيدة، وقواعد الحماية تحتاج مراجعة قانونية قبل الإطلاق. لا تدخل أبدًا تفاصيل تواصل طفل الخاصة في طلب أو رسالة.","儿童学习计划由监护人管理，没有无人监督的儿童账户。私人联系方式分享将受限制，保障规则在上线前需要法律审查。切勿在需求或消息中输入儿童的私人联系方式。","Pembelajaran kanak-kanak dirancang diuruskan penjaga, tanpa akaun kanak-kanak tanpa pengawasan. Perkongsian hubungan peribadi akan dihadkan, dan peraturan perlindungan memerlukan semakan undang-undang sebelum pelancaran. Jangan sekali-kali masukkan butiran hubungan peribadi kanak-kanak dalam keperluan atau mesej."],
["The database enforces these: a role with only “Verify teacher documents” can approve documents but cannot change platform settings or roles. Only you (CEO / super admin) can create, edit or assign roles — a regular admin cannot grant themselves more permissions.","ستظهر الأسعار وأي رسوم عند توفر إدراجات حقيقية. قبل تأكيد الحجز، يجب إظهار السعر الإجمالي والعملة ومدة الدرس وأي رسوم بوضوح. لا شيء هنا يعد باشتراك أو تجربة مجانية أو نسبة عمولة أو طريقة دفع.","真实列表可用时会显示费率和任何费用。确认预订前，必须清楚显示总价、货币、课程时长和任何费用。此处不承诺订阅、免费试听、佣金比例或付款方式。","Kadar dan sebarang caj akan ditunjukkan apabila penyenaraian sebenar tersedia. Sebelum anda mengesahkan tempahan, jumlah harga, mata wang, tempoh pelajaran dan sebarang caj mesti ditunjukkan dengan jelas. Tiada apa di sini menjanjikan langganan, percubaan percuma, kadar komisen atau kaedah pembayaran."],
["Approved resources from Leresta tutors and institutes. Free resources download straight away. Paid resources: payments are OFF, so claiming one today only records your interest — no money is taken and the file unlocks when payments open.","موارد معتمدة من معلمي ومعاهد Leresta. الموارد المجانية تُنزَّل فورًا. الموارد المدفوعة: المدفوعات مغلقة، لذا الحصول على واحد اليوم يسجل اهتمامك فقط — لا تؤخذ أموال وتُفتح الملف عند فتح المدفوعات.","来自 Leresta 教师和机构的已批准资源。免费资源可直接下载。付费资源：付款已关闭，因此今天领取仅记录您的兴趣——不会收取任何费用，文件将在付款开放时解锁。","Sumber yang diluluskan daripada tutor dan institut Leresta. Sumber percuma dimuat turun terus. Sumber berbayar: pembayaran DIMATIKAN, jadi menuntut satu hari ini hanya merekodkan minat anda — tiada wang diambil dan fail dibuka apabila pembayaran dibuka."],
["No payment provider is connected for Leresta, so no money can be taken or paid out here and card details are never asked for. A booking on this site is a request and a schedule only — do not pay anyone outside the platform because of it.","لا مزود دفع متصل بـLeresta، لذا لا يمكن أخذ أموال أو دفعها هنا ولا تُطلب تفاصيل البطاقة أبدًا. الحجز في هذا الموقع طلب وجدول فقط — لا تدفع لأحد خارج المنصة بسببه.","Leresta 未连接付款提供商，因此此处不能收取或支付任何款项，也绝不会要求卡片信息。本站的预订仅是请求和日程——不要因此向平台外任何人付款。","Tiada penyedia pembayaran disambungkan untuk Leresta, jadi tiada wang boleh diambil atau dibayar di sini dan butiran kad tidak sekali-kali diminta. Tempahan di tapak ini hanyalah permintaan dan jadual — jangan bayar sesiapa di luar platform kerananya."],
["Weekly recurring lessons keep the same local time in the chosen time zone — when clocks change (DST), the UTC time moves so your local lesson time does not. Overlapping lessons are blocked by the database for both tutor and learner.","الدروس الأسبوعية المتكررة تحافظ على الوقت المحلي نفسه في المنطقة الزمنية المختارة — عند تغير الساعات (DST)، يتحرك وقت UTC حتى لا يتحرك وقت درسك المحلي. الدروس المتداخلة محظورة من قاعدة البيانات للمعلم والطالب معًا.","每周重复课程在所选时区保持相同本地时间——时钟变化（DST）时，UTC 时间移动，您的本地课程时间不变。数据库会阻止教师和学生双方的重叠课程。","Pelajaran berulang mingguan mengekalkan waktu tempatan yang sama dalam zon masa dipilih — apabila jam berubah (DST), waktu UTC bergerak supaya waktu pelajaran tempatan anda tidak berubah. Pelajaran bertindih disekat oleh pangkalan data untuk tutor dan pelajar."],
["Compare subject, level, lesson language, availability in your time zone, the listed rate and exactly which checks were completed — or post a requirement and compare offers. No tutor is assigned to you and no match is guaranteed.","قارن المادة والمستوى ولغة الدرس والتوفر في منطقتك الزمنية والسعر المدرج والفحوصات المكتملة بالضبط — أو انشر طلبًا وقارن العروض. لا يُعيَّن لك معلم ولا تُضمن مطابقة.","比较科目、级别、授课语言、您时区的可用时间、所列费率以及确切完成的审核——或发布需求并比较报价。不会为您指派教师，也不保证匹配。","Bandingkan subjek, tahap, bahasa pelajaran, ketersediaan dalam zon masa anda, kadar tersenarai dan semakan yang tepat telah selesai — atau siarkan keperluan dan bandingkan tawaran. Tiada tutor ditetapkan kepada anda dan tiada padanan dijamin."],
["Live 1-on-1 Noorani Qaida, Nazra, Tajweed, Hifz and Islamic Studies with HAMNA's own teachers and monthly plans — and one free trial class. HAMNA teacher profiles join the public marketplace only with each teacher's consent.","دروس Noorani Qaida وNazra وTajweed وHifz والدراسات الإسلامية مباشرة 1-على-1 مع معلمي HAMNA وخطط شهرية — ودرس تجريبي مجاني واحد. ملفات معلمي HAMNA تنضم للسوق العام فقط بموافقة كل معلم.","与 HAMNA 自己的教师进行 1 对 1 直播 Noorani Qaida、Nazra、Tajweed、Hifz 和伊斯兰研究课程，并有月度计划——以及一节免费试听课。HAMNA 教师资料仅在每位教师同意后加入公开市场。","Pelajaran langsung 1-ke-1 Noorani Qaida, Nazra, Tajweed, Hifz dan Pengajian Islam dengan guru HAMNA sendiri dan pelan bulanan — dan satu kelas percubaan percuma. Profil guru HAMNA menyertai pasaran awam hanya dengan persetujuan setiap guru."],
["Checkout below is wired to the HAMNA payment system, but the owner has payments switched OFF until testing and approval. Every pay button refuses before any charge call — no card is asked for and no money can be taken here.","الدفع أدناه موصول بنظام دفع HAMNA، لكن المالك أغلق المدفوعات حتى الاختبار والموافقة. كل زر دفع يرفض قبل أي مكالمة تحصيل — لا تُطلب بطاقة ولا يمكن أخذ أموال هنا.","下方结账已连接 HAMNA 付款系统，但所有者在测试和批准前关闭了付款。每个付款按钮都会在任何扣款调用前拒绝——不会要求卡片，此处不能收取任何款项。","Pembayaran di bawah disambungkan ke sistem pembayaran HAMNA, tetapi pemilik mematikan pembayaran sehingga ujian dan kelulusan. Setiap butang bayar menolak sebelum sebarang panggilan caj — tiada kad diminta dan tiada wang boleh diambil di sini."],
["Minor accounts are planned to be guardian-managed. Private contact sharing is restricted, reporting and blocking are built in, and safeguarding escalation must be documented and legally reviewed per country before launch.","النشر اليومي يساعد ترتيب Google مع الوقت — انشر مقالًا مفيدًا واحدًا اليوم. الترتيب أولًا غير مضمون أبدًا؛ جودة المحتوى والروابط الخلفية مهمة أيضًا، ويجب إرسال خريطة الموقع في Google Search Console.","每日发布有助于 Google 排名随时间提升——今天发布一篇有用的文章。排名第一永远不保证；内容质量和反向链接也很重要，站点地图应提交到 Google Search Console。","Penyiaran harian membantu kedudukan Google dari masa ke masa — siarkan satu artikel berguna hari ini. Kedudukan pertama tidak sekali-kali dijamin; kualiti kandungan dan pautan belakang juga penting, dan peta tapak harus dihantar dalam Google Search Console."],
["Payments run on the HAMNA Academy system, which is a separate account from your Leresta login. Use the same email and password as the HAMNA app / panel. Signing in here also signs you in to the HAMNA panel on this device.","حسابات القاصرين مخطط أن يديرها ولي الأمر. مشاركة التواصل الخاص مقيدة، والإبلاغ والحظر مدمجان، وتصعيد الحماية يجب توثيقه ومراجعته قانونيًا لكل بلد قبل الإطلاق.","未成年账户计划由监护人管理。私人联系方式分享受限制，举报和拉黑已内置，保障升级必须在上线前按国家记录并进行法律审查。","Akaun bawah umur dirancang diuruskan penjaga. Perkongsian hubungan peribadi dihadkan, pelaporan dan sekatan terbina dalam, dan peningkatan perlindungan mesti didokumenkan dan disemak dari segi undang-undang bagi setiap negara sebelum pelancaran."],
["Daily posting helps Google ranking over time — publish one useful article today. Ranking first is never guaranteed; content quality and backlinks also matter, and the sitemap should be submitted in Google Search Console.","المدفوعات تعمل على نظام أكاديمية HAMNA، وهو حساب منفصل عن تسجيل دخول Leresta. استخدم البريد وكلمة المرور نفسيهما كتطبيق / لوحة HAMNA. تسجيل الدخول هنا يسجّلك أيضًا في لوحة HAMNA على هذا الجهاز.","付款在 HAMNA 学院系统上运行，该账户与您的 Leresta 登录分开。使用与 HAMNA 应用/面板相同的电子邮件和密码。在此登录也会在此设备上登录 HAMNA 面板。","Pembayaran berjalan pada sistem Akademi HAMNA, akaun berasingan daripada log masuk Leresta anda. Gunakan e-mel dan kata laluan yang sama seperti aplikasi / panel HAMNA. Log masuk di sini juga log masuk anda ke panel HAMNA pada peranti ini."],
["requested, accepted, scheduled, completed, cancelled, disputed, refunded. Double bookings are prevented, times are stored in UTC and displayed locally, and trial-lesson rules must be defined before any trial is offered.","مطلوب، مقبول، مجدول، مكتمل، ملغي، متنازع عليه، مسترد. الحجوزات المزدوجة ممنوعة، والأوقات محفوظة بـUTC وتظهر محليًا، وقواعد الدرس التجريبي يجب تحديدها قبل عرض أي تجربة.","已请求、已接受、已安排、已完成、已取消、有争议、已退款。防止重复预订，时间以 UTC 存储并以本地时间显示，试听课规则必须在提供任何试听前确定。","diminta, diterima, dijadualkan, selesai, dibatalkan, dipertikaikan, dibayar balik. Tempahan berganda dicegah, masa disimpan dalam UTC dan dipaparkan secara tempatan, dan peraturan pelajaran percubaan mesti ditetapkan sebelum sebarang percubaan ditawarkan."],
["A budget only compares rates already priced in that same currency; no exchange rate is invented. Identity and qualification checks are labelled separately, and ratings appear only where completed lessons produced them.","الميزانية تقارن فقط الأسعار المسعّرة بتلك العملة نفسها؛ لا يُخترع سعر صرف. فحصا الهوية والمؤهل موسومان منفصلين، والتقييمات تظهر فقط حيث أنتجتها دروس مكتملة.","预算仅比较已以同一货币定价的费率；不会编造汇率。身份和资格审核分别标注，评分仅在已完成课程产生评分时出现。","Bajet hanya membandingkan kadar yang sudah dihargakan dalam mata wang yang sama; tiada kadar pertukaran direka. Semakan identiti dan kelayakan dilabel berasingan, dan penilaian hanya muncul di mana pelajaran selesai menghasilkannya."],
["First tell us who you are: student, tutor, institute, or guardian/parent. A child's learning is managed by a guardian — never enter a child's private contact details. No identity document or card is asked for here.","أولًا أخبرنا من أنت: طالب، معلم، معهد، أو ولي أمر. تعلّم الطفل يديره ولي أمر — لا تدخل أبدًا تفاصيل تواصل طفل الخاصة. لا تُطلب هنا مستند هوية أو بطاقة.","首先告诉我们您是谁：学生、教师、机构或监护人/家长。儿童的学习由监护人管理——切勿输入儿童的私人联系方式。此处不要求身份证件或卡片。","Pertama beritahu kami siapa anda: pelajar, tutor, institut, atau penjaga/ibu bapa. Pembelajaran kanak-kanak diuruskan penjaga — jangan sekali-kali masukkan butiran hubungan peribadi kanak-kanak. Tiada dokumen identiti atau kad diminta di sini."],
["Tutor and institute listings rank first in search while promoted. Change the credit cost and days here; existing promotions keep their end date. Admin/CEO can also grant promotion free from CEO Roles & Permissions.","إدراجات المعلمين والمعاهد تتصدر البحث أثناء الترويج. غيّر تكلفة النقاط والأيام هنا؛ الترويجات الحالية تحتفظ بتاريخ انتهائها. يمكن للمشرف/الرئيس أيضًا منح الترويج مجانًا من أدوار وصلاحيات الرئيس.","推广期间教师和机构列表在搜索中排在前面。在此更改积分费用和天数；现有推广保留结束日期。管理员/CEO 也可以从 CEO 角色与权限免费授予推广。","Penyenaraian tutor dan institut mendahului carian semasa dipromosikan. Tukar kos kredit dan hari di sini; promosi sedia ada mengekalkan tarikh tamatnya. Admin/CEO juga boleh memberi promosi percuma dari Peranan & Kebenaran CEO."],
["Leresta is designed for international online learning across time zones, but actual availability will depend on rollout, real approved tutors, payments and local rules. It is not available in every country today.","Leresta مصممة للتعلم الدولي عبر الإنترنت عبر المناطق الزمنية، لكن التوفر الفعلي يعتمد على الإطلاق والمعلمين المعتمدين الحقيقيين والمدفوعات والقواعد المحلية. ليست متاحة في كل بلد اليوم.","Leresta 专为跨时区的国际在线学习而设计，但实际可用性取决于推出情况、真实已批准教师、付款和当地规则。今天并非每个国家都可用。","Leresta direka untuk pembelajaran dalam talian antarabangsa merentas zon masa, tetapi ketersediaan sebenar bergantung pada pelancaran, tutor diluluskan sebenar, pembayaran dan peraturan tempatan. Ia tidak tersedia di setiap negara hari ini."],
["Your filters work, but there are no approved profiles to filter. When registration opens, only reviewed profiles will appear here — with their own rates, languages, time zones and the checks actually completed.","عوامل التصفية تعمل، لكن لا ملفات معتمدة لتصفيتها. عند فتح التسجيل، ستظهر هنا فقط الملفات المراجعة — بأسعارها ولغاتها ومناطقها الزمنية والفحوصات المكتملة فعليًا.","您的筛选器有效，但没有已批准资料可筛选。注册开放后，只有经审核的资料会出现在此——带有其自己的费率、语言、时区和实际完成的审核。","Penapis anda berfungsi, tetapi tiada profil diluluskan untuk ditapis. Apabila pendaftaran dibuka, hanya profil yang disemak akan muncul di sini — dengan kadar, bahasa, zon masa dan semakan yang benar-benar selesai."],
["Children are managed by you, the guardian. A child has no public profile, no login and no private contact details here. You can see their lessons, homework, progress and guardian-visible conversations.","الأطفال تديرهم أنت، ولي الأمر. الطفل ليس له ملف عام ولا تسجيل دخول ولا تفاصيل تواصل خاصة هنا. يمكنك رؤية دروسهم وواجباتهم وتقدمهم والمحادثات الظاهرة لولي الأمر.","儿童由您这位监护人管理。儿童在此没有公开资料、没有登录、没有私人联系方式。您可以查看他们的课程、作业、进度和监护人可见的对话。","Kanak-kanak diuruskan oleh anda, penjaga. Kanak-kanak tiada profil awam, tiada log masuk dan tiada butiran hubungan peribadi di sini. Anda boleh melihat pelajaran, kerja rumah, kemajuan dan perbualan yang boleh dilihat penjaga."],
["Until the separate Leresta database project exists and is connected, nothing typed here is sent or stored. Leresta is a provisional working name; brand, domain and trademark checks are still pending.","حتى يوجد مشروع قاعدة بيانات Leresta المنفصل ويتصل، لا يُرسل أو يُحفظ ما يُكتب هنا. Leresta اسم عمل مؤقت؛ فحوصات العلامة والنطاق والعلامة التجارية ما زالت قيد الانتظار.","在独立的 Leresta 数据库项目存在并连接之前，此处输入的内容不会发送或存储。Leresta 是临时工作名称；品牌、域名和商标检查仍待完成。","Sehingga projek pangkalan data Leresta yang berasingan wujud dan disambungkan, tiada apa yang ditaip di sini dihantar atau disimpan. Leresta ialah nama kerja sementara; semakan jenama, domain dan tanda dagangan masih menunggu."],
["A tutor profile appears in search only after review. Payments and payouts are not set up yet, and you should never send identity documents through chat or email to anyone claiming to be Leresta.","ملف المعلم يظهر في البحث فقط بعد المراجعة. المدفوعات والدفعات غير مهيأة بعد، ويجب ألا ترسل أبدًا مستندات هوية بالمحادثة أو البريد لأي شخص يدعي أنه Leresta.","教师资料仅在审核后出现在搜索中。付款和提现尚未设置，您绝不应通过聊天或电子邮件向任何声称是 Leresta 的人发送身份证件。","Profil tutor muncul dalam carian hanya selepas semakan. Pembayaran dan pembayaran keluar belum disediakan, dan anda tidak sekali-kali harus menghantar dokumen identiti melalui sembang atau e-mel kepada sesiapa yang mendakwa Leresta."],
["If this email can be registered, a confirmation link is on its way. Confirm it, then log in — your role and profile details are saved with the account and the profile is created on first log in.","إذا أمكن تسجيل هذا البريد، فرابط تأكيد في طريقه. أكّده ثم سجّل الدخول — دورك وتفاصيل ملفك محفوظة مع الحساب ويُنشأ الملف عند أول تسجيل دخول.","如果此电子邮件可以注册，确认链接正在发送。确认后登录——您的角色和资料详情与账户一起保存，资料在首次登录时创建。","Jika e-mel ini boleh didaftarkan, pautan pengesahan sedang dalam perjalanan. Sahkan, kemudian log masuk — peranan dan butiran profil anda disimpan dengan akaun dan profil dicipta pada log masuk pertama."],
["Payments are opening soon — today no money is taken, no card is asked for, and free credits keep everything usable. Prices below are the live admin settings and can change before payments open.","المدفوعات تفتح قريبًا — اليوم لا تؤخذ أموال ولا تُطلب بطاقة، والنقاط المجانية تبقي كل شيء قابلًا للاستخدام. الأسعار أدناه إعدادات مشرف مباشرة ويمكن أن تتغير قبل فتح المدفوعات.","付款即将开放——今天不收取任何款项，不要求卡片，免费积分使一切可用。以下价格是实时管理员设置，在付款开放前可能变化。","Pembayaran dibuka tidak lama lagi — hari ini tiada wang diambil, tiada kad diminta, dan kredit percuma memastikan semuanya boleh digunakan. Harga di bawah ialah tetapan admin langsung dan boleh berubah sebelum pembayaran dibuka."],
["Country code comes automatically with the country — just write the rest of your number. It is saved as the full international number and is never shown publicly; only you and admin can see it.","رمز البلد يأتي تلقائيًا مع البلد — اكتب فقط بقية رقمك. يُحفظ كرقم دولي كامل ولا يظهر علنًا أبدًا؛ أنت والمشرف فقط يمكنكما رؤيته.","国家代码随国家自动出现——只需写号码的其余部分。它保存为完整国际号码，永不公开显示；只有您和管理员能看到。","Kod negara datang automatik dengan negara — tulis sahaja baki nombor anda. Ia disimpan sebagai nombor antarabangsa penuh dan tidak sekali-kali ditunjuk secara awam; hanya anda dan admin boleh melihatnya."],
["Demand, the name, payment eligibility and policies still have to be validated, and the first tutors will be recruited and reviewed by hand. Timelines in the plan are indicative, not promises.","الطلب والاسم وأهلية الدفع والسياسات ما زالت تحتاج تحققًا، وأوائل المعلمين سيُوظفون ويُراجعون يدويًا. الجداول الزمنية في الخطة إرشادية لا وعود.","需求、名称、付款资格和政策仍需验证，首批教师将手动招募和审核。计划中的时间表仅供参考，不是承诺。","Permintaan, nama, kelayakan pembayaran dan polisi masih perlu disahkan, dan tutor pertama akan direkrut dan disemak dengan tangan. Garis masa dalam pelan ialah petunjuk, bukan janji."],
["I am this child's parent/guardian and I consent to Leresta storing this minimum child profile (first name, birth year, level, subjects) so I can manage their lessons. No public child data.","أنا والد/ولي أمر هذا الطفل وأوافق على أن تحفظ Leresta ملف الطفل الأدنى هذا (الاسم الأول، سنة الميلاد، المستوى، المواد) حتى أدير دروسه. لا بيانات طفل عامة.","我是这个孩子的家长/监护人，我同意 Leresta 存储这个最低限度的儿童资料（名字、出生年份、级别、科目），以便我管理他们的课程。没有公开的儿童数据。","Saya ibu bapa/penjaga kanak-kanak ini dan saya bersetuju Leresta menyimpan profil kanak-kanak minimum ini (nama pertama, tahun lahir, tahap, subjek) supaya saya boleh menguruskan pelajaran mereka. Tiada data kanak-kanak awam."],
["This is the Admin profile: day-to-day admin tasks — tutor and institute approvals, documents, bookings, reports and support. CEO and Super Admin are separate profiles with their own homes.","هذا ملف المشرف: مهام إدارية يومية — موافقات المعلمين والمعاهد، المستندات، الحجوزات، التقارير والدعم. الرئيس التنفيذي والمشرف العام ملفان منفصلان لهما صفحتاهما.","这是管理员资料：日常管理任务——教师和机构批准、文件、预订、举报和支持。CEO 和超级管理员是分开的资料，各有主页。","Ini profil Admin: tugas admin harian — kelulusan tutor dan institut, dokumen, tempahan, laporan dan sokongan. CEO dan Super Admin ialah profil berasingan dengan laman sendiri."],
["No active class fee is set for your account yet. The fee is agreed with your teacher after the free trial — the server charges exactly that teacher-set amount, never an amount typed here.","لا رسم فصل نشط مضبوط لحسابك بعد. الرسم يُتفق عليه مع معلمك بعد التجربة المجانية — الخادم يحصّل بالضبط ذلك المبلغ الذي حدده المعلم، أبدًا مبلغًا مكتوبًا هنا.","您的账户尚未设置有效课程费。费用在免费试听后与教师商定——服务器确切收取该教师设定的金额，绝不收取此处输入的金额。","Tiada yuran kelas aktif ditetapkan untuk akaun anda lagi. Yuran dipersetujui dengan guru anda selepas percubaan percuma — pelayan mengenakan tepat jumlah yang ditetapkan guru itu, tidak sekali-kali jumlah yang ditaip di sini."],
["relevance to your subject, level, language, availability and budget first, then profile quality. Any sponsored placement would be labelled. Ratings will only come from completed lessons.","الصلة بمادتك ومستواك ولغتك وتوفرك وميزانيتك أولًا، ثم جودة الملف. أي موضع مدعوم سيُوسم. التقييمات ستأتي فقط من دروس مكتملة.","首先与您的科目、级别、语言、可用时间和预算相关，然后是资料质量。任何赞助位置都会标注。评分仅来自已完成课程。","Kaitan dengan subjek, tahap, bahasa, ketersediaan dan bajet anda dahulu, kemudian kualiti profil. Sebarang penempatan ditaja akan dilabel. Penilaian hanya akan datang daripada pelajaran selesai."],
["The separate Leresta database project does not exist yet, so accounts, listings, bookings and messages are switched off and nothing typed here is sent anywhere. Payments are not set up.","مشروع قاعدة بيانات Leresta المنفصل غير موجود بعد، لذا الحسابات والإدراجات والحجوزات والرسائل مغلقة ولا يُرسل ما يُكتب هنا إلى أي مكان. المدفوعات غير مهيأة.","独立的 Leresta 数据库项目尚不存在，因此账户、列表、预订和消息已关闭，此处输入的内容不会发送到任何地方。付款尚未设置。","Projek pangkalan data Leresta yang berasingan belum wujud, jadi akaun, penyenaraian, tempahan dan mesej dimatikan dan apa yang ditaip di sini tidak dihantar ke mana-mana. Pembayaran belum disediakan."],
["Booking states include disputed and refunded, and referral rewards are planned to be reversible. The actual refund rules are a draft and need legal review before any payment is taken.","حالات الحجز تشمل متنازع عليه ومسترد، ومكافآت الإحالة مخطط أن تكون قابلة للعكس. قواعد الاسترداد الفعلية مسودة وتحتاج مراجعة قانونية قبل أخذ أي دفع.","预订状态包括有争议和已退款，推荐奖励计划可撤销。实际退款规则是草稿，在收取任何付款前需要法律审查。","Keadaan tempahan termasuk dipertikaikan dan dibayar balik, dan ganjaran rujukan dirancang boleh diterbalikkan. Peraturan bayaran balik sebenar ialah draf dan memerlukan semakan undang-undang sebelum sebarang pembayaran diambil."],
["Complete profiles rank better: photo, clear headline and bio, subjects, languages, rate, experience and availability. Tutors see their own checklist and percentage in their dashboard.","الملفات المكتملة تترتب أفضل: صورة، عنوان ونبذة واضحان، مواد، لغات، سعر، خبرة وتوفر. المعلمون يرون قائمتهم ونسبتهم في لوحتهم.","完整资料排名更好：照片、清晰的标题和简介、科目、语言、费率、经验和可用时间。教师在面板中查看自己的清单和百分比。","Profil lengkap berkedudukan lebih baik: foto, tajuk dan bio jelas, subjek, bahasa, kadar, pengalaman dan ketersediaan. Tutor melihat senarai semak dan peratusan sendiri dalam papan pemuka mereka."],
["Verification documents and contact details are planned to sit behind server-side access control and signed links — never on public profiles. Card data will never be stored by Leresta.","مستندات التحقق وتفاصيل التواصل مخطط أن تكون خلف تحكم وصول من الخادم وروابط موقعة — أبدًا على ملفات عامة. بيانات البطاقة لن تحفظها Leresta أبدًا.","验证文件和联系方式计划置于服务器端访问控制和签名链接之后——绝不在公开资料上。Leresta 永不存储卡片数据。","Dokumen pengesahan dan butiran hubungan dirancang berada di belakang kawalan akses sebelah pelayan dan pautan bertandatangan — tidak sekali-kali pada profil awam. Data kad tidak akan disimpan oleh Leresta."],
["not published yet. There is no live chat, phone line or round-the-clock support today, so this page does not pretend otherwise. A real contact route will be published with the launch.","غير منشور بعد. لا محادثة مباشرة أو خط هاتف أو دعم على مدار الساعة اليوم، لذا هذه الصفحة لا تتظاهر بغير ذلك. طريق تواصل حقيقي سيُنشر مع الإطلاق.","尚未发布。今天没有在线聊天、电话线或全天候支持，因此此页面不假装有。真实联系方式将随上线发布。","belum diterbitkan lagi. Tiada sembang langsung, talian telefon atau sokongan sepanjang masa hari ini, jadi halaman ini tidak berpura-pura sebaliknya. Laluan hubungan sebenar akan diterbitkan dengan pelancaran."],
["Admin approves every resource before it appears in the store. Editing an approved resource sends it back for review. Paid checkout is OFF — a price today only records buyer interest.","المشرف يوافق على كل مورد قبل ظهوره في المتجر. تعديل مورد معتمد يعيده للمراجعة. الدفع المدفوع مغلق — سعر اليوم يسجل اهتمام المشتري فقط.","管理员在每个资源出现在商店前批准它。编辑已批准资源会将其送回审核。付费结账已关闭——今天的价格仅记录买家兴趣。","Admin meluluskan setiap sumber sebelum ia muncul di kedai. Menyunting sumber yang diluluskan menghantarnya kembali untuk semakan. Pembayaran berbayar DIMATIKAN — harga hari ini hanya merekodkan minat pembeli."],
["These are the policies the plan requires before a paid launch. Each needs jurisdiction-specific legal and tax review first, so no policy text is published here as if it were final.","هذه السياسات التي تتطلبها الخطة قبل إطلاق مدفوع. كل واحدة تحتاج مراجعة قانونية وضريبية خاصة بالاختصاص أولًا، لذا لا يُنشر نص سياسة هنا كأنه نهائي.","这些是计划在付费上线前要求的政策。每项首先需要特定司法管辖区的法律和税务审查，因此此处不发布任何看似最终的政策文本。","Ini polisi yang diperlukan pelan sebelum pelancaran berbayar. Setiap satu memerlukan semakan undang-undang dan cukai khusus bidang kuasa dahulu, jadi tiada teks polisi diterbitkan di sini seolah-olah muktamad."],
["These are the real stored settings. Payments stay opening soon/OFF. Commission and prices below are owner-approved defaults, admin-editable; no live charge without owner approval.","هذه الإعدادات المحفوظة الحقيقية. المدفوعات تبقى تفتح قريبًا/مغلقة. العمولة والأسعار أدناه افتراضيات معتمدة من المالك، قابلة لتعديل المشرف؛ لا تحصيل مباشر دون موافقة المالك.","这些是真实存储的设置。付款保持即将开放/关闭。以下佣金和价格是所有者批准的默认值，管理员可编辑；未经所有者批准不实时收费。","Ini tetapan tersimpan sebenar. Pembayaran kekal dibuka tidak lama lagi/DIMATIKAN. Komisen dan harga di bawah ialah lalai diluluskan pemilik, boleh disunting admin; tiada caj langsung tanpa kelulusan pemilik."],
["Leresta is being built to connect learners, independent tutors and institutes worldwide — searchable profiles, prices shown up front, and lessons in your language and time zone.","Leresta تُبنى لربط الطلاب والمعلمين المستقلين والمعاهد حول العالم — ملفات قابلة للبحث، أسعار ظاهرة مقدمًا، ودروس بلغتك ومنطقتك الزمنية.","Leresta 正在建设，以连接全球学生、独立教师和机构——可搜索资料、价格预先显示、以您的语言和时区授课。","Leresta sedang dibina untuk menghubungkan pelajar, tutor bebas dan institut di seluruh dunia — profil boleh dicari, harga ditunjuk di hadapan, dan pelajaran dalam bahasa dan zon masa anda."],
["Tutors are planned to set their own rates. The rate, any platform fee and the total are designed to be visible before payment — and card details will never be stored by Leresta.","المعلمون مخطط أن يحددوا أسعارهم. السعر وأي رسم منصة والإجمالي مصممة لتظهر قبل الدفع — وتفاصيل البطاقة لن تحفظها Leresta أبدًا.","教师计划设定自己的费率。费率、任何平台费和总计设计为付款前可见——Leresta 永不存储卡片信息。","Tutor dirancang menetapkan kadar sendiri. Kadar, sebarang yuran platform dan jumlah direka untuk kelihatan sebelum pembayaran — dan butiran kad tidak akan disimpan oleh Leresta."],
["Suspended: listing hidden from search, cannot send offers/messages/bookings. Existing bookings are flagged for admin. Only CEO can suspend an admin; nobody can suspend the CEO.","موقوف: الإدراج مخفي من البحث، لا يمكن إرسال عروض/رسائل/حجوزات. الحجوزات الحالية موسومة للمشرف. الرئيس وحده يمكنه إيقاف مشرف؛ لا أحد يمكنه إيقاف الرئيس.","已暂停：列表在搜索中隐藏，不能发送报价/消息/预订。现有预订已标记给管理员。只有 CEO 能暂停管理员；没人能暂停 CEO。","Digantung: penyenaraian tersembunyi dari carian, tidak boleh menghantar tawaran/mesej/tempahan. Tempahan sedia ada ditanda untuk admin. Hanya CEO boleh menggantung admin; tiada siapa boleh menggantung CEO."],
["Identity check and qualification check will be shown separately, with what each one actually covered. There will be no single vague badge, and today no profile carries either.","فحص الهوية وفحص المؤهل سيظهران منفصلين، مع ما غطاه كل واحد فعليًا. لن تكون هناك شارة غامضة واحدة، واليوم لا ملف يحمل أيًا منهما.","身份审核和资格审核将分别显示，并说明每项实际涵盖的内容。不会有单一模糊徽章，今天没有任何资料拥有这两项。","Semakan identiti dan semakan kelayakan akan ditunjuk berasingan, dengan apa yang sebenarnya diliputi setiap satu. Tiada lencana kabur tunggal, dan hari ini tiada profil membawa mana-mana."],
["Leresta and the HAMNA panel are separate accounts: set up an authenticator for each one separately. An existing authenticator secret can never be copied or moved between them.","Leresta ولوحة HAMNA حسابان منفصلان: هيّئ مصادقًا لكل واحد منفصلًا. سر مصادق موجود لا يمكن نسخه أو نقله بينهما أبدًا.","Leresta 和 HAMNA 面板是分开的账户：分别为每个设置验证器。现有验证器密钥永不能在两者之间复制或移动。","Leresta dan panel HAMNA ialah akaun berasingan: sediakan pengesah untuk setiap satu secara berasingan. Rahsia pengesah sedia ada tidak sekali-kali boleh disalin atau dipindahkan antara mereka."],
["Pick an existing account and save its teacher listing (headline, about, fee). A new listing goes for review like any other — approval and verification stay separate decisions.","اختر حسابًا موجودًا واحفظ إدراج معلمه (العنوان، النبذة، الرسم). إدراج جديد يذهب للمراجعة كأي آخر — الموافقة والتحقق يبقيان قرارين منفصلين.","选择现有账户并保存其教师列表（标题、简介、费用）。新列表像其他一样接受审核——批准和验证仍是分开的决定。","Pilih akaun sedia ada dan simpan penyenaraian gurunya (tajuk, tentang, yuran). Penyenaraian baharu pergi untuk semakan seperti lain — kelulusan dan pengesahan kekal keputusan berasingan."],
["Super Admin / CEO only: you can change any user's role, including making another admin or super admin. You cannot change your own role here, so you cannot lock yourself out.","المشرف العام / الرئيس فقط: يمكنك تغيير دور أي مستخدم، بما فيه جعل آخر مشرفًا أو مشرفًا عامًا. لا يمكنك تغيير دورك هنا، لذا لا يمكنك إغلاق نفسك خارجًا.","仅超级管理员/CEO：您可以更改任何用户的角色，包括让他人成为管理员或超级管理员。您不能在此更改自己的角色，因此不会把自己锁在外面。","Super Admin / CEO sahaja: anda boleh menukar peranan mana-mana pengguna, termasuk menjadikan orang lain admin atau super admin. Anda tidak boleh menukar peranan sendiri di sini, jadi anda tidak boleh mengunci diri keluar."],
["After approval your institute shows in the public Institutes list, with a blue Verified badge if documents were checked. Students can see it and message you inside Leresta.","بعد الموافقة يظهر معهدك في قائمة المعاهد العامة، مع شارة موثّق زرقاء إذا فُحصت المستندات. الطلاب يمكنهم رؤيته ومراسلتك داخل Leresta.","批准后您的机构出现在公开机构列表中，如果文件已审核则有蓝色已验证徽章。学生可以看到并在 Leresta 内给您发消息。","Selepas kelulusan institut anda muncul dalam senarai Institut awam, dengan lencana Disahkan biru jika dokumen disemak. Pelajar boleh melihatnya dan mesej anda dalam Leresta."],
["Only you and admin can open these. Never send documents by chat or email. The blue Verified badge is given only after admin checks these documents and approves the listing.","أنت والمشرف فقط يمكنكما فتح هذه. لا ترسل مستندات بالمحادثة أو البريد أبدًا. شارة موثّق الزرقاء تُعطى فقط بعد أن يفحص المشرف هذه المستندات ويوافق على الإدراج.","只有您和管理员能打开这些。切勿通过聊天或电子邮件发送文件。蓝色已验证徽章仅在管理员审核这些文件并批准列表后授予。","Hanya anda dan admin boleh membuka ini. Jangan sekali-kali hantar dokumen melalui sembang atau e-mel. Lencana Disahkan biru diberi hanya selepas admin menyemak dokumen ini dan meluluskan penyenaraian."],
["Rates vary by tutor and are shown on each approved profile. Payments are not set up yet, so a booking request does not take any money and no card details are asked for.","الأسعار تختلف حسب المعلم وتظهر على كل ملف معتمد. المدفوعات غير مهيأة بعد، لذا طلب الحجز لا يأخذ أموالًا ولا تُطلب تفاصيل بطاقة.","费率因教师而异，显示在每个已批准资料上。付款尚未设置，因此预订请求不收取任何款项，也不要求卡片信息。","Kadar berbeza mengikut tutor dan ditunjuk pada setiap profil diluluskan. Pembayaran belum disediakan, jadi permintaan tempahan tidak mengambil wang dan butiran kad tidak diminta."],
["A requested booking can be held for a short time; expired holds are released automatically. Teacher replacement (admin) keeps the old booking in history as “replaced”.","حجز مطلوب يمكن حجزه وقتًا قصيرًا؛ الحجوزات المنتهية تُحرر تلقائيًا. استبدال المعلم (المشرف) يبقي الحجز القديم في السجل كـ«مستبدل».","请求的预订可以短暂保留；过期保留自动释放。更换教师（管理员）将旧预订保留在历史中为“已更换”。","Tempahan yang diminta boleh dipegang untuk masa singkat; pegangan tamat tempoh dilepaskan automatik. Penggantian guru (admin) mengekalkan tempahan lama dalam sejarah sebagai “diganti”."],
["Priority tutor matching, featured requirement and Premium badge. Admin can grant Premium manually today; buying it opens once the payment backend defines this product.","مطابقة معلم ذات أولوية، طلب مميز وشارة Premium. المشرف يمكنه منح Premium يدويًا اليوم؛ شراؤه يفتح عندما يحدد نظام الدفع هذا المنتج.","优先教师匹配、精选需求和 Premium 徽章。管理员今天可以手动授予 Premium；当付款后端定义此产品时开放购买。","Padanan tutor keutamaan, keperluan pilihan dan lencana Premium. Admin boleh memberi Premium secara manual hari ini; membelinya dibuka apabila backend pembayaran mentakrifkan produk ini."],
["Online lessons are the initial scope. The exact delivery method and meeting tool are still to be confirmed, and in-person lessons are not part of the first version.","الدروس عبر الإنترنت هي النطاق الأولي. طريقة التقديم الدقيقة وأداة الاجتماع ما زالت تحتاج تأكيدًا، والدروس الحضورية ليست جزءًا من النسخة الأولى.","在线课程是初始范围。确切交付方式和会议工具仍待确认，面授课程不是第一版的一部分。","Pelajaran dalam talian ialah skop awal. Kaedah penyampaian tepat dan alat mesyuarat masih perlu disahkan, dan pelajaran bersemuka bukan sebahagian versi pertama."],
["We do not make that blanket claim. Identity checks and qualification checks are different and will be labelled separately, showing only what was actually completed.","لا ندعي ذلك الادعاء الشامل. فحصا الهوية والمؤهل مختلفان وسيوسمان منفصلين، ويظهران فقط ما اكتمل فعليًا.","我们不作那种笼统宣称。身份审核和资格审核不同，将分别标注，仅显示实际完成的内容。","Kami tidak membuat dakwaan menyeluruh itu. Semakan identiti dan kelayakan berbeza dan akan dilabel berasingan, menunjukkan hanya apa yang benar-benar selesai."],
["Learn without limits. Leresta is being built to connect learners, independent tutors and institutes for online lessons — across subjects, languages and time zones.","تعلّم بلا حدود. Leresta تُبنى لربط الطلاب والمعلمين المستقلين والمعاهد لدروس عبر الإنترنت — عبر المواد واللغات والمناطق الزمنية.","无界学习。Leresta 正在建设，以连接学生、独立教师和机构进行在线课程——跨科目、语言和时区。","Belajar tanpa had. Leresta sedang dibina untuk menghubungkan pelajar, tutor bebas dan institut untuk pelajaran dalam talian — merentas subjek, bahasa dan zon masa."],
["One admin prepares (maker), a different admin approves (checker). Nobody can check their own item. While payments are OFF approval is record-only — no money moves.","مشرف يجهّز (صانع)، ومشرف مختلف يوافق (مدقق). لا أحد يمكنه تدقيق عنصره. أثناء إغلاق المدفوعات الموافقة تسجيل فقط — لا تتحرك أموال.","一位管理员准备（制作者），另一位管理员批准（审核者）。没人能审核自己的项目。付款关闭时批准仅为记录——没有资金移动。","Seorang admin menyediakan (pembuat), admin berbeza meluluskan (penyemak). Tiada siapa boleh menyemak item sendiri. Semasa pembayaran DIMATIKAN kelulusan hanya rekod — tiada wang bergerak."],
["Institutes are planned to get an organisation profile, staff roles, a tutor roster and an admissions dashboard — after the organisation and its owner are checked.","المعاهد مخطط أن تحصل على ملف منظمة وأدوار موظفين وقائمة معلمين ولوحة قبول — بعد فحص المنظمة ومالكها.","机构计划获得组织资料、员工角色、教师名册和招生面板——在组织及其所有者经审核之后。","Institut dirancang mendapat profil organisasi, peranan kakitangan, senarai tutor dan papan pemuka kemasukan — selepas organisasi dan pemiliknya disemak."],
["Complete profiles rank better in search. Verified badge needs identity AND qualification checks. Featured is labelled sponsored — paying never buys verification.","الملفات المكتملة تترتب أفضل في البحث. شارة موثّق تحتاج فحصي الهوية والمؤهل. المميز موسوم مدعومًا — الدفع لا يشتري التحقق أبدًا.","完整资料在搜索中排名更好。已验证徽章需要身份和资格审核。精选标注为赞助——付费永不能买到验证。","Profil lengkap berkedudukan lebih baik dalam carian. Lencana Disahkan memerlukan semakan identiti DAN kelayakan. Pilihan dilabel ditaja — membayar tidak sekali-kali membeli pengesahan."],
["In-app notifications are live. Push notifications (phone alerts when the site is closed) are opening soon, and email notifications start after SMTP is connected.","إشعارات داخل التطبيق مباشرة. إشعارات الدفع (تنبيهات هاتف عند إغلاق الموقع) تفتح قريبًا، وإشعارات البريد تبدأ بعد اتصال SMTP.","应用内通知已上线。推送通知（网站关闭时的手机提醒）即将开放，电子邮件通知在 SMTP 连接后开始。","Pemberitahuan dalam aplikasi langsung. Pemberitahuan tolak (amaran telefon apabila tapak ditutup) dibuka tidak lama lagi, dan pemberitahuan e-mel bermula selepas SMTP disambungkan."],
["Tell us the subject, level, budget, schedule and goal. The requirement is checked first, matching tutors send offers, and you choose — no one is assigned to you.","أخبرنا بالمادة والمستوى والميزانية والجدول والهدف. الطلب يُفحص أولًا، والمعلمون المطابقون يرسلون عروضًا، وأنت تختار — لا أحد يُعيَّن لك.","告诉我们科目、级别、预算、日程和目标。需求先经审核，匹配教师发送报价，您来选择——不会为您指派任何人。","Beritahu kami subjek, tahap, bajet, jadual dan matlamat. Keperluan disemak dahulu, tutor sepadan menghantar tawaran, dan anda memilih — tiada siapa ditetapkan kepada anda."],
["A blue Verified badge means identity AND qualification were both checked by admin. Each check is labelled separately — we never claim a check that was not done.","شارة موثّق الزرقاء تعني أن الهوية والمؤهل فُحصا معًا من المشرف. كل فحص موسوم منفصلًا — لا ندعي أبدًا فحصًا لم يُجرَ.","蓝色已验证徽章意味着身份和资格都经管理员审核。每项审核分别标注——我们绝不宣称未进行的审核。","Lencana Disahkan biru bermaksud identiti DAN kelayakan kedua-duanya disemak oleh admin. Setiap semakan dilabel berasingan — kami tidak sekali-kali mendakwa semakan yang tidak dilakukan."],
["Institute listings are planned to start with manual approval: the organisation and its owner are checked before a profile, tutor roster or course appears here.","إدراجات المعاهد مخطط أن تبدأ بموافقة يدوية: المنظمة ومالكها يُفحصان قبل ظهور ملف أو قائمة معلمين أو دورة هنا.","机构列表计划以手动批准开始：组织及其所有者在资料、教师名册或课程出现在此之前经审核。","Penyenaraian institut dirancang bermula dengan kelulusan manual: organisasi dan pemiliknya disemak sebelum profil, senarai tutor atau kursus muncul di sini."],
["This is the CEO profile: business overview, roles and permissions, platform settings and reports. It is separate from the Admin home and the Super Admin home.","هذا ملف الرئيس التنفيذي: نظرة أعمال، أدوار وصلاحيات، إعدادات منصة وتقارير. منفصل عن صفحة المشرف وصفحة المشرف العام.","这是 CEO 资料：业务概览、角色和权限、平台设置和报告。与管理员主页和超级管理员主页分开。","Ini profil CEO: gambaran perniagaan, peranan dan kebenaran, tetapan platform dan laporan. Ia berasingan daripada laman Admin dan laman Super Admin."],
["Admins can see users here. Changing roles is super admin (CEO) only — a regular admin cannot promote themselves or anyone else, and the database refuses it.","المشرفون يمكنهم رؤية المستخدمين هنا. تغيير الأدوار للمشرف العام (الرئيس) فقط — مشرف عادي لا يمكنه ترقية نفسه أو غيره، وقاعدة البيانات ترفض ذلك.","管理员可以在此查看用户。更改角色仅限超级管理员（CEO）——普通管理员不能提升自己或任何人，数据库会拒绝。","Admin boleh melihat pengguna di sini. Menukar peranan hanya super admin (CEO) — admin biasa tidak boleh menaikkan diri atau sesiapa, dan pangkalan data menolaknya."],
["First offers are free. After that points are used. Buying points or subscribing opens when payments are set up — CEO/admin can grant Premium manually today.","العروض الأولى مجانية. بعد ذلك تُستخدم النقاط. شراء النقاط أو الاشتراك يفتح عند تهيئة المدفوعات — الرئيس/المشرف يمكنه منح Premium يدويًا اليوم.","首批报价免费。之后使用积分。购买积分或订阅在付款设置后开放——CEO/管理员今天可以手动授予 Premium。","Tawaran pertama percuma. Selepas itu mata digunakan. Membeli mata atau melanggan dibuka apabila pembayaran disediakan — CEO/admin boleh memberi Premium secara manual hari ini."],
["Approved tutors can see open requirements and send offers; you choose. Never put a phone number, email, address or a child's private details in this form.","المعلمون المعتمدون يمكنهم رؤية الطلبات المفتوحة وإرسال عروض؛ أنت تختار. لا تضع أبدًا رقم هاتف أو بريدًا أو عنوانًا أو تفاصيل طفل خاصة في هذا النموذج.","已批准教师可以查看开放需求并发送报价；您来选择。切勿在此表格中填写电话号码、电子邮件、地址或儿童私人信息。","Tutor diluluskan boleh melihat keperluan terbuka dan menghantar tawaran; anda memilih. Jangan sekali-kali letak nombor telefon, e-mel, alamat atau butiran peribadi kanak-kanak dalam borang ini."],
["Not confirmed. Trial length, eligibility, cancellation and how the tutor is paid for trial time must be settled first, so no free trial is promised today.","غير مؤكد. مدة التجربة والأهلية والإلغاء وكيف يُدفع للمعلم عن وقت التجربة يجب تسويتها أولًا، لذا لا تجربة مجانية موعودة اليوم.","未确认。试听时长、资格、取消以及如何为教师的试听时间付费必须先确定，因此今天不承诺免费试听。","Tidak disahkan. Tempoh percubaan, kelayakan, pembatalan dan cara tutor dibayar untuk masa percubaan mesti diselesaikan dahulu, jadi tiada percubaan percuma dijanjikan hari ini."],
["Admin tools are planned to moderate listings and messages, with audit logs for sensitive actions. Lesson links stay private to the booking participants.","أدوات المشرف مخطط أن تشرف على الإدراجات والرسائل، مع سجلات تدقيق للإجراءات الحساسة. روابط الدروس تبقى خاصة بالمشاركين في الحجز.","管理员工具计划审核列表和消息，并为敏感操作保留审计日志。课程链接对预订参与者保持私密。","Alat admin dirancang untuk menyelia penyenaraian dan mesej, dengan log audit untuk tindakan sensitif. Pautan pelajaran kekal peribadi kepada peserta tempahan."],
["Admin, CEO and Super Admin are three separate profiles. Your account is Admin, so this home does not open for you. The database enforces the same rule.","المشرف والرئيس والمشرف العام ثلاثة ملفات منفصلة. حسابك مشرف، لذا هذه الصفحة لا تفتح لك. قاعدة البيانات تفرض القاعدة نفسها.","管理员、CEO 和超级管理员是三个分开的资料。您的账户是管理员，因此此主页不对您开放。数据库强制执行同一规则。","Admin, CEO dan Super Admin ialah tiga profil berasingan. Akaun anda Admin, jadi laman ini tidak dibuka untuk anda. Pangkalan data menguatkuasakan peraturan yang sama."],
["No invented tutors, ratings or prices — a profile appears only after a real person registers and the profile is approved. Payments are not set up yet.","لا معلمين أو تقييمات أو أسعار مخترعة — ملف يظهر فقط بعد أن يسجل شخص حقيقي ويُعتمد الملف. المدفوعات غير مهيأة بعد.","没有编造的教师、评分或价格——资料仅在真人注册且资料获批准后出现。付款尚未设置。","Tiada tutor, penilaian atau harga direka — profil muncul hanya selepas orang sebenar mendaftar dan profil diluluskan. Pembayaran belum disediakan."],
["Only real profiles that passed review are listed, so this list can honestly be empty. Post a requirement instead and tutors can respond with offers.","فقط ملفات حقيقية اجتازت المراجعة مدرجة، لذا هذه القائمة يمكن أن تكون فارغة بصدق. انشر طلبًا بدلًا من ذلك ويمكن للمعلمين الرد بعروض.","仅列出通过审核的真实资料，因此此列表可以诚实地为空。改为发布需求，教师可以用报价回应。","Hanya profil sebenar yang lulus semakan disenaraikan, jadi senarai ini boleh kosong dengan jujur. Siarkan keperluan sebaliknya dan tutor boleh membalas dengan tawaran."],
["Identity and qualification documents will be submitted privately inside the account and reviewed separately. Nothing is collected in this preview.","مستندات الهوية والمؤهل ستُقدَّم بشكل خاص داخل الحساب وتُراجع منفصلًا. لا شيء يُجمع في هذه المعاينة.","身份和资格文件将在账户内私下提交并分别审核。此预览不收集任何内容。","Dokumen identiti dan kelayakan akan diserahkan secara peribadi dalam akaun dan disemak berasingan. Tiada apa dikumpul dalam pratonton ini."],
["If this email has an account, a reset link is sent. Email delivery for the public is being connected (SMTP) — if nothing arrives, contact support.","إذا كان لهذا البريد حساب، يُرسل رابط إعادة تعيين. تسليم البريد للعامة قيد الاتصال (SMTP) — إذا لم يصل شيء، تواصل مع الدعم.","如果此电子邮件有账户，会发送重置链接。公众电子邮件投递正在连接（SMTP）——如果没有收到，请联系支持。","Jika e-mel ini mempunyai akaun, pautan set semula dihantar. Penghantaran e-mel untuk awam sedang disambungkan (SMTP) — jika tiada apa tiba, hubungi sokongan."],
["Upload verification documents: institute registration/business document and the owner's ID. They stay private — only you and admin can open them.","ارفع مستندات التحقق: مستند تسجيل/عمل المعهد وهوية المالك. تبقى خاصة — أنت والمشرف فقط يمكنكما فتحها.","上传验证文件：机构注册/营业执照文件和所有者身份证。它们保持私密——只有您和管理员能打开。","Muat naik dokumen pengesahan: dokumen pendaftaran/perniagaan institut dan ID pemilik. Ia kekal peribadi — hanya anda dan admin boleh membukanya."],
["Each approved profile is planned to show subjects, levels, languages, time zone, the tutor's own rate, and exactly which checks were completed.","كل ملف معتمد مخطط أن يظهر المواد والمستويات واللغات والمنطقة الزمنية وسعر المعلم نفسه، والفحوصات المكتملة بالضبط.","每个已批准资料计划显示科目、级别、语言、时区、教师自己的费率，以及确切完成的审核。","Setiap profil diluluskan dirancang menunjukkan subjek, tahap, bahasa, zon masa, kadar tutor sendiri, dan semakan tepat yang selesai."],
["Premium (when payments open) will boost search position and give earlier access to new requirements. Admin can already grant Premium manually.","Premium (عند فتح المدفوعات) سيعزز موضع البحث ويعطي وصولًا أبكر للطلبات الجديدة. المشرف يمكنه منح Premium يدويًا أصلًا.","Premium（付款开放时）将提升搜索位置并更早访问新需求。管理员已经可以手动授予 Premium。","Premium (apabila pembayaran dibuka) akan meningkatkan kedudukan carian dan memberi akses lebih awal kepada keperluan baharu. Admin sudah boleh memberi Premium secara manual."],
["Anyone can see open learning requirements here — subject, level, mode, place and budget only. No names, numbers or contact details are shown.","أي شخص يمكنه رؤية طلبات التعلم المفتوحة هنا — المادة والمستوى والطريقة والمكان والميزانية فقط. لا أسماء أو أرقام أو تفاصيل تواصل تظهر.","任何人都可以在此查看开放学习需求——仅科目、级别、方式、地点和预算。不显示姓名、号码或联系方式。","Sesiapa boleh melihat keperluan pembelajaran terbuka di sini — subjek, tahap, mod, tempat dan bajet sahaja. Tiada nama, nombor atau butiran hubungan ditunjuk."],
["Messages stay inside Leresta. Never share a phone number, address, password or a child's private details, and never pay outside the platform.","الرسائل تبقى داخل Leresta. لا تشارك أبدًا رقم هاتف أو عنوانًا أو كلمة مرور أو تفاصيل طفل خاصة، ولا تدفع أبدًا خارج المنصة.","消息保留在 Leresta 内。切勿分享电话号码、地址、密码或儿童私人信息，绝不在平台外付款。","Mesej kekal dalam Leresta. Jangan sekali-kali kongsi nombor telefon, alamat, kata laluan atau butiran peribadi kanak-kanak, dan jangan sekali-kali bayar di luar platform."],
["Describe the problem plainly. No support hours or response time are promised here, and no refund can be made while payments are not set up.","صِف المشكلة بوضوح. لا ساعات دعم أو وقت رد موعود هنا، ولا استرداد يمكن أثناء عدم تهيئة المدفوعات.","清楚描述问题。此处不承诺支持时间或响应时间，付款未设置时不能退款。","Huraikan masalah dengan jelas. Tiada jam sokongan atau masa respons dijanjikan di sini, dan tiada bayaran balik boleh dibuat semasa pembayaran belum disediakan."],
["Academy and company accounts are stored separately. Companies can post jobs and shortlist applicants; academies list teachers and courses.","حسابات الأكاديمية والشركة محفوظة منفصلًا. الشركات يمكنها نشر وظائف واختيار متقدمين؛ الأكاديميات تدرج معلمين ودورات.","学院和公司账户分开存储。公司可以发布职位并筛选申请人；学院列出教师和课程。","Akaun akademi dan syarikat disimpan berasingan. Syarikat boleh menyiarkan kerja dan menyenarai pendek pemohon; akademi menyenaraikan guru dan kursus."],
["Institutes appear only after admin approval, so this list can honestly be empty. Search by institute ID (LER-I-…), name, city or country.","المعاهد تظهر فقط بعد موافقة المشرف، لذا هذه القائمة يمكن أن تكون فارغة بصدق. ابحث برقم المعهد (LER-I-…) أو الاسم أو المدينة أو البلد.","机构仅在管理员批准后出现，因此此列表可以诚实地为空。按机构编号（LER-I-…）、名称、城市或国家搜索。","Institut muncul hanya selepas kelulusan admin, jadi senarai ini boleh kosong dengan jujur. Cari mengikut ID institut (LER-I-…), nama, bandar atau negara."],
["Photo is public on your profile. Intro video is for signed-in learners. ID/CV documents are private — only you and admin can open them.","الصورة عامة على ملفك. فيديو التعريف للطلاب المسجلين. مستندات الهوية/السيرة خاصة — أنت والمشرف فقط يمكنكما فتحها.","照片在您的资料上公开。介绍视频供已登录学生观看。身份证/简历文件私密——只有您和管理员能打开。","Foto awam pada profil anda. Video pengenalan untuk pelajar log masuk. Dokumen ID/CV peribadi — hanya anda dan admin boleh membukanya."],
["never send identity documents, passwords or payment to anyone claiming to register you for Leresta through chat, email or social media.","لا ترسل أبدًا مستندات هوية أو كلمات مرور أو دفعًا لأي شخص يدعي تسجيلك في Leresta بالمحادثة أو البريد أو التواصل الاجتماعي.","切勿向任何声称通过聊天、电子邮件或社交媒体为您注册 Leresta 的人发送身份证件、密码或付款。","jangan sekali-kali hantar dokumen identiti, kata laluan atau pembayaran kepada sesiapa yang mendakwa mendaftarkan anda untuk Leresta melalui sembang, e-mel atau media sosial."],
["You cannot send offers, messages or bookings, and your listing is hidden from search. If you think this is a mistake, contact support.","لا يمكنك إرسال عروض أو رسائل أو حجوزات، وإدراجك مخفي من البحث. إذا ظننت هذا خطأ، تواصل مع الدعم.","您不能发送报价、消息或预订，您的列表在搜索中隐藏。如果您认为这是错误，请联系支持。","Anda tidak boleh menghantar tawaran, mesej atau tempahan, dan penyenaraian anda tersembunyi dari carian. Jika anda fikir ini kesilapan, hubungi sokongan."],
["This is the Super Admin profile: users, roles, permissions and system control. It is separate from the Admin home and the CEO home.","هذا ملف المشرف العام: مستخدمون، أدوار، صلاحيات وتحكم نظام. منفصل عن صفحة المشرف وصفحة الرئيس.","这是超级管理员资料：用户、角色、权限和系统控制。与管理员主页和 CEO 主页分开。","Ini profil Super Admin: pengguna, peranan, kebenaran dan kawalan sistem. Ia berasingan daripada laman Admin dan laman CEO."],
["No booking exists yet. A real booking would move through these states, with times stored in UTC and shown in your local time zone","لا حجز موجود بعد. حجز حقيقي سيتحرك عبر هذه الحالات، بأوقات محفوظة بـUTC وتظهر في منطقتك الزمنية المحلية","尚无预订。真实预订会经历这些状态，时间以 UTC 存储并以您的本地时区显示","Tiada tempahan wujud lagi. Tempahan sebenar akan bergerak melalui keadaan ini, dengan masa disimpan dalam UTC dan ditunjuk dalam zon masa tempatan anda"],
["Set your subjects, languages, rate, time zone and availability. Respond to requirements that match you, instead of chasing leads.","حدد موادك ولغاتك وسعرك ومنطقتك الزمنية وتوفرك. رد على الطلبات التي تناسبك، بدل مطاردة العملاء.","设置您的科目、语言、费率、时区和可用时间。回应与您匹配的需求，而不是追逐线索。","Tetapkan subjek, bahasa, kadar, zon masa dan ketersediaan anda. Balas keperluan yang sepadan dengan anda, bukannya mengejar petunjuk."],
["Owner-approved defaults (2026-12-17). Payments stay OFF until testing and owner approval; changing a value here charges nobody.","افتراضيات معتمدة من المالك (2026-12-17). المدفوعات تبقى مغلقة حتى الاختبار وموافقة المالك؛ تغيير قيمة هنا لا يحصّل من أحد.","所有者批准的默认值（2026-12-17）。付款在测试和所有者批准前保持关闭；在此更改值不会向任何人收费。","Lalai diluluskan pemilik (2026-12-17). Pembayaran kekal DIMATIKAN sehingga ujian dan kelulusan pemilik; menukar nilai di sini tidak mengenakan caj kepada sesiapa."],
["Search tutors, post a requirement, or register to teach. Payments are OFF for now — no card is asked for and no money is taken.","ابحث عن معلمين، انشر طلبًا، أو سجّل للتدريس. المدفوعات مغلقة الآن — لا تُطلب بطاقة ولا تؤخذ أموال.","搜索教师、发布需求或注册授课。付款目前关闭——不要求卡片，不收取任何款项。","Cari tutor, siarkan keperluan, atau daftar untuk mengajar. Pembayaran DIMATIKAN buat masa ini — tiada kad diminta dan tiada wang diambil."],
["Unapproved, suspended or incomplete profiles never appear in search. Contact numbers stay private — you message inside Leresta.","ملفات غير معتمدة أو موقوفة أو ناقصة لا تظهر في البحث أبدًا. أرقام التواصل تبقى خاصة — تراسل داخل Leresta.","未批准、已暂停或不完整的资料永不出现在搜索中。联系号码保持私密——您在 Leresta 内发消息。","Profil tidak diluluskan, digantung atau tidak lengkap tidak sekali-kali muncul dalam carian. Nombor hubungan kekal peribadi — anda mesej dalam Leresta."],
["You returned from the payment provider. Status below comes from the server record — if it still says pending, do not pay again.","عدت من مزود الدفع. الحالة أدناه من سجل الخادم — إذا ما زالت تقول قيد الانتظار، لا تدفع مجددًا.","您已从付款提供商返回。以下状态来自服务器记录——如果仍显示待处理，请勿再次付款。","Anda kembali dari penyedia pembayaran. Status di bawah datang dari rekod pelayan — jika ia masih kata menunggu, jangan bayar lagi."],
["A critical edit (headline, bio, rate, education, photo/video) sent your profile back for re-review. Safe edits do not do this.","تعديل حرج (العنوان، النبذة، السعر، التعليم، الصورة/الفيديو) أعاد ملفك للمراجعة. التعديلات الآمنة لا تفعل هذا.","关键编辑（标题、简介、费率、教育、照片/视频）将您的资料送回重新审核。安全编辑不会这样。","Suntingan kritikal (tajuk, bio, kadar, pendidikan, foto/video) menghantar profil anda kembali untuk semakan semula. Suntingan selamat tidak melakukan ini."],
["For independent tutors who want genuine requirements, clear rules and their own rate — without anyone promising them students.","للمعلمين المستقلين الذين يريدون طلبات حقيقية وقواعد واضحة وسعرهم نفسه — دون أن يعدَهم أحد بطلاب.","为想要真实需求、清晰规则和自己费率的独立教师——没人向他们承诺学生。","Untuk tutor bebas yang mahukan keperluan tulen, peraturan jelas dan kadar sendiri — tanpa sesiapa menjanjikan mereka pelajar."],
["Guides about learning Quran, school subjects, IT and skills with a tutor. New articles are posted daily — read and share them.","أدلة عن تعلم القرآن ومواد المدرسة وتقنية المعلومات والمهارات مع معلم. مقالات جديدة تُنشر يوميًا — اقرأها وشاركها.","关于与教师学习古兰经、学校科目、IT 和技能的指南。每天发布新文章——阅读并分享。","Panduan tentang belajar Quran, subjek sekolah, IT dan kemahiran dengan tutor. Artikel baharu disiarkan setiap hari — baca dan kongsikannya."],
["Filter by subject, level, language, budget and time zone — or post a requirement and let matching tutors respond with offers.","صفِّ حسب المادة والمستوى واللغة والميزانية والمنطقة الزمنية — أو انشر طلبًا ودع المعلمين المطابقين يردون بعروض.","按科目、级别、语言、预算和时区筛选——或发布需求，让匹配教师用报价回应。","Tapis mengikut subjek, tahap, bahasa, bajet dan zon masa — atau siarkan keperluan dan biar tutor sepadan membalas dengan tawaran."],
["Payout rules, commission and the payment provider are not final yet — they will be published before anyone is asked to teach.","قواعد الدفع والعمولة ومزود الدفع ليست نهائية بعد — ستُنشر قبل أن يُطلب من أحد التدريس.","提现规则、佣金和付款提供商尚未最终确定——将在要求任何人授课前公布。","Peraturan pembayaran keluar, komisen dan penyedia pembayaran belum muktamad lagi — ia akan diterbitkan sebelum sesiapa diminta mengajar."],
["Relevance and quality first; sponsored placement labelled if it ever exists; no fabricated ratings and no guaranteed matches.","الصلة والجودة أولًا؛ موضع مدعوم موسوم إن وجد أبدًا؛ لا تقييمات مخترعة ولا مطابقات مضمونة.","相关性和质量优先；赞助位置如存在会标注；没有编造评分，没有保证匹配。","Kaitan dan kualiti dahulu; penempatan ditaja dilabel jika ia pernah wujud; tiada penilaian direka dan tiada padanan dijamin."],
["Fill the institute listing: name, subjects, languages, country/city, online, description. Your contact number stays private.","املأ إدراج المعهد: الاسم، المواد، اللغات، البلد/المدينة، عبر الإنترنت، الوصف. رقم تواصلك يبقى خاصًا.","填写机构列表：名称、科目、语言、国家/城市、在线、描述。您的联系号码保持私密。","Isi penyenaraian institut: nama, subjek, bahasa, negara/bandar, dalam talian, penerangan. Nombor hubungan anda kekal peribadi."],
["Times will be stored in UTC and shown to each person in their own time zone, so a lesson never depends on mental arithmetic.","الأوقات ستُحفظ بـUTC وتظهر لكل شخص في منطقته الزمنية، لذا درس لا يعتمد أبدًا على حساب ذهني.","时间将以 UTC 存储并以每个人的时区显示，因此课程永不依赖心算。","Masa akan disimpan dalam UTC dan ditunjuk kepada setiap orang dalam zon masa mereka, jadi pelajaran tidak sekali-kali bergantung pada kiraan mental."],
["1 free trial per learner + tutor. Teacher misses a class: make-up class or credit. Cancel/reschedule up to 12 hours before.","تجربة مجانية واحدة لكل طالب + معلم. المعلم يفوّت فصلًا: فصل تعويضي أو رصيد. إلغاء/إعادة جدولة حتى 12 ساعة قبل.","每位学生+教师 1 次免费试听。教师缺课：补课或抵扣。提前 12 小时可取消/改期。","1 percubaan percuma setiap pelajar + tutor. Guru terlepas kelas: kelas gantian atau kredit. Batal/jadual semula sehingga 12 jam sebelum."],
["Free plan stays free. Cancel any time; access continues until the paid period ends. No plan charges while payments are off.","الخطة المجانية تبقى مجانية. ألغِ أي وقت؛ الوصول يستمر حتى انتهاء الفترة المدفوعة. لا خطة تحصّل أثناء إغلاق المدفوعات.","免费计划保持免费。随时取消；访问持续到付费期结束。付款关闭时没有任何计划收费。","Pelan percuma kekal percuma. Batal bila-bila masa; akses berterusan sehingga tempoh berbayar tamat. Tiada pelan mengenakan caj semasa pembayaran dimatikan."],
["Subject, level, lesson language, mode (online), country/city, budget and availability decide who is relevant to you first.","المادة والمستوى ولغة الدرس والطريقة (عبر الإنترنت) والبلد/المدينة والميزانية والتوفر يقررون من ذو صلة بك أولًا.","科目、级别、授课语言、方式（在线）、国家/城市、预算和可用时间决定谁先与您相关。","Subjek, tahap, bahasa pelajaran, mod (dalam talian), negara/bandar, bajet dan ketersediaan menentukan siapa relevan dengan anda dahulu."],
["Complete and submit your profile. It appears in search only after admin approval, and no students or income are promised.","أكمل ملفك وأرسله. يظهر في البحث فقط بعد موافقة المشرف، ولا طلاب أو دخل موعود.","完成并提交您的资料。它仅在管理员批准后出现在搜索中，不承诺学生或收入。","Lengkapkan dan hantar profil anda. Ia muncul dalam carian hanya selepas kelulusan admin, dan tiada pelajar atau pendapatan dijanjikan."],
["No reminder records yet. Reminders are created with series lessons (24 hours before); email/push sending opens with SMTP.","لا سجلات تذكير بعد. التذكيرات تُنشأ مع دروس السلسلة (24 ساعة قبل)؛ إرسال البريد/الدفع يفتح مع SMTP.","尚无提醒记录。提醒随系列课程创建（提前 24 小时）；电子邮件/推送发送随 SMTP 开放。","Tiada rekod peringatan lagi. Peringatan dicipta dengan pelajaran siri (24 jam sebelum); penghantaran e-mel/tolak dibuka dengan SMTP."],
["Sign in with your HAMNA account to see credit packages. Leresta free credits (100 on signup + 10 daily) need no payment.","سجّل بحساب HAMNA لرؤية حزم النقاط. نقاط Leresta المجانية (100 عند التسجيل + 10 يوميًا) لا تحتاج دفعًا.","使用您的 HAMNA 账户登录查看积分包。Leresta 免费积分（注册 100 + 每日 10）无需付款。","Log masuk dengan akaun HAMNA anda untuk melihat pakej kredit. Kredit percuma Leresta (100 semasa daftar + 10 harian) tidak memerlukan pembayaran."],
["These prices show on the Pricing page. Buying is opening soon, when payments open; changing a price here charges nobody.","هذه الأسعار تظهر على صفحة الأسعار. الشراء يفتح قريبًا، عند فتح المدفوعات؛ تغيير سعر هنا لا يحصّل من أحد.","这些价格显示在定价页面。购买即将开放，在付款开放时；在此更改价格不会向任何人收费。","Harga ini ditunjuk pada halaman Harga. Pembelian dibuka tidak lama lagi, apabila pembayaran dibuka; menukar harga di sini tidak mengenakan caj kepada sesiapa."],
["Buying points opens when payments are set up. Until then free credits keep everything usable and no card is ever asked.","شراء النقاط يفتح عند تهيئة المدفوعات. حتى ذلك النقاط المجانية تبقي كل شيء قابلًا للاستخدام ولا تُطلب بطاقة أبدًا.","购买积分在付款设置后开放。在此之前免费积分使一切可用，绝不要求卡片。","Membeli mata dibuka apabila pembayaran disediakan. Sehingga itu kredit percuma memastikan semuanya boleh digunakan dan tiada kad sekali-kali diminta."],
["Free plan stays free. Premium subscribe is opening soon, when payments open; grant Premium manually from Users & roles.","الخطة المجانية تبقى مجانية. اشتراك Premium يفتح قريبًا، عند فتح المدفوعات؛ امنح Premium يدويًا من المستخدمين والأدوار.","免费计划保持免费。Premium 订阅即将开放，在付款开放时；从用户与角色手动授予 Premium。","Pelan percuma kekal percuma. Langganan Premium dibuka tidak lama lagi, apabila pembayaran dibuka; beri Premium secara manual dari Pengguna & peranan."],
["Something wrong with this job? Report it from Support after logging in — never send money or documents outside Leresta.","شيء خاطئ في هذه الوظيفة؟ أبلغ من الدعم بعد تسجيل الدخول — لا ترسل أبدًا أموالًا أو مستندات خارج Leresta.","这个职位有问题？登录后从支持举报——切勿在 Leresta 外发送金钱或文件。","Ada yang salah dengan kerja ini? Laporkan dari Sokongan selepas log masuk — jangan sekali-kali hantar wang atau dokumen di luar Leresta."],
["Submitted profiles appear here. Identity and qualification results are recorded separately, never as one blanket claim.","الملفات المرسلة تظهر هنا. نتائج الهوية والمؤهل مسجلة منفصلًا، أبدًا كادعاء شامل واحد.","已提交资料出现在此。身份和资格结果分别记录，绝不作为单一笼统宣称。","Profil yang dihantar muncul di sini. Keputusan identiti dan kelayakan direkodkan berasingan, tidak sekali-kali sebagai satu dakwaan menyeluruh."],
["Benefits activate only after the server confirms the subscription (verified webhook) — never from the card form alone.","المزايا تُفعَّل فقط بعد أن يؤكد الخادم الاشتراك (webhook موثّق) — أبدًا من نموذج البطاقة وحده.","权益仅在服务器确认订阅（已验证 webhook）后激活——绝不仅凭卡片表格。","Manfaat diaktifkan hanya selepas pelayan mengesahkan langganan (webhook disahkan) — tidak sekali-kali dari borang kad sahaja."],
["Someone can enter it when they register. No referral reward is promised: reward rules and payments are not set up yet.","شخص يمكنه إدخاله عند التسجيل. لا مكافأة إحالة موعودة: قواعد المكافأة والمدفوعات غير مهيأة بعد.","有人可以在注册时输入它。不承诺推荐奖励：奖励规则和付款尚未设置。","Seseorang boleh memasukkannya apabila mendaftar. Tiada ganjaran rujukan dijanjikan: peraturan ganjaran dan pembayaran belum disediakan lagi."],
["Times are shown in your own time zone, double bookings are blocked, and the lesson link stays private to the booking.","الأوقات تظهر في منطقتك الزمنية، الحجوزات المزدوجة محظورة، ورابط الدرس يبقى خاصًا بالحجز.","时间以您的时区显示，重复预订被阻止，课程链接对预订保持私密。","Masa ditunjuk dalam zon masa anda, tempahan berganda disekat, dan pautan pelajaran kekal peribadi kepada tempahan."],
["Change a user's built-in role on Users & roles. Custom roles below add staff permissions on top of a normal account.","غيّر دور مستخدم المدمج على المستخدمين والأدوار. الأدوار المخصصة أدناه تضيف صلاحيات موظفين فوق حساب عادي.","在用户与角色更改用户的内置角色。以下自定义角色在普通账户之上添加员工权限。","Tukar peranan terbina pengguna pada Pengguna & peranan. Peranan tersuai di bawah menambah kebenaran kakitangan di atas akaun biasa."],
["Credit packages are not readable from the backend yet (opening soon). Free credits keep everything usable meanwhile.","حزم النقاط غير مقروءة من النظام بعد (تفتح قريبًا). النقاط المجانية تبقي كل شيء قابلًا للاستخدام في هذه الأثناء.","积分包尚不能从后端读取（即将开放）。与此同时免费积分使一切可用。","Pakej kredit belum boleh dibaca dari backend lagi (dibuka tidak lama lagi). Kredit percuma memastikan semuanya boleh digunakan sementara itu."],
["Guides and news about learning with tutors — Quran, school, IT, languages and skills. New articles are posted daily.","أدلة وأخبار عن التعلم مع معلمين — قرآن، مدرسة، تقنية معلومات، لغات ومهارات. مقالات جديدة تُنشر يوميًا.","关于与教师学习的指南和新闻——古兰经、学校、IT、语言和技能。每天发布新文章。","Panduan dan berita tentang belajar dengan tutor — Quran, sekolah, IT, bahasa dan kemahiran. Artikel baharu disiarkan setiap hari."],
["Sensitive admin actions are planned to be logged, with admin multi-factor authentication and least-privilege access.","إجراءات مشرف حساسة مخطط أن تُسجل، مع مصادقة مشرف متعددة العوامل ووصول بأقل صلاحية.","敏感管理员操作计划记录，并采用管理员多因素认证和最小权限访问。","Tindakan admin sensitif dirancang untuk direkodkan, dengan pengesahan berbilang faktor admin dan akses keistimewaan paling rendah."],
["You are not logged in and no real data exists behind this page. Numbers are shown as “—” instead of invented totals.","أنت غير مسجل ولا بيانات حقيقية خلف هذه الصفحة. الأرقام تظهر كـ«—» بدل مجاميع مخترعة.","您未登录，此页面背后没有真实数据。数字显示为“—”而不是编造总数。","Anda tidak log masuk dan tiada data sebenar di belakang halaman ini. Nombor ditunjuk sebagai “—” bukannya jumlah direka."],
["Booking request sent to the institute for this teacher. The institute still has to accept it; no payment was taken.","طلب حجز أُرسل للمعهد لهذا المعلم. المعهد ما زال عليه قبوله؛ لم يؤخذ دفع.","已向机构发送此教师的预订请求。机构仍须接受；未收取付款。","Permintaan tempahan dihantar ke institut untuk guru ini. Institut masih perlu menerimanya; tiada pembayaran diambil."],
["Bookings carry clear states — requested, scheduled, completed, cancelled, disputed, refunded — with an audit trail.","الحجوزات تحمل حالات واضحة — مطلوب، مجدول، مكتمل، ملغي، متنازع عليه، مسترد — مع مسار تدقيق.","预订有清晰状态——已请求、已安排、已完成、已取消、有争议、已退款——并有审计追踪。","Tempahan membawa keadaan jelas — diminta, dijadualkan, selesai, dibatalkan, dipertikaikan, dibayar balik — dengan jejak audit."],
["Identity checked and qualification checked will mean different, specific things — never one vague “verified” tick.","الهوية مفحوصة والمؤهل مفحوص سيعنيان أشياء مختلفة ومحددة — أبدًا علامة «موثّق» غامضة واحدة.","身份已审核和资格已审核将意味着不同、具体的事情——绝不是一个模糊的“已验证”勾选。","Identiti disemak dan kelayakan disemak akan bermaksud perkara berbeza dan khusus — tidak sekali-kali satu tanda “disahkan” yang kabur."],
["Open to all backgrounds. Religious education sits here as one equal category — not the identity of the platform.","مفتوح لكل الخلفيات. التعليم الديني يجلس هنا كفئة متساوية واحدة — لا هوية المنصة.","对所有背景开放。宗教教育在此作为一个平等类别——不是平台的身份。","Terbuka kepada semua latar belakang. Pendidikan agama duduk di sini sebagai satu kategori sama rata — bukan identiti platform."],
["Organisation profiles with courses, approved tutors and admissions — checked before publishing, not auto-listed.","ملفات منظمات بدورات ومعلمين معتمدين وقبول — مفحوصة قبل النشر، لا مدرجة تلقائيًا.","带有课程、已批准教师和招生的组织资料——发布前审核，不自动列出。","Profil organisasi dengan kursus, tutor diluluskan dan kemasukan — disemak sebelum diterbitkan, tidak disenaraikan automatik."],
["Subjects, languages, rate, time zone and hours are set by the tutor. Unapproved profiles never appear in search.","المواد واللغات والسعر والمنطقة الزمنية والساعات يحددها المعلم. ملفات غير معتمدة لا تظهر في البحث أبدًا.","科目、语言、费率、时区和时间由教师设定。未批准资料永不出现在搜索中。","Subjek, bahasa, kadar, zon masa dan jam ditetapkan oleh tutor. Profil tidak diluluskan tidak sekali-kali muncul dalam carian."],
["Commission, payout timing and the payment provider are not final. They will be published before anyone teaches.","العمولة ووقت الدفع ومزود الدفع ليست نهائية. ستُنشر قبل أن يدرّس أحد.","佣金、提现时间和付款提供商尚未最终确定。将在任何人授课前公布。","Komisen, masa pembayaran keluar dan penyedia pembayaran belum muktamad. Ia akan diterbitkan sebelum sesiapa mengajar."],
["If paid placement ever exists, it will be marked as sponsored. Ranking is planned around relevance and quality.","إذا وجد موضع مدفوع أبدًا، سيُوسم مدعومًا. الترتيب مخطط حول الصلة والجودة.","如果存在付费位置，将标注为赞助。排名计划围绕相关性和质量。","Jika penempatan berbayar pernah wujud, ia akan ditanda sebagai ditaja. Kedudukan dirancang sekitar kaitan dan kualiti."],
["Learning style, current school or board, topics that feel hard… Please do not write phone numbers or addresses.","أسلوب التعلم، المدرسة أو المجلس الحالي، مواضيع تبدو صعبة… من فضلك لا تكتب أرقام هواتف أو عناوين.","学习风格、当前学校或考试局、感觉困难的主题……请不要写电话号码或地址。","Gaya pembelajaran, sekolah atau lembaga semasa, topik yang terasa sukar… Tolong jangan tulis nombor telefon atau alamat."],
["Only admin-approved institutes are listed. A blue Verified badge means admin checked the institute's documents.","فقط معاهد معتمدة من المشرف مدرجة. شارة موثّق الزرقاء تعني المشرف فحص مستندات المعهد.","仅列出管理员批准的机构。蓝色已验证徽章意味着管理员审核了机构文件。","Hanya institut diluluskan admin disenaraikan. Lencana Disahkan biru bermaksud admin menyemak dokumen institut."],
["See the tutor's subjects, languages, rate and which checks were actually completed, before you decide anything.","انظر مواد المعلم ولغاته وسعره والفحوصات المكتملة فعليًا، قبل أن تقرر أي شيء.","在决定任何事之前，查看教师的科目、语言、费率和实际完成的审核。","Lihat subjek, bahasa, kadar tutor dan semakan yang benar-benar selesai, sebelum anda memutuskan apa-apa."],
["The tutor accepts or declines. No money is taken: payments are not set up yet, and no trial lesson is promised.","المعلم يقبل أو يرفض. لا تؤخذ أموال: المدفوعات غير مهيأة بعد، ولا درس تجريبي موعود.","教师接受或拒绝。不收取任何款项：付款尚未设置，不承诺试听课。","Tutor menerima atau menolak. Tiada wang diambil: pembayaran belum disediakan lagi, dan tiada pelajaran percubaan dijanjikan."],
["100 free credits on signup, 10 more free daily from the Credits page. Buying credits opens when payments open.","100 نقطة مجانية عند التسجيل، 10 أكثر مجانية يوميًا من صفحة النقاط. شراء النقاط يفتح عند فتح المدفوعات.","注册 100 免费积分，每天从积分页面再免费 10。购买积分在付款开放时开放。","100 kredit percuma semasa daftar, 10 lagi percuma setiap hari dari halaman Kredit. Membeli kredit dibuka apabila pembayaran dibuka."],
["It appears in the public directory only after admin approval. Editing a live listing sends it back for review.","يظهر في الدليل العام فقط بعد موافقة المشرف. تعديل إدراج مباشر يعيده للمراجعة.","它仅在管理员批准后出现在公开目录。编辑实时列表会将其送回审核。","Ia muncul dalam direktori awam hanya selepas kelulusan admin. Menyunting penyenaraian langsung menghantarnya kembali untuk semakan."],
["Nothing is invented to fill this page. When a learner posts a requirement and it is open, it will appear here.","لا شيء مخترع لملء هذه الصفحة. عندما ينشر طالب طلبًا ويكون مفتوحًا، سيظهر هنا.","没有编造内容填充此页面。当学生发布需求且开放时，它会出现在此。","Tiada apa direka untuk mengisi halaman ini. Apabila pelajar menyiarkan keperluan dan ia terbuka, ia akan muncul di sini."],
["Please sign in with your HAMNA account first, so the payment is recorded to your account. No money was taken.","سجّل بحساب HAMNA أولًا، حتى يُسجل الدفع لحسابك. لم تؤخذ أموال.","请先使用您的 HAMNA 账户登录，以便付款记录到您的账户。未收取任何款项。","Tolong log masuk dengan akaun HAMNA anda dahulu, supaya pembayaran direkodkan ke akaun anda. Tiada wang diambil."],
["Nothing is invented to fill this store. When a tutor or institute resource is approved, it will appear here.","لا شيء مخترع لملء هذا المتجر. عندما يُعتمد مورد معلم أو معهد، سيظهر هنا.","没有编造内容填充此商店。当教师或机构资源获批准时，它会出现在此。","Tiada apa direka untuk mengisi kedai ini. Apabila sumber tutor atau institut diluluskan, ia akan muncul di sini."],
["Online lessons first, in your language and time zone. Home tuition opens only when the admin switches it on.","دروس عبر الإنترنت أولًا، بلغتك ومنطقتك الزمنية. الدروس المنزلية تفتح فقط عندما يشغّلها المشرف.","先在线课程，以您的语言和时区。上门授课仅在管理员开启时开放。","Pelajaran dalam talian dahulu, dalam bahasa dan zon masa anda. Tuition di rumah dibuka hanya apabila admin menghidupkannya."],
["Identity documents and contact details are planned to be access-controlled, never shown on public profiles.","مستندات الهوية وتفاصيل التواصل مخطط أن تكون محكومة الوصول، أبدًا على ملفات عامة.","身份证件和联系方式计划受访问控制，绝不在公开资料上。","Dokumen identiti dan butiran hubungan dirancang dikawal akses, tidak sekali-kali pada profil awam."],
["Institute listing submitted. Admin will check it and your documents; it shows publicly only after approval.","إدراج معهد أُرسل. المشرف سيفحصه ومستنداتك؛ يظهر علنًا فقط بعد الموافقة.","机构列表已提交。管理员将审核它和您的文件；仅在批准后公开显示。","Penyenaraian institut dihantar. Admin akan menyemaknya dan dokumen anda; ia ditunjuk secara awam hanya selepas kelulusan."],
["Guardian-managed accounts for minors, restricted private contact sharing, reporting and blocking built in.","حسابات قاصرين يديرها ولي أمر، مشاركة تواصل خاص مقيدة، إبلاغ وحظر مدمجان.","监护人管理的未成年账户、受限私人联系方式分享、内置举报和拉黑。","Akaun bawah umur diuruskan penjaga, perkongsian hubungan peribadi dihadkan, pelaporan dan sekatan terbina dalam."],
["Payment submitted — pending server confirmation. Do not pay again; check Payment history in a few minutes.","دفع أُرسل — بانتظار تأكيد الخادم. لا تدفع مجددًا؛ تحقق من سجل الدفع بعد دقائق.","付款已提交——等待服务器确认。请勿再次付款；几分钟后查看付款历史。","Pembayaran dihantar — menunggu pengesahan pelayan. Jangan bayar lagi; semak sejarah Pembayaran dalam beberapa minit."],
["Tutor and institute profiles will wait here for a person to review identity and qualifications separately.","ملفات المعلمين والمعاهد ستنتظر هنا لشخص يراجع الهوية والمؤهلات منفصلًا.","教师和机构资料将在此等待某人分别审核身份和资格。","Profil tutor dan institut akan menunggu di sini untuk seseorang menyemak identiti dan kelayakan secara berasingan."],
["Browse without an account. Filter by subject, level, language, budget, availability and completed checks.","تصفح دون حساب. صفِّ حسب المادة والمستوى واللغة والميزانية والتوفر والفحوصات المكتملة.","无需账户浏览。按科目、级别、语言、预算、可用时间和已完成审核筛选。","Layari tanpa akaun. Tapis mengikut subjek, tahap, bahasa, bajet, ketersediaan dan semakan selesai."],
["No mandatory triple charging — commission, subscription and points will not all be forced on you at once.","لا تحصيل ثلاثي إلزامي — العمولة والاشتراك والنقاط لن تُفرض عليك كلها مرة واحدة.","没有强制三重收费——佣金、订阅和积分不会同时全部强加于您。","Tiada caj tiga kali wajib — komisen, langganan dan mata tidak akan semuanya dipaksa ke atas anda serentak."],
["Phone number and identity documents are never shown on this page. Contact stays inside Leresta messages.","رقم الهاتف ومستندات الهوية لا تظهر على هذه الصفحة أبدًا. التواصل يبقى داخل رسائل Leresta.","电话号码和身份证件永不在此页面显示。联系保留在 Leresta 消息内。","Nombor telefon dan dokumen identiti tidak sekali-kali ditunjuk pada halaman ini. Hubungan kekal dalam mesej Leresta."],
["CEO profile: overview, roles, platform settings and reports. Separate from Admin and Super Admin homes.","ملف الرئيس: نظرة، أدوار، إعدادات منصة وتقارير. منفصل عن صفحتي المشرف والمشرف العام.","CEO 资料：概览、角色、平台设置和报告。与管理员和超级管理员主页分开。","Profil CEO: gambaran, peranan, tetapan platform dan laporan. Berasingan daripada laman Admin dan Super Admin."],
["Documents are submitted privately and reviewed. The two checks are labelled separately on your profile.","المستندات تُقدَّم بشكل خاص وتُراجع. الفحصان موسومان منفصلين على ملفك.","文件私下提交并审核。两项审核在您的资料上分别标注。","Dokumen diserahkan secara peribadi dan disemak. Dua semakan dilabel berasingan pada profil anda."],
["Subjects, levels, languages, your own rate, time zone, availability and an intro video if you want one.","مواد، مستويات، لغات، سعرك نفسه، منطقة زمنية، توفر وفيديو تعريف إن أردت واحدًا.","科目、级别、语言、您自己的费率、时区、可用时间，以及您想要的介绍视频。","Subjek, tahap, bahasa, kadar anda sendiri, zon masa, ketersediaan dan video pengenalan jika anda mahukannya."],
["Super Admin profile: users, roles, permissions and system control. Separate from Admin and CEO homes.","ملف المشرف العام: مستخدمون، أدوار، صلاحيات وتحكم نظام. منفصل عن صفحتي المشرف والرئيس.","超级管理员资料：用户、角色、权限和系统控制。与管理员和 CEO 主页分开。","Profil Super Admin: pengguna, peranan, kebenaran dan kawalan sistem. Berasingan daripada laman Admin dan CEO."],
["Lead refund: credits are returned if a lead is invalid, spam, or unread after 7 days (admin checks).","استرداد عميل: النقاط تُعاد إذا كان عميل غير صالح أو spam أو غير مقروء بعد 7 أيام (المشرف يفحص).","线索退款：如果线索无效、垃圾或 7 天未读，积分退回（管理员审核）。","Bayaran balik petunjuk: kredit dipulangkan jika petunjuk tidak sah, spam, atau tidak dibaca selepas 7 hari (admin menyemak)."],
["Learners describe subject, level, budget and schedule. You send offers only where you genuinely fit.","الطلاب يصفون المادة والمستوى والميزانية والجدول. ترسل عروضًا فقط حيث تناسب حقًا.","学生描述科目、级别、预算和日程。您仅在真正适合时发送报价。","Pelajar menghuraikan subjek, tahap, bajet dan jadual. Anda menghantar tawaran hanya di mana anda benar-benar sesuai."],
["Booked lessons will appear here in your own time zone, with a private lesson link for each booking.","دروس محجوزة ستظهر هنا في منطقتك الزمنية، مع رابط درس خاص لكل حجز.","已预订课程将以您的时区显示在此，每个预订有私人课程链接。","Pelajaran ditempah akan muncul di sini dalam zon masa anda, dengan pautan pelajaran peribadi untuk setiap tempahan."],
["Reviews will only be possible after a completed lesson, so what you read comes from real bookings.","التقييمات ستكون ممكنة فقط بعد درس مكتمل، لذا ما تقرأه يأتي من حجوزات حقيقية.","评价仅在完成课程后才可能，因此您读到的来自真实预订。","Ulasan hanya akan boleh selepas pelajaran selesai, jadi apa yang anda baca datang dari tempahan sebenar."],
["Admin profile and day-to-day admin tasks only. CEO and Super Admin have their own separate homes.","ملف مشرف ومهام إدارية يومية فقط. الرئيس والمشرف العام لهما صفحتاهما المنفصلتان.","仅管理员资料和日常管理任务。CEO 和超级管理员有各自主页。","Profil admin dan tugas admin harian sahaja. CEO dan Super Admin mempunyai laman berasingan sendiri."],
["One commission per payment — never both together. Example: a USD 100 marketplace lesson keeps USD","عمولة واحدة لكل دفع — أبدًا الاثنتان معًا. مثال: درس سوق USD 100 يبقي USD","每次付款一笔佣金——绝不同时两笔。例如：100 美元市场课程保留 USD","Satu komisen setiap pembayaran — tidak sekali-kali kedua-duanya bersama. Contoh: pelajaran pasaran USD 100 mengekalkan USD"],
["A review will only be possible after a completed booking. No bought praise, no invented ratings.","تقييم سيكون ممكنًا فقط بعد حجز مكتمل. لا مدح مشترى، لا تقييمات مخترعة.","评价仅在完成预订后才可能。没有购买的赞美，没有编造评分。","Ulasan hanya akan boleh selepas tempahan selesai. Tiada pujian dibeli, tiada penilaian direka."],
["Messages stay inside the platform; private contact sharing is restricted, especially for minors.","الرسائل تبقى داخل المنصة؛ مشاركة التواصل الخاص مقيدة، خاصة للقاصرين.","消息保留在平台内；私人联系方式分享受限制，尤其是对未成年人。","Mesej kekal dalam platform; perkongsian hubungan peribadi dihadkan, terutamanya untuk bawah umur."],
["Moderation, safeguarding escalation and dispute handling are planned tools, not running systems.","الإشراف وتصعيد الحماية ومعالجة النزاعات أدوات مخططة، لا أنظمة عاملة.","审核、保障升级和争议处理是计划工具，不是运行系统。","Penyeliaan, peningkatan perlindungan dan pengendalian pertikaian ialah alat dirancang, bukan sistem berjalan."],
["Unapproved institutes never show publicly. Editing an approved listing sends it back for review.","معاهد غير معتمدة لا تظهر علنًا أبدًا. تعديل إدراج معتمد يعيده للمراجعة.","未批准机构永不公开显示。编辑已批准列表会将其送回审核。","Institut tidak diluluskan tidak sekali-kali ditunjuk secara awam. Menyunting penyenaraian diluluskan menghantarnya kembali untuk semakan."],
["Card details go directly to Stripe and never touch this site. Only the last 4 digits are saved.","تفاصيل البطاقة تذهب مباشرة إلى Stripe ولا تلمس هذا الموقع أبدًا. آخر 4 أرقام فقط تُحفظ.","卡片信息直接发送到 Stripe，永不接触本站。仅保存最后 4 位数字。","Butiran kad pergi terus ke Stripe dan tidak sekali-kali menyentuh tapak ini. Hanya 4 digit terakhir disimpan."],
["Card details go directly to Stripe. A payment counts as paid only after the server confirms it.","تفاصيل البطاقة تذهب مباشرة إلى Stripe. دفع يُعد مدفوعًا فقط بعد أن يؤكده الخادم.","卡片信息直接发送到 Stripe。付款仅在服务器确认后才算已付。","Butiran kad pergi terus ke Stripe. Pembayaran dikira dibayar hanya selepas pelayan mengesahkannya."],
["Face/liveness verification is opening soon — admin compares your photo and ID manually for now.","تحقق وجه/حيوية يفتح قريبًا — المشرف يقارن صورتك وهويتك يدويًا الآن.","人脸/活体验证即将开放——管理员目前手动比较您的照片和身份证。","Pengesahan muka/kehidupan dibuka tidak lama lagi — admin membandingkan foto dan ID anda secara manual buat masa ini."],
["Ratings come only from completed lessons on Leresta. New tutors show “No reviews yet” honestly.","التقييمات تأتي فقط من دروس مكتملة على Leresta. معلمون جدد يظهرون «لا تقييمات بعد» بصدق.","评分仅来自 Leresta 上已完成课程。新教师诚实显示“尚无评价”。","Penilaian datang hanya dari pelajaran selesai di Leresta. Tutor baharu menunjukkan “Tiada ulasan lagi” dengan jujur."],
["Identity and qualification checks are different things and will always be labelled separately.","فحصا الهوية والمؤهل شيئان مختلفان وسيوسمان منفصلين دائمًا.","身份和资格审核是不同的事情，将始终分别标注。","Semakan identiti dan kelayakan ialah perkara berbeza dan akan sentiasa dilabel berasingan."],
["Offers appear here when a tutor answers one of your requirements. No tutor is assigned to you.","العروض تظهر هنا عندما يرد معلم على أحد طلباتك. لا معلم يُعيَّن لك.","当教师回应您的某个需求时，报价出现在此。不会为您指派教师。","Tawaran muncul di sini apabila tutor membalas salah satu keperluan anda. Tiada tutor ditetapkan kepada anda."],
["from completed lessons at agreed rates. This is not money held by Leresta; payments open soon.","من دروس مكتملة بأسعار متفق عليها. هذه ليست أموالًا تحتفظ بها Leresta؛ المدفوعات تفتح قريبًا.","来自以商定费率完成的课程。这不是 Leresta 持有的资金；付款即将开放。","dari pelajaran selesai pada kadar dipersetujui. Ini bukan wang yang dipegang Leresta; pembayaran dibuka tidak lama lagi."]
  ];
  const EXTRA3 = { ar: {}, zh: {}, ms: {} };
  ROWS3.forEach(([en, ar, zh, ms]) => { EXTRA3.ar[en] = ar; EXTRA3.zh[en] = zh; EXTRA3.ms[en] = ms; });
  function translate3() {
    const lang = uiLang(); const dict = EXTRA3[lang];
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

  /* ---------- monitoring: client error logging (sanitized server-side) ---------- */
  let errCount = 0;
  function logError(kind, message) {
    if (errCount >= 5 || !db()) return; errCount += 1;
    try {
      db().rpc("tuvio_log_error", { p_kind: kind,
        p_message: String(message || "").slice(0, 500),
        p_route: location.pathname.slice(0, 200) }).then(() => {}, () => {});
    } catch { /* never break the page for logging */ }
  }
  window.addEventListener("error", (e) => logError("js_error", e.message));
  window.addEventListener("unhandledrejection", (e) =>
    logError("unhandled_rejection", e.reason?.message || String(e.reason || "")));

  /* ---------- offline state + retry ---------- */
  function offlineBanner() {
    let bar = document.querySelector("#p3-offline");
    if (navigator.onLine) { bar?.remove(); return; }
    if (bar) return;
    bar = document.createElement("div");
    bar.id = "p3-offline"; bar.setAttribute("role", "alert");
    bar.style.cssText = "position:sticky;top:0;z-index:999;background:#7a2e0e;color:#fff;padding:10px 16px;text-align:center";
    bar.innerHTML = `${esc(tt("You are offline. Check your connection — nothing you submit now will be saved.", "آپ آف لائن ہیں۔ اپنا کنکشن چیک کریں — اب جمع کرائی چیز محفوظ نہیں ہوگی۔"))}
      <button type="button" class="btn btn-sm" id="p3-retry">${esc(tt("Retry", "دوبارہ کوشش"))}</button>`;
    document.body.prepend(bar);
    bar.querySelector("#p3-retry").addEventListener("click", () => location.reload());
  }
  window.addEventListener("offline", offlineBanner);
  window.addEventListener("online", offlineBanner);

  /* ---------- pagination: show-more for long card grids ---------- */
  function paginate() {
    document.querySelectorAll(".grid").forEach((grid) => {
      if (grid.dataset.p3Paged) return;
      const cards = [...grid.children].filter((c) => c.classList?.contains("card"));
      if (cards.length <= 12) return;
      grid.dataset.p3Paged = "1";
      let shown = 12;
      const apply = () => cards.forEach((c, i) => { c.style.display = i < shown ? "" : "none"; });
      apply();
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "btn btn-outline";
      btn.textContent = tt("Show more", "مزید دکھائیں");
      btn.setAttribute("aria-label", tt("Show more results", "مزید نتائج دکھائیں"));
      btn.addEventListener("click", () => {
        shown += 12; apply();
        if (shown >= cards.length) btn.remove();
      });
      grid.after(btn);
    });
  }

  /* ---------- employer hiring pipeline ---------- */
  const STAGES = ["applied", "shortlisted", "interview", "hired", "declined"];
  const stageLabel = (s) => ({ applied: tt("Applied", "درخواست"), shortlisted: tt("Shortlisted", "منتخب"),
    interview: tt("Interview", "انٹرویو"), hired: tt("Hired", "ملازمت ملی"),
    declined: tt("Declined", "مسترد") }[s] || s);

  async function mountHiring(el) {
    const st = state();
    if (!st.user) { el.innerHTML = `<p class="note">${esc(tt("Log in first", "پہلے لاگ اِن کریں"))}</p>`; return; }
    if (st.profile?.role !== "institute") {
      el.innerHTML = `<p class="note">${esc(tt("This page is for academy/company accounts.", "یہ صفحہ اکیڈمی/کمپنی اکاؤنٹس کے لیے ہے۔"))}</p>`; return;
    }
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const [reqs, bundle, interviews, members, unlocks] = await Promise.all([
        api().myRequirements(st.user.id),
        api().offersForMyRequirements(st.user.id).catch(() => ({ offers: [] })),
        unwrap(await db().from("tuvio_interviews").select("*").order("scheduled_at")) || [],
        unwrap(await db().from("tuvio_org_members").select("*").order("created_at")) || [],
        unwrap(await db().from("tuvio_contact_unlocks").select("*").order("created_at", { ascending: false })) || []]);
      const offers = bundle.offers || [];
      const byReq = {}; offers.forEach((o) => { (byReq[o.requirement_id] = byReq[o.requirement_id] || []).push(o); });
      const byOffer = {}; interviews.forEach((i) => { (byOffer[i.offer_id] = byOffer[i.offer_id] || []).push(i); });
      el.innerHTML = `
      <p class="note">${esc(tt("Hiring pipeline: shortlist, interview, then mark hired or declined. Private notes are visible only to you and admin. Contact unlock is record-only while payments are OFF — no credits are deducted and no contact details are revealed; keep contact inside Leresta messages.",
        "ملازمت کا سلسلہ: منتخب کریں، انٹرویو کریں، پھر ملازمت یا مسترد نشان زد کریں۔ نجی نوٹ صرف آپ اور ایڈمن دیکھ سکتے ہیں۔ رابطہ کھولنا ادائیگی بند ہونے پر صرف ریکارڈ ہے — کوئی کریڈٹ نہیں کٹتا اور رابطہ تفصیلات نہیں کھلتیں؛ رابطہ Leresta پیغامات کے اندر رکھیں۔"))}</p>
      <p><a class="btn btn-outline btn-sm" href="/institute/jobs">${esc(tt("Post a job / my jobs", "کام شائع کریں / میرے کام"))}</a></p>
      ${reqs.length ? reqs.map((r) => `<div class="list-card">
        <h4>${esc(r.subject_text || "")} <span class="status-pill">${esc(r.status)}</span></h4>
        ${(byReq[r.id] || []).length ? byReq[r.id].map((o) => `<div class="list-card" style="margin:10px 0">
          <p><b>${esc(o.currency || "")} ${esc(o.rate ?? "")}</b> <span class="status-pill">${esc(stageLabel(o.hiring_stage || "applied"))}</span>
          ${o.hired_at ? `<span class="fn-meta">${esc(tt("Hired", "ملازمت ملی"))}: ${esc(when(o.hired_at))}</span>` : ""}</p>
          <p>${esc(o.message || "")}</p>
          <form data-stage="${esc(o.id)}"><div class="form-grid">
            <div class="field"><label>${esc(tt("Hiring stage", "ملازمت مرحلہ"))}
              <select name="stage">${STAGES.map((s) => `<option value="${s}" ${s === (o.hiring_stage || "applied") ? "selected" : ""}>${esc(stageLabel(s))}</option>`).join("")}</select></label></div>
            <div class="field"><label>${esc(tt("Private note (only you/admin)", "نجی نوٹ (صرف آپ/ایڈمن)"))}
              <input name="note" maxlength="2000"></label></div>
          </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${esc(tt("Save stage", "مرحلہ محفوظ کریں"))}</button>
          <button class="btn btn-ghost btn-sm" type="button" data-unlock="${esc(o.tutor_id)}" data-offer="${esc(o.id)}">${esc(tt("Request contact (record only)", "رابطہ درخواست (صرف ریکارڈ)"))}</button></div>
          <p class="fn-meta" role="status"></p></form>
          <form data-interview="${esc(o.id)}"><div class="form-grid">
            <div class="field"><label>${esc(tt("Interview date & time", "انٹرویو تاریخ و وقت"))} *
              <input name="when" type="datetime-local" required></label></div>
            <div class="field"><label>${esc(tt("Minutes", "منٹ"))}
              <input name="mins" type="number" min="10" max="240" value="30"></label></div>
            <div class="field"><label>${esc(tt("Meeting link (https, private)", "میٹنگ لنک (https، نجی)"))}
              <input name="link" type="url" placeholder="https://"></label></div>
            <div class="field"><label>${esc(tt("Message to candidate", "امیدوار کو پیغام"))}
              <input name="msg" maxlength="2000"></label></div>
          </div><div class="form-actions"><button class="btn btn-outline btn-sm" type="submit">${esc(tt("Schedule interview", "انٹرویو مقرر کریں"))}</button></div>
          <p class="fn-meta" role="status"></p></form>
          ${(byOffer[o.id] || []).map((i) => `<p class="fn-meta">📅 ${esc(when(i.scheduled_at))} · ${esc(i.duration_minutes)} ${esc(tt("minutes", "منٹ"))}
            · <span class="status-pill">${esc(i.status)}</span>
            ${["invited", "accepted"].includes(i.status) ? `<button class="btn btn-ghost btn-sm" type="button" data-int-done="${esc(i.id)}">${esc(tt("Mark completed", "مکمل نشان زد کریں"))}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-int-cancel="${esc(i.id)}">${esc(tt("Cancel interview", "انٹرویو منسوخ کریں"))}</button>` : ""}</p>`).join("")}
        </div>`).join("") : `<p class="fn-meta">${esc(tt("No applicants yet.", "ابھی کوئی درخواست گزار نہیں۔"))}</p>`}
      </div>`).join("") : `<p class="fn-meta">${esc(tt("No jobs posted yet.", "ابھی کوئی کام شائع نہیں ہوا۔"))}</p>`}
      <div class="form-card"><h3>${esc(tt("Recruiters / team", "بھرتی کنندگان / ٹیم"))}</h3>
      <p class="sub">${esc(tt("Invite a recruiter by email. The invite is recorded here; no email is sent until email sending is connected. They accept after registering with that same email. Invites expire after 14 days; invite again to extend.",
        "بھرتی کنندہ کو ای میل سے مدعو کریں۔ دعوت یہاں درج ہوتی ہے؛ ای میل بھیجنا جڑنے تک کوئی ای میل نہیں جاتی۔ وہ اسی ای میل سے رجسٹر کر کے قبول کرتے ہیں۔ دعوت 14 دن بعد ختم ہو جاتی ہے؛ بڑھانے کے لیے دوبارہ مدعو کریں۔"))}</p>
      <form id="p3-recruit"><div class="form-grid">
        <div class="field"><label>${esc(tt("Recruiter email", "بھرتی کنندہ ای میل"))} *<input name="email" type="email" required></label></div>
        <div class="field"><label>${esc(tt("Role", "کردار"))}<select name="role">
          ${["recruiter", "manager", "hr", "coordinator", "finance"].map((r) => `<option>${r}</option>`).join("")}</select></label></div>
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${esc(tt("Record invite", "دعوت درج کریں"))}</button></div>
      <p class="fn-meta" role="status"></p></form>
      ${members.length ? members.map((m) => `<p class="fn-meta">${esc(m.invited_email)} · ${esc(m.member_role)}
        · <span class="status-pill">${esc(m.status)}</span>${m.status === "invited" && m.expires_at ? ` · ${esc(tt("invite expires", "دعوت ختم"))} ${esc(when(m.expires_at))}` : ""}
        ${m.status !== "revoked" ? `<button class="btn btn-ghost btn-sm" type="button" data-revoke="${esc(m.id)}">${esc(tt("Revoke", "واپس لیں"))}</button>` : ""}</p>`).join("")
        : `<p class="fn-meta">${esc(tt("No recruiters yet.", "ابھی کوئی بھرتی کنندہ نہیں۔"))}</p>`}</div>
      <div class="list-card"><h3>${esc(tt("Contact requests (record only)", "رابطہ درخواستیں (صرف ریکارڈ)"))}</h3>
      ${unlocks.length ? unlocks.map((u) => `<p class="fn-meta">${esc(when(u.created_at))} · ${esc(u.credits_cost)} ${esc(tt("credits", "کریڈٹ"))}
        · <span class="status-pill">${esc(u.status)}</span> ${esc(u.note || "")}</p>`).join("")
        : `<p class="fn-meta">${esc(tt("None yet.", "ابھی کوئی نہیں۔"))}</p>`}</div>`;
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
      el.querySelector("#p3-recruit").addEventListener("submit", async (e) => {
        e.preventDefault(); const f = new FormData(e.target);
        try { await rpc("tuvio_invite_recruiter", { p_email: f.get("email"), p_role: f.get("role") }); render(false); }
        catch (err) { e.target.querySelector("[role=status]").innerHTML = errHtml(err); }
      });
      el.querySelectorAll("[data-revoke]").forEach((b) => b.addEventListener("click", async () => {
        await rpc("tuvio_revoke_recruiter", { p_member_id: b.dataset.revoke }); render(false);
      }));
    } catch (e) { el.innerHTML = errHtml(e); }
    translate3();
  }

  async function mountMyInterviews(el) {
    const st = state();
    if (!st.user) { el.innerHTML = `<p class="note">${esc(tt("Log in first", "پہلے لاگ اِن کریں"))}</p>`; return; }
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const rows = unwrap(await db().from("tuvio_interviews").select("*").order("scheduled_at")) || [];
      el.innerHTML = rows.length ? rows.map((i) => `<div class="list-card">
        <p><b>${esc(when(i.scheduled_at))}</b> · ${esc(i.duration_minutes)} ${esc(tt("minutes", "منٹ"))}
        ${i.timezone ? "· " + esc(i.timezone) : ""} <span class="status-pill">${esc(i.status)}</span></p>
        ${i.candidate_message ? `<p>${esc(i.candidate_message)}</p>` : ""}
        ${i.meeting_link && i.status === "accepted" ? `<p><a class="btn btn-primary btn-sm" href="${esc(i.meeting_link)}" target="_blank" rel="noopener">${esc(tt("Join interview", "انٹرویو میں شامل ہوں"))}</a></p>` : ""}
        ${i.status === "invited" ? `<div class="fn-actions">
          <button class="btn btn-primary btn-sm" type="button" data-acc="${esc(i.id)}">${esc(tt("Accept", "قبول کریں"))}</button>
          <button class="btn btn-ghost btn-sm" type="button" data-dec="${esc(i.id)}">${esc(tt("Decline", "مسترد کریں"))}</button></div>` : ""}
      </div>`).join("")
      : `<div class="empty"><h3>${esc(tt("No interviews yet", "ابھی کوئی انٹرویو نہیں"))}</h3>
         <p>${esc(tt("When an employer invites you to an interview, it will appear here.", "جب آجر آپ کو انٹرویو کی دعوت دے گا تو یہاں آئے گا۔"))}</p></div>`;
      const respond = async (id, status) => { await rpc("tuvio_respond_interview", { p_interview_id: id, p_status: status }); render(false); };
      el.querySelectorAll("[data-acc]").forEach((b) => b.addEventListener("click", () => respond(b.dataset.acc, "accepted")));
      el.querySelectorAll("[data-dec]").forEach((b) => b.addEventListener("click", () => respond(b.dataset.dec, "declined")));
    } catch (e) { el.innerHTML = errHtml(e); }
    translate3();
  }

  /* ---------- public pages: Courses / About / Contact ---------- */
  async function mountCourses(el) {
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const subjects = await api().subjects().catch(() => []);
      const byCat = {};
      subjects.forEach((s) => { const c = s.category || tt("Subjects", "مضامین"); (byCat[c] = byCat[c] || []).push(s); });
      el.innerHTML = `<p class="note">${esc(tt("Courses on Leresta are taught by approved independent tutors and institutes, plus HAMNA International Quran Academy as a separate academy inside Leresta. Pick a subject to find tutors, or post a requirement and compare offers. Home tuition is OFF — lessons are online.",
        "Leresta پر کورسز منظور شدہ آزاد اساتذہ اور ادارے پڑھاتے ہیں، اور HAMNA انٹرنیشنل قرآن اکیڈمی Leresta کے اندر الگ اکیڈمی ہے۔ مضمون چن کر استاد تلاش کریں، یا ضرورت شائع کر کے پیشکشوں کا موازنہ کریں۔ گھر ٹیوشن بند ہے — اسباق آن لائن ہیں۔"))}</p>
      <div class="list-card"><h3>HAMNA International Quran Academy</h3>
        <p>${esc(tt("Live 1-on-1 Noorani Qaida, Nazra, Tajweed, Hifz and Islamic Studies with HAMNA's own teachers and monthly plans — and one free trial class. HAMNA teacher profiles join the public marketplace only with each teacher's consent.",
          "HAMNA کے اپنے اساتذہ کے ساتھ Noorani Qaida، Nazra، Tajweed، Hifz اور اسلامی مطالعہ کے لائیو 1-آن-1 اسباق اور ماہانہ پلان — اور ایک مفت آزمائشی کلاس۔"))}</p>
        <p><a class="btn btn-primary btn-sm" href="/hamna">${esc(tt("Open HAMNA Academy", "HAMNA اکیڈمی کھولیں"))}</a></p></div>
      ${Object.entries(byCat).map(([cat, rows]) => `<h3 style="margin-top:24px">${esc(cat)}</h3>
        <div class="grid grid-3">${rows.slice(0, 60).map((s) => `<div class="card"><h4>${esc(s.name)}</h4>
          <p><a href="/tutors?subject=${encodeURIComponent(s.name)}">${esc(tt("Find tutors", "اساتذہ تلاش کریں"))}</a>
          · <a href="/post">${esc(tt("Post a requirement", "ضرورت شائع کریں"))}</a></p></div>`).join("")}</div>`).join("")}`;
    } catch (e) { el.innerHTML = errHtml(e); }
    translate3(); paginate();
  }
  function mountAbout(el) {
    el.innerHTML = `<div class="list-card">
      <p>${esc(tt("Leresta is being built to connect learners, independent tutors and institutes worldwide — searchable profiles, prices shown up front, and lessons in your language and time zone.",
        "Leresta دنیا بھر کے طلبہ، آزاد اساتذہ اور اداروں کو جوڑنے کے لیے بن رہی ہے — تلاش کے قابل پروفائل، قیمتیں پہلے ظاہر، اور آپ کی زبان و ٹائم زون میں اسباق۔"))}</p>
      <p>${esc(tt("Open to all backgrounds. Religious education sits here as one equal category — not the identity of the platform.",
        "تمام پس منظر کے لیے کھلا۔ مذہبی تعلیم یہاں ایک برابر زمرہ ہے — پلیٹ فارم کی شناخت نہیں۔"))}</p>
      <p>${esc(tt("HAMNA International Quran Academy sits inside Leresta as a separate academy with live 1-on-1 Quran classes and one free trial class. Payments are opening soon — no money is taken on this site today.",
        "HAMNA انٹرنیشنل قرآن اکیڈمی Leresta کے اندر الگ اکیڈمی ہے جس میں لائیو 1-آن-1 قرآن کلاسز اور ایک مفت آزمائشی کلاس ہے۔ ادائیگیاں جلد کھل رہی ہیں — آج اس سائٹ پر کوئی رقم نہیں لی جاتی۔"))}</p>
      <p>${esc(tt("No invented tutors, ratings or prices — a profile appears only after a real person registers and the profile is approved. Payments are not set up yet.",
        "کوئی فرضی استاد، درجہ بندی یا قیمت نہیں — پروفائل صرف اصل شخص کے رجسٹر اور منظور ہونے کے بعد آتا ہے۔"))}</p>
      <div class="fn-actions"><a class="btn btn-primary" href="/tutors">${esc(tt("Find a tutor", "استاد تلاش کریں"))}</a>
      <a class="btn btn-ghost" href="/become">${esc(tt("Teach on Leresta", "Leresta پر پڑھائیں"))}</a>
      <a class="btn btn-ghost" href="/contact">${esc(tt("Contact", "رابطہ"))}</a></div></div>`;
    translate3();
  }
  function mountContact(el) {
    const st = state();
    el.innerHTML = `<div class="list-card">
      <p>${esc(tt("Messages stay inside Leresta. Never share a phone number, address, password or a child's private details, and never pay outside the platform.",
        "پیغامات Leresta کے اندر رہتے ہیں۔ فون نمبر، پتہ، پاس ورڈ یا بچے کی نجی تفصیلات کبھی نہ بانٹیں، اور پلیٹ فارم سے باہر کبھی ادائیگی نہ کریں۔"))}</p>
      <p>${esc(tt("Describe the problem plainly. No support hours or response time are promised here, and no refund can be made while payments are not set up.",
        "مسئلہ سادہ الفاظ میں بیان کریں۔ یہاں سپورٹ اوقات یا جواب وقت کا وعدہ نہیں، اور ادائیگی نہ ہونے پر رقم واپسی نہیں ہو سکتی۔"))}</p>
      <div class="fn-actions">${st.user
        ? `<a class="btn btn-primary" href="/support">${esc(tt("Open a support ticket", "سپورٹ ٹکٹ کھولیں"))}</a>`
        : `<a class="btn btn-primary" href="/login">${esc(tt("Log in for support", "سپورٹ کے لیے لاگ اِن کریں"))}</a>
           <a class="btn btn-ghost" href="/register">${esc(tt("Create free account", "مفت اکاؤنٹ بنائیں"))}</a>`}
      <a class="btn btn-ghost" href="/help">${esc(tt("Help", "مدد"))}</a>
      <a class="btn btn-ghost" href="/hamna">HAMNA</a></div></div>`;
    translate3();
  }

  /* ---------- admin ops ---------- */
  async function mountOps(el) {
    const st = state();
    if (!["admin", "super_admin"].includes(st.profile?.role)) {
      el.innerHTML = `<p class="note">${esc(tt("This page is for another role", "یہ صفحہ دوسرے کردار کے لیے ہے"))}</p>`; return;
    }
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const [ops, errors, backups, expiry] = await Promise.all([
        rpc("tuvio_ops_status"),
        unwrap(await db().from("tuvio_error_logs").select("*").order("created_at", { ascending: false }).limit(50)) || [],
        unwrap(await db().from("tuvio_backup_runs").select("*").order("created_at", { ascending: false }).limit(20)) || [],
        rpc("tuvio_verification_expiry_queue").catch(() => [])]);
      const gates = ops.gates || {}; const flags = ops.feature_flags || {};
      el.innerHTML = `
      <div class="list-card"><h3>${esc(tt("System status", "سسٹم حالت"))}</h3>
      <dl class="kv">${["auth_users", "profiles", "requirements", "offers", "interviews", "org_members",
        "contact_unlocks", "resources", "payments", "children", "errors_24h", "tables",
        "verification_expiring_30d"].map((k) =>
        `<div><dt>${esc(k.replace(/_/g, " "))}</dt><dd>${esc(ops[k] ?? "—")}</dd></div>`).join("")}</dl>
      <p class="fn-meta">${esc(tt("Payments", "ادائیگیاں"))}: <b>${gates.payments_enabled ? "ON" : "OFF"}</b> ·
        ${esc(tt("Home tuition", "گھر ٹیوشن"))}: <b>${gates.home_tuition_enabled ? "ON" : "OFF"}</b> ·
        ${esc(tt("Verification fee", "تصدیق فیس"))}: <b>${gates.verification_fee_enabled ? "ON" : "OFF"}</b></p>
      <p class="fn-meta">${esc(tt("Latest backup run", "تازہ بیک اپ"))}: ${ops.latest_backup
        ? esc(`${ops.latest_backup.kind} · ${ops.latest_backup.status} · ${when(ops.latest_backup.created_at)}`)
        : esc(tt("none recorded yet", "ابھی کوئی درج نہیں"))}</p></div>
      <div class="list-card"><h3>${esc(tt("Feature flags", "فیچر جھنڈے"))}</h3>
      <p class="fn-meta">${esc(tt("Payments, home tuition and verification fee stay OFF until owner approval and testing — this page cannot switch them on.",
        "ادائیگیاں، گھر ٹیوشن اور تصدیق فیس مالک کی منظوری و جانچ تک بند رہیں گی — یہ صفحہ انہیں آن نہیں کر سکتا۔"))}</p>
      ${Object.entries(flags).map(([k, v]) => `<p class="fn-meta">${esc(k)}: <b>${v ? "ON" : "OFF"}</b>
        ${["resources", "employer_hiring", "error_logging", "messaging_archive", "courses_page"].includes(k)
          ? `<button class="btn btn-ghost btn-sm" type="button" data-flag="${esc(k)}" data-on="${v ? "0" : "1"}">${esc(v ? tt("Turn off", "بند کریں") : tt("Turn on", "آن کریں"))}</button>` : ""}</p>`).join("")}
      </div>
      <div class="list-card"><h3>${esc(tt("Verification expiring within 30 days", "30 دن میں ختم ہوتی تصدیق"))}</h3>
      ${expiry.length ? expiry.map((x) => `<p class="fn-meta">${esc(x.tutor_id)} · ${esc(x.approval_status)}
        · ${esc(tt("expires", "ختم"))} ${esc(when(x.verification_expires_at))} (${esc(x.days_left)} ${esc(tt("days", "دن"))})</p>`).join("")
        : `<p class="fn-meta">${esc(tt("None.", "کوئی نہیں۔"))}</p>`}</div>
      <div class="list-card"><h3>${esc(tt("Backup runs", "بیک اپ رنز"))}</h3>
      ${backups.length ? backups.map((b) => `<p class="fn-meta">${esc(when(b.created_at))} · ${esc(b.kind)}
        · <span class="status-pill">${esc(b.status)}</span> ${esc(b.note || "")}</p>`).join("")
        : `<p class="fn-meta">${esc(tt("None recorded yet.", "ابھی کوئی درج نہیں۔"))}</p>`}</div>
      <div class="list-card"><h3>${esc(tt("Recent client errors (sanitized)", "حالیہ کلائنٹ غلطیاں (صاف شدہ)"))}</h3>
      ${errors.length ? errors.map((x) => `<p class="fn-meta">${esc(when(x.created_at))} · ${esc(x.kind)}
        · ${esc(x.route || "")} · ${esc(x.message)}</p>`).join("")
        : `<p class="fn-meta">${esc(tt("No errors logged.", "کوئی غلطی درج نہیں۔"))}</p>`}</div>`;
      el.querySelectorAll("[data-flag]").forEach((b) => b.addEventListener("click", async () => {
        await rpc("tuvio_set_feature_flag", { p_flag: b.dataset.flag, p_enabled: b.dataset.on === "1" });
        render(false);
      }));
    } catch (e) { el.innerHTML = errHtml(e); }
    translate3();
  }

  /* ---------- messaging enhancements: search, archive, read receipts ---------- */
  async function enhanceMessages() {
    if ((typeof route === "function" ? route().page : "") !== "messages") return;
    const st = state(); if (!st.user || !db()) return;
    const items = [...document.querySelectorAll(".chat-item")];
    if (!items.length || document.querySelector("#p3-msg-search")) return;
    const first = items[0];
    const wrap = document.createElement("div");
    wrap.innerHTML = `<input id="p3-msg-search" type="search" aria-label="${esc(tt("Search conversations", "گفتگو تلاش کریں"))}"
      placeholder="${esc(tt("Search conversations", "گفتگو تلاش کریں"))}" style="width:100%;margin:8px 0">
      <label class="fn-meta"><input type="checkbox" id="p3-show-archived"> ${esc(tt("Show archived", "محفوظ شدہ دکھائیں"))}</label>`;
    first.parentElement.insertBefore(wrap, first);
    let archived = new Set();
    try {
      const rows = unwrap(await db().from("tuvio_conversation_state").select("*").eq("user_id", st.user.id)) || [];
      archived = new Set(rows.filter((r) => r.archived_at).map((r) => String(r.conversation_id)));
    } catch { /* archive state optional */ }
    const idOf = (a) => { try { return new URL(a.href).searchParams.get("conversation") || ""; } catch { return ""; } };
    const apply = () => {
      const q = (wrap.querySelector("#p3-msg-search").value || "").toLowerCase();
      const show = wrap.querySelector("#p3-show-archived").checked;
      items.forEach((a) => {
        const hide = (!show && archived.has(idOf(a))) ||
          (q && !a.textContent.toLowerCase().includes(q));
        a.style.display = hide ? "none" : "";
      });
    };
    wrap.querySelector("#p3-msg-search").addEventListener("input", apply);
    wrap.querySelector("#p3-show-archived").addEventListener("change", apply);
    items.forEach((a) => {
      const id = idOf(a); if (!id) return;
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "btn btn-ghost btn-sm";
      btn.textContent = archived.has(id) ? tt("Unarchive", "محفوظ سے نکالیں") : tt("Archive", "محفوظ کریں");
      btn.addEventListener("click", async (e) => {
        e.preventDefault();
        try { await rpc("tuvio_archive_conversation", { p_conversation_id: id, p_archive: !archived.has(id) }); render(false); }
        catch (err) { btn.insertAdjacentHTML("afterend", errHtml(err)); }
      });
      a.after(btn);
    });
    apply();
    const activeId = new URLSearchParams(location.search).get("conversation");
    if (activeId) {
      rpc("tuvio_mark_conversation_read", { p_conversation_id: activeId }).catch(() => {});
      try {
        const msgs = await api().messages(activeId);
        const mine = (msgs || []).filter((m) => m.sender_id === st.user.id);
        const seen = mine.length && mine[mine.length - 1].read_at;
        const box = document.querySelector(".list-card");
        if (box && mine.length) {
          const p = document.createElement("p"); p.className = "fn-meta";
          p.textContent = seen ? `${tt("Seen", "دیکھا گیا")} · ${when(mine[mine.length - 1].read_at)}`
                               : tt("Sent", "بھیجا گیا");
          box.appendChild(p);
        }
      } catch { /* receipts optional */ }
    }
  }

  /* ---------- routes ---------- */
  const P3 = {
    "institute/hiring": [tt("Hiring pipeline", "ملازمت سلسلہ"), mountHiring],
    "tutor/interviews": [tt("My interviews", "میرے انٹرویو"), mountMyInterviews],
    "courses": [tt("Courses", "کورسز"), mountCourses],
    "about": [tt("About Leresta", "Leresta کے بارے میں"), mountAbout],
    "contact": [tt("Contact", "رابطہ"), mountContact],
    "admin/ops": [tt("Operations & monitoring", "آپریشنز و نگرانی"), mountOps]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P3).forEach(([name, [title]]) => {
      PAGES[name] = () => pageHead(title, title, "") +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p3Wrapped) {
    window.TuvioFunctional.__p3Wrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P3[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P3[page][1](el); } catch (e) { el.innerHTML = errHtml(e); } }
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
      if (role === "institute") add("institute/hiring", tt("Hiring pipeline", "ملازمت سلسلہ"));
      if (role === "tutor") add("tutor/interviews", tt("My interviews", "میرے انٹرویو"));
      if (["admin", "super_admin"].includes(role)) add("admin/ops", tt("Operations & monitoring", "آپریشنز و نگرانی"));
    }
  }
  function tick() { offlineBanner(); navAdditions(); translate3(); paginate(); enhanceMessages(); }
  new MutationObserver(() => { clearTimeout(window.__p3T); window.__p3T = setTimeout(tick, 120); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 250); setTimeout(tick, 1100);
  if (typeof render === "function" && P3[typeof route === "function" ? route().page : ""]) render(false);
  window.LerestaPhase3 = { dictCounts: Object.fromEntries(
    Object.entries(EXTRA3).map(([k, v]) => [k, Object.keys(v).length])), translate3 };
})();
