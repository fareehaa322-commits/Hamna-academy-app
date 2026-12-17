"use strict";
/* Leresta functional layer. Takes over the account / directory / marketplace
   routes from the design in app.js and wires them to api.js (real Supabase
   Auth, PostgREST and RPC calls). Design pages (home copy, how, help, safety,
   policies, become) stay as designed; the home tutor strip is live.
 *
 * Honest states everywhere: not configured, loading, empty, or the exact
 * error the service returned. Nothing is simulated and no sample record is
 * ever shown. Payments are opening soon only — there are no card fields in
 * this site and no charge is attempted. Each route shows only its own page. */
(function () {
  const client = TuvioAPI.browserClient();
  const api = TuvioAPI.createApi(client);
  /* Google Authenticator MFA (mfa.js) on the SAME Supabase client/session.
     Leresta accounts enroll fresh here; a HAMNA panel authenticator belongs
     to the separate HAMNA project and its secret can never be copied over. */
  const mfa = window.SiteMFA ? window.SiteMFA.create({ client, brand: "Leresta",
    t: (en, ur) => t(en, ur),
    separateNote: () => t(
      "Leresta and the HAMNA panel are separate accounts: set up an authenticator for each one separately. An existing authenticator secret can never be copied or moved between them.",
      "Leresta اور HAMNA panel الگ اکاؤنٹس ہیں: ہر ایک کے لیے authenticator الگ لگائیں۔ موجودہ authenticator کا secret کبھی نقل یا منتقل نہیں ہو سکتا۔") }) : null;
  const mfaEligible = () => ["tutor", "institute", "admin", "super_admin"].includes(S.profile?.role)
    || (S.permissions || []).length > 0;
  const S = { user: null, profile: null, permissions: [], flash: "", ready: null };
  const $f = (s, r = document) => r.querySelector(s);
  const $$f = (s, r = document) => [...r.querySelectorAll(s)];
  const tz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } };
  const L = {
    loading: () => t("Loading…", "لوڈ ہو رہا ہے…"),
    notConfigured: () => emptyState("info", t("Not configured yet", "ابھی ترتیب نہیں دی گئی"),
      t("The Leresta service is not connected yet", "Leresta سروس ابھی منسلک نہیں ہے"),
      t("The separate Leresta database project does not exist yet, so accounts, listings, bookings and messages are switched off. Nothing you type here is sent anywhere. When the project exists, its public URL and anon key go into config.js and this page starts working with real data.",
        "Leresta کا الگ ڈیٹا بیس منصوبہ ابھی موجود نہیں، اس لیے اکاؤنٹس، لسٹنگز، بکنگز اور پیغامات بند ہیں۔ یہاں لکھا ہوا کچھ کہیں نہیں بھیجا جاتا۔ جب منصوبہ موجود ہوگا تو اس کا عوامی URL اور anon key، config.js میں جائے گا اور یہ صفحہ اصل ڈیٹا سے کام شروع کر دے گا۔"),
      `<a class="btn btn-ghost" href="/how-it-works">${t("How it works", "یہ کیسے کام کرتا ہے")}</a>`),
    error: (e) => `<p class="note amber" role="alert"><b>${t("That did not work.", "یہ کام نہیں ہوا۔")}</b> ${esc(e?.message || e)} ${t("Nothing was saved unless the page says so.", "جب تک صفحہ نہ کہے، کچھ محفوظ نہیں ہوا۔")}</p>`,
    loginFirst: () => emptyState("user", "", t("Log in first", "پہلے لاگ اِن کریں"),
      t("This page belongs to your account, so it only opens after log in.", "یہ صفحہ آپ کے اکاؤنٹ کا ہے، اس لیے لاگ اِن کے بعد ہی کھلے گا۔"),
      `<a class="btn btn-primary" href="/login">${t("Log in", "لاگ اِن")}</a><a class="btn btn-ghost" href="/register">${t("Create account", "اکاؤنٹ بنائیں")}</a>`),
    payment: () => `<div class="list-card"><span class="status-pill">opening soon</span>
      <h3>${t("Payments are not set up yet", "ادائیگیاں ابھی ترتیب نہیں دی گئیں")}</h3>
      <p>${t("No payment provider is connected for Leresta, so no money can be taken or paid out here and card details are never asked for. A booking on this site is a request and a schedule only — do not pay anyone outside the platform because of it.",
        "Leresta کے لیے کوئی ادائیگی نظام منسلک نہیں، اس لیے یہاں نہ رقم لی جا سکتی ہے نہ دی جا سکتی ہے اور کارڈ کی تفصیلات کبھی نہیں مانگی جاتیں۔ اس سائٹ پر بکنگ صرف درخواست اور وقت ہے — اس کی وجہ سے پلیٹ فارم سے باہر کسی کو رقم نہ دیں۔")}</p>
      <button class="btn btn-ghost btn-sm" type="button" disabled>${t("Pay — opening soon", "ادائیگی — ترتیب باقی ہے")}</button></div>`
  };
  const roleName = (r) => ({ learner: t("Learner", "طالب علم"), guardian: t("Parent / guardian", "والدین / سرپرست"),
    tutor: t("Tutor", "استاد"), institute: t("Institute", "ادارہ"), admin: t("Admin", "ایڈمن"),
    super_admin: t("Super Admin / CEO", "سپر ایڈمن / CEO") }[r] || r || "");
  const isAdminRole = () => ["admin", "super_admin"].includes(S.profile?.role);
  const isSuperAdmin = () => S.profile?.role === "super_admin";
  const hasPerm = (perm) => isAdminRole() || (S.permissions || []).includes(perm);
  const PERMISSIONS = [
    ["add_edit_teacher", t("Add / edit teacher", "استاد شامل / تبدیل کریں")],
    ["verify_teacher", t("Verify teacher documents", "استاد دستاویزات تصدیق کریں")],
    ["approve_tutor", t("Approve tutor", "استاد منظور کریں")],
    ["approve_institute", t("Approve institute", "ادارہ منظور کریں")],
    ["verify_institute", t("Verify institute (badge)", "ادارہ تصدیق (بیج)")],
    ["manage_users", t("Manage users", "صارفین سنبھالیں")],
    ["announcements", t("Announcements", "اعلانات")],
    ["reports", t("Reports", "رپورٹس")],
    ["bookings", t("Bookings", "بکنگز")],
    ["payout_requests", t("Payout requests", "ادائیگی درخواستیں")],
    ["finance_read", t("Finance: view approvals", "مالیات: منظوریاں دیکھیں")],
    ["finance_prepare", t("Finance: prepare proposal", "مالیات: تجویز تیار کریں")],
    ["finance_check", t("Finance: approve / reject", "مالیات: منظور / مسترد کریں")],
    ["finance_execute", t("Finance: record execution", "مالیات: عمل درآمد درج کریں")],
    ["platform_settings", t("Platform settings", "پلیٹ فارم ترتیبات")],
    ["support_tickets", t("Support tickets", "معاونت ٹکٹس")],
    ["credits_grant", t("Grant credits / promotion", "کریڈٹ / پروموشن دیں")],
    ["suspend_users", t("Suspend / unsuspend users", "صارفین suspend / بحال کریں")],
    ["manage_posts", t("Blog posts (daily posting)", "بلاگ پوسٹس (روزانہ پوسٹنگ)")]
  ];
  const isSuspended = () => S.profile?.status === "suspended"
    && (!S.profile.suspended_until || new Date(S.profile.suspended_until) > new Date());
  const suspendedNotice = () => emptyState("shield", t("Suspended", "Suspend شدہ"),
    t("Your Leresta account is suspended", "آپ کا Leresta اکاؤنٹ suspend ہے"),
    `${esc(S.profile?.suspended_reason || "")} ${S.profile?.suspended_until
      ? t("Until", "تک") + " " + esc(when(S.profile.suspended_until)) + "."
      : t("This suspension is permanent unless admin lifts it.", "یہ suspension مستقل ہے جب تک ایڈمن ختم نہ کرے۔")}
     ${t("You cannot send offers, messages or bookings, and your listing is hidden from search. If you think this is a mistake, contact support.",
        "آپ پیشکش، پیغام یا بکنگ نہیں بھیج سکتے، اور آپ کی لسٹنگ تلاش سے چھپی ہے۔ اگر یہ غلطی لگے تو support سے رابطہ کریں۔")}`,
    `<a class="btn btn-primary" href="/support">${t("Contact support", "Support سے رابطہ کریں")}</a>
     <a class="btn btn-ghost" href="/help">${t("Help centre", "مدد مرکز")}</a>`);
  /* Share buttons: WhatsApp, Facebook, X, copy link, native share on mobile.
     The link always opens that exact post/profile page. */
  const shareUrl = (hash) => location.origin + location.pathname + hash;
  const shareHtml = (title, hash) => {
    const url = shareUrl(hash), text = `${title} — Leresta`;
    return `<div class="share-row" aria-label="${t("Share", "Share کریں")}">
      <span class="fn-meta"><b>${t("Share:", "Share کریں:")}</b></span>
      <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer"
        href="https://wa.me/?text=${encodeURIComponent(text + " " + url)}">WhatsApp</a>
      <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer"
        href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}">Facebook</a>
      <a class="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer"
        href="https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}">X</a>
      <button class="btn btn-ghost btn-sm" type="button" data-copy-link="${esc(url)}">${t("Copy link", "لنک نقل کریں")}</button>
      ${typeof navigator !== "undefined" && navigator.share ? `<button class="btn btn-primary btn-sm" type="button" data-native-share data-share-title="${esc(text)}" data-share-url="${esc(url)}">${t("Share…", "Share…")}</button>` : ""}
    </div>`;
  };
  function wireShare(root) {
    $$f("[data-copy-link]", root).forEach((b) => b.onclick = async () => {
      try { await navigator.clipboard.writeText(b.dataset.copyLink);
        b.textContent = t("Link copied", "لنک نقل ہو گیا"); }
      catch { b.textContent = b.dataset.copyLink; } });
    $$f("[data-native-share]", root).forEach((b) => b.onclick = async () => {
      try { await navigator.share({ title: b.dataset.shareTitle, text: b.dataset.shareTitle, url: b.dataset.shareUrl }); }
      catch { /* user cancelled the share sheet */ } });
  }
  const dashRoute = () => isSuperAdmin() ? "ceo" : S.profile?.role === "admin" ? "admin"
    : S.profile?.role === "tutor" ? "tutor/overview"
    : S.profile?.role === "institute" ? "institute/overview" : "learner/overview";
  const profileRoute = () => isSuperAdmin() ? "super-admin" : S.profile?.role === "admin" ? "admin"
    : S.profile?.role === "tutor" ? "tutor/profile"
    : S.profile?.role === "institute" ? "institute/listing" : "learner/profile";
  const when = (iso) => window.LerestaLocale ? window.LerestaLocale.formatDateTime(iso)
    : (iso ? new Date(iso).toLocaleString(lang === "ur" ? "ur-PK" : "en-GB",
      { dateStyle: "medium", timeStyle: "short" }) : "—");
  const money = (rate, currency) => rate == null || rate === "" ? t("Rate not set", "فیس مقرر نہیں")
    : esc(window.LerestaLocale ? window.LerestaLocale.formatCurrency(rate, currency)
      : `${currency || ""} ${rate}`.trim());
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
    S.permissions = S.user ? await api.myPermissions().then((x) => Array.isArray(x) ? x : []).catch(() => []) : [];
  }
  S.ready = refreshSession().catch(() => { S.user = null; S.profile = null; });
  function paintHeroAuth() {
    const el = $f("#hero-auth");
    if (!el || !S.user || !S.profile) return;
    const btn = (href, label, primary) =>
      `<a class="btn ${primary ? "btn-primary" : "btn-outline"} btn-lg" href="/${href}">${label}</a>`;
    el.innerHTML = isSuperAdmin()
      ? btn("admin", t("Admin home", "ایڈمن ہوم"), false)
        + btn("ceo", t("CEO home", "CEO ہوم"), true)
        + btn("super-admin", t("Super Admin home", "سپر ایڈمن ہوم"), false)
      : S.profile.role === "admin"
      ? btn("admin", t("Go to Admin home", "ایڈمن ہوم پر جائیں"), true)
        + btn("search", t("Search tutors", "استاد تلاش کریں"), false)
      : btn(dashRoute(), t("Go to my dashboard", "میرے ڈیش بورڈ پر جائیں"), true)
        + btn("search", t("Search tutors", "استاد تلاش کریں"), false);
  }
  function paintAuth() {
    paintDrawer();
    paintHeroAuth();
    if (!S.user) return;
    const name = esc(S.profile?.display_name || S.user.email || "");
    const html = `<a class="btn btn-ghost btn-sm" href="/${dashRoute()}">${t("Dashboard", "ڈیش بورڈ")}</a>
      <span class="fn-who" title="${name}">${name}</span>
      <button class="btn btn-primary btn-sm" type="button" data-fn-logout>${t("Log out", "لاگ آؤٹ")}</button>`;
    ["#auth-actions"].forEach((sel) => { const el = $f(sel); if (el) el.innerHTML = html; });
    bindLogout();
  }
  function bindLogout() {
    $$f("[data-fn-logout]").forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { await api.logout(); } catch { /* session is dropped locally below either way */ }
      S.user = null; S.profile = null; S.permissions = [];
      if (window.closeDrawer) closeDrawer();
      location.hash = "#/home"; render(false);
    });
  }
  /* Hamburger drawer content for the signed-in role: profile card on top,
     every page of that role, settings, logout. Guest list is in app.js. */
  function paintDrawer() {
    const linksEl = $f("#drawer-links"), profEl = $f("#drawer-profile"),
      authEl = $f("#drawer-auth");
    if (!linksEl || !S.user || !S.profile) return;
    const active = route().page;
    const rows = drawerRows();
    linksEl.innerHTML = rows.map(([pg, ic, l]) =>
      `<a href="/${pg}" data-drawer-page="${pg}" class="${pg === active ? "on" : ""}">${icon(ic, 19)}<span>${l}</span></a>`).join("");
    $$f("a", linksEl).forEach((a) => a.addEventListener("click", () => window.closeDrawer && closeDrawer()));
    const idLine = S.profile.public_id || "";
    profEl.innerHTML = `<a class="drawer-profile" href="/${profileRoute()}">
      ${avatarHtml(S.profile.display_name, S.profile.photo_path || "", 52)}
      <span><b>${esc(S.profile.display_name || S.user.email || "")}</b>
      <small>${esc(roleName(S.profile.role))}${idLine ? " · " + esc(idLine) : ""}</small>
      <small>${t("Open my profile", "میرا پروفائل کھولیں")} →</small></span></a>`;
    profEl.querySelector("a")?.addEventListener("click", () => window.closeDrawer && closeDrawer());
    if (authEl) authEl.innerHTML =
      `<button class="btn btn-primary btn-sm" type="button" data-fn-logout>${t("Log out", "لاگ آؤٹ")}</button>`;
    bindLogout();
  }
  function drawerRows() {
    const pub = [["home", "home", t("Home", "ہوم")],
      ["search", "search", t("Find tutors", "استاد تلاش کریں")],
      ["institutes", "building", t("Institutes", "ادارے")],
      ["jobs", "inbox", t("Jobs", "کام")],
      ["how", "info", t("How it works", "یہ کیسے کام کرتا ہے")],
      ["blog", "doc", t("Blog / Articles", "بلاگ / مضامین")],
      ["help", "flag", t("Help centre", "مدد مرکز")]];
    const mine = navRows().filter(([pg]) => !pub.some(([x]) => x === pg));
    return [...pub, ...mine,
      ["policies", "doc", t("Policies (drafts)", "پالیسیاں (مسودے)")]];
  }
  /* Returns true when the page may continue. */
  function gate(el, roles, permission) {
    if (!api.isConfigured()) { setHtml(el, L.notConfigured()); return false; }
    if (!S.user) { setHtml(el, L.loginFirst()); return false; }
    if (!S.profile) { mountProfileSetup(el); return false; }
    if (isSuspended()) { setHtml(el, suspendedNotice()); return false; }
    if (roles && !roles.includes(S.profile.role)
        && !(permission && (hasPerm(permission)
             || (permission === "verify_teacher" && hasPerm("verify_institute"))
             || (permission === "approve_institute" && hasPerm("verify_institute"))))
        && !(permission === "*" && (S.permissions || []).length)) {
      setHtml(el, emptyState("shield", "", t("This page is for another role", "یہ صفحہ دوسرے کردار کے لیے ہے"),
        `${t("Your account role is", "آپ کے اکاؤنٹ کا کردار ہے")} ${esc(roleName(S.profile.role))}. ${t("The database enforces the same rule, so this is not only hidden in the interface.", "ڈیٹا بیس بھی یہی اصول نافذ کرتا ہے، اس لیے یہ صرف انٹرفیس میں چھپا نہیں ہے۔")}`,
        `<a class="btn btn-primary" href="/${dashRoute()}">${t("My dashboard", "میرا ڈیش بورڈ")}</a>`));
      return false;
    }
    return true;
  }
  function navRows() {
    const r = S.profile?.role;
    /* Every row is its own page/route showing only its own content.
       Desktop/iPad: this side sidebar. Mobile: wrapped links + bottom nav. */
    const rows = isAdminRole()
      ? [["admin", "home", t("Admin home", "ایڈمن ہوم")],
         ...(isSuperAdmin() ? [["ceo", "shield", t("CEO home", "CEO ہوم")],
           ["super-admin", "settings", t("Super Admin home", "سپر ایڈمن ہوم")]] : []),
         ["admin/tutors", "shield", t("Tutor approvals", "استاد منظوریاں")],
         ["admin/institutes", "building", t("Institute approvals", "ادارہ منظوریاں")],
         ["admin/documents", "doc", t("Documents", "دستاویزات")],
         ["admin/bookings", "calendar", t("Bookings", "بکنگز")],
         ["admin/reports", "flag", t("Reports", "رپورٹس")],
         ["admin/announcements", "flag", t("Announcements", "اعلانات")],
         ["admin/posts", "doc", t("Blog posts (daily)", "بلاگ پوسٹس (روزانہ)")],
         ["admin/users", "users", t("Users & roles", "صارفین اور کردار")],
         ...(isSuperAdmin() ? [["admin/roles", "shield", t("CEO Roles & Permissions", "CEO کردار اور اجازتیں")]] : []),
         ["admin/payouts", "wallet", t("Payout requests", "ادائیگی درخواستیں")],
         ["admin/tickets", "inbox", t("Support tickets", "معاونت ٹکٹس")],
         ["admin/settings", "settings", t("Platform settings", "پلیٹ فارم ترتیبات")],
         ["notifications", "inbox", t("Notifications", "اطلاعات")],
         ["settings", "user", t("My settings", "میری ترتیبات")]]
      : r === "tutor"
      ? [["tutor/overview", "home", t("Overview", "جائزہ")],
         ["tutor/profile", "user", t("My tutor profile", "میرا استاد پروفائل")],
         ["tutor/documents", "doc", t("Photo, video & documents", "تصویر، ویڈیو اور دستاویزات")],
         ["tutor/availability", "clock", t("Availability", "دستیابی")],
         ["jobs", "inbox", t("Jobs / requirements", "کام / ضرورتیں")],
         ["tutor/offers", "doc", t("My offers", "میری پیشکشیں")],
         ["bookings", "calendar", t("Bookings", "بکنگز")],
         ["messages", "chat", t("Messages", "پیغامات")],
         ["credits", "wallet", t("Credits", "کریڈٹ")],
         ["pricing", "wallet", t("Points & subscription", "Points اور subscription")],
         ["tutor/earnings", "wallet", t("Earnings & payout", "کمائی اور ادائیگی")],
         ["tutor/analytics", "target", t("Analytics", "اعداد و شمار")],
         ["notifications", "inbox", t("Notifications", "اطلاعات")],
         ["settings", "settings", t("Settings", "ترتیبات")],
         ["support", "flag", t("Support", "معاونت")]]
      : r === "institute"
      ? [["institute/overview", "home", t("Institute overview", "ادارہ جائزہ")],
         ["institute/listing", "building", t("Institute listing", "ادارے کی لسٹنگ")],
         ["institute/teachers", "users", t("Our teachers", "ہمارے اساتذہ")],
         ["institute/documents", "doc", t("Verification documents", "تصدیقی دستاویزات")],
         ["messages", "chat", t("Messages", "پیغامات")],
         ["bookings", "calendar", t("Bookings", "بکنگز")],
         ["pricing", "wallet", t("Points & subscription", "Points اور subscription")],
         ["notifications", "inbox", t("Notifications", "اطلاعات")],
         ["settings", "settings", t("Settings", "ترتیبات")],
         ["support", "flag", t("Support", "معاونت")]]
      : [["learner/overview", "home", t("Overview", "جائزہ")],
         ["learner/profile", "user", t("My profile", "میرا پروفائل")],
         ["search", "search", t("Search tutors", "استاد تلاش کریں")],
         ["institutes", "building", t("Institutes", "ادارے")],
         ["post", "pen", t("Post a requirement", "اپنی ضرورت لکھیں")],
         ["learner/requirements", "inbox", t("My requirements", "میری ضرورتیں")],
         ["learner/offers", "doc", t("Offers received", "موصول پیشکشیں")],
         ["bookings", "calendar", t("Bookings", "بکنگز")],
         ["messages", "chat", t("Messages", "پیغامات")],
         ["learner/favourites", "heart", t("Favourite tutors", "پسندیدہ اساتذہ")],
         ["credits", "wallet", t("Credits", "کریڈٹ")],
         ["pricing", "wallet", t("Points & subscription", "Points اور subscription")],
         ["notifications", "inbox", t("Notifications", "اطلاعات")],
         ["settings", "settings", t("Settings", "ترتیبات")],
         ["support", "flag", t("Support", "معاونت")]];
    /* A non-admin with CEO-assigned permissions also gets the admin pages
       those permissions open (database enforces the same rule). */
    if (!isAdminRole() && (S.permissions || []).length) {
      const permPage = { add_edit_teacher: ["admin/roles-teacher", "users", t("Add / edit teacher", "استاد شامل / تبدیل کریں")],
        verify_teacher: ["admin/documents", "doc", t("Documents", "دستاویزات")],
        approve_tutor: ["admin/tutors", "shield", t("Tutor approvals", "استاد منظوریاں")],
        approve_institute: ["admin/institutes", "building", t("Institute approvals", "ادارہ منظوریاں")],
        verify_institute: ["admin/institutes", "building", t("Institute approvals", "ادارہ منظوریاں")],
        manage_users: ["admin/users", "users", t("Users & roles", "صارفین اور کردار")],
        announcements: ["admin/announcements", "flag", t("Announcements", "اعلانات")],
        reports: ["admin/reports", "flag", t("Reports", "رپورٹس")],
        bookings: ["admin/bookings", "calendar", t("All bookings", "تمام بکنگز")],
        payout_requests: ["admin/payouts", "wallet", t("Payout requests", "ادائیگی درخواستیں")],
        platform_settings: ["admin/settings", "settings", t("Platform settings", "پلیٹ فارم ترتیبات")],
        support_tickets: ["admin/tickets", "inbox", t("Support tickets", "معاونت ٹکٹس")],
        suspend_users: ["admin/users", "users", t("Users — suspend", "صارفین — suspend")],
        manage_posts: ["admin/posts", "doc", t("Blog posts (daily)", "بلاگ پوسٹس (روزانہ)")] };
      const seen = new Set(rows.map(([pg]) => pg));
      (S.permissions || []).forEach((perm) => {
        const row = permPage[perm];
        if (row && !seen.has(row[0])) { rows.push(row); seen.add(row[0]); }
      });
    }
    return rows;
  }
  function nav(active) {
    const rows = navRows();
    return `<aside class="side"><div class="who"><b>${esc(S.profile?.display_name || "")}</b>
      <small>${esc(roleName(S.profile?.role))}</small></div>
      <nav>${rows.map(([pg, ic, l]) => `<a href="/${pg}" class="${pg === active ? "on" : ""}">${icon(ic, 18)} ${l}</a>`).join("")}</nav></aside>`;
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
      `<a class="btn btn-primary" href="/${dashRoute()}">${t("My dashboard", "میرا ڈیش بورڈ")}</a>`));
    setHtml(el, `<div class="form-card" style="max-width:680px;margin:0 auto">
      <h2>${t("Sign up — create your account", "سائن اپ — اپنا اکاؤنٹ بنائیں")}</h2>
      <p class="sub">${t("First tell us who you are: student, tutor, institute, or guardian/parent. A child's learning is managed by a guardian — never enter a child's private contact details. No identity document or card is asked for here.",
        "پہلے بتائیں آپ کون ہیں: طالب علم، استاد، ادارہ، یا سرپرست/والدین۔ بچے کی تعلیم سرپرست کے زیرِ انتظام ہوتی ہے — بچے کی نجی رابطہ تفصیلات کبھی نہ لکھیں۔ یہاں کوئی شناختی دستاویز یا کارڈ نہیں مانگا جاتا۔")}</p>
      <form id="fn-register" novalidate>
        <p class="fn-meta" id="reg-step-label"><b>${t("Step 1 of 2 — who you are + email", "مرحلہ 1 از 2 — آپ کون ہیں + ای میل")}</b></p>
        <div id="reg-step-1">
          <div class="form-grid">${roleCards({})}
          ${field(t("Email *", "ای میل *"), input("email", 'type="email" required autocomplete="email"'))}
          ${field(t("Password * (at least 8 characters)", "پاس ورڈ * (کم از کم 8 حروف)"), input("password", 'type="password" required minlength="8" autocomplete="new-password"'))}
          </div>
          <p class="fn-meta" id="reg-step1-error" role="alert"></p>
          <div class="form-actions"><a class="btn btn-ghost" href="/login">${t("Log in", "لاگ اِن")}</a>
          <button class="btn btn-primary btn-lg" type="button" id="reg-next">${t("Continue", "آگے بڑھیں")} →</button></div>
        </div>
        <div id="reg-step-2" hidden>
          <div class="form-grid">${locationFields({}, { uid: "profile" })}
          ${field(t("Referral code (optional)", "حوالہ کوڈ (اختیاری)"), input("referralCode", 'maxlength="40"'))}
          </div>
          <div class="form-actions"><button class="btn btn-ghost" type="button" id="reg-back">← ${t("Back", "واپس")}</button>
          <button class="btn btn-primary btn-lg" type="submit">${t("Create my account", "میرا اکاؤنٹ بنائیں")}</button></div>
        </div>
        <p class="fn-meta">${t("Already have an account?", "پہلے سے اکاؤنٹ ہے؟")} <a href="/login"><b>${t("Log in", "لاگ اِن")}</b></a></p></form></div>`);
    const regForm = $f("#fn-register", el);
    const showStep = (n) => {
      $f("#reg-step-1", el).hidden = n !== 1;
      $f("#reg-step-2", el).hidden = n !== 2;
      $f("#reg-step-label", el).innerHTML = "<b>" + (n === 1
        ? t("Step 1 of 2 — who you are + email", "مرحلہ 1 از 2 — آپ کون ہیں + ای میل")
        : t("Step 2 of 2 — where you are (contact stays private)", "مرحلہ 2 از 2 — آپ کہاں ہیں (رابطہ نجی رہتا ہے)")) + "</b>";
    };
    $f("#reg-next", el).onclick = () => {
      const email = regForm.elements.email, pw = regForm.elements.password;
      const err = $f("#reg-step1-error", el);
      if (!email.value.trim() || !email.checkValidity()) { err.textContent = t("Please write a correct email address.", "براہ کرم درست ای میل لکھیں۔"); email.focus(); return; }
      if (!pw.value || pw.value.length < 8) { err.textContent = t("Password must be at least 8 characters.", "پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے۔"); pw.focus(); return; }
      err.textContent = ""; showStep(2);
    };
    $f("#reg-back", el).onclick = () => showStep(1);
    wireGeo(el);
    onSubmit($f("#fn-register", el), async (f) => {
      const missing = ["countryCode", "city", "displayName", "contactNumber"]
        .filter((k) => !String(f.get(k) || "").trim());
      if (missing.length) throw new Error(t("Please complete country, city, your name and contact number (step 2).",
        "براہ کرم ملک، شہر، اپنا نام اور رابطہ نمبر مکمل کریں (مرحلہ 2)۔"));
      const v = { ...Object.fromEntries(f), ...geoFromForm(f) };
      const out = await api.register(v);
      if (out.needsEmailConfirmation) {
        setHtml(el, emptyState("chat", "", t("Check your email", "اپنی ای میل دیکھیں"),
          t("If this email can be registered, a confirmation link is on its way. Confirm it, then log in — your role and profile details are saved with the account and the profile is created on first log in.",
            "اگر یہ ای میل رجسٹر ہو سکتی ہے تو تصدیقی لنک بھیجا جا رہا ہے۔ اس کی تصدیق کریں، پھر لاگ اِن کریں — آپ کا کردار اور پروفائل تفصیلات اکاؤنٹ کے ساتھ محفوظ ہیں اور پروفائل پہلے لاگ اِن پر بنے گا۔"),
          `<a class="btn btn-primary" href="/login">${t("Log in", "لاگ اِن")}</a>`));
        return;
      }
      S.user = out.user; S.profile = out.profile;
      location.hash = "#/" + dashRoute(); render(false);
    });
  }
  /* Login MFA challenge: only ever shown when Supabase reports aal1 with
     nextLevel aal2 (a verified factor exists), for tutor/institute/staff
     roles. Users without a factor are never gated. */
  function mountMfaChallenge(el, onSuccess) {
    setHtml(el, `<div class="form-card" style="max-width:520px;margin:0 auto">
      <h2>${t("Authenticator check", "Authenticator جانچ")}</h2><div id="fn-mfa-challenge"></div></div>`);
    mfa.mountChallenge($f("#fn-mfa-challenge", el), {
      onSuccess,
      onSignOut: async () => {
        try { await api.logout(); } catch { /* drop local state either way */ }
        S.user = null; S.profile = null; S.permissions = [];
        location.hash = "#/login"; render(false);
      } });
  }
  async function mountLogin(el) {
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    if (S.user && S.profile) return setHtml(el, emptyState("user", "", t("You are already logged in", "آپ پہلے سے لاگ اِن ہیں"), "",
      `<a class="btn btn-primary" href="/${dashRoute()}">${t("My dashboard", "میرا ڈیش بورڈ")}</a>`));
    if (S.user) return mountProfileSetup(el);
    setHtml(el, `<div class="form-card" style="max-width:520px;margin:0 auto">
      <h2>${t("Log in", "لاگ اِن")}</h2><p class="sub">${t("Use the email and password of your Leresta account.", "اپنے Leresta اکاؤنٹ کی ای میل اور پاس ورڈ استعمال کریں۔")}</p>
      <form id="fn-login"><div class="form-grid">
        ${field(t("Email *", "ای میل *"), input("email", 'type="email" required autocomplete="email"'), true)}
        ${field(t("Password *", "پاس ورڈ *"), input("password", 'type="password" required autocomplete="current-password"'), true)}
      </div>
      <p style="margin:12px 0"><button class="btn btn-ghost btn-sm" type="button" id="fn-forgot-toggle">${t("Forgot password?", "پاس ورڈ بھول گئے؟")}</button></p>
      <div class="form-actions"><a class="btn btn-outline" href="/register">${t("Sign up", "سائن اپ")}</a>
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
      S.permissions = await api.myPermissions().then((x) => Array.isArray(x) ? x : []).catch(() => []);
      if (!S.profile) return mountProfileSetup(el);
      if (mfa && mfaEligible() && await mfa.needsChallenge())
        return mountMfaChallenge(el, () => { location.hash = "#/" + dashRoute(); render(false); });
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
  const initials = (name) => String(name || "T").trim().split(/\s+/).slice(0, 2)
    .map((x) => x[0] || "").join("").toUpperCase() || "T";
  const avatarHtml = (name, photoPath, size = 72) => photoPath
    ? `<img src="${esc(api.publicFileUrl("tuvio-tutor-photos", photoPath))}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover">`
    : `<span class="avatar-initials" style="width:${size}px;height:${size}px" aria-hidden="true">${esc(initials(name))}</span>`;
  const publicIdPill = (id) => id
    ? `<span class="public-id" dir="ltr" title="${t("Leresta ID number — search by this number", "Leresta ID نمبر — اس نمبر سے تلاش کریں")}">${icon("card", 15)} ${esc(id)}</span>` : "";
  const legacyTutorCard = (tu) => `<div class="card fn-tutor">
    <div class="fn-card-top">${avatarHtml(tu.displayName, tu.photoPath)}
      <div>${publicIdPill(tu.publicId)}
      <h3><a href="/tutor/${encodeURIComponent(tu.publicId || tu.id)}">${esc(tu.displayName || t("Tutor profile", "استاد پروفائل"))}</a>${tu.verifiedBadge ? ` <span class="status-pill verified-pill" title="${t("Identity and qualification both checked", "شناخت اور قابلیت دونوں جانچی گئیں")}">✓ ${t("Verified", "تصدیق شدہ")}</span>` : ""}${tu.isPromoted ? ` <span class="status-pill featured-pill">★ ${t("Featured — sponsored", "Featured — اشتہاری")}</span>` : ""}${tu.isPremium ? ` <span class="status-pill" title="Paid plan — does not change search order">Premium (paid plan)</span>` : ""}</h3>
      <p class="fn-meta">${esc([tu.city, tu.country].filter(Boolean).join(", "))}</p></div></div>
    <p>${esc(tu.headline || "")}</p>
    <div class="chips">${tu.subjects.map((x) => `<span class="chip">${esc(x.name)}${x.level ? " · " + esc(labelOf(LEVELS, x.level)) : ""}</span>`).join("")}</div>
    <p class="fn-meta">${[tu.languages.map((l) => l.name).filter(Boolean).join(", "),
      tu.timezone,
      (tu.teachingModes || []).map(modeLabel).join(", "),
      tu.experienceYears != null ? tu.experienceYears + " " + t("years experience", "سال تجربہ") : "",
      tu.trialOffered ? t("Trial lesson offered (tutor decides terms)", "آزمائشی سبق دستیاب (شرائط استاد طے کرے گا)") : "",
      tu.completedLessons ? tu.completedLessons + " " + t("completed lessons", "مکمل اسباق") : "0 " + t("completed lessons", "مکمل اسباق")].filter(Boolean).map(esc).join(" · ")}</p>
    ${checkLabels(tu).map((c) => `<p class="fn-check">${icon("check", 15)} ${esc(c)}</p>`).join("")}
    <p class="fn-meta">${tu.reviewCount > 0 && tu.averageRating != null
      ? `${t("Rating", "ریٹنگ")} ${esc(Number(tu.averageRating).toFixed(1))} · ${esc(tu.reviewCount)} ${t("reviews from completed lessons", "مکمل اسباق سے رائے")}`
      : t("No reviews yet", "ابھی کوئی رائے نہیں")}</p>
    <p class="fn-price"><b>${money(tu.hourlyRate, tu.currency)}</b> <small>/ ${esc(tu.feePeriod || "hour")}${tu.feePeriod === "hour" || !tu.feePeriod ? " · " + esc(tu.lessonMinutes) + " " + t("minutes", "منٹ") : ""}</small></p>
    <a class="btn btn-primary btn-sm" href="/tutor/${encodeURIComponent(tu.publicId || tu.id)}">${t("Open teacher ID / profile", "استاد ID / پروفائل کھولیں")}</a></div>`;
  const tutorCard = (tu) => window.LerestaTutorCard ? window.LerestaTutorCard.directoryCard(tu) : legacyTutorCard(tu);
  const noTutors = () => emptyState("search", "", t("No approved tutor profiles match", "کوئی منظور شدہ استاد پروفائل میل نہیں کھاتا"),
    t("Only real profiles that passed review are listed, so this list can honestly be empty. Post a requirement instead and tutors can respond with offers.",
      "صرف جائزے سے گزرے اصل پروفائلز درج ہوتے ہیں، اس لیے یہ فہرست سچائی سے خالی ہو سکتی ہے۔ اس کے بجائے ضرورت لکھیں اور اساتذہ پیشکش بھیج سکیں گے۔"),
    `<a class="btn btn-primary" href="/post">${t("Post a requirement", "اپنی ضرورت لکھیں")}</a>`);
  async function mountHomePosts() {
    const el = $f("#home-posts"); if (!el || !api.isConfigured()) return;
    try {
      const posts = await api.blogPosts(3);
      setHtml(el, posts.length ? `<div class="grid grid-3">${posts.map(postCard).join("")}</div>
        <p style="margin-top:24px"><a class="btn btn-ghost" href="/blog">${t("All articles", "تمام مضامین")}</a></p>`
        : `<p class="lead">${t("Articles are coming soon.", "مضامین جلد آ رہے ہیں۔")}</p>`);
    } catch { setHtml(el, ""); }
  }
  async function mountHomeTutors() {
    mountHomePosts();
    const el = $f("#home-tutors"); if (!el) return;
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    setHtml(el, `<p class="lead">${L.loading()}</p>`);
    try {
      const rows = await api.publicTutors();
      setHtml(el, rows.length ? `<div class="grid grid-4">${[...rows].slice(0, 4).map(tutorCard).join("")}</div>
        <p style="margin-top:24px"><a class="btn btn-ghost" href="/tutors">${t("All tutors", "تمام اساتذہ")}</a></p>` : noTutors());
    } catch (e) { setHtml(el, L.error(e)); }
  }
  async function mountTutors(el) {
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    const rows = await api.publicTutors();
    const pubPricing = await api.publicPricing().catch(() => ({}));
    const homeOpen = pubPricing.home_tuition_enabled === true;
    const wantMode = route().q.get("mode") || "";
    const extra = { q: route().q.get("q") || "", mode: (wantMode === "home" && !homeOpen) ? "online" : wantMode, city: "", gender: "", minExperience: "", minRating: "", verifiedOnly: false, trialOnly: false, sort: "relevance" };
    const bar = document.createElement("div");
    bar.className = "fn-extra-filters";
    bar.innerHTML = `<div class="form-grid">
      ${field(t("Teaching mode", "پڑھانے کا طریقہ"), sel("x-mode", [["", t("All modes", "تمام طریقے")], ["online", modeLabel("online")], ["assignment", modeLabel("assignment")]]))}
      ${field(t("City", "شہر"), input("x-city", 'autocomplete="off"'))}
      ${field(t("Tutor gender", "استاد کی جنس"), sel("x-gender", [["", t("Any", "کوئی بھی")], ["female", t("Female", "خاتون")], ["male", t("Male", "مرد")]]))}
      ${field(t("Min. experience (years)", "کم از کم تجربہ (سال)"), input("x-exp", 'type="number" min="0"'))}
      ${field(t("Min. rating", "کم از کم ریٹنگ"), sel("x-rating", [["", t("Any", "کوئی بھی")], ["3", "3+"], ["4", "4+"], ["4.5", "4.5+"]]))}
      ${field(t("Sort by", "ترتیب"), sel("x-sort", [["relevance", t("Best match", "بہترین مطابقت")], ["premium", t("Premium first (paid plan)", "Premium پہلے (ادائیگی والا پلان)")], ["rating", t("Highest rating", "سب سے زیادہ ریٹنگ")], ["price-low", t("Fee low to high", "فیس کم سے زیادہ")], ["experience", t("Most experience", "سب سے زیادہ تجربہ")], ["newest", t("Newest tutors", "نئے اساتذہ")]]))}
      <label class="check"><input type="checkbox" name="x-verified"> <span>${t("Verified badge only", "صرف تصدیق شدہ بیج")}</span></label>
      <label class="check"><input type="checkbox" name="x-trial"> <span>${t("Trial lesson offered", "آزمائشی سبق دستیاب")}</span></label>
    </div>`;
    ($f("#more-filters-extra") || el.parentElement)?.appendChild(bar);
    if (extra.mode) {
      const selEl = bar.querySelector('[name="x-mode"]'); if (selEl) selEl.value = extra.mode;
      $$f("[data-mode-chip]").forEach((c) => c.classList.toggle("on", c.dataset.modeChip === extra.mode));
    }
    if (!homeOpen) {
      $$f('[data-mode-chip="home"]').forEach((chip) => {
        chip.disabled = true; chip.classList.remove("on");
        chip.title = t("Home tuition is not open yet", "گھر پر ٹیوشن ابھی کھلی نہیں");
        if (!/not open|ابھی نہیں/.test(chip.textContent))
          chip.innerHTML = esc(modeLabel("home")) + ` <small>${t("not open yet", "ابھی نہیں")}</small>`;
      });
      const homeOpt = bar.querySelector('option[value="home"]'); if (homeOpt) homeOpt.disabled = true;
    }
    const moreBtn = $f("#more-filters-btn"), morePanel = $f("#more-filters");
    if (moreBtn && morePanel) moreBtn.onclick = () => {
      const open = morePanel.hidden;
      morePanel.hidden = !open;
      moreBtn.setAttribute("aria-expanded", String(open));
      moreBtn.textContent = open ? t("Hide filters", "فلٹرز چھپائیں") + " ▴"
        : t("More filters", "مزید فلٹرز") + " ▾";
    };
    $$f("[data-mode-chip]").forEach((chip) => chip.onclick = () => {
      const selEl = bar.querySelector('[name="x-mode"]');
      if (selEl) selEl.value = chip.dataset.modeChip;
      $$f("[data-mode-chip]").forEach((c) =>
        c.classList.toggle("on", c === chip));
      paint();
    });
    const qInput = $f("#x-q");
    if (qInput) { qInput.value = extra.q; qInput.addEventListener("input", () => paint()); }
    const paint = () => {
      extra.q = $f("#x-q")?.value ?? extra.q;
      extra.mode = bar.querySelector('[name="x-mode"]')?.value || "";
      extra.city = bar.querySelector('[name="x-city"]')?.value || "";
      extra.gender = bar.querySelector('[name="x-gender"]')?.value || "";
      extra.minExperience = bar.querySelector('[name="x-exp"]')?.value || "";
      extra.minRating = bar.querySelector('[name="x-rating"]')?.value || "";
      extra.verifiedOnly = Boolean(bar.querySelector('[name="x-verified"]')?.checked);
      extra.trialOnly = Boolean(bar.querySelector('[name="x-trial"]')?.checked);
      extra.sort = bar.querySelector('[name="x-sort"]')?.value || "relevance";
      let out = TuvioAPI.filterTutors(rows, { ...TF, ...extra });
      /* Paid status never buys rank: relevance = verified, rating, experience.
         Premium weight applies only when the user explicitly picks that sort. */
      out = [...out].sort((a, b) => (
        extra.sort === "rating" ? (Number(b.averageRating || 0) - Number(a.averageRating || 0))
        : extra.sort === "price-low" ? ((a.hourlyRate ?? 1e9) - (b.hourlyRate ?? 1e9))
        : extra.sort === "experience" ? ((b.experienceYears || 0) - (a.experienceYears || 0))
        : extra.sort === "newest" ? String(b.raw?.created_at || "").localeCompare(String(a.raw?.created_at || ""))
        : extra.sort === "premium" ? (Number(b.isPremium) - Number(a.isPremium)) || (Number(b.averageRating || 0) - Number(a.averageRating || 0))
        : (Number(Boolean(b.verifiedBadge)) - Number(Boolean(a.verifiedBadge)))
          || (Number(b.averageRating || 0) - Number(a.averageRating || 0))
          || ((b.experienceYears || 0) - (a.experienceYears || 0))));
      const chipRows = [
        ...(extra.q ? [["q", extra.q]] : []),
        ...(extra.mode ? [["mode", modeLabel(extra.mode)]] : []),
        ...(TF.subjects || []).map((x) => ["subject:" + x, x]),
        ...(TF.languages || []).map((x) => ["language:" + x, x]),
        ...(TF.countries || []).map((x) => ["country:" + x, x]),
        ...(extra.city ? [["city", extra.city]] : []),
        ...(extra.gender ? [["gender", extra.gender]] : []),
        ...(extra.minExperience ? [["exp", extra.minExperience + "+ " + t("years", "سال")]] : []),
        ...(extra.minRating ? [["rating", extra.minRating + "★+"]] : []),
        ...(extra.verifiedOnly ? [["verified", t("Verified only", "صرف Verified")]] : []),
        ...(extra.trialOnly ? [["trial", t("Trial offered", "آزمائشی سبق")]] : []),
        ...(TF.budget ? [["budget", "≤ " + TF.budget + " " + (TF.currency || "")]] : [])
      ];
      const chipsEl = $f("#filter-chips");
      if (chipsEl) {
        chipsEl.innerHTML = chipRows.length
          ? chipRows.map(([k, l]) => `<span class="chip">${esc(l)}<button type="button" data-clear-chip="${esc(k)}" aria-label="${t("Remove filter", "فلٹر ہٹائیں")}: ${esc(l)}">×</button></span>`).join("")
            + `<button type="button" class="chip chip-clear" data-clear-all>${t("Clear all", "سب صاف کریں")}</button>`
          : "";
        const clearOne = (k) => {
          if (k === "q" && qInput) qInput.value = "";
          else if (k === "mode") { const s2 = bar.querySelector('[name="x-mode"]'); if (s2) s2.value = "";
            $$f("[data-mode-chip]").forEach((c) => c.classList.toggle("on", !c.dataset.modeChip)); }
          else if (k.startsWith("subject:")) TF.subjects = TF.subjects.filter((x) => x !== k.slice(8));
          else if (k.startsWith("language:")) TF.languages = TF.languages.filter((x) => x !== k.slice(9));
          else if (k.startsWith("country:")) TF.countries = TF.countries.filter((x) => x !== k.slice(8));
          else if (k === "city") { const n = bar.querySelector('[name="x-city"]'); if (n) n.value = ""; }
          else if (k === "gender") { const n = bar.querySelector('[name="x-gender"]'); if (n) n.value = ""; }
          else if (k === "exp") { const n = bar.querySelector('[name="x-exp"]'); if (n) n.value = ""; }
          else if (k === "rating") { const n = bar.querySelector('[name="x-rating"]'); if (n) n.value = ""; }
          else if (k === "verified") { const n = bar.querySelector('[name="x-verified"]'); if (n) n.checked = false; }
          else if (k === "trial") { const n = bar.querySelector('[name="x-trial"]'); if (n) n.checked = false; }
          else if (k === "budget") { TF.budget = ""; const n = $f("#f-budget"); if (n) n.value = ""; }
          $$f("[data-filter-check]").forEach((c) => {
            const list = c.dataset.filterCheck === "subjects" ? TF.subjects
              : c.dataset.filterCheck === "languages" ? TF.languages : TF.countries;
            c.checked = (list || []).includes(c.value);
          });
          paint();
        };
        $$f("[data-clear-chip]", chipsEl).forEach((b) => b.onclick = () => clearOne(b.dataset.clearChip));
        const clearAllBtn = $f("[data-clear-all]", chipsEl);
        if (clearAllBtn) clearAllBtn.onclick = () => { const r = $f("[data-reset-tutors]"); if (r) r.click(); else render(false); };
      }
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

  /* Shareable public page meta (SEO/social): title + description follow
     the tutor/institute being viewed; canonical stays the listing link. */
  function setShareMeta(title, description, hash) {
    document.title = title + " — Leresta";
    const set = (sel, attr, val) => { const el = document.querySelector(sel);
      if (el) el.setAttribute(attr, val); };
    set('meta[name="description"]', "content", description);
    set('meta[property="og:title"]', "content", title + " — Leresta");
    set('meta[property="og:description"]', "content", description);
    const url = location.origin + location.pathname + hash;
    set('meta[property="og:url"]', "content", url);
    set('link[rel="canonical"]', "href", url);
  }

  async function mountTutorDetail(el) {
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    const tu = await api.publicTutor(route().param || route().q.get("id") || "");
    if (!tu) return setHtml(el, emptyState("search", "", t("This profile is not published", "یہ پروفائل شائع نہیں ہے"),
      t("It may not exist, or it has not been approved. Unapproved profiles are never shown.", "ہو سکتا ہے یہ موجود نہ ہو، یا منظور نہ ہوا ہو۔ غیر منظور شدہ پروفائلز کبھی نہیں دکھائے جاتے۔"),
      `<a class="btn btn-primary" href="/tutors">${t("Find tutors", "استاد تلاش کریں")}</a>`));
    let reviews = null;
    try { reviews = await api.tutorReviews(tu.id); } catch { reviews = null; }
    api.recordProfileView(tu.id);
    let isFav = false, isBlocked = false;
    if (S.user) {
      try { isFav = (await api.myFavourites(S.user.id)).some((x) => String(x.tutor_id) === String(tu.id)); } catch { /* optional */ }
      try { isBlocked = (await api.myBlocks(S.user.id)).some((x) => String(x.blocked_id) === String(tu.id)); } catch { /* optional */ }
    }
    setShareMeta(`${tu.displayName || "Tutor"} (${tu.publicId || ""}) — ${tu.subjects.map((x) => x.name).join(", ")}`,
      tu.headline || tu.bio || "Tutor profile on Leresta", "/tutor/" + encodeURIComponent(tu.publicId || tu.id));
    const similar = (await api.publicTutors().catch(() => []))
      .filter((x) => String(x.id) !== String(tu.id) && x.subjects.some((s) => tu.subjects.some((y) => y.name === s.name))).slice(0, 3);
    const days = [t("Sunday","اتوار"),t("Monday","پیر"),t("Tuesday","منگل"),t("Wednesday","بدھ"),t("Thursday","جمعرات"),t("Friday","جمعہ"),t("Saturday","ہفتہ")];
    const canBook = S.user && ["learner", "guardian"].includes(S.profile?.role);
    setHtml(el, `<div class="split" style="align-items:start"><div>
      <div class="list-card">
      <div class="fn-card-top">${avatarHtml(tu.displayName, tu.photoPath, 112)}
        <div>${publicIdPill(tu.publicId)}
        <h3 style="font-size:1.6rem">${esc(tu.displayName || t("Tutor profile", "استاد پروفائل"))}${tu.verifiedBadge ? ` <span class="status-pill verified-pill">✓ ${t("Verified", "تصدیق شدہ")}</span>` : ""}${tu.isPromoted ? ` <span class="status-pill featured-pill">★ ${t("Featured — sponsored", "Featured — اشتہاری")}</span>` : ""}${tu.isPremium ? ` <span class="status-pill" title="Paid plan — does not change search order">Premium (paid plan)</span>` : ""}</h3>
        <p class="fn-meta"><b>${t("From", "کہاں سے ہیں")}:</b> ${esc([tu.city, tu.country].filter(Boolean).join(", ") || "—")}${tu.timezone ? " · " + esc(tu.timezone) : ""}</p>
        <p class="fn-meta">${tu.reviewCount > 0 && tu.averageRating != null
          ? `${t("Rating", "ریٹنگ")} ${esc(Number(tu.averageRating).toFixed(1))} · ${esc(tu.reviewCount)} ${t("reviews", "رائے")}`
          : t("No reviews yet", "ابھی کوئی رائے نہیں")} · ${esc(tu.completedLessons || 0)} ${t("completed lessons", "مکمل اسباق")}</p>
        </div></div>
      <h4>${t("Intro", "تعارف")}</h4><p><b>${esc(tu.headline || "")}</b></p>
      <h4>${t("About / bio", "اپنے بارے میں / Bio")}</h4><p>${esc(tu.bio || t("This tutor has not written a bio yet.", "اس استاد نے ابھی bio نہیں لکھا۔"))}</p>
      <h4>${t("What this teacher has done", "اس استاد نے کیا کیا ہے")}</h4>
      <p>${esc([tu.experienceYears != null ? tu.experienceYears + " " + t("years teaching experience", "سال تدریسی تجربہ") : "",
        tu.experienceText || "", tu.educationText ? t("Education", "تعلیم") + ": " + tu.educationText : ""]
        .filter(Boolean).join(" · ") || t("Experience and education are not listed yet.", "تجربہ اور تعلیم ابھی درج نہیں۔"))}</p>
      ${tu.introVideoPath ? `<p class="fn-meta">${t("Intro video uploaded — sign in as a learner/guardian to watch it in the app.", "تعارفی ویڈیو اپ لوڈ ہے — دیکھنے کے لیے طالب علم/سرپرست کے طور پر لاگ اِن کریں۔")}</p>` : ""}
      <div class="fn-actions">
        ${canBook ? `<button class="btn btn-primary btn-sm" type="button" data-contact>${t("Message", "پیغام بھیجیں")}</button>
        <a class="btn btn-primary btn-sm" href="/tutor/${encodeURIComponent(tu.publicId || tu.id)}" data-book-jump>${t("Book a lesson", "سبق بک کریں")}</a>`
        : `<a class="btn btn-primary btn-sm" href="/login">${t("Log in to message / book", "پیغام / بکنگ کے لیے لاگ اِن کریں")}</a>`}
        ${S.user && String(S.user.id) !== String(tu.id) ? `
        <button class="btn btn-ghost btn-sm" type="button" data-fav="${isFav ? "0" : "1"}">${isFav ? t("Remove favourite", "پسندیدہ سے ہٹائیں") : t("Favourite", "پسندیدہ")}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-report>${t("Report", "رپورٹ")}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-block="${isBlocked ? "0" : "1"}">${isBlocked ? t("Unblock", "بلاک ہٹائیں") : t("Block", "بلاک کریں")}</button>` : ""}
      </div>
      ${shareHtml(`${tu.displayName || "Tutor"} (${tu.publicId || ""})`, "/tutor/" + encodeURIComponent(tu.publicId || tu.id))}
      <p class="fn-meta">${t("Phone number and identity documents are never shown on this page. Contact stays within Leresta messages.",
        "فون نمبر اور شناختی دستاویزات اس صفحے پر کبھی نہیں دکھائے جاتے۔ رابطہ Leresta پیغامات کے اندر رہتا ہے۔")}</p>
      <dl class="kv">
        <div><dt>${t("Teacher ID", "استاد ID")}</dt><dd dir="ltr"><b>${esc(tu.publicId || "—")}</b></dd></div>
        <div><dt>${t("From (country / city)", "کہاں سے ہیں (ملک / شہر)")}</dt><dd>${esc([tu.country, tu.city].filter(Boolean).join(" · ") || "—")}</dd></div>
        <div><dt>${t("Subjects", "مضامین")}</dt><dd>${tu.subjects.map((s) => esc(s.name) + (s.level ? " · " + esc(labelOf(LEVELS, s.level)) : "")).join(", ") || "—"}</dd></div>
        <div><dt>${t("Lesson languages", "سبق کی زبانیں")}</dt><dd>${tu.languages.map((l) => esc(l.name)).join(", ") || "—"}</dd></div>
        <div><dt>${t("Rate", "فیس")}</dt><dd>${money(tu.hourlyRate, tu.currency)} / ${esc(tu.feePeriod || "hour")} · ${esc(tu.lessonMinutes)} ${t("minutes", "منٹ")}</dd></div>
        <div><dt>${t("Teaching mode / city", "پڑھانے کا طریقہ / شہر")}</dt><dd>${esc([(tu.teachingModes || []).map(modeLabel).join(", "), [tu.city, tu.country].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || "—")}</dd></div>
        <div><dt>${t("Experience", "تجربہ")}</dt><dd>${tu.experienceYears != null ? esc(tu.experienceYears) + " " + t("years", "سال") : "—"}${tu.experienceText ? "<br>" + esc(tu.experienceText) : ""}</dd></div>
        <div><dt>${t("Education", "تعلیم")}</dt><dd>${esc(tu.educationText || "—")}</dd></div>
        <div><dt>${t("Age groups / lesson types", "عمر کے گروپ / سبق کی اقسام")}</dt><dd>${esc([tu.ageGroups, tu.lessonTypes].filter(Boolean).join(" · ") || "—")}</dd></div>
        <div><dt>${t("Completed lessons / profile views", "مکمل اسباق / پروفائل دیکھے گئے")}</dt><dd>${esc(tu.completedLessons || 0)} / ${esc(tu.profileViews || 0)}</dd></div>
        <div><dt>${t("Countries taught / time zone", "جن ممالک کے طلبہ کو پڑھاتے ہیں / ٹائم زون")}</dt><dd>${esc([(tu.countries?.length ? tu.countries.join(", ") : tu.country), tu.timezone].filter(Boolean).join(" · ") || "—")}</dd></div>
        <div><dt>${t("Trial lesson", "آزمائشی سبق")}</dt><dd>${tu.trialOffered
          ? t("Offered by this tutor (terms agreed with the tutor; no free-trial promise by Leresta)", "یہ استاد دیتا ہے (شرائط استاد سے طے ہوں گی؛ Leresta مفت آزمائش کا وعدہ نہیں کرتا)")
          : t("Not offered on this profile", "اس پروفائل پر دستیاب نہیں")}</dd></div>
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
      ${canBook ? `<div class="form-card" id="fn-book-box"><h2>${t("Request a lesson", "سبق کی درخواست")}</h2>
        <p class="sub">${t("The tutor accepts or declines. No money is taken: payments are not set up yet, and no trial lesson is promised.",
          "استاد قبول یا انکار کرے گا۔ کوئی رقم نہیں لی جاتی: ادائیگیاں ابھی ترتیب نہیں دی گئیں، اور آزمائشی سبق کا کوئی وعدہ نہیں۔")}</p>
        <form id="fn-book"><div class="form-grid">
          ${field(t("Subject *", "مضمون *"), input("subjectText", `required maxlength="120" value="${esc(tu.subjects[0]?.name || "")}"`), true)}
          ${field(t("Start (your local time) *", "آغاز (آپ کا مقامی وقت) *"), input("starts", 'type="datetime-local" required'), true)}
          ${field(t("Minutes", "منٹ"), input("lessonMinutes", `type="number" min="15" max="240" step="15" value="${esc(tu.lessonMinutes)}"`))}
          ${field(t("Your time zone", "آپ کا ٹائم زون"), input("timezone", `value="${esc(S.profile.timezone || tz())}"`))}
          ${field(t("Class provider", "کلاس کا ذریعہ"), sel("classProvider", [["zoom","Zoom"],["meet","Google Meet"],["builtin", t("Leresta classroom (coming soon)", "Leresta کلاس روم (opening soon)")]]))}
          <label class="check"><input type="checkbox" name="recordingConsent" value="1"> <span>${t("I consent to lesson recording (default OFF; recording only with consent)", "میں سبق ریکارڈنگ کی اجازت دیتا ہوں (default بند؛ صرف اجازت سے)")}</span></label>
        </div><div class="form-actions"><button class="btn btn-primary" type="submit">${t("Send booking request", "بکنگ درخواست بھیجیں")}</button></div></form></div>`
      : S.user ? `<p class="note">${t("Booking requests are sent from a learner or guardian account.", "بکنگ درخواستیں طالب علم یا سرپرست اکاؤنٹ سے بھیجی جاتی ہیں۔")}</p>`
      : L.loginFirst()}
      <div style="margin-top:20px">${L.payment()}</div>
    </div></div>
    ${similar.length ? `<h2 style="margin-top:28px">${t("Similar tutors", "ملتے جلتے اساتذہ")}</h2><div class="grid grid-3">${similar.map(tutorCard).join("")}</div>` : ""}`);
    const favBtn = $f("[data-fav]", el);
    if (favBtn) favBtn.onclick = async () => { favBtn.disabled = true;
      try { await api.toggleFavourite(S.user.id, tu.id, favBtn.dataset.fav === "1"); render(false); }
      catch (e) { favBtn.insertAdjacentHTML("afterend", L.error(e)); favBtn.disabled = false; } };
    wireShare(el);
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
    const bookJump = $f("[data-book-jump]", el);
    if (bookJump) bookJump.onclick = (e) => { e.preventDefault();
      $f("#fn-book-box", el)?.scrollIntoView({ behavior: "smooth", block: "start" }); };
    const contactBtn = $f("[data-contact]", el);
    if (contactBtn) contactBtn.onclick = async () => { contactBtn.disabled = true;
      try { const c = await api.directConversation(S.user.id, tu.id);
        location.hash = "#/messages?conversation=" + encodeURIComponent(c.id); }
      catch (e) { contactBtn.insertAdjacentHTML("afterend", L.error(e)); contactBtn.disabled = false; } };
    onSubmit($f("#fn-book", el), async (f) => {
      await api.directBooking(S.user.id, tu, { subjectText: f.get("subjectText"),
        startsAt: new Date(f.get("starts")).toISOString(), lessonMinutes: f.get("lessonMinutes"),
        timezone: f.get("timezone"), classProvider: f.get("classProvider"),
        recordingConsent: f.get("recordingConsent") === "1" });
      S.flash = t("Booking request saved. The tutor still has to accept it; no payment was taken.",
        "بکنگ درخواست محفوظ ہو گئی۔ استاد نے ابھی قبول کرنا ہے؛ کوئی ادائیگی نہیں لی گئی۔");
      location.hash = "#/bookings";
    });
  }
  const instituteCard = (i, teacherCount) => `<div class="card fn-tutor">
    <div class="fn-card-top"><span class="avatar-initials" style="width:72px;height:72px" aria-hidden="true">${icon("building", 30)}</span>
      <div>${publicIdPill(i.public_id)}
      <h3><a href="/institute/${encodeURIComponent(i.public_id || i.id)}">${esc(i.name)}</a>${i.verified ? ` <span class="status-pill verified-pill" title="${t("Documents checked by admin", "ایڈمن نے دستاویزات جانچیں")}">✓ ${t("Verified", "تصدیق شدہ")}</span>` : ""}${i.promoted_until && new Date(i.promoted_until) > new Date() ? ` <span class="status-pill featured-pill">★ ${t("Featured — sponsored", "Featured — اشتہاری")}</span>` : ""}</h3>
      <p class="fn-meta">${esc([i.city, i.country].filter(Boolean).join(", "))}</p></div></div>
    <p>${esc(i.description || "")}</p>
    ${(i.subjects || []).length ? `<div class="chips">${i.subjects.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}</div>` : ""}
    <p class="fn-meta">${esc([(i.languages || []).join(", "),
      (i.teaching_modes || []).map(modeLabel).join(" · "), i.timezone,
      teacherCount != null ? teacherCount + " " + t("teachers listed", "اساتذہ درج") : ""].filter(Boolean).join(" · "))}</p>
    <a class="btn btn-primary btn-sm" href="/institute/${encodeURIComponent(i.public_id || i.id)}">${t("Open institute ID / page", "ادارہ ID / صفحہ کھولیں")}</a></div>`;
  async function mountInstitutes(el) {
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    const rows = await api.institutes();
    const allTeachers = await api.instituteTeachers(rows.map((i) => i.id)).catch(() => []);
    const paint = () => {
      const out = TuvioAPI.filterInstitutes(rows, { q: $f("#i-q")?.value || "", country: $f("#i-country")?.value || "" });
      setHtml(el, `<div class="results-bar"><p><b>${out.length}</b> ${t("approved institutes", "منظور شدہ ادارے")}</p></div>
        ${out.length ? `<div class="grid grid-3">${out.map((i) =>
          instituteCard(i, allTeachers.filter((x) => x.institute_id === i.id).length)).join("")}</div>`
        : emptyState("building", "", t("No approved institutes match", "کوئی منظور شدہ ادارہ میل نہیں کھاتا"),
            t("Institutes appear only after admin approval, so this list can honestly be empty. Search by institute ID (LER-I-…), name, city or country.",
              "ادارے صرف ایڈمن کی منظوری کے بعد آتے ہیں، اس لیے یہ فہرست سچائی سے خالی ہو سکتی ہے۔ ادارہ ID (LER-I-…)، نام، شہر یا ملک سے تلاش کریں۔"), "")}
        <div class="list-card" style="margin-top:20px"><h3>${t("Are you an institute?", "کیا آپ ادارہ ہیں؟")}</h3>
        <p>${t("Create an institute account, fill your listing (subjects, languages, country/city, online), upload verification documents privately, and submit. After admin approval your institute shows here with its own Institute ID — with a blue Verified badge if documents were checked — and students can message you within Leresta.",
          "ادارے کا اکاؤنٹ بنائیں، لسٹنگ بھریں (مضامین، زبانیں، ملک/شہر، آن لائن)، تصدیقی دستاویزات نجی طور پر اپ لوڈ کریں اور جمع کرائیں۔ ایڈمن کی منظوری کے بعد آپ کا ادارہ اپنی Institute ID کے ساتھ یہاں نظر آئے گا — دستاویزات جانچی گئی ہوں تو نیلے Verified بیج کے ساتھ — اور طلبہ Leresta کے اندر آپ کو پیغام بھیج سکیں گے۔")}</p>
        <a class="btn btn-primary" href="/register">${t("Create institute account", "ادارے کا اکاؤنٹ بنائیں")}</a></div>`);
    };
    ["#i-q", "#i-country"].forEach((x) => $f(x)?.addEventListener("input", paint));
    paint();
  }
  async function mountInstituteDetail(el) {
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    const i = await api.instituteDetail(route().param || route().q.get("id") || "");
    if (!i) return setHtml(el, emptyState("building", "", t("This institute is not published", "یہ ادارہ شائع نہیں ہے"),
      t("It may not exist, or it has not been approved. Unapproved institutes are never shown.",
        "ہو سکتا ہے یہ موجود نہ ہو، یا منظور نہ ہوا ہو۔ غیر منظور شدہ ادارے کبھی نہیں دکھائے جاتے۔"),
      `<a class="btn btn-primary" href="/institutes">${t("All institutes", "تمام ادارے")}</a>`));
    setShareMeta(`${i.name} (${i.public_id || ""})`,
      i.description || "Institute listing on Leresta", "/institute/" + encodeURIComponent(i.public_id || i.id));
    const teachers = await api.instituteTeachers([i.id]).catch(() => []);
    const canBook = S.user && ["learner", "guardian"].includes(S.profile?.role);
    setHtml(el, `<div class="list-card">
      <div class="fn-card-top"><span class="avatar-initials" style="width:112px;height:112px" aria-hidden="true">${icon("building", 44)}</span>
        <div>${publicIdPill(i.public_id)}
        <h3 style="font-size:1.6rem">${esc(i.name)}${i.verified ? ` <span class="status-pill verified-pill">✓ ${t("Verified", "تصدیق شدہ")}</span>` : ""}${i.promoted_until && new Date(i.promoted_until) > new Date() ? ` <span class="status-pill featured-pill">★ ${t("Featured — sponsored", "Featured — اشتہاری")}</span>` : ""}</h3>
        <p class="fn-meta"><b>${t("From", "کہاں سے ہے")}:</b> ${esc([i.city, i.country].filter(Boolean).join(", ") || "—")}${i.timezone ? " · " + esc(i.timezone) : ""}</p>
        </div></div>
      <h4>${t("About this institute", "اس ادارے کے بارے میں")}</h4>
      <p>${esc(i.description || t("No description written yet.", "ابھی تفصیل نہیں لکھی گئی۔"))}</p>
      <dl class="kv">
        <div><dt>${t("Institute ID", "ادارہ ID")}</dt><dd dir="ltr"><b>${esc(i.public_id || "—")}</b></dd></div>
        <div><dt>${t("Country / city", "ملک / شہر")}</dt><dd>${esc([i.country, i.city].filter(Boolean).join(" · ") || "—")}</dd></div>
        <div><dt>${t("Subjects", "مضامین")}</dt><dd>${esc((i.subjects || []).join(", ") || "—")}</dd></div>
        <div><dt>${t("Languages", "زبانیں")}</dt><dd>${esc((i.languages || []).join(", ") || "—")}</dd></div>
        <div><dt>${t("Teaching modes", "پڑھانے کے طریقے")}</dt><dd>${esc((i.teaching_modes || []).map(modeLabel).join(" · ") || "—")}</dd></div>
        <div><dt>${t("Time zone", "ٹائم زون")}</dt><dd>${esc(i.timezone || "—")}</dd></div>
      </dl>
      <div class="fn-actions">
        ${canBook && i.owner_id
          ? `<button class="btn btn-primary btn-sm" type="button" data-msg-inst="${esc(i.owner_id)}">${t("Message institute", "ادارے کو پیغام بھیجیں")}</button>`
          : `<a class="btn btn-primary btn-sm" href="/login">${t("Log in to message / book", "پیغام / بکنگ کے لیے لاگ اِن کریں")}</a>`}
        ${shareHtml(`${i.name} (${i.public_id || ""})`, "/institute/" + encodeURIComponent(i.public_id || i.id))}
        ${/^https?:\/\//.test(i.website || "") ? `<a class="btn btn-ghost btn-sm" href="${esc(i.website)}" target="_blank" rel="noopener noreferrer">${t("Institute website", "ادارے کی ویب سائٹ")}</a>` : ""}
      </div>
      <p class="fn-meta">${t("Contact number and documents are never shown here. Contact stays within Leresta messages.",
        "رابطہ نمبر اور دستاویزات یہاں کبھی نہیں دکھائے جاتے۔ رابطہ Leresta پیغامات کے اندر رہتا ہے۔")}</p>
    </div>
    <h2 style="margin-top:28px">${t("Our teachers", "ہمارے اساتذہ")}</h2>
    ${teachers.length ? `<div class="grid grid-3">${teachers.map((tc) => `<div class="card fn-tutor">
      ${avatarHtml(tc.name, tc.photo_path)}
      <h3>${esc(tc.name)}</h3>
      ${(tc.subjects || []).length ? `<div class="chips">${tc.subjects.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}</div>` : ""}
      <p class="fn-meta">${esc([(tc.languages || []).join(", "),
        tc.experience_years != null ? tc.experience_years + " " + t("years experience", "سال تجربہ") : ""].filter(Boolean).join(" · "))}</p>
      ${tc.experience_text ? `<p>${esc(tc.experience_text)}</p>` : ""}
      ${tc.fee != null ? `<p class="fn-price"><b>${esc(tc.currency || "")} ${esc(tc.fee)}</b> <small>/ ${t("lesson", "سبق")}</small></p>` : ""}
      ${canBook ? `<details><summary class="btn btn-primary btn-sm">${t("Book with this teacher", "اس استاد کے ساتھ بک کریں")}</summary>
        <form data-book-teacher="${esc(tc.id)}"><div class="form-grid">
          ${field(t("Subject *", "مضمون *"), input("subjectText", `required maxlength="200" value="${esc((tc.subjects || [])[0] || "")}"`))}
          ${field(t("Date & time *", "تاریخ اور وقت *"), input("starts", 'type="datetime-local" required'))}
          ${field(t("Lesson minutes", "سبق کے منٹ"), input("lessonMinutes", 'type="number" min="15" max="240" step="15" value="60"'))}
        </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Send booking request", "بکنگ درخواست بھیجیں")}</button></div>
        <p class="fn-meta">${t("Request only — the institute confirms. No payment is taken here (opening soon).",
          "صرف درخواست ہے — ادارہ تصدیق کرے گا۔ یہاں کوئی ادائیگی نہیں لی جاتی (opening soon)۔")}</p></form></details>`
      : `<a class="btn btn-ghost btn-sm" href="/login">${t("Log in to book", "بکنگ کے لیے لاگ اِن کریں")}</a>`}
    </div>`).join("")}</div>`
    : `<p class="lead">${t("This institute has not listed its teachers yet.", "اس ادارے نے ابھی اپنے اساتذہ درج نہیں کیے۔")}</p>`}`);
    $$f("[data-book-teacher]", el).forEach((form) => onSubmit(form, async (f) => {
      const tc = teachers.find((x) => String(x.id) === form.dataset.bookTeacher);
      await api.instituteBooking(S.user.id, i, tc, {
        subjectText: `${f.get("subjectText")} — ${t("teacher", "استاد")}: ${tc.name} (${i.name})`,
        startsAt: new Date(f.get("starts")).toISOString(),
        lessonMinutes: f.get("lessonMinutes"), timezone: tz() });
      S.flash = t("Booking request sent to the institute for this teacher. The institute still has to accept it; no payment was taken.",
        "اس استاد کے لیے بکنگ درخواست ادارے کو بھیج دی گئی۔ ادارے نے ابھی قبول کرنا ہے؛ کوئی ادائیگی نہیں لی گئی۔");
      location.hash = "#/bookings";
    }));
    const msgBtn = $f("[data-msg-inst]", el);
    if (msgBtn) msgBtn.onclick = async () => {
      msgBtn.disabled = true;
      try { const c = await api.directConversation(S.user.id, msgBtn.dataset.msgInst);
        location.hash = "#/messages?conversation=" + encodeURIComponent(c.id); }
      catch (e) { msgBtn.insertAdjacentHTML("afterend", L.error(e)); msgBtn.disabled = false; } };
    wireShare(el);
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
        ${field(t("Teaching mode", "پڑھانے کا طریقہ"), sel("mode", [["online", modeLabel("online")], ["assignment", modeLabel("assignment")]]))}
        ${field(t("City", "شہر"), input("city", `maxlength="120" value="${esc(S.profile.city || "")}"`))}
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
      location.hash = "#/learner/requirements";
    });
  }
  async function mountMyRequirements(el) {
    if (!gate(el, ["learner", "guardian"])) return;
    const rows = await api.myRequirements(S.user.id);
    setHtml(el, dash("learner/requirements", rows.length ? rows.map((r) => reqCard(r,
      `<p style="margin-top:16px"><a class="btn btn-ghost btn-sm" href="/learner/offers">${t("Offers received", "موصول پیشکشیں")}</a></p>`)).join("")
      : emptyState("inbox", "", t("No requirements yet", "ابھی کوئی ضرورت نہیں"), "",
          `<a class="btn btn-primary" href="/post">${t("Post a requirement", "اپنی ضرورت لکھیں")}</a>`)));
  }
  async function mountMyOffers(el) {
    if (!gate(el, ["learner", "guardian"])) return;
    const { requirements, offers } = await api.offersForMyRequirements(S.user.id);
    const byId = Object.fromEntries(requirements.map((r) => [r.id, r]));
    setHtml(el, dash("learner/offers", offers.length ? offers.map((o) => `<div class="list-card">
      <h3>${esc(byId[o.requirement_id]?.subject_text || t("Requirement", "ضرورت"))} ${pill(o.status)}</h3>
      <p>${esc(o.message || "")}</p>
      <p class="fn-meta"><b>${money(o.rate, o.currency)}</b> / ${esc(o.lesson_minutes || 60)} ${t("minutes", "منٹ")}
      ${o.proposed_start ? " · " + t("tutor proposed", "استاد کی تجویز") + " " + esc(when(o.proposed_start)) : ""}</p>
      <p><a href="/tutor/${encodeURIComponent(o.tutor_id)}">${t("View tutor profile", "استاد پروفائل دیکھیں")}</a></p>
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
    if (!S.user || S.profile?.role !== "tutor") {
      /* Public teaser: open requirements without contact details or goals.
         Applying (sending an offer) stays tutor-only. */
      const rows = await api.publicJobs().catch(() => []);
      const card = (r) => `<div class="list-card">
        <h3>${esc(r.subject_text || t("Requirement", "ضرورت"))}</h3>
        <dl class="kv">
          <div><dt>${t("Level / language", "درجہ / زبان")}</dt><dd>${esc([r.level ? labelOf(LEVELS, r.level) : "", r.language_code].filter(Boolean).join(" · ") || "—")}</dd></div>
          <div><dt>${t("Mode / place", "طریقہ / جگہ")}</dt><dd>${esc([modeLabel(r.mode || "online"), [r.city, r.country_code].filter(Boolean).join(", ")].filter(Boolean).join(" · "))}</dd></div>
          <div><dt>${t("Budget", "بجٹ")}</dt><dd>${r.budget_min == null && r.budget_max == null ? "—" : `${esc(r.currency || "")} ${esc(r.budget_min ?? "")}–${esc(r.budget_max ?? "")} / ${esc(r.budget_period || "hour")}`}</dd></div>
          <div><dt>${t("Posted", "شائع ہوا")}</dt><dd>${esc(when(r.created_at))}</dd></div>
        </dl>
        <p class="fn-meta">${t("Contact details are never shown here. Register as a tutor and get approved to send an offer.", "رابطہ تفصیلات یہاں کبھی نہیں دکھائی جاتیں۔ استاد کے طور پر رجسٹر ہو کر منظوری کے بعد پیشکش بھیجیں۔")}</p>
        <div class="fn-actions"><a class="btn btn-outline btn-sm" href="/jobs/${encodeURIComponent(r.id)}">${t("View job details", "کام کی تفصیل دیکھیں")}</a>
        <a class="btn btn-primary btn-sm" href="/register?role=tutor">${t("Register as a tutor to apply", "درخواست کے لیے استاد رجسٹر کریں")}</a></div></div>`;
      setHtml(el, `<p class="note">${t("Anyone can see open learning requirements here — subject, level, mode, place and budget only. No names, numbers or contact details are shown.", "کھلی تعلیمی ضرورتیں یہاں کوئی بھی دیکھ سکتا ہے — صرف مضمون، درجہ، طریقہ، جگہ اور بجٹ۔ نام، نمبر یا رابطہ تفصیلات نہیں دکھائی جاتیں۔")}</p>`
        + (rows.length ? rows.map(card).join("")
          : emptyState("inbox", "", t("No open requirements right now", "اس وقت کوئی کھلی ضرورت نہیں"),
              t("Nothing is invented to fill this page. When a learner posts a requirement and it is open, it will appear here.", "یہ صفحہ بھرنے کے لیے کچھ فرض نہیں کیا جاتا۔ جب طالب علم ضرورت لکھے گا اور وہ کھلی ہوگی تو یہاں آئے گی۔"),
              `<a class="btn btn-primary" href="/register?role=tutor">${t("Register as a tutor", "استاد رجسٹر کریں")}</a>
               <a class="btn btn-ghost" href="/post">${t("Post a requirement", "اپنی ضرورت لکھیں")}</a>`)));
      return;
    }
    const [allRows, saved, credits] = await Promise.all([
      api.openRequirements(), api.mySavedJobs(S.user.id).catch(() => []),
      api.myCredits(S.user.id).catch(() => ({ balance: 0 }))]);
    const pricing = await api.pricingSettings().catch(() => null);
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
        `<div class="fn-actions"><a class="btn btn-primary btn-sm" href="/tutor/make-offer?id=${encodeURIComponent(r.id)}">${pricing && freeOffersLeft(pricing, credits) > 0
          ? t("Send an offer — FREE", "پیشکش بھیجیں — مفت") + ` (${freeOffersLeft(pricing, credits)} ${t("free left", "مفت باقی")})`
          : t("Send an offer", "پیشکش بھیجیں") + ` (${pricing?.offerCredits ?? 10} ${t("credits", "کریڈٹ")})`}</a>
         <button class="btn btn-ghost btn-sm" type="button" data-save-job="${esc(r.id)}" data-on="${savedIds.has(String(r.id)) ? "0" : "1"}">${savedIds.has(String(r.id)) ? t("Saved ✓ — tap to remove", "محفوظ ✓ — ہٹانے کے لیے دبائیں") : t("Save job", "کام محفوظ کریں")}</button></div>`)).join("")
        : emptyState("inbox", "", t("No open requirements match", "کوئی کھلی ضرورت میل نہیں کھاتی"),
            t("Nothing is invented to fill this page, and no students or income are promised.",
              "یہ صفحہ بھرنے کے لیے کچھ فرض نہیں کیا جاتا، اور طالب علم یا آمدنی کا کوئی وعدہ نہیں۔"), "");
      $$f("[data-save-job]", el).forEach((b) => b.onclick = async () => { b.disabled = true;
        try { await api.toggleSavedJob(S.user.id, b.dataset.saveJob, b.dataset.on === "1"); render(false); }
        catch (e) { b.insertAdjacentHTML("afterend", L.error(e)); b.disabled = false; } });
    };
    setHtml(el, dash("jobs", `
      <p class="note">${t("Your credit balance", "آپ کا کریڈٹ بیلنس")}: <b>${esc(credits.balance)}</b> ·
        ${pricing && freeOffersLeft(pricing, credits) > 0
          ? `<b>${freeOffersLeft(pricing, credits)} ${t("free offers left — no points will be taken.", "مفت offers باقی ہیں — کوئی points نہیں کٹیں گے۔")}</b>`
          : t("Free offers used; each offer now costs", "مفت offers ختم؛ اب ہر offer پر") + " " + esc(pricing?.offerCredits ?? 10) + " " + t("credits.", "کریڈٹ لگیں گے۔")}
        ${t("100 free credits on signup, 10 more free daily from the Credits page. Buying credits opens when payments open.",
        "Signup پر 100 مفت کریڈٹ، کریڈٹ صفحے سے روزانہ 10 مزید مفت۔ ادائیگی بند ہونے تک کریڈٹ خریدنا جلد کھلے گا۔")}
        <a href="/pricing">${t("Points value & subscription", "Points کی قیمت اور subscription")} →</a></p>
      <div class="list-card"><div class="form-grid">
        ${field(t("Search jobs", "کام تلاش کریں"), input("jobQ", 'id="job-q" autocomplete="off"'))}
        ${field(t("Mode", "طریقہ"), `<select id="job-mode"><option value="">${t("All modes", "تمام طریقے")}</option><option value="online">${modeLabel("online")}</option><option value="assignment">${modeLabel("assignment")}</option></select>`)}
        ${field(t("Sort", "ترتیب"), `<select id="job-sort"><option value="newest">${t("Newest first", "نئے پہلے")}</option><option value="budget">${t("Highest budget", "سب سے زیادہ بجٹ")}</option></select>`)}
      </div></div><div id="job-list"></div>`));
    ["#job-q", "#job-mode", "#job-sort"].forEach((sel2) => {
      $f(sel2, el)?.addEventListener("input", paint); $f(sel2, el)?.addEventListener("change", paint); });
    paint();
  }
  async function mountMakeOffer(el) {
    if (!gate(el, ["tutor"])) return;
    const r = await api.requirement(route().q.get("id") || "");
    if (!r) return setHtml(el, dash("jobs", emptyState("inbox", "",
      t("This requirement is not available", "یہ ضرورت دستیاب نہیں ہے"), "",
      `<a class="btn btn-primary" href="/jobs">${t("Open requirements", "کھلی ضرورتیں")}</a>`)));
    const mine = await api.myTutorProfile(S.user.id).catch(() => ({ profile: null }));
    setHtml(el, dash("jobs", reqCard(r) + `<div class="form-card">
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
      location.hash = "/tutor/offers";
    });
  }
  async function mountTutorOffers(el) {
    if (!gate(el, ["tutor"])) return;
    const rows = await api.myOffersAsTutor(S.user.id);
    setHtml(el, dash("tutor/offers", rows.length ? rows.map((o) => `<div class="list-card">
      <h3>${money(o.rate, o.currency)} / ${esc(o.lesson_minutes || 60)} ${t("minutes", "منٹ")} ${pill(o.status)}</h3>
      <p>${esc(o.message || "")}</p>
      <p class="fn-meta">${o.proposed_start ? esc(when(o.proposed_start)) : ""}</p></div>`).join("")
      : emptyState("doc", "", t("No offers sent yet", "ابھی کوئی پیشکش نہیں بھیجی"), "",
          `<a class="btn btn-primary" href="/jobs">${t("Open requirements", "کھلی ضرورتیں")}</a>`)));
  }

  /* ---------- tutor profile ---------- */

  /* Promote / Featured: credits buy days at the top of search. Terms come
     from platform settings (CEO can change); expiry is automatic. */
  async function promoteCard(kind, listing) {
    const [terms, credits, history] = await Promise.all([
      api.promotionTerms().catch(() => ({ credits: 50, days: 7 })),
      api.myCredits(S.user.id).catch(() => ({ balance: 0 })),
      api.myPromotions(S.user.id).catch(() => [])]);
    const until = listing?.promoted_until;
    const active = until && new Date(until) > new Date();
    const mine = history.filter((h) => h.kind === kind);
    return `<div class="list-card"><h3>★ ${t("Promote this listing (Featured)", "اس لسٹنگ کو پروموٹ کریں (Featured)")}</h3>
      <p>${t(`Promoted listings carry a clearly labelled Featured — sponsored badge; promotion does not change search order. It costs ${terms.credits} credits for ${terms.days} days. Your credit balance is ${credits.balance}. Credits are free right now (100 on signup + 10 daily); buying credits with money opens when payments open. Promotion ends by itself on the date below — nothing to switch off.`,
        `پروموٹڈ لسٹنگ پر واضح Featured — اشتہاری بیج لگتا ہے؛ پروموشن تلاش کی ترتیب نہیں بدلتی۔ اس کی قیمت ${terms.days} دن کے لیے ${terms.credits} کریڈٹ ہے۔ آپ کا کریڈٹ بیلنس ${credits.balance} ہے۔ کریڈٹ ابھی مفت ہیں (سائن اپ پر 100 + روزانہ 10)؛ پیسوں سے کریڈٹ خریدنا ادائیگی بند ہونے تک جلد کھلے گا۔ پروموشن نیچے دی گئی تاریخ پر خود ختم ہو جاتی ہے — بند کرنے کی ضرورت نہیں۔`)}</p>
      ${active ? `<p><span class="status-pill featured-pill">★ ${t("Featured now", "ابھی Featured ہے")}</span>
        ${t("until", "اس تاریخ تک")} <b>${esc(when(until))}</b></p>`
        : `<p class="fn-meta">${t("Not promoted right now.", "ابھی پروموٹ نہیں ہے۔")}${listing?.approval_status !== "approved" ? " " + t("Only an approved listing can be promoted.", "صرف منظور شدہ لسٹنگ پروموٹ ہو سکتی ہے۔") : ""}</p>`}
      <div class="fn-actions"><button class="btn btn-primary btn-sm" type="button" data-promote="${kind}">
        ${t(`Promote — ${terms.credits} credits / ${terms.days} days`, `پروموٹ کریں — ${terms.credits} کریڈٹ / ${terms.days} دن`)}</button>
      <a class="btn btn-ghost btn-sm" href="/credits">${t("My credits", "میرے کریڈٹ")}</a></div>
      ${mine.length ? `<h4>${t("Promotion history", "پروموشن کی تاریخ")}</h4>${mine.map((h) =>
        `<p class="fn-meta">${esc(when(h.starts_at))} → ${esc(when(h.ends_at))} · ${esc(h.credits_spent)} ${t("credits", "کریڈٹ")}${h.granted_by ? " · " + t("granted free by admin", "ایڈمن نے مفت دی") : ""}</p>`).join("")}` : ""}
      </div>`;
  }
  function wirePromote(el) {
    $$f("[data-promote]", el).forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { const until = await api.promoteListing(b.dataset.promote);
        S.flash = t("Promoted. Featured until", "پروموٹ ہو گیا۔ Featured اس تاریخ تک") + ": " + when(until);
        render(false); }
      catch (e) { b.insertAdjacentHTML("afterend", L.error(e)); b.disabled = false; }
    });
  }

  async function mountTutorProfile(el, section = "profile") {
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
    const strengthItems = [
      [Boolean(S.profile.display_name), t("Your name", "آپ کا نام")],
      [Boolean(p.photo_path), t("Profile photo", "پروفائل تصویر")],
      [Boolean(p.headline), t("Headline", "سرخی")],
      [Boolean(p.bio && p.bio.length >= 80), t("About your teaching (80+ characters)", "اپنی تدریس کے بارے میں (80+ حروف)")],
      [bundle.subjects.length > 0, t("At least one subject", "کم از کم ایک مضمون")],
      [bundle.languages.length > 0, t("At least one lesson language", "کم از کم ایک سبق زبان")],
      [p.hourly_rate != null && p.hourly_rate !== "", t("Your rate", "آپ کی فیس")],
      [p.experience_years != null && p.experience_years !== "", t("Experience (years)", "تجربہ (سال)")],
      [Boolean(p.education_text), t("Education", "تعلیم")],
      [bundle.availability.length > 0, t("Weekly availability", "ہفتہ وار اوقات")],
      [Boolean(p.intro_video_path), t("Intro video (optional, helps trust)", "تعارفی ویڈیو (اختیاری، اعتماد بڑھاتی ہے)")],
      [TuvioAPI.checkDone(p.identity_check), t("Identity check completed", "شناخت کی جانچ مکمل")],
      [TuvioAPI.checkDone(p.qualification_check), t("Qualification check completed", "قابلیت کی جانچ مکمل")]
    ];
    const strengthPct = Math.round(100 * strengthItems.filter(([done]) => done).length / strengthItems.length);
    const strengthHtml = `<div class="list-card"><h3>${t("Profile strength", "پروفائل کی مضبوطی")}: ${strengthPct}%</h3>
      <div class="strength-bar" role="progressbar" aria-valuenow="${strengthPct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${strengthPct}%"></span></div>
      <ul class="strength-list">${strengthItems.map(([done, label]) =>
        `<li class="${done ? "done" : "todo"}">${done ? "✓" : "○"} ${esc(label)}</li>`).join("")}</ul>
      <p class="fn-meta">${t("Complete profiles rank better in search. Verified badge needs identity AND qualification checks. Featured is labelled sponsored — paying never buys verification.", "مکمل پروفائل تلاش میں بہتر درجے پر آتا ہے۔ Verified بیج کے لیے شناخت اور قابلیت دونوں جانچیں ضروری ہیں۔ Featured اشتہاری لکھا ہوتا ہے — پیسے سے تصدیق کبھی نہیں ملتی۔")}
      <a href="/ranking">${t("How ranking works", "ترتیب کیسے بنتی ہے")}</a></p></div>`;
    const profileHtml = strengthHtml + `
      <div class="list-card"><h3>${t("Profile status", "پروفائل کی حالت")} ${pill(p.approval_status || "not created")}</h3>
      <p>${t("Only an approved profile appears in search. Upload your photo, intro video and documents below — documents stay private (only you and admin). Never send identity documents by chat or email. Identity and qualification check results are recorded by an admin separately; both checked gives the blue Verified badge.",
        "تلاش میں صرف منظور شدہ پروفائل آئے گا۔ اپنی تصویر، تعارفی ویڈیو اور دستاویزات نیچے اپ لوڈ کریں — دستاویزات نجی رہتی ہیں (صرف آپ اور ایڈمن)۔ شناختی دستاویزات چیٹ یا ای میل سے کبھی نہ بھیجیں۔ شناخت و قابلیت کی جانچ ایڈمن الگ درج کرتا ہے؛ دونوں مکمل ہونے پر نیلا Verified بیج ملتا ہے۔")}</p>
      ${p.public_id ? `<p>${publicIdPill(p.public_id)} <a href="/tutor/${encodeURIComponent(p.public_id)}">${t("Open my public teacher page", "میرا عوامی استاد صفحہ کھولیں")}</a></p>` : ""}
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
          ${["online", "assignment"].map((m) => `<label class="check"><input type="checkbox" name="teachingModes" value="${m}" ${(p.teaching_modes || ["online"]).includes(m) ? "checked" : ""}> <span>${modeLabel(m)}</span></label>`).join("")}</div>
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
      `;
    const documentsHtml = `<div class="list-card"><h3>${t("Photo, intro video & documents", "تصویر، تعارفی ویڈیو اور دستاویزات")}</h3>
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
      <p class="fn-meta">${t("Face/liveness verification is opening soon — admin compares your photo and ID manually for now.",
        "چہرہ تصدیق جلد کھلے گا — فی الحال ایڈمن آپ کی تصویر اور شناختی کارڈ دستی طور پر ملاتا ہے۔")}</p></form></div>
      `;
    const availabilityHtml = `<div class="list-card"><h3>${t("Weekly availability", "ہفتہ وار دستیابی")}</h3>
      ${bundle.availability.length ? bundle.availability.map((a) => `<p>${esc(days[Number(a.weekday)]?.[1] ?? a.weekday)}
          ${esc(String(a.start_time || "").slice(0, 5))}–${esc(String(a.end_time || "").slice(0, 5))} ${esc(a.timezone || "")}
          <button class="btn btn-ghost btn-sm" type="button" data-del-slot="${esc(a.id)}">${t("Remove", "ہٹائیں")}</button></p>`).join("")
        : `<p>${t("No availability slots yet. Save the profile first if the database asks for it.", "ابھی کوئی وقت درج نہیں۔ اگر ڈیٹا بیس کہے تو پہلے پروفائل محفوظ کریں۔")}</p>`}
      <form id="fn-slot"><div class="form-grid">
        ${field(t("Day", "دن"), sel("weekday", days))}
        ${field(t("From *", "سے *"), input("startTime", 'type="time" required'))}
        ${field(t("To *", "تک *"), input("endTime", 'type="time" required'))}
        ${field(t("Time zone", "ٹائم زون"), input("timezone", `value="${esc(p.timezone || S.profile.timezone || tz())}"`))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Add slot", "وقت شامل کریں")}</button></div></form></div>`;
    const promoteHtml = section === "profile" ? await promoteCard("tutor", p) : "";
    setHtml(el, dash(section === "documents" ? "tutor/documents"
      : section === "availability" ? "tutor/availability" : "tutor/profile",
      section === "documents" ? documentsHtml
      : section === "availability" ? availabilityHtml : profileHtml + promoteHtml));
    wirePromote(el);
    wireMulti(el); wireGeo(el);
    onSubmit($f("#fn-tutor", el), async (f, which) => {
      const geo = geoFromForm(f);
      S.profile = await api.ensureProfile({ role: "tutor", displayName: f.get("displayName"), ...geo });
      const savedProfile = await api.saveTutorProfile(S.user.id, S.profile.display_name, {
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
      S.flash = savedProfile?.approval_status === "changes_requested" && p.approval_status === "approved"
        ? t("Profile saved. A critical edit sent it back for re-review; it is out of search until an admin re-approves it.", "پروفائل محفوظ ہو گیا۔ اہم تبدیلی کی وجہ سے دوبارہ جائزہ ہوگا؛ ایڈمن کی دوبارہ منظوری تک تلاش میں نہیں آئے گا۔")
        : savedProfile?.approval_status === "approved" ? t("Profile saved. It stays approved.", "پروفائل محفوظ ہو گیا۔ یہ منظور رہتا ہے۔") : which === "submit"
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
      <div data-p39c-booking-cancel data-status="${esc(b.status)}" data-starts-at="${esc(b.starts_at)}" data-ends-at="${esc(b.ends_at)}" data-teacher-missed="${b.status==="no_show_tutor"?1:0}"></div>
      <h3>${esc(b.subject_text || t("Lesson", "سبق"))} ${pill(b.status)} ${pill(b.kind)}</h3>
      <dl class="kv">
        <div><dt>${t("When (your local time)", "کب (آپ کا مقامی وقت)")}</dt><dd>${esc(when(b.starts_at))} – ${esc(when(b.ends_at))}</dd></div>
        <div><dt>${t("Booked time zone", "بکنگ کا ٹائم زون")}</dt><dd>${esc(b.timezone || "—")}</dd></div>
        <div><dt>${t("Agreed rate", "طے شدہ فیس")}</dt><dd>${money(b.rate, b.currency)} · ${t("not paid here — payments are not set up", "یہاں ادا نہیں ہوئی — ادائیگیاں ترتیب نہیں دی گئیں")}</dd></div>
        <div><dt>${t("Lesson link", "سبق کا لنک")}</dt><dd>${/^https?:\/\//.test(b.meeting_link || "")
          ? (Date.now() >= new Date(b.starts_at).getTime() - 15*6e4 && Date.now() <= new Date(b.ends_at).getTime() + 30*6e4
            ? `<a class="btn btn-primary btn-sm" href="${esc(b.meeting_link)}" target="_blank" rel="noopener noreferrer">${t("Join lesson", "سبق میں شامل ہوں")}</a>`
            : t("Join opens 15 minutes before the lesson.", "Join سبق سے 15 منٹ پہلے کھلتا ہے۔"))
          : t("Not added yet — the tutor adds the private link; students only Join.", "ابھی شامل نہیں — نجی لنک استاد شامل کرے گا؛ طالب علم صرف Join کرے گا۔")}</dd></div>
        <div><dt>${t("Class provider", "کلاس کا ذریعہ")}</dt><dd>${esc({zoom:"Zoom",meet:"Google Meet",builtin:t("Leresta classroom (coming soon)", "Leresta کلاس روم (opening soon)")}[b.class_provider] || "Zoom")} · ${t("Recording", "ریکارڈنگ")}: ${b.recording_consent ? t("consented", "اجازت ہے") : t("OFF (no consent)", "بند (اجازت نہیں)")}</dd></div>
        ${b.attendance ? `<div><dt>${t("Attendance", "حاضری")}</dt><dd>${pill(b.attendance)} ${esc(b.attendance_note || "")}</dd></div>` : ""}
      </dl>
      ${mine ? `<div class="fn-actions">
        ${TuvioAPI.bookingTransitions(b.status, isTutor).map((s) =>
          `<button class="btn btn-ghost btn-sm" type="button" data-transition="${esc(s)}" data-booking="${esc(b.id)}">${esc(s.replace(/_/g, " "))}</button>`).join("")}
        <a class="btn btn-ghost btn-sm" href="/messages?booking=${encodeURIComponent(b.id)}">${t("Messages", "پیغامات")}</a>
        ${String(b.status || "").toLowerCase() === "completed" && !isTutor
          ? `<a class="btn btn-primary btn-sm" href="/review?booking=${encodeURIComponent(b.id)}">${t("Write a review", "رائے لکھیں")}</a>` : ""}
        <a class="btn btn-ghost btn-sm" href="/support?booking=${encodeURIComponent(b.id)}">${t("Support / dispute", "معاونت / تنازع")}</a>
        <button class="btn btn-ghost btn-sm" type="button" disabled>${t("Pay — opening soon", "ادائیگی — ترتیب باقی ہے")}</button>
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
      <p class="note">${t("Messages stay within Leresta. Never share a phone number, address, password or a child's private details, and never pay outside the platform.",
        "پیغامات Leresta کے اندر رہتے ہیں۔ فون نمبر، پتا، پاس ورڈ یا بچے کی نجی تفصیلات کبھی نہ بانٹیں، اور پلیٹ فارم سے باہر ادائیگی کبھی نہ کریں۔")}</p>
      <div class="chat-layout ${active ? "has-active" : ""}">
      <div class="chat-list">
      ${conversations.length ? conversations.map((c, i) =>
          `<a class="chat-item ${active?.id === c.id ? "on" : ""}" href="/messages?conversation=${encodeURIComponent(c.id)}">${icon("chat", 20)}<span>${t("Conversation", "گفتگو")} ${i + 1}<small>${esc(when(c.created_at))}</small></span></a>`).join("")
        : emptyState("chat", "", t("No conversations yet", "ابھی کوئی گفتگو نہیں"),
            t("Message a tutor or institute, or open Messages from a booking.", "استاد یا ادارے کو پیغام بھیجیں، یا کسی بکنگ سے پیغامات کھولیں۔"),
            `<a class="btn btn-primary" href="/tutors">${t("Find tutors", "استاد تلاش کریں")}</a>`)}
      </div>
      <div class="chat-pane">
      ${active ? `<a class="btn btn-ghost btn-sm chat-back" href="/messages">← ${t("All conversations", "ساری گفتگوئیں")}</a><div class="list-card">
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
        `<a class="btn btn-primary" href="/bookings">${t("Bookings", "بکنگز")}</a>`)));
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
    const open = (x) => !["completed", "cancelled", "refunded", "closed"].includes(String(x || "").toLowerCase());
    setHtml(el, dash("learner/overview", `
      <div class="stat-grid">
        ${stat(t("My requirements", "میری ضرورتیں"), reqs.length)}
        ${stat(t("Offers received", "موصول پیشکشیں"), offers.length)}
        ${stat(t("Open bookings", "کھلی بکنگز"), bookings.filter((b) => open(b.status)).length)}
        ${stat(t("Completed lessons", "مکمل اسباق"), bookings.filter((b) => String(b.status).toLowerCase() === "completed").length)}
      </div>
      <div class="list-card"><h3>${t("Next step", "اگلا مرحلہ")}</h3>
        <p>${t("Search approved tutors, or post a requirement and compare real offers.", "منظور شدہ اساتذہ تلاش کریں، یا ضرورت لکھ کر اصل پیشکشوں کا موازنہ کریں۔")}</p>
        <div class="fn-actions"><a class="btn btn-primary btn-sm" href="/tutors">${t("Find tutors", "استاد تلاش کریں")}</a>
        <a class="btn btn-ghost btn-sm" href="/post">${t("Post a requirement", "اپنی ضرورت لکھیں")}</a>
        <a class="btn btn-ghost btn-sm" href="/bookings">${t("Bookings", "بکنگز")}</a>
        <a class="btn btn-ghost btn-sm" href="/learner/profile">${t("My profile", "میرا پروفائل")}</a></div></div>
      ${await announcementsCard()}`));
  }
  async function mountLearnerProfile(el) {
    if (!gate(el, ["learner", "guardian"])) return;
    const myContact = await api.myContact(S.user.id).catch(() => "");
    setHtml(el, dash("learner/profile", `
      <div class="form-card"><h3>${t("My profile", "میرا پروفائل")}</h3>
      <form id="fn-myprofile"><div class="form-grid">
        ${locationFields({ countryCode: S.profile.country_code, timezone: S.profile.timezone,
            city: S.profile.city, displayName: S.profile.display_name, contactNumber: myContact }, { uid: "student" })}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save profile", "پروفائل محفوظ کریں")}</button></div></form></div>
      ${referralCard()}`));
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
    const pricing = await api.pricingSettings().catch(() => null);
    const upcoming = bookings.filter((b) => ["accepted", "scheduled"].includes(String(b.status).toLowerCase())
      && new Date(b.starts_at) > new Date()).sort((a, b) => String(a.starts_at).localeCompare(String(b.starts_at)));
    setHtml(el, dash("tutor/overview", `
      <div class="stat-grid">
        ${stat(t("Profile status", "پروفائل کی حالت"), String(bundle.profile?.approval_status || t("not created", "نہیں بنا")).replace(/_/g, " "))}
        ${stat(t("Open requirements", "کھلی ضرورتیں"), openReqs.filter((r) => r.owner_id !== S.user.id).length)}
        ${stat(t("My offers", "میری پیشکشیں"), offers.length)}
        ${stat(t("Bookings", "بکنگز"), bookings.length)}
        ${stat(t("Credits", "کریڈٹ"), credits.balance)}
        ${pricing ? stat(t("Free offers left", "باقی مفت offers"), freeOffersLeft(pricing, credits) + " / " + pricing.freeOffers) : ""}
        ${stat(t("Profile views", "پروفائل دیکھے گئے"), bundle.profile?.profile_views || 0)}
        ${stat(t("Completed lessons", "مکمل اسباق"), bookings.filter((b) => String(b.status).toLowerCase() === "completed").length)}
      </div>
      ${upcoming.length ? `<div class="list-card"><h3>${t("Upcoming classes (reminder list)", "آنے والی کلاسیں (یاد دہانی فہرست)")}</h3>
        ${upcoming.slice(0, 5).map((b) => `<p>${esc(b.subject_text || t("Lesson", "سبق"))} — ${esc(when(b.starts_at))}
          ${/^https?:\/\//.test(b.meeting_link || "") && Date.now() >= new Date(b.starts_at).getTime() - 15*6e4 && Date.now() <= new Date(b.ends_at).getTime() + 30*6e4 ? `<a class="btn btn-primary btn-sm" href="${esc(b.meeting_link)}" target="_blank" rel="noopener noreferrer">${t("Join lesson", "سبق میں شامل ہوں")}</a>` : ""}</p>`).join("")}
        <p class="fn-meta">${t("Phone push reminders are opening soon; this list is live in your dashboard and notifications.",
          "فون Push یاد دہانی جلد کھلے گا؛ یہ فہرست آپ کے ڈیش بورڈ اور اطلاعات میں لائیو ہے۔")}</p></div>` : ""}
      ${bundle.profile?.review_reason ? `<p class="note amber"><b>${t("Reviewer note:", "جائزہ لینے والے کا نوٹ:")}</b> ${esc(bundle.profile.review_reason)}</p>` : ""}
      <div class="list-card"><h3>${t("Next step", "اگلا مرحلہ")}</h3>
        <p>${bundle.profile?.approval_status === "approved"
          ? t("Your profile is approved. Answer requirements where you genuinely fit.", "آپ کا پروفائل منظور ہے۔ جہاں واقعی مناسب ہوں وہاں ضرورتوں کا جواب دیں۔")
          : t("Complete and submit your profile. It appears in search only after admin approval, and no students or income are promised.",
              "پروفائل مکمل کر کے جمع کرائیں۔ تلاش میں صرف ایڈمن کی منظوری کے بعد آئے گا، اور طالب علم یا آمدنی کا کوئی وعدہ نہیں۔")}</p>
        <div class="fn-actions"><a class="btn btn-primary btn-sm" href="/tutor/profile">${t("My tutor profile", "میرا استاد پروفائل")}</a>
        <a class="btn btn-ghost btn-sm" href="/jobs">${t("Open requirements", "کھلی ضرورتیں")}</a></div></div>
      ${announce}`));
  }

  /* ---------- admin ---------- */
  const checkSel = (name, v) => sel(name, [["not_checked", t("Not checked", "جانچ نہیں ہوئی")],
    ["checked", t("Check completed", "جانچ مکمل")], ["pending", t("Check pending", "جانچ باقی ہے")], ["rejected", t("Check rejected", "جانچ مسترد")]],
    TuvioAPI.checkDone(v) ? "checked" : String(v || "not_checked"));
  async function mountAdmin(el) {
    if (!gate(el, ["admin", "super_admin"], "approve_tutor")) return;
    const rows = await api.submittedTutors();
    const contacts = await api.adminContacts(rows.map((r) => r.user_id)).catch(() => ({}));
    setHtml(el, dash("admin/tutors", rows.length ? rows.map((p) => `<div class="list-card">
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
    if (!gate(el, ["admin", "super_admin"], "support_tickets")) return;
    const rows = await api.adminTickets();
    setHtml(el, dash("admin/tickets", rows.length ? rows.map((x) => `<div class="list-card">
      <h3>${esc(x.subject)} ${pill(x.kind)} ${pill(x.status)}</h3><p>${esc(x.body || "")}</p>
      <p class="fn-meta">${x.booking_id ? t("Booking", "بکنگ") + " " + esc(x.booking_id) : ""}</p></div>`).join("")
      : emptyState("flag", "", t("No support tickets", "کوئی معاونت ٹکٹ نہیں"), "", "")));
  }
  async function mountAdminBookings(el) {
    if (!gate(el, ["admin", "super_admin"], "bookings")) return;
    const rows = await api.adminBookings();
    setHtml(el, dash("admin/bookings", (rows.length ? rows.map((b) => bookingCard(b, false)).join("")
      : emptyState("calendar", "", t("No bookings", "کوئی بکنگ نہیں"), "", "")) + L.payment()));
  }

  const instituteHow = () => `<div class="list-card"><h3>${t("How an institute works here", "ادارہ یہاں کیسے کام کرتا ہے")}</h3>
    <ol>
      <li>${t("Create the institute account (you are here).", "ادارے کا اکاؤنٹ بنائیں (آپ یہیں ہیں)۔")}</li>
      <li>${t("Fill the institute listing: name, subjects, languages, country/city, online, description. Your contact number stays private.",
        "ادارے کی لسٹنگ بھریں: نام، مضامین، زبانیں، ملک/شہر، آن لائن، تفصیل۔ آپ کا رابطہ نمبر نجی رہتا ہے۔")}</li>
      <li>${t("Upload verification documents: institute registration/business document and the owner's ID. They stay private — only you and admin can open them.",
        "تصدیقی دستاویزات اپ لوڈ کریں: ادارے کی رجسٹریشن/کاروباری دستاویز اور مالک کا شناختی کارڈ۔ یہ نجی رہتی ہیں — صرف آپ اور ایڈمن کھول سکتے ہیں۔")}</li>
      <li>${t("Submit for review. Admin checks the listing and documents.",
        "جائزے کے لیے جمع کرائیں۔ ایڈمن لسٹنگ اور دستاویزات جانچتا ہے۔")}</li>
      <li>${t("After approval your institute shows in the public Institutes list, with a blue Verified badge if documents were checked. Students can see it and message you within Leresta.",
        "منظوری کے بعد آپ کا ادارہ عوامی اداروں کی فہرست میں نظر آئے گا، دستاویزات جانچی گئی ہوں تو نیلے Verified بیج کے ساتھ۔ طلبہ اسے دیکھ کر Leresta کے اندر آپ کو پیغام بھیج سکتے ہیں۔")}</li>
    </ol>
    <p class="fn-meta">${t("Unapproved institutes never show publicly. Editing an approved listing sends it back for review.",
      "غیر منظور شدہ ادارہ کبھی عوامی طور پر نظر نہیں آتا۔ منظور شدہ لسٹنگ بدلنے سے وہ دوبارہ جائزے میں جاتی ہے۔")}</p></div>`;
  async function mountInstituteDash(el, section = "overview") {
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
    const overviewHtml = `
      <div class="stat-grid">${stat(t("Listing status", "لسٹنگ کی حالت"),
        String(inst?.approval_status || t("not created", "نہیں بنی")).replace(/_/g, " "))}
      ${stat(t("Verified badge", "Verified بیج"), inst?.verified && inst?.approval_status === "approved"
        ? "✓ " + t("Verified", "تصدیق شدہ") : t("not yet", "ابھی نہیں"))}</div>
      ${inst?.review_reason ? `<p class="note amber"><b>${t("Admin note:", "ایڈمن نوٹ:")}</b> ${esc(inst.review_reason)}</p>` : ""}
      ${inst?.public_id ? `<p>${publicIdPill(inst.public_id)} <a href="/institute/${encodeURIComponent(inst.public_id)}">${t("Open my public institute page", "میرا عوامی ادارہ صفحہ کھولیں")}</a></p>` : ""}
      ${instituteHow()}
      <div class="list-card"><h3>${t("Your pages", "آپ کے صفحات")}</h3>
      <div class="fn-actions">
        <a class="btn btn-primary btn-sm" href="/institute/listing">${t("Institute listing", "ادارے کی لسٹنگ")}</a>
        <a class="btn btn-ghost btn-sm" href="/institute/teachers">${t("Our teachers", "ہمارے اساتذہ")}</a>
        <a class="btn btn-ghost btn-sm" href="/institute/documents">${t("Verification documents", "تصدیقی دستاویزات")}</a>
        <a class="btn btn-ghost btn-sm" href="/messages">${t("Messages", "پیغامات")}</a>
        <a class="btn btn-ghost btn-sm" href="/bookings">${t("Bookings", "بکنگز")}</a>
      </div></div>
      ${referralCard()}`;
    const listingHtml = `<div class="form-card"><h3>${t("Your institute listing", "آپ کے ادارے کی لسٹنگ")}</h3>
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
          ${["online", "assignment"].map((m) => `<label class="check"><input type="checkbox" name="teachingModes" value="${m}" ${(inst?.teaching_modes || ["online"]).includes(m) ? "checked" : ""}> <span>${modeLabel(m)}</span></label>`).join("")}</div>
        ${field(t("Website (https://…)", "ویب سائٹ"), input("website", `type="url" maxlength="300" value="${esc(inst?.website || "")}"`))}
        ${field(t("Organisation type *", "ادارے کی قسم *"), sel("orgType", [["academy", t("Academy", "اکیڈمی")], ["company", t("Company / employer", "کمپنی / آجر")], ["school", t("School", "اسکول")], ["other", t("Other", "دیگر")]], inst?.org_type || S.profile.org_type || "academy"))}
        ${field(t("Description", "تفصیل"), `<textarea name="description" maxlength="2000">${esc(inst?.description || "")}</textarea>`, true)}
      </div><div class="form-actions">
        <button class="btn btn-ghost" type="submit" value="draft">${t("Save draft", "مسودہ محفوظ کریں")}</button>
        <button class="btn btn-primary" type="submit" value="submit">${t("Submit for approval", "منظوری کے لیے جمع کرائیں")}</button>
      </div></form></div>
      `;
    const documentsHtml = `<div class="list-card"><h3>${t("Verification documents (private)", "تصدیقی دستاویزات (نجی)")}</h3>
      <p class="fn-meta">${t("Only you and admin can open these. Never send documents by chat or email. The blue Verified badge is given only after admin checks these documents and approves the listing.",
        "یہ صرف آپ اور ایڈمن کھول سکتے ہیں۔ دستاویزات چیٹ یا ای میل سے کبھی نہ بھیجیں۔ نیلا Verified بیج صرف تب ملتا ہے جب ایڈمن یہ دستاویزات جانچ کر لسٹنگ منظور کرے۔")}</p>
      ${docs.filter((d) => docLabel[d.kind]).length
        ? docs.filter((d) => docLabel[d.kind]).map((d) => `<p>${esc(docLabel[d.kind])} ${pill(d.status)}${d.review_reason ? " — " + esc(d.review_reason) : ""}</p>`).join("")
        : `<p>${t("No verification documents uploaded yet.", "ابھی کوئی تصدیقی دستاویز اپ لوڈ نہیں ہوئی۔")}</p>`}
      <form id="fn-inst-docs"><div class="form-grid">
        ${field(docLabel.institute_registration, input("regDoc", 'type="file" accept="image/*,application/pdf"'))}
        ${field(docLabel.owner_id, input("ownerDoc", 'type="file" accept="image/*,application/pdf"'))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Upload documents", "دستاویزات اپ لوڈ کریں")}</button></div></form></div>
      `;
    const teachersHtml = `<div class="list-card"><h3>${t("Our teachers", "ہمارے اساتذہ")}</h3>
      <p class="fn-meta">${t("Your institute's own teachers teach the lessons. Add each teacher here — name, subjects, languages, photo, experience and fee if you want. Teachers show on your public institute listing only while your institute is approved. Students can message you or book a lesson with a named teacher. If a teacher later makes their own tutor account, linking the two is a future option — it is not done automatically.",
        "آپ کے ادارے کے اپنے اساتذہ اسباق پڑھائیں گے۔ ہر استاد یہاں شامل کریں — نام، مضامین، زبانیں، تصویر، تجربہ اور چاہیں تو فیس۔ اساتذہ آپ کی عوامی لسٹنگ پر صرف تب نظر آئیں گے جب ادارہ منظور ہو۔ طلبہ آپ کو پیغام بھیج سکتے ہیں یا نام والے استاد کے ساتھ سبق بک کر سکتے ہیں۔ اگر استاد بعد میں اپنا استاد اکاؤنٹ بنائے تو دونوں کو جوڑنا آئندہ کی سہولت ہے — یہ خود بخود نہیں ہوتا۔")}</p>
      ${inst ? (teachers.length ? teachers.map((tc) => `<details style="margin:12px 0"><summary><b>${esc(tc.name)}</b>
          ${tc.active ? "" : pill(t("hidden", "چھپا ہوا"))} <span class="fn-meta">${esc((tc.subjects || []).join(", "))}</span></summary>
          ${teacherForm(tc)}</details>`).join("")
        : `<p>${t("No teachers added yet.", "ابھی کوئی استاد شامل نہیں ہوا۔")}</p>`)
        + `<h4>${t("Add a teacher", "استاد شامل کریں")}</h4>${teacherForm()}`
        : `<p>${t("Save your institute listing first, then add teachers.", "پہلے ادارے کی لسٹنگ محفوظ کریں، پھر اساتذہ شامل کریں۔")}</p>`}
      </div>
      `;
    const instPromoteHtml = section === "overview" && inst ? await promoteCard("institute", inst) : "";
    setHtml(el, dash("institute/" + section,
      section === "listing" ? listingHtml
      : section === "teachers" ? teachersHtml
      : section === "documents" ? documentsHtml : overviewHtml + instPromoteHtml));
    wirePromote(el);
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
    if (!gate(el, ["admin", "super_admin"], "approve_institute")) return;
    const rows = await api.submittedInstitutes();
    const [contacts, allDocs] = await Promise.all([
      api.adminContacts(rows.map((r) => r.owner_id).filter(Boolean)).catch(() => ({})),
      api.adminDocuments().catch(() => [])]);
    setHtml(el, dash("admin/institutes", rows.length ? rows.map((p) => {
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
      <p class="note">${t("In-app notifications are live. Push notifications (phone alerts when the site is closed) are opening soon, and email notifications start after SMTP is connected.",
        "ایپ کے اندر اطلاعات لائیو ہیں۔ Push اطلاعات (سائٹ بند ہونے پر فون الرٹ) جلد آ رہے ہیں، اور ای میل اطلاعات SMTP منسلک ہونے کے بعد شروع ہوں گی۔")}</p>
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

  /* Points (credits) value + subscription plans. Prices come from
     tuvio_settings (CEO-editable in platform settings). Buying credits or
     subscribing opens when payments open — honest, no
     charge, no card. First offers are free (CEO setting, default 3). */
  const freeOffersLeft = (pricing, credits) =>
    Math.max(0, (pricing?.freeOffers ?? 3) - (credits?.freeOffersUsed ?? 0));
  const packsHtml = (pricing) => `
    <div class="list-card"><h3>${t("Points (credits) value", "Points (کریڈٹ) کی قیمت")}</h3>
    <p>${t("100 free credits on signup and 10 free every day. Your first", "Signup پر 100 مفت کریڈٹ اور روزانہ 10 مفت۔ آپ کی پہلی")}
      <b>${esc(pricing.freeOffers)}</b> ${t("offers are FREE — no points. After that, one offer costs", "offers مفت ہیں — کوئی points نہیں۔ اس کے بعد ایک offer پر")}
      <b>${esc(pricing.offerCredits)}</b> ${t("credits (Premium tutors pay half). Promoting your listing (Featured) costs", "کریڈٹ لگتے ہیں (Premium استاد آدھے دیتے ہیں)۔ Listing promote (Featured) کرنے پر")}
      <b>${esc(pricing.promotion.credits)}</b> ${t("credits for", "کریڈٹ، مدت")} ${esc(pricing.promotion.days)}
      ${t("days (Premium: 50% discount). Replies inside a conversation are always free.",
          "دن (Premium: 50% رعایت)۔ گفتگو کے اندر جواب ہمیشہ مفت ہیں۔")}</p>
    <div class="grid grid-3">${pricing.packs.map((pk) => `
      <div class="card"><h3>${esc(pk.credits)} ${t("credits", "کریڈٹ")}</h3>
      <p><b style="font-size:1.4rem">${esc(pricing.currency)} ${esc(pk.price)}</b></p>
      <p class="fn-meta">${t("Enough for about", "تقریباً")} ${Math.floor(Number(pk.credits) / Math.max(1, pricing.offerCredits))}
        ${t("offers after your free ones.", "offers کے لیے کافی، مفت offers کے بعد۔")}</p>
      <button class="btn btn-ghost btn-sm" type="button" disabled>${t("Buy — opening soon", "خریدیں — ترتیب باقی ہے")}</button></div>`).join("")}
    </div>
    <p class="fn-meta">${t("Buying points opens when payments are set up. Until then free credits keep everything usable and no card is ever asked.",
      "Points خریدنا ادائیگی ترتیب ہونے پر کھلے گا۔ تب تک مفت کریڈٹ سے سب چلتا رہے گا اور کارڈ کبھی نہیں مانگا جائے گا۔")}</p></div>`;
  const planCard = (plan, kindLabel) => `
    <div class="card"><span class="status-pill">${esc(kindLabel)}</span>
    <h3>${esc(plan?.name || "")}</h3>
    <p><b style="font-size:1.4rem">${Number(plan?.monthly || 0) === 0
      ? t("Free", "مفت") : `USD ${esc(plan.monthly)} / ${t("month", "مہینہ")}`}</b>
    ${Number(plan?.yearly || 0) > 0 ? `<br><span class="fn-meta">USD ${esc(plan.yearly)} / ${t("year", "سال")}</span>` : ""}</p>
    <ul>${(plan?.features || []).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
    ${Number(plan?.monthly || 0) > 0
      ? `<button class="btn btn-ghost btn-sm" type="button" disabled>${t("Subscribe — opening soon", "Subscribe — ترتیب باقی ہے")}</button>
         <p class="fn-meta">${t("Subscription payment opens later. CEO/admin can grant Premium manually today.",
           "Subscription ادائیگی بعد میں کھلے گی۔ آج CEO/admin دستی طور پر Premium دے سکتا ہے۔")}</p>`
      : `<p class="fn-meta">${t("Every account starts here.", "ہر اکاؤنٹ یہیں سے شروع ہوتا ہے۔")}</p>`}</div>`;
  const plansHtml = (pricing) => `
    <div class="list-card"><h3>${t("Subscription plans — Tutor", "Subscription plans — استاد")}</h3>
    <div class="grid grid-2">${planCard(pricing.plans?.tutor?.free, t("Tutor", "استاد"))}
    ${planCard(pricing.plans?.tutor?.premium, t("Tutor Premium", "استاد Premium"))}</div></div>
    <div class="list-card"><h3>${t("Subscription plans — Institute", "Subscription plans — ادارہ")}</h3>
    <div class="grid grid-2">${planCard(pricing.plans?.institute?.free, t("Institute", "ادارہ"))}
    ${planCard(pricing.plans?.institute?.premium, t("Institute Premium", "ادارہ Premium"))}</div></div>`;
  async function mountPricing(el) {
    const pricing = await api.pricingSettings();
    const pub = await api.publicPricing().catch(() => ({}));
    const mComm = Number(pub.marketplace_commission_percent ?? pricing.marketplaceCommission ?? 15);
    const aComm = Number(pub.academy_commission_percent ?? pricing.academyCommission ?? 20);
    const leadUsd = (pricing.offerCredits * pricing.creditPriceUsd).toFixed(2);
    const plainHtml = `<div class="list-card"><h3>${t("What it costs — plain numbers", "قیمت کیا ہے — سادہ اعداد میں")}</h3>
      <p class="note">${t("Payments are opening soon — today no money is taken, no card is asked for, and free credits keep everything usable. Prices below are the live admin settings and can change before payments open.", "ادائیگیاں جلد کھلیں گی — آج کوئی رقم نہیں لی جاتی، کارڈ نہیں مانگا جاتا، اور مفت کریڈٹ سے سب چلتا ہے۔ نیچے قیمتیں لائیو ایڈمن ترتیبات ہیں اور ادائیگی کھلنے سے پہلے بدل سکتی ہیں۔")}</p>
      <div class="grid grid-2">
        <div class="card"><h3>${t("For students & parents", "طلبہ اور والدین کے لیے")}</h3><ul>
          <li>${t("Searching, posting a requirement and messaging: free.", "تلاش، ضرورت لکھنا اور پیغام: مفت۔")}</li>
          <li>${t("Lesson fee is set by the tutor and shown on the profile before you book.", "سبق کی فیس استاد مقرر کرتا ہے اور بکنگ سے پہلے پروفائل پر نظر آتی ہے۔")}</li>
          <li><b>Student Premium: USD ${esc(pricing.studentPremiumUsd)} / ${t("month", "مہینہ")}</b> — ${t("priority matching, featured requirement, Premium badge. Optional; buying opens with payments.", "ترجیحی ملاپ، نمایاں ضرورت، Premium بیج۔ اختیاری ہے؛ خریدنا ادائیگی کے ساتھ کھلے گا۔")}</li>
          <li>${t("1 free trial per learner + tutor. Teacher misses a class: make-up class or credit. Cancel/reschedule up to 12 hours before.", "ہر طالب علم + استاد کے لیے 1 مفت آزمائشی سبق۔ استاد کلاس چھوڑے تو متبادل کلاس یا کریڈٹ۔ 12 گھنٹے پہلے تک منسوخ/تبدیل۔")}</li></ul></div>
        <div class="card"><h3>${t("For tutors", "اساتذہ کے لیے")}</h3><ul>
          <li><b>${esc(pricing.freeOffers)} ${t("free leads", "مفت لیڈز")}</b> ${t("once in your lifetime as an approved tutor — they never reset daily or monthly.", "منظور شدہ استاد کے لیے زندگی میں ایک بار — روزانہ یا ماہانہ دوبارہ نہیں ملتیں۔")}</li>
          <li>${t("After that, one lead (offer) costs", "اس کے بعد ایک لیڈ (پیشکش) پر")} <b>${esc(pricing.offerCredits)} ${t("credits", "کریڈٹ")}</b> ≈ USD ${leadUsd} ${t("at", "بہ حساب")} USD ${esc(pricing.creditPriceUsd)}/${t("credit", "کریڈٹ")}.</li>
          <li>${t("100 free credits on signup + 10 free every day. Replies in a conversation are free.", "سائن اپ پر 100 مفت کریڈٹ + روزانہ 10 مفت۔ گفتگو کے اندر جواب مفت ہیں۔")}</li>
          <li>${t("Lead refund: credits are returned if a lead is invalid, spam, or unread after 7 days (admin checks).", "لیڈ واپسی: اگر لیڈ غلط، spam ہو یا 7 دن تک نہ پڑھی جائے تو کریڈٹ واپس (ایڈمن جانچ کے بعد)۔")}</li>
          <li>${t("Featured promotion:", "Featured پروموشن:")} ${esc(pricing.promotion.credits)} ${t("credits for", "کریڈٹ، مدت")} ${esc(pricing.promotion.days)} ${t("days, always labelled Featured.", "دن، ہمیشہ Featured لکھا ہوتا ہے۔")}</li></ul></div>
        <div class="card"><h3>${t("Teacher plans (optional)", "استاد plans (اختیاری)")}</h3><ul>
          <li><b>Starter USD ${esc(pricing.teacherPlansUsd.starter)}/${t("month", "مہینہ")}</b> — ${t("25% lead-credit discount, no badge, standard listing (no search-ranking benefit), free leads + credits as above.", "25% لیڈ کریڈٹ رعایت، بیج نہیں، معیاری لسٹنگ (درجہ بندی کا فائدہ نہیں)، مفت لیڈز + کریڈٹ اوپر کے مطابق۔")}</li>
          <li><b>Pro USD ${esc(pricing.teacherPlansUsd.pro)}/${t("month", "مہینہ")}</b> — ${t("25% lead-credit discount at Starter; Pro adds the Premium badge + 50% lead-credit discount. No tier buys search ranking.", "Starter پر 25% لیڈ کریڈٹ رعایت؛ Pro میں Premium بیج + 50% لیڈ رعایت۔ کوئی درجہ تلاش کی درجہ بندی نہیں خریدتا۔")}</li>
          <li><b>Premium USD ${esc(pricing.teacherPlansUsd.premium)}/${t("month", "مہینہ")}</b> — ${t("everything in Pro, Premium badge, 50% lead-credit discount, 50% promotion (Featured) discount and priority support. No tier buys search ranking.", "Pro کی سب سہولتیں، Premium بیج، 50% لیڈ رعایت، 50% پروموشن (Featured) رعایت اور ترجیحی سپورٹ۔ کوئی درجہ تلاش کی درجہ بندی نہیں خریدتا۔")}</li>
          <li>${t("Free plan stays free. Cancel any time; access continues until the paid period ends. No plan charges while payments are off.", "Free plan مفت رہے گا۔ کبھی بھی منسوخ کریں؛ ادا شدہ مدت کے اختتام تک رسائی رہے گی۔ ادائیگی بند ہونے تک کوئی plan رقم نہیں لیتا۔")}</li></ul></div>
        <div class="card"><h3>${t("Commission (only when payments open)", "کمیشن (صرف ادائیگی کھلنے پر)")}</h3><ul>
          <li>${t("Marketplace lessons paid through Leresta:", "Leresta کے ذریعے ادا شدہ مارکیٹ پلیس اسباق:")} <b>${esc(mComm)}%</b>.</li>
          <li>${t("HAMNA Academy lessons paid through the platform:", "پلیٹ فارم کے ذریعے ادا شدہ HAMNA اکیڈمی اسباق:")} <b>${esc(aComm)}%</b>.</li>
          <li>${t("One commission per payment — never both together. Example: a USD 100 marketplace lesson keeps USD", "فی ادائیگی ایک ہی کمیشن — دونوں کبھی ساتھ نہیں۔ مثال: USD 100 کے مارکیٹ پلیس سبق پر USD")} ${esc((100 - mComm).toFixed(0))} ${t("for the tutor before any provider fees.", "استاد کے لیے، provider فیس سے پہلے۔")}</li></ul>
          <p><a href="/ranking">${t("How ranking works →", "ترتیب کیسے بنتی ہے ←")}</a></p></div>
      </div></div>`;
    const credits = S.user ? await api.myCredits(S.user.id).catch(() => null) : null;
    const mine = credits ? `<div class="stat-grid">
      ${stat(t("Your credit balance", "آپ کا کریڈٹ بیلنس"), credits.balance)}
      ${stat(t("Free offers left", "باقی مفت offers"), freeOffersLeft(pricing, credits) + " / " + pricing.freeOffers)}
      </div>
      <p class="note">${freeOffersLeft(pricing, credits) > 0
        ? t("Your next offer is FREE — no points will be taken.", "آپ کی اگلی offer مفت ہے — کوئی points نہیں کٹیں گے۔")
        : t("Your free offers are used. Each offer now costs", "آپ کی مفت offers ختم ہو گئیں۔ اب ہر offer پر") + " " + esc(pricing.offerCredits) + " " + t("credits (Premium: half).", "کریڈٹ لگیں گے (Premium: آدھے)۔")}</p>` : "";
    setHtml(el, `<section class="section"><div class="wrap">
      ${mine}${plainHtml}${packsHtml(pricing)}${plansHtml(pricing)}${L.payment()}</div></section>`);
  }
  async function mountCredits(el, section = "credits") {
    if (!gate(el, ["learner", "guardian", "tutor"])) return;
    const [credits, bookings, payouts, pricing] = await Promise.all([
      api.myCredits(S.user.id), api.myBookings(S.user.id).catch(() => []),
      Promise.resolve(null), api.pricingSettings().catch(() => null)]);
    const payoutsReal = S.profile.role === "tutor" ? await api.myPayoutRequests(S.user.id).catch(() => []) : [];
    const completed = bookings.filter((b) => String(b.status).toLowerCase() === "completed" && b.tutor_id === S.user.id);
    const byCurrency = {};
    completed.forEach((b) => { if (b.rate != null) byCurrency[b.currency || "USD"] = (byCurrency[b.currency || "USD"] || 0) + Number(b.rate); });
    const creditsHtml = `
      <div data-p39c-wallet data-balance="${credits.balance}" data-purchased="${credits.purchasedCredits ?? 0}" data-promo="${credits.promoCredits ?? credits.balance}" data-earnings-usd="${credits.earningsUsd ?? 0}" data-free-offers-used="${credits.freeOffersUsed ?? ""}"></div>
      <div class="stat-grid">${stat(t("Credit balance", "کریڈٹ بیلنس"), credits.balance)}
      ${stat(t("Purchased credits", "خریدے گئے کریڈٹ"), credits.purchasedCredits ?? 0)}
      ${stat(t("Free / promo credits", "مفت / پرومو کریڈٹ"), credits.promoCredits ?? credits.balance)}
      ${stat(t("Earnings balance (USD, paid out only when payments open)", "کمائی بیلنس (USD، ادائیگی کھلنے پر ہی ملے گا)"), credits.earningsUsd ?? 0)}
      ${pricing ? stat(t("Free offers left", "باقی مفت offers"), freeOffersLeft(pricing, credits) + " / " + pricing.freeOffers) : ""}
      ${stat(t("Completed lessons (as tutor)", "مکمل اسباق (بطور استاد)"), completed.length)}</div>
      <div class="list-card"><h3>${t("How credits work", "کریڈٹ کیسے کام کرتے ہیں")}</h3>
      <p>${t("Purchased credits, free/promo credits and earnings are separate balances; promo credits are spent first and cannot be cashed out. Your first 3 offers as an approved tutor are free once in your lifetime (they do not reset daily or monthly); a lead that is invalid, spam, or unread after 7 days can be refunded by admin. Every account got 100 free credits. Sending an offer to a student requirement costs 10 credits; replies inside a conversation are free. Claim 10 free credits every day below. Buying credits and Premium membership open when payments open — no price is charged and no card is asked.",
        "ہر اکاؤنٹ کو 100 مفت کریڈٹ ملے۔ طالب علم کی ضرورت پر پیشکش بھیجنے پر 10 کریڈٹ لگتے ہیں؛ گفتگو کے اندر جواب مفت ہیں۔ نیچے روزانہ 10 مفت کریڈٹ لیں۔ ادائیگی بند ہونے تک کریڈٹ خریدنا اور Premium رکنیت جلد کھلے گا — کوئی قیمت نہیں لی جاتی اور کارڈ نہیں مانگا جاتا۔")}</p>
      <div class="fn-actions"><button class="btn btn-primary btn-sm" type="button" id="fn-claim">${t("Claim today's 10 free credits", "آج کے 10 مفت کریڈٹ لیں")}</button>
      <button class="btn btn-ghost btn-sm" type="button" disabled>${t("Buy credits — opening soon", "کریڈٹ خریدیں — ترتیب باقی ہے")}</button>
      <button class="btn btn-ghost btn-sm" type="button" disabled>${t("Premium membership — opening soon", "Premium رکنیت — ترتیب باقی ہے")}</button></div>
      <p class="fn-meta">${t("Premium (when payments open) adds a labelled paid-plan badge and earlier access; it does not change search order to new requirements. Admin can already grant Premium manually.",
        "Premium (جب ادائیگی کھلے گی) تلاش میں اوپر لائے گا اور نئی ضرورتوں تک پہلے رسائی دے گا۔ ایڈمن ابھی بھی دستی طور پر Premium دے سکتا ہے۔")}</p></div>
      <div class="list-card"><h3>${t("Credit history", "کریڈٹ کی تاریخ")}</h3>
      ${credits.transactions.length ? credits.transactions.map((x) => `<p>${x.delta > 0 ? "+" : ""}${esc(x.delta)} · ${esc(String(x.reason).replace(/_/g, " "))} · <small>${esc(when(x.created_at))}</small></p>`).join("")
        : `<p>${t("No credit movements yet.", "ابھی کریڈٹ کی کوئی حرکت نہیں۔")}</p>`}</div>
      ${pricing ? packsHtml(pricing) + plansHtml(pricing) : ""}${referralCard()}${L.payment()}`;
    const earningsHtml = S.profile.role === "tutor" ? `<div class="list-card"><h3>${t("Earnings (agreed rates, not paid here)", "کمائی (طے شدہ فیس، یہاں ادا نہیں ہوئی)")}</h3>
      ${Object.keys(byCurrency).length ? Object.entries(byCurrency).map(([c, v]) => `<p><b>${esc(c)} ${esc(v.toFixed(2))}</b> — ${t("from completed lessons at agreed rates. This is not money held by Leresta; payments open soon.",
        "مکمل اسباق کی طے شدہ فیس سے۔ یہ Leresta کے پاس موجود رقم نہیں؛ ادائیگی/ایسکرو جلد کھلے گا۔")}</p>`).join("")
        : `<p>${t("No completed lessons yet, so no earnings to show. Nothing is invented.", "ابھی کوئی مکمل سبق نہیں، اس لیے دکھانے کے لیے کمائی نہیں۔ کچھ فرض نہیں کیا جاتا۔")}</p>`}
      <form id="fn-payout"><div class="form-grid">
        ${field(t("Payout request amount", "ادائیگی درخواست کی رقم"), input("amount", 'type="number" min="0" step="any" required'))}
        ${field(t("Currency", "کرنسی"), currencySel("currency"))}
        ${field(t("Preferred method (no account numbers here)", "پسندیدہ طریقہ (یہاں اکاؤنٹ نمبر نہ لکھیں)"), input("method", `maxlength="120" placeholder="${t("e.g. bank transfer, Payoneer", "مثلاً بینک ٹرانسفر، Payoneer")}"`))}
      </div><div class="form-actions"><button class="btn btn-ghost btn-sm" type="submit">${t("Request payout (admin reviews; no money moves yet)", "ادائیگی کی درخواست (ایڈمن جائزہ لے گا؛ ابھی رقم نہیں جائے گی)")}</button></div></form>
      ${payoutsReal.length ? payoutsReal.map((x) => `<p>${money(x.amount, x.currency)} ${pill(x.status)} ${esc(x.review_reason || "")}</p>`).join("") : ""}</div>
      ${L.payment()}` : "";
    setHtml(el, dash(section === "earnings" ? "tutor/earnings" : "credits",
      section === "earnings" ? earningsHtml : creditsHtml));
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
    setHtml(el, dash("learner/favourites", mine.length ? `<div class="grid grid-3">${mine.map(tutorCard).join("")}</div>`
      : emptyState("user", "", t("No favourite tutors yet", "ابھی کوئی پسندیدہ استاد نہیں"),
          t("Open a tutor profile and tap Save as favourite.", "استاد پروفائل کھول کر پسندیدہ میں محفوظ کریں دبائیں۔"),
          `<a class="btn btn-primary" href="/tutors">${t("Find tutors", "استاد تلاش کریں")}</a>`)));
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
      <div class="form-card" id="fn-mfa"><h3>${t("Security — Google Authenticator (MFA)", "سیکیورٹی — Google Authenticator (MFA)")}</h3>
      <p class="fn-meta">${t("Checking authenticator status…", "authenticator کی حالت جانچی جا رہی ہے…")}</p></div>
      <div class="form-card"><h3>${t("Notification preferences", "اطلاعات کی ترجیحات")}</h3>
      <form id="fn-prefs">
        <label class="check"><input type="checkbox" name="inApp" ${prefs.in_app !== false ? "checked" : ""}> <span>${t("In-app notifications", "ایپ کے اندر اطلاعات")}</span></label>
        <label class="check"><input type="checkbox" name="email" ${prefs.email !== false ? "checked" : ""}> <span>${t("Email notifications (start after SMTP setup)", "ای میل اطلاعات (SMTP ترتیب کے بعد شروع ہوں گی)")}</span></label>
        <div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save preferences", "ترجیحات محفوظ کریں")}</button></div></form>
      <div class="fn-actions"><span><b>${t("Language", "زبان")}:</b></span>
        <button class="btn ${lang === "en" ? "btn-primary" : "btn-ghost"} btn-sm" type="button" data-lang="en">English</button>
        <button class="btn ${lang === "ur" ? "btn-primary" : "btn-ghost"} btn-sm" type="button" data-lang="ur">اردو</button></div>
      <p class="fn-meta">${t("More interface languages are opening soon.", "مزید انٹرفیس زبانیں جلد آ رہے ہیں۔")}</p></div>
      `));
    if (mfa) mfa.mountSettings($f("#fn-mfa", el), { heading: true, eligible: mfaEligible() });
    $$f("[data-lang]", el).forEach((b) => b.onclick = () => {
      lang = b.dataset.lang; localStorage.setItem("tuvio-lang", lang); render(false); });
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
    if (!gate(el, ["admin", "super_admin"], "verify_teacher")) return;
    const rows = await api.adminDocuments();
    setHtml(el, dash("admin/documents", rows.length ? rows.map((d) => `<div class="list-card">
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
    if (!gate(el, ["admin", "super_admin"], "announcements")) return;
    const rows = await api.announcements().catch(() => []);
    setHtml(el, dash("admin/announcements", `
      <div class="form-card"><h3>${t("New announcement", "نیا اعلان")}</h3>
      <form id="fn-announce"><div class="form-grid">
        ${field(t("Title *", "عنوان *"), input("title", 'required maxlength="200"'), true)}
        ${field(t("Message *", "پیغام *"), `<textarea name="body" required maxlength="2000"></textarea>`, true)}
        ${field(t("Audience", "کس کے لیے"), sel("audience", [["all", t("Everyone", "سب")], ["tutor", roleName("tutor")], ["learner", roleName("learner")], ["guardian", roleName("guardian")], ["institute", roleName("institute")], ["admin", roleName("admin")], ["super_admin", roleName("super_admin")]]))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Publish announcement", "اعلان شائع کریں")}</button></div></form></div>
      ${rows.length ? rows.map((a) => `<div class="list-card"><h3>${esc(a.title)} ${pill(a.audience)}</h3><p>${esc(a.body)}</p>
        <p class="fn-meta">${esc(when(a.created_at))}</p></div>`).join("") : `<p class="lead">${t("No announcements yet.", "ابھی کوئی اعلان نہیں۔")}</p>`}`));
    onSubmit($f("#fn-announce", el), async (f) => {
      await api.adminCreateAnnouncement(Object.fromEntries(f));
      S.flash = t("Announcement published.", "اعلان شائع ہو گیا۔"); render(false); });
  }
  async function mountAdminReports(el) {
    if (!gate(el, ["admin", "super_admin"], "reports")) return;
    const rows = await api.adminReports();
    setHtml(el, dash("admin/reports", rows.length ? rows.map((r) => `<div class="list-card">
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
    if (!gate(el, ["admin", "super_admin"], "payout_requests")) return;
    const rows = await api.adminPayoutRequests();
    setHtml(el, dash("admin/payouts", `<p class="note">${t("Payments are opening soon: approving here records the decision only, no money moves.",
      "ادائیگی جلد کھلے گا: یہاں منظوری صرف فیصلہ درج کرتی ہے، رقم نہیں جاتی۔")}</p>` +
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


  /* ---------- admin overview / users / settings, tutor analytics ---------- */
  /* Three SEPARATE staff homes (user order 2026-12-17): Admin home,
     CEO home and Super Admin home are three different profiles/pages,
     each with its own title, profile header and only its own content.
     A super_admin (CEO account) can open all three; a plain admin can
     open only Admin home and gets a clear notice on the other two. */
  async function mountAdminHome(el, kind) {
    if (!gate(el, ["admin", "super_admin"], "*")) return;
    const homes = {
      admin: { route: "admin", label: t("Admin", "ایڈمن"),
        title: t("Admin home", "ایڈمن ہوم") },
      ceo: { route: "ceo", label: t("CEO", "CEO"),
        title: t("CEO home", "CEO ہوم") },
      super: { route: "super-admin", label: t("Super Admin", "سپر ایڈمن"),
        title: t("Super Admin home", "سپر ایڈمن ہوم") }
    };
    const home = homes[kind] || homes.admin;
    if (kind !== "admin" && !isSuperAdmin()) {
      setHtml(el, dash("admin", emptyState("shield", "403",
        `${home.title} — ${t("separate profile, CEO / Super Admin only", "الگ پروفائل، صرف CEO / سپر ایڈمن")}`,
        t("Admin, CEO and Super Admin are three separate profiles. Your account is Admin, so this home does not open for you. The database enforces the same rule.",
          "ایڈمن، CEO اور سپر ایڈمن تین الگ پروفائلز ہیں۔ آپ کا اکاؤنٹ ایڈمن ہے، اس لیے یہ ہوم آپ کے لیے نہیں کھلے گا۔ ڈیٹا بیس بھی یہی اصول نافذ کرتا ہے۔"),
        `<a class="btn btn-primary" href="/admin">${t("Go to Admin home", "ایڈمن ہوم پر جائیں")}</a>`)));
      return;
    }
    const [tutors, institutes, docs, bookings, reports, payouts, tickets, users, posts] = await Promise.all([
      api.submittedTutors().catch(() => []), api.submittedInstitutes().catch(() => []),
      api.adminDocuments().catch(() => []), api.adminBookings().catch(() => []),
      api.adminReports().catch(() => []), api.adminPayoutRequests().catch(() => []),
      api.adminTickets().catch(() => []), api.adminUsers().catch(() => []),
      api.adminPosts().catch(() => [])]);
    const postedToday = posts.some((x) => x.status === "published" && x.publish_at
      && new Date(x.publish_at).toDateString() === new Date().toDateString());
    const flagged = bookings.filter((b) => b.admin_flag).length;
    const card = (href, ic, title, n, note) => `<a class="card" href="/${href}" style="text-decoration:none">
      <span class="icon-box">${icon(ic, 24)}</span><h3>${title}</h3>
      <p><b style="font-size:1.5rem">${esc(n)}</b> ${note}</p></a>`;
    const profileHeader = `<div class="list-card"><div class="fn-card-top">
      ${avatarHtml(S.profile.display_name, S.profile.photo_path || "", 64)}
      <div><span class="public-id">${esc(home.label)}</span>
      <h3>${esc(S.profile.display_name || S.user.email || "")} — ${home.title}</h3>
      <p class="fn-meta">${esc(S.user.email || "")}${S.profile.public_id ? " · " + esc(S.profile.public_id) : ""}</p></div></div>
      <p>${kind === "admin"
        ? t("This is the Admin profile: day-to-day admin tasks — tutor and institute approvals, documents, bookings, reports and support. CEO and Super Admin are separate profiles with their own homes.",
            "یہ ایڈمن پروفائل ہے: روزمرہ ایڈمن کام — استاد اور ادارہ منظوریاں، دستاویزات، بکنگز، رپورٹس اور معاونت۔ CEO اور سپر ایڈمن الگ پروفائلز ہیں، ان کے اپنے ہوم ہیں۔")
        : kind === "ceo"
        ? t("This is the CEO profile: business overview, roles and permissions, platform settings and reports. It is separate from the Admin home and the Super Admin home.",
            "یہ CEO پروفائل ہے: کاروباری جائزہ، کردار اور اجازتیں، پلیٹ فارم ترتیبات اور رپورٹس۔ یہ ایڈمن ہوم اور سپر ایڈمن ہوم سے الگ ہے۔")
        : t("This is the Super Admin profile: users, roles, permissions and system control. It is separate from the Admin home and the CEO home.",
            "یہ سپر ایڈمن پروفائل ہے: صارفین، کردار، اجازتیں اور نظام کا کنٹرول۔ یہ ایڈمن ہوم اور CEO ہوم سے الگ ہے۔")}</p>
      ${isSuperAdmin() ? `<div class="fn-actions">
        <a class="btn ${kind === "admin" ? "btn-primary" : "btn-outline"} btn-sm" href="/admin">${t("Admin home", "ایڈمن ہوم")}</a>
        <a class="btn ${kind === "ceo" ? "btn-primary" : "btn-outline"} btn-sm" href="/ceo">${t("CEO home", "CEO ہوم")}</a>
        <a class="btn ${kind === "super" ? "btn-primary" : "btn-outline"} btn-sm" href="/super-admin">${t("Super Admin home", "سپر ایڈمن ہوم")}</a>
      </div>` : ""}</div>`;
    const adminCards = `
        ${card("admin/tutors", "shield", t("Tutor approvals", "استاد منظوریاں"), tutors.length, t("waiting for review", "جائزے کے منتظر"))}
        ${card("admin/institutes", "building", t("Institute approvals", "ادارہ منظوریاں"), institutes.length, t("waiting for review", "جائزے کے منتظر"))}
        ${card("admin/documents", "doc", t("Documents", "دستاویزات"), docs.filter((d) => d.status === "submitted").length, t("submitted", "جمع شدہ"))}
        ${card("admin/bookings", "calendar", t("Bookings", "بکنگز"), bookings.length, t("total", "کل"))}
        ${card("admin/reports", "flag", t("Reports", "رپورٹس"), reports.filter((r) => r.status === "open").length, t("open", "کھلی"))}
        ${card("admin/tickets", "inbox", t("Support tickets", "معاونت ٹکٹس"), tickets.length, t("total", "کل"))}
        ${card("admin/announcements", "flag", t("Announcements", "اعلانات"), "→", t("publish by audience", "سامعین کے حساب سے شائع کریں"))}
        ${card("admin/posts", "doc", t("Blog posts (daily)", "بلاگ پوسٹس (روزانہ)"), posts.filter((x) => x.status === "published").length, t("published — daily posting for Google", "شائع شدہ — Google کے لیے روزانہ پوسٹنگ"))}`;
    const ceoCards = `
        ${card("admin/roles", "shield", t("CEO Roles & Permissions", "CEO کردار اور اجازتیں"), "→", t("create roles, assign permissions", "کردار بنائیں، اجازتیں دیں"))}
        ${card("admin/settings", "settings", t("Platform settings", "پلیٹ فارم ترتیبات"), "→", t("payments opening soon", "ادائیگی opening soon"))}
        ${card("admin/reports", "flag", t("Reports", "رپورٹس"), reports.filter((r) => r.status === "open").length, t("open", "کھلی"))}
        ${card("admin/bookings", "calendar", t("Bookings overview", "بکنگز جائزہ"), bookings.length, t("total", "کل"))}
        ${card("admin/payouts", "wallet", t("Payout requests", "ادائیگی درخواستیں"), payouts.filter((x) => x.status === "requested").length, t("requested (record only)", "درخواست شدہ (صرف ریکارڈ)"))}
        ${card("admin/announcements", "flag", t("Announcements", "اعلانات"), "→", t("publish by audience", "سامعین کے حساب سے شائع کریں"))}
        ${card("admin/posts", "doc", t("Blog posts (daily)", "بلاگ پوسٹس (روزانہ)"), posts.filter((x) => x.status === "published").length, t("published", "شائع شدہ"))}
        ${card("admin/users", "users", t("Users overview", "صارفین جائزہ"), users.length, t("accounts", "اکاؤنٹس"))}`;
    const superCards = `
        ${card("admin/users", "users", t("Users & roles", "صارفین اور کردار"), users.length, t("accounts — change roles, suspend", "اکاؤنٹس — کردار بدلیں، suspend کریں"))}
        ${card("admin/roles", "shield", t("Roles & Permissions", "کردار اور اجازتیں"), "→", t("who can do what", "کون کیا کر سکتا ہے"))}
        ${card("admin/settings", "settings", t("System / platform settings", "نظام / پلیٹ فارم ترتیبات"), "→", t("payments opening soon", "ادائیگی opening soon"))}
        ${card("admin/documents", "doc", t("Documents", "دستاویزات"), docs.filter((d) => d.status === "submitted").length, t("submitted", "جمع شدہ"))}
        ${card("admin/reports", "flag", t("Reports", "رپورٹس"), reports.filter((r) => r.status === "open").length, t("open", "کھلی"))}
        ${card("admin/tickets", "inbox", t("Support tickets", "معاونت ٹکٹس"), tickets.length, t("total", "کل"))}`;
    setHtml(el, dash(home.route, `
      ${profileHeader}
      ${kind !== "super" && hasPerm("manage_posts") && !postedToday ? `<p class="note amber" role="alert"><b>${t("Daily posting: no blog post published today yet.",
        "روزانہ پوسٹنگ: آج ابھی کوئی بلاگ پوسٹ شائع نہیں ہوئی۔")}</b>
        <a href="/admin/posts">${t("Publish today's article", "آج کا مضمون شائع کریں")} →</a></p>` : ""}
      ${kind === "admin" && flagged ? `<p class="note amber" role="alert"><b>${esc(flagged)} ${t("booking(s) flagged — a participant is suspended.",
        "بکنگز flagged ہیں — ایک شریک suspend ہے۔")}</b> <a href="/admin/bookings">${t("Open bookings", "بکنگز کھولیں")} →</a></p>` : ""}
      <div class="grid grid-3">${kind === "admin" ? adminCards : kind === "ceo" ? ceoCards : superCards}</div>
      ${kind === "super" ? "" : await announcementsCard()}`));
  }
  async function mountAdminUsers(el) {
    if (!gate(el, ["admin", "super_admin"], hasPerm("suspend_users") ? "suspend_users" : "manage_users")) return;
    const users = await api.adminUsers();
    const roleOptions = ["learner", "guardian", "tutor", "institute", "admin", "super_admin"];
    const userCard = (u) => {
      const susp = u.status === "suspended"
        && (!u.suspended_until || new Date(u.suspended_until) > new Date());
      const canSuspend = hasPerm("suspend_users") && String(u.id) !== String(S.user.id)
        && u.role !== "super_admin" && (u.role !== "admin" || isSuperAdmin());
      return `<div class="list-card">
        <h3>${esc(u.display_name || "—")} <span class="status-pill">${esc(roleName(u.role))}</span> ${pill(susp ? "suspended" : u.status)}</h3>
        <p class="fn-meta">${esc([u.city, u.country, u.timezone].filter(Boolean).join(" · "))}
          · ${t("joined", "شامل ہوئے")} ${esc(when(u.created_at))}</p>
        ${susp ? `<p class="note amber"><b>${t("Suspended", "Suspend شدہ")}:</b> ${esc(u.suspended_reason || "")}
          ${u.suspended_until ? "· " + t("until", "تک") + " " + esc(when(u.suspended_until))
            : "· " + t("permanent", "مستقل")}</p>` : ""}
        ${isSuperAdmin() && String(u.id) !== String(S.user.id) ? `<form data-set-role="${esc(u.id)}"><div class="form-grid">
          ${field(t("Role", "کردار"), sel("role", roleOptions.map((r) => [r, roleName(r)]), u.role))}
        </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save role", "کردار محفوظ کریں")}</button></div></form>` : ""}
        ${canSuspend && !susp ? `<form data-suspend="${esc(u.id)}"><div class="form-grid">
          ${field(t("Suspend reason *", "Suspend وجہ *"), input("reason", 'required maxlength="300" placeholder="e.g. spam / fake documents"'), true)}
          ${field(t("Days (empty = permanent)", "دن (خالی = مستقل)"), input("days", 'type="number" min="1" max="3650" placeholder="7"'))}
        </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Suspend user", "صارف suspend کریں")}</button></div>
        <p class="fn-meta">${t("Suspended: listing hidden from search, cannot send offers/messages/bookings. Existing bookings are flagged for admin. Only CEO can suspend an admin; nobody can suspend the CEO.",
          "Suspend ہونے پر: لسٹنگ تلاش سے چھپ جائے گی، پیشکش/پیغام/بکنگ نہیں بھیج سکے گا۔ موجودہ بکنگز ایڈمن کے لیے flagged ہوں گی۔ ایڈمن کو صرف CEO suspend کر سکتا ہے؛ CEO کو کوئی suspend نہیں کر سکتا۔")}</p></form>` : ""}
        ${["tutor","institute"].includes(u.role) && hasPerm("credits_grant") ? `<form data-grant-premium="${esc(u.id)}" data-kind="${esc(u.role)}"><div class="form-grid">
          ${field(t("Grant Premium days (manual, no payment)", "Premium دن دیں (دستی، ادائیگی نہیں)"), input("days", 'type="number" min="1" max="3650" value="30" required'))}
        </div><div class="form-actions"><button class="btn btn-ghost btn-sm" type="submit">${t("Grant Premium", "Premium دیں")}</button></div></form>` : ""}
        ${canSuspend && susp ? `<form data-unsuspend="${esc(u.id)}"><div class="form-actions">
          <button class="btn btn-primary btn-sm" type="submit">${t("Unsuspend / restore user", "Suspend ختم / صارف بحال کریں")}</button></div></form>` : ""}
      </div>`;
    };
    setHtml(el, dash("admin/users", `
      <p class="note">${isSuperAdmin()
        ? t("Super Admin / CEO only: you can change any user's role, including making another admin or super admin. You cannot change your own role here, so you cannot lock yourself out.",
            "صرف سپر ایڈمن / CEO: آپ کسی بھی صارف کا کردار بدل سکتے ہیں، دوسرا ایڈمن یا سپر ایڈمن بھی بنا سکتے ہیں۔ اپنا کردار یہاں نہیں بدل سکتے، تاکہ خود باہر نہ ہو جائیں۔")
        : t("Admins can see users here. Changing roles is super admin (CEO) only — a regular admin cannot promote themselves or anyone else, and the database refuses it.",
            "ایڈمن یہاں صارفین دیکھ سکتے ہیں۔ کردار بدلنا صرف سپر ایڈمن (CEO) کا کام ہے — عام ایڈمن خود کو یا کسی اور کو اوپر نہیں کر سکتا، اور ڈیٹا بیس اسے روکتا ہے۔")}</p>
      ${users.length ? users.map(userCard).join("")
      : emptyState("users", "", t("No users yet", "ابھی کوئی صارف نہیں"), "", "")}`));
    $$f("[data-set-role]", el).forEach((form) => onSubmit(form, async (f) => {
      await api.superAdminSetRole(form.dataset.setRole, f.get("role"));
      S.flash = t("Role saved.", "کردار محفوظ ہو گیا۔"); render(false);
    }));
    $$f("[data-suspend]", el).forEach((form) => onSubmit(form, async (f) => {
      await api.adminSuspendUser(form.dataset.suspend, f.get("reason"), f.get("days") || null);
      S.flash = t("User suspended. Their listing is hidden and existing bookings are flagged.",
        "صارف suspend ہو گیا۔ اس کی لسٹنگ چھپ گئی اور موجودہ بکنگز flagged ہیں۔"); render(false);
    }));
    $$f("[data-grant-premium]", el).forEach((form) => onSubmit(form, async (f) => {
      const until = await api.adminGrantPremium(form.dataset.grantPremium, form.dataset.kind, f.get("days"));
      S.flash = t("Premium granted until", "Premium دیا گیا، مدت تک") + " " + when(until); render(false);
    }));
    $$f("[data-unsuspend]", el).forEach((form) => onSubmit(form, async () => {
      await api.adminUnsuspendUser(form.dataset.unsuspend);
      S.flash = t("User restored.", "صارف بحال ہو گیا۔"); render(false);
    }));
  }
  async function mountAdminSettings(el) {
    if (!gate(el, ["admin", "super_admin"], "platform_settings")) return;
    const rows = await api.adminSettings().catch(() => []);
    const terms = await api.promotionTerms().catch(() => ({ credits: 50, days: 7 }));
    const pricing = await api.pricingSettings().catch(() => null);
    const biz = { commission_percent:15, academy_commission_percent:20, credit_price_usd:0.10,
      free_leads:3, lead_credits:10, lead_refund_rule:"invalid_or_spam_or_unread_7d",
      home_tuition_enabled:false, verification_fee_enabled:false, verification_fee_usd:5,
      free_trial_classes:1, cancellation_hours:12, teacher_missed_rule:"makeup_or_credit",
      recording_default_off:true, student_premium_usd:49, teacher_starter_usd:4.99,
      teacher_pro_usd:9.99, teacher_premium_usd:19.99, payments_enabled:false,
      ...(await api.businessSettings().catch(() => ({}))) };
    const plan = (kind, tier) => pricing?.plans?.[kind]?.[tier] || {};
    const featText = (kind, tier) => (plan(kind, tier).features || []).join("\n");
    setHtml(el, dash("admin/settings", `
      <div class="list-card"><h3>${t("Platform settings", "پلیٹ فارم ترتیبات")}</h3>
      <p>${t("These are the real stored settings. Payments stay opening soon/OFF. Commission and prices below are owner-approved defaults, admin-editable; no live charge without owner approval.",
        "یہ اصل محفوظ ترتیبات ہیں۔ ادائیگی جلد کھلے گی اور کمیشن اس وقت تک مقرر نہیں جب تک مالک لکھ کر فیصلہ نہ کرے — یہ صفحہ رقم کی کوئی قدر فرض یا تبدیل نہیں کرتا۔")}</p>
      ${rows.length ? `<dl class="kv">${rows.map((r) => `<div><dt dir="ltr">${esc(r.key)}</dt>
        <dd dir="ltr">${esc(JSON.stringify(r.value))}</dd></div>`).join("")}</dl>`
        : `<p>${t("No settings rows could be loaded.", "ترتیبات لوڈ نہیں ہو سکیں۔")}</p>`}
      </div>
      <div class="form-card"><h3>${t("Promotion (Featured) price", "پروموشن (Featured) قیمت")}</h3>
      <p class="fn-meta">${t("Tutor and institute listings carry a labelled Featured — sponsored badge while promoted; search order is not sold. Change the credit cost and days here; existing promotions keep their end date. Admin/CEO can also grant promotion free from CEO Roles & Permissions.",
        "پروموٹ ہونے پر استاد اور ادارے کی لسٹنگ تلاش میں سب سے اوپر آتی ہے۔ کریڈٹ قیمت اور دن یہاں بدلیں؛ موجودہ پروموشن کی آخری تاریخ وہی رہے گی۔ ایڈمن/CEO، CEO Roles & Permissions سے مفت پروموشن بھی دے سکتا ہے۔")}</p>
      <form id="fn-promo-terms"><div class="form-grid">
        ${field(t("Credits cost", "کریڈٹ قیمت"), input("credits", `type="number" min="0" max="100000" required value="${esc(terms.credits)}"`))}
        ${field(t("Days", "دن"), input("days", `type="number" min="1" max="365" required value="${esc(terms.days)}"`))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save promotion price", "پروموشن قیمت محفوظ کریں")}</button></div></form></div>
      ${pricing ? `
      <div class="form-card"><h3>${t("Points (credits) value — CEO editable", "Points (کریڈٹ) کی قیمت — CEO بدل سکتا ہے")}</h3>
      <p class="fn-meta">${t("These prices show on the Pricing page. Buying is opening soon, when payments open; changing a price here charges nobody.",
        "یہ قیمتیں Pricing صفحے پر نظر آتی ہیں۔ ادائیگی کھلنے تک خریدنا جلد کھلے گا؛ یہاں قیمت بدلنے سے کسی سے رقم نہیں لی جاتی۔")}</p>
      <form id="fn-credit-packs"><div class="form-grid">
        ${pricing.packs.map((pk, i) => `
          ${field(t("Pack", "Pack") + " " + (i + 1) + " — " + t("credits", "کریڈٹ"), input("credits" + i, `type="number" min="1" max="1000000" required value="${esc(pk.credits)}"`))}
          ${field(t("Price USD", "قیمت USD"), input("price" + i, `type="number" min="0" step="any" required value="${esc(pk.price)}"`))}`).join("")}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save points value", "Points کی قیمت محفوظ کریں")}</button></div></form></div>
      <div class="form-card"><h3>${t("Offers: first free, then points", "Offers: پہلی مفت، پھر points")}</h3>
      <form id="fn-offer-terms"><div class="form-grid">
        ${field(t("Free offers at start", "شروع میں مفت offers"), input("freeOffers", `type="number" min="0" max="100" required value="${esc(pricing.freeOffers)}"`))}
        ${field(t("Credits per offer after that", "اس کے بعد فی offer کریڈٹ"), input("offerCredits", `type="number" min="0" max="1000" required value="${esc(pricing.offerCredits)}"`))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save offer terms", "Offer شرائط محفوظ کریں")}</button></div></form></div>
      <div class="form-card"><h3>${t("Subscription plans — CEO editable", "Subscription plans — CEO بدل سکتا ہے")}</h3>
      <p class="fn-meta">${t("Free plan stays free. Premium subscribe is opening soon, when payments open; grant Premium manually from Users & roles.",
        "Free plan مفت رہے گا۔ Premium subscribe ادائیگی کھلنے تک جلد کھلے گا؛ Premium دستی طور پر Users & roles سے دیں۔")}</p>
      <form id="fn-sub-plans"><div class="form-grid">
        ${field(t("Premium Tutor — monthly USD", "Premium Tutor — ماہانہ USD"), input("tutorMonthly", `type="number" min="0" step="any" required value="${esc(plan("tutor","premium").monthly ?? 9.99)}"`))}
        ${field(t("Premium Tutor — yearly USD", "Premium Tutor — سالانہ USD"), input("tutorYearly", `type="number" min="0" step="any" required value="${esc(plan("tutor","premium").yearly ?? 99)}"`))}
        ${field(t("Premium Tutor features (one per line)", "Premium Tutor خصوصیات (ہر سطر ایک)"), `<textarea name="tutorFeatures" rows="4">${esc(featText("tutor","premium"))}</textarea>`, true)}
        ${field(t("Premium Institute — monthly USD", "Premium Institute — ماہانہ USD"), input("instMonthly", `type="number" min="0" step="any" required value="${esc(plan("institute","premium").monthly ?? 19.99)}"`))}
        ${field(t("Premium Institute — yearly USD", "Premium Institute — سالانہ USD"), input("instYearly", `type="number" min="0" step="any" required value="${esc(plan("institute","premium").yearly ?? 199)}"`))}
        ${field(t("Premium Institute features (one per line)", "Premium Institute خصوصیات (ہر سطر ایک)"), `<textarea name="instFeatures" rows="4">${esc(featText("institute","premium"))}</textarea>`, true)}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save subscription plans", "Subscription plans محفوظ کریں")}</button></div></form></div>` : ""}

      <div class="form-card"><h3>${t("Business settings — commission, credits, toggles", "کاروباری ترتیبات — کمیشن، کریڈٹ، آن/آف")}</h3>
      <p class="fn-meta">${t("Owner-approved defaults (2026-12-17). Payments stay OFF until testing and owner approval; changing a value here charges nobody.",
        "مالک کے منظور شدہ defaults۔ ادائیگی جانچ اور منظوری تک بند رہے گی؛ یہاں قدر بدلنے سے کسی سے رقم نہیں لی جاتی۔")}</p>
      <form id="fn-business-settings"><div class="form-grid">
        ${field(t("Marketplace commission %", "Marketplace کمیشن %"), input("commission_percent", `type="number" min="0" max="100" step="any" required value="${esc(biz.commission_percent)}"`))}
        ${field(t("HAMNA academy commission %", "HAMNA academy کمیشن %"), input("academy_commission_percent", `type="number" min="0" max="100" step="any" required value="${esc(biz.academy_commission_percent)}"`))}
        ${field(t("Credit price USD (each)", "کریڈٹ قیمت USD (فی)"), input("credit_price_usd", `type="number" min="0" step="any" required value="${esc(biz.credit_price_usd)}"`))}
        ${field(t("Free leads at start", "شروع میں مفت leads"), input("free_leads", `type="number" min="0" max="1000" required value="${esc(biz.free_leads)}"`))}
        ${field(t("Credits per lead after free", "مفت کے بعد فی lead کریڈٹ"), input("lead_credits", `type="number" min="0" max="1000" required value="${esc(biz.lead_credits)}"`))}
        ${field(t("Lead refund rule", "Lead refund اصول"), sel("lead_refund_rule", [["invalid_or_spam_or_unread_7d", t("Refund invalid/spam or unread after 7 days", "غلط/spam یا 7 دن نہ پڑھی lead واپس")],["invalid_only", t("Refund invalid/spam only", "صرف غلط/spam واپس")],["none", t("No lead refund", "کوئی lead refund نہیں")]], biz.lead_refund_rule))}
        ${field(t("Home tuition", "گھر پر ٹیوشن"), sel("home_tuition_enabled", [["false", t("OFF (online only)", "بند (صرف آن لائن)")],["true", t("ON", "آن")]], String(!!biz.home_tuition_enabled)))}
        ${field(t("Teacher verification fee", "استاد verification فیس"), sel("verification_fee_enabled", [["false", t("OFF (optional)", "بند (اختیاری)")],["true", t("ON", "آن")]], String(!!biz.verification_fee_enabled)))}
        ${field(t("Verification fee USD", "Verification فیس USD"), input("verification_fee_usd", `type="number" min="0" step="any" required value="${esc(biz.verification_fee_usd)}"`))}
        ${field(t("Free trial classes", "مفت آزمائشی کلاسز"), input("free_trial_classes", `type="number" min="0" max="10" required value="${esc(biz.free_trial_classes)}"`))}
        ${field(t("Cancellation notice (hours)", "منسوخی اطلاع (گھنٹے)"), input("cancellation_hours", `type="number" min="0" max="720" required value="${esc(biz.cancellation_hours)}"`))}
        ${field(t("Teacher-missed class rule", "استاد کی چھوٹی کلاس اصول"), sel("teacher_missed_rule", [["makeup_or_credit", t("Make-up class or refund/credit", "Make-up کلاس یا refund/credit")],["makeup_only", t("Make-up only", "صرف make-up")],["credit_only", t("Refund/credit only", "صرف refund/credit")]], biz.teacher_missed_rule))}
        ${field(t("Recording default", "ریکارڈنگ default"), sel("recording_default_off", [["true", t("OFF — consent only", "بند — صرف اجازت سے")],["false", t("ON", "آن")]], String(biz.recording_default_off !== false)))}
        ${field(t("Student Premium USD/month", "Student Premium USD/ماہ"), input("student_premium_usd", `type="number" min="0" step="any" required value="${esc(biz.student_premium_usd)}"`))}
        ${field(t("Teacher Starter USD/month", "Teacher Starter USD/ماہ"), input("teacher_starter_usd", `type="number" min="0" step="any" required value="${esc(biz.teacher_starter_usd)}"`))}
        ${field(t("Teacher Pro USD/month", "Teacher Pro USD/ماہ"), input("teacher_pro_usd", `type="number" min="0" step="any" required value="${esc(biz.teacher_pro_usd)}"`))}
        ${field(t("Teacher Premium USD/month", "Teacher Premium USD/ماہ"), input("teacher_premium_usd", `type="number" min="0" step="any" required value="${esc(biz.teacher_premium_usd)}"`))}
        ${field(t("Live payments", "Live ادائیگیاں"), sel("payments_enabled", [["false", t("OFF — payments opening soon", "بند — opening soon")]], "false"))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save business settings", "کاروباری ترتیبات محفوظ کریں")}</button></div></form></div>
      ${L.payment()}`));
    onSubmit($f("#fn-business-settings", el), async (f) => {
      const num = (k) => Number(f.get(k));
      await api.saveBusinessSettings({
        commission_percent: num("commission_percent"), academy_commission_percent: num("academy_commission_percent"),
        credit_price_usd: num("credit_price_usd"), free_leads: num("free_leads"), lead_credits: num("lead_credits"),
        lead_refund_rule: f.get("lead_refund_rule"), home_tuition_enabled: f.get("home_tuition_enabled") === "true",
        verification_fee_enabled: f.get("verification_fee_enabled") === "true",
        verification_fee_usd: num("verification_fee_usd"), free_trial_classes: num("free_trial_classes"),
        cancellation_hours: num("cancellation_hours"), teacher_missed_rule: f.get("teacher_missed_rule"),
        recording_default_off: f.get("recording_default_off") === "true",
        student_premium_usd: num("student_premium_usd"), teacher_starter_usd: num("teacher_starter_usd"),
        teacher_pro_usd: num("teacher_pro_usd"), teacher_premium_usd: num("teacher_premium_usd"),
        payments_enabled: false });
      S.flash = t("Business settings saved. Payments remain OFF.", "کاروباری ترتیبات محفوظ ہو گئیں۔ ادائیگیاں بند رہیں گی۔"); render(false);
    });
    onSubmit($f("#fn-credit-packs", el), async (f) => {
      const packs = pricing.packs.map((_, i) => ({
        credits: Number(f.get("credits" + i)), price: Number(f.get("price" + i)) }));
      await api.savePricingSetting("credit_packs", { currency: pricing.currency || "USD", packs });
      S.flash = t("Points value saved.", "Points کی قیمت محفوظ ہو گئی۔"); render(false);
    });
    onSubmit($f("#fn-offer-terms", el), async (f) => {
      await api.savePricingSetting("offer_terms",
        { free_offers: Number(f.get("freeOffers")), offer_credits: Number(f.get("offerCredits")) });
      S.flash = t("Offer terms saved.", "Offer شرائط محفوظ ہو گئیں۔"); render(false);
    });
    onSubmit($f("#fn-sub-plans", el), async (f) => {
      const lines = (v) => String(v || "").split("\n").map((x) => x.trim()).filter(Boolean);
      const plans = JSON.parse(JSON.stringify(pricing.plans || {}));
      plans.tutor = plans.tutor || {}; plans.institute = plans.institute || {};
      plans.tutor.premium = { ...(plans.tutor.premium || {}), name: "Premium Tutor",
        monthly: Number(f.get("tutorMonthly")), yearly: Number(f.get("tutorYearly")),
        features: lines(f.get("tutorFeatures")) };
      plans.institute.premium = { ...(plans.institute.premium || {}), name: "Premium Institute",
        monthly: Number(f.get("instMonthly")), yearly: Number(f.get("instYearly")),
        features: lines(f.get("instFeatures")) };
      await api.savePricingSetting("subscription_plans", plans);
      S.flash = t("Subscription plans saved.", "Subscription plans محفوظ ہو گئے۔"); render(false);
    });
    onSubmit($f("#fn-promo-terms", el), async (f) => {
      await api.savePromotionTerms(f.get("credits"), f.get("days"));
      S.flash = t("Promotion price saved.", "پروموشن قیمت محفوظ ہو گئی۔"); render(false);
    });
  }
  async function mountTutorAnalytics(el) {
    if (!gate(el, ["tutor"])) return;
    const [bundle, bookings, offers, credits, pub] = await Promise.all([
      api.myTutorProfile(S.user.id), api.myBookings(S.user.id),
      api.myOffersAsTutor(S.user.id), api.myCredits(S.user.id).catch(() => ({ balance: 0 })),
      api.publicTutor(S.user.id).catch(() => null)]);
    const completed = bookings.filter((b) => String(b.status).toLowerCase() === "completed");
    setHtml(el, dash("tutor/analytics", `
      ${bundle.profile?.public_id ? `<p>${publicIdPill(bundle.profile.public_id)}</p>` : ""}
      <div class="stat-grid">
        ${stat(t("Profile views", "پروفائل دیکھے گئے"), bundle.profile?.profile_views || 0)}
        ${stat(t("Completed lessons", "مکمل اسباق"), completed.length)}
        ${stat(t("Bookings total", "کل بکنگز"), bookings.length)}
        ${stat(t("Offers sent", "بھیجی گئی پیشکشیں"), offers.length)}
        ${stat(t("Offers accepted", "قبول شدہ پیشکشیں"), offers.filter((o) => String(o.status).toLowerCase() === "accepted").length)}
        ${stat(t("Credit balance", "کریڈٹ بیلنس"), credits.balance)}
        ${stat(t("Rating", "ریٹنگ"), pub?.averageRating != null ? Number(pub.averageRating).toFixed(1) : "—")}
        ${stat(t("Reviews", "رائے"), pub?.reviewCount || 0)}
      </div>
      <div class="list-card"><h3>${t("Your pages", "آپ کے صفحات")}</h3>
      <div class="fn-actions">
        <a class="btn btn-ghost btn-sm" href="/tutor/profile">${t("My tutor profile", "میرا استاد پروفائل")}</a>
        <a class="btn btn-ghost btn-sm" href="/jobs">${t("Jobs / requirements", "کام / ضرورتیں")}</a>
        <a class="btn btn-ghost btn-sm" href="/tutor/earnings">${t("Earnings & payout", "کمائی اور ادائیگی")}</a>
        ${bundle.profile?.public_id ? `<a class="btn btn-primary btn-sm" href="/tutor/${encodeURIComponent(bundle.profile.public_id)}">${t("Open my public teacher page", "میرا عوامی استاد صفحہ کھولیں")}</a>` : ""}
      </div></div>`));
  }


  /* ---------- CEO roles & permissions + staff tools ---------- */
  const permLabel = (perm) => (PERMISSIONS.find(([k]) => k === perm) || [perm, perm])[1];
  async function mountAdminRoles(el) {
    if (!gate(el, ["super_admin"])) return;
    const [roles, assignments, users] = await Promise.all([
      api.customRoles(), api.userCustomRoles(), api.adminUsers()]);
    const userName = (id) => { const u = users.find((x) => String(x.id) === String(id));
      return u ? `${u.display_name || "—"} (${roleName(u.role)})` : id; };
    const roleForm = (r = {}) => `<form data-role-form="${esc(r.id || "")}"><div class="form-grid">
      ${field(t("Role name *", "کردار کا نام *"), input("name", `required maxlength="80" value="${esc(r.name || "")}" placeholder="${t("e.g. Document checker", "مثلاً دستاویز جانچنے والا")}"`))}
      ${field(t("Description", "تفصیل"), input("description", `maxlength="500" value="${esc(r.description || "")}"`))}
      <div class="field full"><label>${t("Permissions — tick what this role may do", "اجازتیں — منتخب کریں یہ کردار کیا کر سکتا ہے")}</label>
      ${PERMISSIONS.map(([k, l]) => `<label class="check"><input type="checkbox" name="permissions" value="${k}" ${(r.permissions || []).includes(k) ? "checked" : ""}> <span>${l}</span></label>`).join("")}
      <p class="fn-meta">${t("The database enforces these: a role with only “Verify teacher documents” can approve documents but cannot change platform settings or roles. Only you (CEO / super admin) can create, edit or assign roles — a regular admin cannot grant themselves more permissions.",
        "ڈیٹا بیس یہ نافذ کرتا ہے: صرف ”استاد دستاویزات تصدیق“ والا کردار دستاویزات منظور کر سکتا ہے مگر پلیٹ فارم ترتیبات یا کردار نہیں بدل سکتا۔ کردار صرف آپ (CEO / سپر ایڈمن) بنا، بدل یا دے سکتے ہیں — عام ایڈمن خود کو زیادہ اجازتیں نہیں دے سکتا۔")}</p></div>
      </div><div class="form-actions">
      <button class="btn btn-primary btn-sm" type="submit">${r.id ? t("Save role", "کردار محفوظ کریں") : t("Create role", "کردار بنائیں")}</button>
      ${r.id ? `<button class="btn btn-ghost btn-sm" type="button" data-del-role="${esc(r.id)}">${t("Delete role", "کردار حذف کریں")}</button>` : ""}
      </div></form>`;
    setHtml(el, dash("admin/roles", `
      <div class="list-card"><h3>${t("Built-in roles", "بنیادی کردار")}</h3>
      <p>${["learner","guardian","tutor","institute","admin","super_admin"].map((r) => pill(roleName(r))).join(" ")}</p>
      <p class="fn-meta">${t("Change a user's built-in role on Users & roles. Custom roles below add staff permissions on top of a normal account.",
        "صارف کا بنیادی کردار Users & roles پر بدلیں۔ نیچے والے اپنے بنائے کردار عام اکاؤنٹ کے اوپر عملے کی اجازتیں دیتے ہیں۔")}</p>
      <div class="fn-actions"><a class="btn btn-ghost btn-sm" href="/admin/users">${t("Users & roles", "صارفین اور کردار")}</a></div></div>
      <div class="form-card"><h3>${t("Create a role", "کردار بنائیں")}</h3>${roleForm()}</div>
      ${roles.length ? roles.map((r) => `<div class="list-card">
        <h3>${esc(r.name)}</h3><p>${esc(r.description || "")}</p>
        <p>${(r.permissions || []).map((perm) => pill(permLabel(perm))).join(" ") || t("No permissions ticked", "کوئی اجازت منتخب نہیں")}</p>
        <p class="fn-meta">${t("Assigned to", "جن کو دیا گیا")}: ${esc(assignments.filter((a) => String(a.role_id) === String(r.id)).map((a) => userName(a.user_id)).join(", ") || "—")}</p>
        <details><summary class="btn btn-ghost btn-sm">${t("Edit role", "کردار بدلیں")}</summary>${roleForm(r)}</details>
        <form data-assign-role="${esc(r.id)}"><div class="form-grid">
          ${field(t("User", "صارف"), sel("userId", users.map((u) => [u.id, `${u.display_name || "—"} (${roleName(u.role)})`])))}
          ${field(t("Action", "عمل"), sel("assign", [["yes", t("Assign this role", "یہ کردار دیں")], ["no", t("Remove this role", "یہ کردار ہٹائیں")]]))}
        </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save assignment", "تفویض محفوظ کریں")}</button></div></form>
      </div>`).join("") : `<p class="lead">${t("No custom roles yet. Create the first one above.", "ابھی کوئی اپنا بنایا کردار نہیں۔ پہلا اوپر بنائیں۔")}</p>`}
      ${await staffToolsHtml(users)}`));
    $$f("[data-role-form]", el).forEach((form) => onSubmit(form, async (f) => {
      await api.ceoSaveCustomRole(form.dataset.roleForm || null, f.get("name"),
        f.get("description"), f.getAll("permissions"));
      S.flash = t("Role saved.", "کردار محفوظ ہو گیا۔"); render(false);
    }));
    $$f("[data-del-role]", el).forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try { await api.ceoDeleteCustomRole(b.dataset.delRole);
        S.flash = t("Role deleted.", "کردار حذف ہو گیا۔"); render(false); }
      catch (e) { b.insertAdjacentHTML("afterend", L.error(e)); b.disabled = false; }
    });
    $$f("[data-assign-role]", el).forEach((form) => onSubmit(form, async (f) => {
      await api.ceoAssignCustomRole(f.get("userId"), form.dataset.assignRole, f.get("assign") === "yes");
      S.flash = t("Assignment saved.", "تفویض محفوظ ہو گئی۔"); render(false);
    }));
    wireStaffTools(el);
  }
  async function staffToolsHtml(users) {
    const list = users || await api.adminUsers().catch(() => []);
    const userSel = (name) => sel(name, list.map((u) =>
      [u.id, `${u.display_name || "—"} (${roleName(u.role)})`]));
    return `<div class="form-card"><h3>${t("Add / edit a teacher", "استاد شامل / تبدیل کریں")}</h3>
      <p class="fn-meta">${t("Pick an existing account and save its teacher listing (headline, about, fee). A new listing goes for review like any other — approval and verification stay separate decisions.",
        "موجودہ اکاؤنٹ منتخب کر کے اس کی استاد لسٹنگ محفوظ کریں (سرخی، تعارف، فیس)۔ نئی لسٹنگ باقیوں کی طرح جائزے میں جائے گی — منظوری اور تصدیق الگ فیصلے رہیں گے۔")}</p>
      <form id="fn-staff-teacher"><div class="form-grid">
        ${field(t("User account", "صارف اکاؤنٹ"), userSel("userId"))}
        ${field(t("Headline", "سرخی"), input("headline", 'maxlength="140"'))}
        ${field(t("About teaching", "تدریس کے بارے میں"), `<textarea name="bio" maxlength="3000"></textarea>`, true)}
        ${field(t("Rate per lesson", "فی سبق فیس"), input("hourlyRate", 'type="number" min="0" step="any"'))}
        ${field(t("Currency", "کرنسی"), currencySel("currency"))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Save teacher listing", "استاد لسٹنگ محفوظ کریں")}</button></div></form></div>
    <div class="form-card"><h3>${t("Grant credits / free promotion", "کریڈٹ / مفت پروموشن دیں")}</h3>
      <form id="fn-staff-credits"><div class="form-grid">
        ${field(t("User", "صارف"), userSel("userId"))}
        ${field(t("Credits to add", "شامل کرنے والے کریڈٹ"), input("amount", 'type="number" min="1" max="100000" required value="50"'))}
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">${t("Grant credits", "کریڈٹ دیں")}</button></div></form>
      <form id="fn-staff-promote"><div class="form-grid">
        ${field(t("User", "صارف"), userSel("userId"))}
        ${field(t("Listing", "لسٹنگ"), sel("kind", [["tutor", t("Teacher listing", "استاد لسٹنگ")], ["institute", t("Institute listing", "ادارہ لسٹنگ")]]))}
        ${field(t("Free promotion days", "مفت پروموشن دن"), input("days", 'type="number" min="1" max="365" required value="7"'))}
      </div><div class="form-actions"><button class="btn btn-ghost btn-sm" type="submit">${t("Grant free promotion (Featured)", "مفت پروموشن دیں (Featured)")}</button></div></form></div>`;
  }
  function wireStaffTools(el) {
    onSubmit($f("#fn-staff-teacher", el), async (f) => {
      await api.adminSaveTutorProfile(f.get("userId"), Object.fromEntries(f));
      S.flash = t("Teacher listing saved.", "استاد لسٹنگ محفوظ ہو گئی۔"); render(false);
    });
    onSubmit($f("#fn-staff-credits", el), async (f) => {
      const bal = await api.adminGrantCredits(f.get("userId"), f.get("amount"));
      S.flash = t("Credits granted. Balance now", "کریڈٹ دے دیے۔ اب بیلنس") + ": " + bal; render(false);
    });
    onSubmit($f("#fn-staff-promote", el), async (f) => {
      const until = await api.adminGrantPromotion(f.get("userId"), f.get("kind"), f.get("days"));
      S.flash = t("Promotion granted until", "پروموشن دے دی، اس تاریخ تک") + ": " + when(until); render(false);
    });
  }
  async function mountStaffTeacher(el) {
    if (!gate(el, ["admin", "super_admin"], "add_edit_teacher")) return;
    setHtml(el, dash("admin/roles-teacher", await staffToolsHtml()));
    wireStaffTools(el);
  }


  /* ---------- blog / articles (daily posting for Google) ---------- */
  const postCard = (post) => `<article class="card">
    ${post.cover_image_url ? `<img src="${esc(post.cover_image_url)}" alt="" style="width:100%;height:160px;object-fit:cover;border-radius:12px;margin-bottom:12px">` : ""}
    <p class="fn-meta">${esc(post.category || "Leresta")} · ${esc(when(post.publish_at))} · ${esc(post.author_name || "Leresta Team")}</p>
    <h3><a href="/blog/${encodeURIComponent(post.slug)}">${esc(post.title)}</a></h3>
    <p>${esc(post.excerpt || "")}</p>
    ${(post.tags || []).length ? `<div class="chips">${post.tags.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}</div>` : ""}
    <p style="margin-top:12px"><a class="btn btn-primary btn-sm" href="/blog/${encodeURIComponent(post.slug)}">${t("Read article", "مضمون پڑھیں")}</a></p>
  </article>`;
  async function mountBlog(el) {
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    const posts = await api.blogPosts(50);
    setHtml(el, posts.length ? `<div class="grid grid-3">${posts.map(postCard).join("")}</div>`
      : emptyState("doc", "", t("No articles yet", "ابھی کوئی مضمون نہیں"),
          t("New articles will appear here. Admin publishes from Blog posts (daily).",
            "نئے مضامین یہاں آئیں گے۔ ایڈمن Blog posts (daily) سے شائع کرتا ہے۔"), ""));
  }
  async function mountBlogPost(el) {
    if (!api.isConfigured()) return setHtml(el, L.notConfigured());
    const post = await api.blogPost(route().param || "");
    if (!post) return setHtml(el, emptyState("doc", "", t("This article is not published", "یہ مضمون شائع نہیں ہے"),
      t("It may not exist, or it is still a draft / scheduled for later.",
        "ہو سکتا ہے یہ موجود نہ ہو، یا ابھی draft ہے / بعد کے لیے مقرر ہے۔"),
      `<a class="btn btn-primary" href="/blog">${t("All articles", "تمام مضامین")}</a>`));
    setShareMeta(post.title, post.excerpt || post.title, "/blog/" + encodeURIComponent(post.slug));
    const ld = document.createElement("script");
    ld.type = "application/ld+json"; ld.id = "article-ld";
    document.getElementById("article-ld")?.remove();
    ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "Article",
      headline: post.title, description: post.excerpt || "", datePublished: post.publish_at,
      dateModified: post.updated_at, author: { "@type": "Organization", name: post.author_name || "Leresta Team" },
      publisher: { "@type": "Organization", name: "Leresta" },
      mainEntityOfPage: shareUrl("/blog/" + encodeURIComponent(post.slug)),
      image: post.cover_image_url || undefined });
    document.head.appendChild(ld);
    const paras = String(post.body || "").split(/\n\s*\n/).map((x) =>
      `<p>${esc(x).replace(/\n/g, "<br>")}</p>`).join("");
    setHtml(el, `<article class="list-card" style="max-width:820px;margin:0 auto">
      <p class="fn-meta">${esc(post.category || "Leresta")} · ${esc(when(post.publish_at))} · ${esc(post.author_name || "Leresta Team")}</p>
      <h2 style="font-size:1.8rem;line-height:1.3">${esc(post.title)}</h2>
      ${post.excerpt ? `<p class="lead">${esc(post.excerpt)}</p>` : ""}
      ${post.cover_image_url ? `<img src="${esc(post.cover_image_url)}" alt="" style="width:100%;max-height:380px;object-fit:cover;border-radius:14px;margin:14px 0">` : ""}
      ${paras}
      ${(post.tags || []).length ? `<div class="chips" style="margin-top:16px">${post.tags.map((x) => `<span class="chip">${esc(x)}</span>`).join("")}</div>` : ""}
      ${shareHtml(post.title, "/blog/" + encodeURIComponent(post.slug))}
      <p style="margin-top:16px"><a class="btn btn-ghost btn-sm" href="/blog">← ${t("All articles", "تمام مضامین")}</a>
      <a class="btn btn-primary btn-sm" href="/tutors">${t("Find a tutor", "استاد تلاش کریں")}</a></p>
    </article>`);
    wireShare(el);
  }
  async function mountAdminPosts(el) {
    if (!gate(el, ["admin", "super_admin"], "manage_posts")) return;
    const posts = await api.adminPosts().catch(() => []);
    const today = new Date().toDateString();
    const postedToday = posts.some((x) => x.status === "published" && x.publish_at
      && new Date(x.publish_at).toDateString() === today);
    const slugifyLocal = (x) => String(x || "").toLowerCase().trim()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 110);
    const formHtml = (post) => `<form data-post-form="${esc(post?.id || "")}"><div class="form-grid">
      ${field(t("Title *", "عنوان *"), input("title", `required maxlength="200" value="${esc(post?.title || "")}"`), true)}
      ${field(t("Slug (link) — empty = from title", "Slug (لنک) — خالی = عنوان سے"), input("slug", `maxlength="120" dir="ltr" value="${esc(post?.slug || "")}" placeholder="find-a-tutor"`))}
      ${field(t("Category", "زمرہ"), input("category", `maxlength="80" value="${esc(post?.category || "")}" placeholder="Quran / IT / School"`))}
      ${field(t("Excerpt (Google description)", "خلاصہ (Google تفصیل)"), input("excerpt", `maxlength="500" value="${esc(post?.excerpt || "")}"`), true)}
      ${field(t("Body * (blank line = new paragraph)", "متن * (خالی لائن = نیا پیراگراف)"),
        `<textarea name="body" required rows="10">${esc(post?.body || "")}</textarea>`, true)}
      ${field(t("Tags (comma separated)", "Tags (کوما سے الگ)"), input("tags", `value="${esc((post?.tags || []).join(", "))}" placeholder="quran, tajweed, online"`))}
      ${field(t("Author name", "مصنف کا نام"), input("authorName", `maxlength="80" value="${esc(post?.author_name || "Leresta Team")}"`))}
      ${field(t("Cover image URL (optional)", "Cover تصویر URL (اختیاری)"), input("coverImageUrl", `type="url" dir="ltr" value="${esc(post?.cover_image_url || "")}" placeholder="https://…"`), true)}
      ${field(t("Or upload cover image", "یا cover تصویر upload کریں"), input("coverFile", 'type="file" accept="image/jpeg,image/png,image/webp"'))}
      ${field(t("Status", "حالت"), sel("status", [["draft", t("Draft (hidden)", "Draft (چھپا ہوا)")],
        ["published", t("Published (public)", "شائع شدہ (عوامی)")]], post?.status || "draft"))}
      ${field(t("Publish date/time (empty = now; future = scheduled)", "شائع تاریخ/وقت (خالی = ابھی؛ آئندہ = مقرر)"),
        input("publishAt", `type="datetime-local" value="${post?.publish_at ? esc(new Date(post.publish_at).toISOString().slice(0, 16)) : ""}"`))}
    </div><div class="form-actions">
      <button class="btn btn-primary btn-sm" type="submit">${post ? t("Save post", "پوسٹ محفوظ کریں") : t("Create post", "پوسٹ بنائیں")}</button>
      ${post ? `<button class="btn btn-ghost btn-sm" type="submit" name="act" value="toggle">${post.status === "published"
        ? t("Unpublish", "شائع ختم کریں") : t("Publish now", "ابھی شائع کریں")}</button>
      <button class="btn btn-ghost btn-sm" type="submit" name="act" value="delete">${t("Delete", "حذف کریں")}</button>` : ""}
    </div></form>`;
    setHtml(el, dash("admin/posts", `
      ${postedToday ? `<p class="note"><b>${t("Today's post is published. Well done — daily posting helps Google find Leresta.",
          "آج کی پوسٹ شائع ہو گئی ہے۔ شاباش — روزانہ پوسٹنگ سے Google کو Leresta ملنے میں مدد ملتی ہے۔")}</b></p>`
        : `<p class="note amber" role="alert"><b>${t("No post published today yet.",
          "آج ابھی کوئی پوسٹ شائع نہیں ہوئی۔")}</b> ${t("Daily posting helps Google ranking over time — publish one useful article today. Ranking first is never guaranteed; content quality and backlinks also matter, and the sitemap should be submitted in Google Search Console.",
          "روزانہ پوسٹنگ سے وقت کے ساتھ Google ranking میں مدد ملتی ہے — آج ایک مفید مضمون شائع کریں۔ پہلے نمبر کی guarantee کبھی نہیں ہوتی؛ مواد کا معیار اور backlinks بھی اہم ہیں، اور sitemap Google Search Console میں submit کرنا چاہیے۔")}</p>`}
      <div class="form-card"><h3>${t("New blog post", "نئی بلاگ پوسٹ")}</h3>${formHtml(null)}</div>
      ${posts.length ? posts.map((post) => `<div class="list-card">
        <h3>${esc(post.title)} ${pill(post.status)} ${post.publish_at && new Date(post.publish_at) > new Date() ? pill("scheduled") : ""}</h3>
        <p class="fn-meta" dir="ltr">/blog/${esc(post.slug)} · ${esc(when(post.publish_at || post.created_at))} · ${esc(post.category || "")}</p>
        <p>${esc(post.excerpt || "")}</p>
        ${shareHtml(post.title, "/blog/" + encodeURIComponent(post.slug))}
        <details><summary class="btn btn-ghost btn-sm">${t("Edit post", "پوسٹ تبدیل کریں")}</summary>${formHtml(post)}</details>
      </div>`).join("") : `<p class="lead">${t("No posts yet.", "ابھی کوئی پوسٹ نہیں۔")}</p>`}`));
    wireShare(el);
    $$f("[data-post-form]", el).forEach((form) => onSubmit(form, async (f, act) => {
      const id = form.dataset.postForm || null;
      const existing = posts.find((x) => String(x.id) === String(id));
      if (act === "delete") { await api.adminDeletePost(id);
        S.flash = t("Post deleted.", "پوسٹ حذف ہو گئی۔"); render(false); return; }
      let cover = String(f.get("coverImageUrl") || "").trim();
      const file = f.get("coverFile");
      if (file && file.size) {
        const path = await api.uploadFile("tuvio-tutor-photos", S.user.id, file);
        cover = api.publicFileUrl("tuvio-tutor-photos", path);
      }
      const status = act === "toggle"
        ? (existing?.status === "published" ? "draft" : "published") : f.get("status");
      const publishAt = act === "toggle" && status === "published" ? new Date().toISOString()
        : f.get("publishAt") ? new Date(f.get("publishAt")).toISOString() : null;
      await api.adminSavePost({ id, title: f.get("title"),
        slug: slugifyLocal(f.get("slug") || f.get("title")),
        category: f.get("category"), excerpt: f.get("excerpt"), body: f.get("body"),
        tags: String(f.get("tags") || "").split(",").map((x) => x.trim()).filter(Boolean),
        authorName: f.get("authorName"), coverImageUrl: cover, status, publishAt });
      S.flash = t("Post saved.", "پوسٹ محفوظ ہو گئی۔"); render(false);
    }));
  }

  /* ---------- routes ---------- */
  const MOUNTS = {
    dashboard: async (el) => { location.hash = "#/" + (S.user ? dashRoute() : "login"); },
    tutors: mountTutors, "tutor-detail": mountTutorDetail,
    institutes: mountInstitutes, "institute-detail": mountInstituteDetail,
    login: mountLogin, register: mountRegister, post: mountPost,
    profile: async (el) => { if (!S.user) return setHtml(el, L.loginFirst());
      location.hash = "#/" + profileRoute(); },
    "learner/overview": mountStudentDash, "learner/profile": mountLearnerProfile,
    "learner/requirements": mountMyRequirements, "learner/offers": mountMyOffers,
    "learner/favourites": mountFavourites,
    jobs: mountOpenRequirements, "tutor/make-offer": mountMakeOffer,
    "tutor/overview": mountTutorDash,
    "tutor/profile": (el) => mountTutorProfile(el, "profile"),
    "tutor/documents": (el) => mountTutorProfile(el, "documents"),
    "tutor/availability": (el) => mountTutorProfile(el, "availability"),
    "tutor/offers": mountTutorOffers,
    "tutor/earnings": (el) => mountCredits(el, "earnings"),
    "tutor/analytics": mountTutorAnalytics,
    "institute/overview": (el) => mountInstituteDash(el, "overview"),
    "institute/listing": (el) => mountInstituteDash(el, "listing"),
    "institute/teachers": (el) => mountInstituteDash(el, "teachers"),
    "institute/documents": (el) => mountInstituteDash(el, "documents"),
    bookings: mountBookings, messages: mountMessages, review: mountReview, support: mountSupport,
    admin: (el) => mountAdminHome(el, "admin"),
    ceo: (el) => mountAdminHome(el, "ceo"),
    "super-admin": (el) => mountAdminHome(el, "super"),
    "admin/overview": (el) => mountAdminHome(el, "admin"), "admin/tutors": mountAdmin,
    "admin/institutes": mountAdminInstitutes, "admin/documents": mountAdminDocuments,
    "admin/bookings": mountAdminBookings, "admin/reports": mountAdminReports,
    "admin/announcements": mountAdminAnnouncements, "admin/users": mountAdminUsers,
    "admin/payouts": mountAdminPayouts, "admin/tickets": mountAdminTickets,
    "admin/settings": mountAdminSettings, "admin/roles": mountAdminRoles,
    "admin/roles-teacher": mountStaffTeacher, "admin/posts": mountAdminPosts,
    blog: mountBlog, "blog-detail": mountBlogPost,
    notifications: mountNotifications, credits: mountCredits, pricing: mountPricing,
    settings: mountSettings
  };
  const TITLES = {
    "tutor-detail": () => [t("Teacher ID", "استاد ID"), t("Teacher profile", "استاد پروفائل"), ""],
    "institute-detail": () => [t("Institute ID", "ادارہ ID"), t("Institute page", "ادارہ صفحہ"), ""],
    login: () => [t("Log in", "لاگ اِن"), t("Log in", "لاگ اِن"), t("Your account, your bookings, your messages.", "آپ کا اکاؤنٹ، آپ کی بکنگز، آپ کے پیغامات۔")],
    register: () => [t("Get started", "شروع کریں"), t("Create your account", "اپنا اکاؤنٹ بنائیں"), t("Who are you? Student, tutor, institute, or guardian/parent.", "آپ کون ہیں؟ طالب علم، استاد، ادارہ، یا سرپرست/والدین۔")],
    post: () => [t("Post a requirement", "اپنی ضرورت لکھیں"), t("Post a requirement", "اپنی ضرورت لکھیں"), t("Describe what you need; approved tutors can send offers.", "اپنی ضرورت بیان کریں؛ منظور شدہ اساتذہ پیشکش بھیج سکتے ہیں۔")],
    "learner/overview": () => [t("Dashboard", "ڈیش بورڈ"), t("Student dashboard", "طالب علم ڈیش بورڈ"), ""],
    "learner/profile": () => [t("My profile", "میرا پروفائل"), t("My profile", "میرا پروفائل"), ""],
    "learner/requirements": () => [t("My requirements", "میری ضرورتیں"), t("My requirements", "میری ضرورتیں"), ""],
    "learner/offers": () => [t("Offers", "پیشکشیں"), t("Offers received", "موصول پیشکشیں"), ""],
    "learner/favourites": () => [t("Favourites", "پسندیدہ"), t("Favourite tutors", "پسندیدہ اساتذہ"), ""],
    jobs: () => [t("Jobs", "کام"), t("Jobs / open requirements", "کام / کھلی ضرورتیں"), ""],
    "tutor/make-offer": () => [t("Offer", "پیشکش"), t("Send an offer", "پیشکش بھیجیں"), ""],
    "tutor/overview": () => [t("Dashboard", "ڈیش بورڈ"), t("Tutor dashboard", "استاد ڈیش بورڈ"), ""],
    "tutor/profile": () => [t("Tutor profile", "استاد پروفائل"), t("My tutor profile", "میرا استاد پروفائل"), ""],
    "tutor/documents": () => [t("Documents", "دستاویزات"), t("Photo, intro video & documents", "تصویر، تعارفی ویڈیو اور دستاویزات"), t("Documents stay private — only you and admin.", "دستاویزات نجی رہتی ہیں — صرف آپ اور ایڈمن۔")],
    "tutor/availability": () => [t("Availability", "دستیابی"), t("Weekly availability", "ہفتہ وار دستیابی"), ""],
    "tutor/offers": () => [t("Offers", "پیشکشیں"), t("My offers", "میری پیشکشیں"), ""],
    "tutor/earnings": () => [t("Earnings", "کمائی"), t("Earnings & payout", "کمائی اور ادائیگی"), ""],
    "tutor/analytics": () => [t("Analytics", "اعداد و شمار"), t("Tutor analytics", "استاد اعداد و شمار"), ""],
    "institute/overview": () => [t("Dashboard", "ڈیش بورڈ"), t("Institute dashboard", "ادارہ ڈیش بورڈ"), ""],
    "institute/listing": () => [t("Institute listing", "ادارے کی لسٹنگ"), t("Institute listing", "ادارے کی لسٹنگ"), ""],
    "institute/teachers": () => [t("Our teachers", "ہمارے اساتذہ"), t("Our teachers", "ہمارے اساتذہ"), ""],
    "institute/documents": () => [t("Documents", "دستاویزات"), t("Verification documents", "تصدیقی دستاویزات"), t("Private — only you and admin.", "نجی — صرف آپ اور ایڈمن۔")],
    bookings: () => [t("Bookings", "بکنگز"), t("Bookings", "بکنگز"), t("Requests, scheduled lessons and their real status.", "درخواستیں، مقررہ اسباق اور ان کی اصل حالت۔")],
    messages: () => [t("Messages", "پیغامات"), t("Messages", "پیغامات"), ""],
    review: () => [t("Review", "رائے"), t("Write a review", "رائے لکھیں"), ""],
    support: () => [t("Support", "معاونت"), t("Support or dispute", "معاونت یا تنازع"), ""],
    admin: () => [t("Admin home", "ایڈمن ہوم"), t("Admin home", "ایڈمن ہوم"), t("Admin profile and day-to-day admin tasks only. CEO and Super Admin have their own separate homes.", "ایڈمن پروفائل اور روزمرہ ایڈمن کام۔ CEO اور سپر ایڈمن کے اپنے الگ ہوم ہیں۔")],
    ceo: () => [t("CEO home", "CEO ہوم"), t("CEO home", "CEO ہوم"), t("CEO profile: overview, roles, platform settings and reports. Separate from Admin and Super Admin homes.", "CEO پروفائل: جائزہ، کردار، پلیٹ فارم ترتیبات اور رپورٹس۔ ایڈمن اور سپر ایڈمن ہوم سے الگ۔")],
    "super-admin": () => [t("Super Admin home", "سپر ایڈمن ہوم"), t("Super Admin home", "سپر ایڈمن ہوم"), t("Super Admin profile: users, roles, permissions and system control. Separate from Admin and CEO homes.", "سپر ایڈمن پروفائل: صارفین، کردار، اجازتیں اور نظام۔ ایڈمن اور CEO ہوم سے الگ۔")],
    "admin/overview": () => [t("Admin home", "ایڈمن ہوم"), t("Admin home", "ایڈمن ہوم"), ""],
    "admin/tutors": () => [t("Admin", "ایڈمن"), t("Tutor approvals", "استاد منظوریاں"), ""],
    "admin/institutes": () => [t("Admin", "ایڈمن"), t("Institute approvals", "ادارہ منظوریاں"), ""],
    "admin/documents": () => [t("Admin", "ایڈمن"), t("Documents", "دستاویزات"), ""],
    "admin/bookings": () => [t("Admin", "ایڈمن"), t("All bookings", "تمام بکنگز"), ""],
    "admin/reports": () => [t("Admin", "ایڈمن"), t("Reports", "رپورٹس"), ""],
    "admin/announcements": () => [t("Admin", "ایڈمن"), t("Announcements", "اعلانات"), ""],
    "admin/users": () => [t("Admin", "ایڈمن"), t("Users & roles", "صارفین اور کردار"), ""],
    "admin/payouts": () => [t("Admin", "ایڈمن"), t("Payout requests", "ادائیگی درخواستیں"), ""],
    "admin/tickets": () => [t("Admin", "ایڈمن"), t("Support tickets", "معاونت ٹکٹس"), ""],
    "admin/settings": () => [t("Admin", "ایڈمن"), t("Platform settings", "پلیٹ فارم ترتیبات"), ""],
    "admin/roles": () => [t("CEO", "CEO"), t("CEO Roles & Permissions", "CEO کردار اور اجازتیں"), t("Create roles, tick permissions, assign them to users. Only the CEO / super admin can do this.", "کردار بنائیں، اجازتیں منتخب کریں، صارفین کو دیں۔ یہ صرف CEO / سپر ایڈمن کر سکتا ہے۔")],
    "admin/roles-teacher": () => [t("Staff", "عملہ"), t("Add / edit teacher", "استاد شامل / تبدیل کریں"), ""],
    blog: () => [t("Blog", "بلاگ"), t("Blog / Articles", "بلاگ / مضامین"),
      t("Guides and news about learning with tutors — Quran, school, IT, languages and skills. New articles are posted daily.",
        "اساتذہ سے سیکھنے کے بارے میں رہنمائی اور خبریں — قرآن، اسکول، IT، زبانیں اور skills۔ نئے مضامین روزانہ شائع ہوتے ہیں۔")],
    "blog-detail": () => [t("Blog", "بلاگ"), t("Article", "مضمون"), ""],
    "admin/posts": () => [t("Admin", "ایڈمن"), t("Blog posts (daily posting)", "بلاگ پوسٹس (روزانہ پوسٹنگ)"),
      t("Create, edit, publish or schedule articles. Daily posting helps Google find Leresta.",
        "مضامین بنائیں، تبدیل کریں، شائع یا مقرر کریں۔ روزانہ پوسٹنگ سے Google کو Leresta ملنے میں مدد ملتی ہے۔")],
    notifications: () => [t("Notifications", "اطلاعات"), t("Notifications", "اطلاعات"), ""],
    credits: () => [t("Credits", "کریڈٹ"), t("Credits", "کریڈٹ"), ""],
    pricing: () => [t("Pricing", "قیمتیں"), t("Points value & subscription plans", "Points کی قیمت اور subscription plans"),
      t("First offers are free. After that points are used. Buying points or subscribing opens when payments are set up — CEO/admin can grant Premium manually today.",
        "پہلی offers مفت ہیں۔ اس کے بعد points لگیں گے۔ Points خریدنا یا subscribe کرنا ادائیگی ترتیب ہونے پر کھلے گا — آج CEO/admin دستی Premium دے سکتا ہے۔")],
    profile: () => [t("Profile", "پروفائل"), t("My profile", "میرا پروفائل"), ""],
    settings: () => [t("Settings", "ترتیبات"), t("Settings", "ترتیبات"), ""]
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
      <div class="field"><label for="i-q">${t("Search by Institute ID, name or city", "ادارہ ID، نام یا شہر سے تلاش")}</label>
        <input id="i-q" autocomplete="off" dir="ltr" placeholder="LER-I-000001"></div>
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
    /* MFA gate: private/dashboard pages (and the login page when already
       signed in at aal1) wait for the authenticator code first. Public
       pages stay open; users without a verified factor are never gated. */
    const MFA_PUBLIC = ["home", "tutors", "tutor-detail", "institutes", "institute-detail",
      "blog", "blog-detail", "register", "how", "help", "safety", "policies", "become",
      "pricing", "payments", "hamna", "jobs", "job-detail", "resources", "ranking"];
    if (mfa && S.user && S.profile && mfaEligible() && !MFA_PUBLIC.includes(page)
        && await mfa.needsChallenge()) {
      const el = $f("#fn-main") || $f("#main");
      if (el) {
        mountMfaChallenge(el, async () => {
          S.ready = refreshSession().catch(() => {}); await S.ready;
          if (page === "login") location.hash = "#/" + dashRoute();
          render(false);
        });
        return;
      }
    }
    if (isSuspended() && !["support", "help"].includes(page)) {
      const main = $f("#main");
      if (main && !$f("#suspended-banner")) {
        const b = document.createElement("div");
        b.id = "suspended-banner"; b.className = "wrap"; b.style.paddingTop = "18px";
        b.innerHTML = suspendedNotice();
        main.prepend(b);
      }
    }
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
