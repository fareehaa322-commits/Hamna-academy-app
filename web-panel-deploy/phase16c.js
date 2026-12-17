"use strict";
/* Phase 16C (2026-12-17): banner ad slots on the home page and the
   subject landing pages (/subjects/<slug>), using the Phase 14/15
   campaign system (0053 + 0055, target_type "banner").
   Honesty rules, enforced server-side and repeated here:
   - every served campaign is labelled "Sponsored" (phase14b helper);
   - the slot is a SEPARATE block: it never reorders, inserts into, or
     hides tutor/subject listings (ranking_weight is constrained to
     0 in the database);
   - serving order is the server's daily rotation, never budget order;
   - payments are OFF: budget is record-only, nothing is charged;
   - no approved in-window banner campaign = no slot at all
     (nothing invented, no placeholder banner).
   Leresta is an independent marketplace; HAMNA is separate. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  /* Pages that carry a banner slot. Home is route page "home";
     subject landing pages are "subject-landing" (app.js route()). */
  const PAGES = { home: true, "subject-landing": true };
  const TARGET = "banner";
  const LIMIT = 3;
  /* One fetch+impression per page load, shared by both pages in an
     SPA session. Repaints (subject landing mount, language switch)
     re-insert the cached HTML without re-logging impressions; the
     server also dedupes impression/click per session per day. A
     campaign approved mid-session appears on the next page load. */
  let cache = null; /* Promise<{rows, html}> */

  function fetchSlot() {
    if (!cache) {
      cache = (async () => {
        if (!window.LerestaAds?.renderServing) return { rows: [], html: "" };
        const tmp = document.createElement("div");
        const rows = await window.LerestaAds.renderServing(tmp, TARGET, LIMIT)
          .catch(() => []);
        /* Defence in depth: only ever show rows the server labelled
           Sponsored with ranking_weight 0, and only banner rows. */
        const ok = (rows || []).filter((c) =>
          c.target_type === TARGET && c.label === "Sponsored" &&
          Number(c.ranking_weight ?? 0) === 0);
        return { rows: ok, html: ok.length === (rows || []).length ? tmp.innerHTML : "" };
      })();
    }
    return cache;
  }

  function slotHtml(inner) {
    return `<div class="results-bar" style="margin-top:16px">
        <p><b>${esc(tt("Sponsored", "Sponsored — اشتہاری"))}</b></p></div>
      <p class="fn-meta">${esc(tt(
        "Sponsored placements are separate from the listings on this page and do not change their order (ranking weight 0). They rotate daily, never by budget. Payments are off, so budgets are record-only.",
        "اشتہاری جگہیں اس صفحے کی فہرست سے الگ ہیں اور اس کی ترتیب نہیں بدلتیں۔ یہ روزانہ بدلتی ہیں، بجٹ کے حساب سے نہیں۔ ادائیگی بند ہے، بجٹ صرف ریکارڈ کے لیے ہے۔"))}</p>
      <div class="grid grid-3">${inner}</div>`;
  }

  /* Where the slot sits:
     - home: a full-width section right after the hero, before the
       subjects/tutors sections (organic content untouched below);
     - subject landing: inside #fn-main, after the counts line and
       before the tutor grid / honest-empty block. Returns null while
       the landing data is still loading (no grid/empty yet), so an
       impression is never logged for a slot that gets wiped. */
  function anchor(page) {
    if (page === "home") {
      const hero = document.querySelector("section.hero");
      return hero ? { node: hero, where: "after", wrap: true } : null;
    }
    const main = document.querySelector("#fn-main");
    if (!main) return null;
    const grid = main.querySelector(":scope > .grid, :scope > .empty");
    return grid ? { node: grid, where: "before", wrap: false } : null;
  }

  let inserting = false;
  async function tick() {
    if (inserting) return;
    const page = typeof route === "function" ? route().page : "";
    if (!PAGES[page]) return;
    if (document.querySelector("[data-leresta-banner-slot]")) return;
    if (!anchor(page)) return;
    inserting = true;
    try {
      const { rows, html } = await fetchSlot();
      /* The page may have repainted or navigated while fetching. */
      if (!rows.length || !html) return;
      if ((typeof route === "function" ? route().page : "") !== page) return;
      if (document.querySelector("[data-leresta-banner-slot]")) return;
      const at = anchor(page);
      if (!at) return;
      const section = document.createElement("section");
      section.dataset.lerestaBannerSlot = TARGET;
      section.setAttribute("aria-label", tt("Sponsored", "Sponsored — اشتہاری"));
      if (at.wrap) {
        section.className = "section";
        section.innerHTML = `<div class="wrap">${slotHtml(html)}</div>`;
      } else {
        section.innerHTML = slotHtml(html);
      }
      if (at.where === "before") at.node.before(section);
      else at.node.after(section);
      /* Cached HTML loses phase14b's click handlers; rebind them.
         Impressions were logged once by renderServing on first fetch. */
      section.querySelectorAll("[data-ad-click]").forEach((a) =>
        a.addEventListener("click", () =>
          window.LerestaAds?.logEvent?.(a.dataset.adClick, "click")));
    } catch { /* a slot failure must never break the page */ }
    finally { inserting = false; }
  }

  new MutationObserver(() => {
    clearTimeout(window.__p16cT);
    window.__p16cT = setTimeout(tick, 160);
  }).observe(document.body, { childList: true, subtree: true });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  window.LerestaPhase16C = {
    pages: Object.keys(PAGES), target: TARGET, limit: LIMIT,
    label: "Sponsored", rankingWeight: 0,
    rpcs: ["tuvio_ad_serving_campaigns", "tuvio_ad_log_event"] };
})();
