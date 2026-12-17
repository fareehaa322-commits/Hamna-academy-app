"use strict";
/* Phase 25A (2026-12-17): employer listings market/safety switch
   (migration 0085), route /admin/employer-listings. Checklist rows
   11/13. Admin-configurable: listings enabled (default ON), country
   mode allow_all (default) / allowlist / blocklist with an ISO
   country list, and a safety pause with an internal reason. The
   server enforces it on employer job publish, the public jobs
   listing/detail, approved-tutor table reads and tutor applications
   (before any credit is spent); individual learner/guardian
   requirements are never affected, drafts stay editable and open
   jobs stay closable while switched off. Permission:
   platform_settings (server-checked; CEO refused). Every save is
   audit-logged server-side. The internal safety reason is shown
   only on this admin page, never in the public status.
   Leresta independent marketplace; HAMNA separate/unlinked, Quran
   only a subject category. Payments/home-tuition/verification-fee
   OFF; noindex (coordinator adds the route header). Coordinator
   wires the script tag after phase24c.js (index + SEO shells) --
   see README-patch.md. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined"
    ? window.TuvioFunctional?.state || {} : {});
  const db = () => (typeof window !== "undefined"
    ? window.TuvioAPI?.browserClient?.() : null);
  const unwrap = (res) => {
    if (res?.error) throw new Error(res.error.message || "Request failed");
    return res?.data;
  };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const role = () => state().profile?.role;
  const isAdmin = () => ["admin", "super_admin"].includes(role());
  const when = (iso) => {
    try {
      return iso ? new Date(iso).toLocaleString(undefined,
        { dateStyle: "medium", timeStyle: "short" }) : "";
    } catch { return String(iso || ""); }
  };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt(
    "That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const okHtml = (m) => `<p class="note" role="status">${esc(m)}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;

  const MODES = ["allow_all", "allowlist", "blocklist"];
  /* Parse a free-typed country list ("pk, GB us") into deduped,
     sorted ISO codes; anything else is reported, not silently
     dropped, so a typo cannot quietly close/open a market. */
  function parseCountries(text) {
    const raw = String(text || "").split(/[\s,;]+/).filter(Boolean);
    const codes = [], invalid = [];
    for (const item of raw) {
      const code = item.toUpperCase();
      if (/^[A-Z]{2}$/.test(code)) {
        if (!codes.includes(code)) codes.push(code);
      } else invalid.push(item);
    }
    codes.sort();
    return { codes, invalid };
  }
  function summaryText(cfg) {
    if (!cfg) return "";
    if (cfg.safety_paused) return tt(
      "Safety-paused: employer jobs are hidden publicly, cannot be published and cannot receive applications. Drafts and closing jobs still work.",
      "حفاظتی توقف: آجر کی ملازمتیں عوامی طور پر چھپی ہیں، شائع نہیں ہو سکتیں اور درخواستیں نہیں لے سکتیں۔");
    if (!cfg.enabled) return tt(
      "Switched off: employer jobs are hidden publicly, cannot be published and cannot receive applications. Individual learner requests are unaffected.",
      "بند: آجر کی ملازمتیں چھپی ہیں اور شائع نہیں ہو سکتیں۔ انفرادی درخواستوں پر اثر نہیں۔");
    if (cfg.country_mode === "allowlist") return tt(
      `On, allowlist: employer jobs are public only in ${(cfg.countries || []).join(", ") || "(no countries — every market is closed)"}.`,
      "آن، اجازت فہرست: آجر کی ملازمتیں صرف درج ممالک میں عوامی ہیں۔");
    if (cfg.country_mode === "blocklist") return tt(
      `On, blocklist: employer jobs are public everywhere except ${(cfg.countries || []).join(", ") || "(no countries blocked)"}.`,
      "آن، روک فہرست: درج ممالک کے سوا ہر جگہ عوامی ہیں۔");
    return tt(
      "On, all countries: employer jobs publish and list normally everywhere.",
      "آن، تمام ممالک: آجر کی ملازمتیں ہر جگہ معمول کے مطابق شائع ہوتی ہیں۔");
  }
  function countsHtml(cfg) {
    return `<p class="fn-meta">${esc(tt("Open employer jobs", "کھلی آجر ملازمتیں"))}: <b>${esc(cfg.open_employer_jobs ?? 0)}</b>
      · ${esc(tt("visible publicly now", "اب عوامی طور پر نظر آ رہی ہیں"))}: <b>${esc(cfg.open_employer_jobs_visible ?? 0)}</b>
      · ${esc(tt("drafts", "مسودے"))}: <b>${esc(cfg.draft_employer_jobs ?? 0)}</b>
      ${cfg.updated_at ? `· ${esc(tt("last changed", "آخری تبدیلی"))} ${esc(when(cfg.updated_at))}` : ""}</p>`;
  }
  function formHtml(cfg) {
    const modeOpt = (value, label) =>
      `<option value="${value}"${cfg.country_mode === value ? " selected" : ""}>${esc(label)}</option>`;
    return `<form id="p25a-form" class="fn-form">
      <p class="note" role="status">${esc(summaryText(cfg))}</p>
      ${countsHtml(cfg)}
      <label class="fn-check"><input type="checkbox" name="enabled"${cfg.enabled ? " checked" : ""}>
        ${esc(tt("Employer listings enabled", "آجر کی فہرستیں فعال"))}</label>
      <label>${esc(tt("Country market mode", "ملکی مارکیٹ موڈ"))}
        <select name="country_mode">
          ${modeOpt("allow_all", tt("Allow all countries (default)", "تمام ممالک کی اجازت (طے شدہ)"))}
          ${modeOpt("allowlist", tt("Allowlist — only listed countries", "اجازت فہرست — صرف درج ممالک"))}
          ${modeOpt("blocklist", tt("Blocklist — everywhere except listed", "روک فہرست — درج کے سوا ہر جگہ"))}
        </select></label>
      <label>${esc(tt("Countries (ISO codes, comma or space separated, e.g. PK, GB, US)",
        "ممالک (ISO کوڈ، مثلاً PK, GB, US)"))}
        <textarea name="countries" rows="3" placeholder="PK, GB, US">${esc((cfg.countries || []).join(", "))}</textarea></label>
      <p class="fn-meta">${esc(tt(
        "A job's market is its own country, else its institute's, else the owner's. With an allowlist, a job with no country is not public. The list is kept even in allow-all mode so switching back is one step.",
        "ملازمت کی مارکیٹ اس کا اپنا ملک ہے، ورنہ ادارے کا، ورنہ مالک کا۔"))}</p>
      <label class="fn-check"><input type="checkbox" name="safety_paused"${cfg.safety_paused ? " checked" : ""}>
        ${esc(tt("Safety pause (immediate, overrides the settings above)",
          "حفاظتی توقف (فوری، اوپر کی ترتیبات پر غالب)"))}</label>
      <label>${esc(tt("Safety reason (internal only, required while paused, never shown publicly)",
        "حفاظتی وجہ (صرف اندرونی، توقف کے دوران لازمی، عوامی طور پر کبھی نہیں)"))}
        <textarea name="safety_reason" rows="2" maxlength="500">${esc(cfg.safety_reason || "")}</textarea></label>
      <p class="fn-meta">${esc(tt(
        "Saving applies immediately on the server: publishing, the public jobs list and new applications follow the switch; existing applications and individual learner requests are untouched. Every save is audit-logged.",
        "محفوظ کرتے ہی سرور پر فوری لاگو ہوتا ہے؛ ہر تبدیلی آڈٹ میں درج ہوتی ہے۔"))}</p>
      <button class="btn btn-primary" type="submit">${esc(tt("Save switch", "سوئچ محفوظ کریں"))}</button>
      <div id="p25a-out" aria-live="polite"></div>
    </form>`;
  }

  async function mountEmployerListings(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.",
        "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt(
        "Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    let cfg;
    try { cfg = await rpc("tuvio_admin_employer_listings_get"); }
    catch (e) {
      el.innerHTML = `<p class="note amber">${esc(tt(
        "Employer listings settings need the platform_settings permission. The server refused this account:",
        "آجر فہرست ترتیبات کے لیے platform_settings اجازت چاہیے۔ سرور نے رد کیا:"))} ${esc(e.message)}</p>`;
      return;
    }
    el.innerHTML = formHtml(cfg);
    bindForm(el);
  }
  function bindForm(el) {
    el.querySelector("#p25a-form")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const out = el.querySelector("#p25a-out");
      const parsed = parseCountries(fd.get("countries"));
      if (parsed.invalid.length) {
        out.innerHTML = errHtml(new Error(tt(
          `Not valid ISO country codes: ${parsed.invalid.join(", ")}. Fix them before saving — nothing was changed.`,
          "درست ISO ملکی کوڈ نہیں؛ پہلے درست کریں، کچھ تبدیل نہیں ہوا۔")));
        return;
      }
      const payload = {
        p_enabled: fd.get("enabled") === "on",
        p_country_mode: String(fd.get("country_mode") || "allow_all"),
        p_countries: parsed.codes,
        p_safety_paused: fd.get("safety_paused") === "on",
        p_safety_reason: String(fd.get("safety_reason") || "").trim() || null
      };
      const restrictive = payload.p_safety_paused || !payload.p_enabled
        || (payload.p_country_mode === "allowlist" && !parsed.codes.length);
      if (restrictive && typeof confirm === "function" && !confirm(tt(
        "This will hide employer jobs publicly and stop publishing/applications as described. Save anyway?",
        "اس سے آجر ملازمتیں چھپ جائیں گی اور اشاعت/درخواستیں رک جائیں گی۔ پھر بھی محفوظ کریں؟"))) return;
      try {
        const cfg = await rpc("tuvio_admin_employer_listings_set", payload);
        el.innerHTML = formHtml(cfg);
        bindForm(el);
        const note = el.querySelector("#p25a-out");
        if (note) note.innerHTML = okHtml(tt(
          "Saved. The switch is live on the server now.",
          "محفوظ ہو گیا۔ سوئچ اب سرور پر لاگو ہے۔"));
      } catch (e) { out.innerHTML = errHtml(e); }
    });
  }

  /* ================= routes / nav (phase13 pattern) ================= */
  const P25A = {
    "admin/employer-listings": [tt("Employer listings", "آجر کی فہرستیں"),
      tt("Market and safety switch for employer job listings: on/off, country allow/block lists, immediate safety pause.",
         "آجر ملازمت فہرستوں کے لیے مارکیٹ اور حفاظتی سوئچ۔"),
      mountEmployerListings]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P25A).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p25aWrapped) {
    window.TuvioFunctional.__p25aWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P25A[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P25A[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user || !isAdmin()) return;
    if (nav.querySelector('a[href="/admin/employer-listings"]')) return;
    const a = document.createElement("a");
    a.href = "/admin/employer-listings";
    a.textContent = tt("Employer listings", "آجر کی فہرستیں");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p25aT);
      window.__p25aT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P25A[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { MODES, parseCountries, summaryText, countsHtml, formHtml,
    routes: Object.keys(P25A),
    rpcs: ["tuvio_admin_employer_listings_get",
      "tuvio_admin_employer_listings_set"] };
  if (typeof window !== "undefined") window.LerestaPhase25A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
