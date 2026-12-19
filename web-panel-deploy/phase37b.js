"use strict";
/* Phase 37B (2026-12-18): remaining-translations repair. Load AFTER
   phase36c (which loads after phase36b). Same mechanism as 34b/35b/36b:
   exact-match rows + anchored whole-node patterns over text nodes,
   placeholder/aria-label/title attributes, document.title and meta
   description/og/twitter, MutationObserver + hash/popstate ticks,
   language from localStorage leresta-ui-lang|tuvio-lang. Covers:
   (1) every new t()/tt() literal from phase36a/36c (UR was already
       served by tt(); AR/ZH/MS rows added here);
   (2) seo/*.html + index.html static shell copy (title/meta/body),
       translated dynamically when this file is loaded on those shells
       too — robots/noindex/canonical are NEVER touched and no
       hreflang is added (one URL, localStorage switch);
   (3) phase1 plan-card static copy that was never in t();
   (4) notification title/body text: DB-generated (tuvio_notify) but
       rendered as plain text nodes, so translated frontend-side only;
       no DB change, stored English rows are untouched;
   (5) remaining interpolated skeletons from phase36b coverage as
       anchored patterns for their rendered whole-node forms, plus
       enum <option> labels (value attributes unchanged).
   Payments-OFF / record-only / payments_disabled qualifiers are
   preserved in every translation. Captured values stay verbatim text
   (never innerHTML), bidi-isolated (FSI/PDI) in UR/AR, length-capped.
   Unknown text falls back to English. HAMNA untouched/unlinked,
   Quran is only a subject category. Translations are NOT
   native-speaker reviewed. */
