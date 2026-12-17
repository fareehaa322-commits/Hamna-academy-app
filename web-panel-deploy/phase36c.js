"use strict";
/* Phase 36C (2026-12-18): enrollment transfer / removal / renewal
   full cycle (migration 0112, T06). Additive panels only:
   - /institute/classes: owner/manager (or admin) panel to transfer
     an active/waitlisted enrollment to another open class of the
     SAME institute, or remove an enrollment with a mandatory
     reason. Rule shown to staff: a confirmed seat is never traded
     for a waitlist place (server refuses transfer_target_full).
   - /my-enrollments: learner/guardian removes their OWN enrollment
     with a mandatory reason and renews record-only; transfer is
     institute owner/manager only (no learner transfer control).
   Leresta is an independent marketplace; HAMNA separate/unlinked,
   Quran is only a subject. Payments/home-tuition/verification-fee
   OFF: nothing here charges, renewal is record-only. Capacity,
   consent, queue fairness, promotion and authorization are
   enforced by the server RPCs, not by hiding buttons here. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined" && window.TuvioFunctional?.state) || {};
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const role = () => state().profile?.role;
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const okHtml = (m) => `<p class="note" role="status"><b>${esc(m)}</b></p>`;

  const LIVE = ["requested", "waitlisted", "active", "paused"];
  const TRANSFERABLE = ["active", "waitlisted"];
  const validReason = (s) => {
    const v = String(s ?? "").trim();
    return v.length >= 3 && v.length <= 1000;
  };
  const reasonError = () => tt(
    "Please write a reason (at least 3 characters). The reason is kept in the enrollment history.",
    "براہ کرم وجہ لکھیں (کم از کم 3 حروف)۔ وجہ داخلے کی تاریخ میں محفوظ رہتی ہے۔");
  const paymentsOffNote = () => tt(
    "Payments are OFF — transfer, removal and renewal take no payment and charge nothing.",
    "ادائیگی بند ہے — منتقلی، اخراج اور تجدید پر کوئی ادائیگی نہیں لی جاتی۔");
  const transferRuleNote = () => tt(
    "A confirmed seat is never traded for a waitlist place: if the target class is full or already has a waitlist, the transfer is refused and the seat is kept. A waitlisted learner joins the back of the target queue.",
    "پکی نشست کبھی انتظار کی جگہ سے نہیں بدلی جاتی: اگر ہدف کلاس بھری ہو یا اس میں انتظار ہو تو منتقلی رک جاتی ہے اور نشست محفوظ رہتی ہے۔");
  function statusLabel(s) {
    return {
      requested: tt("Requested", "درخواست"),
      waitlisted: tt("Waitlisted", "انتظار کی فہرست میں"),
      active: tt("Enrolled", "داخلہ ہو گیا"),
      paused: tt("Paused (seat held)", "روکا گیا (نشست محفوظ)"),
      cancelled: tt("Cancelled", "منسوخ"),
    }[s] || s || "";
  }
  function targetOptionHtml(c) {
    const seats = c.seats_left == null ? ""
      : c.seats_left > 0
        ? ` · ${esc(c.seats_left)} ${esc(tt("seat(s) left", "نشستیں باقی"))}`
        : ` · ${esc(tt("Full", "بھرا ہوا"))}`;
    const waiting = c.waitlist_count
      ? ` · ${esc(tt("waitlisted", "انتظار"))} ${esc(c.waitlist_count)}` : "";
    return `<option value="${esc(c.id)}">${esc(c.title)}${seats}${waiting}</option>`;
  }
  /* Pure renderers (node-testable). */
  function staffEnrollmentHtml(e, targets) {
    const who = `${esc(e.learner_name || "")}${e.child_first_name
      ? " · " + esc(tt("child", "بچہ")) + ": " + esc(e.child_first_name) : ""}`;
    const canTransfer = TRANSFERABLE.includes(e.status);
    const canRemove = LIVE.includes(e.status);
    if (!canTransfer && !canRemove) return "";
    return `<article class="card" style="margin-top:10px" data-p36c-enrollment="${esc(e.id)}">
      <p><b>${who}</b> <span class="badge">${esc(statusLabel(e.status))}</span>
      ${e.status === "waitlisted" && e.waitlist_position
        ? ` · ${esc(tt("Waitlist position", "انتظار نمبر"))}: <b>${esc(e.waitlist_position)}</b>` : ""}</p>
      <p><label>${esc(tt("Reason (required, kept in history)", "وجہ (لازمی، تاریخ میں محفوظ)"))}<br>
        <input type="text" maxlength="1000" data-p36c-reason="${esc(e.id)}"
          placeholder="${esc(tt("e.g. Family asked for the later slot", "مثلاً خاندان نے بعد کا وقت مانگا"))}"
          style="width:100%"></label></p>
      ${canTransfer ? `<p style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
        <label>${esc(tt("Transfer to open class (same institute)", "کھلی کلاس میں منتقل کریں (اسی ادارے کی)"))}<br>
          <select data-p36c-target="${esc(e.id)}">
            ${(targets || []).length
              ? targets.map(targetOptionHtml).join("")
              : `<option value="">${esc(tt("No other open class", "کوئی اور کھلی کلاس نہیں"))}</option>`}
          </select></label>
        <button class="btn btn-primary btn-sm" type="button" data-p36c-transfer="${esc(e.id)}">${esc(tt("Transfer enrollment", "داخلہ منتقل کریں"))}</button></p>`
      : e.status === "paused"
        ? `<p class="fn-meta">${esc(tt("Paused enrollments must be resumed before transfer.", "روکا گیا داخلہ منتقلی سے پہلے دوبارہ شروع کریں۔"))}</p>` : ""}
      ${canRemove ? `<p><button class="btn btn-ghost btn-sm" type="button" data-p36c-remove="${esc(e.id)}">${esc(tt("Remove enrollment", "داخلہ ختم کریں"))}</button>
        <span class="fn-meta">${esc(tt("Seat is freed and the earliest waitlisted learner is promoted. History is kept; re-enrollment is possible.", "نشست خالی ہو گی اور انتظار میں پہلا طالب علم داخل ہو گا۔ تاریخ محفوظ رہے گی؛ دوبارہ داخلہ ممکن ہے۔"))}</span></p>` : ""}
    </article>`;
  }
  function staffPanelHtml(contexts, instituteId, classes) {
    return `<section data-p36c-staff-panel style="margin-top:24px">
      <h3>${esc(tt("Transfer or remove enrollments", "داخلے منتقل یا ختم کریں"))}</h3>
      <p class="note">${esc(transferRuleNote())} ${esc(paymentsOffNote())}</p>
      ${contexts && contexts.length > 1 ? `<p><label>${esc(tt("Institute", "ادارہ"))}
        <select data-p36c-org>${contexts.map((c) =>
          `<option value="${esc(c.institute_id)}" ${c.institute_id === instituteId ? "selected" : ""}>${esc(c.name)} — ${esc(c.role || "")}</option>`).join("")}
        </select></label></p>` : ""}
      <p style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
        <label>${esc(tt("Class", "کلاس"))}<br>
          <select data-p36c-class>${(classes || []).length
            ? classes.map((c) => `<option value="${esc(c.id)}">${esc(c.title)} (${esc(statusLabel(c.status) || c.status)})</option>`).join("")
            : `<option value="">${esc(tt("No classes yet", "ابھی کوئی کلاس نہیں"))}</option>`}
          </select></label>
        <button class="btn btn-primary btn-sm" type="button" data-p36c-load>${esc(tt("Show enrollments", "داخلے دکھائیں"))}</button></p>
      <div data-p36c-status aria-live="polite"></div>
      <div data-p36c-roster></div>
    </section>`;
  }
  function learnerEnrollmentHtml(e) {
    const c = e.class || {};
    const canRemove = LIVE.includes(e.status);
    const canRenew = ["active", "paused"].includes(e.status);
    if (!canRemove && !canRenew) return "";
    return `<article class="card" style="margin-top:10px" data-p36c-my-enrollment="${esc(e.id)}">
      <p><b>${esc(c.title || "")}</b> <span class="badge">${esc(statusLabel(e.status))}</span>
      ${e.child_first_name ? ` · ${esc(tt("Child", "بچہ"))}: ${esc(e.child_first_name)}` : ""}
      ${e.status === "waitlisted" && e.waitlist_position
        ? ` · ${esc(tt("Waitlist position", "انتظار نمبر"))}: <b>${esc(e.waitlist_position)}</b>` : ""}</p>
      ${canRenew ? `<p><button class="btn btn-ghost btn-sm" type="button" data-p36c-renew="${esc(e.id)}">${esc(tt("Renew 30 days (record only, no payment)", "30 دن تجدید (صرف ریکارڈ، ادائیگی نہیں)"))}</button></p>` : ""}
      ${canRemove ? `<p><label>${esc(tt("Reason for removing (required)", "ختم کرنے کی وجہ (لازمی)"))}<br>
          <input type="text" maxlength="1000" data-p36c-my-reason="${esc(e.id)}"
            placeholder="${esc(tt("e.g. Moving to another city", "مثلاً دوسرے شہر منتقل ہو رہے ہیں"))}"
            style="width:100%"></label></p>
        <p><button class="btn btn-ghost btn-sm" type="button" data-p36c-my-remove="${esc(e.id)}">${esc(tt("Remove my enrollment", "میرا داخلہ ختم کریں"))}</button>
        <span class="fn-meta">${esc(tt("Your seat is freed for the waitlist. History is kept and you can enroll again later.", "آپ کی نشست انتظار والوں کے لیے خالی ہو گی۔ تاریخ محفوظ رہے گی اور بعد میں دوبارہ داخلہ ممکن ہے۔"))}</span></p>` : ""}
    </article>`;
  }
  function learnerPanelHtml(enrollments) {
    const rows = (enrollments || []).map(learnerEnrollmentHtml).filter(Boolean);
    return `<section data-p36c-my-panel style="margin-top:24px">
      <h3>${esc(tt("Remove or renew my enrollment", "میرا داخلہ ختم یا تجدید کریں"))}</h3>
      <p class="note">${esc(tt("Only you (or your child's guardian account) can remove your own enrollment here; moving to another class is done by the institute's owner/manager — ask them if you need a transfer.", "یہاں صرف آپ اپنا داخلہ ختم کر سکتے ہیں؛ دوسری کلاس میں منتقلی ادارے کے مالک/مینیجر کرتے ہیں۔"))}
      ${esc(paymentsOffNote())}</p>
      <div data-p36c-my-status aria-live="polite"></div>
      ${rows.length ? rows.join("")
        : `<p class="note">${esc(tt("No live enrollments to remove or renew.", "ختم یا تجدید کے لیے کوئی فعال داخلہ نہیں۔"))}</p>`}
    </section>`;
  }
  function resultText(r) {
    if (!r) return "";
    if (r.transferred) return tt("Transferred — enrollment is now ", "منتقل ہو گیا — داخلہ اب ")
      + statusLabel(r.status)
      + (r.promoted_source ? ` · ${r.promoted_source} ${tt("waitlisted learner promoted in the old class", "انتظار سے پرانی کلاس میں داخل")}` : "")
      + ". " + paymentsOffNote();
    if (r.removed) return tt("Removed. History is kept and re-enrollment is possible.", "ختم ہو گیا۔ تاریخ محفوظ ہے اور دوبارہ داخلہ ممکن ہے۔")
      + (r.promoted ? ` ${r.promoted} ${tt("waitlisted learner promoted.", "انتظار سے داخل ہو گیا۔")}` : "")
      + " " + paymentsOffNote();
    if (r.record_only) return tt("Renewal recorded. Nothing was charged.", "تجدید درج ہو گئی۔ کوئی ادائیگی نہیں لی گئی۔");
    return tt("Done.", "ہو گیا۔");
  }
  const newKey = (id) => "web36c-" + id + "-" + Date.now() + "-"
    + Math.random().toString(36).slice(2, 10);

  /* ---------- /institute/classes panel ---------- */
  let lastStaffMsg = "";
  async function mountStaffPanel(el, chosenId) {
    if (!state().user || el.querySelector("[data-p36c-staff-panel]")) return;
    let contexts = [];
    try { contexts = (await rpc("tuvio_org_contexts"))?.contexts || []; }
    catch { contexts = []; }
    const manageable = contexts.filter((c) =>
      c.is_owner || ["owner", "manager"].includes(c.role));
    const isAdmin = ["admin", "super_admin"].includes(role());
    if (!manageable.length && !isAdmin) return; // hr/finance/recruiter/learner: no panel, server denies too
    const instituteId = chosenId
      || manageable.find((c) => c.is_owner)?.institute_id
      || manageable[0]?.institute_id || null;
    let classes = [];
    try {
      const data = await rpc("tuvio_institute_classes",
        instituteId ? { p_institute_id: instituteId, p_limit: 100 }
                    : { p_limit: 100 });
      classes = data.classes || [];
    } catch { return; }
    const wrap = document.createElement("div");
    wrap.innerHTML = staffPanelHtml(manageable, instituteId, classes);
    el.appendChild(wrap);
    const panel = wrap.querySelector("[data-p36c-staff-panel]");
    const status = () => panel.querySelector("[data-p36c-status]");
    if (lastStaffMsg) { status().innerHTML = okHtml(lastStaffMsg); lastStaffMsg = ""; }
    panel.querySelector("[data-p36c-org]")?.addEventListener("change", (ev) => {
      wrap.remove(); mountStaffPanel(el, ev.target.value);
    });
    const reload = (msg) => { lastStaffMsg = msg; wrap.remove(); mountStaffPanel(el, instituteId); };
    panel.querySelector("[data-p36c-load]")?.addEventListener("click", async () => {
      const classId = panel.querySelector("[data-p36c-class]")?.value;
      const box = panel.querySelector("[data-p36c-roster]");
      if (!classId) { status().innerHTML = errHtml(new Error(tt("Choose a class first.", "پہلے کلاس چنیں۔"))); return; }
      try {
        const roster = await rpc("tuvio_institute_class_roster", { p_class_id: classId });
        const rows = (roster.roster || []).filter((e) => LIVE.includes(e.status));
        const rendered = [];
        for (const e of rows) {
          let targets = [];
          if (TRANSFERABLE.includes(e.status)) {
            const tg = await rpc("tuvio_class_enrollment_transfer_targets",
              { p_enrollment_id: e.id }).catch(() => null);
            targets = tg?.targets || [];
          }
          rendered.push(staffEnrollmentHtml(e, targets));
        }
        box.innerHTML = rendered.filter(Boolean).length ? rendered.join("")
          : `<p class="note">${esc(tt("No live enrollments in this class.", "اس کلاس میں کوئی فعال داخلہ نہیں۔"))}</p>`;
        const reasonOf = (id) =>
          panel.querySelector(`[data-p36c-reason="${id}"]`)?.value || "";
        box.querySelectorAll("[data-p36c-transfer]").forEach((b) =>
          b.addEventListener("click", async () => {
            const id = b.dataset.p36cTransfer;
            const reason = reasonOf(id).trim();
            const target = panel.querySelector(`[data-p36c-target="${id}"]`)?.value;
            if (!validReason(reason)) { status().innerHTML = errHtml(new Error(reasonError())); return; }
            if (!target) { status().innerHTML = errHtml(new Error(tt("Choose a target class first.", "پہلے ہدف کلاس چنیں۔"))); return; }
            b.disabled = true;
            b.dataset.p36cKey = b.dataset.p36cKey || newKey(id);
            try {
              const r = await rpc("tuvio_class_enrollment_transfer", {
                p_enrollment_id: id, p_target_class_id: target,
                p_reason: reason, p_idempotency_key: b.dataset.p36cKey });
              reload(resultText(r));
            } catch (e) { status().innerHTML = errHtml(e); b.disabled = false; }
          }));
        box.querySelectorAll("[data-p36c-remove]").forEach((b) =>
          b.addEventListener("click", async () => {
            const id = b.dataset.p36cRemove;
            const reason = reasonOf(id).trim();
            if (!validReason(reason)) { status().innerHTML = errHtml(new Error(reasonError())); return; }
            b.disabled = true;
            b.dataset.p36cKey = b.dataset.p36cKey || newKey(id);
            try {
              const r = await rpc("tuvio_class_enrollment_remove", {
                p_enrollment_id: id, p_reason: reason,
                p_idempotency_key: b.dataset.p36cKey });
              reload(resultText(r));
            } catch (e) { status().innerHTML = errHtml(e); b.disabled = false; }
          }));
      } catch (e) { status().innerHTML = errHtml(e); }
    });
  }

  /* ---------- /my-enrollments panel ---------- */
  let lastMyMsg = "";
  async function mountMyPanel(el) {
    if (!state().user || el.querySelector("[data-p36c-my-panel]")) return;
    if (!["learner", "guardian"].includes(role())) return;
    let data;
    try { data = await rpc("tuvio_my_class_enrollments"); }
    catch { return; }
    const wrap = document.createElement("div");
    wrap.innerHTML = learnerPanelHtml(data.enrollments || []);
    el.appendChild(wrap);
    const panel = wrap.querySelector("[data-p36c-my-panel]");
    const status = () => panel.querySelector("[data-p36c-my-status]");
    if (lastMyMsg) { status().innerHTML = okHtml(lastMyMsg); lastMyMsg = ""; }
    const reload = (msg) => { lastMyMsg = msg; wrap.remove(); mountMyPanel(el); };
    panel.querySelectorAll("[data-p36c-my-remove]").forEach((b) =>
      b.addEventListener("click", async () => {
        const id = b.dataset.p36cMyRemove;
        const reason = (panel.querySelector(`[data-p36c-my-reason="${id}"]`)?.value || "").trim();
        if (!validReason(reason)) { status().innerHTML = errHtml(new Error(reasonError())); return; }
        b.disabled = true;
        b.dataset.p36cKey = b.dataset.p36cKey || newKey(id);
        try {
          const r = await rpc("tuvio_class_enrollment_remove", {
            p_enrollment_id: id, p_reason: reason,
            p_idempotency_key: b.dataset.p36cKey });
          reload(resultText(r));
        } catch (e) { status().innerHTML = errHtml(e); b.disabled = false; }
      }));
    panel.querySelectorAll("[data-p36c-renew]").forEach((b) =>
      b.addEventListener("click", async () => {
        const id = b.dataset.p36cRenew;
        b.disabled = true;
        b.dataset.p36cKey = b.dataset.p36cKey || newKey(id);
        try {
          const r = await rpc("tuvio_class_enrollment_renew", {
            p_enrollment_id: id, p_days: 30, p_note: null,
            p_idempotency_key: b.dataset.p36cKey });
          reload(resultText(r));
        } catch (e) { status().innerHTML = errHtml(e); b.disabled = false; }
      }));
  }

  const PANELS = {
    "institute/classes": mountStaffPanel,
    "my-enrollments": mountMyPanel,
  };
  if (typeof document !== "undefined") {
    const origAfter = window.TuvioFunctional?.afterRender;
    if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p36cWrapped) {
      window.TuvioFunctional.__p36cWrapped = true;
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

  const api = { staffEnrollmentHtml, staffPanelHtml,
    learnerEnrollmentHtml, learnerPanelHtml, targetOptionHtml,
    statusLabel, validReason, resultText, transferRuleNote,
    paymentsOffNote, routes: Object.keys(PANELS),
    rpcs: ["tuvio_org_contexts", "tuvio_institute_classes",
      "tuvio_institute_class_roster",
      "tuvio_class_enrollment_transfer_targets",
      "tuvio_class_enrollment_transfer",
      "tuvio_class_enrollment_remove",
      "tuvio_my_class_enrollments",
      "tuvio_class_enrollment_renew"] };
  if (typeof window !== "undefined") window.LerestaPhase36C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
