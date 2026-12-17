"use strict";
/* Next phase (2026-12-17): children/guardian, scheduling depth, tutor
   trust, admin/CEO real metrics + finance maker/checker, home-tuition
   OFF leak removal, guest private-link hiding. All data is real
   (Tuvio Supabase RPCs/tables, migration 0021). Payments OFF. */
(function () {
  const client = window.TuvioAPI?.browserClient?.() || null;
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const when = (iso) => iso ? new Date(iso).toLocaleString(
    (typeof lang !== "undefined" && lang === "ur") ? "ur-PK" : "en-GB",
    { dateStyle: "medium", timeStyle: "short" }) : "—";
  const pill = (v) => v ? `<span class="status-pill">${esc(String(v).replace(/_/g, " "))}</span>` : "";
  const state = () => window.TuvioFunctional?.state || {};
  async function rpc(name, args) {
    const { data, error } = await client.rpc(name, args || {});
    if (error) throw error;
    return data;
  }
  async function rows(table, build) {
    let q = client.from(table).select("*");
    if (build) q = build(q);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  }
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${tt("That did not work.", "یہ کام نہیں ہوا۔")}</b> ${esc(e?.message || e)}</p>`;
  const loginFirst = () => emptyState("user", "", tt("Log in first", "پہلے لاگ اِن کریں"),
    tt("This page belongs to your account.", "یہ صفحہ آپ کے اکاؤنٹ کا ہے۔"),
    `<a class="btn btn-primary" href="/login">${tt("Log in", "لاگ اِن")}</a>`);
  function onSubmit(form, handler) {
    if (!form) return;
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const btn = ev.submitter || form.querySelector('[type="submit"]');
      if (btn) btn.disabled = true;
      try { await handler(new FormData(form)); }
      catch (e) {
        let box = form.querySelector("[data-np-error]");
        if (!box) { box = document.createElement("div"); box.dataset.npError = ""; form.appendChild(box); }
        box.innerHTML = errHtml(e); if (btn) btn.disabled = false;
      }
    };
  }
  const field = (label, inner) => `<div class="field"><label>${label}</label>${inner}</div>`;

  /* ---------- children / guardian ---------- */
  async function mountChildren(el) {
    if (!state().user) { el.innerHTML = loginFirst(); return; }
    const kids = await rpc("tuvio_my_children");
    el.innerHTML = `
      <p class="lead">${tt("Children are managed by you, the guardian. A child has no public profile, no login and no private contact details here. You can see their lessons, homework, progress and guardian-visible conversations.",
        "بچے آپ سرپرست کے زیرِ انتظام ہیں۔ بچے کا کوئی عوامی پروفائل، لاگ اِن یا نجی رابطہ یہاں نہیں۔ آپ ان کے اسباق، ہوم ورک، پیش رفت اور سرپرست کو نظر آنے والی گفتگو دیکھ سکتے ہیں۔")}</p>
      ${kids.length ? kids.map((k) => `<div class="list-card"><h3>${esc(k.first_name)} ${pill(k.level || "")}</h3>
        <p class="fn-meta">${tt("Born", "پیدائش")} ${esc(k.birth_year || "—")} · ${esc((k.subjects || []).join(", "))} · ${esc(k.timezone || "")}</p>
        <p class="fn-meta">${tt("Guardian consent recorded", "سرپرست کی رضامندی درج")} ${esc(when(k.consent_at))} (${esc(k.consent_version)}) · ${tt("Conversations visible to guardian", "گفتگو سرپرست کو نظر آتی ہے")}: ${k.guardian_visible_conversations ? tt("yes", "ہاں") : tt("no", "نہیں")}</p>
        <a class="btn btn-outline btn-sm" href="/learner/child?id=${esc(k.id)}">${tt("Lessons, homework & progress", "اسباق، ہوم ورک اور پیش رفت")}</a></div>`).join("")
      : `<p class="lead">${tt("No child added yet.", "ابھی کوئی بچہ شامل نہیں۔")}</p>`}
      <div class="form-card"><h3>${tt("Add a child", "بچہ شامل کریں")}</h3>
      <form id="np-add-child"><div class="form-grid">
        ${field(tt("Child first name *", "بچے کا پہلا نام *"), `<input name="firstName" required maxlength="60">`)}
        ${field(tt("Birth year", "پیدائش کا سال"), `<input name="birthYear" type="number" min="1990" max="2100">`)}
        ${field(tt("Level / grade", "درجہ / کلاس"), `<input name="level" maxlength="80">`)}
        ${field(tt("Subjects (comma separated)", "مضامین (کوما سے الگ)"), `<input name="subjects">`)}
        ${field(tt("Time zone", "ٹائم زون"), `<input name="timezone" value="${esc(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC")}">`)}
        ${field(tt("Country code (e.g. PK, GB, US)", "ملک کا کوڈ"), `<input name="country" maxlength="2" style="text-transform:uppercase">`)}
      </div>
      <label class="check"><input type="checkbox" name="consent" required> <span>${tt(
        "I am this child's parent/guardian and I consent to Leresta storing this minimum child profile (first name, birth year, level, subjects) so I can manage their lessons. No public child data.",
        "میں اس بچے کا والد/سرپرست ہوں اور رضامند ہوں کہ Leresta یہ کم سے کم بچہ پروفائل محفوظ کرے تاکہ میں اس کے اسباق سنبھال سکوں۔ بچے کی کوئی معلومات عوامی نہیں ہوگی۔")}</span></label>
      <button class="btn btn-primary" type="submit">${tt("Add child", "بچہ شامل کریں")}</button></form></div>`;
    onSubmit(el.querySelector("#np-add-child"), async (f) => {
      await rpc("tuvio_add_child", {
        p_first_name: f.get("firstName"), p_birth_year: f.get("birthYear") ? Number(f.get("birthYear")) : null,
        p_level: f.get("level") || null,
        p_subjects: String(f.get("subjects") || "").split(",").map((x) => x.trim()).filter(Boolean),
        p_timezone: f.get("timezone") || null,
        p_country_code: String(f.get("country") || "").trim().toUpperCase() || null,
        p_consent: f.get("consent") === "on" });
      render(false);
    });
  }
  async function mountChild(el) {
    if (!state().user) { el.innerHTML = loginFirst(); return; }
    const id = new URLSearchParams(location.search).get("id") || "";
    const data = await rpc("tuvio_child_overview", { p_child_id: id });
    const k = data.child || {};
    el.innerHTML = `<p><a href="/learner/children">← ${tt("My children", "میرے بچے")}</a></p>
      <h3>${esc(k.first_name)} ${pill(k.level || "")}</h3>
      <h4>${tt("Lessons & attendance", "اسباق اور حاضری")}</h4>
      ${(data.bookings || []).length ? data.bookings.map((b) => `<div class="list-card">
        <b>${esc(b.subject_text)}</b> ${pill(b.status)} ${pill(b.attendance || "")}
        <p class="fn-meta">${esc(when(b.starts_at))} – ${esc(when(b.ends_at))}</p></div>`).join("")
        : `<p class="lead">${tt("No lessons booked for this child yet.", "اس بچے کے لیے ابھی کوئی سبق بُک نہیں۔")}</p>`}
      <h4>${tt("Homework & progress", "ہوم ورک اور پیش رفت")}</h4>
      ${(data.progress || []).length ? data.progress.map((p) => `<div class="list-card">
        <b>${esc(p.subject_text || "")}</b> ${pill(p.attendance || "")}
        ${p.homework ? `<p><b>${tt("Homework:", "ہوم ورک:")}</b> ${esc(p.homework)}</p>` : ""}
        ${p.progress_note ? `<p>${esc(p.progress_note)}</p>` : ""}
        <p class="fn-meta">${esc(when(p.created_at))}</p></div>`).join("")
        : `<p class="lead">${tt("No homework or progress notes yet. The tutor adds these after lessons.", "ابھی ہوم ورک یا پیش رفت کا نوٹ نہیں۔ استاد اسباق کے بعد شامل کرے گا۔")}</p>`}
      <h4>${tt("Guardian-visible conversations", "سرپرست کو نظر آنے والی گفتگو")}</h4>
      ${(data.conversations || []).length ? data.conversations.map((c) => `<div class="list-card">
        ${pill(c.guardian_visible ? tt("visible to you", "آپ کو نظر آتی ہے") : tt("not visible", "نظر نہیں آتی"))}
        <a class="btn btn-outline btn-sm" href="/messages">${tt("Open messages", "پیغامات کھولیں")}</a></div>`).join("")
        : `<p class="lead">${tt("No conversations linked to this child yet.", "اس بچے سے منسلک ابھی کوئی گفتگو نہیں۔")}</p>`}
      <div class="form-card"><h4>${tt("Add homework / progress note", "ہوم ورک / پیش رفت نوٹ شامل کریں")}</h4>
      <form id="np-progress"><div class="form-grid">
        ${field(tt("Subject", "مضمون"), `<input name="subject">`)}
        ${field(tt("Attendance", "حاضری"), `<select name="attendance"><option value="">—</option>
          <option value="present">${tt("Present", "حاضر")}</option><option value="late">${tt("Late", "دیر سے")}</option>
          <option value="absent">${tt("Absent", "غیر حاضر")}</option><option value="excused">${tt("Excused", "معذرت کے ساتھ")}</option></select>`)}
        ${field(tt("Homework", "ہوم ورک"), `<textarea name="homework" rows="2"></textarea>`)}
        ${field(tt("Progress note", "پیش رفت نوٹ"), `<textarea name="note" rows="2"></textarea>`)}
      </div><button class="btn btn-primary" type="submit">${tt("Save note", "نوٹ محفوظ کریں")}</button></form></div>`;
    onSubmit(el.querySelector("#np-progress"), async (f) => {
      const { error } = await client.from("tuvio_child_progress").insert({
        child_id: id, subject_text: f.get("subject") || null,
        homework: f.get("homework") || null, progress_note: f.get("note") || null,
        attendance: f.get("attendance") || null, created_by: state().user.id,
        tutor_id: state().profile?.role === "tutor" ? state().user.id : null });
      if (error) throw error;
      render(false);
    });
  }

  /* ---------- scheduling ---------- */
  async function mountSchedule(el) {
    if (!state().user) { el.innerHTML = loginFirst(); return; }
    const [series, reminders, bookings, kids] = await Promise.all([
      rows("tuvio_booking_series", (q) => q.order("created_at", { ascending: false }).limit(20)),
      rows("tuvio_reminders", (q) => q.order("scheduled_for").limit(20)),
      rows("tuvio_bookings", (q) => q.order("starts_at", { ascending: false }).limit(20)),
      rpc("tuvio_my_children").catch(() => [])]);
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    el.innerHTML = `
      <p class="lead">${tt("Weekly recurring lessons keep the same local time in the chosen time zone — when clocks change (DST), the UTC time moves so your local lesson time does not. Overlapping lessons are blocked by the database for both tutor and learner.",
        "ہفتہ وار اسباق منتخب ٹائم زون میں ایک ہی مقامی وقت پر رہتے ہیں — گھڑی بدلنے (DST) پر UTC وقت بدل جاتا ہے تاکہ آپ کا مقامی وقت نہ بدلے۔ ایک ہی وقت کی دو بکنگز ڈیٹا بیس روکتا ہے۔")}</p>
      <div class="form-card"><h3>${tt("New weekly series", "نئی ہفتہ وار سیریز")}</h3>
      <form id="np-series"><div class="form-grid">
        ${field(tt("Tutor ID (UUID from booking/profile)", "استاد ID"), `<input name="tutorId" required>`)}
        ${field(tt("Subject *", "مضمون *"), `<input name="subject" required>`)}
        ${field(tt("Weekday", "دن"), `<select name="weekday">${days.map((d, i) => `<option value="${i}">${d}</option>`).join("")}</select>`)}
        ${field(tt("Local time", "مقامی وقت"), `<input name="time" type="time" required value="17:00">`)}
        ${field(tt("Minutes", "منٹ"), `<input name="duration" type="number" min="15" max="480" value="60">`)}
        ${field(tt("Time zone (IANA)", "ٹائم زون"), `<input name="timezone" required value="${esc(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC")}">`)}
        ${field(tt("First date", "پہلی تاریخ"), `<input name="startsOn" type="date" required>`)}
        ${field(tt("Weeks (1–52)", "ہفتے"), `<input name="weeks" type="number" min="1" max="52" value="4">`)}
        ${kids.length ? field(tt("For child (optional)", "بچے کے لیے"), `<select name="childId"><option value="">—</option>${kids.map((k) => `<option value="${esc(k.id)}">${esc(k.first_name)}</option>`).join("")}</select>`) : ""}
      </div><button class="btn btn-primary" type="submit">${tt("Create series", "سیریز بنائیں")}</button>
      <p class="fn-meta" data-np-result></p></form></div>
      <h3>${tt("My series", "میری سیریز")}</h3>
      ${series.length ? series.map((s) => `<div class="list-card"><b>${esc(s.subject_text)}</b> ${pill(s.status)}
        <p class="fn-meta">${esc(days[s.weekday])} ${esc(String(s.local_time).slice(0, 5))} ${esc(s.timezone)} · ${esc(s.starts_on)} → ${esc(s.ends_on)}</p></div>`).join("")
        : `<p class="lead">${tt("No recurring series yet.", "ابھی کوئی سیریز نہیں۔")}</p>`}
      <h3>${tt("Holds & bookings", "ہولڈ اور بکنگز")}</h3>
      <p class="fn-meta">${tt("A requested booking can be held for a short time; expired holds are released automatically. Teacher replacement (admin) keeps the old booking in history as “replaced”.",
        "درخواست شدہ بکنگ کچھ دیر hold ہو سکتی ہے؛ ختم شدہ hold خودکار طور پر چھوٹ جاتا ہے۔ استاد کی تبدیلی (ایڈمن) پرانی بکنگ کو تاریخ میں ”replaced“ رکھتی ہے۔")}</p>
      ${bookings.length ? bookings.map((b) => `<div class="list-card"><b>${esc(b.subject_text)}</b> ${pill(b.status)}
        <p class="fn-meta">${esc(when(b.starts_at))} (${esc(b.timezone || "")})${b.hold_expires_at ? " · hold → " + esc(when(b.hold_expires_at)) : ""}${b.series_id ? " · series" : ""}</p>
        ${b.status === "requested" ? `<button class="btn btn-outline btn-sm" type="button" data-hold="${esc(b.id)}">${tt("Hold 30 minutes", "30 منٹ hold کریں")}</button>` : ""}</div>`).join("")
        : `<p class="lead">${tt("No bookings yet.", "ابھی کوئی بکنگ نہیں۔")}</p>`}
      <h3>${tt("Reminders", "یاد دہانیاں")}</h3>
      ${reminders.length ? reminders.map((r) => `<div class="list-card">${pill(r.status)}
        <span class="fn-meta">${esc(r.kind)} · ${esc(when(r.scheduled_for))}</span></div>`).join("")
        : `<p class="lead">${tt("No reminder records yet. Reminders are created with series lessons (24 hours before); email/push sending opens with SMTP.",
          "ابھی یاد دہانی کا ریکارڈ نہیں۔ سیریز اسباق کے ساتھ یاد دہانی بنتی ہے (24 گھنٹے پہلے)؛ ای میل/push SMTP کے ساتھ کھلے گا۔")}</p>`}
      <div class="form-card"><h3>${tt("Find a tutor free at a time (overlap matching)", "کسی وقت فارغ استاد تلاش کریں")}</h3>
      <form id="np-match"><div class="form-grid">
        ${field(tt("Subject", "مضمون"), `<input name="subject">`)}
        ${field(tt("Date & time (your local)", "تاریخ اور وقت"), `<input name="at" type="datetime-local" required>`)}
        ${field(tt("Minutes", "منٹ"), `<input name="minutes" type="number" value="60" min="15" max="480">`)}
      </div><button class="btn btn-primary" type="submit">${tt("Check availability", "دستیابی دیکھیں")}</button>
      <div data-np-match></div></form></div>`;
    onSubmit(el.querySelector("#np-series"), async (f) => {
      const out = await rpc("tuvio_create_series", {
        p_tutor_id: f.get("tutorId"), p_subject: f.get("subject"),
        p_weekday: Number(f.get("weekday")), p_local_time: f.get("time"),
        p_duration: Number(f.get("duration")), p_timezone: f.get("timezone"),
        p_starts_on: f.get("startsOn"), p_weeks: Number(f.get("weeks")),
        p_child_id: f.get("childId") || null });
      el.querySelector("[data-np-result]").textContent =
        `${tt("Created", "بن گئے")} ${out.created} · ${tt("skipped (overlap)", "چھوڑے گئے")} ${out.skipped_overlap}`;
      setTimeout(() => render(false), 1200);
    });
    el.querySelectorAll("[data-hold]").forEach((b) => b.onclick = async () => {
      try { await rpc("tuvio_hold_booking", { p_booking_id: b.dataset.hold, p_minutes: 30 }); render(false); }
      catch (e) { b.insertAdjacentHTML("afterend", errHtml(e)); }
    });
    onSubmit(el.querySelector("#np-match"), async (f) => {
      const out = await rpc("tuvio_match_tutors", {
        p_subject: f.get("subject") || null,
        p_starts_at: new Date(f.get("at")).toISOString(),
        p_minutes: Number(f.get("minutes")) });
      el.querySelector("[data-np-match]").innerHTML = out.length ? out.map((x) => `<div class="list-card">
        <b>${esc(x.display_name)}</b> ${x.verified_badge ? pill("Verified") : ""}
        ${pill(x.free_at_requested_time ? tt("free at that time", "اس وقت فارغ") : tt("busy at that time", "اس وقت مصروف"))}
        <p class="fn-meta">${esc(x.public_id || "")} · ${esc(x.currency || "")} ${esc(x.hourly_rate ?? "—")}</p></div>`).join("")
        : `<p class="lead">${tt("No approved tutors match yet — the marketplace is still filling. Post a requirement instead.",
          "ابھی کوئی منظور شدہ استاد نہیں ملتا — مارکیٹ ابھی بھر رہی ہے۔ اس کے بجائے ضرورت لکھیں۔")} <a href="/post">${tt("Post a requirement", "ضرورت لکھیں")}</a></p>`;
    });
  }

  /* ---------- tutor trust ---------- */
  async function mountTrust(el) {
    if (!state().user) { el.innerHTML = loginFirst(); return; }
    const uid = state().user.id;
    const [tutors, docs, appeals, logs] = await Promise.all([
      rows("tuvio_tutor_profiles", (q) => q.eq("user_id", uid)),
      rows("tuvio_documents", (q) => q.eq("user_id", uid).order("created_at", { ascending: false })),
      rows("tuvio_appeals", (q) => q.eq("user_id", uid).order("created_at", { ascending: false })),
      rows("tuvio_document_access_log", (q) => q.order("created_at", { ascending: false }).limit(20)).catch(() => [])]);
    const tp = tutors[0];
    el.innerHTML = `
      ${tp ? `<div class="list-card"><h3>${tt("Verification status", "تصدیق کی حالت")}</h3>
        <p>${tt("Profile approval", "پروفائل منظوری")}: ${pill(tp.approval_status)}
        ${tt("Identity", "شناخت")}: ${pill(tp.identity_check)}
        ${tt("Qualification", "قابلیت")}: ${pill(tp.qualification_check)}
        ${tp.identity_check === "checked" && tp.qualification_check === "checked" ? pill("✓ Verified") : ""}</p>
        ${tp.review_reason ? `<p class="fn-meta">${esc(tp.review_reason)}</p>` : ""}
        ${tp.critical_edit_pending ? `<p class="note amber">${tt("A critical edit (headline, bio, rate, education, photo/video) sent your profile back for re-review. Safe edits do not do this.",
          "اہم تبدیلی (سرخی، تعارف، فیس، تعلیم، تصویر/ویڈیو) نے آپ کا پروفائل دوبارہ جائزے کے لیے بھیج دیا۔ عام تبدیلیاں ایسا نہیں کرتیں۔")}</p>` : ""}
        <p class="fn-meta">${tt("Listing", "لسٹنگ")}: ${tp.listing_paused ? tt("paused (hidden from search)", "روکی ہوئی (تلاش سے چھپی)") : tt("visible when approved", "منظوری پر نظر آتی ہے")}</p>
        <button class="btn btn-outline btn-sm" type="button" data-pause="${tp.listing_paused ? "0" : "1"}">
          ${tp.listing_paused ? tt("Resume listing", "لسٹنگ دوبارہ شروع کریں") : tt("Pause listing", "لسٹنگ روکیں")}</button></div>`
      : `<p class="lead">${tt("No tutor profile on this account.", "اس اکاؤنٹ پر استاد پروفائل نہیں۔")}</p>`}
      <h3>${tt("My documents", "میری دستاویزات")}</h3>
      ${docs.length ? docs.map((d) => `<div class="list-card"><b>${esc(d.kind)}</b> ${pill(d.status)}
        ${d.review_reason ? `<p class="fn-meta">${esc(d.review_reason)}</p>` : ""}
        <p class="fn-meta">${tt("Private — only you and admin. Every admin view/download is logged below.",
          "نجی — صرف آپ اور ایڈمن۔ ایڈمن کا ہر دیکھنا/ڈاؤن لوڈ نیچے درج ہوتا ہے۔")}</p></div>`).join("")
        : `<p class="lead">${tt("No documents uploaded yet.", "ابھی کوئی دستاویز اپ لوڈ نہیں۔")}</p>`}
      <h3>${tt("Document access log", "دستاویز دیکھنے کا ریکارڈ")}</h3>
      ${logs.length ? logs.map((l) => `<div class="list-card">${pill(l.action)}
        <span class="fn-meta">${esc(when(l.created_at))}</span></div>`).join("")
        : `<p class="lead">${tt("No document access recorded yet.", "ابھی دستاویز دیکھنے کا ریکارڈ نہیں۔")}</p>`}
      <div class="form-card"><h3>${tt("Appeal a decision", "فیصلے کے خلاف اپیل")}</h3>
      <form id="np-appeal"><div class="form-grid">
        ${field(tt("About", "بارے میں"), `<select name="kind">
          <option value="tutor">${tt("Tutor approval", "استاد منظوری")}</option>
          <option value="institute">${tt("Institute approval", "ادارہ منظوری")}</option>
          <option value="document">${tt("Document decision", "دستاویز فیصلہ")}</option>
          <option value="suspension">${tt("Suspension", "معطلی")}</option></select>`)}
        ${field(tt("Reason (at least 10 characters) *", "وجہ *"), `<textarea name="reason" required minlength="10" rows="3"></textarea>`)}
      </div><button class="btn btn-primary" type="submit">${tt("Submit appeal", "اپیل جمع کریں")}</button></form></div>
      ${appeals.length ? `<h3>${tt("My appeals", "میری اپیلیں")}</h3>` + appeals.map((a) => `<div class="list-card">
        <b>${esc(a.kind)}</b> ${pill(a.status)}<p>${esc(a.reason)}</p>
        ${a.decision_reason ? `<p class="fn-meta">${esc(a.decision_reason)}</p>` : ""}
        <p class="fn-meta">${esc(when(a.created_at))}</p></div>`).join("") : ""}`;
    const pauseBtn = el.querySelector("[data-pause]");
    if (pauseBtn) pauseBtn.onclick = async () => {
      try { await rpc("tuvio_pause_listing", { p_paused: pauseBtn.dataset.pause === "1" }); render(false); }
      catch (e) { pauseBtn.insertAdjacentHTML("afterend", errHtml(e)); }
    };
    onSubmit(el.querySelector("#np-appeal"), async (f) => {
      await rpc("tuvio_submit_appeal", { p_kind: f.get("kind"), p_entity_id: null, p_reason: f.get("reason") });
      render(false);
    });
  }

  /* ---------- admin / CEO metrics + finance ---------- */
  const kv = (obj) => Object.entries(obj || {}).map(([k, v]) =>
    `<div class="list-card"><b>${esc(String(k).replace(/_/g, " "))}</b><span class="fn-meta"> ${esc(v)}</span></div>`).join("") ||
    `<p class="lead">—</p>`;
  async function mountMetrics(el) {
    if (!state().user) { el.innerHTML = loginFirst(); return; }
    let m;
    try { m = await rpc("tuvio_ceo_metrics"); }
    catch (e) { el.innerHTML = errHtml(e) + `<p class="lead">${tt("Metrics are admin/CEO only — enforced by the database.",
      "اعداد و شمار صرف ایڈمن/CEO کے لیے ہیں — ڈیٹا بیس نافذ کرتا ہے۔")}</p>`; return; }
    const [fin, appeals] = await Promise.all([
      rows("tuvio_finance_approvals", (q) => q.order("created_at", { ascending: false }).limit(20)).catch(() => []),
      rows("tuvio_appeals", (q) => q.order("created_at", { ascending: false }).limit(20)).catch(() => [])]);
    el.innerHTML = `
      <p class="lead">${tt("Real numbers from the Leresta database", "Leresta ڈیٹا بیس کے اصل اعداد")} · ${esc(when(m.generated_at))}
      · ${tt("Payments", "ادائیگیاں")}: ${m.payments_enabled ? "ON" : "OFF"} · ${tt("Home tuition", "گھر پر ٹیوشن")}: ${m.home_tuition_enabled ? "ON" : "OFF"}</p>
      <h3>${tt("Growth funnel", "ترقی کا سلسلہ")}</h3>${kv(m.funnel)}
      <h3>${tt("Users by role", "کردار کے حساب سے صارفین")}</h3>${kv(m.users_by_role)}
      <h3>${tt("Tutors by status", "حالت کے حساب سے اساتذہ")}</h3>${kv(m.tutors_by_status)}
      <h3>${tt("Requirements / bookings", "ضرورتیں / بکنگز")}</h3>${kv(m.requirements_by_status)}${kv(m.bookings_by_status)}
      <h3>${tt("Queues", "قطاریں")}</h3>${kv({ children: m.children, open_appeals: m.open_appeals,
        open_reports: m.open_reports, open_tickets: m.open_tickets })}
      <h3>${tt("Finance — marketplace vs academy (Leresta records)", "مالیات — مارکیٹ پلیس بمقابلہ اکیڈمی")}</h3>
      ${kv({ "marketplace payments": m.finance?.marketplace?.payments, "marketplace gross": m.finance?.marketplace?.gross,
        "marketplace commission": m.finance?.marketplace?.commission,
        "academy payments": m.finance?.academy?.payments, "academy gross": m.finance?.academy?.gross,
        "academy commission": m.finance?.academy?.commission,
        "payout requests pending": m.finance?.payout_requests_pending,
        "finance approvals pending": m.finance?.finance_approvals_pending })}
      <p class="fn-meta">${esc(m.finance?.note || "")}</p>
      <div class="form-card"><h3>${tt("Finance maker/checker (record-only while payments OFF)", "مالیات maker/checker")}</h3>
      <p class="fn-meta">${tt("One admin prepares (maker), a different admin approves (checker). Nobody can check their own item. While payments are OFF approval is record-only — no money moves.",
        "ایک ایڈمن تیار کرتا ہے (maker)، دوسرا ایڈمن منظور کرتا ہے (checker)۔ کوئی اپنا آئٹم خود منظور نہیں کر سکتا۔ ادائیگیاں بند ہونے پر منظوری صرف ریکارڈ ہے — رقم نہیں چلتی۔")}</p>
      <form id="np-fin-make"><div class="form-grid">
        ${field(tt("Kind", "قسم"), `<select name="kind"><option value="refund">Refund</option>
          <option value="payout">Payout</option><option value="adjustment">Adjustment</option></select>`)}
        ${field(tt("Channel", "چینل"), `<select name="channel"><option value="marketplace">Marketplace</option>
          <option value="academy">Academy (HAMNA)</option></select>`)}
        ${field(tt("Entity / reference", "حوالہ"), `<input name="entity">`)}
        ${field(tt("Amount", "رقم"), `<input name="amount" type="number" min="0" step="0.01" required>`)}
        ${field(tt("Currency", "کرنسی"), `<input name="currency" value="USD" maxlength="3">`)}
        ${field(tt("Reason", "وجہ"), `<input name="reason">`)}
      </div><button class="btn btn-primary" type="submit">${tt("Prepare (maker)", "تیار کریں")}</button></form>
      ${fin.length ? fin.map((x) => `<div class="list-card"><b>${esc(x.kind)}</b> ${pill(x.channel)} ${pill(x.status)}
        <span class="fn-meta">${esc(x.currency)} ${esc(x.amount)} · ${esc(x.entity_id || "")} · ${esc(when(x.created_at))}</span>
        ${x.status === "pending" ? `<button class="btn btn-outline btn-sm" type="button" data-fin-check="${esc(x.id)}" data-approve="1">${tt("Approve (checker)", "منظور کریں")}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-fin-check="${esc(x.id)}" data-approve="0">${tt("Reject", "مسترد کریں")}</button>` : ""}</div>`).join("")
        : `<p class="lead">${tt("No finance items yet.", "ابھی کوئی مالی آئٹم نہیں۔")}</p>`}</div>
      <h3>${tt("Appeals queue", "اپیلوں کی قطار")}</h3>
      ${appeals.length ? appeals.map((a) => `<div class="list-card"><b>${esc(a.kind)}</b> ${pill(a.status)}
        <p>${esc(a.reason)}</p><p class="fn-meta">${esc(when(a.created_at))}</p>
        ${["open", "under_review"].includes(a.status) ? `
        <button class="btn btn-outline btn-sm" type="button" data-appeal="${esc(a.id)}" data-status="overturned">${tt("Overturn", "فیصلہ بدل دیں")}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-appeal="${esc(a.id)}" data-status="upheld">${tt("Uphold", "فیصلہ برقرار")}</button>` : ""}</div>`).join("")
        : `<p class="lead">${tt("No appeals.", "کوئی اپیل نہیں۔")}</p>`}
      <div class="form-card"><h3>${tt("Replace teacher on a booking", "بکنگ پر استاد تبدیل کریں")}</h3>
      <form id="np-replace"><div class="form-grid">
        ${field(tt("Booking ID", "بکنگ ID"), `<input name="bookingId" required>`)}
        ${field(tt("New tutor ID", "نیا استاد ID"), `<input name="tutorId" required>`)}
        ${field(tt("Reason", "وجہ"), `<input name="reason">`)}
      </div><button class="btn btn-primary" type="submit">${tt("Replace (history preserved)", "تبدیل کریں")}</button>
      <p class="fn-meta" data-np-replace-result></p></form></div>`;
    onSubmit(el.querySelector("#np-fin-make"), async (f) => {
      await rpc("tuvio_finance_make", { p_kind: f.get("kind"), p_channel: f.get("channel"),
        p_entity_id: f.get("entity") || null, p_amount: Number(f.get("amount")),
        p_currency: f.get("currency") || "USD", p_reason: f.get("reason") || null });
      render(false);
    });
    el.querySelectorAll("[data-fin-check]").forEach((b) => b.onclick = async () => {
      try { await rpc("tuvio_finance_check", { p_id: b.dataset.finCheck, p_approve: b.dataset.approve === "1" }); render(false); }
      catch (e) { b.insertAdjacentHTML("afterend", errHtml(e)); }
    });
    el.querySelectorAll("[data-appeal]").forEach((b) => b.onclick = async () => {
      try { await rpc("tuvio_decide_appeal", { p_id: b.dataset.appeal, p_status: b.dataset.status, p_reason: "Decided in admin metrics" }); render(false); }
      catch (e) { b.insertAdjacentHTML("afterend", errHtml(e)); }
    });
    onSubmit(el.querySelector("#np-replace"), async (f) => {
      const out = await rpc("tuvio_replace_teacher", { p_booking_id: f.get("bookingId"),
        p_new_tutor_id: f.get("tutorId"), p_reason: f.get("reason") || null });
      el.querySelector("[data-np-replace-result]").textContent =
        `${tt("New booking", "نئی بکنگ")}: ${out.new_booking} · ${tt("old kept in history", "پرانی تاریخ میں محفوظ")}`;
    });
  }

  /* ---------- routes ---------- */
  const NP = {
    "learner/children": [tt("My children", "میرے بچے"), mountChildren],
    "learner/child": [tt("Child lessons & progress", "بچے کے اسباق اور پیش رفت"), mountChild],
    "schedule": [tt("Schedule & recurring lessons", "اوقات اور ہفتہ وار اسباق"), mountSchedule],
    "tutor/trust": [tt("Verification, pause & appeals", "تصدیق، روک اور اپیل"), mountTrust],
    "admin/metrics": [tt("CEO metrics & finance control", "CEO اعداد اور مالی کنٹرول"), mountMetrics]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(NP).forEach(([name, [title]]) => {
      PAGES[name] = () => pageHead(title, title, "") +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${tt("Loading…", "لوڈ ہو رہا ہے…")}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__npWrapped) {
    window.TuvioFunctional.__npWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (!NP[page]) { tick(); return; }
      const el = document.querySelector("#fn-main");
      if (!el || !/Loading|لوڈ/.test(el.textContent)) return; /* MFA gate took over */
      try { await NP[page][1](el); }
      catch (e) { el.innerHTML = errHtml(e); }
      tick();
    };
  }

  /* ---------- home-tuition OFF: remove, not just disable ---------- */
  function stripHomeLeak() {
    const settings = window.LerestaBusinessSettings;
    if (settings && settings.home_tuition_enabled) return;
    document.querySelectorAll('[data-mode-chip="home"],[data-hero-mode="home"]').forEach((el) => el.remove());
    document.querySelectorAll('option[value="home"],option[value="both"]').forEach((el) => {
      if (el.closest("select")?.name === "mode" || el.closest("select")?.id === "job-mode"
          || el.closest("select")?.id === "x-mode") el.remove();
    });
    document.querySelectorAll('input[name="teachingModes"][value="home"]').forEach((el) => {
      (el.closest("label") || el).remove();
    });
  }
  /* ---------- guests: no private links ---------- */
  function guestChrome() {
    if (state().user) return;
    document.querySelectorAll('a[href="/panel/"],a[href^="/admin"],a[href^="/ceo"],a[href^="/super-admin"]')
      .forEach((a) => { const li = a.closest("li"); (li || a).remove(); });
    const bn = document.querySelector(".bottom-nav");
    if (bn && !bn.dataset.npGuest) {
      bn.dataset.npGuest = "1";
      bn.innerHTML = [["/", tt("Home", "ہوم")], ["/tutors", tt("Search", "تلاش")],
        ["/jobs", tt("Jobs", "کام")], ["/institutes", tt("Institutes", "ادارے")],
        ["/login", tt("Log in", "لاگ اِن")]]
        .map(([href, label]) => `<a href="${href}"><span>${label}</span></a>`).join("");
    }
  }
  /* ---------- role nav additions ---------- */
  function navAdditions() {
    const role = state().profile?.role;
    if (!role) return;
    const nav = document.querySelector(".side nav");
    if (!nav) return;
    const add = (href, label) => {
      if (nav.querySelector(`a[href="#/${href}"]`)) return;
      const a = document.createElement("a");
      a.href = "#/" + href; a.textContent = label; nav.appendChild(a);
    };
    if (["learner", "guardian"].includes(role)) add("learner/children", tt("My children", "میرے بچے"));
    add("schedule", tt("Schedule & series", "اوقات اور سیریز"));
    if (role === "tutor") add("tutor/trust", tt("Verification & appeals", "تصدیق اور اپیل"));
    if (["admin", "super_admin"].includes(role)) add("admin/metrics", tt("CEO metrics & finance", "CEO اعداد اور مالیات"));
  }
  function tick() { stripHomeLeak(); guestChrome(); navAdditions(); }
  new MutationObserver(() => { clearTimeout(window.__npT); window.__npT = setTimeout(tick, 60); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 150); setTimeout(tick, 900);
  if (typeof render === "function") render(false);
  window.LerestaNextPhase = { routes: Object.keys(NP) };
})();
