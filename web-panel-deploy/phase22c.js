"use strict";
/* Phase 22C (2026-12-17): decline applicants (migration 0078, rows 79/81/82).
   Server-enforced roles: decline = owner/manager/hr/recruiter (same
   screening roles as message/shortlist/stage); accept stays
   owner/manager/hr; coordinator/finance/revoked/stranger denied by the
   RPC regardless of what this file shows. This enhancer only adds a
   Decline control (with optional INTERNAL reason, never sent to the
   applicant) to applicant cards that already expose a message/accept/
   shortlist action, the learner offers list, and the compare view.
   Ownership transfer invite/accept + 14-day lazy expiry already live on
   /institute/team (phase16a.js); invite/transfer email is not sent
   (SMTP not configured) -- acceptance is in-app by matching email.
   Leresta independent marketplace; HAMNA separate/unlinked.
   Payments/home-tuition/verification-fee OFF; noindex unchanged.
   Parent wires the script tag after phase21c.js (index + SEO shells). */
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

  const DECLINE_ROLES = ["owner", "manager", "hr", "recruiter"];
  const canDeclineRole = (role) => DECLINE_ROLES.includes(String(role || ""));

  function explainError(e) {
    const m = String(e?.message || e || "");
    const map = [
      ["decline this applicant", tt(
        "Declining needs the owner, manager, HR or recruiter role in this organisation. Coordinator, finance and revoked members cannot decline applicants.",
        "انکار کے لیے owner/manager/HR/recruiter کردار چاہیے۔")],
      ["not open for declining", tt(
        "This applicant is no longer open (already accepted, declined or withdrawn), so it cannot be declined again.",
        "یہ درخواست اب کھلی نہیں رہی۔")],
      ["internal reason", tt("The internal reason is too long (500 characters maximum).",
        "اندرونی وجہ بہت لمبی ہے۔")],
      ["suspended", tt("Your Leresta account is suspended; contact support.",
        "آپ کا اکاؤنٹ معطل ہے۔")]
    ];
    const hit = map.find(([k]) => m.includes(k));
    return hit ? `${hit[1]} (${m})` : m;
  }

  function declineControlHtml(offerId) {
    const id = esc(offerId);
    return `<div data-p22-decline-wrap="${id}" style="margin-top:8px">
      <label style="display:block">${esc(tt(
        "Internal reason (optional, team only — not sent to the applicant)",
        "اندرونی وجہ (اختیاری، صرف ٹیم کے لیے — درخواست گزار کو نہیں بھیجی جاتی)"))}
        <input type="text" data-p22-reason="${id}" maxlength="500"
          placeholder="${esc(tt("e.g. timetable does not fit", "مثلاً وقت مناسب نہیں"))}"></label>
      <button class="btn btn-ghost btn-sm" type="button" data-p22-decline="${id}">${
        esc(tt("Decline applicant", "درخواست گزار سے انکار کریں"))}</button>
      <span class="fn-meta">${esc(tt(
        "Declining closes this application only. The job stays open, other applicants are untouched, and no payment is taken.",
        "انکار صرف یہ درخواست بند کرتا ہے۔ نوکری کھلی رہتی ہے اور کوئی ادائیگی نہیں لی جاتی۔"))}</span>
      <div data-p22-out="${id}" aria-live="polite"></div>
    </div>`;
  }

  function successHtml() {
    return `<p class="note" role="status"><b>${esc(tt(
      "Applicant declined. The job stays open for other applicants; no payment was taken.",
      "درخواست گزار سے انکار ہو گیا۔ نوکری کھلی ہے؛ کوئی ادائیگی نہیں لی گئی۔"))}</b></p>`;
  }

  function wireControl(wrap, offerId) {
    const btn = wrap.querySelector("[data-p22-decline]");
    const out = wrap.querySelector("[data-p22-out]");
    if (!btn || btn.dataset.p22Wired) return;
    btn.dataset.p22Wired = "1";
    btn.addEventListener("click", async () => {
      if (!confirm(tt(
        "Decline this applicant? Their application closes and they are notified. The job stays open. This cannot be undone — they would need to send a new offer.",
        "اس درخواست گزار سے انکار کریں؟ یہ واپس نہیں ہو سکتا۔"))) return;
      const reason = wrap.querySelector("[data-p22-reason]")?.value?.trim() || null;
      btn.disabled = true;
      try {
        await rpc("tuvio_decline_offer", { p_offer_id: offerId, p_reason: reason });
        wrap.innerHTML = successHtml();
        if (typeof render === "function") setTimeout(() => render(false), 900);
      } catch (e) {
        out.innerHTML = `<p class="note amber" role="alert"><b>${esc(tt(
          "That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(explainError(e))}</p>`;
        btn.disabled = false;
      }
    });
  }

  function addControl(anchorEl, offerId) {
    if (!anchorEl || !offerId) return false;
    const host = anchorEl.closest(".list-card") || anchorEl.parentElement;
    if (!host || host.querySelector(`[data-p22-decline-wrap="${CSS.escape(offerId)}"]`))
      return false;
    const div = document.createElement("div");
    div.innerHTML = declineControlHtml(offerId);
    const wrap = div.firstElementChild;
    host.appendChild(wrap);
    wireControl(wrap, offerId);
    return true;
  }

  function enhance() {
    if (typeof document === "undefined") return 0;
    let added = 0;
    /* /institute/applicants (phase16a): cards with message/accept/shortlist
       already imply a screening role; coordinator/finance cards have none. */
    document.querySelectorAll(
      "[data-p16-send],[data-p16-accept],[data-p16-shortlist]").forEach((el) => {
      const offerId = el.dataset.p16Send || el.dataset.p16Accept || el.dataset.p16Shortlist;
      if (addControl(el, offerId)) added++;
    });
    /* /learner/offers: owner's own offers (personal jobs stay owner-only). */
    document.querySelectorAll("form[data-accept]").forEach((el) => {
      if (addControl(el, el.dataset.accept)) added++;
    });
    /* compare-offers view (phase7 accept buttons). */
    document.querySelectorAll("[data-p7-accept]").forEach((el) => {
      if (addControl(el, el.dataset.p7Accept)) added++;
    });
    return added;
  }

  const api = { DECLINE_ROLES, canDeclineRole, explainError,
    declineControlHtml, successHtml, enhance,
    rpcs: ["tuvio_decline_offer"] };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    window.LerestaPhase22C = api;
    let timer = null;
    const tick = () => { clearTimeout(timer); timer = setTimeout(enhance, 160); };
    new MutationObserver(tick).observe(document.body,
      { childList: true, subtree: true });
    setTimeout(enhance, 350); setTimeout(enhance, 1400);
  }
})();
