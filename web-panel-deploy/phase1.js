"use strict";
/* Phase 1 (2026-12-17 owner decisions): HAMNA academy section inside Leresta,
   payments scaffold (OFF), 5-language chrome, business-settings gating.
   No fake data, no card fields, no charges. Built-in classroom is
   setup_required until a real provider is connected. */
(function () {
  const DEFAULTS = {
    commission_percent: 15, academy_commission_percent: 20,
    credit_price_usd: 0.10, free_leads: 3, lead_credits: 10,
    lead_refund_rule: "invalid_or_spam_or_unread_7d",
    home_tuition_enabled: false, verification_fee_enabled: false,
    verification_fee_usd: 5, free_trial_classes: 1,
    cancellation_hours: 12, teacher_missed_rule: "makeup_or_credit",
    recording_default_off: true, student_premium_usd: 49,
    teacher_starter_usd: 4.99, teacher_pro_usd: 9.99, teacher_premium_usd: 19.99,
    payments_enabled: false
  };
  let settings = { ...DEFAULTS };
  const LANGS = [["en","English"],["ur","اردو"],["ar","العربية"],["zh","中文"],["ms","Bahasa Melayu"]];
  let uiLang = localStorage.getItem("leresta-ui-lang") || localStorage.getItem("tuvio-lang") || "en";
  if (!LANGS.some(([c]) => c === uiLang)) uiLang = "en";
  const DICT = {
    ar: {"Find tutors":"ابحث عن معلم","Institutes":"المعاهد","Jobs":"الوظائف","How it works":"كيف يعمل","Pricing":"الأسعار","Blog":"المدونة","Become a tutor":"كن معلمًا","Home":"الرئيسية","Search":"بحث","Messages":"الرسائل","Bookings":"الحجوزات","Profile":"الملف","Log in":"تسجيل الدخول","Sign up":"إنشاء حساب","Menu":"القائمة","HAMNA Academy":"أكاديمية حمزة","Payments":"المدفوعات","Learn without limits":"تعلم بلا حدود","Post a requirement":"انشر طلبًا","Trust & safety":"الثقة والسلامة","Help centre":"مركز المساعدة"},
    zh: {"Find tutors":"寻找教师","Institutes":"机构","Jobs":"职位","How it works":"运作方式","Pricing":"价格","Blog":"博客","Become a tutor":"成为教师","Home":"首页","Search":"搜索","Messages":"消息","Bookings":"预订","Profile":"个人资料","Log in":"登录","Sign up":"注册","Menu":"菜单","HAMNA Academy":"HAMNA 学院","Payments":"付款","Learn without limits":"无界学习","Post a requirement":"发布需求","Trust & safety":"信任与安全","Help centre":"帮助中心"},
    ms: {"Find tutors":"Cari tutor","Institutes":"Institut","Jobs":"Kerja","How it works":"Cara ia berfungsi","Pricing":"Harga","Blog":"Blog","Become a tutor":"Jadi tutor","Home":"Laman utama","Search":"Cari","Messages":"Mesej","Bookings":"Tempahan","Profile":"Profil","Log in":"Log masuk","Sign up":"Daftar","Menu":"Menu","HAMNA Academy":"Akademi HAMNA","Payments":"Pembayaran","Learn without limits":"Belajar tanpa had","Post a requirement":"Hantar keperluan","Trust & safety":"Kepercayaan & keselamatan","Help centre":"Pusat bantuan"}
  };
  const L5 = {
    en:{hamna:"HAMNA International Quran Academy",sub:"Live 1-on-1 Quran classes inside Leresta — a separate academy with its own teachers, plans and panel.",trial:"1 free trial class",panel:"HAMNA panel login (CEO / Super Admin / Admin / HR / Finance)",courses:"Courses",plans:"Monthly plans",pay:"Payments",paySub:"All payment providers are OFF (setup_required). No card details are asked for and no money is taken here."},
    ur:{hamna:"HAMNA انٹرنیشنل قرآن اکیڈمی",sub:"Leresta کے اندر الگ اکیڈمی — اپنے اساتذہ، plans اور panel کے ساتھ، لائیو 1-on-1 قرآن کلاسز۔",trial:"1 مفت آزمائشی کلاس",panel:"HAMNA panel لاگ اِن (CEO / Super Admin / Admin / HR / Finance)",courses:"کورسز",plans:"ماہانہ plans",pay:"ادائیگیاں",paySub:"تمام payment providers بند ہیں (setup_required)۔ یہاں کارڈ کی تفصیل نہیں مانگی جاتی اور کوئی رقم نہیں لی جاتی۔"},
    ar:{hamna:"أكاديمية حمزة الدولية للقرآن",sub:"دروس قرآن مباشرة فردية داخل Leresta — أكاديمية مستقلة بمعلميها وخططها ولوحتها.",trial:"درس تجريبي مجاني واحد",panel:"دخول لوحة HAMNA",courses:"الدورات",plans:"الخطط الشهرية",pay:"المدفوعات",paySub:"جميع مزودي الدفع متوقفون. لا تُطلب تفاصيل البطاقة ولا يُؤخذ أي مال هنا."},
    zh:{hamna:"HAMNA 国际古兰经学院",sub:"Leresta 内独立学院——拥有自己的教师、计划和管理面板，提供一对一直播古兰经课程。",trial:"1 节免费试听课",panel:"HAMNA 管理面板登录",courses:"课程",plans:"月度计划",pay:"付款",paySub:"所有付款服务均已关闭。此处不索取卡信息，也不收取任何费用。"},
    ms:{hamna:"Akademi Al-Quran Antarabangsa HAMNA",sub:"Kelas Al-Quran 1-ke-1 secara langsung dalam Leresta — akademi berasingan dengan guru, pelan dan panel sendiri.",trial:"1 kelas percubaan percuma",panel:"Log masuk panel HAMNA",courses:"Kursus",plans:"Pelan bulanan",pay:"Pembayaran",paySub:"Semua penyedia pembayaran ditutup. Tiada butiran kad diminta dan tiada wang diambil di sini."}
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const tr = (en) => (DICT[uiLang] && DICT[uiLang][en]) || en;

  async function loadSettings() {
    try {
      const client = window.TuvioAPI?.browserClient?.();
      if (!client) return;
      const { data } = await client.from("tuvio_settings").select("value").eq("key","business_settings").maybeSingle();
      if (data?.value && typeof data.value === "object") settings = { ...DEFAULTS, ...data.value };
    } catch { /* defaults stay; payments remain OFF */ }
    window.LerestaBusinessSettings = settings;
    applyGating();
  }
  function applyGating() {
    if (!settings.home_tuition_enabled) {
      document.querySelectorAll('option[value="home"],[data-mode-chip="home"]').forEach((el) => { el.hidden = true; el.disabled = true; });
      document.querySelectorAll('input[name="teachingModes"][value="home"]').forEach((el) => {
        el.disabled = true; el.checked = false;
        const lab = el.closest("label"); if (lab) lab.style.display = "none";
      });
    }
  }
  function translateChrome() {
    document.documentElement.lang = uiLang;
    document.documentElement.dir = (uiLang === "ur" || uiLang === "ar") ? "rtl" : "ltr";
    const dict = DICT[uiLang]; if (!dict) return;
    document.querySelectorAll("#site-header a,#site-header button,#site-footer a,#site-footer h4,#drawer-root a,#bottom-nav-root a,#bottom-nav-root span,main h1").forEach((el) => {
      if (el.children.length) return;
      const key = el.textContent.trim();
      if (dict[key]) el.textContent = dict[key];
    });
  }
  function injectChrome() {
    const nav = document.querySelector(".main-nav");
    if (nav && !nav.querySelector('[href="#/hamna"]')) {
      nav.insertAdjacentHTML("beforeend",
        `<a href="#/hamna">${esc(tr("HAMNA Academy"))}</a><a href="#/payments">${esc(tr("Payments"))}</a>`);
    }
    const drawerLinks = document.getElementById("drawer-links");
    if (drawerLinks && !drawerLinks.querySelector('[href="#/hamna"]')) {
      drawerLinks.insertAdjacentHTML("beforeend",
        `<a href="#/hamna">${esc(tr("HAMNA Academy"))}</a><a href="#/payments">${esc(tr("Payments"))}</a><a href="/panel/">HAMNA Panel</a>`);
    }
    document.querySelectorAll(".lang-toggle").forEach((box) => {
      if (box.querySelector(".ui-lang-select")) return;
      const sel = document.createElement("select");
      sel.className = "ui-lang-select"; sel.setAttribute("aria-label","Language");
      sel.innerHTML = LANGS.map(([c,n]) => `<option value="${c}" ${c===uiLang?"selected":""}>${n}</option>`).join("");
      sel.onchange = () => {
        uiLang = sel.value; localStorage.setItem("leresta-ui-lang", uiLang);
        if (uiLang === "en" || uiLang === "ur") localStorage.setItem("tuvio-lang", uiLang);
        location.reload();
      };
      box.appendChild(sel);
    });
    const foot = document.querySelector(".footer-in");
    if (foot && !foot.querySelector('[href="/panel/"]')) {
      foot.insertAdjacentHTML("beforeend",
        `<div><h4>HAMNA</h4><ul><li><a href="#/hamna">${esc(tr("HAMNA Academy"))}</a></li>
         <li><a href="/panel/">HAMNA Panel</a></li><li><a href="#/payments">${esc(tr("Payments"))}</a></li></ul></div>`);
    }
    applyGating(); translateChrome();
  }
  function hamnaPage() {
    const x = L5[uiLang] || L5.en;
    const courses = ["Noorani Qaida","Nazra Quran","Tajweed","Hifz","Islamic Studies"];
    const plans = [["Basic","$30","2 classes / week"],["Standard","$40","4 classes / week"],["Premium","$49","5 classes / week"]];
    return `<section class="page-head" style="background:linear-gradient(135deg,#08695F,#172C38);color:#fff"><div class="wrap">
      <p class="crumbs" style="color:#cfe8e2">Leresta / HAMNA</p><h1 style="color:#fff">${esc(x.hamna)}</h1>
      <p class="lead" style="color:#e7f2ef">${esc(x.sub)}</p>
      <p><span class="status-pill">✓ ${esc(x.trial)}</span></p>
      <div class="row"><a class="btn btn-primary" href="#/post">${esc(tr("Post a requirement"))}</a>
      <a class="btn btn-outline" href="/panel/">${esc(x.panel)}</a></div></div></section>
      <section class="wrap" style="padding:28px 0"><h2>${esc(x.courses)}</h2>
      <div class="grid grid-3">${courses.map((c)=>`<div class="card"><h3>${esc(c)}</h3><p>Live 1-on-1 · Zoom / Google Meet</p></div>`).join("")}</div>
      <h2 style="margin-top:28px">${esc(x.plans)}</h2>
      <div class="grid grid-3">${plans.map(([n,p,d])=>`<div class="card"><h3>${n}</h3><p><b>${p}</b> / month</p><p>${d}</p></div>`).join("")}</div>
      <p class="note" style="margin-top:20px">Teacher missed a class? Make-up class or refund/credit. Child accounts are managed by a parent/guardian. HAMNA teacher profiles appear in the public marketplace only after that teacher's consent. Payments are currently OFF (setup_required) — no money is taken on this page.</p>
      </section>`;
  }
  function paymentsPage() {
    const x = L5[uiLang] || L5.en;
    const providers = ["Stripe","JazzCash","Easypaisa","Bank transfer","International cards"];
    return `<section class="page-head"><div class="wrap"><p class="crumbs">Leresta / ${esc(x.pay)}</p>
      <h1>${esc(x.pay)}</h1><p class="lead">${esc(x.paySub)}</p></div></section>
      <section class="wrap" style="padding:28px 0"><div class="grid grid-3">
      ${providers.map((p)=>`<div class="card"><h3>${p}</h3><p><span class="status-pill">setup_required · OFF</span></p>
      <p>Enabled only after provider eligibility, testing and owner approval.</p></div>`).join("")}
      <div class="card"><h3>Teacher payout — Pakistan bank</h3><p><span class="status-pill">record only</span></p>
      <p>Tutors request payout from Earnings &amp; payout in their dashboard. Admin review records the decision; no money moves until payments open.</p>
      <a class="btn btn-outline btn-sm" href="#/tutor/earnings">Earnings &amp; payout</a></div></div>
      <p class="note" style="margin-top:20px">Commission ${esc(settings.commission_percent)}% · Student Premium $${esc(settings.student_premium_usd)} · Teacher plans $${esc(settings.teacher_starter_usd)} / $${esc(settings.teacher_pro_usd)} / $${esc(settings.teacher_premium_usd)} — all admin-editable, none charged while payments are OFF.</p>
      </section>`;
  }
  let rendering = false;
  function maybePage() {
    const hash = location.hash.replace(/^#\/?/,"").split("?")[0];
    if (hash !== "hamna" && hash !== "payments") return;
    const main = document.getElementById("main"); if (!main || rendering) return;
    const html = hash === "hamna" ? hamnaPage() : paymentsPage();
    if (main.dataset.phase1 === hash && main.innerHTML.length > 200) return;
    rendering = true;
    main.innerHTML = html; main.dataset.phase1 = hash;
    document.title = (hash === "hamna" ? "HAMNA Academy — Leresta" : "Payments — Leresta");
    rendering = false;
  }
  function tick() { injectChrome(); maybePage(); }
  window.addEventListener("hashchange", () => setTimeout(tick, 30));
  new MutationObserver(() => { clearTimeout(window.__p1t); window.__p1t = setTimeout(tick, 60); })
    .observe(document.body, { childList: true, subtree: false });
  document.addEventListener("DOMContentLoaded", tick);
  setTimeout(tick, 100); setTimeout(tick, 800);
  loadSettings().then(tick);
  window.LerestaPhase1 = { defaults: DEFAULTS, get settings() { return settings; }, hamnaPage, paymentsPage };
})();
