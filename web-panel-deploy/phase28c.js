"use strict";
/* Phase 28C (2026-12-17): resource counter-notice + repeat-infringer
   policy (migration 0093, row122 remainder from 27B/0090). Seller page
   /resources/counter-notices: eligible suspended resources, counter-
   notice form (ground + statement + 1-5 evidence refs), one appeal
   after an uphold, strike history. Admin: /admin/resource-counter-
   notices plus an extension panel appended to the existing
   /admin/resource-takedowns queue (uphold/restore with reason, draft
   policy numbers, SLA escalation button, strikes). The resource stays
   suspended/blocked during counter-notice and appeal review. This is
   a DRAFT operational policy (owner/legal approval pending), not
   legal advice. Payments OFF; no buy/charge button. Leresta
   independent marketplace; HAMNA separate/unlinked. Coordinator wires
   the script tag AFTER phase27b.js -- see README-patch.md. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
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

  const GROUNDS = ["own_work", "licensed", "public_domain",
    "mistaken_identity", "fair_use_claim", "other"];
  const groundLabel = (g) => ({
    own_work: tt("My own original work", "میرا اپنا اصل کام"),
    licensed: tt("I have a licence/permission", "میرے پاس لائسنس/اجازت ہے"),
    public_domain: tt("Public domain", "پبلک ڈومین"),
    mistaken_identity: tt("Mistaken identity / wrong resource", "غلط شناخت / غلط وسیلہ"),
    fair_use_claim: tt("Fair-use claim (admin decides)", "منصفانہ استعمال کا دعویٰ (فیصلہ ایڈمن کا)"),
    other: tt("Other", "دیگر")
  }[g] || String(g || ""));
  const noticeStatus = (s) => ({
    submitted: tt("Submitted — resource stays blocked", "جمع — وسیلہ بند رہے گا"),
    under_review: tt("Under review — resource stays blocked", "جائزے میں — وسیلہ بند رہے گا"),
    upheld: tt("Upheld — takedown stands", "برقرار — ٹیک ڈاؤن قائم"),
    restored: tt("Restored", "بحال")
  }[s] || String(s || ""));
  const draftNote = (policy) => `<p class="note">${esc(tt(
    "Draft policy (owner/legal approval pending) — an operational process, not legal advice. "
    + `Counter-notice/appeal window ${policy?.counter_notice_window_days ?? 14} days; `
    + `admin review SLA ${policy?.admin_review_sla_hours ?? 72} hours; `
    + `warning at ${policy?.warning_strikes ?? 2} strikes, account suspension at `
    + `${policy?.suspension_strikes ?? 3} upheld takedowns within `
    + `${policy?.strike_window_days ?? 365} days. The resource stays suspended and `
    + "blocked during counter-notice and appeal review.",
    "مسودہ پالیسی (مالک/قانونی منظوری باقی) — عملی طریقہ کار ہے، قانونی مشورہ نہیں۔ "
    + "جائزے کے دوران وسیلہ معطل اور بند رہے گا۔"))}</p>`;
  const evidenceList = (refs) => (refs || []).map((r) =>
    /^https:\/\//i.test(r)
      ? `<a href="${esc(r)}" target="_blank" rel="noopener noreferrer">${esc(r)}</a>`
      : esc(r)).join(" · ");

  function eligibleRowHtml(e) {
    return `<div class="list-card"><h4>${esc(e.title)}
      <span class="status-pill">${esc(tt("suspended", "معطل"))}</span></h4>
      <p class="fn-meta">${esc(e.claim_type)} · ${esc(tt("suspended", "معطل"))} ${esc(when(e.suspended_at))}
        · ${esc(tt("counter-notice deadline", "جوابی نوٹس کی آخری تاریخ"))} ${esc(when(e.counter_notice_deadline))}
        ${e.window_open ? "" : ` · <b>${esc(tt("window closed — contact support", "مدت ختم — سپورٹ سے رابطہ کریں"))}</b>`}</p>
      ${e.admin_reason ? `<p>${esc(e.admin_reason)}</p>` : ""}
      ${e.window_open ? `<form data-p28c-counter="${esc(e.report_id)}">
        <div class="form-grid">
          <div class="field"><label>${esc(tt("Ground", "بنیاد"))}
            <select name="ground" required>${GROUNDS.map((g) =>
              `<option value="${g}">${esc(groundLabel(g))}</option>`).join("")}</select></label></div>
          <div class="field"><label>${esc(tt("Statement (why the takedown is wrong)", "بیان (ٹیک ڈاؤن کیوں غلط ہے)"))}
            <textarea name="statement" required minlength="10" maxlength="4000" rows="3"></textarea></label></div>
          <div class="field"><label>${esc(tt("Evidence references (1–5, one per line: links or document references)", "ثبوت کے حوالے (1–5، ہر سطر میں ایک)"))}
            <textarea name="evidence" required rows="3" placeholder="https://…"></textarea></label></div>
        </div>
        <div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">
          ${esc(tt("File counter-notice", "جوابی نوٹس جمع کریں"))}</button></div>
        <p class="fn-meta" role="status"></p></form>` : ""}
    </div>`;
  }

  function noticeRowHtml(c) {
    return `<div class="list-card"><h4>${esc(c.title)}
      <span class="status-pill">${esc(c.kind === "appeal"
        ? tt("appeal", "اپیل") : tt("counter-notice", "جوابی نوٹس"))}</span>
      <span class="status-pill">${esc(noticeStatus(c.status))}</span>
      <span class="status-pill">${esc(c.resource_status)}</span></h4>
      <p class="fn-meta">${esc(groundLabel(c.ground))} · ${esc(when(c.created_at))}
        · ${esc(tt("admin SLA due", "ایڈمن جائزہ آخری وقت"))} ${esc(when(c.sla_due_at))}
        ${c.escalation_level ? ` · ${esc(tt("escalated", "ایسکلیٹ"))} ×${esc(c.escalation_level)}` : ""}</p>
      <p>${esc(c.statement)}</p>
      <p class="fn-meta">${evidenceList(c.evidence_refs)}</p>
      ${c.admin_reason ? `<p>${esc(tt("Admin reason", "ایڈمن وجہ"))}: ${esc(c.admin_reason)}</p>` : ""}
      ${c.can_appeal ? `<form data-p28c-appeal="${esc(c.id)}">
        <div class="form-grid">
          <div class="field"><label>${esc(tt("Appeal statement (one appeal only; deadline", "اپیل بیان (صرف ایک اپیل؛ آخری تاریخ"))} ${esc(when(c.appeal_deadline))})
            <textarea name="statement" required minlength="10" maxlength="4000" rows="3"></textarea></label></div>
          <div class="field"><label>${esc(tt("Evidence references (1–5, one per line)", "ثبوت کے حوالے (1–5، ہر سطر میں ایک)"))}
            <textarea name="evidence" required rows="2" placeholder="https://…"></textarea></label></div>
        </div>
        <div class="form-actions"><button class="btn btn-outline btn-sm" type="submit">
          ${esc(tt("Appeal once", "ایک بار اپیل کریں"))}</button></div>
        <p class="fn-meta" role="status"></p></form>` : ""}
    </div>`;
  }

  function strikeRowHtml(s, admin) {
    return `<div class="list-card"><h4>${esc(s.title)}
      <span class="status-pill">${esc(s.status)}</span></h4>
      <p class="fn-meta">${admin && s.seller_name ? `${esc(s.seller_name)} · ` : ""}${esc(when(s.created_at))}
        ${s.active_strikes !== undefined && s.active_strikes !== null
          ? ` · ${esc(tt("active strikes", "فعال اسٹرائکس"))}: ${esc(s.active_strikes)}` : ""}
        ${s.voided_at ? ` · ${esc(tt("voided", "منسوخ"))} ${esc(when(s.voided_at))}` : ""}</p>
      ${s.reason ? `<p>${esc(s.reason)}</p>` : ""}
      ${s.void_reason ? `<p class="fn-meta">${esc(tt("Void reason", "منسوخی وجہ"))}: ${esc(s.void_reason)}</p>` : ""}
    </div>`;
  }

  function adminNoticeRowHtml(c) {
    const open = ["submitted", "under_review"].includes(c.status);
    return `<div class="list-card"><h4>${esc(c.title)}
      <span class="status-pill">${esc(c.kind)}</span>
      <span class="status-pill">${esc(noticeStatus(c.status))}</span>
      <span class="status-pill">${esc(c.resource_status)}</span>
      ${c.sla_overdue ? `<span class="status-pill">${esc(tt("SLA overdue", "SLA ختم"))}</span>` : ""}</h4>
      <p class="fn-meta">${esc(tt("seller", "فروخت کنندہ"))}: ${esc(c.seller_name || "")}
        · ${esc(c.claim_type)} · ${esc(groundLabel(c.ground))} · ${esc(when(c.created_at))}
        · ${esc(tt("SLA due", "SLA آخری وقت"))} ${esc(when(c.sla_due_at))}
        ${c.escalation_level ? ` · ${esc(tt("escalated", "ایسکلیٹ"))} ×${esc(c.escalation_level)}` : ""}</p>
      <p>${esc(c.statement)}</p>
      <p class="fn-meta">${evidenceList(c.evidence_refs)}</p>
      ${c.admin_reason ? `<p>${esc(tt("Admin reason", "ایڈمن وجہ"))}: ${esc(c.admin_reason)}</p>` : ""}
      ${open ? `<form data-p28c-review="${esc(c.id)}"><div class="form-grid">
        <div class="field"><label>${esc(tt("Decision", "فیصلہ"))}
          <select name="decision">
            <option value="under_review">${esc(tt("Under review", "جائزے میں"))}</option>
            <option value="uphold">${esc(tt("Uphold takedown (stays suspended)", "ٹیک ڈاؤن برقرار (معطل رہے گا)"))}</option>
            <option value="restore">${esc(tt("Restore resource (strike voided)", "وسیلہ بحال (اسٹرائک منسوخ)"))}</option>
          </select></label></div>
        <div class="field"><label>${esc(tt("Reason (required for uphold/restore)", "وجہ (برقرار/بحالی کے لیے لازمی)"))}
          <input name="reason" maxlength="2000"></label></div>
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">
        ${esc(tt("Apply decision", "فیصلہ لاگو کریں"))}</button></div>
      <p class="fn-meta" role="status"></p></form>` : ""}
    </div>`;
  }

  const parseRefs = (v) => String(v || "").split(/\r?\n/).map((x) => x.trim())
    .filter(Boolean).slice(0, 5);
  const wire = (el, selector, fn) => el.querySelectorAll(selector).forEach((form) =>
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const msg = form.querySelector("[role=status]");
      try { await fn(form, f); if (typeof render === "function") render(false); }
      catch (err) { if (msg) msg.innerHTML = errHtml(err); }
    }));

  /* ---------- seller page ---------- */
  async function mountSeller(el) {
    if (!myId()) {
      el.innerHTML = `<p class="note">${esc(tt(
        "Log in as the resource seller to file a counter-notice or appeal.",
        "جوابی نوٹس یا اپیل کے لیے فروخت کنندہ کے طور پر لاگ اِن کریں۔"))}
        <a href="/login">${esc(tt("Log in", "لاگ اِن"))}</a></p>`;
      return;
    }
    el.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
    try {
      const data = await rpc("tuvio_my_counter_notices", {});
      el.innerHTML = `${draftNote(data?.policy)}
      <p class="note">${esc(tt("Active repeat-infringer strikes", "فعال اسٹرائکس"))}:
        <b>${esc(data?.active_strikes ?? 0)}</b></p>
      <h3>${esc(tt("Suspended resources you can counter-notice", "معطل وسائل جن پر جوابی نوٹس دے سکتے ہیں"))}</h3>
      ${(data?.eligible || []).length ? data.eligible.map(eligibleRowHtml).join("")
        : `<div class="empty"><h3>${esc(tt("No suspended resource awaiting a counter-notice", "کوئی معطل وسیلہ جوابی نوٹس کا منتظر نہیں"))}</h3></div>`}
      <h3 style="margin-top:28px">${esc(tt("Your counter-notices & appeals", "آپ کے جوابی نوٹس اور اپیلیں"))}</h3>
      ${(data?.notices || []).length ? data.notices.map(noticeRowHtml).join("")
        : `<div class="empty"><h3>${esc(tt("None yet", "ابھی کوئی نہیں"))}</h3></div>`}
      <h3 style="margin-top:28px">${esc(tt("Strike history", "اسٹرائک تاریخ"))}</h3>
      ${(data?.strikes || []).length ? data.strikes.map((s) => strikeRowHtml(s, false)).join("")
        : `<div class="empty"><h3>${esc(tt("No strikes", "کوئی اسٹرائک نہیں"))}</h3></div>`}`;
      wire(el, "[data-p28c-counter]", (form, f) =>
        rpc("tuvio_file_resource_counter_notice", {
          p_report_id: form.dataset.p28cCounter, p_ground: f.get("ground"),
          p_statement: f.get("statement"),
          p_evidence_refs: parseRefs(f.get("evidence")) }));
      wire(el, "[data-p28c-appeal]", (form, f) =>
        rpc("tuvio_appeal_resource_counter_notice", {
          p_counter_notice_id: form.dataset.p28cAppeal,
          p_statement: f.get("statement"),
          p_evidence_refs: parseRefs(f.get("evidence")) }));
    } catch (e) { el.innerHTML = errHtml(e); }
  }

  /* ---------- admin queue (own route + takedown-queue extension) ---------- */
  const POLICY_FIELDS = ["counter_notice_window_days", "admin_review_sla_hours",
    "escalation_repeat_hours", "warning_strikes", "suspension_strikes",
    "suspension_days", "strike_window_days"];
  function adminPanelHtml(data) {
    const p = data?.policy || {};
    return `<div id="p28c-admin-panel">
      <h3 style="margin-top:28px">${esc(tt("Counter-notices & appeals", "جوابی نوٹس اور اپیلیں"))}</h3>
      ${draftNote(p)}
      ${(data?.notices || []).length ? data.notices.map(adminNoticeRowHtml).join("")
        : `<div class="empty"><h3>${esc(tt("No counter-notices", "کوئی جوابی نوٹس نہیں"))}</h3></div>`}
      <h3 style="margin-top:28px">${esc(tt("Overdue takedown SLAs", "زائد المیعاد ٹیک ڈاؤن SLA"))}</h3>
      ${(data?.overdue_takedowns || []).length
        ? data.overdue_takedowns.map((o) => `<div class="list-card"><h4>${esc(o.title)}
            <span class="status-pill">${esc(o.status)}</span></h4>
            <p class="fn-meta">${esc(tt("SLA due", "SLA آخری وقت"))} ${esc(when(o.sla_due_at))}
              · ${esc(tt("escalated", "ایسکلیٹ"))} ×${esc(o.escalation_level)}</p></div>`).join("")
        : `<div class="empty"><h3>${esc(tt("None overdue", "کوئی زائد المیعاد نہیں"))}</h3></div>`}
      <form id="p28c-escalate"><div class="form-actions">
        <button class="btn btn-outline btn-sm" type="submit">
          ${esc(tt("Escalate overdue SLAs now", "زائد المیعاد SLA ابھی ایسکلیٹ کریں"))}</button></div>
        <p class="fn-meta" role="status"></p></form>
      <h3 style="margin-top:28px">${esc(tt("Repeat-infringer strikes", "بار بار خلاف ورزی اسٹرائکس"))}</h3>
      ${(data?.strikes || []).length ? data.strikes.map((s) => strikeRowHtml(s, true)).join("")
        : `<div class="empty"><h3>${esc(tt("No strikes", "کوئی اسٹرائک نہیں"))}</h3></div>`}
      <div class="form-card"><h3>${esc(tt("Draft policy numbers (admin-changeable)", "مسودہ پالیسی اعداد (ایڈمن بدل سکتا ہے)"))}</h3>
        <form id="p28c-policy"><div class="form-grid">
          ${POLICY_FIELDS.map((k) => `<div class="field"><label>${esc(k)}
            <input name="${k}" type="number" min="1" max="3650" step="1"
              value="${esc(p[k] ?? "")}" required></label></div>`).join("")}
        </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">
          ${esc(tt("Save policy numbers", "پالیسی اعداد محفوظ کریں"))}</button></div>
        <p class="fn-meta" role="status"></p></form></div>
    </div>`;
  }
  async function mountAdmin(el, append) {
    if (!["admin", "super_admin"].includes(role())) {
      if (!append) el.innerHTML = `<p class="note">${esc(tt(
        "This page is for another role", "یہ صفحہ دوسرے کردار کے لیے ہے"))}</p>`;
      return;
    }
    if (append && el.querySelector("#p28c-admin-panel")) return;
    try {
      const data = await rpc("tuvio_admin_counter_notice_queue", {});
      if (append) el.insertAdjacentHTML("beforeend", adminPanelHtml(data));
      else el.innerHTML = adminPanelHtml(data);
      const panel = el.querySelector("#p28c-admin-panel");
      wire(panel, "[data-p28c-review]", (form, f) =>
        rpc("tuvio_admin_review_counter_notice", {
          p_counter_notice_id: form.dataset.p28cReview,
          p_decision: f.get("decision"), p_reason: f.get("reason") || null }));
      wire(panel, "#p28c-escalate", async (form) => {
        const out = await rpc("tuvio_admin_escalate_resource_sla", {});
        const msg = form.querySelector("[role=status]");
        if (msg) msg.textContent = tt(
          `Escalated ${out?.takedowns_escalated ?? 0} takedown(s), ${out?.counter_notices_escalated ?? 0} counter-notice(s).`,
          "ایسکلیشن مکمل۔");
      });
      wire(panel, "#p28c-policy", (form, f) => {
        const patch = {};
        POLICY_FIELDS.forEach((k) => { patch[k] = Number(f.get(k)); });
        return rpc("tuvio_admin_set_resource_ip_policy", { p_patch: patch });
      });
    } catch (e) {
      if (append) el.insertAdjacentHTML("beforeend", errHtml(e));
      else el.innerHTML = errHtml(e);
    }
  }

  const P28C = {
    "resources/counter-notices": [tt("Counter-notices & appeals", "جوابی نوٹس اور اپیلیں"),
      tt("Challenge a resource takedown with a counter-notice and evidence; one appeal if upheld. The resource stays blocked during review. Draft policy, not legal advice.",
         "ثبوت کے ساتھ ٹیک ڈاؤن کو چیلنج کریں؛ برقرار رہنے پر ایک اپیل۔ جائزے کے دوران وسیلہ بند رہے گا۔ مسودہ پالیسی، قانونی مشورہ نہیں۔"),
      (el) => mountSeller(el)],
    "admin/resource-counter-notices": [tt("Resource counter-notices", "وسیلہ جوابی نوٹس"),
      tt("Counter-notice/appeal queue, repeat-infringer strikes, SLA escalation and draft policy numbers.",
         "جوابی نوٹس/اپیل قطار، اسٹرائکس، SLA ایسکلیشن اور مسودہ پالیسی اعداد۔"),
      (el) => mountAdmin(el, false)]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P28C).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p28cWrapped) {
    window.TuvioFunctional.__p28cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      const el = document.querySelector("#fn-main");
      if (el && P28C[page]) {
        try { await P28C[page][2](el); } catch (e) { el.innerHTML = errHtml(e); }
      }
      // Admin queue extension: append below the 27B takedown queue.
      if (el && page === "admin/resource-takedowns") {
        try { await mountAdmin(el, true); } catch (e) { /* queue above still works */ }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !myId()) return;
    const add = (href, label) => {
      if (nav.querySelector(`a[href="${href}"]`)) return;
      const a = document.createElement("a");
      a.href = href; a.textContent = label; nav.appendChild(a);
    };
    add("/resources/counter-notices", tt("Counter-notices", "جوابی نوٹس"));
    if (["admin", "super_admin"].includes(role())) {
      add("/admin/resource-counter-notices",
        tt("Counter-notice queue", "جوابی نوٹس قطار"));
    }
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p28cT);
      window.__p28cT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function"
        && (P28C[startPage] || startPage === "admin/resource-takedowns")) render(false);
  }
  const api = { GROUNDS, POLICY_FIELDS, groundLabel, noticeStatus, draftNote,
    eligibleRowHtml, noticeRowHtml, strikeRowHtml, adminNoticeRowHtml,
    adminPanelHtml, parseRefs, routes: Object.keys(P28C),
    extendsPages: ["admin/resource-takedowns"],
    rpcs: ["tuvio_my_counter_notices", "tuvio_file_resource_counter_notice",
      "tuvio_appeal_resource_counter_notice",
      "tuvio_admin_counter_notice_queue", "tuvio_admin_review_counter_notice",
      "tuvio_admin_escalate_resource_sla", "tuvio_admin_set_resource_ip_policy",
      "tuvio_resource_ip_policy"] };
  if (typeof window !== "undefined") window.LerestaPhase28C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
