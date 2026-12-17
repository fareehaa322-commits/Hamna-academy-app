"use strict";
/* Phase 32C (2026-12-17): employer market switch public gaps
   (migration 0105), checklist rows 11/13 remainder. No new route:
   this decorates the existing /jobs, /jobs/:id, /institutes and
   /institute/:id pages.
   - /jobs (+ job detail): a truthful status banner from
     tuvio_jobs_market_status() when the employer market is
     disabled, safety-paused, blocked for the viewer's country, or
     restricted to selected countries — with the real visible job
     counts (employer vs individual). No invented jobs; individual
     learner requirements are stated as unaffected. When the market
     is open (default ON/allow_all) nothing is added.
   - /institutes: same banner (institute profiles from switched-off
     markets are not publicly listed server-side now), plus a
     "not publicly listed right now" pill on any card the viewer can
     only see as owner/admin (market_visible=false from
     tuvio_public_institutes()).
   - /institute/:id: banner, plus a preview-only note when the
     viewer is seeing their own/admin institute while its market is
     off. A hidden institute simply reads as "not published" from
     the existing page; the banner explains the market state.
   Leresta independent marketplace; HAMNA separate/unlinked, Quran
   only a subject category. Payments/home-tuition/verification-fee
   OFF; noindex unchanged. Coordinator wires the script tag after
   the phase31 tags (index + SEO shells) — see README-patch.md. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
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

  const PAGES_WITH_BANNER = ["jobs", "job-detail", "institutes",
    "institute-detail"];

  function headline(s) {
    switch (s?.state) {
      case "safety_paused": return tt(
        "Employer listings are temporarily paused for a safety review.",
        "آجر کی فہرستیں حفاظتی جائزے کے لیے عارضی طور پر رکی ہوئی ہیں۔");
      case "disabled": return tt(
        "Employer listings are currently switched off.",
        "آجر کی فہرستیں اس وقت بند ہیں۔");
      case "country_not_allowed": return tt(
        "Employer listings are not available in your country yet.",
        "آجر کی فہرستیں ابھی آپ کے ملک میں دستیاب نہیں ہیں۔");
      case "country_restricted": return tt(
        "Employer listings are open in selected countries only.",
        "آجر کی فہرستیں صرف منتخب ممالک میں کھلی ہیں۔");
      default: return "";
    }
  }
  function detail(s, page) {
    const inst = page === "institutes" || page === "institute-detail";
    const hidden = inst
      ? tt("Institute profiles from switched-off markets are not shown publicly right now; an institute owner or admin can still see their own profile.",
           "بند مارکیٹوں کے اداروں کے پروفائلز اس وقت عوامی طور پر نہیں دکھائے جاتے؛ ادارے کا مالک یا ایڈمن اپنا پروفائل پھر بھی دیکھ سکتا ہے۔")
      : tt("Employer jobs from switched-off markets are not shown here right now, and no jobs are invented to fill this page.",
           "بند مارکیٹوں کی آجر ملازمتیں اس وقت یہاں نہیں دکھائی جاتیں، اور اس صفحے کو بھرنے کے لیے کوئی فرضی ملازمت نہیں بنائی جاتی۔");
    const unaffected = tt(
      "Individual learner requirements and ordinary tutor profiles are unaffected.",
      "انفرادی طالب علم درخواستوں اور عام اساتذہ کے پروفائلز پر کوئی اثر نہیں۔");
    return `${hidden} ${unaffected}`;
  }
  function countsLine(s) {
    if (!s || s.visible_open_jobs == null) return "";
    return tt(
      `Open now: ${s.visible_open_jobs} job(s) — ${s.visible_open_employer_jobs ?? 0} from employers/institutes, ${s.visible_open_individual_jobs ?? 0} from individual learners. Institutes publicly listed: ${s.institutes_publicly_listed ?? 0}.`,
      `اس وقت کھلی: ${s.visible_open_jobs} ملازمت(یں) — آجروں/اداروں سے ${s.visible_open_employer_jobs ?? 0}، انفرادی طلبہ سے ${s.visible_open_individual_jobs ?? 0}۔ عوامی طور پر درج ادارے: ${s.institutes_publicly_listed ?? 0}۔`);
  }
  /* Pure: banner HTML for a status payload, "" when open/unknown. */
  function bannerHtml(s, page) {
    if (!s || !s.state || s.state === "open") return "";
    const head = headline(s);
    if (!head) return "";
    return `<div class="note amber" role="status" data-p32c-banner="${esc(s.state)}" style="margin-bottom:18px">
      <b>${esc(head)}</b> ${esc(detail(s, page))}
      <br><span class="fn-meta">${esc(countsLine(s))}</span></div>`;
  }
  function previewHtml() {
    return `<div class="note amber" role="status" data-p32c-preview style="margin-bottom:18px">
      <b>${esc(tt("Preview only — this institute is not publicly listed right now.",
        "صرف پیش نظارہ — یہ ادارہ اس وقت عوامی طور پر درج نہیں ہے۔"))}</b>
      ${esc(tt("You can see it because you are its owner or an admin. Visitors cannot see this profile while its employer market is switched off.",
        "آپ اسے اس لیے دیکھ سکتے ہیں کہ آپ اس کے مالک یا ایڈمن ہیں۔ جب تک اس کی آجر مارکیٹ بند ہے، زائرین یہ پروفائل نہیں دیکھ سکتے۔"))}</div>`;
  }
  function hiddenPillHtml() {
    return ` <span class="status-pill" data-p32c-hidden-pill title="${esc(tt(
      "Visible to you as owner/admin only while the employer market is off",
      "آجر مارکیٹ بند ہونے کے دوران صرف مالک/ایڈمن کو نظر آتا ہے"))}">${esc(tt(
      "Not publicly listed right now", "اس وقت عوامی طور پر درج نہیں"))}</span>`;
  }

  async function fetchStatus() {
    const cc = state().profile?.country_code || null;
    try {
      return await rpc("tuvio_jobs_market_status",
        cc ? { p_country_code: cc } : {});
    } catch { return null; } /* never invent a status */
  }

  async function decorate(page) {
    if (!PAGES_WITH_BANNER.includes(page) || !db()) return;
    const el = document.querySelector("#fn-main");
    if (!el || el.querySelector("[data-p32c-banner],[data-p32c-preview]")) return;
    const s = await fetchStatus();
    const banner = bannerHtml(s, page);
    let extra = "";
    if (page === "institute-detail" && s && s.state !== "open") {
      const key = (typeof route === "function"
        ? (route().param || route().q?.get?.("id")) : "") || "";
      if (key) {
        try {
          const rows = await rpc("tuvio_public_institute", { p_key: key });
          if (rows?.[0] && rows[0].market_visible === false) extra = previewHtml();
        } catch { /* existing page already explains not-published */ }
      }
    }
    if (banner || extra) el.insertAdjacentHTML("afterbegin", extra + banner);
    if (page === "institutes" && s && s.state !== "open") {
      /* Mark owner/admin-only cards truthfully. */
      try {
        const rows = await rpc("tuvio_public_institutes", {});
        const hidden = new Set((rows || [])
          .filter((r) => r.market_visible === false)
          .flatMap((r) => [r.public_id, r.id].filter(Boolean).map(String)));
        if (!hidden.size) return;
        el.querySelectorAll('a[href^="#/institute/"],a[href^="/institute/"]')
          .forEach((a) => {
            const key = decodeURIComponent(
              (a.getAttribute("href") || "").split("/institute/")[1] || "");
            const card = a.closest(".card");
            if (hidden.has(key) && card
                && !card.querySelector("[data-p32c-hidden-pill]")) {
              const h = card.querySelector("h3");
              if (h) h.insertAdjacentHTML("beforeend", hiddenPillHtml());
            }
          });
      } catch { /* list itself is already server-filtered */ }
    }
  }

  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p32cWrapped) {
    window.TuvioFunctional.__p32cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      try { await decorate(page); } catch { /* banner is advisory */ }
    };
  }
  if (typeof document !== "undefined"
      && typeof MutationObserver !== "undefined") {
    const startPage = typeof route === "function" ? route().page : "";
    if (PAGES_WITH_BANNER.includes(startPage)) {
      setTimeout(() => { decorate(startPage).catch(() => {}); }, 600);
    }
  }
  const api = { bannerHtml, previewHtml, hiddenPillHtml, headline,
    countsLine, decorate, pages: PAGES_WITH_BANNER.slice(),
    rpcs: ["tuvio_jobs_market_status", "tuvio_public_institutes",
      "tuvio_public_institute"] };
  if (typeof window !== "undefined") window.LerestaPhase32C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
