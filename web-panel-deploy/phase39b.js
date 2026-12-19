"use strict";
/* Phase 39B (2026-12-18): OOP domain wiring, tutor-card surface.
   Architecture slice 38B (oop-dsa-architecture-2026-12-18.md §6):
   tutor card / search results render via LerestaDomain.Tutor + Money +
   Rating + VerificationPolicy + RankingPolicy, replacing the duplicated
   procedural money/badge copies. ZERO visual change: both card templates
   below are byte-identical to the live renderers they replace
     - searchCard(r)     == phase34a.js cardHtml(r)        (bundle-sync34,
                            /find + /tutors, raw tuvio_search_tutors_v3 row)
     - directoryCard(tu) == functional.js tutorCard(tu)    (bundle-core,
                            home strip / similar / favourites, api.js
                            normalizeTutor() object)
   proven by snapshot tests in test-phase39b.js against verbatim-extracted
   legacy logic. Coordinator integrates (see INTEGRATION.md); this file is
   NOT in the deploy copy and nothing here deploys itself.

   Rules honoured:
   - Server wins. Badge: shown only when the server flag verified_badge is
     true AND, where identity/qualification check values are present on the
     row, VerificationPolicy confirms BOTH are checked. (The search RPC row
     as consumed by phase34a carries no check fields; there the server flag
     — itself derived in the DB from both checks — is the authority. Where
     checks ARE present, a flag that disagrees with them is suppressed:
     identity-only or qualification-only never shows the blue badge.)
   - Money: amount+currency are validated through the Money value object
     (integer minor units, explicit ISO currency, never converted), but the
     DISPLAY string stays the legacy one ("USD 15.50" on search cards,
     LerestaLocale.formatCurrency on directory cards). Switching display to
     Money.format() Intl output ("$15.50") is a visible change and belongs
     to a separate owner-approved slice, not this zero-change wiring.
   - Ranking: search order is the server RPC's relevance order and is never
     re-sorted client-side. RankingPolicy is wired as the guard: paidWeight
     is 0, any row claiming ranking_weight != 0 fails assertSearchOrder(),
     and Premium/Featured render as labels only.
   - Never break a card: entity construction is guarded. A row the domain
     invariants reject (missing id, non-ISO currency, rating outside 1..5)
     falls back to the exact legacy decisions, so output stays identical.
   - Payments/home-tuition/verification-fee untouched (OFF). HAMNA not
     referenced; Quran is only a subject string. Noindex unchanged.

   Loads after phase38a.js (defer) when integrated. Exposes
   window.LerestaTutorCard. Also loadable in Node (module.exports). */
