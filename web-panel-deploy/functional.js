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

  /* ---------- location block: country -> time (auto) -> city -> name -> contact ----------
     User order 2026-12-17. Country select holds all 258 countries; choosing
     one auto-selects its primary time zone (changeable to another zone of
     that country), shows city suggestions (free text always allowed), and
     auto-fills + visibly shows the dialling code, e.g. "+92 Pakistan".
     Contact number is private: stored full international, never public. */
  const GEO = () => globalThis.LERESTA_GEO || {};
  const countryOptions = (value) => Object.entries(GEO())
    .sort((a, b) => a[1].name.localeCompare(b[1].name))
    .map(([code, c]) => [code, c.name]);
  function tzNoteText(code, zone) {
    const c = GEO()[code]; if (!c || !zone) return "";
    let abbr = "", off = "", now = "";
    try {
      const parts = new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "numeric",
        minute: "2-digit", hour12: true, timeZoneName: "short" }).formatToParts(new Date());
      now = parts.filter((x) => x.type !== "timeZoneName").map((x) => x.value).join("").trim();
      abbr = parts.find((x) => x.type === "timeZoneName")?.value || "";
      off = new Intl.DateTimeFormat("en-GB", { timeZone: zone, timeZoneName: "shortOffset" })
        .formatToParts(new Date()).find((x) => x.type === "timeZoneName")?.value || "";
    } catch { /* unknown zone: show the name only */ }
    return `${c.name} — ${zone}${abbr ? ` (${abbr}${off ? ", " + off.replace("GMT", "UTC") : ""})` : ""}` +
      (now ? ` · ${t("time there now", "وہاں ابھی وقت")} ${now}` : "");
  }
  function locationFields(v = {}, opts = {}) {
    const code = String(v.countryCode || "").toUpperCase();
    const info = GEO()[code];
    const zone = v.timezone || info?.zones?.[0] || "";
    const zones = info?.zones?.length ? info.zones : (zone ? [zone] : ["UTC"]);
    const nameField = opts.nameField || "displayName";
    const uid = opts.uid || "loc";
    return `<div data-geo="${uid}" style="display:contents">
      ${field(t("Country *", "ملک *"), `<select name="countryCode" data-geo-country required autocomplete="country">
        <option value="">${t("Select your country", "اپنا ملک منتخب کریں")}</option>
        ${countryOptions().map(([c, n]) => `<option value="${c}" ${c === code ? "selected" : ""}>${esc(n)}</option>`).join("")}
      </select>`)}
      ${field(t("Time zone (auto from country)", "ٹائم زون (ملک سے خودکار)"),
        `<select name="timezone" data-geo-tz>${zones.map((z) =>
          `<option value="${esc(z)}" ${z === zone ? "selected" : ""}>${esc(z)}</option>`).join("")}</select>
         <p class="fn-meta" data-geo-tz-note>${esc(tzNoteText(code, zone))}</p>`)}
      ${field(t("City *", "شہر *"), `<input name="city" data-geo-city required maxlength="120"
        list="${uid}-cities" value="${esc(v.city || "")}" autocomplete="address-level2"
        placeholder="${t("Start typing or write your city", "لکھنا شروع کریں یا اپنا شہر لکھیں")}">
        <datalist id="${uid}-cities">${(info?.cities || []).map(([n]) => `<option value="${esc(n)}">`).join("")}</datalist>`)}
      ${field(opts.nameLabel || t("Your name *", "آپ کا نام *"),
        input(nameField, `required maxlength="${opts.nameMax || 80}" value="${esc(v[nameField] || v.displayName || "")}" autocomplete="name"`))}
      ${field(t("Contact number * (private)", "رابطہ نمبر * (نجی)"),
        `<div style="display:flex;gap:8px;align-items:stretch">
           <span data-geo-dial style="display:inline-flex;align-items:center;padding:0 14px;border-radius:14px;background:var(--lavender);font-weight:700;white-space:nowrap">${esc(info ? `${info.dial} ${info.name}` : "+")}</span>
           <input name="contactNumber" data-geo-contact type="tel" required autocomplete="tel" dir="ltr"
             placeholder="${esc(info ? info.dial + " …" : "+92 …")}" value="${esc(v.contactNumber || "")}">
         </div>
         <p class="fn-meta">${t("Country code comes automatically with the country — just write the rest of your number. It is saved as the full international number and is never shown publicly; only you and admin can see it.",
           "ملک کا کوڈ ملک کے ساتھ خود آ جاتا ہے — بس باقی نمبر لکھیں۔ یہ مکمل بین الاقوامی نمبر کے طور پر محفوظ ہوتا ہے اور کبھی عوامی طور پر نہیں دکھایا جاتا؛ صرف آپ اور ایڈمن دیکھ سکتے ہیں۔")}</p>`, true)}
    </div>`;
  }
  function wireGeo(root) {
    $$f("[data-geo]", root).forEach((box) => {
      const country = $f("[data-geo-country]", box), tzSel = $f("[data-geo-tz]", box),
        note = $f("[data-geo-tz-note]", box), city = $f("[data-geo-city]", box),
        dial = $f("[data-geo-dial]", box), contact = $f("[data-geo-contact]", box);
      const list = box.querySelector("datalist");
      let lastDial = GEO()[country.value]?.dial || "";
      const paintNote = () => { if (note) note.textContent = tzNoteText(country.value, tzSel.value); };
      country.addEventListener("change", () => {
        const info = GEO()[country.value]; if (!info) return;
        /* auto time: primary zone of the chosen country, changeable below */
        tzSel.innerHTML = info.zones.map((z, i) =>
          `<option value="${esc(z)}" ${i === 0 ? "selected" : ""}>${esc(z)}</option>`).join("");
        if (list) list.innerHTML = info.cities.map(([n]) => `<option value="${esc(n)}">`).join("");
        dial.textContent = `${info.dial} ${info.name}`;
        contact.placeholder = `${info.dial} …`;
        const cur = contact.value.replace(/[\s\-()]/g, "");
        if (!cur || cur === lastDial || cur === "+") contact.value = info.dial + " ";
        else if (lastDial && cur.startsWith(lastDial)) contact.value = info.dial + " " + cur.slice(lastDial.length);
        lastDial = info.dial;
        paintNote();
      });
      city.addEventListener("input", () => {
        const hit = (GEO()[country.value]?.cities || [])
          .find(([n]) => n.toLowerCase() === city.value.trim().toLowerCase());
        if (hit && [...tzSel.options].some((o) => o.value === hit[1])) { tzSel.value = hit[1]; paintNote(); }
      });
      tzSel.addEventListener("change", paintNote);
      paintNote();
    });
  }
  /* Read the location block out of a submitted form. */
  const geoFromForm = (f) => {
    const code = String(f.get("countryCode") || "").toUpperCase();
    return { countryCode: code, country: GEO()[code]?.name || "", timezone: f.get("timezone") || "",
      city: (f.get("city") || "").trim(), contactNumber: f.get("contactNumber") || "" };
  };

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
      ? [["dashboard-admin", "shield", t("Tutor reviews", "استاد جائزے")], ["admin-institutes", "home", t("Institute reviews", "ادارہ جائزے")],
         ["admin-documents", "doc", t("Documents", "دستاویزات")], ["admin-announcements", "flag", t("Announcements", "اعلانات")],
         ["admin-reports", "flag", t("Reports", "رپورٹس")], ["admin-payouts", "doc", t("Payout requests", "ادائیگی درخواستیں")],
         ["admin-tickets", "flag", t("Support tickets", "معاونت ٹکٹس")], ["admin-bookings", "calendar", t("Bookings", "بکنگز")],
         ["notifications", "inbox", t("Notifications", "اطلاعات")], ["settings", "user", t("Settings", "ترتیبات")]]
      : r === "tutor"
      ? [["dashboard-tutor", "home", t("Overview", "جائزہ")], ["tutor-profile", "user", t("My tutor profile", "میرا استاد پروفائل")],
         ["open-requirements", "inbox", t("Open requirements", "کھلی ضرورتیں")], ["tutor-offers", "doc", t("My offers", "میری پیشکشیں")],
         ["bookings", "calendar", t("Bookings", "بکنگز")], ["messages", "chat", t("Messages", "پیغامات")],
         ["credits", "doc", t("Credits & earnings", "کریڈٹ اور کمائی")], ["notifications", "inbox", t("Notifications", "اطلاعات")],
         ["settings", "user", t("Settings", "ترتیبات")], ["support", "flag", t("Support", "معاونت")]]
      : r === "institute"
      ? [["dashboard-institute", "home", t("My institute", "میرا ادارہ")], ["messages", "chat", t("Messages", "پیغامات")], ["bookings", "calendar", t("Bookings", "بکنگز")],
         ["notifications", "inbox", t("Notifications", "اطلاعات")],
         ["settings", "user", t("Settings", "ترتیبات")], ["support", "flag", t("Support", "معاونت")]]
      : [["dashboard-student", "home", t("Overview", "جائزہ")], ["post", "pen", t("Post a requirement", "اپنی ضرورت لکھیں")],
         ["my-requirements", "inbox", t("My requirements", "میری ضرورتیں")], ["my-offers", "doc", t("Offers received", "موصول پیشکشیں")],
         ["bookings", "calendar", t("Bookings", "بکنگز")], ["messages", "chat", t("Messages", "پیغامات")],
         ["favourites", "user", t("Favourite tutors", "پسندیدہ اساتذہ")], ["credits", "doc", t("Credits", "کریڈٹ")],
         ["notifications", "inbox", t("Notifications", "اطلاعات")], ["settings", "user", t("Settings", "ترتیبات")],
         ["support", "flag", t("Support", "معاونت")]];
    return `<aside class="side"><div class="who"><b>${esc(S.profile?.display_name || "")}</b>
      <small>${esc(roleName(r))}</small></div>
      <nav>${rows.map(([p, ic, l]) => `<a href="#/${p}" class="${p === active ? "on" : ""}">${icon(ic, 18)} ${l}</a>`).join("")}</nav></aside>`;
  }
  const dash = (active, content) => `<div class="dash" style="padding:0">${nav(active)}<section>
    ${S.flash ? `<p class="note" role="status"><b>${esc(S.flash)}</b></p>` : ""}${content}</section></div>`;
  function takeFlash() { const f = S.flash; setTimeout(() => { if (S.flash === f) S.flash = ""; }, 0); return f; }

  /* ---------- auth pages ---------- */
  const ROLE_CARDS = [
    ["learner", "user", "Student / Learner", "طالب علم",
     "I want to learn — find a tutor or institute and book lessons.",
     "میں سیکھنا چاہتا ہوں — استاد یا ادارہ تلاش کر کے اسباق بک کروں گا۔"],
    ["tutor", "book", "Tutor / Teacher", "استاد",
     "I teach — make my tutor profile and receive student requests.",
     "میں پڑھاتا ہوں — میرا استاد پروفائل بنے گا اور طلبہ کی درخواستیں آئیں گی۔"],
    ["institute", "building", "Institute", "ادارہ",
     "We are a school/academy — list our institute after verification.",
     "ہم اسکول/اکیڈمی ہیں — تصدیق کے بعد ہمارا ادارہ فہرست میں آئے گا۔"],
    ["guardian", "heart", "Guardian / Parent", "سرپرست / والدین",
     "I manage lessons for my child.",
     "میں اپنے بچے کے اسباق سنبھالتا ہوں۔"]];
  function roleCards(v = {}) {
    const chosen = v.role || "learner";
    return `<div class="field full"><label>${t("Who are you? *", "آپ کون ہیں؟ *")}</label>
      <div class="role-grid role-grid-2" role="radiogroup" aria-label="${t("Who are you?", "آپ کون ہیں؟")}">
      ${ROLE_CARDS.map(([val, ic, en, ur, den, dur]) => `
        <label class="role-card" style="position:relative">
          <input type="radio" name="role" value="${val}" ${val === chosen ? "checked" : ""} required>
          <span class="icon-box">${icon(ic, 22)}</span>
          <h3>${en} · ${ur} <span class="role-check">✓ ${t("Selected", "منتخب")}</span></h3>
          <p>${den}</p><p>${dur}</p>
        </label>`).join("")}
      </div>
      <p class="fn-meta">${t("Tap one — you can change it before creating the account.",
        "ایک منتخب کریں — اکاؤنٹ بنانے سے پہلے بدل سکتے ہیں۔")}</p></div>`;
  }
  function profileFields(v = {}) {
    return `<div class="form-grid">
      ${roleCards(v)}
      ${locationFields(v, { uid: "profile" })}
      ${field(t("Referral code (optional)", "حوالہ کوڈ (اختیاری)"), input("referralCode", `maxlength="40" value="${esc(v.referralCode || "")}"`))}
    </div>`;
  }
  function mountProfileSetup(el) {
    setHtml(el, `<div class="form-card" style="max-width:640px;margin:0 auto">
      <h2>${t("Finish your profile", "اپنا پروفائل مکمل کریں")}</h2>
      <p class="sub">${t("You are logged in, but no Leresta profile exists for this account yet.", "آپ لاگ اِن ہیں، مگر اس اکاؤنٹ کا Leresta پروفائل ابھی موجود نہیں۔")}</p>
      <form id="fn-profile">${profileFields()}
      <div class="form-actions"><button class="btn btn-primary" type="submit">${t("Save profile", "پروفائل محفوظ کریں")}</button></div></form></div>`);
    wireGeo(el);
    onSubmit($f("#fn-profile", el), async (f) => {
      await api.ensureProfile({ ...Object.fromEntries(f), ...geoFromForm(f) });
      S.profile = await api.myProfile(S.user.id);
      location.hash = "#/" + dashRoute(); render(false);
    });
  }
  async function mountRegister(el) {
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    if (S.user) return setHtml(el, emptyState("user", "", t("You are already logged in", "آپ پہلے سے لاگ اِن ہیں"), "",
      `<a class="btn btn-primary" href="#/${dashRoute()}">${t("My dashboard", "میرا ڈیش بورڈ")}</a>`));
    setHtml(el, `<div class="form-card" style="max-width:680px;margin:0 auto">
      <h2>${t("Sign up — create your account", "سائن اپ — اپنا اکاؤنٹ بنائیں")}</h2>
      <p class="sub">${t("First tell us who you are: student, tutor, institute, or guardian/parent. A child's learning is managed by a guardian — never enter a child's private contact details. No identity document or card is asked for here.",
        "پہلے بتائیں آپ کون ہیں: طالب علم، استاد، ادارہ، یا سرپرست/والدین۔ بچے کی تعلیم سرپرست کے زیرِ انتظام ہوتی ہے — بچے کی نجی رابطہ تفصیلات کبھی نہ لکھیں۔ یہاں کوئی شناختی دستاویز یا کارڈ نہیں مانگا جاتا۔")}</p>
      <form id="fn-register">${profileFields()}
        <div class="form-grid" style="margin-top:18px">
        ${field(t("Email *", "ای میل *"), input("email", 'type="email" required autocomplete="email"'))}
        ${field(t("Password * (at least 8 characters)", "پاس ورڈ * (کم از کم 8 حروف)"), input("password", 'type="password" required minlength="8" autocomplete="new-password"'))}
        </div>
        <div class="form-actions"><a class="btn btn-ghost" href="#/login">${t("Log in", "لاگ اِن")}</a>
        <button class="btn btn-primary btn-lg" type="submit">${t("Sign up", "سائن اپ")}</button></div>
        <p class="fn-meta">${t("Already have an account?", "پہلے سے اکاؤنٹ ہے؟")} <a href="#/login"><b>${t("Log in", "لاگ اِن")}</b></a></p></form></div>`);
    wireGeo(el);
    onSubmit($f("#fn-register", el), async (f) => {
      const v = { ...Object.fromEntries(f), ...geoFromForm(f) };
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
      </div>
      <p style="margin:12px 0"><button class="btn btn-ghost btn-sm" type="button" id="fn-forgot-toggle">${t("Forgot password?", "پاس ورڈ بھول گئے؟")}</button></p>
      <div class="form-actions"><a class="btn btn-outline" href="#/register">${t("Sign up", "سائن اپ")}</a>
      <button class="btn btn-primary btn-lg" type="submit">${t("Log in", "لاگ اِن")}</button></div></form>
      <form id="fn-forgot" hidden><div class="form-grid">
        ${field(t("Email for password reset *", "پاس ورڈ ری سیٹ کے لیے ای میل *"), input("email", 'type="email" required autocomplete="email"'), true)}
      </div><div class="form-actions"><span></span>
      <button class="btn btn-primary" type="submit">${t("Send reset link", "ری سیٹ لنک بھیجیں")}</button></div>
      <p class="fn-meta">${t("If this email has an account, a reset link is sent. Email delivery for the public is being connected (SMTP) — if nothing arrives, contact support.",
        "اگر اس ای میل کا اکاؤنٹ ہے تو ری سیٹ لنک بھیجا جائے گا۔ عوام کے لیے ای میل ترسیل منسلک کی جا رہی ہے (SMTP) — کچھ نہ آئے تو معاونت سے رابطہ کریں۔")}</p></form></div>`);
    const forgotToggle = $f("#fn-forgot-toggle", el); if (forgotToggle) forgotToggle.onclick = () => { const f = $f("#fn-forgot", el); if (f) f.hidden = !f.hidden; };
    onSubmit($f("#fn-forgot", el), async (f) => {
      await api.resetPassword(f.get("email"));
      S.flash = t("If this email has an account, a password reset link is on its way.",
        "اگر اس ای میل کا اکاؤنٹ ہے تو پاس ورڈ ری سیٹ لنک بھیجا جا رہا ہے۔");
      render(false);
    });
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
  const modeLabel = (m) => ({ online: t("Online", "آن لائن"), home: t("Home / in person", "گھر / بالمشافہ"),
    assignment: t("Assignment help", "اسائنمنٹ مدد"), both: t("Online + home", "آن لائن + گھر") }[m] || m);
  const tutorCard = (tu) => `<div class="card fn-tutor">
    ${tu.photoPath ? `<img src="${esc(api.publicFileUrl("tuvio-tutor-photos", tu.photoPath))}" alt="" style="width:72px;height:72px;border-radius:50%;object-fit:cover">` : `<span class="icon-box">${icon("user", 24)}</span>`}
    <h3>${esc(tu.displayName || t("Tutor profile", "استاد پروفائل"))}${tu.verifiedBadge ? ` <span class="status-pill" title="${t("Identity and qualification both checked", "شناخت اور قابلیت دونوں جانچی گئیں")}">✓ ${t("Verified", "تصدیق شدہ")}</span>` : ""}${tu.isPremium ? ` <span class="status-pill">Premium</span>` : ""}</h3>
    <p>${esc(tu.headline || "")}</p>
    <div class="chips">${tu.subjects.map((s) => `<span class="chip">${esc(s.name)}${s.level ? " · " + esc(labelOf(LEVELS, s.level)) : ""}</span>`).join("")}</div>
    <p class="fn-meta">${[tu.languages.map((l) => l.name).filter(Boolean).join(", "),
      [tu.city, tu.country].filter(Boolean).join(", "), tu.timezone,
      (tu.teachingModes || []).map(modeLabel).join(", "),
      tu.experienceYears != null ? tu.experienceYears + " " + t("years experience", "سال تجربہ") : "",
      tu.trialOffered ? t("Trial lesson offered (tutor decides terms)", "آزمائشی سبق دستیاب (شرائط استاد طے کرے گا)") : "",
      tu.completedLessons ? tu.completedLessons + " " + t("completed lessons", "مکمل اسباق") : ""].filter(Boolean).map(esc).join(" · ")}</p>
    ${checkLabels(tu).map((c) => `<p class="fn-check">${icon("check", 15)} ${esc(c)}</p>`).join("")}
    ${tu.reviewCount > 0 && tu.averageRating != null ? `<p class="fn-meta">${t("Rating", "ریٹنگ")} ${esc(Number(tu.averageRating).toFixed(1))} · ${esc(tu.reviewCount)} ${t("reviews from completed lessons", "مکمل اسباق سے رائے")}</p>` : ""}
    <p class="fn-price"><b>${money(tu.hourlyRate, tu.currency)}</b> <small>/ ${esc(tu.feePeriod || "hour")}${tu.feePeriod === "hour" || !tu.feePeriod ? " · " + esc(tu.lessonMinutes) + " " + t("minutes", "منٹ") : ""}</small></p>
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
    const extra = { mode: "", city: "", gender: "", minExperience: "", minRating: "", verifiedOnly: false, trialOnly: false, sort: "premium" };
    const bar = document.createElement("div");
    bar.className = "list-card";
    bar.innerHTML = `<div class="form-grid">
      ${field(t("Teaching mode", "پڑھانے کا طریقہ"), sel("x-mode", [["", t("All modes", "تمام طریقے")], ["online", modeLabel("online")], ["home", modeLabel("home")], ["assignment", modeLabel("assignment")]]))}
      ${field(t("City", "شہر"), input("x-city", 'autocomplete="off"'))}
      ${field(t("Tutor gender", "استاد کی جنس"), sel("x-gender", [["", t("Any", "کوئی بھی")], ["female", t("Female", "خاتون")], ["male", t("Male", "مرد")]]))}
      ${field(t("Min. experience (years)", "کم از کم تجربہ (سال)"), input("x-exp", 'type="number" min="0"'))}
      ${field(t("Min. rating", "کم از کم ریٹنگ"), sel("x-rating", [["", t("Any", "کوئی بھی")], ["3", "3+"], ["4", "4+"], ["4.5", "4.5+"]]))}
      ${field(t("Sort by", "ترتیب"), sel("x-sort", [["premium", t("Premium first", "Premium پہلے")], ["rating", t("Highest rating", "سب سے زیادہ ریٹنگ")], ["price-low", t("Fee low to high", "فیس کم سے زیادہ")], ["experience", t("Most experience", "سب سے زیادہ تجربہ")], ["newest", t("Newest tutors", "نئے اساتذہ")]]))}
      <label class="check"><input type="checkbox" name="x-verified"> <span>${t("Verified badge only", "صرف تصدیق شدہ بیج")}</span></label>
      <label class="check"><input type="checkbox" name="x-trial"> <span>${t("Trial lesson offered", "آزمائشی سبق دستیاب")}</span></label>
    </div>`;
    el.parentElement?.insertBefore(bar, el);
    const paint = () => {
      extra.mode = bar.querySelector('[name="x-mode"]')?.value || "";
      extra.city = bar.querySelector('[name="x-city"]')?.value || "";
      extra.gender = bar.querySelector('[name="x-gender"]')?.value || "";
      extra.minExperience = bar.querySelector('[name="x-exp"]')?.value || "";
      extra.minRating = bar.querySelector('[name="x-rating"]')?.value || "";
      extra.verifiedOnly = Boolean(bar.querySelector('[name="x-verified"]')?.checked);
      extra.trialOnly = Boolean(bar.querySelector('[name="x-trial"]')?.checked);
      extra.sort = bar.querySelector('[name="x-sort"]')?.value || "premium";
      let out = TuvioAPI.filterTutors(rows, { ...TF, ...extra });
      out = [...out].sort((a, b) =>
        extra.sort === "rating" ? (Number(b.averageRating || 0) - Number(a.averageRating || 0))
        : extra.sort === "price-low" ? ((a.hourlyRate ?? 1e9) - (b.hourlyRate ?? 1e9))
        : extra.sort === "experience" ? ((b.experienceYears || 0) - (a.experienceYears || 0))
        : extra.sort === "newest" ? String(b.raw?.created_at || "").localeCompare(String(a.raw?.created_at || ""))
        : (Number(b.isPremium) - Number(a.isPremium)) || (Number(b.averageRating || 0) - Number(a.averageRating || 0)));
      setHtml(el, `<div class="results-bar"><p><b>${out.length}</b> ${t("approved tutor profiles", "منظور شدہ استاد پروفائلز")}</p></div>
        ${out.length ? `<div class="grid grid-3">${out.map(tutorCard).join("")}</div>` : noTutors()}
        <p class="note" style="margin-top:20px">${t("A budget only compares rates already priced in that same currency; no exchange rate is invented. Identity and qualification checks are labelled separately, and ratings appear only where completed lessons produced them.",
          "بجٹ صرف اسی کرنسی کی فیس سے موازنہ کرتا ہے؛ کوئی شرحِ مبادلہ فرض نہیں کی جاتی۔ شناخت اور قابلیت کی جانچ الگ ظاہر ہوتی ہیں، اور ریٹنگ صرف وہاں آتی ہے جہاں مکمل اسباق سے بنی ہو۔")}</p>`);
    };
    bar.addEventListener("input", paint); bar.addEventListener("change", paint);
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
    api.recordProfileView(tu.id);
    let isFav = false, isBlocked = false;
    if (S.user) {
      try { isFav = (await api.myFavourites(S.user.id)).some((x) => String(x.tutor_id) === String(tu.id)); } catch { /* optional */ }
      try { isBlocked = (await api.myBlocks(S.user.id)).some((x) => String(x.blocked_id) === String(tu.id)); } catch { /* optional */ }
    }
    const similar = (await api.publicTutors().catch(() => []))
      .filter((x) => String(x.id) !== String(tu.id) && x.subjects.some((s) => tu.subjects.some((y) => y.name === s.name))).slice(0, 3);
    const days = [t("Sunday","اتوار"),t("Monday","پیر"),t("Tuesday","منگل"),t("Wednesday","بدھ"),t("Thursday","جمعرات"),t("Friday","جمعہ"),t("Saturday","ہفتہ")];
    const canBook = S.user && ["learner", "guardian"].includes(S.profile?.role);
    setHtml(el, `<div class="split" style="align-items:start"><div>
      <div class="list-card">
      ${tu.photoPath ? `<img src="${esc(api.publicFileUrl("tuvio-tutor-photos", tu.photoPath))}" alt="" style="width:96px;height:96px;border-radius:50%;object-fit:cover">` : ""}
      <h3>${esc(tu.displayName || t("Tutor profile", "استاد پروفائل"))}${tu.verifiedBadge ? ` <span class="status-pill">✓ ${t("Verified", "تصدیق شدہ")}</span>` : ""}${tu.isPremium ? ` <span class="status-pill">Premium</span>` : ""}</h3>
      <p><b>${esc(tu.headline || "")}</b></p><p>${esc(tu.bio || "")}</p>
      ${tu.introVideoPath ? `<p class="fn-meta">${t("Intro video uploaded — sign in as a learner/guardian to watch it in the app.", "تعارفی ویڈیو اپ لوڈ ہے — دیکھنے کے لیے طالب علم/سرپرست کے طور پر لاگ اِن کریں۔")}</p>` : ""}
      ${S.user && String(S.user.id) !== String(tu.id) ? `<div class="fn-actions">
        <button class="btn btn-ghost btn-sm" type="button" data-fav="${isFav ? "0" : "1"}">${isFav ? t("Remove favourite", "پسندیدہ سے ہٹائیں") : t("Save as favourite", "پسندیدہ میں محفوظ کریں")}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-share>${t("Copy profile link", "پروفائل لنک نقل کریں")}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-report>${t("Report", "رپورٹ")}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-block="${isBlocked ? "0" : "1"}">${isBlocked ? t("Unblock", "بلاک ہٹائیں") : t("Block", "بلاک کریں")}</button>
      </div>` : ""}
      <dl class="kv">
        <div><dt>${t("Subjects", "مضامین")}</dt><dd>${tu.subjects.map((s) => esc(s.name) + (s.level ? " · " + esc(labelOf(LEVELS, s.level)) : "")).join(", ") || "—"}</dd></div>
        <div><dt>${t("Lesson languages", "سبق کی زبانیں")}</dt><dd>${tu.languages.map((l) => esc(l.name)).join(", ") || "—"}</dd></div>
        <div><dt>${t("Rate", "فیس")}</dt><dd>${money(tu.hourlyRate, tu.currency)} / ${esc(tu.feePeriod || "hour")} · ${esc(tu.lessonMinutes)} ${t("minutes", "منٹ")}</dd></div>
        <div><dt>${t("Teaching mode / city", "پڑھانے کا طریقہ / شہر")}</dt><dd>${esc([(tu.teachingModes || []).map(modeLabel).join(", "), [tu.city, tu.country].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || "—")}</dd></div>
        <div><dt>${t("Experience", "تجربہ")}</dt><dd>${tu.experienceYears != null ? esc(tu.experienceYears) + " " + t("years", "سال") : "—"}${tu.experienceText ? "<br>" + esc(tu.experienceText) : ""}</dd></div>
        <div><dt>${t("Education", "تعلیم")}</dt><dd>${esc(tu.educationText || "—")}</dd></div>
        <div><dt>${t("Age groups / lesson types", "عمر کے گروپ / سبق کی اقسام")}</dt><dd>${esc([tu.ageGroups, tu.lessonTypes].filter(Boolean).join(" · ") || "—")}</dd></div>
        <div><dt>${t("Completed lessons / profile views", "مکمل اسباق / پروفائل دیکھے گئے")}</dt><dd>${esc(tu.completedLessons || 0)} / ${esc(tu.profileViews || 0)}</dd></div>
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
      ${canBook ? `<div class="list-card" style="margin-top:20px"><h3>${t("Message this tutor", "اس استاد کو پیغام بھیجیں")}</h3>
        <p>${t("Contact stays inside Leresta; the tutor's phone number is never shown. Replies are free.", "رابطہ Leresta کے اندر رہتا ہے؛ استاد کا فون نمبر کبھی نہیں دکھایا جاتا۔ جواب مفت ہیں۔")}</p>
        <button class="btn btn-ghost btn-sm" type="button" data-contact>${t("Start conversation", "گفتگو شروع کریں")}</button></div>` : ""}
      <div style="margin-top:20px">${L.payment()}</div>
    </div></div>
    ${similar.length ? `<h2 style="margin-top:28px">${t("Similar tutors", "ملتے جلتے اساتذہ")}</h2><div class="grid grid-3">${similar.map(tutorCard).join("")}</div>` : ""}`);
    const favBtn = $f("[data-fav]", el);
    if (favBtn) favBtn.onclick = async () => { favBtn.disabled = true;
      try { await api.toggleFavourite(S.user.id, tu.id, favBtn.dataset.fav === "1"); render(false); }
      catch (e) { favBtn.insertAdjacentHTML("afterend", L.error(e)); favBtn.disabled = false; } };
    const shareBtn = $f("[data-share]", el);
    if (shareBtn) shareBtn.onclick = async () => {
      try { await navigator.clipboard.writeText(location.href); shareBtn.textContent = t("Link copied", "لنک نقل ہو گیا"); } catch { shareBtn.textContent = location.href; } };
    const reportBtn = $f("[data-report]", el);
    if (reportBtn) reportBtn.onclick = async () => {
      const reason = prompt(t("Why are you reporting this tutor?", "آپ اس استاد کی رپورٹ کیوں کر رہے ہیں؟"));
      if (!reason) return;
      try { await api.reportUser(S.user.id, tu.id, reason); reportBtn.textContent = t("Report sent to admin", "رپورٹ ایڈمن کو بھیج دی گئی"); }
      catch (e) { reportBtn.insertAdjacentHTML("afterend", L.error(e)); } };
    const blockBtn = $f("[data-block]", el);
    if (blockBtn) blockBtn.onclick = async () => { blockBtn.disabled = true;
      try { await api.blockUser(S.user.id, tu.id, blockBtn.dataset.block === "1"); render(false); }
      catch (e) { blockBtn.insertAdjacentHTML("afterend", L.error(e)); blockBtn.disabled = false; } };
    const contactBtn = $f("[data-contact]", el);
    if (contactBtn) contactBtn.onclick = async () => { contactBtn.disabled = true;
      try { const c = await api.directConversation(S.user.id, tu.id);
        location.hash = "#/messages?conversation=" + encodeURIComponent(c.id); }
      catch (e) { contactBtn.insertAdjacentHTML("afterend", L.error(e)); contactBtn.disabled = false; } };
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
    const allTeachers = await api.instituteTeachers(rows.map((i) => i.id)).catch(() => []);
    const teachersOf = (id) => allTeachers.filter((x) => x.institute_id === id);
    const canBook = S.user && ["learner", "guardian"].includes(S.profile?.role);
    const paint = () => {
      const out = TuvioAPI.filterInstitutes(rows, { q: $f("#i-q")?.value || "", country: $f("#i-country")?.value || "" });
      setHtml(el, `<div class="results-bar"><p><b>${out.length}</b> ${t("approved institutes", "منظور شدہ ادارے")}</p></div>
        ${out.length ? `<div class="grid grid-3">${out.map((i) => `<div class="card">
          <span class="icon-box">${icon("building", 24)}</span>
          <h3>${esc(i.name)}${i.verified ? ` <span class="status-pill" title="${t("Documents checked by admin", "ایڈمن نے دستاویزات جانچیں")}">✓ ${t("Verified", "تصدیق شدہ")}</span>` : ""}</h3>
          <p>${esc(i.description || "")}</p>
          <p class="fn-meta">${esc([i.city, i.country, i.timezone].filter(Boolean).join(" · "))}</p>
          ${(i.subjects || []).length ? `<p class="fn-meta">${t("Subjects", "مضامین")}: ${esc(i.subjects.join(", "))}</p>` : ""}
          ${(i.languages || []).length ? `<p class="fn-meta">${t("Languages", "زبانیں")}: ${esc(i.languages.join(", "))}</p>` : ""}
          ${(i.teaching_modes || []).length ? `<p class="fn-meta">${esc(i.teaching_modes.map(modeLabel).join(" · "))}</p>` : ""}
          ${teachersOf(i.id).length ? `<h4>${t("Our teachers", "ہمارے اساتذہ")}</h4>
            ${teachersOf(i.id).map((tc) => `<div class="list-card" style="margin:10px 0">
              ${tc.photo_path ? `<img src="${esc(api.publicFileUrl("tuvio-tutor-photos", tc.photo_path))}" alt="" style="width:56px;height:56px;border-radius:50%;object-fit:cover">` : `<span class="icon-box">${icon("user", 22)}</span>`}
              <h4>${esc(tc.name)}</h4>
              ${(tc.subjects || []).length ? `<p class="fn-meta">${t("Subjects", "مضامین")}: ${esc(tc.subjects.join(", "))}</p>` : ""}
              ${(tc.languages || []).length ? `<p class="fn-meta">${t("Languages", "زبانیں")}: ${esc(tc.languages.join(", "))}</p>` : ""}
              ${tc.experience_years != null ? `<p class="fn-meta">${t("Experience", "تجربہ")}: ${esc(tc.experience_years)} ${t("years", "سال")}</p>` : ""}
              ${tc.experience_text ? `<p>${esc(tc.experience_text)}</p>` : ""}
              ${tc.fee != null ? `<p class="fn-meta">${t("Fee", "فیس")}: ${esc(tc.currency || "")} ${esc(tc.fee)} / ${t("lesson", "سبق")}</p>` : ""}
              ${canBook ? `<details><summary class="btn btn-primary btn-sm">${t("Book with this teacher", "اس استاد کے ساتھ بک کریں")}</summary>
                <form data-book-teacher="${esc(tc.id)}" data-inst="${esc(i.id)}"><div class="form-grid">
                  ${field(t("Subject *", "مضمون *"), input("subjectText", `required maxlength="200" value="${esc((tc.subjects || [])[0] || "")}"`))}
                  ${field(t("Date & time *", "تاریخ اور وقت *"), input("starts", 'type="datetime-local" required'))}
                  ${field(t("Lesson minutes", "سبق کے منٹ"), input("lessonMinutes", 'type="number" min="15" max="240" step="15" value="60"'))}
                </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Send booking request", "بکنگ درخواست بھیجیں")}</button></div>
                <p class="fn-meta">${t("Request only — the institute confirms. No payment is taken here (setup_required).",
                  "صرف درخواست ہے — ادارہ تصدیق کرے گا۔ یہاں کوئی ادائیگی نہیں لی جاتی (setup_required)۔")}</p></form></details>`
              : `<a class="btn btn-ghost btn-sm" href="#/register">${t("Register to book", "بکنگ کے لیے رجسٹر کریں")}</a>`}
            </div>`).join("")}` : `<p class="fn-meta">${t("This institute has not listed its teachers yet.", "اس ادارے نے ابھی اپنے اساتذہ درج نہیں کیے۔")}</p>`}
          <div class="fn-actions">
          ${canBook && i.owner_id
            ? `<button class="btn btn-primary btn-sm" type="button" data-msg-inst="${esc(i.owner_id)}">${t("Message institute", "ادارے کو پیغام بھیجیں")}</button>`
            : `<a class="btn btn-primary btn-sm" href="#/register">${t("Register to message", "پیغام کے لیے رجسٹر کریں")}</a>`}
          ${/^https?:\/\//.test(i.website || "") ? `<a class="btn btn-ghost btn-sm" href="${esc(i.website)}" target="_blank" rel="noopener noreferrer">${t("Institute website", "ادارے کی ویب سائٹ")}</a>` : ""}
          </div></div>`).join("")}</div>`
        : emptyState("building", "", t("No approved institutes match", "کوئی منظور شدہ ادارہ میل نہیں کھاتا"),
            t("Institutes appear only after admin approval, so this list can honestly be empty.",
              "ادارے صرف ایڈمن کی منظوری کے بعد آتے ہیں، اس لیے یہ فہرست سچائی سے خالی ہو سکتی ہے۔"), "")}
        <div class="list-card" style="margin-top:20px"><h3>${t("Are you an institute?", "کیا آپ ادارہ ہیں؟")}</h3>
        <p>${t("Create an institute account, fill your listing (subjects, languages, country/city, online or home), upload verification documents privately, and submit. After admin approval your institute shows here — with a blue Verified badge if documents were checked — and students can message you inside Leresta.",
          "ادارے کا اکاؤنٹ بنائیں، لسٹنگ بھریں (مضامین، زبانیں، ملک/شہر، آن لائن یا گھر)، تصدیقی دستاویزات نجی طور پر اپ لوڈ کریں اور جمع کرائیں۔ ایڈمن کی منظوری کے بعد آپ کا ادارہ یہاں نظر آئے گا — دستاویزات جانچی گئی ہوں تو نیلے Verified بیج کے ساتھ — اور طلبہ Leresta کے اندر آپ کو پیغام بھیج سکیں گے۔")}</p>
        <a class="btn btn-primary" href="#/register">${t("Create institute account", "ادارے کا اکاؤنٹ بنائیں")}</a></div>`);
      $$f("[data-book-teacher]", el).forEach((form) => onSubmit(form, async (f) => {
        const inst = rows.find((x) => x.id === form.dataset.inst);
        const tc = allTeachers.find((x) => x.id === form.dataset.bookTeacher);
        await api.instituteBooking(S.user.id, inst, tc, {
          subjectText: `${f.get("subjectText")} — ${t("teacher", "استاد")}: ${tc.name} (${inst.name})`,
          startsAt: new Date(f.get("starts")).toISOString(),
          lessonMinutes: f.get("lessonMinutes"), timezone: tz() });
        S.flash = t("Booking request sent to the institute for this teacher. The institute still has to accept it; no payment was taken.",
          "اس استاد کے لیے بکنگ درخواست ادارے کو بھیج دی گئی۔ ادارے نے ابھی قبول کرنا ہے؛ کوئی ادائیگی نہیں لی گئی۔");
        location.hash = "#/bookings";
      }));
      $$f("[data-msg-inst]", el).forEach((b) => b.onclick = async () => {
        b.disabled = true;
        try { const c = await api.directConversation(S.user.id, b.dataset.msgInst);
          location.hash = "#/messages?conversation=" + encodeURIComponent(c.id); }
        catch (e) { b.insertAdjacentHTML("afterend", L.error(e)); b.disabled = false; } });
    };
    ["#i-q", "#i-country"].forEach((x) => $f(x)?.addEventListener("input", paint));
    paint();
  }
  /* ---------- requirements & offers ---------- */
  const reqCard = (r, actions = "") => `<div class="list-card">
    <h3>${esc(r.subject_text || t("Requirement", "ضرورت"))} ${pill(r.status)}</h3>
    <p>${esc(r.goals || "")}</p>
    <dl class="kv">
      <div><dt>${t("Level / language", "درجہ / زبان")}</dt><dd>${esc([r.level ? labelOf(LEVELS, r.level) : "", r.language_code].filter(Boolean).join(" · ") || "—")}</dd></div>
      <div><dt>${t("Budget", "بجٹ")}</dt><dd>${r.budget_min == null && r.budget_max == null ? "—" : `${esc(r.currency || "")} ${esc(r.budget_min ?? "")}–${esc(r.budget_max ?? "")} / ${esc(r.budget_period || "hour")}`}</dd></div>
      <div><dt>${t("Mode / place", "طریقہ / جگہ")}</dt><dd>${esc([modeLabel(r.mode || "online"), [r.city, r.country_code].filter(Boolean).join(", "),
        r.preferred_gender && r.preferred_gender !== "any" ? t("preferred tutor", "پسندیدہ استاد") + ": " + r.preferred_gender : "",
        r.engagement ? String(r.engagement).replace(/_/g, " ") : "",
        r.travel_required ? t("travel required", "سفر ضروری") : ""].filter(Boolean).join(" · "))}</dd></div>
      <div><dt>${t("Posted", "شائع ہوا")}</dt><dd>${esc(when(r.created_at))}</dd></div>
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
        ${field(t("Teaching mode", "پڑھانے کا طریقہ"), sel("mode", [["online", modeLabel("online")], ["home", modeLabel("home")], ["assignment", modeLabel("assignment")], ["both", modeLabel("both")]]))}
        ${field(t("City (for home tuition)", "شہر (گھر کی ٹیوشن کے لیے)"), input("city", `maxlength="120" value="${esc(S.profile.city || "")}"`))}
        ${field(t("Preferred tutor gender", "پسندیدہ استاد کی جنس"), sel("preferredGender", [["any", t("Any", "کوئی بھی")], ["female", t("Female", "خاتون")], ["male", t("Male", "مرد")]]))}
        ${field(t("Engagement", "وقت کی قسم"), sel("engagement", [["flexible", t("Flexible", "لچکدار")], ["part_time", t("Part time", "جز وقتی")], ["full_time", t("Full time", "کل وقتی")]]))}
        ${field(t("Budget period", "بجٹ کی مدت"), sel("budgetPeriod", [["hour", t("Per hour", "فی گھنٹہ")], ["week", t("Per week", "فی ہفتہ")], ["month", t("Per month", "فی مہینہ")]]))}
        <label class="check"><input type="checkbox" name="travelRequired"> <span>${t("Tutor must travel to us", "استاد کو ہمارے پاس آنا ہوگا")}</span></label>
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
        countryCode: S.profile.country_code || "", travelRequired: f.get("travelRequired") === "on",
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
    const [allRows, saved, credits] = await Promise.all([
      api.openRequirements(), api.mySavedJobs(S.user.id).catch(() => []),
      api.myCredits(S.user.id).catch(() => ({ balance: 0 }))]);
    const rows = allRows.filter((r) => r.owner_id !== S.user.id);
    const savedIds = new Set(saved.map((x) => String(x.requirement_id)));
    const paint = () => {
      const q = ($f("#job-q", el)?.value || "").toLowerCase();
      const mode = $f("#job-mode", el)?.value || "";
      const sort = $f("#job-sort", el)?.value || "newest";
      let out = rows.filter((r) => (!q || String(r.subject_text + " " + (r.goals || "") + " " + (r.city || "")).toLowerCase().includes(q))
        && (!mode || (r.mode || "online") === mode || r.mode === "both"));
      out = [...out].sort((a, b) => sort === "budget" ? (Number(b.budget_max || 0) - Number(a.budget_max || 0))
        : String(b.created_at || "").localeCompare(String(a.created_at || "")));
      const list = $f("#job-list", el);
      if (list) list.innerHTML = out.length ? out.map((r) => reqCard(r,
        `<div class="fn-actions"><a class="btn btn-primary btn-sm" href="#/make-offer?id=${encodeURIComponent(r.id)}">${t("Send an offer (10 credits)", "پیشکش بھیجیں (10 کریڈٹ)")}</a>
         <button class="btn btn-ghost btn-sm" type="button" data-save-job="${esc(r.id)}" data-on="${savedIds.has(String(r.id)) ? "0" : "1"}">${savedIds.has(String(r.id)) ? t("Saved ✓ — tap to remove", "محفوظ ✓ — ہٹانے کے لیے دبائیں") : t("Save job", "کام محفوظ کریں")}</button></div>`)).join("")
        : emptyState("inbox", "", t("No open requirements match", "کوئی کھلی ضرورت میل نہیں کھاتی"),
            t("Nothing is invented to fill this page, and no students or income are promised.",
              "یہ صفحہ بھرنے کے لیے کچھ فرض نہیں کیا جاتا، اور طالب علم یا آمدنی کا کوئی وعدہ نہیں۔"), "");
      $$f("[data-save-job]", el).forEach((b) => b.onclick = async () => { b.disabled = true;
        try { await api.toggleSavedJob(S.user.id, b.dataset.saveJob, b.dataset.on === "1"); render(false); }
        catch (e) { b.insertAdjacentHTML("afterend", L.error(e)); b.disabled = false; } });
    };
    setHtml(el, dash("open-requirements", `
      <p class="note">${t("Your credit balance", "آپ کا کریڈٹ بیلنس")}: <b>${esc(credits.balance)}</b> · ${t("Sending an offer costs 10 credits. You got 100 free credits, and 10 more free every day from the Credits page. Buying credits is setup_required while payments are off.",
        "پیشکش بھیجنے پر 10 کریڈٹ لگتے ہیں۔ آپ کو 100 مفت کریڈٹ ملے، اور کریڈٹ صفحے سے روزانہ 10 مزید مفت ملتے ہیں۔ ادائیگی بند ہونے تک کریڈٹ خریدنا setup_required ہے۔")}</p>
      <div class="list-card"><div class="form-grid">
        ${field(t("Search jobs", "کام تلاش کریں"), input("jobQ", 'id="job-q" autocomplete="off"'))}
        ${field(t("Mode", "طریقہ"), `<select id="job-mode"><option value="">${t("All modes", "تمام طریقے")}</option><option value="online">${modeLabel("online")}</option><option value="home">${modeLabel("home")}</option><option value="assignment">${modeLabel("assignment")}</option></select>`)}
        ${field(t("Sort", "ترتیب"), `<select id="job-sort"><option value="newest">${t("Newest first", "نئے پہلے")}</option><option value="budget">${t("Highest budget", "سب سے زیادہ بجٹ")}</option></select>`)}
      </div></div><div id="job-list"></div>`));
    ["#job-q", "#job-mode", "#job-sort"].forEach((sel2) => {
      $f(sel2, el)?.addEventListener("input", paint); $f(sel2, el)?.addEventListener("change", paint); });
    paint();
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
    const [bundle, subjects, languages, countries, myContact] = await Promise.all([
      api.myTutorProfile(S.user.id), api.subjects().catch(() => []), api.languages().catch(() => []),
      api.countries().catch(() => []), api.myContact(S.user.id).catch(() => "")]);
    const p = bundle.profile || {};
    const mySubjects = new Set(bundle.subjects.map((s) => String(s.subject_id)));
    const myLanguages = new Set(bundle.languages.map((l) => String(l.language_code)));
    const myCountries = new Set((bundle.countries || []).map((c) => String(c.country_code)));
    const days = [[0, t("Sunday","اتوار")], [1, t("Monday","پیر")], [2, t("Tuesday","منگل")], [3, t("Wednesday","بدھ")],
      [4, t("Thursday","جمعرات")], [5, t("Friday","جمعہ")], [6, t("Saturday","ہفتہ")]];
    const checks = multiChecks;
    setHtml(el, dash("tutor-profile", `
      <div class="list-card"><h3>${t("Profile status", "پروفائل کی حالت")} ${pill(p.approval_status || "not created")}</h3>
      <p>${t("Only an approved profile appears in search. Upload your photo, intro video and documents below — documents stay private (only you and admin). Never send identity documents by chat or email. Identity and qualification check results are recorded by an admin separately; both checked gives the blue Verified badge.",
        "تلاش میں صرف منظور شدہ پروفائل آئے گا۔ اپنی تصویر، تعارفی ویڈیو اور دستاویزات نیچے اپ لوڈ کریں — دستاویزات نجی رہتی ہیں (صرف آپ اور ایڈمن)۔ شناختی دستاویزات چیٹ یا ای میل سے کبھی نہ بھیجیں۔ شناخت و قابلیت کی جانچ ایڈمن الگ درج کرتا ہے؛ دونوں مکمل ہونے پر نیلا Verified بیج ملتا ہے۔")}</p>
      <p class="fn-meta">${t("Identity check", "شناخت کی جانچ")}: ${esc(String(p.identity_check || "not_checked").replace(/_/g, " "))} · ${t("Qualification check", "قابلیت کی جانچ")}: ${esc(String(p.qualification_check || "not_checked").replace(/_/g, " "))} · ${t("Profile views", "پروفائل دیکھے گئے")}: ${esc(p.profile_views || 0)}</p>
      ${p.review_reason ? `<p class="note amber"><b>${t("Reviewer note:", "جائزہ لینے والے کا نوٹ:")}</b> ${esc(p.review_reason)}</p>` : ""}</div>
      <div class="form-card"><h2>${t("Tutor profile", "استاد پروفائل")}</h2>
      <form id="fn-tutor"><div class="form-grid">
        ${locationFields({ countryCode: S.profile.country_code, timezone: p.timezone || S.profile.timezone,
            city: S.profile.city, displayName: S.profile.display_name, contactNumber: myContact }, { uid: "tutor" })}
        ${field(t("Headline *", "سرخی *"), input("headline", `required maxlength="140" value="${esc(p.headline || "")}"`), true)}
        ${field(t("About your teaching *", "اپنی تدریس کے بارے میں *"), `<textarea name="bio" required maxlength="3000">${esc(p.bio || "")}</textarea>`, true)}
        ${field(t("Rate per lesson", "فی سبق فیس"), input("hourlyRate", `type="number" min="0" step="any" value="${esc(p.hourly_rate ?? "")}"`))}
        ${field(t("Currency", "کرنسی"), currencySel("currency", p.currency))}
        ${field(t("Lesson minutes", "سبق کے منٹ"), input("lessonMinutes", `type="number" min="15" max="240" step="15" value="${esc(p.lesson_minutes || 60)}"`))}
        ${field(t("Fee period", "فیس کی مدت"), sel("feePeriod", [["hour", t("Per hour", "فی گھنٹہ")], ["week", t("Per week", "فی ہفتہ")], ["month", t("Per month", "فی مہینہ")]], p.fee_period || "hour"))}
        ${field(t("Experience (years)", "تجربہ (سال)"), input("experienceYears", `type="number" min="0" max="70" value="${esc(p.experience_years ?? "")}"`))}
        ${field(t("Gender (optional, for search filter)", "جنس (اختیاری، تلاش فلٹر کے لیے)"), sel("gender", [["", t("Not shown", "نہ دکھائیں")], ["female", t("Female", "خاتون")], ["male", t("Male", "مرد")], ["prefer_not_say", t("Prefer not to say", "نہ بتانا پسند ہے")]], p.gender || ""))}
        ${field(t("Education", "تعلیم"), `<textarea name="educationText" maxlength="2000">${esc(p.education_text || "")}</textarea>`, true)}
        ${field(t("Teaching experience details", "تدریسی تجربے کی تفصیل"), `<textarea name="experienceText" maxlength="2000">${esc(p.experience_text || "")}</textarea>`, true)}
        ${field(t("Age groups you teach", "جن عمر کے گروپ کو پڑھاتے ہیں"), input("ageGroups", `maxlength="200" value="${esc(p.age_groups || "")}" placeholder="${t("e.g. children 5-12, adults", "مثلاً بچے 5-12، بالغ")}"`))}
        ${field(t("Lesson types", "سبق کی اقسام"), input("lessonTypes", `maxlength="200" value="${esc(p.lesson_types || "")}" placeholder="${t("e.g. 1-to-1, group, exam prep", "مثلاً ون ٹو ون، گروپ، امتحان کی تیاری")}"`))}
        <div class="field"><label>${t("Teaching modes", "پڑھانے کے طریقے")}</label>
          ${["online", "home", "assignment"].map((m) => `<label class="check"><input type="checkbox" name="teachingModes" value="${m}" ${(p.teaching_modes || ["online"]).includes(m) ? "checked" : ""}> <span>${modeLabel(m)}</span></label>`).join("")}</div>
        <label class="check"><input type="checkbox" name="trialOffered" ${p.trial_offered ? "checked" : ""}> <span>${t("I offer a trial lesson (terms are mine to agree — no free-trial promise by Leresta)", "میں آزمائشی سبق دیتا ہوں (شرائط میری ہوں گی — Leresta مفت آزمائش کا وعدہ نہیں کرتا)")}</span></label>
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
      <div class="list-card" style="margin-top:20px"><h3>${t("Photo, intro video & documents", "تصویر، تعارفی ویڈیو اور دستاویزات")}</h3>
      <p class="fn-meta">${t("Photo is public on your profile. Intro video is for signed-in learners. ID/CV documents are private — only you and admin can open them.",
        "تصویر پروفائل پر عوامی ہے۔ تعارفی ویڈیو لاگ اِن طلبہ کے لیے ہے۔ شناختی کارڈ/CV نجی ہیں — صرف آپ اور ایڈمن کھول سکتے ہیں۔")}</p>
      <div id="fn-docs"><p>${L.loading()}</p></div>
      <form id="fn-media"><div class="form-grid">
        ${field(t("Profile photo (JPG/PNG/WebP)", "پروفائل تصویر"), input("photo", 'type="file" accept="image/jpeg,image/png,image/webp"'))}
        ${field(t("Intro video (MP4/WebM/MOV)", "تعارفی ویڈیو"), input("video", 'type="file" accept="video/mp4,video/webm,video/quicktime"'))}
        ${field(t("ID card — front", "شناختی کارڈ — سامنے"), input("idFront", 'type="file" accept="image/*,application/pdf"'))}
        ${field(t("ID card — back", "شناختی کارڈ — پیچھے"), input("idBack", 'type="file" accept="image/*,application/pdf"'))}
        ${field(t("CV / certificate", "CV / سند"), input("cv", 'type="file" accept="image/*,application/pdf"'))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Upload selected files", "منتخب فائلیں اپ لوڈ کریں")}</button></div>
      <p class="fn-meta">${t("Face/liveness verification is setup_required — admin compares your photo and ID manually for now.",
        "چہرہ تصدیق setup_required ہے — فی الحال ایڈمن آپ کی تصویر اور شناختی کارڈ دستی طور پر ملاتا ہے۔")}</p></form></div>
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
    wireMulti(el); wireGeo(el);
    onSubmit($f("#fn-tutor", el), async (f, which) => {
      const geo = geoFromForm(f);
      S.profile = await api.ensureProfile({ role: "tutor", displayName: f.get("displayName"), ...geo });
      await api.saveTutorProfile(S.user.id, S.profile.display_name, {
        slug: p.slug || "", currentStatus: p.approval_status || "", headline: f.get("headline"), bio: f.get("bio"), hourlyRate: f.get("hourlyRate"),
        currency: f.get("currency"), lessonMinutes: f.get("lessonMinutes"), timezone: geo.timezone,
        level: f.get("level"), subjectIds: f.getAll("subjectIds"), languageCodes: f.getAll("languageCodes"),
        countryCodes: f.getAll("countryCodes"), feePeriod: f.get("feePeriod"),
        experienceYears: f.get("experienceYears"), gender: f.get("gender"),
        educationText: f.get("educationText"), experienceText: f.get("experienceText"),
        ageGroups: f.get("ageGroups"), lessonTypes: f.get("lessonTypes"),
        teachingModes: f.getAll("teachingModes"), trialOffered: f.get("trialOffered") === "on",
        photoPath: p.photo_path || "", introVideoPath: p.intro_video_path || ""
      }, which === "submit");
      S.flash = p.approval_status === "approved" ? t("Profile saved. It stays approved.", "پروفائل محفوظ ہو گیا۔ یہ منظور رہتا ہے۔") : which === "submit"
        ? t("Profile submitted for review. It is not in search until an admin approves it.", "پروفائل جائزے کے لیے جمع ہو گیا۔ ایڈمن کی منظوری تک تلاش میں نہیں آئے گا۔")
        : t("Draft saved.", "مسودہ محفوظ ہو گیا۔");
      render(false);
    });
    api.myDocuments(S.user.id).then((docs) => {
      const box = $f("#fn-docs", el); if (!box) return;
      box.innerHTML = docs.length ? docs.map((d) => `<p>${esc(d.kind.replace(/_/g, " "))} ${pill(d.status)}${d.review_reason ? " — " + esc(d.review_reason) : ""}</p>`).join("")
        : `<p>${t("No documents uploaded yet.", "ابھی کوئی دستاویز اپ لوڈ نہیں ہوئی۔")}</p>`;
    }).catch(() => {});
    onSubmit($f("#fn-media", el), async (f) => {
      const photo = f.get("photo"), video = f.get("video");
      let photoPath = p.photo_path || "", videoPath = p.intro_video_path || "";
      if (photo?.size) photoPath = await api.uploadFile("tuvio-tutor-photos", S.user.id, photo);
      if (video?.size) videoPath = await api.uploadFile("tuvio-intro-videos", S.user.id, video);
      if (photo?.size || video?.size) {
        if (!p.user_id) throw new Error(t("Save your tutor profile first, then upload photo/video.", "پہلے استاد پروفائل محفوظ کریں، پھر تصویر/ویڈیو اپ لوڈ کریں۔"));
        await api.saveTutorProfile(S.user.id, S.profile.display_name, {
          slug: p.slug || "", currentStatus: p.approval_status || "", headline: p.headline || "", bio: p.bio || "",
          hourlyRate: p.hourly_rate ?? "", currency: p.currency || "USD", lessonMinutes: p.lesson_minutes || 60,
          timezone: p.timezone || S.profile.timezone, level: bundle.subjects[0]?.level || "",
          subjectIds: [...mySubjects], languageCodes: [...myLanguages], countryCodes: [...myCountries],
          feePeriod: p.fee_period || "hour", experienceYears: p.experience_years ?? "", gender: p.gender || "",
          educationText: p.education_text || "", experienceText: p.experience_text || "",
          ageGroups: p.age_groups || "", lessonTypes: p.lesson_types || "",
          teachingModes: p.teaching_modes || ["online"], trialOffered: p.trial_offered,
          photoPath, introVideoPath: videoPath }, false);
      }
      for (const [fieldName, kind] of [["idFront", "id_front"], ["idBack", "id_back"], ["cv", "cv"]]) {
        const file = f.get(fieldName);
        if (file?.size) {
          const path = await api.uploadFile("tuvio-verification", S.user.id, file);
          await api.saveDocument(S.user.id, kind, path);
        }
      }
      S.flash = t("Files uploaded. Documents are private and waiting for admin review.", "فائلیں اپ لوڈ ہو گئیں۔ دستاویزات نجی ہیں اور ایڈمن جائزے کی منتظر ہیں۔");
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
          ? `<a class="btn btn-primary btn-sm" href="${esc(b.meeting_link)}" target="_blank" rel="noopener noreferrer">${t("Join lesson", "سبق میں شامل ہوں")}</a>`
          : t("Not added yet — the tutor adds the private link; students only Join.", "ابھی شامل نہیں — نجی لنک استاد شامل کرے گا؛ طالب علم صرف Join کرے گا۔")}</dd></div>
        ${b.attendance ? `<div><dt>${t("Attendance", "حاضری")}</dt><dd>${pill(b.attendance)} ${esc(b.attendance_note || "")}</dd></div>` : ""}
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
      ${isTutor ? `<form data-attendance="${esc(b.id)}"><div class="form-grid">
          ${field(t("Attendance", "حاضری"), sel("attendance", [["present", t("Present", "حاضر")], ["late", t("Late", "دیر سے")], ["absent", t("Absent", "غیر حاضر")]], b.attendance || "present"))}
          ${field(t("Note (optional)", "نوٹ (اختیاری)"), input("note", `maxlength="300" value="${esc(b.attendance_note || "")}"`))}
        </div><div class="form-actions"><button class="btn btn-ghost btn-sm" type="submit">${t("Save attendance", "حاضری محفوظ کریں")}</button></div></form>
        <form data-link="${esc(b.id)}"><div class="form-grid">
          ${field(t("Private lesson link (https)", "نجی سبق لنک (https)"), input("link", `type="url" pattern="https://.*" value="${esc(b.meeting_link || "")}"`))}
        </div><div class="form-actions"><button class="btn btn-ghost btn-sm" type="submit">${t("Save lesson link", "سبق لنک محفوظ کریں")}</button></div></form>` : ""}` : ""}
    </div>`;
  };
  async function mountBookings(el) {
    if (!gate(el, ["learner", "guardian", "tutor", "institute"])) return;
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
    $$f("[data-attendance]", el).forEach((form) => onSubmit(form, async (f) => {
      await api.setAttendance(form.dataset.attendance, f.get("attendance"), f.get("note")); render(false);
    }));
  }
  async function mountMessages(el) {
    if (!gate(el, ["learner", "guardian", "tutor", "institute"])) return;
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
      <p class="note">${t("Messages stay inside Leresta. Never share a phone number, address, password or a child's private details, and never pay outside the platform.",
        "پیغامات Leresta کے اندر رہتے ہیں۔ فون نمبر، پتا، پاس ورڈ یا بچے کی نجی تفصیلات کبھی نہ بانٹیں، اور پلیٹ فارم سے باہر ادائیگی کبھی نہ کریں۔")}</p>
      <div class="chat-layout ${active ? "has-active" : ""}">
      <div class="chat-list">
      ${conversations.length ? conversations.map((c, i) =>
          `<a class="chat-item ${active?.id === c.id ? "on" : ""}" href="#/messages?conversation=${encodeURIComponent(c.id)}">${icon("chat", 20)}<span>${t("Conversation", "گفتگو")} ${i + 1}<small>${esc(when(c.created_at))}</small></span></a>`).join("")
        : emptyState("chat", "", t("No conversations yet", "ابھی کوئی گفتگو نہیں"),
            t("Message a tutor or institute, or open Messages from a booking.", "استاد یا ادارے کو پیغام بھیجیں، یا کسی بکنگ سے پیغامات کھولیں۔"),
            `<a class="btn btn-primary" href="#/tutors">${t("Find tutors", "استاد تلاش کریں")}</a>`)}
      </div>
      <div class="chat-pane">
      ${active ? `<a class="btn btn-ghost btn-sm chat-back" href="#/messages">← ${t("All conversations", "ساری گفتگوئیں")}</a><div class="list-card">
          ${msgs.length ? msgs.map((m) => `<div class="fn-msg ${m.sender_id === S.user.id ? "mine" : ""}">
              <p>${esc(m.body)}</p><small>${m.sender_id === S.user.id ? t("You", "آپ") : t("Other person", "دوسرا شخص")} · ${esc(when(m.created_at))}</small></div>`).join("")
            : `<p>${t("No messages in this conversation yet.", "اس گفتگو میں ابھی کوئی پیغام نہیں۔")}</p>`}
          <form id="fn-send"><div class="form-grid">
            ${field(t("Message *", "پیغام *"), `<textarea name="body" required maxlength="2000"></textarea>`, true)}
          </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Send", "بھیجیں")}</button></div></form>
        </div>` : `<div class="empty"><p>${t("Choose a conversation.", "گفتگو منتخب کریں۔")}</p></div>`}
      </div></div>`));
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
    const [reqs, bookings, offers, myContact] = await Promise.all([
      api.myRequirements(S.user.id), api.myBookings(S.user.id),
      api.offersForMyRequirements(S.user.id).then((x) => x.offers).catch(() => []),
      api.myContact(S.user.id).catch(() => "")]);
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
      <div class="form-card"><h3>${t("My profile", "میرا پروفائل")}</h3>
      <form id="fn-myprofile"><div class="form-grid">
        ${locationFields({ countryCode: S.profile.country_code, timezone: S.profile.timezone,
            city: S.profile.city, displayName: S.profile.display_name, contactNumber: myContact }, { uid: "student" })}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save profile", "پروفائل محفوظ کریں")}</button></div></form></div>
      ${await announcementsCard()}${referralCard()}${L.payment()}`));
    wireGeo(el);
    onSubmit($f("#fn-myprofile", el), async (f) => {
      S.profile = await api.ensureProfile({ role: S.profile.role,
        displayName: f.get("displayName"), ...geoFromForm(f) });
      S.flash = t("Profile saved.", "پروفائل محفوظ ہو گیا۔");
      render(false);
    });
  }
  async function mountTutorDash(el) {
    if (!gate(el, ["tutor"])) return;
    const [bundle, bookings, offers, openReqs, credits, announce] = await Promise.all([
      api.myTutorProfile(S.user.id), api.myBookings(S.user.id), api.myOffersAsTutor(S.user.id),
      api.openRequirements().catch(() => []), api.myCredits(S.user.id).catch(() => ({ balance: 0 })),
      announcementsCard()]);
    const upcoming = bookings.filter((b) => ["accepted", "scheduled"].includes(String(b.status).toLowerCase())
      && new Date(b.starts_at) > new Date()).sort((a, b) => String(a.starts_at).localeCompare(String(b.starts_at)));
    setHtml(el, dash("dashboard-tutor", `
      <div class="stat-grid">
        ${stat(t("Profile status", "پروفائل کی حالت"), String(bundle.profile?.approval_status || t("not created", "نہیں بنا")).replace(/_/g, " "))}
        ${stat(t("Open requirements", "کھلی ضرورتیں"), openReqs.filter((r) => r.owner_id !== S.user.id).length)}
        ${stat(t("My offers", "میری پیشکشیں"), offers.length)}
        ${stat(t("Bookings", "بکنگز"), bookings.length)}
        ${stat(t("Credits", "کریڈٹ"), credits.balance)}
        ${stat(t("Profile views", "پروفائل دیکھے گئے"), bundle.profile?.profile_views || 0)}
        ${stat(t("Completed lessons", "مکمل اسباق"), bookings.filter((b) => String(b.status).toLowerCase() === "completed").length)}
      </div>
      ${upcoming.length ? `<div class="list-card"><h3>${t("Upcoming classes (reminder list)", "آنے والی کلاسیں (یاد دہانی فہرست)")}</h3>
        ${upcoming.slice(0, 5).map((b) => `<p>${esc(b.subject_text || t("Lesson", "سبق"))} — ${esc(when(b.starts_at))}
          ${/^https?:\/\//.test(b.meeting_link || "") ? `<a class="btn btn-primary btn-sm" href="${esc(b.meeting_link)}" target="_blank" rel="noopener noreferrer">${t("Join lesson", "سبق میں شامل ہوں")}</a>` : ""}</p>`).join("")}
        <p class="fn-meta">${t("Phone push reminders are setup_required; this list is live in your dashboard and notifications.",
          "فون Push یاد دہانی setup_required ہے؛ یہ فہرست آپ کے ڈیش بورڈ اور اطلاعات میں لائیو ہے۔")}</p></div>` : ""}
      ${bundle.profile?.review_reason ? `<p class="note amber"><b>${t("Reviewer note:", "جائزہ لینے والے کا نوٹ:")}</b> ${esc(bundle.profile.review_reason)}</p>` : ""}
      <div class="list-card"><h3>${t("Next step", "اگلا مرحلہ")}</h3>
        <p>${bundle.profile?.approval_status === "approved"
          ? t("Your profile is approved. Answer requirements where you genuinely fit.", "آپ کا پروفائل منظور ہے۔ جہاں واقعی مناسب ہوں وہاں ضرورتوں کا جواب دیں۔")
          : t("Complete and submit your profile. It appears in search only after admin approval, and no students or income are promised.",
              "پروفائل مکمل کر کے جمع کرائیں۔ تلاش میں صرف ایڈمن کی منظوری کے بعد آئے گا، اور طالب علم یا آمدنی کا کوئی وعدہ نہیں۔")}</p>
        <div class="fn-actions"><a class="btn btn-primary btn-sm" href="#/tutor-profile">${t("My tutor profile", "میرا استاد پروفائل")}</a>
        <a class="btn btn-ghost btn-sm" href="#/open-requirements">${t("Open requirements", "کھلی ضرورتیں")}</a></div></div>
      ${announce}${referralCard()}${L.payment()}`));
  }

  /* ---------- admin ---------- */
  const checkSel = (name, v) => sel(name, [["not_checked", t("Not checked", "جانچ نہیں ہوئی")],
    ["checked", t("Check completed", "جانچ مکمل")], ["pending", t("Check pending", "جانچ باقی ہے")], ["rejected", t("Check rejected", "جانچ مسترد")]],
    TuvioAPI.checkDone(v) ? "checked" : String(v || "not_checked"));
  async function mountAdmin(el) {
    if (!gate(el, ["admin"])) return;
    const rows = await api.submittedTutors();
    const contacts = await api.adminContacts(rows.map((r) => r.user_id)).catch(() => ({}));
    setHtml(el, dash("dashboard-admin", rows.length ? rows.map((p) => `<div class="list-card">
      <h3>${esc(p.display_name || p.slug || p.user_id)} ${pill(p.approval_status)}</h3>
      <p><b>${esc(p.headline || "")}</b></p><p>${esc(p.bio || "")}</p>
      <p class="fn-meta">${money(p.hourly_rate, p.currency)} / ${esc(p.lesson_minutes || 60)} ${t("minutes", "منٹ")} · ${esc([p.country, p.timezone].filter(Boolean).join(" · "))}</p>
      ${contacts[p.user_id] ? `<p class="fn-meta">${t("Private contact (admin only)", "نجی رابطہ (صرف ایڈمن)")} <span dir="ltr">${esc(contacts[p.user_id])}</span></p>` : ""}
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

  const instituteHow = () => `<div class="list-card"><h3>${t("How an institute works here", "ادارہ یہاں کیسے کام کرتا ہے")}</h3>
    <ol>
      <li>${t("Create the institute account (you are here).", "ادارے کا اکاؤنٹ بنائیں (آپ یہیں ہیں)۔")}</li>
      <li>${t("Fill the institute listing: name, subjects, languages, country/city, online or home, description. Your contact number stays private.",
        "ادارے کی لسٹنگ بھریں: نام، مضامین، زبانیں، ملک/شہر، آن لائن یا گھر، تفصیل۔ آپ کا رابطہ نمبر نجی رہتا ہے۔")}</li>
      <li>${t("Upload verification documents: institute registration/business document and the owner's ID. They stay private — only you and admin can open them.",
        "تصدیقی دستاویزات اپ لوڈ کریں: ادارے کی رجسٹریشن/کاروباری دستاویز اور مالک کا شناختی کارڈ۔ یہ نجی رہتی ہیں — صرف آپ اور ایڈمن کھول سکتے ہیں۔")}</li>
      <li>${t("Submit for review. Admin checks the listing and documents.",
        "جائزے کے لیے جمع کرائیں۔ ایڈمن لسٹنگ اور دستاویزات جانچتا ہے۔")}</li>
      <li>${t("After approval your institute shows in the public Institutes list, with a blue Verified badge if documents were checked. Students can see it and message you inside Leresta.",
        "منظوری کے بعد آپ کا ادارہ عوامی اداروں کی فہرست میں نظر آئے گا، دستاویزات جانچی گئی ہوں تو نیلے Verified بیج کے ساتھ۔ طلبہ اسے دیکھ کر Leresta کے اندر آپ کو پیغام بھیج سکتے ہیں۔")}</li>
    </ol>
    <p class="fn-meta">${t("Unapproved institutes never show publicly. Editing an approved listing sends it back for review.",
      "غیر منظور شدہ ادارہ کبھی عوامی طور پر نظر نہیں آتا۔ منظور شدہ لسٹنگ بدلنے سے وہ دوبارہ جائزے میں جاتی ہے۔")}</p></div>`;
  async function mountInstituteDash(el) {
    if (!gate(el, ["institute"])) return;
    const [inst, myContact, subjects, languages, docs] = await Promise.all([api.myInstitute(S.user.id),
      api.myContact(S.user.id).catch(() => ""), api.subjects().catch(() => []),
      api.languages().catch(() => []), api.myDocuments(S.user.id).catch(() => [])]);
    const teachers = inst ? await api.myInstituteTeachers(inst.id).catch(() => []) : [];
    const teacherForm = (tc = {}) => `<form data-teacher-form="${esc(tc.id || "")}"><div class="form-grid">
        ${field(t("Teacher name *", "استاد کا نام *"), input("name", `required maxlength="120" value="${esc(tc.name || "")}"`))}
        ${field(t("Photo (JPG/PNG/WebP)", "تصویر"), input("photo", 'type="file" accept="image/jpeg,image/png,image/webp"'))}
        ${field(t("Subjects — select as many as this teacher teaches", "مضامین — جتنے یہ استاد پڑھاتا ہے منتخب کریں"),
            multiChecks("subjects", subjects.map((x) => [x.name, x.category ? `${x.name} (${x.category})` : x.name]),
              new Set(tc.subjects || [])), true)}
        ${field(t("Languages — select as many as this teacher teaches in", "زبانیں — جتنی زبانوں میں یہ استاد پڑھاتا ہے منتخب کریں"),
            multiChecks("languages", languages.map((x) => [x.name, x.name]), new Set(tc.languages || [])), true)}
        ${field(t("Experience (years)", "تجربہ (سال)"), input("experienceYears", `type="number" min="0" max="70" value="${esc(tc.experience_years ?? "")}"`))}
        ${field(t("Fee per lesson (optional)", "فی سبق فیس (اختیاری)"), input("fee", `type="number" min="0" step="any" value="${esc(tc.fee ?? "")}"`))}
        ${field(t("Currency", "کرنسی"), currencySel("currency", tc.currency))}
        ${field(t("Experience details", "تجربے کی تفصیل"), `<textarea name="experienceText" maxlength="2000">${esc(tc.experience_text || "")}</textarea>`, true)}
        <label class="check"><input type="checkbox" name="active" ${tc.active === false ? "" : "checked"}> <span>${t("Show this teacher (when institute is approved)", "یہ استاد دکھائیں (جب ادارہ منظور ہو)")}</span></label>
      </div><div class="form-actions">
        <button class="btn btn-primary btn-sm" type="submit">${tc.id ? t("Save teacher", "استاد محفوظ کریں") : t("Add teacher", "استاد شامل کریں")}</button>
        ${tc.id ? `<button class="btn btn-ghost btn-sm" type="button" data-del-teacher="${esc(tc.id)}">${t("Remove teacher", "استاد ہٹائیں")}</button>` : ""}
      </div></form>`;
    const docLabel = { institute_registration: t("Institute registration / business document", "ادارے کی رجسٹریشن / کاروباری دستاویز"),
      owner_id: t("Owner ID card", "مالک کا شناختی کارڈ") };
    setHtml(el, dash("dashboard-institute", `
      <div class="stat-grid">${stat(t("Listing status", "لسٹنگ کی حالت"),
        String(inst?.approval_status || t("not created", "نہیں بنی")).replace(/_/g, " "))}
      ${stat(t("Verified badge", "Verified بیج"), inst?.verified && inst?.approval_status === "approved"
        ? "✓ " + t("Verified", "تصدیق شدہ") : t("not yet", "ابھی نہیں"))}</div>
      ${inst?.review_reason ? `<p class="note amber"><b>${t("Admin note:", "ایڈمن نوٹ:")}</b> ${esc(inst.review_reason)}</p>` : ""}
      ${instituteHow()}
      <div class="form-card"><h3>${t("Your institute listing", "آپ کے ادارے کی لسٹنگ")}</h3>
      <p class="sub">${t("It appears in the public directory only after admin approval. Editing a live listing sends it back for review.",
        "یہ عوامی فہرست میں صرف ایڈمن کی منظوری کے بعد آئے گی۔ لائیو لسٹنگ بدلنے سے وہ دوبارہ جائزے میں جائے گی۔")}</p>
      <form id="fn-institute"><div class="form-grid">
        ${locationFields({ countryCode: inst?.country_code || S.profile.country_code,
            timezone: inst?.timezone || S.profile.timezone, city: inst?.city || S.profile.city,
            name: inst?.name || S.profile.display_name, contactNumber: myContact },
          { uid: "institute", nameField: "name", nameLabel: t("Institute name *", "ادارے کا نام *"), nameMax: 200 })}
        ${field(t("Subjects — select as many as you offer", "مضامین — جتنے پڑھاتے ہیں منتخب کریں"),
            multiChecks("subjects", subjects.map((x) => [x.name, x.category ? `${x.name} (${x.category})` : x.name]),
              new Set(inst?.subjects || [])), true)}
        ${field(t("Languages — select as many as you teach in", "زبانیں — جتنی زبانوں میں پڑھاتے ہیں منتخب کریں"),
            multiChecks("languages", languages.map((x) => [x.name, x.name]), new Set(inst?.languages || [])), true)}
        <div class="field"><label>${t("Teaching modes", "پڑھانے کے طریقے")}</label>
          ${["online", "home", "assignment"].map((m) => `<label class="check"><input type="checkbox" name="teachingModes" value="${m}" ${(inst?.teaching_modes || ["online"]).includes(m) ? "checked" : ""}> <span>${modeLabel(m)}</span></label>`).join("")}</div>
        ${field(t("Website (https://…)", "ویب سائٹ"), input("website", `type="url" maxlength="300" value="${esc(inst?.website || "")}"`))}
        ${field(t("Description", "تفصیل"), `<textarea name="description" maxlength="2000">${esc(inst?.description || "")}</textarea>`, true)}
      </div><div class="form-actions">
        <button class="btn btn-ghost" type="submit" value="draft">${t("Save draft", "مسودہ محفوظ کریں")}</button>
        <button class="btn btn-primary" type="submit" value="submit">${t("Submit for approval", "منظوری کے لیے جمع کرائیں")}</button>
      </div></form></div>
      <div class="list-card" style="margin-top:20px"><h3>${t("Verification documents (private)", "تصدیقی دستاویزات (نجی)")}</h3>
      <p class="fn-meta">${t("Only you and admin can open these. Never send documents by chat or email. The blue Verified badge is given only after admin checks these documents and approves the listing.",
        "یہ صرف آپ اور ایڈمن کھول سکتے ہیں۔ دستاویزات چیٹ یا ای میل سے کبھی نہ بھیجیں۔ نیلا Verified بیج صرف تب ملتا ہے جب ایڈمن یہ دستاویزات جانچ کر لسٹنگ منظور کرے۔")}</p>
      ${docs.filter((d) => docLabel[d.kind]).length
        ? docs.filter((d) => docLabel[d.kind]).map((d) => `<p>${esc(docLabel[d.kind])} ${pill(d.status)}${d.review_reason ? " — " + esc(d.review_reason) : ""}</p>`).join("")
        : `<p>${t("No verification documents uploaded yet.", "ابھی کوئی تصدیقی دستاویز اپ لوڈ نہیں ہوئی۔")}</p>`}
      <form id="fn-inst-docs"><div class="form-grid">
        ${field(docLabel.institute_registration, input("regDoc", 'type="file" accept="image/*,application/pdf"'))}
        ${field(docLabel.owner_id, input("ownerDoc", 'type="file" accept="image/*,application/pdf"'))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Upload documents", "دستاویزات اپ لوڈ کریں")}</button></div></form></div>
      <div class="list-card" style="margin-top:20px"><h3>${t("Our teachers", "ہمارے اساتذہ")}</h3>
      <p class="fn-meta">${t("Your institute's own teachers teach the lessons. Add each teacher here — name, subjects, languages, photo, experience and fee if you want. Teachers show on your public institute listing only while your institute is approved. Students can message you or book a lesson with a named teacher. If a teacher later makes their own tutor account, linking the two is a future option — it is not done automatically.",
        "آپ کے ادارے کے اپنے اساتذہ اسباق پڑھائیں گے۔ ہر استاد یہاں شامل کریں — نام، مضامین، زبانیں، تصویر، تجربہ اور چاہیں تو فیس۔ اساتذہ آپ کی عوامی لسٹنگ پر صرف تب نظر آئیں گے جب ادارہ منظور ہو۔ طلبہ آپ کو پیغام بھیج سکتے ہیں یا نام والے استاد کے ساتھ سبق بک کر سکتے ہیں۔ اگر استاد بعد میں اپنا استاد اکاؤنٹ بنائے تو دونوں کو جوڑنا آئندہ کی سہولت ہے — یہ خود بخود نہیں ہوتا۔")}</p>
      ${inst ? (teachers.length ? teachers.map((tc) => `<details style="margin:12px 0"><summary><b>${esc(tc.name)}</b>
          ${tc.active ? "" : pill(t("hidden", "چھپا ہوا"))} <span class="fn-meta">${esc((tc.subjects || []).join(", "))}</span></summary>
          ${teacherForm(tc)}</details>`).join("")
        : `<p>${t("No teachers added yet.", "ابھی کوئی استاد شامل نہیں ہوا۔")}</p>`)
        + `<h4>${t("Add a teacher", "استاد شامل کریں")}</h4>${teacherForm()}`
        : `<p>${t("Save your institute listing first, then add teachers.", "پہلے ادارے کی لسٹنگ محفوظ کریں، پھر اساتذہ شامل کریں۔")}</p>`}
      </div>
      ${referralCard()}${L.payment()}`));
    wireMulti(el); wireGeo(el);
    $$f("[data-teacher-form]", el).forEach((form) => onSubmit(form, async (f) => {
      const existing = teachers.find((x) => String(x.id) === form.dataset.teacherForm);
      let photoPath = existing?.photo_path || "";
      const photo = f.get("photo");
      if (photo?.size) photoPath = await api.uploadFile("tuvio-tutor-photos", S.user.id, photo);
      await api.saveInstituteTeacher(inst.id, { id: form.dataset.teacherForm || null,
        name: f.get("name"), subjects: f.getAll("subjects"), languages: f.getAll("languages"),
        photoPath, experienceYears: f.get("experienceYears"), experienceText: f.get("experienceText"),
        fee: f.get("fee"), currency: f.get("currency"), active: f.get("active") === "on" });
      S.flash = t("Teacher saved. Teachers show publicly only while the institute is approved.",
        "استاد محفوظ ہو گیا۔ اساتذہ عوامی طور پر صرف تب نظر آتے ہیں جب ادارہ منظور ہو۔");
      render(false);
    }));
    $$f("[data-del-teacher]", el).forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { await api.deleteInstituteTeacher(b.dataset.delTeacher);
        S.flash = t("Teacher removed.", "استاد ہٹا دیا گیا۔"); render(false); }
      catch (e) { b.insertAdjacentHTML("afterend", L.error(e)); b.disabled = false; }
    });
    onSubmit($f("#fn-institute", el), async (f, action) => {
      const geo = geoFromForm(f);
      await api.saveContact(S.user.id, geo.countryCode, geo.contactNumber);
      await api.saveInstitute(S.user.id, { ...Object.fromEntries(f), ...geo, slug: inst?.slug,
        subjects: f.getAll("subjects"), languages: f.getAll("languages"),
        teachingModes: f.getAll("teachingModes") }, action === "submit");
      S.flash = action === "submit"
        ? t("Institute listing submitted. Admin will check it and your documents; it shows publicly only after approval.",
            "ادارے کی لسٹنگ جمع ہو گئی۔ ایڈمن اسے اور آپ کی دستاویزات جانچے گا؛ عوامی طور پر صرف منظوری کے بعد نظر آئے گی۔")
        : t("Institute draft saved. It is not public.", "ادارے کا مسودہ محفوظ ہو گیا۔ یہ عوامی نہیں ہے۔");
      render(false);
    });
    onSubmit($f("#fn-inst-docs", el), async (f) => {
      for (const [fieldName, kind] of [["regDoc", "institute_registration"], ["ownerDoc", "owner_id"]]) {
        const file = f.get(fieldName);
        if (file?.size) {
          const path = await api.uploadFile("tuvio-verification", S.user.id, file);
          await api.saveDocument(S.user.id, kind, path);
        }
      }
      S.flash = t("Documents uploaded. They are private and waiting for admin review.",
        "دستاویزات اپ لوڈ ہو گئیں۔ یہ نجی ہیں اور ایڈمن جائزے کی منتظر ہیں۔");
      render(false);
    });
  }
  async function mountAdminInstitutes(el) {
    if (!gate(el, ["admin"])) return;
    const rows = await api.submittedInstitutes();
    const [contacts, allDocs] = await Promise.all([
      api.adminContacts(rows.map((r) => r.owner_id).filter(Boolean)).catch(() => ({})),
      api.adminDocuments().catch(() => [])]);
    setHtml(el, dash("admin-institutes", rows.length ? rows.map((p) => {
      const docs = allDocs.filter((d) => d.user_id === p.owner_id);
      return `<div class="list-card">
      <h3>${esc(p.name)} ${pill(p.approval_status)}${p.verified ? ` <span class="status-pill">✓ ${t("Verified", "تصدیق شدہ")}</span>` : ""}</h3>
      <p>${esc(p.description || "")}</p>
      <p class="fn-meta">${esc([p.city, p.country, p.timezone, p.website].filter(Boolean).join(" · "))}</p>
      <p class="fn-meta">${t("Subjects", "مضامین")}: ${esc((p.subjects || []).join(", ") || "—")} · ${t("Languages", "زبانیں")}: ${esc((p.languages || []).join(", ") || "—")} · ${esc((p.teaching_modes || []).map(modeLabel).join(", "))}</p>
      ${contacts[p.owner_id] ? `<p class="fn-meta">${t("Private contact (admin only)", "نجی رابطہ (صرف ایڈمن)")} <span dir="ltr">${esc(contacts[p.owner_id])}</span></p>` : ""}
      <p class="fn-meta"><b>${t("Verification documents", "تصدیقی دستاویزات")}:</b>
      ${docs.length ? docs.map((d) => `${esc(d.kind.replace(/_/g, " "))} (${esc(d.status)}) <button class="btn btn-ghost btn-sm" type="button" data-open-doc="${esc(d.storage_path)}">${t("Open (private link)", "کھولیں (نجی لنک)")}</button>`).join(" · ")
        : t("none uploaded yet", "ابھی کوئی اپ لوڈ نہیں ہوئی")}</p>
      <form data-inst-review="${esc(p.id)}"><div class="form-grid">
        ${field(t("Decision", "فیصلہ"), sel("decision", [["approved", t("Approve", "منظور کریں")],
          ["changes_requested", t("Request changes", "تبدیلی مانگیں")], ["rejected", t("Reject", "مسترد کریں")]]))}
        ${field(t("Reason / note for institute", "وجہ / ادارے کے لیے نوٹ"), input("reason", 'maxlength="500"'))}
        <label class="check"><input type="checkbox" name="verified"> <span>${t("Documents checked — give blue Verified badge (only with Approve)", "دستاویزات جانچ لیں — نیلا Verified بیج دیں (صرف منظوری کے ساتھ)")}</span></label>
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save decision", "فیصلہ محفوظ کریں")}</button></div></form>
      </div>`; }).join("")
      : emptyState("shield", "", t("No institute listings waiting for review", "جائزے کے منتظر کوئی ادارہ لسٹنگ نہیں"), "", "")));
    $$f("[data-open-doc]", el).forEach((b) => b.onclick = async () => { b.disabled = true;
      try { const url = await api.signedFileUrl("tuvio-verification", b.dataset.openDoc);
        if (url) window.open(url, "_blank", "noopener"); } catch (e) { b.insertAdjacentHTML("afterend", L.error(e)); }
      b.disabled = false; });
    $$f("[data-inst-review]", el).forEach((form) => onSubmit(form, async (f) => {
      await api.adminReviewInstitute(form.dataset.instReview, f.get("decision"),
        f.get("reason"), f.get("verified") === "on");
      S.flash = t("Decision saved.", "فیصلہ محفوظ ہو گیا۔");
      render(false);
    }));
  }


  /* ---------- notifications, credits, favourites, settings ---------- */
  const announcementsCard = async () => {
    const rows = await api.announcements().catch(() => []);
    return rows.length ? `<div class="list-card"><h3>${t("Announcements", "اعلانات")}</h3>
      ${rows.slice(0, 5).map((a) => `<p><b>${esc(a.title)}</b><br>${esc(a.body)}<br><small>${esc(when(a.created_at))}</small></p>`).join("")}</div>` : "";
  };
  async function mountNotifications(el) {
    if (!gate(el)) return;
    const rows = await api.notifications(S.user.id);
    const unread = rows.filter((n) => !n.read_at).length;
    setHtml(el, dash("notifications", `
      <p class="note">${t("In-app notifications are live. Push notifications (phone alerts when the site is closed) are setup_required, and email notifications start after SMTP is connected.",
        "ایپ کے اندر اطلاعات لائیو ہیں۔ Push اطلاعات (سائٹ بند ہونے پر فون الرٹ) setup_required ہیں، اور ای میل اطلاعات SMTP منسلک ہونے کے بعد شروع ہوں گی۔")}</p>
      ${rows.length ? rows.map((n) => `<div class="list-card">
        <h3>${esc(n.title)} ${n.read_at ? "" : pill(t("unread", "نہ پڑھی"))}</h3>
        <p>${esc(n.body || "")}</p><p class="fn-meta">${esc(when(n.created_at))}</p>
        <div class="fn-actions">${n.link_hash ? `<a class="btn btn-ghost btn-sm" href="${esc(n.link_hash)}">${t("Open", "کھولیں")}</a>` : ""}
        ${n.read_at ? "" : `<button class="btn btn-ghost btn-sm" type="button" data-read="${esc(n.id)}">${t("Mark read", "پڑھی ہوئی نشان زد کریں")}</button>`}</div></div>`).join("")
      : emptyState("inbox", "", t("No notifications yet", "ابھی کوئی اطلاع نہیں"),
          t("New offers, bookings, messages, reviews and requirements will appear here.", "نئی پیشکشیں، بکنگز، پیغامات، رائے اور ضرورتیں یہاں آئیں گی۔"), "")}`));
    $$f("[data-read]", el).forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { await api.markNotificationRead(b.dataset.read); render(false); }
      catch (e) { b.insertAdjacentHTML("afterend", L.error(e)); b.disabled = false; } });
  }
  async function mountCredits(el) {
    if (!gate(el, ["learner", "guardian", "tutor"])) return;
    const [credits, bookings, payouts] = await Promise.all([
      api.myCredits(S.user.id), api.myBookings(S.user.id).catch(() => []),
      S.profile.role === "tutor" ? api.myPayoutRequests(S.user.id).catch(() => []) : Promise.resolve([])]);
    const completed = bookings.filter((b) => String(b.status).toLowerCase() === "completed" && b.tutor_id === S.user.id);
    const byCurrency = {};
    completed.forEach((b) => { if (b.rate != null) byCurrency[b.currency || "USD"] = (byCurrency[b.currency || "USD"] || 0) + Number(b.rate); });
    setHtml(el, dash("credits", `
      <div class="stat-grid">${stat(t("Credit balance", "کریڈٹ بیلنس"), credits.balance)}
      ${stat(t("Completed lessons (as tutor)", "مکمل اسباق (بطور استاد)"), completed.length)}</div>
      <div class="list-card"><h3>${t("How credits work", "کریڈٹ کیسے کام کرتے ہیں")}</h3>
      <p>${t("Every account got 100 free credits. Sending an offer to a student requirement costs 10 credits; replies inside a conversation are free. Claim 10 free credits every day below. Buying credits and Premium membership are setup_required while payments are off — no price is charged and no card is asked.",
        "ہر اکاؤنٹ کو 100 مفت کریڈٹ ملے۔ طالب علم کی ضرورت پر پیشکش بھیجنے پر 10 کریڈٹ لگتے ہیں؛ گفتگو کے اندر جواب مفت ہیں۔ نیچے روزانہ 10 مفت کریڈٹ لیں۔ ادائیگی بند ہونے تک کریڈٹ خریدنا اور Premium رکنیت setup_required ہے — کوئی قیمت نہیں لی جاتی اور کارڈ نہیں مانگا جاتا۔")}</p>
      <div class="fn-actions"><button class="btn btn-primary btn-sm" type="button" id="fn-claim">${t("Claim today's 10 free credits", "آج کے 10 مفت کریڈٹ لیں")}</button>
      <button class="btn btn-ghost btn-sm" type="button" disabled>${t("Buy credits — setup required", "کریڈٹ خریدیں — ترتیب باقی ہے")}</button>
      <button class="btn btn-ghost btn-sm" type="button" disabled>${t("Premium membership — setup required", "Premium رکنیت — ترتیب باقی ہے")}</button></div>
      <p class="fn-meta">${t("Premium (when payments open) will boost search position and give earlier access to new requirements. Admin can already grant Premium manually.",
        "Premium (جب ادائیگی کھلے گی) تلاش میں اوپر لائے گا اور نئی ضرورتوں تک پہلے رسائی دے گا۔ ایڈمن ابھی بھی دستی طور پر Premium دے سکتا ہے۔")}</p></div>
      ${S.profile.role === "tutor" ? `<div class="list-card"><h3>${t("Earnings (agreed rates, not paid here)", "کمائی (طے شدہ فیس، یہاں ادا نہیں ہوئی)")}</h3>
      ${Object.keys(byCurrency).length ? Object.entries(byCurrency).map(([c, v]) => `<p><b>${esc(c)} ${esc(v.toFixed(2))}</b> — ${t("from completed lessons at agreed rates. This is not money held by Leresta; payments/escrow are setup_required.",
        "مکمل اسباق کی طے شدہ فیس سے۔ یہ Leresta کے پاس موجود رقم نہیں؛ ادائیگی/ایسکرو setup_required ہے۔")}</p>`).join("")
        : `<p>${t("No completed lessons yet, so no earnings to show. Nothing is invented.", "ابھی کوئی مکمل سبق نہیں، اس لیے دکھانے کے لیے کمائی نہیں۔ کچھ فرض نہیں کیا جاتا۔")}</p>`}
      <form id="fn-payout"><div class="form-grid">
        ${field(t("Payout request amount", "ادائیگی درخواست کی رقم"), input("amount", 'type="number" min="0" step="any" required'))}
        ${field(t("Currency", "کرنسی"), currencySel("currency"))}
        ${field(t("Preferred method (no account numbers here)", "پسندیدہ طریقہ (یہاں اکاؤنٹ نمبر نہ لکھیں)"), input("method", `maxlength="120" placeholder="${t("e.g. bank transfer, Payoneer", "مثلاً بینک ٹرانسفر، Payoneer")}"`))}
      </div><div class="form-actions"><button class="btn btn-ghost btn-sm" type="submit">${t("Request payout (admin reviews; no money moves yet)", "ادائیگی کی درخواست (ایڈمن جائزہ لے گا؛ ابھی رقم نہیں جائے گی)")}</button></div></form>
      ${payouts.length ? payouts.map((x) => `<p>${money(x.amount, x.currency)} ${pill(x.status)} ${esc(x.review_reason || "")}</p>`).join("") : ""}</div>` : ""}
      <div class="list-card"><h3>${t("Credit history", "کریڈٹ کی تاریخ")}</h3>
      ${credits.transactions.length ? credits.transactions.map((x) => `<p>${x.delta > 0 ? "+" : ""}${esc(x.delta)} · ${esc(String(x.reason).replace(/_/g, " "))} · <small>${esc(when(x.created_at))}</small></p>`).join("")
        : `<p>${t("No credit movements yet.", "ابھی کریڈٹ کی کوئی حرکت نہیں۔")}</p>`}</div>
      ${referralCard()}${L.payment()}`));
    const claim = $f("#fn-claim", el);
    if (claim) claim.onclick = async () => { claim.disabled = true;
      try { const bal = await api.claimDailyCredits();
        S.flash = t("Credit balance now", "اب کریڈٹ بیلنس") + ": " + bal; render(false); }
      catch (e) { claim.insertAdjacentHTML("afterend", L.error(e)); claim.disabled = false; } };
    onSubmit($f("#fn-payout", el), async (f) => {
      await api.requestPayout(S.user.id, Object.fromEntries(f));
      S.flash = t("Payout request saved for admin review. No money has moved.", "ادائیگی درخواست ایڈمن جائزے کے لیے محفوظ ہو گئی۔ کوئی رقم نہیں گئی۔");
      render(false);
    });
  }
  async function mountFavourites(el) {
    if (!gate(el, ["learner", "guardian"])) return;
    const [favs, tutors] = await Promise.all([api.myFavourites(S.user.id), api.publicTutors().catch(() => [])]);
    const mine = tutors.filter((tu) => favs.some((f) => String(f.tutor_id) === String(tu.id)));
    setHtml(el, dash("favourites", mine.length ? `<div class="grid grid-3">${mine.map(tutorCard).join("")}</div>`
      : emptyState("user", "", t("No favourite tutors yet", "ابھی کوئی پسندیدہ استاد نہیں"),
          t("Open a tutor profile and tap Save as favourite.", "استاد پروفائل کھول کر پسندیدہ میں محفوظ کریں دبائیں۔"),
          `<a class="btn btn-primary" href="#/tutors">${t("Find tutors", "استاد تلاش کریں")}</a>`)));
  }
  async function mountSettings(el) {
    if (!gate(el)) return;
    const prefs = S.profile.notification_prefs || { in_app: true, email: true };
    setHtml(el, dash("settings", `
      <div class="list-card"><h3>${t("Account", "اکاؤنٹ")}</h3>
      <dl class="kv"><div><dt>${t("Name", "نام")}</dt><dd>${esc(S.profile.display_name || "")}</dd></div>
      <div><dt>Email</dt><dd dir="ltr">${esc(S.user.email || "")}</dd></div>
      <div><dt>${t("Role", "کردار")}</dt><dd>${esc(roleName(S.profile.role))}</dd></div>
      <div><dt>${t("Country / city / time zone", "ملک / شہر / ٹائم زون")}</dt><dd>${esc([S.profile.country, S.profile.city, S.profile.timezone].filter(Boolean).join(" · "))}</dd></div></dl></div>
      <div class="form-card"><h3>${t("Change password", "پاس ورڈ بدلیں")}</h3>
      <form id="fn-password"><div class="form-grid">
        ${field(t("New password *", "نیا پاس ورڈ *"), input("password", 'type="password" required minlength="8" autocomplete="new-password"'))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save new password", "نیا پاس ورڈ محفوظ کریں")}</button></div></form></div>
      <div class="form-card"><h3>${t("Notification preferences", "اطلاعات کی ترجیحات")}</h3>
      <form id="fn-prefs">
        <label class="check"><input type="checkbox" name="inApp" ${prefs.in_app !== false ? "checked" : ""}> <span>${t("In-app notifications", "ایپ کے اندر اطلاعات")}</span></label>
        <label class="check"><input type="checkbox" name="email" ${prefs.email !== false ? "checked" : ""}> <span>${t("Email notifications (start after SMTP setup)", "ای میل اطلاعات (SMTP ترتیب کے بعد شروع ہوں گی)")}</span></label>
        <div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save preferences", "ترجیحات محفوظ کریں")}</button></div></form>
      <p class="fn-meta">${t("Language: use the EN / اردو switch at the top. More interface languages are setup_required.",
        "زبان: اوپر EN / اردو سوئچ استعمال کریں۔ مزید انٹرفیس زبانیں setup_required ہیں۔")}</p></div>
      ${referralCard()}`));
    onSubmit($f("#fn-password", el), async (f) => {
      await api.updatePassword(f.get("password"));
      S.flash = t("Password changed.", "پاس ورڈ بدل گیا۔"); render(false);
    });
    onSubmit($f("#fn-prefs", el), async (f) => {
      S.profile = await api.saveNotificationPrefs(S.user.id,
        { in_app: f.get("inApp") === "on", email: f.get("email") === "on" });
      S.flash = t("Preferences saved.", "ترجیحات محفوظ ہو گئیں۔"); render(false);
    });
  }

  /* ---------- admin: documents, announcements, reports, payouts ---------- */
  async function mountAdminDocuments(el) {
    if (!gate(el, ["admin"])) return;
    const rows = await api.adminDocuments();
    setHtml(el, dash("admin-documents", rows.length ? rows.map((d) => `<div class="list-card">
      <h3>${esc(d.kind.replace(/_/g, " "))} ${pill(d.status)}</h3>
      <p class="fn-meta">${t("Account", "اکاؤنٹ")} ${esc(d.user_id)} · ${esc(when(d.created_at))}</p>
      <div class="fn-actions"><button class="btn btn-ghost btn-sm" type="button" data-open-doc="${esc(d.storage_path)}">${t("Open document (private link)", "دستاویز کھولیں (نجی لنک)")}</button></div>
      <form data-doc-review="${esc(d.id)}"><div class="form-grid">
        ${field(t("Decision", "فیصلہ"), sel("status", [["approved", t("Approve", "منظور کریں")], ["rejected", t("Reject", "مسترد کریں")], ["submitted", t("Back to submitted", "واپس جمع شدہ")]]))}
        ${field(t("Reason", "وجہ"), input("reason", 'maxlength="500"'))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save", "محفوظ کریں")}</button></div></form></div>`).join("")
      : emptyState("doc", "", t("No documents uploaded yet", "ابھی کوئی دستاویز اپ لوڈ نہیں ہوئی"), "", "")));
    $$f("[data-open-doc]", el).forEach((b) => b.onclick = async () => { b.disabled = true;
      try { const url = await api.signedFileUrl("tuvio-verification", b.dataset.openDoc);
        if (url) window.open(url, "_blank", "noopener"); } catch (e) { b.insertAdjacentHTML("afterend", L.error(e)); }
      b.disabled = false; });
    $$f("[data-doc-review]", el).forEach((form) => onSubmit(form, async (f) => {
      await api.adminReviewDocument(form.dataset.docReview, f.get("status"), f.get("reason"));
      S.flash = t("Document decision saved.", "دستاویز کا فیصلہ محفوظ ہو گیا۔"); render(false); }));
  }
  async function mountAdminAnnouncements(el) {
    if (!gate(el, ["admin"])) return;
    const rows = await api.announcements().catch(() => []);
    setHtml(el, dash("admin-announcements", `
      <div class="form-card"><h3>${t("New announcement", "نیا اعلان")}</h3>
      <form id="fn-announce"><div class="form-grid">
        ${field(t("Title *", "عنوان *"), input("title", 'required maxlength="200"'), true)}
        ${field(t("Message *", "پیغام *"), `<textarea name="body" required maxlength="2000"></textarea>`, true)}
        ${field(t("Audience", "کس کے لیے"), sel("audience", [["all", t("Everyone", "سب")], ["tutor", roleName("tutor")], ["learner", roleName("learner")], ["guardian", roleName("guardian")], ["institute", roleName("institute")]]))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Publish announcement", "اعلان شائع کریں")}</button></div></form></div>
      ${rows.length ? rows.map((a) => `<div class="list-card"><h3>${esc(a.title)} ${pill(a.audience)}</h3><p>${esc(a.body)}</p>
        <p class="fn-meta">${esc(when(a.created_at))}</p></div>`).join("") : `<p class="lead">${t("No announcements yet.", "ابھی کوئی اعلان نہیں۔")}</p>`}`));
    onSubmit($f("#fn-announce", el), async (f) => {
      await api.adminCreateAnnouncement(Object.fromEntries(f));
      S.flash = t("Announcement published.", "اعلان شائع ہو گیا۔"); render(false); });
  }
  async function mountAdminReports(el) {
    if (!gate(el, ["admin"])) return;
    const rows = await api.adminReports();
    setHtml(el, dash("admin-reports", rows.length ? rows.map((r) => `<div class="list-card">
      <h3>${t("Report", "رپورٹ")} ${pill(r.status)}</h3><p>${esc(r.reason)}</p>
      <p class="fn-meta">${t("Reporter", "رپورٹ کرنے والا")} ${esc(r.reporter_id)} · ${t("Reported", "جس کی رپورٹ ہوئی")} ${esc(r.reported_id)} · ${esc(when(r.created_at))}</p>
      <form data-report-review="${esc(r.id)}"><div class="form-grid">
        ${field(t("Status", "حالت"), sel("status", [["reviewed", t("Reviewed", "جائزہ لیا")], ["closed", t("Closed", "بند")], ["open", t("Open", "کھلی")]]))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save", "محفوظ کریں")}</button></div></form></div>`).join("")
      : emptyState("flag", "", t("No reports", "کوئی رپورٹ نہیں"), "", "")));
    $$f("[data-report-review]", el).forEach((form) => onSubmit(form, async (f) => {
      await api.adminUpdateReport(form.dataset.reportReview, f.get("status"));
      S.flash = t("Report updated.", "رپورٹ اپ ڈیٹ ہو گئی۔"); render(false); }));
  }
  async function mountAdminPayouts(el) {
    if (!gate(el, ["admin"])) return;
    const rows = await api.adminPayoutRequests();
    setHtml(el, dash("admin-payouts", `<p class="note">${t("Payments are setup_required: approving here records the decision only, no money moves.",
      "ادائیگی setup_required ہے: یہاں منظوری صرف فیصلہ درج کرتی ہے، رقم نہیں جاتی۔")}</p>` +
      (rows.length ? rows.map((x) => `<div class="list-card">
      <h3>${money(x.amount, x.currency)} ${pill(x.status)}</h3>
      <p class="fn-meta">${t("Tutor", "استاد")} ${esc(x.tutor_id)} · ${esc(x.method || "")} · ${esc(when(x.created_at))}</p>
      <form data-payout-review="${esc(x.id)}"><div class="form-grid">
        ${field(t("Decision", "فیصلہ"), sel("status", [["approved", t("Approve (record only)", "منظور کریں (صرف ریکارڈ)")], ["rejected", t("Reject", "مسترد کریں")]]))}
        ${field(t("Reason", "وجہ"), input("reason", 'maxlength="500"'))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save", "محفوظ کریں")}</button></div></form></div>`).join("")
      : emptyState("doc", "", t("No payout requests", "کوئی ادائیگی درخواست نہیں"), "", ""))));
    $$f("[data-payout-review]", el).forEach((form) => onSubmit(form, async (f) => {
      await api.adminReviewPayout(form.dataset.payoutReview, f.get("status"), f.get("reason"));
      S.flash = t("Payout decision recorded. No money moved.", "ادائیگی کا فیصلہ درج ہو گیا۔ کوئی رقم نہیں گئی۔"); render(false); }));
  }

  /* ---------- routes ---------- */
  const MOUNTS = {
    tutors: mountTutors, tutor: mountTutorDetail, institutes: mountInstitutes,
    login: mountLogin, register: mountRegister, post: mountPost,
    profile: async (el) => { if (!S.user) return setHtml(el, L.loginFirst());
      location.hash = "#/" + dashRoute(); },
    "my-requirements": mountMyRequirements, "my-offers": mountMyOffers,
    "open-requirements": mountOpenRequirements, "make-offer": mountMakeOffer,
    "tutor-offers": mountTutorOffers, "tutor-profile": mountTutorProfile,
    bookings: mountBookings, messages: mountMessages, review: mountReview, support: mountSupport,
    "dashboard-student": mountStudentDash, "dashboard-tutor": mountTutorDash,
    "dashboard-admin": mountAdmin, "admin-tickets": mountAdminTickets, "admin-bookings": mountAdminBookings,
    "dashboard-institute": mountInstituteDash, "admin-institutes": mountAdminInstitutes,
    notifications: mountNotifications, credits: mountCredits, favourites: mountFavourites,
    settings: mountSettings, "admin-documents": mountAdminDocuments,
    "admin-announcements": mountAdminAnnouncements, "admin-reports": mountAdminReports,
    "admin-payouts": mountAdminPayouts
  };
  const TITLES = {
    tutor: () => [t("Tutor profile", "استاد پروفائل"), t("Tutor profile", "استاد پروفائل"), ""],
    login: () => [t("Log in", "لاگ اِن"), t("Log in", "لاگ اِن"), t("Your account, your bookings, your messages.", "آپ کا اکاؤنٹ، آپ کی بکنگز، آپ کے پیغامات۔")],
    register: () => [t("Get started", "شروع کریں"), t("Create your account", "اپنا اکاؤنٹ بنائیں"), t("Who are you? Student, tutor, institute, or guardian/parent.", "آپ کون ہیں؟ طالب علم، استاد، ادارہ، یا سرپرست/والدین۔")],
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
    "admin-institutes": () => [t("Admin", "ایڈمن"), t("Institute reviews", "ادارہ جائزے"), ""],
    notifications: () => [t("Notifications", "اطلاعات"), t("Notifications", "اطلاعات"), ""],
    credits: () => [t("Credits", "کریڈٹ"), t("Credits & earnings", "کریڈٹ اور کمائی"), ""],
    favourites: () => [t("Favourites", "پسندیدہ"), t("Favourite tutors", "پسندیدہ اساتذہ"), ""],
    profile: () => [t("Profile", "پروفائل"), t("My profile", "میرا پروفائل"), ""],
    settings: () => [t("Settings", "ترتیبات"), t("Settings", "ترتیبات"), ""],
    "admin-documents": () => [t("Admin", "ایڈمن"), t("Tutor documents", "استاد دستاویزات"), ""],
    "admin-announcements": () => [t("Admin", "ایڈمن"), t("Announcements", "اعلانات"), ""],
    "admin-reports": () => [t("Admin", "ایڈمن"), t("Reports", "رپورٹس"), ""],
    "admin-payouts": () => [t("Admin", "ایڈمن"), t("Payout requests", "ادائیگی درخواستیں"), ""]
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
      <p class="note">${t("Only admin-approved institutes are listed. A blue Verified badge means admin checked the institute's documents.",
        "صرف ایڈمن کے منظور شدہ ادارے درج ہوتے ہیں۔ نیلا Verified بیج مطلب ایڈمن نے ادارے کی دستاویزات جانچیں۔")}</p>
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
