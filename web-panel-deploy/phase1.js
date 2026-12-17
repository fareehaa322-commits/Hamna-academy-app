"use strict";
/* Phase 1 (2026-12-17 owner decisions): HAMNA academy section inside Leresta,
   payments scaffold (OFF), 5-language chrome, business-settings gating.
   No fake data, no card fields, no charges. Built-in classroom is
   Coming Soon / opening soon and is never selectable as available. */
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
  /* Core UI dictionary (nav, buttons, forms, dashboard labels, errors,
     notifications). Long body copy in app.js/functional.js is EN/UR via t();
     this pass translates exact-match leaf text for AR/ZH/MS. */
  const DICT = {
    ar: {"Find tutors":"ابحث عن معلم","Institutes":"المعاهد","Jobs":"الوظائف","How it works":"كيف يعمل","Pricing":"الأسعار","Blog":"المدونة","Become a tutor":"كن معلمًا","Home":"الرئيسية","Search":"بحث","Messages":"الرسائل","Bookings":"الحجوزات","Profile":"الملف","Log in":"تسجيل الدخول","Sign up":"إنشاء حساب","Menu":"القائمة","HAMNA Academy":"أكاديمية حمزة","Payments":"المدفوعات","Learn without limits":"تعلم بلا حدود","Post a requirement":"انشر طلبًا","Trust & safety":"الثقة والسلامة","Help centre":"مركز المساعدة","Policies (drafts)":"السياسات (مسودات)","Blog / Articles":"المدونة / المقالات","Points & subscription":"النقاط والاشتراك","Overview":"نظرة عامة","My profile":"ملفي","Settings":"الإعدادات","Notifications":"الإشعارات","Credits":"النقاط","Earnings & payout":"الأرباح والدفع","My requirements":"طلباتي","Offers":"العروض","Favourites":"المفضلة","Documents":"المستندات","Availability":"التوفر","Support":"الدعم","Admin":"المشرف","Users & roles":"المستخدمون والأدوار","Reports":"التقارير","Announcements":"الإعلانات","Save":"حفظ","Cancel":"إلغاء","Submit":"إرسال","Send":"إرسال","Back":"رجوع","Next":"التالي","Continue":"متابعة","Close menu":"إغلاق القائمة","Email":"البريد الإلكتروني","Password":"كلمة المرور","Full name":"الاسم الكامل","Country":"الدولة","City":"المدينة","Subject":"المادة","Level":"المستوى","Language":"اللغة","Budget":"الميزانية","Currency":"العملة","Student / Learner":"طالب","Tutor / Teacher":"معلم","Institute":"معهد","Guardian / Parent":"ولي الأمر","Who are you?":"من أنت؟","Selected":"محدد","Create free account":"إنشاء حساب مجاني","Register as:":"سجّل بصفة:","Student":"طالب","Teacher":"معلم","Parent":"ولي أمر","Academy":"أكاديمية","Company":"شركة","Loading…":"جارٍ التحميل…","That did not work.":"لم ينجح ذلك.","Nothing was saved unless the page says so.":"لم يُحفظ شيء ما لم تقل الصفحة ذلك.","No messages":"لا رسائل","No bookings":"لا حجوزات","Verified":"موثّق","Featured":"مميز","Free":"مجاني","month":"شهر","year":"سنة","Subscribe — opening soon":"اشترك — الإعداد مطلوب","Buy — opening soon":"شراء — الإعداد مطلوب","Coming soon":"قريبًا","Opening soon":"الإعداد مطلوب","Classroom":"الفصل الدراسي","Online":"عبر الإنترنت","All subjects →":"كل المواد ←","Browse tutors by subject":"تصفح المعلمين حسب المادة","Visit HAMNA Academy":"زيارة أكاديمية حمزة","Open":"فتح","Filters":"عوامل التصفية","Any level":"أي مستوى","Any language":"أي لغة","Popular subjects:":"مواد شائعة:","Log out":"تسجيل الخروج","My dashboard":"لوحتي","Check your email":"تحقق من بريدك","Already have an account?":"لديك حساب بالفعل؟","Join class":"انضم إلى الدرس","Book":"احجز","Request":"اطلب","Accept":"قبول","Decline":"رفض","Report":"إبلاغ","Block":"حظر","Review":"تقييم","Completed":"مكتمل","Cancelled":"ملغي","Pending":"قيد الانتظار","Approved":"معتمد","Rejected":"مرفوض"},
    zh: {"Find tutors":"寻找教师","Institutes":"机构","Jobs":"职位","How it works":"运作方式","Pricing":"价格","Blog":"博客","Become a tutor":"成为教师","Home":"首页","Search":"搜索","Messages":"消息","Bookings":"预订","Profile":"个人资料","Log in":"登录","Sign up":"注册","Menu":"菜单","HAMNA Academy":"HAMNA 学院","Payments":"付款","Learn without limits":"无界学习","Post a requirement":"发布需求","Trust & safety":"信任与安全","Help centre":"帮助中心","Policies (drafts)":"政策（草案）","Blog / Articles":"博客 / 文章","Points & subscription":"积分与订阅","Overview":"概览","My profile":"我的资料","Settings":"设置","Notifications":"通知","Credits":"积分","Earnings & payout":"收入与提现","My requirements":"我的需求","Offers":"报价","Favourites":"收藏","Documents":"文件","Availability":"可用时间","Support":"支持","Admin":"管理员","Users & roles":"用户与角色","Reports":"举报","Announcements":"公告","Save":"保存","Cancel":"取消","Submit":"提交","Send":"发送","Back":"返回","Next":"下一步","Continue":"继续","Close menu":"关闭菜单","Email":"邮箱","Password":"密码","Full name":"姓名","Country":"国家","City":"城市","Subject":"科目","Level":"级别","Language":"语言","Budget":"预算","Currency":"货币","Student / Learner":"学生","Tutor / Teacher":"教师","Institute":"机构","Guardian / Parent":"家长/监护人","Who are you?":"您是？","Selected":"已选","Create free account":"免费注册","Register as:":"注册为：","Student":"学生","Teacher":"教师","Parent":"家长","Academy":"学院","Company":"公司","Loading…":"加载中…","That did not work.":"操作失败。","Nothing was saved unless the page says so.":"除非页面说明，否则未保存任何内容。","No messages":"暂无消息","No bookings":"暂无预订","Verified":"已验证","Featured":"精选","Free":"免费","month":"月","year":"年","Subscribe — opening soon":"订阅 — 需设置","Buy — opening soon":"购买 — 需设置","Coming soon":"即将推出","Opening soon":"需设置","Classroom":"教室","Online":"在线","All subjects →":"全部科目 →","Browse tutors by subject":"按科目浏览教师","Visit HAMNA Academy":"访问 HAMNA 学院","Open":"打开","Filters":"筛选","Any level":"任意级别","Any language":"任意语言","Popular subjects:":"热门科目：","Log out":"退出登录","My dashboard":"我的面板","Check your email":"请查收邮箱","Already have an account?":"已有账号？","Join class":"加入课程","Book":"预订","Request":"请求","Accept":"接受","Decline":"拒绝","Report":"举报","Block":"拉黑","Review":"评价","Completed":"已完成","Cancelled":"已取消","Pending":"待处理","Approved":"已批准","Rejected":"已拒绝"},
    ms: {"Find tutors":"Cari tutor","Institutes":"Institut","Jobs":"Kerja","How it works":"Cara ia berfungsi","Pricing":"Harga","Blog":"Blog","Become a tutor":"Jadi tutor","Home":"Laman utama","Search":"Cari","Messages":"Mesej","Bookings":"Tempahan","Profile":"Profil","Log in":"Log masuk","Sign up":"Daftar","Menu":"Menu","HAMNA Academy":"Akademi HAMNA","Payments":"Pembayaran","Learn without limits":"Belajar tanpa had","Post a requirement":"Hantar keperluan","Trust & safety":"Kepercayaan & keselamatan","Help centre":"Pusat bantuan","Policies (drafts)":"Polisi (draf)","Blog / Articles":"Blog / Artikel","Points & subscription":"Mata & langganan","Overview":"Gambaran keseluruhan","My profile":"Profil saya","Settings":"Tetapan","Notifications":"Pemberitahuan","Credits":"Kredit","Earnings & payout":"Pendapatan & pembayaran","My requirements":"Keperluan saya","Offers":"Tawaran","Favourites":"Kegemaran","Documents":"Dokumen","Availability":"Ketersediaan","Support":"Sokongan","Admin":"Admin","Users & roles":"Pengguna & peranan","Reports":"Laporan","Announcements":"Pengumuman","Save":"Simpan","Cancel":"Batal","Submit":"Hantar","Send":"Hantar","Back":"Kembali","Next":"Seterusnya","Continue":"Teruskan","Close menu":"Tutup menu","Email":"E-mel","Password":"Kata laluan","Full name":"Nama penuh","Country":"Negara","City":"Bandar","Subject":"Subjek","Level":"Tahap","Language":"Bahasa","Budget":"Bajet","Currency":"Mata wang","Student / Learner":"Pelajar","Tutor / Teacher":"Tutor / Guru","Institute":"Institut","Guardian / Parent":"Penjaga / Ibu bapa","Who are you?":"Siapa anda?","Selected":"Dipilih","Create free account":"Daftar percuma","Register as:":"Daftar sebagai:","Student":"Pelajar","Teacher":"Guru","Parent":"Ibu bapa","Academy":"Akademi","Company":"Syarikat","Loading…":"Memuatkan…","That did not work.":"Tidak berjaya.","Nothing was saved unless the page says so.":"Tiada apa disimpan melainkan halaman menyatakannya.","No messages":"Tiada mesej","No bookings":"Tiada tempahan","Verified":"Disahkan","Featured":"Pilihan","Free":"Percuma","month":"bulan","year":"tahun","Subscribe — opening soon":"Langgan — perlu persediaan","Buy — opening soon":"Beli — perlu persediaan","Coming soon":"Akan datang","Opening soon":"Perlu persediaan","Classroom":"Bilik darjah","Online":"Dalam talian","All subjects →":"Semua subjek →","Browse tutors by subject":"Layari tutor mengikut subjek","Visit HAMNA Academy":"Lawati Akademi HAMNA","Open":"Buka","Filters":"Penapis","Any level":"Mana-mana tahap","Any language":"Mana-mana bahasa","Popular subjects:":"Subjek popular:","Log out":"Log keluar","My dashboard":"Papan pemuka saya","Check your email":"Semak e-mel anda","Already have an account?":"Sudah ada akaun?","Join class":"Sertai kelas","Book":"Tempah","Request":"Minta","Accept":"Terima","Decline":"Tolak","Report":"Lapor","Block":"Sekat","Review":"Ulasan","Completed":"Selesai","Cancelled":"Dibatalkan","Pending":"Menunggu","Approved":"Diluluskan","Rejected":"Ditolak"}
  };
  const L5 = {
    en:{hamna:"HAMNA International Quran Academy",sub:"Live 1-on-1 Quran classes inside Leresta — a separate academy with its own teachers, plans and panel.",trial:"1 free trial class",panel:"HAMNA panel login (CEO / Super Admin / Admin / HR / Finance)",courses:"Courses",plans:"Monthly plans",pay:"Payments",paySub:"All payment providers are OFF (opening soon). No card details are asked for and no money is taken here."},
    ur:{hamna:"HAMNA انٹرنیشنل قرآن اکیڈمی",sub:"Leresta کے اندر الگ اکیڈمی — اپنے اساتذہ، plans اور panel کے ساتھ، لائیو 1-on-1 قرآن کلاسز۔",trial:"1 مفت آزمائشی کلاس",panel:"HAMNA panel لاگ اِن (CEO / Super Admin / Admin / HR / Finance)",courses:"کورسز",plans:"ماہانہ plans",pay:"ادائیگیاں",paySub:"تمام payment providers بند ہیں (opening soon)۔ یہاں کارڈ کی تفصیل نہیں مانگی جاتی اور کوئی رقم نہیں لی جاتی۔"},
    ar:{hamna:"أكاديمية حمزة الدولية للقرآن",sub:"دروس قرآن مباشرة فردية داخل Leresta — أكاديمية مستقلة بمعلميها وخططها ولوحتها.",trial:"درس تجريبي مجاني واحد",panel:"دخول لوحة HAMNA",courses:"الدورات",plans:"الخطط الشهرية",pay:"المدفوعات",paySub:"جميع مزودي الدفع متوقفون. لا تُطلب تفاصيل البطاقة ولا يُؤخذ أي مال هنا."},
    zh:{hamna:"HAMNA 国际古兰经学院",sub:"Leresta 内独立学院——拥有自己的教师、计划和管理面板，提供一对一直播古兰经课程。",trial:"1 节免费试听课",panel:"HAMNA 管理面板登录",courses:"课程",plans:"月度计划",pay:"付款",paySub:"所有付款服务均已关闭。此处不索取卡信息，也不收取任何费用。"},
    ms:{hamna:"Akademi Al-Quran Antarabangsa HAMNA",sub:"Kelas Al-Quran 1-ke-1 secara langsung dalam Leresta — akademi berasingan dengan guru, pelan dan panel sendiri.",trial:"1 kelas percubaan percuma",panel:"Log masuk panel HAMNA",courses:"Kursus",plans:"Pelan bulanan",pay:"Pembayaran",paySub:"Semua penyedia pembayaran ditutup. Tiada butiran kad diminta dan tiada wang diambil di sini."}
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const tr = (en) => (DICT[uiLang] && DICT[uiLang][en]) || en;
  const money = (n) => "$" + Number(n).toFixed(2).replace(/\.00$/, "");

  async function loadSettings() {
    try {
      const client = window.TuvioAPI?.browserClient?.();
      if (!client) return;
      const { data } = await client.from("tuvio_settings").select("value").eq("key","business_settings").maybeSingle();
      if (data?.value && typeof data.value === "object") settings = { ...DEFAULTS, ...data.value };
    } catch { /* defaults stay; payments remain OFF */ }
    window.LerestaBusinessSettings = settings;
    applyGating();
    if (["hamna","payments"].includes(currentPage()) && typeof render === "function") render(false);
  }
  function currentPage() {
    const p = location.pathname.replace(/^\/+|\/+$/g, "");
    return p || location.hash.replace(/^#\/?/, "").split("?")[0];
  }
  function applyGating() {
    if (!settings.home_tuition_enabled) {
      document.querySelectorAll('option[value="home"]').forEach((el) => { el.disabled = true; });
      document.querySelectorAll('[data-mode-chip="home"],[data-hero-mode="home"]').forEach((el) => {
        el.disabled = true; el.classList.remove("on"); el.setAttribute("aria-pressed", "false");
        el.title = "Home tuition is not open yet";
        if (!/not open/i.test(el.textContent)) el.innerHTML = el.textContent.trim() + ' <small>not open yet</small>';
      });
      document.querySelectorAll('input[name="teachingModes"][value="home"]').forEach((el) => {
        el.disabled = true; el.checked = false;
        const lab = el.closest("label"); if (lab) lab.style.display = "none";
      });
    }
    /* Built-in classroom: Coming Soon / opening soon, never selectable. */
    document.querySelectorAll('option[value="builtin"]').forEach((el) => {
      el.disabled = true;
      if (!/coming soon/i.test(el.textContent)) el.textContent = "Leresta classroom — coming soon";
      if (el.selected) { el.selected = false; const z = el.parentElement?.querySelector('option[value="zoom"]'); if (z) z.selected = true; }
    });
    document.querySelectorAll('[data-mode-chip="builtin"],input[value="builtin"]').forEach((el) => { el.disabled = true; });
  }
  function translateChrome() {
    document.documentElement.lang = uiLang;
    document.documentElement.dir = (uiLang === "ur" || uiLang === "ar") ? "rtl" : "ltr";
    const dict = DICT[uiLang]; if (!dict) return;
    document.querySelectorAll("#site-header a,#site-header button,#site-footer a,#site-footer h4,#drawer-root a,#bottom-nav-root a,#bottom-nav-root span,main h1,main h2,main h3,main button,main label,main .status-pill,main th").forEach((el) => {
      if (el.children.length) return;
      const key = el.textContent.trim();
      if (dict[key]) el.textContent = dict[key];
    });
  }
  function injectChrome() {
    /* HAMNA/Payments links now live in app.js header/drawer/footer (clean
       paths) — only the 5-language selector is injected here. */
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
    applyGating(); translateChrome(); preselectRole();
  }
  /* /register?role=tutor|learner|guardian|institute preselects the existing
     functional.js role card. Academy/Company both map to institute today;
     org= is preserved in the URL for the backend agent to store separately. */
  function preselectRole() {
    if (currentPage() !== "register") return;
    const role = new URLSearchParams(location.search).get("role");
    if (!role) return;
    const radio = document.querySelector(`input[name="role"][value="${CSS.escape(role)}"]`);
    if (radio && !radio.checked) { radio.checked = true; radio.dispatchEvent(new Event("change", { bubbles: true })); }
  }
  function planCards() {
    const s = settings;
    const card = (name, price, per, benefits) => `<div class="card plan-card">
      <h3>${esc(name)}</h3><p><span class="price">${esc(price)}</span> / ${esc(per)}</p>
      <ul>${benefits.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
      <button class="btn btn-ghost btn-sm" type="button" disabled>${esc(tr("Subscribe — opening soon"))}</button></div>`;
    return `<h2 style="margin-top:36px">Student Premium &amp; teacher plans</h2>
    <p class="lead">Prices below read live from admin settings. Buying is OFF until payments open and the owner approves live charges — admin can grant Premium manually today. Plans renew monthly, can be cancelled any time before renewal, and access continues until the paid period expires; no plan auto-charges while payments are OFF.</p>
    <div class="grid grid-3" style="margin-top:18px">
      ${card("Student Premium", money(s.student_premium_usd), "month",
        ["Priority tutor matching and earlier access to new tutors","Featured requirement shown to more tutors","Premium badge on your profile","Cancel any time; access until period expiry"])}
      ${card("Teacher Starter", money(s.teacher_starter_usd), "month",
        [`${s.free_leads} free leads included, then ${s.lead_credits} credits per lead`,`Credit price ${money(s.credit_price_usd)} each`,"Standard search listing","Cancel any time; access until period expiry"])}
      ${card("Teacher Pro", money(s.teacher_pro_usd), "month",
        ["Everything in Starter","Higher search ranking + Featured badge eligibility","Half-price lead credits","Cancel any time; access until period expiry"])}
      ${card("Teacher Premium", money(s.teacher_premium_usd), "month",
        ["Everything in Pro","Top search ranking and earliest access to new requirements","Half-price lead credits and Featured discount","Cancel any time; access until period expiry"])}
    </div>
    <p class="note" style="margin-top:20px">Free-leads period: your first ${esc(s.free_leads)} leads/offers are free; after that one lead costs ${esc(s.lead_credits)} credits (${money(s.lead_credits * s.credit_price_usd)} at ${money(s.credit_price_usd)}/credit). Invalid, spam or unread-after-7-days leads are refunded under the lead-refund rule. Marketplace commission ${esc(s.commission_percent)}% and HAMNA academy commission ${esc(s.academy_commission_percent)}% apply only to payments processed through the platform once payments open.</p>`;
  }
  function hamnaPage() {
    const x = L5[uiLang] || L5.en;
    const courses = ["Noorani Qaida","Nazra Quran","Tajweed","Hifz","Islamic Studies"];
    const plans = [["Basic","$30","2 classes / week"],["Standard","$40","4 classes / week"],["Premium","$49","5 classes / week"]];
    return `<section class="page-head hamna-hero"><div class="wrap">
      <p class="crumbs"><a href="/">Leresta</a> / HAMNA</p>
      <div class="hamna-brand"><svg class="hamna-mark" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="17" fill="#ffffff22"/><path d="M32 12c4 7 12 9 12 18a12 12 0 1 1-24 0c0-9 8-11 12-18z" fill="none" stroke="#E3B341" stroke-width="4"/><path d="M20 50h24" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>
      <span><b>HAMNA</b><small>International Quran Academy</small></span></div>
      <h1>${esc(x.hamna)}</h1>
      <p class="lead">${esc(x.sub)}</p>
      <p><span class="status-pill">✓ ${esc(x.trial)}</span></p>
      <div class="row"><a class="btn btn-primary" href="/post">${esc(tr("Post a requirement"))}</a>
      <a class="btn btn-outline" href="/panel/">${esc(x.panel)}</a></div></div></section>
      <section class="wrap" style="padding:28px 0"><h2>${esc(x.courses)}</h2>
      <div class="grid grid-3">${courses.map((c)=>`<div class="card"><h3>${esc(c)}</h3><p>Live 1-on-1 · Zoom / Google Meet</p><p><span class="status-pill">Leresta classroom — coming soon</span></p></div>`).join("")}</div>
      <h2 style="margin-top:28px">${esc(x.plans)}</h2>
      <div class="grid grid-3">${plans.map(([n,p,d])=>`<div class="card plan-card"><h3>${n}</h3><p><span class="price">${p}</span> / month</p><p>${d}</p><p>Renews monthly; cancel any time, access until period expiry. Payments OFF — nothing is charged here.</p></div>`).join("")}</div>
      <p class="note" style="margin-top:20px">Teacher missed a class? Make-up class or refund/credit. Child accounts are managed by a parent/guardian. HAMNA teacher profiles appear in the public marketplace only after that teacher's consent. Recording is OFF by default and only with consent. Payments are currently OFF (opening soon) — no money is taken on this page.</p>
      </section>`;
  }
  function paymentsPage() {
    const x = L5[uiLang] || L5.en;
    const providers = ["Stripe","JazzCash","Easypaisa","Bank transfer","International cards"];
    return `<section class="page-head"><div class="wrap"><p class="crumbs"><a href="/">Leresta</a> / ${esc(x.pay)}</p>
      <h1>${esc(x.pay)}</h1><p class="lead">${esc(x.paySub)}</p></div></section>
      <section class="wrap" style="padding:28px 0"><div class="grid grid-3">
      ${providers.map((p)=>`<div class="card"><h3>${p}</h3><p><span class="status-pill">Payments opening soon</span></p>
      <p>Enabled only after provider eligibility, testing and owner approval.</p></div>`).join("")}
      <div class="card"><h3>Teacher payout — Pakistan bank</h3><p><span class="status-pill">record only</span></p>
      <p>Tutors request payout from Earnings &amp; payout in their dashboard. Admin review records the decision; no money moves until payments open.</p>
      <a class="btn btn-outline btn-sm" href="/tutor/earnings">Earnings &amp; payout</a></div></div>
      ${planCards()}
      </section>`;
  }
  /* Register as real PAGES so the clean router, SEO meta and refresh work;
     functional.js afterRender simply finds no mount for these and returns. */
  if (typeof PAGES !== "undefined") { PAGES.hamna = hamnaPage; PAGES.payments = paymentsPage; }
  function tick() { injectChrome(); }
  window.addEventListener("hashchange", () => setTimeout(tick, 30));
  window.addEventListener("popstate", () => setTimeout(tick, 30));
  new MutationObserver(() => { clearTimeout(window.__p1t); window.__p1t = setTimeout(tick, 60); })
    .observe(document.body, { childList: true, subtree: false });
  document.addEventListener("DOMContentLoaded", tick);
  setTimeout(tick, 100); setTimeout(tick, 800);
  if (["hamna","payments"].includes(currentPage()) && typeof render === "function") render(false);
  loadSettings().then(tick);
  window.LerestaPhase1 = { defaults: DEFAULTS, get settings() { return settings; },
    hamnaPage, paymentsPage, dictCounts: Object.fromEntries(
      Object.entries(DICT).map(([k, v]) => [k, Object.keys(v).length])) };
})();
