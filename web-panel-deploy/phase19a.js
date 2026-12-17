"use strict";
/* Phase 19A (2026-12-17): generic institute group classes +
   enrollments (migration 0067, checklist rows 76/78/128/147).
   Routes: /group-classes (browse + request a seat),
   /my-enrollments (learner/guardian: pause/resume/cancel/renew),
   /institute/classes (institute team: create classes, decide
   requests, private roster). Leresta is an independent marketplace;
   HAMNA separate/unlinked, Quran is only a subject. Payments and
   home tuition are OFF: classes are online-only, renewal is
   record-only and checkout surfaces the server refusal. Capacity,
   waitlist, guardian consent and roster privacy are enforced by
   the server RPCs, not by hiding buttons here. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined" && window.TuvioFunctional?.state) || {};
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const role = () => state().profile?.role;
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" }) : ""; } catch { return String(iso || ""); } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const okHtml = (m) => `<p class="note" role="status"><b>${esc(m)}</b></p>`;
  const DAYS = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  function statusLabel(s) {
    return {
      requested: tt("Requested — waiting for the institute", "درخواست بھیجی گئی — ادارے کے جواب کا انتظار"),
      waitlisted: tt("Waitlisted", "انتظار کی فہرست میں"),
      active: tt("Enrolled", "داخلہ ہو گیا"),
      paused: tt("Paused (seat held)", "روکا گیا (نشست محفوظ)"),
      cancelled: tt("Cancelled", "منسوخ"),
      rejected: tt("Not accepted", "قبول نہیں ہوا"),
      expired: tt("Period ended — renewal needed", "مدت ختم — تجدید چاہیے"),
      completed: tt("Completed", "مکمل"),
      draft: tt("Draft", "مسودہ"), open: tt("Open", "کھلا"),
      closed: tt("Closed", "بند"),
    }[s] || s || "";
  }
  function scheduleText(c) {
    const days = (c.weekdays || []).map((d) => DAYS[d] || d).join(", ");
    return `${days} · ${c.start_time || ""} (${c.timezone || ""}) · ${c.duration_minutes || ""} ${tt("minutes", "منٹ")}`;
  }
  function feeText(c) {
    if (c.fee_amount == null) return tt("Fee not listed", "فیس درج نہیں");
    return `${esc(c.currency || "USD")} ${esc(c.fee_amount)} / ${esc(c.fee_period || "month")} — ${tt("no online payment is taken while payments are off", "ادائیگی بند ہونے تک آن لائن ادائیگی نہیں لی جاتی")}`;
  }

  /* Pure renderers (node-testable). */
  function classHtml(c, opts) {
    opts = opts || {};
    const seats = c.seats_left == null ? "" :
      c.seats_left > 0
        ? `${esc(c.seats_left)} ${tt("seat(s) left", "نشستیں باقی")}`
        : tt("Full — new approvals join the waitlist", "بھرا ہوا — نئی منظوری انتظار کی فہرست میں جائے گی");
    return `<article class="card" style="margin-top:12px">
      <h3>${esc(c.title)} <span class="badge">${esc(statusLabel(c.status))}</span></h3>
      <p class="fn-meta">${esc(c.institute_name || "")} · ${esc(c.subject_name || c.subject_slug || "")}${c.level ? " · " + esc(c.level) : ""}${c.tutor_name ? " · " + esc(tt("Tutor", "استاد")) + ": " + esc(c.tutor_name) : ""}</p>
      <p>${esc(scheduleText(c))}</p>
      <p class="fn-meta">${esc(tt("Online group class", "آن لائن گروپ کلاس"))} · ${esc(tt("capacity", "گنجائش"))} ${esc(c.capacity)} · ${seats}${opts.staff && c.occupied != null ? ` · ${esc(tt("enrolled", "داخل"))} ${esc(c.occupied)} · ${esc(tt("waitlisted", "انتظار"))} ${esc(c.waitlist_count ?? 0)} · ${esc(tt("requested", "درخواستیں"))} ${esc(c.requested_count ?? 0)}` : ""}</p>
      <p class="fn-meta">${feeText(c)}</p>
      ${c.description ? `<p>${esc(c.description)}</p>` : ""}
      ${opts.enroll ? `<p><button class="btn btn-primary btn-sm" type="button" data-p19-enroll="${esc(c.id)}">${esc(tt("Request a seat", "نشست کی درخواست"))}</button></p>` : ""}
      ${opts.staff ? `<p style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-ghost btn-sm" type="button" data-p19-roster="${esc(c.id)}">${esc(tt("Private roster", "نجی فہرست"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p19-edit="${esc(c.id)}">${esc(tt("Edit class", "کلاس میں تبدیلی"))}</button></p>
        <div data-p19-roster-box="${esc(c.id)}"></div>` : ""}
    </article>`;
  }

  function enrollmentHtml(e, opts) {
    opts = opts || {};
    const c = e.class || {};
    const st = e.effective_status || e.status;
    const who = opts.staff
      ? `${esc(e.learner_name || "")}${e.child_first_name ? " · " + esc(tt("child", "بچہ")) + ": " + esc(e.child_first_name) : ""}`
      : (e.child_first_name ? `${esc(tt("Child", "بچہ"))}: ${esc(e.child_first_name)}` : "");
    let actions = "";
    if (opts.mine) {
      if (e.status === "active") actions += `<button class="btn btn-ghost btn-sm" type="button" data-p19-act="pause" data-p19-id="${esc(e.id)}">${esc(tt("Pause", "روکیں"))}</button> `;
      if (e.status === "paused") actions += `<button class="btn btn-primary btn-sm" type="button" data-p19-act="resume" data-p19-id="${esc(e.id)}">${esc(tt("Resume", "دوبارہ شروع"))}</button> `;
      if (["active", "paused"].includes(e.status)) actions += `<button class="btn btn-ghost btn-sm" type="button" data-p19-renew="${esc(e.id)}">${esc(tt("Renew 30 days (record only, no payment)", "30 دن تجدید (صرف ریکارڈ، ادائیگی نہیں)"))}</button> `;
      if (["requested", "waitlisted", "active", "paused"].includes(e.status)) actions += `<button class="btn btn-ghost btn-sm" type="button" data-p19-act="cancel" data-p19-id="${esc(e.id)}">${esc(tt("Cancel enrollment", "داخلہ منسوخ کریں"))}</button> `;
      actions += `<button class="btn btn-ghost btn-sm" type="button" data-p19-history="${esc(e.id)}">${esc(tt("History", "تاریخ"))}</button>`;
    }
    if (opts.decide && ["requested", "waitlisted"].includes(e.status)) {
      actions = `<button class="btn btn-primary btn-sm" type="button" data-p19-decide="approve" data-p19-id="${esc(e.id)}">${esc(tt("Approve", "منظور کریں"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p19-decide="waitlist" data-p19-id="${esc(e.id)}">${esc(tt("Waitlist", "انتظار میں رکھیں"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p19-decide="reject" data-p19-id="${esc(e.id)}">${esc(tt("Reject", "مسترد کریں"))}</button>`;
    }
    return `<article class="card" style="margin-top:12px">
      <h3>${esc(c.title || "")} <span class="badge">${esc(statusLabel(st))}</span></h3>
      <p class="fn-meta">${esc(e.institute_name || c.institute_name || "")} · ${esc(c.subject_name || "")} · ${esc(scheduleText(c))}</p>
      ${who ? `<p>${who}</p>` : ""}
      ${e.status === "waitlisted" && e.waitlist_position ? `<p>${esc(tt("Waitlist position", "انتظار نمبر"))}: <b>${esc(e.waitlist_position)}</b></p>` : ""}
      ${e.current_period_end ? `<p class="fn-meta">${esc(tt("Current period ends", "موجودہ مدت ختم"))}: ${esc(when(e.current_period_end))} · ${esc(tt("renewals recorded", "درج تجدیدیں"))}: ${esc(e.renewal_count ?? 0)}</p>` : ""}
      ${e.decision_note ? `<p class="fn-meta">${esc(e.decision_note)}</p>` : ""}
      ${actions ? `<p style="display:flex;gap:8px;flex-wrap:wrap">${actions}</p>` : ""}
      <div data-p19-history-box="${esc(e.id)}"></div>
    </article>`;
  }

  function rosterHtml(data) {
    const rows = data?.roster || [];
    return `<div class="card" style="margin-top:8px">
      <h4>${esc(tt("Private roster", "نجی فہرست"))} — ${esc(data?.class?.title || "")}</h4>
      <p class="fn-meta">${esc(tt("Only this institute's owner/manager/HR/coordinator and the assigned tutor can see this. Contact numbers are never shown.", "یہ صرف اس ادارے کی ٹیم اور مقرر استاد دیکھ سکتے ہیں۔ رابطہ نمبر کبھی نہیں دکھائے جاتے۔"))}</p>
      ${rows.length ? rows.map((e) => enrollmentHtml(e, { staff: true })).join("")
        : `<p class="note">${esc(tt("No enrollments yet.", "ابھی کوئی داخلہ نہیں۔"))}</p>`}
    </div>`;
  }

  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };

  /* ---------- /group-classes ---------- */
  async function mountGroupClasses(el, query) {
    let kids = [];
    if (state().user && ["learner", "guardian"].includes(role())) {
      kids = await rpc("tuvio_my_children").catch(() => []);
      if (!Array.isArray(kids)) kids = kids?.children || [];
    }
    let data;
    try {
      data = await rpc("tuvio_institute_classes",
        { p_query: query || null, p_limit: 50 });
    } catch (e) { el.innerHTML = errHtml(e); return; }
    const canEnroll = state().user && ["learner", "guardian"].includes(role());
    el.innerHTML = `
      <p class="note">${esc(tt("Group classes are run by independent institutes on Leresta. Requesting a seat is free and takes no payment — the institute approves, waitlists (when full) or rejects each request.", "گروپ کلاسیں Leresta پر آزاد ادارے چلاتے ہیں۔ نشست کی درخواست مفت ہے اور کوئی ادائیگی نہیں لی جاتی۔"))}</p>
      <p style="display:flex;gap:8px;flex-wrap:wrap">
        <input type="search" data-p19-q value="${esc(query || "")}" placeholder="${esc(tt("Search subject, class or institute", "مضمون، کلاس یا ادارہ تلاش کریں"))}" style="flex:1;min-width:220px">
        <button class="btn btn-primary btn-sm" type="button" data-p19-search>${esc(tt("Search", "تلاش"))}</button></p>
      ${canEnroll && kids.length ? `<p><label>${esc(tt("Enroll", "داخلہ"))}
        <select data-p19-child><option value="">${esc(tt("Myself", "میں خود"))}</option>
        ${kids.map((k) => `<option value="${esc(k.id)}">${esc(k.first_name)}</option>`).join("")}</select></label>
        <label style="margin-left:12px"><input type="checkbox" data-p19-consent>
        ${esc(tt("I am the guardian and I consent to my child's enrollment", "میں سرپرست ہوں اور بچے کے داخلے کی اجازت دیتا ہوں"))}</label></p>` : ""}
      <div data-p19-status aria-live="polite"></div>
      ${(data.classes || []).length
        ? data.classes.map((c) => classHtml(c, { enroll: canEnroll })).join("")
        : `<p class="note">${esc(tt("No open group classes found yet.", "ابھی کوئی کھلی گروپ کلاس نہیں ملی۔"))}</p>`}
      ${state().user && !canEnroll ? `<p class="fn-meta">${esc(tt("Seat requests are for learner and guardian accounts.", "نشست کی درخواست طالب علم اور سرپرست اکاؤنٹس کے لیے ہے۔"))}</p>` : ""}
      ${!state().user ? `<p class="fn-meta"><a href="/login">${esc(tt("Sign in", "سائن ان"))}</a> ${esc(tt("as a learner or guardian to request a seat.", "طالب علم یا سرپرست کے طور پر نشست مانگنے کے لیے۔"))}</p>` : ""}`;
    el.querySelector("[data-p19-search]")?.addEventListener("click", () =>
      mountGroupClasses(el, el.querySelector("[data-p19-q]")?.value.trim() || null));
    el.querySelectorAll("[data-p19-enroll]").forEach((b) =>
      b.addEventListener("click", async () => {
        const box = el.querySelector("[data-p19-status]");
        const childId = el.querySelector("[data-p19-child]")?.value || null;
        const consent = !!el.querySelector("[data-p19-consent]")?.checked;
        b.disabled = true;
        try {
          const e = await rpc("tuvio_class_enroll_request", {
            p_class_id: b.dataset.p19Enroll, p_child_id: childId,
            p_message: null, p_consent: consent });
          box.innerHTML = okHtml(tt("Request sent. Status: ", "درخواست بھیج دی گئی۔ حالت: ")
            + statusLabel(e.status) + " — " + tt("see My enrollments.", "میرے داخلے دیکھیں۔"));
        } catch (e) { box.innerHTML = errHtml(e); b.disabled = false; }
      }));
  }

  /* ---------- /my-enrollments ---------- */
  async function mountMyEnrollments(el) {
    if (needLogin(el)) return;
    let data;
    try { data = await rpc("tuvio_my_class_enrollments"); }
    catch (e) { el.innerHTML = errHtml(e); return; }
    el.innerHTML = `
      <p class="note">${esc(tt("Your group-class enrollments. Pausing holds your seat. Renewal only extends the recorded period — no payment is taken while payments are off.", "آپ کے گروپ کلاس داخلے۔ روکنے سے نشست محفوظ رہتی ہے۔ تجدید صرف ریکارڈ بڑھاتی ہے — ادائیگی نہیں لی جاتی۔"))}
      <a href="/group-classes">${esc(tt("Browse group classes", "گروپ کلاسیں دیکھیں"))}</a></p>
      <div data-p19-status aria-live="polite"></div>
      ${(data.enrollments || []).length
        ? data.enrollments.map((e) => enrollmentHtml(e, { mine: true })).join("")
        : `<p class="note">${esc(tt("No enrollments yet.", "ابھی کوئی داخلہ نہیں۔"))}</p>`}`;
    const box = () => el.querySelector("[data-p19-status]");
    el.querySelectorAll("[data-p19-act]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          await rpc("tuvio_class_enrollment_action", {
            p_enrollment_id: b.dataset.p19Id, p_action: b.dataset.p19Act,
            p_reason: null });
          mountMyEnrollments(el);
        } catch (e) { box().innerHTML = errHtml(e); b.disabled = false; }
      }));
    el.querySelectorAll("[data-p19-renew]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          const r = await rpc("tuvio_class_enrollment_renew", {
            p_enrollment_id: b.dataset.p19Renew, p_days: 30, p_note: null,
            p_idempotency_key: "web-" + b.dataset.p19Renew + "-" + Date.now() });
          box().innerHTML = okHtml(tt("Renewal recorded. Nothing was charged.", "تجدید درج ہو گئی۔ کوئی ادائیگی نہیں لی گئی۔")
            + " " + (r.payment_status || ""));
          setTimeout(() => mountMyEnrollments(el), 600);
        } catch (e) { box().innerHTML = errHtml(e); b.disabled = false; }
      }));
    el.querySelectorAll("[data-p19-history]").forEach((b) =>
      b.addEventListener("click", async () => {
        const target = el.querySelector(`[data-p19-history-box="${b.dataset.p19History}"]`);
        try {
          const h = await rpc("tuvio_class_enrollment_history",
            { p_enrollment_id: b.dataset.p19History });
          target.innerHTML = `<div class="card" style="margin-top:8px">
            ${(h.events || []).map((ev) => `<p class="fn-meta">${esc(when(ev.created_at))} · ${esc(ev.event)} ${ev.from_status ? esc(ev.from_status) + " → " : ""}${esc(ev.to_status || "")}</p>`).join("")}
            ${(h.renewals || []).map((r) => `<p class="fn-meta">${esc(tt("Renewal", "تجدید"))}: ${esc(when(r.period_start))} → ${esc(when(r.period_end))} · ${esc(r.payment_status)}</p>`).join("")}
          </div>`;
        } catch (e) { target.innerHTML = errHtml(e); }
      }));
  }

  /* ---------- /institute/classes ---------- */
  function classFormHtml(instituteId, c) {
    c = c || {};
    const tz = c.timezone || state().profile?.timezone || "Asia/Karachi";
    return `<form id="p19-class-form" class="card" style="margin-top:16px">
      <h3>${esc(c.id ? tt("Edit group class", "گروپ کلاس میں تبدیلی") : tt("Create a group class", "گروپ کلاس بنائیں"))}</h3>
      <input type="hidden" name="class_id" value="${esc(c.id || "")}">
      <label style="display:block;margin-top:10px">${esc(tt("Title", "عنوان"))}<br>
        <input name="title" required maxlength="160" value="${esc(c.title || "")}" style="width:100%"></label>
      <label style="display:block;margin-top:10px">${esc(tt("Subject slug (e.g. mathematics, english, quran)", "مضمون slug"))}<br>
        <input name="subject_slug" required value="${esc(c.subject_slug || "")}" style="width:100%"></label>
      <label style="display:block;margin-top:10px">${esc(tt("Level", "درجہ"))}<br>
        <input name="level" maxlength="80" value="${esc(c.level || "")}" style="width:100%"></label>
      <label style="display:block;margin-top:10px">${esc(tt("Assigned tutor user ID (approved tutor on your team; optional)", "مقرر استاد کی user ID (اختیاری)"))}<br>
        <input name="tutor_user_id" value="${esc(c.tutor_user_id || "")}" style="width:100%"></label>
      <p style="display:flex;gap:12px;flex-wrap:wrap;margin-top:10px">
        <label>${esc(tt("Capacity", "گنجائش"))}<br><input type="number" name="capacity" min="1" max="500" required value="${esc(c.capacity ?? 10)}" style="width:90px"></label>
        <label>${esc(tt("Start time", "شروع وقت"))}<br><input type="time" name="start_time" required value="${esc(c.start_time || "17:00")}"></label>
        <label>${esc(tt("Minutes", "منٹ"))}<br><input type="number" name="duration_minutes" min="15" max="480" required value="${esc(c.duration_minutes ?? 60)}" style="width:90px"></label>
        <label>${esc(tt("Time zone", "ٹائم زون"))}<br><input name="timezone" required value="${esc(tz)}"></label>
        <label>${esc(tt("Fee (record only)", "فیس (صرف ریکارڈ)"))}<br><input type="number" name="fee_amount" min="0" step="0.01" value="${esc(c.fee_amount ?? "")}" style="width:110px"></label>
        <label>${esc(tt("Status", "حالت"))}<br><select name="status">
          ${["draft", "open", "closed", "cancelled", "archived"].map((s) =>
            `<option value="${s}" ${c.status === s ? "selected" : ""}>${esc(statusLabel(s))}</option>`).join("")}
        </select></label></p>
      <p>${esc(tt("Days", "دن"))}: ${[1, 2, 3, 4, 5, 6, 7].map((d) =>
        `<label style="margin-right:10px"><input type="checkbox" name="weekday" value="${d}" ${(c.weekdays || [1, 3]).includes(d) ? "checked" : ""}> ${DAYS[d]}</label>`).join("")}</p>
      <p style="display:flex;gap:12px;flex-wrap:wrap">
        <label>${esc(tt("Starts on", "شروع تاریخ"))}<br><input type="date" name="starts_on" value="${esc(c.starts_on || "")}"></label>
        <label>${esc(tt("Ends on", "اختتام تاریخ"))}<br><input type="date" name="ends_on" value="${esc(c.ends_on || "")}"></label></p>
      <label style="display:block;margin-top:10px">${esc(tt("Description", "تفصیل"))}<br>
        <textarea name="description" maxlength="2000" rows="3" style="width:100%">${esc(c.description || "")}</textarea></label>
      <p class="fn-meta">${esc(tt("Online only while home tuition is off. Opening a class needs an approved institute. No payment is taken from learners while payments are off.", "ہوم ٹیوشن بند ہونے تک صرف آن لائن۔ کلاس کھولنے کے لیے منظور شدہ ادارہ چاہیے۔"))}</p>
      <p><button class="btn btn-primary" type="submit">${esc(tt("Save class", "کلاس محفوظ کریں"))}</button></p>
      <div data-p19-form-status aria-live="polite"></div>
    </form>`;
  }

  async function mountInstituteClasses(el, chosenId, editClass) {
    if (needLogin(el)) return;
    let ctx;
    try { ctx = await rpc("tuvio_org_contexts"); }
    catch (e) { el.innerHTML = errHtml(e); return; }
    const contexts = ctx?.contexts || [];
    const instituteId = chosenId || ctx?.active_institute_id
      || contexts.find((c) => c.is_owner)?.institute_id
      || contexts[0]?.institute_id || null;
    if (!instituteId) {
      el.innerHTML = `<p class="note">${esc(tt("You are not a member of any institute yet. Create an institute first, then come back to run group classes.", "آپ ابھی کسی ادارے کے رکن نہیں۔ پہلے ادارہ بنائیں۔"))}</p>`;
      return;
    }
    let classes, requests;
    try {
      classes = await rpc("tuvio_institute_classes",
        { p_institute_id: instituteId, p_limit: 100 });
      requests = await rpc("tuvio_institute_class_requests",
        { p_institute_id: instituteId }).catch((e) => ({ error: e.message }));
    } catch (e) { el.innerHTML = errHtml(e); return; }
    el.innerHTML = `
      ${contexts.length > 1 ? `<p><label>${esc(tt("Institute", "ادارہ"))}
        <select data-p19-org>${contexts.map((c) =>
          `<option value="${esc(c.institute_id)}" ${c.institute_id === instituteId ? "selected" : ""}>${esc(c.name)} — ${esc(c.role || "")}</option>`).join("")}
        </select></label></p>` : ""}
      <div data-p19-status aria-live="polite"></div>
      <h3>${esc(tt("Enrollment requests waiting", "منتظر داخلہ درخواستیں"))}</h3>
      ${requests.error ? `<p class="note amber">${esc(requests.error)}</p>`
        : (requests.requests || []).length
          ? requests.requests.map((e) => enrollmentHtml(e, { staff: true, decide: true })).join("")
          : `<p class="note">${esc(tt("No waiting requests.", "کوئی منتظر درخواست نہیں۔"))}</p>`}
      <h3 style="margin-top:20px">${esc(tt("Your group classes", "آپ کی گروپ کلاسیں"))}</h3>
      ${(classes.classes || []).length
        ? classes.classes.map((c) => classHtml(c, { staff: true })).join("")
        : `<p class="note">${esc(tt("No classes yet — create the first one below.", "ابھی کوئی کلاس نہیں — نیچے پہلی بنائیں۔"))}</p>`}
      ${classFormHtml(instituteId, editClass)}`;
    el.querySelector("[data-p19-org]")?.addEventListener("change", (ev) =>
      mountInstituteClasses(el, ev.target.value));
    const box = () => el.querySelector("[data-p19-status]");
    el.querySelectorAll("[data-p19-decide]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          const r = await rpc("tuvio_class_enrollment_decide", {
            p_enrollment_id: b.dataset.p19Id,
            p_decision: b.dataset.p19Decide, p_note: null });
          box().innerHTML = okHtml(tt("Done — enrollment is now ", "ہو گیا — داخلہ اب ")
            + statusLabel(r.status)
            + (r.waitlist_position ? ` (#${r.waitlist_position})` : ""));
          setTimeout(() => mountInstituteClasses(el, instituteId), 600);
        } catch (e) { box().innerHTML = errHtml(e); b.disabled = false; }
      }));
    el.querySelectorAll("[data-p19-roster]").forEach((b) =>
      b.addEventListener("click", async () => {
        const target = el.querySelector(`[data-p19-roster-box="${b.dataset.p19Roster}"]`);
        try {
          target.innerHTML = rosterHtml(await rpc(
            "tuvio_institute_class_roster", { p_class_id: b.dataset.p19Roster }));
        } catch (e) { target.innerHTML = errHtml(e); }
      }));
    el.querySelectorAll("[data-p19-edit]").forEach((b) =>
      b.addEventListener("click", () => {
        const c = (classes.classes || []).find((x) => x.id === b.dataset.p19Edit);
        mountInstituteClasses(el, instituteId, c);
        el.querySelector("#p19-class-form")?.scrollIntoView({ behavior: "smooth" });
      }));
    el.querySelector("#p19-class-form")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const statusBox = el.querySelector("[data-p19-form-status]");
      try {
        const saved = await rpc("tuvio_institute_class_save", {
          p_institute_id: instituteId,
          p_class_id: fd.get("class_id") || null,
          p_title: fd.get("title"), p_subject_slug: fd.get("subject_slug"),
          p_level: fd.get("level") || null,
          p_description: fd.get("description") || null,
          p_tutor_user_id: fd.get("tutor_user_id") || null,
          p_capacity: Number(fd.get("capacity")),
          p_weekdays: fd.getAll("weekday").map(Number),
          p_start_time: fd.get("start_time"),
          p_duration_minutes: Number(fd.get("duration_minutes")),
          p_timezone: fd.get("timezone"),
          p_starts_on: fd.get("starts_on") || null,
          p_ends_on: fd.get("ends_on") || null,
          p_status: fd.get("status"),
          p_fee_amount: fd.get("fee_amount") === "" ? null : Number(fd.get("fee_amount")),
          p_currency: "USD", p_fee_period: "month",
          p_teaching_mode: "online" });
        statusBox.innerHTML = okHtml(tt("Class saved: ", "کلاس محفوظ ہو گئی: ")
          + saved.title + " (" + statusLabel(saved.status) + ")"
          + (saved.promoted ? ` · ${saved.promoted} ${tt("waitlisted learner(s) promoted", "انتظار سے داخل")}` : ""));
        setTimeout(() => mountInstituteClasses(el, instituteId), 700);
      } catch (e) { statusBox.innerHTML = errHtml(e); }
    });
  }

  /* Route registration, same pattern as phase13/18c. */
  const P19A = {
    "group-classes": [
      tt("Group classes", "گروپ کلاسیں"),
      tt("Online group classes from independent institutes. Request a seat free — no payment is taken.", "آزاد اداروں کی آن لائن گروپ کلاسیں۔ مفت نشست مانگیں — ادائیگی نہیں لی جاتی۔"),
      mountGroupClasses],
    "my-enrollments": [
      tt("My enrollments", "میرے داخلے"),
      tt("Your group-class seats: status, waitlist position, pause, cancel and record-only renewal.", "آپ کی گروپ کلاس نشستیں: حالت، انتظار نمبر، روکنا، منسوخی اور تجدید۔"),
      mountMyEnrollments],
    "institute/classes": [
      tt("Institute group classes", "ادارے کی گروپ کلاسیں"),
      tt("Create group classes, decide enrollment requests and see the private roster.", "گروپ کلاسیں بنائیں، درخواستوں کا فیصلہ کریں اور نجی فہرست دیکھیں۔"),
      mountInstituteClasses],
  };
  if (typeof document !== "undefined") {
    if (typeof PAGES !== "undefined") {
      Object.entries(P19A).forEach(([name, [title, lead]]) => {
        PAGES[name] = () =>
          `<section class="page-head"><div class="wrap"><p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p><h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`
          + `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
      });
    }
    const origAfter = window.TuvioFunctional?.afterRender;
    if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p19aWrapped) {
      window.TuvioFunctional.__p19aWrapped = true;
      window.TuvioFunctional.afterRender = async (page) => {
        await origAfter(page);
        if (P19A[page]) {
          const el = document.querySelector("#fn-main");
          if (el) { try { await P19A[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
        }
        tick();
      };
    }
    function navAdditions() {
      const nav = document.querySelector(".side nav");
      if (!nav || !state().user) return;
      const add = (href, label) => {
        if (nav.querySelector(`a[href="${href}"]`)) return;
        const a = document.createElement("a");
        a.href = href; a.textContent = label; nav.appendChild(a);
      };
      add("/group-classes", tt("Group classes", "گروپ کلاسیں"));
      if (["learner", "guardian"].includes(role()))
        add("/my-enrollments", tt("My enrollments", "میرے داخلے"));
      if (["institute", "admin", "super_admin"].includes(role()))
        add("/institute/classes", tt("Institute classes", "ادارے کی کلاسیں"));
    }
    function tick() { navAdditions(); }
    if (typeof MutationObserver !== "undefined" && document.body) {
      new MutationObserver(() => {
        clearTimeout(window.__p19aT);
        window.__p19aT = setTimeout(tick, 180);
      }).observe(document.body, { childList: true, subtree: false });
    }
    setTimeout(tick, 400); setTimeout(tick, 1500);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P19A[startPage]) render(false);
  }

  const api = { classHtml, enrollmentHtml, rosterHtml, scheduleText,
    statusLabel, feeText, classFormHtml,
    routes: Object.keys(P19A),
    rpcs: ["tuvio_institute_classes", "tuvio_class_enroll_request",
      "tuvio_my_class_enrollments", "tuvio_class_enrollment_action",
      "tuvio_class_enrollment_renew", "tuvio_class_enrollment_history",
      "tuvio_institute_class_save", "tuvio_institute_class_requests",
      "tuvio_class_enrollment_decide", "tuvio_institute_class_roster",
      "tuvio_org_contexts", "tuvio_my_children"] };
  if (typeof window !== "undefined") window.LerestaPhase19A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
