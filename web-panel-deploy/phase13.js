"use strict";
/* Phase 13 (2026-12-17): frontend integration for three live backends.
   - Admin operations (0038): permission-aware server lists with
     search/filter/pagination, KPI aggregates + timeseries, export
     (separate permission, sensitive entities extra permission,
     audit-logged server-side), soft-delete/restore with reason +
     typed confirmation, purge dry-run/typed PURGE (built-in admin).
     CEO is aggregate-only: KPI yes, lists/export no (server-enforced,
     UI hides what the catalogue says the caller cannot do).
   - Scheduling (0041): series pause/resume/cancel/extend with event
     history, teacher-replacement request + admin queue, attendance
     correction (reason mandatory) + history.
   - Learning (0051): homework assign/submit/feedback/complete/cancel,
     progress reports (draft -> publish, guardian sees published only),
     message attachments registered via tuvio_register_message_attachment
     and always labelled "not virus-scanned" (no AV scanner configured).
   Leresta is an independent marketplace; HAMNA is separate and is not
   linked or presented here. Payments/home-tuition/verification-fee OFF. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const role = () => state().profile?.role;
  const isAdmin = () => ["admin", "super_admin"].includes(role());
  const isCeo = () => role() === "ceo";
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : ""; } catch { return String(iso || ""); } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const okHtml = (m) => `<p class="note" role="status">${esc(m)}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const card = (inner) => `<article class="card">${inner}</article>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };
  const val = (v) => v == null ? "" : (typeof v === "object" ? JSON.stringify(v) : String(v));
  const download = (name, text, type) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  /* Generic nested-object renderer for KPI aggregates (no invented labels:
     keys come from the server payload itself). */
  const kvHtml = (obj, depth) => {
    if (obj == null) return `<span class="fn-meta">—</span>`;
    if (typeof obj !== "object") return esc(obj);
    if (Array.isArray(obj)) {
      if (!obj.length) return `<span class="fn-meta">${esc(tt("none", "کوئی نہیں"))}</span>`;
      if (typeof obj[0] !== "object") return esc(obj.join(", "));
      const cols = [...new Set(obj.flatMap((r) => Object.keys(r || {})))];
      return `<div style="overflow-x:auto"><table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead>
        <tbody>${obj.map((r) => `<tr>${cols.map((c) => `<td>${esc(val(r?.[c]))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    }
    return `<dl>${Object.entries(obj).map(([k, v]) =>
      `<div><dt>${esc(k)}</dt><dd>${depth > 2 ? esc(val(v)) : kvHtml(v, (depth || 0) + 1)}</dd></div>`).join("")}</dl>`;
  };

  /* ================= admin operations (0038) ================= */
  async function mountAdminOps(el) {
    if (needLogin(el)) return;
    let cat;
    try { cat = await rpc("tuvio_admin_entities", {}); }
    catch (e) {
      el.innerHTML = `<p class="note amber">${esc(tt(
        "Admin operations need an admin, CEO (aggregates only) or a staff role with the admin_lists / admin_kpi permission. The server refused this account:",
        "ایڈمن آپریشنز کے لیے ایڈمن، CEO (صرف مجموعی اعداد) یا admin_lists / admin_kpi اجازت والا اسٹاف رول چاہیے۔ سرور نے اس اکاؤنٹ کو رد کیا:"))} ${esc(e.message)}</p>`;
      return;
    }
    const entities = cat.entities || [];
    const listable = entities.filter((e) => e.can_list);
    const canSoftAny = entities.some((e) => e.can_soft_delete);
    el.innerHTML = `
      <p class="note">${esc(tt(
        "Server-side lists: only safe columns are returned (no contact numbers, meeting links, storage paths or message bodies). Export needs its own permission; sensitive lists (users, payments, payouts, audit) need the extra sensitive-export permission, and every export is audit-logged. Soft-deleted rows are hidden everywhere, kept 90 days, then purged unless history-protected.",
        "سرور سائیڈ فہرستیں: صرف محفوظ کالم آتے ہیں۔ ایکسپورٹ کی الگ اجازت ہے؛ حساس فہرستوں کے لیے اضافی اجازت چاہیے اور ہر ایکسپورٹ آڈٹ میں درج ہوتا ہے۔"))}
      ${isCeo() ? esc(tt(" CEO view is aggregate-only: KPIs below, no row lists or export.", " CEO منظر صرف مجموعی ہے۔")) : ""}</p>
      ${cat.can_kpi ? `<div class="card" id="p13-kpi"><h3>${esc(tt("Key numbers (KPI)", "اہم اعداد (KPI)"))}</h3>
        <form id="p13-kpi-form"><label>${esc(tt("Window (days)", "مدت (دن)"))}
          <select name="days">${[7, 30, 90, 365].map((d) => `<option ${d === 30 ? "selected" : ""}>${d}</option>`).join("")}</select></label>
          <label>${esc(tt("Trend bucket", "رجحان"))}<select name="bucket"><option value="day">${esc(tt("per day", "روزانہ"))}</option><option value="week">${esc(tt("per week", "ہفتہ وار"))}</option></select></label>
          <button class="btn btn-primary" type="submit">${esc(tt("Load KPIs", "KPI لوڈ کریں"))}</button></form>
        <div id="p13-kpi-out" aria-live="polite"></div></div>` : ""}
      ${listable.length ? `<div class="card"><h3>${esc(tt("Records", "ریکارڈز"))}</h3>
        <form id="p13-list-form">
          <label>${esc(tt("List", "فہرست"))}<select name="entity">${listable.map((e) =>
            `<option value="${esc(e.entity)}">${esc(e.entity)}${e.sensitive ? " (" + esc(tt("sensitive", "حساس")) + ")" : ""}${e.soft_deletable ? " (" + esc(tt("soft-deletable", "نرم حذف ممکن")) + ")" : ""}</option>`).join("")}</select></label>
          <label>${esc(tt("Search", "تلاش"))}<input name="search" maxlength="200" placeholder="${esc(tt("text or exact ID", "متن یا درست ID"))}"></label>
          <label>${esc(tt("Status", "حالت"))}<input name="status" maxlength="60"></label>
          <label>${esc(tt("Role (users only)", "رول (صرف صارفین)"))}<input name="role" maxlength="60"></label>
          <label>${esc(tt("Country code", "ملک کوڈ"))}<input name="country" maxlength="2" placeholder="PK"></label>
          <label>${esc(tt("Created from", "تاریخ سے"))}<input name="from" type="date"></label>
          <label>${esc(tt("Created to", "تاریخ تک"))}<input name="to" type="date"></label>
          <label>${esc(tt("Sort", "ترتیب"))}<select name="sort"><option value="created_desc">${esc(tt("newest first", "نئے پہلے"))}</option><option value="created_asc">${esc(tt("oldest first", "پرانے پہلے"))}</option></select></label>
          <label>${esc(tt("Per page", "فی صفحہ"))}<select name="limit"><option>10</option><option selected>25</option><option>50</option><option>100</option></select></label>
          ${canSoftAny ? `<label><input type="checkbox" name="include_deleted"> ${esc(tt("Include soft-deleted (needs soft-delete permission)", "نرم حذف شدہ شامل کریں"))}</label>` : ""}
          <div class="form-actions">
            <button class="btn btn-primary" type="submit">${esc(tt("Load list", "فہرست لوڈ کریں"))}</button>
            <button class="btn" type="button" id="p13-export-json">${esc(tt("Export JSON", "JSON ایکسپورٹ"))}</button>
            <button class="btn" type="button" id="p13-export-csv">${esc(tt("Export CSV", "CSV ایکسپورٹ"))}</button>
          </div>
          <p class="fn-meta" id="p13-export-note"></p>
        </form>
        <div id="p13-list-out" aria-live="polite"></div>
        <div class="form-actions"><button class="btn" type="button" id="p13-prev" disabled>${esc(tt("Previous page", "پچھلا صفحہ"))}</button>
        <button class="btn" type="button" id="p13-next" disabled>${esc(tt("Next page", "اگلا صفحہ"))}</button></div>
      </div>` : `<p class="note">${esc(tt("This account cannot list records (aggregate-only or no admin_lists permission).", "یہ اکاؤنٹ ریکارڈ فہرست نہیں دیکھ سکتا۔"))}</p>`}
      ${isAdmin() ? `<div class="card"><h3>${esc(tt("Purge due soft-deleted rows", "میعاد ختم نرم حذف شدہ صفائی"))}</h3>
        <p class="fn-meta">${esc(tt("Built-in admin only. Dry-run first: history-protected rows (e.g. a requirement with a booking) are skipped and counted, never force-deleted.",
          "صرف بلٹ اِن ایڈمن۔ پہلے آزمائشی چلائیں؛ تاریخ سے جڑے ریکارڈ چھوڑ دیے جاتے ہیں۔"))}</p>
        <form id="p13-purge-form">
          <label>${esc(tt("Type PURGE to really purge (leave empty for dry-run)", "اصل صفائی کے لیے PURGE لکھیں (آزمائش کے لیے خالی چھوڑیں)"))}
          <input name="confirm" autocomplete="off" placeholder="PURGE"></label>
          <button class="btn" type="submit">${esc(tt("Run purge check", "صفائی جانچ چلائیں"))}</button>
          <span aria-live="polite"></span></form></div>` : ""}`;

    const kpiForm = el.querySelector("#p13-kpi-form");
    const loadKpi = async () => {
      const out = el.querySelector("#p13-kpi-out");
      const f = new FormData(kpiForm);
      out.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
      try {
        const [k, ts] = await Promise.all([
          rpc("tuvio_admin_kpis", { p_days: Number(f.get("days")) }),
          rpc("tuvio_admin_kpi_timeseries", { p_days: Number(f.get("days")), p_bucket: String(f.get("bucket")) })]);
        const gates = k.gates || {};
        out.innerHTML = `
          <p>${["payments_enabled", "home_tuition_enabled", "verification_fee_enabled"].map((g) =>
            `<span class="badge">${esc(g)}: ${gates[g] ? "ON" : "OFF"}</span>`).join(" ")}
            <span class="fn-meta">${esc(tt("window", "مدت"))} ${esc(k.window_days)}d · ${esc(when(k.generated_at))}</span></p>
          ${k.activity == null ? `<p class="note">${esc((k.data_notes||[]).join(" ") || tt(
            "Daily/monthly active users are not shown: no analytics events exist yet, so no number is invented.",
            "روزانہ/ماہانہ فعال صارفین نہیں دکھائے جاتے: ابھی analytics events موجود نہیں۔"))}</p>` : ""}
          ${["activity", "users", "supply", "demand", "bookings", "quality", "queues", "soft_deleted", "finance_record_only"].filter((s) => k[s] != null)
            .map((s) => `<h4>${esc(s)}</h4>${kvHtml(k[s], 0)}`).join("")}
          <h4>${esc(tt("Trend", "رجحان"))} (${esc(ts.bucket)})</h4>${kvHtml(ts.series || [], 0)}`;
      } catch (e) { out.innerHTML = errHtml(e); }
    };
    if (kpiForm) { kpiForm.addEventListener("submit", (ev) => { ev.preventDefault(); loadKpi(); }); loadKpi(); }

    const form = el.querySelector("#p13-list-form");
    if (!form) return;
    let offset = 0, lastTotal = 0, lastLimit = 25;
    const filters = () => {
      const f = new FormData(form);
      return {
        p_entity: String(f.get("entity")),
        p_search: String(f.get("search") || "").trim() || null,
        p_status: String(f.get("status") || "").trim() || null,
        p_role: String(f.get("role") || "").trim() || null,
        p_country_code: String(f.get("country") || "").trim().toUpperCase() || null,
        p_from: f.get("from") ? new Date(String(f.get("from"))).toISOString() : null,
        p_to: f.get("to") ? new Date(String(f.get("to")) + "T23:59:59").toISOString() : null,
        p_include_deleted: f.get("include_deleted") === "on",
        _sort: String(f.get("sort")), _limit: Number(f.get("limit"))
      };
    };
    const metaFor = (name) => entities.find((e) => e.entity === name) || {};
    const syncExportNote = () => {
      const m = metaFor(String(new FormData(form).get("entity")));
      el.querySelector("#p13-export-note").textContent = m.can_export
        ? tt("Export allowed for this list (max 5000 rows, audit-logged).", "اس فہرست کا ایکسپورٹ ممکن ہے (زیادہ سے زیادہ 5000، آڈٹ درج)۔")
        : tt("Export is not permitted for this list on your account (separate permission; sensitive lists need the extra one). The server will refuse.",
             "آپ کے اکاؤنٹ کو اس فہرست کا ایکسپورٹ اجازت نہیں؛ سرور رد کرے گا۔");
      el.querySelector("#p13-export-json").disabled = !m.can_export;
      el.querySelector("#p13-export-csv").disabled = !m.can_export;
    };
    form.querySelector("[name=entity]").addEventListener("change", () => { offset = 0; syncExportNote(); });
    syncExportNote();

    const loadList = async () => {
      const out = el.querySelector("#p13-list-out");
      const flt = filters(); lastLimit = flt._limit;
      out.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
      try {
        const r = await rpc("tuvio_admin_list", {
          p_entity: flt.p_entity, p_search: flt.p_search, p_status: flt.p_status,
          p_role: flt.p_role, p_country_code: flt.p_country_code, p_from: flt.p_from,
          p_to: flt.p_to, p_include_deleted: flt.p_include_deleted,
          p_sort: flt._sort, p_limit: flt._limit, p_offset: offset });
        lastTotal = r.total;
        const m = metaFor(flt.p_entity);
        const cols = (r.columns || []).filter((c) => c !== "id");
        out.innerHTML = `<p><b>${esc(r.entity)}</b> · ${esc(tt("total", "کل"))} ${esc(r.total)}
          · ${esc(tt("showing", "دکھا رہے ہیں"))} ${esc((r.rows || []).length)}
          ${r.has_more ? "· " + esc(tt("more pages", "مزید صفحات")) : ""}</p>
          ${(r.rows || []).length ? `<div style="overflow-x:auto"><table><thead><tr><th>id</th>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}${m.can_soft_delete ? "<th></th>" : ""}</tr></thead>
          <tbody>${r.rows.map((row) => `<tr><td class="fn-meta">${esc(String(row.id || "").slice(0, 8))}…</td>
            ${cols.map((c) => `<td>${esc(c.endsWith("_at") || c === "created_at" ? when(row[c]) : val(row[c]))}</td>`).join("")}
            ${m.can_soft_delete ? `<td>${row.deleted_at
              ? `<button class="btn btn-sm" type="button" data-restore="${esc(row.id)}">${esc(tt("Restore", "بحال کریں"))}</button>`
              : `<button class="btn btn-sm" type="button" data-softdel="${esc(row.id)}">${esc(tt("Soft delete", "نرم حذف"))}</button>`}</td>` : ""}</tr>`).join("")}</tbody></table></div>`
          : `<p class="note">${esc(tt("No rows match. Nothing is invented to fill this list.", "کوئی ریکارڈ نہیں ملا۔"))}</p>`}
          <div id="p13-destructive"></div>`;
        el.querySelector("#p13-prev").disabled = offset <= 0;
        el.querySelector("#p13-next").disabled = !r.has_more;
        out.querySelectorAll("[data-softdel],[data-restore]").forEach((b) =>
          b.addEventListener("click", () => destructiveForm(flt.p_entity,
            b.dataset.softdel || b.dataset.restore, Boolean(b.dataset.restore))));
      } catch (e) { out.innerHTML = errHtml(e); }
    };
    const destructiveForm = (entity, id, isRestore) => {
      const host = el.querySelector("#p13-destructive");
      const word = isRestore ? "RESTORE" : "SOFT DELETE";
      host.innerHTML = card(`<h4>${esc(isRestore ? tt("Restore row", "ریکارڈ بحال کریں") : tt("Soft-delete row", "ریکارڈ نرم حذف کریں"))}</h4>
        <p class="fn-meta">${esc(entity)} · ${esc(id)}</p>
        <p>${esc(isRestore
          ? tt("The row becomes visible again. This is audit-logged.", "ریکارڈ دوبارہ نظر آئے گا۔ یہ آڈٹ میں درج ہوگا۔")
          : tt("The row is hidden everywhere and kept 90 days for restore, then purged unless history-protected. This is audit-logged and cannot be done by direct editing.",
               "ریکارڈ ہر جگہ چھپ جائے گا اور 90 دن بحالی کے لیے رکھا جائے گا۔"))}</p>
        <form id="p13-destr-form">
          <label>${esc(tt("Reason (at least 3 characters)", "وجہ (کم از کم 3 حروف)"))}<input name="reason" required minlength="3" maxlength="500"></label>
          <label>${esc(tt("Type exactly", "بالکل یہی لکھیں"))} <b>${word}</b><input name="confirm" required autocomplete="off" placeholder="${word}"></label>
          <button class="btn btn-primary" type="submit" disabled>${esc(isRestore ? tt("Restore", "بحال کریں") : tt("Soft delete", "نرم حذف"))}</button>
          <span aria-live="polite"></span></form>`);
      const f = host.querySelector("#p13-destr-form");
      const btn = f.querySelector("button[type=submit]");
      f.addEventListener("input", () => {
        btn.disabled = !(String(new FormData(f).get("confirm")) === word
          && String(new FormData(f).get("reason") || "").trim().length >= 3);
      });
      f.addEventListener("submit", async (ev) => {
        ev.preventDefault(); btn.disabled = true;
        const fd = new FormData(f);
        try {
          const r = await rpc(isRestore ? "tuvio_admin_restore" : "tuvio_admin_soft_delete",
            { p_entity: entity, p_id: id, p_reason: String(fd.get("reason")), p_confirm: String(fd.get("confirm")) });
          host.innerHTML = okHtml(isRestore
            ? tt("Restored.", "بحال ہو گیا۔")
            : `${tt("Soft-deleted. Restorable until", "نرم حذف ہو گیا۔ بحالی تک")} ${when(r.retention_until)} (${r.retention_days}d).`);
          loadList();
        } catch (e) { f.querySelector("[aria-live]").innerHTML = errHtml(e); btn.disabled = false; }
      });
      host.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };
    form.addEventListener("submit", (ev) => { ev.preventDefault(); offset = 0; loadList(); });
    el.querySelector("#p13-prev").addEventListener("click", () => { offset = Math.max(0, offset - lastLimit); loadList(); });
    el.querySelector("#p13-next").addEventListener("click", () => { offset += lastLimit; loadList(); });
    const doExport = async (format) => {
      const flt = filters();
      const note = el.querySelector("#p13-export-note");
      try {
        const r = await rpc("tuvio_admin_export", {
          p_entity: flt.p_entity, p_search: flt.p_search, p_status: flt.p_status,
          p_role: flt.p_role, p_country_code: flt.p_country_code, p_from: flt.p_from,
          p_to: flt.p_to, p_include_deleted: flt.p_include_deleted,
          p_format: format, p_limit: 5000 });
        if (format === "csv") download(`leresta-${r.entity}.csv`, r.csv || "", "text/csv");
        else download(`leresta-${r.entity}.json`, JSON.stringify(r, null, 2), "application/json");
        note.textContent = `${tt("Exported", "ایکسپورٹ ہو گیا")} ${r.row_count}/${r.total}` +
          (r.truncated ? " — " + tt("TRUNCATED at the 5000-row cap; narrow the filters for the rest.", "5000 کی حد پر کٹ گیا؛ فلٹر تنگ کریں۔") : ".");
      } catch (e) { note.innerHTML = errHtml(e); }
    };
    el.querySelector("#p13-export-json").addEventListener("click", () => doExport("json"));
    el.querySelector("#p13-export-csv").addEventListener("click", () => doExport("csv"));
    el.querySelector("#p13-purge-form")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const confirm = String(new FormData(ev.target).get("confirm") || "").trim();
      const out = ev.target.querySelector("[aria-live]");
      try {
        const r = await rpc("tuvio_admin_purge_soft_deleted",
          confirm === "PURGE" ? { p_dry_run: false, p_confirm: "PURGE" } : { p_dry_run: true, p_confirm: null });
        out.innerHTML = okHtml(`${confirm === "PURGE" ? tt("Purge done:", "صفائی مکمل:") : tt("Dry-run (nothing deleted):", "آزمائشی (کچھ حذف نہیں ہوا):")} ${JSON.stringify(r)}`);
        if (confirm === "PURGE") loadList();
      } catch (e) { out.innerHTML = errHtml(e); }
    });
    loadList();
  }

  /* ================= series lifecycle (0041) ================= */
  async function mountSeries(el) {
    if (needLogin(el)) return;
    const rows = await rpc("tuvio_my_series", { p_series_id: null }) || [];
    el.innerHTML = `<p class="note">${esc(tt(
      "Pause frees the tutor's slot; lessons inside the 12-hour cancellation window stay scheduled when a learner pauses/cancels and are reported back. Resuming is per-lesson: a lesson that now clashes stays paused and is listed. Cancel is final. History is never deleted.",
      "وقفے سے استاد کا وقت آزاد ہو جاتا ہے؛ 12 گھنٹے کی حد کے اندر والی کلاسیں برقرار رہتی ہیں۔ منسوخی حتمی ہے۔ تاریخ کبھی حذف نہیں ہوتی۔"))}</p>` +
      (rows.length ? rows.map((s) => card(`
        <h3>${esc(s.subject || tt("Weekly series", "ہفتہ وار سیریز"))} <span class="badge">${esc(s.status)}</span></h3>
        <p>${esc(tt("Weekday", "دن"))} ${esc(s.weekday)} · ${esc(String(s.local_time || "").slice(0, 5))} ${esc(s.timezone || "")}
        · ${esc(s.duration_minutes)} min · ${esc(s.starts_on)} → ${esc(s.ends_on)}</p>
        <p class="fn-meta">${esc(tt("Lessons by status", "حالت کے مطابق کلاسیں"))}: ${esc(Object.entries(s.occurrence_counts || {}).map(([k, v]) => `${k} ${v}`).join(" · ") || "—")}
        ${s.pause_reason ? `· ${esc(tt("pause reason", "وقفے کی وجہ"))}: ${esc(s.pause_reason)}` : ""}
        ${s.cancellation_reason ? `· ${esc(tt("cancel reason", "منسوخی کی وجہ"))}: ${esc(s.cancellation_reason)}` : ""}</p>
        ${(s.events || []).length ? `<details><summary>${esc(tt("Series history", "سیریز تاریخ"))} (${s.events.length})</summary>
          <ul>${s.events.map((e) => `<li>${esc(when(e.created_at))} — <b>${esc(e.action)}</b>${e.reason ? ": " + esc(e.reason) : ""} <span class="fn-meta">${esc(val(e.detail))}</span></li>`).join("")}</ul></details>` : ""}
        <div data-series-actions="${esc(s.series_id)}">
          ${s.status === "active" ? `<form data-act="pause"><label>${esc(tt("Pause reason (optional)", "وقفے کی وجہ (اختیاری)"))}<input name="reason" maxlength="500"></label>
            <button class="btn" type="submit">${esc(tt("Pause series", "سیریز روکیں"))}</button></form>` : ""}
          ${s.status === "paused" ? `<button class="btn btn-primary" type="button" data-act-btn="resume">${esc(tt("Resume series", "سیریز دوبارہ شروع کریں"))}</button>` : ""}
          ${s.status !== "cancelled" ? `<form data-act="extend"><label>${esc(tt("Extend by weeks", "کتنے ہفتے بڑھائیں"))}<input name="weeks" type="number" min="1" max="52" value="4" required></label>
            <button class="btn" type="submit">${esc(tt("Extend series", "سیریز بڑھائیں"))}</button></form>
          <form data-act="cancel"><label>${esc(tt("Cancel reason (optional)", "منسوخی کی وجہ (اختیاری)"))}<input name="reason" maxlength="500"></label>
            <label>${esc(tt("Type CANCEL SERIES to confirm (final)", "تصدیق کے لیے CANCEL SERIES لکھیں (حتمی)"))}<input name="confirm" autocomplete="off" placeholder="CANCEL SERIES"></label>
            <button class="btn" type="submit" disabled>${esc(tt("Cancel whole series", "پوری سیریز منسوخ کریں"))}</button></form>` : ""}
          <span aria-live="polite"></span>
        </div>`)).join("")
      : `<p class="note">${esc(tt("No recurring series yet. Create one from the Schedule page.", "ابھی کوئی سیریز نہیں۔ شیڈول صفحے سے بنائیں۔"))}</p>`);
    el.querySelectorAll("[data-series-actions]").forEach((box) => {
      const id = box.dataset.seriesActions;
      const out = box.querySelector("[aria-live]");
      const done = (r, label) => {
        out.innerHTML = okHtml(`${label}: ${JSON.stringify(r)}`);
        setTimeout(() => mountSeries(el), 900);
      };
      box.querySelector("[data-act-btn=resume]")?.addEventListener("click", async (ev) => {
        ev.target.disabled = true;
        try { done(await rpc("tuvio_series_resume", { p_series_id: id }), tt("Resume result (clashing lessons stay paused)", "دوبارہ شروع کا نتیجہ")); }
        catch (e) { out.innerHTML = errHtml(e); ev.target.disabled = false; }
      });
      box.querySelectorAll("form[data-act]").forEach((f) => {
        if (f.dataset.act === "cancel") {
          const btn = f.querySelector("button[type=submit]");
          f.addEventListener("input", () => {
            btn.disabled = String(new FormData(f).get("confirm")) !== "CANCEL SERIES";
          });
        }
        f.addEventListener("submit", async (ev) => {
          ev.preventDefault();
          const fd = new FormData(f);
          try {
            if (f.dataset.act === "pause")
              done(await rpc("tuvio_series_pause", { p_series_id: id, p_reason: String(fd.get("reason") || "") || null }), tt("Paused", "روک دیا گیا"));
            else if (f.dataset.act === "cancel")
              done(await rpc("tuvio_series_cancel", { p_series_id: id, p_reason: String(fd.get("reason") || "") || null }), tt("Cancelled", "منسوخ ہو گیا"));
            else if (f.dataset.act === "extend")
              done(await rpc("tuvio_series_extend", { p_series_id: id, p_weeks: Number(fd.get("weeks")) }), tt("Extended", "بڑھا دیا گیا"));
          } catch (e) { out.innerHTML = errHtml(e); }
        });
      });
    });
  }

  /* ================= replacement requests (0041) ================= */
  async function myBookings(limit) {
    const me = state().user.id;
    const rows = unwrap(await db().from("tuvio_bookings")
      .select("id,learner_id,tutor_id,guardian_id,subject_text,status,starts_at,ends_at,attendance,series_id")
      .or(`learner_id.eq.${me},tutor_id.eq.${me},guardian_id.eq.${me}`)
      .order("starts_at", { ascending: false }).limit(limit || 50)) || [];
    return rows;
  }
  async function mountReplacements(el) {
    if (needLogin(el)) return;
    const [reqs, bookings] = await Promise.all([
      rpc("tuvio_my_replacement_requests", { p_status: null }).catch(() => []),
      myBookings(50).catch(() => [])]);
    const future = bookings.filter((b) => ["accepted", "scheduled", "makeup_scheduled"].includes(b.status)
      && new Date(b.starts_at) > new Date());
    el.innerHTML = `<p class="note">${esc(tt(
      "Ask for a different teacher for one lesson or all future lessons of a series. An admin approves or rejects; the old lessons stay in history as replaced, never deleted. Paused series lessons keep their teacher until resumed.",
      "ایک کلاس یا سیریز کی تمام آئندہ کلاسوں کے لیے دوسرا استاد مانگیں۔ ایڈمن منظور یا رد کرتا ہے؛ پرانی کلاسیں تاریخ میں رہتی ہیں۔"))}</p>
      <div class="card"><h3>${esc(tt("Request a replacement teacher", "متبادل استاد کی درخواست"))}</h3>
      ${future.length ? `<form id="p13-repl-form">
        <label>${esc(tt("Lesson", "کلاس"))}<select name="booking_id">${future.map((b) =>
          `<option value="${esc(b.id)}">${esc(b.subject_text || "")} · ${esc(when(b.starts_at))} · ${esc(b.status)}${b.series_id ? " · series" : ""}</option>`).join("")}</select></label>
        <label>${esc(tt("Scope", "دائرہ"))}<select name="scope">
          <option value="single">${esc(tt("Only this lesson", "صرف یہ کلاس"))}</option>
          <option value="series_future">${esc(tt("All future lessons of the series", "سیریز کی تمام آئندہ کلاسیں"))}</option></select></label>
        <label>${esc(tt("Reason (required)", "وجہ (لازمی)"))}<input name="reason" required minlength="5" maxlength="1000"></label>
        <label>${esc(tt("Proposed tutor ID (optional, approved tutors only)", "تجویز کردہ استاد ID (اختیاری)"))}<input name="proposed" maxlength="36" placeholder="uuid"></label>
        <button class="btn btn-primary" type="submit">${esc(tt("Send request", "درخواست بھیجیں"))}</button>
        <span aria-live="polite"></span></form>`
      : `<p class="fn-meta">${esc(tt("No upcoming accepted/scheduled lessons to request a replacement for.", "کوئی آئندہ کلاس نہیں۔"))}</p>`}</div>
      <h3>${isAdmin() ? esc(tt("Replacement queue (admin)", "متبادل قطار (ایڈمن)")) : esc(tt("My replacement requests", "میری درخواستیں"))}</h3>
      ${(reqs || []).length ? reqs.map((r) => card(`
        <p><b>${esc(r.status)}</b> · ${esc(r.scope)} · ${esc(when(r.created_at))}</p>
        <p>${esc(r.reason)}</p>
        <p class="fn-meta">booking ${esc(String(r.booking_id).slice(0, 8))}… · old tutor ${esc(String(r.old_tutor_id).slice(0, 8))}…
        ${r.proposed_tutor_id ? `· proposed ${esc(String(r.proposed_tutor_id).slice(0, 8))}…` : ""}
        ${r.decision_note ? `· ${esc(r.decision_note)}` : ""}${r.result ? `· ${esc(val(r.result))}` : ""}</p>
        ${r.status === "pending" && isAdmin() ? `<form data-decide="${esc(r.id)}">
          <label>${esc(tt("New tutor ID (if none proposed)", "نیا استاد ID"))}<input name="new_tutor" maxlength="36" placeholder="uuid"></label>
          <label>${esc(tt("Decision note", "فیصلے کا نوٹ"))}<input name="note" maxlength="1000"></label>
          <button class="btn btn-primary" type="submit" name="approve" value="1">${esc(tt("Approve replacement", "تبدیلی منظور کریں"))}</button>
          <button class="btn" type="submit" name="approve" value="0">${esc(tt("Reject", "رد کریں"))}</button>
          <span aria-live="polite"></span></form>` : ""}
        ${r.status === "pending" && !isAdmin() ? `<button class="btn" type="button" data-cancel-repl="${esc(r.id)}">${esc(tt("Withdraw request", "درخواست واپس لیں"))}</button>` : ""}
      `)).join("") : `<p class="note">${esc(tt("No replacement requests.", "کوئی درخواست نہیں۔"))}</p>`}`;
    el.querySelector("#p13-repl-form")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const out = ev.target.querySelector("[aria-live]");
      try {
        await rpc("tuvio_request_teacher_replacement", {
          p_booking_id: String(fd.get("booking_id")), p_reason: String(fd.get("reason")),
          p_proposed_tutor_id: String(fd.get("proposed") || "").trim() || null,
          p_scope: String(fd.get("scope")) });
        out.innerHTML = okHtml(tt("Request sent — an admin decides.", "درخواست بھیج دی گئی — ایڈمن فیصلہ کرے گا۔"));
        setTimeout(() => mountReplacements(el), 900);
      } catch (e) { out.innerHTML = errHtml(e); }
    });
    el.querySelectorAll("[data-decide]").forEach((f) => f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(f);
      const out = f.querySelector("[aria-live]");
      try {
        const r = await rpc("tuvio_decide_teacher_replacement", {
          p_request_id: f.dataset.decide,
          p_approve: ev.submitter?.value === "1",
          p_new_tutor_id: String(fd.get("new_tutor") || "").trim() || null,
          p_note: String(fd.get("note") || "") || null });
        out.innerHTML = okHtml(`${tt("Decision saved:", "فیصلہ محفوظ:")} ${JSON.stringify(r)}`);
        setTimeout(() => mountReplacements(el), 900);
      } catch (e) { out.innerHTML = errHtml(e); }
    }));
    el.querySelectorAll("[data-cancel-repl]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try { await rpc("tuvio_cancel_teacher_replacement", { p_request_id: b.dataset.cancelRepl }); mountReplacements(el); }
      catch (e) { b.insertAdjacentHTML("afterend", errHtml(e)); b.disabled = false; }
    }));
  }

  /* ================= attendance correction + history (0041) ================= */
  const ATT = ["present", "late", "absent", "excused", "learner_absent", "tutor_absent"];
  async function mountAttendance(el) {
    if (needLogin(el)) return;
    const bookings = (await myBookings(80).catch(() => []))
      .filter((b) => new Date(b.ends_at) <= new Date());
    el.innerHTML = `<p class="note">${esc(tt(
      "Tutors can correct attendance within 14 days of the lesson; admins any time. A reason is mandatory and every change stays in the history below — nothing is overwritten silently. Learners/guardians can read the full history of their lessons.",
      "استاد 14 دن کے اندر حاضری درست کر سکتا ہے؛ ایڈمن کسی بھی وقت۔ وجہ لازمی ہے اور ہر تبدیلی تاریخ میں رہتی ہے۔"))}</p>` +
      (bookings.length ? bookings.map((b) => card(`
        <h3>${esc(b.subject_text || tt("Lesson", "کلاس"))} <span class="badge">${esc(b.status)}</span></h3>
        <p>${esc(when(b.starts_at))} · ${esc(tt("attendance", "حاضری"))}: <b>${esc(b.attendance || tt("not marked", "درج نہیں"))}</b></p>
        <button class="btn" type="button" data-history="${esc(b.id)}">${esc(tt("Show attendance history", "حاضری تاریخ دیکھیں"))}</button>
        <div data-history-out="${esc(b.id)}"></div>
        ${(role() === "tutor" || isAdmin()) ? `<form data-correct="${esc(b.id)}">
          <label>${esc(tt("Correct attendance to", "حاضری درست کریں"))}<select name="attendance">
            ${ATT.map((a) => `<option ${a === b.attendance ? "selected" : ""}>${a}</option>`).join("")}</select></label>
          <label>${esc(tt("Reason (required, at least 5 characters)", "وجہ (لازمی، کم از کم 5 حروف)"))}
            <input name="reason" required minlength="5" maxlength="1000"></label>
          <button class="btn btn-primary" type="submit">${esc(tt("Save correction", "تصحیح محفوظ کریں"))}</button>
          <span aria-live="polite"></span></form>` : ""}
      `)).join("")
      : `<p class="note">${esc(tt("No finished lessons yet.", "ابھی کوئی مکمل کلاس نہیں۔"))}</p>`);
    el.querySelectorAll("[data-history]").forEach((b) => b.addEventListener("click", async () => {
      const out = el.querySelector(`[data-history-out="${CSS.escape(b.dataset.history)}"]`);
      b.disabled = true;
      try {
        const h = await rpc("tuvio_attendance_history", { p_booking_id: b.dataset.history });
        out.innerHTML = `<p class="fn-meta">${esc(tt("Current", "موجودہ"))}: <b>${esc(h.attendance || "—")}</b>
          ${h.disputed ? `· <b>${esc(tt("dispute open", "اعتراض کھلا ہے"))}</b>: ${esc(h.dispute_reason || "")}` : ""}</p>
          ${(h.events || []).length ? `<ul>${h.events.map((e) => `<li>${esc(when(e.created_at))} — ${esc(e.kind)}:
            ${esc(e.old_attendance || "—")} → <b>${esc(e.new_attendance || "—")}</b>${e.reason ? ": " + esc(e.reason) : ""}${e.note ? " (" + esc(e.note) + ")" : ""}</li>`).join("")}</ul>`
          : `<p class="fn-meta">${esc(tt("No attendance changes recorded.", "کوئی تبدیلی درج نہیں۔"))}</p>`}`;
      } catch (e) { out.innerHTML = errHtml(e); }
      b.disabled = false;
    }));
    el.querySelectorAll("[data-correct]").forEach((f) => f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(f);
      const out = f.querySelector("[aria-live]");
      try {
        const r = await rpc("tuvio_correct_attendance", {
          p_booking_id: f.dataset.correct, p_attendance: String(fd.get("attendance")),
          p_reason: String(fd.get("reason")) });
        out.innerHTML = okHtml(`${tt("Corrected:", "درست ہو گیا:")} ${r.old_attendance || "—"} → ${r.new_attendance}. ${tt("History preserved.", "تاریخ محفوظ ہے۔")}`);
        setTimeout(() => mountAttendance(el), 900);
      } catch (e) { out.innerHTML = errHtml(e); }
    }));
  }

  /* ================= homework (0051) ================= */
  async function mountHomework(el) {
    if (needLogin(el)) return;
    const me = state().user.id;
    const rows = await rpc("tuvio_my_homework", {}) || [];
    el.innerHTML = `<p class="note">${esc(tt(
      "Homework is between a tutor and their learner (a guardian submits for their child). Files are private and are not virus-scanned — only open files from people you know.",
      "ہوم ورک استاد اور اس کے طالب علم کے درمیان ہے (سرپرست بچے کے لیے جمع کراتا ہے)۔ فائلیں نجی ہیں اور وائرس اسکین نہیں ہوتیں۔"))}</p>
      ${role() === "tutor" ? `<div class="card"><h3>${esc(tt("Assign homework", "ہوم ورک دیں"))}</h3>
        <form id="p13-hw-assign">
          <label>${esc(tt("Learner ID (your learner only — server checks the relationship)", "طالب علم ID"))}<input name="learner_id" required maxlength="36" placeholder="uuid"></label>
          <label>${esc(tt("Child ID (optional)", "بچہ ID (اختیاری)"))}<input name="child_id" maxlength="36" placeholder="uuid"></label>
          <label>${esc(tt("Booking ID (optional)", "بکنگ ID (اختیاری)"))}<input name="booking_id" maxlength="36" placeholder="uuid"></label>
          <label>${esc(tt("Subject", "مضمون"))}<input name="subject" maxlength="120"></label>
          <label>${esc(tt("Title", "عنوان"))}<input name="title" required maxlength="200"></label>
          <label>${esc(tt("Instructions", "ہدایات"))}<textarea name="instructions" required maxlength="5000" rows="4"></textarea></label>
          <label>${esc(tt("Due (optional)", "آخری تاریخ (اختیاری)"))}<input name="due" type="datetime-local"></label>
          <button class="btn btn-primary" type="submit">${esc(tt("Assign", "دیں"))}</button>
          <span aria-live="polite"></span></form></div>` : ""}
      ${rows.length ? rows.map((a) => card(`
        <h3>${esc(a.title)} <span class="badge">${esc(a.status)}</span>${a.is_overdue ? ` <span class="badge">${esc(tt("overdue", "میعاد گزر گئی"))}</span>` : ""}</h3>
        <p>${esc(a.subject_text || "")} ${a.due_at ? `· ${esc(tt("due", "آخری تاریخ"))} ${esc(when(a.due_at))}` : ""}</p>
        <p>${esc(a.instructions)}</p>
        ${(a.submissions || []).map((s) => `<p class="fn-meta">${esc(tt("Attempt", "کوشش"))} ${esc(s.attempt_no)} · ${esc(when(s.created_at))}${s.is_late ? " · " + esc(tt("late", "دیر سے")) : ""}: ${esc(s.body || "")}
          ${s.attachment_name ? `· 📎 ${esc(s.attachment_name)} (${esc(tt("not virus-scanned", "وائرس اسکین نہیں ہوا"))})` : ""}</p>`).join("")}
        ${(a.feedback || []).map((f) => `<p class="note">${esc(tt("Feedback", "رائے"))}: ${esc(f.body)}
          ${f.grade_text ? `· ${esc(f.grade_text)}` : ""}${f.score != null ? `· ${esc(f.score)}/100` : ""} <span class="fn-meta">${esc(when(f.created_at))}</span></p>`).join("")}
        ${a.learner_id === me && ["assigned", "feedback_given"].includes(a.status) ? `<form data-hw-submit="${esc(a.id)}">
          <label>${esc(tt("Your answer", "آپ کا جواب"))}<textarea name="body" maxlength="10000" rows="4"></textarea></label>
          <label>${esc(tt("Attach a file (optional, private, not virus-scanned)", "فائل منسلک کریں (اختیاری، نجی، وائرس اسکین نہیں)"))}
            <input type="file" name="file"></label>
          <button class="btn btn-primary" type="submit">${esc(tt("Submit homework", "ہوم ورک جمع کرائیں"))}</button>
          <span aria-live="polite"></span></form>` : ""}
        ${a.tutor_id === me && !["completed", "cancelled"].includes(a.status) ? `
          ${(a.submissions || []).length ? `<form data-hw-feedback="${esc(a.id)}">
            <label>${esc(tt("Feedback", "رائے"))}<textarea name="body" required maxlength="5000" rows="3"></textarea></label>
            <label>${esc(tt("Grade (optional)", "گریڈ (اختیاری)"))}<input name="grade" maxlength="60"></label>
            <label>${esc(tt("Score 0–100 (optional)", "اسکور 0–100 (اختیاری)"))}<input name="score" type="number" min="0" max="100"></label>
            <label><input type="checkbox" name="complete"> ${esc(tt("Mark completed with this feedback", "اس رائے کے ساتھ مکمل قرار دیں"))}</label>
            <button class="btn btn-primary" type="submit">${esc(tt("Send feedback", "رائے بھیجیں"))}</button>
            <span aria-live="polite"></span></form>` : ""}
          <div class="form-actions">
            <button class="btn" type="button" data-hw-status="completed" data-hw-id="${esc(a.id)}">${esc(tt("Mark completed", "مکمل قرار دیں"))}</button>
            <button class="btn" type="button" data-hw-status="cancelled" data-hw-id="${esc(a.id)}">${esc(tt("Cancel homework", "ہوم ورک منسوخ کریں"))}</button>
          </div>` : ""}
      `)).join("") : `<p class="note">${esc(tt("No homework yet.", "ابھی کوئی ہوم ورک نہیں۔"))}</p>`}`;
    el.querySelector("#p13-hw-assign")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const out = ev.target.querySelector("[aria-live]");
      try {
        await rpc("tuvio_assign_homework", {
          p_learner_id: String(fd.get("learner_id")).trim(),
          p_title: String(fd.get("title")), p_instructions: String(fd.get("instructions")),
          p_child_id: String(fd.get("child_id") || "").trim() || null,
          p_booking_id: String(fd.get("booking_id") || "").trim() || null,
          p_subject_text: String(fd.get("subject") || "").trim() || null,
          p_due_at: fd.get("due") ? new Date(String(fd.get("due"))).toISOString() : null });
        out.innerHTML = okHtml(tt("Homework assigned.", "ہوم ورک دے دیا گیا۔"));
        setTimeout(() => mountHomework(el), 800);
      } catch (e) { out.innerHTML = errHtml(e); }
    });
    el.querySelectorAll("[data-hw-submit]").forEach((f) => f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(f);
      const out = f.querySelector("[aria-live]");
      const file = f.querySelector("[name=file]")?.files?.[0];
      try {
        let attachment = null;
        if (file) {
          if (file.size > 5242880) throw new Error(tt("File must be 5 MB or smaller.", "فائل 5 MB یا اس سے چھوٹی ہو۔"));
          const safe = String(file.name || "file").replace(/[^A-Za-z0-9._-]/g, "_");
          const path = `${me}/${f.dataset.hwSubmit}/${Date.now()}-${safe}`;
          unwrap(await db().storage.from("tuvio-homework-files").upload(path, file, { upsert: false }));
          attachment = { storage_path: path, file_name: file.name,
            mime_type: file.type || "application/octet-stream", size_bytes: file.size };
        }
        const r = await rpc("tuvio_submit_homework", {
          p_assignment_id: f.dataset.hwSubmit,
          p_body: String(fd.get("body") || "").trim() || null, p_attachment: attachment });
        out.innerHTML = okHtml(`${tt("Submitted (attempt", "جمع ہو گیا (کوشش")} ${r.attempt_no})${r.is_late ? " — " + tt("marked late", "دیر سے درج") : ""}.`);
        setTimeout(() => mountHomework(el), 800);
      } catch (e) { out.innerHTML = errHtml(e); }
    }));
    el.querySelectorAll("[data-hw-feedback]").forEach((f) => f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(f);
      const out = f.querySelector("[aria-live]");
      try {
        await rpc("tuvio_give_homework_feedback", {
          p_assignment_id: f.dataset.hwFeedback, p_body: String(fd.get("body")),
          p_grade_text: String(fd.get("grade") || "").trim() || null,
          p_score: fd.get("score") === "" || fd.get("score") == null ? null : Number(fd.get("score")),
          p_complete: fd.get("complete") === "on" });
        out.innerHTML = okHtml(tt("Feedback sent.", "رائے بھیج دی گئی۔"));
        setTimeout(() => mountHomework(el), 800);
      } catch (e) { out.innerHTML = errHtml(e); }
    }));
    el.querySelectorAll("[data-hw-status]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try {
        await rpc("tuvio_set_homework_status", { p_assignment_id: b.dataset.hwId, p_status: b.dataset.hwStatus });
        mountHomework(el);
      } catch (e) { b.insertAdjacentHTML("afterend", errHtml(e)); b.disabled = false; }
    }));
  }

  /* ================= progress reports (0051) ================= */
  async function mountProgress(el) {
    if (needLogin(el)) return;
    const me = state().user.id;
    const rows = await rpc("tuvio_my_progress_reports", {}) || [];
    el.innerHTML = `<p class="note">${esc(tt(
      "A tutor writes a report for a period; the numbers (lessons, attendance, homework) are computed by the server from real records. Drafts are visible only to the tutor/admin — the learner/guardian sees a report only after it is published.",
      "استاد مدت کی رپورٹ لکھتا ہے؛ اعداد سرور اصل ریکارڈ سے گنتا ہے۔ مسودہ صرف استاد/ایڈمن دیکھتا ہے؛ شائع ہونے کے بعد ہی طالب علم/سرپرست دیکھتا ہے۔"))}</p>
      ${role() === "tutor" ? `<div class="card"><h3>${esc(tt("Write a progress report", "پیش رفت رپورٹ لکھیں"))}</h3>
        <form id="p13-pr-form">
          <label>${esc(tt("Learner ID (your learner only)", "طالب علم ID"))}<input name="learner_id" required maxlength="36" placeholder="uuid"></label>
          <label>${esc(tt("Child ID (optional)", "بچہ ID (اختیاری)"))}<input name="child_id" maxlength="36" placeholder="uuid"></label>
          <label>${esc(tt("Subject", "مضمون"))}<input name="subject" maxlength="120"></label>
          <label>${esc(tt("Period start", "مدت آغاز"))}<input name="start" type="date" required></label>
          <label>${esc(tt("Period end", "مدت اختتام"))}<input name="end" type="date" required></label>
          <label>${esc(tt("Summary", "خلاصہ"))}<textarea name="summary" required maxlength="5000" rows="3"></textarea></label>
          <label>${esc(tt("Strengths", "خوبیاں"))}<textarea name="strengths" maxlength="3000" rows="2"></textarea></label>
          <label>${esc(tt("Areas to improve", "بہتری کے پہلو"))}<textarea name="areas" maxlength="3000" rows="2"></textarea></label>
          <label>${esc(tt("Next steps", "اگلے اقدامات"))}<textarea name="next" maxlength="3000" rows="2"></textarea></label>
          <label><input type="checkbox" name="publish"> ${esc(tt("Publish immediately (otherwise saved as draft)", "فوراً شائع کریں (ورنہ مسودہ)"))}</label>
          <button class="btn btn-primary" type="submit">${esc(tt("Save report", "رپورٹ محفوظ کریں"))}</button>
          <span aria-live="polite"></span></form></div>` : ""}
      ${rows.length ? rows.map((r) => card(`
        <h3>${esc(r.subject_text || tt("Progress report", "پیش رفت رپورٹ"))} <span class="badge">${esc(r.status)}</span></h3>
        <p class="fn-meta">${esc(r.period_start)} → ${esc(r.period_end)} · ${esc(when(r.created_at))}</p>
        <p>${esc(r.summary)}</p>
        ${r.strengths ? `<p><b>${esc(tt("Strengths", "خوبیاں"))}:</b> ${esc(r.strengths)}</p>` : ""}
        ${r.areas_to_improve ? `<p><b>${esc(tt("Areas to improve", "بہتری کے پہلو"))}:</b> ${esc(r.areas_to_improve)}</p>` : ""}
        ${r.next_steps ? `<p><b>${esc(tt("Next steps", "اگلے اقدامات"))}:</b> ${esc(r.next_steps)}</p>` : ""}
        ${r.metrics ? `<h4>${esc(tt("Server-counted numbers for this period", "اس مدت کے سرور گنے اعداد"))}</h4>${kvHtml(r.metrics, 0)}` : ""}
        ${r.tutor_id === me && r.status === "draft"
          ? `<button class="btn btn-primary" type="button" data-publish="${esc(r.id)}">${esc(tt("Publish report", "رپورٹ شائع کریں"))}</button>` : ""}
      `)).join("") : `<p class="note">${esc(tt("No progress reports yet.", "ابھی کوئی رپورٹ نہیں۔"))}</p>`}`;
    el.querySelector("#p13-pr-form")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const out = ev.target.querySelector("[aria-live]");
      try {
        await rpc("tuvio_generate_progress_report", {
          p_learner_id: String(fd.get("learner_id")).trim(),
          p_period_start: String(fd.get("start")), p_period_end: String(fd.get("end")),
          p_summary: String(fd.get("summary")),
          p_child_id: String(fd.get("child_id") || "").trim() || null,
          p_booking_id: null,
          p_subject_text: String(fd.get("subject") || "").trim() || null,
          p_strengths: String(fd.get("strengths") || "").trim() || null,
          p_areas_to_improve: String(fd.get("areas") || "").trim() || null,
          p_next_steps: String(fd.get("next") || "").trim() || null,
          p_publish: fd.get("publish") === "on" });
        out.innerHTML = okHtml(tt("Report saved.", "رپورٹ محفوظ ہو گئی۔"));
        setTimeout(() => mountProgress(el), 800);
      } catch (e) { out.innerHTML = errHtml(e); }
    });
    el.querySelectorAll("[data-publish]").forEach((b) => b.addEventListener("click", async () => {
      b.disabled = true;
      try { await rpc("tuvio_publish_progress_report", { p_report_id: b.dataset.publish }); mountProgress(el); }
      catch (e) { b.insertAdjacentHTML("afterend", errHtml(e)); b.disabled = false; }
    }));
  }

  /* ================= message attachment label (0051) =================
     phase4.js owns the upload flow (now registering via
     tuvio_register_message_attachment); phase13 guarantees the honest
     "not virus-scanned" label is present on the messages page. */
  function enhanceMessages13() {
    if ((typeof route === "function" ? route().page : "") !== "messages") return;
    const box = document.querySelector("#p4-attachments");
    if (!box || box.querySelector("#p13-scan-note")) return;
    const p = document.createElement("p");
    p.className = "fn-meta"; p.id = "p13-scan-note";
    p.textContent = tt(
      "Attachment safety: type, size and rate limits are checked by the server, but files are not virus-scanned (no scanner is configured yet). Only open attachments from people you know.",
      "منسلک حفاظت: قسم، سائز اور حد سرور جانچتا ہے، لیکن فائلیں وائرس اسکین نہیں ہوتیں۔ صرف جاننے والوں کی فائلیں کھولیں۔");
    box.appendChild(p);
  }

  /* ================= routes / nav ================= */
  const P13 = {
    "admin/operations": [tt("Admin operations", "ایڈمن آپریشنز"),
      tt("Permission-aware record lists, KPI aggregates, audited export and soft-delete/restore.", "اجازت کے مطابق فہرستیں، KPI، آڈٹ ایکسپورٹ اور نرم حذف/بحالی۔"), mountAdminOps],
    "series": [tt("My lesson series", "میری کلاس سیریز"),
      tt("Pause, resume, extend or cancel a weekly series; full history kept.", "ہفتہ وار سیریز روکیں، دوبارہ شروع، بڑھائیں یا منسوخ کریں۔"), mountSeries],
    "replacements": [tt("Teacher replacements", "استاد تبدیلی"),
      tt("Request a replacement teacher; admins approve from the queue.", "متبادل استاد مانگیں؛ ایڈمن قطار سے منظور کرتا ہے۔"), mountReplacements],
    "attendance-corrections": [tt("Attendance corrections & history", "حاضری تصحیح و تاریخ"),
      tt("Correct attendance with a reason; every change stays in history.", "وجہ کے ساتھ حاضری درست کریں؛ ہر تبدیلی تاریخ میں رہتی ہے۔"), mountAttendance],
    "homework": [tt("Homework", "ہوم ورک"),
      tt("Assign, submit and give feedback on homework.", "ہوم ورک دیں، جمع کرائیں اور رائے دیں۔"), mountHomework],
    "learner/homework": [tt("Homework", "ہوم ورک"),
      tt("Your homework, submissions and tutor feedback.", "آپ کا ہوم ورک، جمع شدہ کام اور استاد کی رائے۔"), mountHomework],
    "tutor/homework": [tt("Homework", "ہوم ورک"),
      tt("Assign homework and give feedback.", "ہوم ورک دیں اور رائے دیں۔"), mountHomework],
    "progress-reports": [tt("Progress reports", "پیش رفت رپورٹس"),
      tt("Period progress reports with server-counted lesson and homework numbers.", "مدت کی پیش رفت رپورٹس سرور گنے اعداد کے ساتھ۔"), mountProgress],
    "learner/progress": [tt("Progress reports", "پیش رفت رپورٹس"),
      tt("Published progress reports from your tutor.", "استاد کی شائع شدہ پیش رفت رپورٹس۔"), mountProgress],
    "tutor/progress": [tt("Progress reports", "پیش رفت رپورٹس"),
      tt("Write and publish progress reports.", "پیش رفت رپورٹس لکھیں اور شائع کریں۔"), mountProgress]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P13).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p13Wrapped) {
    window.TuvioFunctional.__p13Wrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P13[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P13[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      if (page === "messages") { try { enhanceMessages13(); } catch { /* label only */ } }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    const add = (href, label) => {
      if (nav.querySelector(`a[href="/${href}"]`)) return;
      const a = document.createElement("a");
      a.href = "/" + href; a.textContent = label; nav.appendChild(a);
    };
    if (isAdmin() || isCeo()) add("admin/operations", tt("Admin operations", "ایڈمن آپریشنز"));
    add("series", tt("My series", "میری سیریز"));
    add("replacements", tt("Replacements", "استاد تبدیلی"));
    add("attendance-corrections", tt("Attendance history", "حاضری تاریخ"));
    add("homework", tt("Homework", "ہوم ورک"));
    add("progress-reports", tt("Progress reports", "پیش رفت رپورٹس"));
  }
  function tick() { navAdditions(); enhanceMessages13(); }
  new MutationObserver(() => { clearTimeout(window.__p13T); window.__p13T = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P13[startPage]) render(false);
  window.LerestaPhase13 = { routes: Object.keys(P13),
    attachmentScanLabel: "not virus-scanned",
    registerRpc: "tuvio_register_message_attachment" };
})();
