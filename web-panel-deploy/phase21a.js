"use strict";
/* Phase 21A (2026-12-17): extra sessions (multiple per day),
   substitute teacher and attendance CSV export (migration 0073,
   on 0070). Load AFTER phase20a.js: appends panels to the existing
   /institute/classes and /my-enrollments routes, replaces nothing.
   Leresta is an independent marketplace; HAMNA separate/unlinked,
   Quran is only a subject. Payments/home tuition/verification fee
   stay OFF. Overlap/DST, substitute consent, marking rights and
   export scope are enforced by the server RPCs, not hidden buttons. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined" && window.TuvioFunctional?.state) || {};
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const okHtml = (m) => `<p class="note" role="status"><b>${esc(m)}</b></p>`;

  function subLabel(s) {
    return {
      none: tt("No substitute", "کوئی متبادل نہیں"),
      pending: tt("Substitute requested — waiting for acceptance", "متبادل کی درخواست — قبولیت کا انتظار"),
      accepted: tt("Substitute accepted", "متبادل نے قبول کر لیا"),
      assigned: tt("Substitute assigned", "متبادل مقرر کر دیا گیا"),
      declined: tt("Substitute declined", "متبادل نے انکار کر دیا"),
    }[s] || s || "";
  }
  function kindLabel(k) {
    return k === "extra" ? tt("Extra session", "اضافی سیشن")
      : tt("Regular session", "باقاعدہ سیشن");
  }
  function sessionWhen(s) {
    return `${s.local_date || ""} · ${(s.local_start || "").slice(11)} (${s.timezone || ""})`;
  }

  /* CSV: flat rows from the export RPC, RFC-style quoting. */
  function csvCell(v) {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function csvText(data) {
    const cols = data?.columns || [];
    const lines = [cols.map(csvCell).join(",")];
    for (const row of data?.rows || [])
      lines.push(cols.map((c) => csvCell(row[c])).join(","));
    return lines.join("\r\n") + "\r\n";
  }
  function downloadCsv(data) {
    const name = `attendance-${(data.class_title || "class").replace(/[^\w-]+/g, "-")}-${data.from}-to-${data.to}.csv`;
    const blob = new Blob(["\ufeff" + csvText(data)],
      { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return name;
  }

  /* Pure renderers (node-testable). */
  function tutorOptions(tutors, excludeId) {
    return (tutors || []).filter((x) => x.user_id !== excludeId)
      .map((x) => `<option value="${esc(x.user_id)}">${esc(x.display_name)}</option>`).join("");
  }
  function sessionRowHtml(s, tutors) {
    const sub = s.substitute_status && s.substitute_status !== "none"
      ? `<p class="fn-meta">${esc(subLabel(s.substitute_status))}${s.substitute_name ? ": " + esc(s.substitute_name) : ""}</p>` : "";
    const controls = s.status === "scheduled" ? `<p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <select data-p21-sub-select="${esc(s.id)}" aria-label="${esc(tt("Substitute teacher", "متبادل استاد"))}">
          <option value="">${esc(tt("Choose substitute…", "متبادل منتخب کریں…"))}</option>
          ${tutorOptions(tutors, s.tutor_user_id)}
        </select>
        <button class="btn btn-ghost btn-sm" type="button" data-p21-sub-request="${esc(s.id)}">${esc(tt("Request substitute", "متبادل کی درخواست"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p21-sub-assign="${esc(s.id)}">${esc(tt("Assign substitute", "متبادل مقرر کریں"))}</button>
        ${["pending", "accepted", "assigned"].includes(s.substitute_status)
          ? `<button class="btn btn-ghost btn-sm" type="button" data-p21-sub-remove="${esc(s.id)}">${esc(tt("Remove substitute", "متبادل ہٹائیں"))}</button>` : ""}
        <button class="btn btn-ghost btn-sm" type="button" data-p21-sub-history="${esc(s.id)}">${esc(tt("History", "تاریخچہ"))}</button>
      </p><div data-p21-history-box="${esc(s.id)}"></div>` : "";
    return `<article class="card" style="margin-top:10px" data-p21-session="${esc(s.id)}">
      <h4>${esc(s.class_title || "")} <span class="badge">${esc(kindLabel(s.session_kind))}</span>
        <span class="badge">${esc(s.status || "")}</span></h4>
      <p class="fn-meta">${esc(sessionWhen(s))} · ${esc(tt("Teacher", "استاد"))}: ${esc(s.effective_tutor_name || s.tutor_name || "")}${s.can_teach === false ? " · " + esc(tt("You cannot mark this session", "آپ اس سیشن کی حاضری نہیں لگا سکتے")) : ""}</p>
      ${sub}
      ${s.meeting_link ? `<p><a href="${esc(s.meeting_link)}" target="_blank" rel="noopener noreferrer">${esc(tt("Join session", "سیشن میں شامل ہوں"))}</a></p>` : ""}
      ${controls}
    </article>`;
  }
  function historyHtml(data) {
    const ev = data?.events || [];
    if (!ev.length) return `<p class="note">${esc(tt("No substitute changes yet for this session.", "اس سیشن میں ابھی متبادل کی کوئی تبدیلی نہیں۔"))}</p>`;
    return `<ul>${ev.map((e) => `<li>${esc(e.action)} — ${esc(e.to_substitute_name || e.from_substitute_name || "")} · ${esc(String(e.created_at || "").slice(0, 16).replace("T", " "))}</li>`).join("")}</ul>`;
  }
  function classPanelHtml(c) {
    return `<div class="card" style="margin-top:12px" data-p21-class="${esc(c.id)}">
      <h4>${esc(c.title)} <span class="badge">${esc(c.status)}</span></h4>
      <p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <label>${esc(tt("Extra session date", "اضافی سیشن کی تاریخ"))} <input type="date" data-p21-extra-date="${esc(c.id)}"></label>
        <label>${esc(tt("Local time", "مقامی وقت"))} <input type="time" data-p21-extra-time="${esc(c.id)}"></label>
        <label>${esc(tt("Minutes", "منٹ"))} <input type="number" min="15" max="480" step="5" value="60" data-p21-extra-dur="${esc(c.id)}" style="width:80px"></label>
        <input type="url" data-p21-extra-link="${esc(c.id)}" placeholder="https://…" style="min-width:200px">
        <button class="btn btn-primary btn-sm" type="button" data-p21-extra-add="${esc(c.id)}">${esc(tt("Add extra session", "اضافی سیشن شامل کریں"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p21-list="${esc(c.id)}">${esc(tt("Sessions & substitutes", "سیشن اور متبادل"))}</button>
      </p>
      <p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <label>${esc(tt("Export from", "برآمد از"))} <input type="date" data-p21-exp-from="${esc(c.id)}"></label>
        <label>${esc(tt("to", "تا"))} <input type="date" data-p21-exp-to="${esc(c.id)}"></label>
        <button class="btn btn-ghost btn-sm" type="button" data-p21-export="${esc(c.id)}">${esc(tt("Download attendance CSV", "حاضری CSV ڈاؤن لوڈ کریں"))}</button>
      </p>
      <div data-p21-sessions-box="${esc(c.id)}"></div>
    </div>`;
  }
  function institutePanelHtml(classes) {
    classes = classes || [];
    return `<section data-p21-panel style="margin-top:24px">
      <h3>${esc(tt("Extra sessions, substitutes & attendance export", "اضافی سیشن، متبادل استاد اور حاضری برآمد"))}</h3>
      <p class="note">${esc(tt("A class can have more than one session on the same day at different local times; overlapping times are refused and the local time stays correct across daylight-saving changes. A substitute must be an approved tutor linked to this institute: request one and they accept or decline, or an institute manager assigns one directly. While a substitute is accepted or assigned, they see the meeting link and mark attendance, and the regular teacher cannot mark that session. The CSV export contains names and attendance only — never contact details.",
        "ایک کلاس کے ایک دن میں مختلف مقامی اوقات پر کئی سیشن ہو سکتے ہیں۔ متبادل صرف منظور شدہ اور ادارے سے منسلک استاد ہو سکتا ہے۔ قبولیت کے بعد متبادل حاضری لگاتا ہے اور باقاعدہ استاد اس سیشن کی حاضری نہیں لگا سکتا۔ CSV میں صرف نام اور حاضری ہوتی ہے۔"))}</p>
      <div data-p21-status aria-live="polite"></div>
      ${classes.length ? classes.map(classPanelHtml).join("")
        : `<p class="note">${esc(tt("No classes yet — create one above first.", "ابھی کوئی کلاس نہیں۔"))}</p>`}
    </section>`;
  }
  function assignmentsHtml(list) {
    list = list || [];
    if (!list.length) return `<p class="note">${esc(tt("No substitute requests or assignments for you right now.", "ابھی آپ کے لیے متبادل کی کوئی درخواست نہیں۔"))}</p>`;
    return list.map((s) => `<article class="card" style="margin-top:10px" data-p21-assignment="${esc(s.id)}">
      <h4>${esc(s.class_title || "")} <span class="badge">${esc(kindLabel(s.session_kind))}</span></h4>
      <p class="fn-meta">${esc(sessionWhen(s))} · ${esc(subLabel(s.substitute_status))}</p>
      ${s.meeting_link ? `<p><a href="${esc(s.meeting_link)}" target="_blank" rel="noopener noreferrer">${esc(tt("Join session", "سیشن میں شامل ہوں"))}</a></p>` : ""}
      ${s.substitute_status === "pending" ? `<p style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-primary btn-sm" type="button" data-p21-accept="${esc(s.id)}">${esc(tt("Accept", "قبول کریں"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p21-decline="${esc(s.id)}">${esc(tt("Decline", "انکار کریں"))}</button></p>`
        : `<p class="fn-meta">${esc(tt("You teach this session: you can view the meeting link and mark attendance from the institute classes page.", "یہ سیشن آپ پڑھائیں گے۔"))}</p>`}
    </article>`).join("");
  }
  function myPanelHtml(assignments, enrollments) {
    enrollments = enrollments || [];
    return `<section data-p21-my-panel style="margin-top:24px">
      <h3>${esc(tt("Substitute teaching & my attendance export", "متبادل تدریس اور میری حاضری برآمد"))}</h3>
      <div data-p21-my-status aria-live="polite"></div>
      <div data-p21-assignments>${assignmentsHtml(assignments)}</div>
      ${enrollments.length ? `<p style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        ${enrollments.map((e) => `<button class="btn btn-ghost btn-sm" type="button" data-p21-my-export="${esc(e.class_id)}">${esc(tt("Download my attendance CSV", "میری حاضری CSV"))}${e.class_title ? " — " + esc(e.class_title) : ""}</button>`).join("")}
      </p>
      <p class="fn-meta">${esc(tt("Your export contains only your own attendance rows.", "آپ کی برآمد میں صرف آپ کی اپنی حاضری ہوتی ہے۔"))}</p>` : ""}
    </section>`;
  }

  /* ---------- /institute/classes panel ---------- */
  async function mountInstitutePanel(el) {
    if (!state().user || el.querySelector("[data-p21-panel]")) return;
    let ctx;
    try { ctx = await rpc("tuvio_org_contexts"); } catch { return; }
    const contexts = ctx?.contexts || [];
    const instituteId = ctx?.active_institute_id
      || contexts.find((c) => c.is_owner)?.institute_id
      || contexts[0]?.institute_id || null;
    if (!instituteId) return;
    let classes = [], tutors = [];
    try {
      const data = await rpc("tuvio_institute_classes",
        { p_institute_id: instituteId, p_limit: 100 });
      classes = (data.classes || []).filter((c) => c.status !== "archived");
    } catch { return; }
    const picker = await rpc("tuvio_institute_tutor_picker",
      { p_institute_id: instituteId }).catch(() => null);
    tutors = picker?.tutors || [];
    const wrap = document.createElement("div");
    wrap.innerHTML = institutePanelHtml(classes);
    el.appendChild(wrap);
    const panel = wrap.querySelector("[data-p21-panel]");
    const status = () => panel.querySelector("[data-p21-status]");
    const showSessions = async (classId) => {
      const box = panel.querySelector(`[data-p21-sessions-box="${classId}"]`);
      const data = await rpc("tuvio_class_sessions",
        { p_class_id: classId, p_limit: 100 });
      box.innerHTML = (data.sessions || []).length
        ? data.sessions.map((s) => sessionRowHtml(s, tutors)).join("")
        : `<p class="note">${esc(tt("No sessions yet for this class.", "اس کلاس کے سیشن ابھی نہیں۔"))}</p>`;
      wireSessions(box, classId);
    };
    const wireSessions = (box, classId) => {
      const act = (sel, fn) => box.querySelectorAll(sel).forEach((b) =>
        b.addEventListener("click", async () => {
          b.disabled = true;
          try { await fn(b); await showSessions(classId); }
          catch (e) { status().innerHTML = errHtml(e); b.disabled = false; }
        }));
      const subId = (sid) =>
        box.querySelector(`[data-p21-sub-select="${sid}"]`)?.value || "";
      act("[data-p21-sub-request]", async (b) => {
        if (!subId(b.dataset.p21SubRequest)) throw new Error(tt("Choose a substitute first.", "پہلے متبادل منتخب کریں۔"));
        await rpc("tuvio_class_session_substitute_request", {
          p_session_id: b.dataset.p21SubRequest,
          p_substitute_user_id: subId(b.dataset.p21SubRequest),
          p_mode: "request", p_note: null });
        status().innerHTML = okHtml(tt("Substitute requested. They can accept or decline; until then the regular teacher keeps the session.", "متبادل کی درخواست بھیج دی گئی۔"));
      });
      act("[data-p21-sub-assign]", async (b) => {
        if (!subId(b.dataset.p21SubAssign)) throw new Error(tt("Choose a substitute first.", "پہلے متبادل منتخب کریں۔"));
        await rpc("tuvio_class_session_substitute_request", {
          p_session_id: b.dataset.p21SubAssign,
          p_substitute_user_id: subId(b.dataset.p21SubAssign),
          p_mode: "assign", p_note: null });
        status().innerHTML = okHtml(tt("Substitute assigned and notified. They now mark attendance for that session.", "متبادل مقرر کر دیا گیا۔"));
      });
      act("[data-p21-sub-remove]", async (b) => {
        await rpc("tuvio_class_session_substitute_remove",
          { p_session_id: b.dataset.p21SubRemove });
        status().innerHTML = okHtml(tt("Substitute removed. The regular teacher teaches that session again.", "متبادل ہٹا دیا گیا۔"));
      });
      box.querySelectorAll("[data-p21-sub-history]").forEach((b) =>
        b.addEventListener("click", async () => {
          const target = box.querySelector(
            `[data-p21-history-box="${b.dataset.p21SubHistory}"]`);
          try {
            target.innerHTML = historyHtml(await rpc(
              "tuvio_class_session_substitute_history",
              { p_session_id: b.dataset.p21SubHistory }));
          } catch (e) { target.innerHTML = errHtml(e); }
        }));
    };
    panel.querySelectorAll("[data-p21-extra-add]").forEach((b) =>
      b.addEventListener("click", async () => {
        const classId = b.dataset.p21ExtraAdd;
        b.disabled = true;
        try {
          const r = await rpc("tuvio_class_session_extra_add", {
            p_class_id: classId,
            p_local_date: panel.querySelector(`[data-p21-extra-date="${classId}"]`)?.value || null,
            p_local_time: panel.querySelector(`[data-p21-extra-time="${classId}"]`)?.value || null,
            p_duration_minutes: Number(panel.querySelector(`[data-p21-extra-dur="${classId}"]`)?.value) || null,
            p_meeting_link: panel.querySelector(`[data-p21-extra-link="${classId}"]`)?.value.trim() || null });
          status().innerHTML = okHtml(
            `${tt("Extra session added", "اضافی سیشن شامل ہو گیا")}: ${r.local_start} (${r.timezone}) · ${tt("learners allocated", "طلبہ شامل")} ${r.allocated}`);
          await showSessions(classId);
        } catch (e) { status().innerHTML = errHtml(e); }
        b.disabled = false;
      }));
    panel.querySelectorAll("[data-p21-list]").forEach((b) =>
      b.addEventListener("click", async () => {
        try { await showSessions(b.dataset.p21List); }
        catch (e) { status().innerHTML = errHtml(e); }
      }));
    panel.querySelectorAll("[data-p21-export]").forEach((b) =>
      b.addEventListener("click", async () => {
        const classId = b.dataset.p21Export;
        b.disabled = true;
        try {
          const data = await rpc("tuvio_class_attendance_export", {
            p_class_id: classId,
            p_from: panel.querySelector(`[data-p21-exp-from="${classId}"]`)?.value || null,
            p_to: panel.querySelector(`[data-p21-exp-to="${classId}"]`)?.value || null,
            p_limit: 5000 });
          downloadCsv(data);
          status().innerHTML = okHtml(
            `${tt("Attendance CSV downloaded", "حاضری CSV ڈاؤن لوڈ ہو گئی")}: ${data.row_count} ${tt("rows", "قطاریں")}${data.truncated ? " (" + tt("truncated — narrow the date range", "مختصر — تاریخ کم کریں") + ")" : ""}`);
        } catch (e) { status().innerHTML = errHtml(e); }
        b.disabled = false;
      }));
  }

  /* ---------- /my-enrollments panel ---------- */
  async function mountMyPanel(el) {
    if (!state().user || el.querySelector("[data-p21-my-panel]")) return;
    let assignments = [], enrollments = [];
    try {
      assignments = (await rpc("tuvio_my_substitute_assignments")).assignments || [];
    } catch { return; }
    const mine = await rpc("tuvio_my_class_enrollments").catch(() => null);
    enrollments = (mine?.enrollments || [])
      .filter((e) => ["active", "paused", "expired", "cancelled"].includes(e.status));
    if (!assignments.length && !enrollments.length) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = myPanelHtml(assignments, enrollments);
    el.appendChild(wrap);
    const panel = wrap.querySelector("[data-p21-my-panel]");
    const status = () => panel.querySelector("[data-p21-my-status]");
    const respond = (sel, accept) => panel.querySelectorAll(sel).forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          await rpc("tuvio_class_session_substitute_respond", {
            p_session_id: accept ? b.dataset.p21Accept : b.dataset.p21Decline,
            p_accept: accept });
          status().innerHTML = okHtml(accept
            ? tt("Accepted. You teach that session and can mark its attendance.", "قبول کر لیا۔")
            : tt("Declined. The regular teacher keeps that session.", "انکار کر دیا۔"));
          const fresh = (await rpc("tuvio_my_substitute_assignments")).assignments || [];
          panel.querySelector("[data-p21-assignments]").innerHTML =
            assignmentsHtml(fresh);
        } catch (e) { status().innerHTML = errHtml(e); b.disabled = false; }
      }));
    respond("[data-p21-accept]", true);
    respond("[data-p21-decline]", false);
    panel.querySelectorAll("[data-p21-my-export]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          const data = await rpc("tuvio_class_attendance_export", {
            p_class_id: b.dataset.p21MyExport,
            p_from: null, p_to: null, p_limit: 5000 });
          downloadCsv(data);
          status().innerHTML = okHtml(
            `${tt("Your attendance CSV downloaded", "آپ کی حاضری CSV ڈاؤن لوڈ ہو گئی")}: ${data.row_count} ${tt("rows", "قطاریں")}`);
        } catch (e) { status().innerHTML = errHtml(e); }
        b.disabled = false;
      }));
  }

  const PANELS = {
    "institute/classes": mountInstitutePanel,
    "my-enrollments": mountMyPanel,
  };
  if (typeof document !== "undefined") {
    if (typeof PAGES !== "undefined") {
      Object.entries(PANELS).forEach(([name]) => {
        if (!PAGES[name]) {
          const title = name === "my-enrollments"
            ? tt("My enrollments", "میرے داخلے")
            : tt("Institute group classes", "ادارے کی گروپ کلاسیں");
          PAGES[name] = () =>
            `<section class="page-head"><div class="wrap"><h1>${esc(title)}</h1></div></section>`
            + `<section class="section"><div class="wrap"><div id="fn-main"></div></div></section>`;
        }
      });
    }
    const origAfter = window.TuvioFunctional?.afterRender;
    if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p21aWrapped) {
      window.TuvioFunctional.__p21aWrapped = true;
      window.TuvioFunctional.afterRender = async (page) => {
        await origAfter(page);
        if (PANELS[page]) {
          const el = document.querySelector("#fn-main");
          if (el) { try { await PANELS[page](el); } catch (e) { /* panel is additive */ } }
        }
      };
    }
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && PANELS[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }

  const api = { subLabel, kindLabel, sessionWhen, csvText, csvCell,
    sessionRowHtml, historyHtml, classPanelHtml, institutePanelHtml,
    assignmentsHtml, myPanelHtml, routes: Object.keys(PANELS),
    rpcs: ["tuvio_class_session_extra_add",
      "tuvio_class_session_substitute_request",
      "tuvio_class_session_substitute_respond",
      "tuvio_class_session_substitute_remove",
      "tuvio_my_substitute_assignments",
      "tuvio_class_session_substitute_history",
      "tuvio_class_attendance_export", "tuvio_class_sessions",
      "tuvio_org_contexts", "tuvio_institute_classes",
      "tuvio_institute_tutor_picker", "tuvio_my_class_enrollments"] };
  if (typeof window !== "undefined") window.LerestaPhase21A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
