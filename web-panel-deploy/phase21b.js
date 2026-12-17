"use strict";
/* Phase 21B (2026-12-17): requirement edit-in-place, admin moderation
   queue, structured preferred times, preview-before-submit post flow
   (migration 0074). Load AFTER phase20c.js.
   - /post: replaces the old direct-to-open form with a structured
     form (weekday + local time windows + time zone), a preview of
     exactly what tutors/public will see, then confirm -> draft ->
     admin moderation -> open only after approval.
   - /my-requirements and /learner/requirements: edit panel appended
     (draft/open/paused only; a real edit goes back to moderation,
     applicants are notified by the server), version history.
   - /admin/requirement-moderation: queue with approve/reject+reason.
   Leresta is an independent marketplace; HAMNA separate/unlinked,
   Quran is only a subject. Payments/home tuition/verification fee
   stay OFF. Contact/address details are never asked for or shown;
   the server also rejects them. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined" && window.TuvioFunctional?.state) || {};
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const okHtml = (m) => `<p class="note" role="status"><b>${esc(m)}</b></p>`;
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const DAYS_UR = ["پیر", "منگل", "بدھ", "جمعرات", "جمعہ", "ہفتہ", "اتوار"];
  const dayName = (d) => tt(DAYS[d - 1] || "", DAYS_UR[d - 1] || "");

  /* Pure helpers (node-testable; server re-validates everything). */
  function validateWindows(windows, timezone) {
    const errors = [];
    windows = windows || [];
    if (windows.length > 14) errors.push("at most 14 windows");
    if (windows.length && !String(timezone || "").trim())
      errors.push("time zone is required");
    const seen = [];
    for (const w of windows) {
      const day = Number(w.weekday);
      if (!Number.isInteger(day) || day < 1 || day > 7) errors.push("weekday must be 1-7");
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(w.start || "")
          || !/^([01]\d|2[0-3]):[0-5]\d$/.test(w.end || ""))
        errors.push("times must be HH:MM");
      else if (w.end <= w.start) errors.push("end must be after start");
      else if (seen.some((x) => x.weekday === day && w.start < x.end && x.start < w.end))
        errors.push("windows overlap on the same weekday");
      seen.push({ weekday: day, start: w.start, end: w.end });
    }
    return errors;
  }
  function formatWindows(windows, timezone) {
    if (!windows || !windows.length) return "—";
    const parts = [...windows]
      .sort((a, b) => a.weekday - b.weekday || String(a.start).localeCompare(String(b.start)))
      .map((w) => `${dayName(Number(w.weekday))} ${w.start}–${w.end}`);
    return parts.join(" · ") + (timezone ? ` (${timezone})` : "");
  }
  function windowsEditorHtml(windows, prefix) {
    const rows = (windows && windows.length ? windows : [{ weekday: 1, start: "16:00", end: "18:00" }])
      .map((w, i) => `<div data-p21-window-row style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-bottom:6px">
        <label>${esc(tt("Weekday", "دن"))}<br><select name="${prefix}-day-${i}">
          ${DAYS.map((d, di) => `<option value="${di + 1}"${Number(w.weekday) === di + 1 ? " selected" : ""}>${esc(dayName(di + 1))}</option>`).join("")}
        </select></label>
        <label>${esc(tt("From (local)", "سے (مقامی)"))}<br><input type="time" name="${prefix}-start-${i}" value="${esc(w.start || "")}"></label>
        <label>${esc(tt("To (local)", "تک (مقامی)"))}<br><input type="time" name="${prefix}-end-${i}" value="${esc(w.end || "")}"></label>
        <button class="btn btn-ghost btn-sm" type="button" data-p21-window-remove>${esc(tt("Remove", "ہٹائیں"))}</button>
      </div>`).join("");
    return `<div data-p21-windows="${esc(prefix)}">${rows}</div>
      <button class="btn btn-ghost btn-sm" type="button" data-p21-window-add="${esc(prefix)}">${esc(tt("Add another window", "ایک اور وقت شامل کریں"))}</button>
      <p class="fn-meta">${esc(tt("Weekday and local times in your time zone below. No overnight windows; windows on the same day must not overlap.",
        "دن اور مقامی اوقات نیچے والے ٹائم زون میں۔ رات بھر والا وقت نہیں؛ ایک دن کے اوقات آپس میں نہ ٹکرائیں۔"))}</p>`;
  }
  function readWindows(form, prefix) {
    const out = [];
    form.querySelectorAll("[data-p21-window-row]").forEach((row, i) => {
      const day = row.querySelector(`[name="${prefix}-day-${i}"]`)?.value;
      const start = row.querySelector(`[name="${prefix}-start-${i}"]`)?.value;
      const end = row.querySelector(`[name="${prefix}-end-${i}"]`)?.value;
      if (start && end) out.push({ weekday: Number(day), start, end });
    });
    return out;
  }
  function wireWindowEditor(root, prefix) {
    root.querySelectorAll("[data-p21-window-remove]").forEach((b) =>
      b.addEventListener("click", () => b.closest("[data-p21-window-row]")?.remove()));
    const add = root.querySelector(`[data-p21-window-add="${prefix}"]`);
    if (add) add.addEventListener("click", () => {
      const box = root.querySelector(`[data-p21-windows="${prefix}"]`);
      const i = box.querySelectorAll("[data-p21-window-row]").length;
      const div = document.createElement("div");
      div.innerHTML = windowsEditorHtml([{ weekday: 1, start: "16:00", end: "18:00" }], prefix)
        .replaceAll(`${prefix}-day-0`, `${prefix}-day-${i}`)
        .replaceAll(`${prefix}-start-0`, `${prefix}-start-${i}`)
        .replaceAll(`${prefix}-end-0`, `${prefix}-end-${i}`);
      box.appendChild(div.firstElementChild);
      wireWindowEditor(root, prefix);
    });
  }

  function previewHtml(v) {
    /* Exactly the public/tutor-visible fields. No name, phone, email
       or address exists on a requirement, so none can appear here. */
    return `<article class="card" data-p21-preview>
      <h3>${esc(v.subject_text || "")} <span class="tag">${esc(tt("Preview — not published yet", "جھلک — ابھی شائع نہیں"))}</span></h3>
      ${v.goals ? `<p>${esc(v.goals)}</p>` : ""}
      <dl class="kv">
        <div><dt>${esc(tt("Level / language", "درجہ / زبان"))}</dt><dd>${esc([v.level, v.language_code].filter(Boolean).join(" · ") || "—")}</dd></div>
        <div><dt>${esc(tt("Budget", "بجٹ"))}</dt><dd>${v.budget_min == null && v.budget_max == null ? "—"
          : `${esc(v.currency || "USD")} ${esc(v.budget_min ?? "")}–${esc(v.budget_max ?? "")} / ${esc(v.budget_period || "hour")}`}</dd></div>
        <div><dt>${esc(tt("Mode / place", "طریقہ / جگہ"))}</dt><dd>${esc([v.mode || "online", [v.city, v.country_code].filter(Boolean).join(", ")].filter(Boolean).join(" · "))}</dd></div>
        <div><dt>${esc(tt("Preferred times", "پسندیدہ اوقات"))}</dt><dd>${esc(formatWindows(v.preferred_time_windows, v.timezone))}</dd></div>
        <div><dt>${esc(tt("Start date", "آغاز کی تاریخ"))}</dt><dd>${esc(v.start_date || "—")}</dd></div>
      </dl>
      <p class="fn-meta">${esc(tt("This is what approved tutors and the public jobs list will see after an admin approves it. Your name, phone number, email and address are never shown.",
        "ایڈمن منظوری کے بعد منظور شدہ اساتذہ اور عوامی فہرست میں یہی نظر آئے گا۔ آپ کا نام، نمبر، ای میل اور پتا کبھی نہیں دکھایا جاتا۔"))}</p>
    </article>`;
  }

  function statusNote(r) {
    if (r.status === "moderation") return tt(
      "Waiting for admin review. Tutors cannot see it until it is approved.",
      "ایڈمن جائزے کا انتظار ہے۔ منظوری تک اساتذہ نہیں دیکھ سکتے۔");
    if (r.status === "rejected") return tt(
      "Not approved" + (r.moderation_reason ? `: ${r.moderation_reason}` : "")
        + ". Repost a corrected requirement as new.",
      "منظور نہیں ہوا۔ درست کر کے نئی طلب لگائیں۔");
    if (r.status === "draft") return tt(
      "Draft — only you can see it. Submit it for review to publish.",
      "مسودہ — صرف آپ دیکھ سکتے ہیں۔ شائع کرنے کے لیے جائزے کو بھیجیں۔");
    return "";
  }

  function editFormHtml(r) {
    const editable = ["draft", "open", "paused"].includes(r.status);
    return `<article class="card" style="margin-bottom:12px" data-p21-req="${esc(r.id)}">
      <h3>${esc(r.subject_text)} <span class="tag">${esc(r.status)}</span>
        <span class="tag">v${esc(r.version ?? 1)}</span></h3>
      <p class="fn-meta">${esc(formatWindows(r.preferred_time_windows, r.timezone))}
        ${r.offers_count ? ` · ${esc(r.offers_count)} ${esc(tt("submitted offer(s)", "جمع شدہ پیشکشیں"))}` : ""}</p>
      ${statusNote(r) ? `<p class="note">${esc(statusNote(r))}</p>` : ""}
      ${editable ? `<details><summary class="btn btn-ghost btn-sm">${esc(tt("Edit requirement", "طلب بدلیں"))}</summary>
        <form data-p21-edit="${esc(r.id)}" style="margin-top:10px">
          <div class="form-grid">
            <label>${esc(tt("Subject *", "مضمون *"))}<br><input name="subject_text" maxlength="200" required value="${esc(r.subject_text || "")}"></label>
            <label>${esc(tt("Level", "درجہ"))}<br><input name="level" maxlength="80" value="${esc(r.level || "")}"></label>
            <label>${esc(tt("Goal", "مقصد"))}<br><textarea name="goals" maxlength="1000">${esc(r.goals || "")}</textarea></label>
            <label>${esc(tt("Budget from", "بجٹ سے"))}<br><input name="budget_min" type="number" min="0" step="any" value="${esc(r.budget_min ?? "")}"></label>
            <label>${esc(tt("Budget to", "بجٹ تک"))}<br><input name="budget_max" type="number" min="0" step="any" value="${esc(r.budget_max ?? "")}"></label>
            <label>${esc(tt("Currency", "کرنسی"))}<br><input name="currency" maxlength="3" value="${esc(r.currency || "USD")}"></label>
            <label>${esc(tt("Mode", "طریقہ"))}<br><select name="mode">
              <option value="online"${r.mode === "online" ? " selected" : ""}>${esc(tt("Online", "آن لائن"))}</option>
              <option value="assignment"${r.mode === "assignment" ? " selected" : ""}>${esc(tt("Assignment", "اسائنمنٹ"))}</option>
            </select></label>
            <label>${esc(tt("City", "شہر"))}<br><input name="city" maxlength="120" value="${esc(r.city || "")}"></label>
            <label>${esc(tt("Country code", "ملک کوڈ"))}<br><input name="country_code" maxlength="2" value="${esc(r.country_code || "")}"></label>
            <label>${esc(tt("Start date", "آغاز کی تاریخ"))}<br><input name="start_date" type="date" value="${esc(r.start_date || "")}"></label>
            <label>${esc(tt("Your time zone", "آپ کا ٹائم زون"))}<br><input name="timezone" value="${esc(r.timezone || "")}" placeholder="Asia/Karachi"></label>
          </div>
          <h4>${esc(tt("Preferred times", "پسندیدہ اوقات"))}</h4>
          ${windowsEditorHtml(r.preferred_time_windows, "edit-" + r.id.slice(0, 8))}
          <p class="fn-meta">${esc(tt("Saving a real change sends the requirement back to admin review; tutors who already offered are notified and their offers stay submitted. Never put a phone number, email or address here.",
            "اصل تبدیلی محفوظ کرنے پر طلب دوبارہ ایڈمن جائزے میں جائے گی؛ پیشکش کرنے والے اساتذہ کو اطلاع ملے گی اور ان کی پیشکشیں رہیں گی۔ یہاں نمبر، ای میل یا پتا کبھی نہ لکھیں۔"))}</p>
          <div class="form-actions">
            <button class="btn btn-primary btn-sm" type="submit">${esc(tt("Save changes", "تبدیلیاں محفوظ کریں"))}</button>
            ${r.status === "draft" ? `<button class="btn btn-ghost btn-sm" type="button" data-p21-submit="${esc(r.id)}">${esc(tt("Submit for review", "جائزے کو بھیجیں"))}</button>` : ""}
          </div>
          <div data-p21-edit-status aria-live="polite"></div>
        </form></details>`
      : ""}
      <p style="margin-top:8px"><button class="btn btn-ghost btn-sm" type="button" data-p21-history="${esc(r.id)}">${esc(tt("Version history", "ورژن تاریخ"))}</button></p>
      <div data-p21-history-box="${esc(r.id)}"></div>
    </article>`;
  }

  function historyHtml(rows) {
    if (!rows || !rows.length) return `<p class="lead">${esc(tt("No recorded versions yet.", "ابھی کوئی ورژن درج نہیں۔"))}</p>`;
    return `<ul>${rows.map((h) => `<li>v${esc(h.version)} · ${esc(h.action)}
      ${h.changed_fields?.length ? `(${esc(h.changed_fields.join(", "))})` : ""}
      · ${esc(h.status_before || "—")} → ${esc(h.status_after || "—")}
      ${h.reason ? `· ${esc(h.reason)}` : ""}
      · ${esc(String(h.created_at || "").slice(0, 16).replace("T", " "))}</li>`).join("")}</ul>`;
  }

  function queueItemHtml(r) {
    const prev = r.previous_snapshot;
    return `<article class="card" style="margin-bottom:12px" data-p21-queue="${esc(r.id)}">
      <h3>${esc(r.subject_text)} <span class="tag">v${esc(r.version ?? 1)}</span>
        <span class="tag">${esc(r.moderation_return_status || "open")}</span></h3>
      <p class="fn-meta">${esc(tt("Owner", "مالک"))}: ${esc(r.owner_name || "")} (${esc(r.owner_role || "")})
        · ${esc(tt("submitted", "جمع"))} ${esc(String(r.moderation_submitted_at || "").slice(0, 16).replace("T", " "))}
        · ${esc(r.offers_count || 0)} ${esc(tt("submitted offer(s)", "جمع شدہ پیشکشیں"))}
        ${r.latest_changed_fields?.length ? `· ${esc(tt("changed", "بدلا"))}: ${esc(r.latest_changed_fields.join(", "))}` : ""}</p>
      ${r.goals ? `<p>${esc(r.goals)}</p>` : ""}
      <p class="fn-meta">${esc([r.level, r.language_code, r.mode,
        [r.city, r.country_code].filter(Boolean).join(", "),
        r.budget_min == null && r.budget_max == null ? ""
          : `${r.currency || ""} ${r.budget_min ?? ""}–${r.budget_max ?? ""}/${r.budget_period || "hour"}`]
        .filter(Boolean).join(" · "))}<br>
        ${esc(tt("Preferred times", "پسندیدہ اوقات"))}: ${esc(formatWindows(r.preferred_time_windows, r.timezone))}</p>
      ${prev ? `<p class="fn-meta">${esc(tt("Previous version", "پچھلا ورژن"))}: ${esc(prev.subject_text || "")}
        ${prev.goals ? `— ${esc(prev.goals)}` : ""}</p>` : ""}
      <form data-p21-moderate="${esc(r.id)}" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
        <label>${esc(tt("Reason (required to reject)", "وجہ (رد کرنے پر لازمی)"))}<br>
          <input name="reason" maxlength="500" style="min-width:260px"></label>
        <button class="btn btn-primary btn-sm" type="submit" name="decision" value="approve">${esc(tt("Approve", "منظور کریں"))}</button>
        <button class="btn btn-ghost btn-sm" type="submit" name="decision" value="reject">${esc(tt("Reject", "رد کریں"))}</button>
      </form>
      <div data-p21-mod-status aria-live="polite"></div>
    </article>`;
  }

  /* ---------- /post: structured form + preview before submit ------ */
  function postFormHtml(profile, subjects, languages) {
    const tzGuess = profile?.timezone
      || (typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "");
    return `<div class="form-card" data-p21-post>
      <h2>${esc(tt("Post a requirement", "اپنی ضرورت لکھیں"))}</h2>
      <p class="sub">${esc(tt("Preview first, then confirm. An admin reviews every requirement before approved tutors can see it and send offers. Never put a phone number, email, address or a child's private details in this form.",
        "پہلے جھلک دیکھیں، پھر تصدیق کریں۔ ہر طلب کا پہلے ایڈمن جائزہ لیتا ہے، پھر منظور شدہ اساتذہ دیکھ کر پیشکش بھیج سکتے ہیں۔ اس فارم میں نمبر، ای میل، پتا یا بچے کی نجی تفصیلات کبھی نہ لکھیں۔"))}</p>
      <form id="p21-post-form"><div class="form-grid">
        ${(subjects && subjects.length) ? `<fieldset><legend>${esc(tt("Subjects — select as many as you want", "مضامین — جتنے چاہیں منتخب کریں"))}</legend>
          <div style="max-height:160px;overflow:auto">${subjects.map((x) =>
            `<label class="check"><input type="checkbox" name="subject_ids" value="${esc(x.id)}" data-p21-subject-name="${esc(x.name)}"> <span>${esc(x.name)}${x.category ? ` (${esc(x.category)})` : ""}</span></label>`).join("")}</div></fieldset>` : ""}
        ${(languages && languages.length) ? `<fieldset><legend>${esc(tt("Lesson languages — select as many as you want", "سبق کی زبانیں — جتنی چاہیں منتخب کریں"))}</legend>
          <div style="max-height:160px;overflow:auto">${languages.map((x) =>
            `<label class="check"><input type="checkbox" name="language_codes" value="${esc(x.code)}"> <span>${esc(x.name)}</span></label>`).join("")}</div></fieldset>` : ""}
        <label>${esc(tt("Subject *", "مضمون *"))}<br><input name="subject_text" maxlength="200" required placeholder="${esc(tt("e.g. Mathematics, Quran, English", "مثلاً ریاضی، قرآن، انگریزی"))}"></label>
        <label>${esc(tt("Level", "درجہ"))}<br><input name="level" maxlength="80"></label>
        <label>${esc(tt("Goal", "مقصد"))}<br><textarea name="goals" maxlength="1000"></textarea></label>
        <label>${esc(tt("Lesson language code", "سبق کی زبان کوڈ"))}<br><input name="language_code" maxlength="8" placeholder="en"></label>
        <label>${esc(tt("Budget from", "بجٹ سے"))}<br><input name="budget_min" type="number" min="0" step="any"></label>
        <label>${esc(tt("Budget to", "بجٹ تک"))}<br><input name="budget_max" type="number" min="0" step="any"></label>
        <label>${esc(tt("Currency", "کرنسی"))}<br><input name="currency" maxlength="3" value="USD"></label>
        <label>${esc(tt("Budget period", "بجٹ کی مدت"))}<br><select name="budget_period">
          <option value="hour">${esc(tt("Per hour", "فی گھنٹہ"))}</option>
          <option value="week">${esc(tt("Per week", "فی ہفتہ"))}</option>
          <option value="month">${esc(tt("Per month", "فی مہینہ"))}</option></select></label>
        <label>${esc(tt("Teaching mode", "پڑھانے کا طریقہ"))}<br><select name="mode">
          <option value="online">${esc(tt("Online", "آن لائن"))}</option>
          <option value="assignment">${esc(tt("Assignment", "اسائنمنٹ"))}</option></select></label>
        <label>${esc(tt("City", "شہر"))}<br><input name="city" maxlength="120" value="${esc(profile?.city || "")}"></label>
        <label>${esc(tt("Country code", "ملک کوڈ"))}<br><input name="country_code" maxlength="2" value="${esc(profile?.country_code || "")}"></label>
        <label>${esc(tt("Start date", "آغاز کی تاریخ"))}<br><input name="start_date" type="date"></label>
        <label>${esc(tt("Your time zone", "آپ کا ٹائم زون"))}<br><input name="timezone" value="${esc(tzGuess || "")}"></label>
      </div>
      <h4>${esc(tt("Preferred times", "پسندیدہ اوقات"))}</h4>
      ${windowsEditorHtml(null, "post")}
      <div class="form-actions">
        <button class="btn btn-primary" type="button" data-p21-preview-btn>${esc(tt("Preview your requirement", "اپنی ضرورت کی جھلک دیکھیں"))}</button>
      </div>
      <div data-p21-preview-box aria-live="polite"></div>
      <div data-p21-post-status aria-live="polite"></div>
      </form></div>`;
  }
  function readPostForm(form) {
    const f = new FormData(form);
    const num = (k) => (f.get(k) === "" || f.get(k) == null ? null : Number(f.get(k)));
    const subjectIds = f.getAll("subject_ids").map(String);
    const languageCodes = f.getAll("language_codes").map(String);
    const names = [...form.querySelectorAll("[data-p21-subject-name]:checked")]
      .map((x) => x.dataset.p21SubjectName);
    const typed = String(f.get("subject_text") || "").trim();
    return {
      subject_ids: subjectIds, language_codes: languageCodes,
      subject_text: [...names, ...(typed && !names.includes(typed) ? [typed] : [])]
        .join(", ").slice(0, 200),
      level: String(f.get("level") || "").trim() || null,
      goals: String(f.get("goals") || "").trim() || null,
      language_code: languageCodes[0]
        || String(f.get("language_code") || "").trim() || null,
      budget_min: num("budget_min"), budget_max: num("budget_max"),
      currency: String(f.get("currency") || "USD").trim().toUpperCase(),
      budget_period: f.get("budget_period"), mode: f.get("mode"),
      city: String(f.get("city") || "").trim() || null,
      country_code: String(f.get("country_code") || "").trim().toUpperCase() || null,
      start_date: f.get("start_date") || null,
      timezone: String(f.get("timezone") || "").trim() || null,
      preferred_time_windows: readWindows(form, "post"),
    };
  }
  async function mountPost(el) {
    if (!state().user) return;
    const old = el.querySelector("#fn-post");
    if (old) { const card = old.closest(".form-card"); if (card) card.style.display = "none"; }
    if (el.querySelector("[data-p21-post]")) return;
    const [subjects, languages] = await Promise.all([
      db().from("tuvio_subjects").select("id,name,category").eq("active", true)
        .order("name").then(unwrap).catch(() => []),
      db().from("tuvio_languages").select("code,name").order("name")
        .then(unwrap).catch(() => []),
    ]);
    el.insertAdjacentHTML("beforeend",
      postFormHtml(state().profile || {}, subjects, languages));
    const form = el.querySelector("#p21-post-form");
    wireWindowEditor(form, "post");
    form.querySelector("[data-p21-preview-btn]").addEventListener("click", () => {
      const v = readPostForm(form);
      const box = form.querySelector("[data-p21-preview-box]");
      const errors = validateWindows(v.preferred_time_windows, v.timezone);
      if (!v.subject_text) errors.unshift("subject is required");
      if (errors.length) { box.innerHTML = errHtml(new Error(errors.join("; "))); return; }
      box.innerHTML = previewHtml(v) + `<div class="form-actions" style="margin-top:10px">
        <button class="btn btn-primary" type="button" data-p21-confirm>${esc(tt("Confirm and submit for review", "تصدیق کریں اور جائزے کو بھیجیں"))}</button>
        <button class="btn btn-ghost" type="button" data-p21-draft>${esc(tt("Save as draft only", "صرف مسودہ محفوظ کریں"))}</button></div>`;
      const send = async (submit, btn) => {
        btn.disabled = true;
        const status = form.querySelector("[data-p21-post-status]");
        try {
          const row = await rpc("tuvio_requirement_create_draft",
            { p_payload: { ...readPostForm(form), submit } });
          status.innerHTML = okHtml(submit
            ? tt("Submitted. An admin will review it before tutors can see it.",
                 "جمع ہو گئی۔ اساتذہ کے دیکھنے سے پہلے ایڈمن جائزہ لے گا۔")
            : tt("Draft saved. Only you can see it until you submit it for review.",
                 "مسودہ محفوظ ہو گیا۔ جائزے کو بھیجنے تک صرف آپ دیکھ سکتے ہیں۔"));
          if (typeof location !== "undefined") location.hash = "#/my-requirements";
          return row;
        } catch (e) { status.innerHTML = errHtml(e); btn.disabled = false; }
      };
      box.querySelector("[data-p21-confirm]").addEventListener("click",
        (e) => send(true, e.currentTarget));
      box.querySelector("[data-p21-draft]").addEventListener("click",
        (e) => send(false, e.currentTarget));
    });
  }

  /* ---------- my requirements: edit + history panel ---------------- */
  async function mountMine(el) {
    if (!state().user) return;
    let rows;
    try { rows = await rpc("tuvio_requirement_mine"); }
    catch (e) { el.insertAdjacentHTML("beforeend", errHtml(e)); return; }
    const wrap = document.createElement("section");
    wrap.setAttribute("data-p21-mine", "1");
    wrap.innerHTML = `<h2 style="margin-top:28px">${esc(tt("Edit & review status", "تبدیلی اور جائزہ حالت"))}</h2>`
      + (rows?.length ? rows.map(editFormHtml).join("")
        : `<p class="lead">${esc(tt("No requirements yet. Post one and tutors can offer after admin approval.",
            "ابھی کوئی طلب نہیں۔ ایک لگائیں، ایڈمن منظوری کے بعد اساتذہ پیشکش کر سکیں گے۔"))}</p>`);
    el.appendChild(wrap);
    wrap.querySelectorAll("[data-p21-edit]").forEach((form) => {
      const id = form.dataset.p21Edit;
      wireWindowEditor(form, "edit-" + id.slice(0, 8));
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const f = new FormData(form);
        const num = (k) => (f.get(k) === "" || f.get(k) == null ? null : Number(f.get(k)));
        const patch = {
          subject_text: String(f.get("subject_text") || "").trim(),
          level: String(f.get("level") || "").trim() || null,
          goals: String(f.get("goals") || "").trim() || null,
          budget_min: num("budget_min"), budget_max: num("budget_max"),
          currency: String(f.get("currency") || "USD").trim().toUpperCase(),
          mode: f.get("mode"),
          city: String(f.get("city") || "").trim() || null,
          country_code: String(f.get("country_code") || "").trim().toUpperCase() || null,
          start_date: f.get("start_date") || null,
          timezone: String(f.get("timezone") || "").trim() || null,
          preferred_time_windows: readWindows(form, "edit-" + id.slice(0, 8)),
        };
        const status = form.querySelector("[data-p21-edit-status]");
        const errors = validateWindows(patch.preferred_time_windows, patch.timezone);
        if (errors.length) { status.innerHTML = errHtml(new Error(errors.join("; "))); return; }
        try {
          const row = await rpc("tuvio_requirement_edit",
            { p_requirement_id: id, p_patch: patch, p_submit: false });
          status.innerHTML = okHtml(row.unchanged
            ? tt("Nothing changed, so nothing was sent for review.",
                 "کوئی تبدیلی نہیں، اس لیے جائزے کو کچھ نہیں بھیجا گیا۔")
            : tt("Saved. The requirement is with an admin for review; applicants were notified.",
                 "محفوظ ہو گئی۔ طلب ایڈمن جائزے میں ہے؛ پیشکش کرنے والوں کو اطلاع مل گئی۔"));
          if (typeof render === "function") render(false);
        } catch (err) { status.innerHTML = errHtml(err); }
      });
    });
    wrap.querySelectorAll("[data-p21-submit]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          await rpc("tuvio_requirement_submit", { p_requirement_id: b.dataset.p21Submit });
          if (typeof render === "function") render(false);
        } catch (e) { b.insertAdjacentHTML("afterend", errHtml(e)); b.disabled = false; }
      }));
    wrap.querySelectorAll("[data-p21-history]").forEach((b) =>
      b.addEventListener("click", async () => {
        const box = wrap.querySelector(`[data-p21-history-box="${b.dataset.p21History}"]`);
        try {
          box.innerHTML = historyHtml(await rpc("tuvio_requirement_history",
            { p_requirement_id: b.dataset.p21History }));
        } catch (e) { box.innerHTML = errHtml(e); }
      }));
  }

  /* ---------- admin moderation queue ------------------------------- */
  async function mountQueue(el) {
    if (!["admin", "super_admin"].includes(state().profile?.role)) {
      el.innerHTML = `<p class="lead">${esc(tt("Admin only.", "صرف ایڈمن۔"))}</p>`;
      return;
    }
    const load = async () => {
      const rows = await rpc("tuvio_requirement_moderation_queue", { p_limit: 50 });
      el.innerHTML = `<div data-p21-queue-status aria-live="polite"></div>`
        + (rows?.length ? rows.map(queueItemHtml).join("")
          : `<p class="lead">${esc(tt("No requirements are waiting for review. Nothing is invented to fill this queue.",
              "کوئی طلب جائزے کی منتظر نہیں۔"))}</p>`);
      el.querySelectorAll("[data-p21-moderate]").forEach((form) =>
        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          const decision = e.submitter?.value || "approve";
          const reason = new FormData(form).get("reason") || null;
          const status = form.parentElement.querySelector("[data-p21-mod-status]");
          if (decision === "reject" && !String(reason || "").trim()) {
            status.innerHTML = errHtml(new Error(tt(
              "A reason is required when rejecting.", "رد کرنے پر وجہ لازمی ہے۔")));
            return;
          }
          try {
            const row = await rpc("tuvio_requirement_moderate", {
              p_requirement_id: form.dataset.p21Moderate,
              p_decision: decision, p_reason: reason });
            el.querySelector("[data-p21-queue-status]").innerHTML = okHtml(
              tt(`Decision recorded. Requirement is now ${row.status}; the owner was notified.`,
                 "فیصلہ درج ہو گیا؛ مالک کو اطلاع مل گئی۔"));
            await load();
          } catch (err) { status.innerHTML = errHtml(err); }
        }));
    };
    try { await load(); } catch (e) { el.innerHTML = errHtml(e); }
  }

  const PANELS = {
    post: mountPost,
    "my-requirements": mountMine,
    "learner/requirements": mountMine,
    "admin/requirement-moderation": mountQueue,
  };
  if (typeof PAGES !== "undefined" && !PAGES["admin/requirement-moderation"]) {
    PAGES["admin/requirement-moderation"] = () =>
      (typeof pageHead === "function"
        ? pageHead(tt("Requirement moderation", "طلب کا جائزہ"),
            tt("New and edited requirements waiting for review. Approve publishes back to its previous status; reject needs a reason and notifies the owner.",
               "نئی اور بدلی ہوئی طلبات جائزے کی منتظر ہیں۔"))
        : "")
      + `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
  }
  const origAfter = (typeof window !== "undefined" && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p21bWrapped) {
    window.TuvioFunctional.__p21bWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (PANELS[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await PANELS[page](el); } catch (e) { /* panel is additive */ } }
      }
      navAdditions();
    };
  }
  function navAdditions() {
    if (typeof document === "undefined") return;
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    if (!["admin", "super_admin"].includes(state().profile?.role)) return;
    if (nav.querySelector('a[href="/admin/requirement-moderation"]')) return;
    const a = document.createElement("a");
    a.href = "/admin/requirement-moderation";
    a.textContent = tt("Requirement moderation", "طلب کا جائزہ");
    nav.appendChild(a);
  }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p21bT);
      window.__p21bT = setTimeout(navAdditions, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(navAdditions, 350); setTimeout(navAdditions, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && PANELS[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }

  const api = { validateWindows, formatWindows, windowsEditorHtml,
    previewHtml, editFormHtml, historyHtml, queueItemHtml, postFormHtml,
    statusNote, routes: Object.keys(PANELS),
    rpcs: ["tuvio_requirement_create_draft", "tuvio_requirement_submit",
      "tuvio_requirement_edit", "tuvio_requirement_mine",
      "tuvio_requirement_history", "tuvio_requirement_moderation_queue",
      "tuvio_requirement_moderate"] };
  if (typeof window !== "undefined") window.LerestaPhase21B = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
