"use strict";
/* Phase 18A (2026-12-17): finance maker/checker (migration 0064,
   checklist rows 87/100, dual-approval part of 105/106).
   Route: /admin/finance-approvals (private; parent adds noindex).
   One finance person prepares a refund/payout/adjustment proposal
   (maker), a DIFFERENT finance person approves or rejects it
   (checker), then execution is recorded separately. Nobody can
   check or execute their own item — enforced in the database, not
   just hidden here. Payments are OFF: approval and execution are
   record-only, no provider is called and no money moves; balances
   cannot be edited from this page. Finance-scoped permissions:
   finance_read / finance_prepare / finance_check / finance_execute
   (admin/super_admin hold all; legacy payout_requests = read+prepare).
   Leresta independent marketplace; HAMNA separate/unlinked. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined" && window.TuvioFunctional?.state) || {};
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : ""; } catch { return String(iso || ""); } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || e)}</p>`;
  const okHtml = (m) => `<p class="note" role="status"><b>${esc(m)}</b></p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const card = (inner) => `<article class="card">${inner}</article>`;

  const kindLabel = (k) => esc({
    refund: tt("Refund", "رقم واپسی"), payout: tt("Payout", "ادائیگی (payout)"),
    adjustment: tt("Adjustment", "ایڈجسٹمنٹ") }[k] || k || "—");
  const statusLabel = (s) => esc({
    pending: tt("Pending — waiting for checker", "زیر التواء — checker کا انتظار"),
    approved: tt("Approved — not executed", "منظور — ابھی execute نہیں"),
    rejected: tt("Rejected", "مسترد"),
    executed_record_only: tt("Executed (record only)", "Execute شدہ (صرف ریکارڈ)") }[s] || s || "—");

  /* Pure renderers (node-testable). */
  function summaryHtml(data) {
    const counts = data?.counts_by_status || {};
    const totals = (data?.totals_by_status_currency || [])
      .map((x) => `${esc(x.currency)} ${esc(x.amount)} (${statusLabel(x.status)}, ${esc(x.n)})`)
      .join(" · ");
    const pay = (data?.payments_summary || [])
      .map((x) => `${esc(x.currency)} ${esc(x.gross)} ${esc(x.status)} (${esc(x.n)})`)
      .join(" · ") || esc(tt("no payments recorded", "کوئی ادائیگی درج نہیں"));
    const pr = data?.payout_requests_pending || {};
    return card(`<h2>${esc(tt("Finance summary (reconcile)", "مالی خلاصہ"))}</h2>
      <p>${esc(tt("Payments", "ادائیگیاں"))}: <b>${data?.payments_enabled ? "ON" : "OFF"}</b> ·
      ${esc(tt("Pending", "زیر التواء"))}: <b>${esc(counts.pending ?? 0)}</b> ·
      ${esc(tt("Approved", "منظور"))}: <b>${esc(counts.approved ?? 0)}</b> ·
      ${esc(tt("Rejected", "مسترد"))}: <b>${esc(counts.rejected ?? 0)}</b> ·
      ${esc(tt("Executed (record only)", "Execute (ریکارڈ)"))}: <b>${esc(counts.executed_record_only ?? 0)}</b></p>
      <p class="fn-meta">${esc(tt("Proposal totals", "تجاویز کا مجموعہ"))}: ${totals || "—"}</p>
      <p class="fn-meta">${esc(tt("Payments in system", "سسٹم میں ادائیگیاں"))}: ${pay} ·
      ${esc(tt("Payout requests waiting", "زیر التواء payout درخواستیں"))}: ${esc(pr.n ?? 0)}
      (${esc(pr.amount ?? 0)})</p>
      <p class="note">${esc(tt("Record-only while payments are OFF: preparing, approving and executing here moves no money and edits no balance. A second finance person must approve; nobody can check or execute their own proposal.",
        "ادائیگیاں بند ہونے پر یہ صرف ریکارڈ ہے: یہاں تیاری، منظوری اور execution سے کوئی رقم نہیں چلتی اور کوئی بیلنس نہیں بدلتا۔ دوسرے مالی فرد کی منظوری لازم ہے؛ کوئی اپنی تجویز خود منظور یا execute نہیں کر سکتا۔"))}</p>`);
  }

  function itemHtml(x, access) {
    const mine = !!x.mine;
    const canCheck = !!(access?.check && x.status === "pending" && !mine);
    const canExecute = !!(access?.execute && x.status === "approved" && !mine);
    const people = [
      `${tt("Maker", "Maker")}: ${esc(x.maker_name || x.maker_id || "—")}`,
      x.checker_id ? `${tt("Checker", "Checker")}: ${esc(x.checker_name || x.checker_id)}` : "",
      x.executed_by ? `${tt("Executed by", "Execute کرنے والا")}: ${esc(x.executed_by_name || x.executed_by)}` : "",
      x.beneficiary_id ? `${tt("Beneficiary", "وصول کنندہ")}: ${esc(x.beneficiary_name || x.beneficiary_id)}` : ""
    ].filter(Boolean).join(" · ");
    return `<div class="list-card" data-fin-item="${esc(x.id)}">
      <b>${kindLabel(x.kind)}</b> <span class="pill">${statusLabel(x.status)}</span>
      <span class="fn-meta">${esc(x.currency)} ${esc(x.amount)} ·
      ${esc(x.reference_type || "")} ${esc(x.entity_id || "")} · ${esc(when(x.created_at))}</span>
      <p>${esc(x.reason || "")}</p>
      <p class="fn-meta">${people}</p>
      ${x.decision_reason ? `<p class="fn-meta">${esc(tt("Decision", "فیصلہ"))}: ${esc(x.decision_reason)}${x.decided_at ? " · " + esc(when(x.decided_at)) : ""}</p>` : ""}
      ${x.execution_note ? `<p class="fn-meta">${esc(tt("Execution note", "Execution نوٹ"))}: ${esc(x.execution_note)}${x.executed_at ? " · " + esc(when(x.executed_at)) : ""}</p>` : ""}
      ${mine && x.status === "pending" ? `<p class="fn-meta">${esc(tt("Your proposal — a different finance person must check it.", "آپ کی تجویز ہے — کوئی دوسرا مالی فرد اسے جانچے گا۔"))}</p>` : ""}
      ${canCheck ? `<label>${esc(tt("Decision reason *", "فیصلے کی وجہ *"))}
        <input data-fin-decision="${esc(x.id)}" maxlength="1000"></label>
        <button class="btn btn-primary btn-sm" type="button" data-fin-check="${esc(x.id)}" data-approve="1">${esc(tt("Approve (checker)", "منظور کریں (checker)"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-fin-check="${esc(x.id)}" data-approve="0">${esc(tt("Reject", "مسترد کریں"))}</button>` : ""}
      ${canExecute ? `<label>${esc(tt("Execution note *", "Execution نوٹ *"))}
        <input data-fin-exec-note="${esc(x.id)}" maxlength="1000"></label>
        <button class="btn btn-primary btn-sm" type="button" data-fin-execute="${esc(x.id)}">${esc(tt("Execute (record only — no money moves)", "Execute کریں (صرف ریکارڈ — رقم نہیں چلتی)"))}</button>` : ""}
      <button class="btn btn-outline btn-sm" type="button" data-fin-audit="${esc(x.id)}">${esc(tt("Audit trail", "آڈٹ ریکارڈ"))}</button>
      <div data-fin-audit-out="${esc(x.id)}"></div>
    </div>`;
  }

  function prepareFormHtml(access) {
    if (!access?.prepare) return "";
    return card(`<h2>${esc(tt("Prepare a proposal (maker)", "تجویز تیار کریں (maker)"))}</h2>
      <form id="p18-make"><div class="form-grid">
        <label>${esc(tt("Kind", "قسم"))} <select name="kind">
          <option value="refund">${kindLabel("refund")}</option>
          <option value="payout">${kindLabel("payout")}</option>
          <option value="adjustment">${kindLabel("adjustment")}</option></select></label>
        <label>${esc(tt("Reference type", "حوالے کی قسم"))} <select name="reference_type">
          <option value="payment">payment</option>
          <option value="payout_request">payout_request</option>
          <option value="booking">booking</option>
          <option value="subscription">subscription</option>
          <option value="manual">manual</option>
          <option value="other">other</option></select></label>
        <label>${esc(tt("Reference / entity ID (required for refund & payout)", "حوالہ ID (refund/payout کے لیے لازم)"))}
          <input name="entity_id" maxlength="200"></label>
        <label>${esc(tt("Amount", "رقم"))}
          <input name="amount" type="number" min="0.01" step="0.01" required></label>
        <label>${esc(tt("Currency", "کرنسی"))}
          <input name="currency" value="USD" maxlength="3" required></label>
        <label>${esc(tt("Beneficiary user ID (required for payout)", "وصول کنندہ user ID (payout کے لیے لازم)"))}
          <input name="beneficiary_id" autocomplete="off"></label>
        <label>${esc(tt("Reason (at least 10 characters) *", "وجہ (کم از کم 10 حروف) *"))}
          <textarea name="reason" required minlength="10" maxlength="1000" rows="3"></textarea></label>
      </div>
      <button class="btn btn-primary" type="submit">${esc(tt("Prepare (maker)", "تیار کریں (maker)"))}</button>
      <p class="fn-meta">${esc(tt("Submitting only creates a pending proposal. It needs a different checker's approval, and while payments are OFF nothing is paid.",
        "جمع کرنے سے صرف زیر التواء تجویز بنتی ہے۔ کسی دوسرے checker کی منظوری لازم ہے، اور ادائیگیاں بند ہونے پر کچھ ادا نہیں ہوتا۔"))}</p></form>`);
  }

  async function mount(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    let access;
    try { access = await rpc("tuvio_finance_my_access"); }
    catch (e) { el.innerHTML = errHtml(e); return; }
    if (!access?.read) {
      el.innerHTML = `<p class="note amber" role="alert">${esc(tt("Finance access only — this is enforced by the database (finance_read permission). Ask a super admin to grant a finance role.",
        "یہ صرف مالی رسائی والوں کے لیے ہے — ڈیٹا بیس نافذ کرتا ہے۔ سپر ایڈمن سے مالی کردار مانگیں۔"))}</p>`;
      return;
    }
    const render = async (status, kind, msg) => {
      const data = await rpc("tuvio_finance_list", {
        p_status: status || null, p_kind: kind || null, p_limit: 50, p_offset: 0 });
      const items = data?.items || [];
      el.innerHTML = `${msg || ""}${summaryHtml(data)}${prepareFormHtml(access)}
        ${card(`<h2>${esc(tt("Proposals", "تجاویز"))} (${esc(data?.total ?? items.length)})</h2>
          <label>${esc(tt("Status", "حالت"))} <select id="p18-status">
            <option value="">${esc(tt("All", "تمام"))}</option>
            ${["pending", "approved", "rejected", "executed_record_only"]
              .map((s) => `<option value="${s}"${s === status ? " selected" : ""}>${statusLabel(s)}</option>`).join("")}
          </select></label>
          <label>${esc(tt("Kind", "قسم"))} <select id="p18-kind">
            <option value="">${esc(tt("All", "تمام"))}</option>
            ${["refund", "payout", "adjustment"]
              .map((k) => `<option value="${k}"${k === kind ? " selected" : ""}>${kindLabel(k)}</option>`).join("")}
          </select></label>
          ${items.length ? items.map((x) => itemHtml(x, access)).join("")
            : `<p class="lead">${esc(tt("No finance proposals yet.", "ابھی کوئی مالی تجویز نہیں۔"))}</p>`}`)}`;
      const refilter = () => render(el.querySelector("#p18-status")?.value || "",
        el.querySelector("#p18-kind")?.value || "").catch((e) => { el.innerHTML = errHtml(e); });
      el.querySelector("#p18-status")?.addEventListener("change", refilter);
      el.querySelector("#p18-kind")?.addEventListener("change", refilter);
      el.querySelector("#p18-make")?.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget);
        const btn = ev.currentTarget.querySelector("button[type=submit]");
        if (btn) btn.disabled = true;
        try {
          const key = "finance:" + (crypto.randomUUID ? crypto.randomUUID()
            : Date.now() + "-" + Math.random().toString(16).slice(2));
          const out = await rpc("tuvio_finance_make_v2", {
            p_kind: f.get("kind"), p_entity_id: String(f.get("entity_id") || "").trim() || null,
            p_amount: Number(f.get("amount")),
            p_currency: String(f.get("currency") || "USD").trim().toUpperCase(),
            p_reason: String(f.get("reason") || "").trim(),
            p_beneficiary_id: String(f.get("beneficiary_id") || "").trim() || null,
            p_reference_type: f.get("reference_type"), p_idempotency_key: key });
          await render("", "", okHtml(tt("Proposal prepared (pending). A different checker must approve it; no money moved.",
            "تجویز تیار ہو گئی (زیر التواء)۔ کسی دوسرے checker کی منظوری لازم ہے؛ کوئی رقم نہیں چلی۔") + ` ${out?.id || ""}`));
        } catch (e) {
          ev.currentTarget.insertAdjacentHTML("afterend", errHtml(e));
          if (btn) btn.disabled = false;
        }
      });
      el.querySelectorAll("[data-fin-check]").forEach((b) => b.addEventListener("click", async () => {
        const reason = el.querySelector(`[data-fin-decision="${b.dataset.finCheck}"]`)?.value?.trim();
        b.disabled = true;
        try {
          const out = await rpc("tuvio_finance_check_v2", {
            p_id: b.dataset.finCheck, p_approve: b.dataset.approve === "1",
            p_decision_reason: reason || "" });
          await render(status, kind, okHtml(
            (out?.status === "approved"
              ? tt("Approved. Execution is a separate record-only step; no money moved.",
                   "منظور ہو گئی۔ Execution الگ ریکارڈ قدم ہے؛ کوئی رقم نہیں چلی۔")
              : tt("Rejected. No money moved.", "مسترد ہو گئی۔ کوئی رقم نہیں چلی۔"))));
        } catch (e) { b.insertAdjacentHTML("afterend", errHtml(e)); b.disabled = false; }
      }));
      el.querySelectorAll("[data-fin-execute]").forEach((b) => b.addEventListener("click", async () => {
        const note = el.querySelector(`[data-fin-exec-note="${b.dataset.finExecute}"]`)?.value?.trim();
        b.disabled = true;
        try {
          await rpc("tuvio_finance_execute_record_only", {
            p_id: b.dataset.finExecute, p_execution_note: note || "" });
          await render(status, kind, okHtml(tt("Recorded as executed for the books only. No provider was called and no money moved.",
            "صرف کتابوں کے لیے execute درج ہو گیا۔ کوئی provider نہیں بلایا گیا اور کوئی رقم نہیں چلی۔")));
        } catch (e) { b.insertAdjacentHTML("afterend", errHtml(e)); b.disabled = false; }
      }));
      el.querySelectorAll("[data-fin-audit]").forEach((b) => b.addEventListener("click", async () => {
        const out = el.querySelector(`[data-fin-audit-out="${b.dataset.finAudit}"]`);
        try {
          const rows = await rpc("tuvio_finance_audit", { p_id: b.dataset.finAudit });
          out.innerHTML = (rows || []).length
            ? rows.map((a) => `<p class="fn-meta">${esc(when(a.created_at))} · <b>${esc(a.action)}</b> · ${esc(a.actor_name || a.actor_id || "—")} · ${esc(a.detail?.decision_reason || a.detail?.execution_note || a.detail?.reason || "")}</p>`).join("")
            : `<p class="fn-meta">${esc(tt("No audit entries.", "کوئی آڈٹ اندراج نہیں۔"))}</p>`;
        } catch (e) { out.innerHTML = errHtml(e); }
      }));
    };
    await render("", "");
  }

  const P18 = {
    "admin/finance-approvals": [tt("Finance approvals", "مالی منظوریاں"),
      tt("Maker/checker proposals for refunds, payouts and adjustments. Record-only while payments are OFF — no money moves.",
         "Refund، payout اور adjustment کی maker/checker تجاویز۔ ادائیگیاں بند ہونے پر صرف ریکارڈ — کوئی رقم نہیں چلتی۔"),
      (el) => mount(el)]
  };
  if (typeof document !== "undefined" && typeof PAGES !== "undefined") {
    Object.entries(P18).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  if (typeof window !== "undefined") {
    const origAfter = window.TuvioFunctional?.afterRender;
    if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p18Wrapped) {
      window.TuvioFunctional.__p18Wrapped = true;
      window.TuvioFunctional.afterRender = async (page) => {
        await origAfter(page);
        if (P18[page]) {
          const el = document.querySelector("#fn-main");
          if (el) { try { await P18[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
        }
        tick();
      };
    }
  }
  function navAdditions() {
    if (typeof document === "undefined") return;
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    const role = state().profile?.role;
    const perms = state().permissions || [];
    const finance = ["admin", "super_admin"].includes(role)
      || perms.some((p) => ["finance_read", "finance_prepare", "finance_check",
        "finance_execute", "payout_requests"].includes(p));
    if (!finance || nav.querySelector('a[href="/admin/finance-approvals"]')) return;
    const a = document.createElement("a");
    a.href = "/admin/finance-approvals";
    a.textContent = tt("Finance approvals", "مالی منظوریاں");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => { clearTimeout(window.__p18T); window.__p18T = setTimeout(tick, 160); })
      .observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P18[startPage]) render(false);
  }
  const api = { routes: Object.keys(P18),
    rpcs: ["tuvio_finance_my_access", "tuvio_finance_list", "tuvio_finance_make_v2",
      "tuvio_finance_check_v2", "tuvio_finance_execute_record_only", "tuvio_finance_audit"],
    itemHtml, summaryHtml, prepareFormHtml, kindLabel, statusLabel };
  if (typeof window !== "undefined") window.LerestaPhase18A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
