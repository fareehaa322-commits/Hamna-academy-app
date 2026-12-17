"use strict";
/* Phase 26 (2026-12-17, correction slice 2): teacher-tier benefits
   explicit on /plans and /pricing. Renders a comparison panel from the
   LIVE plan catalogue (tuvio_plan_catalogue_public), so the copy can
   never drift from the server-enforced benefits_snapshot values:
   Starter $4.99 = 25% lead-credit discount, no badge; Pro $9.99 =
   Premium badge + 50% lead-credit discount; Premium $19.99 = badge +
   50% lead + 50% promotion-credit discount + priority support.
   Benefits a tier does NOT have are shown as "Not included" (derived
   from the catalogue, not hard-coded per tier). No tier buys search
   ranking. Payments are OFF: tiers are admin-granted/record-only and
   checkout refuses payments_disabled; this panel adds no buy button.
   Leresta independent marketplace; HAMNA separate/unlinked.
   Coordinator wires the script tag after phase25c.js -- see
   README-wiring.md in the phase26 work dir. */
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

  const TEACHER_KEYS = ["teacher_starter", "teacher_pro", "teacher_premium"];
  /* Benefit rows shown for every tier; a row is "included" only when
     the catalogue benefits JSON carries that key (percent shown from
     the catalogue value enforcement reads). */
  const ROWS = [
    { key: "lead_credit_discount",
      label: () => tt("Lead-credit discount when applying to a requirement",
                      "درخواست پر لیڈ کریڈٹ رعایت"),
      value: (b) => `${esc(b.percent)}%` },
    { key: "premium_badge",
      label: () => tt("Premium badge on tutor profile (never changes ranking)",
                      "ٹیوٹر پروفائل پر پریمیم بیج (درجہ بندی نہیں بدلتا)"),
      value: () => tt("Included", "شامل") },
    { key: "promotion_credit_discount",
      label: () => tt("Promotion (Featured) credit discount",
                      "پروموشن (Featured) کریڈٹ رعایت"),
      value: (b) => `${esc(b.percent)}%` },
    { key: "priority_support",
      label: () => tt("Priority support", "ترجیحی سپورٹ"),
      value: () => tt("Included", "شامل") }
  ];

  function teacherPlans(plans) {
    return (plans || [])
      .filter((p) => p.owner_kind === "platform" && p.audience === "teacher"
        && TEACHER_KEYS.includes(p.plan_key))
      .sort((a, b) => Number(a.price_usd) - Number(b.price_usd));
  }

  function panelHtml(plans) {
    const tiers = teacherPlans(plans);
    if (!tiers.length) return "";
    const cell = (p, row) => {
      const b = (p.benefits || []).find((x) => x.key === row.key);
      return b ? `<b>${row.value(b)}</b>`
        : `<span class="fn-meta">${esc(tt("Not included", "شامل نہیں"))}</span>`;
    };
    return `<article class="card" id="p26-teacher-tiers">
      <h2>${esc(tt("Teacher tiers compared", "ٹیچر درجوں کا موازنہ"))}</h2>
      <p class="note">${esc(tt(
        "These are the exact benefits the server enforces from your plan: the lead discount is applied in the quote locked before you apply (free-lead allowance and free academy jobs still apply first), the badge shows on your profile, the promotion discount lowers Featured cost, and priority support raises your tickets. No tier buys search ranking. Payments are OFF today — tiers are granted/recorded by admin and no money is taken on this site.",
        "یہ وہی فوائد ہیں جو سرور آپ کے پلان سے نافذ کرتا ہے: لیڈ رعایت درخواست سے پہلے لاک شدہ کوٹ میں لگتی ہے، بیج پروفائل پر نظر آتا ہے، پروموشن رعایت Featured کی لاگت کم کرتی ہے، اور ترجیحی سپورٹ آپ کی ٹکٹ اوپر رکھتی ہے۔ کوئی درجہ تلاش کی درجہ بندی نہیں خریدتا۔ ادائیگیاں بند ہیں — درجے ایڈمن عطا/ریکارڈ کرتا ہے، یہاں رقم نہیں لی جاتی۔"))}</p>
      <div style="overflow-x:auto"><table>
        <thead><tr><th>${esc(tt("Benefit", "فائدہ"))}</th>${tiers.map((p) =>
          `<th>${esc(p.name)}<br>$${esc(p.price_usd)} / ${esc(p.billing_period)}</th>`).join("")}</tr></thead>
        <tbody>${ROWS.map((row) => `<tr><td>${esc(row.label())}</td>${tiers.map((p) =>
          `<td>${cell(p, row)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div>
      <p class="fn-meta">${esc(tt(
        "Example at the current 10-credit base lead price: Starter pays 8 credits, Pro and Premium pay 5. Your exact payable is always quoted before you apply.",
        "موجودہ 10 کریڈٹ بنیادی لیڈ قیمت پر مثال: Starter 8 کریڈٹ، Pro اور Premium 5 کریڈٹ۔ آپ کی اصل قابل ادائیگی ہمیشہ درخواست سے پہلے بتائی جاتی ہے۔"))}</p>
    </article>`;
  }

  async function mountPanel(el) {
    if (!el || el.querySelector("#p26-teacher-tiers")) return;
    const plans = await rpc("tuvio_plan_catalogue_public", {});
    const html = panelHtml(plans);
    if (html) el.insertAdjacentHTML("beforeend", html);
  }

  const PAGES_WITH_PANEL = ["plans", "pricing"];
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p26Wrapped) {
    window.TuvioFunctional.__p26Wrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (PAGES_WITH_PANEL.includes(page)) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await mountPanel(el); } catch (e) { /* catalogue panel above still shows benefits */ } }
      }
    };
  }
  if (typeof document !== "undefined") {
    const startPage = typeof route === "function" ? route().page : "";
    if (PAGES_WITH_PANEL.includes(startPage)
        && typeof render === "function") render(false);
  }

  const api = { TEACHER_KEYS, ROWS: ROWS.map((r) => r.key),
    teacherPlans, panelHtml, pages: PAGES_WITH_PANEL,
    rpcs: ["tuvio_plan_catalogue_public"] };
  if (typeof window !== "undefined") window.LerestaPhase26 = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
