"use strict";
/* Phase 23B (2026-12-17): org invite/transfer expiry sweep status
   (migration 0080). Backend: operator-only tuvio_sweep_org_expiry()
   on pg_cron leresta-org-expiry-hourly (52 * * * *) expires org team
   invites ('invited') and ownership transfers ('pending') past their
   14-day expiry, notifies inviter/owner/recipient and audits; it
   never touches accepted/active rows and is idempotent. Nobody can
   run it from the browser (no anon/authenticated grant, admin
   included) -- this enhancer only READS tuvio_sweep_status()
   (admin-only server-side; CEO/owner/stranger get an error and see
   nothing) and shows a small status card on admin routes.
   Leresta independent marketplace; HAMNA separate/unlinked, Quran
   only a subject category. Payments/home-tuition/verification-fee
   OFF; noindex unchanged. Parent wires the script tag after
   phase22a.js (index + SEO shells). */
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

  const ORG_JOB = "leresta-org-expiry-hourly";
  const isAdminRoute = (hash) =>
    /^#\/admin(\/|$)/.test(String(hash || "")) || hash === "#admin";

  function orgJob(status) {
    return (status?.jobs || []).find((j) => j.jobname === ORG_JOB) || null;
  }

  function statusHtml(status) {
    const job = orgJob(status);
    const last = status?.last_org_expiry_sweep_at
      ? new Date(status.last_org_expiry_sweep_at).toLocaleString()
      : tt("no expiry run recorded yet", "ابھی کوئی رن درج نہیں");
    const staleInvites = Number(status?.org_invites_stale ?? 0);
    const staleTransfers = Number(status?.org_transfers_stale ?? 0);
    return `<section class="list-card" data-p23b-card aria-label="${esc(tt(
      "Organisation invite and transfer expiry", "تنظیم کی دعوت و منتقلی کی میعاد"))}">
      <h3>${esc(tt("Organisation invite & transfer expiry (automatic)",
        "تنظیم کی دعوت اور ملکیت منتقلی کی میعاد (خودکار)"))}</h3>
      <p class="fn-meta">${esc(job
        ? tt(`Hourly sweep ${job.schedule} UTC — ${job.active ? "active" : "PAUSED"}.`,
             `ہر گھنٹے خودکار صفائی ${job.schedule} UTC — ${job.active ? "فعال" : "رکی ہوئی"}۔`)
        : tt("Hourly sweep job not found — check pg_cron.",
             "خودکار صفائی کی جاب نہیں ملی۔"))}</p>
      <p class="fn-meta">${esc(tt("Last run that expired something:",
        "آخری رن جس میں کچھ ختم ہوا:"))} ${esc(last)}</p>
      <p class="fn-meta">${esc(tt(
        `Waiting past expiry right now: ${staleInvites} team invite(s), ${staleTransfers} ownership transfer(s). The next hourly run expires them, notifies the inviter/owner/recipient in-app, and writes an audit record. Accepted invites and active members are never touched, and no payment is taken.`,
        `اس وقت میعاد گزرنے کے بعد منتظر: ${staleInvites} ٹیم دعوت، ${staleTransfers} ملکیت منتقلی۔ اگلا گھنٹہ وار رن انہیں ختم کر کے متعلقہ افراد کو اطلاع دے گا۔ قبول شدہ دعوتیں اور فعال ارکان متاثر نہیں ہوتے۔`))}</p>
    </section>`;
  }

  let mountedFor = null;
  async function enhance() {
    if (typeof document === "undefined" || typeof location === "undefined")
      return false;
    if (!isAdminRoute(location.hash)) { mountedFor = null; return false; }
    const main = document.getElementById("main");
    if (!main || main.querySelector("[data-p23b-card]")) return false;
    if (mountedFor === location.hash) return false;
    mountedFor = location.hash;
    let status;
    try {
      status = await rpc("tuvio_sweep_status", {});
    } catch (e) {
      /* Non-admin (incl. CEO): server refuses; show nothing. */
      return false;
    }
    if (!isAdminRoute(location.hash) ||
        main.querySelector("[data-p23b-card]")) return false;
    const div = document.createElement("div");
    div.innerHTML = statusHtml(status);
    main.appendChild(div.firstElementChild);
    return true;
  }

  const api = { ORG_JOB, isAdminRoute, orgJob, statusHtml, enhance,
    rpcs: ["tuvio_sweep_status"] };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    window.LerestaPhase23B = api;
    let timer = null;
    const tick = () => { clearTimeout(timer); timer = setTimeout(enhance, 200); };
    new MutationObserver(tick).observe(document.body,
      { childList: true, subtree: true });
    window.addEventListener("hashchange", tick);
    setTimeout(enhance, 400); setTimeout(enhance, 1500);
  }
})();
