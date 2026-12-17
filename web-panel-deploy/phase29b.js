"use strict";
/* Phase 29B (2026-12-17): backup-staleness scheduler status page
   (migration 0095), route /super-admin/backup-status. Rows 90/140
   remainder. Shows REAL tuvio_backup_runs only: state fresh / stale /
   unknown (no run is never shown as fresh), age vs the admin-set
   threshold (default 168h), verified gap for legacy runs without
   evidence, the ONE managed staleness incident, daily pg_cron
   scheduler state, and provider setup_required. Recording a run is
   super-admin only with evidence reference + valid checksum; the
   server re-checks and auto-resolves the incident when fresh.
   Nothing here creates or fabricates a backup. Leresta independent
   marketplace; HAMNA separate/unlinked, Quran only a subject
   category. Payments/home/verification OFF; noindex (coordinator
   adds the /super-admin/backup-status header). Coordinator wires the
   script tag after phase28c.js -- see README-patch.md. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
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

  const KINDS = ["export_counts", "restore_rehearsal", "manual_snapshot"];
  const SEVERITIES = ["critical", "high", "medium", "low"];
  const kindLabel = (k) => ({
    export_counts: tt("Export counts", "Export counts"),
    restore_rehearsal: tt("Restore rehearsal", "Restore rehearsal"),
    manual_snapshot: tt("Manual snapshot", "Manual snapshot")
  }[k] || String(k || ""));
  const stateLabel = (s) => ({
    fresh: tt("Fresh", "تازہ"),
    stale: tt("Stale", "پرانا"),
    unknown_no_run: tt("Unknown — no backup run recorded",
      "نامعلوم — کوئی backup run درج نہیں"),
    unknown_no_verified_run: tt("Unknown — no verified backup run",
      "نامعلوم — کوئی verified backup run نہیں")
  }[s] || String(s || ""));

  /* Client mirrors of the server validators (server is authoritative). */
  function checksumValid(p) {
    if (!p) return false;
    const s = String(p).trim();
    if (/^[0-9a-fA-F]+$/.test(s))
      return [32, 40, 64, 96, 128].includes(s.length);
    return /^md5:[0-9a-f]{32}$/i.test(s)
      || /^sha1:[0-9a-f]{40}$/i.test(s)
      || /^sha256:[0-9a-f]{64}$/i.test(s)
      || /^sha384:[0-9a-f]{96}$/i.test(s)
      || /^sha512:[0-9a-f]{128}$/i.test(s);
  }
  function evidenceValid(p) {
    if (!p) return false;
    const s = String(p).trim();
    return s.length >= 8 && s.length <= 500
      && !/^(javascript|data|vbscript):/i.test(s);
  }
  function parseCounts(text) {
    const s = String(text || "").trim();
    if (!s) return {};
    const v = JSON.parse(s);
    if (!v || typeof v !== "object" || Array.isArray(v))
      throw new Error(tt("Table counts must be a JSON object.",
        "Table counts JSON object ہونا چاہیے۔"));
    return v;
  }

  function stateBanner(st) {
    if (!st) return "";
    if (st.stale) {
      return `<p class="note amber" role="alert"><b>${esc(tt(
        "Backup needs action.", "Backup پر کارروائی درکار ہے۔"))}</b> ${esc(
        st.warning || tt("No fresh passing backup run is recorded.",
          "کوئی تازہ کامیاب backup درج نہیں ہے۔"))}</p>`;
    }
    if (st.verification_gap) {
      return `<p class="note amber" role="alert"><b>${esc(tt(
        "Fresh, but not verified.", "تازہ ہے مگر verified نہیں۔"))}</b> ${esc(
        st.warning || "")}</p>`;
    }
    return `<p class="note" role="status"><b>${esc(tt(
      "Backup is fresh and verified.",
      "Backup تازہ اور verified ہے۔"))}</b> ${esc(tt(
      "Latest verified run is within the threshold.",
      "آخری verified run مقررہ حد کے اندر ہے۔"))}</p>`;
  }

  function runsHtml(st) {
    const runs = st?.recent_runs || [];
    if (!runs.length) return `<p>${esc(tt(
      "No backup run has ever been recorded.",
      "ابھی تک کوئی backup run درج نہیں ہوا۔"))}</p>`;
    return `<div style="overflow-x:auto"><table><thead><tr>
      <th>${esc(tt("Completed", "مکمل ہوا"))}</th>
      <th>${esc(tt("Kind", "قسم"))}</th>
      <th>${esc(tt("Status", "حالت"))}</th>
      <th>${esc(tt("Verified", "Verified"))}</th>
      <th>${esc(tt("Evidence reference", "Evidence reference"))}</th>
      <th>${esc(tt("Checksum", "Checksum"))}</th>
      <th>${esc(tt("Note", "نوٹ"))}</th></tr></thead><tbody>
      ${runs.map((r) => `<tr>
        <td>${esc(when(r.basis_at || r.created_at))}</td>
        <td>${esc(kindLabel(r.kind))}</td>
        <td dir="ltr">${esc(r.status)}</td>
        <td>${r.verified ? esc(tt("Yes", "ہاں")) : esc(tt("No", "نہیں"))}</td>
        <td dir="ltr" style="word-break:break-all">${esc(r.evidence_ref || "—")}</td>
        <td dir="ltr" style="word-break:break-all">${esc(r.checksum || "—")}</td>
        <td>${esc(r.note || "")}</td></tr>`).join("")}
      </tbody></table></div>`;
  }

  function incidentHtml(st) {
    const inc = st?.incident;
    if (!inc) return `<p>${esc(tt(
      "No backup-staleness incident has been opened.",
      "ابھی تک backup-staleness incident نہیں کھلا۔"))}</p>`;
    return `<p><b>${esc(inc.title)}</b><br>
      <span class="fn-meta">${esc(inc.severity)} · ${esc(inc.status)} · ${esc(tt(
        "owner", "مالک"))}: ${esc(inc.owner_name || tt(
        "unassigned", "غیر مقرر"))} · ${esc(tt("opened", "کھلا"))} ${esc(
        when(inc.created_at))}</span></p>
      ${inc.resolution ? `<p class="fn-meta">${esc(tt("Resolution", "حل"))}: ${esc(inc.resolution)}</p>` : ""}
      <p><a href="/super-admin/incidents">${esc(tt(
        "Open the incident register", "Incident رجسٹر کھولیں"))}</a></p>`;
  }

  function statusHtml(st) {
    const sch = st?.scheduler || {};
    return `${stateBanner(st)}
    <div class="card"><h3>${esc(tt("Backup status (real records only)",
      "Backup حالت (صرف اصل ریکارڈ)"))}</h3>
      <p class="fn-meta">${esc(tt("State", "حالت"))}: <b>${esc(stateLabel(st?.state))}</b>
      · ${esc(tt("age", "عمر"))}: ${esc(st?.age_hours ?? "—")}h / ${esc(st?.threshold_hours ?? "—")}h
      · ${esc(tt("basis", "بنیاد"))}: <span dir="ltr">${esc(st?.basis || "")}</span>
      · ${esc(tt("verified-only basis", "صرف verified بنیاد"))}: ${st?.require_verified_for_freshness ? esc(tt("on", "آن")) : esc(tt("off", "بند"))}</p>
      <p class="fn-meta">${esc(tt("Latest passing", "آخری کامیاب"))}: ${esc(when(st?.latest_pass_at))} (${esc(st?.latest_pass_age_hours ?? "—")}h)
      · ${esc(tt("latest verified", "آخری verified"))}: ${esc(when(st?.latest_verified_at))} (${esc(st?.latest_verified_age_hours ?? "—")}h)</p>
      <p class="fn-meta">${esc(tt("Runs", "Runs"))}: ${esc(st?.total_runs ?? 0)}
      · ${esc(tt("pass", "کامیاب"))} ${esc(st?.pass_runs ?? 0)}
      · ${esc(tt("fail", "ناکام"))} ${esc(st?.fail_runs ?? 0)}
      · ${esc(tt("verified", "verified"))} ${esc(st?.verified_runs ?? 0)}</p>
      <p class="fn-meta">${esc(tt(
        "A verified run means: passing status, evidence reference, and a valid checksum. Legacy runs without evidence are shown truthfully as not verified.",
        "Verified run کا مطلب ہے: کامیاب حالت، evidence reference، اور درست checksum۔ پرانے runs بغیر evidence کے سچائی سے not verified دکھائے جاتے ہیں۔"))}</p>
    </div>
    <div class="card"><h3>${esc(tt("Staleness scheduler",
      "Staleness scheduler"))}</h3>
      <p class="fn-meta">${esc(tt("Daily job", "روزانہ job"))}: <span dir="ltr">${esc(sch.jobname || "leresta-backup-staleness-daily")}</span>
      · ${sch.present ? esc(tt("scheduled", "مقرر ہے")) : esc(tt("not scheduled", "مقرر نہیں"))}
      ${sch.schedule ? `· <span dir="ltr">${esc(sch.schedule)} UTC</span>` : ""}
      · ${sch.active ? esc(tt("active", "فعال")) : esc(tt("inactive", "غیر فعال"))}</p>
      <p class="fn-meta">${esc(tt("Last check", "آخری جانچ"))}: ${esc(when(sch.last_checked_at))}
      · ${esc(tt("state", "حالت"))}: <span dir="ltr">${esc(sch.last_state || "—")}</span>
      · ${esc(tt("action", "کارروائی"))}: <span dir="ltr">${esc(sch.last_action || "—")}</span>
      · ${esc(tt("last notified", "آخری اطلاع"))}: ${esc(when(sch.last_notified_at))}
      · ${esc(tt("re-notify every", "دوبارہ اطلاع ہر"))} ${esc(sch.repeat_hours ?? "—")}h</p>
      <p class="fn-meta">${esc(tt(
        "When stale, the scheduler opens or updates one incident and notifies admins; when a fresh verified run is recorded it auto-resolves. It never creates or fabricates a backup.",
        "جب backup پرانا ہو تو scheduler ایک incident کھولتا یا تازہ کرتا ہے اور admins کو اطلاع دیتا ہے؛ تازہ verified run درج ہونے پر خود حل کر دیتا ہے۔ یہ کبھی backup بناتا یا جعلی نہیں دکھاتا۔"))}</p>
      <p class="fn-meta"><b dir="ltr">${esc(st?.provider_status || "setup_required")}</b> — ${esc(tt(
        "a real backup provider/schedule is not connected yet. Run a real backup, then record it below with evidence and checksum.",
        "اصل backup provider/schedule ابھی جڑا نہیں ہے۔ اصل backup چلائیں، پھر نیچے evidence اور checksum کے ساتھ درج کریں۔"))}</p>
      ${st?.can_check ? `<div class="form-actions"><button class="btn" type="button" id="p29b-check">${esc(tt(
        "Run staleness check now", "ابھی staleness جانچ چلائیں"))}</button></div>` : ""}
    </div>
    <div class="card"><h3>${esc(tt("Managed incident",
      "Managed incident"))}</h3>${incidentHtml(st)}</div>
    <div class="card"><h3>${esc(tt("Recent backup runs",
      "حالیہ backup runs"))}</h3>${runsHtml(st)}
      <p class="fn-meta">${esc(tt(
        "Payments, home tuition and the verification fee stay OFF.",
        "ادائیگی، home tuition اور verification fee بند رہیں گے۔"))}</p></div>`;
  }

  function recordFormHtml(st) {
    if (!st?.can_record) {
      return `<div class="card"><h3>${esc(tt("Record a verified backup run",
        "Verified backup run درج کریں"))}</h3>
        <p class="fn-meta">${esc(tt(
          "Super admin only, with evidence reference and valid checksum. This account cannot record a run.",
          "صرف super admin، evidence reference اور درست checksum کے ساتھ۔ یہ account run درج نہیں کر سکتا۔"))}</p></div>`;
    }
    const kindOpts = KINDS.map((k) =>
      `<option value="${k}">${esc(kindLabel(k))}</option>`).join("");
    return `<div class="card"><h3>${esc(tt("Record a verified backup run",
      "Verified backup run درج کریں"))}</h3>
      <p class="fn-meta">${esc(tt(
        "Only record a backup that really ran. Evidence reference (where the backup/export is kept) and checksum are required for a passing run; recording a fresh passing run auto-resolves the staleness incident.",
        "صرف وہی backup درج کریں جو واقعی چلا ہو۔ کامیاب run کے لیے evidence reference (backup/export کہاں رکھا ہے) اور checksum لازمی ہیں؛ تازہ کامیاب run درج کرنے سے staleness incident خود حل ہو جائے گا۔"))}</p>
      <form id="p29b-record">
        <div class="form-grid">
          <label>${esc(tt("Kind", "قسم"))}
            <select name="kind">${kindOpts}</select></label>
          <label>${esc(tt("Status", "حالت"))}
            <select name="status"><option value="pass">${esc(tt("Pass", "کامیاب"))}</option>
            <option value="fail">${esc(tt("Fail", "ناکام"))}</option></select></label>
          <label>${esc(tt("Completed at (optional)", "مکمل ہونے کا وقت (اختیاری)"))}
            <input name="completed_at" type="datetime-local"></label>
        </div>
        <label>${esc(tt("Evidence reference (required)", "Evidence reference (لازمی)"))}
          <input name="evidence_ref" required minlength="8" maxlength="500"
            placeholder="e.g. storage://backups/2026-12-17/export.json"></label>
        <label>${esc(tt("Checksum (required for pass)", "Checksum (کامیاب کے لیے لازمی)"))}
          <input name="checksum" dir="ltr" maxlength="140"
            placeholder="sha256:&lt;64 hex&gt;"></label>
        <label>${esc(tt("Table counts JSON (optional)", "Table counts JSON (اختیاری)"))}
          <textarea name="table_counts" rows="2" dir="ltr"
            placeholder='{"profiles":5,"payments":0}'></textarea></label>
        <label>${esc(tt("Note (optional)", "نوٹ (اختیاری)"))}
          <input name="note" maxlength="1000"></label>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${esc(tt(
          "Record verified run", "Verified run درج کریں"))}</button></div>
      </form></div>`;
  }

  function configFormHtml(st) {
    if (!st?.can_configure) {
      return `<div class="card"><h3>${esc(tt("Staleness settings",
        "Staleness settings"))}</h3>
        <p class="fn-meta">${esc(tt(
          "Admin or super admin can change the threshold. This view is read-only.",
          "Admin یا super admin حد بدل سکتا ہے۔ یہ منظر صرف پڑھنے کے لیے ہے۔"))}
        ${esc(tt("Threshold", "حد"))}: ${esc(st?.threshold_hours ?? "—")}h.</p></div>`;
    }
    const sevOpts = SEVERITIES.map((s) =>
      `<option value="${s}"${s === st.severity ? " selected" : ""}>${esc(s)}</option>`).join("");
    return `<div class="card"><h3>${esc(tt("Staleness settings (admin)",
      "Staleness settings (admin)"))}</h3>
      <form id="p29b-config">
        <div class="form-grid">
          <label>${esc(tt("Stale after (hours)", "کتنے گھنٹے بعد پرانا"))}
            <input name="threshold_hours" type="number" min="1" max="8760"
              required value="${esc(st?.threshold_hours ?? 168)}"></label>
          <label>${esc(tt("Re-notify every (hours)", "دوبارہ اطلاع ہر (گھنٹے)"))}
            <input name="repeat_hours" type="number" min="1" max="720"
              required value="${esc(st?.scheduler?.repeat_hours ?? 24)}"></label>
          <label>${esc(tt("Incident severity", "Incident شدت"))}
            <select name="severity">${sevOpts}</select></label>
        </div>
        <label><input name="require_verified" type="checkbox"
          ${st?.require_verified_for_freshness ? "checked" : ""}> ${esc(tt(
          "Freshness counts verified runs only (legacy runs without evidence do not count)",
          "تازگی صرف verified runs سے گنی جائے (بغیر evidence پرانے runs نہیں گنے جائیں گے)"))}</label>
        <div class="form-actions"><button class="btn" type="submit">${esc(tt(
          "Save settings and re-check", "Settings محفوظ کریں اور دوبارہ جانچیں"))}</button></div>
      </form></div>`;
  }

  async function mountBackupStatus(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.",
        "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt(
        "Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    let st;
    try {
      st = await rpc("tuvio_backup_status", {});
    } catch (e) {
      el.innerHTML = `<p class="note amber">${esc(tt(
        "Backup status is for admin, super admin and CEO (read-only). The server refused this account:",
        "Backup حالت admin، super admin اور CEO (صرف پڑھنا) کے لیے ہے۔ سرور نے رد کیا:"))} ${esc(e.message)}</p>`;
      return;
    }
    el.innerHTML = `<div id="p29b-out"></div>${statusHtml(st)}${recordFormHtml(st)}${configFormHtml(st)}`;
    const out = el.querySelector("#p29b-out");
    const refresh = async () => { await mountBackupStatus(el); };
    const act = async (fn, msg) => {
      try {
        const r = await fn();
        out.innerHTML = okHtml(msg(r));
        await refresh();
        const o2 = el.querySelector("#p29b-out");
        if (o2) o2.innerHTML = okHtml(msg(r));
      } catch (e) { out.innerHTML = errHtml(e); }
    };
    el.querySelector("#p29b-check")?.addEventListener("click", () =>
      act(() => rpc("tuvio_admin_check_backup_staleness", {}),
        (r) => tt(`Check done: ${r.state}, action ${r.action}.`,
          `جانچ مکمل: ${r.state}، کارروائی ${r.action}۔`)));
    el.querySelector("#p29b-record")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const evidence = String(f.get("evidence_ref") || "").trim();
      const checksum = String(f.get("checksum") || "").trim();
      const status = String(f.get("status") || "pass");
      if (!evidenceValid(evidence)) {
        out.innerHTML = errHtml(new Error(tt(
          "Evidence reference must be 8-500 characters and not a script/data URL.",
          "Evidence reference 8-500 حروف کا ہو اور script/data URL نہ ہو۔")));
        return;
      }
      if (status === "pass" && !checksumValid(checksum)) {
        out.innerHTML = errHtml(new Error(tt(
          "A passing run needs a valid checksum (md5/sha1/sha256/sha384/sha512 hex).",
          "کامیاب run کے لیے درست checksum چاہیے (md5/sha1/sha256/sha384/sha512 hex)۔")));
        return;
      }
      let counts;
      try { counts = parseCounts(f.get("table_counts")); }
      catch (e) { out.innerHTML = errHtml(e); return; }
      const completedRaw = String(f.get("completed_at") || "").trim();
      act(() => rpc("tuvio_record_verified_backup_run", {
        p_kind: f.get("kind"), p_status: status,
        p_evidence_ref: evidence,
        p_checksum: checksum || null,
        p_completed_at: completedRaw
          ? new Date(completedRaw).toISOString() : null,
        p_table_counts: counts,
        p_note: String(f.get("note") || "").trim() || null }),
        (r) => tt(`Verified run recorded. Scheduler action: ${r.sweep?.action}.`,
          `Verified run درج ہو گیا۔ Scheduler کارروائی: ${r.sweep?.action}۔`));
    });
    el.querySelector("#p29b-config")?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      act(() => rpc("tuvio_admin_set_backup_staleness", {
        p_threshold_hours: Number(f.get("threshold_hours")),
        p_repeat_hours: Number(f.get("repeat_hours")),
        p_severity: f.get("severity"),
        p_require_verified_for_freshness: f.get("require_verified") === "on" }),
        (r) => tt(`Settings saved. Scheduler action: ${r.sweep?.action}.`,
          `Settings محفوظ ہو گئیں۔ Scheduler کارروائی: ${r.sweep?.action}۔`));
    });
  }

  /* ================= routes / nav (phase27c pattern) ================= */
  const P29B = {
    "super-admin/backup-status": [tt("Backup status",
      "Backup حالت"),
      tt("Real backup runs, staleness scheduler, managed incident, and verified-run recording. No backup is ever fabricated here.",
         "اصل backup runs، staleness scheduler، managed incident، اور verified run درج کرنا۔ یہاں کبھی جعلی backup نہیں بنایا جاتا۔"),
      mountBackupStatus]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P29B).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p29bWrapped) {
    window.TuvioFunctional.__p29bWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P29B[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P29B[page][2](el); }
          catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user
        || !["admin", "super_admin", "ceo"].includes(role())) return;
    if (nav.querySelector('a[href="/super-admin/backup-status"]')) return;
    const a = document.createElement("a");
    a.href = "/super-admin/backup-status";
    a.textContent = tt("Backup status", "Backup حالت");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined"
      && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p29bT);
      window.__p29bT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P29B[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { KINDS, SEVERITIES, kindLabel, stateLabel,
    checksumValid, evidenceValid, parseCounts, stateBanner,
    statusHtml, runsHtml, incidentHtml, recordFormHtml,
    configFormHtml,
    routes: Object.keys(P29B),
    rpcs: ["tuvio_backup_status", "tuvio_admin_check_backup_staleness",
      "tuvio_record_verified_backup_run",
      "tuvio_admin_set_backup_staleness"] };
  if (typeof window !== "undefined") window.LerestaPhase29B = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
