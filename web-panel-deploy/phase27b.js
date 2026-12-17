"use strict";
/* Phase 27B (2026-12-17): resource store P2 remainder (migration 0090,
   checklist row122 + row105 dispute remainder). Extends /resources with
   a copyright/takedown report form, secure download re-check (every
   download re-verifies entitlement + approved status server-side and
   is logged), refund-request record for priced resources, and the
   seller royalty ledger; adds admin queue /admin/resource-takedowns
   (report -> under_review/suspend/dismiss/restore with reason, refund
   acknowledge/reject, royalty percent). Payments are OFF: royalties
   and refund requests are record-only, money_moved is always false,
   refund execution is refused payments_disabled, and no buy/charge
   button is added. Leresta independent marketplace; HAMNA separate.
   Coordinator wires the script tag after phase26.js (and any 27a/27c
   tags) -- see README-patch.md in the phase27-resources work dir. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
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
  const role = () => state().profile?.role;
  const myId = () => state().user?.id || state().profile?.id;
  const when = (iso) => {
    try {
      return iso ? new Date(iso).toLocaleString(undefined,
        { dateStyle: "medium", timeStyle: "short" }) : "";
    } catch { return String(iso || ""); }
  };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt(
    "That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;

  const CLAIM_TYPES = ["copyright", "trademark", "other_ip"];
  const takedownStatus = (s) => ({
    open: tt("Open", "کھلا"),
    under_review: tt("Under review", "جائزے میں"),
    actioned_suspended: tt("Suspended after review", "جائزے کے بعد معطل"),
    dismissed: tt("Dismissed", "مسترد"),
    restored: tt("Restored", "بحال")
  }[s] || String(s || ""));
  const royaltyLine = (y) =>
    `${esc(y.title || "")} — ${esc(tt("gross", "کل"))} USD ${esc(y.gross_usd)} · ` +
    `${esc(tt("seller", "فروخت کنندہ"))} ${esc(y.seller_percent)}% = USD ${esc(y.royalty_usd)} · ` +
    `${esc(tt("platform", "پلیٹ فارم"))} USD ${esc(y.platform_usd)} · ` +
    `${esc(tt("record-only, no money moved", "صرف ریکارڈ، رقم منتقل نہیں ہوئی"))}`;

  function libraryRowHtml(e, title) {
    const paid = e.kind === "record_only" || e.kind === "paid";
    return `<div class="list-card"><h4>${esc(title || e.resource_id)}
      <span class="status-pill">${esc(e.kind)}</span></h4>
      <p class="fn-meta">${esc(when(e.created_at))}</p>
      <div class="fn-actions">
        <button class="btn btn-primary btn-sm" type="button" data-p27b-download="${esc(e.resource_id)}">
          ${esc(tt("Download (entitlement re-checked)", "ڈاؤن لوڈ (اہلیت دوبارہ جانچی جاتی ہے)"))}</button>
        ${paid ? `<button class="btn btn-outline btn-sm" type="button" data-p27b-refund="${esc(e.resource_id)}">
          ${esc(tt("Request refund (record only)", "ریفنڈ درخواست (صرف ریکارڈ)"))}</button>` : ""}
      </div><p class="fn-meta" data-p27b-msg="${esc(e.resource_id)}" role="status"></p></div>`;
  }

  function takedownRowHtml(r) {
    return `<div class="list-card"><h4>${esc(r.title)}
      <span class="status-pill">${esc(takedownStatus(r.status))}</span>
      <span class="status-pill">${esc(r.resource_status)}</span></h4>
      <p class="fn-meta">${esc(r.claim_type)} · ${esc(tt("claimant", "دعویدار"))}: ${esc(r.claimant_name)}
        · ${esc(tt("seller", "فروخت کنندہ"))}: ${esc(r.seller_name || "")}
        · ${esc(tt("reporter", "رپورٹ کنندہ"))}: ${esc(r.reporter_name || "")}
        · ${esc(when(r.created_at))}</p>
      <p>${esc(r.work_description)}</p>
      <p class="fn-meta">${esc(r.statement)}${r.evidence_url
        ? ` · <a href="${esc(r.evidence_url)}" target="_blank" rel="noopener noreferrer">${esc(tt("Evidence", "ثبوت"))}</a>` : ""}
        ${r.contact_email ? ` · ${esc(r.contact_email)}` : ""}</p>
      ${r.admin_reason ? `<p class="fn-meta">${esc(tt("Admin reason", "ایڈمن وجہ"))}: ${esc(r.admin_reason)}</p>` : ""}
      <form data-p27b-takedown="${esc(r.id)}"><div class="form-grid">
        <div class="field"><label>${esc(tt("Decision", "فیصلہ"))}
          <select name="decision">
            <option value="under_review">${esc(tt("Under review", "جائزے میں"))}</option>
            <option value="suspend">${esc(tt("Suspend resource", "وسیلہ معطل کریں"))}</option>
            <option value="dismiss">${esc(tt("Dismiss report", "رپورٹ مسترد کریں"))}</option>
            <option value="restore">${esc(tt("Restore resource", "وسیلہ بحال کریں"))}</option>
          </select></label></div>
        <div class="field"><label>${esc(tt("Reason (required except under review)", "وجہ (جائزے کے سوا لازمی)"))}
          <input name="reason" maxlength="2000"></label></div>
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">
        ${esc(tt("Save decision", "فیصلہ محفوظ کریں"))}</button></div>
      <p class="fn-meta" role="status"></p></form></div>`;
  }

  function refundRowHtml(q) {
    return `<div class="list-card"><h4>${esc(q.title)}
      <span class="status-pill">${esc(q.status)}</span></h4>
      <p class="fn-meta">USD ${esc(q.price_usd)} · ${esc(q.user_name || "")} · ${esc(when(q.created_at))}
        · ${esc(tt("execution refused, no money moved", "عمل مسترد، رقم منتقل نہیں ہوئی"))}</p>
      <p>${esc(q.reason)}</p>
      ${q.admin_reason ? `<p class="fn-meta">${esc(tt("Admin reason", "ایڈمن وجہ"))}: ${esc(q.admin_reason)}</p>` : ""}
      <form data-p27b-refund-review="${esc(q.id)}"><div class="form-grid">
        <div class="field"><label>${esc(tt("Decision", "فیصلہ"))}
          <select name="decision">
            <option value="acknowledged">${esc(tt("Acknowledge (record only)", "تسلیم کریں (صرف ریکارڈ)"))}</option>
            <option value="rejected">${esc(tt("Reject", "مسترد کریں"))}</option>
            <option value="execute">${esc(tt("Execute refund", "ریفنڈ نافذ کریں"))}</option>
          </select></label></div>
        <div class="field"><label>${esc(tt("Reason / note", "وجہ / نوٹ"))}
          <input name="reason" maxlength="2000"></label></div>
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">
        ${esc(tt("Save decision", "فیصلہ محفوظ کریں"))}</button></div>
      <p class="fn-meta" role="status"></p></form></div>`;
  }

  /* ---------- /resources extension ---------- */
  async function mountResourcesExtra(el) {
    if (!el || el.querySelector("#p27b-panel")) return;
    const cfg = await rpc("tuvio_resource_royalty_config", {});
    const loggedIn = Boolean(myId());
    let library = "", royalties = "", options = "";
    if (loggedIn) {
      const [pub, ents, roy] = await Promise.all([
        rpc("tuvio_public_resources", {}).catch(() => []),
        unwrap(await db().from("tuvio_resource_entitlements").select("*")
          .eq("user_id", myId()).order("created_at", { ascending: false })).catch(() => []),
        rpc("tuvio_my_resource_royalties", {}).catch(() => ({ rows: [] }))]);
      const titles = Object.fromEntries((pub || []).map((r) => [String(r.id), r.title]));
      options = (pub || []).map((r) =>
        `<option value="${esc(r.id)}">${esc(r.title)}</option>`).join("");
      library = (ents || []).length
        ? `<h3>${esc(tt("My library — secure download", "میری لائبریری — محفوظ ڈاؤن لوڈ"))}</h3>` +
          ents.map((e) => libraryRowHtml(e, titles[String(e.resource_id)])).join("")
        : "";
      royalties = (roy?.rows || []).length
        ? `<h3>${esc(tt("My royalty ledger (record-only)", "میرا رائلٹی ریکارڈ (صرف ریکارڈ)"))}</h3>` +
          roy.rows.map((y) => `<div class="list-card"><p>${royaltyLine(y)}</p>
            <p class="fn-meta">${esc(y.entitlement_kind)} · ${esc(when(y.created_at))}</p></div>`).join("")
        : "";
    }
    el.insertAdjacentHTML("beforeend", `<article class="card" id="p27b-panel">
      <h2>${esc(tt("Copyright, downloads, refunds & royalties", "کاپی رائٹ، ڈاؤن لوڈ، ریفنڈ اور رائلٹی"))}</h2>
      <p class="note">${esc(tt(
        `Seller royalty is ${cfg?.seller_percent}% of a priced resource (admin-configurable), recorded per claim in a ledger. Payments are OFF today: no money is taken, no royalty is paid out, and a refund request is recorded only — execution is refused until payments open. Every download re-checks your entitlement and the resource status on the server and is logged; a resource suspended after a copyright review cannot be downloaded until restored.`,
        `فروخت کنندہ رائلٹی بامعاوضہ وسیلے کا ${cfg?.seller_percent}% ہے (ایڈمن بدل سکتا ہے) اور ہر دعوے پر ریکارڈ ہوتی ہے۔ ادائیگیاں بند ہیں: کوئی رقم نہیں لی جاتی، رائلٹی ادا نہیں ہوتی، ریفنڈ درخواست صرف درج ہوتی ہے۔ ہر ڈاؤن لوڈ پر اہلیت دوبارہ جانچی اور درج کی جاتی ہے۔`))}</p>
      ${library}${royalties}
      ${loggedIn ? `<h3>${esc(tt("Report copyright / takedown", "کاپی رائٹ / ٹیک ڈاؤن رپورٹ"))}</h3>
      <p class="sub">${esc(tt("Admin reviews every report and can suspend, dismiss or restore the resource with a reason. You and the seller are notified; your contact details are never shared with the seller.",
        "ایڈمن ہر رپورٹ کا جائزہ لیتا ہے اور وجہ کے ساتھ وسیلہ معطل، مسترد یا بحال کر سکتا ہے۔ آپ کے رابطے کی تفصیل فروخت کنندہ کو نہیں دی جاتی۔"))}</p>
      <form id="p27b-report"><div class="form-grid">
        <div class="field"><label>${esc(tt("Resource", "وسیلہ"))} *
          <select name="resourceId" required>${options}</select></label></div>
        <div class="field"><label>${esc(tt("Claim type", "دعوے کی قسم"))}
          <select name="claimType">${CLAIM_TYPES.map((c) =>
            `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select></label></div>
        <div class="field"><label>${esc(tt("Claimant name", "دعویدار کا نام"))} *
          <input name="claimantName" required maxlength="200"></label></div>
        <div class="field"><label>${esc(tt("Contact email (admin only)", "رابطہ ای میل (صرف ایڈمن)"))}
          <input name="contactEmail" type="email" maxlength="200"></label></div>
        <div class="field full"><label>${esc(tt("Your original work", "آپ کا اصل کام"))} *
          <textarea name="workDescription" required minlength="10" maxlength="4000"></textarea></label></div>
        <div class="field full"><label>${esc(tt("Evidence link", "ثبوت کا لنک"))}
          <input name="evidenceUrl" type="url" maxlength="1000"></label></div>
        <div class="field full"><label>${esc(tt("Good-faith statement", "نیک نیتی کا بیان"))} *
          <textarea name="statement" required minlength="10" maxlength="2000"
            placeholder="${esc(tt("I declare in good faith that this use is not authorised by the rights holder.",
              "میں نیک نیتی سے اعلان کرتا ہوں کہ یہ استعمال حقوق کے مالک کی اجازت کے بغیر ہے۔"))}"></textarea></label></div>
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">
        ${esc(tt("Submit report", "رپورٹ جمع کرائیں"))}</button></div>
      <p class="fn-meta" id="p27b-report-msg" role="status"></p></form>`
      : `<p class="note">${esc(tt("Log in to report copyright, download from your library, or request a refund.",
          "کاپی رائٹ رپورٹ، ڈاؤن لوڈ یا ریفنڈ کے لیے لاگ اِن کریں۔"))}
         <a href="/login">${esc(tt("Log in", "لاگ اِن"))}</a></p>`}
    </article>`);
    el.querySelectorAll("[data-p27b-download]").forEach((b) =>
      b.addEventListener("click", async () => {
        const msg = el.querySelector(`[data-p27b-msg="${CSS.escape(b.dataset.p27bDownload)}"]`);
        b.disabled = true;
        try {
          const out = await rpc("tuvio_download_resource",
            { p_resource_id: b.dataset.p27bDownload });
          if (out?.granted && out.file_path) {
            const { data } = await db().storage.from("tuvio-resources")
              .createSignedUrl(out.file_path, out.signed_url_seconds || 300);
            if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener");
            if (msg) msg.textContent = tt("Entitlement re-checked; download opened (link valid 5 minutes).",
              "اہلیت دوبارہ جانچی گئی؛ ڈاؤن لوڈ کھل گیا (لنک 5 منٹ)۔");
          } else if (msg) msg.textContent = out?.note || out?.reason || "";
        } catch (e) { if (msg) msg.innerHTML = errHtml(e); }
        b.disabled = false;
      }));
    el.querySelectorAll("[data-p27b-refund]").forEach((b) =>
      b.addEventListener("click", async () => {
        const msg = el.querySelector(`[data-p27b-msg="${CSS.escape(b.dataset.p27bRefund)}"]`);
        const reason = window.prompt(tt("Refund reason (recorded only; no money was taken while payments are OFF):",
          "ریفنڈ کی وجہ (صرف ریکارڈ؛ ادائیگیاں بند ہیں):"));
        if (!reason) return;
        try {
          const out = await rpc("tuvio_request_resource_refund",
            { p_resource_id: b.dataset.p27bRefund, p_reason: reason });
          if (msg) msg.textContent = out?.note || out?.status || "";
        } catch (e) { if (msg) msg.innerHTML = errHtml(e); }
      }));
    el.querySelector("#p27b-report")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const msg = el.querySelector("#p27b-report-msg");
      try {
        const out = await rpc("tuvio_report_resource_copyright", {
          p_resource_id: f.get("resourceId"), p_claim_type: f.get("claimType"),
          p_claimant_name: f.get("claimantName"),
          p_contact_email: f.get("contactEmail") || null,
          p_work_description: f.get("workDescription"),
          p_evidence_url: f.get("evidenceUrl") || null,
          p_statement: f.get("statement") });
        if (msg) msg.textContent = out?.note || out?.status || "";
      } catch (err) { if (msg) msg.innerHTML = errHtml(err); }
    });
  }

  /* ---------- admin queue ---------- */
  async function mountAdminQueue(el) {
    if (!["admin", "super_admin"].includes(role())) {
      el.innerHTML = `<p class="note">${esc(tt("This page is for another role", "یہ صفحہ دوسرے کردار کے لیے ہے"))}</p>`;
      return;
    }
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const [queue, refunds, cfg] = await Promise.all([
        rpc("tuvio_admin_takedown_queue", {}),
        rpc("tuvio_admin_resource_refund_queue", {}),
        rpc("tuvio_resource_royalty_config", {})]);
      el.innerHTML = `<p class="note">${esc(tt(
        "Suspend removes the resource from the store and blocks entitled downloads; restore re-approves it. Decisions need a reason and are audit-logged; seller and reporter are notified. Refund execution is refused while payments are OFF.",
        "معطلی وسیلہ اسٹور سے ہٹاتی اور ڈاؤن لوڈ روکتی ہے؛ بحالی دوبارہ منظور کرتی ہے۔ فیصلے کے لیے وجہ لازمی اور آڈٹ درج ہوتا ہے۔ ادائیگیاں بند ہونے پر ریفنڈ عمل مسترد ہے۔"))}</p>
      <div class="form-card"><h3>${esc(tt("Seller royalty percent", "فروخت کنندہ رائلٹی فیصد"))}</h3>
        <form id="p27b-royalty"><div class="form-grid">
          <div class="field"><label>${esc(tt("Seller percent (0–100, record-only)", "فروخت کنندہ فیصد (0–100، صرف ریکارڈ)"))}
            <input name="percent" type="number" min="0" max="100" step="any"
              value="${esc(cfg?.seller_percent)}" required></label></div>
        </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">
          ${esc(tt("Save percent", "فیصد محفوظ کریں"))}</button></div>
        <p class="fn-meta" role="status"></p></form></div>
      <h3 style="margin-top:28px">${esc(tt("Takedown reports", "ٹیک ڈاؤن رپورٹس"))}</h3>
      ${(queue || []).length ? queue.map(takedownRowHtml).join("")
        : `<div class="empty"><h3>${esc(tt("No takedown reports", "کوئی ٹیک ڈاؤن رپورٹ نہیں"))}</h3></div>`}
      <h3 style="margin-top:28px">${esc(tt("Refund requests (record-only)", "ریفنڈ درخواستیں (صرف ریکارڈ)"))}</h3>
      ${(refunds || []).length ? refunds.map(refundRowHtml).join("")
        : `<div class="empty"><h3>${esc(tt("No refund requests", "کوئی ریفنڈ درخواست نہیں"))}</h3></div>`}`;
      const wire = (selector, fn) => el.querySelectorAll(selector).forEach((form) =>
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const f = new FormData(form);
          const msg = form.querySelector("[role=status]");
          try { await fn(form, f); if (typeof render === "function") render(false); }
          catch (err) { if (msg) msg.innerHTML = errHtml(err); }
        }));
      wire("[data-p27b-takedown]", (form, f) => rpc("tuvio_admin_review_takedown", {
        p_report_id: form.dataset.p27bTakedown, p_decision: f.get("decision"),
        p_reason: f.get("reason") || null }));
      wire("[data-p27b-refund-review]", (form, f) =>
        rpc("tuvio_admin_review_resource_refund", {
          p_request_id: form.dataset.p27bRefundReview,
          p_decision: f.get("decision"), p_reason: f.get("reason") || null }));
      wire("#p27b-royalty", (form, f) => rpc("tuvio_admin_set_resource_royalty",
        { p_seller_percent: Number(f.get("percent")) }));
    } catch (e) { el.innerHTML = errHtml(e); }
  }

  const P27B = {
    "admin/resource-takedowns": [tt("Resource takedowns & refunds", "وسیلہ ٹیک ڈاؤن اور ریفنڈ"),
      tt("Copyright reports, suspend/restore with reason, refund-request records and the royalty percent. Payments OFF: record-only, no money moves.",
         "کاپی رائٹ رپورٹس، وجہ کے ساتھ معطلی/بحالی، ریفنڈ ریکارڈ اور رائلٹی فیصد۔ ادائیگیاں بند: صرف ریکارڈ۔"),
      mountAdminQueue]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P27B).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p27bWrapped) {
    window.TuvioFunctional.__p27bWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      const el = document.querySelector("#fn-main");
      if (el && page === "resources") {
        try { await mountResourcesExtra(el); } catch (e) { /* store above still works */ }
      }
      if (el && P27B[page]) {
        try { await P27B[page][2](el); } catch (e) { el.innerHTML = errHtml(e); }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !myId() || !["admin", "super_admin"].includes(role())) return;
    if (nav.querySelector('a[href="/admin/resource-takedowns"]')) return;
    const a = document.createElement("a");
    a.href = "/admin/resource-takedowns";
    a.textContent = tt("Resource takedowns", "وسیلہ ٹیک ڈاؤن");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p27bT);
      window.__p27bT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function"
        && (P27B[startPage] || startPage === "resources")) render(false);
  }
  const api = { CLAIM_TYPES, takedownStatus, royaltyLine, libraryRowHtml,
    takedownRowHtml, refundRowHtml, routes: Object.keys(P27B),
    extendsPages: ["resources"],
    rpcs: ["tuvio_resource_royalty_config", "tuvio_admin_set_resource_royalty",
      "tuvio_my_resource_royalties", "tuvio_download_resource",
      "tuvio_report_resource_copyright", "tuvio_admin_takedown_queue",
      "tuvio_admin_review_takedown", "tuvio_request_resource_refund",
      "tuvio_admin_review_resource_refund", "tuvio_admin_resource_refund_queue",
      "tuvio_public_resources"] };
  if (typeof window !== "undefined") window.LerestaPhase27B = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
