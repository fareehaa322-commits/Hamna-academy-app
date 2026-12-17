"use strict";
/* Phase 14 slice C (2026-12-17): privacy-safe first-party analytics +
   CEO funnel / DAU-WAU-MAU (migration 0054, rows 92/94/130).
   - No third-party tracker. Sends only: event name (allowlist),
     random per-tab session id (server stores a salted hash only),
     route TEMPLATE (never raw URL/query), optional country/language,
     coarse source category and bucket props. No IP, email, name,
     search text or child data ever leaves the browser.
   - Respects Do Not Track / Global Privacy Control (nothing sent),
     and the analytics consent flag: Settings toggle below, stored in
     localStorage + profile notification_prefs.analytics when signed
     in (server also drops events for consent-off / minor accounts).
   - /ceo/analytics (admin too): DAU/WAU/MAU, funnel
     visitor->signup->approved->requirement->offer->booking->
     completed->review->paid, cohorts by signup month + country,
     every metric shown with its server definition. Null activity is
     shown as "not measured yet", never as an invented number.
   Leresta is an independent marketplace; HAMNA is separate and is not
   linked or presented here. Payments/home-tuition/verification OFF. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const role = () => state().profile?.role;
  const isAdmin = () => ["admin", "super_admin"].includes(role());
  const isCeo = () => role() === "ceo";
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;

  /* ================= consent / DNT ================= */
  const CONSENT_KEY = "leresta-analytics-consent";
  const SESSION_KEY = "leresta-analytics-session";
  const SOURCE_KEY = "leresta-analytics-source";
  const dnt = () => navigator.doNotTrack === "1" || window.doNotTrack === "1"
    || navigator.globalPrivacyControl === true;
  const consentOff = () => {
    try { if (localStorage.getItem(CONSENT_KEY) === "denied") return true; } catch { /* storage blocked */ }
    return state().profile?.notification_prefs?.analytics === false;
  };
  const trackingAllowed = () => !dnt() && !consentOff()
    && state().profile?.is_minor !== true;
  async function setConsent(granted) {
    try { localStorage.setItem(CONSENT_KEY, granted ? "granted" : "denied"); } catch { /* ignore */ }
    const p = state().profile;
    if (p && db()) {
      const prefs = { ...(p.notification_prefs || {}), analytics: !!granted };
      const { data, error } = await db().from("tuvio_profiles")
        .update({ notification_prefs: prefs }).eq("id", p.id).select().single();
      if (!error && data) p.notification_prefs = data.notification_prefs;
    }
  }

  /* ================= event sender ================= */
  function sessionId() {
    try {
      let id = sessionStorage.getItem(SESSION_KEY);
      if (!id) {
        id = (crypto.randomUUID ? crypto.randomUUID()
          : "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 18))
          .replace(/-/g, "");
        sessionStorage.setItem(SESSION_KEY, id);
      }
      return id;
    } catch {
      return "ephemeral" + Math.random().toString(36).slice(2, 18);
    }
  }
  function sourceCategory() {
    try {
      const saved = sessionStorage.getItem(SOURCE_KEY);
      if (saved) return saved;
      let cat = "direct";
      if (document.referrer) {
        const host = new URL(document.referrer).hostname;
        if (host === location.hostname) cat = "internal";
        else if (/(^|\.)(google|bing|duckduckgo|yahoo|ecosia)\./.test(host)) cat = "search";
        else if (/(facebook|instagram|tiktok|twitter|x\.com|youtube|linkedin|whatsapp)/.test(host)) cat = "social";
        else cat = "referral";
      }
      sessionStorage.setItem(SOURCE_KEY, cat);
      return cat;
    } catch { return "unknown"; }
  }
  /* Route TEMPLATE only: page name, with any id param collapsed to :id.
     Query strings and raw paths are never sent. */
  function routeTemplate() {
    try {
      const r = typeof route === "function" ? route() : null;
      if (!r || !r.page || r.page === "home") return "/";
      const page = String(r.page).toLowerCase().replace(/[^a-z0-9/_-]/g, "");
      return ("/" + page + (r.param ? "/:id" : "")).slice(0, 80);
    } catch { return "/"; }
  }
  const ANON_EVENTS = ["page_view", "search", "signup_started", "tutor_profile_view"]; /* 0055 */
  async function track(eventName, props) {
    if (!trackingAllowed() || !db()) return { accepted: false, reason: "off" };
    if (!state().user && !ANON_EVENTS.includes(eventName)) {
      return { accepted: false, reason: "auth_required" };
    }
    try {
      const lang = (() => {
        try { return localStorage.getItem("tuvio-lang") || document.documentElement.lang || null; }
        catch { return document.documentElement.lang || null; }
      })();
      return await rpc("tuvio_analytics_ingest", {
        p_event_name: eventName,
        p_session_id: sessionId(),
        p_route_template: routeTemplate(),
        p_country_code: state().profile?.country_code || null,
        p_language_code: lang,
        p_source: sourceCategory(),
        p_props: props || {}
      });
    } catch { return { accepted: false, reason: "error" }; /* analytics never breaks the page */ }
  }
  const bucket = (n) => n == null ? null : n === 0 ? "0" : n <= 5 ? "1-5" : n <= 20 ? "6-20" : "21+";
  function trackSearch(resultCount, subjectSlug) {
    const props = {};
    const b = bucket(resultCount);
    if (b) props.result_bucket = b;
    if (subjectSlug && /^[a-z0-9][a-z0-9_-]{0,39}$/.test(subjectSlug)) props.subject = subjectSlug;
    return track("search", props);
  }
  let lastView = ""; let lastViewAt = 0;
  function trackPageView() {
    const tpl = routeTemplate();
    const now = Date.now();
    if (tpl === lastView && now - lastViewAt < 2000) return;
    lastView = tpl; lastViewAt = now;
    track("page_view", {});
  }
  /* Search forms: send a search event (never the query text). */
  document.addEventListener("submit", (ev) => {
    const form = ev.target;
    if (!form || form.tagName !== "FORM") return;
    const q = form.querySelector('input[type="search"], input[name="q"], input[name="query"], input[name="search"]');
    if (q) trackSearch(null, null);
  }, true);

  /* ================= settings consent toggle ================= */
  function enhanceSettings() {
    if ((typeof route === "function" ? route().page : "") !== "settings") return;
    const host = document.querySelector("#fn-main") || document.querySelector("main");
    if (!host || host.querySelector("#p14c-consent")) return;
    const box = document.createElement("div");
    box.className = "form-card"; box.id = "p14c-consent";
    box.innerHTML = `<h3>${esc(tt("Privacy — anonymous usage analytics", "پرائیویسی — گمنام استعمال کے اعداد"))}</h3>
      <p class="fn-meta">${esc(tt(
        "Leresta counts page views and searches with its own first-party analytics so the CEO can see real activity (no third-party tracker, no IP address, no email or name, no search text, no child data; only a hashed session id, the page type, and optional country/language). Events are deleted after about 13 months. Do Not Track is always respected.",
        "Leresta صفحات اور تلاش کو اپنے first-party analytics سے گنتا ہے تاکہ CEO اصل سرگرمی دیکھ سکے (کوئی third-party tracker نہیں، IP/ای میل/نام/تلاش کا متن/بچوں کا ڈیٹا نہیں؛ صرف hashed session، صفحے کی قسم اور اختیاری ملک/زبان)۔ Events تقریباً 13 ماہ بعد حذف ہو جاتے ہیں۔"))}</p>
      ${dnt() ? `<p class="note">${esc(tt("Your browser sends Do Not Track, so nothing is collected from this browser regardless of the switch below.", "آپ کا براؤزر Do Not Track بھیجتا ہے، اس لیے اس براؤزر سے کچھ جمع نہیں ہوتا۔"))}</p>` : ""}
      <label class="check"><input type="checkbox" id="p14c-consent-toggle" ${consentOff() ? "" : "checked"}>
      <span>${esc(tt("Allow anonymous usage analytics", "گمنام استعمال کے اعداد کی اجازت دیں"))}</span></label>
      <p class="fn-meta" id="p14c-consent-note" aria-live="polite"></p>`;
    host.appendChild(box);
    box.querySelector("#p14c-consent-toggle").addEventListener("change", async (ev) => {
      await setConsent(ev.target.checked);
      box.querySelector("#p14c-consent-note").textContent = ev.target.checked
        ? tt("Analytics on (anonymous, first-party only).", "Analytics آن ہے (گمنام، صرف first-party)۔")
        : tt("Analytics off. Nothing more will be sent from this account/browser.", "Analytics بند ہے۔ اب کچھ نہیں بھیجا جائے گا۔");
    });
  }

  /* ================= CEO analytics page ================= */
  const num = (v) => v == null
    ? `<span class="fn-meta">${esc(tt("not measured yet", "ابھی ناپا نہیں گیا"))}</span>`
    : esc(v);
  async function mountCeoAnalytics(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    el.innerHTML = `
      <p class="note">${esc(tt(
        "Real numbers only: activity comes from first-party analytics events (anonymous hashed sessions, consent and Do Not Track respected), funnel stages from marketplace records over the same window. Null means not measured yet — no figure is invented. DAU/WAU/MAU only become meaningful after real traffic.",
        "صرف اصل اعداد: سرگرمی first-party analytics events سے (گمنام hashed sessions، رضامندی اور Do Not Track کا احترام)، funnel اسی مدت کے ریکارڈ سے۔ Null کا مطلب ابھی ناپا نہیں گیا — کوئی عدد ایجاد نہیں کیا جاتا۔"))}</p>
      <div class="card"><form id="p14c-form">
        <label>${esc(tt("Window (days)", "مدت (دن)"))}
          <select name="days">${[7, 30, 90, 365].map((d) => `<option ${d === 30 ? "selected" : ""}>${d}</option>`).join("")}</select></label>
        <button class="btn btn-primary" type="submit">${esc(tt("Load analytics", "Analytics لوڈ کریں"))}</button>
      </form><div id="p14c-out" aria-live="polite"></div></div>`;
    const out = el.querySelector("#p14c-out");
    const load = async (days) => {
      out.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
      let m;
      try { m = await rpc("tuvio_ceo_analytics", { p_days: days }); }
      catch (e) {
        out.innerHTML = errHtml(new Error(tt(
          "CEO analytics need an admin, CEO or admin_kpi permission. The server refused this account: ",
          "CEO analytics کے لیے ایڈمن، CEO یا admin_kpi اجازت چاہیے۔ سرور نے رد کیا: ") + e.message));
        return;
      }
      const a = m.activity || {};
      const defs = a.definitions || {};
      const rows = (arr, cols) => (arr && arr.length)
        ? `<div style="overflow-x:auto"><table><thead><tr>${cols.map((c) => `<th>${esc(c[0])}</th>`).join("")}</tr></thead>
           <tbody>${arr.map((r) => `<tr>${cols.map((c) => `<td>${num(r[c[1]])}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
        : `<p class="fn-meta">${esc(tt("none yet", "ابھی کوئی نہیں"))}</p>`;
      out.innerHTML = `
        <div class="card"><h3>${esc(tt("Activity (DAU / WAU / MAU)", "سرگرمی (DAU / WAU / MAU)"))}</h3>
          ${a.has_events ? "" : `<p class="note">${esc(tt("No analytics events recorded yet, so activity is not measured — shown as “not measured yet”, not zero.", "ابھی کوئی analytics event درج نہیں، اس لیے سرگرمی ناپی نہیں گئی۔"))}</p>`}
          <dl>
            <div><dt>DAU</dt><dd>${num(a.dau)} <span class="fn-meta">${esc(defs.dau || "")}</span></dd></div>
            <div><dt>WAU</dt><dd>${num(a.wau)} <span class="fn-meta">${esc(defs.wau || "")}</span></dd></div>
            <div><dt>MAU</dt><dd>${num(a.mau)} <span class="fn-meta">${esc(defs.mau || "")}</span></dd></div>
            <div><dt>${esc(tt("Total events (all time)", "کل events"))}</dt><dd>${num(a.total_events)}</dd></div>
            <div><dt>${esc(tt("Actor definition", "Actor کی تعریف"))}</dt><dd class="fn-meta">${esc(defs.actor || "")}</dd></div>
          </dl>
          <h4>${esc(tt("Daily actors (last 30 days, UTC)", "روزانہ actors (آخری 30 دن)"))}</h4>
          ${rows(a.daily_series, [["day", "day"], ["actors", "actors"], ["events", "events"], ["page_views", "page_views"]])}
          <h4>${esc(tt("Events by name (window)", "Events بلحاظ نام"))}</h4>
          ${rows(Object.entries(a.events_by_name || {}).map(([event_name, n]) => ({ event_name, n })),
            [["event", "event_name"], ["count", "n"]])}
          <h4>${esc(tt("Top page templates", "اہم صفحات"))}</h4>
          ${rows(a.top_routes, [["route_template", "route_template"], ["page_views", "n"]])}
          <h4>${esc(tt("Visitor sessions by source", "ذریعہ بلحاظ sessions"))}</h4>
          ${rows(a.by_source_sessions, [["source", "source"], ["sessions", "n"]])}
          <h4>${esc(tt("Actors by country / language (only when known)", "ملک / زبان بلحاظ actors"))}</h4>
          ${rows(a.by_country, [["country", "country_code"], ["actors", "n"]])}
          ${rows(a.by_language, [["language", "language_code"], ["actors", "n"]])}
        </div>
        <div class="card"><h3>${esc(tt("Funnel", "Funnel"))} (${esc(m.window_days)} ${esc(tt("days", "دن"))})</h3>
          <div style="overflow-x:auto"><table>
            <thead><tr><th>${esc(tt("Stage", "مرحلہ"))}</th><th>${esc(tt("Count", "تعداد"))}</th>
            <th>${esc(tt("vs previous stage", "پچھلے مرحلے سے"))}</th><th>${esc(tt("Definition", "تعریف"))}</th></tr></thead>
            <tbody>${(m.funnel || []).map((s) => `<tr><td>${esc(s.stage)}</td><td>${num(s.count)}</td>
              <td>${s.conversion_from_prev == null ? "—" : esc(Math.round(s.conversion_from_prev * 1000) / 10) + "%"}</td>
              <td class="fn-meta">${esc(s.definition || "")}</td></tr>`).join("")}</tbody></table></div>
          <p class="fn-meta">${esc(tt("Payments are OFF, so “paid” is a record-only count.", "ادائیگیاں بند ہیں، اس لیے “paid” صرف ریکارڈ کی تعداد ہے۔"))}</p>
        </div>
        <div class="card"><h3>${esc(tt("Signup cohorts by month + country", "Signup cohorts بلحاظ مہینہ + ملک"))}</h3>
          <p class="fn-meta">${esc(m.cohort_definition || "")}</p>
          ${rows(m.cohorts, [["signup_month", "signup_month"], ["country", "country_code"],
            ["signups", "signups"], ["active_last_30d", "active_last_30d"]])}
        </div>
        <div class="card"><h3>${esc(tt("Privacy & retention", "پرائیویسی و retention"))}</h3>
          <dl>
            <div><dt>${esc(tt("Stored", "محفوظ"))}</dt><dd class="fn-meta">${esc(m.privacy?.stored || "")}</dd></div>
            <div><dt>${esc(tt("Never stored", "کبھی محفوظ نہیں"))}</dt><dd class="fn-meta">${esc(m.privacy?.never_stored || "")}</dd></div>
            <div><dt>${esc(tt("Retention (days)", "Retention (دن)"))}</dt><dd>${num(m.privacy?.retention_days)}</dd></div>
          </dl>
          ${(m.notes || []).map((n) => `<p class="fn-meta">${esc(n)}</p>`).join("")}
        </div>`;
    };
    el.querySelector("#p14c-form").addEventListener("submit", (ev) => {
      ev.preventDefault();
      load(Number(new FormData(ev.target).get("days")) || 30);
    });
    load(30);
  }

  /* ================= routes / nav ================= */
  const P14C = {
    "ceo/analytics": [tt("CEO analytics", "CEO analytics"),
      tt("DAU/WAU/MAU, funnel and cohorts from real first-party events and records — definitions shown, nothing invented.",
         "اصل first-party events اور ریکارڈ سے DAU/WAU/MAU، funnel اور cohorts — تعریفیں ساتھ، کچھ ایجاد نہیں۔"),
      mountCeoAnalytics],
    "admin/analytics": [tt("Analytics", "Analytics"),
      tt("DAU/WAU/MAU, funnel and cohorts from real first-party events and records — definitions shown, nothing invented.",
         "اصل first-party events اور ریکارڈ سے DAU/WAU/MAU، funnel اور cohorts۔"),
      mountCeoAnalytics]
  };
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  if (typeof PAGES !== "undefined") {
    Object.entries(P14C).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p14cWrapped) {
    window.TuvioFunctional.__p14cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P14C[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P14C[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      enhanceSettings();
      trackPageView();
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    if ((isAdmin() || isCeo()) && !nav.querySelector('a[href="/ceo/analytics"]')) {
      const a = document.createElement("a");
      a.href = "/ceo/analytics";
      a.textContent = tt("CEO analytics", "CEO analytics");
      nav.appendChild(a);
    }
  }
  function tick() { navAdditions(); enhanceSettings(); }
  new MutationObserver(() => { clearTimeout(window.__p14cT); window.__p14cT = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(() => { tick(); trackPageView(); }, 600);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P14C[startPage]) render(false);
  window.LerestaAnalytics = { track, trackSearch, trackPageView, setConsent,
    trackingAllowed, routeTemplate };
  window.LerestaPhase14c = { routes: Object.keys(P14C),
    ingestRpc: "tuvio_analytics_ingest", metricsRpc: "tuvio_ceo_analytics" };
})();
