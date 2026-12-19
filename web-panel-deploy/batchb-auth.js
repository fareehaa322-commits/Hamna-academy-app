"use strict";
/* Batch B audit fixes (2026-12-19) — auth flows only, payments untouched/OFF.
   Loaded last (defer) on index + /login + /register shells.
   1) Language switch preserves registration/login form draft
      (sessionStorage, 30 min, NEVER password/confirm/ID/tax/file fields).
   2) AR/ZH/MS registration/login/validation dictionary (exact-match,
      same mechanism as phase37b/43e; EN/UR are the base renders).
      Translations are NOT native-speaker reviewed.
   3) Password recovery: PASSWORD_RECOVERY / type=recovery hash opens a
      set-new-password screen (api.updatePassword), expired-link screen.
   4) Consent checkbox fallback + required check (bundle-core records
      consent version/time/language in Supabase auth user_metadata;
      no DB migration — see report for the DB-table option).
   5) RTL leaks in these flows (logical alignment, LTR credential fields).
   SMTP honesty: this file cannot prove email delivery; the login copy
   already says delivery is being connected (SMTP). */
(function () {
  var LANGS = ["en", "ur", "ar", "zh", "ms"];
  var lang = "en";
  try {
    lang = localStorage.getItem("leresta-ui-lang") ||
      localStorage.getItem("tuvio-lang") || "en";
  } catch (e) { /* private mode */ }
  if (LANGS.indexOf(lang) < 0) lang = "en";
  var CONSENT_VERSION = "2026-12-19.1";
  var DRAFT_KEY = "cmt-auth-draft-v1";
  var RECOVERY_KEY = "cmt-password-recovery-v1";

  /* ---------- own strings, all 5 languages ---------- */
  var S = {
    setNew: { en: "Set a new password", ur: "نیا پاس ورڈ رکھیں",
      ar: "تعيين كلمة مرور جديدة", zh: "设置新密码", ms: "Tetapkan kata laluan baharu" },
    setNewSub: { en: "You opened a password reset link. Choose a new password for your ChooseMyTutor account.",
      ur: "آپ نے پاس ورڈ ری سیٹ لنک کھولا ہے۔ اپنے ChooseMyTutor اکاؤنٹ کے لیے نیا پاس ورڈ منتخب کریں۔",
      ar: "لقد فتحت رابط إعادة تعيين كلمة المرور. اختر كلمة مرور جديدة لحسابك في ChooseMyTutor.",
      zh: "您打开了密码重置链接。请为您的 ChooseMyTutor 账户选择一个新密码。",
      ms: "Anda membuka pautan set semula kata laluan. Pilih kata laluan baharu untuk akaun ChooseMyTutor anda." },
    newPw: { en: "New password *", ur: "نیا پاس ورڈ *", ar: "كلمة المرور الجديدة *",
      zh: "新密码 *", ms: "Kata laluan baharu *" },
    againPw: { en: "Write new password again *", ur: "نیا پاس ورڈ دوبارہ لکھیں *",
      ar: "اكتب كلمة المرور الجديدة مرة أخرى *", zh: "再次输入新密码 *",
      ms: "Tulis kata laluan baharu sekali lagi *" },
    savePw: { en: "Save new password", ur: "نیا پاس ورڈ محفوظ کریں",
      ar: "حفظ كلمة المرور الجديدة", zh: "保存新密码", ms: "Simpan kata laluan baharu" },
    pwRule: { en: "At least 8 characters with a capital letter, a small letter, a number and a symbol.",
      ur: "کم از کم 8 حروف، بڑا حرف، چھوٹا حرف، نمبر اور علامت شامل ہو۔",
      ar: "8 أحرف على الأقل مع حرف كبير وحرف صغير ورقم ورمز.",
      zh: "至少 8 个字符，包含大写字母、小写字母、数字和符号。",
      ms: "Sekurang-kurangnya 8 aksara dengan huruf besar, huruf kecil, nombor dan simbol." },
    pwMismatch: { en: "Passwords do not match — write the same password again.",
      ur: "پاس ورڈ آپس میں نہیں ملتے — وہی پاس ورڈ دوبارہ لکھیں۔",
      ar: "كلمتا المرور غير متطابقتين — اكتب كلمة المرور نفسها مرة أخرى.",
      zh: "两次密码不一致——请再次输入相同的密码。",
      ms: "Kata laluan tidak sepadan — tulis kata laluan yang sama sekali lagi." },
    pwSaved: { en: "Password changed. Log in with your new password.",
      ur: "پاس ورڈ بدل گیا۔ نئے پاس ورڈ سے لاگ اِن کریں۔",
      ar: "تم تغيير كلمة المرور. سجّل الدخول بكلمة المرور الجديدة.",
      zh: "密码已更改。请使用新密码登录。",
      ms: "Kata laluan telah ditukar. Log masuk dengan kata laluan baharu anda." },
    linkExpired: { en: "This reset link has expired or was already used. Request a new reset link from the log in page.",
      ur: "یہ ری سیٹ لنک ختم ہو گیا ہے یا پہلے استعمال ہو چکا ہے۔ لاگ اِن صفحے سے نیا ری سیٹ لنک مانگیں۔",
      ar: "انتهت صلاحية رابط إعادة التعيين هذا أو استُخدم من قبل. اطلب رابطًا جديدًا من صفحة تسجيل الدخول.",
      zh: "此重置链接已过期或已被使用。请从登录页面请求新的重置链接。",
      ms: "Pautan set semula ini telah tamat tempoh atau telah digunakan. Minta pautan baharu dari halaman log masuk." },
    goLogin: { en: "Go to log in", ur: "لاگ اِن پر جائیں", ar: "الذهاب إلى تسجيل الدخول",
      zh: "前往登录", ms: "Pergi ke log masuk" },
    consent: { en: "I have read and agree to the current DRAFT Terms and Privacy Policy (not yet legally finalized — final only after review and approval). *",
      ur: "میں شرائط اور پرائیویسی پالیسی سے متفق ہوں۔ *",
      ar: "أوافق على الشروط وسياسة الخصوصية. *",
      zh: "我同意条款和隐私政策。*",
      ms: "Saya bersetuju dengan Terma dan Polisi Privasi. *" },
    consentErr: { en: "Please tick the box to agree to the Terms and Privacy Policy.",
      ur: "براہ کرم شرائط اور پرائیویسی پالیسی سے اتفاق کے لیے خانے پر نشان لگائیں۔",
      ar: "يرجى وضع علامة في المربع للموافقة على الشروط وسياسة الخصوصية.",
      zh: "请勾选方框以同意条款和隐私政策。",
      ms: "Sila tandakan kotak untuk bersetuju dengan Terma dan Polisi Privasi." },
    terms: { en: "Terms", ur: "شرائط", ar: "الشروط", zh: "条款", ms: "Terma" },
    privacy: { en: "Privacy Policy", ur: "پرائیویسی پالیسی", ar: "سياسة الخصوصية",
      zh: "隐私政策", ms: "Polisi Privasi" },
    saving: { en: "Saving…", ur: "محفوظ ہو رہا ہے…", ar: "جارٍ الحفظ…",
      zh: "保存中…", ms: "Menyimpan…" }
  };
  var tr = function (key) { return (S[key] && (S[key][lang] || S[key].en)) || key; };

  /* ---------- AR/ZH/MS dictionary: [EN, AR, ZH, MS] ---------- */
  var ROWS = [
    ["Register — create your account", "إنشاء حساب — سجّل حسابك", "注册——创建您的账户", "Daftar — cipta akaun anda"],
    ["Short form first. Teachers, academies and companies add their details in the next step. A child's learning is managed by a parent — never enter a child's private contact details.",
      "نموذج قصير أولًا. يضيف المعلمون والأكاديميات والشركات تفاصيلهم في الخطوة التالية. تعليم الطفل يديره ولي الأمر — لا تُدخل أبدًا بيانات الاتصال الخاصة بالطفل.",
      "先填简短表格。教师、学院和公司在下一步添加详情。孩子的学习由家长管理——切勿填写孩子的私人联系方式。",
      "Borang ringkas dahulu. Guru, akademi dan syarikat menambah butiran mereka pada langkah seterusnya. Pembelajaran anak diuruskan oleh ibu bapa — jangan sekali-kali masukkan butiran hubungan peribadi anak."],
    ["Who are you? Select one", "من أنت؟ اختر واحدًا", "您是谁？请选择一项", "Siapa anda? Pilih satu"],
    ["Who are you? *", "من أنت؟ *", "您是谁？*", "Siapa anda? *"],
    ["Who are you?", "من أنت؟", "您是谁？", "Siapa anda?"],
    ["Student", "طالب", "学生", "Pelajar"],
    ["Teacher", "معلم", "教师", "Guru"],
    ["Parent", "ولي أمر", "家长", "Ibu bapa"],
    ["Academy", "أكاديمية", "学院", "Akademi"],
    ["Company", "شركة", "公司", "Syarikat"],
    ["Selected", "تم الاختيار", "已选择", "Dipilih"],
    ["Find a tutor and book lessons.", "ابحث عن معلم واحجز الدروس.", "寻找教师并预订课程。", "Cari tutor dan tempah pelajaran."],
    ["Teach students and receive requests.", "علّم الطلاب واستقبل الطلبات.", "教授学生并接收请求。", "Ajar pelajar dan terima permintaan."],
    ["Manage your child's lessons.", "أدر دروس طفلك.", "管理您孩子的课程。", "Urus pelajaran anak anda."],
    ["List your academy and its teachers.", "أدرج أكاديميتك ومعلميها.", "列出您的学院及其教师。", "Senaraikan akademi anda dan gurunya."],
    ["Find tutors for your company or team.", "ابحث عن معلمين لشركتك أو فريقك.", "为您的公司或团队寻找教师。", "Cari tutor untuk syarikat atau pasukan anda."],
    ["Tap one — you can change it before creating the account.",
      "اختر واحدًا — يمكنك تغييره قبل إنشاء الحساب.", "点选一项——创建账户前可以更改。",
      "Ketik satu — anda boleh menukarnya sebelum mencipta akaun."],
    ["Change", "تغيير", "更改", "Tukar"],
    ["Student profile", "ملف الطالب", "学生资料", "Profil pelajar"],
    ["Teacher profile", "ملف المعلم", "教师资料", "Profil guru"],
    ["Parent profile", "ملف ولي الأمر", "家长资料", "Profil ibu bapa"],
    ["Academy / company profile", "ملف الأكاديمية / الشركة", "学院 / 公司资料", "Profil akademi / syarikat"],
    ["Your name *", "اسمك *", "您的姓名 *", "Nama anda *"],
    ["Country *", "الدولة *", "国家 *", "Negara *"],
    ["Select your country", "اختر دولتك", "选择您的国家", "Pilih negara anda"],
    ["Time zone (auto from country)", "المنطقة الزمنية (تلقائيًا من الدولة)", "时区（根据国家自动）", "Zon masa (automatik dari negara)"],
    ["time there now", "الوقت هناك الآن", "那里现在的时间", "masa di sana sekarang"],
    ["City *", "المدينة *", "城市 *", "Bandar *"],
    ["Start typing or write your city", "ابدأ الكتابة أو اكتب مدينتك", "开始输入或填写您的城市", "Mula menaip atau tulis bandar anda"],
    ["Contact number * (private)", "رقم الاتصال * (خاص)", "联系电话 *（私人）", "Nombor hubungan * (peribadi)"],
    ["Country code comes automatically with the country — just write the rest of your number. It is saved as the full international number and is never shown publicly; only you and admin can see it.",
      "يأتي رمز الدولة تلقائيًا مع الدولة — اكتب بقية رقمك فقط. يُحفظ كرقم دولي كامل ولا يظهر علنًا أبدًا؛ يمكنك أنت والمشرف فقط رؤيته.",
      "国家代码会随国家自动显示——只需填写号码的其余部分。它以完整国际号码保存，永不公开显示；只有您和管理员可以看到。",
      "Kod negara datang secara automatik dengan negara — tulis baki nombor anda sahaja. Ia disimpan sebagai nombor antarabangsa penuh dan tidak pernah dipaparkan secara umum; hanya anda dan admin boleh melihatnya."],
    ["Select category", "اختر الفئة", "选择类别", "Pilih kategori"],
    ["Select class / level", "اختر الصف / المستوى", "选择班级 / 级别", "Pilih kelas / tahap"],
    ["Select mode", "اختر الطريقة", "选择方式", "Pilih cara"],
    ["Online", "عبر الإنترنت", "在线", "Dalam talian"],
    ["Assignment help", "مساعدة في الواجبات", "作业辅导", "Bantuan tugasan"],
    ["Student age *", "عمر الطالب *", "学生年龄 *", "Umur pelajar *"],
    ["Child's age *", "عمر الطفل *", "孩子年龄 *", "Umur anak *"],
    ["Subject category *", "فئة المادة *", "科目类别 *", "Kategori subjek *"],
    ["Subjects wanted *", "المواد المطلوبة *", "想要的科目 *", "Subjek yang dikehendaki *"],
    ["Subjects you teach *", "المواد التي تدرّسها *", "您教授的科目 *", "Subjek yang anda ajar *"],
    ["Subjects offered *", "المواد المقدمة *", "提供的科目 *", "Subjek yang ditawarkan *"],
    ["Class / level *", "الصف / المستوى *", "班级 / 级别 *", "Kelas / tahap *"],
    ["Levels you teach *", "المستويات التي تدرّسها *", "您教授的级别 *", "Tahap yang anda ajar *"],
    ["Levels offered *", "المستويات المقدمة *", "提供的级别 *", "Tahap yang ditawarkan *"],
    ["Learning mode *", "طريقة التعلم *", "学习方式 *", "Cara pembelajaran *"],
    ["Teaching mode *", "طريقة التدريس *", "教学方式 *", "Cara pengajaran *"],
    ["Mode *", "الطريقة *", "方式 *", "Cara *"],
    ["Teaching experience (years) *", "خبرة التدريس (سنوات) *", "教学经验（年）*", "Pengalaman mengajar (tahun) *"],
    ["Mathematics", "الرياضيات", "数学", "Matematik"],
    ["English & literacy", "الإنجليزية ومحو الأمية", "英语与读写", "Bahasa Inggeris & literasi"],
    ["Science", "العلوم", "科学", "Sains"],
    ["Languages", "اللغات", "语言", "Bahasa"],
    ["Coding & computing", "البرمجة والحوسبة", "编程与计算机", "Pengekodan & pengkomputeran"],
    ["Exam preparation", "التحضير للامتحانات", "考试准备", "Persediaan peperiksaan"],
    ["Music & arts", "الموسيقى والفنون", "音乐与艺术", "Muzik & seni"],
    ["Religious education", "التعليم الديني", "宗教教育", "Pendidikan agama"],
    ["Primary", "ابتدائي", "小学", "Rendah"],
    ["Secondary", "ثانوي", "中学", "Menengah"],
    ["GCSE / O Level", "GCSE / المستوى العادي", "GCSE / O 水准", "GCSE / O Level"],
    ["A Level", "المستوى المتقدم", "A 水准", "A Level"],
    ["University", "جامعي", "大学", "Universiti"],
    ["Adult / general", "بالغ / عام", "成人 / 通用", "Dewasa / umum"],
    ["Email *", "البريد الإلكتروني *", "邮箱 *", "E-mel *"],
    ["Create password *", "إنشاء كلمة مرور *", "创建密码 *", "Cipta kata laluan *"],
    ["Write password again *", "اكتب كلمة المرور مرة أخرى *", "再次输入密码 *", "Tulis kata laluan sekali lagi *"],
    ["Referral code (optional)", "رمز الإحالة (اختياري)", "推荐码（可选）", "Kod rujukan (pilihan)"],
    ["Create account & continue", "إنشاء الحساب والمتابعة", "创建账户并继续", "Cipta akaun & teruskan"],
    ["Log in", "تسجيل الدخول", "登录", "Log masuk"],
    ["Register", "إنشاء حساب", "注册", "Daftar"],
    ["Already have an account?", "هل لديك حساب بالفعل؟", "已经有账户？", "Sudah mempunyai akaun?"],
    ["You are already logged in", "أنت مسجّل الدخول بالفعل", "您已经登录", "Anda sudah log masuk"],
    ["My dashboard", "لوحة التحكم الخاصة بي", "我的控制台", "Papan pemuka saya"],
    ["Check your email", "تحقق من بريدك الإلكتروني", "查看您的邮箱", "Semak e-mel anda"],
    ["If this email can be registered, a confirmation link is on its way. Confirm it, then log in — teachers, academies and companies complete their details right after first log in.",
      "إذا أمكن تسجيل هذا البريد الإلكتروني، فهناك رابط تأكيد في الطريق. أكّده ثم سجّل الدخول — يكمل المعلمون والأكاديميات والشركات تفاصيلهم مباشرة بعد أول تسجيل دخول.",
      "如果此邮箱可以注册，确认链接正在发送中。请确认后登录——教师、学院和公司在首次登录后立即完善详情。",
      "Jika e-mel ini boleh didaftarkan, pautan pengesahan sedang dihantar. Sahkan, kemudian log masuk — guru, akademi dan syarikat melengkapkan butiran mereka sejurus selepas log masuk pertama."],
    ["First select who you are — Student, Teacher, Parent, Academy or Company.",
      "اختر أولًا من أنت — طالب أو معلم أو ولي أمر أو أكاديمية أو شركة.",
      "请先选择您是谁——学生、教师、家长、学院或公司。",
      "Pilih dahulu siapa anda — Pelajar, Guru, Ibu bapa, Akademi atau Syarikat."],
    ["Please fix the highlighted fields — each error is written under its field.",
      "يرجى تصحيح الحقول المميزة — كل خطأ مكتوب أسفل حقله.",
      "请修正标出的字段——每个错误都写在其字段下方。",
      "Sila betulkan medan yang ditandakan — setiap ralat ditulis di bawah medannya."],
    ["Please fix the highlighted fields.", "يرجى تصحيح الحقول المميزة.", "请修正标出的字段。", "Sila betulkan medan yang ditandakan."],
    /* validation */
    ["Enter a correct email address, e.g. name@example.com.",
      "أدخل عنوان بريد إلكتروني صحيحًا، مثل name@example.com.",
      "请输入正确的邮箱地址，例如 name@example.com。",
      "Masukkan alamat e-mel yang betul, cth. name@example.com."],
    ["Write your name in letters only — no numbers or symbols.",
      "اكتب اسمك بالأحرف فقط — دون أرقام أو رموز.", "姓名只能使用字母——不要使用数字或符号。",
      "Tulis nama anda dengan huruf sahaja — tiada nombor atau simbol."],
    ["Write the city name in letters only.", "اكتب اسم المدينة بالأحرف فقط.",
      "城市名称只能使用字母。", "Tulis nama bandar dengan huruf sahaja."],
    ["Select your country.", "اختر دولتك.", "请选择您的国家。", "Pilih negara anda."],
    ["Phone number: digits only, no letters.", "رقم الهاتف: أرقام فقط، دون أحرف.",
      "电话号码：只能使用数字，不要使用字母。", "Nombor telefon: digit sahaja, tiada huruf."],
    ["Enter a correct phone number for the selected country.",
      "أدخل رقم هاتف صحيحًا للدولة المختارة.", "请输入所选国家的正确电话号码。",
      "Masukkan nombor telefon yang betul untuk negara yang dipilih."],
    ["Password must not contain your name or email name — choose a different strong password.",
      "يجب ألا تحتوي كلمة المرور على اسمك أو اسم بريدك الإلكتروني — اختر كلمة مرور قوية مختلفة.",
      "密码不得包含您的姓名或邮箱名称——请选择其他强密码。",
      "Kata laluan tidak boleh mengandungi nama anda atau nama e-mel anda — pilih kata laluan kukuh yang lain."],
    ["Password is not strong enough — complete the checklist below.",
      "كلمة المرور ليست قوية بما يكفي — أكمل القائمة أدناه.",
      "密码强度不够——请完成下方清单。",
      "Kata laluan tidak cukup kukuh — lengkapkan senarai semak di bawah."],
    ["Passwords do not match — write the same password again.",
      "كلمتا المرور غير متطابقتين — اكتب كلمة المرور نفسها مرة أخرى.",
      "两次密码不一致——请再次输入相同的密码。",
      "Kata laluan tidak sepadan — tulis kata laluan yang sama sekali lagi."],
    ["Referral code: letters, numbers, - or _ only.",
      "رمز الإحالة: أحرف وأرقام و- أو _ فقط.", "推荐码：只能使用字母、数字、- 或 _。",
      "Kod rujukan: huruf, nombor, - atau _ sahaja."],
    ["National ID: digits and dashes only, at least 5 digits.",
      "الهوية الوطنية: أرقام وشرطات فقط، 5 أرقام على الأقل.",
      "身份证：只能使用数字和连字符，至少 5 位数字。",
      "ID kebangsaan: digit dan sengkang sahaja, sekurang-kurangnya 5 digit."],
    ["NTN / tax number: digits and dashes only, at least 5 digits.",
      "رقم NTN / الضريبة: أرقام وشرطات فقط، 5 أرقام على الأقل.",
      "NTN / 税号：只能使用数字和连字符，至少 5 位数字。",
      "Nombor NTN / cukai: digit dan sengkang sahaja, sekurang-kurangnya 5 digit."],
    ["Write the company / institute name.", "اكتب اسم الشركة / المعهد.",
      "请填写公司 / 机构名称。", "Tulis nama syarikat / institut."],
    ["Write your qualifications (degree, university, year).",
      "اكتب مؤهلاتك (الدرجة، الجامعة، السنة).", "请填写您的资格（学位、大学、年份）。",
      "Tulis kelayakan anda (ijazah, universiti, tahun)."],
    ["Enter a correct website link starting with https://",
      "أدخل رابط موقع صحيحًا يبدأ بـ https://", "请输入以 https:// 开头的正确网站链接",
      "Masukkan pautan laman web yang betul bermula dengan https://"],
    ["Each profile link must be a correct link starting with https:// (one per line).",
      "يجب أن يكون كل رابط ملف شخصي رابطًا صحيحًا يبدأ بـ https:// (واحد في كل سطر).",
      "每个个人资料链接都必须是正确的链接，以 https:// 开头（每行一个）。",
      "Setiap pautan profil mesti pautan yang betul bermula dengan https:// (satu setiap baris)."],
    ["Write age in numbers only (4 to 100).", "اكتب العمر بالأرقام فقط (4 إلى 100).",
      "年龄只能使用数字（4 到 100）。", "Tulis umur dengan nombor sahaja (4 hingga 100)."],
    ["Experience: years in numbers only (0 to 60).", "الخبرة: السنوات بالأرقام فقط (0 إلى 60).",
      "经验：年数只能使用数字（0 到 60）。", "Pengalaman: tahun dengan nombor sahaja (0 hingga 60)."],
    ["Select a subject category.", "اختر فئة مادة.", "请选择科目类别。", "Pilih kategori subjek."],
    ["Write the subject(s) wanted.", "اكتب المادة أو المواد المطلوبة.",
      "请填写想要的科目。", "Tulis subjek yang dikehendaki."],
    ["Write the subject(s) you teach.", "اكتب المادة أو المواد التي تدرّسها.",
      "请填写您教授的科目。", "Tulis subjek yang anda ajar."],
    ["Select class / level.", "اختر الصف / المستوى.", "请选择班级 / 级别。", "Pilih kelas / tahap."],
    ["Select learning mode.", "اختر طريقة التعلم.", "请选择学习方式。", "Pilih cara pembelajaran."],
    ["At least 8 characters", "8 أحرف على الأقل", "至少 8 个字符", "Sekurang-kurangnya 8 aksara"],
    ["One capital letter (A-Z)", "حرف كبير واحد (A-Z)", "一个大写字母 (A-Z)", "Satu huruf besar (A-Z)"],
    ["One small letter (a-z)", "حرف صغير واحد (a-z)", "一个小写字母 (a-z)", "Satu huruf kecil (a-z)"],
    ["One number (0-9)", "رقم واحد (0-9)", "一个数字 (0-9)", "Satu nombor (0-9)"],
    ["One symbol (e.g. ! @ # $)", "رمز واحد (مثل ! @ # $)", "一个符号（例如 ! @ # $）", "Satu simbol (cth. ! @ # $)"],
    ["Does not contain your name or email name",
      "لا تحتوي على اسمك أو اسم بريدك الإلكتروني", "不包含您的姓名或邮箱名称",
      "Tidak mengandungi nama anda atau nama e-mel anda"],
    ["Weak", "ضعيفة", "弱", "Lemah"],
    ["Medium", "متوسطة", "中等", "Sederhana"],
    ["Strong", "قوية", "强", "Kukuh"],
    ["Password strength:", "قوة كلمة المرور:", "密码强度：", "Kekuatan kata laluan:"],
    ["Password strength: Weak", "قوة كلمة المرور: ضعيفة", "密码强度：弱", "Kekuatan kata laluan: Lemah"],
    ["Password strength: Medium", "قوة كلمة المرور: متوسطة", "密码强度：中等", "Kekuatan kata laluan: Sederhana"],
    ["Password strength: Strong", "قوة كلمة المرور: قوية", "密码强度：强", "Kekuatan kata laluan: Kukuh"],
    /* role details step */
    ["Teacher details", "تفاصيل المعلم", "教师详情", "Butiran guru"],
    ["Academy / company details", "تفاصيل الأكاديمية / الشركة", "学院 / 公司详情", "Butiran akademi / syarikat"],
    ["One short step to finish. Links only — no pictures needed here.",
      "خطوة قصيرة واحدة للإنهاء. روابط فقط — لا حاجة إلى صور هنا.",
      "一个简短步骤即可完成。只需链接——此处不需要图片。",
      "Satu langkah ringkas untuk selesai. Pautan sahaja — tiada gambar diperlukan di sini."],
    ["Private — only you and admin can see ID/tax numbers. They are never shown publicly.",
      "خاص — يمكنك أنت والمشرف فقط رؤية أرقام الهوية/الضريبة. لا تظهر علنًا أبدًا.",
      "私人——只有您和管理员可以看到身份证/税号。它们永不公开显示。",
      "Peribadi — hanya anda dan admin boleh melihat nombor ID/cukai. Ia tidak pernah dipaparkan secara umum."],
    ["National ID card number * (private)", "رقم بطاقة الهوية الوطنية * (خاص)",
      "身份证号码 *（私人）", "Nombor kad pengenalan kebangsaan * (peribadi)"],
    ["Qualifications *", "المؤهلات *", "资格 *", "Kelayakan *"],
    ["Degree, university, year", "الدرجة، الجامعة، السنة", "学位、大学、年份", "Ijazah, universiti, tahun"],
    ["Academic profile links (one per line)", "روابط الملفات الأكاديمية (واحد في كل سطر)",
      "学术资料链接（每行一个）", "Pautan profil akademik (satu setiap baris)"],
    ["Company / institute name *", "اسم الشركة / المعهد *", "公司 / 机构名称 *", "Nama syarikat / institut *"],
    ["NTN / tax number * (private)", "رقم NTN / الضريبة * (خاص)", "NTN / 税号 *（私人）",
      "Nombor NTN / cukai * (peribadi)"],
    ["Registration details", "تفاصيل التسجيل", "注册详情", "Butiran pendaftaran"],
    ["Registration authority, number, year", "جهة التسجيل، الرقم، السنة",
      "注册机构、编号、年份", "Pihak berkuasa pendaftaran, nombor, tahun"],
    ["Owner / responsible person name *", "اسم المالك / الشخص المسؤول *",
      "所有者 / 负责人姓名 *", "Nama pemilik / orang bertanggungjawab *"],
    ["Owner / responsible person national ID card number * (private)",
      "رقم بطاقة الهوية الوطنية للمالك / الشخص المسؤول * (خاص)",
      "所有者 / 负责人身份证号码 *（私人）",
      "Nombor kad pengenalan kebangsaan pemilik / orang bertanggungjawab * (peribadi)"],
    ["Website link", "رابط الموقع", "网站链接", "Pautan laman web"],
    ["Academic / social profile links (one per line)",
      "روابط الملفات الأكاديمية / الاجتماعية (واحد في كل سطر)",
      "学术 / 社交资料链接（每行一个）",
      "Pautan profil akademik / sosial (satu setiap baris)"],
    ["Do it later", "افعله لاحقًا", "稍后再做", "Buat kemudian"],
    ["Save and finish", "حفظ وإنهاء", "保存并完成", "Simpan dan selesai"],
    ["Details saved privately.", "تم حفظ التفاصيل بشكل خاص.", "详情已私下保存。", "Butiran disimpan secara peribadi."],
    ["Finish your profile", "أكمل ملفك الشخصي", "完善您的资料", "Lengkapkan profil anda"],
    ["You are logged in, but no ChooseMyTutor profile exists for this account yet.",
      "أنت مسجّل الدخول، لكن لا يوجد ملف ChooseMyTutor لهذا الحساب بعد.",
      "您已登录，但此账户尚无 ChooseMyTutor 资料。",
      "Anda sudah log masuk, tetapi belum ada profil ChooseMyTutor untuk akaun ini."],
    ["Save profile", "حفظ الملف الشخصي", "保存资料", "Simpan profil"],
    /* login / forgot / resend */
    ["Use the email and password of your ChooseMyTutor account.",
      "استخدم البريد الإلكتروني وكلمة المرور لحسابك في ChooseMyTutor.",
      "使用您 ChooseMyTutor 账户的邮箱和密码。",
      "Gunakan e-mel dan kata laluan akaun ChooseMyTutor anda."],
    ["Password *", "كلمة المرور *", "密码 *", "Kata laluan *"],
    ["Forgot password?", "نسيت كلمة المرور؟", "忘记密码？", "Lupa kata laluan?"],
    ["Email for password reset *", "البريد الإلكتروني لإعادة تعيين كلمة المرور *",
      "用于重置密码的邮箱 *", "E-mel untuk set semula kata laluan *"],
    ["Send reset link", "إرسال رابط إعادة التعيين", "发送重置链接", "Hantar pautan set semula"],
    ["If this email has an account, a reset link is sent. Email delivery for the public is being connected (SMTP) — if nothing arrives, contact support.",
      "إذا كان لهذا البريد الإلكتروني حساب، فسيُرسل رابط إعادة تعيين. يتم توصيل تسليم البريد الإلكتروني للجمهور (SMTP) — إذا لم يصل شيء، اتصل بالدعم.",
      "如果此邮箱有账户，将发送重置链接。面向公众的邮件投递正在连接中（SMTP）——如果没有收到，请联系支持。",
      "Jika e-mel ini mempunyai akaun, pautan set semula dihantar. Penghantaran e-mel untuk orang awam sedang disambungkan (SMTP) — jika tiada apa-apa tiba, hubungi sokongan."],
    ["Email for verification link *", "البريد الإلكتروني لرابط التحقق *",
      "用于验证链接的邮箱 *", "E-mel untuk pautan pengesahan *"],
    ["Resend verification email", "إعادة إرسال بريد التحقق", "重新发送验证邮件",
      "Hantar semula e-mel pengesahan"],
    ["Your account stays inactive until you confirm from the verification email. Check spam too.",
      "يبقى حسابك غير نشط حتى تؤكد من بريد التحقق. تحقق من البريد العشوائي أيضًا.",
      "在您通过验证邮件确认之前，账户保持未激活状态。也请检查垃圾邮件。",
      "Akaun anda kekal tidak aktif sehingga anda mengesahkan dari e-mel pengesahan. Semak spam juga."],
    ["If this email has an account, a password reset link is on its way.",
      "إذا كان لهذا البريد الإلكتروني حساب، فرابط إعادة تعيين كلمة المرور في الطريق.",
      "如果此邮箱有账户，密码重置链接正在发送中。",
      "Jika e-mel ini mempunyai akaun, pautan set semula kata laluan sedang dihantar."],
    ["If this email is waiting for confirmation, a new verification link is on its way.",
      "إذا كان هذا البريد الإلكتروني بانتظار التأكيد، فرابط تحقق جديد في الطريق.",
      "如果此邮箱正在等待确认，新的验证链接正在发送中。",
      "Jika e-mel ini menunggu pengesahan, pautan pengesahan baharu sedang dihantar."],
    ["Sign-in failed. Check your email and password, and confirm your email if asked.",
      "فشل تسجيل الدخول. تحقق من بريدك الإلكتروني وكلمة المرور، وأكّد بريدك الإلكتروني إذا طُلب ذلك.",
      "登录失败。请检查您的邮箱和密码，并在需要时确认您的邮箱。",
      "Log masuk gagal. Semak e-mel dan kata laluan anda, dan sahkan e-mel anda jika diminta."],
    ["Authenticator check", "فحص المصادقة", "验证器检查", "Semakan pengesah"],
    ["I have read and agree to the current DRAFT Terms and Privacy Policy (not yet legally finalized — they will be published as final only after review and approval). *",
      "لقد قرأت وأوافق على الشروط وسياسة الخصوصية الحالية بصيغة مسودة (ليست نهائية قانونيًا بعد — ستُنشر نهائية فقط بعد المراجعة والموافقة). *", "我已阅读并同意当前的条款和隐私政策草案（尚未具有法律最终效力——经审查批准后才会正式发布）。*",
      "Saya telah membaca dan bersetuju dengan Terma dan Polisi Privasi DRAF semasa (belum dimuktamadkan dari segi undang-undang — hanya akan diterbitkan sebagai muktamad selepas semakan dan kelulusan). *"],
    ["Please tick the box to agree to the Terms and Privacy Policy.",
      "يرجى وضع علامة في المربع للموافقة على الشروط وسياسة الخصوصية.",
      "请勾选方框以同意条款和隐私政策。",
      "Sila tandakan kotak untuk bersetuju dengan Terma dan Polisi Privasi."],
    ["Terms", "الشروط", "条款", "Terma"],
    ["Privacy Policy", "سياسة الخصوصية", "隐私政策", "Polisi Privasi"],
    ["HAMNA Academy", "أكاديمية حمنة", "HAMNA 学院", "Akademi HAMNA"]
  ];
  var DICT = {};
  var col = { ar: 1, zh: 2, ms: 3 }[lang];
  if (col) ROWS.forEach(function (r) { DICT[r[0]] = r[col]; });

  function translateText(text) {
    if (!col || !text) return text;
    var trimmed = text.trim();
    if (DICT[trimmed]) return text.replace(trimmed, DICT[trimmed]);
    /* password-checklist rows render as "✓ <label>" / "○ <label>" */
    var arrow = trimmed.match(/^(.+?)\s*→$/);
    if (arrow && DICT[arrow[1]]) return text.replace(trimmed, DICT[arrow[1]] + " →");
    var m = trimmed.match(/^([✓○])\s+(.+)$/);
    if (m && DICT[m[2]]) return text.replace(trimmed, m[1] + " " + DICT[m[2]]);
    /* dynamic timezone note contains "time there now" mid-sentence */
    if (trimmed.indexOf("time there now") > -1)
      return text.replace("time there now", DICT["time there now"]);
    return text;
  }
  function translateTree(root) {
    if (!root || typeof document === "undefined") return;
    if (lang === "ar") { /* Hamza mistranslation guard, any layer */
      var fix = function (n) {
        if (n.nodeType === 3 && n.nodeValue.indexOf("حمزة") > -1)
          n.nodeValue = n.nodeValue.split("حمزة").join("حمنة");
        else if (n.childNodes) Array.prototype.forEach.call(n.childNodes, fix);
      };
      fix(root);
    }
    if (!col) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var p = node.parentElement;
      if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)) return;
      if (p.closest && p.closest('.wordmark,.notranslate,[translate="no"]')) return;
      var out = translateText(node.nodeValue);
      if (out !== node.nodeValue) node.nodeValue = out;
    });
    if (root.querySelectorAll) {
      root.querySelectorAll("[placeholder],[aria-label],[title]").forEach(function (el) {
        ["placeholder", "aria-label", "title"].forEach(function (a) {
          var v = el.getAttribute(a);
          if (v && DICT[v.trim()]) el.setAttribute(a, DICT[v.trim()]);
        });
      });
    }
  }

  /* ---------- RTL leaks in auth flows ---------- */
  function injectRtlCss() {
    if (document.getElementById("cmt-batchb-css")) return;
    var st = document.createElement("style");
    st.id = "cmt-batchb-css";
    st.textContent =
      "[dir=rtl] #fn-register,[dir=rtl] #fn-login,[dir=rtl] #fn-forgot," +
      "[dir=rtl] #fn-resend,[dir=rtl] #fn-role-details,[dir=rtl] #cmt-recovery{text-align:start}" +
      "[dir=rtl] #fn-register input[type=email],[dir=rtl] #fn-register input[type=password]," +
      "[dir=rtl] #fn-register input[type=tel],[dir=rtl] #fn-register input[type=url]," +
      "[dir=rtl] #fn-register input[type=number],[dir=rtl] #fn-login input," +
      "[dir=rtl] #fn-forgot input,[dir=rtl] #fn-resend input," +
      "[dir=rtl] #cmt-recovery input{direction:ltr;text-align:right;unicode-bidi:plaintext}" +
      "[dir=rtl] .fn-field-error{text-align:start}" +
      "[dir=rtl] #fn-register .role-check{inset-inline-end:10px;inset-inline-start:auto}" +
      "[dir=rtl] #fn-register [data-pw-meter] ul{text-align:start}" +
      "#cmt-consent-row{display:flex;gap:10px;align-items:flex-start;margin:14px 0;text-align:start}" +
      "#cmt-consent-row input{margin-top:3px;flex:none}" +
      "#cmt-recovery{position:fixed;inset:0;z-index:9999;background:rgba(10,8,30,.72);" +
      "display:flex;align-items:center;justify-content:center;padding:16px}" +
      "#cmt-recovery .cmt-rec-card{background:var(--card,#fff);color:inherit;border-radius:18px;" +
      "max-width:480px;width:100%;padding:26px;box-shadow:0 24px 60px rgba(0,0,0,.35)}";
    document.head.appendChild(st);
  }

  /* ---------- draft preservation (no sensitive fields) ---------- */
  var FORM_IDS = ["fn-register", "fn-login", "fn-forgot", "fn-resend",
    "fn-role-details", "fn-profile"];
  var SENSITIVE = { password: 1, confirmPassword: 1, nationalIdNumber: 1,
    taxNumber: 1 };
  function collectDraft() {
    var forms = {};
    FORM_IDS.forEach(function (id) {
      var form = document.getElementById(id);
      if (!form) return;
      var data = {};
      form.querySelectorAll("input[name],textarea[name],select[name]")
        .forEach(function (el) {
          if (!el.name || SENSITIVE[el.name]) return;
          if (el.type === "password" || el.type === "file" ||
              el.type === "hidden") return;
          if (el.type === "radio") {
            if (el.checked) data[el.name] = el.value +
              (el.dataset.org ? "|" + el.dataset.org : "");
            return;
          }
          if (el.type === "checkbox") { data[el.name] = el.checked ? "1" : ""; return; }
          if (el.value) data[el.name] = el.value;
        });
      if (Object.keys(data).length) forms[id] = data;
    });
    return forms;
  }
  function saveDraft() {
    try {
      var forms = collectDraft();
      if (!Object.keys(forms).length) return;
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(
        { at: Date.now(), path: location.pathname, forms: forms }));
    } catch (e) { /* storage unavailable: switch still works, draft lost */ }
  }
  function readDraft() {
    try {
      var d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "null");
      if (!d || Date.now() - d.at > 30 * 60 * 1000) return null;
      return d;
    } catch (e) { return null; }
  }
  function clearDraft() {
    try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) {}
  }
  function restoreForm(form, data) {
    if (!form || !data || form.dataset.cmtDraftRestored) return;
    /* role first: selecting the card injects the role fields */
    if (data.role) {
      var parts = String(data.role).split("|");
      var card = Array.prototype.slice.call(
        form.querySelectorAll('input[name="role"]')).filter(function (r) {
          return r.value === parts[0] &&
            (!parts[1] || r.dataset.org === parts[1]);
        })[0];
      if (card && !card.checked) {
        card.checked = true;
        card.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
    Object.keys(data).forEach(function (name) {
      if (name === "role" || SENSITIVE[name]) return;
      form.querySelectorAll('[name="' + name + '"]').forEach(function (el) {
        if (el.type === "password" || el.type === "file") return;
        if (el.type === "checkbox") { el.checked = data[name] === "1"; return; }
        if (el.type === "radio") return;
        el.value = data[name];
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });
    form.dataset.cmtDraftRestored = "1";
  }
  function restoreDrafts() {
    var d = readDraft();
    if (!d) return;
    FORM_IDS.forEach(function (id) {
      var form = document.getElementById(id);
      if (form && d.forms[id]) restoreForm(form, d.forms[id]);
    });
  }

  /* ---------- consent checkbox (fallback if bundle template absent) --- */
  function ensureConsent() {
    var form = document.getElementById("fn-register");
    if (!form || form.querySelector('[name="consentTerms"]')) return;
    var actions = form.querySelector("#reg-fields .form-actions") ||
      form.querySelector(".form-actions");
    if (!actions) return;
    var row = document.createElement("div");
    row.id = "cmt-consent-row";
    row.innerHTML = '<input type="checkbox" name="consentTerms" value="' +
      CONSENT_VERSION + '" id="cmt-consent">' +
      '<label for="cmt-consent">' + tr("consent") +
      ' <span class="fn-meta">(<a href="/policies" target="_blank" rel="noopener">' +
      tr("terms") + '</a> · <a href="/policies" target="_blank" rel="noopener">' +
      tr("privacy") + "</a>)</span></label>";
    actions.parentNode.insertBefore(row, actions);
  }

  /* ---------- password recovery ---------- */
  function hashParams() {
    var out = {};
    [location.hash.replace(/^#\/?/, ""), location.search.replace(/^\?/, "")]
      .forEach(function (part) {
        part.split("&").forEach(function (kv) {
          var i = kv.indexOf("=");
          if (i > 0) out[decodeURIComponent(kv.slice(0, i))] =
            decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " "));
        });
      });
    return out;
  }
  function isRecoveryHash(params) {
    return !!params && params.type === "recovery";
  }
  function isRecoveryError(params) {
    return !!params && (params.error_code === "otp_expired" ||
      (params.error === "access_denied" && /expired|invalid/i.test(
        params.error_description || "")));
  }
  function validateNewPassword(pw, again) {
    if (!pw || pw.length < 8 || !/[A-Z]/.test(pw) || !/[a-z]/.test(pw) ||
        !/\d/.test(pw) || !/[^A-Za-z\d]/.test(pw)) return tr("pwRule");
    if (pw !== again) return tr("pwMismatch");
    return "";
  }
  var recoveryShown = false;
  function showRecovery(expired) {
    if (recoveryShown || typeof document === "undefined") return;
    recoveryShown = true;
    injectRtlCss();
    var wrap = document.createElement("div");
    wrap.id = "cmt-recovery";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    if (expired) {
      wrap.innerHTML = '<div class="cmt-rec-card"><h2>' + tr("setNew") +
        '</h2><p class="fn-meta" role="alert">' + tr("linkExpired") +
        '</p><p><a class="btn btn-primary" href="/login">' + tr("goLogin") +
        "</a></p></div>";
      document.body.appendChild(wrap);
      return;
    }
    wrap.innerHTML = '<div class="cmt-rec-card"><h2>' + tr("setNew") +
      '</h2><p class="sub">' + tr("setNewSub") + "</p>" +
      '<form id="cmt-recovery-form" novalidate><div class="form-grid">' +
      '<div class="field full"><label>' + tr("newPw") + "</label>" +
      '<input name="password" type="password" required minlength="8" ' +
      'autocomplete="new-password" dir="ltr"></div>' +
      '<div class="field full"><label>' + tr("againPw") + "</label>" +
      '<input name="confirmPassword" type="password" required ' +
      'autocomplete="new-password" dir="ltr"></div></div>' +
      '<p class="fn-meta">' + tr("pwRule") + "</p>" +
      '<p class="fn-field-error" id="cmt-recovery-error" role="alert" hidden></p>' +
      '<div class="form-actions"><span></span>' +
      '<button class="btn btn-primary btn-lg" type="submit">' + tr("savePw") +
      "</button></div></form></div>";
    document.body.appendChild(wrap);
    var form = wrap.querySelector("#cmt-recovery-form");
    var err = wrap.querySelector("#cmt-recovery-error");
    form.querySelector('[name="password"]').focus();
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var pw = form.querySelector('[name="password"]').value;
      var again = form.querySelector('[name="confirmPassword"]').value;
      var problem = validateNewPassword(pw, again);
      if (problem) { err.textContent = problem; err.hidden = false; return; }
      var btn = form.querySelector('[type="submit"]');
      btn.disabled = true; btn.textContent = tr("saving");
      var api = window.TuvioFunctional && window.TuvioFunctional.api;
      var done = function () {
        try { sessionStorage.removeItem(RECOVERY_KEY); } catch (e) {}
        var finish = function () {
          location.replace("/login?password_changed=1");
        };
        if (api && api.logout) api.logout().then(finish, finish);
        else finish();
      };
      if (!api || !api.updatePassword) {
        err.textContent = tr("linkExpired"); err.hidden = false;
        btn.disabled = false; btn.textContent = tr("savePw");
        return;
      }
      api.updatePassword(pw).then(done, function (e) {
        err.textContent = (e && e.message) || tr("linkExpired");
        err.hidden = false;
        btn.disabled = false; btn.textContent = tr("savePw");
      });
    });
  }
  function checkRecovery() {
    var params = hashParams();
    if (isRecoveryHash(params)) {
      try { sessionStorage.setItem(RECOVERY_KEY, String(Date.now())); } catch (e) {}
      showRecovery(false);
      return true;
    }
    if (isRecoveryError(params)) { showRecovery(true); return true; }
    /* Supabase may already have consumed the hash before this script ran */
    try {
      var at = Number(sessionStorage.getItem(RECOVERY_KEY) || 0);
      if (at && Date.now() - at < 15 * 60 * 1000 &&
          /\/(login|register)/.test(location.pathname)) {
        showRecovery(false);
        return true;
      }
    } catch (e) {}
    return false;
  }

  /* ---------- wiring ---------- */
  function tick() {
    injectRtlCss();
    ensureConsent();
    if (/[?&]password_changed=1/.test(location.search) &&
        document.getElementById("fn-login") &&
        !document.getElementById("cmt-pw-changed")) {
      var note = document.createElement("p");
      note.id = "cmt-pw-changed";
      note.className = "fn-meta";
      note.setAttribute("role", "status");
      note.textContent = tr("pwSaved");
      var lf = document.getElementById("fn-login");
      lf.parentNode.insertBefore(note, lf);
    }
    restoreDrafts();
    translateTree(document.body);
  }
  /* LER- alias: legacy public-ID links keep working after CMT- migration */
  try { if (/\/LER-[TI]-\d+/i.test(location.pathname))
    history.replaceState(null, "", location.pathname.replace(/LER-([TI]-)/i, "CMT-$1") + location.search + location.hash); } catch (e) {}
  if (typeof document !== "undefined") {
    /* Save BEFORE the existing switch handlers reload the page:
       capture phase on document runs ahead of target handlers. */
    document.addEventListener("change", function (e) {
      if (e.target && e.target.matches &&
          e.target.matches("[data-ui-lang]")) saveDraft();
    }, true);
    document.addEventListener("click", function (e) {
      var b = e.target && e.target.closest &&
        e.target.closest("[data-lang],[data-ui-lang]");
      if (b) saveDraft();
    }, true);
    /* Continuous draft while typing (auth forms only). */
    var saveTimer = null;
    document.addEventListener("input", function (e) {
      var form = e.target && e.target.form;
      if (!form || FORM_IDS.indexOf(form.id) < 0) return;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveDraft, 250);
    }, true);
    document.addEventListener("change", function (e) {
      var form = e.target && e.target.form;
      if (form && FORM_IDS.indexOf(form.id) > -1) saveDraft();
    }, true);
    /* Consent gate (capture: runs before the bundle's onSubmit). */
    document.addEventListener("submit", function (e) {
      var form = e.target;
      if (!form || form.id !== "fn-register") return;
      var box = form.querySelector('[name="consentTerms"]');
      if (box && !box.checked) {
        e.preventDefault();
        e.stopPropagation();
        var row = box.closest("#cmt-consent-row") || box.parentElement;
        var err = row.querySelector(".fn-field-error");
        if (!err) {
          err = document.createElement("p");
          err.className = "fn-field-error";
          err.setAttribute("role", "alert");
          err.style.cssText = "color:#e5484d;font-size:.86rem;margin:6px 0 0;font-weight:600";
          row.appendChild(err);
        }
        err.textContent = tr("consentErr");
        box.focus();
        box.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    }, true);
    /* Clear the draft once registration/login visibly succeeds. */
    var clearTimer = setInterval(function () {
      var text = document.body ? document.body.textContent : "";
      if (/Check your email|اپنی ای میل دیکھیں|تحقق من بريدك|查看您的邮箱|Semak e-mel anda/.test(text) &&
          !document.getElementById("fn-register")) {
        clearDraft();
        clearInterval(clearTimer);
      }
    }, 1500);
    setTimeout(function () { clearInterval(clearTimer); }, 120000);

    checkRecovery();
    /* PASSWORD_RECOVERY event (hash may be consumed by supabase-js). */
    var tries = 0;
    var hookTimer = setInterval(function () {
      tries++;
      var api = window.TuvioFunctional && window.TuvioFunctional.api;
      if (api && api.onAuthStateChange) {
        clearInterval(hookTimer);
        api.onAuthStateChange(function (event) {
          if (event === "PASSWORD_RECOVERY") {
            try { sessionStorage.setItem(RECOVERY_KEY, String(Date.now())); } catch (e) {}
            showRecovery(false);
          }
        });
      } else if (tries > 40) clearInterval(hookTimer);
    }, 250);

    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", tick);
    else tick();
    var debounce = null;
    new MutationObserver(function () {
      clearTimeout(debounce);
      debounce = setTimeout(tick, 60);
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  if (typeof window !== "undefined") {
    window.CMTBatchB = {
      lang: lang, consentVersion: CONSENT_VERSION, rows: ROWS.length,
      translateText: translateText, collectDraft: collectDraft,
      saveDraft: saveDraft, readDraft: readDraft, clearDraft: clearDraft,
      isRecoveryHash: isRecoveryHash, isRecoveryError: isRecoveryError,
      validateNewPassword: validateNewPassword, showRecovery: showRecovery
    };
  }
})();
