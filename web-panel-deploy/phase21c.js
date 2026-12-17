"use strict";
/* Phase 21C (2026-12-17): discovery polish (migration 0075).
   - Tutor profile: weekly availability converted to the VISITOR's
     IANA timezone by tuvio_tutor_availability_public (DST-correct,
     anchored to the current week; upcoming exceptions shown), a
     sticky Contact / Book CTA bar with plain cost disclosure
     (payments OFF: no money taken, no free-trial promise), and an
     intro <video> ONLY when a real playable URL is obtained
     (https path, or a signed URL from the private
     tuvio-intro-videos bucket; anonymous visitors get no element
     rather than a broken player).
   - Jobs directory: age-band + entity-type (individual / academy /
     company) filter controls backed server-side by
     tuvio_public_jobs_v2, synced to ?age=&entity= in the URL.
   - Tutors page: FULL filter state synced to the URL (subjects,
     level, languages, countries, budget, currency, availability,
     checks) so a filtered view can be shared/refreshed; loading a
     full-state URL restores every filter.
   Leresta independent marketplace; HAMNA separate/unlinked.
   Payments/home-tuition/verification-fee OFF; noindex unchanged.
   Parent adds the script tag after phase20c.js. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => (typeof window !== "undefined"
    ? window.TuvioAPI?.browserClient?.() : null);
  const unwrap = (res) => {
    if (res?.error) {
      const e = new Error(res.error.message || "Request failed");
      e.code = res.error.code; throw e;
    }
    return res?.data;
  };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));

  const AGE_BANDS = [
    ["under_6", "Under 6", "6 سال سے کم"],
    ["6_10", "Ages 6–10", "عمر 6–10"],
    ["11_14", "Ages 11–14", "عمر 11–14"],
    ["15_17", "Ages 15–17", "عمر 15–17"],
    ["18_plus", "Adult (18+)", "بالغ (18+)"],
    ["not_specified", "Age not specified", "عمر درج نہیں"]];
  const ENTITY_TYPES = [
    ["individual", "Individual learner", "انفرادی طالب علم"],
    ["academy", "Academy / school", "اکیڈمی / اسکول"],
    ["company", "Company", "کمپنی"]];
  const ageLabel = (v) => {
    const row = AGE_BANDS.find((a) => a[0] === v);
    return row ? tt(row[1], row[2]) : tt("Age not specified", "عمر درج نہیں");
  };
  const entityLabel = (v) => {
    const row = ENTITY_TYPES.find((a) => a[0] === v);
    return row ? tt(row[1], row[2]) : tt("Individual learner", "انفرادی طالب علم");
  };
  const DAYS = () => [tt("Sunday", "اتوار"), tt("Monday", "پیر"),
    tt("Tuesday", "منگل"), tt("Wednesday", "بدھ"), tt("Thursday", "جمعرات"),
    tt("Friday", "جمعہ"), tt("Saturday", "ہفتہ")];

  /* ---- pure: visitor-timezone availability ---- */
  function availabilityHtml(data) {
    if (!data || data.ok !== true)
      return `<p class="fn-meta">${tt("Availability is not published for this profile.",
        "اس پروفائل کی دستیابی شائع نہیں ہے۔")}</p>`;
    const days = DAYS();
    const head = `<h4>${tt("Weekly availability in your time zone", "آپ کے ٹائم زون میں ہفتہ وار دستیابی")}</h4>
      <p class="fn-meta">${tt("Shown in", "دکھایا گیا ہے")} <b dir="ltr">${esc(data.visitor_timezone)}</b>
      ${data.tutor_timezone ? ` · ${tt("tutor is in", "استاد کا ٹائم زون")} <span dir="ltr">${esc(data.tutor_timezone)}</span>` : ""}
      · ${tt("week of", "ہفتہ از")} ${esc(data.reference_date || "")}</p>`;
    if (!Array.isArray(data.windows) || !data.windows.length)
      return head + `<p>${tt("This tutor has not listed weekly availability yet. Message them to agree a time.",
        "اس استاد نے ابھی ہفتہ وار دستیابی درج نہیں کی۔ وقت طے کرنے کے لیے پیغام بھیجیں۔")}</p>`;
    const byDay = new Map();
    for (const w of data.windows) {
      const d = Number(w.visitor_weekday);
      if (!byDay.has(d)) byDay.set(d, []);
      byDay.get(d).push(w);
    }
    const rows = [...byDay.keys()].sort((a, b) => a - b).map((d) =>
      `<div><dt>${esc(days[d] || d)}</dt><dd dir="ltr">${byDay.get(d).map((w) =>
        `${esc(w.visitor_start)}–${esc(w.visitor_end)}${w.crosses_midnight_visitor
          ? ` <span class="fn-meta">(${tt("ends next day", "اگلے دن ختم")})</span>` : ""}`)
        .join("<br>")}</dd></div>`).join("");
    const ex = Array.isArray(data.exceptions) && data.exceptions.length
      ? `<p class="fn-meta"><b>${tt("Coming exceptions (your time):", "آنے والی تبدیلیاں (آپ کا وقت):")}</b><br>${
          data.exceptions.map((e) => `${esc(e.kind)} · ${esc(e.visitor_start || e.exception_date)}${
            e.visitor_end ? "–" + esc(e.visitor_end) : ""}`).join("<br>")}</p>` : "";
    return head + `<dl class="kv">${rows}</dl>` + ex
      + `<p class="fn-meta">${tt("Times can shift by an hour when either time zone enters or leaves daylight saving time. The booking request always confirms the exact time before the lesson.",
          "جب کسی ٹائم زون میں daylight saving شروع یا ختم ہو تو وقت ایک گھنٹہ بدل سکتا ہے۔ بکنگ درخواست میں سبق سے پہلے درست وقت ہمیشہ تصدیق ہوتا ہے۔")}</p>`;
  }

  /* ---- pure: sticky CTA + cost disclosure ---- */
  function costDisclosure(tu) {
    const rate = tu && tu.hourlyRate != null
      ? `${tu.currency || "USD"} ${tu.hourlyRate} / ${tu.feePeriod || "hour"}`
        + (tu.lessonMinutes ? ` · ${tu.lessonMinutes} ${tt("minutes", "منٹ")}` : "")
      : tt("Rate on profile", "فیس پروفائل پر ہے");
    const trial = tu?.trialOffered
      ? tt("Trial lesson offered by this tutor — terms are agreed with the tutor; Leresta does not promise a free trial.",
          "یہ استاد آزمائشی سبق دیتا ہے — شرائط استاد سے طے ہوں گی؛ Leresta مفت آزمائش کا وعدہ نہیں کرتا۔")
      : tt("No trial lesson is listed on this profile.",
          "اس پروفائل پر آزمائشی سبق درج نہیں ہے۔");
    return { rate, trial,
      payments: tt("No money is taken now: payments are not open yet. Sending a request costs nothing; the tutor accepts or declines.",
        "ابھی کوئی رقم نہیں لی جاتی: ادائیگیاں ابھی کھلی نہیں ہیں۔ درخواست بھیجنا مفت ہے؛ استاد قبول یا انکار کرے گا۔") };
  }
  function stickyCtaHtml(tu, opts) {
    const c = costDisclosure(tu || {});
    const canBook = Boolean(opts?.canBook);
    const bookLabel = tu?.trialOffered
      ? tt("Book trial lesson", "آزمائشی سبق بک کریں")
      : tt("Book a lesson", "سبق بک کریں");
    return `<div data-p21c-cta role="region" aria-label="${esc(tt("Contact this tutor", "اس استاد سے رابطہ"))}"
      style="position:fixed;left:0;right:0;bottom:0;z-index:60;background:var(--card,#fff);
      border-top:1px solid var(--border,#ddd);padding:10px 14px calc(10px + env(safe-area-inset-bottom));
      display:flex;gap:10px;align-items:center;flex-wrap:wrap;box-shadow:0 -4px 18px rgba(0,0,0,.08)">
      <div style="flex:1 1 220px;min-width:200px">
        <b dir="ltr">${esc(c.rate)}</b>
        <div class="fn-meta">${esc(c.trial)} ${esc(c.payments)}</div>
      </div>
      ${canBook
        ? `<button class="btn btn-outline" type="button" data-p21c-contact>${tt("Contact", "رابطہ کریں")}</button>
           <button class="btn btn-primary" type="button" data-p21c-book>${esc(bookLabel)}</button>`
        : `<a class="btn btn-outline" href="/login">${tt("Log in to contact", "رابطے کے لیے لاگ اِن کریں")}</a>
           <a class="btn btn-primary" href="/login">${esc(bookLabel)}</a>`}
    </div>`;
  }

  /* ---- pure: intro video (only a real URL renders a player) ---- */
  function introVideoHtml(url, name) {
    if (!/^https:\/\//.test(String(url || ""))) return "";
    return `<div class="list-card" data-p21c-video>
      <h4>${tt("Intro video", "تعارفی ویڈیو")}</h4>
      <video controls preload="metadata" playsinline
        style="width:100%;max-height:420px;border-radius:12px;background:#000"
        src="${esc(url)}" aria-label="${esc(tt("Intro video", "تعارفی ویڈیو"))} ${esc(name || "")}"></video>
      <p class="fn-meta">${tt("If the video does not play, message the tutor inside Leresta instead. Never pay outside Leresta.",
        "اگر ویڈیو نہ چلے تو Leresta کے اندر استاد کو پیغام بھیجیں۔ Leresta سے باہر کبھی ادائیگی نہ کریں۔")}</p></div>`;
  }

  /* ---- pure: jobs filters + cards ---- */
  function jobsFilterControlsHtml(sel) {
    const s = sel || {};
    const opts = (rows, cur, allEn, allUr) =>
      `<option value="">${esc(tt(allEn, allUr))}</option>` + rows.map((r) =>
        `<option value="${esc(r[0])}"${cur === r[0] ? " selected" : ""}>${esc(tt(r[1], r[2]))}</option>`).join("");
    return `<div class="list-card" data-p21c-jobs-filters><div class="form-grid">
      <label>${tt("Learner age", "طالب علم کی عمر")}
        <select id="p21c-job-age">${opts(AGE_BANDS, s.age || "", "All ages", "تمام عمریں")}</select></label>
      <label>${tt("Posted by", "شائع کرنے والا")}
        <select id="p21c-job-entity">${opts(ENTITY_TYPES, s.entity || "", "Everyone", "سب")}</select></label>
      </div><p class="fn-meta">${tt("Filters run on the server. Contact details are never shown; tutors respond with offers inside Leresta.",
        "فلٹر سرور پر چلتے ہیں۔ رابطہ تفصیلات کبھی نہیں دکھائی جاتیں؛ اساتذہ Leresta کے اندر پیشکش بھیجتے ہیں۔")}</p>
      <div id="p21c-job-results"></div></div>`;
  }
  function jobCardHtml(r) {
    const budget = r.budget_min == null && r.budget_max == null ? "—"
      : `${esc(r.currency || "")} ${esc(r.budget_min ?? "")}–${esc(r.budget_max ?? "")} / ${esc(r.budget_period || "hour")}`;
    return `<div class="list-card" data-p21c-job="${esc(r.id)}">
      <h3>${esc(r.subject_text || tt("Requirement", "ضرورت"))}</h3>
      <dl class="kv">
        <div><dt>${tt("Learner age", "طالب علم کی عمر")}</dt><dd>${esc(ageLabel(r.age_band))}</dd></div>
        <div><dt>${tt("Posted by", "شائع کرنے والا")}</dt><dd>${esc(entityLabel(r.entity_type))}${
          r.entity_name ? " · " + esc(r.entity_name) : ""}</dd></div>
        <div><dt>${tt("Level / language", "درجہ / زبان")}</dt><dd>${esc([r.level, r.language_code].filter(Boolean).join(" · ") || "—")}</dd></div>
        <div><dt>${tt("Mode / place", "طریقہ / جگہ")}</dt><dd>${esc([r.mode || "online", [r.city, r.country_code].filter(Boolean).join(", ")].filter(Boolean).join(" · "))}</dd></div>
        <div><dt>${tt("Budget", "بجٹ")}</dt><dd>${budget}</dd></div>
      </dl>
      <p class="fn-meta">${tt("Offer cost for tutors:", "اساتذہ کے لیے پیشکش کی قیمت:")}
        ${esc(r.lead_credits ?? 10)} ${tt("credits", "کریڈٹ")}
        (${esc(r.free_leads ?? 3)} ${tt("free leads for new approved tutors", "نئے منظور شدہ اساتذہ کے لیے مفت")}).</p>
      <div class="fn-actions"><a class="btn btn-outline btn-sm" href="/jobs/${encodeURIComponent(r.id)}">${tt("View job details", "کام کی تفصیل دیکھیں")}</a></div>
    </div>`;
  }
  function jobsFiltersToQuery(sel) {
    const p = new URLSearchParams();
    if (sel?.age) p.set("age", sel.age);
    if (sel?.entity) p.set("entity", sel.entity);
    return p.toString();
  }
  function queryToJobsFilters(qs) {
    const q = new URLSearchParams(String(qs || "").replace(/^\?/, ""));
    const age = q.get("age") || "", entity = q.get("entity") || "";
    return { age: AGE_BANDS.some((a) => a[0] === age) ? age : "",
             entity: ENTITY_TYPES.some((a) => a[0] === entity) ? entity : "" };
  }

  /* ---- pure: full tutors filter URL state ---- */
  const TF_DEFAULTS = { subject: "", subjects: [], level: "", language: "",
    languages: [], countries: [], budget: "", currency: "USD",
    availability: "", checks: [] };
  function tutorFiltersToQuery(tf) {
    const f = { ...TF_DEFAULTS, ...(tf || {}) };
    const p = new URLSearchParams();
    const multi = (key, vals) => [...new Set((vals || []).filter(Boolean))]
      .forEach((v) => p.append(key, v));
    multi("subject", f.subjects?.length ? f.subjects : (f.subject ? [f.subject] : []));
    if (f.level) p.set("level", f.level);
    multi("language", f.languages?.length ? f.languages : (f.language ? [f.language] : []));
    multi("country", f.countries);
    if (f.budget !== "" && f.budget != null) p.set("budget", String(f.budget));
    if (f.currency && f.currency !== "USD") p.set("currency", f.currency);
    if (f.availability) p.set("availability", f.availability);
    multi("check", f.checks);
    return p.toString();
  }
  function queryToTutorFilters(qs) {
    const q = new URLSearchParams(String(qs || "").replace(/^\?/, ""));
    const all = (k) => [...new Set(q.getAll(k).flatMap((v) => v.split(","))
      .map((v) => v.trim()).filter(Boolean))];
    return { subject: "", subjects: all("subject"),
      level: q.get("level") || "", language: "", languages: all("language"),
      countries: all("country"), budget: q.get("budget") || "",
      currency: q.get("currency") || "USD",
      availability: q.get("availability") || "", checks: all("check") };
  }
  const hasFullTutorState = (qs) => {
    const q = new URLSearchParams(String(qs || "").replace(/^\?/, ""));
    return ["country", "budget", "currency", "availability", "check"]
      .some((k) => q.has(k)) || q.getAll("subject").length > 1
      || q.getAll("language").length > 1;
  };

  /* ---- DOM wiring ---- */
  const visitorTz = () => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; }
    catch { return "UTC"; }
  };
  const routePath = () => location.pathname.replace(/\/+$/, "") || "/";
  let mountedTutorKey = "", mountedJobsKey = "", tutorsUrlApplied = "";

  async function mountTutorDetail(key) {
    const main = document.getElementById("main");
    if (!main || !db()) return;
    const isUuid = /^[0-9a-f-]{36}$/i.test(key);
    const q = db().from("tuvio_public_tutors")
      .select("id,public_id,display_name,hourly_rate,currency,fee_period,lesson_minutes,trial_offered,intro_video_path");
    const { data: rows, error } = await (isUuid
      ? q.eq("id", key) : q.eq("public_id", key)).limit(1);
    if (error || !rows?.length) return; /* unapproved/unknown: page says so */
    const r = rows[0];
    const tu = { id: r.id, name: r.display_name, hourlyRate: r.hourly_rate,
      currency: r.currency, feePeriod: r.fee_period,
      lessonMinutes: r.lesson_minutes, trialOffered: r.trial_offered === true };
    const host = main.querySelector(".split > div") || main;
    if (!host.querySelector("[data-p21c-availability]")) {
      const box = document.createElement("div");
      box.className = "list-card"; box.dataset.p21cAvailability = "1";
      box.innerHTML = `<p class="fn-meta">${tt("Loading availability in your time zone…",
        "آپ کے ٹائم زون میں دستیابی لوڈ ہو رہی ہے…")}</p>`;
      host.appendChild(box);
      try {
        const data = await rpc("tuvio_tutor_availability_public",
          { p_tutor_id: r.id, p_visitor_tz: visitorTz() });
        box.innerHTML = availabilityHtml(data);
      } catch {
        box.innerHTML = `<p class="fn-meta">${tt("Availability could not be loaded. Message the tutor to agree a time.",
          "دستیابی لوڈ نہیں ہو سکی۔ وقت طے کرنے کے لیے استاد کو پیغام بھیجیں۔")}</p>`;
      }
    }
    /* Intro video: real URL only. Bucket is private, so a signed URL
       is attempted; anonymous/blocked visitors simply get no player. */
    if (r.intro_video_path && !host.querySelector("[data-p21c-video]")) {
      let url = /^https:\/\//.test(r.intro_video_path) ? r.intro_video_path : "";
      if (!url) {
        try {
          const d = unwrap(await db().storage.from("tuvio-intro-videos")
            .createSignedUrl(r.intro_video_path, 3600));
          url = d?.signedUrl || "";
        } catch { url = ""; }
      }
      const html = introVideoHtml(url, r.display_name);
      if (html) host.insertAdjacentHTML("beforeend", html);
    }
    if (!document.querySelector("[data-p21c-cta]")) {
      const canBook = Boolean(main.querySelector("[data-contact], #fn-book-box"));
      document.body.insertAdjacentHTML("beforeend", stickyCtaHtml(tu, { canBook }));
      const bar = document.querySelector("[data-p21c-cta]");
      bar.querySelector("[data-p21c-contact]")?.addEventListener("click", () =>
        main.querySelector("[data-contact]")?.click());
      bar.querySelector("[data-p21c-book]")?.addEventListener("click", () =>
        (main.querySelector("#fn-book-box") || main)
          .scrollIntoView({ behavior: "smooth", block: "start" }));
    }
  }

  async function runJobsFilter(sel) {
    const out = document.getElementById("p21c-job-results");
    if (!out) return;
    if (!sel.age && !sel.entity) { out.innerHTML = ""; return; }
    out.innerHTML = `<p class="fn-meta">${tt("Loading…", "لوڈ ہو رہا ہے…")}</p>`;
    try {
      const rows = await rpc("tuvio_public_jobs_v2",
        { p_age_band: sel.age || null, p_entity_type: sel.entity || null,
          p_limit: 50, p_offset: 0 }) || [];
      out.innerHTML = rows.length ? rows.map(jobCardHtml).join("")
        : `<p>${tt("No open requirements match these filters. Nothing is invented to fill this list.",
            "ان فلٹرز سے کوئی کھلی ضرورت میل نہیں کھاتی۔ فہرست بھرنے کے لیے کچھ فرض نہیں کیا جاتا۔")}</p>`;
    } catch {
      out.innerHTML = `<p class="fn-meta">${tt("Jobs could not be loaded. Please try again.",
        "کام لوڈ نہیں ہو سکے۔ دوبارہ کوشش کریں۔")}</p>`;
    }
  }
  function mountJobs() {
    const main = document.getElementById("main");
    if (!main || main.querySelector("[data-p21c-jobs-filters]")) return;
    const sel = queryToJobsFilters(location.search);
    main.insertAdjacentHTML("afterbegin", jobsFilterControlsHtml(sel));
    const onChange = () => {
      const next = { age: document.getElementById("p21c-job-age")?.value || "",
                     entity: document.getElementById("p21c-job-entity")?.value || "" };
      const qs = jobsFiltersToQuery(next);
      history.replaceState(null, "", "/jobs" + (qs ? "?" + qs : ""));
      runJobsFilter(next);
    };
    document.getElementById("p21c-job-age")?.addEventListener("change", onChange);
    document.getElementById("p21c-job-entity")?.addEventListener("change", onChange);
    if (sel.age || sel.entity) runJobsFilter(sel);
  }

  function syncTutorsUrl() {
    /* TF is app.js's top-level filter state (shared script scope). */
    let tf;
    try { tf = TF; } catch { return; }
    if (!tf) return;
    const qs = tutorFiltersToQuery(tf);
    const url = "/tutors" + (qs ? "?" + qs : "");
    if (location.pathname + location.search !== url)
      history.replaceState(null, "", url);
    tutorsUrlApplied = location.search;
  }
  function applyTutorsUrl() {
    if (!hasFullTutorState(location.search)) return;
    if (tutorsUrlApplied === location.search) return;
    tutorsUrlApplied = location.search;
    try {
      TF = { ...TF_DEFAULTS, ...queryToTutorFilters(location.search) };
      if (typeof render === "function") render(false);
    } catch { /* app.js state unavailable: partial state still applies */ }
  }

  function tick() {
    if (typeof document === "undefined") return;
    const path = routePath();
    const tutorMatch = path.match(/^\/tutor\/([^/]+)$/);
    if (tutorMatch) {
      const key = decodeURIComponent(tutorMatch[1]);
      if (mountedTutorKey !== key) {
        mountedTutorKey = key;
        mountTutorDetail(key).catch(() => { mountedTutorKey = ""; });
      }
    } else {
      mountedTutorKey = "";
      document.querySelector("[data-p21c-cta]")?.remove();
    }
    if (path === "/jobs") {
      if (mountedJobsKey !== location.search + "|mounted") {
        mountedJobsKey = location.search + "|mounted";
        mountJobs();
      }
    } else mountedJobsKey = "";
    if (path === "/tutors") applyTutorsUrl();
  }

  if (typeof document !== "undefined") {
    document.addEventListener("change", (e) => {
      if (routePath() === "/tutors"
          && e.target.closest?.("#main")) setTimeout(syncTutorsUrl, 50);
    }, true);
    document.addEventListener("input", (e) => {
      if (routePath() === "/tutors" && e.target.id === "f-budget")
        setTimeout(syncTutorsUrl, 300);
    }, true);
    document.addEventListener("click", (e) => {
      if (routePath() === "/tutors"
          && e.target.closest?.("[data-clear],[data-reset-tutors]"))
        setTimeout(syncTutorsUrl, 80);
    }, true);
    if (typeof MutationObserver !== "undefined" && document.body) {
      new MutationObserver(() => {
        clearTimeout(window.__p21cT);
        window.__p21cT = setTimeout(tick, 200);
      }).observe(document.body, { childList: true, subtree: false });
    }
    setTimeout(tick, 500); setTimeout(tick, 1600);
  }

  const api = { AGE_BANDS, ENTITY_TYPES, ageLabel, entityLabel,
    availabilityHtml, costDisclosure, stickyCtaHtml, introVideoHtml,
    jobsFilterControlsHtml, jobCardHtml, jobsFiltersToQuery,
    queryToJobsFilters, tutorFiltersToQuery, queryToTutorFilters,
    hasFullTutorState, visitorTz,
    rpcs: ["tuvio_tutor_availability_public", "tuvio_public_jobs_v2"] };
  if (typeof window !== "undefined") window.LerestaPhase21C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