(function () {
  const LANGS = ["en", "ur", "ar", "zh", "ms"];
  const uiLang = () => {
    let l = "en";
    try { l = localStorage.getItem("leresta-ui-lang") || localStorage.getItem("tuvio-lang") || "en"; } catch (e) { /* private mode */ }
    return LANGS.includes(l) ? l : "en";
  };
  const RTL = { ur: true, ar: true };
  const iso = (v, lang) => {
    const s = String(v).replace(/[⁦-⁩]/g, "");
    return RTL[lang] ? "⁨" + s + "⁩" : s;
  };

  /* ---- exact rows [EN, UR, AR, ZH, MS] ---- */
  const ROWS37 = [
  /* (1) phase36a/36c new literals (39) */
  ["This course has a new clean URL — you were redirected from","اس کورس کا نیا صاف لنک ہے — آپ یہاں سے منتقل ہوئے","لهذه الدورة رابط نظيف جديد — تم تحويلك من","本课程有新的简洁链接——您从此处被重定向","Kursus ini mempunyai URL bersih baharu — anda dialihkan dari"],
  ["The old link keeps working and points here.","پرانا لنک چلتا رہے گا اور یہیں لائے گا۔","سيظل الرابط القديم يعمل ويشير إلى هنا.","旧链接仍可使用，并指向此处。","Pautan lama kekal berfungsi dan menghala ke sini."],
  ["Please tick the guardian consent box to request for your child.","بچے کے لیے درخواست پر سرپرست اجازت والا خانہ منتخب کریں۔","يرجى تحديد مربع موافقة ولي الأمر للطلب لطفلك.","请勾选监护人同意框，以便为您的孩子提出申请。","Sila tandakan kotak persetujuan penjaga untuk membuat permintaan bagi anak anda."],
  ["Staff preview — learners can express interest here once an admin approves this course. Nothing is charged while payments are OFF.","عملے کا منظر — ایڈمن منظوری کے بعد سیکھنے والے یہاں دلچسپی ظاہر کر سکیں گے۔ ادائیگی بند ہونے تک کوئی چارج نہیں۔","معاينة الموظفين — يمكن للمتعلمين إبداء الاهتمام هنا بعد موافقة المشرف على هذه الدورة. لا يُفرض أي رسم ما دامت المدفوعات متوقفة.","工作人员预览——管理员批准本课程后，学员可在此表达兴趣。付款关闭期间不收取任何费用。","Pratonton kakitangan — pelajar boleh menyatakan minat di sini selepas admin meluluskan kursus ini. Tiada caj dikenakan selagi pembayaran DITUTUP."],
  ["to express interest or request enrollment on this page. Record-only — no money is taken while payments are OFF.","تاکہ اسی صفحے پر دلچسپی یا داخلہ درخواست بھیج سکیں۔ صرف ریکارڈ — ادائیگی بند ہونے تک رقم نہیں لی جاتی۔","لإبداء الاهتمام أو طلب التسجيل في هذه الصفحة. سجل فقط — لا يُؤخذ أي مال ما دامت المدفوعات متوقفة.","以便在此页面表达兴趣或申请报名。仅记录——付款关闭期间不收取任何款项。","untuk menyatakan minat atau meminta pendaftaran di halaman ini. Rekod sahaja — tiada wang diambil selagi pembayaran DITUTUP."],
  ["Only learner or guardian accounts can express interest or request enrollment.","صرف سیکھنے والے یا سرپرست اکاؤنٹ دلچسپی یا داخلہ درخواست بھیج سکتے ہیں۔","يمكن لحسابات المتعلم أو ولي الأمر فقط إبداء الاهتمام أو طلب التسجيل.","只有学员或监护人账户可以表达兴趣或申请报名。","Hanya akaun pelajar atau penjaga boleh menyatakan minat atau meminta pendaftaran."],
  ["My request for this course","اس کورس کے لیے میری درخواست","طلبي لهذه الدورة","我对本课程的申请","Permintaan saya untuk kursus ini"],
  ["Clean-URL redirects are on: changing a slug records the old link, which keeps working and redirects to the new /course/<slug> address. An old slug cannot be taken by another course; reclaiming your own old slug is allowed.","صاف لنک ری ڈائریکٹ فعال ہے: slug بدلنے پر پرانا لنک درج ہو جاتا ہے، چلتا رہتا ہے اور نئے /course/<slug> پتے پر لے جاتا ہے۔ پرانا slug کوئی اور کورس نہیں لے سکتا؛ اپنا پرانا slug واپس لینا جائز ہے۔","إعادة توجيه الروابط النظيفة مفعّلة: تغيير الاسم المختصر يسجل الرابط القديم، الذي يظل يعمل ويحوّل إلى عنوان /course/<slug> الجديد. لا يمكن لدورة أخرى أخذ اسم مختصر قديم؛ واستعادة اسمك المختصر القديم مسموحة.","简洁链接重定向已开启：更改 slug 会记录旧链接，旧链接仍可使用并重定向到新的 /course/<slug> 地址。旧 slug 不能被其他课程占用；可以取回自己原来的 slug。","Pengalihan URL bersih dihidupkan: menukar slug merekodkan pautan lama, yang kekal berfungsi dan dialihkan ke alamat /course/<slug> baharu. Slug lama tidak boleh diambil kursus lain; menuntut semula slug lama anda dibenarkan."],
  ["Please write a reason (at least 3 characters). The reason is kept in the enrollment history.","براہ کرم وجہ لکھیں (کم از کم 3 حروف)۔ وجہ داخلے کی تاریخ میں محفوظ رہتی ہے۔","يرجى كتابة سبب (3 أحرف على الأقل). يُحفظ السبب في سجل التسجيل.","请填写原因（至少 3 个字符）。原因会保存在报名记录中。","Sila tulis sebab (sekurang-kurangnya 3 aksara). Sebab disimpan dalam sejarah pendaftaran."],
  ["Payments are OFF — transfer, removal and renewal take no payment and charge nothing.","ادائیگی بند ہے — منتقلی، اخراج اور تجدید پر کوئی ادائیگی نہیں لی جاتی۔","المدفوعات متوقفة — النقل والإزالة والتجديد لا تأخذ أي دفع ولا تفرض أي رسم.","付款已关闭——转班、移除和续期不收取任何付款或费用。","Pembayaran DITUTUP — pemindahan, penyingkiran dan pembaharuan tidak mengambil bayaran dan tidak mengenakan caj."],
  ["A confirmed seat is never traded for a waitlist place: if the target class is full or already has a waitlist, the transfer is refused and the seat is kept. A waitlisted learner joins the back of the target queue.","پکی نشست کبھی انتظار کی جگہ سے نہیں بدلی جاتی: اگر ہدف کلاس بھری ہو یا اس میں انتظار ہو تو منتقلی رک جاتی ہے اور نشست محفوظ رہتی ہے۔","لا يُستبدل مقعد مؤكد أبدًا بمكان في قائمة الانتظار: إذا كان الفصل المستهدف ممتلئًا أو لديه قائمة انتظار، يُرفض النقل ويُحتفظ بالمقعد. وينضم المتعلم في قائمة الانتظار إلى نهاية طابور الفصل المستهدف.","已确认的座位绝不会换成候补位置：如果目标班级已满或已有候补名单，转班将被拒绝并保留原座位。候补学员将排在目标班级队列的末尾。","Tempat yang disahkan tidak pernah ditukar dengan tempat senarai menunggu: jika kelas sasaran penuh atau sudah ada senarai menunggu, pemindahan ditolak dan tempat dikekalkan. Pelajar senarai menunggu menyertai belakang barisan kelas sasaran."],
  ["Full","بھرا ہوا","ممتلئ","已满","Penuh"],
  ["Reason (required, kept in history)","وجہ (لازمی، تاریخ میں محفوظ)","السبب (مطلوب، يُحفظ في السجل)","原因（必填，保存在记录中）","Sebab (wajib, disimpan dalam sejarah)"],
  ["e.g. Family asked for the later slot","مثلاً خاندان نے بعد کا وقت مانگا","مثال: طلبت العائلة الموعد اللاحق","例如：家人要求改到较晚的时间","cth. Keluarga meminta slot kemudian"],
  ["Transfer to open class (same institute)","کھلی کلاس میں منتقل کریں (اسی ادارے کی)","النقل إلى فصل مفتوح (نفس المعهد)","转到开放班级（同一机构）","Pindah ke kelas terbuka (institut sama)"],
  ["No other open class","کوئی اور کھلی کلاس نہیں","لا يوجد فصل مفتوح آخر","没有其他开放班级","Tiada kelas terbuka lain"],
  ["Transfer enrollment","داخلہ منتقل کریں","نقل التسجيل","转移报名","Pindahkan pendaftaran"],
  ["Paused enrollments must be resumed before transfer.","روکا گیا داخلہ منتقلی سے پہلے دوبارہ شروع کریں۔","يجب استئناف التسجيلات المتوقفة قبل النقل.","已暂停的报名必须先恢复才能转移。","Pendaftaran yang dijeda mesti disambung semula sebelum pemindahan."],
  ["Remove enrollment","داخلہ ختم کریں","إزالة التسجيل","移除报名","Buang pendaftaran"],
  ["Seat is freed and the earliest waitlisted learner is promoted. History is kept; re-enrollment is possible.","نشست خالی ہو گی اور انتظار میں پہلا طالب علم داخل ہو گا۔ تاریخ محفوظ رہے گی؛ دوبارہ داخلہ ممکن ہے۔","يُحرَّر المقعد ويُرقّى أقدم متعلم في قائمة الانتظار. يُحفظ السجل؛ وإعادة التسجيل ممكنة.","座位将被释放，候补名单中最早的学员将递补。记录会保留；可以重新报名。","Tempat dikosongkan dan pelajar senarai menunggu terawal dinaikkan. Sejarah disimpan; pendaftaran semula boleh dibuat."],
  ["Transfer or remove enrollments","داخلے منتقل یا ختم کریں","نقل التسجيلات أو إزالتها","转移或移除报名","Pindah atau buang pendaftaran"],
  ["Class","کلاس","الفصل","班级","Kelas"],
  ["No classes yet","ابھی کوئی کلاس نہیں","لا توجد فصول بعد","尚无班级","Belum ada kelas"],
  ["Show enrollments","داخلے دکھائیں","عرض التسجيلات","显示报名","Tunjuk pendaftaran"],
  ["Reason for removing (required)","ختم کرنے کی وجہ (لازمی)","سبب الإزالة (مطلوب)","移除原因（必填）","Sebab penyingkiran (wajib)"],
  ["e.g. Moving to another city","مثلاً دوسرے شہر منتقل ہو رہے ہیں","مثال: الانتقال إلى مدينة أخرى","例如：搬到另一座城市","cth. Berpindah ke bandar lain"],
  ["Remove my enrollment","میرا داخلہ ختم کریں","إزالة تسجيلي","移除我的报名","Buang pendaftaran saya"],
  ["Your seat is freed for the waitlist. History is kept and you can enroll again later.","آپ کی نشست انتظار والوں کے لیے خالی ہو گی۔ تاریخ محفوظ رہے گی اور بعد میں دوبارہ داخلہ ممکن ہے۔","يُحرَّر مقعدك لقائمة الانتظار. يُحفظ السجل ويمكنك التسجيل مرة أخرى لاحقًا.","您的座位将释放给候补名单。记录会保留，之后可以再次报名。","Tempat anda dikosongkan untuk senarai menunggu. Sejarah disimpan dan anda boleh mendaftar semula kemudian."],
  ["Remove or renew my enrollment","میرا داخلہ ختم یا تجدید کریں","إزالة تسجيلي أو تجديده","移除或续期我的报名","Buang atau perbaharui pendaftaran saya"],
  ["Only you (or your child's guardian account) can remove your own enrollment here; moving to another class is done by the institute's owner/manager — ask them if you need a transfer.","یہاں صرف آپ اپنا داخلہ ختم کر سکتے ہیں؛ دوسری کلاس میں منتقلی ادارے کے مالک/مینیجر کرتے ہیں۔","يمكنك أنت فقط (أو حساب ولي أمر طفلك) إزالة تسجيلك هنا؛ أما الانتقال إلى فصل آخر فيقوم به مالك/مدير المعهد — اسألهم إذا احتجت إلى نقل.","只有您（或您孩子的监护人账户）可以在此移除自己的报名；转到其他班级由机构的负责人/管理员办理——如需转班请联系他们。","Hanya anda (atau akaun penjaga anak anda) boleh membuang pendaftaran anda di sini; berpindah ke kelas lain dilakukan oleh pemilik/pengurus institut — tanya mereka jika anda perlu pemindahan."],
  ["No live enrollments to remove or renew.","ختم یا تجدید کے لیے کوئی فعال داخلہ نہیں۔","لا توجد تسجيلات نشطة للإزالة أو التجديد.","没有可移除或续期的有效报名。","Tiada pendaftaran aktif untuk dibuang atau diperbaharui."],
  ["Transferred — enrollment is now","منتقل ہو گیا — داخلہ اب","تم النقل — التسجيل الآن","已转移——报名现在为","Dipindahkan — pendaftaran kini"],
  ["waitlisted learner promoted in the old class","انتظار سے پرانی کلاس میں داخل","تمت ترقية متعلم من قائمة الانتظار في الفصل القديم","候补学员已在原班级递补","pelajar senarai menunggu dinaikkan dalam kelas lama"],
  ["Removed. History is kept and re-enrollment is possible.","ختم ہو گیا۔ تاریخ محفوظ ہے اور دوبارہ داخلہ ممکن ہے۔","تمت الإزالة. يُحفظ السجل وإعادة التسجيل ممكنة.","已移除。记录会保留，可以重新报名。","Dibuang. Sejarah disimpan dan pendaftaran semula boleh dibuat."],
  ["waitlisted learner promoted.","انتظار سے داخل ہو گیا۔","تمت ترقية متعلم من قائمة الانتظار.","候补学员已递补。","pelajar senarai menunggu dinaikkan."],
  ["Done.","ہو گیا۔","تم.","完成。","Selesai."],
  ["Choose a class first.","پہلے کلاس چنیں۔","اختر فصلًا أولًا.","请先选择班级。","Pilih kelas dahulu."],
  ["No live enrollments in this class.","اس کلاس میں کوئی فعال داخلہ نہیں۔","لا توجد تسجيلات نشطة في هذا الفصل.","本班级没有有效报名。","Tiada pendaftaran aktif dalam kelas ini."],
  ["Choose a target class first.","پہلے ہدف کلاس چنیں۔","اختر الفصل المستهدف أولًا.","请先选择目标班级。","Pilih kelas sasaran dahulu."],
  /* (2) seo/*.html + index.html static shell copy (87) */
  ["Skip to content","مواد پر جائیں","تخطَّ إلى المحتوى","跳到内容","Langkau ke kandungan"],
  ["ChooseMyTutor is being built to connect learners, independent tutors and institutes worldwide — searchable profiles, prices shown up front, and lessons in your language and time zone.","ChooseMyTutor دنیا بھر کے سیکھنے والوں، آزاد استادوں اور اداروں کو جوڑنے کے لیے بنایا جا رہا ہے — تلاش کے قابل پروفائل، قیمتیں پہلے سے واضح، اور آپ کی زبان و وقت کے مطابق اسباق۔","يُبنى ChooseMyTutor لربط المتعلمين والمعلمين المستقلين والمعاهد حول العالم — ملفات قابلة للبحث، وأسعار معروضة مسبقًا، ودروس بلغتك ومنطقتك الزمنية.","ChooseMyTutor 旨在连接全球学员、独立导师和机构——可搜索的个人资料、价格预先明示，并按您的语言和时区上课。","ChooseMyTutor dibina untuk menghubungkan pelajar, tutor bebas dan institut di seluruh dunia — profil boleh dicari, harga ditunjukkan di hadapan, dan pelajaran dalam bahasa serta zon masa anda."],
  ["Quran is a subject category on ChooseMyTutor, like Maths or English — Quran teachers teach through their own individual tutor accounts, and institutes register as independent accounts under the same rules.","ChooseMyTutor پر قرآن ایک مضمون کی قسم ہے، ریاضی یا انگریزی کی طرح — قرآن کے استاد اپنے انفرادی اکاؤنٹ سے پڑھاتے ہیں، اور ادارے انہی قواعد کے تحت آزاد اکاؤنٹ کے طور پر درج ہوتے ہیں۔","القرآن فئة موضوع على ChooseMyTutor، مثل الرياضيات أو الإنجليزية — يدرّس معلمو القرآن عبر حساباتهم الفردية، وتسجل المعاهد كحسابات مستقلة وفق القواعد نفسها.","古兰经在 ChooseMyTutor 上是一个科目类别，如数学或英语——古兰经教师通过自己的个人导师账户授课，机构则按相同规则注册为独立账户。","Quran ialah kategori subjek di ChooseMyTutor, seperti Matematik atau Bahasa Inggeris — guru Quran mengajar melalui akaun tutor individu mereka, dan institut mendaftar sebagai akaun bebas di bawah peraturan yang sama."],
  ["Find a tutor","استاد تلاش کریں","ابحث عن معلم","查找导师","Cari tutor"],
  ["Teach on ChooseMyTutor","ChooseMyTutor پر پڑھائیں","درّس على ChooseMyTutor","在 ChooseMyTutor 上教学","Mengajar di ChooseMyTutor"],
  ["Contact","رابطہ","اتصل بنا","联系","Hubungi"],
  ["Become a tutor","استاد بنیں","كن معلمًا","成为导师","Jadi tutor"],
  ["Build your profile with subjects, languages, your own rate, time zone and availability. Identity and qualification documents are submitted privately inside your account and checked separately; both checked earns the blue Verified badge.","اپنا پروفائل مضامین، زبانوں، اپنی فیس، وقت کے زون اور دستیابی کے ساتھ بنائیں۔ شناخت اور اہلیت کے کاغذات آپ کے اکاؤنٹ کے اندر نجی طور پر جمع ہوتے ہیں اور الگ الگ جانچے جاتے ہیں؛ دونوں جانچ مکمل ہونے پر نیلا Verified بیج ملتا ہے۔","ابنِ ملفك بالمواد واللغات وسعرك الخاص والمنطقة الزمنية والتوفر. تُقدَّم مستندات الهوية والمؤهلات بشكل خاص داخل حسابك وتُفحص بشكل منفصل؛ وفحص كليهما يمنح شارة Verified الزرقاء.","用科目、语言、您的收费、时区和可用时间建立个人资料。身份和资质文件在您的账户内私下提交并分别审核；两者都通过可获得蓝色 Verified 徽章。","Bina profil anda dengan subjek, bahasa, kadar anda sendiri, zon masa dan ketersediaan. Dokumen identiti dan kelayakan dihantar secara peribadi dalam akaun anda dan disemak berasingan; kedua-duanya disemak melayakkan lencana Verified biru."],
  ["Your first 3 offers as an approved tutor are free once in your lifetime; after that one offer costs 10 credits. You get 100 free credits on signup and 10 free every day.","منظور شدہ استاد کے طور پر آپ کی پہلی 3 پیشکشیں زندگی میں ایک بار مفت ہیں؛ اس کے بعد ایک پیشکش پر 10 کریڈٹ لگتے ہیں۔ سائن اپ پر 100 مفت کریڈٹ اور روزانہ 10 مفت ملتے ہیں۔","عروضك الثلاثة الأولى كمعلم معتمد مجانية مرة واحدة في حياتك؛ وبعد ذلك يكلف العرض الواحد 10 أرصدة. تحصل على 100 رصيد مجاني عند التسجيل و10 مجانًا كل يوم.","作为获批导师，您的前 3 次报价终身免费一次；之后每次报价需 10 积分。注册可得 100 免费积分，每天再得 10 免费积分。","3 tawaran pertama anda sebagai tutor yang diluluskan adalah percuma sekali seumur hidup; selepas itu satu tawaran berharga 10 kredit. Anda mendapat 100 kredit percuma semasa daftar dan 10 percuma setiap hari."],
  ["Complete profiles rank better — see exactly how ranking works, including labelled Featured promotion. There is no pure pay-to-rank.","مکمل پروفائل بہتر درجہ پاتے ہیں — دیکھیں درجہ بندی کیسے کام کرتی ہے، بشمول لیبل شدہ Featured پروموشن۔ صرف ادائیگی سے درجہ نہیں ملتا۔","الملفات المكتملة تتصدر بشكل أفضل — اطّلع على كيفية عمل الترتيب بالضبط، بما في ذلك ترويج Featured المُعلَّم. لا يوجد ترتيب بالدفع فقط.","资料完整的排名更好——了解排名的运作方式，包括标明的 Featured 推广。不存在纯付费排名。","Profil lengkap mendapat kedudukan lebih baik — lihat cara kedudukan berfungsi, termasuk promosi Featured berlabel. Tiada kedudukan semata-mata kerana bayaran."],
  ["Register as a tutor","استاد کے طور پر درج ہوں","سجّل كمعلم","注册为导师","Daftar sebagai tutor"],
  ["See open requirements","کھلی ضروریات دیکھیں","اطّلع على المتطلبات المفتوحة","查看开放需求","Lihat keperluan terbuka"],
  ["How ranking works","درجہ بندی کیسے کام کرتی ہے","كيف يعمل الترتيب","排名如何运作","Cara kedudukan berfungsi"],
  ["Blog — ChooseMyTutor","بلاگ — ChooseMyTutor","المدونة — ChooseMyTutor","博客 — ChooseMyTutor","Blog — ChooseMyTutor"],
  ["Blog / Articles","بلاگ / مضامین","المدونة / المقالات","博客 / 文章","Blog / Artikel"],
  ["Guides about learning Quran, school subjects, IT, languages and skills with a tutor.","استاد کے ساتھ قرآن، اسکول کے مضامین، IT، زبانیں اور مہارتیں سیکھنے کی رہنمائی۔","أدلة حول تعلم القرآن ومواد المدرسة وتقنية المعلومات واللغات والمهارات مع معلم.","关于跟导师学习古兰经、学校科目、IT、语言和技能的指南。","Panduan tentang mempelajari Quran, subjek sekolah, IT, bahasa dan kemahiran bersama tutor."],
  ["New articles are posted regularly — read and share them.","نئے مضامین باقاعدگی سے شائع ہوتے ہیں — پڑھیں اور شیئر کریں۔","تُنشر مقالات جديدة بانتظام — اقرأها وشاركها.","新文章会定期发布——欢迎阅读和分享。","Artikel baharu disiarkan secara berkala — baca dan kongsikannya."],
  ["Find tutors","استاد تلاش کریں","ابحث عن معلمين","查找导师","Cari tutor"],
  ["Tutors by city","شہر کے مطابق استاد","المعلمون حسب المدينة","按城市查找导师","Tutor mengikut bandar"],
  ["Cities appear only when a real approved tutor, approved institute or open job names that city. Online lessons work from anywhere in your language and time zone.","شہر صرف تب ظاہر ہوتے ہیں جب کوئی حقیقی منظور شدہ استاد، منظور شدہ ادارہ یا کھلی نوکری اس شہر کا نام لے۔ آن لائن اسباق کہیں سے بھی آپ کی زبان اور وقت کے مطابق ہوتے ہیں۔","تظهر المدن فقط عندما يذكر معلم معتمد حقيقي أو معهد معتمد أو وظيفة مفتوحة تلك المدينة. تعمل الدروس عبر الإنترنت من أي مكان بلغتك ومنطقتك الزمنية.","只有当真实获批的导师、获批机构或开放职位提到该城市时，城市才会出现。在线课程可在任何地方按您的语言和时区进行。","Bandar hanya muncul apabila tutor diluluskan yang sebenar, institut diluluskan atau kerja terbuka menamakan bandar itu. Pelajaran dalam talian berfungsi dari mana-mana dalam bahasa dan zon masa anda."],
  ["Tutors by subject","مضمون کے مطابق استاد","المعلمون حسب المادة","按科目查找导师","Tutor mengikut subjek"],
  ["Post a requirement","ضرورت شائع کریں","انشر متطلبًا","发布需求","Siarkan keperluan"],
  ["Support is within ChooseMyTutor: log in and open a support ticket. Messages stay inside the platform.","سپورٹ ChooseMyTutor کے اندر ہے: لاگ ان کر کے سپورٹ ٹکٹ کھولیں۔ پیغامات پلیٹ فارم کے اندر رہتے ہیں۔","الدعم داخل ChooseMyTutor: سجّل الدخول وافتح تذكرة دعم. تبقى الرسائل داخل المنصة.","支持在 ChooseMyTutor 内提供：登录并开启支持工单。消息保留在平台内。","Sokongan berada dalam ChooseMyTutor: log masuk dan buka tiket sokongan. Mesej kekal dalam platform."],
  ["Never share a phone number, address, password or a child's private details, and never pay outside the platform. No support hours or response time are promised yet.","کبھی فون نمبر، پتہ، پاس ورڈ یا بچے کی نجی تفصیلات نہ دیں، اور پلیٹ فارم سے باہر کبھی ادائیگی نہ کریں۔ ابھی سپورٹ اوقات یا جواب کے وقت کا وعدہ نہیں۔","لا تشارك أبدًا رقم هاتف أو عنوانًا أو كلمة مرور أو تفاصيل خاصة بطفل، ولا تدفع أبدًا خارج المنصة. لا تُوعَد بعد بساعات دعم أو وقت رد.","切勿分享电话号码、地址、密码或孩子的私人信息，也切勿在平台外付款。目前不承诺支持时间或响应时间。","Jangan sekali-kali berkongsi nombor telefon, alamat, kata laluan atau butiran peribadi kanak-kanak, dan jangan bayar di luar platform. Tiada waktu sokongan atau masa respons dijanjikan lagi."],
  ["Log in for support","سپورٹ کے لیے لاگ ان کریں","سجّل الدخول للدعم","登录以获取支持","Log masuk untuk sokongan"],
  ["Help","مدد","المساعدة","帮助","Bantuan"],
  ["Courses on ChooseMyTutor are taught by approved independent tutors and institutes. Quran is a subject category on ChooseMyTutor, like Maths or English.","ChooseMyTutor کے کورسز منظور شدہ آزاد استاد اور ادارے پڑھاتے ہیں۔ ChooseMyTutor پر قرآن ایک مضمون کی قسم ہے، ریاضی یا انگریزی کی طرح۔","تدرّس الدورات على ChooseMyTutor من قبل معلمين مستقلين ومعاهد معتمدة. القرآن فئة موضوع على ChooseMyTutor، مثل الرياضيات أو الإنجليزية.","ChooseMyTutor 上的课程由获批的独立导师和机构教授。古兰经在 ChooseMyTutor 上是一个科目类别，如数学或英语。","Kursus di ChooseMyTutor diajar oleh tutor bebas dan institut yang diluluskan. Quran ialah kategori subjek di ChooseMyTutor, seperti Matematik atau Bahasa Inggeris."],
  ["Pick a subject to find tutors, or post a requirement and compare offers. Lessons are online in your language and time zone; home tuition is currently OFF.","استاد تلاش کرنے کے لیے مضمون چنیں، یا ضرورت شائع کر کے پیشکشوں کا موازنہ کریں۔ اسباق آپ کی زبان اور وقت کے مطابق آن لائن ہیں؛ گھر ٹیوشن فی الحال بند ہے۔","اختر مادة للعثور على معلمين، أو انشر متطلبًا وقارن العروض. الدروس عبر الإنترنت بلغتك ومنطقتك الزمنية؛ والدروس المنزلية متوقفة حاليًا.","选择科目查找导师，或发布需求并比较报价。课程按您的语言和时区在线进行；上门辅导目前关闭。","Pilih subjek untuk mencari tutor, atau siarkan keperluan dan bandingkan tawaran. Pelajaran dalam talian dalam bahasa dan zon masa anda; tuisyen di rumah kini DITUTUP."],
  ["Help centre","مدد مرکز","مركز المساعدة","帮助中心","Pusat bantuan"],
  ["Answers about finding a tutor, posting a requirement, credits, verification and bookings.","استاد تلاش کرنے، ضرورت شائع کرنے، کریڈٹ، تصدیق اور بکنگ کے بارے میں جوابات۔","إجابات حول العثور على معلم ونشر متطلب والأرصدة والتحقق والحجوزات.","关于查找导师、发布需求、积分、验证和预订的解答。","Jawapan tentang mencari tutor, menyiarkan keperluan, kredit, pengesahan dan tempahan."],
  ["Signed-in users can open a support ticket from their dashboard. Payments are opening soon, so no payment help is needed today — no money is taken on this site.","لاگ ان صارفین اپنے ڈیش بورڈ سے سپورٹ ٹکٹ کھول سکتے ہیں۔ ادائیگیاں جلد کھل رہی ہیں، اس لیے آج ادائیگی مدد درکار نہیں — اس سائٹ پر کوئی رقم نہیں لی جاتی۔","يمكن للمستخدمين المسجلين فتح تذكرة دعم من لوحتهم. المدفوعات تُفتح قريبًا، فلا حاجة لمساعدة دفع اليوم — لا يُؤخذ أي مال على هذا الموقع.","已登录用户可从仪表板开启支持工单。付款即将开放，因此今天无需付款帮助——本网站不收取任何款项。","Pengguna yang log masuk boleh membuka tiket sokongan dari papan pemuka mereka. Pembayaran akan dibuka tidak lama lagi, jadi tiada bantuan pembayaran diperlukan hari ini — tiada wang diambil di laman ini."],
  ["Pricing","قیمتیں","الأسعار","价格","Harga"],
  ["How it works","یہ کیسے کام کرتا ہے","كيف يعمل","运作方式","Cara ia berfungsi"],
  ["How ChooseMyTutor works","ChooseMyTutor کیسے کام کرتا ہے","كيف يعمل ChooseMyTutor","ChooseMyTutor 如何运作","Cara ChooseMyTutor berfungsi"],
  ["Learners search approved tutors or post a requirement, compare profiles and offers, book a time in their own time zone, and review only after a completed lesson.","سیکھنے والے منظور شدہ استاد تلاش کرتے ہیں یا ضرورت شائع کرتے ہیں، پروفائل اور پیشکشوں کا موازنہ کرتے ہیں، اپنے وقت کے مطابق بکنگ کرتے ہیں، اور صرف مکمل سبق کے بعد جائزہ دیتے ہیں۔","يبحث المتعلمون عن معلمين معتمدين أو ينشرون متطلبًا، ويقارنون الملفات والعروض، ويحجزون وقتًا في منطقتهم الزمنية، ويراجعون فقط بعد درس مكتمل.","学员搜索获批导师或发布需求，比较资料和报价，按自己的时区预订时间，并仅在完成课程后评价。","Pelajar mencari tutor diluluskan atau menyiarkan keperluan, membandingkan profil dan tawaran, menempah masa dalam zon masa sendiri, dan mengulas hanya selepas pelajaran selesai."],
  ["Tutors complete a profile, pass document checks, respond to matching requirements with offers, and teach online. Institutes list courses and teachers after manual approval.","استاد پروفائل مکمل کرتے ہیں، کاغذات کی جانچ پاس کرتے ہیں، موزوں ضرورتوں پر پیشکش بھیجتے ہیں اور آن لائن پڑھاتے ہیں۔ ادارے دستی منظوری کے بعد کورسز اور استاد درج کرتے ہیں۔","يكمل المعلمون ملفًا، ويجتازون فحوص المستندات، ويردون على المتطلبات المطابقة بعروض، ويدرّسون عبر الإنترنت. وتدرج المعاهد الدورات والمعلمين بعد موافقة يدوية.","导师完善资料、通过文件审核、向匹配的需求报价，并在线教学。机构在人工批准后列出课程和教师。","Tutor melengkapkan profil, lulus semakan dokumen, membalas keperluan yang sepadan dengan tawaran, dan mengajar dalam talian. Institut menyenaraikan kursus dan guru selepas kelulusan manual."],
  ["One free trial per learner and tutor, 12-hour cancellation, and a make-up class or credit if the teacher misses a class.","ہر سیکھنے والے اور استاد کے لیے ایک مفت آزمائشی سبق، 12 گھنٹے منسوخی، اور استاد کے سبق چھوٹنے پر متبادل کلاس یا کریڈٹ۔","تجربة مجانية واحدة لكل متعلم ومعلم، وإلغاء قبل 12 ساعة، ودرس تعويضي أو رصيد إذا فات المعلم درسًا.","每位学员与导师之间一次免费试课、12 小时取消政策，教师缺课则提供补课或积分。","Satu percubaan percuma bagi setiap pelajar dan tutor, pembatalan 12 jam, dan kelas ganti atau kredit jika guru terlepas kelas."],
  ["Schools, academies and institutes","اسکول، اکیڈمیاں اور ادارے","المدارس والأكاديميات والمعاهد","学校、学院和机构","Sekolah, akademi dan institut"],
  ["Organisation profiles with courses, approved tutors and admissions — checked before publishing, not auto-listed.","اداروں کے پروفائل کورسز، منظور شدہ استادوں اور داخلوں کے ساتھ — شائع ہونے سے پہلے جانچے جاتے ہیں، خودکار درج نہیں ہوتے۔","ملفات المنظمات مع الدورات والمعلمين المعتمدين والقبول — تُفحص قبل النشر، ولا تُدرج تلقائيًا.","机构资料包含课程、获批导师和招生——发布前会审核，不会自动列出。","Profil organisasi dengan kursus, tutor diluluskan dan kemasukan — disemak sebelum diterbitkan, tidak disenaraikan secara automatik."],
  ["Only manually approved institutes appear here. A blue Verified badge means admin checked the institute's documents.","یہاں صرف دستی طور پر منظور شدہ ادارے ظاہر ہوتے ہیں۔ نیلے Verified بیج کا مطلب ہے ایڈمن نے ادارے کے کاغذات جانچے ہیں۔","تظهر هنا المعاهد المعتمدة يدويًا فقط. شارة Verified الزرقاء تعني أن المشرف فحص مستندات المعهد.","这里只显示人工批准的机构。蓝色 Verified 徽章表示管理员已审核该机构的文件。","Hanya institut yang diluluskan secara manual muncul di sini. Lencana Verified biru bermaksud admin menyemak dokumen institut."],
  ["Register your institute","اپنا ادارہ درج کریں","سجّل معهدك","注册您的机构","Daftarkan institut anda"],
  ["Jobs / open requirements","نوکریاں / کھلی ضروریات","الوظائف / المتطلبات المفتوحة","职位 / 开放需求","Kerja / keperluan terbuka"],
  ["Anyone can see open learning requirements here — subject, level, mode, city/country and budget only. Names, phone numbers and contact details are never shown.","کوئی بھی یہاں کھلی سیکھنے کی ضروریات دیکھ سکتا ہے — صرف مضمون، درجہ، طریقہ، شہر/ملک اور بجٹ۔ نام، فون نمبر اور رابطہ تفصیلات کبھی نہیں دکھائی جاتیں۔","يمكن لأي شخص رؤية متطلبات التعلم المفتوحة هنا — المادة والمستوى والطريقة والمدينة/الدولة والميزانية فقط. لا تُعرض الأسماء أو أرقام الهاتف أو تفاصيل الاتصال أبدًا.","任何人都可以在此查看开放的学习需求——仅显示科目、级别、方式、城市/国家和预算。姓名、电话号码和联系方式永不显示。","Sesiapa boleh melihat keperluan pembelajaran terbuka di sini — subjek, tahap, mod, bandar/negara dan bajet sahaja. Nama, nombor telefon dan butiran hubungan tidak pernah ditunjukkan."],
  ["To apply, register as a tutor and get your profile approved, then send an offer. Your first 3 offers as an approved tutor are free once in your lifetime; after that one offer costs 10 credits.","درخواست کے لیے استاد کے طور پر درج ہوں اور پروفائل منظور کروائیں، پھر پیشکش بھیجیں۔ منظور شدہ استاد کے طور پر پہلی 3 پیشکشیں زندگی میں ایک بار مفت ہیں؛ اس کے بعد ایک پیشکش پر 10 کریڈٹ لگتے ہیں۔","للتقديم، سجّل كمعلم واحصل على اعتماد ملفك، ثم أرسل عرضًا. عروضك الثلاثة الأولى كمعلم معتمد مجانية مرة واحدة في حياتك؛ وبعد ذلك يكلف العرض الواحد 10 أرصدة.","要申请，请注册为导师并使资料获批，然后发送报价。作为获批导师，您的前 3 次报价终身免费一次；之后每次报价需 10 积分。","Untuk memohon, daftar sebagai tutor dan dapatkan kelulusan profil, kemudian hantar tawaran. 3 tawaran pertama anda sebagai tutor diluluskan percuma sekali seumur hidup; selepas itu satu tawaran berharga 10 kredit."],
  ["If no requirements are open right now, this page stays honestly empty — nothing is invented to fill it.","اگر ابھی کوئی ضرورت کھلی نہیں تو یہ صفحہ ایمانداری سے خالی رہے گا — اسے بھرنے کے لیے کچھ ایجاد نہیں کیا جاتا۔","إذا لم تكن هناك متطلبات مفتوحة الآن، تبقى هذه الصفحة فارغة بصدق — لا يُخترع شيء لملئها.","如果目前没有开放需求，此页面将如实保持空白——不会编造内容填充。","Jika tiada keperluan terbuka sekarang, halaman ini kekal kosong dengan jujur — tiada apa direka untuk mengisinya."],
  ["Credits and pricing","کریڈٹ اور قیمتیں","الأرصدة والأسعار","积分与价格","Kredit dan harga"],
  ["Log in","لاگ ان کریں","تسجيل الدخول","登录","Log masuk"],
  ["Use the email and password of your ChooseMyTutor account.","اپنے ChooseMyTutor اکاؤنٹ کا ای میل اور پاس ورڈ استعمال کریں۔","استخدم بريد وكلمة مرور حساب ChooseMyTutor الخاص بك.","使用您的 ChooseMyTutor 账户邮箱和密码。","Gunakan e-mel dan kata laluan akaun ChooseMyTutor anda."],
  ["Tutors, institutes and staff can also protect their account with an authenticator app from Settings after logging in.","استاد، ادارے اور عملہ لاگ ان کے بعد Settings سے authenticator app کے ذریعے اکاؤنٹ محفوظ بھی کر سکتے ہیں۔","يمكن للمعلمين والمعاهد والموظفين أيضًا حماية حسابهم بتطبيق مصادقة من الإعدادات بعد تسجيل الدخول.","导师、机构和工作人员登录后还可以在设置中使用身份验证器应用保护账户。","Tutor, institut dan kakitangan juga boleh melindungi akaun mereka dengan aplikasi pengesah dari Tetapan selepas log masuk."],
  ["Create free account","مفت اکاؤنٹ بنائیں","إنشاء حساب مجاني","免费注册","Daftar percuma"],
  ["Payments on ChooseMyTutor","ChooseMyTutor پر ادائیگیاں","المدفوعات على ChooseMyTutor","ChooseMyTutor 上的付款","Pembayaran di ChooseMyTutor"],
  ["Payments are opening soon. No card details are asked for and no money is taken here today.","ادائیگیاں جلد کھل رہی ہیں۔ کارڈ تفصیلات نہیں مانگی جاتیں اور آج یہاں کوئی رقم نہیں لی جاتی۔","المدفوعات تُفتح قريبًا. لا تُطلب تفاصيل بطاقة ولا يُؤخذ أي مال هنا اليوم.","付款即将开放。今天不索取卡片信息，也不收取任何款项。","Pembayaran akan dibuka tidak lama lagi. Tiada butiran kad diminta dan tiada wang diambil di sini hari ini."],
  ["Payment is by card through Stripe only. The lesson fee is set by the teacher; the teacher receives 85% via Stripe. Live charges stay OFF until Stripe testing and owner approval; today no money moves.","منصوبہ بند فراہم کنندگان میں Stripe، بینک ٹرانسفر اور بین الاقوامی کارڈ شامل ہیں، ہر ایک صرف فراہم کنندہ اہلیت، جانچ اور مالک منظوری کے بعد فعال ہوگا۔ پاکستانی بینکوں کو استاد ادائیگی منصوبے میں ہے؛ آج ادائیگی درخواستیں صرف درج ہوتی ہیں اور کوئی رقم نہیں چلتی۔","تشمل الجهات المخططة Stripe وStripe وStripe والتحويل البنكي والبطاقات الدولية، وتُفعَّل كل منها فقط بعد أهلية المزود والاختبار وموافقة المالك. دفع المعلم إلى بنوك باكستانية مخطط له؛ واليوم تُسجل طلبات الدفع فقط ولا يتحرك أي مال.","计划中的服务商包括 Stripe、Stripe、Stripe、银行转账和国际卡，每种都仅在服务商资格、测试和所有者批准后启用。计划向巴基斯坦银行支付教师款项；目前提现申请仅作记录，不转移任何款项。","Penyedia yang dirancang termasuk Stripe, pindahan bank dan kad antarabangsa, setiap satu diaktifkan hanya selepas kelayakan penyedia, ujian dan kelulusan pemilik. Bayaran guru ke bank Pakistan dirancang; hari ini permintaan bayaran hanya direkodkan dan tiada wang bergerak."],
  ["Credits, free leads, Student Premium and teacher plans are explained in plain numbers on the pricing page.","کریڈٹ، مفت لیڈز، Student Premium اور استاد plans قیمتوں کے صفحے پر سادہ اعداد میں سمجھائے گئے ہیں۔","تُشرح الأرصدة والعملاء المحتملون المجانيون وStudent Premium وخطط المعلم بأرقام واضحة في صفحة الأسعار.","积分、免费线索、Student Premium 和教师计划在价格页面以明确数字说明。","Kredit, petunjuk percuma, Student Premium dan pelan tutor diterangkan dalam nombor jelas di halaman harga."],
  ["Policies","پالیسیاں","السياسات","政策","Polisi"],
  ["Our terms, privacy, refund, cancellation and safeguarding policies in plain language.","ہماری شرائط، رازداری، رقم واپسی، منسوخی اور حفاظت کی پالیسیاں سادہ زبان میں۔","سياسات الشروط والخصوصية والاسترداد والإلغاء والحماية بلغة واضحة.","以通俗语言说明我们的条款、隐私、退款、取消和保障政策。","Polisi terma, privasi, bayaran balik, pembatalan dan perlindungan kami dalam bahasa mudah."],
  ["Key rules today: one free trial per learner and tutor, 12-hour cancellation, make-up class or credit if the teacher misses a class, private contact numbers, and guardian-managed child accounts.","آج کے اہم قواعد: ہر سیکھنے والے اور استاد کے لیے ایک مفت آزمائشی سبق، 12 گھنٹے منسوخی، استاد کے سبق چھوٹنے پر متبادل کلاس یا کریڈٹ، نجی رابطہ نمبر، اور سرپرست کے زیر انتظام بچوں کے اکاؤنٹ۔","القواعد الأساسية اليوم: تجربة مجانية واحدة لكل متعلم ومعلم، وإلغاء قبل 12 ساعة، ودرس تعويضي أو رصيد إذا فات المعلم درسًا، وأرقام اتصال خاصة، وحسابات أطفال يديرها ولي الأمر.","目前的主要规则：每位学员与导师之间一次免费试课、12 小时取消、教师缺课提供补课或积分、联系号码保密、儿童账户由监护人管理。","Peraturan utama hari ini: satu percubaan percuma bagi setiap pelajar dan tutor, pembatalan 12 jam, kelas ganti atau kredit jika guru terlepas kelas, nombor hubungan peribadi, dan akaun kanak-kanak diurus penjaga."],
  ["Trust & safety","اعتماد اور حفاظت","الثقة والسلامة","信任与安全","Kepercayaan & keselamatan"],
  ["Tell us the subject, level, language, budget, schedule and goal. Approved tutors who match can send offers, and you choose — no one is assigned to you and no match is guaranteed.","ہمیں مضمون، درجہ، زبان، بجٹ، اوقات اور مقصد بتائیں۔ موزوں منظور شدہ استاد پیشکش بھیج سکتے ہیں، اور انتخاب آپ کا ہے — کوئی آپ پر مسلط نہیں اور موزوں استاد کی ضمانت نہیں۔","أخبرنا بالمادة والمستوى واللغة والميزانية والجدول والهدف. يمكن للمعلمين المعتمدين المطابقين إرسال عروض، وأنت تختار — لا يُعيَّن أحد لك ولا يُضمن تطابق.","告诉我们科目、级别、语言、预算、时间和目标。匹配的获批导师可以报价，由您选择——不会为您指派任何人，也不保证匹配。","Beritahu kami subjek, tahap, bahasa, bajet, jadual dan matlamat. Tutor diluluskan yang sepadan boleh menghantar tawaran, dan anda memilih — tiada siapa ditugaskan kepada anda dan tiada padanan dijamin."],
  ["Posting is free. Never put a phone number, address or a child's private details in your requirement; contact stays within ChooseMyTutor.","شائع کرنا مفت ہے۔ اپنی ضرورت میں کبھی فون نمبر، پتہ یا بچے کی نجی تفصیلات نہ لکھیں؛ رابطہ ChooseMyTutor کے اندر رہتا ہے۔","النشر مجاني. لا تضع أبدًا رقم هاتف أو عنوانًا أو تفاصيل خاصة بطفل في متطلبك؛ يبقى الاتصال داخل ChooseMyTutor.","发布免费。切勿在需求中填写电话号码、地址或孩子的私人信息；联系保留在 ChooseMyTutor 内。","Menyiarkan adalah percuma. Jangan sekali-kali letak nombor telefon, alamat atau butiran peribadi kanak-kanak dalam keperluan anda; hubungan kekal dalam ChooseMyTutor."],
  ["Search tutors first","پہلے استاد تلاش کریں","ابحث عن معلمين أولًا","先搜索导师","Cari tutor dahulu"],
  ["For tutors: your first 3 leads are free once in your lifetime as an approved tutor. After that one lead costs 10 credits (about $1). You get 100 free credits on signup and 10 free every day. Credits are refunded if a lead is invalid, spam, or unread after 7 days.","استادوں کے لیے: منظور شدہ استاد کے طور پر پہلی 3 لیڈز زندگی میں ایک بار مفت ہیں۔ اس کے بعد ایک لیڈ پر 10 کریڈٹ (تقریباً $1) لگتے ہیں۔ سائن اپ پر 100 مفت کریڈٹ اور روزانہ 10 مفت ملتے ہیں۔ غلط، spam یا 7 دن نہ پڑھی لیڈ پر کریڈٹ واپس ہوتے ہیں۔","للمعلمين: أول 3 عملاء محتملين مجانًا مرة واحدة في حياتك كمعلم معتمد. بعد ذلك يكلف العميل المحتمل الواحد 10 أرصدة (نحو 1 دولار). تحصل على 100 رصيد مجاني عند التسجيل و10 مجانًا كل يوم. تُسترد الأرصدة إذا كان العميل المحتمل غير صالح أو مزعجًا أو لم يُقرأ بعد 7 أيام.","导师：作为获批导师，前 3 条线索终身免费一次。之后每条线索需 10 积分（约 1 美元）。注册可得 100 免费积分，每天再得 10 免费积分。若线索无效、为垃圾信息或 7 天未读，积分将退还。","Untuk tutor: 3 petunjuk pertama anda percuma sekali seumur hidup sebagai tutor diluluskan. Selepas itu satu petunjuk berharga 10 kredit (kira-kira $1). Anda mendapat 100 kredit percuma semasa daftar dan 10 percuma setiap hari. Kredit dibayar balik jika petunjuk tidak sah, spam, atau tidak dibaca selepas 7 hari."],
  ["For students and parents: searching, posting a requirement and messaging are free. The lesson fee is set by the tutor and shown before you book. Optional Student Premium is $49 per month.","طلبہ اور والدین کے لیے: تلاش، ضرورت شائع کرنا اور پیغام رسانی مفت ہے۔ سبق کی فیس استاد مقرر کرتا ہے اور بکنگ سے پہلے دکھائی جاتی ہے۔ اختیاری Student Premium ماہانہ $49 ہے۔","للطلاب وأولياء الأمور: البحث ونشر متطلب والمراسلة مجانًا. رسم الدرس يحدده المعلم ويُعرض قبل الحجز. Student Premium الاختياري 49 دولارًا شهريًا.","学生和家长：搜索、发布需求和发消息免费。课时费由导师设定并在预订前显示。可选 Student Premium 为每月 49 美元。","Untuk pelajar dan ibu bapa: pencarian, menyiarkan keperluan dan pemesejan adalah percuma. Yuran pelajaran ditetapkan tutor dan ditunjukkan sebelum anda menempah. Student Premium pilihan ialah $49 sebulan."],
  ["Teacher plans are optional: Starter, Pro (Pro badge) and Premium (Premium badge) per month — current prices are shown live on this page from admin settings; the free plan stays free. When payments open, a single marketplace commission applies to lessons paid through the platform — one commission per payment. Payments are opening soon; no money is taken today.", "استاد plans اختیاری ہیں: Starter، Pro (Pro بیج) اور Premium (Premium بیج) ماہانہ — موجودہ قیمتیں اس صفحے پر ایڈمن ترتیبات سے لائیو نظر آتی ہیں؛ مفت plan مفت رہے گا۔ ادائیگیاں کھلنے پر پلیٹ فارم سے ادا شدہ اسباق پر ایک ہی مارکیٹ کمیشن لگے گا — فی ادائیگی ایک کمیشن۔ ادائیگیاں جلد کھل رہی ہیں؛ آج کوئی رقم نہیں لی جاتی۔", "خطط المعلم اختيارية: Starter وPro (شارة Pro) وPremium (شارة Premium) شهريًا — تظهر الأسعار الحالية مباشرة في هذه الصفحة من إعدادات المشرف؛ وتبقى الخطة المجانية مجانية. عند فتح المدفوعات، تُطبق عمولة سوق واحدة على الدروس المدفوعة عبر المنصة — عمولة واحدة لكل دفعة. المدفوعات تُفتح قريبًا؛ ولا يُؤخذ أي مال اليوم.", "教师计划为可选：Starter、Pro（Pro 徽章）和 Premium（Premium 徽章）按月计费——当前价格在本页按管理员设置实时显示；免费计划保持免费。付款开放后，通过平台支付的课程收取单一市场佣金——每笔付款一次佣金。付款即将开放；今天不收取任何款项。", "Pelan tutor adalah pilihan: Starter, Pro (lencana Pro) dan Premium (lencana Premium) sebulan — harga semasa ditunjukkan secara langsung di halaman ini daripada tetapan admin; pelan percuma kekal percuma. Apabila pembayaran dibuka, komisen pasaran tunggal dikenakan ke atas pelajaran yang dibayar melalui platform — satu komisen setiap pembayaran. Bayaran akan dibuka tidak lama lagi; tiada wang diambil hari ini."],
  ["Payments","ادائیگیاں","المدفوعات","付款","Pembayaran"],
  ["First, match to your search: subject, level, lesson language, mode, place, budget and availability. Then verified checks — a blue Verified badge means identity and qualification were both checked by admin.","پہلے آپ کی تلاش سے مطابقت: مضمون، درجہ، سبق کی زبان، طریقہ، جگہ، بجٹ اور دستیابی۔ پھر تصدیقی جانچ — نیلے Verified بیج کا مطلب ہے شناخت اور اہلیت دونوں ایڈمن نے جانچی ہیں۔","أولًا، التطابق مع بحثك: المادة والمستوى ولغة الدرس والطريقة والمكان والميزانية والتوفر. ثم فحوص التحقق — شارة Verified الزرقاء تعني أن المشرف فحص الهوية والمؤهلات معًا.","首先与您的搜索匹配：科目、级别、授课语言、方式、地点、预算和可用时间。然后是验证审核——蓝色 Verified 徽章表示身份和资质均已由管理员审核。","Pertama, padanan dengan carian anda: subjek, tahap, bahasa pelajaran, mod, tempat, bajet dan ketersediaan. Kemudian semakan pengesahan — lencana Verified biru bermaksud identiti dan kelayakan kedua-duanya disemak admin."],
  ["Complete profiles rank better: photo, headline, bio, subjects, languages, rate, experience and availability. Ratings come only from completed lessons.","مکمل پروفائل بہتر درجہ پاتے ہیں: تصویر، سرخی، تعارف، مضامین، زبانیں، فیس، تجربہ اور دستیابی۔ درجہ بندی صرف مکمل اسباق سے آتی ہے۔","الملفات المكتملة تتصدر بشكل أفضل: الصورة والعنوان والنبذة والمواد واللغات والسعر والخبرة والتوفر. التقييمات تأتي فقط من دروس مكتملة.","资料完整的排名更好：照片、标题、简介、科目、语言、收费、经验和可用时间。评分仅来自已完成的课程。","Profil lengkap mendapat kedudukan lebih baik: foto, tajuk, bio, subjek, bahasa, kadar, pengalaman dan ketersediaan. Penilaian hanya dari pelajaran yang selesai."],
  ["Featured listings are sponsored, always labelled “Featured / Promoted”, and still must be approved and relevant. Paying never buys the Verified badge, reviews, or a guaranteed top place — there is no pure pay-to-rank.","Featured فہرستیں اشتہاری ہیں، ہمیشہ “Featured / Promoted” لیبل کے ساتھ، اور پھر بھی منظور شدہ اور موزوں ہونا لازم ہے۔ ادائیگی سے کبھی Verified بیج، جائزے یا پکی پہلی جگہ نہیں ملتی — صرف ادائیگی سے درجہ نہیں ملتا۔","القوائم المميزة مدعومة، ومُعلَّمة دائمًا بـ “Featured / Promoted”، ويجب أن تكون معتمدة وذات صلة. الدفع لا يشتري أبدًا شارة Verified أو التقييمات أو مكانًا أول مضمونًا — لا يوجد ترتيب بالدفع فقط.","Featured 列表为赞助内容，始终标明 “Featured / Promoted”，且仍须获批并相关。付费绝不能买到 Verified 徽章、评价或保证的靠前位置——不存在纯付费排名。","Penyenaraian Featured ditaja, sentiasa berlabel “Featured / Promoted”, dan masih mesti diluluskan dan relevan. Bayaran tidak pernah membeli lencana Verified, ulasan, atau tempat teratas yang dijamin — tiada kedudukan semata-mata kerana bayaran."],
  ["Create your account","اپنا اکاؤنٹ بنائیں","أنشئ حسابك","创建您的账户","Buat akaun anda"],
  ["Step 1: tell us who you are — student, tutor, institute, or guardian/parent — and add your email and password.","مرحلہ 1: بتائیں آپ کون ہیں — طالب علم، استاد، ادارہ، یا سرپرست/والدین — اور اپنا ای میل و پاس ورڈ شامل کریں۔","الخطوة 1: أخبرنا من أنت — طالب أو معلم أو معهد أو ولي أمر — وأضف بريدك وكلمة المرور.","第 1 步：告诉我们您的身份——学生、导师、机构或监护人/家长——并填写邮箱和密码。","Langkah 1: beritahu kami siapa anda — pelajar, tutor, institut, atau penjaga/ibu bapa — dan tambah e-mel serta kata laluan anda."],
  ["Step 2: your country, time zone, city, name and contact number. Your contact number is private: only you and admin can see it, never the public.","مرحلہ 2: آپ کا ملک، وقت کا زون، شہر، نام اور رابطہ نمبر۔ آپ کا رابطہ نمبر نجی ہے: صرف آپ اور ایڈمن دیکھ سکتے ہیں، عوام کبھی نہیں۔","الخطوة 2: دولتك ومنطقتك الزمنية ومدينتك واسمك ورقم اتصالك. رقم اتصالك خاص: تراه أنت والمشرف فقط، ولا يراه الجمهور أبدًا.","第 2 步：您的国家、时区、城市、姓名和联系号码。联系号码保密：只有您和管理员可见，公众永不可见。","Langkah 2: negara, zon masa, bandar, nama dan nombor hubungan anda. Nombor hubungan anda peribadi: hanya anda dan admin boleh melihatnya, tidak sekali-kali orang awam."],
  ["A child's learning is managed by a parent or guardian. No identity document or card is asked for at signup.","بچے کی تعلیم والدین یا سرپرست کے زیر انتظام ہوتی ہے۔ سائن اپ پر شناختی کاغذ یا کارڈ نہیں مانگا جاتا۔","تعلم الطفل يديره ولي أمر أو وصي. لا يُطلب مستند هوية أو بطاقة عند التسجيل.","孩子的学习由家长或监护人管理。注册时不索取身份证件或卡片。","Pembelajaran kanak-kanak diurus oleh ibu bapa atau penjaga. Tiada dokumen identiti atau kad diminta semasa daftar."],
  ["Resource store","وسیلہ اسٹور","متجر الموارد","资源商店","Kedai sumber"],
  ["Approved worksheets, notes and learning packs from ChooseMyTutor tutors and institutes. Every resource is checked by admin before it appears here.","ChooseMyTutor استادوں اور اداروں کی منظور شدہ ورک شیٹس، نوٹس اور تعلیمی پیک۔ ہر وسیلہ یہاں ظاہر ہونے سے پہلے ایڈمن جانچتا ہے۔","أوراق عمل وملاحظات وحزم تعلم معتمدة من معلمي ومعاهد ChooseMyTutor. يفحص المشرف كل مورد قبل ظهوره هنا.","来自 ChooseMyTutor 导师和机构的获批练习册、笔记和学习包。每项资源出现在此之前都经管理员审核。","Lembaran kerja, nota dan pek pembelajaran diluluskan daripada tutor dan institut ChooseMyTutor. Setiap sumber disemak admin sebelum muncul di sini."],
  ["Free resources download straight away after login. Paid resources: payments are currently OFF, so claiming one only records your interest — no money is taken and the file unlocks when payments open.","مفت وسائل لاگ ان کے بعد فوراً ڈاؤن لوڈ ہوتے ہیں۔ ادا شدہ وسائل: ادائیگیاں فی الحال بند ہیں، اس لیے دعویٰ صرف آپ کی دلچسپی درج کرتا ہے — کوئی رقم نہیں لی جاتی اور فائل ادائیگیاں کھلنے پر کھلے گی۔","تُحمَّل الموارد المجانية فورًا بعد تسجيل الدخول. الموارد المدفوعة: المدفوعات متوقفة حاليًا، فالمطالبة بها تسجل اهتمامك فقط — لا يُؤخذ أي مال ويُفتح الملف عند فتح المدفوعات.","免费资源登录后可立即下载。付费资源：付款目前关闭，因此申领仅记录您的兴趣——不收取任何款项，文件将在付款开放时解锁。","Sumber percuma dimuat turun serta-merta selepas log masuk. Sumber berbayar: pembayaran kini DITUTUP, jadi menuntutnya hanya merekodkan minat anda — tiada wang diambil dan fail dibuka apabila pembayaran dibuka."],
  ["If no resource is approved yet, this store stays honestly empty.","اگر ابھی کوئی وسیلہ منظور نہیں تو یہ اسٹور ایمانداری سے خالی رہے گا۔","إذا لم يُعتمد أي مورد بعد، يبقى هذا المتجر فارغًا بصدق.","如果尚无资源获批，此商店将如实保持空白。","Jika tiada sumber diluluskan lagi, kedai ini kekal kosong dengan jujur."],
  ["Every subject is a real page with live counts of approved tutors, approved institutes and open jobs. Zero means none yet — nothing is invented.","ہر مضمون ایک حقیقی صفحہ ہے جس میں منظور شدہ استادوں، منظور شدہ اداروں اور کھلی نوکریوں کی تازہ تعداد ہے۔ صفر کا مطلب ابھی کوئی نہیں — کچھ ایجاد نہیں کیا جاتا۔","كل مادة صفحة حقيقية بأعداد حية للمعلمين المعتمدين والمعاهد المعتمدة والوظائف المفتوحة. الصفر يعني لا شيء بعد — لا يُخترع شيء.","每个科目都是真实页面，显示获批导师、获批机构和开放职位的实时数量。零表示尚无——不会编造。","Setiap subjek ialah halaman sebenar dengan kiraan langsung tutor diluluskan, institut diluluskan dan kerja terbuka. Sifar bermaksud belum ada — tiada apa direka."],
  ["Identity checks and qualification checks are different and are always labelled separately. A blue Verified badge is given only when both are completed.","شناخت کی جانچ اور اہلیت کی جانچ الگ ہیں اور ہمیشہ الگ لیبل ہوتی ہیں۔ نیلا Verified بیج صرف دونوں مکمل ہونے پر ملتا ہے۔","فحوص الهوية وفحوص المؤهلات مختلفة وتُعلَّم دائمًا بشكل منفصل. تُمنح شارة Verified الزرقاء فقط عند اكتمال كليهما.","身份审核和资质审核不同，始终分别标明。只有两者都完成时才授予蓝色 Verified 徽章。","Semakan identiti dan semakan kelayakan berbeza dan sentiasa dilabel berasingan. Lencana Verified biru diberi hanya apabila kedua-duanya selesai."],
  ["Children's learning is managed by a parent or guardian, with no public child contact details. Contact numbers stay private, messages stay within ChooseMyTutor, and blocking and reporting are built in.","بچوں کی تعلیم والدین یا سرپرست کے زیر انتظام ہے، بچوں کے رابطہ تفصیلات عوامی نہیں۔ رابطہ نمبر نجی رہتے ہیں، پیغامات ChooseMyTutor کے اندر رہتے ہیں، اور بلاک و رپورٹ شامل ہیں۔","تعلم الأطفال يديره ولي أمر أو وصي، دون تفاصيل اتصال عامة للأطفال. تبقى أرقام الاتصال خاصة، والرسائل داخل ChooseMyTutor، والحظر والإبلاغ مدمجان.","儿童学习由家长或监护人管理，不公开儿童联系方式。联系号码保密，消息保留在 ChooseMyTutor 内，并内置拉黑和举报功能。","Pembelajaran kanak-kanak diurus oleh ibu bapa atau penjaga, tanpa butiran hubungan kanak-kanak awam. Nombor hubungan kekal peribadi, mesej kekal dalam ChooseMyTutor, dan sekat serta lapor terbina dalam."],
  ["Never send identity documents, passwords or payment to anyone claiming to register you for ChooseMyTutor through chat, email or social media.","چیٹ، ای میل یا سوشل میڈیا سے ChooseMyTutor میں درج کرنے کا دعویٰ کرنے والے کسی کو شناختی کاغذات، پاس ورڈ یا ادائیگی کبھی نہ بھیجیں۔","لا ترسل أبدًا مستندات هوية أو كلمات مرور أو دفعًا لأي شخص يدعي تسجيلك في ChooseMyTutor عبر الدردشة أو البريد أو وسائل التواصل.","切勿向任何声称通过聊天、邮件或社交媒体为您注册 ChooseMyTutor 的人发送身份证件、密码或付款。","Jangan sekali-kali hantar dokumen identiti, kata laluan atau bayaran kepada sesiapa yang mendakwa mendaftarkan anda untuk ChooseMyTutor melalui sembang, e-mel atau media sosial."],
  ["Browse approved tutor profiles without an account. Start with a subject and Online lessons; home tuition opens only when the admin switches it on.","اکاؤنٹ کے بغیر منظور شدہ استاد پروفائل دیکھیں۔ مضمون اور آن لائن اسباق سے شروع کریں؛ گھر ٹیوشن صرف ایڈمن کے فعال کرنے پر کھلے گی۔","تصفح ملفات المعلمين المعتمدين دون حساب. ابدأ بمادة ودروس عبر الإنترنت؛ الدروس المنزلية تُفتح فقط عندما يفعّلها المشرف.","无需账户即可浏览获批导师资料。从科目和在线课程开始；上门辅导仅在管理员开启时开放。","Layari profil tutor diluluskan tanpa akaun. Mulakan dengan subjek dan pelajaran Dalam talian; tuisyen di rumah dibuka hanya apabila admin menghidupkannya."],
  ["Filter by level, lesson language, country, city, budget, availability and completed checks. A blue Verified badge means identity and qualification were both checked; each check is labelled separately.","درجہ، سبق کی زبان، ملک، شہر، بجٹ، دستیابی اور مکمل جانچ کے مطابق چھانٹیں۔ نیلے Verified بیج کا مطلب شناخت اور اہلیت دونوں جانچی گئی ہیں؛ ہر جانچ الگ لیبل ہے۔","صفِّ حسب المستوى ولغة الدرس والدولة والمدينة والميزانية والتوفر والفحوص المكتملة. شارة Verified الزرقاء تعني فحص الهوية والمؤهلات معًا؛ وكل فحص مُعلَّم بشكل منفصل.","按级别、授课语言、国家、城市、预算、可用时间和已完成审核筛选。蓝色 Verified 徽章表示身份和资质均已审核；每项审核分别标明。","Tapis mengikut tahap, bahasa pelajaran, negara, bandar, bajet, ketersediaan dan semakan selesai. Lencana Verified biru bermaksud identiti dan kelayakan kedua-duanya disemak; setiap semakan dilabel berasingan."],
  ["Only real, approved profiles are listed — if none match yet, post a requirement and tutors can send you offers.","صرف حقیقی، منظور شدہ پروفائل درج ہیں — اگر ابھی کوئی موزوں نہیں تو ضرورت شائع کریں اور استاد آپ کو پیشکش بھیج سکتے ہیں۔","تُدرج الملفات الحقيقية المعتمدة فقط — إذا لم يتطابق أي منها بعد، انشر متطلبًا ويمكن للمعلمين إرسال عروض لك.","仅列出真实获批的资料——如果尚无匹配，请发布需求，导师可向您报价。","Hanya profil sebenar yang diluluskan disenaraikan — jika tiada yang sepadan lagi, siarkan keperluan dan tutor boleh menghantar tawaran kepada anda."],
  ["Post a requirement instead","اس کے بجائے ضرورت شائع کریں","انشر متطلبًا بدلًا من ذلك","改为发布需求","Siarkan keperluan sebaliknya"],
  ["ChooseMyTutor connects learners with independent tutors and institutes worldwide — Quran and Islamic studies, school and college subjects, IT and software, languages and skills.","ChooseMyTutor سیکھنے والوں کو دنیا بھر کے آزاد استادوں اور اداروں سے جوڑتا ہے — قرآن و اسلامی مطالعہ، اسکول و کالج مضامین، IT و سافٹ ویئر، زبانیں اور مہارتیں۔","يربط ChooseMyTutor المتعلمين بمعلمين مستقلين ومعاهد حول العالم — القرآن والدراسات الإسلامية ومواد المدرسة والكلية وتقنية المعلومات والبرمجيات واللغات والمهارات.","ChooseMyTutor 将学员与全球独立导师和机构连接——古兰经与伊斯兰研究、学校和大学科目、IT 与软件、语言和技能。","ChooseMyTutor menghubungkan pelajar dengan tutor bebas dan institut di seluruh dunia — Quran dan pengajian Islam, subjek sekolah dan kolej, IT dan perisian, bahasa dan kemahiran."],
  ["Search by subject, compare approved profiles with clearly labelled identity and qualification checks, post a requirement and compare tutor offers, and book lessons in your own time zone. Contact numbers stay private; you message within ChooseMyTutor.","مضمون کے مطابق تلاش کریں، واضح لیبل شدہ شناخت و اہلیت جانچ والے منظور شدہ پروفائل کا موازنہ کریں، ضرورت شائع کر کے استاد پیشکشوں کا موازنہ کریں، اور اپنے وقت کے مطابق اسباق بک کریں۔ رابطہ نمبر نجی رہتے ہیں؛ پیغام ChooseMyTutor کے اندر ہوتا ہے۔","ابحث حسب المادة، وقارن الملفات المعتمدة ذات فحوص الهوية والمؤهلات المُعلَّمة بوضوح، وانشر متطلبًا وقارن عروض المعلمين، واحجز دروسًا في منطقتك الزمنية. تبقى أرقام الاتصال خاصة؛ وتراسل داخل ChooseMyTutor.","按科目搜索，比较带有明确身份和资质审核标签的获批资料，发布需求并比较导师报价，按自己的时区预订课程。联系号码保密；在 ChooseMyTutor 内发消息。","Cari mengikut subjek, bandingkan profil diluluskan dengan semakan identiti dan kelayakan berlabel jelas, siarkan keperluan dan bandingkan tawaran tutor, dan tempah pelajaran dalam zon masa anda. Nombor hubungan kekal peribadi; anda bermesej dalam ChooseMyTutor."],
  ["Payments are opening soon — no money is taken on this site today.","ادائیگیاں جلد کھل رہی ہیں — آج اس سائٹ پر کوئی رقم نہیں لی جاتی۔","المدفوعات تُفتح قريبًا — لا يُؤخذ أي مال على هذا الموقع اليوم.","付款即将开放——今天本网站不收取任何款项。","Pembayaran akan dibuka tidak lama lagi — tiada wang diambil di laman ini hari ini."],
  /* (3) phase1 plan-card static copy (never in t()) */
  ["Prices below read live from admin settings. Buying is OFF until payments open and the owner approves live charges — admin can grant Premium manually today. Plans renew monthly, can be cancelled any time before renewal, and access continues until the paid period expires; no plan auto-charges while payments are OFF.","نیچے قیمتیں ایڈمن ترتیبات سے براہ راست آتی ہیں۔ خریداری بند ہے جب تک ادائیگیاں کھلیں اور مالک اصل چارج منظور کرے — ایڈمن آج Premium دستی طور پر دے سکتا ہے۔ Plans ماہانہ تجدید ہوتے ہیں، تجدید سے پہلے کسی بھی وقت منسوخ ہو سکتے ہیں، اور رسائی ادا شدہ مدت ختم ہونے تک جاری رہتی ہے؛ ادائیگیاں بند ہونے تک کوئی plan خودکار چارج نہیں کرتا۔","الأسعار أدناه تُقرأ مباشرة من إعدادات المشرف. الشراء متوقف حتى تُفتح المدفوعات ويوافق المالك على الرسوم الفعلية — يمكن للمشرف منح Premium يدويًا اليوم. تتجدد الخطط شهريًا، ويمكن إلغاؤها في أي وقت قبل التجديد، ويستمر الوصول حتى انتهاء الفترة المدفوعة؛ ولا تفرض أي خطة رسمًا تلقائيًا ما دامت المدفوعات متوقفة.","以下价格实时读取自管理员设置。购买处于关闭状态，直到付款开放且所有者批准实际收费——管理员今天可手动授予 Premium。计划按月续订，可在续订前随时取消，访问持续到付费期结束；付款关闭期间任何计划都不会自动收费。","Harga di bawah dibaca langsung dari tetapan admin. Pembelian DITUTUP sehingga pembayaran dibuka dan pemilik meluluskan caj sebenar — admin boleh memberi Premium secara manual hari ini. Pelan diperbaharui setiap bulan, boleh dibatalkan pada bila-bila masa sebelum pembaharuan, dan akses berterusan sehingga tempoh berbayar tamat; tiada pelan mengenakan caj automatik selagi pembayaran DITUTUP."],
  ["Student Premium","اسٹوڈنٹ پریمیم","بريميوم الطالب","学生高级版","Premium Pelajar"],
  ["Teacher Starter","استاد Starter","Starter للمعلم","教师 Starter","Starter Tutor"],
  ["Teacher Pro","استاد Pro","Pro للمعلم","教师 Pro","Pro Tutor"],
  ["Teacher Premium","استاد Premium","Premium للمعلم","教师 Premium","Premium Guru"],
  ["Priority tutor matching and earlier access to new tutors","ترجیحی استاد مطابقت اور نئے استادوں تک جلد رسائی","مطابقة معلم ذات أولوية ووصول أبكر إلى معلمين جدد","优先匹配导师并更早接触新导师","Padanan tutor keutamaan dan akses lebih awal kepada tutor baharu"],
  ["Featured requirement shown to more tutors","Featured ضرورت زیادہ استادوں کو دکھائی جاتی ہے","يُعرض المتطلب المميز لمعلمين أكثر","Featured 需求会展示给更多导师","Keperluan Featured ditunjukkan kepada lebih ramai tutor"],
  ["Premium badge on your profile","آپ کے پروفائل پر Premium بیج","شارة Premium على ملفك","您资料上的 Premium 徽章","Lencana Premium pada profil anda"],
  ["Cancel any time; access until period expiry","کسی بھی وقت منسوخ کریں؛ مدت ختم ہونے تک رسائی","إلغاء في أي وقت؛ الوصول حتى انتهاء الفترة","随时取消；访问至期满","Batal pada bila-bila masa; akses sehingga tempoh tamat"],
  ["25% lead-credit discount, no badge, standard search listing (no ranking benefit)","لیڈ کریڈٹ پر 25% رعایت، بیج نہیں، معیاری تلاش فہرست (درجہ فائدہ نہیں)","خصم 25% على أرصدة العملاء المحتملين، دون شارة، إدراج بحث قياسي (دون فائدة ترتيب)","线索积分 25% 折扣、无徽章、标准搜索列表（无排名优势）","Diskaun kredit petunjuk 25%, tiada lencana, penyenaraian carian standard (tiada faedah kedudukan)"],
  ["Everything in Starter","Starter کی سب سہولتیں","كل ما في Starter","Starter 的全部权益","Semua dalam Starter"],
  ["Premium badge + 50% lead-credit discount (no search-ranking benefit)","Premium بیج + لیڈ کریڈٹ پر 50% رعایت (تلاش درجہ فائدہ نہیں)","شارة Premium + خصم 50% على أرصدة العملاء المحتملين (دون فائدة ترتيب بحث)","Premium 徽章 + 线索积分 50% 折扣（无搜索排名优势）","Lencana Premium + diskaun kredit petunjuk 50% (tiada faedah kedudukan carian)"],
  ["Everything in Pro","Pro کی سب سہولتیں","كل ما في Pro","Pro 的全部权益","Semua dalam Pro"],
  ["Premium badge + 50% lead-credit discount + 50% promotion (Featured) discount + priority support (no search-ranking benefit)","Premium بیج + لیڈ کریڈٹ پر 50% رعایت + پروموشن (Featured) پر 50% رعایت + ترجیحی سپورٹ (تلاش درجہ فائدہ نہیں)","شارة Premium + خصم 50% على أرصدة العملاء المحتملين + خصم 50% على الترويج (Featured) + دعم ذو أولوية (دون فائدة ترتيب بحث)","Premium 徽章 + 线索积分 50% 折扣 + 推广（Featured）50% 折扣 + 优先支持（无搜索排名优势）","Lencana Premium + diskaun kredit petunjuk 50% + diskaun promosi (Featured) 50% + sokongan keutamaan (tiada faedah kedudukan carian)"],
  ["Payments opening soon","ادائیگیاں جلد کھل رہی ہیں","المدفوعات تُفتح قريبًا","付款即将开放","Pembayaran akan dibuka tidak lama lagi"],
  ["Bank transfer","بینک ٹرانسفر","التحويل البنكي","银行转账","Pindahan bank"],
  ["International cards","بین الاقوامی کارڈ","البطاقات الدولية","国际卡","Kad antarabangsa"],
  /* (4) notification title/body statics (DB-generated, frontend-rendered) */
  ["A class session was cancelled","کلاس سیشن منسوخ ہو گیا","أُلغيت جلسة فصل","一节班级课程已取消","Sesi kelas dibatalkan"],
  ["A coordinator assignment expired before you confirmed it.","کوآرڈینیٹر تفویض آپ کی تصدیق سے پہلے ختم ہو گئی۔","انتهت مهمة منسق قبل تأكيدك لها.","一项协调员指派在您确认前已过期。","Tugasan penyelaras tamat tempoh sebelum anda mengesahkannya."],
  ["A coordinator assignment expired without tutor confirmation.","کوآرڈینیٹر تفویض استاد تصدیق کے بغیر ختم ہو گئی۔","انتهت مهمة منسق دون تأكيد المعلم.","一项协调员指派因导师未确认而过期。","Tugasan penyelaras tamat tempoh tanpa pengesahan tutor."],
  ["A coordinator assignment expired without tutor confirmation; please reassign.","کوآرڈینیٹر تفویض استاد تصدیق کے بغیر ختم ہو گئی؛ دوبارہ تفویض کریں۔","انتهت مهمة منسق دون تأكيد المعلم؛ يرجى إعادة التعيين.","一项协调员指派因导师未确认而过期；请重新指派。","Tugasan penyelaras tamat tempoh tanpa pengesahan tutor; sila tugaskan semula."],
  ["A coordinator assignment was accepted and scheduled.","کوآرڈینیٹر تفویض قبول ہو کر مقرر ہو گئی۔","قُبلت مهمة منسق وجُدولت.","一项协调员指派已被接受并安排。","Tugasan penyelaras diterima dan dijadualkan."],
  ["A coordinator assignment was cancelled.","کوآرڈینیٹر تفویض منسوخ ہو گئی۔","أُلغيت مهمة منسق.","一项协调员指派已取消。","Tugasan penyelaras dibatalkan."],
  ["A coordinator assignment was withdrawn and given to another tutor.","کوآرڈینیٹر تفویض واپس لے کر دوسرے استاد کو دی گئی۔","سُحبت مهمة منسق وأُعطيت لمعلم آخر.","一项协调员指派已撤回并交给另一位导师。","Tugasan penyelaras ditarik balik dan diberi kepada tutor lain."],
  ["A learner requested a lesson.","ایک سیکھنے والے نے سبق کی درخواست کی۔","طلب متعلم درسًا.","一位学员申请了一节课。","Seorang pelajar meminta pelajaran."],
  ["A learner reviewed your lesson.","ایک سیکھنے والے نے آپ کے سبق کا جائزہ دیا۔","قيّم متعلم درسك.","一位学员评价了您的课程。","Seorang pelajar mengulas pelajaran anda."],
  ["A new progress report was published.","نئی پیش رفت رپورٹ شائع ہوئی۔","نُشر تقرير تقدم جديد.","一份新的进度报告已发布。","Laporan kemajuan baharu diterbitkan."],
  ["A new requirement was submitted for moderation.","نئی ضرورت جائزے کے لیے جمع ہوئی۔","قُدّم متطلب جديد للإشراف.","一项新需求已提交审核。","Keperluan baharu dihantar untuk penyederhanaan."],
  ["A reposted requirement was submitted for moderation.","دوبارہ شائع ضرورت جائزے کے لیے جمع ہوئی۔","قُدّم متطلب مُعاد نشره للإشراف.","一项重新发布的需求已提交审核。","Keperluan yang disiarkan semula dihantar untuk penyederhanaan."],
  ["A requirement was submitted for moderation.","ایک ضرورت جائزے کے لیے جمع ہوئی۔","قُدّم متطلب للإشراف.","一项需求已提交审核。","Keperluan dihantar untuk penyederhanaan."],
  ["A requirement you offered on was edited by its owner and is being reviewed again. Your offer stays submitted.","جس ضرورت پر آپ نے پیشکش دی تھی مالک نے اس میں تبدیلی کی اور دوبارہ جائزہ ہو رہا ہے۔ آپ کی پیشکش جمع رہے گی۔","عدّل المالك متطلبًا قدمت عليه عرضًا ويجري مراجعته مجددًا. يبقى عرضك مقدمًا.","您报价的需求已被发布者编辑，正在重新审核。您的报价保持提交状态。","Keperluan yang anda tawarkan telah disunting pemiliknya dan sedang disemak semula. Tawaran anda kekal dihantar."],
  ["A requirement you offered on was not approved after review and is closed to new offers.","جس ضرورت پر آپ نے پیشکش دی تھی جائزے کے بعد منظور نہیں ہوئی اور نئی پیشکشوں کے لیے بند ہے۔","لم يُعتمد متطلب قدمت عليه عرضًا بعد المراجعة وأُغلق أمام عروض جديدة.","您报价的需求经审核未获批准，已关闭新报价。","Keperluan yang anda tawarkan tidak diluluskan selepas semakan dan ditutup untuk tawaran baharu."],
  ["A seat opened in your class","آپ کی کلاس میں نشست کھلی","فُتح مقعد في فصلك","您的班级有座位空出","Tempat dibuka dalam kelas anda"],
  ["A team member accepted an applicant on your organisation job. The lesson is scheduled; no payment has been taken.","ٹیم رکن نے آپ کی تنظیم کی نوکری پر درخواست گزار قبول کیا۔ سبق مقرر ہے؛ کوئی ادائیگی نہیں لی گئی۔","قبل عضو فريق متقدمًا على وظيفة منظمتك. الدرس مجدول؛ ولم يُؤخذ أي دفع.","团队成员接受了您机构职位的一名申请者。课程已安排；未收取任何付款。","Ahli pasukan menerima pemohon pada kerja organisasi anda. Pelajaran dijadualkan; tiada bayaran diambil."],
  ["A team member declined an applicant on your organisation job. The job stays open for other applicants.","ٹیم رکن نے آپ کی تنظیم کی نوکری پر درخواست گزار مسترد کیا۔ نوکری دیگر درخواست گزاروں کے لیے کھلی ہے۔","رفض عضو فريق متقدمًا على وظيفة منظمتك. تبقى الوظيفة مفتوحة لمتقدمين آخرين.","团队成员拒绝了您机构职位的一名申请者。该职位对其他申请者保持开放。","Ahli pasukan menolak pemohon pada kerja organisasi anda. Kerja kekal terbuka untuk pemohon lain."],
  ["A team member messaged an applicant on your organisation job.","ٹیم رکن نے آپ کی تنظیم کی نوکری کے درخواست گزار کو پیغام بھیجا۔","راسل عضو فريق متقدمًا على وظيفة منظمتك.","团队成员向您机构职位的一名申请者发送了消息。","Ahli pasukan menghantar mesej kepada pemohon pada kerja organisasi anda."],
  ["A tutor declined a coordinator assignment; please reassign.","استاد نے کوآرڈینیٹر تفویض مسترد کی؛ دوبارہ تفویض کریں۔","رفض معلم مهمة منسق؛ يرجى إعادة التعيين.","一位导师拒绝了协调员指派；请重新指派。","Tutor menolak tugasan penyelaras; sila tugaskan semula."],
  ["A tutor has been assigned to you","آپ کو استاد تفویض ہوا","عُيّن لك معلم","已为您指派导师","Tutor telah ditugaskan kepada anda"],
  ["A weekly lesson series is active again.","ہفتہ وار سبق سیریز دوبارہ فعال ہے۔","سلسلة دروس أسبوعية نشطة مجددًا.","一个每周课程系列已重新激活。","Siri pelajaran mingguan aktif semula."],
  ["A weekly lesson series is paused. Future lessons are on hold.","ہفتہ وار سبق سیریز روکی گئی۔ آئندہ اسباق موقوف ہیں۔","سلسلة دروس أسبوعية متوقفة مؤقتًا. الدروس المستقبلية معلقة.","一个每周课程系列已暂停。未来课程暂缓。","Siri pelajaran mingguan dijeda. Pelajaran akan datang ditangguhkan."],
  ["A weekly lesson series was cancelled. Past lessons are unchanged.","ہفتہ وار سبق سیریز منسوخ ہوئی۔ گزشتہ اسباق برقرار ہیں۔","أُلغيت سلسلة دروس أسبوعية. الدروس الماضية دون تغيير.","一个每周课程系列已取消。过去的课程不变。","Siri pelajaran mingguan dibatalkan. Pelajaran lepas tidak berubah."],
  ["Account suspended: repeat-infringer policy (draft)","اکاؤنٹ معطل: بار بار خلاف ورزی پالیسی (مسودہ)","الحساب موقوف: سياسة المخالف المتكرر (مسودة)","账户已暂停：重复侵权政策（草案）","Akaun digantung: polisi pesalah berulang (draf)"],
  ["An employer invited you to an interview inside ChooseMyTutor. Open My interviews to accept or decline.","آجر نے ChooseMyTutor کے اندر انٹرویو کی دعوت دی۔ قبول یا مسترد کرنے کے لیے میرے انٹرویو کھولیں۔","دعاك صاحب عمل إلى مقابلة داخل ChooseMyTutor. افتح مقابلاتي للقبول أو الرفض.","雇主邀请您在 ChooseMyTutor 内面试。打开“我的面试”以接受或拒绝。","Majikan menjemput anda ke temu duga dalam ChooseMyTutor. Buka Temu duga saya untuk menerima atau menolak."],
  ["Applicant accepted by your team","درخواست گزار آپ کی ٹیم نے قبول کیا","قبل فريقك المتقدم","申请者已被您的团队接受","Pemohon diterima oleh pasukan anda"],
  ["Applicant declined by your team","درخواست گزار آپ کی ٹیم نے مسترد کیا","رفض فريقك المتقدم","申请者已被您的团队拒绝","Pemohon ditolak oleh pasukan anda"],
  ["Application update","درخواست تازہ کاری","تحديث الطلب","申请更新","Kemas kini permohonan"],
  ["Assignment cancelled","تفویض منسوخ","أُلغيت المهمة","指派已取消","Tugasan dibatalkan"],
  ["Assignment expired","تفویض ختم","انتهت المهمة","指派已过期","Tugasan tamat tempoh"],
  ["Assignment withdrawn","تفویض واپس لی گئی","سُحبت المهمة","指派已撤回","Tugasan ditarik balik"],
  ["Attendance corrected","حاضری درست کی گئی","صُحح الحضور","出勤已更正","Kehadiran dibetulkan"],
  ["Attendance for a past lesson was corrected. See your attendance history.","گزشتہ سبق کی حاضری درست کی گئی۔ اپنی حاضری تاریخ دیکھیں۔","صُحح حضور درس سابق. اطّلع على سجل حضورك.","过去一节课的出勤已更正。查看您的出勤记录。","Kehadiran pelajaran lepas dibetulkan. Lihat sejarah kehadiran anda."],
  ["Booking requested","بکنگ درخواست بھیجی گئی","طُلب الحجز","预订已申请","Tempahan diminta"],
  ["Bookings flagged: suspended participant","بکنگ نشان زد: معطل شریک","حجوزات مُعلَّمة: مشارك موقوف","预订已标记：参与者被暂停","Tempahan ditanda: peserta digantung"],
  ["CEO decision approved and applied","CEO فیصلہ منظور اور لاگو","قُبل قرار الرئيس التنفيذي وطُبّق","CEO 决定已批准并执行","Keputusan CEO diluluskan dan dilaksanakan"],
  ["CEO decision awaiting approval","CEO فیصلہ منظوری کا منتظر","قرار الرئيس التنفيذي بانتظار الموافقة","CEO 决定等待批准","Keputusan CEO menunggu kelulusan"],
  ["CEO decision rejected","CEO فیصلہ مسترد","رُفض قرار الرئيس التنفيذي","CEO 决定已拒绝","Keputusan CEO ditolak"],
  ["Cancellation fee waived","منسوخی فیس معاف","أُعفي رسم الإلغاء","取消费已免除","Yuran pembatalan diketepikan"],
  ["Class enrollment renewed (record only)","کلاس داخلہ تجدید (صرف ریکارڈ)","جُدد التسجيل في الفصل (سجل فقط)","班级报名已续期（仅记录）","Pendaftaran kelas diperbaharui (rekod sahaja)"],
  ["Coordinator assignment: please accept or decline","کوآرڈینیٹر تفویض: قبول یا مسترد کریں","مهمة منسق: يرجى القبول أو الرفض","协调员指派：请接受或拒绝","Tugasan penyelaras: sila terima atau tolak"],
  ["Copyright report on your resource","آپ کے وسیلے پر کاپی رائٹ رپورٹ","بلاغ حقوق نشر عن موردك","关于您资源的版权报告","Laporan hak cipta pada sumber anda"],
  ["Counter-notice decision","جوابی نوٹس فیصلہ","قرار الإشعار المضاد","反通知决定","Keputusan notis balas"],
  ["Course request acknowledged","کورس درخواست تسلیم شدہ","أُقرّ طلب الدورة","课程申请已确认","Permintaan kursus diakui"],
  ["Course request declined","کورس درخواست مسترد","رُفض طلب الدورة","课程申请已拒绝","Permintaan kursus ditolak"],
  ["Free credits expired","مفت کریڈٹ ختم","انتهت الأرصدة المجانية","免费积分已过期","Kredit percuma tamat tempoh"],
  ["Free credits expiring soon","مفت کریڈٹ جلد ختم","الأرصدة المجانية تنتهي قريبًا","免费积分即将过期","Kredit percuma akan tamat tempoh"],
  ["Homework feedback received","ہوم ورک رائے موصول","وصلت ملاحظات الواجب","已收到作业反馈","Maklum balas kerja rumah diterima"],
  ["Homework submitted","ہوم ورک جمع","قُدّم الواجب","作业已提交","Kerja rumah dihantar"],
  ["Interview invitation","انٹرویو دعوت","دعوة مقابلة","面试邀请","Jemputan temu duga"],
  ["Interview stage","انٹرویو مرحلہ","مرحلة المقابلة","面试阶段","Peringkat temu duga"],
  ["Lesson reminder","سبق یاد دہانی","تذكير بالدرس","课程提醒","Peringatan pelajaran"],
  ["New booking request","نئی بکنگ درخواست","طلب حجز جديد","新预订申请","Permintaan tempahan baharu"],
  ["New homework assigned","نیا ہوم ورک دیا گیا","عُيّن واجب جديد","已布置新作业","Kerja rumah baharu ditugaskan"],
  ["New message","نیا پیغام","رسالة جديدة","新消息","Mesej baharu"],
  ["New resource takedown report","نئی وسیلہ ٹیک ڈاؤن رپورٹ","بلاغ إزالة مورد جديد","新的资源下架报告","Laporan penurunan sumber baharu"],
  ["New review","نیا جائزہ","تقييم جديد","新评价","Ulasan baharu"],
  ["New student requirement","نئی طالب علم ضرورت","متطلب طالب جديد","新学生需求","Keperluan pelajar baharu"],
  ["Open the moderation queue to review it.","جائزے کے لیے نگرانی قطار کھولیں۔","افتح قائمة الإشراف لمراجعته.","打开审核队列进行审查。","Buka barisan penyederhanaan untuk menyemaknya."],
  ["Organisation invite expired","تنظیم دعوت ختم","انتهت دعوة المنظمة","机构邀请已过期","Jemputan organisasi tamat tempoh"],
  ["Our coordinator cancelled that tutor assignment and will assign another tutor.","ہمارے کوآرڈینیٹر نے وہ استاد تفویض منسوخ کی اور دوسرا استاد تفویض کرے گا۔","ألغى منسقنا مهمة المعلم تلك وسيعيّن معلمًا آخر.","我们的协调员取消了该导师指派，将指派另一位导师。","Penyelaras kami membatalkan tugasan tutor itu dan akan menugaskan tutor lain."],
  ["Our moderation team has started reviewing your report. We will update you when it is resolved.","ہماری نگرانی ٹیم نے آپ کی رپورٹ کا جائزہ شروع کیا۔ حل ہونے پر اطلاع دیں گے۔","بدأ فريق الإشراف لدينا مراجعة بلاغك. سنعلمك عند حله.","我们的审核团队已开始审查您的报告。解决后会通知您。","Pasukan penyederhanaan kami mula menyemak laporan anda. Kami akan memaklumkan apabila selesai."],
  ["Ownership transfer cancelled","ملکیت منتقلی منسوخ","أُلغي نقل الملكية","所有权转移已取消","Pemindahan pemilikan dibatalkan"],
  ["Ownership transfer declined","ملکیت منتقلی مسترد","رُفض نقل الملكية","所有权转移已拒绝","Pemindahan pemilikan ditolak"],
  ["Ownership transfer expired","ملکیت منتقلی ختم","انتهى نقل الملكية","所有权转移已过期","Pemindahan pemilikan tamat tempoh"],
  ["Ownership transfer offered","ملکیت منتقلی پیشکش","عُرض نقل الملكية","已提出所有权转移","Pemindahan pemilikan ditawarkan"],
  ["Ownership transferred","ملکیت منتقل ہو گئی","نُقلت الملكية","所有权已转移","Pemilikan dipindahkan"],
  ["Progress report available","پیش رفت رپورٹ دستیاب","تقرير التقدم متاح","进度报告可用","Laporan kemajuan tersedia"],
  ["Promo credits were added for a qualifying referral. Promo credits can be spent on ChooseMyTutor and cannot be withdrawn as cash.","اہل حوالے پر پرومو کریڈٹ شامل ہوئے۔ پرومو کریڈٹ ChooseMyTutor پر خرچ ہو سکتے ہیں اور نقد نہیں نکل سکتے۔","أُضيفت أرصدة ترويجية لإحالة مؤهلة. يمكن إنفاق الأرصدة الترويجية على ChooseMyTutor ولا يمكن سحبها نقدًا.","因符合条件的推荐已添加促销积分。促销积分可在 ChooseMyTutor 使用，不能提现。","Kredit promosi ditambah untuk rujukan yang layak. Kredit promosi boleh dibelanjakan di ChooseMyTutor dan tidak boleh dikeluarkan sebagai tunai."],
  ["Promo credits were added for joining through a referral. Promo credits can be spent on ChooseMyTutor and cannot be withdrawn as cash.","حوالے سے شامل ہونے پر پرومو کریڈٹ شامل ہوئے۔ پرومو کریڈٹ ChooseMyTutor پر خرچ ہو سکتے ہیں اور نقد نہیں نکل سکتے۔","أُضيفت أرصدة ترويجية للانضمام عبر إحالة. يمكن إنفاق الأرصدة الترويجية على ChooseMyTutor ولا يمكن سحبها نقدًا.","因通过推荐加入已添加促销积分。促销积分可在 ChooseMyTutor 使用，不能提现。","Kredit promosi ditambah kerana menyertai melalui rujukan. Kredit promosi boleh dibelanjakan di ChooseMyTutor dan tidak boleh dikeluarkan sebagai tunai."],
  ["Referral reward credited","حوالہ انعام شامل","أُضيفت مكافأة الإحالة","推荐奖励已入账","Ganjaran rujukan dikreditkan"],
  ["Refund request reviewed","رقم واپسی درخواست کا جائزہ ہوا","رُوجع طلب الاسترداد","退款申请已审查","Permintaan bayaran balik disemak"],
  ["Requirement approved","ضرورت منظور","اعتُمد المتطلب","需求已批准","Keperluan diluluskan"],
  ["Requirement awaiting review","ضرورت جائزے کی منتظر","المتطلب بانتظار المراجعة","需求等待审核","Keperluan menunggu semakan"],
  ["Requirement back after review","ضرورت جائزے کے بعد واپس","عاد المتطلب بعد المراجعة","需求审核后返回","Keperluan kembali selepas semakan"],
  ["Requirement closed after review","ضرورت جائزے کے بعد بند","أُغلق المتطلب بعد المراجعة","需求审核后关闭","Keperluan ditutup selepas semakan"],
  ["Requirement not approved","ضرورت منظور نہیں","لم يُعتمد المتطلب","需求未批准","Keperluan tidak diluluskan"],
  ["Requirement updated","ضرورت تازہ ہوئی","حُدّث المتطلب","需求已更新","Keperluan dikemas kini"],
  ["Requirement wording corrected","ضرورت عبارت درست کی گئی","صُححت صياغة المتطلب","需求措辞已更正","Perkataan keperluan dibetulkan"],
  ["Resource counter-notice appeal","وسیلہ جوابی نوٹس اپیل","استئناف إشعار مضاد لمورد","资源反通知申诉","Rayuan notis balas sumber"],
  ["Resource counter-notice filed","وسیلہ جوابی نوٹس جمع","قُدّم إشعار مضاد لمورد","资源反通知已提交","Notis balas sumber difailkan"],
  ["Resource refund request recorded","وسیلہ رقم واپسی درخواست درج","سُجل طلب استرداد مورد","资源退款申请已记录","Permintaan bayaran balik sumber direkodkan"],
  ["Resource review decision","وسیلہ جائزہ فیصلہ","قرار مراجعة المورد","资源审核决定","Keputusan semakan sumber"],
  ["Resource takedown strike recorded","وسیلہ ٹیک ڈاؤن اسٹرائیک درج","سُجلت مخالفة إزالة مورد","资源下架警告已记录","Strike penurunan sumber direkodkan"],
  ["SLA overdue: resource counter-notice","SLA تاخیر: وسیلہ جوابی نوٹس","تجاوز SLA: إشعار مضاد لمورد","SLA 逾期：资源反通知","SLA lewat: notis balas sumber"],
  ["SLA overdue: resource takedown report","SLA تاخیر: وسیلہ ٹیک ڈاؤن رپورٹ","تجاوز SLA: بلاغ إزالة مورد","SLA 逾期：资源下架报告","SLA lewat: laporan penurunan sumber"],
  ["Series cancelled","سیریز منسوخ","أُلغيت السلسلة","系列已取消","Siri dibatalkan"],
  ["Series paused","سیریز روکی گئی","أُوقفت السلسلة مؤقتًا","系列已暂停","Siri dijeda"],
  ["Series resumed","سیریز دوبارہ شروع","استُؤنفت السلسلة","系列已恢复","Siri disambung semula"],
  ["Staff invite expired","عملہ دعوت ختم","انتهت دعوة الموظفين","员工邀请已过期","Jemputan kakitangan tamat tempoh"],
  ["Substitute accepted","متبادل قبول","قُبل البديل","代课已接受","Pengganti diterima"],
  ["Substitute arranged for your session","آپ کے سیشن کے لیے متبادل مقرر","رُتب بديل لجلستك","已为您的课程安排代课","Pengganti diatur untuk sesi anda"],
  ["Substitute change","متبادل تبدیلی","تغيير البديل","代课变更","Perubahan pengganti"],
  ["Substitute declined","متبادل مسترد","رُفض البديل","代课已拒绝","Pengganti ditolak"],
  ["Substitute removed","متبادل ہٹایا گیا","أُزيل البديل","代课已移除","Pengganti dibuang"],
  ["Substitute teacher request","متبادل استاد درخواست","طلب معلم بديل","代课教师申请","Permintaan guru pengganti"],
  ["Takedown review decision","ٹیک ڈاؤن جائزہ فیصلہ","قرار مراجعة الإزالة","下架审查决定","Keputusan semakan penurunan"],
  ["Takedown strike voided","ٹیک ڈاؤن اسٹرائیک منسوخ","أُلغيت مخالفة الإزالة","下架警告已撤销","Strike penurunan dibatalkan"],
  ["Teacher replacement approved","استاد تبدیلی منظور","اعتُمد استبدال المعلم","教师更换已批准","Penggantian guru diluluskan"],
  ["Teacher replacement not approved","استاد تبدیلی منظور نہیں","لم يُعتمد استبدال المعلم","教师更换未批准","Penggantian guru tidak diluluskan"],
  ["Team message sent","ٹیم پیغام بھیجا گیا","أُرسلت رسالة الفريق","团队消息已发送","Mesej pasukan dihantar"],
  ["The assigned tutor declined. Our coordinator will assign another eligible tutor.","تفویض شدہ استاد نے مسترد کیا۔ ہمارا کوآرڈینیٹر دوسرا اہل استاد تفویض کرے گا۔","رفض المعلم المعيّن. سيعيّن منسقنا معلمًا مؤهلًا آخر.","被指派的导师已拒绝。我们的协调员将指派另一位合格导师。","Tutor yang ditugaskan menolak. Penyelaras kami akan menugaskan tutor layak lain."],
  ["The assigned tutor did not confirm in time. Our coordinator will assign another tutor.","تفویض شدہ استاد نے وقت پر تصدیق نہیں کی۔ ہمارا کوآرڈینیٹر دوسرا استاد تفویض کرے گا۔","لم يؤكد المعلم المعيّن في الوقت. سيعيّن منسقنا معلمًا آخر.","被指派的导师未及时确认。我们的协调员将指派另一位导师。","Tutor yang ditugaskan tidak mengesahkan tepat pada masa. Penyelaras kami akan menugaskan tutor lain."],
  ["The learner is entitled to a make-up class or refund/credit for this lesson.","سیکھنے والا اس سبق کے لیے متبادل کلاس یا رقم واپسی/کریڈٹ کا حقدار ہے۔","المتعلم مستحق لدرس تعويضي أو استرداد/رصيد لهذا الدرس.","学员有权获得本节课的补课或退款/积分。","Pelajar berhak mendapat kelas ganti atau bayaran balik/kredit untuk pelajaran ini."],
  ["The owner cancelled the ownership transfer offer.","مالک نے ملکیت منتقلی پیشکش منسوخ کی۔","ألغى المالك عرض نقل الملكية.","所有者取消了所有权转移提议。","Pemilik membatalkan tawaran pemindahan pemilikan."],
  ["The ownership transfer offer expired without acceptance.","ملکیت منتقلی پیشکش قبولیت کے بغیر ختم ہو گئی۔","انتهى عرض نقل الملكية دون قبول.","所有权转移提议未经接受已过期。","Tawaran pemindahan pemilikan tamat tempoh tanpa penerimaan."],
  ["The person who posted the requirement shortlisted your offer. Keep contact inside ChooseMyTutor.","ضرورت شائع کرنے والے نے آپ کی پیشکش منتخب کی۔ رابطہ ChooseMyTutor کے اندر رکھیں۔","أدرج ناشر المتطلب عرضك في القائمة القصيرة. حافظ على الاتصال داخل ChooseMyTutor.","发布需求者已将您的报价列入候选。请在 ChooseMyTutor 内保持联系。","Orang yang menyiarkan keperluan menyenarai pendek tawaran anda. Kekalkan hubungan dalam ChooseMyTutor."],
  ["The tutor or institute replied publicly under your review.","استاد یا ادارے نے آپ کے جائزے کے نیچے عوامی جواب دیا۔","رد المعلم أو المعهد علنًا تحت تقييمك.","导师或机构在您的评价下公开回复。","Tutor atau institut membalas secara awam di bawah ulasan anda."],
  ["This booking change was recorded with no fee.","یہ بکنگ تبدیلی بغیر فیس درج ہوئی۔","سُجل تغيير الحجز هذا دون رسم.","此预订变更已记录，无费用。","Perubahan tempahan ini direkodkan tanpa yuran."],
  ["Tutor accepted assignment","استاد نے تفویض قبول کی","قبل المعلم المهمة","导师已接受指派","Tutor menerima tugasan"],
  ["Tutor assignment cancelled","استاد تفویض منسوخ","أُلغيت مهمة المعلم","导师指派已取消","Tugasan tutor dibatalkan"],
  ["Tutor assignment expired","استاد تفویض ختم","انتهت مهمة المعلم","导师指派已过期","Tugasan tutor tamat tempoh"],
  ["Tutor confirmed","استاد نے تصدیق کی","أكد المعلم","导师已确认","Tutor mengesahkan"],
  ["Tutor could not take this lesson","استاد یہ سبق نہیں لے سکا","لم يتمكن المعلم من أخذ هذا الدرس","导师无法上这节课","Tutor tidak dapat mengambil pelajaran ini"],
  ["Tutor declined assignment","استاد نے تفویض مسترد کی","رفض المعلم المهمة","导师已拒绝指派","Tutor menolak tugasan"],
  ["Tutor responded to your review","استاد نے آپ کے جائزے کا جواب دیا","رد المعلم على تقييمك","导师回复了您的评价","Tutor membalas ulasan anda"],
  ["Warning from ChooseMyTutor moderation","ChooseMyTutor نگرانی کی تنبیہ","تحذير من إشراف ChooseMyTutor","ChooseMyTutor 审核警告","Amaran daripada penyederhanaan ChooseMyTutor"],
  ["Warning: repeat-infringer strikes","تنبیہ: بار بار خلاف ورزی اسٹرائیکس","تحذير: مخالفات المخالف المتكرر","警告：重复侵权警告次数","Amaran: strike pesalah berulang"],
  ["You are now the owner","اب آپ مالک ہیں","أنت الآن المالك","您现在是所有者","Anda kini pemilik"],
  ["You are on the class waitlist","آپ کلاس انتظار فہرست میں ہیں","أنت في قائمة انتظار الفصل","您在班级候补名单中","Anda dalam senarai menunggu kelas"],
  ["You received a new message from the organisation team.","آپ کو تنظیم ٹیم سے نیا پیغام ملا۔","وصلتك رسالة جديدة من فريق المنظمة.","您收到机构团队的新消息。","Anda menerima mesej baharu daripada pasukan organisasi."],
  ["You received a new message.","آپ کو نیا پیغام ملا۔","وصلتك رسالة جديدة.","您收到一条新消息。","Anda menerima mesej baharu."],
  ["You were assigned as substitute teacher","آپ متبادل استاد تفویض ہوئے","عُيّنت معلمًا بديلًا","您被指派为代课教师","Anda ditugaskan sebagai guru pengganti"],
  ["You were assigned to a group class","آپ گروپ کلاس میں تفویض ہوئے","عُيّنت في فصل جماعي","您被分配到小组班","Anda ditugaskan ke kelas kumpulan"],
  ["You were marked hired","آپ ملازم نشان زد ہوئے","عُلّمت كمُوظَّف","您已被标记为录用","Anda ditanda diambil bekerja"],
  ["You were shortlisted","آپ منتخب فہرست میں شامل ہوئے","أُدرجت في القائمة القصيرة","您已入围","Anda disenarai pendek"],
  ["Your ChooseMyTutor account is active again","آپ کا ChooseMyTutor اکاؤنٹ دوبارہ فعال ہے","حساب ChooseMyTutor الخاص بك نشط مجددًا","您的 ChooseMyTutor 账户已重新激活","Akaun ChooseMyTutor anda aktif semula"],
  ["Your ChooseMyTutor account is suspended","آپ کا ChooseMyTutor اکاؤنٹ معطل ہے","حساب ChooseMyTutor الخاص بك موقوف","您的 ChooseMyTutor 账户已暂停","Akaun ChooseMyTutor anda digantung"],
  ["Your application was not taken forward this time. No payment is taken or promised by this record.","آپ کی درخواست اس بار آگے نہیں بڑھی۔ اس ریکارڈ سے کوئی ادائیگی نہیں لی جاتی یا وعدہ نہیں ہوتا۔","لم يتقدم طلبك هذه المرة. لا يُؤخذ أي دفع أو يُوعَد بهذا السجل.","您的申请此次未获推进。此记录不收取或承诺任何付款。","Permohonan anda tidak diteruskan kali ini. Tiada bayaran diambil atau dijanjikan oleh rekod ini."],
  ["Your class period has ended","آپ کی کلاس مدت ختم ہو گئی","انتهت فترة فصلك","您的班级期已结束","Tempoh kelas anda telah tamat"],
  ["Your class request was not accepted","آپ کی کلاس درخواست قبول نہیں ہوئی","لم يُقبل طلب فصلك","您的班级申请未被接受","Permintaan kelas anda tidak diterima"],
  ["Your class seat is confirmed","آپ کی کلاس نشست پکی ہے","مقعد فصلك مؤكد","您的班级座位已确认","Tempat kelas anda disahkan"],
  ["Your lesson request was sent to the tutor.","آپ کی سبق درخواست استاد کو بھیجی گئی۔","أُرسل طلب درسك إلى المعلم.","您的课程申请已发送给导师。","Permintaan pelajaran anda dihantar kepada tutor."],
  ["Your lesson(s) now have a new teacher. Times are unchanged.","آپ کے اسباق کے اب نئے استاد ہیں۔ اوقات برقرار ہیں۔","لدروسك الآن معلم جديد. الأوقات دون تغيير.","您的课程现在有新教师。时间不变。","Pelajaran anda kini mempunyai guru baharu. Masa tidak berubah."],
  ["Your report is being reviewed","آپ کی رپورٹ کا جائزہ ہو رہا ہے","يجري مراجعة بلاغك","您的报告正在审查","Laporan anda sedang disemak"],
  ["Your report was resolved","آپ کی رپورٹ حل ہو گئی","حُلّ بلاغك","您的报告已解决","Laporan anda selesai"],
  ["Your support ticket was resolved","آپ کا سپورٹ ٹکٹ حل ہو گیا","حُلّت تذكرة دعمك","您的支持工单已解决","Tiket sokongan anda selesai"],
  ["Your suspension has been lifted. You can use ChooseMyTutor normally again.","آپ کی معطلی ختم ہو گئی۔ اب ChooseMyTutor معمول کے مطابق استعمال کر سکتے ہیں۔","رُفع إيقافك. يمكنك استخدام ChooseMyTutor بشكل طبيعي مجددًا.","您的暂停已解除。您可以再次正常使用 ChooseMyTutor。","Penggantungan anda ditarik balik. Anda boleh menggunakan ChooseMyTutor seperti biasa semula."],
  ["Your teacher replacement request was reviewed and not approved.","آپ کی استاد تبدیلی درخواست کا جائزہ ہوا اور منظور نہیں ہوئی۔","رُوجع طلب استبدال معلمك ولم يُعتمد.","您的教师更换申请经审查未获批准。","Permintaan penggantian guru anda disemak dan tidak diluluskan."],
  ["Your weekly lesson series is active again.","آپ کی ہفتہ وار سبق سیریز دوبارہ فعال ہے۔","سلسلة دروسك الأسبوعية نشطة مجددًا.","您的每周课程系列已重新激活。","Siri pelajaran mingguan anda aktif semula."],
  ["Your weekly lesson series is paused. Future lessons are on hold.","آپ کی ہفتہ وار سبق سیریز روکی گئی۔ آئندہ اسباق موقوف ہیں۔","سلسلة دروسك الأسبوعية متوقفة مؤقتًا. الدروس المستقبلية معلقة.","您的每周课程系列已暂停。未来课程暂缓。","Siri pelajaran mingguan anda dijeda. Pelajaran akan datang ditangguhkan."],
  ["Your weekly lesson series was cancelled. Past lessons are unchanged.","آپ کی ہفتہ وار سبق سیریز منسوخ ہوئی۔ گزشتہ اسباق برقرار ہیں۔","أُلغيت سلسلة دروسك الأسبوعية. الدروس الماضية دون تغيير.","您的每周课程系列已取消。过去的课程不变。","Siri pelajaran mingguan anda dibatalkan. Pelajaran lepas tidak berubah."],
  ["Open My subscription for details. Payments are OFF; no charge was taken.","تفصیلات کے لیے میری رکنیت کھولیں۔ ادائیگیاں بند ہیں؛ کوئی چارج نہیں لیا گیا۔","افتح اشتراكي للتفاصيل. المدفوعات متوقفة؛ ولم يُفرض أي رسم.","打开“我的订阅”查看详情。付款已关闭；未收取任何费用。","Buka Langganan saya untuk butiran. Pembayaran DITUTUP; tiada caj diambil."],
  ["Your tutor profile review is complete.","آپ کے استاد پروفائل کا جائزہ مکمل ہے۔","اكتملت مراجعة ملف معلمك.","您的导师资料审核已完成。","Semakan profil tutor anda selesai."]
  ];
  const ROW = { ur: {}, ar: {}, zh: {}, ms: {} };
  ROWS37.forEach(([en, ur, ar, zh, ms]) => {
    ROW.ur[en] = ur; ROW.ar[en] = ar; ROW.zh[en] = zh; ROW.ms[en] = ms;
  });

  /* Status/enum values for captures and <option> labels. Option text is
     translated only inside OPTION elements; value attributes (the stored
     enum) are never changed. */
  const ENUM = {
    pending: ["زیر التوا","قيد الانتظار","待处理","menunggu"],
    pending_review: ["جائزے کے منتظر","بانتظار المراجعة","待审核","menunggu semakan"],
    in_review: ["جائزے میں","قيد المراجعة","审核中","dalam semakan"],
    approved: ["منظور شدہ","معتمد","已批准","diluluskan"],
    rejected: ["مسترد","مرفوض","已拒绝","ditolak"],
    active: ["فعال","نشط","活跃","aktif"],
    paused: ["رکا ہوا","متوقف مؤقتًا","已暂停","dijeda"],
    suspended: ["معطل","موقوف","已暂停使用","digantung"],
    cancelled: ["منسوخ","ملغي","已取消","dibatalkan"],
    completed: ["مکمل","مكتمل","已完成","selesai"],
    expired: ["میعاد ختم","منتهي","已过期","tamat tempoh"],
    draft: ["مسودہ","مسودة","草稿","draf"],
    published: ["شائع شدہ","منشور","已发布","diterbitkan"],
    archived: ["محفوظ شدہ","مؤرشف","已归档","diarkibkan"],
    open: ["کھلا","مفتوح","开放","terbuka"],
    closed: ["بند","مغلق","已关闭","ditutup"],
    verified: ["تصدیق شدہ","موثق","已验证","disahkan"],
    setup_required: ["ترتیب درکار ہے","الإعداد مطلوب","需要设置","persediaan diperlukan"],
    record_only: ["صرف ریکارڈ","سجل فقط","仅记录","rekod sahaja"],
    payments_disabled: ["ادائیگیاں بند ہیں (payments_disabled)","المدفوعات متوقفة (payments_disabled)","付款已关闭（payments_disabled）","pembayaran DITUTUP (payments_disabled)"],
    requested: ["درخواست بھیجی گئی","مطلوب","已申请","diminta"],
    acknowledged: ["تسلیم شدہ","مُقرّ","已确认","diakui"],
    declined: ["انکار","مرفوض","已拒绝","ditolak"],
    withdrawn: ["واپس لی گئی","مسحوب","已撤回","ditarik balik"],
    waitlisted: ["انتظار کی فہرست میں","في قائمة الانتظار","候补中","senarai menunggu"],
    refund: ["رقم واپسی","استرداد","退款","bayaran balik"],
    payout: ["ادائیگی","دفع","提现","bayaran keluar"],
    payout_request: ["ادائیگی درخواست","طلب دفع","提现申请","permintaan bayaran"],
    adjustment: ["تصحیح","تسوية","调整","pelarasan"],
    payment: ["ادائیگی","دفع","付款","pembayaran"],
    booking: ["بکنگ","حجز","预订","tempahan"],
    subscription: ["رکنیت","اشتراك","订阅","langganan"],
    manual: ["دستی","يدوي","手动","manual"],
    other: ["دیگر","أخرى","其他","lain"],
    online: ["آن لائن","عبر الإنترنت","在线","dalam talian"],
    phone: ["فون","هاتف","电话","telefon"],
    in_person: ["حاضر ہو کر","حضوري","面对面","bersemuka"],
    tutor_agreement: ["استاد معاہدہ","اتفاقية معلم","导师协议","perjanjian tutor"],
    staff_employment: ["عملہ ملازمت","توظيف موظفين","员工雇佣","penggajian kakitangan"],
    contractor: ["ٹھیکیدار","متعاقد","承包商","kontraktor"],
    institute_partner: ["ادارہ شراکت دار","شريك معهد","机构合作伙伴","rakan institut"],
    deprecated: ["متروک","مهمل","已弃用","lapuk"],
    current: ["موجودہ","حالي","当前","semasa"],
    sunset: ["اختتامی","إنهاء تدريجي","停用","penamatan"],
    hour: ["گھنٹہ","ساعة","小时","jam"],
    week: ["ہفتہ","أسبوع","周","minggu"],
    month: ["مہینہ","شهر","月","bulan"],
    admin: ["ایڈمن","مشرف","管理员","admin"],
    ceo: ["CEO","الرئيس التنفيذي","CEO","CEO"],
    super_admin: ["سپر ایڈمن","مشرف عام","超级管理员","admin super"],
    hr: ["HR","الموارد البشرية","人力资源","HR"],
    finance: ["مالیات","المالية","财务","kewangan"],
    coordinator: ["کوآرڈینیٹر","منسق","协调员","penyelaras"],
    manager: ["مینیجر","مدير","管理员","pengurus"],
    owner: ["مالک","مالك","所有者","pemilik"],
    member: ["رکن","عضو","成员","ahli"],
    learner: ["سیکھنے والا","متعلم","学员","pelajar"],
    guardian: ["سرپرست","ولي أمر","监护人","penjaga"],
    tutor: ["استاد","معلم","导师","tutor"],
    institute: ["ادارہ","معهد","机构","institut"],
    hired: ["ملازم","مُوظَّف","已录用","diambil bekerja"],
    interview: ["انٹرویو","مقابلة","面试","temu duga"],
    shortlisted: ["منتخب فہرست","قائمة قصيرة","已入围","disenarai pendek"],
    scheduled: ["مقرر","مجدول","已安排","dijadualkan"],
    confirmed: ["پکا","مؤكد","已确认","disahkan"],
    upheld: ["برقرار","مؤيد","维持","dikekalkan"],
    restored: ["بحال","مستعاد","已恢复","dipulihkan"],
    submitted: ["جمع","مقدم","已提交","dihantar"],
    under_review: ["جائزے میں","قيد المراجعة","审核中","dalam semakan"],
    queued_smtp_blocked: ["قطار میں — SMTP بند","في الانتظار — SMTP محظور","排队中——SMTP 受阻","beratur — SMTP disekat"],
    not_checked: ["جانچ نہیں ہوئی","لم يُفحص","未检查","belum disemak"],
    checked: ["جانچ مکمل","اكتمل الفحص","已检查","disemak"],
    voided: ["منسوخ","ملغي","已作废","dibatalkan"],
    failed: ["ناکام","فشل","失败","gagal"],
    paid: ["ادا شدہ","مدفوع","已付款","dibayar"],
    unpaid: ["غیر ادا شدہ","غير مدفوع","未付款","belum dibayar"],
    refunded: ["واپس شدہ","مسترد","已退款","dibayar balik"],
    waived: ["معاف","معفى","已免除","diketepikan"],
    yes: ["ہاں","نعم","是","ya"],
    no: ["نہیں","لا","否","tidak"],
    on: ["آن","مفعّل","开","hidup"],
    off: ["بند","متوقف","关","tutup"]
  };
  const enumWord = (v, lang) => {
    const key = String(v).trim().toLowerCase().replace(/[\s-]+/g, "_");
    const row = ENUM[key];
    return row ? row[{ ur: 0, ar: 1, zh: 2, ms: 3 }[lang]] : null;
  };

  /* ---- anchored patterns for rendered whole-node forms ---- */
  const P = (re, ur, ar, zh, ms, opts) =>
    ({ re, t: { ur, ar, zh, ms }, opts: opts || {} });
  const PATTERNS37 = [
  /* phase28c draft policy (3 remaining skeletons are pieces of this) */
  P(/^Draft policy \(owner\/legal approval pending\) — an operational process, not legal advice\. Counter-notice\/appeal window (\d+) days; admin review SLA (\d+) hours; warning at (\d+) strikes, account suspension at (\d+) upheld takedowns within (\d+) days\. The resource stays suspended and blocked during counter-notice and appeal review\.$/,
    "مسودہ پالیسی (مالک/قانونی منظوری باقی) — عملی طریقہ کار ہے، قانونی مشورہ نہیں۔ جوابی نوٹس/اپیل مدت {1} دن؛ ایڈمن جائزہ SLA {2} گھنٹے؛ {3} اسٹرائیکس پر تنبیہ، {5} دن کے اندر {4} برقرار ٹیک ڈاؤن پر اکاؤنٹ معطلی۔ جائزے کے دوران وسیلہ معطل اور بند رہے گا۔",
    "سياسة مسودة (موافقة المالك/القانونية قيد الانتظار) — عملية تشغيلية، ليست مشورة قانونية. نافذة الإشعار المضاد/الاستئناف {1} يوم؛ SLA مراجعة المشرف {2} ساعة؛ تحذير عند {3} مخالفات، وإيقاف الحساب عند {4} إزالات مؤيدة خلال {5} يوم. يبقى المورد موقوفًا ومحظورًا أثناء مراجعة الإشعار المضاد والاستئناف.",
    "政策草案（所有者/法律批准待定）——这是运营流程，不是法律建议。反通知/申诉期限 {1} 天；管理员审核 SLA {2} 小时；{3} 次警告时发出警告，{5} 天内 {4} 次维持下架则暂停账户。反通知和申诉审查期间资源保持暂停和封锁。",
    "Polisi draf (kelulusan pemilik/undang-undang menunggu) — proses operasi, bukan nasihat undang-undang. Tempoh notis balas/rayuan {1} hari; SLA semakan admin {2} jam; amaran pada {3} strike, penggantungan akaun pada {4} penurunan dikekalkan dalam {5} hari. Sumber kekal digantung dan disekat semasa semakan notis balas dan rayuan."),
  /* phase32a offer version notes */
  P(/^You are accepting offer version (.+?)\. If the tutor changes the terms first, this will be refused so you can review the new terms\. No payment is taken; payments stay OFF\.$/,
    "آپ پیشکش کا ورژن {1} قبول کر رہے ہیں۔ اگر استاد پہلے شرائط بدل دے تو یہ رک جائے گا تاکہ آپ نئی شرائط دیکھ سکیں۔ کوئی ادائیگی نہیں لی جاتی؛ ادائیگیاں بند ہیں۔",
    "أنت تقبل نسخة العرض {1}. إذا غيّر المعلم الشروط أولًا، سيُرفض هذا لتتمكن من مراجعة الشروط الجديدة. لا يُؤخذ أي دفع؛ المدفوعات متوقفة.",
    "您正在接受报价版本 {1}。如果导师先更改条款，此操作将被拒绝，以便您查看新条款。不收取任何付款；付款保持关闭。",
    "Anda menerima versi tawaran {1}. Jika tutor menukar terma dahulu, ini akan ditolak supaya anda boleh menyemak terma baharu. Tiada bayaran diambil; pembayaran kekal DITUTUP."),
  P(/^Revising offer version (.+?); saving creates a new version and the old one stays in history\.$/,
    "پیشکش ورژن {1} بدلا جا رہا ہے؛ محفوظ کرنے سے نیا ورژن بنے گا اور پرانا تاریخ میں رہے گا۔",
    "مراجعة نسخة العرض {1}؛ الحفظ ينشئ نسخة جديدة وتبقى القديمة في السجل.",
    "正在修订报价版本 {1}；保存将创建新版本，旧版本保留在记录中。",
    "Menyemak versi tawaran {1}; menyimpan mencipta versi baharu dan yang lama kekal dalam sejarah."),
  /* late fees with optional capped slot (17b/20c) */
  P(/^Late change fee: (.+?) \(([\d.]+)% of the lesson price(, capped)?\)\.$/,
    "تاخیر سے تبدیلی کی فیس: {1} (سبق کی قیمت کا {2}%{3})۔",
    "رسم التغيير المتأخر: {1} ({2}% من سعر الدرس{3}).",
    "迟改费用：{1}（课时费的 {2}%{3}）。",
    "Yuran perubahan lewat: {1} ({2}% daripada harga pelajaran{3}).",
    { cappedCapture: 3 }),
  P(/^Late reschedule fee: (.+?) \(([\d.]+)% of the lesson price(, capped)?\)\.$/,
    "تاخیر سے تبدیلی کی فیس: {1} (سبق قیمت کا {2}%{3})۔",
    "رسم إعادة الجدولة المتأخرة: {1} ({2}% من سعر الدرس{3}).",
    "迟改期费用：{1}（课时费的 {2}%{3}）。",
    "Yuran penjadualan semula lewat: {1} ({2}% daripada harga pelajaran{3}).",
    { cappedCapture: 3 }),
  /* phase24a export results */
  P(/^Downloaded (\d+) rows( \(truncated at the (\d+) cap of (\d+)\))?\. This download was audit-logged\.$/,
    "{1} قطاریں ڈاؤن لوڈ ہوئیں{2}۔ یہ ڈاؤن لوڈ آڈٹ میں درج ہوا۔",
    "تم تنزيل {1} صف{2}. سُجل هذا التنزيل في التدقيق.",
    "已下载 {1} 行{2}。本次下载已记录审计日志。",
    "{1} baris dimuat turun{2}. Muat turun ini direkodkan audit.",
    { truncCapture: 2 }),
  P(/^Export job created for (.+?): (\d+) rows match(, capped at (\d+))?\. It processes in the background \(every 5 minutes(, or Process now below)?\) and expires (.+?)\.$/,
    "{1} کے لیے ایکسپورٹ جاب بن گئی: {2} قطاریں موزوں{3}۔ پس منظر میں چلے گی (ہر 5 منٹ{5}) اور میعاد {6} کو ختم ہوگی۔",
    "أُنشئت مهمة تصدير لـ {1}: تطابق {2} صف{3}. تُعالج في الخلفية (كل 5 دقائق{5}) وتنتهي في {6}.",
    "已为 {1} 创建导出任务：匹配 {2} 行{3}。将在后台处理（每 5 分钟{5}），并于 {6} 过期。",
    "Kerja eksport dicipta untuk {1}: {2} baris sepadan{3}. Ia diproses di latar belakang (setiap 5 minit{5}) dan tamat tempoh {6}.",
    { cappedAtCapture: 3, processNowCapture: 5 }),
  /* phase1 plan-card interpolated notes */
  P(/^Free-leads period: your first (\d+) leads\/offers are free; after that one lead costs (\d+) credits \((.+?) at (.+?)\/credit\)\. Invalid, spam or unread-after-7-days leads are refunded under the lead-refund rule\. A single marketplace commission of ([\d.]+)% applies only to payments processed through the platform once payments open\.$/,
    "مفت لیڈز مدت: پہلی {1} لیڈز/پیشکشیں مفت ہیں؛ اس کے بعد ایک لیڈ پر {2} کریڈٹ ({4}/کریڈٹ کے حساب سے {3}) لگتے ہیں۔ غلط، spam یا 7 دن نہ پڑھی لیڈز لیڈ واپسی قاعدے کے تحت واپس ہوتی ہیں۔ ادائیگیاں کھلنے پر پلیٹ فارم سے ہونے والی ادائیگیوں پر ایک ہی {5}% مارکیٹ کمیشن لگے گا۔",
    "فترة العملاء المحتملين المجانيين: أول {1} عملاء محتملين/عروض مجانًا؛ بعد ذلك يكلف العميل المحتمل الواحد {2} رصيد ({3} بسعر {4}/رصيد). تُسترد العملاء المحتملون غير الصالحين أو المزعجون أو غير المقروئين بعد 7 أيام وفق قاعدة الاسترداد. تُطبق عمولة سوق واحدة {5}% فقط على المدفوعات المعالجة عبر المنصة عند فتح المدفوعات.",
    "免费线索期：您的前 {1} 条线索/报价免费；之后每条线索需 {2} 积分（按 {4}/积分计 {3}）。无效、垃圾或 7 天未读的线索将按线索退款规则退还。付款开放后，仅对通过平台处理的付款收取单一 {5}% 市场佣金。",
    "Tempoh petunjuk percuma: {1} petunjuk/tawaran pertama anda percuma; selepas itu satu petunjuk berharga {2} kredit ({3} pada {4}/kredit). Petunjuk tidak sah, spam atau tidak dibaca selepas 7 hari dibayar balik di bawah peraturan bayaran balik petunjuk. Komisen pasaran tunggal {5}% dikenakan hanya ke atas bayaran yang diproses melalui platform apabila pembayaran dibuka."),
  P(/^(\d+) free leads included, then (\d+) credits per lead$/,
    "{1} مفت لیڈز شامل، پھر فی لیڈ {2} کریڈٹ",
    "{1} عملاء محتملون مجانيون مشمولون، ثم {2} رصيد لكل عميل محتمل",
    "包含 {1} 条免费线索，之后每条线索 {2} 积分",
    "{1} petunjuk percuma termasuk, kemudian {2} kredit setiap petunjuk"),
  P(/^Credit price (.+?) each$/,
    "کریڈٹ قیمت فی کس {1}",
    "سعر الرصيد {1} لكل واحد",
    "积分价格每个 {1}",
    "Harga kredit {1} setiap satu"),
  /* phase36c concatenated result sentences */
  P(/^Transferred — enrollment is now (.+?)(?: · (\d+) waitlisted learner promoted in the old class)?\. Payments are OFF — transfer, removal and renewal take no payment and charge nothing\.$/,
    "منتقل ہو گیا — داخلہ اب {1}{2}۔ ادائیگی بند ہے — منتقلی، اخراج اور تجدید پر کوئی ادائیگی نہیں لی جاتی۔",
    "تم النقل — التسجيل الآن {1}{2}. المدفوعات متوقفة — النقل والإزالة والتجديد لا تأخذ أي دفع ولا تفرض أي رسم.",
    "已转移——报名现在为 {1}{2}。付款已关闭——转班、移除和续期不收取任何付款或费用。",
    "Dipindahkan — pendaftaran kini {1}{2}. Pembayaran DITUTUP — pemindahan, penyingkiran dan pembaharuan tidak mengambil bayaran dan tidak mengenakan caj.",
    { statusCapture: 1, promotedCapture: 2 }),
  P(/^Removed\. History is kept and re-enrollment is possible\.(?: (\d+) waitlisted learner promoted\.)? Payments are OFF — transfer, removal and renewal take no payment and charge nothing\.$/,
    "ختم ہو گیا۔ تاریخ محفوظ ہے اور دوبارہ داخلہ ممکن ہے۔{1} ادائیگی بند ہے — منتقلی، اخراج اور تجدید پر کوئی ادائیگی نہیں لی جاتی۔",
    "تمت الإزالة. يُحفظ السجل وإعادة التسجيل ممكنة.{1} المدفوعات متوقفة — النقل والإزالة والتجديد لا تأخذ أي دفع ولا تفرض أي رسم.",
    "已移除。记录会保留，可以重新报名。{1} 付款已关闭——转班、移除和续期不收取任何付款或费用。",
    "Dibuang. Sejarah disimpan dan pendaftaran semula boleh dibuat.{1} Pembayaran DITUTUP — pemindahan, penyingkiran dan pembaharuan tidak mengambil bayaran dan tidak mengenakan caj.",
    { promotedOnlyCapture: 1 }),
  /* phase36a request recorded + status */
  P(/^Request recorded — the institute has been notified\. Nothing was charged\. \((.+?)\)$/,
    "درخواست درج ہو گئی — ادارے کو اطلاع مل گئی۔ کوئی چارج نہیں ہوا۔ ({1})",
    "سُجل الطلب — أُبلغ المعهد. لم يُفرض أي رسم. ({1})",
    "申请已记录——已通知机构。未收取任何费用。（{1}）",
    "Permintaan direkodkan — institut telah dimaklumkan. Tiada caj dikenakan. ({1})",
    { statusCapture: 1 }),
  /* phase36c target-class option forms */
  P(/^(.+?) · (\d+) seat\(s\) left(?: · waitlisted (\d+))?$/,
    "{1} · {2} نشستیں باقی{3}",
    "{1} · {2} مقاعد متبقية{3}",
    "{1} · 剩余 {2} 个座位{3}",
    "{1} · {2} tempat tinggal{3}",
    { waitlistCapture: 3 }),
  P(/^(.+?) · Full(?: · waitlisted (\d+))?$/,
    "{1} · بھرا ہوا{2}",
    "{1} · ممتلئ{2}",
    "{1} · 已满{2}",
    "{1} · Penuh{2}",
    { waitlistCapture: 2 }),
  /* admin ledger / flag pieces (money_moved qualifier kept verbatim) */
  P(/^money_moved=(.+)$/,
    "money_moved={1} (رقم نہیں چلی)",
    "money_moved={1} (لم يتحرك أي مال)",
    "money_moved={1}（未转移款项）",
    "money_moved={1} (tiada wang bergerak)"),
  P(/^· base (.+?) · money_moved=(.+?) · (.+)$/,
    "· بنیاد {1} · money_moved={2} (رقم نہیں چلی) · {3}",
    "· الأساس {1} · money_moved={2} (لم يتحرك أي مال) · {3}",
    "· 基础 {1} · money_moved={2}（未转移款项）· {3}",
    "· asas {1} · money_moved={2} (tiada wang bergerak) · {3}",
    { statusCapture: 3 }),
  P(/^base (.+)$/,
    "بنیاد {1}", "الأساس {1}", "基础 {1}", "asas {1}"),
  P(/^Your finance access: read=(yes|no) · prepare=(yes|no) · check=(yes|no) · execute=(yes|no) · Record-only while payments are OFF; a second approver must check every proposal\.$/,
    "آپ کی مالی رسائی: پڑھنا={1} · تیار={2} · جانچ={3} · عمل={4} · ادائیگیاں بند ہونے تک صرف ریکارڈ؛ ہر تجویز دوسرا منظور کنندہ جانچے گا۔",
    "وصولك المالي: قراءة={1} · إعداد={2} · فحص={3} · تنفيذ={4} · سجل فقط ما دامت المدفوعات متوقفة؛ يجب أن يفحص موافق ثانٍ كل اقتراح.",
    "您的财务权限：读取={1} · 准备={2} · 审核={3} · 执行={4} · 付款关闭期间仅记录；每项提案须由第二位批准人审核。",
    "Akses kewangan anda: baca={1} · sedia={2} · semak={3} · laksana={4} · Rekod sahaja selagi pembayaran DITUTUP; pelulus kedua mesti menyemak setiap cadangan.",
    { yesNoCaptures: [1, 2, 3, 4] }),
  P(/^booking (.+?)… · old tutor (.+?)…(?: · proposed (.+?)…)?(?: · (.+))?$/,
    "بکنگ {1}… · پرانا استاد {2}…{3}{4}",
    "حجز {1}… · المعلم القديم {2}…{3}{4}",
    "预订 {1}… · 原导师 {2}…{3}{4}",
    "tempahan {1}… · tutor lama {2}…{3}{4}",
    { proposedCapture: 3, noteCapture: 4 }),
  P(/^(?:Weekday|دن) (\d+) · (.+?) · (\d+) min · (.+?) → (.+)$/,
    "دن {1} · {2} · {3} منٹ · {4} → {5}",
    "يوم الأسبوع {1} · {2} · {3} دقيقة · {4} → {5}",
    "星期 {1} · {2} · {3} 分钟 · {4} → {5}",
    "Hari minggu {1} · {2} · {3} min · {4} → {5}"),
  P(/^(?:Lessons by status|حالت کے مطابق کلاسیں): (.+)$/,
    "حالت کے مطابق کلاسیں: {1}",
    "الدروس حسب الحالة: {1}",
    "按状态的课程：{1}",
    "Pelajaran mengikut status: {1}",
    { enumCountsCapture: 1 }),
  P(/^(clicks|conversions|open flags) (\d+)$/,
    "{1} {2}", "{1} {2}", "{1} {2}", "{1} {2}",
    { countLabelCapture: 1 }),
  P(/^pg_cron: (.+)$/,
    "pg_cron: {1}", "pg_cron: {1}", "pg_cron: {1}", "pg_cron: {1}",
    { statusCapture: 1 }),
  P(/^Settings saved\. Scheduler action: (.+?)\.$/,
    "Settings محفوظ ہو گئیں۔ Scheduler کارروائی: {1}۔",
    "حُفظت الإعدادات. إجراء المجدول: {1}.",
    "设置已保存。调度器操作：{1}。",
    "Tetapan disimpan. Tindakan penjadual: {1}."),
  P(/^Verified run recorded\. Scheduler action: (.+?)\.$/,
    "Verified run درج ہو گیا۔ Scheduler کارروائی: {1}۔",
    "سُجل تشغيل موثق. إجراء المجدول: {1}.",
    "已记录验证运行。调度器操作：{1}。",
    "Larian disahkan direkodkan. Tindakan penjadual: {1}."),
  /* notification interpolated templates (DB-generated, rendered text) */
  P(/^A tutor sent an offer for: (.+)$/,
    "استاد نے اس کے لیے پیشکش بھیجی: {1}",
    "أرسل معلم عرضًا لـ: {1}",
    "一位导师为以下内容报价：{1}",
    "Tutor menghantar tawaran untuk: {1}"),
  P(/^New requirement: (.+)$/,
    "نئی ضرورت: {1}", "متطلب جديد: {1}", "新需求：{1}", "Keperluan baharu: {1}"),
  P(/^Booking (.+)$/,
    "بکنگ {1}", "الحجز {1}", "预订 {1}", "Tempahan {1}",
    { statusCapture: 1 }),
  P(/^Your booking status changed to (.+?)\.$/,
    "آپ کی بکنگ حالت {1} ہو گئی۔",
    "تغيرت حالة حجزك إلى {1}.",
    "您的预订状态已变为 {1}。",
    "Status tempahan anda berubah kepada {1}.",
    { statusCapture: 1 }),
  P(/^A booking status changed to (.+?)\.$/,
    "بکنگ حالت {1} ہو گئی۔",
    "تغيرت حالة حجز إلى {1}.",
    "一项预订状态已变为 {1}。",
    "Status tempahan berubah kepada {1}.",
    { statusCapture: 1 }),
  P(/^Booking change: (.+)$/,
    "بکنگ تبدیلی: {1}", "تغيير الحجز: {1}", "预订变更：{1}", "Perubahan tempahan: {1}"),
  P(/^Class enrollment (.+)$/,
    "کلاس داخلہ {1}", "التسجيل في الفصل {1}", "班级报名 {1}", "Pendaftaran kelas {1}",
    { statusCapture: 1 }),
  P(/^Homework (.+)$/,
    "ہوم ورک {1}", "الواجب {1}", "作业 {1}", "Kerja rumah {1}",
    { statusCapture: 1 }),
  P(/^Interview (.+)$/,
    "انٹرویو {1}", "المقابلة {1}", "面试 {1}", "Temu duga {1}",
    { statusCapture: 1 }),
  P(/^An interview was marked (.+?) inside ChooseMyTutor\.$/,
    "انٹرویو ChooseMyTutor کے اندر {1} نشان زد ہوا۔",
    "عُلّمت مقابلة {1} داخل ChooseMyTutor.",
    "一场面试在 ChooseMyTutor 内被标记为 {1}。",
    "Temu duga ditanda {1} dalam ChooseMyTutor.",
    { statusCapture: 1 }),
  P(/^Requirement (paused|closed)$/,
    "ضرورت {1}", "المتطلب {1}", "需求 {1}", "Keperluan {1}",
    { statusCapture: 1 }),
  P(/^A requirement you offered on was (paused|closed) by its owner\.$/,
    "جس ضرورت پر آپ نے پیشکش دی تھی مالک نے {1} کر دی۔",
    "متطلب قدمت عليه عرضًا {1} من مالكه.",
    "您报价的需求已被发布者{1}。",
    "Keperluan yang anda tawarkan {1} oleh pemiliknya.",
    { statusCapture: 1 }),
  P(/^A requirement you offered on passed review and is (.+?) again\. Your offer stays submitted\.$/,
    "جس ضرورت پر آپ نے پیشکش دی تھی جائزہ پاس کر کے دوبارہ {1} ہے۔ آپ کی پیشکش جمع رہے گی۔",
    "اجتاز متطلب قدمت عليه عرضًا المراجعة وهو {1} مجددًا. يبقى عرضك مقدمًا.",
    "您报价的需求已通过审核，再次{1}。您的报价保持提交状态。",
    "Keperluan yang anda tawarkan lulus semakan dan {1} semula. Tawaran anda kekal dihantar.",
    { statusCapture: 1 }),
  P(/^Your requirement passed review and is now (.+?)\.$/,
    "آپ کی ضرورت جائزہ پاس کر کے اب {1} ہے۔",
    "اجتاز متطلبك المراجعة وهو الآن {1}.",
    "您的需求已通过审核，现在{1}。",
    "Keperluan anda lulus semakan dan kini {1}.",
    { statusCapture: 1 }),
  P(/^Your requirement was not approved\. Reason: (.+?) (Edit it and resubmit it for review, or post a new requirement\.|You can repost a corrected requirement\.)$/,
    "آپ کی ضرورت منظور نہیں ہوئی۔ وجہ: {1} {2}",
    "لم يُعتمد متطلبك. السبب: {1} {2}",
    "您的需求未获批准。原因：{1} {2}",
    "Keperluan anda tidak diluluskan. Sebab: {1} {2}",
    { resubmitCapture: 2 }),
  P(/^A requirement you offered on had a small wording correction to its goal description\. It stays (.+?) and your offer stays submitted; no other detail changed\.$/,
    "جس ضرورت پر آپ نے پیشکش دی تھی اس کے مقصد بیان میں چھوٹی عبارت درستگی ہوئی۔ وہ {1} رہے گی اور آپ کی پیشکش جمع رہے گی؛ کوئی اور تفصیل نہیں بدلی۔",
    "خضع متطلب قدمت عليه عرضًا لتصحيح صياغة صغير في وصف هدفه. يبقى {1} ويبقى عرضك مقدمًا؛ لم تتغير أي تفاصيل أخرى.",
    "您报价的需求目标描述有小幅措辞更正。它保持{1}，您的报价保持提交；其他细节未变。",
    "Keperluan yang anda tawarkan mempunyai pembetulan perkataan kecil pada penerangan matlamatnya. Ia kekal {1} dan tawaran anda kekal dihantar; tiada butiran lain berubah.",
    { statusCapture: 1 }),
  P(/^New tutors match "(.+?)"$/,
    "نئے استاد \"{1}\" سے موزوں ہیں",
    "معلمون جدد يطابقون \"{1}\"",
    "新导师与“{1}”匹配",
    "Tutor baharu sepadan dengan \"{1}\""),
  P(/^(\d+) newly approved tutor\(s\) match your saved search\.$/,
    "{1} نئے منظور شدہ استاد آپ کی محفوظ تلاش سے موزوں ہیں۔",
    "{1} معلمون معتمدون جدد يطابقون بحثك المحفوظ.",
    "{1} 位新获批导师与您保存的搜索匹配。",
    "{1} tutor diluluskan baharu sepadan dengan carian tersimpan anda."),
  P(/^(.+?) starts (.+?) UTC\. Join opens 15 minutes before\.$/,
    "{1} {2} UTC پر شروع ہوگا۔ شامل ہونا 15 منٹ پہلے کھلے گا۔",
    "يبدأ {1} في {2} UTC. يُفتح الانضمام قبل 15 دقيقة.",
    "{1} 于 {2} UTC 开始。提前 15 分钟可加入。",
    "{1} bermula {2} UTC. Sertai dibuka 15 minit sebelum."),
  P(/^Our coordinator assigned (.+?) for (.+?)\. The tutor still needs to confirm; we will notify you\.$/,
    "ہمارے کوآرڈینیٹر نے {2} کے لیے {1} تفویض کیا۔ استاد کو ابھی تصدیق کرنا ہے؛ ہم اطلاع دیں گے۔",
    "عيّن منسقنا {1} لـ {2}. ما زال على المعلم التأكيد؛ سنعلمك.",
    "我们的协调员已为 {2} 指派 {1}。导师仍需确认；我们会通知您。",
    "Penyelaras kami menugaskan {1} untuk {2}. Tutor masih perlu mengesahkan; kami akan memaklumkan anda."),
  P(/^You were assigned a (.+?) lesson by our coordinator\. Please accept or decline before it expires\.$/,
    "ہمارے کوآرڈینیٹر نے آپ کو {1} سبق تفویض کیا۔ ختم ہونے سے پہلے قبول یا مسترد کریں۔",
    "عيّن لك منسقنا درس {1}. يرجى القبول أو الرفض قبل انتهائه.",
    "我们的协调员为您指派了 {1} 课程。请在过期前接受或拒绝。",
    "Anda ditugaskan pelajaran {1} oleh penyelaras kami. Sila terima atau tolak sebelum tamat tempoh."),
  P(/^(.+?) confirmed your (.+?)\. It is now scheduled\.$/,
    "{1} نے آپ کا {2} پکا کیا۔ اب مقرر ہے۔",
    "أكد {1} {2} الخاص بك. إنه مجدول الآن.",
    "{1} 已确认您的 {2}。现已安排。",
    "{1} mengesahkan {2} anda. Ia kini dijadualkan."),
  P(/^The owner of (.+?) offered to transfer ownership to you\. (.+)$/,
    "{1} کے مالک نے ملکیت آپ کو منتقل کرنے کی پیشکش کی۔ {2}",
    "عرض مالك {1} نقل الملكية إليك. {2}",
    "{1} 的所有者提出将所有权转移给您。{2}",
    "Pemilik {1} menawarkan pemindahan pemilikan kepada anda. {2}",
    { acceptCapture: 2 }),
  P(/^The ownership transfer offer for (.+?) expired without acceptance\. You remain the owner and can start a new transfer\.$/,
    "{1} کی ملکیت منتقلی پیشکش قبولیت کے بغیر ختم ہو گئی۔ آپ مالک رہیں گے اور نئی منتقلی شروع کر سکتے ہیں۔",
    "انتهى عرض نقل ملكية {1} دون قبول. تبقى المالك ويمكنك بدء نقل جديد.",
    "{1} 的所有权转移提议未经接受已过期。您仍是所有者，可以开始新的转移。",
    "Tawaran pemindahan pemilikan untuk {1} tamat tempoh tanpa penerimaan. Anda kekal pemilik dan boleh memulakan pemindahan baharu."),
  P(/^The offer to transfer ownership of (.+?) to you expired without acceptance\.$/,
    "{1} کی ملکیت آپ کو منتقل کرنے کی پیشکش قبولیت کے بغیر ختم ہو گئی۔",
    "انتهى عرض نقل ملكية {1} إليك دون قبول.",
    "将 {1} 所有权转移给您的提议未经接受已过期。",
    "Tawaran memindahkan pemilikan {1} kepada anda tamat tempoh tanpa penerimaan."),
  P(/^The recipient declined the ownership transfer of (.+?)\. You remain the owner\.$/,
    "وصول کنندہ نے {1} کی ملکیت منتقلی مسترد کی۔ آپ مالک رہیں گے۔",
    "رفض المستلم نقل ملكية {1}. تبقى المالك.",
    "接收者拒绝了 {1} 的所有权转移。您仍是所有者。",
    "Penerima menolak pemindahan pemilikan {1}. Anda kekal pemilik."),
  P(/^Ownership of (.+?) has been transferred\. You are now a team member with role (.+?)\.$/,
    "{1} کی ملکیت منتقل ہو گئی۔ اب آپ {2} کردار کے ساتھ ٹیم رکن ہیں۔",
    "نُقلت ملكية {1}. أنت الآن عضو فريق بدور {2}.",
    "{1} 的所有权已转移。您现在是角色为 {2} 的团队成员。",
    "Pemilikan {1} telah dipindahkan. Anda kini ahli pasukan dengan peranan {2}.",
    { statusCapture: 2 }),
  P(/^You now own (.+?)\. The previous owner remains a team member \((.+?)\)\.$/,
    "اب آپ {1} کے مالک ہیں۔ پچھلا مالک ٹیم رکن رہے گا ({2})۔",
    "أنت الآن مالك {1}. يبقى المالك السابق عضو فريق ({2}).",
    "您现在拥有 {1}。前所有者仍是团队成员（{2}）。",
    "Anda kini memiliki {1}. Pemilik sebelumnya kekal ahli pasukan ({2}).",
    { statusCapture: 2 }),
  P(/^The (.+?) invite for (.+?) expired without being accepted\. You can send a new invite\.$/,
    "{2} کے لیے {1} دعوت قبولیت کے بغیر ختم ہو گئی۔ نئی دعوت بھیج سکتے ہیں۔",
    "انتهت دعوة {1} لـ {2} دون قبول. يمكنك إرسال دعوة جديدة.",
    "给 {2} 的 {1} 邀请未经接受已过期。您可以发送新邀请。",
    "Jemputan {1} untuk {2} tamat tempoh tanpa diterima. Anda boleh menghantar jemputan baharu.",
    { statusCapture: 1 }),
  P(/^The (.+?) staff invite for (.+?) expired without being accepted\. You can send a new invite\.$/,
    "{2} کے لیے {1} عملہ دعوت قبولیت کے بغیر ختم ہو گئی۔ نئی دعوت بھیج سکتے ہیں۔",
    "انتهت دعوة موظفين {1} لـ {2} دون قبول. يمكنك إرسال دعوة جديدة.",
    "给 {2} 的 {1} 员工邀请未经接受已过期。您可以发送新邀请。",
    "Jemputan kakitangan {1} untuk {2} tamat tempoh tanpa diterima. Anda boleh menghantar jemputan baharu.",
    { statusCapture: 1 }),
  P(/^(\d+) upcoming booking\(s\) involve a suspended user\. Reason: (.+)$/,
    "{1} آئندہ بکنگ میں معطل صارف شامل ہے۔ وجہ: {2}",
    "{1} حجوزات قادمة تشمل مستخدمًا موقوفًا. السبب: {2}",
    "{1} 个即将到来的预订涉及被暂停用户。原因：{2}",
    "{1} tempahan akan datang melibatkan pengguna digantung. Sebab: {2}"),
  P(/^Support ticket SLA breached \((.+?)\)$/,
    "سپورٹ ٹکٹ SLA خلاف ورزی ({1})",
    "تجاوز SLA تذكرة الدعم ({1})",
    "支持工单 SLA 已违反（{1}）",
    "SLA tiket sokongan dilanggar ({1})"),
  P(/^Report SLA breached \((.+?)\)$/,
    "رپورٹ SLA خلاف ورزی ({1})",
    "تجاوز SLA البلاغ ({1})",
    "报告 SLA 已违反（{1}）",
    "SLA laporan dilanggar ({1})"),
  P(/^Ticket "(.+?)" was auto-escalated: (.+?)\.$/,
    "ٹکٹ \"{1}\" خودکار بڑھایا گیا: {2}۔",
    "صُعّدت التذكرة \"{1}\" تلقائيًا: {2}.",
    "工单“{1}”已自动升级：{2}。",
    "Tiket \"{1}\" dinaikkan secara automatik: {2}."),
  P(/^A report was auto-escalated: (.+?)\.$/,
    "رپورٹ خودکار بڑھائی گئی: {1}۔",
    "صُعّد بلاغ تلقائيًا: {1}.",
    "一份报告已自动升级：{1}。",
    "Laporan dinaikkan secara automatik: {1}."),
  P(/^A (.+?) case was assigned to you$/,
    "{1} کیس آپ کو تفویض ہوا",
    "عُيّنت لك قضية {1}",
    "一个 {1} 案件已指派给您",
    "Kes {1} ditugaskan kepada anda"),
  P(/^Outcome: (.+?)\. (.+)$/,
    "نتیجہ: {1}۔ {2}",
    "النتيجة: {1}. {2}",
    "结果：{1}。{2}",
    "Hasil: {1}. {2}",
    { statusCapture: 1 }),
  P(/^(\d+) free credits expire on (.+?)\. Use them before then; purchased credits never expire\.$/,
    "{1} مفت کریڈٹ {2} کو ختم ہوں گے۔ اس سے پہلے استعمال کریں؛ خریدے کریڈٹ کبھی ختم نہیں ہوتے۔",
    "تنتهي {1} أرصدة مجانية في {2}. استخدمها قبل ذلك؛ الأرصدة المشتراة لا تنتهي أبدًا.",
    "{1} 免费积分将于 {2} 过期。请在此之前使用；购买的积分永不过期。",
    "{1} kredit percuma tamat tempoh pada {2}. Gunakannya sebelum itu; kredit dibeli tidak pernah tamat tempoh."),
  P(/^(\d+) free credits reached their expiry date and were removed\. Purchased credits never expire\. Your balance is now (\d+) credits\.$/,
    "{1} مفت کریڈٹ میعاد ختم ہونے پر ہٹا دیے گئے۔ خریدے کریڈٹ کبھی ختم نہیں ہوتے۔ اب آپ کا بیلنس {2} کریڈٹ ہے۔",
    "بلغت {1} أرصدة مجانية تاريخ انتهائها وأُزيلت. الأرصدة المشتراة لا تنتهي أبدًا. رصيدك الآن {2} رصيد.",
    "{1} 免费积分已到期并被移除。购买的积分永不过期。您的余额现在为 {2} 积分。",
    "{1} kredit percuma mencapai tarikh tamat tempoh dan dibuang. Kredit dibeli tidak pernah tamat tempoh. Baki anda kini {2} kredit."),
  P(/^A fee of (.+?) was recorded for the learner \(record only, no charge taken\)\.$/,
    "سیکھنے والے کے لیے {1} فیس درج ہوئی (صرف ریکارڈ، کوئی چارج نہیں لیا گیا)۔",
    "سُجل رسم {1} للمتعلم (سجل فقط، لم يُفرض أي رسم).",
    "已为学员记录 {1} 费用（仅记录，未收取费用）。",
    "Yuran {1} direkodkan untuk pelajar (rekod sahaja, tiada caj diambil)."),
  P(/^The recorded fee of (.+?) on your booking was waived by the ChooseMyTutor team\. No payment was taken\.$/,
    "آپ کی بکنگ پر درج {1} فیس ChooseMyTutor ٹیم نے معاف کی۔ کوئی ادائیگی نہیں لی گئی۔",
    "أعفى فريق ChooseMyTutor رسم {1} المسجل على حجزك. لم يُؤخذ أي دفع.",
    "ChooseMyTutor 团队已免除您预订上记录的 {1} 费用。未收取任何付款。",
    "Yuran {1} yang direkodkan pada tempahan anda diketepikan oleh pasukan ChooseMyTutor. Tiada bayaran diambil."),
  P(/^The employer updated your application stage to (.+?)\. Keep contact inside ChooseMyTutor\. No payment is taken or promised by this record\.$/,
    "آجر نے آپ کی درخواست مرحلہ {1} کر دیا۔ رابطہ ChooseMyTutor کے اندر رکھیں۔ اس ریکارڈ سے کوئی ادائیگی نہیں لی جاتی یا وعدہ نہیں ہوتا۔",
    "حدّث صاحب العمل مرحلة طلبك إلى {1}. حافظ على الاتصال داخل ChooseMyTutor. لا يُؤخذ أي دفع أو يُوعَد بهذا السجل.",
    "雇主已将您的申请阶段更新为 {1}。请在 ChooseMyTutor 内保持联系。此记录不收取或承诺任何付款。",
    "Majikan mengemas kini peringkat permohonan anda kepada {1}. Kekalkan hubungan dalam ChooseMyTutor. Tiada bayaran diambil atau dijanjikan oleh rekod ini.",
    { statusCapture: 1 }),
  P(/^You were moved from the waitlist into "(.+?)"\.$/,
    "آپ انتظار فہرست سے \"{1}\" میں منتقل ہوئے۔",
    "نُقلت من قائمة الانتظار إلى \"{1}\".",
    "您已从候补名单移入“{1}”。",
    "Anda dipindahkan dari senarai menunggu ke \"{1}\"."),
  P(/^You are the tutor for "(.+?)" at (.+?)\.$/,
    "آپ {2} میں \"{1}\" کے استاد ہیں۔",
    "أنت معلم \"{1}\" في {2}.",
    "您是 {2}“{1}”的导师。",
    "Anda tutor untuk \"{1}\" di {2}."),
  P(/^"(.+?)" enrollment is now (.+?)\.$/,
    "\"{1}\" داخلہ اب {2} ہے۔",
    "التسجيل في \"{1}\" الآن {2}.",
    "“{1}”报名现在为 {2}。",
    "Pendaftaran \"{1}\" kini {2}.",
    { statusCapture: 2 }),
  P(/^Your enrollment in "(.+?)" is now (.+?)\.$/,
    "\"{1}\" میں آپ کا داخلہ اب {2} ہے۔",
    "تسجيلك في \"{1}\" الآن {2}.",
    "您在“{1}”的报名现在为 {2}。",
    "Pendaftaran anda dalam \"{1}\" kini {2}.",
    { statusCapture: 2 }),
  P(/^Your enrollment in "(.+?)" was renewed\. No payment was taken\.$/,
    "\"{1}\" میں آپ کا داخلہ تجدید ہوا۔ کوئی ادائیگی نہیں لی گئی۔",
    "جُدد تسجيلك في \"{1}\". لم يُؤخذ أي دفع.",
    "您在“{1}”的报名已续期。未收取任何付款。",
    "Pendaftaran anda dalam \"{1}\" diperbaharui. Tiada bayaran diambil."),
  P(/^Your enrollment in "(.+?)" has expired\. Request a seat again from Group classes to continue; no payment is taken while payments are off\.$/,
    "\"{1}\" میں آپ کا داخلہ ختم ہو گیا۔ جاری رکھنے کے لیے گروپ کلاسز سے دوبارہ نشست مانگیں؛ ادائیگیاں بند ہونے تک کوئی ادائیگی نہیں لی جاتی۔",
    "انتهى تسجيلك في \"{1}\". اطلب مقعدًا مجددًا من الفصول الجماعية للمتابعة؛ لا يُؤخذ أي دفع ما دامت المدفوعات متوقفة.",
    "您在“{1}”的报名已过期。请从小组班再次申请座位以继续；付款关闭期间不收取任何付款。",
    "Pendaftaran anda dalam \"{1}\" telah tamat tempoh. Minta tempat semula dari kelas Kumpulan untuk meneruskan; tiada bayaran diambil selagi pembayaran ditutup."),
  P(/^The "(.+?)" session on (.+?) \((.+?)\) was cancelled\.$/,
    "\"{1}\" سیشن {2} ({3}) کو منسوخ ہوا۔",
    "أُلغيت جلسة \"{1}\" في {2} ({3}).",
    "“{1}”课程于 {2}（{3}）取消。",
    "Sesi \"{1}\" pada {2} ({3}) dibatalkan."),
  P(/^Your request for "(.+?)" was (.+?)\.(?: Note: (.+))?$/,
    "\"{1}\" کے لیے آپ کی درخواست {2} ہوئی۔{3}",
    "طلبك لـ \"{1}\" كان {2}.{3}",
    "您对“{1}”的申请已{2}。{3}",
    "Permintaan anda untuk \"{1}\" {2}.{3}",
    { statusCapture: 2, noteCapture: 3 }),
  P(/^Your resource "(.+?)" is now (.+?)\.$/,
    "آپ کا وسیلہ \"{1}\" اب {2} ہے۔",
    "موردك \"{1}\" الآن {2}.",
    "您的资源“{1}”现在为 {2}。",
    "Sumber anda \"{1}\" kini {2}.",
    { statusCapture: 2 }),
  P(/^Your refund request for "(.+?)" is (.+?)\. No money moved \(payments are OFF\)\.$/,
    "\"{1}\" کے لیے آپ کی رقم واپسی درخواست {2} ہے۔ کوئی رقم نہیں چلی (ادائیگیاں بند ہیں)۔",
    "طلب استردادك لـ \"{1}\" {2}. لم يتحرك أي مال (المدفوعات متوقفة).",
    "您对“{1}”的退款申请为 {2}。未转移款项（付款已关闭）。",
    "Permintaan bayaran balik anda untuk \"{1}\" {2}. Tiada wang bergerak (pembayaran DITUTUP).",
    { statusCapture: 2 }),
  P(/^Refund request for "(.+?)" \(record-only while payments are OFF\)\.$/,
    "\"{1}\" کے لیے رقم واپسی درخواست (ادائیگیاں بند ہونے تک صرف ریکارڈ)۔",
    "طلب استرداد لـ \"{1}\" (سجل فقط ما دامت المدفوعات متوقفة).",
    "“{1}”的退款申请（付款关闭期间仅记录）。",
    "Permintaan bayaran balik untuk \"{1}\" (rekod sahaja selagi pembayaran DITUTUP)."),
  P(/^A (.+?) report needs review for resource "(.+?)"\.$/,
    "وسیلہ \"{2}\" کے لیے {1} رپورٹ جائزہ درکار ہے۔",
    "بلاغ {1} يحتاج مراجعة للمورد \"{2}\".",
    "资源“{2}”有一份 {1} 报告需要审查。",
    "Laporan {1} memerlukan semakan untuk sumber \"{2}\"."),
  P(/^A (.+?) report was filed against your resource "(.+?)"\. Admin will review it; the resource stays listed unless admin suspends it\. Reporter details are not shared\.$/,
    "آپ کے وسیلے \"{2}\" کے خلاف {1} رپورٹ جمع ہوئی۔ ایڈمن جائزہ لے گا؛ وسیلہ درج رہے گا جب تک ایڈمن معطل نہ کرے۔ رپورٹ کنندہ تفصیلات نہیں دی جاتیں۔",
    "قُدّم بلاغ {1} ضد موردك \"{2}\". سيراجعه المشرف؛ يبقى المورد مدرجًا ما لم يوقفه المشرف. لا تُشارك تفاصيل المبلّغ.",
    "有人对您的资源“{2}”提交了 {1} 报告。管理员将审查；除非管理员暂停，资源保持列出。不分享报告者信息。",
    "Laporan {1} difailkan terhadap sumber anda \"{2}\". Admin akan menyemaknya; sumber kekal disenaraikan melainkan admin menggantungnya. Butiran pelapor tidak dikongsi."),
  P(/^Seller filed a counter-notice \((.+?)\) for "(.+?)"\. The resource stays suspended during review\.$/,
    "فروخت کنندہ نے \"{2}\" کے لیے جوابی نوٹس ({1}) جمع کیا۔ جائزے کے دوران وسیلہ معطل رہے گا۔",
    "قدّم البائع إشعارًا مضادًا ({1}) لـ \"{2}\". يبقى المورد موقوفًا أثناء المراجعة.",
    "卖家为“{2}”提交了反通知（{1}）。审查期间资源保持暂停。",
    "Penjual memfailkan notis balas ({1}) untuk \"{2}\". Sumber kekal digantung semasa semakan."),
  P(/^Seller appealed the upheld counter-notice for "(.+?)"\. The resource stays suspended during appeal review\.$/,
    "فروخت کنندہ نے \"{1}\" کے برقرار جوابی نوٹس پر اپیل کی۔ اپیل جائزے کے دوران وسیلہ معطل رہے گا۔",
    "استأنف البائع الإشعار المضاد المؤيد لـ \"{1}\". يبقى المورد موقوفًا أثناء مراجعة الاستئناف.",
    "卖家对“{1}”被维持的反通知提出申诉。申诉审查期间资源保持暂停。",
    "Penjual merayu notis balas yang dikekalkan untuk \"{1}\". Sumber kekal digantung semasa semakan rayuan."),
  P(/^Counter-notice\/appeal (.+?) is past its review SLA \(escalation level (\d+)\)\. Resource stays suspended during review\.$/,
    "جوابی نوٹس/اپیل {1} جائزہ SLA سے گزر گئی (بڑھاؤ درجہ {2})۔ جائزے کے دوران وسیلہ معطل رہے گا۔",
    "الإشعار المضاد/الاستئناف {1} تجاوز SLA المراجعة (مستوى التصعيد {2}). يبقى المورد موقوفًا أثناء المراجعة.",
    "反通知/申诉 {1} 已超过审查 SLA（升级级别 {2}）。审查期间资源保持暂停。",
    "Notis balas/rayuan {1} melepasi SLA semakan (tahap peningkatan {2}). Sumber kekal digantung semasa semakan."),
  P(/^Takedown report (.+?) is past its review SLA \(escalation level (\d+)\)\.$/,
    "ٹیک ڈاؤن رپورٹ {1} جائزہ SLA سے گزر گئی (بڑھاؤ درجہ {2})۔",
    "بلاغ الإزالة {1} تجاوز SLA المراجعة (مستوى التصعيد {2}).",
    "下架报告 {1} 已超过审查 SLA（升级级别 {2}）。",
    "Laporan penurunan {1} melepasi SLA semakan (tahap peningkatan {2})."),
  P(/^A strike was voided after restoration\. Active strikes now: (\d+)\.( Your repeat-infringer account suspension is lifted\.)?$/,
    "بحالی کے بعد اسٹرائیک منسوخ ہوئی۔ اب فعال اسٹرائیکس: {1}۔{2}",
    "أُلغيت مخالفة بعد الاستعادة. المخالفات النشطة الآن: {1}.{2}",
    "恢复后一次警告已撤销。当前有效警告：{1}。{2}",
    "Strike dibatalkan selepas pemulihan. Strike aktif kini: {1}.{2}",
    { liftedCapture: 2 }),
  P(/^An upheld takedown of "(.+?)" recorded strike (\d+) \(warning at (\d+), account suspension at (\d+) within the policy window\)\.(.+)$/,
    "\"{1}\" کے برقرار ٹیک ڈاؤن پر اسٹرائیک {2} درج ہوئی (تنبیہ {3} پر، پالیسی مدت میں {4} پر اکاؤنٹ معطلی)۔{5}",
    "سجلت إزالة مؤيدة لـ \"{1}\" مخالفة {2} (تحذير عند {3}، إيقاف الحساب عند {4} ضمن نافذة السياسة).{5}",
    "“{1}”被维持下架，记录警告 {2}（{3} 次警告，政策期内 {4} 次暂停账户）。{5}",
    "Penurunan dikekalkan \"{1}\" merekodkan strike {2} (amaran pada {3}, penggantungan akaun pada {4} dalam tempoh polisi).{5}",
    { strikeTailCapture: 5 }),
  P(/^You will teach the "(.+?)" session on (.+?) as substitute\. You can view the meeting link and mark attendance for that session\.$/,
    "آپ {2} کو \"{1}\" سیشن متبادل کے طور پر پڑھائیں گے۔ میٹنگ لنک دیکھ سکتے ہیں اور اس سیشن کی حاضری لگا سکتے ہیں۔",
    "ستدرّس جلسة \"{1}\" في {2} كبديل. يمكنك عرض رابط الاجتماع وتسجيل حضور تلك الجلسة.",
    "您将于 {2} 代课“{1}”课程。您可以查看会议链接并为该课程标记出勤。",
    "Anda akan mengajar sesi \"{1}\" pada {2} sebagai pengganti. Anda boleh melihat pautan mesyuarat dan menanda kehadiran sesi itu."),
  P(/^Please accept or decline teaching the "(.+?)" session on (.+?) as substitute\.$/,
    "براہ کرم {2} کو \"{1}\" سیشن متبادل پڑھانا قبول یا مسترد کریں۔",
    "يرجى قبول أو رفض تدريس جلسة \"{1}\" في {2} كبديل.",
    "请接受或拒绝于 {2} 代课“{1}”课程。",
    "Sila terima atau tolak mengajar sesi \"{1}\" pada {2} sebagai pengganti."),
  P(/^A substitute was (assigned to|requested for) your "(.+?)" session on (.+?)\.$/,
    "آپ کے {3} والے \"{2}\" سیشن کے لیے متبادل {1}۔",
    "بديل {1} جلستك \"{2}\" في {3}.",
    "已为您的“{2}”课程（{3}）{1}代课。",
    "Pengganti {1} sesi \"{2}\" anda pada {3}.",
    { substituteModeCapture: 1 }),
  P(/^The substitute (accepted|declined) your "(.+?)" session on (.+?)\.$/,
    "متبادل نے {3} والے آپ کے \"{2}\" سیشن کو {1}۔",
    "البديل {1} جلستك \"{2}\" في {3}.",
    "代课教师已{1}您 {3} 的“{2}”课程。",
    "Pengganti {1} sesi \"{2}\" anda pada {3}.",
    { acceptDeclineCapture: 1 }),
  P(/^You are no longer (?:a|the) substitute for the "(.+?)" session on (.+?)\.$/,
    "اب آپ {2} والے \"{1}\" سیشن کے متبادل نہیں ہیں۔",
    "لم تعد بديلًا لجلسة \"{1}\" في {2}.",
    "您不再是 {2}“{1}”课程的代课教师。",
    "Anda bukan lagi pengganti untuk sesi \"{1}\" pada {2}."),
  P(/^Subscription reminder: (.+)$/,
    "رکنیت یاد دہانی: {1}",
    "تذكير بالاشتراك: {1}",
    "订阅提醒：{1}",
    "Peringatan langganan: {1}"),
  P(/^Tutor profile (.+)$/,
    "استاد پروفائل {1}",
    "ملف المعلم {1}",
    "导师资料 {1}",
    "Profil tutor {1}",
    { statusCapture: 1 }),
  P(/^(.+?) — (.+?)( \(record-only: no money moved\))$/,
    "{1} — {2}{3}",
    "{1} — {2}{3}",
    "{1} — {2}{3}",
    "{1} — {2}{3}",
    { recordOnlyCapture: 3, emDashOnly: true }),
  P(/^(.+?) \((permanent|until .+?)\)\. Contact support from the Help page if you think this is a mistake\.$/,
    "{1} ({2})۔ اگر غلطی لگے تو مدد صفحے سے سپورٹ سے رابطہ کریں۔",
    "{1} ({2}). اتصل بالدعم من صفحة المساعدة إذا ظننت أن هذا خطأ.",
    "{1}（{2}）。如果您认为这是错误，请从帮助页面联系支持。",
    "{1} ({2}). Hubungi sokongan dari halaman Bantuan jika anda fikir ini kesilapan.",
    { suspensionCapture: 2 }),
  P(/^(?:Your resource|Resource) "(.+?)": report (.+?), resource is now (.+?)\. Reason: (.+)$/,
    "آپ کا وسیلہ \"{1}\": رپورٹ {2}، وسیلہ اب {3} ہے۔ وجہ: {4}",
    "موردك \"{1}\": البلاغ {2}، المورد الآن {3}. السبب: {4}",
    "您的资源“{1}”：报告 {2}，资源现在为 {3}。原因：{4}",
    "Sumber anda \"{1}\": laporan {2}, sumber kini {3}. Sebab: {4}",
    { statusCaptures: [2, 3], reasonCapture: 4 }),
  P(/^Your (.+?) for "(.+?)" is (.+?); resource is now (.+?)\. Reason: (.+?)( You may appeal once within the policy window\.)?$/,
    "آپ کی {1} \"{2}\" کے لیے {3} ہے؛ وسیلہ اب {4} ہے۔ وجہ: {5}{6}",
    "{1} الخاص بك لـ \"{2}\" {3}؛ المورد الآن {4}. السبب: {5}{6}",
    "您对“{2}”的 {1} 为 {3}；资源现在为 {4}。原因：{5}{6}",
    "{1} anda untuk \"{2}\" {3}; sumber kini {4}. Sebab: {5}{6}",
    { statusCaptures: [3, 4], reasonCapture: 5, appealCapture: 6 }),
  P(/^Your takedown report was reviewed$/,
    "آپ کی ٹیک ڈاؤن رپورٹ کا جائزہ ہوا",
    "رُوجع بلاغ الإزالة الخاص بك",
    "您的下架报告已审查",
    "Laporan penurunan anda disemak"),
  P(/^Counter-notice decision on your report$/,
    "آپ کی رپورٹ پر جوابی نوٹس فیصلہ",
    "قرار الإشعار المضاد على بلاغك",
    "关于您报告的反通知决定",
    "Keputusan notis balas pada laporan anda"),
  ];

  const PHRASE = {
    capped: { ur: "، حد کے ساتھ", ar: "، بحد أقصى", zh: "，有上限", ms: ", dihadkan" },
    trunc: (n, cap, total, lang) => ({
      ur: ` (${cap} کی حد پر کٹا، کل ${total})`,
      ar: ` (مقتطع عند حد ${cap} من ${total})`,
      zh: `（在 ${cap} 上限处截断，共 ${total}）`,
      ms: ` (dipotong pada had ${cap} daripada ${total})` }[lang]),
    cappedAt: { ur: "، حد ", ar: "، بحد أقصى ", zh: "，上限 ", ms: ", dihadkan pada " },
    processNow: { ur: "، یا نیچے ابھی پروسیس کریں", ar: "، أو عالج الآن أدناه",
      zh: "，或在下方立即处理", ms: ", atau Proses sekarang di bawah" },
    promoted: { ur: "، انتظار سے {n} پرانی کلاس میں داخل",
      ar: "، وتمت ترقية {n} من قائمة الانتظار في الفصل القديم",
      zh: "，{n} 位候补学员已在原班级递补",
      ms: ", {n} pelajar senarai menunggu dinaikkan dalam kelas lama" },
    promotedOnly: { ur: " انتظار سے {n} داخل ہو گیا۔",
      ar: " تمت ترقية {n} من قائمة الانتظار.",
      zh: " {n} 位候补学员已递补。",
      ms: " {n} pelajar senarai menunggu dinaikkan." },
    waitlist: { ur: " · انتظار {n}", ar: " · قائمة الانتظار {n}",
      zh: " · 候补 {n}", ms: " · senarai menunggu {n}" },
    proposed: { ur: " · تجویز کردہ {n}…", ar: " · المقترح {n}…",
      zh: " · 建议 {n}…", ms: " · dicadangkan {n}…" },
    note: { ur: " نوٹ: {n}", ar: " ملاحظة: {n}", zh: " 备注：{n}", ms: " Nota: {n}" },
    resubmit: {
      "Edit it and resubmit it for review, or post a new requirement.":
        { ur: "اسے درست کر کے جائزے کے لیے دوبارہ جمع کریں، یا نئی ضرورت شائع کریں۔",
          ar: "عدّله وأعد تقديمه للمراجعة، أو انشر متطلبًا جديدًا.",
          zh: "请编辑后重新提交审核，或发布新需求。",
          ms: "Sunting dan hantar semula untuk semakan, atau siarkan keperluan baharu." },
      "You can repost a corrected requirement.":
        { ur: "درست ضرورت دوبارہ شائع کر سکتے ہیں۔",
          ar: "يمكنك إعادة نشر متطلب مصحح.",
          zh: "您可以重新发布更正后的需求。",
          ms: "Anda boleh menyiarkan semula keperluan yang dibetulkan." } },
    accept: {
      "First accept the team invite, then accept the transfer on the Team page.":
        { ur: "پہلے ٹیم دعوت قبول کریں، پھر ٹیم صفحے پر منتقلی قبول کریں۔",
          ar: "اقبل دعوة الفريق أولًا، ثم اقبل النقل في صفحة الفريق.",
          zh: "先接受团队邀请，然后在团队页面接受转移。",
          ms: "Terima jemputan pasukan dahulu, kemudian terima pemindahan di halaman Pasukan." },
      "Accept or decline it on the Team page.":
        { ur: "ٹیم صفحے پر قبول یا مسترد کریں۔",
          ar: "اقبله أو ارفضه في صفحة الفريق.",
          zh: "在团队页面接受或拒绝。",
          ms: "Terima atau tolaknya di halaman Pasukan." } },
    lifted: { ur: " آپ کی بار بار خلاف ورزی اکاؤنٹ معطلی ختم ہو گئی۔",
      ar: " رُفع إيقاف حسابك كمخالف متكرر.",
      zh: " 您的重复侵权账户暂停已解除。",
      ms: " Penggantungan akaun pesalah berulang anda ditarik balik." },
    recordOnly: { ur: " (صرف ریکارڈ: کوئی رقم نہیں چلی)",
      ar: " (سجل فقط: لم يتحرك أي مال)",
      zh: "（仅记录：未转移款项）",
      ms: " (rekod sahaja: tiada wang bergerak)" },
    substituteMode: {
      "assigned to": { ur: "مقرر ہوا", ar: "عُيّن لـ", zh: "已指派", ms: "ditugaskan untuk" },
      "requested for": { ur: "مانگا گیا", ar: "طُلب لـ", zh: "已申请", ms: "diminta untuk" } },
    acceptDecline: {
      accepted: { ur: "قبول کیا", ar: "قبل", zh: "接受", ms: "menerima" },
      declined: { ur: "مسترد کیا", ar: "رفض", zh: "拒绝", ms: "menolak" } },
    suspension: {
      permanent: { ur: "مستقل", ar: "دائم", zh: "永久", ms: "kekal" },
      until: { ur: "تک ", ar: "حتى ", zh: "至 ", ms: "sehingga " } },
    appeal: { ur: " پالیسی مدت میں ایک بار اپیل کر سکتے ہیں۔",
      ar: " يمكنك الاستئناف مرة واحدة ضمن نافذة السياسة.",
      zh: " 您可在政策期内申诉一次。",
      ms: " Anda boleh merayu sekali dalam tempoh polisi." },
    strikeTail: [
      [/^Your account is suspended for (\d+) days under the draft policy; you may still file a counter-notice\/appeal\.$/,
        { ur: "مسودہ پالیسی کے تحت آپ کا اکاؤنٹ {n} دن معطل ہے؛ پھر بھی جوابی نوٹس/اپیل جمع کر سکتے ہیں۔",
          ar: "حسابك موقوف {n} يوم بموجب السياسة المسودة؛ ما زال بإمكانك تقديم إشعار مضاد/استئناف.",
          zh: "根据政策草案，您的账户暂停 {n} 天；您仍可提交反通知/申诉。",
          ms: "Akaun anda digantung {n} hari di bawah polisi draf; anda masih boleh memfailkan notis balas/rayuan." }],
      [/^Further upheld takedowns may suspend your account\.$/,
        { ur: "مزید برقرار ٹیک ڈاؤن اکاؤنٹ معطل کر سکتے ہیں۔",
          ar: "قد توقف إزالات مؤيدة أخرى حسابك.",
          zh: "进一步维持下架可能暂停您的账户。",
          ms: "Penurunan dikekalkan selanjutnya boleh menggantung akaun anda." }],
      [/^You may file a counter-notice\/appeal\.$/,
        { ur: "جوابی نوٹس/اپیل جمع کر سکتے ہیں۔",
          ar: "يمكنك تقديم إشعار مضاد/استئناف.",
          zh: "您可以提交反通知/申诉。",
          ms: "Anda boleh memfailkan notis balas/rayuan." }] ],
    countLabel: {
      clicks: { ur: "کلک", ar: "نقرات", zh: "点击", ms: "klik" },
      conversions: { ur: "تبدیلیاں", ar: "تحويلات", zh: "转化", ms: "penukaran" },
      "open flags": { ur: "کھلے flags", ar: "أعلام مفتوحة", zh: "开放标记", ms: "bendera terbuka" } }
  };
  function renderPattern(pat, m, lang) {
    const tpl = pat.t[lang];
    if (!tpl) return null;
    const vals = m.slice();
    for (let i = 1; i < vals.length; i++) {
      if (vals[i] != null && (vals[i].length > 400 || /[\u0000]/.test(vals[i])))
        return null;
    }
    const o = pat.opts;
    const set = (idx, v) => { if (idx) vals[idx] = v; };
    if (o.statusCaptures) o.statusCaptures.forEach((i) =>
      set(i, enumWord(vals[i], lang) || vals[i]));
    if (o.reasonCapture && vals[o.reasonCapture] === "under review")
      set(o.reasonCapture, enumWord("in_review", lang));
    if (o.suspensionCapture) set(o.suspensionCapture,
      vals[o.suspensionCapture] === "permanent"
        ? PHRASE.suspension.permanent[lang]
        : PHRASE.suspension.until[lang]
          + vals[o.suspensionCapture].replace(/^until /, ""));
    if (o.appealCapture) set(o.appealCapture,
      vals[o.appealCapture] ? PHRASE.appeal[lang] : "");
    if (o.strikeTailCapture) {
      const tail = String(vals[o.strikeTailCapture] || "").trim();
      let done = tail;
      for (const [re, words] of PHRASE.strikeTail) {
        const mm = re.exec(tail);
        if (mm) { done = words[lang].replace("{n}", mm[1] || ""); break; }
      }
      set(o.strikeTailCapture, done ? " " + done : "");
    }
    if (o.statusCapture) set(o.statusCapture,
      enumWord(vals[o.statusCapture], lang) || vals[o.statusCapture]);
    if (o.yesNoCaptures) o.yesNoCaptures.forEach((i) =>
      set(i, enumWord(vals[i], lang) || vals[i]));
    if (o.cappedCapture) set(o.cappedCapture,
      vals[o.cappedCapture] ? PHRASE.capped[lang] : "");
    if (o.truncCapture) set(o.truncCapture, vals[o.truncCapture]
      ? PHRASE.trunc(0, vals[3], vals[4], lang) : "");
    if (o.cappedAtCapture) set(o.cappedAtCapture, vals[o.cappedAtCapture]
      ? PHRASE.cappedAt[lang] + vals[4] : "");
    if (o.processNowCapture) set(o.processNowCapture,
      vals[o.processNowCapture] ? PHRASE.processNow[lang] : "");
    if (o.promotedCapture) set(o.promotedCapture, vals[o.promotedCapture]
      ? PHRASE.promoted[lang].replace("{n}", vals[o.promotedCapture]) : "");
    if (o.promotedOnlyCapture) set(o.promotedOnlyCapture,
      vals[o.promotedOnlyCapture]
        ? PHRASE.promotedOnly[lang].replace("{n}", vals[o.promotedOnlyCapture]) : "");
    if (o.waitlistCapture) set(o.waitlistCapture, vals[o.waitlistCapture]
      ? PHRASE.waitlist[lang].replace("{n}", vals[o.waitlistCapture]) : "");
    if (o.proposedCapture) set(o.proposedCapture, vals[o.proposedCapture]
      ? PHRASE.proposed[lang].replace("{n}", vals[o.proposedCapture]) : "");
    if (o.noteCapture) set(o.noteCapture, vals[o.noteCapture]
      ? PHRASE.note[lang].replace("{n}", vals[o.noteCapture]) : "");
    if (o.resubmitCapture) set(o.resubmitCapture,
      (PHRASE.resubmit[vals[o.resubmitCapture]] || {})[lang]
        || vals[o.resubmitCapture]);
    if (o.acceptCapture) set(o.acceptCapture,
      (PHRASE.accept[vals[o.acceptCapture]] || {})[lang]
        || vals[o.acceptCapture]);
    if (o.liftedCapture) set(o.liftedCapture,
      vals[o.liftedCapture] ? PHRASE.lifted[lang] : "");
    if (o.recordOnlyCapture) set(o.recordOnlyCapture,
      vals[o.recordOnlyCapture] ? PHRASE.recordOnly[lang] : "");
    if (o.substituteModeCapture) set(o.substituteModeCapture,
      (PHRASE.substituteMode[vals[o.substituteModeCapture]] || {})[lang]
        || vals[o.substituteModeCapture]);
    if (o.acceptDeclineCapture) set(o.acceptDeclineCapture,
      (PHRASE.acceptDecline[vals[o.acceptDeclineCapture]] || {})[lang]
        || vals[o.acceptDeclineCapture]);
    if (o.countLabelCapture) set(o.countLabelCapture,
      (PHRASE.countLabel[vals[o.countLabelCapture]] || {})[lang]
        || vals[o.countLabelCapture]);
    if (o.enumCountsCapture) set(o.enumCountsCapture,
      String(vals[o.enumCountsCapture]).replace(
        /\b([a-z]+(?:_[a-z]+)*)\s+(\d+)\b/g,
        (whole, k, n) => (enumWord(k, lang) || k) + " " + n));
    return tpl.replace(/\{(\d+)\}/g, (whole, n, offset) => {
      const v = vals[Number(n)] == null ? "" : vals[Number(n)];
      /* code tokens (money_moved=false) stay byte-verbatim, no isolates */
      return tpl[offset - 1] === "=" ? v : iso(v, lang);
    });
  }
  /* ctx: {statusish} parent looks like pill/badge/chip; {option} parent is
     OPTION; {bold} parent is B/STRONG (bare enum/status values only). */
  function translateText(raw, lang, ctx) {
    if (!raw || lang === "en" || !ROW[lang]) return null;
    const text = String(raw).trim().replace(/\s+/g, " ");
    if (!text || text.length > 4000) return null;
    if (ROW[lang][text] && ROW[lang][text] !== text) return ROW[lang][text];
    for (const pat of PATTERNS37) {
      const m = pat.re.exec(text);
      if (m) { const out = renderPattern(pat, m, lang);
        if (out && out !== text) return out; }
    }
    if (ctx && (ctx.statusish || ctx.option || ctx.bold
        || /^[a-z]+(?:_[a-z]+)+$/.test(text))) {
      const w = enumWord(text, lang);
      if (w && w !== text) return w;
    }
    return null;
  }

  let translating = false;
  const seen = typeof WeakMap !== "undefined" ? new WeakMap() : null;
  function translate37() {
    const lang = uiLang();
    if (lang === "en" || translating || typeof document === "undefined"
        || !document.body) return;
    translating = true;
    try {
      const titleOut = translateText(document.title, lang);
      if (titleOut) document.title = titleOut;
      /* Title/meta only: robots, canonical and hreflang are never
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
      if (parent && parent.closest && parent.closest('.wordmark,.notranslate,[translate="no"]')) return;
        if (!parent || /^(SCRIPT|STYLE|TEXTAREA|CODE)$/.test(parent.tagName)) return;
        if (parent.closest && parent.closest("[data-no-i18n],[contenteditable='true'],.ui-lang-select")) return;
        const cls = String(parent.className || "");
        const out = translateText(raw, lang, {
          statusish: /pill|badge|status|chip/.test(cls),
          option: parent.tagName === "OPTION",
          bold: /^(B|STRONG)$/.test(parent.tagName)
        });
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
  const api = { rows: ROWS37.length, patterns: PATTERNS37.length,
    enums: Object.keys(ENUM).length, translate: translate37, translateText };
  if (typeof window !== "undefined") window.LerestaPhase37b = api;
  if (typeof document !== "undefined" && typeof window !== "undefined") {
    let timer = null;
    const tick = () => { clearTimeout(timer); timer = setTimeout(translate37, 60); };
    window.addEventListener("hashchange", tick);
    window.addEventListener("popstate", tick);
    document.addEventListener("DOMContentLoaded", tick);
    const observe = () => {
      if (document.body) new MutationObserver(tick)
        .observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    if (document.body) observe();
    else document.addEventListener("DOMContentLoaded", observe);
    setTimeout(translate37, 100);
    setTimeout(translate37, 800);
    setTimeout(translate37, 2000);
  }
})();
