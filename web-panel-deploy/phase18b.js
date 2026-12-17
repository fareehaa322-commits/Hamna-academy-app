"use strict";
/* Phase 18B (2026-12-17): moderation/support SLA queue
   (migration 0065, checklist row 88; serves rows 117/121 escalation).
   Route: /admin/moderation-sla (private, noindex header at deploy).
   - Unified report + ticket queue: priority, SLA due times, breach and
     escalation flags, assignment, evidence references, resolution with
     a mandatory reason, reopen, manual + cron breach escalation.
   - SLA hours per priority are admin-configurable (moderation and
     support separately); defaults are shown, never promised beyond the
     configured targets.
   - Policy actions (warn / block pair / unblock / suspend / unsuspend)
     require a reason and are audit-logged server-side.
   - Evidence is references only: private identity/qualification
     documents and storage files can never be attached here.
   Payments/home-tuition/verification-fee stay OFF; no money moves.
   Leresta is an independent marketplace; HAMNA separate/unlinked. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined" && window.TuvioFunctional?.state) || {};
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—"; } catch { return String(iso || "—"); } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || e)}</p>`;
  const okHtml = (m) => `<p class="note" role="status"><b>${esc(m)}</b></p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const card = (inner) => `<article class="card">${inner}</article>`;
  const PRIORITIES = ["urgent", "high", "normal", "low"];
  const EVIDENCE_KINDS = ["message", "conversation", "booking", "review",
    "requirement", "offer", "profile", "external_note"];

  const priorityLabel = (p) => esc({
    urgent: tt("Urgent", "فوری"), high: tt("High", "زیادہ"),
    normal: tt("Normal", "معمول"), low: tt("Low", "کم")
  }[p] || p || "—");
  const statusLabel = (s) => esc(String(s || "—").replace(/_/g, " "));

  /* Pure renderers (node-testable). */
  function metricsHtml(m) {
    if (!m) return "";
    const r = m.reports || {}, tk = m.tickets || {};
    return card(`<h2>${esc(tt("Queue at a glance", "قطار کا خلاصہ"))}</h2>
      <p>${esc(tt("Open reports", "کھلی رپورٹس"))}: <b>${esc(r.open ?? 0)}</b>
        · ${esc(tt("breached", "SLA سے باہر"))}: <b>${esc(r.currently_breached ?? 0)}</b>
        · ${esc(tt("escalated", "escalated"))}: <b>${esc(r.escalated_open ?? 0)}</b>
        · ${esc(tt("avg first response (min)", "اوسط پہلا جواب (منٹ)"))}: <b>${esc(r.avg_first_response_minutes ?? "—")}</b>
        · ${esc(tt("avg resolution (min)", "اوسط حل (منٹ)"))}: <b>${esc(r.avg_resolution_minutes ?? "—")}</b></p>
      <p>${esc(tt("Open tickets", "کھلے ٹکٹ"))}: <b>${esc(tk.open ?? 0)}</b>
        · ${esc(tt("breached", "SLA سے باہر"))}: <b>${esc(tk.currently_breached ?? 0)}</b>
        · ${esc(tt("escalated", "escalated"))}: <b>${esc(tk.escalated_open ?? 0)}</b>
        · ${esc(tt("evidence references", "ثبوت حوالے"))}: <b>${esc(m.evidence_rows ?? 0)}</b>
        · ${esc(tt("policy actions (30d)", "پالیسی کارروائیاں (30 دن)"))}: <b>${esc(m.policy_actions_30d ?? 0)}</b></p>
      <p class="fn-meta">${esc(tt("Automatic breach sweep", "خودکار breach sweep"))}:
        ${esc(m.cron?.jobname || "—")} ${esc(m.cron?.schedule || "")} ·
        ${m.cron?.active ? esc(tt("active", "فعال")) : esc(tt("not active", "فعال نہیں"))}
        · ${esc(tt("support tickets sweep on their own schedule", "سپورٹ ٹکٹ اپنی schedule پر sweep ہوتے ہیں"))}</p>`);
  }

  function slaFormHtml(prefix, title, targets) {
    const rows = PRIORITIES.map((p) => {
      const v = targets?.[p] || {};
      return `<div class="form-grid">
        <label>${priorityLabel(p)} — ${esc(tt("first response (hours)", "پہلا جواب (گھنٹے)"))}
          <input type="number" min="0.25" step="0.25" max="8760"
            id="${prefix}-${p}-fr" value="${esc(v.first_response_hours ?? "")}"></label>
        <label>${priorityLabel(p)} — ${esc(tt("resolution (hours)", "حل (گھنٹے)"))}
          <input type="number" min="0.25" step="0.25" max="8760"
            id="${prefix}-${p}-res" value="${esc(v.resolution_hours ?? "")}"></label>
      </div>`;
    }).join("");
    return card(`<h2>${esc(title)}</h2>${rows}
      <p style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button"
        data-p18b-sla="${esc(prefix)}">${esc(tt("Save SLA hours", "SLA گھنٹے محفوظ کریں"))}</button></p>
      <p class="fn-meta">${esc(tt("Resolution hours must be at least the first-response hours. Changes apply to open cases immediately and are audit-logged.",
        "حل کے گھنٹے پہلے جواب سے کم نہیں ہو سکتے۔ تبدیلی کھلے کیسز پر فوراً لاگو ہوتی ہے۔"))}</p>`);
  }

  function caseHtml(c, i, staff) {
    const breached = c.first_response_breached || c.resolution_breached;
    const closed = ["actioned", "dismissed", "closed", "resolved"].includes(c.status);
    const staffOpts = [`<option value="">${esc(tt("Unassigned", "غیر تفویض"))}</option>`]
      .concat((staff || []).map((s) =>
        `<option value="${esc(s.id)}"${s.id === c.assigned_to ? " selected" : ""}>${esc(s.display_name || s.id)} (${esc(s.role)})</option>`))
      .join("");
    const priOpts = PRIORITIES.map((p) =>
      `<option value="${p}"${p === c.priority ? " selected" : ""}>${priorityLabel(p)}</option>`).join("");
    const evOpts = EVIDENCE_KINDS.map((k) =>
      `<option value="${k}">${esc(k.replace(/_/g, " "))}</option>`).join("");
    const outcomes = c.case_kind === "report"
      ? ["actioned", "dismissed", "closed"] : ["resolved", "closed"];
    const outOpts = outcomes.map((o) =>
      `<option value="${o}">${statusLabel(o)}</option>`).join("");
    return `<div class="list-card" data-p18b-case="${i}">
      <h3>${esc(c.case_kind === "report" ? tt("Report", "رپورٹ") : tt("Ticket", "ٹکٹ"))}
        · ${priorityLabel(c.priority)} · ${statusLabel(c.status)}
        ${c.escalated_at ? `· <b>${esc(tt("ESCALATED", "ESCALATED"))}</b>` : ""}
        ${breached ? `· <b>${esc(tt("SLA BREACHED", "SLA BREACHED"))}</b>` : ""}</h3>
      <p><b>${esc(c.title || "")}</b></p>
      ${c.body && c.body !== c.title ? `<p>${esc(c.body)}</p>` : ""}
      <p class="fn-meta">${esc(tt("Kind", "قسم"))}: ${esc(String(c.kind || "").replace(/_/g, " "))}
        · ${esc(tt("Opened by", "کھولنے والا"))}: ${esc(c.opener_name || c.opener_id || "—")} (${esc(c.opener_role || "—")})
        ${c.subject_id ? `· ${esc(tt("About", "جس کے بارے میں"))}: ${esc(c.subject_name || c.subject_id)} (${esc(c.subject_role || "—")}${c.subject_status ? ", " + esc(c.subject_status) : ""})` : ""}
        · ${esc(tt("Created", "بنایا"))}: ${esc(when(c.created_at))}
        (${esc(c.age_hours ?? "—")}h)</p>
      <p class="fn-meta">${esc(tt("First response due", "پہلا جواب مقررہ"))}: ${esc(when(c.first_response_due_at))}
        ${c.first_response_at ? `· ${esc(tt("done", "ہو گیا"))} ${esc(when(c.first_response_at))}` : ""}
        · ${esc(tt("Resolution due", "حل مقررہ"))}: ${esc(when(c.resolution_due_at))}
        ${c.resolved_at ? `· ${esc(tt("resolved", "حل"))} ${esc(when(c.resolved_at))}` : ""}
        · ${esc(tt("Assigned", "تفویض"))}: ${esc(c.assigned_name || tt("nobody", "کوئی نہیں"))}
        · ${esc(tt("Evidence", "ثبوت"))}: ${esc(c.evidence_count ?? 0)}</p>
      ${c.escalation_reason ? `<p class="fn-meta">${esc(tt("Escalation", "Escalation"))}: ${esc(c.escalation_reason)}</p>` : ""}
      ${c.resolution_reason ? `<p class="fn-meta">${esc(tt("Resolution reason", "حل کی وجہ"))}: ${esc(c.resolution_reason)}</p>` : ""}
      <div class="form-grid">
        <label>${esc(tt("Assign to", "تفویض کریں"))}
          <select data-p18b-assign>${staffOpts}</select></label>
        <label>${esc(tt("Priority", "ترجیح"))}
          <select data-p18b-priority>${priOpts}</select></label>
      </div>
      <p style="margin-top:8px">
        ${!closed && c.case_kind === "report"
          ? `<button class="btn btn-ghost btn-sm" type="button" data-p18b-ack>${esc(tt("Acknowledge (first response)", "تسلیم کریں (پہلا جواب)"))}</button>` : ""}
        ${!closed && c.case_kind === "ticket"
          ? `<button class="btn btn-ghost btn-sm" type="button" data-p18b-respond>${esc(tt("Respond (first response)", "جواب دیں (پہلا جواب)"))}</button>` : ""}
        ${!closed
          ? `<button class="btn btn-ghost btn-sm" type="button" data-p18b-escalate>${esc(tt("Escalate", "Escalate کریں"))}</button>` : ""}
        <button class="btn btn-ghost btn-sm" type="button" data-p18b-evidence-list>${esc(tt("Evidence list", "ثبوت فہرست"))}</button>
      </p>
      <div data-p18b-evidence-out aria-live="polite"></div>
      <div class="form-grid">
        <label>${esc(tt("Evidence kind", "ثبوت کی قسم"))}
          <select data-p18b-ev-kind>${evOpts}</select></label>
        <label>${esc(tt("Reference ID (blank for external note)", "حوالہ ID"))}
          <input data-p18b-ev-ref autocomplete="off" placeholder="uuid"></label>
        <label>${esc(tt("Evidence note", "ثبوت نوٹ"))}
          <input data-p18b-ev-note maxlength="2000"></label>
      </div>
      <p class="fn-meta">${esc(tt("References only, and only for records involving a party to this case. Private identity/qualification documents can never be attached.",
        "صرف حوالے، اور صرف اس کیس سے متعلق ریکارڈ۔ نجی شناختی دستاویزات کبھی منسلک نہیں ہو سکتیں۔"))}
        <button class="btn btn-ghost btn-sm" type="button" data-p18b-evidence-add>${esc(tt("Add evidence", "ثبوت شامل کریں"))}</button></p>
      ${closed
        ? `<div class="form-grid"><label>${esc(tt("Reopen reason", "دوبارہ کھولنے کی وجہ"))}
             <input data-p18b-reopen-reason maxlength="500"></label></div>
           <p><button class="btn btn-ghost btn-sm" type="button" data-p18b-reopen>${esc(tt("Reopen case", "کیس دوبارہ کھولیں"))}</button></p>`
        : `<div class="form-grid">
             <label>${esc(tt("Outcome", "نتیجہ"))}
               <select data-p18b-outcome>${outOpts}</select></label>
             <label>${esc(tt("Resolution reason (required)", "حل کی وجہ (لازمی)"))}
               <input data-p18b-resolve-reason maxlength="2000"></label>
           </div>
           <p><button class="btn btn-primary btn-sm" type="button" data-p18b-resolve>${esc(tt("Resolve with reason", "وجہ کے ساتھ حل کریں"))}</button></p>`}
      ${c.case_kind === "report" ? `
      <div class="form-grid">
        <label>${esc(tt("Policy action reason (required)", "پالیسی کارروائی کی وجہ (لازمی)"))}
          <input data-p18b-policy-reason maxlength="500"></label>
        <label>${esc(tt("Suspension days (blank = permanent)", "معطلی کے دن"))}
          <input type="number" min="1" max="3650" data-p18b-policy-days></label>
      </div>
      <p>
        <button class="btn btn-ghost btn-sm" type="button" data-p18b-policy="warn">${esc(tt("Warn user", "انتباہ دیں"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p18b-policy="block_pair">${esc(tt("Block pair", "جوڑا بلاک کریں"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p18b-policy="unblock_pair">${esc(tt("Unblock pair", "بلاک ختم کریں"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p18b-policy="suspend">${esc(tt("Suspend user", "صارف معطل کریں"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p18b-policy="unsuspend">${esc(tt("Unsuspend user", "معطلی ختم کریں"))}</button>
      </p>
      <p class="fn-meta">${esc(tt("Every policy action needs a reason and is audit-logged. Suspending resolves this report as actioned.",
        "ہر پالیسی کارروائی کی وجہ لازمی ہے اور آڈٹ میں درج ہوتی ہے۔"))}</p>` : ""}
    </div>`;
  }

  function queueHtml(rows, staff) {
    if (!rows?.length) return card(`<p>${esc(tt(
      "No cases in this view. Reports and support tickets will appear here with their SLA due times.",
      "اس منظر میں کوئی کیس نہیں۔"))}</p>`);
    return rows.map((c, i) => caseHtml(c, i, staff)).join("");
  }

  async function mountAdmin(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))}
        <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    let kind = "", includeClosed = false;
    async function load(message) {
      const [metrics, rows, staff] = await Promise.all([
        rpc("tuvio_moderation_sla_metrics", { p_days: 30 }).catch(() => null),
        rpc("tuvio_moderation_queue", {
          p_limit: 100, p_case_kind: kind || null,
          p_include_closed: includeClosed }),
        rpc("tuvio_moderation_staff").catch(() => [])
      ]);
      el.innerHTML = `
        <div data-p18b-result aria-live="polite">${message || ""}</div>
        ${metricsHtml(metrics)}
        ${card(`<h2>${esc(tt("Queue", "قطار"))}</h2>
          <div class="form-grid">
            <label>${esc(tt("Show", "دکھائیں"))}
              <select id="p18b-kind">
                <option value=""${kind === "" ? " selected" : ""}>${esc(tt("Reports + tickets", "رپورٹس + ٹکٹ"))}</option>
                <option value="report"${kind === "report" ? " selected" : ""}>${esc(tt("Reports only", "صرف رپورٹس"))}</option>
                <option value="ticket"${kind === "ticket" ? " selected" : ""}>${esc(tt("Tickets only", "صرف ٹکٹ"))}</option>
              </select></label>
            <label>${esc(tt("Include resolved/closed", "حل شدہ بھی شامل کریں"))}
              <input type="checkbox" id="p18b-closed"${includeClosed ? " checked" : ""}></label>
          </div>
          <p style="margin-top:8px">
            <button class="btn btn-ghost btn-sm" type="button" data-p18b-refresh>${esc(tt("Refresh", "تازہ کریں"))}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-p18b-sweep-reports>${esc(tt("Escalate breached reports now", "Breach رپورٹس ابھی escalate کریں"))}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-p18b-sweep-tickets>${esc(tt("Escalate breached tickets now", "Breach ٹکٹ ابھی escalate کریں"))}</button>
          </p>
          <p class="fn-meta">${esc(tt("Breached cases also escalate automatically every 15 minutes (priority rises one level, admins and the assignee are notified).",
            "Breach کیسز ہر 15 منٹ میں خودکار escalate ہوتے ہیں۔"))}</p>`)}
        <div data-p18b-queue>${queueHtml(rows, staff)}</div>
        ${slaFormHtml("p18b-mod", tt("Moderation (report) SLA hours", "Moderation SLA گھنٹے"),
          metrics?.moderation_targets)}
        ${slaFormHtml("p18b-sup", tt("Support (ticket) SLA hours", "Support SLA گھنٹے"),
          metrics?.support_targets)}`;
      wire(rows);
    }
    function result(html) {
      const r = el.querySelector("[data-p18b-result]");
      if (r) r.innerHTML = html;
    }
    async function act(fn, doneMsg) {
      try { await fn(); await load(okHtml(doneMsg)); }
      catch (e) { result(errHtml(e)); }
    }
    function wire(rows) {
      el.querySelector("#p18b-kind")?.addEventListener("change", (ev) => {
        kind = ev.target.value; load().catch((e) => result(errHtml(e)));
      });
      el.querySelector("#p18b-closed")?.addEventListener("change", (ev) => {
        includeClosed = !!ev.target.checked;
        load().catch((e) => result(errHtml(e)));
      });
      el.querySelector("[data-p18b-refresh]")?.addEventListener("click", () =>
        load().catch((e) => result(errHtml(e))));
      el.querySelector("[data-p18b-sweep-reports]")?.addEventListener("click", () =>
        act(async () => {
          const r = await rpc("tuvio_escalate_breached_reports");
          if (!r?.escalated) throw new Error(tt(
            "No breached reports to escalate.", "کوئی breach رپورٹ نہیں۔"));
        }, tt("Breached reports escalated.", "Breach رپورٹس escalate ہو گئیں۔")));
      el.querySelector("[data-p18b-sweep-tickets]")?.addEventListener("click", () =>
        act(async () => {
          const r = await rpc("tuvio_escalate_breached_tickets");
          if (!r?.escalated) throw new Error(tt(
            "No breached tickets to escalate.", "کوئی breach ٹکٹ نہیں۔"));
        }, tt("Breached tickets escalated.", "Breach ٹکٹ escalate ہو گئے۔")));
      el.querySelectorAll("[data-p18b-sla]").forEach((btn) =>
        btn.addEventListener("click", () => act(async () => {
          const prefix = btn.dataset.p18bSla;
          const targets = {};
          for (const p of PRIORITIES) {
            targets[p] = {
              first_response_hours: Number(el.querySelector(`#${prefix}-${p}-fr`)?.value),
              resolution_hours: Number(el.querySelector(`#${prefix}-${p}-res`)?.value)
            };
          }
          await rpc(prefix === "p18b-mod"
            ? "tuvio_admin_set_moderation_sla" : "tuvio_admin_set_support_sla",
            { p_targets: targets });
        }, tt("SLA hours saved.", "SLA گھنٹے محفوظ ہو گئے۔"))));

      el.querySelectorAll("[data-p18b-case]").forEach((box) => {
        const c = rows[Number(box.dataset.p18bCase)];
        if (!c) return;
        const val = (sel) => box.querySelector(sel)?.value?.trim() || "";
        box.querySelector("[data-p18b-assign]")?.addEventListener("change", (ev) =>
          act(() => rpc("tuvio_assign_moderation", {
            p_case_kind: c.case_kind, p_case_id: c.id,
            p_assignee: ev.target.value || null }),
            tt("Assignment saved.", "تفویض محفوظ ہو گئی۔")));
        box.querySelector("[data-p18b-priority]")?.addEventListener("change", (ev) =>
          act(() => rpc("tuvio_set_moderation_priority", {
            p_case_kind: c.case_kind, p_case_id: c.id,
            p_priority: ev.target.value }),
            tt("Priority saved.", "ترجیح محفوظ ہو گئی۔")));
        box.querySelector("[data-p18b-ack]")?.addEventListener("click", () =>
          act(() => rpc("tuvio_acknowledge_report", { p_report_id: c.id }),
            tt("Report acknowledged; reporter notified.", "رپورٹ تسلیم ہو گئی۔")));
        box.querySelector("[data-p18b-respond]")?.addEventListener("click", () =>
          act(() => rpc("tuvio_respond_ticket", { p_ticket_id: c.id }),
            tt("First response recorded.", "پہلا جواب درج ہو گیا۔")));
        box.querySelector("[data-p18b-escalate]")?.addEventListener("click", () =>
          act(() => rpc("tuvio_escalate_moderation", {
            p_case_kind: c.case_kind, p_case_id: c.id,
            p_reason: "manual escalation from moderation queue" }),
            tt("Case escalated.", "کیس escalate ہو گیا۔")));
        box.querySelector("[data-p18b-evidence-list]")?.addEventListener("click",
          async () => {
            const out = box.querySelector("[data-p18b-evidence-out]");
            try {
              const list = await rpc("tuvio_moderation_evidence_list", {
                p_case_kind: c.case_kind, p_case_id: c.id });
              out.innerHTML = list?.length
                ? list.map((e) => `<p class="fn-meta">${esc(e.kind)}
                    ${e.reference_id ? esc(e.reference_id) : ""}
                    ${e.note ? "· " + esc(e.note) : ""}
                    · ${esc(e.added_by_name || "")} · ${esc(when(e.created_at))}</p>`).join("")
                : `<p class="fn-meta">${esc(tt("No evidence references yet.", "ابھی کوئی ثبوت حوالہ نہیں۔"))}</p>`;
            } catch (e) { out.innerHTML = errHtml(e); }
          });
        box.querySelector("[data-p18b-evidence-add]")?.addEventListener("click", () =>
          act(() => rpc("tuvio_add_moderation_evidence", {
            p_case_kind: c.case_kind, p_case_id: c.id,
            p_evidence_kind: val("[data-p18b-ev-kind]"),
            p_reference_id: val("[data-p18b-ev-ref]") || null,
            p_note: val("[data-p18b-ev-note]") || null }),
            tt("Evidence reference added.", "ثبوت حوالہ شامل ہو گیا۔")));
        box.querySelector("[data-p18b-resolve]")?.addEventListener("click", () =>
          act(() => rpc("tuvio_resolve_moderation", {
            p_case_kind: c.case_kind, p_case_id: c.id,
            p_outcome: val("[data-p18b-outcome]"),
            p_reason: val("[data-p18b-resolve-reason]") }),
            tt("Case resolved with reason.", "کیس وجہ کے ساتھ حل ہو گیا۔")));
        box.querySelector("[data-p18b-reopen]")?.addEventListener("click", () =>
          act(() => rpc("tuvio_reopen_moderation", {
            p_case_kind: c.case_kind, p_case_id: c.id,
            p_reason: val("[data-p18b-reopen-reason]") }),
            tt("Case reopened.", "کیس دوبارہ کھل گیا۔")));
        box.querySelectorAll("[data-p18b-policy]").forEach((btn) =>
          btn.addEventListener("click", () => act(() =>
            rpc("tuvio_moderation_policy_action", {
              p_report_id: c.id, p_action: btn.dataset.p18bPolicy,
              p_reason: val("[data-p18b-policy-reason]"),
              p_days: val("[data-p18b-policy-days]")
                ? Number(val("[data-p18b-policy-days]")) : null }),
            tt("Policy action recorded and audit-logged.",
               "پالیسی کارروائی درج اور آڈٹ ہو گئی۔"))));
      });
    }
    await load();
  }

  const P18B = {
    "admin/moderation-sla": [
      tt("Moderation & support SLA", "Moderation اور support SLA"),
      tt("Reports and tickets in one queue: priority, SLA due times, assignment, evidence references, escalation and resolution with a reason.",
         "رپورٹس اور ٹکٹ ایک قطار میں: ترجیح، SLA وقت، تفویض، ثبوت حوالے، escalation اور وجہ کے ساتھ حل۔"),
      (el) => mountAdmin(el)]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P18B).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined" && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p18bWrapped) {
    window.TuvioFunctional.__p18bWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P18B[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P18B[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    if (typeof document === "undefined") return;
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    if (!["admin", "super_admin"].includes(state().profile?.role)) return;
    if (nav.querySelector('a[href="/admin/moderation-sla"]')) return;
    const a = document.createElement("a");
    a.href = "/admin/moderation-sla";
    a.textContent = tt("Moderation & SLA", "Moderation اور SLA");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p18bT);
      window.__p18bT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P18B[startPage]) render(false);
  }
  const api = { routes: Object.keys(P18B), queueHtml, caseHtml, metricsHtml,
    slaFormHtml,
    rpcs: ["tuvio_moderation_queue", "tuvio_moderation_staff",
      "tuvio_moderation_sla_metrics", "tuvio_assign_moderation",
      "tuvio_set_moderation_priority", "tuvio_acknowledge_report",
      "tuvio_respond_ticket", "tuvio_escalate_moderation",
      "tuvio_add_moderation_evidence", "tuvio_moderation_evidence_list",
      "tuvio_resolve_moderation", "tuvio_reopen_moderation",
      "tuvio_moderation_policy_action", "tuvio_escalate_breached_reports",
      "tuvio_escalate_breached_tickets", "tuvio_admin_set_moderation_sla",
      "tuvio_admin_set_support_sla"] };
  if (typeof window !== "undefined") window.LerestaPhase18B = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
