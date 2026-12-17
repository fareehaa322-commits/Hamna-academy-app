"use strict";
/* Phase 7 (2026-12-17) launch gates: tutor onboarding checklist/submit,
   compare-view Accept + Message actions, booking join-window panel,
   staff MFA enrollment gate for privileged roles, hard-coded template
   English sweep (UR/AR/ZH/MS). Payments OFF, home OFF, fee OFF. */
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
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };
  const curPage = () => location.pathname.replace(/^\/+|\/+$/g, "") ||
    location.hash.replace(/^#\/?/, "").split("?")[0];

  /* ---------- hard-coded template English sweep ---------- */
  /* [EN, UR, AR, ZH, MS] for copy that lives outside t()/tt() templates
     (phase1 plan/HAMNA/payments cards, finance labels, provider cards). */
  const ROWS7 = [
    ["Student Premium & teacher plans","اسٹوڈنٹ پریمیم اور استاد plans","بريميوم الطالب وخطط المعلم","学生高级版与教师计划","Premium Pelajar & pelan tutor"],
    ["Prices below read live from admin settings. Buying is OFF until payments open and the owner approves live charges — admin can grant Premium manually today. Plans renew monthly, can be cancelled any time before renewal, and access continues until the paid period expires; no plan auto-charges while payments are OFF.",
     "نیچے قیمتیں ایڈمن ترتیبات سے لائیو پڑھی جاتی ہیں۔ خریداری بند ہے جب تک ادائیگیاں کھلیں اور مالک لائیو چارج منظور کرے — آج ایڈمن دستی طور پر پریمیم دے سکتا ہے۔ plans ماہانہ تجدید ہوتے ہیں، تجدید سے پہلے کسی بھی وقت منسوخ ہو سکتے ہیں، اور رسائی ادا شدہ مدت ختم ہونے تک رہتی ہے؛ ادائیگیاں بند ہونے تک کوئی plan خودکار چارج نہیں کرتا۔",
     "تُقرأ الأسعار أدناه مباشرة من إعدادات المشرف. الشراء متوقف حتى تُفتح المدفوعات ويوافق المالك على الرسوم الحية — يمكن للمشرف منح البريميوم يدويًا اليوم. تتجدد الخطط شهريًا ويمكن إلغاؤها في أي وقت قبل التجديد، ويستمر الوصول حتى انتهاء الفترة المدفوعة؛ لا خطة تُخصم تلقائيًا أثناء إيقاف المدفوعات.",
     "以下价格实时读取自管理员设置。在付款开放且所有者批准实时收费之前，购买功能关闭——管理员今天可以手动授予高级版。计划按月续订，可在续订前随时取消，访问持续到付费期结束；付款关闭期间任何计划都不会自动收费。",
     "Harga di bawah dibaca langsung dari tetapan admin. Pembelian DITUTUP sehingga pembayaran dibuka dan pemilik meluluskan caj langsung — admin boleh memberi Premium secara manual hari ini. Pelan diperbaharui bulanan, boleh dibatalkan pada bila-bila masa sebelum pembaharuan, dan akses berterusan sehingga tempoh berbayar tamat; tiada pelan caj automatik semasa pembayaran DITUTUP."],
    ["Student Premium","اسٹوڈنٹ پریمیم","بريميوم الطالب","学生高级版","Premium Pelajar"],
    ["Teacher Starter","استاد اسٹارٹر","المعلم المبتدئ","教师入门版","Tutor Starter"],
    ["Teacher Pro","استاد پرو","المعلم المحترف","教师专业版","Tutor Pro"],
    ["Teacher Premium","استاد پریمیم","بريميوم المعلم","教师高级版","Premium Tutor"],
    ["Priority tutor matching and earlier access to new tutors","ترجیحی استاد میچنگ اور نئے اساتذہ تک جلد رسائی","مطابقة معلم ذات أولوية ووصول أبكر إلى المعلمين الجدد","优先匹配导师并更早接触新导师","Padanan tutor keutamaan dan akses lebih awal kepada tutor baharu"],
    ["Featured requirement shown to more tutors","نمایاں طلب زیادہ اساتذہ کو دکھائی جاتی ہے","طلب مميز يظهر لمعلمين أكثر","精选需求展示给更多导师","Keperluan terpilih ditunjukkan kepada lebih ramai tutor"],
    ["Premium badge on your profile","آپ کے پروفائل پر پریمیم بیج","شارة بريميوم على ملفك","您的资料上的高级徽章","Lencana Premium pada profil anda"],
    ["Cancel any time; access until period expiry","کسی بھی وقت منسوخ کریں؛ رسائی مدت ختم ہونے تک","ألغِ في أي وقت؛ الوصول حتى انتهاء الفترة","随时取消；访问至期满","Batal pada bila-bila masa; akses sehingga tempoh tamat"],
    ["Standard search listing","معیاری تلاش فہرست","إدراج بحث قياسي","标准搜索列表","Penyenaraian carian standard"],
    ["Everything in Starter","اسٹارٹر کی سب کچھ","كل ما في المبتدئ","入门版全部功能","Semua dalam Starter"],
    ["Higher search ranking + Featured badge eligibility","اونچی تلاش درجہ بندی + نمایاں بیج اہلیت","ترتيب بحث أعلى + أهلية شارة مميز","更高搜索排名 + 精选徽章资格","Kedudukan carian lebih tinggi + kelayakan lencana Terpilih"],
    ["Half-price lead credits","آدھی قیمت لیڈ کریڈٹ","رصيد عملاء بنصف السعر","半价线索积分","Kredit lead separuh harga"],
    ["Everything in Pro","پرو کی سب کچھ","كل ما في المحترف","专业版全部功能","Semua dalam Pro"],
    ["Top search ranking and earliest access to new requirements","سب سے اونچی تلاش درجہ بندی اور نئی طلبات تک سب سے جلد رسائی","أعلى ترتيب بحث وأبكر وصول إلى الطلبات الجديدة","最高搜索排名并最早接触新需求","Kedudukan carian teratas dan akses paling awal kepada keperluan baharu"],
    ["Half-price lead credits and Featured discount","آدھی قیمت لیڈ کریڈٹ اور نمایاں رعایت","رصيد عملاء بنصف السعر وخصم مميز","半价线索积分和精选折扣","Kredit lead separuh harga dan diskaun Terpilih"],
    ["Live 1-on-1 · Zoom / Google Meet","لائیو 1-on-1 · Zoom / Google Meet","مباشر فردي · Zoom / Google Meet","一对一直播 · Zoom / Google Meet","Langsung 1-ke-1 · Zoom / Google Meet"],
    ["Leresta classroom — coming soon","Leresta کلاس روم — جلد آ رہا ہے","فصل Leresta — قريبًا","Leresta 教室——即将推出","Bilik darjah Leresta — akan datang"],
    ["2 classes / week","ہفتے میں 2 کلاسز","درسان / أسبوع","每周2节课","2 kelas / minggu"],
    ["4 classes / week","ہفتے میں 4 کلاسز","4 دروس / أسبوع","每周4节课","4 kelas / minggu"],
    ["5 classes / week","ہفتے میں 5 کلاسز","5 دروس / أسبوع","每周5节课","5 kelas / minggu"],
    ["Basic","بنیادی","الأساسي","基础","Asas"],
    ["Standard","معیاری","القياسي","标准","Standard"],
    ["Renews monthly; cancel any time, access until period expiry. Payments OFF — nothing is charged here.",
     "ماہانہ تجدید؛ کسی بھی وقت منسوخ، رسائی مدت ختم ہونے تک۔ ادائیگیاں بند — یہاں کوئی چارج نہیں۔",
     "يتجدد شهريًا؛ ألغِ في أي وقت، الوصول حتى انتهاء الفترة. المدفوعات متوقفة — لا يُخصم شيء هنا.",
     "按月续订；随时取消，访问至期满。付款关闭——此处不收费。",
     "Diperbaharui bulanan; batal pada bila-bila masa, akses sehingga tempoh tamat. Pembayaran DITUTUP — tiada caj di sini."],
    ["Teacher missed a class? Make-up class or refund/credit. Child accounts are managed by a parent/guardian. HAMNA teacher profiles appear in the public marketplace only after that teacher's consent. Recording is OFF by default and only with consent. Payments are currently OFF (opening soon) — no money is taken on this page.",
     "استاد کلاس چھوڑ دے؟ متبادل کلاس یا رقم واپسی/کریڈٹ۔ بچوں کے اکاؤنٹ والد/سرپرست سنبھالتے ہیں۔ HAMNA اساتذہ کے پروفائل عوامی مارکیٹ میں صرف اس استاد کی رضامندی کے بعد آتے ہیں۔ ریکارڈنگ بطور ڈیفالٹ بند ہے اور صرف رضامندی سے۔ ادائیگیاں فی الحال بند ہیں — اس صفحے پر کوئی رقم نہیں لی جاتی۔",
     "فات المعلم درسًا؟ درس تعويضي أو استرداد/رصيد. حسابات الأطفال يديرها ولي الأمر. تظهر ملفات معلمي HAMNA في السوق العام فقط بعد موافقة ذلك المعلم. التسجيل متوقف افتراضيًا وبموافقة فقط. المدفوعات متوقفة حاليًا — لا يُؤخذ مال في هذه الصفحة.",
     "教师缺课？补课或退款/积分。儿童账户由家长/监护人管理。HAMNA 教师资料仅在该教师同意后才出现在公开市场。录制默认关闭，仅在同意时开启。付款目前关闭——本页不收取任何费用。",
     "Tutor terlepas kelas? Kelas gantian atau bayaran balik/kredit. Akaun kanak-kanak diurus ibu bapa/penjaga. Profil tutor HAMNA muncul di pasaran awam hanya selepas persetujuan tutor itu. Rakaman DITUTUP secara lalai dan hanya dengan persetujuan. Pembayaran kini DITUTUP — tiada wang diambil di halaman ini."],
    ["Payments opening soon","ادائیگیاں جلد کھل رہی ہیں","المدفوعات تفتح قريبًا","付款即将开放","Pembayaran akan dibuka"],
    ["Enabled only after provider eligibility, testing and owner approval.",
     "صرف فراہم کنندہ اہلیت، جانچ اور مالک کی منظوری کے بعد فعال۔",
     "يُفعَّل فقط بعد أهلية المزود والاختبار وموافقة المالك.",
     "仅在服务商资格、测试和所有者批准后启用。",
     "Diaktifkan hanya selepas kelayakan penyedia, ujian dan kelulusan pemilik."],
    ["Teacher payout — Pakistan bank","استاد ادائیگی — پاکستان بینک","دفع المعلم — بنك باكستان","教师提现——巴基斯坦银行","Pembayaran tutor — bank Pakistan"],
    ["record only","صرف ریکارڈ","سجل فقط","仅记录","rekod sahaja"],
    ["Tutors request payout from Earnings & payout in their dashboard. Admin review records the decision; no money moves until payments open.",
     "اساتذہ اپنے ڈیش بورڈ میں Earnings & payout سے ادائیگی مانگتے ہیں۔ ایڈمن جائزہ فیصلہ درج کرتا ہے؛ ادائیگیاں کھلنے تک کوئی رقم نہیں چلتی۔",
     "يطلب المعلمون الدفع من الأرباح والدفع في لوحتهم. يسجل مراجعة المشرف القرار؛ لا يتحرك مال حتى تفتح المدفوعات.",
     "导师在仪表板的收入与提现中申请提现。管理员审核记录决定；付款开放前不转移资金。",
     "Tutor meminta pembayaran dari Pendapatan & pembayaran dalam papan pemuka mereka. Semakan admin merekod keputusan; tiada wang bergerak sehingga pembayaran dibuka."],
    ["Earnings & payout","آمدنی اور ادائیگی","الأرباح والدفع","收入与提现","Pendapatan & pembayaran"],
    ["International Quran Academy","انٹرنیشنل قرآن اکیڈمی","أكاديمية القرآن الدولية","国际古兰经学院","Akademi Al-Quran Antarabangsa"],
    ["Refund","رقم واپسی","استرداد","退款","Bayaran balik"],
    ["Payout","ادائیگی","دفع","提现","Pembayaran keluar"],
    ["Adjustment","ایڈجسٹمنٹ","تعديل","调整","Pelarasan"],
    ["Marketplace","مارکیٹ پلیس","السوق","市场","Pasaran"],
    ["Academy (HAMNA)","اکیڈمی (HAMNA)","الأكاديمية (HAMNA)","学院 (HAMNA)","Akademi (HAMNA)"],
    ["month","مہینہ","شهر","月","bulan"]
  ];
  const DICT7 = { ur: {}, ar: {}, zh: {}, ms: {} };
  ROWS7.forEach(([en, ur, ar, zh, ms]) => {
    DICT7.ur[en] = ur; DICT7.ar[en] = ar; DICT7.zh[en] = zh; DICT7.ms[en] = ms;
  });
  function translate7() {
    const dict = DICT7[uiLang()];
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

  /* ---------- tutor onboarding checklist ---------- */
  const CHECK_LABELS = {
    headline: ["Profile headline", "پروفائل سرخی"], bio: ["About / bio", "تعارف"],
    rate: ["Hourly rate set", "فی گھنٹہ فیس"], timezone: ["Time zone set", "ٹائم زون"],
    subjects: ["At least one subject", "کم از کم ایک مضمون"],
    availability: ["Weekly availability added", "ہفتہ وار دستیابی"],
    id_document: ["ID document uploaded (private)", "شناختی دستاویز اپ لوڈ (نجی)"],
    qualification_document: ["Qualification document uploaded (private)", "تعلیمی دستاویز اپ لوڈ (نجی)"]
  };
  async function mountOnboarding(el) {
    if (needLogin(el)) return;
    const st = await rpc("tuvio_tutor_onboarding_status");
    const checks = st.checks || {};
    const missing = Object.keys(checks).filter((k) => !checks[k]);
    el.innerHTML = `<div id="p7-status" aria-live="polite"></div>
      <article class="card">
        <h3>${esc(tt("Approval status", "منظوری کی حالت"))}: ${esc(String(st.approval_status || "draft").replace(/_/g, " "))}</h3>
        ${st.review_reason ? `<p class="note amber"><b>${esc(tt("Reviewer note:", "جائزہ نوٹ:"))}</b> ${esc(st.review_reason)}</p>` : ""}
        <p class="fn-meta">${esc(tt("Identity check", "شناخت جانچ"))}: ${esc(st.identity_check || "not_checked")} ·
          ${esc(tt("Qualification check", "تعلیم جانچ"))}: ${esc(st.qualification_check || "not_checked")}</p>
        <ul>${Object.entries(CHECK_LABELS).map(([k, [en, ur]]) =>
          `<li>${checks[k] ? "✓" : "○"} ${esc(tt(en, ur))}</li>`).join("")}</ul>
        <p>
          <a class="btn btn-ghost btn-sm" href="/tutor/profile">${esc(tt("Edit profile", "پروفائل بدلیں"))}</a>
          <a class="btn btn-ghost btn-sm" href="/tutor/documents">${esc(tt("Documents", "دستاویزات"))}</a>
          <a class="btn btn-ghost btn-sm" href="/tutor/availability">${esc(tt("Availability", "دستیابی"))}</a>
        </p>
        ${st.approval_status === "approved"
          ? `<p class="note">${esc(tt("Your profile is approved and can appear in public search. Critical edits may trigger re-review.", "آپ کا پروفائل منظور ہے اور عوامی تلاش میں آ سکتا ہے۔ اہم تبدیلیوں پر دوبارہ جائزہ ہو سکتا ہے۔"))}</p>`
          : `<p><button class="btn btn-primary" id="p7-submit" ${missing.length ? "disabled" : ""}>${esc(tt("Submit for approval", "منظوری کے لیے جمع کریں"))}</button></p>
             ${missing.length ? `<p class="fn-meta">${esc(tt("Complete every item above first — the server checks the same list.", "پہلے اوپر کی ہر چیز مکمل کریں — سرور بھی یہی فہرست جانچتا ہے۔"))}</p>` : ""}`}
        <p class="fn-meta">${esc(tt("Documents stay private — only you and reviewers. Retention:", "دستاویزات نجی رہتی ہیں — صرف آپ اور جائزہ لینے والے۔ رکھنے کی مدت:"))} ${esc(st.document_retention || "")}</p>
      </article>`;
    el.querySelector("#p7-submit")?.addEventListener("click", async (ev) => {
      ev.target.disabled = true;
      try {
        await rpc("tuvio_submit_tutor_onboarding");
        await mountOnboarding(el);
        const s = el.querySelector("#p7-status");
        if (s) s.innerHTML = `<p class="note">${esc(tt("Submitted. A reviewer will approve, ask for changes with a reason, or reject with a reason.", "جمع ہو گیا۔ جائزہ لینے والا منظور کرے گا، وجہ کے ساتھ تبدیلی مانگے گا، یا وجہ کے ساتھ مسترد کرے گا۔"))}</p>`;
      } catch (e) {
        const s = el.querySelector("#p7-status");
        if (s) s.innerHTML = errHtml(e);
        ev.target.disabled = false;
      }
    });
  }

  /* ---------- compare view: Accept + Message ---------- */
  function enhanceCompare() {
    if (curPage() !== "compare-offers") return;
    document.querySelectorAll("[data-shortlist]").forEach((btn) => {
      const cell = btn.parentElement;
      if (!cell || cell.querySelector("[data-p7-accept]")) return;
      const offerId = btn.dataset.shortlist;
      const wrap = document.createElement("div");
      wrap.style.marginTop = "8px";
      const tomorrow = new Date(Date.now() + 864e5);
      tomorrow.setMinutes(0, 0, 0);
      const local = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 6e4)
        .toISOString().slice(0, 16);
      wrap.innerHTML = `
        <label style="display:block;font-size:.85em">${esc(tt("Lesson start", "سبق آغاز"))}
          <input type="datetime-local" data-p7-when value="${local}"></label>
        <button class="btn btn-primary btn-sm" data-p7-accept="${offerId}">${esc(tt("Accept offer", "پیشکش قبول کریں"))}</button>
        <button class="btn btn-ghost btn-sm" data-p7-msgbtn="${offerId}">${esc(tt("Message tutor", "استاد کو پیغام"))}</button>
        <div data-p7-msgbox hidden>
          <textarea data-p7-msg rows="3" maxlength="4000" style="width:100%"
            placeholder="${esc(tt("Write to this tutor…", "اس استاد کو لکھیں…"))}"></textarea>
          <button class="btn btn-primary btn-sm" data-p7-send="${offerId}">${esc(tt("Send message", "پیغام بھیجیں"))}</button>
        </div>
        <div data-p7-out aria-live="polite"></div>`;
      cell.appendChild(wrap);
      const out = wrap.querySelector("[data-p7-out]");
      wrap.querySelector("[data-p7-accept]").addEventListener("click", async (ev) => {
        const v = wrap.querySelector("[data-p7-when]").value;
        if (!v) { out.innerHTML = errHtml(new Error(tt("Choose a lesson start time first.", "پہلے سبق کا وقت چنیں۔"))); return; }
        ev.target.disabled = true;
        try {
          await rpc("tuvio_accept_offer", {
            p_offer_id: offerId, p_starts_at: new Date(v).toISOString(), p_lesson_minutes: 60 });
          window.LerestaAnalytics?.track("booking_created", { kind: "offer" }).catch(() => {});
          out.innerHTML = `<p class="note">${esc(tt("Offer accepted — booking created.", "پیشکش قبول — بکنگ بن گئی۔"))}
            <a href="/bookings">${esc(tt("Open bookings", "بکنگ کھولیں"))}</a></p>`;
        } catch (e) { out.innerHTML = errHtml(e); ev.target.disabled = false; }
      });
      wrap.querySelector("[data-p7-msgbtn]").addEventListener("click", () => {
        const box = wrap.querySelector("[data-p7-msgbox]");
        box.hidden = !box.hidden;
        if (!box.hidden) box.querySelector("textarea").focus();
      });
      wrap.querySelector("[data-p7-send]").addEventListener("click", async (ev) => {
        const body = wrap.querySelector("[data-p7-msg]").value.trim();
        if (!body) return;
        ev.target.disabled = true;
        try {
          const conv = await rpc("tuvio_message_offer_tutor", { p_offer_id: offerId, p_body: body });
          window.LerestaAnalytics?.track("message_sent", {}).catch(() => {});
          out.innerHTML = `<p class="note">${esc(tt("Message sent.", "پیغام بھیج دیا۔"))}
            <a href="/messages?conversation=${esc(conv)}">${esc(tt("Open conversation", "گفتگو کھولیں"))}</a></p>`;
          wrap.querySelector("[data-p7-msg]").value = "";
        } catch (e) { out.innerHTML = errHtml(e); }
        ev.target.disabled = false;
      });
    });
  }

  /* ---------- bookings: join-window panel ---------- */
  let joinDoneFor = "";
  async function mountJoinPanel() {
    if (curPage() !== "bookings" || !state().user) return;
    const main = document.querySelector("#main");
    if (!main || main.querySelector("#p7-join")) return;
    const key = state().user.id + location.pathname;
    if (joinDoneFor === key) return;
    joinDoneFor = key;
    let rows = [];
    try {
      rows = unwrap(await db().from("tuvio_bookings")
        .select("id,subject_text,starts_at,ends_at,status")
        .in("status", ["accepted", "scheduled"])
        .gte("ends_at", new Date(Date.now() - 36e5).toISOString())
        .order("starts_at").limit(10)) || [];
    } catch { return; }
    if (!rows.length || main.querySelector("#p7-join")) return;
    const infos = await Promise.all(rows.map(async (b) => {
      try { return { b, info: await rpc("tuvio_booking_join_info", { p_booking_id: b.id }) }; }
      catch { return { b, info: null }; }
    }));
    const sec = document.createElement("section");
    sec.id = "p7-join"; sec.className = "wrap"; sec.style.padding = "16px 0";
    sec.innerHTML = `<article class="card"><h3>${esc(tt("Join your lesson", "اپنے سبق میں شامل ہوں"))}</h3>
      ${infos.map(({ b, info }) => `<p><b>${esc(b.subject_text || tt("Lesson", "سبق"))}</b> · ${esc(when(b.starts_at))}
        ${info?.can_join
          ? `<a class="btn btn-primary btn-sm" href="${esc(info.meeting_link)}" target="_blank" rel="noopener noreferrer">${esc(tt("Join lesson now", "ابھی سبق میں شامل ہوں"))}</a>`
          : `<span class="fn-meta">${info?.reason === "too_early"
              ? esc(tt("Join opens 15 minutes before the lesson.", "Join سبق سے 15 منٹ پہلے کھلتا ہے۔")) + " (" + esc(when(info.join_opens_at)) + ")"
              : info?.reason === "link_not_added"
                ? esc(tt("The tutor has not added the private lesson link yet.", "استاد نے ابھی نجی سبق لنک نہیں لگایا۔"))
                : esc(tt("Join window is closed for this booking.", "اس بکنگ کی Join مدت ختم ہو گئی۔"))}</span>`}
        </p>`).join("")}
      <p class="fn-meta">${esc(tt("If the lesson drops, reopen Bookings and tap Join again inside the join window (15 minutes before to 30 minutes after the lesson). If it still fails, message the other party and contact support — the booking and attendance history stay recorded.",
        "اگر سبق رک جائے تو Bookings دوبارہ کھول کر Join مدت میں دوبارہ Join دبائیں (سبق سے 15 منٹ پہلے سے 30 منٹ بعد تک)۔ پھر بھی نہ چلے تو دوسرے فریق کو پیغام کریں اور support سے رابطہ کریں — بکنگ اور حاضری کا ریکارڈ محفوظ رہتا ہے۔"))}</p>
      </article>`;
    main.prepend(sec);
  }

  /* ---------- staff MFA enrollment gate ---------- */
  let mfaCheckedFor = "";
  async function staffMfaGate() {
    const page = curPage();
    if (!/^(admin|ceo|super-admin)(\/|$|-)/.test(page) || !state().user) return;
    const key = state().user.id + ":" + page;
    if (mfaCheckedFor === key) return;
    mfaCheckedFor = key;
    let st;
    try { st = await rpc("tuvio_staff_mfa_status"); } catch { return; }
    if (!st?.privileged || st.action === "none") return;
    const main = document.querySelector("#main");
    if (!main || main.querySelector("#p7-mfa-gate")) return;
    const sec = document.createElement("section");
    sec.id = "p7-mfa-gate"; sec.className = "wrap"; sec.style.padding = "24px 0";
    sec.innerHTML = `<article class="card" role="alert">
      <h2>${esc(tt("Staff authenticator required", "عملے کے لیے authenticator ضروری ہے"))}</h2>
      <p>${st.action === "enroll"
        ? esc(tt("Privileged staff accounts must set up Google Authenticator before using admin pages. This protects tutor approvals, roles and settings. Set it up in Settings, then come back — you are not locked out of your account.",
                 "بااختیار عملے کے اکاؤنٹ کو ایڈمن صفحے استعمال کرنے سے پہلے Google Authenticator لگانا ہوگا۔ اس سے استاد منظوری، roles اور ترتیبات محفوظ رہتی ہیں۔ Settings میں لگا کر واپس آئیں — آپ کا اکاؤنٹ بند نہیں ہوا۔"))
        : esc(tt("Enter your authenticator code to continue to admin pages.",
                 "ایڈمن صفحوں کے لیے authenticator کوڈ درج کریں۔"))}</p>
      <p><a class="btn btn-primary" href="/settings">${esc(tt("Open Settings — set up Authenticator", "Settings کھولیں — Authenticator لگائیں"))}</a></p>
      </article>`;
    main.replaceChildren(sec);
  }

  /* ---------- routes / nav ---------- */
  const P7 = {
    "tutor/onboarding": [tt("Tutor onboarding", "استاد آغاز"),
      tt("Complete every step, then submit for approval. Documents stay private.", "ہر مرحلہ مکمل کر کے منظوری کے لیے جمع کریں۔ دستاویزات نجی رہتی ہیں۔"),
      mountOnboarding]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P7).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p7Wrapped) {
    window.TuvioFunctional.__p7Wrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P7[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P7[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const role = state().profile?.role;
    const nav = document.querySelector(".side nav");
    if (!nav || role !== "tutor") return;
    if (nav.querySelector('a[href="/tutor/onboarding"]')) return;
    const a = document.createElement("a");
    a.href = "/tutor/onboarding";
    a.textContent = tt("Onboarding checklist", "آغاز فہرست");
    nav.appendChild(a);
  }
  function tick() {
    navAdditions(); enhanceCompare(); mountJoinPanel(); staffMfaGate(); translate7();
  }
  new MutationObserver(() => { clearTimeout(window.__p7T); window.__p7T = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P7[startPage]) render(false);
  window.LerestaPhase7 = { dictCounts: Object.fromEntries(
    Object.entries(DICT7).map(([k, v]) => [k, Object.keys(v).length])), translate7 };
})();
