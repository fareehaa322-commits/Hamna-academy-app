"use strict";
/* Phase 20A (2026-12-17): class sessions, attendance and tutor
   picker (migration 0070, on 0067). Load AFTER phase19a.js: this
   file does not replace the /institute/classes or /my-enrollments
   pages, it appends a sessions/attendance panel to each after the
   Phase 19 mount, and adds an approved-tutor picker that fills the
   Phase 19 class form's tutor field. Leresta is an independent
   marketplace; HAMNA separate/unlinked, Quran is only a subject.
   Payments/home tuition/verification fee stay OFF. Expiry, waitlist
   promotion, DST-safe session times, marking rights and roster
   privacy are enforced by the server RPCs, not by hiding buttons. */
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

  function attLabel(s) {
    return {
      allocated: tt("Not marked yet", "ابھی نشان نہیں لگا"),
      present: tt("Present", "حاضر"),
      absent: tt("Absent", "غیر حاضر"),
      late: tt("Late", "دیر سے آیا"),
      excused: tt("Excused", "معذرت قبول"),
      scheduled: tt("Scheduled", "طے شدہ"),
      cancelled: tt("Cancelled", "منسوخ"),
      completed: tt("Completed", "مکمل"),
    }[s] || s || "";
  }
  function sessionWhen(s) {
    return `${s.local_date || ""} · ${(s.local_start || "").slice(11)} (${s.timezone || ""})`;
  }

  /* Pure renderers (node-testable). */
  function pickerHtml(tutors) {
    tutors = tutors || [];
    if (!tutors.length) return `<p class="note">${esc(tt(
      "No approved tutor is linked to this institute yet. Invite a tutor to your team or add them as an institute teacher, and they appear here once approved.",
      "ابھی اس ادارے سے کوئی منظور شدہ استاد منسلک نہیں۔"))}</p>`;
    return `<p><label>${esc(tt("Approved tutors on your team", "آپ کی ٹیم کے منظور شدہ اساتذہ"))}<br>
      <select data-p20-picker style="min-width:260px">
        <option value="">${esc(tt("Choose a tutor…", "استاد منتخب کریں…"))}</option>
        ${tutors.map((x) => `<option value="${esc(x.user_id)}">${esc(x.display_name)}${x.headline ? " — " + esc(x.headline) : ""} (${esc(x.link_type)})</option>`).join("")}
      </select></label>
      <button class="btn btn-ghost btn-sm" type="button" data-p20-picker-use>${esc(tt("Use in class form", "کلاس فارم میں استعمال کریں"))}</button></p>
      <p class="fn-meta">${esc(tt("Only approved tutors linked to this institute are listed — the same rule the server enforces when a class is saved. Contact details are never shown.",
        "صرف اس ادارے سے منسلک منظور شدہ اساتذہ دکھائے جاتے ہیں۔ رابطہ تفصیل کبھی نہیں دکھائی جاتی۔"))}</p>`;
  }

  function sessionHtml(s, opts) {
    opts = opts || {};
    const counts = s.attendance_counts
      ? Object.entries(s.attendance_counts)
          .map(([k, n]) => `${attLabel(k)}: ${n}`).join(" · ")
      : "";
    return `<article class="card" style="margin-top:10px" data-p20-session="${esc(s.id)}">
      <h4>${esc(s.class_title || "")} <span class="badge">${esc(attLabel(s.status))}</span></h4>
      <p class="fn-meta">${esc(sessionWhen(s))}${s.tutor_name ? " · " + esc(tt("Tutor", "استاد")) + ": " + esc(s.tutor_name) : ""}</p>
      ${counts ? `<p class="fn-meta">${esc(tt("Attendance", "حاضری"))}: ${esc(counts)}</p>` : ""}
      ${s.meeting_link ? `<p><a href="${esc(s.meeting_link)}" target="_blank" rel="noopener noreferrer">${esc(tt("Join session", "سیشن میں شامل ہوں"))}</a></p>` : ""}
      ${opts.staff && s.status === "scheduled" ? `<p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <button class="btn btn-ghost btn-sm" type="button" data-p20-att="${esc(s.id)}">${esc(tt("Attendance", "حاضری"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p20-alloc="${esc(s.id)}">${esc(tt("Allocate learners", "طلبہ شامل کریں"))}</button>
        <input type="url" data-p20-link="${esc(s.id)}" placeholder="https://…" value="${esc(s.meeting_link || "")}" style="min-width:220px">
        <button class="btn btn-ghost btn-sm" type="button" data-p20-link-save="${esc(s.id)}">${esc(tt("Save meeting link", "میٹنگ لنک محفوظ کریں"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p20-cancel="${esc(s.id)}">${esc(tt("Cancel session", "سیشن منسوخ کریں"))}</button></p>
        <div data-p20-att-box="${esc(s.id)}"></div>` : ""}
      ${opts.staff && s.status !== "scheduled" ? `<p><button class="btn btn-ghost btn-sm" type="button" data-p20-att="${esc(s.id)}">${esc(tt("Attendance", "حاضری"))}</button></p>
        <div data-p20-att-box="${esc(s.id)}"></div>` : ""}
    </article>`;
  }

  function attendanceRowHtml(a, opts) {
    opts = opts || {};
    const who = opts.staff
      ? `${esc(a.learner_name || "")}${a.child_first_name ? " · " + esc(tt("child", "بچہ")) + ": " + esc(a.child_first_name) : ""}`
      : (a.child_first_name ? `${esc(tt("Child", "بچہ"))}: ${esc(a.child_first_name)}` : esc(a.session?.class_title || ""));
    const when = a.session ? sessionWhen(a.session) : "";
    return `<div class="card" style="margin-top:8px" data-p20-att-row="${esc(a.id)}">
      <p><b>${who}</b> <span class="badge">${esc(attLabel(a.status))}</span></p>
      <p class="fn-meta">${esc(a.session?.class_title || "")}${when ? " · " + esc(when) : ""}${a.note ? " · " + esc(a.note) : ""}</p>
      ${opts.staff ? `<p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <select data-p20-mark-status="${esc(a.enrollment_id)}">
          ${["present", "absent", "late", "excused"].map((x) =>
            `<option value="${x}" ${a.status === x ? "selected" : ""}>${esc(attLabel(x))}</option>`).join("")}
        </select>
        <button class="btn btn-primary btn-sm" type="button" data-p20-mark="${esc(a.enrollment_id)}">${esc(tt("Mark", "نشان لگائیں"))}</button></p>` : ""}
    </div>`;
  }

  function sessionAttendanceHtml(data) {
    const rows = data?.attendance || [];
    return `<div style="margin-top:8px">
      <p class="fn-meta">${esc(tt("Only the assigned tutor and this institute's owner/manager/HR/coordinator can see or mark attendance. Child first name only; contact details are never shown.",
        "حاضری صرف مقرر استاد اور ادارے کی ٹیم دیکھ سکتی ہے۔"))}</p>
      ${rows.length ? rows.map((a) => attendanceRowHtml(a, { staff: true })).join("")
        : `<p class="note">${esc(tt("No learners allocated yet. Use Allocate learners — only active enrollments are allocated; paused seats are held but not allocated.",
            "ابھی کوئی طالب علم شامل نہیں۔"))}</p>`}
    </div>`;
  }

  function myAttendanceHtml(data) {
    const rows = data?.attendance || [];
    const summary = data?.summary || {};
    const sum = Object.entries(summary)
      .map(([k, n]) => `${attLabel(k)}: ${n}`).join(" · ");
    return `<div data-p20-my-attendance>
      ${sum ? `<p class="fn-meta">${esc(tt("Summary", "خلاصہ"))}: ${esc(sum)}</p>` : ""}
      ${rows.length ? rows.map((a) => attendanceRowHtml(a, {})).join("")
        : `<p class="note">${esc(tt("No attendance recorded yet. When your institute allocates you to a class session and marks it, it appears here.",
            "ابھی حاضری درج نہیں۔"))}</p>`}
    </div>`;
  }

  function sessionsPanelHtml(classes) {
    classes = classes || [];
    return `<section data-p20-panel style="margin-top:24px">
      <h3>${esc(tt("Class sessions & attendance", "کلاس سیشن اور حاضری"))}</h3>
      <p class="note">${esc(tt("Sessions are generated from each class's days, start time and time zone (the local start time stays the same across daylight-saving changes). Attendance is allocated to active enrollments only. Enrollments past their period end expire automatically and the next waitlisted learner is promoted; no payment is taken while payments are off.",
        "سیشن کلاس کے دن، وقت اور ٹائم زون سے بنتے ہیں۔ مدت ختم ہونے پر داخلہ خودکار ختم ہو جاتا ہے اور انتظار والا اگلا طالب علم داخل ہو جاتا ہے۔"))}</p>
      <div data-p20-picker-box></div>
      <div data-p20-status aria-live="polite"></div>
      ${classes.length ? classes.map((c) => `<div class="card" style="margin-top:12px" data-p20-class="${esc(c.id)}">
          <h4>${esc(c.title)} <span class="badge">${esc(c.status)}</span></h4>
          <p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <label>${esc(tt("From", "سے"))} <input type="date" data-p20-from="${esc(c.id)}"></label>
            <label>${esc(tt("To", "تک"))} <input type="date" data-p20-to="${esc(c.id)}"></label>
            <button class="btn btn-primary btn-sm" type="button" data-p20-generate="${esc(c.id)}">${esc(tt("Generate sessions", "سیشن بنائیں"))}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-p20-list="${esc(c.id)}">${esc(tt("Show sessions", "سیشن دکھائیں"))}</button>
          </p>
          <div data-p20-sessions-box="${esc(c.id)}"></div>
        </div>`).join("")
        : `<p class="note">${esc(tt("No classes yet — create one above, then generate its sessions here.",
            "ابھی کوئی کلاس نہیں — اوپر کلاس بنائیں۔"))}</p>`}
    </section>`;
  }

  /* ---------- /institute/classes panel (appended after Phase 19) ---------- */
  async function mountInstitutePanel(el) {
    if (!state().user || el.querySelector("[data-p20-panel]")) return;
    let ctx;
    try { ctx = await rpc("tuvio_org_contexts"); } catch { return; }
    const contexts = ctx?.contexts || [];
    const instituteId = ctx?.active_institute_id
      || contexts.find((c) => c.is_owner)?.institute_id
      || contexts[0]?.institute_id || null;
    if (!instituteId) return;
    let classes = [], picker = null;
    try {
      const data = await rpc("tuvio_institute_classes",
        { p_institute_id: instituteId, p_limit: 100 });
      classes = (data.classes || []).filter((c) => c.status !== "archived");
    } catch { return; }
    picker = await rpc("tuvio_institute_tutor_picker",
      { p_institute_id: instituteId }).catch(() => null);
    const wrap = document.createElement("div");
    wrap.innerHTML = sessionsPanelHtml(classes);
    el.appendChild(wrap);
    const panel = wrap.querySelector("[data-p20-panel]");
    const status = () => panel.querySelector("[data-p20-status]");
    if (picker) {
      panel.querySelector("[data-p20-picker-box]").innerHTML =
        pickerHtml(picker.tutors);
      panel.querySelector("[data-p20-picker-use]")?.addEventListener("click", () => {
        const id = panel.querySelector("[data-p20-picker]")?.value || "";
        const input = document.querySelector(
          '#p19-class-form input[name="tutor_user_id"]');
        if (input && id) {
          input.value = id;
          status().innerHTML = okHtml(tt(
            "Tutor filled into the class form above. Save the class to assign them.",
            "استاد اوپر والے فارم میں بھر دیا گیا۔"));
          input.scrollIntoView({ behavior: "smooth" });
        } else if (id) {
          status().innerHTML = okHtml(tt("Tutor user ID: ", "استاد کی ID: ") + id);
        }
      });
    }
    const showSessions = async (classId) => {
      const box = panel.querySelector(`[data-p20-sessions-box="${classId}"]`);
      const data = await rpc("tuvio_class_sessions",
        { p_class_id: classId, p_limit: 100 });
      box.innerHTML = (data.sessions || []).length
        ? data.sessions.map((s) => sessionHtml(s, { staff: data.staff_view })).join("")
        : `<p class="note">${esc(tt("No sessions generated yet for this class.",
            "اس کلاس کے سیشن ابھی نہیں بنے۔"))}</p>`;
      wireSessions(box);
    };
    const wireSessions = (box) => {
      box.querySelectorAll("[data-p20-att]").forEach((b) =>
        b.addEventListener("click", async () => {
          const target = box.querySelector(`[data-p20-att-box="${b.dataset.p20Att}"]`);
          try {
            const data = await rpc("tuvio_class_session_attendance",
              { p_session_id: b.dataset.p20Att });
            target.innerHTML = sessionAttendanceHtml(data);
            target.querySelectorAll("[data-p20-mark]").forEach((m) =>
              m.addEventListener("click", async () => {
                const sel = target.querySelector(
                  `[data-p20-mark-status="${m.dataset.p20Mark}"]`);
                m.disabled = true;
                try {
                  await rpc("tuvio_class_attendance_mark", {
                    p_session_id: b.dataset.p20Att,
                    p_enrollment_id: m.dataset.p20Mark,
                    p_status: sel?.value || "present", p_note: null });
                  status().innerHTML = okHtml(tt("Attendance marked.", "حاضری لگ گئی۔"));
                  b.click();
                } catch (e) { status().innerHTML = errHtml(e); m.disabled = false; }
              }));
          } catch (e) { target.innerHTML = errHtml(e); }
        }));
      box.querySelectorAll("[data-p20-alloc]").forEach((b) =>
        b.addEventListener("click", async () => {
          b.disabled = true;
          try {
            const r = await rpc("tuvio_class_session_allocate",
              { p_session_id: b.dataset.p20Alloc });
            status().innerHTML = okHtml(
              `${tt("Allocated", "شامل کیے گئے")}: ${r.allocated_total} (${tt("new", "نئے")} ${r.allocated_new})`);
          } catch (e) { status().innerHTML = errHtml(e); }
          b.disabled = false;
        }));
      box.querySelectorAll("[data-p20-link-save]").forEach((b) =>
        b.addEventListener("click", async () => {
          const input = box.querySelector(`[data-p20-link="${b.dataset.p20LinkSave}"]`);
          b.disabled = true;
          try {
            await rpc("tuvio_class_session_update", {
              p_session_id: b.dataset.p20LinkSave, p_status: null,
              p_meeting_link: input?.value.trim() || null,
              p_clear_meeting_link: !(input?.value.trim()) });
            status().innerHTML = okHtml(tt("Meeting link saved. Active learners can see it; waitlisted learners cannot.",
              "میٹنگ لنک محفوظ ہو گیا۔"));
          } catch (e) { status().innerHTML = errHtml(e); }
          b.disabled = false;
        }));
      box.querySelectorAll("[data-p20-cancel]").forEach((b) =>
        b.addEventListener("click", async () => {
          b.disabled = true;
          try {
            await rpc("tuvio_class_session_update", {
              p_session_id: b.dataset.p20Cancel, p_status: "cancelled",
              p_meeting_link: null, p_clear_meeting_link: false });
            status().innerHTML = okHtml(tt("Session cancelled. Active learners were notified.",
              "سیشن منسوخ ہو گیا۔ طلبہ کو اطلاع بھیج دی گئی۔"));
          } catch (e) { status().innerHTML = errHtml(e); b.disabled = false; }
        }));
    };
    panel.querySelectorAll("[data-p20-generate]").forEach((b) =>
      b.addEventListener("click", async () => {
        const classId = b.dataset.p20Generate;
        b.disabled = true;
        try {
          const r = await rpc("tuvio_class_sessions_generate", {
            p_class_id: classId,
            p_from: panel.querySelector(`[data-p20-from="${classId}"]`)?.value || null,
            p_to: panel.querySelector(`[data-p20-to="${classId}"]`)?.value || null });
          status().innerHTML = okHtml(
            `${tt("Sessions", "سیشن")}: ${tt("created", "بنے")} ${r.created}, ${tt("updated", "بدلے")} ${r.updated}, ${tt("attendance allocated", "حاضری شامل")} ${r.allocated}`);
          await showSessions(classId);
        } catch (e) { status().innerHTML = errHtml(e); }
        b.disabled = false;
      }));
    panel.querySelectorAll("[data-p20-list]").forEach((b) =>
      b.addEventListener("click", async () => {
        try { await showSessions(b.dataset.p20List); }
        catch (e) { status().innerHTML = errHtml(e); }
      }));
  }

  /* ---------- /my-enrollments panel (appended after Phase 19) ---------- */
  async function mountMyPanel(el) {
    if (!state().user || el.querySelector("[data-p20-my-panel]")) return;
    let data, mine;
    try {
      data = await rpc("tuvio_my_class_attendance");
      mine = await rpc("tuvio_my_class_enrollments").catch(() => null);
    } catch { return; }
    const wrap = document.createElement("div");
    wrap.innerHTML = `<section data-p20-my-panel style="margin-top:24px">
      <h3>${esc(tt("My attendance & upcoming sessions", "میری حاضری اور آنے والے سیشن"))}</h3>
      <p class="note">${esc(tt("Attendance is marked by your class tutor or institute team. Meeting links appear for active enrollments only. If your period ends, your enrollment expires automatically and you can request a seat again — no payment is taken while payments are off.",
        "حاضری استاد یا ادارے کی ٹیم لگاتی ہے۔ میٹنگ لنک صرف فعال داخلے پر دکھتا ہے۔"))}</p>
      <div data-p20-upcoming></div>
      ${myAttendanceHtml(data)}
    </section>`;
    el.appendChild(wrap);
    const upcoming = wrap.querySelector("[data-p20-upcoming]");
    const active = (mine?.enrollments || [])
      .filter((e) => ["active", "paused"].includes(e.status));
    for (const e of active.slice(0, 5)) {
      try {
        const s = await rpc("tuvio_class_sessions", {
          p_class_id: e.class_id,
          p_from: new Date().toISOString(), p_limit: 5 });
        const rows = (s.sessions || []).filter((x) => x.status === "scheduled");
        if (rows.length) {
          const div = document.createElement("div");
          div.innerHTML = rows.map((x) => sessionHtml(x, {})).join("");
          upcoming.appendChild(div);
        }
      } catch { /* attendance panel above already rendered */ }
    }
  }

  /* Route integration: append after the Phase 19 mount. If Phase 19
     is absent, register minimal page shells so the panels still work. */
  const PANELS = {
    "institute/classes": mountInstitutePanel,
    "my-enrollments": mountMyPanel,
  };
  if (typeof document !== "undefined") {
    if (typeof PAGES !== "undefined") {
      Object.entries(PANELS).forEach(([name, mount]) => {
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
    if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p20aWrapped) {
      window.TuvioFunctional.__p20aWrapped = true;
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

  const api = { pickerHtml, sessionHtml, attendanceRowHtml,
    sessionAttendanceHtml, myAttendanceHtml, sessionsPanelHtml,
    attLabel, sessionWhen, routes: Object.keys(PANELS),
    rpcs: ["tuvio_institute_tutor_picker", "tuvio_class_sessions_generate",
      "tuvio_class_sessions", "tuvio_class_session_update",
      "tuvio_class_session_allocate", "tuvio_class_attendance_mark",
      "tuvio_class_session_attendance", "tuvio_my_class_attendance",
      "tuvio_org_contexts", "tuvio_institute_classes",
      "tuvio_my_class_enrollments"] };
  if (typeof window !== "undefined") window.LerestaPhase20A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
