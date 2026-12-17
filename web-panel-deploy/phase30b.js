"use strict";
/* Phase 30B (2026-12-17): institute/company course catalogue
   (migration 0098), routes /courses + /institute/courses.
   Audit rows 23/27/128. Public catalogue shows admin-approved
   courses of approved institutes only, with subject/language/level
   filters and an honest empty state; detail at /courses?course=<id>.
   Learner express-interest / enroll-request is record-only:
   payments/home-tuition/verification-fee stay OFF, checkout is
   refused server-side (payments_disabled), price is display-only.
   Institute team creates/edits/submits; editing an approved course
   sends it back for review. Admin approve/reject/suspend (reason
   required for reject/suspend) lives at the top of
   /institute/courses for admin/super_admin. No contact/PII is
   shown anywhere. Quran is a subject like Maths/English; HAMNA is
   separate/unlinked and is not listed here. This file replaces the
   older subject-category /courses page (phase3 mountCourses): it
   must load after phase3.js -- coordinator wires it, README-patch. */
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
  const LEVELS = ["beginner", "intermediate", "advanced", "all_levels"];
  const levelLabel = (l) => ({
    beginner: tt("Beginner", "ابتدائی"),
    intermediate: tt("Intermediate", "درمیانی"),
    advanced: tt("Advanced", "اعلیٰ"),
    all_levels: tt("All levels", "تمام درجے"),
  }[l] || l || "");
  const statusLabel = (s) => ({
    draft: tt("Draft", "مسودہ"),
    pending: tt("Pending review", "جائزہ زیر التواء"),
    approved: tt("Approved", "منظور شدہ"),
    rejected: tt("Rejected", "مسترد"),
    suspended: tt("Suspended", "معطل"),
    requested: tt("Requested", "درخواست بھیجی گئی"),
    acknowledged: tt("Acknowledged", "تسلیم شدہ"),
    declined: tt("Declined", "انکار"),
    withdrawn: tt("Withdrawn", "واپس لی گئی"),
  }[s] || s || "");
  const priceText = (c) => {
    if (c.price_amount === null || c.price_amount === undefined)
      return tt("Fee not listed", "فیس درج نہیں");
    const per = { course: tt("per course", "فی کورس"),
      month: tt("per month", "فی ماہ"), week: tt("per week", "فی ہفتہ")
    }[c.price_period] || "";
    return `${c.currency || "USD"} ${Number(c.price_amount).toLocaleString()} ${per}`;
  };
  const offNote = () => `<p class="note">${esc(tt(
    "Courses are online only — home tuition is OFF. Payments are OFF: prices are shown for information only, expressing interest or requesting enrollment takes no money, and checkout is switched off.",
    "کورسز صرف آن لائن ہیں — گھر ٹیوشن بند ہے۔ ادائیگیاں بند ہیں: قیمتیں صرف معلومات کے لیے ہیں، دلچسپی یا داخلہ درخواست پر کوئی رقم نہیں لی جاتی۔"))}</p>`;

  function courseCardHtml(c, opts) {
    const staff = !!(opts && opts.staff);
    return `<div class="list-card"><h3>${esc(c.title)}</h3>
      <p class="fn-meta">${esc(c.institute_name || "")}${c.institute_verified
        ? " · " + esc(tt("Verified institute", "تصدیق شدہ ادارہ")) : ""}
        · ${esc((c.subject_names || []).join(", "))}
        · ${esc(levelLabel(c.level))} · ${esc(c.language_name || c.language_code || "")}</p>
      <p>${esc(tt("Online", "آن لائن"))} · ${esc(c.duration_weeks)} ${esc(tt("weeks", "ہفتے"))}
        · ${esc(c.sessions_per_week)} ${esc(tt("sessions/week", "سیشن فی ہفتہ"))}
        · <b>${esc(priceText(c))}</b> <span class="fn-meta">(${esc(tt(
          "record only, nothing charged", "صرف ریکارڈ، کوئی چارج نہیں"))})</span></p>
      ${c.description ? `<p>${esc(c.description)}</p>` : ""}
      ${staff ? `<p class="fn-meta">${esc(tt("Status", "حالت"))}: <b>${esc(statusLabel(c.status))}</b>
        · ${esc(tt("Requests", "درخواستیں"))}: ${esc(c.interest_count ?? 0)}
        ${c.review_reason ? `<br>${esc(tt("Review reason", "جائزہ وجہ"))}: ${esc(c.review_reason)}` : ""}</p>` : ""}
      <p><a class="btn btn-ghost btn-sm" href="/courses?course=${encodeURIComponent(c.id)}">${esc(tt(
        "View course", "کورس دیکھیں"))}</a>
      ${staff ? `<button type="button" class="btn btn-ghost btn-sm" data-p30b-edit="${esc(c.id)}">${esc(tt(
        "Edit", "ترمیم"))}</button>` : ""}</p></div>`;
  }
  function catalogueHtml(data) {
    const rows = data?.courses || [];
    if (!rows.length) return `<div class="card"><p>${esc(tt(
      "No approved courses match yet. Institutes publish courses here after admin review — nothing is listed before that, and no course is invented to fill this page.",
      "ابھی کوئی منظور شدہ کورس نہیں ملا۔ ادارے ایڈمن جائزے کے بعد یہاں کورس شائع کرتے ہیں — اس سے پہلے کچھ درج نہیں ہوتا۔"))}</p></div>`;
    return rows.map((c) => courseCardHtml(c)).join("");
  }
  function interestHtml(i, opts) {
    const staff = !!(opts && opts.staff);
    const decide = staff && i.status === "requested";
    return `<div class="list-card"><h4>${esc(i.course?.title || "")}</h4>
      <p class="fn-meta">${esc(i.institute_name || "")}
        ${staff && i.learner_name ? " · " + esc(i.learner_name) : ""}
        ${i.child_first_name ? " · " + esc(tt("for", "برائے")) + " " + esc(i.child_first_name) : ""}
        · ${esc(i.kind === "enroll_request"
          ? tt("Enroll request", "داخلہ درخواست")
          : tt("Express interest", "دلچسپی"))}
        · <b>${esc(statusLabel(i.status))}</b></p>
      ${i.message ? `<p>${esc(i.message)}</p>` : ""}
      ${i.decision_note ? `<p class="fn-meta">${esc(tt("Institute note", "ادارے کا نوٹ"))}: ${esc(i.decision_note)}</p>` : ""}
      <p class="fn-meta">${esc(tt("Nothing charged — payments are OFF.",
        "کوئی چارج نہیں — ادائیگیاں بند ہیں۔"))}</p>
      ${decide ? `<p>
        <button type="button" class="btn btn-primary btn-sm" data-p30b-decide="acknowledge" data-p30b-id="${esc(i.id)}">${esc(tt("Acknowledge", "تسلیم کریں"))}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-p30b-decide="decline" data-p30b-id="${esc(i.id)}">${esc(tt("Decline", "انکار"))}</button></p>` : ""}
      ${!staff && ["requested", "acknowledged"].includes(i.status) ? `<p>
        <button type="button" class="btn btn-ghost btn-sm" data-p30b-withdraw="${esc(i.id)}">${esc(tt("Withdraw request", "درخواست واپس لیں"))}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-p30b-checkout="${esc(i.id)}">${esc(tt("Pay / checkout", "ادائیگی"))}</button></p>` : ""}
    </div>`;
  }

  async function taxonomy() {
    const [subjects, languages] = await Promise.all([
      db().from("tuvio_subjects").select("slug,name,category")
        .eq("active", true).order("name").then(unwrap).catch(() => []),
      db().from("tuvio_languages").select("code,name,active")
        .eq("active", true).order("name").then(unwrap).catch(() => []),
    ]);
    return { subjects: subjects || [], languages: languages || [] };
  }

  async function mountCatalogue(el) {
    el.innerHTML = offNote() + `<div class="card">
      <label>${esc(tt("Subject", "مضمون"))} <select id="p30b-f-subject">
        <option value="">${esc(tt("All subjects", "تمام مضامین"))}</option></select></label>
      <label>${esc(tt("Language", "زبان"))} <select id="p30b-f-language">
        <option value="">${esc(tt("All languages", "تمام زبانیں"))}</option></select></label>
      <label>${esc(tt("Level", "درجہ"))} <select id="p30b-f-level">
        <option value="">${esc(tt("All levels", "تمام درجے"))}</option>
        ${LEVELS.map((l) => `<option value="${l}">${esc(levelLabel(l))}</option>`).join("")}
      </select></label>
      <label>${esc(tt("Search", "تلاش"))} <input id="p30b-f-query" type="search"></label>
      <div aria-live="polite" id="p30b-out"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div>
      <div id="p30b-mine"></div></div>`;
    const out = el.querySelector("#p30b-out");
    const tax = await taxonomy();
    el.querySelector("#p30b-f-subject").innerHTML += tax.subjects.map((s) =>
      `<option value="${esc(s.slug)}">${esc(s.name)}</option>`).join("");
    el.querySelector("#p30b-f-language").innerHTML += tax.languages.map((l) =>
      `<option value="${esc(l.code)}">${esc(l.name)}</option>`).join("");
    const load = async () => {
      try {
        const data = await rpc("tuvio_courses_public", {
          p_subject_slug: el.querySelector("#p30b-f-subject").value || null,
          p_language_code: el.querySelector("#p30b-f-language").value || null,
          p_level: el.querySelector("#p30b-f-level").value || null,
          p_query: el.querySelector("#p30b-f-query").value.trim() || null,
          p_limit: 100, p_offset: 0 });
        out.innerHTML = `<p class="fn-meta">${esc(data.total)} ${esc(tt(
          "approved course(s)", "منظور شدہ کورس"))}</p>` + catalogueHtml(data);
      } catch (e) { out.innerHTML = errHtml(e); }
    };
    ["#p30b-f-subject", "#p30b-f-language", "#p30b-f-level"].forEach((s) =>
      el.querySelector(s).addEventListener("change", load));
    let deb; el.querySelector("#p30b-f-query").addEventListener("input", () => {
      clearTimeout(deb); deb = setTimeout(load, 350); });
    await load();
    await mountMine(el.querySelector("#p30b-mine"));
  }

  async function mountMine(el) {
    if (!el || !state().user) return;
    try {
      const data = await rpc("tuvio_my_course_interests");
      const rows = data.interests || [];
      if (!rows.length) { el.innerHTML = ""; return; }
      el.innerHTML = `<h3 style="margin-top:24px">${esc(tt(
        "My course requests", "میری کورس درخواستیں"))}</h3>`
        + rows.map((i) => interestHtml(i)).join("")
        + `<div data-p30b-mine-status aria-live="polite"></div>`;
      wireInterestButtons(el, () => mountMine(el));
    } catch (e) { el.innerHTML = ""; }
  }
  function wireInterestButtons(el, reload) {
    const box = () => el.querySelector("[data-p30b-mine-status]")
      || el.querySelector("[data-p30b-status]");
    el.querySelectorAll("[data-p30b-withdraw]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          await rpc("tuvio_course_interest_withdraw",
            { p_interest_id: b.dataset.p30bWithdraw });
          await reload();
        } catch (e) { if (box()) box().innerHTML = errHtml(e); b.disabled = false; }
      }));
    el.querySelectorAll("[data-p30b-checkout]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          await rpc("tuvio_course_checkout",
            { p_interest_id: b.dataset.p30bCheckout });
        } catch (e) { if (box()) box().innerHTML = errHtml(e); }
        b.disabled = false;
      }));
    el.querySelectorAll("[data-p30b-decide]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          await rpc("tuvio_course_interest_decide", {
            p_interest_id: b.dataset.p30bId,
            p_decision: b.dataset.p30bDecide, p_note: null });
          await reload();
        } catch (e) { if (box()) box().innerHTML = errHtml(e); b.disabled = false; }
      }));
  }

  async function mountDetail(el, courseId) {
    el.innerHTML = offNote() + `<p><a href="/courses">← ${esc(tt(
      "All courses", "تمام کورسز"))}</a></p><div id="p30b-detail">
      <p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div>`;
    const box = el.querySelector("#p30b-detail");
    let data;
    try { data = await rpc("tuvio_course_detail", { p_course_id: courseId }); }
    catch (e) {
      box.innerHTML = `<p class="note amber">${esc(tt(
        "This course is not available. It may not be approved yet, or the link is wrong.",
        "یہ کورس دستیاب نہیں۔ شاید ابھی منظور نہیں ہوا، یا لنک غلط ہے۔"))}</p>`;
      return;
    }
    const c = data.course;
    let kids = [];
    if (state().user && role() === "guardian") {
      kids = await rpc("tuvio_my_children").catch(() => []);
      if (!Array.isArray(kids)) kids = kids?.children || [];
    }
    box.innerHTML = courseCardHtml(c, { staff: data.staff_view })
      + (c.status !== "approved" ? `<p class="note">${esc(tt(
          "Staff preview only — this course is not public until an admin approves it.",
          "صرف عملے کا منظر — ایڈمن منظوری تک یہ کورس عوامی نہیں۔"))}</p>` : "")
      + (state().user
        ? `<div class="card"><h3>${esc(tt("Interested in this course?", "اس کورس میں دلچسپی؟"))}</h3>
           <p class="fn-meta">${esc(tt(
             "Record-only: the institute is notified inside Leresta. No contact details are shared and no money is taken while payments are OFF.",
             "صرف ریکارڈ: ادارے کو Leresta کے اندر اطلاع ملتی ہے۔ رابطہ تفصیلات نہیں دی جاتیں اور ادائیگی بند ہونے تک رقم نہیں لی جاتی۔"))}</p>
           ${kids.length ? `<label>${esc(tt("For", "برائے"))} <select id="p30b-child">
             <option value="">${esc(tt("Myself", "میرے لیے"))}</option>
             ${kids.map((k) => `<option value="${esc(k.id)}">${esc(k.first_name || "")}</option>`).join("")}
             </select></label>
             <label><input type="checkbox" id="p30b-consent"> ${esc(tt(
               "I am this child's guardian and I consent to this request.",
               "میں اس بچے کا سرپرست ہوں اور اس درخواست کی اجازت دیتا ہوں۔"))}</label>` : ""}
           <label>${esc(tt("Message (optional)", "پیغام (اختیاری)"))}
             <textarea id="p30b-message" maxlength="1000"></textarea></label>
           <p><button type="button" class="btn btn-primary btn-sm" data-p30b-kind="interest">${esc(tt("Express interest", "دلچسپی ظاہر کریں"))}</button>
           <button type="button" class="btn btn-ghost btn-sm" data-p30b-kind="enroll_request">${esc(tt("Request enrollment", "داخلہ درخواست"))}</button></p>
           <div data-p30b-status aria-live="polite"></div></div>
           <div id="p30b-mine"></div>`
        : `<p class="note"><a href="/login">${esc(tt("Sign in", "سائن ان"))}</a> ${esc(tt(
            "to express interest or request enrollment.", "تاکہ دلچسپی یا داخلہ درخواست بھیج سکیں۔"))}</p>`);
    box.querySelectorAll("[data-p30b-kind]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        const status = box.querySelector("[data-p30b-status]");
        try {
          const childId = box.querySelector("#p30b-child")?.value || null;
          const r = await rpc("tuvio_course_interest_request", {
            p_course_id: c.id, p_kind: b.dataset.p30bKind,
            p_child_id: childId,
            p_message: box.querySelector("#p30b-message")?.value || null,
            p_consent: !!box.querySelector("#p30b-consent")?.checked });
          status.innerHTML = `<p class="note">${esc(tt(
            "Request recorded — the institute has been notified. Nothing was charged.",
            "درخواست درج ہو گئی — ادارے کو اطلاع مل گئی۔ کوئی چارج نہیں ہوا۔"))} (${esc(statusLabel(r.status))})</p>`;
          await mountMine(box.querySelector("#p30b-mine"));
        } catch (e) { status.innerHTML = errHtml(e); }
        b.disabled = false;
      }));
    await mountMine(box.querySelector("#p30b-mine"));
  }

  function courseFormHtml(tax, course) {
    const c = course || {};
    const sel = (v) => (c.subject_slugs || []).includes(v) ? " selected" : "";
    return `<form id="p30b-form" class="card"><h3>${esc(c.id
      ? tt("Edit course", "کورس ترمیم") : tt("New course", "نیا کورس"))}</h3>
      <input type="hidden" id="p30b-course-id" value="${esc(c.id || "")}">
      <label>${esc(tt("Title", "عنوان"))} <input id="p30b-title" maxlength="160"
        value="${esc(c.title || "")}" required></label>
      <label>${esc(tt("Subjects (pick 1–10; Quran is a subject like any other)",
        "مضامین (1–10 چنیں؛ قرآن بھی عام مضمون ہے)"))}
        <select id="p30b-subjects" multiple size="8">
        ${tax.subjects.map((s) => `<option value="${esc(s.slug)}"${sel(s.slug)}>${esc(s.name)}</option>`).join("")}
        </select></label>
      <label>${esc(tt("Level", "درجہ"))} <select id="p30b-level">
        ${LEVELS.map((l) => `<option value="${l}"${c.level === l ? " selected" : ""}>${esc(levelLabel(l))}</option>`).join("")}
        </select></label>
      <label>${esc(tt("Language", "زبان"))} <select id="p30b-language">
        ${tax.languages.map((l) => `<option value="${esc(l.code)}"${c.language_code === l.code ? " selected" : ""}>${esc(l.name)}</option>`).join("")}
        </select></label>
      <label>${esc(tt("Mode", "طریقہ"))} <select id="p30b-mode" disabled>
        <option value="online">${esc(tt("Online (home tuition OFF)", "آن لائن (گھر ٹیوشن بند)"))}</option>
        </select></label>
      <label>${esc(tt("Duration (weeks)", "مدت (ہفتے)"))}
        <input id="p30b-weeks" type="number" min="1" max="104" value="${esc(c.duration_weeks || 8)}"></label>
      <label>${esc(tt("Sessions per week", "سیشن فی ہفتہ"))}
        <input id="p30b-sessions" type="number" min="1" max="14" value="${esc(c.sessions_per_week || 2)}"></label>
      <label>${esc(tt("Price (record only — nothing is charged)", "قیمت (صرف ریکارڈ — چارج نہیں)"))}
        <input id="p30b-price" type="number" min="0" step="0.01" value="${esc(c.price_amount ?? "")}"></label>
      <label>${esc(tt("Currency", "کرنسی"))}
        <input id="p30b-currency" maxlength="3" value="${esc(c.currency || "USD")}"></label>
      <label>${esc(tt("Price period", "قیمت مدت"))} <select id="p30b-period">
        ${["course", "month", "week"].map((p) => `<option value="${p}"${c.price_period === p ? " selected" : ""}>${esc(p)}</option>`).join("")}
        </select></label>
      <label>${esc(tt("Description", "تفصیل"))}
        <textarea id="p30b-description" maxlength="4000">${esc(c.description || "")}</textarea></label>
      <p class="fn-meta">${esc(tt(
        "Saving an approved course sends it back to admin review before it is public again. No phone, email or address belongs in the description.",
        "منظور شدہ کورس محفوظ کرنے سے وہ دوبارہ ایڈمن جائزے میں جاتا ہے۔ تفصیل میں فون، ای میل یا پتہ نہ لکھیں۔"))}</p>
      <p><button type="button" class="btn btn-ghost btn-sm" data-p30b-save="draft">${esc(tt("Save draft", "مسودہ محفوظ کریں"))}</button>
      <button type="button" class="btn btn-primary btn-sm" data-p30b-save="submit">${esc(tt("Submit for review", "جائزے کے لیے بھیجیں"))}</button></p>
      <div data-p30b-form-status aria-live="polite"></div></form>`;
  }

  async function mountAdminQueue(el) {
    if (!["admin", "super_admin"].includes(role())) { el.innerHTML = ""; return; }
    el.innerHTML = `<div class="card"><h3>${esc(tt(
      "Admin course review", "ایڈمن کورس جائزہ"))}</h3>
      <label>${esc(tt("Status", "حالت"))} <select id="p30b-admin-status">
        ${["pending", "approved", "rejected", "suspended", "draft"].map((s) =>
          `<option value="${s}">${esc(statusLabel(s))}</option>`).join("")}
      </select></label>
      <div id="p30b-admin-out" aria-live="polite"></div></div>`;
    const out = el.querySelector("#p30b-admin-out");
    const load = async () => {
      try {
        const data = await rpc("tuvio_admin_courses", {
          p_status: el.querySelector("#p30b-admin-status").value, p_limit: 100 });
        const rows = data.courses || [];
        out.innerHTML = rows.length ? rows.map((c) =>
          courseCardHtml(c, { staff: true })
          + `<div class="card"><label>${esc(tt("Reason (required to reject/suspend)",
              "وجہ (مسترد/معطل کے لیے لازمی)"))}
              <input data-p30b-reason="${esc(c.id)}" maxlength="1000"></label>
            <p><button type="button" class="btn btn-primary btn-sm" data-p30b-admin="approve" data-p30b-id="${esc(c.id)}">${esc(tt("Approve", "منظور کریں"))}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-p30b-admin="reject" data-p30b-id="${esc(c.id)}">${esc(tt("Reject", "مسترد کریں"))}</button>
            <button type="button" class="btn btn-ghost btn-sm" data-p30b-admin="suspend" data-p30b-id="${esc(c.id)}">${esc(tt("Suspend", "معطل کریں"))}</button></p></div>`
        ).join("") : `<p class="note">${esc(tt(
          "No courses in this status.", "اس حالت میں کوئی کورس نہیں۔"))}</p>`;
        out.querySelectorAll("[data-p30b-admin]").forEach((b) =>
          b.addEventListener("click", async () => {
            b.disabled = true;
            try {
              await rpc("tuvio_admin_course_decide", {
                p_course_id: b.dataset.p30bId,
                p_decision: b.dataset.p30bAdmin,
                p_reason: out.querySelector(
                  `[data-p30b-reason="${b.dataset.p30bId}"]`)?.value || null });
              await load();
            } catch (e) {
              out.insertAdjacentHTML("afterbegin", errHtml(e));
              b.disabled = false;
            }
          }));
      } catch (e) { out.innerHTML = errHtml(e); }
    };
    el.querySelector("#p30b-admin-status").addEventListener("change", load);
    await load();
  }

  async function mountInstituteCourses(el, chosenId, editCourse) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))}
        <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    el.innerHTML = offNote() + `<div id="p30b-admin"></div><div id="p30b-org">
      <p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div>`;
    await mountAdminQueue(el.querySelector("#p30b-admin"));
    const org = el.querySelector("#p30b-org");
    let ctx;
    try { ctx = await rpc("tuvio_org_contexts"); }
    catch (e) { org.innerHTML = errHtml(e); return; }
    const contexts = ctx?.contexts || [];
    const instituteId = chosenId || ctx?.active_institute_id
      || contexts.find((c) => c.is_owner)?.institute_id
      || contexts[0]?.institute_id || null;
    if (!instituteId) {
      org.innerHTML = `<p class="note">${esc(tt(
        "You are not a member of any institute/company yet. Create one first, then publish courses here after it is approved.",
        "آپ ابھی کسی ادارے/کمپنی کے رکن نہیں۔ پہلے ادارہ بنائیں، منظوری کے بعد یہاں کورس شائع کریں۔"))}</p>`;
      return;
    }
    let data, interests, tax;
    try {
      [data, interests, tax] = await Promise.all([
        rpc("tuvio_institute_courses", { p_institute_id: instituteId }),
        rpc("tuvio_institute_course_interests",
          { p_institute_id: instituteId }).catch((e) => ({ error: e.message })),
        taxonomy()]);
    } catch (e) { org.innerHTML = errHtml(e); return; }
    const courses = data.courses || [];
    org.innerHTML = `
      ${contexts.length > 1 ? `<p><label>${esc(tt("Institute", "ادارہ"))}
        <select data-p30b-org>${contexts.map((c) =>
          `<option value="${esc(c.institute_id)}"${c.institute_id === instituteId ? " selected" : ""}>${esc(c.name)} — ${esc(c.role || "")}</option>`).join("")}
        </select></label></p>` : ""}
      <div data-p30b-status aria-live="polite"></div>
      <h3>${esc(tt("Course requests", "کورس درخواستیں"))}</h3>
      ${interests.error ? `<p class="note amber">${esc(interests.error)}</p>`
        : (interests.interests || []).length
          ? interests.interests.map((i) => interestHtml(i, { staff: true })).join("")
          : `<p class="note">${esc(tt("No course requests yet.", "ابھی کوئی کورس درخواست نہیں۔"))}</p>`}
      <h3 style="margin-top:20px">${esc(tt("Your courses", "آپ کے کورسز"))}</h3>
      ${courses.length
        ? courses.map((c) => courseCardHtml(c, { staff: true })).join("")
        : `<p class="note">${esc(tt("No courses yet — create the first one below. It stays a draft until you submit it and an admin approves it.",
            "ابھی کوئی کورس نہیں — نیچے پہلا بنائیں۔ ایڈمن منظوری تک مسودہ رہے گا۔"))}</p>`}
      ${courseFormHtml(tax, editCourse)}`;
    org.querySelector("[data-p30b-org]")?.addEventListener("change", (ev) =>
      mountInstituteCourses(el, ev.target.value));
    org.querySelectorAll("[data-p30b-edit]").forEach((b) =>
      b.addEventListener("click", () => {
        const c = courses.find((x) => x.id === b.dataset.p30bEdit);
        mountInstituteCourses(el, instituteId, c);
      }));
    wireInterestButtons(org, () => mountInstituteCourses(el, instituteId));
    org.querySelectorAll("[data-p30b-save]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        const status = org.querySelector("[data-p30b-form-status]");
        const price = org.querySelector("#p30b-price").value;
        try {
          const r = await rpc("tuvio_institute_course_save", {
            p_institute_id: instituteId,
            p_course_id: org.querySelector("#p30b-course-id").value || null,
            p_title: org.querySelector("#p30b-title").value,
            p_subject_slugs: [...org.querySelector("#p30b-subjects")
              .selectedOptions].map((o) => o.value),
            p_level: org.querySelector("#p30b-level").value,
            p_language_code: org.querySelector("#p30b-language").value,
            p_teaching_mode: "online",
            p_duration_weeks: Number(org.querySelector("#p30b-weeks").value),
            p_sessions_per_week: Number(org.querySelector("#p30b-sessions").value),
            p_price_amount: price === "" ? null : Number(price),
            p_currency: org.querySelector("#p30b-currency").value || "USD",
            p_price_period: org.querySelector("#p30b-period").value,
            p_description: org.querySelector("#p30b-description").value || null,
            p_submit: b.dataset.p30bSave === "submit" });
          status.innerHTML = `<p class="note">${esc(tt("Saved", "محفوظ ہو گیا"))}: ${esc(statusLabel(r.status))}</p>`;
          await mountInstituteCourses(el, instituteId);
        } catch (e) { status.innerHTML = errHtml(e); b.disabled = false; }
      }));
  }

  async function mountCourses(el) {
    const q = typeof location !== "undefined"
      ? new URLSearchParams(location.search).get("course") : null;
    if (q) return mountDetail(el, q);
    return mountCatalogue(el);
  }

  const P30B = {
    "courses": [tt("Courses", "کورسز"),
      tt("Approved online courses from independent institutes and companies — every subject, Quran included as a subject like any other. Payments are OFF; interest is record-only.",
         "آزاد اداروں اور کمپنیوں کے منظور شدہ آن لائن کورسز — ہر مضمون، قرآن بھی عام مضمون۔ ادائیگیاں بند ہیں؛ دلچسپی صرف ریکارڈ ہے۔"),
      mountCourses],
    "institute/courses": [tt("Institute courses", "ادارے کے کورسز"),
      tt("Create, submit and manage your institute/company courses and course requests. Admin review happens here too.",
         "اپنے ادارے/کمپنی کے کورسز اور درخواستیں بنائیں اور سنبھالیں۔ ایڈمن جائزہ بھی یہیں ہوتا ہے۔"),
      mountInstituteCourses]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P30B).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p30bWrapped) {
    window.TuvioFunctional.__p30bWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P30B[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P30B[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    if (["institute", "admin", "super_admin"].includes(role())
        && !nav.querySelector('a[href="/institute/courses"]')) {
      const a = document.createElement("a");
      a.href = "/institute/courses";
      a.textContent = tt("Institute courses", "ادارے کے کورسز");
      nav.appendChild(a);
    }
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p30bT);
      window.__p30bT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P30B[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { courseCardHtml, catalogueHtml, interestHtml, courseFormHtml,
    levelLabel, statusLabel, priceText, LEVELS,
    routes: Object.keys(P30B),
    rpcs: ["tuvio_courses_public", "tuvio_course_detail",
      "tuvio_course_interest_request", "tuvio_course_checkout",
      "tuvio_my_course_interests", "tuvio_course_interest_withdraw",
      "tuvio_institute_courses", "tuvio_institute_course_save",
      "tuvio_institute_course_interests", "tuvio_course_interest_decide",
      "tuvio_admin_courses", "tuvio_admin_course_decide",
      "tuvio_org_contexts", "tuvio_my_children"] };
  if (typeof window !== "undefined") window.LerestaPhase30B = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
