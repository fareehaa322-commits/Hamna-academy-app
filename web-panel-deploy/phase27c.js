"use strict";
/* Phase 27C (2026-12-17): Super Admin incident register + backup/log
   oversight + integration status + sensitive-grant re-auth gate
   (migration 0091), route /super-admin/incidents. Rows 90/140.
   Incidents: open/acknowledge/resolve/reopen, severity, owner,
   timeline notes, audit (server-side). Backup panel reads REAL
   tuvio_backup_runs only and warns when the latest passing run is
   older than the alert threshold -- it never fabricates a backup.
   Integration panel shows SMTP/TURN/AV-scan/payments truthfully as
   setup_required/off from server settings and queues. Role grants
   require aal2 when the actor has a verified authenticator factor;
   with zero factors this page shows an explicit warning (grants are
   audit-logged, nobody is locked out). Leresta independent
   marketplace; HAMNA separate/unlinked, Quran only a subject
   category. Payments/home/verification OFF; noindex (coordinator
   adds the /super-admin/incidents header). Coordinator wires the
   script tag after phase26.js -- see README-patch.md. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;",
      "'": "&#39;" }[c]));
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
  const when = (iso) => {
    try {
      return iso ? new Date(iso).toLocaleString(undefined,
        { dateStyle: "medium", timeStyle: "short" }) : "—";
    } catch { return String(iso || "—"); }
  };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt(
    "That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(
    e?.message || String(e || ""))}</p>`;
  const okHtml = (m) => `<p class="note" role="status">${esc(m)}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;

  const SEVERITIES = ["critical", "high", "medium", "low"];
  const SOURCES = ["manual", "alert", "error_log", "backup",
    "integration", "security", "other"];
  const severityLabel = (s) => ({
    critical: tt("Critical", "سنگین"), high: tt("High", "زیادہ"),
    medium: tt("Medium", "درمیانی"), low: tt("Low", "کم")
  }[s] || String(s || ""));
  const statusLabel = (s) => ({
    open: tt("Open", "کھلا"),
    acknowledged: tt("Acknowledged", "تسلیم شدہ"),
    resolved: tt("Resolved", "حل شدہ"),
    reopened: tt("Reopened", "دوبارہ کھلا")
  }[s] || String(s || ""));

  /* Explicit MFA gate banner. Zero factors => warning, not lockout.
     Factor + aal1 => role grants will be refused until challenge. */
  function gateBanner(gate) {
    if (!gate) return "";
    if (gate.gate === "warning_no_factor") {
      return `<p class="note amber" role="alert"><b>${esc(tt(
        "Warning: no authenticator (MFA) enrolled.",
        "انتباہ: کوئی authenticator (MFA) لگا ہوا نہیں ہے۔"))}</b> ${esc(
        tt("Sensitive role grants are still allowed so you are not locked out, but each one is audit-logged with this warning. Enroll Google Authenticator in Settings; once enrolled, role grants will require a fresh authenticator code (aal2).",
           "حساس role grants اب بھی ممکن ہیں تاکہ آپ بند نہ ہوں، مگر ہر grant اس انتباہ کے ساتھ audit میں درج ہوگا۔ Settings میں Google Authenticator لگائیں؛ لگنے کے بعد role grants کے لیے تازہ کوڈ (aal2) لازمی ہوگا۔"))}</p>`;
    }
    if (gate.gate === "challenge_required") {
      return `<p class="note amber" role="alert"><b>${esc(tt(
        "Authenticator challenge required.",
        "Authenticator کوڈ درکار ہے۔"))}</b> ${esc(tt(
        "You have a verified authenticator, so sensitive role grants are refused until this session passes the authenticator challenge (aal2). Sign in again and enter the 6-digit code, then retry.",
        "آپ کا authenticator تصدیق شدہ ہے، اس لیے حساس role grants اس وقت تک رد ہوں گے جب تک یہ session authenticator کوڈ (aal2) نہ دے۔ دوبارہ سائن ان کر کے 6 ہندسوں کا کوڈ دیں۔"))}</p>`;
    }
    if (gate.gate === "ok_aal2") {
      return `<p class="note" role="status">${esc(tt(
        "Authenticator verified for this session (aal2); sensitive role grants are permitted.",
        "اس session کے لیے authenticator تصدیق شدہ ہے (aal2)؛ حساس role grants کی اجازت ہے۔"))}</p>`;
    }
    return "";
  }

  function staleWarning(backup) {
    if (!backup) return "";
    if (backup.stale) {
      return `<p class="note amber" role="alert"><b>${esc(tt(
        "Stale backup warning.", "پرانے backup کی تنبیہ۔"))}</b> ${esc(
        backup.warning || tt(
          "No fresh passing backup run is recorded.",
          "کوئی تازہ کامیاب backup درج نہیں ہے۔"))}</p>`;
    }
    return `<p class="note" role="status">${esc(tt(
      "Backup is within the alert threshold.",
      "Backup مقررہ حد کے اندر ہے۔"))}</p>`;
  }

  function backupHtml(backup) {
    const runs = backup?.recent_runs || [];
    return `<div class="card"><h3>${esc(tt(
      "Backups (real records only)", "Backups (صرف اصل ریکارڈ)"))}</h3>
      ${staleWarning(backup)}
      <p class="fn-meta">${esc(tt("Runs", "Runs"))}: ${esc(
        backup?.total_runs ?? 0)} · ${esc(tt("pass", "کامیاب"))} ${esc(
        backup?.pass_runs ?? 0)} · ${esc(tt("fail", "ناکام"))} ${esc(
        backup?.fail_runs ?? 0)} · ${esc(tt(
        "latest passing", "آخری کامیاب"))}: ${esc(
        when(backup?.latest_pass_at))} (${esc(
        backup?.latest_pass_age_hours ?? "—")}h / ${esc(
        backup?.threshold_hours ?? "—")}h)</p>
      ${runs.length ? `<div style="overflow-x:auto"><table><thead><tr>
        <th>${esc(tt("When", "کب"))}</th><th>${esc(tt("Kind", "قسم"))}</th>
        <th>${esc(tt("Status", "حالت"))}</th>
        <th>${esc(tt("Note", "نوٹ"))}</th></tr></thead><tbody>
        ${runs.map((r) => `<tr><td>${esc(when(r.created_at))}</td>
          <td dir="ltr">${esc(r.kind)}</td><td dir="ltr">${esc(r.status)}</td>
          <td>${esc(r.note || "")}</td></tr>`).join("")}
        </tbody></table></div>`
        : `<p>${esc(tt("No backup run has ever been recorded.",
          "ابھی تک کوئی backup run درج نہیں ہوا۔"))}</p>`}
      <p class="fn-meta">${esc(tt(
        "This panel only displays recorded runs; it cannot create or fake a backup.",
        "یہ panel صرف درج شدہ runs دکھاتا ہے؛ یہ backup بنا یا جعلی دکھا نہیں سکتا۔"))}</p></div>`;
  }

  function integrationRows(overview) {
    return (overview?.integrations || []).map((i) => ({
      key: i.key, label: i.label, status: i.status,
      detail: i.detail || "" }));
  }
  function integrationsHtml(overview) {
    const rows = integrationRows(overview);
    return `<div class="card"><h3>${esc(tt(
      "Integration status", "Integration کی حالت"))}</h3>
      <div style="overflow-x:auto"><table><thead><tr>
      <th>${esc(tt("Service", "سروس"))}</th>
      <th>${esc(tt("Status", "حالت"))}</th>
      <th>${esc(tt("Detail", "تفصیل"))}</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td>${esc(r.label)}</td>
        <td dir="ltr"><b>${esc(r.status)}</b></td>
        <td>${esc(r.detail)}</td></tr>`).join("")}
      </tbody></table></div>
      <p class="fn-meta">${esc(tt(
        "setup_required means the provider is not configured yet; nothing here pretends otherwise. Payments, home tuition and the verification fee stay OFF.",
        "setup_required کا مطلب ہے provider ابھی لگا نہیں؛ یہاں کچھ جعلی نہیں دکھایا جاتا۔ ادائیگی، home tuition اور verification fee بند رہیں گے۔"))}</p></div>`;
  }

  function errorsHtml(overview) {
    const e = overview?.error_logs || {};
    const alerts = overview?.alerts?.alerts || [];
    return `<div class="card"><h3>${esc(tt(
      "Error logs & alerts", "Error logs اور alerts"))}</h3>
      <p class="fn-meta">1h: ${esc(e.last_1h ?? 0)} · 24h: ${esc(
        e.last_24h ?? 0)} · 7d: ${esc(e.last_7d ?? 0)} · ${esc(tt(
        "active alerts", "فعال alerts"))}: ${esc(alerts.length)}</p>
      ${alerts.length ? `<ul>${alerts.map((a) =>
        `<li dir="ltr"><b>${esc(a.kind)}</b> ${esc(
          a.value ?? a.value_hours ?? "")}</li>`).join("")}</ul>` : ""}
      ${(e.recent || []).length ? `<ul>${e.recent.map((r) =>
        `<li><span class="fn-meta">${esc(when(r.created_at))} · ${esc(
          r.kind)}${r.route ? " · " + esc(r.route) : ""}</span><br>${esc(
          r.message)}</li>`).join("")}</ul>`
        : `<p>${esc(tt("No error logs recorded.",
          "کوئی error log درج نہیں۔"))}</p>`}</div>`;
  }

  function incidentHtml(inc, viewer) {
    const active = inc.status !== "resolved";
    const staffOpts = (viewer?.staff || []).map((s) =>
      `<option value="${esc(s.id)}"${String(s.id) === String(inc.owner_id)
        ? " selected" : ""}>${esc(s.display_name)} (${esc(s.role)})</option>`
    ).join("");
    return `<div class="card" data-p27c-incident="${esc(inc.id)}">
      <h3>${esc(inc.title)}</h3>
      <p><span class="fn-meta">${esc(severityLabel(inc.severity))} · ${esc(
        statusLabel(inc.status))} · ${esc(inc.source)} · ${esc(tt(
        "owner", "مالک"))}: ${esc(inc.owner_name || tt(
        "unassigned", "غیر مقرر"))} · ${esc(tt("opened", "کھلا"))} ${esc(
        when(inc.created_at))} · ${esc(inc.note_count ?? 0)} ${esc(tt(
        "timeline notes", "timeline نوٹس"))}</span></p>
      <p>${esc(inc.description)}</p>
      ${inc.resolution ? `<p class="fn-meta">${esc(tt(
        "Resolution", "حل"))}: ${esc(inc.resolution)}</p>` : ""}
      <div class="form-actions">
        <button class="btn" type="button" data-p27c-timeline="${esc(inc.id)}">${esc(
          tt("Timeline", "Timeline"))}</button>
        ${active && viewer?.can_acknowledge && inc.status !== "acknowledged"
          ? `<button class="btn" type="button" data-p27c-ack="${esc(inc.id)}">${esc(
              tt("Acknowledge", "تسلیم کریں"))}</button>` : ""}
      </div>
      <div data-p27c-detail="${esc(inc.id)}"></div>
      ${viewer?.can_note ? `<form data-p27c-note="${esc(inc.id)}">
        <label>${esc(tt("Add timeline note", "Timeline نوٹ شامل کریں"))}
          <input name="body" required minlength="3" maxlength="4000"></label>
        <div class="form-actions"><button class="btn" type="submit">${esc(
          tt("Add note", "نوٹ شامل کریں"))}</button></div></form>` : ""}
      ${active && viewer?.can_resolve ? `<form data-p27c-resolve="${esc(inc.id)}">
        <label>${esc(tt("Resolution (required, super admin)",
          "حل (لازمی، super admin)"))}
          <input name="note" required minlength="10" maxlength="4000"></label>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${esc(
          tt("Resolve incident", "Incident حل کریں"))}</button></div></form>` : ""}
      ${!active && viewer?.can_resolve ? `<form data-p27c-reopen="${esc(inc.id)}">
        <label>${esc(tt("Reopen reason (required, super admin)",
          "دوبارہ کھولنے کی وجہ (لازمی، super admin)"))}
          <input name="note" required minlength="10" maxlength="4000"></label>
        <div class="form-actions"><button class="btn" type="submit">${esc(
          tt("Reopen incident", "Incident دوبارہ کھولیں"))}</button></div></form>` : ""}
      ${viewer?.can_assign ? `<form data-p27c-assign="${esc(inc.id)}">
        <label>${esc(tt("Owner (super admin)", "مالک (super admin)"))}
          <select name="owner"><option value="">${esc(tt(
            "Unassigned", "غیر مقرر"))}</option>${staffOpts}</select></label>
        <div class="form-actions"><button class="btn" type="submit">${esc(
          tt("Assign owner", "مالک مقرر کریں"))}</button></div></form>
      <form data-p27c-severity="${esc(inc.id)}">
        <label>${esc(tt("Severity (super admin)", "شدت (super admin)"))}
          <select name="severity">${SEVERITIES.map((s) =>
            `<option value="${s}"${s === inc.severity ? " selected" : ""}>${esc(
              severityLabel(s))}</option>`).join("")}</select></label>
        <div class="form-actions"><button class="btn" type="submit">${esc(
          tt("Change severity", "شدت بدلیں"))}</button></div></form>` : ""}
    </div>`;
  }

  async function mountIncidents(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.",
        "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt(
        "Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    let overview, list;
    try {
      [overview, list] = await Promise.all([
        rpc("tuvio_superadmin_ops_overview", {}),
        rpc("tuvio_incident_list", { p_status: null, p_severity: null,
          p_limit: 50 })]);
    } catch (e) {
      el.innerHTML = `<p class="note amber">${esc(tt(
        "Incident oversight is for admin, super admin and CEO (read-only). The server refused this account:",
        "Incident نگرانی admin، super admin اور CEO (صرف پڑھنا) کے لیے ہے۔ سرور نے رد کیا:"))} ${esc(e.message)}</p>`;
      return;
    }
    const viewer = { ...(list.viewer || {}), staff: list.staff || [] };
    const counts = list.counts || {};
    const sevOpts = SEVERITIES.map((s) =>
      `<option value="${s}">${esc(severityLabel(s))}</option>`).join("");
    const srcOpts = SOURCES.map((s) =>
      `<option value="${s}">${esc(s)}</option>`).join("");
    const staffOpts = (list.staff || []).map((s) =>
      `<option value="${esc(s.id)}">${esc(s.display_name)} (${esc(s.role)})</option>`
    ).join("");
    el.innerHTML = `
      <div id="p27c-out"></div>
      ${gateBanner(overview.sensitive_grant_gate)}
      <div class="card"><h3>${esc(tt("Incident register",
        "Incident رجسٹر"))}</h3>
        <p class="fn-meta">${esc(tt("active", "فعال"))}: ${esc(
          counts.active ?? 0)} · ${esc(tt("critical active",
          "سنگین فعال"))}: ${esc(counts.critical_active ?? 0)} · ${esc(tt(
          "unassigned", "غیر مقرر"))}: ${esc(
          counts.unassigned_active ?? 0)} · ${esc(tt("resolved",
          "حل شدہ"))}: ${esc(counts.resolved ?? 0)} · ${esc(tt("total",
          "کل"))}: ${esc(counts.total ?? 0)}</p>
        ${viewer.read_only ? `<p class="fn-meta">${esc(tt(
          "CEO view is read-only.", "CEO منظر صرف پڑھنے کے لیے ہے۔"))}</p>` : ""}
      </div>
      ${backupHtml(overview.backup)}
      ${integrationsHtml(overview)}
      ${errorsHtml(overview)}
      ${viewer.can_open ? `<div class="card"><h3>${esc(tt(
        "Open an incident", "Incident کھولیں"))}</h3>
        <form id="p27c-open">
          <label>${esc(tt("Title", "عنوان"))}
            <input name="title" required minlength="3" maxlength="200"></label>
          <label>${esc(tt("Description", "تفصیل"))}
            <textarea name="description" required minlength="10"
              maxlength="4000" rows="3"></textarea></label>
          <div class="form-grid">
            <label>${esc(tt("Severity", "شدت"))}
              <select name="severity">${sevOpts}</select></label>
            <label>${esc(tt("Source", "ذریعہ"))}
              <select name="source">${srcOpts}</select></label>
            <label>${esc(tt("Owner", "مالک"))}
              <select name="owner"><option value="">${esc(tt(
                "Unassigned", "غیر مقرر"))}</option>${staffOpts}</select></label>
          </div>
          <div class="form-actions"><button class="btn btn-primary"
            type="submit">${esc(tt("Open incident",
            "Incident کھولیں"))}</button></div>
        </form></div>` : ""}
      <div class="card"><h3>${esc(tt("Incidents", "Incidents"))}</h3>
        <form id="p27c-filter"><div class="form-grid">
          <label>${esc(tt("Status", "حالت"))}
            <select name="status"><option value="">${esc(tt(
              "All", "تمام"))}</option>
              <option value="active">${esc(tt("Active", "فعال"))}</option>
              ${["open", "acknowledged", "reopened", "resolved"].map((s) =>
                `<option value="${s}">${esc(statusLabel(s))}</option>`).join("")}
            </select></label>
          <label>${esc(tt("Severity", "شدت"))}
            <select name="severity"><option value="">${esc(tt(
              "All", "تمام"))}</option>${sevOpts}</select></label>
        </div><div class="form-actions"><button class="btn" type="submit">${esc(
          tt("Filter", "چھانٹیں"))}</button></div></form>
      </div>
      <div id="p27c-list">${(list.incidents || []).length
        ? list.incidents.map((i) => incidentHtml(i, viewer)).join("")
        : `<p class="note">${esc(tt("No incidents recorded.",
            "کوئی incident درج نہیں۔"))}</p>`}</div>`;

    const out = el.querySelector("#p27c-out");
    const refresh = async () => { await mountIncidents(el); };
    const act = async (fn, msg) => {
      try { await fn(); out.innerHTML = okHtml(msg); await refresh(); }
      catch (e) { out.innerHTML = errHtml(e); }
    };
    el.querySelector("#p27c-open")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      act(() => rpc("tuvio_incident_open", {
        p_title: f.get("title"), p_description: f.get("description"),
        p_severity: f.get("severity"), p_source: f.get("source"),
        p_owner_id: f.get("owner") || null,
        p_idempotency_key: `p27c-${Date.now()}-${Math.random()
          .toString(36).slice(2, 10)}` }),
        tt("Incident opened and audit-logged.",
           "Incident کھل گیا اور audit میں درج ہوا۔"));
    });
    el.querySelector("#p27c-filter")?.addEventListener("submit",
      async (ev) => {
        ev.preventDefault();
        const f = new FormData(ev.target);
        try {
          const filtered = await rpc("tuvio_incident_list", {
            p_status: f.get("status") || null,
            p_severity: f.get("severity") || null, p_limit: 50 });
          el.querySelector("#p27c-list").innerHTML =
            (filtered.incidents || []).length
              ? filtered.incidents.map((i) => incidentHtml(i, viewer)).join("")
              : `<p class="note">${esc(tt("No incidents match.",
                  "کوئی incident نہیں ملا۔"))}</p>`;
          bindList();
        } catch (e) { out.innerHTML = errHtml(e); }
      });
    function bindList() {
      el.querySelectorAll("[data-p27c-ack]").forEach((b) =>
        b.addEventListener("click", () => act(() =>
          rpc("tuvio_incident_transition", {
            p_id: b.dataset.p27cAck, p_action: "acknowledge",
            p_note: null }),
          tt("Incident acknowledged.", "Incident تسلیم ہو گیا۔"))));
      el.querySelectorAll("[data-p27c-timeline]").forEach((b) =>
        b.addEventListener("click", async () => {
          const box = el.querySelector(
            `[data-p27c-detail="${b.dataset.p27cTimeline}"]`);
          try {
            const d = await rpc("tuvio_incident_detail",
              { p_id: b.dataset.p27cTimeline });
            box.innerHTML = `<ul>${(d.timeline || []).map((n) =>
              `<li><span class="fn-meta">${esc(when(n.created_at))} · ${esc(
                n.kind)} · ${esc(n.author_name || "")}</span><br>${esc(
                n.body)}</li>`).join("")}</ul>`;
          } catch (e) { box.innerHTML = errHtml(e); }
        }));
      const formAct = (sel, fn, msg) =>
        el.querySelectorAll(sel).forEach((form) =>
          form.addEventListener("submit", (ev) => {
            ev.preventDefault();
            act(() => fn(form, new FormData(form)), msg);
          }));
      formAct("[data-p27c-note]", (form, f) =>
        rpc("tuvio_incident_add_note",
          { p_id: form.dataset.p27cNote, p_body: f.get("body") }),
        tt("Timeline note added.", "Timeline نوٹ شامل ہوا۔"));
      formAct("[data-p27c-resolve]", (form, f) =>
        rpc("tuvio_incident_transition", {
          p_id: form.dataset.p27cResolve, p_action: "resolve",
          p_note: f.get("note") }),
        tt("Incident resolved.", "Incident حل ہو گیا۔"));
      formAct("[data-p27c-reopen]", (form, f) =>
        rpc("tuvio_incident_transition", {
          p_id: form.dataset.p27cReopen, p_action: "reopen",
          p_note: f.get("note") }),
        tt("Incident reopened.", "Incident دوبارہ کھل گیا۔"));
      formAct("[data-p27c-assign]", (form, f) =>
        rpc("tuvio_incident_assign", {
          p_id: form.dataset.p27cAssign,
          p_owner_id: f.get("owner") || null, p_note: null }),
        tt("Incident owner updated.", "Incident مالک بدل گیا۔"));
      formAct("[data-p27c-severity]", (form, f) =>
        rpc("tuvio_incident_set_severity", {
          p_id: form.dataset.p27cSeverity,
          p_severity: f.get("severity"), p_note: null }),
        tt("Incident severity updated.", "Incident شدت بدل گئی۔"));
    }
    bindList();
  }

  /* ================= routes / nav (phase25c pattern) ================= */
  const P27C = {
    "super-admin/incidents": [tt("Incidents & ops oversight",
      "Incidents اور نگرانی"),
      tt("Incident register, real backup status with stale warning, error logs, integration status, and the authenticator gate for sensitive role grants.",
         "Incident رجسٹر، اصل backup حالت مع پرانے backup تنبیہ، error logs، integration حالت، اور حساس role grants کے لیے authenticator شرط۔"),
      mountIncidents]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P27C).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p27cWrapped) {
    window.TuvioFunctional.__p27cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P27C[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P27C[page][2](el); }
          catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user
        || !["admin", "super_admin", "ceo"].includes(role())) return;
    if (nav.querySelector('a[href="/super-admin/incidents"]')) return;
    const a = document.createElement("a");
    a.href = "/super-admin/incidents";
    a.textContent = tt("Incidents & ops", "Incidents اور نگرانی");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined"
      && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p27cT);
      window.__p27cT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P27C[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { SEVERITIES, SOURCES, severityLabel, statusLabel,
    gateBanner, staleWarning, backupHtml, integrationRows,
    integrationsHtml, errorsHtml, incidentHtml,
    routes: Object.keys(P27C),
    rpcs: ["tuvio_superadmin_ops_overview", "tuvio_incident_list",
      "tuvio_incident_detail", "tuvio_incident_open",
      "tuvio_incident_transition", "tuvio_incident_add_note",
      "tuvio_incident_assign", "tuvio_incident_set_severity"] };
  if (typeof window !== "undefined") window.LerestaPhase27C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
