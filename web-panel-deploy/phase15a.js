"use strict";
/* Phase 15A (2026-12-17): sponsored serving slots embedded in the
   tutor / institute / jobs list pages (advertising remainder, 0053+0055).
   Honesty rules, enforced server-side and repeated here:
   - every served campaign is labelled "Sponsored" (phase14b helper);
   - the slot is a SEPARATE block above the organic list: it never
     reorders, inserts into, or hides organic results
     (ranking_weight is constrained to 0 in the database);
   - serving order is the server's daily rotation, never budget order;
   - payments are OFF: budget is record-only, nothing is charged;
   - no approved in-window campaign = no slot at all (nothing invented).
   Leresta is an independent marketplace; HAMNA is separate. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  /* list page -> campaign target_type served in its slot */
  const SLOTS = { tutors: "tutor", institutes: "institute", jobs: "job" };
  const LIMIT = 3;
  /* One fetch+impression per target per page load. List pages repaint
     #fn-main on every filter change, which wipes the slot; the cached
     HTML is re-inserted without re-logging impressions (the server
     also dedupes impression/click per session per day). */
  const cache = {}; /* target -> Promise<{rows, html}> */

  function fetchSlot(target) {
    if (!cache[target]) {
      cache[target] = (async () => {
        if (!window.LerestaAds?.renderServing) return { rows: [], html: "" };
        const tmp = document.createElement("div");
        const rows = await window.LerestaAds.renderServing(tmp, target, LIMIT)
          .catch(() => []);
        /* Defence in depth: only ever show rows the server labelled
           Sponsored with ranking_weight 0. */
        const ok = (rows || []).filter((c) =>
          c.label === "Sponsored" && Number(c.ranking_weight ?? 0) === 0);
        return { rows: ok, html: ok.length === (rows || []).length ? tmp.innerHTML : "" };
      })();
    }
    return cache[target];
  }

  function slotHtml(target, inner) {
    return `<div class="results-bar" style="margin-top:16px">
        <p><b>${esc(tt("Sponsored", "Sponsored — اشتہاری"))}</b></p></div>
      <p class="fn-meta">${esc(tt(
        "Sponsored placements are separate from the list below and do not change its order (ranking weight 0). They rotate daily, never by budget. Payments are off, so budgets are record-only.",
        "اشتہاری جگہیں نیچے والی فہرست سے الگ ہیں اور اس کی ترتیب نہیں بدلتیں۔ یہ روزانہ بدلتی ہیں، بجٹ کے حساب سے نہیں۔ ادائیگی بند ہے، بجٹ صرف ریکارڈ کے لیے ہے۔"))}</p>
      <div class="grid grid-3">${inner}</div>`;
  }

  /* Where the slot sits: after the results bar (tutors/institutes),
     before the job list (signed-in jobs), or after the intro note
     (public jobs). Returns null while the list is still loading. */
  function anchor(main, page) {
    if (page === "jobs") {
      const list = main.querySelector("#job-list");
      if (list) return { node: list, where: "before" };
      const note = main.querySelector(":scope > p.note");
      if (note && main.querySelector(":scope > .list-card, :scope > .empty"))
        return { node: note, where: "after" };
      return null;
    }
    const bar = main.querySelector(":scope > .results-bar");
    return bar ? { node: bar, where: "after" } : null;
  }

  let inserting = false;
  async function tick() {
    if (inserting) return;
    const page = typeof route === "function" ? route().page : "";
    const target = SLOTS[page];
    if (!target) return;
    const main = document.querySelector("#fn-main");
    if (!main || main.querySelector("[data-leresta-ad-slot]")) return;
    const at = anchor(main, page);
    if (!at) return;
    inserting = true;
    try {
      const { rows, html } = await fetchSlot(target);
      /* The page may have repainted or navigated while fetching. */
      if (!rows.length || !html) return;
      if ((typeof route === "function" ? route().page : "") !== page) return;
      const main2 = document.querySelector("#fn-main");
      if (!main2 || main2.querySelector("[data-leresta-ad-slot]")) return;
      const at2 = anchor(main2, page);
      if (!at2) return;
      const section = document.createElement("section");
      section.dataset.lerestaAdSlot = target;
      section.setAttribute("aria-label", tt("Sponsored", "Sponsored — اشتہاری"));
      section.innerHTML = slotHtml(target, html);
      if (at2.where === "before") at2.node.before(section);
      else at2.node.after(section);
      /* Cached HTML loses phase14b's click handlers; rebind them.
         Impressions were logged once by renderServing on first fetch. */
      section.querySelectorAll("[data-ad-click]").forEach((a) =>
        a.addEventListener("click", () =>
          window.LerestaAds?.logEvent?.(a.dataset.adClick, "click")));
    } catch { /* a slot failure must never break the list page */ }
    finally { inserting = false; }
  }

  new MutationObserver(() => {
    clearTimeout(window.__p15aT);
    window.__p15aT = setTimeout(tick, 160);
  }).observe(document.body, { childList: true, subtree: true });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  window.LerestaPhase15A = {
    slots: { ...SLOTS }, limit: LIMIT,
    label: "Sponsored", rankingWeight: 0,
    rpcs: ["tuvio_ad_serving_campaigns", "tuvio_ad_log_event",
      "tuvio_ad_expire_campaigns"] };
})();