(function (root) {
  const escDefault = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const trimLower = (v) => typeof v === "string" ? v.trim() : v;

  /* View model: composes the Tutor entity (domain decisions) with the raw
     row (legacy display strings). Composition, not inheritance — a card is
     a presentation of a tutor, not a kind of tutor. */
  class TutorCardView {
    #domain; #entity; #serverBadge; #checksPresent; #rawRate; #rawCurrency;
    constructor(domain, fields) {
      this.#domain = domain || null;
      this.#serverBadge = fields.serverBadge === true;
      this.#checksPresent = fields.identityCheck != null
        || fields.qualificationCheck != null;
      this.#rawRate = fields.hourlyRate;
      this.#rawCurrency = fields.currency;
      this.#entity = null;
      if (this.#domain) {
        try {
          this.#entity = new this.#domain.Tutor({
            id: fields.id == null ? "" : String(fields.id),
            displayName: fields.displayName || "",
            subjects: fields.subjectNames || [],
            hourlyRate: fields.hourlyRate == null || fields.hourlyRate === ""
              ? null : Number(fields.hourlyRate),
            currency: fields.currency || "USD",
            averageRating: fields.averageRating == null
              ? null : Number(fields.averageRating),
            reviewCount: fields.reviewCount == null
              ? 0 : Number(fields.reviewCount),
            /* Trim before the policy sees them: api.js checkDone() trims,
               VerificationPolicy.isChecked() (phase38a) does not yet.
               Trimming here preserves legacy semantics exactly.
               Coordinator: add .trim() in phase38a isChecked and this
               normalisation becomes a no-op. */
            identityCheck: trimLower(fields.identityCheck),
            qualificationCheck: trimLower(fields.qualificationCheck),
            isPremium: fields.isPremium === true,
          });
        } catch { this.#entity = null; /* legacy fallback, identical HTML */ }
      }
      Object.freeze(this);
    }
    get entity() { return this.#entity; }
    get domainActive() { return this.#entity !== null; }
    get money() { return this.#entity ? this.#entity.hourlyRate : null; }
    get rating() { return this.#entity ? this.#entity.rating : null; }
    /* Blue Verified only identity AND qualification (policy), and only
       when the server also says so. No checks on the row -> server flag
       is the authority (it is DB-derived from both checks). */
    get verifiedBadge() {
      if (!this.#serverBadge) return false;
      if (!this.#checksPresent || !this.#entity) return true;
      return this.#entity.isVerified(
        this.#domain.policies.verification);
    }
    isCheckDone(which) {
      if (this.#entity) {
        return this.#domain.policies.verification.isChecked(
          which === "identity" ? this.#entity.identityCheck
                               : this.#entity.qualificationCheck);
      }
      return false;
    }
    get rawRate() { return this.#rawRate; }
    get rawCurrency() { return this.#rawCurrency; }
  }

  function createRenderer(deps) {
    const d = deps || {};
    const domain = d.domain
      || (typeof root !== "undefined" ? root.LerestaDomain : null) || null;
    const esc = d.esc || escDefault;
    const tt = d.t || ((en) => en);
    const icon = d.icon || (() => "");
    const labelOf = d.labelOf || ((rows, v) => v);
    const LEVELS = d.LEVELS || [];
    const photoUrl = d.photoUrl || ((path) => {
      try {
        const c = root.TuvioAPI?.browserClient?.();
        return c?.storage.from("tuvio-tutor-photos")
          .getPublicUrl(path).data?.publicUrl || "";
      } catch { return ""; }
    });
    /* Legacy functional.js money(), replicated exactly (display only;
       the Money value object above validates amount+currency). */
    const money = d.money || ((rate, currency) =>
      rate == null || rate === "" ? tt("Rate not set", "فیس مقرر نہیں")
        : esc(root.LerestaLocale
            ? root.LerestaLocale.formatCurrency(rate, currency)
            : `${currency || ""} ${rate}`.trim()));
    const modeLabel = (m) => ({ online: tt("Online", "آن لائن"),
      home: tt("Home / in person", "گھر / بالمشافہ"),
      assignment: tt("Assignment help", "اسائنمنٹ مدد"),
      both: tt("Online + home", "آن لائن + گھر") }[m] || m);
    const initials = (name) => String(name || "T").trim().split(/\s+/).slice(0, 2)
      .map((x) => x[0] || "").join("").toUpperCase() || "T";
    const avatarHtml = (name, photoPath, size = 72) => photoPath
      ? `<img src="${esc(photoUrl(photoPath))}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover">`
      : `<span class="avatar-initials" style="width:${size}px;height:${size}px" aria-hidden="true">${esc(initials(name))}</span>`;
    const publicIdPill = (id) => id
      ? `<span class="public-id" dir="ltr" title="${tt("ChooseMyTutor ID number — search by this number", "ChooseMyTutor ID نمبر — اس نمبر سے تلاش کریں")}">${icon("card", 15)} ${esc(id)}</span>` : "";

    /* ---- search card: phase34a cardHtml(r), template byte-identical ---- */
    function searchCard(r) {
      const view = new TutorCardView(domain, {
        id: r.user_id || r.tutor_id || r.id || r.public_id || r.slug,
        displayName: r.display_name,
        subjectNames: (r.subjects_detail?.length ? r.subjects_detail
          : (r.subjects || []).map((name) => ({ name }))).map((x) => x.name),
        hourlyRate: r.hourly_rate, currency: r.currency,
        averageRating: r.avg_rating, reviewCount: r.review_count,
        identityCheck: r.identity_check,
        qualificationCheck: r.qualification_check,
        serverBadge: r.verified_badge, isPremium: r.is_premium,
      });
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
        || tt("Tutor profile", "استاد پروفائل"))}</a>${view.verifiedBadge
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

    /* ---- directory card: functional.js tutorCard(tu), byte-identical ---- */
    function directoryCard(tu) {
      const view = new TutorCardView(domain, {
        id: tu.id, displayName: tu.displayName,
        subjectNames: (tu.subjects || []).map((x) => x.name),
        hourlyRate: tu.hourlyRate, currency: tu.currency,
        averageRating: tu.averageRating, reviewCount: tu.reviewCount,
        identityCheck: tu.identityCheck,
        qualificationCheck: tu.qualificationCheck,
        serverBadge: tu.verifiedBadge, isPremium: tu.isPremium,
      });
      const checkLabels = [
        view.isCheckDone("identity")
          ? tt("Identity check completed", "شناخت کی جانچ مکمل") : "",
        view.isCheckDone("qualification")
          ? tt("Qualification check completed", "قابلیت کی جانچ مکمل") : ""
      ].filter(Boolean);
      /* Domain inactive / entity rejected: legacy checkDone semantics via
         the same done-set the policy mirrors (api.js CHECK_DONE). */
      const labels = view.domainActive ? checkLabels : [
        legacyCheckDone(tu.identityCheck)
          ? tt("Identity check completed", "شناخت کی جانچ مکمل") : "",
        legacyCheckDone(tu.qualificationCheck)
          ? tt("Qualification check completed", "قابلیت کی جانچ مکمل") : ""
      ].filter(Boolean);
      return `<div class="card fn-tutor">
    <div class="fn-card-top">${avatarHtml(tu.displayName, tu.photoPath)}
      <div>${publicIdPill(tu.publicId)}
      <h3><a href="/tutor/${encodeURIComponent(tu.publicId || tu.id)}">${esc(tu.displayName || tt("Tutor profile", "استاد پروفائل"))}</a>${view.verifiedBadge ? ` <span class="status-pill verified-pill" title="${tt("Identity and qualification both checked", "شناخت اور قابلیت دونوں جانچی گئیں")}">✓ ${tt("Verified", "تصدیق شدہ")}</span>` : ""}${tu.isPromoted ? ` <span class="status-pill featured-pill">★ ${tt("Featured — sponsored", "Featured — اشتہاری")}</span>` : ""}${tu.isPremium ? ` <span class="status-pill" title="Paid plan — does not change search order">Premium (paid plan)</span>` : ""}</h3>
      <p class="fn-meta">${esc([tu.city, tu.country].filter(Boolean).join(", "))}</p></div></div>
    <p>${esc(tu.headline || "")}</p>
    <div class="chips">${tu.subjects.map((x) => `<span class="chip">${esc(x.name)}${x.level ? " · " + esc(labelOf(LEVELS, x.level)) : ""}</span>`).join("")}</div>
    <p class="fn-meta">${[tu.languages.map((l) => l.name).filter(Boolean).join(", "),
      tu.timezone,
      (tu.teachingModes || []).map(modeLabel).join(", "),
      tu.experienceYears != null ? tu.experienceYears + " " + tt("years experience", "سال تجربہ") : "",
      tu.trialOffered ? tt("Trial lesson offered (tutor decides terms)", "آزمائشی سبق دستیاب (شرائط استاد طے کرے گا)") : "",
      tu.completedLessons ? tu.completedLessons + " " + tt("completed lessons", "مکمل اسباق") : "0 " + tt("completed lessons", "مکمل اسباق")].filter(Boolean).map(esc).join(" · ")}</p>
    ${labels.map((c) => `<p class="fn-check">${icon("check", 15)} ${esc(c)}</p>`).join("")}
    <p class="fn-meta">${tu.reviewCount > 0 && tu.averageRating != null
      ? `${tt("Rating", "ریٹنگ")} ${esc(Number(tu.averageRating).toFixed(1))} · ${esc(tu.reviewCount)} ${tt("reviews from completed lessons", "مکمل اسباق سے رائے")}`
      : tt("No reviews yet", "ابھی کوئی رائے نہیں")}</p>
    <p class="fn-price"><b>${money(tu.hourlyRate, tu.currency)}</b> <small>/ ${esc(tu.feePeriod || "hour")}${tu.feePeriod === "hour" || !tu.feePeriod ? " · " + esc(tu.lessonMinutes) + " " + tt("minutes", "منٹ") : ""}</small></p>
    <a class="btn btn-primary btn-sm" href="/tutor/${encodeURIComponent(tu.publicId || tu.id)}">${tt("Open teacher ID / profile", "استاد ID / پروفائل کھولیں")}</a></div>`;
    }

    const legacyCheckDone = (v) => v === true
      || ["checked", "completed", "complete", "approved", "passed",
          "pass", "verified"].includes(String(v ?? "").trim().toLowerCase());

    /* Search results: server order preserved exactly; RankingPolicy guard
       asserts no paid weight snuck into any row. Returns rows unchanged. */
    function assertSearchOrder(rows) {
      if (domain) {
        const ranking = domain.policies.ranking;
        for (const r of rows || []) ranking.assertNoPaidRanking(r);
      }
      return rows;
    }
    function searchCards(rows) {
      return assertSearchOrder(rows || []).map(searchCard).join("");
    }
    /* For non-search lists only (never re-sort RPC relevance order):
       Bayesian-smoothed rating, Premium/Featured ignored — paid weight 0. */
    function sortByRanking(tutorEntities) {
      return domain ? domain.policies.ranking.sort(tutorEntities)
                    : [...tutorEntities];
    }

    return Object.freeze({ searchCard, directoryCard, searchCards,
      assertSearchOrder, sortByRanking,
      domainActive: () => !!domain,
      paidWeight: () => domain ? domain.policies.ranking.paidWeight : 0,
      TutorCardView });
  }

  const LerestaTutorCard = Object.freeze({
    version: "39b", createRenderer, TutorCardView,
    /* Default renderer binds globals lazily at call time so load order
       (app.js t/esc/icon/LEVELS/labelOf, phase38a LerestaDomain) is safe. */
    searchCard: (r) => createRenderer(globalDeps()).searchCard(r),
    directoryCard: (tu) => createRenderer(globalDeps()).directoryCard(tu),
    searchCards: (rows) => createRenderer(globalDeps()).searchCards(rows),
    assertSearchOrder: (rows) =>
      createRenderer(globalDeps()).assertSearchOrder(rows),
  });
  function globalDeps() {
    /* app.js declares t/esc/icon/LEVELS/labelOf as top-level const in a
       classic script: reachable as bare identifiers in later scripts,
       NOT as window.* properties. typeof guards keep Node safe. */
    return {
      domain: root.LerestaDomain || null,
      t: typeof t === "function" ? t : undefined,
      esc: typeof esc === "function" ? esc : undefined,
      icon: typeof icon === "function" ? icon : undefined,
      labelOf: typeof labelOf === "function" ? labelOf : undefined,
      LEVELS: typeof LEVELS !== "undefined" ? LEVELS : undefined,
    };
  }

  root.LerestaTutorCard = LerestaTutorCard;
  if (typeof module !== "undefined" && module.exports)
    module.exports = LerestaTutorCard;
})(typeof window !== "undefined" ? window : globalThis);
