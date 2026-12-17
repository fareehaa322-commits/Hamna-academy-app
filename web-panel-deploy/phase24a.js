"use strict";
/* Phase 24A (2026-12-17): async admin export jobs (migration 0082),
   route /admin/export-jobs. Row 91 remainder: the synchronous export
   on /admin/operations (phase13) caps at 5000 rows; this page creates
   background export jobs up to 50000 rows using the SAME entity/filter
   allowlist, safe columns and permission gates server-side
   (admin_export, plus admin_export_sensitive for users/payments/
   payouts/audit; CEO aggregate-only is refused by the server).
   Jobs are processed in 1000-row chunks by an admin or the 5-minute
   schedule; results expire after 7 days; download assembles the
   audited RPC pages in the browser. No contact numbers, meeting
   links, storage paths or message bodies are ever exported.
   Leresta independent marketplace; HAMNA separate/unlinked, Quran
   only a subject category. Payments/home-tuition/verification-fee
   OFF; noindex (coordinator adds the /admin/export-jobs header).
   Coordinator wires the script tag after phase23b.js (index + SEO
   shells) -- see README-patch.md. */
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
  const isAdmin = () => ["admin", "super_admin"].includes(role());
  const when = (iso) => {
    try {
      return iso ? new Date(iso).toLocaleString(undefined,
        { dateStyle: "medium", timeStyle: "short" }) : "";
    } catch { return String(iso || ""); }
  };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt(
    "That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const okHtml = (m) => `<p class="note" role="status">${esc(m)}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const downloadFile = (name, text, type) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  /* Mirror of the server allowlist (0038 tuvio_admin_entity_meta) for
     labels only -- the server re-validates entity, filters and both
     export permissions on create and again on download. */
  const ENTITIES = [
    ["users", true], ["tutors", false], ["institutes", false],
    ["requirements", false], ["offers", false], ["bookings", false],
    ["tickets", false], ["reviews", false], ["reports", false],
    ["appeals", false], ["announcements", false], ["posts", false],
    ["resources", false], ["audit", true], ["payments", true],
    ["payouts", true]
  ].map(([entity, sensitive]) => ({ entity, sensitive }));

  const progressPct = (job) => {
    const target = Math.min(Number(job?.total_rows || 0),
      Number(job?.row_cap || 50000));
    if (!target) return job?.status === "completed" ? 100 : 0;
    return Math.min(100, Math.floor(
      100 * Number(job?.exported_rows || 0) / target));
  };
  const statusLabel = (s) => ({
    queued: tt("Queued", "قطار میں"), running: tt("Running", "چل رہا ہے"),
    completed: tt("Completed", "مکمل"), failed: tt("Failed", "ناکام"),
    cancelled: tt("Cancelled", "منسوخ"), expired: tt("Expired", "میعاد ختم")
  }[s] || String(s || ""));
  /* Assemble downloaded RPC pages into one file body. CSV: page 0
     carries the header, later pages are data lines only. JSON: one
     object with the same shape as the synchronous export. */
  function assembleDownload(pages, format) {
    const list = [...(pages || [])].sort((a, b) => a.page - b.page);
    if (format === "csv") {
      return list.map((p) => String(p.csv || ""))
        .filter((s) => s !== "").join("\n") + "\n";
    }
    const first = list[0] || {};
    return JSON.stringify({
      entity: first.entity, format: "json",
      exported_rows: first.exported_rows, total_rows: first.total_rows,
      truncated: !!first.truncated, columns: first.columns || [],
      rows: list.flatMap((p) => p.rows || [])
    }, null, 2);
  }
  function jobRowHtml(job, admin) {
    const pct = progressPct(job);
    const target = Math.min(Number(job.total_rows || 0),
      Number(job.row_cap || 50000));
    const active = ["queued", "running"].includes(job.status);
    return `<tr data-p24a-job="${esc(job.id)}">
      <td>${esc(job.entity)}${job.sensitive
        ? " (" + esc(tt("sensitive", "حساس")) + ")" : ""}<br>
        <span class="fn-meta">${esc(String(job.format || "").toUpperCase())} · ${esc(when(job.created_at))}</span></td>
      <td>${esc(statusLabel(job.status))}${job.truncated
        ? `<br><span class="fn-meta">${esc(tt("truncated at cap", "حد پر کٹا ہوا"))}</span>` : ""}
        ${job.error ? `<br><span class="fn-meta">${esc(job.error)}</span>` : ""}</td>
      <td><progress max="100" value="${pct}" aria-label="${esc(tt(
        "Export progress", "ایکسپورٹ پیش رفت"))}"></progress><br>
        <span class="fn-meta">${esc(job.exported_rows)} / ${esc(target)} ${esc(tt(
          "rows", "قطاریں"))} (${pct}%)${Number(job.total_rows) > target
          ? ` · ${esc(tt("of", "کل"))} ${esc(job.total_rows)}` : ""}</span></td>
      <td><span class="fn-meta">${esc(tt("expires", "میعاد ختم"))} ${esc(when(job.expires_at))}</span></td>
      <td>
        ${active && admin ? `<button class="btn" type="button" data-p24a-process="${esc(job.id)}">${esc(tt("Process now", "ابھی چلائیں"))}</button>` : ""}
        ${active ? `<button class="btn" type="button" data-p24a-cancel="${esc(job.id)}">${esc(tt("Cancel", "منسوخ"))}</button>` : ""}
        ${job.status === "completed" ? `<button class="btn btn-primary" type="button" data-p24a-download="${esc(job.id)}">${esc(tt("Download", "ڈاؤن لوڈ"))}</button>` : ""}
      </td></tr>`;
  }
  function jobsTableHtml(jobs, admin) {
    if (!jobs?.length) return `<p class="note">${esc(tt(
      "No export jobs yet. Create one above; it is processed in the background (every 5 minutes, or immediately by an admin) and stays downloadable for 7 days.",
      "ابھی کوئی ایکسپورٹ جاب نہیں۔ اوپر بنائیں؛ پس منظر میں چلے گی اور 7 دن ڈاؤن لوڈ ممکن رہے گا۔"))}</p>`;
    return `<div style="overflow-x:auto"><table><thead><tr>
      <th>${esc(tt("List", "فہرست"))}</th><th>${esc(tt("Status", "حالت"))}</th>
      <th>${esc(tt("Progress", "پیش رفت"))}</th><th>${esc(tt("Expiry", "میعاد"))}</th>
      <th>${esc(tt("Actions", "عمل"))}</th></tr></thead>
      <tbody>${jobs.map((j) => jobRowHtml(j, admin)).join("")}</tbody></table></div>`;
  }

  async function mountExportJobs(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.",
        "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt(
        "Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    let list;
    try { list = await rpc("tuvio_admin_export_jobs_list", { p_all: false }); }
    catch (e) {
      el.innerHTML = `<p class="note amber">${esc(tt(
        "Export jobs need the admin_export permission (sensitive lists also need admin_export_sensitive). The server refused this account:",
        "ایکسپورٹ جابز کے لیے admin_export اجازت چاہیے۔ سرور نے اس اکاؤنٹ کو رد کیا:"))} ${esc(e.message)}</p>`;
      return;
    }
    const admin = !!list.is_admin || isAdmin();
    el.innerHTML = `
      <p class="note">${esc(tt(
        "Large exports run as background jobs (up to 50,000 rows, in 1,000-row chunks) instead of one request. Same safe columns as the instant export on Admin operations — no contact numbers, meeting links, storage paths or message bodies. Sensitive lists (users, payments, payouts, audit) need the extra permission, every create/download is audit-logged, and results expire after 7 days. For 5,000 rows or fewer the instant export is faster.",
        "بڑے ایکسپورٹ پس منظر جاب کے طور پر چلتے ہیں (50,000 تک)۔ وہی محفوظ کالم؛ حساس فہرستوں کے لیے اضافی اجازت؛ نتیجہ 7 دن بعد ختم۔"))}</p>
      <div class="card"><h3>${esc(tt("New export job", "نئی ایکسپورٹ جاب"))}</h3>
        <form id="p24a-create-form">
          <label>${esc(tt("List", "فہرست"))}<select name="entity">${ENTITIES.map((e) =>
            `<option value="${esc(e.entity)}">${esc(e.entity)}${e.sensitive
              ? " (" + esc(tt("sensitive", "حساس")) + ")" : ""}</option>`).join("")}</select></label>
          <label>${esc(tt("Search", "تلاش"))}<input name="search" maxlength="200" placeholder="${esc(tt("text or exact ID", "متن یا درست ID"))}"></label>
          <label>${esc(tt("Status", "حالت"))}<input name="status" maxlength="60"></label>
          <label>${esc(tt("Role (users only)", "رول (صرف صارفین)"))}<input name="role" maxlength="60"></label>
          <label>${esc(tt("Country code", "ملک کوڈ"))}<input name="country" maxlength="2" placeholder="PK"></label>
          <label>${esc(tt("Created from", "تاریخ سے"))}<input name="from" type="date"></label>
          <label>${esc(tt("Created to", "تاریخ تک"))}<input name="to" type="date"></label>
          <label>${esc(tt("Format", "فارمیٹ"))}<select name="format">
            <option value="json">JSON</option><option value="csv">CSV</option></select></label>
          <label>${esc(tt("Row cap", "قطار حد"))}<select name="row_cap">
            <option>5000</option><option>10000</option>
            <option>25000</option><option selected>50000</option></select></label>
          <label><input type="checkbox" name="include_deleted"> ${esc(tt(
            "Include soft-deleted (needs soft-delete permission)",
            "نرم حذف شدہ شامل کریں"))}</label>
          <div class="form-actions">
            <button class="btn btn-primary" type="submit">${esc(tt(
              "Create export job", "ایکسپورٹ جاب بنائیں"))}</button>
          </div>
          <div aria-live="polite" id="p24a-create-out"></div>
        </form></div>
      <div class="card"><h3>${esc(tt("Your export jobs", "آپ کی ایکسپورٹ جابز"))}</h3>
        ${admin ? `<label><input type="checkbox" id="p24a-all"> ${esc(tt(
          "Show all admins' jobs", "تمام ایڈمنز کی جابز دکھائیں"))}</label>` : ""}
        <div id="p24a-jobs" aria-live="polite"></div>
        <div class="form-actions"><button class="btn" type="button" id="p24a-refresh">${esc(tt(
          "Refresh", "تازہ کریں"))}</button></div>
        <div aria-live="polite" id="p24a-jobs-out"></div>
      </div>`;

    const jobsBox = el.querySelector("#p24a-jobs");
    const jobsOut = el.querySelector("#p24a-jobs-out");
    let pollTimer = null;
    const renderJobs = (jobs) => {
      jobsBox.innerHTML = jobsTableHtml(jobs, admin);
      wireJobButtons(jobs);
      clearTimeout(pollTimer);
      if (jobs.some((j) => ["queued", "running"].includes(j.status))) {
        pollTimer = setTimeout(() => { if (el.isConnected) refresh(); }, 5000);
      }
    };
    const refresh = async () => {
      try {
        const all = !!el.querySelector("#p24a-all")?.checked;
        const r = await rpc("tuvio_admin_export_jobs_list", { p_all: all });
        renderJobs(r.jobs || []);
      } catch (e) { jobsOut.innerHTML = errHtml(e); }
    };
    const wireJobButtons = (jobs) => {
      const byId = Object.fromEntries(jobs.map((j) => [j.id, j]));
      jobsBox.querySelectorAll("[data-p24a-process]").forEach((b) =>
        b.addEventListener("click", async () => {
          b.disabled = true;
          try {
            await rpc("tuvio_admin_export_job_process",
              { p_job_id: b.dataset.p24aProcess, p_max_chunks: 10 });
            await refresh();
          } catch (e) { jobsOut.innerHTML = errHtml(e); b.disabled = false; }
        }));
      jobsBox.querySelectorAll("[data-p24a-cancel]").forEach((b) =>
        b.addEventListener("click", async () => {
          b.disabled = true;
          try {
            await rpc("tuvio_admin_export_job_cancel",
              { p_job_id: b.dataset.p24aCancel });
            jobsOut.innerHTML = okHtml(tt(
              "Export job cancelled; its partial result was deleted.",
              "ایکسپورٹ جاب منسوخ؛ جزوی نتیجہ حذف کر دیا گیا۔"));
            await refresh();
          } catch (e) { jobsOut.innerHTML = errHtml(e); b.disabled = false; }
        }));
      jobsBox.querySelectorAll("[data-p24a-download]").forEach((b) =>
        b.addEventListener("click", async () => {
          const job = byId[b.dataset.p24aDownload];
          b.disabled = true;
          try {
            const pages = [];
            let page = 0, more = true;
            while (more) {
              const r = await rpc("tuvio_admin_export_job_download",
                { p_job_id: job.id, p_page: page });
              pages.push(r);
              jobsOut.innerHTML = okHtml(tt(
                `Downloading page ${page + 1} of ${Math.max(r.pages, 1)}…`,
                `صفحہ ${page + 1} ڈاؤن لوڈ ہو رہا ہے…`));
              more = !!r.has_more; page++;
            }
            const body = assembleDownload(pages, job.format);
            downloadFile(
              `leresta-export-${job.entity}-${job.id.slice(0, 8)}.${job.format}`,
              body, job.format === "csv" ? "text/csv" : "application/json");
            jobsOut.innerHTML = okHtml(tt(
              `Downloaded ${job.exported_rows} rows${job.truncated
                ? ` (truncated at the ${job.row_cap} cap of ${job.total_rows})` : ""}. This download was audit-logged.`,
              `ڈاؤن لوڈ مکمل۔ یہ آڈٹ میں درج ہوا۔`));
          } catch (e) { jobsOut.innerHTML = errHtml(e); }
          b.disabled = false;
        }));
    };
    renderJobs(list.jobs || []);
    el.querySelector("#p24a-refresh").addEventListener("click", refresh);
    el.querySelector("#p24a-all")?.addEventListener("change", refresh);
    el.querySelector("#p24a-create-form").addEventListener("submit",
      async (ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.target);
        const out = el.querySelector("#p24a-create-out");
        const txt = (n) => String(fd.get(n) || "").trim() || null;
        try {
          const job = await rpc("tuvio_admin_export_job_create", {
            p_entity: txt("entity"), p_search: txt("search"),
            p_status: txt("status"), p_role: txt("role"),
            p_country_code: txt("country"),
            p_from: txt("from") ? `${txt("from")}T00:00:00Z` : null,
            p_to: txt("to") ? `${txt("to")}T00:00:00Z` : null,
            p_include_deleted: fd.get("include_deleted") === "on",
            p_format: txt("format") || "json",
            p_row_cap: Number(fd.get("row_cap") || 50000)
          });
          out.innerHTML = okHtml(tt(
            `Export job created for ${job.entity}: ${job.total_rows} rows match${job.truncated ? `, capped at ${job.row_cap}` : ""}. It processes in the background (every 5 minutes${admin ? ", or Process now below" : ""}) and expires ${when(job.expires_at)}.`,
            "ایکسپورٹ جاب بن گئی؛ پس منظر میں چلے گی۔"));
          await refresh();
        } catch (e) { out.innerHTML = errHtml(e); }
      });
  }

  /* ================= routes / nav (phase13 pattern) ================= */
  const P24A = {
    "admin/export-jobs": [tt("Export jobs", "ایکسپورٹ جابز"),
      tt("Background exports up to 50,000 rows: permission-gated, audit-logged, results expire after 7 days.",
         "پس منظر ایکسپورٹ 50,000 قطاروں تک؛ اجازت اور آڈٹ کے ساتھ۔"),
      mountExportJobs]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P24A).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p24aWrapped) {
    window.TuvioFunctional.__p24aWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P24A[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P24A[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user || !isAdmin()) return;
    if (nav.querySelector('a[href="/admin/export-jobs"]')) return;
    const a = document.createElement("a");
    a.href = "/admin/export-jobs";
    a.textContent = tt("Export jobs", "ایکسپورٹ جابز");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p24aT);
      window.__p24aT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P24A[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { ENTITIES, progressPct, statusLabel, assembleDownload,
    jobRowHtml, jobsTableHtml, routes: Object.keys(P24A),
    rpcs: ["tuvio_admin_export_jobs_list", "tuvio_admin_export_job_create",
      "tuvio_admin_export_job_process", "tuvio_admin_export_job_cancel",
      "tuvio_admin_export_job_download"] };
  if (typeof window !== "undefined") window.LerestaPhase24A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();