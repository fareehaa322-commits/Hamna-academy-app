"use strict";
/* Phase 34A (priority slice A, 2026-12-18): ONE unified tutor search.
   Fixes, as a self-contained override loaded LAST (coordinator adds
   <script defer src="/phase34a.js?v=..."> after phase33c.js):
   1) /tutors critical error "Cannot access 'paint' before
      initialization" (functional.js mountTutors registers
      qInput.addEventListener("input", paint) one line BEFORE
      `const paint = ...`; evaluating the argument throws TDZ
      whenever #x-q exists). This layer renames #x-q while the old
      chain runs so the identifier is never evaluated, then replaces
      the page with the unified UI. The permanent one-line source
      fix is in priorityA-tutors/source-patches.patch -- apply it so
      even the first render (before this file loads) cannot crash.
   2) Duplicate filter systems removed from the rendered page:
      app.js TF form + functional.js extra bar + phase21C URL sync +
      phase31B panel/results + phase8 /find form are superseded by
      the single component below (own p34- controls, one state, one
      URL writer). Same-path replaceState rewrites from the old
      layers are ignored while the unified UI is mounted.
   3) /find (smart search) and /tutors (directory) render the SAME
      component: same state shape, same URL parameters, same
      server RPC (tuvio_search_tutors_v3, synonym-aware), same
      cards/sort/pagination. Only heading and base path differ;
      the cross-link carries the full query across.
   4) Paid status buys no ranking: default relevance has paid/
      promoted weight 0 (server-enforced), no "Premium first" sort
      is offered (the RPC refuses it with sort_adjusted -- offering
      it would be fake), explicit sorts are rating/price/experience/
      newest only, Featured is always labelled "Featured --
      sponsored", sponsored slots stay a separate labelled block
      (phase15A anchor contract preserved: #fn-main > .results-bar).
      Contradictory tier copy ("higher/top search ranking",
      "earliest access") is scrubbed to the enforced benefits:
      Starter 25% lead-credit discount, no badge; Pro Premium
      badge + 50% lead discount; Premium badge + 50% lead + 50%
      promotion discount + priority support.
   6) Legacy #/hash links rendered anywhere are rewritten to clean
      routes (search->/tutors, how->/how-it-works, home->/, ...).
      Source-literal conversion script + inventory are in
      priorityA-tutors/ for the coordinator.
   Payments/home-tuition/verification fee stay OFF (home mode is
   shown disabled, never silently converted). HAMNA untouched and
   unlinked; Quran is only a subject. Noindex unchanged. No fake
   data: results come only from the live RPC. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => (typeof window !== "undefined"
    ? window.TuvioAPI?.browserClient?.() : null);
  const unwrap = (res) => {
    if (res?.error) throw new Error(res.error.message || "Request failed");
    return res?.data;
  };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));

  /* ---------- pure: state / URL / RPC filters (one system) ---------- */
  const SORTS = ["relevance", "rating", "price_low", "price_high",
    "experience", "newest"];
  const sanitizeSort = (v) => {
    const s = String(v || "relevance").toLowerCase().replace("-", "_");
    /* Paid/promoted sort is refused: paid status never buys rank,
       in the default order or any offered sort. */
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
    const f = { sort: sanitizeSort(s.sort),
      page: Math.max(1, Number(s.page) || 1), page_size: 12 };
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
  /* The other search page, carrying the identical filter state. */
  const crossLink = (base, st) => {
    const other = base === "/find" ? "/tutors" : "/find";
    const qs = stateToQuery(st);
    return other + (qs ? "?" + qs : "");
  };

  /* ---------- pure: clean routes for legacy #/ links ---------- */
  const HASH_ALIASES = { "": "/", home: "/", search: "/tutors",
    "find-tutors": "/tutors", tutors: "/tutors", how: "/how-it-works",
    "how-it-works": "/how-it-works", safety: "/trust", trust: "/trust",
    signup: "/register", "sign-up": "/register",
    "become-a-tutor": "/become", "request-tutor": "/post",
    executive: "/ceo", favourites: "/learner/favourites",
    "my-requirements": "/learner/requirements",
    "my-offers": "/learner/offers" };
  function cleanHashPath(href) {
    const raw = String(href || "");
    if (!raw.startsWith("#/") && raw !== "#") return raw;
    const body = raw.replace(/^#\/?/, "");
    const [path, qs] = body.split("?");
    const clean = HASH_ALIASES[path] || ("/" + path);
    return clean + (qs ? "?" + qs : "");
  }

  /* ---------- pure: tier benefits + contradictory-copy scrub ---------- */
  const TIER_BENEFITS = [
    { tier: "Teacher Starter", benefits: [
      "25% lead-credit discount", "No badge",
      "Standard search listing — no search-ranking benefit"] },
    { tier: "Teacher Pro", benefits: [
      "Premium badge", "50% lead-credit discount",
      "No search-ranking benefit"] },
    { tier: "Teacher Premium", benefits: [
      "Premium badge", "50% lead-credit discount",
      "50% promotion (Featured) credit discount", "Priority support",
      "No search-ranking benefit"] }
  ];
  function tierPanelHtml() {
    return `<article class="card" id="p34-teacher-tiers">
      <h2>${esc(tt("Teacher tiers — exact benefits", "استاد درجے — درست فوائد"))}</h2>
      <p class="note">${esc(tt(
        "Paid plans never buy search ranking: the default order is relevance and quality only (paid weight 0), and no sort option ranks by plan. Featured listings are sponsored and always labelled “Featured — sponsored”. Payments are OFF today — tiers are granted/recorded by admin and no money is taken on this site.",
        "ادائیگی والا پلان تلاش کی درجہ بندی کبھی نہیں خریدتا: ترتیب صرف مطابقت اور معیار پر ہے، اور کوئی ترتیب پلان کے حساب سے نہیں۔ Featured لسٹنگ اشتہاری ہے اور ہمیشہ ”Featured — اشتہاری“ لکھا ہوتا ہے۔ ادائیگیاں بند ہیں — درجے ایڈمن عطا/ریکارڈ کرتا ہے۔"))}</p>
      <div class="grid grid-3">${TIER_BENEFITS.map((row) => `<div class="card">
        <h3>${esc(row.tier)}</h3>
        <ul>${row.benefits.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
      </div>`).join("")}</div></article>`;
  }
  /* Exact rendered phrases that contradicted the enforced benefits.
     Applied to text nodes on pricing/payments/plans/ranking pages. */
  const COPY_FIXES = [
    ["Higher search ranking + Featured badge eligibility",
     "Premium badge + 50% lead-credit discount (no search-ranking benefit)"],
    ["Top search ranking and earliest access to new requirements",
     "Premium badge + 50% lead-credit discount + 50% promotion (Featured) discount + priority support (no search-ranking benefit)"],
    ["Half-price lead credits and Featured discount",
     "50% lead-credit discount + 50% promotion (Featured) credit discount + priority support"],
    ["Half-price lead credits", "50% lead-credit discount"],
    ["everything in Starter, higher ranking, half-price lead credits.",
     "25% lead-credit discount at Starter; Pro adds the Premium badge + 50% lead-credit discount. No tier buys search ranking."],
    ["everything in Pro, Premium (paid plan) badge, earliest access to new requirements, Featured discount.",
     "everything in Pro, Premium badge, 50% lead-credit discount, 50% promotion (Featured) discount and priority support. No tier buys search ranking."],
    ["everything in Pro, top ranking group, earliest access to new requirements, Featured discount.",
     "everything in Pro, Premium badge, 50% lead-credit discount, 50% promotion (Featured) discount and priority support. No tier buys search ranking."],
    ["standard listing, free leads + credits as above.",
     "25% lead-credit discount, no badge, standard listing (no search-ranking benefit), free leads + credits as above."],
    ["Standard search listing",
     "25% lead-credit discount, no badge, standard search listing (no ranking benefit)"],
    ["Starter کی سب سہولتیں، بہتر درجہ، آدھی قیمت پر لیڈ کریڈٹ۔",
     "Starter پر 25% لیڈ کریڈٹ رعایت؛ Pro میں Premium بیج + 50% لیڈ رعایت۔ کوئی درجہ تلاش کی درجہ بندی نہیں خریدتا۔"],
    ["Pro کی سب سہولتیں، اعلیٰ درجہ گروپ، نئی ضرورتوں تک سب سے پہلے رسائی، Featured رعایت۔",
     "Pro کی سب سہولتیں، Premium بیج، 50% لیڈ رعایت، 50% پروموشن (Featured) رعایت اور ترجیحی سپورٹ۔ کوئی درجہ تلاش کی درجہ بندی نہیں خریدتا۔"],
    ["معیاری لسٹنگ، مفت لیڈز + کریڈٹ اوپر کے مطابق۔",
     "25% لیڈ کریڈٹ رعایت، بیج نہیں، معیاری لسٹنگ (درجہ بندی کا فائدہ نہیں)، مفت لیڈز + کریڈٹ اوپر کے مطابق۔"]
  ];
  const scrubCopy = (text) => COPY_FIXES.reduce(
    (out, [from, to]) => out.split(from).join(to), String(text ?? ""));

  /* ---------- pure: unified filter form + results ---------- */
  const modeLabel = (m) => ({ online: tt("Online", "آن لائن"),
    home: tt("Home / in person", "گھر / بالمشافہ"),
    assignment: tt("Assignment help", "اسائنمنٹ مدد"),
    both: tt("Online + home", "آن لائن + گھر") }[m] || m);
  const listOf = (name) => {
    try {
      const v = { SUBJECTS, LANGUAGES, COUNTRIES, LEVELS, CURRENCIES, AVAIL }[name];
      return Array.isArray(v) ? v : [];
    } catch { return []; }
  };
  function filtersHtml(st, base, curricula) {
    const s = { ...DEFAULTS, ...(st || {}) };
    const opts = (rows, cur, any) => `<option value="">${esc(any)}</option>`
      + rows.map(([v, label]) => `<option value="${esc(v)}"${String(cur) === String(v)
        ? " selected" : ""}>${esc(label)}</option>`).join("");
    const levels = listOf("LEVELS").map(([v, en, ur]) => [v, tt(en, ur || en)]);
    const avail = listOf("AVAIL").map(([v, en, ur]) => [v, tt(en, ur || en)]);
    const currencies = (listOf("CURRENCIES").length
      ? listOf("CURRENCIES") : ["USD", "GBP", "EUR", "PKR", "AED", "CAD", "AUD"])
      .map((c) => [c, c]);
    const datalist = (id, values) => `<datalist id="${id}">${values
      .map((v) => `<option value="${esc(v)}">`).join("")}</datalist>`;
    const multi = (name, label, values, listId, listValues) =>
      `<div class="field"><label for="p34-${name}">${esc(label)}</label>
       <input id="p34-${name}" name="${name}" data-p34 list="${listId}"
         autocomplete="off" value="${esc((values || []).join(", "))}"
         placeholder="${esc(tt("Type and pick; comma for more than one",
           "لکھ کر منتخب کریں؛ ایک سے زیادہ کے لیے کاما"))}">
       ${datalist(listId, listValues)}</div>`;
    const chip = (mode, label, disabled) =>
      `<button type="button" class="mode-chip${s.mode === mode ? " on" : ""}"
        data-p34-mode="${esc(mode)}" aria-pressed="${s.mode === mode}"${disabled
        ? ` disabled title="${esc(tt("Home tuition is not open yet",
            "گھر پر ٹیوشن ابھی کھلی نہیں"))}"` : ""}>${esc(label)}${disabled
        ? ` <small>${esc(tt("not open yet", "ابھی نہیں"))}</small>` : ""}</button>`;
    return `<form id="p34-search" class="filter-bar" aria-label="${esc(
      tt("Tutor search filters", "استاد تلاش فلٹرز"))}">
      <div class="filter-bar-row">
        <input id="p34-q" name="q" data-p34 type="search" autocomplete="off"
          value="${esc(s.q)}"
          placeholder="${esc(tt(
            "Search subject (synonyms work: maths, koran, coding), teacher name or ID (LER-T-…)",
            "مضمون (مترادف بھی: maths, koran, coding)، استاد نام یا ID تلاش کریں"))}"
          aria-label="${esc(tt("Search tutors", "استاد تلاش کریں"))}">
        <button type="button" class="btn btn-ghost btn-sm" id="p34-more-btn"
          aria-expanded="false" aria-controls="p34-more">${esc(
          tt("More filters", "مزید فلٹرز"))} ▾</button>
        <a class="btn btn-ghost btn-sm" id="p34-cross" href="${esc(crossLink(base, s))}">${
          esc(base === "/find"
            ? tt("Open in tutor directory (same filters)", "استاد ڈائریکٹری میں کھولیں (وہی فلٹرز)")
            : tt("Smart search (same filters)", "اسمارٹ سرچ (وہی فلٹرز)"))}</a>
      </div>
      <div id="p34-suggest" aria-live="polite"></div>
      <div class="filter-bar-row mode-chips" role="group" aria-label="${esc(
        tt("Teaching mode", "پڑھانے کا طریقہ"))}">
        ${chip("", tt("All", "سب"))}${chip("online", modeLabel("online"))}
        ${chip("assignment", modeLabel("assignment"))}
        ${chip("home", modeLabel("home"), true)}
      </div>
      <div class="filter-chips-row" id="p34-chips" aria-live="polite"></div>
      <aside class="filters more-filters" id="p34-more" hidden aria-label="${esc(
        tt("More filters", "مزید فلٹرز"))}">
        <h3>${esc(tt("More filters", "مزید فلٹرز"))}
          <button type="button" data-p34-clear="all">${esc(
            tt("Clear all", "سب صاف کریں"))}</button></h3>
        <div class="form-grid">
          ${multi("subjects", tt("Subjects (one or more)", "مضامین (ایک یا زیادہ)"),
            s.subjects, "p34-subject-list", listOf("SUBJECTS"))}
          <div class="field"><label for="p34-level">${esc(tt("Level", "درجہ"))}</label>
            <select id="p34-level" name="level" data-p34>${opts(levels, s.level,
              tt("Any level", "کوئی بھی درجہ"))}</select></div>
          <div class="field"><label for="p34-curriculum">${esc(
            tt("Curriculum", "نصاب"))}</label>
            <select id="p34-curriculum" name="curriculum" data-p34>${opts(
              (curricula || []).map((c) => [c.code, c.name]), s.curriculum,
              tt("Any curriculum", "کوئی بھی نصاب"))}</select></div>
          <div class="field"><label for="p34-curriculum-level">${esc(
            tt("Curriculum level", "نصابی درجہ"))}</label>
            <input id="p34-curriculum-level" name="curriculum_level" data-p34
              autocomplete="off" value="${esc(s.curriculum_level)}"
              placeholder="IGCSE / GCSE / Hifz"></div>
          ${multi("languages", tt("Lesson languages (one or more)",
            "سبق کی زبانیں (ایک یا زیادہ)"), s.languages, "p34-language-list",
            listOf("LANGUAGES").map(([v]) => v))}
          ${multi("countries", tt("Countries (one or more)", "ممالک (ایک یا زیادہ)"),
            s.countries, "p34-country-list", listOf("COUNTRIES"))}
          <div class="field"><label for="p34-city">${esc(tt("City", "شہر"))}</label>
            <input id="p34-city" name="city" data-p34 autocomplete="off"
              value="${esc(s.city)}"></div>
          <div class="field"><label for="p34-gender">${esc(
            tt("Tutor gender", "استاد کی جنس"))}</label>
            <select id="p34-gender" name="gender" data-p34>${opts(
              [["female", tt("Female", "خاتون")], ["male", tt("Male", "مرد")]],
              s.gender, tt("Any", "کوئی بھی"))}</select></div>
          <div class="field"><label for="p34-fee-min">${esc(
            tt("Min fee per lesson", "فی سبق کم از کم فیس"))}</label>
            <input id="p34-fee-min" name="fee_min" data-p34 type="number" min="0"
              inputmode="numeric" value="${esc(s.fee_min)}" placeholder="—"></div>
          <div class="field"><label for="p34-fee-max">${esc(
            tt("Max fee per lesson", "فی سبق زیادہ سے زیادہ فیس"))}</label>
            <div class="budget-row"><input id="p34-fee-max" name="fee_max" data-p34
              type="number" min="0" inputmode="numeric" value="${esc(s.fee_max)}"
              placeholder="—">
            <select id="p34-currency" name="currency" data-p34 aria-label="${esc(
              tt("Currency", "کرنسی"))}">${opts(currencies, s.currency, s.currency)
              .replace('<option value="">', '<option value="" hidden>')}</select></div>
            <p class="fn-meta">${esc(tt(
              "A fee range compares only rates already priced in this currency; nothing is converted.",
              "فیس کی حد صرف اسی کرنسی کی فیس سے موازنہ کرتی ہے؛ کچھ تبدیل نہیں ہوتا۔"))}</p></div>
          <div class="field"><label for="p34-exp">${esc(
            tt("Min. experience (years)", "کم از کم تجربہ (سال)"))}</label>
            <input id="p34-exp" name="min_experience" data-p34 type="number" min="0"
              value="${esc(s.min_experience)}"></div>
          <div class="field"><label for="p34-rating">${esc(
            tt("Min. rating", "کم از کم ریٹنگ"))}</label>
            <select id="p34-rating" name="min_rating" data-p34>${opts(
              [["3", "3+"], ["4", "4+"], ["4.5", "4.5+"]], s.min_rating,
              tt("Any", "کوئی بھی"))}</select></div>
          <div class="field"><label for="p34-availability">${esc(
            tt("Availability", "دستیابی"))}</label>
            <select id="p34-availability" name="availability" data-p34>${opts(
              avail, s.availability, tt("Any time", "کوئی بھی وقت"))}</select></div>
          <div class="field"><label for="p34-sort">${esc(tt("Sort by", "ترتیب"))}</label>
            <select id="p34-sort" name="sort" data-p34>${opts([
              ["relevance", tt("Best match (paid plans never rank first)",
                "بہترین مطابقت (ادائیگی والا پلان کبھی پہلے نہیں)")],
              ["rating", tt("Highest rating", "سب سے زیادہ ریٹنگ")],
              ["price_low", tt("Fee low to high (within currency)",
                "فیس کم سے زیادہ (کرنسی کے اندر)")],
              ["price_high", tt("Fee high to low (within currency)",
                "فیس زیادہ سے کم (کرنسی کے اندر)")],
              ["experience", tt("Most experience", "سب سے زیادہ تجربہ")],
              ["newest", tt("Newest tutors", "نئے اساتذہ")]],
              s.sort, tt("Best match", "بہترین مطابقت"))
              .replace('<option value="">', '<option value="" hidden>')}</select></div>
          <label class="check"><input type="checkbox" name="verified_only" data-p34${
            s.verified_only ? " checked" : ""}> <span>${esc(
            tt("Verified badge only", "صرف تصدیق شدہ بیج"))}</span></label>
          <label class="check"><input type="checkbox" name="trial_only" data-p34${
            s.trial_only ? " checked" : ""}> <span>${esc(
            tt("Trial lesson offered", "آزمائشی سبق دستیاب"))}</span></label>
          <fieldset><legend>${esc(tt("Checks completed", "مکمل جانچیں"))}</legend>
            ${[["identity", tt("Identity check completed", "شناخت کی جانچ مکمل")],
               ["qualification", tt("Qualification check completed", "قابلیت کی جانچ مکمل")],
               ["video", tt("Intro video on profile", "پروفائل پر تعارفی ویڈیو")]]
              .map(([v, label]) => `<label class="check"><input type="checkbox"
                name="check" data-p34 value="${esc(v)}"${s.checks.includes(v)
                ? " checked" : ""}> <span>${esc(label)}</span></label>`).join("")}
          </fieldset>
        </div>
        <p class="note">${esc(tt(
          "One filter system for both Smart search (/find) and the tutor directory (/tutors): same filters, same data, same order. Ranking is relevance and quality only — Premium and Featured are labels and never move a tutor up (paid weight 0). Featured listings are sponsored and always labelled.",
          "اسمارٹ سرچ (/find) اور استاد ڈائریکٹری (/tutors) کے لیے ایک ہی فلٹر نظام: وہی فلٹرز، وہی ڈیٹا، وہی ترتیب۔ درجہ بندی صرف مطابقت اور معیار پر ہے — Premium اور Featured صرف لیبل ہیں۔ Featured لسٹنگ اشتہاری ہے اور ہمیشہ ظاہر ہوتی ہے۔"))}</p>
      </aside>
    </form>`;
  }
  function cardHtml(r) { return window.LerestaTutorCard ? window.LerestaTutorCard.searchCard(r) : legacyCardHtml(r); }
  function legacyCardHtml(r) {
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
      `<button type="button" class="btn btn-ghost btn-sm" data-p34-page="${p}"${
        dis ? " disabled" : ""}${cur ? ' aria-current="page"' : ""}>${label}</button>`;
    return `<nav aria-label="${tt("Search pages", "تلاش کے صفحات")}"
      style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:20px">`
      + btn(page - 1, tt("Previous", "پچھلا"), page <= 1)
      + nums.map((p) => btn(p, String(p), false, p === page)).join("")
      + btn(page + 1, tt("Next", "اگلا"), page >= pages)
      + `<span class="fn-meta">${tt("Page", "صفحہ")} ${page} / ${pages}</span></nav>`;
  }
  function suggestionsHtml(resp) {
    const s = resp?.suggestions || {};
    const chip = (kind, value, label) =>
      `<button type="button" class="chip" data-p34-suggest="${kind}" `
      + `data-value="${esc(value)}">${esc(label)}</button>`;
    const groups = [];
    if (s.subjects?.length) groups.push(`<p>${tt("Did you mean a subject?",
      "کیا آپ کا مطلب یہ مضمون تھا؟")} `
      + s.subjects.map((x) => chip("subject", x.name, x.name)).join(" ") + "</p>");
    if (s.curricula?.length) groups.push(`<p>${tt("Curricula:", "نصاب:")} `
      + s.curricula.map((x) => chip("curriculum", x.code, x.name)).join(" ") + "</p>");
    if (s.languages?.length) groups.push(`<p>${tt("Languages:", "زبانیں:")} `
      + s.languages.map((x) => chip("language", x.name, x.name)).join(" ") + "</p>");
    if (s.countries?.length) groups.push(`<p>${tt("Countries:", "ممالک:")} `
      + s.countries.map((x) => chip("country", x.name, x.name)).join(" ") + "</p>");
    if (s.popular_subjects?.length) groups.push(`<p>${tt(
      "Subjects with approved tutors right now:",
      "جن مضامین کے منظور شدہ اساتذہ اس وقت موجود ہیں:")} `
      + s.popular_subjects.map((x) => chip("subject", x.name,
          `${x.name} (${x.tutor_count})`)).join(" ") + "</p>");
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
      return `${head}
        <div class="empty-state"><h3>${any
          ? tt("No approved tutor matches these filters",
               "ان فلٹرز سے کوئی منظور شدہ استاد میل نہیں کھاتا")
          : tt("No tutor profiles are published yet",
               "ابھی کوئی استاد پروفائل شائع نہیں ہوا")}</h3>
        <p>${tt("Only real profiles that passed review are listed, so this list can honestly be empty. Nothing is invented to fill it.",
          "صرف جائزے سے گزرے اصل پروفائلز درج ہوتے ہیں، اس لیے یہ فہرست سچائی سے خالی ہو سکتی ہے۔ اسے بھرنے کے لیے کچھ فرض نہیں کیا جاتا۔")}</p>
        ${suggestionsHtml(resp)}
        <p style="display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn btn-primary" href="/post">${tt("Post a requirement",
            "اپنی ضرورت لکھیں")}</a>
          ${any ? `<button type="button" class="btn btn-ghost"
            data-p34-clear="all">${tt("Clear all filters",
            "تمام فلٹرز صاف کریں")}</button>` : ""}</p></div>
        ${noteHtml}`;
    }
    return `${head}
      <div class="grid grid-3">${rows.map(cardHtml).join("")}</div>
      ${paginationHtml(resp, st)}${noteHtml}
      <p class="note" style="margin-top:20px">${tt(
        "Ranking is relevance and quality only: Premium and Featured are labels and never move a tutor up (paid weight 0); Featured means sponsored. A fee range only compares rates already priced in that same currency; no exchange rate is invented. Contact details are never shown in search.",
        "ترتیب صرف مطابقت اور معیار پر ہے: Premium اور Featured صرف لیبل ہیں، استاد کو اوپر نہیں کرتے (ادا شدہ وزن 0)؛ Featured مطلب اشتہاری۔ فیس کی حد صرف اسی کرنسی کی فیس سے موازنہ کرتی ہے۔ رابطے کی تفصیل تلاش میں کبھی نہیں دکھائی جاتی۔")}</p>`;
  }
  function activeChips(st) {
    const s = { ...DEFAULTS, ...(st || {}) };
    const rows = [];
    if (s.q) rows.push(["q", s.q]);
    if (s.mode) rows.push(["mode", modeLabel(s.mode)]);
    s.subjects.forEach((x) => rows.push(["subject:" + x, x]));
    if (s.level) rows.push(["level", s.level]);
    if (s.curriculum) rows.push(["curriculum", s.curriculum]);
    if (s.curriculum_level) rows.push(["curriculum_level", s.curriculum_level]);
    s.languages.forEach((x) => rows.push(["language:" + x, x]));
    s.countries.forEach((x) => rows.push(["country:" + x, x]));
    if (s.city) rows.push(["city", s.city]);
    if (s.gender) rows.push(["gender", s.gender]);
    if (s.fee_min !== "" || s.fee_max !== "")
      rows.push(["fee", `${s.currency} ${s.fee_min || "0"}–${s.fee_max || "∞"}`]);
    if (s.min_experience !== "") rows.push(["min_experience", s.min_experience + "+ " + tt("years", "سال")]);
    if (s.min_rating !== "") rows.push(["min_rating", s.min_rating + "★+"]);
    if (s.verified_only) rows.push(["verified_only", tt("Verified only", "صرف Verified")]);
    if (s.trial_only) rows.push(["trial_only", tt("Trial offered", "آزمائشی سبق")]);
    s.checks.forEach((x) => rows.push(["check:" + x, x]));
    if (s.availability) rows.push(["availability", s.availability]);
    return rows;
  }

  /* ---------- DOM wiring ---------- */
  const SEARCH_PAGES = { tutors: "/tutors", find: "/find" };
  const COPY_PAGES = ["pricing", "payments", "plans", "ranking", "become"];
  let state = null, base = "/tutors", curricula = null, timer = null,
    suggestTimer = null, writingUrl = false, mountedKey = "";

  /* TDZ guard: while the old chain runs, #x-q must not exist, or
     functional.js evaluates `paint` before its declaration. */
  function guardPaintTdz(doc) {
    const q = doc?.querySelector?.("#x-q");
    if (!q) return () => {};
    q.id = "x-q-p34-guarded";
    return () => { if (q.isConnected) q.id = "x-q"; };
  }
  /* Old layers (phase21C/31B) rewrite the tutors URL from their own
     partial state on every change. While the unified UI is mounted,
     ignore same-path query rewrites that are not ours. Navigation
     to a different path is never blocked. */
  function installUrlGuard() {
    if (typeof history === "undefined" || history.__p34Guarded) return;
    const orig = history.replaceState.bind(history);
    history.__p34Guarded = true;
    history.replaceState = (data, title, url) => {
      try {
        if (!writingUrl && url != null
            && document.querySelector("#p34-search")) {
          const target = new URL(String(url), location.href);
          if (target.pathname === location.pathname
              && ["/tutors", "/find"].includes(target.pathname)
              && target.search !== location.search) return;
        }
      } catch { /* fall through to the real call */ }
      return orig(data, title, url);
    };
  }
  function writeUrl() {
    const qs = stateToQuery(state);
    const url = base + (qs ? "?" + qs : "");
    if (location.pathname + location.search !== url) {
      writingUrl = true;
      try { history.replaceState(null, "", url); }
      finally { writingUrl = false; }
    }
    const cross = document.querySelector("#p34-cross");
    if (cross) cross.href = crossLink(base, state);
    try {
      TF = { subject: "", subjects: state.subjects, level: state.level,
        language: "", languages: state.languages, countries: state.countries,
        budget: state.fee_max, currency: state.currency,
        availability: state.availability, checks: state.checks };
    } catch { /* app.js state unavailable */ }
  }
  function readControls(root) {
    const s = { ...(state || DEFAULTS) };
    const val = (name) => root.querySelector(`[name="${name}"]`)?.value;
    const split = (v) => [...new Set(String(v || "").split(",")
      .map((x) => x.trim()).filter(Boolean))];
    s.q = (val("q") || "").trim();
    s.subjects = split(val("subjects"));
    s.level = val("level") || "";
    s.curriculum = val("curriculum") || "";
    s.curriculum_level = (val("curriculum_level") || "").trim();
    s.languages = split(val("languages"));
    s.countries = split(val("countries"));
    s.city = (val("city") || "").trim();
    s.gender = val("gender") || "";
    s.fee_min = val("fee_min") || "";
    s.fee_max = val("fee_max") || "";
    s.currency = val("currency") || "USD";
    s.min_experience = val("min_experience") || "";
    s.min_rating = val("min_rating") || "";
    s.availability = val("availability") || "";
    s.sort = sanitizeSort(val("sort"));
    s.verified_only = Boolean(root.querySelector('[name="verified_only"]')?.checked);
    s.trial_only = Boolean(root.querySelector('[name="trial_only"]')?.checked);
    s.checks = [...root.querySelectorAll('[name="check"]:checked')]
      .map((c) => c.value);
    state = s;
    return s;
  }
  function paintChips(root) {
    const box = root.querySelector("#p34-chips");
    if (!box) return;
    const rows = activeChips(state);
    box.innerHTML = rows.length
      ? rows.map(([k, label]) => `<span class="chip">${esc(label)}<button
          type="button" data-p34-clear="${esc(k)}" aria-label="${esc(
          tt("Remove filter", "فلٹر ہٹائیں"))}: ${esc(label)}">×</button></span>`).join("")
        + `<button type="button" class="chip chip-clear" data-p34-clear="all">${
          esc(tt("Clear all", "سب صاف کریں"))}</button>`
      : "";
  }
  async function run(root) {
    const host = root.querySelector("#fn-main");
    if (!host) return;
    writeUrl();
    paintChips(root);
    if (!db()) {
      host.innerHTML = `<div class="results-bar"><p><b>0</b></p></div>
        <p class="note amber">${esc(tt(
          "Search is not configured yet, so no tutors can be listed.",
          "تلاش ابھی ترتیب نہیں دی گئی، اس لیے اساتذہ درج نہیں ہو سکتے۔"))}</p>`;
      return;
    }
    try {
      const resp = await rpc("tuvio_search_tutors_v3",
        { p_filters: buildFilters(state) });
      if (Number(resp?.total) > 0 && Number(state.page) > Number(resp.pages)) {
        state.page = Number(resp.pages);
        return run(root);
      }
      if (!root.isConnected) return;
      host.innerHTML = resultsHtml(resp, state);
    } catch (e) {
      if (!root.isConnected) return;
      host.innerHTML = `<div class="results-bar"><p><b>0</b> ${esc(tt(
        "approved tutor profiles", "منظور شدہ استاد پروفائلز"))}</p></div>
        <p class="note amber" role="alert"><b>${esc(tt(
          "Search could not be loaded.", "تلاش لوڈ نہیں ہو سکی۔"))}</b> ${
          esc(e?.message || "")}</p>`;
    }
  }
  const schedule = (root, ms) => {
    clearTimeout(timer);
    timer = setTimeout(() => run(root).catch(() => {}), ms ?? 300);
  };
  async function mountSearch(page) {
    base = SEARCH_PAGES[page];
    state = queryToState(location.search);
    if (!curricula && db()) {
      try {
        curricula = unwrap(await db().from("tuvio_curricula")
          .select("code,name,levels").eq("active", true).order("name")) || [];
      } catch { curricula = []; }
    }
    const main = document.querySelector("#main");
    if (!main) return;
    const title = page === "find"
      ? tt("Find tutors — smart search", "اساتذہ تلاش — اسمارٹ سرچ")
      : tt("Find a tutor", "استاد تلاش کریں");
    const lead = tt(
      "One search for the directory and smart search: subject synonyms (maths, koran, coding), curriculum, level, language, country, city, fee and checks. Online only — home tuition is not open yet. Paid plans never change the order; Featured means sponsored and is always labelled.",
      "ڈائریکٹری اور اسمارٹ سرچ کے لیے ایک ہی تلاش: مضمون کے مترادف، نصاب، درجہ، زبان، ملک، شہر، فیس اور جانچیں۔ صرف آن لائن — ہوم ٹیوشن ابھی کھلی نہیں۔ ادائیگی والا پلان ترتیب نہیں بدلتا؛ Featured مطلب اشتہاری اور ہمیشہ ظاہر ہوتا ہے۔");
    main.innerHTML = `<section class="page-head"><div class="wrap">
        <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
        <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>
      <div class="wrap" id="p34-root">
        ${filtersHtml(state, base, curricula || [])}
        <section id="fn-main" aria-live="polite">
          <div class="results-bar"><p>${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div>
        </section>
      </div>`;
    const root = main.querySelector("#p34-root");
    mountedKey = base + location.search;
    const form = root.querySelector("#p34-search");
    form.addEventListener("submit", (e) => {
      e.preventDefault(); readControls(root); state.page = 1; schedule(root, 0);
    });
    form.addEventListener("input", (e) => {
      readControls(root); state.page = 1; writeUrl(); paintChips(root);
      schedule(root, 300);
      if (e.target.id === "p34-q") suggest(root);
    });
    form.addEventListener("change", () => {
      readControls(root); state.page = 1; writeUrl(); paintChips(root);
      schedule(root, 0);
    });
    root.addEventListener("click", (e) => {
      const modeBtn = e.target.closest?.("[data-p34-mode]");
      if (modeBtn && !modeBtn.disabled) {
        state.mode = modeBtn.dataset.p34Mode;
        root.querySelectorAll("[data-p34-mode]").forEach((b) => {
          b.classList.toggle("on", b === modeBtn);
          b.setAttribute("aria-pressed", String(b === modeBtn));
        });
        state.page = 1; writeUrl(); paintChips(root); schedule(root, 0);
        return;
      }
      if (e.target.id === "p34-more-btn") {
        const panel = root.querySelector("#p34-more");
        panel.hidden = !panel.hidden;
        e.target.setAttribute("aria-expanded", String(!panel.hidden));
        e.target.textContent = (!panel.hidden
          ? tt("Hide filters", "فلٹرز چھپائیں") + " ▴"
          : tt("More filters", "مزید فلٹرز") + " ▾");
        return;
      }
      const pageBtn = e.target.closest?.("[data-p34-page]");
      if (pageBtn && !pageBtn.disabled) {
        state.page = Math.max(1, Number(pageBtn.dataset.p34Page) || 1);
        schedule(root, 0);
        root.querySelector("#fn-main")?.scrollIntoView({ behavior: "smooth" });
        return;
      }
      const sugg = e.target.closest?.("[data-p34-suggest]");
      if (sugg) {
        const { p34Suggest: kind, value } = sugg.dataset;
        if (kind === "subject") { state.subjects = [value]; state.q = ""; }
        if (kind === "curriculum") state.curriculum = value;
        if (kind === "language") state.languages = [value];
        if (kind === "country") state.countries = [value];
        state.page = 1;
        mountSearch(page).catch(() => {});
        return;
      }
      const clear = e.target.closest?.("[data-p34-clear]");
      if (clear) {
        const k = clear.dataset.p34Clear;
        if (k === "all") state = { ...DEFAULTS };
        else if (k === "fee") { state.fee_min = ""; state.fee_max = ""; }
        else if (k === "curriculum") {
          state.curriculum = ""; state.curriculum_level = "";
        } else if (k.startsWith("subject:"))
          state.subjects = state.subjects.filter((x) => x !== k.slice(8));
        else if (k.startsWith("language:"))
          state.languages = state.languages.filter((x) => x !== k.slice(9));
        else if (k.startsWith("country:"))
          state.countries = state.countries.filter((x) => x !== k.slice(8));
        else if (k.startsWith("check:"))
          state.checks = state.checks.filter((x) => x !== k.slice(6));
        else state[k] = Array.isArray(DEFAULTS[k]) ? [] : DEFAULTS[k];
        state.page = 1;
        /* Rebuild controls from state so every input agrees. */
        const qs = stateToQuery(state);
        writingUrl = true;
        try { history.replaceState(null, "", base + (qs ? "?" + qs : "")); }
        finally { writingUrl = false; }
        mountSearch(page).catch(() => {});
      }
    });
    paintChips(root);
    await run(root);
  }
  function suggest(root) {
    clearTimeout(suggestTimer);
    suggestTimer = setTimeout(async () => {
      const box = root.querySelector("#p34-suggest");
      const q = (state.q || "").trim();
      if (!box || q.length < 2 || !db()) { if (box) box.innerHTML = ""; return; }
      try {
        const rows = await rpc("tuvio_expand_subject_search", { p_query: q });
        if (!root.isConnected) return;
        box.innerHTML = (rows || []).slice(0, 8).map((r) =>
          `<button type="button" class="chip" data-p34-suggest="subject"
            data-value="${esc(r.name)}">${esc(r.name)} <small>(${esc(r.matched)})</small></button>`)
          .join(" ");
      } catch { box.innerHTML = ""; }
    }, 250);
  }
  /* Rewrite every rendered legacy #/ link to its clean route, and
     drop the old phase8 duplicate smart-search note on search pages. */
  function rewriteHashLinks(root) {
    (root || document).querySelectorAll?.('a[href^="#/"]').forEach((a) => {
      a.setAttribute("href", cleanHashPath(a.getAttribute("href")));
    });
    if (document.querySelector("#p34-search"))
      document.querySelector("#p8-find-link")?.remove();
  }
  function scrubPageCopy() {
    const main = document.querySelector("#main");
    if (!main) return;
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const fixed = scrubCopy(node.nodeValue);
      if (fixed !== node.nodeValue) node.nodeValue = fixed;
    });
    if (!main.querySelector("#p34-teacher-tiers")
        && !main.querySelector("#p26-teacher-tiers")) {
      const host = main.querySelector("#fn-main") || main;
      host.insertAdjacentHTML("beforeend", tierPanelHtml());
    }
  }

  if (typeof document !== "undefined" && typeof window !== "undefined") {
    installUrlGuard();
    const origAfter = window.TuvioFunctional?.afterRender;
    if (window.TuvioFunctional && origAfter
        && !window.TuvioFunctional.__p34Wrapped) {
      window.TuvioFunctional.__p34Wrapped = true;
      window.TuvioFunctional.afterRender = async (page) => {
        const restore = SEARCH_PAGES[page] ? guardPaintTdz(document) : () => {};
        try { await origAfter(page); }
        catch { /* old chain failure must not block the unified UI */ }
        finally { restore(); }
        if (SEARCH_PAGES[page]) {
          try { await mountSearch(page); } catch { /* error shown in results */ }
        } else if (COPY_PAGES.includes(page)) {
          try { scrubPageCopy(); } catch { /* copy scrub is best-effort */ }
        }
        rewriteHashLinks(document);
      };
    }
    let hashTimer = null;
    new MutationObserver(() => {
      clearTimeout(hashTimer);
      hashTimer = setTimeout(() => rewriteHashLinks(document), 120);
    }).observe(document.body, { childList: true, subtree: true });
    rewriteHashLinks(document);
    /* First render happened before this file loaded (functional.js
       renders immediately): re-render owned pages so the broken /
       duplicate / contradictory state is replaced at once. */
    const startPage = typeof route === "function" ? route().page : "";
    if ((SEARCH_PAGES[startPage] || COPY_PAGES.includes(startPage))
        && typeof render === "function") render(false);
  }

  const api = { DEFAULTS, SORTS, sanitizeSort, queryToState, stateToQuery,
    buildFilters, hasFilters, crossLink, cleanHashPath, HASH_ALIASES,
    TIER_BENEFITS, tierPanelHtml, COPY_FIXES, scrubCopy, filtersHtml,
    cardHtml, resultsHtml, paginationHtml, suggestionsHtml, activeChips,
    guardPaintTdz, routes: ["tutors", "find"],
    rpcs: ["tuvio_search_tutors_v3", "tuvio_expand_subject_search"] };
  if (typeof window !== "undefined") window.LerestaPhase34A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
