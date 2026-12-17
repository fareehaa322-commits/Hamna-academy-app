"use strict";
/* Phase 29A (2026-12-17): oversight trends + per-staff workload +
   permissioned export (migration 0094), route /admin/oversight-trends.
   Rows 84/95 remainder from Phase 27A. Day/week trend series from real
   records only (counts zero-filled; averages/rates/change % null =
   no data, never invented), previous-period comparison, per-staff
   workload (admin rows / CEO aggregates only / custom holder self
   only, server-scoped), JSON/CSV export under the existing
   admin_export permission, audit-logged server-side. Read-only page;
   payments/home-tuition/verification-fee OFF, finance counts only.
   Leresta independent; HAMNA separate/unlinked, Quran only a subject.
   Coordinator wires the script -- README-patch.md. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g,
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
  const NO_DATA = () => tt("— (no data)", "— (ڈیٹا نہیں)");
  const isRate = (metric) => metric.endsWith("completion_rate")
    || metric.endsWith("change_pct");
  const fmtVal = (metric, v, sample) => {
    if (v === null || v === undefined) return NO_DATA();
    if (isRate(metric)) return `${(Number(v) * 100).toFixed(1)}%`;
    if (metric.includes("_avg_")) return `${Number(v).toFixed(0)} min (n=${sample ?? 0})`;
    return String(v);
  };
  const fmtChange = (c) => {
    if (!c || c.change_pct === null || c.change_pct === undefined) return NO_DATA();
    const pct = Number(c.change_pct) * 100;
    return `${pct > 0 ? "+" : ""}${pct.toFixed(1)}%`;
  };
  const sectionLabel = (s) => ({
    approvals: tt("Approvals", "منظوریاں"),
    support: tt("Support", "سپورٹ"),
    complaints: tt("Complaints / reports", "شکایات / رپورٹس"),
    tutor_performance: tt("Tutor performance", "اساتذہ کی کارکردگی"),
    finance: tt("Finance (counts only)", "مالیات (صرف گنتی)"),
    enrollments: tt("Enrollments", "داخلے"),
    admin: tt("Admin", "ایڈمن"),
  }[s] || s);
  const metricKeys = (series, section) => {
    const keys = new Set();
    (series || []).forEach((b) => Object.keys(b.metrics || {})
      .forEach((k) => { if (k.startsWith(section + ".")) keys.add(k); }));
    return [...keys].sort();
  };
  const sectionsOf = (data) => Object.entries(data?.access || {})
    .filter(([, v]) => v).map(([k]) => k);

  function trendsHtml(data, section) {
    const sections = sectionsOf(data);
    if (!sections.length) return `<div class="card"><p class="fn-meta">${esc(tt(
      "No department section is available to this account.",
      "اس اکاؤنٹ کے لیے کوئی شعبہ دستیاب نہیں۔"))}</p></div>`;
    const sec = sections.includes(section) ? section : sections[0];
    const keys = metricKeys(data.series, sec);
    const head = keys.map((k) => `<th dir="ltr">${esc(k.slice(sec.length + 1))}</th>`).join("");
    const rows = (data.series || []).map((b) => `<tr>
      <td dir="ltr">${esc(b.bucket_start)}</td>${keys.map((k) =>
        `<td>${esc(fmtVal(k, b.metrics?.[k], b.samples?.[k]))}</td>`).join("")}</tr>`).join("");
    const withheld = Object.entries(data.access || {})
      .filter(([, v]) => !v).map(([k]) => sectionLabel(k));
    return `<div class="card"><h3>${esc(tt("Trend series", "رجحان سلسلہ"))} — ${esc(sectionLabel(sec))}</h3>
      <p class="fn-meta">${esc(tt(
        "UTC calendar buckets; the final bucket is the current partial period. Counts are real (0 means none happened); a dash means an average/rate has no sample — it is not 0%.",
        "UTC کیلنڈر خانے؛ آخری خانہ موجودہ نامکمل مدت ہے۔ گنتی اصل ہے؛ ڈیش کا مطلب اوسط/شرح کا نمونہ نہیں — یہ 0% نہیں۔"))}
      ${withheld.length ? `<br>${esc(tt("Withheld by the server (no permission)", "سرور نے روکا (اجازت نہیں)"))}: ${esc(withheld.join(", "))}` : ""}</p>
      ${rows ? `<div style="overflow-x:auto"><table><thead><tr>
        <th>${esc(tt("Bucket start", "خانہ آغاز"))}</th>${head}</tr></thead>
        <tbody>${rows}</tbody></table></div>`
        : `<p class="fn-meta">${esc(tt("No series returned.", "کوئی سلسلہ نہیں ملا۔"))}</p>`}
    </div>`;
  }
  function comparisonHtml(data) {
    const rows = (data?.comparison || []).map((c) => `<tr>
      <td>${esc(sectionLabel(c.section))}</td><td dir="ltr">${esc(c.metric)}</td>
      <td>${esc(fmtVal(c.metric, c.current, c.current_sample))}</td>
      <td>${esc(fmtVal(c.metric, c.previous, c.previous_sample))}</td>
      <td>${esc(fmtChange(c))}</td></tr>`).join("");
    if (!rows) return "";
    return `<div class="card"><h3>${esc(tt("Current window vs previous window", "موجودہ مدت بمقابلہ پچھلی مدت"))}</h3>
      <p class="fn-meta">${esc(tt(
        "Change % is a dash when the previous window had no data — growth from nothing is not invented.",
        "جب پچھلی مدت میں ڈیٹا نہ ہو تو تبدیلی % ڈیش ہے — صفر سے نمو نہیں بنائی جاتی۔"))}</p>
      <div style="overflow-x:auto"><table><thead><tr>
      <th>${esc(tt("Department", "شعبہ"))}</th><th>${esc(tt("Metric", "پیمانہ"))}</th>
      <th>${esc(tt("Current", "موجودہ"))}</th><th>${esc(tt("Previous", "پچھلی"))}</th>
      <th>${esc(tt("Change", "تبدیلی"))}</th></tr></thead>
      <tbody>${rows}</tbody></table></div></div>`;
  }
  function workloadHtml(w) {
    if (!w) return "";
    const un = w.unassigned || {};
    const unLine = `<p>${esc(tt("Unassigned open", "غیر تفویض شدہ کھلے"))}:
      ${esc(tt("support", "سپورٹ"))} <b>${esc(un.support_open ?? NO_DATA())}</b> ·
      ${esc(tt("reports", "رپورٹس"))} <b>${esc(un.reports_open ?? NO_DATA())}</b></p>`;
    if (w.scope === "aggregates_only") {
      const rows = (w.aggregates || []).map((a) => `<tr>
        <td>${esc(sectionLabel(a.section))}</td><td dir="ltr">${esc(a.metric)}</td>
        <td><b>${esc(a.total)}</b></td><td>${esc(a.staff_with_value)}/${esc(a.staff_count)}</td>
        <td>${esc(a.avg_per_staff ?? NO_DATA())}</td></tr>`).join("");
      return `<div class="card"><h3>${esc(tt("Staff workload (aggregates only)", "عملے کا بوجھ (صرف مجموعہ)"))}</h3>
        <p class="fn-meta">${esc(tt(
          "CEO view: totals only — no per-staff rows, no finance detail, no contact details.",
          "CEO منظر: صرف مجموعے — فی عملہ قطاریں نہیں، مالی تفصیل نہیں، رابطہ نہیں۔"))}</p>
        ${unLine}
        ${rows ? `<div style="overflow-x:auto"><table><thead><tr>
          <th>${esc(tt("Department", "شعبہ"))}</th><th>${esc(tt("Metric", "پیمانہ"))}</th>
          <th>${esc(tt("Total", "مجموعہ"))}</th>
          <th>${esc(tt("Staff with work / staff", "کام والا عملہ / عملہ"))}</th>
          <th>${esc(tt("Avg per staff", "فی عملہ اوسط"))}</th></tr></thead>
          <tbody>${rows}</tbody></table></div>`
          : `<p class="fn-meta">${esc(tt("No workload data.", "بوجھ کا ڈیٹا نہیں۔"))}</p>`}</div>`;
    }
    const staff = w.staff || [];
    const metrics = [...new Set(staff.flatMap((s) => Object.keys(s.metrics || {})))].sort();
    const rows = staff.map((s) => `<tr>
      <td>${esc(s.label || "")} <span class="fn-meta">${esc(s.role || "")}</span></td>
      ${metrics.map((m) => `<td>${esc(s.metrics?.[m] ?? NO_DATA())}</td>`).join("")}
      <td><b>${esc(s.total)}</b></td></tr>`).join("");
    return `<div class="card"><h3>${esc(tt("Per-staff workload", "فی عملہ بوجھ"))}</h3>
      <p class="fn-meta">${esc(w.scope === "self_only" ? tt(
        "Your own workload only, limited to your department permissions.",
        "صرف آپ کا بوجھ، آپ کی شعبہ اجازتوں تک۔") : tt(
        "Name and role only — no email, contact number or other PII. Finance columns need finance permission.",
        "صرف نام و کردار — ای میل، رابطہ یا ذاتی معلومات نہیں۔ مالی خانوں کے لیے مالی اجازت درکار ہے۔"))}</p>
      ${unLine}
      ${rows ? `<div style="overflow-x:auto"><table><thead><tr>
        <th>${esc(tt("Staff", "عملہ"))}</th>
        ${metrics.map((m) => `<th dir="ltr">${esc(m)}</th>`).join("")}
        <th>${esc(tt("Total", "مجموعہ"))}</th></tr></thead>
        <tbody>${rows}</tbody></table></div>`
        : `<p class="fn-meta">${esc(tt("No staff rows returned.", "عملے کی قطاریں نہیں ملیں۔"))}</p>`}</div>`;
  }
  function pageHtml(trends, workload, section) {
    return `<p class="note">${esc(tt(
      "Read-only oversight trends and workload from real records. Payments, home tuition and the verification fee stay OFF; finance is counts only and moves no money.",
      "اصل ریکارڈ سے صرف دیکھنے کے رجحان و بوجھ۔ ادائیگی، گھر ٹیوشن اور verification فیس بند ہیں؛ مالیات صرف گنتی ہے۔"))}
      ${esc(tt("Window", "مدت"))}: <b>${esc(trends?.window_days)}d</b> ·
      ${esc(tt("bucket", "خانہ"))}: <b>${esc(trends?.bucket || "")}</b> ·
      ${esc(tt("viewer", "دیکھنے والا"))}: <b>${esc(trends?.viewer_role || "")}</b></p>`
      + trendsHtml(trends, section) + comparisonHtml(trends)
      + workloadHtml(workload);
  }
  function download(name, text, type) {
    const blob = new Blob([text], { type });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  async function mountTrends(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))}
        <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    el.innerHTML = `<div class="card">
      <label>${esc(tt("Window (days)", "مدت (دن)"))}
        <select id="p29a-days"><option>7</option><option selected>30</option>
        <option>90</option><option>365</option></select></label>
      <label>${esc(tt("Bucket", "خانہ"))}
        <select id="p29a-bucket"><option value="day">${esc(tt("Day", "دن"))}</option>
        <option value="week">${esc(tt("Week", "ہفتہ"))}</option></select></label>
      <label>${esc(tt("Department", "شعبہ"))}
        <select id="p29a-section"></select></label>
      <div>
        <button type="button" id="p29a-export-json">${esc(tt("Export JSON", "JSON برآمد"))}</button>
        <button type="button" id="p29a-export-csv">${esc(tt("Export CSV", "CSV برآمد"))}</button>
        <span class="fn-meta">${esc(tt(
          "Export needs the admin_export permission and is audit-logged; CEO keeps the separate aggregate export.",
          "برآمد کے لیے admin_export اجازت درکار ہے اور یہ audit میں درج ہوتی ہے؛ CEO کے لیے الگ مجموعی برآمد ہے۔"))}</span>
      </div>
      <div aria-live="polite" id="p29a-out"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div>`;
    const out = el.querySelector("#p29a-out");
    const sectionSel = el.querySelector("#p29a-section");
    let cache = null;
    const render = () => {
      if (cache) out.innerHTML = pageHtml(cache.trends, cache.workload,
        sectionSel.value);
    };
    const load = async () => {
      const days = Number(el.querySelector("#p29a-days").value);
      const bucket = el.querySelector("#p29a-bucket").value;
      try {
        const [trends, workload] = await Promise.all([
          rpc("tuvio_admin_oversight_trends", { p_days: days, p_bucket: bucket }),
          rpc("tuvio_admin_oversight_workload", { p_days: days, p_limit: 50 })]);
        cache = { trends, workload };
        const sections = sectionsOf(trends);
        sectionSel.innerHTML = sections.map((s) =>
          `<option value="${esc(s)}">${esc(sectionLabel(s))}</option>`).join("");
        render();
      } catch (e) {
        out.innerHTML = `<p class="note amber">${esc(tt(
          "Oversight trends are for admin / CEO and department permission holders. The server refused this account:",
          "نگرانی رجحان ایڈمن / CEO اور شعبہ اجازت والوں کے لیے ہیں۔ سرور نے رد کیا:"))} ${esc(e.message)}</p>`;
      }
    };
    const doExport = async (format) => {
      try {
        const days = Number(el.querySelector("#p29a-days").value);
        const bucket = el.querySelector("#p29a-bucket").value;
        const data = await rpc("tuvio_admin_oversight_export",
          { p_format: format, p_days: days, p_bucket: bucket, p_dataset: "both" });
        if (format === "csv") {
          download(`leresta-oversight-${days}d.csv`, data.csv || "", "text/csv");
        } else {
          download(`leresta-oversight-${days}d.json`,
            JSON.stringify(data, null, 2), "application/json");
        }
      } catch (e) { out.insertAdjacentHTML("afterbegin", errHtml(e)); }
    };
    el.querySelector("#p29a-days").addEventListener("change", load);
    el.querySelector("#p29a-bucket").addEventListener("change", load);
    sectionSel.addEventListener("change", render);
    el.querySelector("#p29a-export-json")
      .addEventListener("click", () => doExport("json"));
    el.querySelector("#p29a-export-csv")
      .addEventListener("click", () => doExport("csv"));
    await load();
  }

  const P29A = {
    "admin/oversight-trends": [tt("Oversight trends & workload", "نگرانی رجحان و بوجھ"),
      tt("Day/week department trends, previous-period comparison, per-staff workload and permissioned export — read-only, real records only.",
         "روزانہ/ہفتہ وار شعبہ رجحان، پچھلی مدت موازنہ، فی عملہ بوجھ اور اجازت والی برآمد — صرف دیکھنا، اصل ریکارڈ۔"),
      mountTrends]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P29A).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p29aWrapped) {
    window.TuvioFunctional.__p29aWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P29A[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P29A[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user
        || !["admin", "super_admin", "ceo"].includes(role())) return;
    if (nav.querySelector('a[href="/admin/oversight-trends"]')) return;
    const a = document.createElement("a");
    a.href = "/admin/oversight-trends";
    a.textContent = tt("Oversight trends", "نگرانی رجحان");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p29aT);
      window.__p29aT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P29A[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { fmtVal, fmtChange, trendsHtml, comparisonHtml,
    workloadHtml, pageHtml, sectionsOf,
    routes: Object.keys(P29A),
    rpcs: ["tuvio_admin_oversight_trends",
           "tuvio_admin_oversight_workload",
           "tuvio_admin_oversight_export"] };
  if (typeof window !== "undefined") window.LerestaPhase29A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
