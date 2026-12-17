"use strict";
/* Phase 15C (2026-12-17): coordinator assignment (migration 0057).
   UI only — eligibility (approved + subject + language + mode +
   whole-window availability + no double-booking) is enforced by the
   server RPCs; ineligible tutors are shown with their reasons and
   cannot be assigned from here either.
   - /admin/coordinator : queue (open requirements, booking requests),
     eligible-tutor picker with reasons, assign/reassign, cancel
     pending, assignment history.
   - /tutor/assignments : accept/decline coordinator assignments.
   - /my-assignments    : learner view of assignments + status.
   Leresta independent marketplace; HAMNA separate/unlinked.
   Payments/home-tuition/verification-fee OFF. NOT wired into
   index.html yet (parent adds the script tag at deploy time). */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const role = () => state().profile?.role;
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : ""; } catch { return String(iso || ""); } };

  function explainError(e) {
    const m = String(e?.message || e || "");
    const map = [
      ["tutor_not_eligible", tt("That tutor is not eligible for this lesson (see the reasons in the eligible list). Nothing was assigned.",
        "وہ استاد اس کلاس کے لیے اہل نہیں (وجوہات فہرست میں دیکھیں)۔ کچھ assign نہیں ہوا۔")],
      ["subject_mismatch", tt("Subject does not match the tutor's subjects.", "مضمون استاد کے مضامین سے نہیں ملتا۔")],
      ["language_mismatch", tt("Language does not match the tutor's languages.", "زبان استاد کی زبانوں سے نہیں ملتی۔")],
      ["tutor_not_approved", tt("Tutor is not approved yet.", "استاد ابھی منظور شدہ نہیں۔")],
      ["outside_availability_window", tt("Outside the tutor's weekly availability windows for the whole lesson time.",
        "پورے کلاس وقت کے لیے استاد کے ہفتہ وار اوقات سے باہر ہے۔")],
      ["capacity_full", tt("Tutor already has a lesson at that time (double-booking blocked).",
        "استاد کی اس وقت پہلے سے کلاس ہے۔")],
      ["already_assigned_pending", tt("That tutor already has a pending assignment for this item.",
        "اس استاد کو پہلے سے pending assignment ہے۔")],
      ["coordinator_assign permission", tt("Coordinator permission required. Ask the CEO/admin to grant the coordinator_assign permission.",
        "Coordinator اجازت درکار ہے۔")],
      ["assignment_no_longer_eligible", tt("Eligibility changed since assignment, so acceptance was refused. Please decline or ask the coordinator to reassign.",
        "اہلیت بدل گئی ہے، اس لیے قبول نہیں ہوا۔")]
    ];
    const hit = map.find(([k]) => m.includes(k));
    return hit ? `${hit[1]} (${m})` : m;
  }
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(explainError(e))}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const card = (inner) => `<article class="card">${inner}</article>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };
  const statusBadge = (s) => `<span class="badge">${esc({
    pending_tutor: tt("Waiting for tutor to confirm", "استاد کی تصدیق کا انتظار"),
    accepted: tt("Accepted — scheduled", "قبول — شیڈول"),
    declined: tt("Tutor declined", "استاد نے انکار کیا"),
    superseded: tt("Reassigned to another tutor", "دوسرے استاد کو دیا گیا"),
    cancelled: tt("Cancelled by coordinator", "Coordinator نے منسوخ کیا"),
    expired: tt("Expired without confirmation", "تصدیق کے بغیر ختم")
  }[s] || s)}</span>`;

  /* ---------- /admin/coordinator ---------- */
  async function mountAdmin(el) {
    if (needLogin(el)) return;
    let q;
    try { q = await rpc("tuvio_coordinator_queue", { p_limit: 50 }); }
    catch (e) { el.innerHTML = errHtml(e); return; }
    const reqRow = (r) => `<div class="list-card">
      <b>${esc(r.subject_text)}</b> · ${esc(r.learner_name)}
      <span class="badge">${esc(r.mode)}</span>${r.language_code ? `<span class="badge">${esc(r.language_code)}</span>` : ""}
      ${r.pending_assignment_id ? `<span class="badge">${esc(tt("assignment pending", "assignment pending"))}</span>` : ""}
      <p class="fn-meta">${esc(r.level || "")} ${esc(r.timezone || "")} ${esc(r.preferred_times || "")}
      · ${esc(tt("posted", "درج"))} ${esc(when(r.created_at))}</p>
      <button class="btn btn-primary btn-sm" type="button" data-p15c-pick-req="${esc(r.requirement_id)}"
        data-subject="${esc(r.subject_text)}">${esc(tt("Assign a tutor", "استاد assign کریں"))}</button>
      <button class="btn btn-ghost btn-sm" type="button" data-p15c-history-req="${esc(r.requirement_id)}">${esc(tt("History", "تاریخ"))}</button>
    </div>`;
    const bkRow = (b) => `<div class="list-card">
      <b>${esc(b.subject_text || tt("Lesson", "کلاس"))}</b> · ${esc(b.learner_name)}
      <span class="badge">${esc(b.status)}</span>
      <p class="fn-meta">${esc(when(b.starts_at))} – ${esc(when(b.ends_at))} ${esc(b.timezone || "")}
      · ${esc(tt("current tutor", "موجودہ استاد"))}: ${esc(b.current_tutor_name || "—")}</p>
      <button class="btn btn-primary btn-sm" type="button" data-p15c-pick-bk="${esc(b.booking_id)}"
        data-subject="${esc(b.subject_text || "")}">${esc(tt("Assign / reassign tutor", "استاد assign/reassign کریں"))}</button>
      <button class="btn btn-ghost btn-sm" type="button" data-p15c-history-bk="${esc(b.booking_id)}">${esc(tt("History", "تاریخ"))}</button>
    </div>`;
    const asgRow = (a) => `<div class="list-card">
      <b>${esc(a.subject_text || "")}</b> · ${esc(a.learner_name)} → ${esc(a.tutor_name)}
      ${statusBadge(a.status)}
      <p class="fn-meta">${esc(when(a.starts_at))} – ${esc(when(a.ends_at))}
      ${a.status === "pending_tutor" ? `· ${esc(tt("expires", "ختم"))} ${esc(when(a.expires_at))}` : ""}
      ${a.decline_reason ? `· ${esc(a.decline_reason)}` : ""}</p>
      ${a.status === "pending_tutor"
        ? `<button class="btn btn-ghost btn-sm" type="button" data-p15c-cancel="${esc(a.assignment_id)}">${esc(tt("Cancel assignment", "Assignment منسوخ کریں"))}</button>` : ""}
    </div>`;
    el.innerHTML = `
      <p class="note">${esc(tt("Only eligible tutors can be assigned: approved, subject + language + mode match, and available for the whole lesson time with no double-booking. The tutor must still accept; the learner is notified at every step. Assigning a different tutor supersedes a pending assignment (kept in history).",
        "صرف اہل استاد assign ہو سکتے ہیں: منظور شدہ، مضمون + زبان + mode مطابق، اور پورے وقت دستیاب۔ استاد کو قبول کرنا ہوگا؛ ہر مرحلے پر طالب علم کو اطلاع ملے گی۔"))}</p>
      <div data-p15c-result aria-live="polite"></div>
      <div data-p15c-picker></div>
      <h3>${esc(tt("Open requirements", "کھلی ضرورتیں"))} (${(q.open_requirements || []).length})</h3>
      ${(q.open_requirements || []).map(reqRow).join("") || `<p class="lead">${esc(tt("No open requirements.", "کوئی کھلی ضرورت نہیں۔"))}</p>`}
      <h3>${esc(tt("Booking requests", "Booking درخواستیں"))} (${(q.booking_requests || []).length})</h3>
      ${(q.booking_requests || []).map(bkRow).join("") || `<p class="lead">${esc(tt("No booking requests waiting.", "کوئی booking درخواست نہیں۔"))}</p>`}
      <h3>${esc(tt("Recent assignments", "حالیہ assignments"))}</h3>
      ${(q.assignments || []).map(asgRow).join("") || `<p class="lead">${esc(tt("No assignments yet.", "ابھی کوئی assignment نہیں۔"))}</p>`}
      <div data-p15c-history></div>`;
    const result = el.querySelector("[data-p15c-result]");
    const picker = el.querySelector("[data-p15c-picker]");
    const historyBox = el.querySelector("[data-p15c-history]");

    async function showHistory(args) {
      try {
        const rows = await rpc("tuvio_coordinator_assignment_history", args);
        historyBox.innerHTML = card(`<h3>${esc(tt("Assignment history", "Assignment تاریخ"))}</h3>` +
          ((rows || []).map((a) => `<p>${statusBadge(a.status)} <b>${esc(a.tutor_name)}</b>
            <span class="fn-meta">${esc(when(a.starts_at))} · ${esc(tt("assigned", "assign"))} ${esc(when(a.created_at))}
            ${a.decline_reason ? `· ${esc(a.decline_reason)}` : ""}</span></p>`).join("")
            || `<p class="lead">${esc(tt("No assignments yet for this item.", "اس کے لیے ابھی کوئی assignment نہیں۔"))}</p>`));
        historyBox.scrollIntoView({ behavior: "smooth" });
      } catch (e) { result.innerHTML = errHtml(e); }
    }
    el.querySelectorAll("[data-p15c-history-req]").forEach((b) =>
      b.addEventListener("click", () => showHistory({ p_requirement_id: b.dataset.p15cHistoryReq })));
    el.querySelectorAll("[data-p15c-history-bk]").forEach((b) =>
      b.addEventListener("click", () => showHistory({ p_booking_id: b.dataset.p15cHistoryBk })));
    el.querySelectorAll("[data-p15c-cancel]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm(tt("Cancel this pending assignment?", "یہ pending assignment منسوخ کریں؟"))) return;
        try {
          await rpc("tuvio_coordinator_assignment_cancel", { p_assignment_id: b.dataset.p15cCancel, p_reason: null });
          mountAdmin(el);
        } catch (e) { result.innerHTML = errHtml(e); }
      }));

    function openPicker(kind, id, subject) {
      picker.innerHTML = card(`
        <h3>${esc(tt("Assign tutor for", "استاد assign کریں:"))} ${esc(subject)}</h3>
        ${kind === "requirement" ? `<div class="form-grid">
          <label>${esc(tt("Lesson date & time (your local)", "کلاس کی تاریخ اور وقت"))}
            <input type="datetime-local" data-p15c-at required></label>
          <label>${esc(tt("Minutes", "منٹ"))}
            <input type="number" data-p15c-minutes min="15" max="480" value="60" required></label>
        </div>` : `<p class="fn-meta">${esc(tt("The booking's existing time is used; eligibility is checked for that whole window.",
          "Booking کا موجودہ وقت استعمال ہوگا۔"))}</p>`}
        <label>${esc(tt("Note (optional, shown in history)", "نوٹ (اختیاری)"))}
          <input data-p15c-reason maxlength="1000"></label>
        <div class="form-actions">
          <button class="btn btn-primary" type="button" data-p15c-load>${esc(tt("Show eligible tutors", "اہل استاد دکھائیں"))}</button>
        </div>
        <div data-p15c-tutors aria-live="polite"></div>`);
      picker.scrollIntoView({ behavior: "smooth" });
      const out = picker.querySelector("[data-p15c-tutors]");
      picker.querySelector("[data-p15c-load]").addEventListener("click", async () => {
        const at = picker.querySelector("[data-p15c-at]")?.value;
        const minutes = Number(picker.querySelector("[data-p15c-minutes]")?.value || 60);
        if (kind === "requirement" && !at) {
          out.innerHTML = errHtml(new Error(tt("Choose the lesson date/time first.", "پہلے تاریخ/وقت چنیں۔")));
          return;
        }
        const args = kind === "requirement"
          ? { p_requirement_id: id, p_starts_at: new Date(at).toISOString(), p_minutes: minutes }
          : { p_booking_id: id };
        out.innerHTML = `<p class="lead">${esc(tt("Checking eligibility…", "اہلیت جانچی جا رہی ہے…"))}</p>`;
        try {
          const data = await rpc("tuvio_coordinator_eligible_tutors", args);
          const tutors = data?.tutors || [];
          out.innerHTML = tutors.length ? tutors.map((x) => `<div class="list-card">
            <b>${esc(x.display_name)}</b>
            ${x.eligible
              ? `<span class="badge">${esc(tt("eligible", "اہل"))}</span>`
              : `<span class="badge">${esc(tt("not eligible", "نااہل"))}: ${esc((x.reasons || []).join(", "))}</span>`}
            ${x.windows_defined ? "" : `<span class="badge">${esc(tt("availability not set", "دستیابی درج نہیں"))}</span>`}
            <p class="fn-meta">${esc(x.public_id || "")} · ${esc((x.subjects || []).join(", "))}
            · ${esc((x.languages || []).join(", "))} · ${esc(x.currency || "")} ${esc(x.hourly_rate ?? "—")}
            · ${esc(tt("subject", "مضمون"))}: ${esc(x.subject_check)} · ${esc(tt("language", "زبان"))}: ${esc(x.language_check)}</p>
            ${x.eligible ? `<button class="btn btn-primary btn-sm" type="button"
              data-p15c-assign="${esc(x.tutor_id)}">${esc(tt("Assign this tutor", "یہ استاد assign کریں"))}</button>` : ""}
          </div>`).join("")
            : `<p class="lead">${esc(tt("No approved tutors yet.", "ابھی کوئی منظور شدہ استاد نہیں۔"))}</p>`;
          out.querySelectorAll("[data-p15c-assign]").forEach((b) =>
            b.addEventListener("click", async () => {
              try {
                const reason = picker.querySelector("[data-p15c-reason]")?.value || null;
                const r = await rpc("tuvio_coordinator_assign", {
                  p_tutor_id: b.dataset.p15cAssign,
                  p_requirement_id: kind === "requirement" ? id : null,
                  p_booking_id: kind === "booking" ? id : null,
                  p_starts_at: kind === "requirement" ? new Date(at).toISOString() : null,
                  p_minutes: minutes, p_reason: reason });
                result.innerHTML = `<p class="note" role="status"><b>${esc(tt("Assigned.", "Assign ہو گیا۔"))}</b>
                  ${esc(r.tutor_name || "")} — ${esc(tt("waiting for the tutor to accept; the learner has been notified.",
                  "استاد کے قبول کرنے کا انتظار ہے؛ طالب علم کو اطلاع دے دی گئی ہے۔"))}</p>`;
                mountAdmin(el);
              } catch (e) { out.innerHTML = errHtml(e); }
            }));
        } catch (e) { out.innerHTML = errHtml(e); }
      });
    }
    el.querySelectorAll("[data-p15c-pick-req]").forEach((b) =>
      b.addEventListener("click", () => openPicker("requirement", b.dataset.p15cPickReq, b.dataset.subject)));
    el.querySelectorAll("[data-p15c-pick-bk]").forEach((b) =>
      b.addEventListener("click", () => openPicker("booking", b.dataset.p15cPickBk, b.dataset.subject)));
  }

  /* ---------- /tutor/assignments + /my-assignments ---------- */
  async function mountMine(el, asTutor) {
    if (needLogin(el)) return;
    let rows;
    try { rows = await rpc("tuvio_my_coordinator_assignments", {}); }
    catch (e) { el.innerHTML = errHtml(e); return; }
    const mine = (rows || []).filter((a) => a.my_role === (asTutor ? "tutor" : "learner"));
    el.innerHTML = (asTutor
      ? `<p class="note">${esc(tt("Our coordinator assigned these lessons to you after checking subject, language and your availability for the whole time. Accepting schedules the lesson; declining sends it back for reassignment.",
          "Coordinator نے یہ کلاسز آپ کو assign کی ہیں۔ قبول کرنے سے کلاس شیڈول ہو جائے گی۔"))}</p>`
      : `<p class="note">${esc(tt("Tutors our coordinator assigned to you. A lesson is confirmed only when the tutor accepts.",
          "Coordinator کے assign کردہ استاد۔ کلاس تبھی پکی ہوگی جب استاد قبول کرے۔"))}</p>`)
      + `<div data-p15c-result aria-live="polite"></div>`
      + (mine.length ? mine.map((a) => `<div class="list-card">
          <b>${esc(a.subject_text || tt("Lesson", "کلاس"))}</b> ${statusBadge(a.status)}
          <p class="fn-meta">${esc(asTutor ? a.learner_name : a.tutor_name)}
          · ${esc(when(a.starts_at))} – ${esc(when(a.ends_at))}
          ${a.status === "pending_tutor" ? `· ${esc(tt("please respond before", "جواب دیں"))} ${esc(when(a.expires_at))}` : ""}
          ${a.reason ? `· ${esc(a.reason)}` : ""}</p>
          ${asTutor && a.status === "pending_tutor" ? `
            <button class="btn btn-primary btn-sm" type="button" data-p15c-accept="${esc(a.assignment_id)}">${esc(tt("Accept", "قبول کریں"))}</button>
            <button class="btn btn-ghost btn-sm" type="button" data-p15c-decline="${esc(a.assignment_id)}">${esc(tt("Decline", "انکار کریں"))}</button>` : ""}
          ${!asTutor && a.status === "accepted" ? `<a class="btn btn-primary btn-sm" href="/bookings">${esc(tt("See my bookings", "میری bookings"))}</a>` : ""}
        </div>`).join("")
        : `<p class="lead">${esc(tt("No coordinator assignments yet.", "ابھی کوئی coordinator assignment نہیں۔"))}</p>`);
    const result = el.querySelector("[data-p15c-result]");
    const respond = async (id, accept) => {
      const reason = accept ? null
        : (prompt(tt("Reason for declining (optional):", "انکار کی وجہ (اختیاری):")) || null);
      try {
        const r = await rpc("tuvio_coordinator_assignment_respond",
          { p_assignment_id: id, p_accept: accept, p_reason: reason });
        result.innerHTML = `<p class="note" role="status">${esc(
          r.status === "accepted" ? tt("Accepted — the lesson is scheduled and the learner notified.", "قبول — کلاس شیڈول ہو گئی۔")
          : r.status === "expired" ? tt("This assignment had already expired.", "یہ assignment ختم ہو چکی تھی۔")
          : tt("Declined — the coordinator will reassign.", "انکار — coordinator دوبارہ assign کرے گا۔"))}</p>`;
        mountMine(el, asTutor);
      } catch (e) { result.innerHTML = errHtml(e); }
    };
    el.querySelectorAll("[data-p15c-accept]").forEach((b) =>
      b.addEventListener("click", () => respond(b.dataset.p15cAccept, true)));
    el.querySelectorAll("[data-p15c-decline]").forEach((b) =>
      b.addEventListener("click", () => respond(b.dataset.p15cDecline, false)));
  }

  const P15C = {
    "admin/coordinator": [tt("Coordinator assignments", "Coordinator assignments"),
      tt("Assign eligible tutors to requirements and booking requests.", "اہل استاد assign کریں۔"),
      mountAdmin],
    "tutor/assignments": [tt("Coordinator assignments", "Coordinator assignments"),
      tt("Lessons assigned to you by our coordinator.", "Coordinator کی assign کردہ کلاسز۔"),
      (el) => mountMine(el, true)],
    "my-assignments": [tt("My assigned tutors", "میرے assign کردہ استاد"),
      tt("Tutors assigned to you by our coordinator.", "Coordinator کے assign کردہ استاد۔"),
      (el) => mountMine(el, false)]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P15C).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p15cWrapped) {
    window.TuvioFunctional.__p15cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P15C[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P15C[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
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
    if (["admin", "super_admin"].includes(role())) add("admin/coordinator", tt("Coordinator", "Coordinator"));
    if (role() === "tutor") add("tutor/assignments", tt("Assignments", "Assignments"));
    if (["learner", "guardian"].includes(role())) add("my-assignments", tt("Assigned tutors", "Assign کردہ استاد"));
  }
  function tick() { navAdditions(); }
  new MutationObserver(() => { clearTimeout(window.__p15cT); window.__p15cT = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P15C[startPage]) render(false);
  window.LerestaPhase15C = { routes: Object.keys(P15C), explainError,
    rpcs: ["tuvio_coordinator_queue", "tuvio_coordinator_eligible_tutors",
      "tuvio_coordinator_assign", "tuvio_coordinator_assignment_respond",
      "tuvio_coordinator_assignment_cancel", "tuvio_coordinator_assignment_history",
      "tuvio_my_coordinator_assignments"] };
})();
