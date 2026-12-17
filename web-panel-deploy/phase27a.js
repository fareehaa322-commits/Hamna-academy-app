"use strict";
/* Phase 27A (2026-12-17): department oversight (migration 0089),
   route /admin/oversight. Rows 84/95: approval backlog age, support
   first-response/resolution times, complaint/report queue, tutor
   performance from real bookings only (null = no data, never 0%),
   record-only reconciliation exceptions, enrollments/allocation
   overview. Read-only: this page calls one RPC and changes nothing.
   Access is per-department server-side (finance detail needs
   finance_read; CEO sees the other sections). Payments/home-tuition/
   verification-fee OFF, no money moves. Leresta independent
   marketplace; HAMNA separate/unlinked, Quran only a subject.
   Coordinator wires the script after phase26.js -- README-patch.md. */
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
  const fmtHours = (h) => h === null || h === undefined ? NO_DATA()
    : Number(h) >= 48 ? `${(Number(h) / 24).toFixed(1)}d` : `${Number(h).toFixed(1)}h`;
  const fmtMinutes = (m, sample) => m === null || m === undefined
    ? NO_DATA() : `${Number(m).toFixed(0)} min (n=${sample ?? 0})`;
  const fmtRate = (r) => r === null || r === undefined ? NO_DATA()
    : `${(Number(r) * 100).toFixed(1)}%`;
  const fmtNum = (n) => n === null || n === undefined ? NO_DATA() : String(n);
  const kv = (obj) => Object.entries(obj || {})
    .map(([k, v]) => `${esc(k)}: <b>${esc(v)}</b>`).join(" · ") || NO_DATA();
  const ageLine = (label, s) => !s ? "" : `<tr><td>${esc(label)}</td>
    <td><b>${esc(s.count ?? 0)}</b></td><td>${esc(fmtHours(s.oldest_age_hours))}</td>
    <td>${esc(fmtHours(s.avg_age_hours))}</td>
    <td dir="ltr">${esc(s.buckets ? `<24h ${s.buckets.under_24h} · 24–72h ${s.buckets.h24_to_72} · 72–168h ${s.buckets.h72_to_168} · >168h ${s.buckets.over_168h}` : "")}</td></tr>`;
  const ageTable = (rows) => `<div style="overflow-x:auto"><table><thead><tr>
    <th>${esc(tt("Queue", "قطار"))}</th><th>${esc(tt("Waiting", "منتظر"))}</th>
    <th>${esc(tt("Oldest", "سب سے پرانا"))}</th><th>${esc(tt("Average age", "اوسط عمر"))}</th>
    <th>${esc(tt("Age buckets", "عمر کے خانے"))}</th></tr></thead>
    <tbody>${rows.join("")}</tbody></table></div>`;
  const oldestList = (items, labelFn) => (items || []).length
    ? `<ul>${items.map((x) => `<li>${esc(labelFn(x))} — ${esc(fmtHours(x.age_hours))} ${esc(tt("old", "پرانا"))}</li>`).join("")}</ul>`
    : `<p class="fn-meta">${esc(tt("Nothing waiting.", "کچھ منتظر نہیں۔"))}</p>`;
  const noAccess = (what) => `<div class="card"><h3>${esc(what)}</h3>
    <p class="fn-meta">${esc(tt("Your account does not hold this department's permission, so the server withheld this section.",
      "آپ کے اکاؤنٹ کے پاس اس شعبے کی اجازت نہیں، اس لیے سرور نے یہ حصہ روک دیا۔"))}</p></div>`;

  function approvalsHtml(a) {
    if (!a?.access) return noAccess(tt("Approvals backlog", "منظوریوں کی قطار"));
    return `<div class="card"><h3>${esc(tt("Approvals backlog age", "منظوریوں کی قطار کی عمر"))}</h3>
      ${ageTable([
        ageLine(tt("Tutors submitted", "اساتذہ جمع شدہ"), a.tutors_submitted),
        ageLine(tt("Institutes submitted", "ادارے جمع شدہ"), a.institutes_submitted),
        ageLine(tt("Documents submitted", "دستاویزات جمع شدہ"), a.documents_submitted),
        ageLine(tt("Requirements in moderation", "ضروریات زیرِ جائزہ"), a.requirements_moderation),
        ageLine(tt("CEO decisions pending", "CEO فیصلے باقی"), a.ceo_decisions_pending)])}
      <p class="fn-meta">${esc(tt("Documents by kind", "دستاویزات بلحاظ قسم"))}: ${kv(a.documents_submitted?.by_kind)}
        · ${esc(tt("Changes requested", "تبدیلی درکار"))}: ${esc(tt("tutors", "اساتذہ"))} <b>${esc(a.changes_requested?.tutors ?? 0)}</b>,
        ${esc(tt("institutes", "ادارے"))} <b>${esc(a.changes_requested?.institutes ?? 0)}</b>
        · ${esc(tt("Avg tutor review time (window)", "اوسط جائزہ وقت"))}:
        <b>${esc(fmtHours(a.decided_in_window?.avg_tutor_review_hours))}</b>
        (n=${esc(a.decided_in_window?.tutor_review_sample ?? 0)})</p>
      <h4>${esc(tt("Oldest tutors waiting", "سب سے پرانے منتظر اساتذہ"))}</h4>
      ${oldestList(a.tutors_submitted?.oldest, (x) => `${x.label || ""} ${x.public_id || ""}`)}
      <h4>${esc(tt("Oldest institutes waiting", "سب سے پرانے منتظر ادارے"))}</h4>
      ${oldestList(a.institutes_submitted?.oldest, (x) => `${x.label || ""} ${x.public_id || ""}`)}
      <h4>${esc(tt("Oldest documents waiting", "سب سے پرانی منتظر دستاویزات"))}</h4>
      ${oldestList(a.documents_submitted?.oldest, (x) => `${x.label || ""} (${x.kind || ""})`)}
    </div>`;
  }
  function supportHtml(s) {
    if (!s?.access) return noAccess(tt("Support", "سپورٹ"));
    const w = s.window || {};
    return `<div class="card"><h3>${esc(tt("Support queue & response times", "سپورٹ قطار و جواب کا وقت"))}</h3>
      ${ageTable([ageLine(tt("Open tickets", "کھلے ٹکٹ"), s.open)])}
      <p>${esc(tt("By status", "بلحاظ حالت"))}: ${kv(s.by_status)}<br>
      ${esc(tt("Open by priority", "کھلے بلحاظ ترجیح"))}: ${kv(s.by_priority_open)}<br>
      ${esc(tt("Open by kind", "کھلے بلحاظ قسم"))}: ${kv(s.by_kind_open)}<br>
      ${esc(tt("Unassigned open", "غیر تفویض شدہ"))}: <b>${esc(s.unassigned_open ?? 0)}</b> ·
      ${esc(tt("Escalated open", "بڑھائے گئے"))}: <b>${esc(s.escalated_open ?? 0)}</b> ·
      ${esc(tt("Currently breached (SLA)", "SLA سے تجاوز"))}: <b>${esc(s.currently_breached ?? 0)}</b></p>
      <p>${esc(tt("Window", "مدت"))}: ${esc(tt("created", "بنے"))} <b>${esc(w.created ?? 0)}</b> ·
      ${esc(tt("avg first response", "اوسط پہلا جواب"))} <b>${esc(fmtMinutes(w.avg_first_response_minutes, w.first_response_sample))}</b> ·
      ${esc(tt("median first response", "درمیانی پہلا جواب"))} <b>${esc(fmtMinutes(w.median_first_response_minutes, w.first_response_sample))}</b> ·
      ${esc(tt("avg resolution", "اوسط حل"))} <b>${esc(fmtMinutes(w.avg_resolution_minutes, w.resolution_sample))}</b> ·
      ${esc(tt("median resolution", "درمیانی حل"))} <b>${esc(fmtMinutes(w.median_resolution_minutes, w.resolution_sample))}</b></p>
      <h4>${esc(tt("Oldest open tickets", "سب سے پرانے کھلے ٹکٹ"))}</h4>
      ${oldestList(s.oldest_open, (x) => `[${x.priority}] ${x.subject || ""}${x.assigned ? "" : " (" + tt("unassigned", "غیر تفویض") + ")"}`)}
    </div>`;
  }
  function complaintsHtml(c) {
    if (!c?.access) return noAccess(tt("Complaints / reports", "شکایات / رپورٹس"));
    const w = c.window || {};
    return `<div class="card"><h3>${esc(tt("Complaint / report queue", "شکایت / رپورٹ قطار"))}</h3>
      ${ageTable([ageLine(tt("Open reports", "کھلی رپورٹس"), c.open)])}
      <p>${esc(tt("By status", "بلحاظ حالت"))}: ${kv(c.by_status)}<br>
      ${esc(tt("Open by category", "کھلی بلحاظ زمرہ"))}: ${kv(c.by_category_open)}<br>
      ${esc(tt("Open by priority", "کھلی بلحاظ ترجیح"))}: ${kv(c.by_priority_open)}<br>
      ${esc(tt("Unassigned open", "غیر تفویض شدہ"))}: <b>${esc(c.unassigned_open ?? 0)}</b> ·
      ${esc(tt("Escalated open", "بڑھائی گئی"))}: <b>${esc(c.escalated_open ?? 0)}</b> ·
      ${esc(tt("Currently breached (SLA)", "SLA سے تجاوز"))}: <b>${esc(c.currently_breached ?? 0)}</b></p>
      <p>${esc(tt("Window", "مدت"))}: ${esc(tt("created", "بنیں"))} <b>${esc(w.created ?? 0)}</b> ·
      ${esc(tt("avg first response", "اوسط پہلا جواب"))} <b>${esc(fmtMinutes(w.avg_first_response_minutes, w.first_response_sample))}</b> ·
      ${esc(tt("avg resolution", "اوسط حل"))} <b>${esc(fmtMinutes(w.avg_resolution_minutes, w.resolution_sample))}</b></p>
      <h4>${esc(tt("Oldest open reports", "سب سے پرانی کھلی رپورٹس"))}</h4>
      ${oldestList(c.oldest_open, (x) => `[${x.priority}] ${x.category || ""}${x.assigned ? "" : " (" + tt("unassigned", "غیر تفویض") + ")"}`)}
    </div>`;
  }
  function tutorHtml(tp) {
    if (!tp?.access) return noAccess(tt("Tutor performance", "اساتذہ کی کارکردگی"));
    const p = tp.platform || {};
    const rows = (tp.tutors || []).map((x) => `<tr>
      <td>${esc(x.label || "")} <span class="fn-meta">${esc(x.public_id || "")}</span></td>
      <td>${esc(x.completed)}</td><td>${esc(x.cancelled)} (${esc(x.cancelled_by_tutor)}/${esc(x.cancelled_by_learner)})</td>
      <td>${esc(x.no_show_tutor)}</td><td>${esc(x.no_show_learner)}</td>
      <td>${esc(x.disputed)}</td><td>${esc(fmtRate(x.completion_rate))}</td>
      <td>${x.avg_rating === null || x.avg_rating === undefined ? esc(NO_DATA())
        : `${esc(x.avg_rating)} (n=${esc(x.review_sample)})`}</td></tr>`).join("");
    return `<div class="card"><h3>${esc(tt("Tutor performance (real bookings only)", "اساتذہ کی کارکردگی (صرف اصل بکنگ)"))}</h3>
      <p class="fn-meta">${esc(tt("Window by lesson start. A dash means no finished bookings/reviews in the window — it is not 0%. Cancelled shows total (by tutor / by learner).",
        "مدت سبق کے آغاز سے۔ ڈیش کا مطلب کوئی مکمل بکنگ نہیں — یہ 0% نہیں۔"))}</p>
      <p>${esc(tt("Approved tutors", "منظور شدہ اساتذہ"))}: <b>${esc(tp.approved_tutors ?? 0)}</b> ·
      ${esc(tt("with bookings in window", "مدت میں بکنگ والے"))}: <b>${esc(tp.tutors_with_bookings_in_window ?? 0)}</b><br>
      ${esc(tt("Platform", "پلیٹ فارم"))}: ${esc(tt("completed", "مکمل"))} <b>${esc(p.completed ?? 0)}</b> ·
      ${esc(tt("cancelled", "منسوخ"))} <b>${esc(p.cancelled ?? 0)}</b> ·
      ${esc(tt("tutor no-show", "استاد غیر حاضر"))} <b>${esc(p.no_show_tutor ?? 0)}</b> ·
      ${esc(tt("learner no-show", "طالب علم غیر حاضر"))} <b>${esc(p.no_show_learner ?? 0)}</b> ·
      ${esc(tt("upcoming", "آئندہ"))} <b>${esc(p.upcoming ?? 0)}</b> ·
      ${esc(tt("completion rate", "تکمیل شرح"))} <b>${esc(fmtRate(p.completion_rate))}</b> ·
      ${esc(tt("tutor no-show rate", "استاد غیر حاضری شرح"))} <b>${esc(fmtRate(p.tutor_no_show_rate))}</b></p>
      ${rows ? `<div style="overflow-x:auto"><table><thead><tr>
        <th>${esc(tt("Tutor", "استاد"))}</th><th>${esc(tt("Completed", "مکمل"))}</th>
        <th>${esc(tt("Cancelled (tutor/learner)", "منسوخ (استاد/طالب علم)"))}</th>
        <th>${esc(tt("No-show tutor", "استاد غیر حاضر"))}</th>
        <th>${esc(tt("No-show learner", "طالب علم غیر حاضر"))}</th>
        <th>${esc(tt("Disputed", "متنازع"))}</th>
        <th>${esc(tt("Completion", "تکمیل"))}</th><th>${esc(tt("Rating", "درجہ"))}</th>
        </tr></thead><tbody>${rows}</tbody></table></div>`
        : `<p class="fn-meta">${esc(tt("No bookings in this window.", "اس مدت میں کوئی بکنگ نہیں۔"))}</p>`}
    </div>`;
  }
  function financeHtml(f) {
    if (!f?.access) return noAccess(tt("Finance reconciliation", "مالی مفاہمت"))
      + (f?.note ? `<p class="fn-meta">${esc(f.note)}</p>` : "");
    const rows = (f.exceptions || []).map((e) => `<tr>
      <td dir="ltr">${esc(e.code)}</td><td>${esc(e.severity)}</td>
      <td><b>${esc(e.count)}</b></td></tr>`).join("");
    return `<div class="card"><h3>${esc(tt("Reconciliation exceptions (record-only)", "مفاہمت کے استثناء (صرف ریکارڈ)"))}</h3>
      <p class="note">${esc(tt("Payments are OFF and nothing here moves money. These are mismatches/ages over Leresta records to investigate, not charges or payouts.",
        "ادائیگی بند ہے اور یہاں رقم نہیں چلتی۔ یہ ریکارڈ کے فرق ہیں جن کی جانچ درکار ہے۔"))}</p>
      <p>${esc(tt("Payments by status", "ادائیگیاں بلحاظ حالت"))}: ${kv(f.payments_by_status)}<br>
      ${esc(tt("Payout requests by status", "ادائیگی درخواستیں"))}: ${kv(f.payouts_by_status)}<br>
      ${esc(tt("Invoices by status", "انوائس بلحاظ حالت"))}: ${kv(f.invoices_by_status)}</p>
      ${ageTable([ageLine(tt("Finance approvals pending", "مالی منظوریاں باقی"), f.finance_pending)])}
      <div style="overflow-x:auto"><table><thead><tr>
        <th>${esc(tt("Exception", "استثناء"))}</th><th>${esc(tt("Severity", "شدت"))}</th>
        <th>${esc(tt("Count", "گنتی"))}</th></tr></thead><tbody>${rows}</tbody></table></div>
    </div>`;
  }
  function enrollHtml(e) {
    if (!e?.access) return noAccess(tt("Enrollments & allocation", "داخلے و تقسیم"));
    const over = (e.over_capacity_classes || []).map((x) =>
      `<li>${esc(x.title)} (${esc(x.institute)}): ${esc(x.active)}/${esc(x.capacity)} ${esc(tt("active", "فعال"))}, ${esc(x.waitlisted)} ${esc(tt("waitlisted", "انتظار"))}</li>`).join("");
    return `<div class="card"><h3>${esc(tt("Enrollments & allocation overview (read-only)", "داخلے و تقسیم (صرف دیکھنا)"))}</h3>
      <p>${esc(tt("Plan requests by status", "پلان درخواستیں"))}: ${kv(e.plan_requests_by_status)}<br>
      ${esc(tt("Class enrollments by status", "کلاس داخلے"))}: ${kv(e.class_enrollments_by_status)}<br>
      ${esc(tt("Classes by status", "کلاسیں بلحاظ حالت"))}: ${kv(e.classes_by_status)}<br>
      ${esc(tt("Sessions next 7 days", "اگلے 7 دن کے سیشن"))}: ${kv(e.sessions_next_7d_by_status)}</p>
      ${ageTable([
        ageLine(tt("Plan requests pending", "پلان درخواستیں باقی"), e.plan_requests_pending),
        ageLine(tt("Class places requested", "کلاس جگہ درکار"), e.class_requested),
        ageLine(tt("Class waitlisted", "کلاس انتظار"), e.class_waitlisted)])}
      <p>${esc(tt("Active expiring within 7 days", "7 دن میں ختم ہونے والے فعال"))}: <b>${esc(e.active_expiring_7d ?? 0)}</b> ·
      ${esc(tt("active past period end", "مدت گزرنے کے بعد فعال"))}: <b>${esc(e.active_past_period_end ?? 0)}</b> ·
      ${esc(tt("sessions next 7d without a tutor", "اگلے 7 دن بغیر استاد سیشن"))}: <b>${esc(e.sessions_next_7d_unallocated_tutor ?? 0)}</b> ·
      ${esc(tt("tutor allocation coverage", "استاد تقسیم کوریج"))}: <b>${esc(fmtRate(e.allocation_coverage_next_7d))}</b> ·
      ${esc(tt("past sessions with unmarked attendance", "گزشتہ سیشن بغیر حاضری نشان"))}: <b>${esc(e.past_sessions_unmarked_attendance ?? 0)}</b></p>
      <h4>${esc(tt("Over-capacity classes", "گنجائش سے زیادہ کلاسیں"))}</h4>
      ${over ? `<ul>${over}</ul>` : `<p class="fn-meta">${esc(tt("None.", "کوئی نہیں۔"))}</p>`}
      <h4>${esc(tt("Oldest class requests", "سب سے پرانی کلاس درخواستیں"))}</h4>
      ${oldestList(e.oldest_class_requests, (x) => `${x.class_title || ""} (${x.institute || ""}) — ${x.learner || ""} [${x.status}]`)}
    </div>`;
  }
  function oversightHtml(o) {
    return `<p class="note">${esc(tt(
      "Read-only department oversight from real records. Payments, home tuition and the verification fee stay OFF; finance figures are record-only and move no money. Sections your account may not see are withheld by the server.",
      "اصل ریکارڈ سے صرف دیکھنے کی نگرانی۔ ادائیگی، گھر ٹیوشن اور verification فیس بند ہیں؛ مالی اعداد صرف ریکارڈ ہیں۔"))}
      ${esc(tt("Window", "مدت"))}: <b>${esc(o.window_days)}d</b> ·
      ${esc(tt("viewer", "دیکھنے والا"))}: <b>${esc(o.viewer_role || "")}</b></p>`
      + approvalsHtml(o.approvals) + supportHtml(o.support)
      + complaintsHtml(o.complaints) + tutorHtml(o.tutor_performance)
      + financeHtml(o.finance) + enrollHtml(o.enrollments);
  }

  async function mountOversight(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))}
        <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    el.innerHTML = `<div class="card"><label>${esc(tt("Window (days)", "مدت (دن)"))}
      <select id="p27a-days"><option>7</option><option selected>30</option>
      <option>90</option><option>365</option></select></label>
      <div aria-live="polite" id="p27a-out"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div>`;
    const out = el.querySelector("#p27a-out");
    const load = async () => {
      try {
        const o = await rpc("tuvio_admin_oversight",
          { p_days: Number(el.querySelector("#p27a-days").value), p_limit: 25 });
        out.innerHTML = oversightHtml(o);
      } catch (e) {
        out.innerHTML = `<p class="note amber">${esc(tt(
          "Department oversight is for admin / CEO and department permission holders. The server refused this account:",
          "شعبہ نگرانی ایڈمن / CEO اور شعبہ اجازت والوں کے لیے ہے۔ سرور نے رد کیا:"))} ${esc(e.message)}</p>`;
      }
    };
    el.querySelector("#p27a-days").addEventListener("change", load);
    await load();
  }

  const P27A = {
    "admin/oversight": [tt("Department oversight", "شعبہ نگرانی"),
      tt("Approval ages, support times, complaint queue, tutor performance, reconciliation exceptions and enrollments — read-only, real records only.",
         "منظوری عمر، سپورٹ وقت، شکایت قطار، استاد کارکردگی، مفاہمت اور داخلے — صرف دیکھنا، اصل ریکارڈ۔"),
      mountOversight]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P27A).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p27aWrapped) {
    window.TuvioFunctional.__p27aWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P27A[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P27A[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user
        || !["admin", "super_admin", "ceo"].includes(role())) return;
    if (nav.querySelector('a[href="/admin/oversight"]')) return;
    const a = document.createElement("a");
    a.href = "/admin/oversight";
    a.textContent = tt("Department oversight", "شعبہ نگرانی");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p27aT);
      window.__p27aT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P27A[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { fmtHours, fmtMinutes, fmtRate, ageLine, oversightHtml,
    approvalsHtml, supportHtml, complaintsHtml, tutorHtml, financeHtml,
    enrollHtml, routes: Object.keys(P27A),
    rpcs: ["tuvio_admin_oversight"] };
  if (typeof window !== "undefined") window.LerestaPhase27A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
