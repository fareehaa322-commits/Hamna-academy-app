"use strict";
/* Phase 31A (2026-12-17): dedicated Leresta HR + Finance staff homes
   (migration 0100), routes /hr + /finance. Platform staff scopes
   (hr/finance) are assigned only by admin/super_admin with a reason
   and audit; no real user was granted a scope by this slice. HR sees
   hiring/interview/coordinator/replacement/attendance-exception/
   tutor-onboarding queues and can decide replacements + resolve
   attendance disputes, but cannot read or mutate settlement/finance.
   Finance sees approvals/ledger/reconciliation/payout-request queues
   and can prepare (maker) proposals; checking needs a second
   approver with finance_check permission or admin, and Finance
   cannot grant roles/scopes. CEO sees aggregate counts only.
   Payments/home-tuition/verification-fee OFF, money_moved=false,
   payout setup_required. Leresta independent; HAMNA separate/
   unlinked, Quran only a subject. Coordinator wires the script tag
   after the phase30 tags — README-patch.md. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"]/g,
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
  const role = () => state().profile?.role;
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt(
    "That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const kv = (obj) => Object.entries(obj || {})
    .map(([k, v]) => `${esc(k)}: <b>${esc(typeof v === "object" ? JSON.stringify(v) : v)}</b>`)
    .join(" · ") || tt("— (no data)", "— (ڈیٹا نہیں)");
  const countsHtml = (counts) => `<div class="card"><h3>${esc(tt(
    "Queue counts (real records only)", "قطار کے اعداد"))}</h3>
    ${Object.entries(counts || {}).map(([k, v]) =>
      `<p>${esc(k)}: ${typeof v === "object" ? kv(v) : `<b>${esc(v)}</b>`}</p>`).join("")}
    </div>`;
  const flagsHtml = (f) => !f ? "" : `<p class="note">${esc(tt(
    "Payments", "ادائیگیاں"))}: <b>${f.payments_enabled ? "on" : "off"}</b>
    · ${esc(tt("Home tuition", "گھر ٹیوشن"))}: <b>${f.home_tuition_enabled ? "on" : "off"}</b>
    · ${esc(tt("Verification fee", "تصدیق فیس"))}: <b>${f.verification_fee_enabled ? "on" : "off"}</b>
    · money_moved=<b>false</b>
    · ${esc(tt("Payout", "ادائیگی"))}: <b>${esc(f.payout_status || "setup_required")}</b></p>`;
  const rowsHtml = (title, rows, fmt) => `<div class="card"><h3>${esc(title)}</h3>
    ${(rows || []).length
      ? (rows || []).map(fmt).join("")
      : `<p class="fn-meta">${esc(tt("— (no data)", "— (ڈیٹا نہیں)"))}</p>`}
    </div>`;
  const line = (parts) => `<p>${parts.filter(Boolean).join(" · ")}</p>`;

  function scopeAdminHtml(scope, list) {
    if (!list || list.access !== "admin") return "";
    const mine = (list.scopes || []).filter((s) => s.scope === scope);
    return `<div class="card"><h3>${esc(tt(
      "Staff scope assignment (admin only, audited)",
      "اسٹاف اسکوپ (صرف admin)"))}</h3>
      <p class="fn-meta">${esc(tt(
        "Only admin/super_admin can grant or revoke this scope. HR/finance holders and the CEO cannot grant roles. A reason is required and every change is audit-logged.",
        "صرف admin اسکوپ دے یا واپس لے سکتا ہے۔"))}</p>
      ${mine.map((s) => line([
        `<b>${esc(s.display_name || "")}</b> (${esc(s.role || "")})`,
        esc(s.status),
        s.status === "active"
          ? `<button type="button" data-scope-revoke="${esc(s.user_id)}">${esc(tt("Revoke", "واپس لیں"))}</button>`
          : ""])).join("")
        || `<p class="fn-meta">${esc(tt("No one holds this scope yet.", "ابھی کوئی نہیں۔"))}</p>`}
      <label>${esc(tt("User ID to grant", "صارف ID"))}
        <input id="p31a-grant-user" maxlength="64" dir="ltr"></label>
      <label>${esc(tt("Reason (required)", "وجہ (لازمی)"))}
        <input id="p31a-grant-reason" maxlength="300"></label>
      <button type="button" data-scope-grant>${esc(tt("Grant scope", "اسکوپ دیں"))}</button>
      </div>`;
  }

  function hrHtml(d, scopeList) {
    let h = flagsHtml(d.flags) + countsHtml(d.counts);
    if (d.aggregate_only) {
      return h + `<p class="note">${esc(tt(
        "Aggregate only: the CEO view shows counts, never names or queue rows.",
        "صرف مجموعی اعداد۔"))}</p>`;
    }
    h += scopeAdminHtml("hr", scopeList);
    h += rowsHtml(tt("Hiring (recent offers)", "بھرتی"), d.hiring_recent, (r) => line([
      `<b>${esc(r.tutor_name || "")}</b>`, esc(r.subject_text || ""),
      esc(r.hiring_stage || ""), esc(r.offer_status || ""),
      esc(String(r.created_at || "").slice(0, 10))]));
    h += rowsHtml(tt("Interviews", "انٹرویو"), d.interviews_recent, (r) => line([
      `<b>${esc(r.tutor_name || "")}</b>`, esc(r.employer_name || ""),
      esc(r.status || ""), esc(String(r.scheduled_at || "").slice(0, 16).replace("T", " ")),
      esc(r.timezone || "")]));
    h += rowsHtml(tt("Coordinator assignments", "کوآرڈینیٹر"), d.coordinator_recent, (r) => line([
      `<b>${esc(r.tutor_name || "")}</b>`, esc(r.learner_name || ""),
      esc(r.subject_text || ""), esc(r.status || ""), esc(r.source_kind || "")]));
    h += rowsHtml(tt("Teacher replacements", "استاد تبدیلی"), d.replacements_recent, (r) => line([
      `<b>${esc(r.old_tutor_name || "")}</b> → ${esc(r.proposed_tutor_name || "—")}`,
      esc(r.status || ""), esc(r.reason || ""),
      r.status === "pending"
        ? `<button type="button" data-replacement-reject="${esc(r.request_id)}">${esc(tt("Reject", "رد کریں"))}</button>`
        : ""]));
    h += rowsHtml(tt("Attendance exceptions (open disputes)", "حاضری اعتراضات"),
      d.attendance_disputes, (r) => line([
        `<b>${esc(r.tutor_name || "")}</b>`, esc(r.learner_name || ""),
        esc(r.subject_text || ""), esc(r.attendance || ""),
        esc(r.dispute_reason || ""),
        `<button type="button" data-attendance-resolve="${esc(r.booking_id)}">${esc(tt("Resolve as present", "حاضر قرار دیں"))}</button>`]));
    h += rowsHtml(tt("Tutor onboarding", "ٹیوٹر آن بورڈنگ"), d.tutor_onboarding_recent, (r) => line([
      `<b>${esc(r.tutor_name || "")}</b>`, esc(r.approval_status || ""),
      `${esc(tt("identity", "شناخت"))}: ${esc(r.identity_check || "")}`,
      `${esc(tt("qualification", "قابلیت"))}: ${esc(r.qualification_check || "")}`]));
    h += `<p class="fn-meta">${esc(tt(
      "HR cannot read or change payments, settlements, ledger or payouts — the server refuses those queues for this scope.",
      "HR ادائیگی یا سیٹلمنٹ نہیں بدل سکتا۔"))}</p>`;
    return h;
  }

  function financeHtml(d, scopeList) {
    let h = flagsHtml(d.flags) + countsHtml(d.counts);
    if (d.aggregate_only) {
      return h + `<p class="note">${esc(tt(
        "Aggregate only: the CEO view shows counts, never names, amounts detail or queue rows.",
        "صرف مجموعی اعداد۔"))}</p>`;
    }
    const fa = d.finance_access || {};
    h += `<p class="note">${esc(tt("Your finance access", "آپ کی رسائی"))}:
      read=<b>${fa.read ? "yes" : "no"}</b> · prepare=<b>${fa.prepare ? "yes" : "no"}</b>
      · check=<b>${fa.check ? "yes" : "no"}</b> · execute=<b>${fa.execute ? "yes" : "no"}</b>
      · ${esc(tt("Record-only while payments are OFF; a second approver must check every proposal.",
        "ریکارڈ صرف؛ دوسرا منظور کنندہ لازم ہے۔"))}</p>`;
    h += scopeAdminHtml("finance", scopeList);
    if (fa.prepare) {
      h += `<div class="card"><h3>${esc(tt("Prepare a proposal (maker)", "تجویز تیار کریں"))}</h3>
        <label>${esc(tt("Kind", "قسم"))}
          <select id="p31a-kind"><option>refund</option><option>payout</option>
          <option>adjustment</option></select></label>
        <label>${esc(tt("Amount", "رقم"))}
          <input id="p31a-amount" inputmode="decimal" dir="ltr"></label>
        <label>${esc(tt("Currency (3 letters)", "کرنسی"))}
          <input id="p31a-currency" maxlength="3" value="USD" dir="ltr"></label>
        <label>${esc(tt("Reason (at least 10 characters)", "وجہ"))}
          <input id="p31a-reason" maxlength="500"></label>
        <button type="button" data-finance-prepare>${esc(tt("Submit for checking", "جانچ کے لیے بھیجیں"))}</button>
        </div>`;
    }
    h += rowsHtml(tt("Finance approvals (maker/checker)", "مالی منظوریاں"),
      d.approvals_recent, (r) => line([
        `<b>${esc(r.kind || "")}</b>`, esc(r.status || ""),
        `${esc(r.currency || "")} ${esc(r.amount ?? "")}`,
        `${esc(tt("maker", "تیار کنندہ"))}: ${esc(r.maker_name || "")}`,
        `${esc(tt("checker", "جانچ کنندہ"))}: ${esc(r.checker_name || "—")}`,
        fa.check && r.status === "pending"
          ? `<button type="button" data-finance-check="${esc(r.approval_id)}" data-approve="1">${esc(tt("Approve", "منظور"))}</button>
             <button type="button" data-finance-check="${esc(r.approval_id)}" data-approve="0">${esc(tt("Reject", "رد"))}</button>`
          : ""]));
    h += rowsHtml(tt("Ledger journals (record-only)", "لیجر"), d.ledger_recent, (r) => line([
      `<b>${esc(r.source_type || "")}</b>`, esc(r.currency || ""),
      `debit ${esc(r.total_debit_minor ?? "")}`, `credit ${esc(r.total_credit_minor ?? "")}`,
      `money_moved=${esc(r.money_moved)}`,
      esc(String(r.posted_at || "").slice(0, 10))]));
    h += rowsHtml(tt("Reconciliation exceptions", "مفاہمت"), d.reconciliation_recent, (r) => line([
      `<b>${esc(r.check_kind || "")}</b>`, esc(r.severity || ""), esc(r.status || ""),
      esc(r.entity_type || ""), esc(r.currency || ""),
      `expected ${esc(r.expected_minor ?? "—")}`, `actual ${esc(r.actual_minor ?? "—")}`]));
    h += rowsHtml(tt("Payout requests (setup required)", "ادائیگی درخواستیں"),
      d.payout_requests_recent, (r) => line([
        `<b>${esc(r.tutor_name || "")}</b>`,
        `${esc(r.currency || "")} ${esc(r.amount ?? "")}`, esc(r.status || ""),
        esc(r.payout_status || "setup_required")]));
    h += `<p class="fn-meta">${esc(tt(
      "Finance cannot grant roles or staff scopes, and cannot open the HR queues — the server refuses both for this scope.",
      "Finance رول نہیں دے سکتا۔"))}</p>`;
    return h;
  }

  function wireScopeAdmin(out, scope, load, fail, show) {
    out.querySelectorAll("[data-scope-grant]").forEach((b) =>
      b.addEventListener("click", async () => {
        try {
          show(await rpc("tuvio_staff_scope_assign", {
            p_user: out.querySelector("#p31a-grant-user")?.value?.trim(),
            p_scope: scope,
            p_reason: out.querySelector("#p31a-grant-reason")?.value?.trim() }));
          await load();
        } catch (e) { fail(e); }
      }));
    out.querySelectorAll("[data-scope-revoke]").forEach((b) =>
      b.addEventListener("click", async () => {
        const reason = window.prompt(tt("Revoke reason (required):", "وجہ:"));
        if (!reason) return;
        try {
          show(await rpc("tuvio_staff_scope_revoke", {
            p_user: b.getAttribute("data-scope-revoke"),
            p_scope: scope, p_reason: reason }));
          await load();
        } catch (e) { fail(e); }
      }));
  }

  function mount(scope) {
    return async (el) => {
      el.innerHTML = `<div id="p31a-out"><p class="lead">${esc(tt(
        "Loading…", "لوڈ ہو رہا ہے…"))}</p></div><p id="p31a-msg" role="status"></p>`;
      const out = el.querySelector("#p31a-out");
      const msg = el.querySelector("#p31a-msg");
      const show = (r) => { msg.textContent = JSON.stringify(r); };
      const fail = (e) => { msg.innerHTML = errHtml(e); };
      const load = async () => {
        try {
          const d = await rpc(scope === "hr"
            ? "tuvio_hr_overview" : "tuvio_finance_overview", { p_limit: 25 });
          let scopeList = null;
          if (d.can_grant_scopes) {
            try { scopeList = await rpc("tuvio_staff_scopes_list"); }
            catch { scopeList = null; }
          }
          out.innerHTML = scope === "hr" ? hrHtml(d, scopeList)
            : financeHtml(d, scopeList);
          wireScopeAdmin(out, scope, load, fail, show);
          out.querySelectorAll("[data-replacement-reject]").forEach((b) =>
            b.addEventListener("click", async () => {
              const note = window.prompt(tt("Decision note:", "نوٹ:"));
              if (note === null) return;
              try {
                show(await rpc("tuvio_decide_teacher_replacement", {
                  p_request_id: b.getAttribute("data-replacement-reject"),
                  p_approve: false, p_note: note || null }));
                await load();
              } catch (e) { fail(e); }
            }));
          out.querySelectorAll("[data-attendance-resolve]").forEach((b) =>
            b.addEventListener("click", async () => {
              try {
                show(await rpc("tuvio_resolve_attendance_dispute", {
                  p_booking_id: b.getAttribute("data-attendance-resolve"),
                  p_attendance: "present",
                  p_note: "Resolved from HR home" }));
                await load();
              } catch (e) { fail(e); }
            }));
          out.querySelectorAll("[data-finance-prepare]").forEach((b) =>
            b.addEventListener("click", async () => {
              try {
                show(await rpc("tuvio_finance_make_v2", {
                  p_kind: out.querySelector("#p31a-kind")?.value,
                  p_entity_id: "manual",
                  p_amount: Number(out.querySelector("#p31a-amount")?.value),
                  p_currency: out.querySelector("#p31a-currency")?.value?.trim(),
                  p_reason: out.querySelector("#p31a-reason")?.value?.trim() }));
                await load();
              } catch (e) { fail(e); }
            }));
          out.querySelectorAll("[data-finance-check]").forEach((b) =>
            b.addEventListener("click", async () => {
              const reason = window.prompt(tt("Decision reason (required):", "وجہ:"));
              if (!reason) return;
              try {
                show(await rpc("tuvio_finance_check_v2", {
                  p_id: b.getAttribute("data-finance-check"),
                  p_approve: b.getAttribute("data-approve") === "1",
                  p_decision_reason: reason }));
                await load();
              } catch (e) { fail(e); }
            }));
        } catch (e) {
          out.innerHTML = `<p class="note amber" role="alert"><b>${esc(tt(
            scope === "hr"
              ? "This HR home is for HR-scope staff and admins (CEO sees aggregates). The server refused this account:"
              : "This Finance home is for finance-scope staff and admins (CEO sees aggregates). The server refused this account:",
            "سرور نے اس اکاؤنٹ کو رد کیا:"))}</b> ${esc(e.message)}</p>`;
        }
      };
      await load();
    };
  }

  const P31A = {
    "hr": [tt("HR home", "HR ہوم"),
      tt("Recruitment, interviews, coordinator assignments, replacements and attendance exceptions. No payments or settlement access.",
         "بھرتی، انٹرویو، کوآرڈینیٹر، تبدیلی اور حاضری۔"),
      mount("hr")],
    "finance": [tt("Finance home", "فنانس ہوم"),
      tt("Maker/checker approvals, ledger, reconciliation and payout requests — record-only while payments are off.",
         "مالی منظوریاں، لیجر، مفاہمت اور ادائیگی درخواستیں۔"),
      mount("finance")]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P31A).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p31aWrapped) {
    window.TuvioFunctional.__p31aWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P31A[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P31A[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  let scopeCache = null, scopeAsked = false;
  async function refreshScopes() {
    if (scopeAsked || !state().user || !db()) return;
    scopeAsked = true;
    try { scopeCache = await rpc("tuvio_my_staff_scopes"); tick(); }
    catch { scopeCache = null; }
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    refreshScopes();
    const staff = ["admin", "super_admin", "ceo"].includes(role());
    const add = (href, label) => {
      if (!nav.querySelector(`a[href="${href}"]`)) {
        const a = document.createElement("a");
        a.href = href; a.textContent = label; nav.appendChild(a);
      }
    };
    if (staff || scopeCache?.hr) add("/hr", tt("HR", "HR"));
    if (staff || scopeCache?.finance) add("/finance", tt("Finance", "فنانس"));
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p31aT);
      window.__p31aT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P31A[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { hrHtml, financeHtml, scopeAdminHtml, countsHtml, flagsHtml,
    routes: Object.keys(P31A),
    rpcs: ["tuvio_hr_overview", "tuvio_finance_overview",
      "tuvio_my_staff_scopes", "tuvio_staff_scopes_list",
      "tuvio_staff_scope_assign", "tuvio_staff_scope_revoke",
      "tuvio_decide_teacher_replacement", "tuvio_resolve_attendance_dispute",
      "tuvio_finance_make_v2", "tuvio_finance_check_v2"] };
  if (typeof window !== "undefined") window.LerestaPhase31A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
