"use strict";
/* Phase 24C (2026-12-17): multiple substitutes per session +
   institute-wide attendance export (migration 0084, on 0073).
   Load AFTER phase21a.js: appends panels to the existing
   /institute/classes and /my-enrollments routes, replaces nothing.
   Leresta is an independent marketplace; HAMNA separate/unlinked,
   Quran is only a subject. Payments/home tuition/verification fee
   stay OFF. Consent, capacity (5), double-book guard, marking
   rights and export scope are enforced by the server RPCs. */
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
      pending: tt("Requested — waiting for acceptance", "درخواست — قبولیت کا انتظار"),
      accepted: tt("Accepted", "قبول کر لیا"),
      assigned: tt("Assigned", "مقرر کر دیا گیا"),
      declined: tt("Declined", "انکار کر دیا"),
      removed: tt("Removed", "ہٹا دیا گیا"),
    }[s] || s || "";
  }
  function sessionWhen(s) {
    return `${s.local_date || ""} · ${(s.local_start || "").slice(11)} (${s.timezone || ""})`;
  }

  /* CSV: flat rows from the export RPCs, RFC-style quoting. */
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
  function downloadCsv(data, name) {
    const blob = new Blob(["\ufeff" + csvText(data)],
      { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return name;
  }
  /* Page through the org export until has_more is false. */
  async function fetchAllOrgRows(instituteId, from, to, classId, rpcFn) {
    const call = rpcFn || rpc;
    let offset = 0, rows = [], meta = null;
    for (let page = 0; page < 40; page++) {
      const data = await call("tuvio_institute_attendance_export", {
        p_institute_id: instituteId, p_from: from || null,
        p_to: to || null, p_class_id: classId || null,
        p_limit: 1000, p_offset: offset });
      meta = data;
      rows = rows.concat(data.rows || []);
      if (!data.has_more) break;
      offset = data.next_offset;
    }
    return { ...meta, rows, row_count: rows.length };
  }

  /* Pure renderers (node-testable). */
  function substitutesListHtml(subs, sessionId) {
    subs = subs || [];
    if (!subs.length)
      return `<p class="fn-meta">${esc(tt("No substitutes yet for this session.", "اس سیشن کے ابھی کوئی متبادل نہیں۔"))}</p>`;
    return `<ol style="margin:6px 0;padding-left:20px">${subs.map((x, i) =>
      `<li data-p24-sub="${esc(x.substitute_user_id)}">${esc(x.substitute_name || "")}
        <span class="badge">${esc(subLabel(x.status))}</span>
        <button class="btn btn-ghost btn-sm" type="button" data-p24-up="${esc(sessionId)}" data-p24-user="${esc(x.substitute_user_id)}" ${i === 0 ? "disabled" : ""} aria-label="${esc(tt("Move up", "اوپر کریں"))}">↑</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p24-down="${esc(sessionId)}" data-p24-user="${esc(x.substitute_user_id)}" ${i === subs.length - 1 ? "disabled" : ""} aria-label="${esc(tt("Move down", "نیچے کریں"))}">↓</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p24-remove-one="${esc(sessionId)}" data-p24-user="${esc(x.substitute_user_id)}">${esc(tt("Remove", "ہٹائیں"))}</button>
      </li>`).join("")}</ol>`;
  }
  function tutorOptions(tutors, excludeIds) {
    const ex = new Set(excludeIds || []);
    return (tutors || []).filter((x) => !ex.has(x.user_id))
      .map((x) => `<option value="${esc(x.user_id)}">${esc(x.display_name)}</option>`).join("");
  }
  function sessionRowHtml(s, tutors, subs) {
    subs = subs || [];
    const activeIds = subs.map((x) => x.substitute_user_id);
    const controls = s.status === "scheduled" ? `
      <div data-p24-subs-box="${esc(s.id)}">${substitutesListHtml(subs, s.id)}</div>
      <p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
        <select data-p24-sub-select="${esc(s.id)}" aria-label="${esc(tt("Add substitute teacher", "متبادل استاد شامل کریں"))}">
          <option value="">${esc(tt("Add another substitute…", "ایک اور متبادل شامل کریں…"))}</option>
          ${tutorOptions(tutors, [s.tutor_user_id, ...activeIds])}
        </select>
        <button class="btn btn-ghost btn-sm" type="button" data-p24-sub-request="${esc(s.id)}">${esc(tt("Request", "درخواست"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p24-sub-assign="${esc(s.id)}">${esc(tt("Assign", "مقرر کریں"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p24-sub-history="${esc(s.id)}">${esc(tt("History", "تاریخچہ"))}</button>
      </p><div data-p24-history-box="${esc(s.id)}"></div>` : "";
    return `<article class="card" style="margin-top:10px" data-p24-session="${esc(s.id)}">
      <h4>${esc(s.class_title || "")} <span class="badge">${esc(s.status || "")}</span>
        ${s.accepted_substitute_count ? `<span class="badge">${esc(s.accepted_substitute_count)} ${esc(tt("substitute(s) teaching", "متبادل پڑھا رہے ہیں"))}</span>` : ""}</h4>
      <p class="fn-meta">${esc(sessionWhen(s))} · ${esc(tt("Teacher", "استاد"))}: ${esc(s.effective_tutor_name || s.tutor_name || "")}${s.can_teach === false ? " · " + esc(tt("You cannot mark this session", "آپ اس سیشن کی حاضری نہیں لگا سکتے")) : ""}</p>
      ${s.meeting_link ? `<p><a href="${esc(s.meeting_link)}" target="_blank" rel="noopener noreferrer">${esc(tt("Join session", "سیشن میں شامل ہوں"))}</a></p>` : ""}
      ${controls}
    </article>`;
  }
  function historyHtml(data) {
    const ev = data?.events || [];
    if (!ev.length) return `<p class="note">${esc(tt("No substitute changes yet for this session.", "اس سیشن میں ابھی متبادل کی کوئی تبدیلی نہیں۔"))}</p>`;
    return `<ul>${ev.map((e) => `<li>${esc(e.action)} — ${esc(e.to_substitute_name || e.from_substitute_name || "")} · ${esc(String(e.created_at || "").slice(0, 16).replace("T", " "))}</li>`).join("")}</ul>`;
  }
  function institutePanelHtml(classes) {
    classes = classes || [];
    return `<section data-p24-panel style="margin-top:24px">
      <h3>${esc(tt("Multiple substitutes & institute-wide attendance export", "کئی متبادل استاد اور ادارے بھر کی حاضری برآمد"))}</h3>
      <p class="note">${esc(tt("One session can have several substitutes (up to 5), in order. Each requested substitute accepts or declines for themselves; an institute manager can also assign directly. Any accepted or assigned substitute can view the meeting link and mark attendance, and the regular teacher cannot mark that session while at least one substitute is accepted. A substitute who already teaches at that time is refused. The institute-wide CSV covers every class (or one chosen class) and is private to the owner, manager and coordinator; it contains names and attendance only — never contact details.",
        "ایک سیشن کے کئی متبادل ہو سکتے ہیں (زیادہ سے زیادہ 5)۔ ہر متبادل خود قبول یا انکار کرتا ہے۔ قبولیت کے بعد متبادل حاضری لگاتا ہے اور باقاعدہ استاد اس سیشن کی حاضری نہیں لگا سکتا۔ ادارے بھر کی CSV صرف مالک، مینیجر اور کوآرڈینیٹر کے لیے ہے اور اس میں صرف نام اور حاضری ہوتی ہے۔"))}</p>
      <div data-p24-status aria-live="polite"></div>
      <div class="card" style="margin-top:12px">
        <h4>${esc(tt("Institute-wide attendance CSV", "ادارے بھر کی حاضری CSV"))}</h4>
        <p style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
          <label>${esc(tt("From", "از"))} <input type="date" data-p24-org-from></label>
          <label>${esc(tt("to", "تا"))} <input type="date" data-p24-org-to></label>
          <select data-p24-org-class aria-label="${esc(tt("Class (optional)", "کلاس (اختیاری)"))}">
            <option value="">${esc(tt("All classes", "تمام کلاسیں"))}</option>
            ${classes.map((c) => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join("")}
          </select>
          <button class="btn btn-ghost btn-sm" type="button" data-p24-org-export>${esc(tt("Download institute attendance CSV", "ادارے کی حاضری CSV ڈاؤن لوڈ کریں"))}</button>
        </p>
      </div>
      ${classes.length ? classes.map((c) => `<div class="card" style="margin-top:12px" data-p24-class="${esc(c.id)}">
        <h4>${esc(c.title)} <span class="badge">${esc(c.status)}</span></h4>
        <button class="btn btn-ghost btn-sm" type="button" data-p24-list="${esc(c.id)}">${esc(tt("Sessions & substitutes", "سیشن اور متبادل"))}</button>
        <div data-p24-sessions-box="${esc(c.id)}"></div>
      </div>`).join("")
        : `<p class="note">${esc(tt("No classes yet — create one above first.", "ابھی کوئی کلاس نہیں۔"))}</p>`}
    </section>`;
  }
  function assignmentsHtml(list) {
    list = list || [];
    if (!list.length) return `<p class="note">${esc(tt("No substitute requests or assignments for you right now.", "ابھی آپ کے لیے متبادل کی کوئی درخواست نہیں۔"))}</p>`;
    return list.map((s) => `<article class="card" style="margin-top:10px" data-p24-assignment="${esc(s.id)}">
      <h4>${esc(s.class_title || "")}</h4>
      <p class="fn-meta">${esc(sessionWhen(s))} · ${esc(subLabel(s.my_substitute_status || s.substitute_status))}${s.position ? " · #" + esc(s.position) : ""}</p>
      ${s.meeting_link ? `<p><a href="${esc(s.meeting_link)}" target="_blank" rel="noopener noreferrer">${esc(tt("Join session", "سیشن میں شامل ہوں"))}</a></p>` : ""}
      ${(s.my_substitute_status || s.substitute_status) === "pending" ? `<p style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn btn-primary btn-sm" type="button" data-p24-accept="${esc(s.id)}">${esc(tt("Accept", "قبول کریں"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p24-decline="${esc(s.id)}">${esc(tt("Decline", "انکار کریں"))}</button></p>`
        : `<p class="fn-meta">${esc(tt("You are one of the substitutes teaching this session: you can view the meeting link and mark attendance from the institute classes page.", "آپ اس سیشن کے متبادل اساتذہ میں سے ایک ہیں۔"))}</p>`}
    </article>`).join("");
  }
  function myPanelHtml(assignments) {
    return `<section data-p24-my-panel style="margin-top:24px">
      <h3>${esc(tt("My substitute teaching", "میری متبادل تدریس"))}</h3>
      <div data-p24-my-status aria-live="polite"></div>
      <div data-p24-assignments>${assignmentsHtml(assignments)}</div>
    </section>`;
  }

  /* ---------- /institute/classes panel ---------- */
  async function mountInstitutePanel(el) {
    if (!state().user || el.querySelector("[data-p24-panel]")) return;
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
    const panel = wrap.querySelector("[data-p24-panel]");
    const status = () => panel.querySelector("[data-p24-status]");

    const showSessions = async (classId) => {
      const box = panel.querySelector(`[data-p24-sessions-box="${classId}"]`);
      const data = await rpc("tuvio_class_sessions",
        { p_class_id: classId, p_limit: 100 });
      const sessions = data.sessions || [];
      const subsBySession = {};
      for (const s of sessions) {
        if (s.status !== "scheduled") continue;
        const list = await rpc("tuvio_class_session_substitutes",
          { p_session_id: s.id }).catch(() => null);
        subsBySession[s.id] = list?.substitutes || [];
      }
      box.innerHTML = sessions.length
        ? sessions.map((s) => sessionRowHtml(s, tutors, subsBySession[s.id])).join("")
        : `<p class="note">${esc(tt("No sessions yet for this class.", "اس کلاس کے سیشن ابھی نہیں۔"))}</p>`;
      wireSessions(box, classId, subsBySession);
    };
    const wireSessions = (box, classId, subsBySession) => {
      const act = (sel, fn) => box.querySelectorAll(sel).forEach((b) =>
        b.addEventListener("click", async () => {
          b.disabled = true;
          try { await fn(b); await showSessions(classId); }
          catch (e) { status().innerHTML = errHtml(e); b.disabled = false; }
        }));
      const subId = (sid) =>
        box.querySelector(`[data-p24-sub-select="${sid}"]`)?.value || "";
      const addSub = (mode) => async (b) => {
        const sid = mode === "assign" ? b.dataset.p24SubAssign : b.dataset.p24SubRequest;
        if (!subId(sid)) throw new Error(tt("Choose a substitute first.", "پہلے متبادل منتخب کریں۔"));
        await rpc("tuvio_class_session_substitute_request", {
          p_session_id: sid, p_substitute_user_id: subId(sid),
          p_mode: mode, p_note: null });
        status().innerHTML = okHtml(mode === "assign"
          ? tt("Substitute assigned and notified. They can now mark attendance for that session.", "متبادل مقرر کر دیا گیا۔")
          : tt("Substitute requested. They accept or decline for themselves.", "متبادل کی درخواست بھیج دی گئی۔"));
      };
      act("[data-p24-sub-request]", addSub("request"));
      act("[data-p24-sub-assign]", addSub("assign"));
      act("[data-p24-remove-one]", async (b) => {
        await rpc("tuvio_class_session_substitute_remove_one", {
          p_session_id: b.dataset.p24RemoveOne,
          p_substitute_user_id: b.dataset.p24User });
        status().innerHTML = okHtml(tt("Substitute removed. Their history for this session is kept.", "متبادل ہٹا دیا گیا۔"));
      });
      const move = (dir) => async (b) => {
        const sid = dir < 0 ? b.dataset.p24Up : b.dataset.p24Down;
        const ids = (subsBySession[sid] || []).map((x) => x.substitute_user_id);
        const i = ids.indexOf(b.dataset.p24User);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= ids.length) return;
        [ids[i], ids[j]] = [ids[j], ids[i]];
        await rpc("tuvio_class_session_substitutes_reorder",
          { p_session_id: sid, p_user_ids: ids });
        status().innerHTML = okHtml(tt("Substitute order updated.", "متبادل کی ترتیب بدل دی گئی۔"));
      };
      act("[data-p24-up]", move(-1));
      act("[data-p24-down]", move(1));
      box.querySelectorAll("[data-p24-sub-history]").forEach((b) =>
        b.addEventListener("click", async () => {
          const target = box.querySelector(
            `[data-p24-history-box="${b.dataset.p24SubHistory}"]`);
          try {
            target.innerHTML = historyHtml(await rpc(
              "tuvio_class_session_substitute_history",
              { p_session_id: b.dataset.p24SubHistory }));
          } catch (e) { target.innerHTML = errHtml(e); }
        }));
    };
    panel.querySelectorAll("[data-p24-list]").forEach((b) =>
      b.addEventListener("click", async () => {
        try { await showSessions(b.dataset.p24List); }
        catch (e) { status().innerHTML = errHtml(e); }
      }));
    panel.querySelector("[data-p24-org-export]")?.addEventListener("click",
      async (ev) => {
        const b = ev.currentTarget;
        b.disabled = true;
        try {
          const data = await fetchAllOrgRows(instituteId,
            panel.querySelector("[data-p24-org-from]")?.value || null,
            panel.querySelector("[data-p24-org-to]")?.value || null,
            panel.querySelector("[data-p24-org-class]")?.value || null);
          downloadCsv(data,
            `institute-attendance-${data.from}-to-${data.to}.csv`);
          status().innerHTML = okHtml(
            `${tt("Institute attendance CSV downloaded", "ادارے کی حاضری CSV ڈاؤن لوڈ ہو گئی")}: ${data.row_count} ${tt("rows", "قطاریں")}`);
        } catch (e) { status().innerHTML = errHtml(e); }
        b.disabled = false;
      });
  }

  /* ---------- /my-enrollments panel ---------- */
  async function mountMyPanel(el) {
    if (!state().user || el.querySelector("[data-p24-my-panel]")) return;
    let assignments = [];
    try {
      assignments = (await rpc("tuvio_my_substitute_assignments")).assignments || [];
    } catch { return; }
    if (!assignments.length) return;
    const wrap = document.createElement("div");
    wrap.innerHTML = myPanelHtml(assignments);
    el.appendChild(wrap);
    const panel = wrap.querySelector("[data-p24-my-panel]");
    const status = () => panel.querySelector("[data-p24-my-status]");
    const respond = (sel, accept) => panel.querySelectorAll(sel).forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          await rpc("tuvio_class_session_substitute_respond", {
            p_session_id: accept ? b.dataset.p24Accept : b.dataset.p24Decline,
            p_accept: accept });
          status().innerHTML = okHtml(accept
            ? tt("Accepted. You are one of the substitutes for that session and can mark its attendance.", "قبول کر لیا۔")
            : tt("Declined.", "انکار کر دیا۔"));
          const fresh = (await rpc("tuvio_my_substitute_assignments")).assignments || [];
          panel.querySelector("[data-p24-assignments]").innerHTML =
            assignmentsHtml(fresh);
        } catch (e) { status().innerHTML = errHtml(e); b.disabled = false; }
      }));
    respond("[data-p24-accept]", true);
    respond("[data-p24-decline]", false);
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
    if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p24cWrapped) {
      window.TuvioFunctional.__p24cWrapped = true;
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

  const api = { subLabel, sessionWhen, csvText, csvCell, fetchAllOrgRows,
    substitutesListHtml, sessionRowHtml, historyHtml, institutePanelHtml,
    assignmentsHtml, myPanelHtml, routes: Object.keys(PANELS),
    rpcs: ["tuvio_class_session_substitute_request",
      "tuvio_class_session_substitute_respond",
      "tuvio_class_session_substitute_remove_one",
      "tuvio_class_session_substitutes",
      "tuvio_class_session_substitutes_reorder",
      "tuvio_my_substitute_assignments",
      "tuvio_class_session_substitute_history",
      "tuvio_institute_attendance_export", "tuvio_class_sessions",
      "tuvio_org_contexts", "tuvio_institute_classes",
      "tuvio_institute_tutor_picker"] };
  if (typeof window !== "undefined") window.LerestaPhase24C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
