"use strict";
/* Phase 31B (2026-12-17): tutor search completion on /tutors
   (migration 0101, audit rows 39/44). Enhances the existing page --
   it does not rebuild it: phase 8 synonyms/curricula, the app.js
   filter form, functional.js extra filters and phase 21C URL state
   stay; this layer adds the curriculum + fee-min controls, removes
   the paid "Premium first" sort, and renders results from the
   server-side tuvio_search_tutors_v3 RPC (full filters, stable
   cursor/offset pagination with total, taxonomy suggestions on no
   results). Full filter state (subject/level/curriculum/country/
   city/language/mode/fee range+currency/experience/verified/
   rating/sort/page and more) is written to the URL and restored
   from it. Currency is never converted: a fee range compares only
   rates already in that currency and price sort groups by currency.
   Paid/promoted ranking weight is 0 -- labels only, never order.
   No contact/private fields are requested or shown. Payments,
   home tuition and verification fee stay OFF. Leresta independent;
   HAMNA separate/unlinked, Quran only a subject. Coordinator wires
   the script tag -- README-patch.md. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => (typeof window !== "undefined"
    ? window.TuvioAPI?.browserClient?.() : null);
  const unwrap = (res) => {
    if (res?.error) throw new Error(res.error.message || "Request failed");
    return res?.data;
  };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));

  /* ---------- pure: state, URL, RPC filters ---------- */
  const SORTS = ["relevance", "rating", "price_low", "price_high",
    "experience", "newest"];
  const sanitizeSort = (v) => {
    const s = String(v || "relevance").toLowerCase().replace("-", "_");
    /* Paid status never buys rank: premium/promoted sort -> relevance. */
    return SORTS.includes(s) ? s : "relevance";
  };
  const DEFAULTS = { q: "", subjects: [], level: "", curriculum: "",
    curriculum_level: "", countries: [], city: "", languages: [],
    mode: "", fee_min: "", fee_max: "", currency: "USD",
    min_experience: "", verified_only: false, min_rating: "",
    gender: "", trial_only: false, checks: [], availability: "",
    sort: "relevance", page: 1 };
  const numOr = (v, d) => {
    const n = Number(v);
    return v !== "" && v != null && Number.isFinite(n) && n >= 0 ? n : d;
  };
  function queryToState(qs) {
    const q = new URLSearchParams(String(qs || "").replace(/^\?/, ""));
    const all = (k) => [...new Set(q.getAll(k)
      .flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean))];
    const mode = (q.get("mode") || "").toLowerCase();
    return { ...DEFAULTS,
      q: q.get("q") || "", subjects: all("subject"),
      level: q.get("level") || "",
      curriculum: (q.get("curriculum") || "").toLowerCase(),
      curriculum_level: q.get("curriculum_level") || "",
      countries: all("country"), city: q.get("city") || "",
      languages: all("language"),
      mode: ["online", "home", "assignment"].includes(mode) ? mode : "",
      fee_min: q.get("fee_min") || "",
      /* legacy phase21C budget = max fee */
      fee_max: q.get("fee_max") || q.get("budget") || "",
      currency: /^[A-Za-z]{3}$/.test(q.get("currency") || "")
        ? q.get("currency").toUpperCase() : "USD",
      min_experience: q.get("exp") || "",
      verified_only: q.get("verified") === "1",
      min_rating: q.get("rating") || "",
      gender: ["female", "male"].includes(q.get("gender")) ? q.get("gender") : "",
      trial_only: q.get("trial") === "1",
      checks: all("check").filter((c) =>
        ["identity", "qualification", "video"].includes(c)),
      availability: q.get("availability") || "",
      sort: sanitizeSort(q.get("sort")),
      page: Math.max(1, Math.min(100000,
        parseInt(q.get("page") || "1", 10) || 1)) };
  }
  function stateToQuery(st) {
    const s = { ...DEFAULTS, ...(st || {}) };
    const p = new URLSearchParams();
    const multi = (k, vals) => [...new Set((vals || []).filter(Boolean))]
      .forEach((v) => p.append(k, v));
    if (s.q) p.set("q", s.q);
    multi("subject", s.subjects);
    if (s.level) p.set("level", s.level);
    if (s.curriculum) p.set("curriculum", s.curriculum);
    if (s.curriculum_level) p.set("curriculum_level", s.curriculum_level);
    multi("country", s.countries);
    if (s.city) p.set("city", s.city);
    multi("language", s.languages);
    if (s.mode) p.set("mode", s.mode);
    if (s.fee_min !== "" && s.fee_min != null) p.set("fee_min", String(s.fee_min));
    if (s.fee_max !== "" && s.fee_max != null) p.set("fee_max", String(s.fee_max));
    /* Currency travels with a fee range (and when non-default) so a
       shared link can never silently re-price in another currency. */
    if ((s.fee_min !== "" && s.fee_min != null)
        || (s.fee_max !== "" && s.fee_max != null)
        || (s.currency && s.currency !== "USD"))
      p.set("currency", s.currency || "USD");
    if (s.min_experience !== "" && s.min_experience != null)
      p.set("exp", String(s.min_experience));
    if (s.verified_only) p.set("verified", "1");
    if (s.min_rating !== "" && s.min_rating != null)
      p.set("rating", String(s.min_rating));
    if (s.gender) p.set("gender", s.gender);
    if (s.trial_only) p.set("trial", "1");
    multi("check", s.checks);
    if (s.availability) p.set("availability", s.availability);
    if (sanitizeSort(s.sort) !== "relevance") p.set("sort", sanitizeSort(s.sort));
    if (Number(s.page) > 1) p.set("page", String(Number(s.page)));
    return p.toString();
  }
  function buildFilters(st) {
    const s = { ...DEFAULTS, ...(st || {}) };
    const f = { sort: sanitizeSort(s.sort), page: Math.max(1, Number(s.page) || 1),
      page_size: 12 };
    if (s.q) f.q = s.q;
    if (s.subjects?.length) f.subjects = s.subjects;
    if (s.level) f.level = s.level;
    if (s.curriculum) f.curriculum = s.curriculum;
    if (s.curriculum_level) f.curriculum_level = s.curriculum_level;
    if (s.countries?.length) f.countries = s.countries;
    if (s.city) f.city = s.city;
    if (s.languages?.length) f.languages = s.languages;
    if (s.mode) f.mode = s.mode;
    const feeMin = numOr(s.fee_min, null), feeMax = numOr(s.fee_max, null);
    if (feeMin != null) f.fee_min = feeMin;
    if (feeMax != null) f.fee_max = feeMax;
    if (feeMin != null || feeMax != null) f.currency = s.currency || "USD";
    const exp = numOr(s.min_experience, null);
    if (exp != null) f.min_experience = exp;
    if (s.verified_only) f.verified_only = true;
    const rating = numOr(s.min_rating, null);
    if (rating != null) f.min_rating = rating;
    if (s.gender) f.gender = s.gender;
    if (s.trial_only) f.trial_only = true;
    if (s.checks?.length) f.checks = s.checks;
    if (s.availability) f.availability = s.availability;
    return f;
  }
  const hasFilters = (st) => {
    const s = { ...DEFAULTS, ...(st || {}) };
    return Boolean(s.q || s.subjects.length || s.level || s.curriculum
      || s.countries.length || s.city || s.languages.length || s.mode
      || s.fee_min !== "" || s.fee_max !== "" || s.min_experience !== ""
      || s.verified_only || s.min_rating !== "" || s.gender
      || s.trial_only || s.checks.length || s.availability);
  };
  /* Active filters the visitor can drop to broaden a no-result search. */
  function broadenKeys(st) {
    const s = { ...DEFAULTS, ...(st || {}) };
    const out = [];
    if (s.fee_min !== "" || s.fee_max !== "") out.push(["fee",
      tt("Remove the fee range", "فیس کی حد ہٹائیں")]);
    if (s.curriculum) out.push(["curriculum",
      tt("Remove the curriculum filter", "نصاب فلٹر ہٹائیں")]);
    if (s.level) out.push(["level", tt("Remove the level", "درجہ ہٹائیں")]);
    if (s.city) out.push(["city", tt("Remove the city", "شہر ہٹائیں")]);
    if (s.countries.length) out.push(["countries",
      tt("Remove the country filter", "ملک فلٹر ہٹائیں")]);
    if (s.languages.length) out.push(["languages",
      tt("Remove the language filter", "زبان فلٹر ہٹائیں")]);
    if (s.verified_only) out.push(["verified_only",
      tt("Include tutors without the Verified badge",
         "Verified بیج کے بغیر اساتذہ بھی شامل کریں")]);
    if (s.min_rating !== "") out.push(["min_rating",
      tt("Remove the minimum rating", "کم از کم ریٹنگ ہٹائیں")]);
    if (s.min_experience !== "") out.push(["min_experience",
      tt("Remove the experience minimum", "تجربے کی شرط ہٹائیں")]);
    if (s.mode) out.push(["mode", tt("Remove the teaching mode",
      "پڑھانے کا طریقہ ہٹائیں")]);
    return out;
  }

  /* ---------- pure: rendering ---------- */
  const modeLabel = (m) => ({ online: tt("Online", "آن لائن"),
    home: tt("Home / in person", "گھر / بالمشافہ"),
    assignment: tt("Assignment help", "اسائنمنٹ مدد"),
    both: tt("Online + home", "آن لائن + گھر") }[m] || m);
  function cardHtml(r) {
    const href = "/tutor/" + encodeURIComponent(r.public_id || r.slug || r.id || "");
    const subjects = (r.subjects_detail?.length ? r.subjects_detail
      : (r.subjects || []).map((name) => ({ name })))
      .map((x) => `<span class="chip">${esc(x.name)}${x.level
        ? " · " + esc(x.level) : ""}</span>`).join(" ");
    const curricula = (r.curricula || []).map((c) =>
      `<span class="chip">${esc(c.name || c.code)}${c.level
        ? " · " + esc(c.level) : ""}</span>`).join(" ");
    const meta = [(r.languages || []).join(", "),
      (r.teaching_modes || []).map(modeLabel).join(", "),
      r.experience_years != null
        ? r.experience_years + " " + tt("years experience", "سال تجربہ") : "",
      r.trial_offered
        ? tt("Trial lesson offered (tutor decides terms)",
             "آزمائشی سبق دستیاب (شرائط استاد طے کرے گا)") : "",
      r.has_intro_video ? tt("Intro video on profile",
        "پروفائل پر تعارفی ویڈیو") : ""].filter(Boolean).join(" · ");
    const rating = r.review_count > 0 && r.avg_rating != null
      ? `${tt("Rating", "ریٹنگ")} ${esc(Number(r.avg_rating).toFixed(1))} · `
        + `${esc(r.review_count)} ${tt("reviews from completed lessons",
            "مکمل اسباق سے رائے")}`
      : tt("No reviews yet", "ابھی کوئی رائے نہیں");
    return `<div class="card fn-tutor">
      <h3><a href="${esc(href)}">${esc(r.display_name
        || tt("Tutor profile", "استاد پروفائل"))}</a>${r.verified_badge
        ? ` <span class="status-pill verified-pill">✓ ${tt("Verified",
            "تصدیق شدہ")}</span>` : ""}${r.is_promoted
        ? ` <span class="status-pill featured-pill">★ ${tt("Featured — sponsored",
            "Featured — اشتہاری")}</span>` : ""}${r.is_premium
        ? ` <span class="status-pill" title="${tt(
            "Paid plan — does not change search order",
            "ادائیگی والا پلان — تلاش کی ترتیب نہیں بدلتا")}">Premium (${tt(
            "paid plan", "ادائیگی والا پلان")})</span>` : ""}</h3>
      <p class="fn-meta">${esc([r.city, r.country].filter(Boolean).join(", "))}</p>
      <p>${esc(r.headline || "")}</p>
      <div class="chips">${subjects}</div>
      ${curricula ? `<div class="chips">${curricula}</div>` : ""}
      <p class="fn-meta">${esc(meta)}</p>
      <p class="fn-meta">${esc(rating)}</p>
      <p class="fn-price"><b>${esc(r.currency || "")} ${esc(r.hourly_rate ?? "—")}</b>
        <small>/ ${esc(r.fee_period || "hour")}${r.lesson_minutes
          ? " · " + esc(r.lesson_minutes) + " " + tt("minutes", "منٹ") : ""}</small></p>
      <a class="btn btn-primary btn-sm" href="${esc(href)}">${tt(
        "Open teacher profile", "استاد پروفائل کھولیں")}</a></div>`;
  }
  function paginationHtml(resp, st) {
    const total = Number(resp?.total || 0), pages = Number(resp?.pages || 1);
    const page = Math.min(Math.max(1, Number(st?.page) || 1), pages);
    if (total === 0 || pages <= 1) return "";
    const nums = [];
    for (let p = Math.max(1, page - 2); p <= Math.min(pages, page + 2); p++)
      nums.push(p);
    const btn = (p, label, dis, cur) =>
      `<button type="button" class="btn btn-ghost btn-sm" data-p31b-page="${p}"${
        dis ? " disabled" : ""}${cur ? ' aria-current="page"' : ""}>${label}</button>`;
    return `<nav class="p31b-pagination" aria-label="${tt("Search pages",
      "تلاش کے صفحات")}" style="display:flex;gap:8px;flex-wrap:wrap;`
      + `align-items:center;margin-top:20px">`
      + btn(page - 1, tt("Previous", "پچھلا"), page <= 1)
      + nums.map((p) => btn(p, String(p), false, p === page)).join("")
      + btn(page + 1, tt("Next", "اگلا"), page >= pages)
      + `<span class="fn-meta">${tt("Page", "صفحہ")} ${page} / ${pages}</span></nav>`;
  }
  function suggestionsHtml(resp, st) {
    const s = resp?.suggestions || {};
    const chip = (kind, value, label) =>
      `<button type="button" class="chip" data-p31b-suggest="${kind}" `
      + `data-value="${esc(value)}">${esc(label)}</button>`;
    const groups = [];
    if (s.subjects?.length) groups.push(`<p>${tt("Did you mean a subject?",
      "کیا آپ کا مطلب یہ مضمون تھا؟")} `
      + s.subjects.map((x) => chip("subject", x.name, x.name)).join(" ") + "</p>");
    if (s.curricula?.length) groups.push(`<p>${tt("Curricula:",
      "نصاب:")} `
      + s.curricula.map((x) => chip("curriculum", x.code, x.name)).join(" ") + "</p>");
    if (s.languages?.length) groups.push(`<p>${tt("Languages:",
      "زبانیں:")} `
      + s.languages.map((x) => chip("language", x.name, x.name)).join(" ") + "</p>");
    if (s.countries?.length) groups.push(`<p>${tt("Countries:",
      "ممالک:")} `
      + s.countries.map((x) => chip("country", x.name, x.name)).join(" ") + "</p>");
    if (s.popular_subjects?.length) groups.push(`<p>${tt(
      "Subjects with approved tutors right now:",
      "جن مضامین کے منظور شدہ اساتذہ اس وقت موجود ہیں:")} `
      + s.popular_subjects.map((x) => chip("subject", x.name,
          `${x.name} (${x.tutor_count})`)).join(" ") + "</p>");
    const broaden = broadenKeys(st);
    if (broaden.length) groups.push(`<p>${tt("Or broaden this search:",
      "یا تلاش وسیع کریں:")} `
      + broaden.map(([k, label]) =>
          `<button type="button" class="chip" data-p31b-clear="${k}">${
            esc(label)}</button>`).join(" ") + "</p>");
    return groups.join("");
  }
  function resultsHtml(resp, st) {
    const total = Number(resp?.total || 0);
    const rows = resp?.rows || [];
    const notes = [];
    if (resp?.sort_adjusted) notes.push(tt(
      "Paid plans never buy search rank, so results are ordered by relevance.",
      "ادائیگی والا پلان تلاش کی ترتیب نہیں خرید سکتا، اس لیے نتائج مطابقت سے ہیں۔"));
    if (resp?.currency?.price_sort_grouped_by_currency) notes.push(tt(
      "Fees are grouped by currency first — amounts in different currencies are never compared or converted.",
      "فیس پہلے کرنسی کے حساب سے گروپ ہے — مختلف کرنسیوں کی رقم کا موازنہ یا تبدیلی نہیں ہوتی۔"));
    if (st?.mode === "home" && resp?.home_tuition_enabled === false)
      notes.push(tt("Home tuition is not open yet, so home tutors cannot be listed. Online tutors are available.",
        "ہوم ٹیوشن ابھی کھلی نہیں، اس لیے گھر والے اساتذہ درج نہیں ہو سکتے۔ آن لائن اساتذہ دستیاب ہیں۔"));
    const head = `<div class="results-bar"><p><b>${total}</b> ${tt(
      "approved tutor profiles", "منظور شدہ استاد پروفائلز")}${
      total && Number(resp?.pages) > 1
        ? ` · ${tt("page", "صفحہ")} ${esc(Math.min(Number(st?.page) || 1,
            Number(resp.pages)))} / ${esc(resp.pages)}` : ""}</p></div>`;
    const noteHtml = notes.map((n) =>
      `<p class="note" style="margin-top:12px">${esc(n)}</p>`).join("");
    if (!rows.length) {
      const any = hasFilters(st);
      return `<div data-p31b-results>${head}
        <div class="empty-state"><h3>${any
          ? tt("No approved tutor matches these filters",
               "ان فلٹرز سے کوئی منظور شدہ استاد میل نہیں کھاتا")
          : tt("No tutor profiles are published yet",
               "ابھی کوئی استاد پروفائل شائع نہیں ہوا")}</h3>
        <p>${tt("Only real profiles that passed review are listed, so this list can honestly be empty. Nothing is invented to fill it.",
          "صرف جائزے سے گزرے اصل پروفائلز درج ہوتے ہیں، اس لیے یہ فہرست سچائی سے خالی ہو سکتی ہے۔ اسے بھرنے کے لیے کچھ فرض نہیں کیا جاتا۔")}</p>
        ${suggestionsHtml(resp, st)}
        <p style="display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn btn-primary" href="/post">${tt("Post a requirement",
            "اپنی ضرورت لکھیں")}</a>
          ${any ? `<button type="button" class="btn btn-ghost"
            data-p31b-clear="all">${tt("Clear all filters",
            "تمام فلٹرز صاف کریں")}</button>` : ""}</p></div>
        ${noteHtml}</div>`;
    }
    return `<div data-p31b-results>${head}
      <div class="grid grid-3">${rows.map(cardHtml).join("")}</div>
      ${paginationHtml(resp, st)}${noteHtml}
      <p class="note" style="margin-top:20px">${tt(
        "Ranking is relevance and quality only: Premium and Featured are labels and never move a tutor up (paid weight 0). A fee range only compares rates already priced in that same currency; no exchange rate is invented. Contact details are never shown in search.",
        "ترتیب صرف مطابقت اور معیار پر ہے: Premium اور Featured صرف لیبل ہیں، استاد کو اوپر نہیں کرتے (ادا شدہ وزن 0)۔ فیس کی حد صرف اسی کرنسی کی فیس سے موازنہ کرتی ہے؛ کوئی شرحِ مبادلہ فرض نہیں کی جاتی۔ رابطے کی تفصیل تلاش میں کبھی نہیں دکھائی جاتی۔")}</p></div>`;
  }

  /* ---------- DOM wiring (/tutors only) ---------- */
  const routePath = () => location.pathname.replace(/\/+$/, "") || "/";
  let state = null, curricula = null, lastKey = "", lastResp = null,
    timer = null, appliedFor = "";
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];

  function readControls() {
    const s = { ...(state || DEFAULTS) };
    const checked = (kind) => $$(`[data-filter-check="${kind}"]`)
      .filter((c) => c.checked).map((c) => c.value);
    if ($("[data-filter-check=\"subjects\"]")) s.subjects = checked("subjects");
    if ($("[data-filter-check=\"languages\"]")) s.languages = checked("languages");
    if ($("[data-filter-check=\"countries\"]")) s.countries = checked("countries");
    const val = (sel) => $(sel)?.value;
    if ($("#x-q")) s.q = val("#x-q").trim();
    if ($("#f-level")) s.level = val("#f-level");
    if ($("#f-budget")) s.fee_max = val("#f-budget");
    if ($("#f-currency")) s.currency = val("#f-currency") || "USD";
    if ($("#f-availability")) s.availability = val("#f-availability");
    if ($("[data-check]")) s.checks = $$("[data-check]")
      .filter((c) => c.checked).map((c) => c.dataset.check);
    if ($('[name="x-mode"]')) s.mode = val('[name="x-mode"]') || s.mode;
    if ($('[name="x-city"]')) s.city = val('[name="x-city"]').trim();
    if ($('[name="x-gender"]')) s.gender = val('[name="x-gender"]');
    if ($('[name="x-exp"]')) s.min_experience = val('[name="x-exp"]');
    if ($('[name="x-rating"]')) s.min_rating = val('[name="x-rating"]');
    if ($('[name="x-verified"]')) s.verified_only = $('[name="x-verified"]').checked;
    if ($('[name="x-trial"]')) s.trial_only = $('[name="x-trial"]').checked;
    if ($('[name="x-sort"]')) s.sort = sanitizeSort(val('[name="x-sort"]'));
    if ($("#p31b-curriculum")) s.curriculum = val("#p31b-curriculum");
    if ($("#p31b-curriculum-level"))
      s.curriculum_level = val("#p31b-curriculum-level");
    if ($("#p31b-fee-min")) s.fee_min = val("#p31b-fee-min");
    state = s;
    return s;
  }
  function applyToControls() {
    const s = state || DEFAULTS;
    const set = (sel, v) => { const n = $(sel); if (n) n.value = v ?? ""; };
    set("#x-q", s.q); set("#f-level", s.level);
    set("#f-budget", s.fee_max); set("#f-currency", s.currency);
    set("#f-availability", s.availability);
    set('[name="x-mode"]', s.mode === "home" ? "" : s.mode);
    set('[name="x-city"]', s.city); set('[name="x-gender"]', s.gender);
    set('[name="x-exp"]', s.min_experience);
    set('[name="x-rating"]', s.min_rating);
    set('[name="x-sort"]', s.sort);
    set("#p31b-curriculum", s.curriculum);
    set("#p31b-fee-min", s.fee_min);
    const vc = $('[name="x-verified"]'); if (vc) vc.checked = s.verified_only;
    const tc = $('[name="x-trial"]'); if (tc) tc.checked = s.trial_only;
    $$("[data-filter-check]").forEach((c) => {
      const list = c.dataset.filterCheck === "subjects" ? s.subjects
        : c.dataset.filterCheck === "languages" ? s.languages : s.countries;
      c.checked = (list || []).includes(c.value);
    });
    $$("[data-check]").forEach((c) => { c.checked = s.checks.includes(c.dataset.check); });
    $$("[data-mode-chip]").forEach((c) =>
      c.classList.toggle("on", c.dataset.modeChip === s.mode));
    refreshCurriculumLevels();
    /* Keep app.js TF in step so its chips/paint agree with the URL. */
    try {
      TF = { subject: "", subjects: s.subjects, level: s.level, language: "",
        languages: s.languages, countries: s.countries, budget: s.fee_max,
        currency: s.currency, availability: s.availability, checks: s.checks };
    } catch { /* app.js state unavailable: controls above still apply */ }
  }
  function refreshCurriculumLevels() {
    const sel = $("#p31b-curriculum-level");
    if (!sel || !curricula) return;
    const cur = curricula.find((c) => c.code === (state?.curriculum || ""));
    const levels = [...new Set([...(cur?.levels || []),
      ...(state?.curriculum_level ? [state.curriculum_level] : [])])];
    sel.innerHTML = `<option value="">${esc(tt("Any curriculum level",
      "کوئی بھی نصابی درجہ"))}</option>` + levels.map((l) =>
      `<option value="${esc(l)}"${l === state?.curriculum_level
        ? " selected" : ""}>${esc(l)}</option>`).join("");
    sel.disabled = !state?.curriculum;
  }
  async function ensurePanel() {
    const aside = $("#more-filters");
    if (!aside || $("#p31b-panel")) return;
    const panel = document.createElement("div");
    panel.id = "p31b-panel";
    panel.innerHTML = `
      <div class="field"><label for="p31b-curriculum">${tt("Curriculum",
        "نصاب")}</label>
        <select id="p31b-curriculum"><option value="">${tt(
          "Any curriculum", "کوئی بھی نصاب")}</option></select></div>
      <div class="field"><label for="p31b-curriculum-level">${tt(
        "Curriculum level", "نصابی درجہ")}</label>
        <select id="p31b-curriculum-level" disabled><option value="">${tt(
          "Any curriculum level", "کوئی بھی نصابی درجہ")}</option></select></div>
      <div class="field"><label for="p31b-fee-min">${tt(
        "Min fee per lesson (same currency as max budget)",
        "فی سبق کم از کم فیس (وہی کرنسی جو زیادہ سے زیادہ بجٹ کی ہے)")}</label>
        <input id="p31b-fee-min" type="number" min="0" inputmode="numeric"
          placeholder="—"></div>
      <p class="note">${tt(
        "Fees compare only within the chosen currency — nothing is converted. Price sorting groups by currency first. Premium/Featured never change the order.",
        "فیس صرف منتخب کرنسی میں موازنہ ہوتی ہے — کچھ تبدیل نہیں ہوتا۔ قیمت کی ترتیب پہلے کرنسی کے حساب سے گروپ کرتی ہے۔ Premium/Featured ترتیب کبھی نہیں بدلتے۔")}</p>`;
    const extra = $("#more-filters-extra");
    if (extra?.nextSibling) aside.insertBefore(panel, extra.nextSibling);
    else aside.appendChild(panel);
    if (!curricula && db()) {
      try {
        curricula = unwrap(await db().from("tuvio_curricula")
          .select("code,name,levels").eq("active", true).order("name")) || [];
      } catch { curricula = []; }
    }
    const sel = $("#p31b-curriculum");
    if (sel && curricula) {
      sel.innerHTML = `<option value="">${esc(tt("Any curriculum",
        "کوئی بھی نصاب"))}</option>` + curricula.map((c) =>
        `<option value="${esc(c.code)}"${c.code === state?.curriculum
          ? " selected" : ""}>${esc(c.name)}</option>`).join("");
    }
    applyToControls();
  }
  function fixSortSelect() {
    const sel = $('[name="x-sort"]');
    if (!sel || sel.dataset.p31b) return;
    sel.dataset.p31b = "1";
    /* Paid plan must not be a ranking option (weight 0). */
    sel.querySelector('option[value="premium"]')?.remove();
    const priceLow = sel.querySelector('option[value="price-low"]');
    if (priceLow) priceLow.value = "price_low";
    if (!sel.querySelector('option[value="price_high"]')) {
      const o = document.createElement("option");
      o.value = "price_high";
      o.textContent = tt("Fee high to low (within currency)",
        "فیس زیادہ سے کم (کرنسی کے اندر)");
      sel.appendChild(o);
    }
    sel.value = state?.sort || "relevance";
  }
  function writeUrl() {
    const qs = stateToQuery(state);
    const url = "/tutors" + (qs ? "?" + qs : "");
    if (location.pathname + location.search !== url)
      history.replaceState(null, "", url);
    appliedFor = location.search;
  }
  async function run(force) {
    if (routePath() !== "/tutors" || !db()) return;
    const host = $("#tutor-results");
    if (!host) return;
    await ensurePanel();
    fixSortSelect();
    const key = stateToQuery(state);
    if (!force && key === lastKey && lastResp
        && host.querySelector("[data-p31b-results]")) return;
    writeUrl();
    try {
      const resp = (key === lastKey && lastResp) ? lastResp
        : await rpc("tuvio_search_tutors_v3",
            { p_filters: buildFilters(state) });
      lastKey = key; lastResp = resp;
      /* Page past the end (stale shared link): clamp once to the
         last real page instead of showing an empty page. */
      if (Number(resp.total) > 0 && Number(state.page) > Number(resp.pages)) {
        state.page = Number(resp.pages);
        return run(true);
      }
      host.innerHTML = resultsHtml(resp, state);
    } catch (e) {
      host.innerHTML = `<div data-p31b-results><p class="note amber"
        role="alert"><b>${esc(tt("Search could not be loaded.",
          "تلاش لوڈ نہیں ہو سکی۔"))}</b> ${esc(e?.message || "")}</p></div>`;
    }
  }
  const schedule = (force) => {
    clearTimeout(timer);
    timer = setTimeout(() => run(force).catch(() => {}), 300);
  };
  function tick() {
    if (routePath() !== "/tutors") { state = null; appliedFor = ""; return; }
    if (!state || appliedFor !== location.search) {
      /* Fresh arrival / shared link: restore the full state. */
      state = queryToState(location.search);
      appliedFor = location.search;
      lastKey = ""; lastResp = null;
      ensurePanel().then(() => { applyToControls(); schedule(true); });
      return;
    }
    const host = $("#tutor-results");
    if (host && !host.querySelector("[data-p31b-results]")) schedule(false);
    if (!$("#p31b-panel")) ensurePanel().then(() => applyToControls());
    fixSortSelect();
  }
  if (typeof document !== "undefined") {
    document.addEventListener("input", (e) => {
      if (routePath() !== "/tutors" || !e.target.closest?.("#main")) return;
      if (e.target.closest("[data-p31b-results]")) return;
      readControls(); state.page = 1; schedule(false);
    }, true);
    document.addEventListener("change", (e) => {
      if (routePath() !== "/tutors" || !e.target.closest?.("#main")) return;
      readControls(); state.page = 1;
      if (e.target.id === "p31b-curriculum") {
        state.curriculum_level = ""; refreshCurriculumLevels();
      }
      schedule(false);
    }, true);
    document.addEventListener("click", (e) => {
      if (routePath() !== "/tutors") return;
      const pageBtn = e.target.closest?.("[data-p31b-page]");
      if (pageBtn && !pageBtn.disabled) {
        state.page = Math.max(1, Number(pageBtn.dataset.p31bPage) || 1);
        schedule(true);
        $("#tutor-results")?.scrollIntoView({ behavior: "smooth" });
        return;
      }
      const sugg = e.target.closest?.("[data-p31b-suggest]");
      if (sugg) {
        const { p31bSuggest: kind, value } = sugg.dataset;
        if (kind === "subject") { state.subjects = [value]; state.q = ""; }
        if (kind === "curriculum") state.curriculum = value;
        if (kind === "language") state.languages = [value];
        if (kind === "country") state.countries = [value];
        state.page = 1; applyToControls(); schedule(true);
        return;
      }
      const clear = e.target.closest?.("[data-p31b-clear]");
      if (clear) {
        const k = clear.dataset.p31bClear;
        if (k === "all") state = { ...DEFAULTS };
        else if (k === "fee") { state.fee_min = ""; state.fee_max = ""; }
        else if (k === "curriculum") {
          state.curriculum = ""; state.curriculum_level = "";
        } else state[k] = Array.isArray(DEFAULTS[k]) ? [] : DEFAULTS[k];
        state.page = 1; applyToControls(); schedule(true);
        return;
      }
      if (e.target.closest?.("[data-reset-tutors],[data-clear-all]")) {
        state = { ...DEFAULTS };
        setTimeout(() => { applyToControls(); schedule(true); }, 350);
        return;
      }
      if (e.target.closest?.("[data-mode-chip],[data-clear-chip],[data-clear]")) {
        setTimeout(() => { readControls(); state.page = 1; schedule(false); }, 350);
      }
    }, true);
    if (typeof MutationObserver !== "undefined" && document.body) {
      new MutationObserver(() => {
        clearTimeout(window.__p31bT);
        window.__p31bT = setTimeout(tick, 200);
      }).observe(document.body, { childList: true, subtree: true });
    }
    setTimeout(tick, 500); setTimeout(tick, 1600);
  }

  const api = { DEFAULTS, SORTS, sanitizeSort, queryToState, stateToQuery,
    buildFilters, hasFilters, broadenKeys, cardHtml, resultsHtml,
    paginationHtml, suggestionsHtml, routes: ["tutors"],
    rpcs: ["tuvio_search_tutors_v3"] };
  if (typeof window !== "undefined") window.LerestaPhase31B = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
