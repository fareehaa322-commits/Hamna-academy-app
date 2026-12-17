"use strict";
/* Leresta functional layer. Takes over the account / directory / marketplace
   routes from the design in app.js and wires them to api.js (real Supabase
   Auth, PostgREST and RPC calls). Design pages (home copy, how, help, safety,
   policies, become) stay as designed; the home tutor strip is live.
 *
 * Honest states everywhere: not configured, loading, empty, or the exact
 * error the service returned. Nothing is simulated and no sample record is
 * ever shown. Payments are setup_required only — there are no card fields in
 * this site and no charge is attempted. Each route shows only its own page. */
(function () {
  const api = TuvioAPI.createApi(TuvioAPI.browserClient());
  const S = { user: null, profile: null, flash: "", ready: null };
  const $f = (s, r = document) => r.querySelector(s);
  const $$f = (s, r = document) => [...r.querySelectorAll(s)];
  const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } };
  const L = {
    loading: () => t("Loading…", "لوڈ ہو رہا ہے…"),
    notConfigured: () => emptyState("info", t("Not configured yet", "ابھی ترتیب نہیں دی گئی"),
      t("The Leresta service is not connected yet", "Leresta سروس ابھی منسلک نہیں ہے"),
      t("The separate Leresta database project does not exist yet, so accounts, listings, bookings and messages are switched off. Nothing you type here is sent anywhere. When the project exists, its public URL and anon key go into config.js and this page starts working with real data.",
        "Leresta کا الگ ڈیٹا بیس منصوبہ ابھی موجود نہیں، اس لیے اکاؤنٹس، لسٹنگز، بکنگز اور پیغامات بند ہیں۔ یہاں لکھا ہوا کچھ کہیں نہیں بھیجا جاتا۔ جب منصوبہ موجود ہوگا تو اس کا عوامی URL اور anon key، config.js میں جائے گا اور یہ صفحہ اصل ڈیٹا سے کام شروع کر دے گا۔"),
      `<a class="btn btn-ghost" href="#/how">${t("How it works", "یہ کیسے کام کرتا ہے")}</a>`),
    error: (e) => `<p class="note amber" role="alert"><b>${t("That did not work.", "یہ کام نہیں ہوا۔")}</b> ${esc(e?.message || e)} ${t("Nothing was saved unless the page says so.", "جب تک صفحہ نہ کہے، کچھ محفوظ نہیں ہوا۔")}</p>`,
    loginFirst: () => emptyState("user", "", t("Log in first", "پہلے لاگ اِن کریں"),
      t("This page belongs to your account, so it only opens after log in.", "یہ صفحہ آپ کے اکاؤنٹ کا ہے، اس لیے لاگ اِن کے بعد ہی کھلے گا۔"),
      `<a class="btn btn-primary" href="#/login">${t("Log in", "لاگ اِن")}</a><a class="btn btn-ghost" href="#/register">${t("Create account", "اکاؤنٹ بنائیں")}</a>`),
    payment: () => `<div class="list-card"><span class="status-pill">setup_required</span>
      <h3>${t("Payments are not set up yet", "ادائیگیاں ابھی ترتیب نہیں دی گئیں")}</h3>
      <p>${t("No payment provider is connected for Leresta, so no money can be taken or paid out here and card details are never asked for. A booking on this site is a request and a schedule only — do not pay anyone outside the platform because of it.",
        "Leresta کے لیے کوئی ادائیگی نظام منسلک نہیں، اس لیے یہاں نہ رقم لی جا سکتی ہے نہ دی جا سکتی ہے اور کارڈ کی تفصیلات کبھی نہیں مانگی جاتیں۔ اس سائٹ پر بکنگ صرف درخواست اور وقت ہے — اس کی وجہ سے پلیٹ فارم سے باہر کسی کو رقم نہ دیں۔")}</p>
      <button class="btn btn-ghost btn-sm" type="button" disabled>${t("Pay — setup required", "ادائیگی — ترتیب باقی ہے")}</button></div>`
  };
  const roleName = (r) => ({ learner: t("Learner", "طالب علم"), guardian: t("Parent / guardian", "والدین / سرپرست"),
    tutor: t("Tutor", "استاد"), institute: t("Institute", "ادارہ"), admin: t("Admin", "ایڈمن") }[r] || r || "");
  const dashRoute = () => S.profile?.role === "admin" ? "dashboard-admin"
    : S.profile?.role === "tutor" ? "dashboard-tutor"
    : S.profile?.role === "institute" ? "dashboard-institute" : "dashboard-student";
  const when = (iso) => iso ? new Date(iso).toLocaleString(lang === "ur" ? "ur-PK" : "en-GB",
    { dateStyle: "medium", timeStyle: "short" }) : "—";
  const money = (rate, currency) => rate == null || rate === "" ? t("Rate not set", "فیس مقرر نہیں")
    : `${esc(currency || "")} ${esc(rate)}`.trim();
  const pill = (v) => v ? `<span class="status-pill">${esc(String(v).replace(/_/g, " "))}</span>` : "";
  const field = (label, inner, full) => `<div class="field${full ? " full" : ""}"><label>${label}</label>${inner}</div>`;
  const input = (name, attrs = "") => `<input name="${name}" ${attrs}>`;
  const sel = (name, options, value) => `<select name="${name}">${options.map(([v, l]) =>
    `<option value="${esc(v)}" ${String(v) === String(value ?? "") ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
  const currencySel = (name, v) => sel(name, CURRENCIES.map((c) => [c, c]), v || "USD");
  const levelSel = (name, v, any) => sel(name, [...(any ? [["", t("Any level", "کوئی بھی درجہ")]] : []),
    ...LEVELS.map(([x, en, ur]) => [x, t(en, ur)])], v);
  const setHtml = (el, html) => { if (el && document.contains(el)) el.innerHTML = html; };
  /* Multi-select: search box + checkboxes + selected count. Select as many
     as you want — there is no limit. rows: [value, label] */
  const multiChecks = (name, rows, chosen = new Set()) => rows.length
    ? `<div class="fn-multi" data-multi="${name}">
        <div class="fn-multi-head"><input type="search" data-multi-search placeholder="${t("Search the list…", "فہرست میں تلاش کریں…")}" aria-label="${t("Search the list", "فہرست میں تلاش")}">
        <span class="fn-multi-count" data-multi-count>${chosen.size} ${t("selected", "منتخب")}</span></div>
        <div class="fn-checks fn-multi-box">${rows.map(([v, l]) =>
          `<label class="check" data-multi-row data-text="${esc(String(l).toLowerCase())}"><input type="checkbox" name="${name}" value="${esc(v)}" ${chosen.has(String(v)) ? "checked" : ""}> <span>${esc(l)}</span></label>`).join("")}</div>
        <p class="fn-meta">${t("Tick as many as apply — there is no limit.", "جتنے چاہیں منتخب کریں — کوئی حد نہیں۔")}</p></div>`
    : `<p class="fn-meta">${t("Nothing is in the database list yet — an admin must add it first.", "ڈیٹا بیس فہرست میں ابھی کچھ نہیں — پہلے ایڈمن کو شامل کرنا ہوگا۔")}</p>`;
  function wireMulti(root) {
    $$f("[data-multi]", root).forEach((box) => {
      const search = $f("[data-multi-search]", box), count = $f("[data-multi-count]", box);
      const update = () => { if (count) count.textContent =
        `${$$f('input[type="checkbox"]:checked', box).length} ${t("selected", "منتخب")}`; };
      box.addEventListener("change", update); update();
      search?.addEventListener("input", () => {
        const q = search.value.trim().toLowerCase();
        $$f("[data-multi-row]", box).forEach((r) => { r.style.display = !q || r.dataset.text.includes(q) ? "" : "none"; });
      });
    });
  }
  function formError(form, e) {
    let box = $f("[data-fn-error]", form);
    if (!box) { box = document.createElement("div"); box.dataset.fnError = ""; form.appendChild(box); }
    box.innerHTML = L.error(e);
  }
  function onSubmit(form, handler) {
    if (!form) return;
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const btn = ev.submitter || $f('[type="submit"]', form);
      if (btn) btn.disabled = true;
      try { await handler(new FormData(form), ev.submitter?.value || ""); }
      catch (e) { formError(form, e); if (btn) btn.disabled = false; }
    };
  }
  const shell = (crumb, title, lead, inner) => pageHead(crumb, title, lead) +
    (inner || `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${L.loading()}</p></div></div></section>`);

  /* ---------- session ---------- */
  async function refreshSession() {
    if (!api.isConfigured()) { S.user = null; S.profile = null; return; }
    S.user = await api.currentUser();
    S.profile = S.user ? await api.ensureProfileFor(S.user).catch(() => null) : null;
  }
  S.ready = refreshSession().catch(() => { S.user = null; S.profile = null; });
  function paintAuth() {
    if (!S.user) return;
    const name = esc(S.profile?.display_name || S.user.email || "");
    const html = `<a class="btn btn-ghost btn-sm" href="#/${dashRoute()}">${t("Dashboard", "ڈیش بورڈ")}</a>
      <span class="fn-who" title="${name}">${name}</span>
      <button class="btn btn-primary btn-sm" type="button" data-fn-logout>${t("Log out", "لاگ آؤٹ")}</button>`;
    ["#auth-actions", "#auth-actions-mobile"].forEach((s) => { const el = $f(s); if (el) el.innerHTML = html; });
    $$f("[data-fn-logout]").forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { await api.logout(); } catch { /* session is dropped locally below either way */ }
      S.user = null; S.profile = null; location.hash = "#/home"; render(false);
    });
  }
  /* Returns true when the page may continue. */
  function gate(el, roles) {
    if (!api.isConfigured()) { setHtml(el, L.notConfigured()); return false; }
    if (!S.user) { setHtml(el, L.loginFirst()); return false; }
    if (!S.profile) { mountProfileSetup(el); return false; }
    if (roles && !roles.includes(S.profile.role)) {
      setHtml(el, emptyState("shield", "", t("This page is for another role", "یہ صفحہ دوسرے کردار کے لیے ہے"),
        `${t("Your account role is", "آپ کے اکاؤنٹ کا کردار ہے")} ${esc(roleName(S.profile.role))}. ${t("The database enforces the same rule, so this is not only hidden in the interface.", "ڈیٹا بیس بھی یہی اصول نافذ کرتا ہے، اس لیے یہ صرف انٹرفیس میں چھپا نہیں ہے۔")}`,
        `<a class="btn btn-primary" href="#/${dashRoute()}">${t("My dashboard", "میرا ڈیش بورڈ")}</a>`));
      return false;
    }
    return true;
  }
  function nav(active) {
    const r = S.profile?.role;
    const rows = r === "admin"
      ? [["dashboard-admin", "shield", t("Tutor reviews", "استاد جائزے")], ["admin-institutes", "home", t("Institute reviews", "ادارہ جائزے")], ["admin-tickets", "flag", t("Support tickets", "معاونت ٹکٹس")],
         ["admin-bookings", "calendar", t("Bookings", "بکنگز")]]
      : r === "tutor"
      ? [["dashboard-tutor", "home", t("Overview", "جائزہ")], ["tutor-profile", "user", t("My tutor profile", "میرا استاد پروفائل")],
         ["open-requirements", "inbox", t("Open requirements", "کھلی ضرورتیں")], ["tutor-offers", "doc", t("My offers", "میری پیشکشیں")],
         ["bookings", "calendar", t("Bookings", "بکنگز")], ["messages", "chat", t("Messages", "پیغامات")],
         ["support", "flag", t("Support", "معاونت")]]
      : r === "institute"
      ? [["dashboard-institute", "home", t("My institute", "میرا ادارہ")], ["support", "flag", t("Support", "معاونت")]]
      : [["dashboard-student", "home", t("Overview", "جائزہ")], ["post", "pen", t("Post a requirement", "اپنی ضرورت لکھیں")],
         ["my-requirements", "inbox", t("My requirements", "میری ضرورتیں")], ["my-offers", "doc", t("Offers received", "موصول پیشکشیں")],
         ["bookings", "calendar", t("Bookings", "بکنگز")], ["messages", "chat", t("Messages", "پیغامات")],
         ["support", "flag", t("Support", "معاونت")]];
    return `<aside class="side"><div class="who"><b>${esc(S.profile?.display_name || "")}</b>
      <small>${esc(roleName(r))}</small></div>
      <nav>${rows.map(([p, ic, l]) => `<a href="#/${p}" class="${p === active ? "on" : ""}">${icon(ic, 18)} ${l}</a>`).join("")}</nav></aside>`;
  }
  const dash = (active, content) => `<div class="dash" style="padding:0">${nav(active)}<section>
    ${S.flash ? `<p class="note" role="status"><b>${esc(S.flash)}</b></p>` : ""}${content}</section></div>`;
  function takeFlash() { const f = S.flash; setTimeout(() => { if (S.flash === f) S.flash = ""; }, 0); return f; }

  /* ---------- auth pages ---------- */
  function profileFields(v = {}) {
    return `<div class="form-grid">
      ${field(t("I am a *", "میں ہوں *"), sel("role", [["learner", roleName("learner")], ["guardian", roleName("guardian")], ["tutor", roleName("tutor")], ["institute", roleName("institute")]], v.role))}
      ${field(t("Display name *", "ظاہر ہونے والا نام *"), input("displayName", `required maxlength="80" value="${esc(v.displayName || "")}" autocomplete="name"`))}
      ${field(t("Country", "ملک"), input("country", `maxlength="60" value="${esc(v.country || "")}" autocomplete="country-name"`))}
      ${field(t("Time zone", "ٹائم زون"), input("timezone", `value="${esc(v.timezone || tz())}"`))}
      ${field(t("Referral code (optional)", "حوالہ کوڈ (اختیاری)"), input("referralCode", `maxlength="40" value="${esc(v.referralCode || "")}"`))}
    </div>`;
  }
  function mountProfileSetup(el) {
    setHtml(el, `<div class="form-card" style="max-width:640px;margin:0 auto">
      <h2>${t("Finish your profile", "اپنا پروفائل مکمل کریں")}</h2>
      <p class="sub">${t("You are logged in, but no Leresta profile exists for this account yet.", "آپ لاگ اِن ہیں، مگر اس اکاؤنٹ کا Leresta پروفائل ابھی موجود نہیں۔")}</p>
      <form id="fn-profile">${profileFields()}
      <div class="form-actions"><button class="btn btn-primary" type="submit">${t("Save profile", "پروفائل محفوظ کریں")}</button></div></form></div>`);
    onSubmit($f("#fn-profile", el), async (f) => {
      await api.ensureProfile(Object.fromEntries(f));
      S.profile = await api.myProfile(S.user.id);
      location.hash = "#/" + dashRoute(); render(false);
    });
  }
  async function mountRegister(el) {
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    if (S.user) return setHtml(el, emptyState("user", "", t("You are already logged in", "آپ پہلے سے لاگ اِن ہیں"), "",
      `<a class="btn btn-primary" href="#/${dashRoute()}">${t("My dashboard", "میرا ڈیش بورڈ")}</a>`));
    setHtml(el, `<div class="form-card" style="max-width:680px;margin:0 auto">
      <h2>${t("Create your account", "اپنا اکاؤنٹ بنائیں")}</h2>
      <p class="sub">${t("Learner, parent/guardian or tutor. A child's learning is managed by a guardian — never enter a child's private contact details. No identity document or card is asked for here.",
        "طالب علم، والدین/سرپرست یا استاد۔ بچے کی تعلیم سرپرست کے زیرِ انتظام ہوتی ہے — بچے کی نجی رابطہ تفصیلات کبھی نہ لکھیں۔ یہاں کوئی شناختی دستاویز یا کارڈ نہیں مانگا جاتا۔")}</p>
      <form id="fn-register">${profileFields()}
        <div class="form-grid" style="margin-top:18px">
        ${field(t("Email *", "ای میل *"), input("email", 'type="email" required autocomplete="email"'))}
        ${field(t("Password * (at least 8 characters)", "پاس ورڈ * (کم از کم 8 حروف)"), input("password", 'type="password" required minlength="8" autocomplete="new-password"'))}
        </div>
        <div class="form-actions"><a class="btn btn-ghost" href="#/login">${t("Log in", "لاگ اِن")}</a>
        <button class="btn btn-primary" type="submit">${t("Create account", "اکاؤنٹ بنائیں")}</button></div></form></div>`);
    onSubmit($f("#fn-register", el), async (f) => {
      const v = Object.fromEntries(f);
      const out = await api.register(v);
      if (out.needsEmailConfirmation) {
        setHtml(el, emptyState("chat", "", t("Check your email", "اپنی ای میل دیکھیں"),
          t("If this email can be registered, a confirmation link is on its way. Confirm it, then log in — your role and profile details are saved with the account and the profile is created on first log in.",
            "اگر یہ ای میل رجسٹر ہو سکتی ہے تو تصدیقی لنک بھیجا جا رہا ہے۔ اس کی تصدیق کریں، پھر لاگ اِن کریں — آپ کا کردار اور پروفائل تفصیلات اکاؤنٹ کے ساتھ محفوظ ہیں اور پروفائل پہلے لاگ اِن پر بنے گا۔"),
          `<a class="btn btn-primary" href="#/login">${t("Log in", "لاگ اِن")}</a>`));
        return;
      }
      S.user = out.user; S.profile = out.profile;
      location.hash = "#/" + dashRoute(); render(false);
    });
  }
  async function mountLogin(el) {
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    if (S.user && S.profile) return setHtml(el, emptyState("user", "", t("You are already logged in", "آپ پہلے سے لاگ اِن ہیں"), "",
      `<a class="btn btn-primary" href="#/${dashRoute()}">${t("My dashboard", "میرا ڈیش بورڈ")}</a>`));
    if (S.user) return mountProfileSetup(el);
    setHtml(el, `<div class="form-card" style="max-width:520px;margin:0 auto">
      <h2>${t("Log in", "لاگ اِن")}</h2><p class="sub">${t("Use the email and password of your Leresta account.", "اپنے Leresta اکاؤنٹ کی ای میل اور پاس ورڈ استعمال کریں۔")}</p>
      <form id="fn-login"><div class="form-grid">
        ${field(t("Email *", "ای میل *"), input("email", 'type="email" required autocomplete="email"'), true)}
        ${field(t("Password *", "پاس ورڈ *"), input("password", 'type="password" required autocomplete="current-password"'), true)}
      </div><div class="form-actions"><a class="btn btn-ghost" href="#/register">${t("Create account", "اکاؤنٹ بنائیں")}</a>
      <button class="btn btn-primary" type="submit">${t("Log in", "لاگ اِن")}</button></div></form></div>`);
    onSubmit($f("#fn-login", el), async (f) => {
      const out = await api.login(f.get("email"), f.get("password"));
      S.user = out.user; S.profile = out.profile;
      if (!S.profile) return mountProfileSetup(el);
      location.hash = "#/" + dashRoute(); render(false);
    });
  }

  /* ---------- public directory ---------- */
  const checkLabels = (tu) => [
    TuvioAPI.checkDone(tu.identityCheck) ? t("Identity check completed", "شناخت کی جانچ مکمل") : "",
    TuvioAPI.checkDone(tu.qualificationCheck) ? t("Qualification check completed", "قابلیت کی جانچ مکمل") : ""
  ].filter(Boolean);
  const tutorCard = (tu) => `<div class="card fn-tutor">
    <span class="icon-box">${icon("user", 24)}</span>
    <h3>${esc(tu.displayName || t("Tutor profile", "استاد پروفائل"))}</h3>
    <p>${esc(tu.headline || "")}</p>
    <div class="chips">${tu.subjects.map((s) => `<span class="chip">${esc(s.name)}${s.level ? " · " + esc(labelOf(LEVELS, s.level)) : ""}</span>`).join("")}</div>
    <p class="fn-meta">${[tu.languages.map((l) => l.name).filter(Boolean).join(", "),
      (tu.countries?.length ? tu.countries.join(", ") : tu.country), tu.timezone].filter(Boolean).map(esc).join(" · ")}</p>
    ${checkLabels(tu).map((c) => `<p class="fn-check">${icon("check", 15)} ${esc(c)}</p>`).join("")}
    ${tu.reviewCount > 0 && tu.averageRating != null ? `<p class="fn-meta">${t("Rating", "ریٹنگ")} ${esc(Number(tu.averageRating).toFixed(1))} · ${esc(tu.reviewCount)} ${t("reviews from completed lessons", "مکمل اسباق سے رائے")}</p>` : ""}
    <p class="fn-price"><b>${money(tu.hourlyRate, tu.currency)}</b> <small>/ ${esc(tu.lessonMinutes)} ${t("minutes", "منٹ")}</small></p>
    <a class="btn btn-primary btn-sm" href="#/tutor?id=${encodeURIComponent(tu.id)}">${t("View profile", "پروفائل دیکھیں")}</a></div>`;
  const noTutors = () => emptyState("search", "", t("No approved tutor profiles match", "کوئی منظور شدہ استاد پروفائل میل نہیں کھاتا"),
    t("Only real profiles that passed review are listed, so this list can honestly be empty. Post a requirement instead and tutors can respond with offers.",
      "صرف جائزے سے گزرے اصل پروفائلز درج ہوتے ہیں، اس لیے یہ فہرست سچائی سے خالی ہو سکتی ہے۔ اس کے بجائے ضرورت لکھیں اور اساتذہ پیشکش بھیج سکیں گے۔"),
    `<a class="btn btn-primary" href="#/post">${t("Post a requirement", "اپنی ضرورت لکھیں")}</a>`);
  async function mountHomeTutors() {
    const el = $f("#home-tutors"); if (!el) return;
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    setHtml(el, `<p class="lead">${L.loading()}</p>`);
    try {
      const rows = await api.publicTutors();
      setHtml(el, rows.length ? `<div class="grid grid-4">${rows.slice(0, 4).map(tutorCard).join("")}</div>
        <p style="margin-top:24px"><a class="btn btn-ghost" href="#/tutors">${t("All tutors", "تمام اساتذہ")}</a></p>` : noTutors());
    } catch (e) { setHtml(el, L.error(e)); }
  }
  async function mountTutors(el) {
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    const rows = await api.publicTutors();
    const paint = () => {
      const out = TuvioAPI.filterTutors(rows, TF);
      setHtml(el, `<div class="results-bar"><p><b>${out.length}</b> ${t("approved tutor profiles", "منظور شدہ استاد پروفائلز")}</p></div>
        ${out.length ? `<div class="grid grid-3">${out.map(tutorCard).join("")}</div>` : noTutors()}
        <p class="note" style="margin-top:20px">${t("A budget only compares rates already priced in that same currency; no exchange rate is invented. Identity and qualification checks are labelled separately, and ratings appear only where completed lessons produced them.",
          "بجٹ صرف اسی کرنسی کی فیس سے موازنہ کرتا ہے؛ کوئی شرحِ مبادلہ فرض نہیں کی جاتی۔ شناخت اور قابلیت کی جانچ الگ ظاہر ہوتی ہیں، اور ریٹنگ صرف وہاں آتی ہے جہاں مکمل اسباق سے بنی ہو۔")}</p>`);
    };
    ["#f-level", "#f-budget", "#f-currency", "#f-availability"].forEach((s) => {
      const n = $f(s); if (n) { n.addEventListener("input", paint); n.addEventListener("change", paint); }
    });
    $$f("[data-filter-check]").forEach((c) => c.addEventListener("change", () => setTimeout(paint, 0)));
    $$f("[data-check]").forEach((c) => c.addEventListener("change", () => setTimeout(paint, 0)));
    paint();
  }
  async function mountTutorDetail(el) {
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    const tu = await api.publicTutor(route().q.get("id") || "");
    if (!tu) return setHtml(el, emptyState("search", "", t("This profile is not published", "یہ پروفائل شائع نہیں ہے"),
      t("It may not exist, or it has not been approved. Unapproved profiles are never shown.", "ہو سکتا ہے یہ موجود نہ ہو، یا منظور نہ ہوا ہو۔ غیر منظور شدہ پروفائلز کبھی نہیں دکھائے جاتے۔"),
      `<a class="btn btn-primary" href="#/tutors">${t("Find tutors", "استاد تلاش کریں")}</a>`));
    let reviews = null;
    try { reviews = await api.tutorReviews(tu.id); } catch { reviews = null; }
    const days = [t("Sunday","اتوار"),t("Monday","پیر"),t("Tuesday","منگل"),t("Wednesday","بدھ"),t("Thursday","جمعرات"),t("Friday","جمعہ"),t("Saturday","ہفتہ")];
    const canBook = S.user && ["learner", "guardian"].includes(S.profile?.role);
    setHtml(el, `<div class="split" style="align-items:start"><div>
      <div class="list-card"><h3>${esc(tu.displayName || t("Tutor profile", "استاد پروفائل"))}</h3>
      <p><b>${esc(tu.headline || "")}</b></p><p>${esc(tu.bio || "")}</p>
      <dl class="kv">
        <div><dt>${t("Subjects", "مضامین")}</dt><dd>${tu.subjects.map((s) => esc(s.name) + (s.level ? " · " + esc(labelOf(LEVELS, s.level)) : "")).join(", ") || "—"}</dd></div>
        <div><dt>${t("Lesson languages", "سبق کی زبانیں")}</dt><dd>${tu.languages.map((l) => esc(l.name)).join(", ") || "—"}</dd></div>
        <div><dt>${t("Rate", "فیس")}</dt><dd>${money(tu.hourlyRate, tu.currency)} / ${esc(tu.lessonMinutes)} ${t("minutes", "منٹ")}</dd></div>
        <div><dt>${t("Countries taught / time zone", "جن ممالک کے طلبہ کو پڑھاتے ہیں / ٹائم زون")}</dt><dd>${esc([(tu.countries?.length ? tu.countries.join(", ") : tu.country), tu.timezone].filter(Boolean).join(" · ") || "—")}</dd></div>
        <div><dt>${t("Checks completed", "مکمل جانچیں")}</dt><dd>${checkLabels(tu).map(esc).join(" · ") || t("None recorded on this profile", "اس پروفائل پر کوئی درج نہیں")}</dd></div>
        <div><dt>${t("Weekly availability", "ہفتہ وار دستیابی")}</dt><dd>${tu.availability.length
          ? tu.availability.map((a) => typeof a === "string" ? esc(a) : `${esc(days[Number(a.weekday)] ?? a.weekday)} ${esc(String(a.start_time || "").slice(0, 5))}–${esc(String(a.end_time || "").slice(0, 5))} ${esc(a.timezone || tu.timezone)}`).join("<br>")
          : t("Not listed in the public profile", "عوامی پروفائل میں درج نہیں")}</dd></div>
      </dl></div>
      <div class="list-card"><h3>${t("Reviews", "رائے")}</h3>
      ${reviews === null ? `<p>${t("Reviews could not be loaded.", "رائے لوڈ نہیں ہو سکی۔")}</p>`
        : reviews.length ? reviews.map((r) => `<p><b>${esc(r.rating)} / 5</b> — ${esc(r.body || "")}</p>`).join("")
        : `<p>${t("No reviews yet. A review is only possible after a completed booking.", "ابھی کوئی رائے نہیں۔ رائے صرف مکمل بکنگ کے بعد ممکن ہے۔")}</p>`}</div>
    </div><div>
      ${canBook ? `<div class="form-card"><h2>${t("Request a lesson", "سبق کی درخواست")}</h2>
        <p class="sub">${t("The tutor accepts or declines. No money is taken: payments are not set up yet, and no trial lesson is promised.",
          "استاد قبول یا انکار کرے گا۔ کوئی رقم نہیں لی جاتی: ادائیگیاں ابھی ترتیب نہیں دی گئیں، اور آزمائشی سبق کا کوئی وعدہ نہیں۔")}</p>
        <form id="fn-book"><div class="form-grid">
          ${field(t("Subject *", "مضمون *"), input("subjectText", `required maxlength="120" value="${esc(tu.subjects[0]?.name || "")}"`), true)}
          ${field(t("Start (your local time) *", "آغاز (آپ کا مقامی وقت) *"), input("starts", 'type="datetime-local" required'), true)}
          ${field(t("Minutes", "منٹ"), input("lessonMinutes", `type="number" min="15" max="240" step="15" value="${esc(tu.lessonMinutes)}"`))}
          ${field(t("Your time zone", "آپ کا ٹائم زون"), input("timezone", `value="${esc(S.profile.timezone || tz())}"`))}
        </div><div class="form-actions"><button class="btn btn-primary" type="submit">${t("Send booking request", "بکنگ درخواست بھیجیں")}</button></div></form></div>`
      : S.user ? `<p class="note">${t("Booking requests are sent from a learner or guardian account.", "بکنگ درخواستیں طالب علم یا سرپرست اکاؤنٹ سے بھیجی جاتی ہیں۔")}</p>`
      : L.loginFirst()}
      <div style="margin-top:20px">${L.payment()}</div>
    </div></div>`);
    onSubmit($f("#fn-book", el), async (f) => {
      await api.directBooking(S.user.id, tu, { subjectText: f.get("subjectText"),
        startsAt: new Date(f.get("starts")).toISOString(), lessonMinutes: f.get("lessonMinutes"),
        timezone: f.get("timezone") });
      S.flash = t("Booking request saved. The tutor still has to accept it; no payment was taken.",
        "بکنگ درخواست محفوظ ہو گئی۔ استاد نے ابھی قبول کرنا ہے؛ کوئی ادائیگی نہیں لی گئی۔");
      location.hash = "#/bookings";
    });
  }
  async function mountInstitutes(el) {
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    const rows = await api.institutes();
    const paint = () => {
      const out = TuvioAPI.filterInstitutes(rows, { q: $f("#i-q")?.value || "", country: $f("#i-country")?.value || "" });
      setHtml(el, `<div class="results-bar"><p><b>${out.length}</b> ${t("approved institutes", "منظور شدہ ادارے")}</p></div>
        ${out.length ? `<div class="grid grid-3">${out.map((i) => `<div class="card">
          <span class="icon-box">${icon("building", 24)}</span><h3>${esc(i.name)}</h3>
          <p>${esc(i.description || "")}</p><p class="fn-meta">${esc(i.country || "")}</p>
          ${/^https?:\/\//.test(i.website || "") ? `<a class="btn btn-ghost btn-sm" href="${esc(i.website)}" target="_blank" rel="noopener noreferrer">${t("Institute website", "ادارے کی ویب سائٹ")}</a>` : ""}
          </div>`).join("")}</div>`
        : emptyState("building", "", t("No approved institutes match", "کوئی منظور شدہ ادارہ میل نہیں کھاتا"),
            t("Institutes appear only after manual approval, so this list can honestly be empty. Institute self-registration is not built in this layer.",
              "ادارے صرف دستی منظوری کے بعد آتے ہیں، اس لیے یہ فہرست سچائی سے خالی ہو سکتی ہے۔ ادارے کی خود رجسٹریشن اس مرحلے میں نہیں بنی۔"), "")}`);
    };
    ["#i-q", "#i-country"].forEach((s) => $f(s)?.addEventListener("input", paint));
    paint();
  }

  /* ---------- requirements & offers ---------- */
  const reqCard = (r, actions = "") => `<div class="list-card">
    <h3>${esc(r.subject_text || t("Requirement", "ضرورت"))} ${pill(r.status)}</h3>
    <p>${esc(r.goals || "")}</p>
    <dl class="kv">
      <div><dt>${t("Level / language", "درجہ / زبان")}</dt><dd>${esc([r.level ? labelOf(LEVELS, r.level) : "", r.language_code].filter(Boolean).join(" · ") || "—")}</dd></div>
      <div><dt>${t("Budget", "بجٹ")}</dt><dd>${r.budget_min == null && r.budget_max == null ? "—" : `${esc(r.currency || "")} ${esc(r.budget_min ?? "")}–${esc(r.budget_max ?? "")}`}</dd></div>
      <div><dt>${t("Preferred times", "پسندیدہ اوقات")}</dt><dd>${esc([typeof r.preferred_times === "string" ? r.preferred_times : "", r.timezone].filter(Boolean).join(" · ") || "—")}</dd></div>
      <div><dt>${t("Start date", "آغاز کی تاریخ")}</dt><dd>${esc(r.start_date || "—")}</dd></div>
    </dl>${actions}</div>`;
  async function mountPost(el) {
    if (!gate(el, ["learner", "guardian"])) return;
    const [subjects, languages] = await Promise.all([api.subjects().catch(() => []), api.languages().catch(() => [])]);
    setHtml(el, dash("post", `<div class="form-card"><h2>${t("Post a requirement", "اپنی ضرورت لکھیں")}</h2>
      <p class="sub">${t("Approved tutors can see open requirements and send offers; you choose. Never put a phone number, email, address or a child's private details in this form.",
        "منظور شدہ اساتذہ کھلی ضرورتیں دیکھ کر پیشکش بھیج سکتے ہیں؛ انتخاب آپ کا ہے۔ اس فارم میں فون نمبر، ای میل، پتا یا بچے کی نجی تفصیلات کبھی نہ لکھیں۔")}</p>
      <form id="fn-post"><div class="form-grid">
        ${field(t("Subjects — select as many as you want", "مضامین — جتنے چاہیں منتخب کریں"),
            multiChecks("subjectIds", subjects.map((s) => [s.id, s.category ? `${s.name} (${s.category})` : s.name])), true)}
        ${field(t("Subject (type it if not listed, or leave the ticked ones)", "مضمون (فہرست میں نہ ہو تو لکھیں، ورنہ منتخب ہی رہنے دیں)"), input("subjectText", 'maxlength="200"'), true)}
        ${field(t("Level", "درجہ"), levelSel("level", "", true))}
        ${field(t("Lesson languages — select as many as you want", "سبق کی زبانیں — جتنی چاہیں منتخب کریں"),
            multiChecks("languageCodes", languages.map((l) => [l.code, l.name])), true)}
        ${field(t("Goal", "مقصد"), `<textarea name="goals" maxlength="1000"></textarea>`, true)}
        ${field(t("Budget from", "بجٹ سے"), input("budgetMin", 'type="number" min="0" step="any"'))}
        ${field(t("Budget to", "بجٹ تک"), input("budgetMax", 'type="number" min="0" step="any"'))}
        ${field(t("Currency", "کرنسی"), currencySel("currency"))}
        ${field(t("Start date", "آغاز کی تاریخ"), input("startDate", 'type="date"'))}
        ${field(t("Preferred times", "پسندیدہ اوقات"), input("preferredTimes", `maxlength="200" placeholder="${t("e.g. weekday evenings", "مثلاً ہفتے کے دن شام")}"`))}
        ${field(t("Your time zone", "آپ کا ٹائم زون"), input("timezone", `value="${esc(S.profile.timezone || tz())}"`))}
      </div><div class="form-actions"><button class="btn btn-primary" type="submit">${t("Save requirement", "ضرورت محفوظ کریں")}</button></div>
      </form></div>`));
    wireMulti(el);
    onSubmit($f("#fn-post", el), async (f) => {
      const subjectIds = f.getAll("subjectIds"), languageCodes = f.getAll("languageCodes");
      const typed = (f.get("subjectText") || "").trim();
      const names = subjects.filter((s) => subjectIds.includes(String(s.id))).map((s) => s.name);
      if (!names.length && !typed) throw new Error(t("Select at least one subject, or type it.", "کم از کم ایک مضمون منتخب کریں، یا لکھیں۔"));
      await api.createRequirement(S.user.id, { ...Object.fromEntries(f), subjectIds, languageCodes,
        subjectText: [...names, ...(typed && !names.includes(typed) ? [typed] : [])].join(", ").slice(0, 200) });
      S.flash = t("Requirement saved.", "ضرورت محفوظ ہو گئی۔");
      location.hash = "#/my-requirements";
    });
  }
  async function mountMyRequirements(el) {
    if (!gate(el, ["learner", "guardian"])) return;
    const rows = await api.myRequirements(S.user.id);
    setHtml(el, dash("my-requirements", rows.length ? rows.map((r) => reqCard(r,
      `<p style="margin-top:16px"><a class="btn btn-ghost btn-sm" href="#/my-offers">${t("Offers received", "موصول پیشکشیں")}</a></p>`)).join("")
      : emptyState("inbox", "", t("No requirements yet", "ابھی کوئی ضرورت نہیں"), "",
          `<a class="btn btn-primary" href="#/post">${t("Post a requirement", "اپنی ضرورت لکھیں")}</a>`)));
  }
  async function mountMyOffers(el) {
    if (!gate(el, ["learner", "guardian"])) return;
    const { requirements, offers } = await api.offersForMyRequirements(S.user.id);
    const byId = Object.fromEntries(requirements.map((r) => [r.id, r]));
    setHtml(el, dash("my-offers", offers.length ? offers.map((o) => `<div class="list-card">
      <h3>${esc(byId[o.requirement_id]?.subject_text || t("Requirement", "ضرورت"))} ${pill(o.status)}</h3>
      <p>${esc(o.message || "")}</p>
      <p class="fn-meta"><b>${money(o.rate, o.currency)}</b> / ${esc(o.lesson_minutes || 60)} ${t("minutes", "منٹ")}
      ${o.proposed_start ? " · " + t("tutor proposed", "استاد کی تجویز") + " " + esc(when(o.proposed_start)) : ""}</p>
      <p><a href="#/tutor?id=${encodeURIComponent(o.tutor_id)}">${t("View tutor profile", "استاد پروفائل دیکھیں")}</a></p>
      ${["accepted", "declined", "rejected", "withdrawn", "expired"].includes(String(o.status || "").toLowerCase()) ? ""
        : `<form data-accept="${esc(o.id)}"><div class="form-grid">
            ${field(t("Lesson start (your local time) *", "سبق کا آغاز (آپ کا مقامی وقت) *"), input("starts", 'type="datetime-local" required'))}
            ${field(t("Minutes", "منٹ"), input("lessonMinutes", `type="number" min="15" max="240" step="15" value="${esc(o.lesson_minutes || 60)}"`))}
           </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Accept offer and create booking", "پیشکش قبول کریں اور بکنگ بنائیں")}</button></div>
           <p class="fn-meta">${t("No payment is taken; payments are not set up yet.", "کوئی ادائیگی نہیں لی جاتی؛ ادائیگیاں ابھی ترتیب نہیں دی گئیں۔")}</p></form>`}
      </div>`).join("")
      : emptyState("doc", "", t("No offers yet", "ابھی کوئی پیشکش نہیں"),
          t("Offers appear here when a tutor answers one of your requirements. No tutor is assigned to you.",
            "جب کوئی استاد آپ کی ضرورت کا جواب دے گا تو پیشکش یہاں آئے گی۔ کوئی استاد آپ پر مسلط نہیں ہوتا۔"), "")));
    $$f("[data-accept]", el).forEach((form) => onSubmit(form, async (f) => {
      await api.acceptOffer(form.dataset.accept, new Date(f.get("starts")).toISOString(), f.get("lessonMinutes"));
      S.flash = t("Offer accepted and booking created. No payment was taken.", "پیشکش قبول ہو گئی اور بکنگ بن گئی۔ کوئی ادائیگی نہیں لی گئی۔");
      location.hash = "#/bookings";
    }));
  }
  async function mountOpenRequirements(el) {
    if (!gate(el, ["tutor"])) return;
    const rows = (await api.openRequirements()).filter((r) => r.owner_id !== S.user.id);
    setHtml(el, dash("open-requirements", rows.length ? rows.map((r) => reqCard(r,
      `<p style="margin-top:16px"><a class="btn btn-primary btn-sm" href="#/make-offer?id=${encodeURIComponent(r.id)}">${t("Send an offer", "پیشکش بھیجیں")}</a></p>`)).join("")
      : emptyState("inbox", "", t("No open requirements", "کوئی کھلی ضرورت نہیں"),
          t("Nothing is invented to fill this page, and no students or income are promised.",
            "یہ صفحہ بھرنے کے لیے کچھ فرض نہیں کیا جاتا، اور طالب علم یا آمدنی کا کوئی وعدہ نہیں۔"), "")));
  }
  async function mountMakeOffer(el) {
    if (!gate(el, ["tutor"])) return;
    const r = await api.requirement(route().q.get("id") || "");
    if (!r) return setHtml(el, dash("open-requirements", emptyState("inbox", "",
      t("This requirement is not available", "یہ ضرورت دستیاب نہیں ہے"), "",
      `<a class="btn btn-primary" href="#/open-requirements">${t("Open requirements", "کھلی ضرورتیں")}</a>`)));
    const mine = await api.myTutorProfile(S.user.id).catch(() => ({ profile: null }));
    setHtml(el, dash("open-requirements", reqCard(r) + `<div class="form-card">
      <h2>${t("Your offer", "آپ کی پیشکش")}</h2>
      <p class="sub">${mine.profile?.approval_status === "approved"
        ? t("The learner compares offers and chooses. Keep contact inside the platform.", "طالب علم پیشکشوں کا موازنہ کر کے انتخاب کرے گا۔ رابطہ پلیٹ فارم کے اندر رکھیں۔")
        : t("Your tutor profile is not approved yet, so the database may refuse this offer until it is.", "آپ کا استاد پروفائل ابھی منظور نہیں، اس لیے منظوری تک ڈیٹا بیس یہ پیشکش روک سکتا ہے۔")}</p>
      <form id="fn-offer"><div class="form-grid">
        ${field(t("Message *", "پیغام *"), `<textarea name="message" required maxlength="1000"></textarea>`, true)}
        ${field(t("Rate per lesson *", "فی سبق فیس *"), input("rate", `type="number" min="0" step="any" required value="${esc(mine.profile?.hourly_rate ?? "")}"`))}
        ${field(t("Currency", "کرنسی"), currencySel("currency", mine.profile?.currency))}
        ${field(t("Minutes", "منٹ"), input("lessonMinutes", `type="number" min="15" max="240" step="15" value="${esc(mine.profile?.lesson_minutes || 60)}"`))}
        ${field(t("Proposed start (your local time)", "تجویز کردہ آغاز (آپ کا مقامی وقت)"), input("proposed", 'type="datetime-local"'))}
      </div><div class="form-actions"><button class="btn btn-primary" type="submit">${t("Send offer", "پیشکش بھیجیں")}</button></div></form></div>`));
    onSubmit($f("#fn-offer", el), async (f) => {
      await api.createOffer(S.user.id, r.id, { message: f.get("message"), rate: f.get("rate"),
        currency: f.get("currency"), lessonMinutes: f.get("lessonMinutes"),
        proposedStart: f.get("proposed") ? new Date(f.get("proposed")).toISOString() : null });
      S.flash = t("Offer saved.", "پیشکش محفوظ ہو گئی۔");
      location.hash = "#/tutor-offers";
    });
  }
  async function mountTutorOffers(el) {
    if (!gate(el, ["tutor"])) return;
    const rows = await api.myOffersAsTutor(S.user.id);
    setHtml(el, dash("tutor-offers", rows.length ? rows.map((o) => `<div class="list-card">
      <h3>${money(o.rate, o.currency)} / ${esc(o.lesson_minutes || 60)} ${t("minutes", "منٹ")} ${pill(o.status)}</h3>
      <p>${esc(o.message || "")}</p>
      <p class="fn-meta">${o.proposed_start ? esc(when(o.proposed_start)) : ""}</p></div>`).join("")
      : emptyState("doc", "", t("No offers sent yet", "ابھی کوئی پیشکش نہیں بھیجی"), "",
          `<a class="btn btn-primary" href="#/open-requirements">${t("Open requirements", "کھلی ضرورتیں")}</a>`)));
  }

  /* ---------- tutor profile ---------- */
  async function mountTutorProfile(el) {
    if (!gate(el, ["tutor"])) return;
    const [bundle, subjects, languages, countries] = await Promise.all([
      api.myTutorProfile(S.user.id), api.subjects().catch(() => []), api.languages().catch(() => []),
      api.countries().catch(() => [])]);
    const p = bundle.profile || {};
    const mySubjects = new Set(bundle.subjects.map((s) => String(s.subject_id)));
    const myLanguages = new Set(bundle.languages.map((l) => String(l.language_code)));
    const myCountries = new Set((bundle.countries || []).map((c) => String(c.country_code)));
    const days = [[0, t("Sunday","اتوار")], [1, t("Monday","پیر")], [2, t("Tuesday","منگل")], [3, t("Wednesday","بدھ")],
      [4, t("Thursday","جمعرات")], [5, t("Friday","جمعہ")], [6, t("Saturday","ہفتہ")]];
    const checks = multiChecks;
    setHtml(el, dash("tutor-profile", `
      <div class="list-card"><h3>${t("Profile status", "پروفائل کی حالت")} ${pill(p.approval_status || "not created")}</h3>
      <p>${t("Only an approved profile appears in search. Document and video upload are not built in this layer: never send identity documents by chat or email, and the identity and qualification check results are recorded by an admin separately.",
        "تلاش میں صرف منظور شدہ پروفائل آئے گا۔ دستاویز اور ویڈیو اپ لوڈ اس مرحلے میں نہیں بنا: شناختی دستاویزات چیٹ یا ای میل سے کبھی نہ بھیجیں، اور شناخت و قابلیت کی جانچ کے نتائج ایڈمن الگ الگ درج کرتا ہے۔")}</p>
      ${p.review_reason ? `<p class="note amber"><b>${t("Reviewer note:", "جائزہ لینے والے کا نوٹ:")}</b> ${esc(p.review_reason)}</p>` : ""}</div>
      <div class="form-card"><h2>${t("Tutor profile", "استاد پروفائل")}</h2>
      <form id="fn-tutor"><div class="form-grid">
        ${field(t("Headline *", "سرخی *"), input("headline", `required maxlength="140" value="${esc(p.headline || "")}"`), true)}
        ${field(t("About your teaching *", "اپنی تدریس کے بارے میں *"), `<textarea name="bio" required maxlength="3000">${esc(p.bio || "")}</textarea>`, true)}
        ${field(t("Rate per lesson", "فی سبق فیس"), input("hourlyRate", `type="number" min="0" step="any" value="${esc(p.hourly_rate ?? "")}"`))}
        ${field(t("Currency", "کرنسی"), currencySel("currency", p.currency))}
        ${field(t("Lesson minutes", "سبق کے منٹ"), input("lessonMinutes", `type="number" min="15" max="240" step="15" value="${esc(p.lesson_minutes || 60)}"`))}
        ${field(t("Time zone", "ٹائم زون"), input("timezone", `value="${esc(p.timezone || S.profile.timezone || tz())}"`))}
        ${field(t("Level for the subjects below", "نیچے مضامین کا درجہ"), levelSel("level", bundle.subjects[0]?.level || "", true), true)}
        ${field(t("Subjects — select as many as you teach", "مضامین — جتنے پڑھاتے ہیں منتخب کریں"),
            checks("subjectIds", subjects.map((s) => [s.id, s.category ? `${s.name} (${s.category})` : s.name]), mySubjects), true)}
        ${field(t("Lesson languages — select as many as you teach in", "سبق کی زبانیں — جتنی زبانوں میں پڑھاتے ہیں منتخب کریں"),
            checks("languageCodes", languages.map((l) => [l.code, l.name]), myLanguages), true)}
        ${field(t("Countries you teach students from — select as many as you want", "جن ممالک کے طلبہ کو پڑھاتے ہیں — جتنے چاہیں منتخب کریں"),
            checks("countryCodes", countries.map((c) => [c.code, c.name]), myCountries), true)}
      </div>
      <p class="fn-meta" style="margin-top:14px">${t("One level is applied to all chosen subjects in this basic form.", "اس سادہ فارم میں منتخب تمام مضامین پر ایک ہی درجہ لگتا ہے۔")}</p>
      <div class="form-actions">
        <button class="btn btn-ghost" type="submit" value="draft">${t("Save draft", "مسودہ محفوظ کریں")}</button>
        <button class="btn btn-primary" type="submit" value="submit">${t("Submit for review", "جائزے کے لیے جمع کرائیں")}</button>
      </div></form></div>
      <div class="list-card" style="margin-top:20px"><h3>${t("Weekly availability", "ہفتہ وار دستیابی")}</h3>
      ${bundle.availability.length ? bundle.availability.map((a) => `<p>${esc(days[Number(a.weekday)]?.[1] ?? a.weekday)}
          ${esc(String(a.start_time || "").slice(0, 5))}–${esc(String(a.end_time || "").slice(0, 5))} ${esc(a.timezone || "")}
          <button class="btn btn-ghost btn-sm" type="button" data-del-slot="${esc(a.id)}">${t("Remove", "ہٹائیں")}</button></p>`).join("")
        : `<p>${t("No availability slots yet. Save the profile first if the database asks for it.", "ابھی کوئی وقت درج نہیں۔ اگر ڈیٹا بیس کہے تو پہلے پروفائل محفوظ کریں۔")}</p>`}
      <form id="fn-slot"><div class="form-grid">
        ${field(t("Day", "دن"), sel("weekday", days))}
        ${field(t("From *", "سے *"), input("startTime", 'type="time" required'))}
        ${field(t("To *", "تک *"), input("endTime", 'type="time" required'))}
        ${field(t("Time zone", "ٹائم زون"), input("timezone", `value="${esc(p.timezone || S.profile.timezone || tz())}"`))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Add slot", "وقت شامل کریں")}</button></div></form></div>`));
    wireMulti(el);
    onSubmit($f("#fn-tutor", el), async (f, which) => {
      await api.saveTutorProfile(S.user.id, S.profile.display_name, {
        slug: p.slug || "", currentStatus: p.approval_status || "", headline: f.get("headline"), bio: f.get("bio"), hourlyRate: f.get("hourlyRate"),
        currency: f.get("currency"), lessonMinutes: f.get("lessonMinutes"), timezone: f.get("timezone"),
        level: f.get("level"), subjectIds: f.getAll("subjectIds"), languageCodes: f.getAll("languageCodes"),
        countryCodes: f.getAll("countryCodes")
      }, which === "submit");
      S.flash = p.approval_status === "approved" ? t("Profile saved. It stays approved.", "پروفائل محفوظ ہو گیا۔ یہ منظور رہتا ہے۔") : which === "submit"
        ? t("Profile submitted for review. It is not in search until an admin approves it.", "پروفائل جائزے کے لیے جمع ہو گیا۔ ایڈمن کی منظوری تک تلاش میں نہیں آئے گا۔")
        : t("Draft saved.", "مسودہ محفوظ ہو گیا۔");
      render(false);
    });
    onSubmit($f("#fn-slot", el), async (f) => { await api.addAvailability(S.user.id, Object.fromEntries(f)); render(false); });
    $$f("[data-del-slot]", el).forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { await api.deleteAvailability(b.dataset.delSlot); render(false); }
      catch (e) { b.insertAdjacentHTML("afterend", L.error(e)); }
    });
  }

  /* ---------- bookings, messages, reviews, support ---------- */
  const bookingCard = (b, mine) => {
    const isTutor = b.tutor_id === S.user?.id;
    return `<div class="list-card">
      <h3>${esc(b.subject_text || t("Lesson", "سبق"))} ${pill(b.status)} ${pill(b.kind)}</h3>
      <dl class="kv">
        <div><dt>${t("When (your local time)", "کب (آپ کا مقامی وقت)")}</dt><dd>${esc(when(b.starts_at))} – ${esc(when(b.ends_at))}</dd></div>
        <div><dt>${t("Booked time zone", "بکنگ کا ٹائم زون")}</dt><dd>${esc(b.timezone || "—")}</dd></div>
        <div><dt>${t("Agreed rate", "طے شدہ فیس")}</dt><dd>${money(b.rate, b.currency)} · ${t("not paid here — payments are not set up", "یہاں ادا نہیں ہوئی — ادائیگیاں ترتیب نہیں دی گئیں")}</dd></div>
        <div><dt>${t("Lesson link", "سبق کا لنک")}</dt><dd>${/^https?:\/\//.test(b.meeting_link || "")
          ? `<a href="${esc(b.meeting_link)}" target="_blank" rel="noopener noreferrer">${esc(b.meeting_link)}</a>`
          : t("Not added yet", "ابھی شامل نہیں")}</dd></div>
      </dl>
      ${mine ? `<div class="fn-actions">
        ${TuvioAPI.bookingTransitions(b.status, isTutor).map((s) =>
          `<button class="btn btn-ghost btn-sm" type="button" data-transition="${esc(s)}" data-booking="${esc(b.id)}">${esc(s.replace(/_/g, " "))}</button>`).join("")}
        <a class="btn btn-ghost btn-sm" href="#/messages?booking=${encodeURIComponent(b.id)}">${t("Messages", "پیغامات")}</a>
        ${String(b.status || "").toLowerCase() === "completed" && !isTutor
          ? `<a class="btn btn-primary btn-sm" href="#/review?booking=${encodeURIComponent(b.id)}">${t("Write a review", "رائے لکھیں")}</a>` : ""}
        <a class="btn btn-ghost btn-sm" href="#/support?booking=${encodeURIComponent(b.id)}">${t("Support / dispute", "معاونت / تنازع")}</a>
        <button class="btn btn-ghost btn-sm" type="button" disabled>${t("Pay — setup required", "ادائیگی — ترتیب باقی ہے")}</button>
      </div>
      ${isTutor ? `<form data-link="${esc(b.id)}"><div class="form-grid">
          ${field(t("Private lesson link (https)", "نجی سبق لنک (https)"), input("link", `type="url" pattern="https://.*" value="${esc(b.meeting_link || "")}"`))}
        </div><div class="form-actions"><button class="btn btn-ghost btn-sm" type="submit">${t("Save lesson link", "سبق لنک محفوظ کریں")}</button></div></form>` : ""}` : ""}
    </div>`;
  };
  async function mountBookings(el) {
    if (!gate(el, ["learner", "guardian", "tutor"])) return;
    const rows = await api.myBookings(S.user.id);
    setHtml(el, dash("bookings", (rows.length ? rows.map((b) => bookingCard(b, true)).join("")
      : emptyState("calendar", "", t("No bookings yet", "ابھی کوئی بکنگ نہیں"),
          t("A booking appears here only from a real request or an accepted offer.", "بکنگ یہاں صرف اصل درخواست یا قبول شدہ پیشکش سے آئے گی۔"), ""))
      + L.payment()));
    $$f("[data-transition]", el).forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { await api.transitionBooking(b.dataset.booking, b.dataset.transition); render(false); }
      catch (e) { b.insertAdjacentHTML("afterend", L.error(e)); b.disabled = false; }
    });
    $$f("[data-link]", el).forEach((form) => onSubmit(form, async (f) => {
      await api.setMeetingLink(form.dataset.link, f.get("link")); render(false);
    }));
  }
  async function mountMessages(el) {
    if (!gate(el, ["learner", "guardian", "tutor"])) return;
    const q = route().q;
    if (q.get("booking")) {
      const booking = (await api.myBookings(S.user.id)).find((b) => String(b.id) === q.get("booking"));
      if (!booking) return setHtml(el, dash("messages", emptyState("chat", "",
        t("That booking is not yours", "یہ بکنگ آپ کی نہیں ہے"), "", "")));
      const c = await api.conversationForBooking(booking);
      location.hash = "#/messages?conversation=" + encodeURIComponent(c.id);
      return;
    }
    const conversations = await api.conversations(S.user.id);
    const active = conversations.find((c) => String(c.id) === q.get("conversation")) || null;
    const msgs = active ? await api.messages(active.id) : [];
    setHtml(el, dash("messages", `
      <p class="note">${t("Messages stay inside Leresta and are tied to a booking. Never share a phone number, address, password or a child's private details, and never pay outside the platform.",
        "پیغامات Leresta کے اندر رہتے ہیں اور بکنگ سے جڑے ہوتے ہیں۔ فون نمبر، پتا، پاس ورڈ یا بچے کی نجی تفصیلات کبھی نہ بانٹیں، اور پلیٹ فارم سے باہر ادائیگی کبھی نہ کریں۔")}</p>
      ${conversations.length ? `<div class="fn-actions">${conversations.map((c, i) =>
          `<a class="btn ${active?.id === c.id ? "btn-primary" : "btn-ghost"} btn-sm" href="#/messages?conversation=${encodeURIComponent(c.id)}">${t("Conversation", "گفتگو")} ${i + 1}</a>`).join("")}</div>`
        : emptyState("chat", "", t("No conversations yet", "ابھی کوئی گفتگو نہیں"),
            t("Open Messages from a booking to start one.", "شروع کرنے کے لیے کسی بکنگ سے پیغامات کھولیں۔"),
            `<a class="btn btn-primary" href="#/bookings">${t("Bookings", "بکنگز")}</a>`)}
      ${active ? `<div class="list-card">
          ${msgs.length ? msgs.map((m) => `<div class="fn-msg ${m.sender_id === S.user.id ? "mine" : ""}">
              <p>${esc(m.body)}</p><small>${m.sender_id === S.user.id ? t("You", "آپ") : t("Other person", "دوسرا شخص")} · ${esc(when(m.created_at))}</small></div>`).join("")
            : `<p>${t("No messages in this conversation yet.", "اس گفتگو میں ابھی کوئی پیغام نہیں۔")}</p>`}
          <form id="fn-send"><div class="form-grid">
            ${field(t("Message *", "پیغام *"), `<textarea name="body" required maxlength="2000"></textarea>`, true)}
          </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Send", "بھیجیں")}</button></div></form>
        </div>` : ""}`));
    onSubmit($f("#fn-send", el), async (f) => { await api.sendMessage(active.id, S.user.id, f.get("body")); render(false); });
  }
  async function mountReview(el) {
    if (!gate(el, ["learner", "guardian"])) return;
    const id = route().q.get("booking") || "";
    const booking = (await api.myBookings(S.user.id)).find((b) => String(b.id) === id);
    if (!booking || String(booking.status || "").toLowerCase() !== "completed")
      return setHtml(el, dash("bookings", emptyState("chat", "",
        t("A review needs a completed booking", "رائے کے لیے مکمل بکنگ چاہیے"),
        t("The database checks this too, so reviews cannot be written for lessons that never happened.",
          "ڈیٹا بیس بھی یہی جانچ کرتا ہے، اس لیے جو سبق ہوا ہی نہیں اس کی رائے نہیں لکھی جا سکتی۔"),
        `<a class="btn btn-primary" href="#/bookings">${t("Bookings", "بکنگز")}</a>`)));
    setHtml(el, dash("bookings", bookingCard(booking, false) + `<div class="form-card">
      <h2>${t("Your review", "آپ کی رائے")}</h2>
      <form id="fn-review"><div class="form-grid">
        ${field(t("Rating *", "ریٹنگ *"), sel("rating", [5, 4, 3, 2, 1].map((n) => [n, n + " / 5"])))}
        ${field(t("What happened in the lesson? *", "سبق میں کیا ہوا؟ *"), `<textarea name="body" required maxlength="1500"></textarea>`, true)}
      </div><div class="form-actions"><button class="btn btn-primary" type="submit">${t("Save review", "رائے محفوظ کریں")}</button></div></form></div>`));
    onSubmit($f("#fn-review", el), async (f) => {
      await api.submitReview(booking.id, f.get("rating"), f.get("body"));
      S.flash = t("Review saved.", "رائے محفوظ ہو گئی۔");
      location.hash = "#/bookings";
    });
  }
  async function mountSupport(el) {
    if (!gate(el)) return;
    const tickets = await api.myTickets(S.user.id).catch(() => []);
    setHtml(el, dash("support", `<div class="form-card"><h2>${t("Support or dispute", "معاونت یا تنازع")}</h2>
      <p class="sub">${t("Describe the problem plainly. No support hours or response time are promised here, and no refund can be made while payments are not set up.",
        "مسئلہ سادہ الفاظ میں لکھیں۔ یہاں معاونت کے اوقات یا جواب کے وقت کا وعدہ نہیں، اور جب تک ادائیگیاں ترتیب نہ ہوں کوئی واپسی نہیں ہو سکتی۔")}</p>
      <form id="fn-ticket"><div class="form-grid">
        ${field(t("Kind", "قسم"), sel("kind", [["support", t("Support", "معاونت")], ["dispute", t("Dispute about a booking", "بکنگ پر تنازع")]]))}
        ${field(t("Subject *", "موضوع *"), input("subject", 'required maxlength="140"'))}
        ${field(t("Details *", "تفصیل *"), `<textarea name="body" required maxlength="3000"></textarea>`, true)}
      </div><div class="form-actions"><button class="btn btn-primary" type="submit">${t("Send ticket", "ٹکٹ بھیجیں")}</button></div></form></div>
      <div style="margin-top:20px">${tickets.length ? tickets.map((x) => `<div class="list-card">
          <h3>${esc(x.subject)} ${pill(x.kind)} ${pill(x.status)}</h3><p>${esc(x.body || "")}</p></div>`).join("")
        : `<p class="lead">${t("No tickets yet.", "ابھی کوئی ٹکٹ نہیں۔")}</p>`}</div>`));
    onSubmit($f("#fn-ticket", el), async (f) => {
      await api.createTicket(S.user.id, { ...Object.fromEntries(f), bookingId: route().q.get("booking") || null });
      S.flash = t("Ticket saved.", "ٹکٹ محفوظ ہو گیا۔");
      render(false);
    });
  }

  /* ---------- dashboards ---------- */
  const stat = (label, value) => `<div class="stat"><small>${label}</small><b>${esc(value)}</b></div>`;
  const referralCard = () => `<div class="list-card"><h3>${t("Your referral code", "آپ کا حوالہ کوڈ")}</h3>
    <p><b dir="ltr">${esc(S.profile.referral_code || t("Not issued yet", "ابھی جاری نہیں ہوا"))}</b></p>
    <p>${t("Someone can enter it when they register. No referral reward is promised: reward rules and payments are not set up yet.",
      "کوئی شخص رجسٹریشن کے وقت یہ لکھ سکتا ہے۔ حوالے کے انعام کا کوئی وعدہ نہیں: انعام کے اصول اور ادائیگیاں ابھی ترتیب نہیں دی گئیں۔")}</p></div>`;
  async function mountStudentDash(el) {
    if (!gate(el, ["learner", "guardian"])) return;
    const [reqs, bookings, offers] = await Promise.all([
      api.myRequirements(S.user.id), api.myBookings(S.user.id),
      api.offersForMyRequirements(S.user.id).then((x) => x.offers).catch(() => [])]);
    const open = (s) => !["completed", "cancelled", "refunded", "closed"].includes(String(s || "").toLowerCase());
    setHtml(el, dash("dashboard-student", `
      <div class="stat-grid">
        ${stat(t("My requirements", "میری ضرورتیں"), reqs.length)}
        ${stat(t("Offers received", "موصول پیشکشیں"), offers.length)}
        ${stat(t("Open bookings", "کھلی بکنگز"), bookings.filter((b) => open(b.status)).length)}
        ${stat(t("Completed lessons", "مکمل اسباق"), bookings.filter((b) => String(b.status).toLowerCase() === "completed").length)}
      </div>
      <div class="list-card"><h3>${t("Next step", "اگلا مرحلہ")}</h3>
        <p>${t("Search approved tutors, or post a requirement and compare real offers.", "منظور شدہ اساتذہ تلاش کریں، یا ضرورت لکھ کر اصل پیشکشوں کا موازنہ کریں۔")}</p>
        <div class="fn-actions"><a class="btn btn-primary btn-sm" href="#/tutors">${t("Find tutors", "استاد تلاش کریں")}</a>
        <a class="btn btn-ghost btn-sm" href="#/post">${t("Post a requirement", "اپنی ضرورت لکھیں")}</a>
        <a class="btn btn-ghost btn-sm" href="#/bookings">${t("Bookings", "بکنگز")}</a></div></div>
      ${referralCard()}${L.payment()}`));
  }
  async function mountTutorDash(el) {
    if (!gate(el, ["tutor"])) return;
    const [bundle, bookings, offers, openReqs] = await Promise.all([
      api.myTutorProfile(S.user.id), api.myBookings(S.user.id), api.myOffersAsTutor(S.user.id),
      api.openRequirements().catch(() => [])]);
    setHtml(el, dash("dashboard-tutor", `
      <div class="stat-grid">
        ${stat(t("Profile status", "پروفائل کی حالت"), String(bundle.profile?.approval_status || t("not created", "نہیں بنا")).replace(/_/g, " "))}
        ${stat(t("Open requirements", "کھلی ضرورتیں"), openReqs.filter((r) => r.owner_id !== S.user.id).length)}
        ${stat(t("My offers", "میری پیشکشیں"), offers.length)}
        ${stat(t("Bookings", "بکنگز"), bookings.length)}
      </div>
      ${bundle.profile?.review_reason ? `<p class="note amber"><b>${t("Reviewer note:", "جائزہ لینے والے کا نوٹ:")}</b> ${esc(bundle.profile.review_reason)}</p>` : ""}
      <div class="list-card"><h3>${t("Next step", "اگلا مرحلہ")}</h3>
        <p>${bundle.profile?.approval_status === "approved"
          ? t("Your profile is approved. Answer requirements where you genuinely fit.", "آپ کا پروفائل منظور ہے۔ جہاں واقعی مناسب ہوں وہاں ضرورتوں کا جواب دیں۔")
          : t("Complete and submit your profile. It appears in search only after admin approval, and no students or income are promised.",
              "پروفائل مکمل کر کے جمع کرائیں۔ تلاش میں صرف ایڈمن کی منظوری کے بعد آئے گا، اور طالب علم یا آمدنی کا کوئی وعدہ نہیں۔")}</p>
        <div class="fn-actions"><a class="btn btn-primary btn-sm" href="#/tutor-profile">${t("My tutor profile", "میرا استاد پروفائل")}</a>
        <a class="btn btn-ghost btn-sm" href="#/open-requirements">${t("Open requirements", "کھلی ضرورتیں")}</a></div></div>
      ${referralCard()}${L.payment()}`));
  }

  /* ---------- admin ---------- */
  const checkSel = (name, v) => sel(name, [["not_checked", t("Not checked", "جانچ نہیں ہوئی")],
    ["checked", t("Check completed", "جانچ مکمل")], ["pending", t("Check pending", "جانچ باقی ہے")], ["rejected", t("Check rejected", "جانچ مسترد")]],
    TuvioAPI.checkDone(v) ? "checked" : String(v || "not_checked"));
  async function mountAdmin(el) {
    if (!gate(el, ["admin"])) return;
    const rows = await api.submittedTutors();
    setHtml(el, dash("dashboard-admin", rows.length ? rows.map((p) => `<div class="list-card">
      <h3>${esc(p.display_name || p.slug || p.user_id)} ${pill(p.approval_status)}</h3>
      <p><b>${esc(p.headline || "")}</b></p><p>${esc(p.bio || "")}</p>
      <p class="fn-meta">${money(p.hourly_rate, p.currency)} / ${esc(p.lesson_minutes || 60)} ${t("minutes", "منٹ")} · ${esc([p.country, p.timezone].filter(Boolean).join(" · "))}</p>
      <form data-review="${esc(p.user_id)}"><div class="form-grid">
        ${field(t("Identity check", "شناخت کی جانچ"), checkSel("identity", p.identity_check))}
        ${field(t("Qualification check", "قابلیت کی جانچ"), checkSel("qualification", p.qualification_check))}
        ${field(t("Decision", "فیصلہ"), sel("decision", [["approved", t("Approve", "منظور کریں")],
          ["changes_requested", t("Request changes", "تبدیلی مانگیں")], ["rejected", t("Reject", "مسترد کریں")]]))}
        ${field(t("Reason shown to the tutor", "استاد کو دکھائی جانے والی وجہ"), input("reason", 'maxlength="500"'))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save decision", "فیصلہ محفوظ کریں")}</button></div></form>
      </div>`).join("")
      : emptyState("shield", "", t("No tutor profiles waiting for review", "جائزے کے منتظر کوئی استاد پروفائل نہیں"),
          t("Submitted profiles appear here. Identity and qualification results are recorded separately, never as one blanket claim.",
            "جمع شدہ پروفائلز یہاں آئیں گے۔ شناخت اور قابلیت کے نتائج الگ الگ درج ہوتے ہیں، ایک عمومی دعوے کے طور پر کبھی نہیں۔"), "")));
    $$f("[data-review]", el).forEach((form) => onSubmit(form, async (f) => {
      await api.adminReviewTutor(form.dataset.review, f.get("decision"), f.get("reason"),
        f.get("identity"), f.get("qualification"));
      S.flash = t("Decision saved.", "فیصلہ محفوظ ہو گیا۔");
      render(false);
    }));
  }
  async function mountAdminTickets(el) {
    if (!gate(el, ["admin"])) return;
    const rows = await api.adminTickets();
    setHtml(el, dash("admin-tickets", rows.length ? rows.map((x) => `<div class="list-card">
      <h3>${esc(x.subject)} ${pill(x.kind)} ${pill(x.status)}</h3><p>${esc(x.body || "")}</p>
      <p class="fn-meta">${x.booking_id ? t("Booking", "بکنگ") + " " + esc(x.booking_id) : ""}</p></div>`).join("")
      : emptyState("flag", "", t("No support tickets", "کوئی معاونت ٹکٹ نہیں"), "", "")));
  }
  async function mountAdminBookings(el) {
    if (!gate(el, ["admin"])) return;
    const rows = await api.adminBookings();
    setHtml(el, dash("admin-bookings", (rows.length ? rows.map((b) => bookingCard(b, false)).join("")
      : emptyState("calendar", "", t("No bookings", "کوئی بکنگ نہیں"), "", "")) + L.payment()));
  }

  async function mountInstituteDash(el) {
    if (!gate(el, ["institute"])) return;
    const inst = await api.myInstitute(S.user.id);
    setHtml(el, dash("dashboard-institute", `
      <div class="stat-grid">${stat(t("Listing status", "لسٹنگ کی حالت"),
        String(inst?.approval_status || t("not created", "نہیں بنی")).replace(/_/g, " "))}</div>
      <div class="form-card"><h3>${t("Your institute listing", "آپ کے ادارے کی لسٹنگ")}</h3>
      <p class="sub">${t("It appears in the public directory only after admin approval. Editing a live listing sends it back for review.",
        "یہ عوامی فہرست میں صرف ایڈمن کی منظوری کے بعد آئے گی۔ لائیو لسٹنگ بدلنے سے وہ دوبارہ جائزے میں جائے گی۔")}</p>
      <form id="fn-institute"><div class="form-grid">
        ${field(t("Institute name *", "ادارے کا نام *"), input("name", `required maxlength="200" value="${esc(inst?.name || S.profile.display_name || "")}"`), true)}
        ${field(t("Country", "ملک"), input("country", `maxlength="60" value="${esc(inst?.country || "")}"`))}
        ${field(t("Website (https://…)", "ویب سائٹ"), input("website", `type="url" maxlength="300" value="${esc(inst?.website || "")}"`))}
        ${field(t("Description", "تفصیل"), `<textarea name="description" maxlength="2000">${esc(inst?.description || "")}</textarea>`, true)}
      </div><div class="form-actions">
        <button class="btn btn-ghost" type="submit" value="draft">${t("Save draft", "مسودہ محفوظ کریں")}</button>
        <button class="btn btn-primary" type="submit" value="submit">${t("Submit for approval", "منظوری کے لیے جمع کرائیں")}</button>
      </div></form></div>${referralCard()}${L.payment()}`));
    onSubmit($f("#fn-institute", el), async (f, action) => {
      await api.saveInstitute(S.user.id, { ...Object.fromEntries(f), slug: inst?.slug }, action === "submit");
      S.flash = t("Institute listing saved.", "ادارے کی لسٹنگ محفوظ ہو گئی۔");
      render(false);
    });
  }
  async function mountAdminInstitutes(el) {
    if (!gate(el, ["admin"])) return;
    const rows = await api.submittedInstitutes();
    setHtml(el, dash("admin-institutes", rows.length ? rows.map((p) => `<div class="list-card">
      <h3>${esc(p.name)} ${pill(p.approval_status)}</h3><p>${esc(p.description || "")}</p>
      <p class="fn-meta">${esc([p.country, p.website].filter(Boolean).join(" · "))}</p>
      <form data-inst-review="${esc(p.id)}"><div class="form-grid">
        ${field(t("Decision", "فیصلہ"), sel("decision", [["approved", t("Approve", "منظور کریں")],
          ["changes_requested", t("Request changes", "تبدیلی مانگیں")], ["rejected", t("Reject", "مسترد کریں")]]))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save decision", "فیصلہ محفوظ کریں")}</button></div></form>
      </div>`).join("")
      : emptyState("shield", "", t("No institute listings waiting for review", "جائزے کے منتظر کوئی ادارہ لسٹنگ نہیں"), "", "")));
    $$f("[data-inst-review]", el).forEach((form) => onSubmit(form, async (f) => {
      await api.adminReviewInstitute(form.dataset.instReview, f.get("decision"));
      S.flash = t("Decision saved.", "فیصلہ محفوظ ہو گیا۔");
      render(false);
    }));
  }

  /* ---------- routes ---------- */
  const MOUNTS = {
    tutors: mountTutors, tutor: mountTutorDetail, institutes: mountInstitutes,
    login: mountLogin, register: mountRegister, post: mountPost,
    "my-requirements": mountMyRequirements, "my-offers": mountMyOffers,
    "open-requirements": mountOpenRequirements, "make-offer": mountMakeOffer,
    "tutor-offers": mountTutorOffers, "tutor-profile": mountTutorProfile,
    bookings: mountBookings, messages: mountMessages, review: mountReview, support: mountSupport,
    "dashboard-student": mountStudentDash, "dashboard-tutor": mountTutorDash,
    "dashboard-admin": mountAdmin, "admin-tickets": mountAdminTickets, "admin-bookings": mountAdminBookings,
    "dashboard-institute": mountInstituteDash, "admin-institutes": mountAdminInstitutes
  };
  const TITLES = {
    tutor: () => [t("Tutor profile", "استاد پروفائل"), t("Tutor profile", "استاد پروفائل"), ""],
    login: () => [t("Log in", "لاگ اِن"), t("Log in", "لاگ اِن"), t("Your account, your bookings, your messages.", "آپ کا اکاؤنٹ، آپ کی بکنگز، آپ کے پیغامات۔")],
    register: () => [t("Get started", "شروع کریں"), t("Create your account", "اپنا اکاؤنٹ بنائیں"), t("Learner, parent/guardian or tutor.", "طالب علم، والدین/سرپرست یا استاد۔")],
    post: () => [t("Post a requirement", "اپنی ضرورت لکھیں"), t("Post a requirement", "اپنی ضرورت لکھیں"), t("Describe what you need; approved tutors can send offers.", "اپنی ضرورت بیان کریں؛ منظور شدہ اساتذہ پیشکش بھیج سکتے ہیں۔")],
    "my-requirements": () => [t("My requirements", "میری ضرورتیں"), t("My requirements", "میری ضرورتیں"), ""],
    "my-offers": () => [t("Offers", "پیشکشیں"), t("Offers received", "موصول پیشکشیں"), ""],
    "open-requirements": () => [t("Requirements", "ضرورتیں"), t("Open requirements", "کھلی ضرورتیں"), ""],
    "make-offer": () => [t("Offer", "پیشکش"), t("Send an offer", "پیشکش بھیجیں"), ""],
    "tutor-offers": () => [t("Offers", "پیشکشیں"), t("My offers", "میری پیشکشیں"), ""],
    "tutor-profile": () => [t("Tutor profile", "استاد پروفائل"), t("My tutor profile", "میرا استاد پروفائل"), ""],
    bookings: () => [t("Bookings", "بکنگز"), t("Bookings", "بکنگز"), t("Requests, scheduled lessons and their real status.", "درخواستیں، مقررہ اسباق اور ان کی اصل حالت۔")],
    messages: () => [t("Messages", "پیغامات"), t("Messages", "پیغامات"), ""],
    review: () => [t("Review", "رائے"), t("Write a review", "رائے لکھیں"), ""],
    support: () => [t("Support", "معاونت"), t("Support or dispute", "معاونت یا تنازع"), ""],
    "dashboard-student": () => [t("Dashboard", "ڈیش بورڈ"), t("Student dashboard", "طالب علم ڈیش بورڈ"), ""],
    "dashboard-tutor": () => [t("Dashboard", "ڈیش بورڈ"), t("Tutor dashboard", "استاد ڈیش بورڈ"), ""],
    "dashboard-admin": () => [t("Admin", "ایڈمن"), t("Tutor profile reviews", "استاد پروفائل جائزے"), t("Internal only. The database checks the admin role on every call.", "صرف اندرونی۔ ڈیٹا بیس ہر کال پر ایڈمن کردار جانچتا ہے۔")],
    "admin-tickets": () => [t("Admin", "ایڈمن"), t("Support tickets", "معاونت ٹکٹس"), ""],
    "admin-bookings": () => [t("Admin", "ایڈمن"), t("All bookings", "تمام بکنگز"), ""],
    "dashboard-institute": () => [t("Dashboard", "ڈیش بورڈ"), t("Institute dashboard", "ادارہ ڈیش بورڈ"), ""],
    "admin-institutes": () => [t("Admin", "ایڈمن"), t("Institute reviews", "ادارہ جائزے"), ""]
  };
  /* The designed tutor filters are kept exactly; only the results area is
     replaced by the live one. */
  PAGES.tutors = () => tutorsPage()
    /* the public view deliberately carries no intro-video path, so that
       filter would always be empty and is not shown */
    .replace(/<label class="check"><input type="checkbox" data-check="video"[\s\S]*?<\/label>/, "")
    .replace(/<section id="tutor-results"[\s\S]*<\/section>/,
    `<section id="fn-main" aria-live="polite"><p class="lead">${L.loading()}</p></section>`);
  PAGES.institutes = () => pageHead(t("Institutes", "ادارے"), t("Schools, academies and institutes", "اسکول، اکیڈمیاں اور ادارے"),
    t("Only manually approved institutes are listed.", "صرف دستی طور پر منظور شدہ ادارے درج ہوتے ہیں۔")) + `
  <div class="wrap layout">
    <aside class="filters" aria-label="${t("Filters", "فلٹرز")}">
      <h3>${t("Filters", "فلٹرز")}</h3>
      <div class="field"><label for="i-q">${t("Search by name or description", "نام یا تفصیل سے تلاش")}</label>
        <input id="i-q" autocomplete="off"></div>
      <div class="field"><label for="i-country">${t("Country", "ملک")}</label>
        <input id="i-country" autocomplete="off"></div>
      <p class="note">${t("Type, subject and language filters are not shown because the institute record does not hold those fields yet.",
        "قسم، مضمون اور زبان کے فلٹرز نہیں دکھائے گئے کیونکہ ادارے کے ریکارڈ میں یہ خانے ابھی نہیں ہیں۔")}</p>
    </aside>
    <section id="fn-main" aria-live="polite"><p class="lead">${L.loading()}</p></section>
  </div>`;
  Object.keys(TITLES).forEach((name) => { PAGES[name] = () => shell(...TITLES[name]()); });

  async function afterRender(page) {
    paintAuth();
    await S.ready;
    paintAuth();
    if (page === "home") return mountHomeTutors();
    const mount = MOUNTS[page], el = $f("#fn-main");
    if (!mount || !el) return;
    try { await mount(el); }
    catch (e) { setHtml(el, e?.code === "not_configured" ? L.notConfigured() : L.error(e)); }
    S.flash = "";
  }
  window.TuvioFunctional = { afterRender, api, state: S };
  api.onAuthStateChange(async (_event, session) => {
    const id = session?.user?.id || null;
    if (id === (S.user?.id || null)) return;
    S.ready = refreshSession().catch(() => {});
    await S.ready; render(false);
  });
  render(false);
})();
