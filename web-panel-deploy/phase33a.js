"use strict";
/* Phase 33A (2026-12-17): HR depth on the existing /hr page only
   (migration 0106): interview scheduling/reschedule/cancel/complete,
   contract records (record-only, no money), HR private notes
   (author-only edit, never candidate-readable). Platform HR scope /
   admin manage platform records; an institute HR member manages only
   that institute's records (enter its institute ID); CEO aggregate
   counts only; finance denied by the server. Payments/home-tuition/
   verification-fee OFF; email queued_smtp_blocked (SMTP blocked,
   in-app notification only). Leresta independent; HAMNA separate/
   unlinked, Quran only a subject. Coordinator wires this script
   AFTER phase32c — README-patch.md. Enhances /hr only, own section. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => (typeof window !== "undefined"
    ? window.TuvioAPI?.browserClient?.() : null);
  const unwrap = (res) => {
    if (res?.error) throw new Error(res.error.message || "Request failed");
    return res?.data;
  };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt(
    "That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const line = (parts) => `<p>${parts.filter(Boolean).join(" · ")}</p>`;
  const rowsHtml = (title, rows, fmt) => `<div class="card"><h3>${esc(title)}</h3>
    ${(rows || []).length ? (rows || []).map(fmt).join("")
      : `<p class="fn-meta">${esc(tt("— (no data)", "— (ڈیٹا نہیں)"))}</p>`}</div>`;

  /* Wall-clock "YYYY-MM-DDTHH:MM" in an IANA timezone -> UTC ISO. */
  function zonedToUtc(local, timeZone) {
    const [d, tm] = String(local || "").split("T");
    if (!d || !tm) throw new Error("date/time required");
    const [y, mo, da] = d.split("-").map(Number);
    const [h, mi] = tm.split(":").map(Number);
    let utc = Date.UTC(y, mo - 1, da, h, mi);
    for (let i = 0; i < 2; i++) {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone, hourCycle: "h23", year: "numeric", month: "2-digit",
        day: "2-digit", hour: "2-digit", minute: "2-digit" })
        .formatToParts(new Date(utc))
        .reduce((a, p) => (a[p.type] = p.value, a), {});
      const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day,
        +parts.hour % 24, +parts.minute);
      utc += Date.UTC(y, mo - 1, da, h, mi) - asUtc;
    }
    return new Date(utc).toISOString();
  }

  function overviewHtml(d) {
    if (!d) return "";
    const f = d.flags || {};
    let h = `<p class="note">${esc(tt("Payments", "ادائیگیاں"))}: <b>${f.payments_enabled ? "on" : "off"}</b>
      · ${esc(tt("Home tuition", "گھر ٹیوشن"))}: <b>${f.home_tuition_enabled ? "on" : "off"}</b>
      · ${esc(tt("Verification fee", "تصدیق فیس"))}: <b>${f.verification_fee_enabled ? "on" : "off"}</b>
      · money_moved=<b>false</b>
      · ${esc(tt("Email", "ای میل"))}: <b>queued_smtp_blocked</b>
      (${esc(tt("in-app notification only; nothing is emailed yet",
        "صرف اندرونی اطلاع"))})</p>`;
    h += `<div class="card"><h3>${esc(tt(
      "HR depth counts (real records only)", "HR اعداد"))}</h3>
      <p>${esc(tt("Interviews", "انٹرویو"))}: ${esc(JSON.stringify(d.interviews_by_status || {}))}</p>
      <p>${esc(tt("Contracts", "معاہدے"))}: ${esc(JSON.stringify(d.contracts_by_status || {}))}</p></div>`;
    if (d.aggregate_only) h += `<p class="note">${esc(tt(
      "Aggregate only: the CEO view shows counts, never names, rows or private notes.",
      "صرف مجموعی اعداد۔"))}</p>`;
    return h;
  }

  function interviewsHtml(rows) {
    return rowsHtml(tt("HR interviews", "HR انٹرویو"), rows, (r) => line([
      `<b>${esc(r.title || "")}</b>`,
      `${esc(tt("candidate", "امیدوار"))}: ${esc(r.candidate_name || "")}`,
      `${esc(tt("interviewer", "انٹرویو لینے والا"))}: ${esc(r.interviewer_name || "")}`,
      esc(r.status || ""),
      `${esc(r.starts_local || "")} ${esc(r.timezone || "")}`,
      `${esc(r.duration_minutes ?? "")}m`, esc(r.mode || ""),
      r.status === "scheduled"
        ? `<button type="button" data-iv-reschedule="${esc(r.id)}">${esc(tt("Reschedule", "وقت بدلیں"))}</button>
           <button type="button" data-iv-cancel="${esc(r.id)}">${esc(tt("Cancel", "منسوخ"))}</button>
           <button type="button" data-iv-complete="${esc(r.id)}">${esc(tt("Complete", "مکمل"))}</button>`
        : ""]));
  }
  function contractsHtml(rows) {
    return rowsHtml(tt("Contract records (record-only, no money)",
      "معاہدہ ریکارڈ"), rows, (r) => line([
      `<b>${esc(r.title || "")}</b>`, esc(r.subject_name || ""),
      esc(r.contract_type || ""), esc(r.status || ""),
      `${esc(String(r.starts_on || "").slice(0, 10))} → ${esc(String(r.ends_on || "—").slice(0, 10))}`,
      r.reference_code ? `ref ${esc(r.reference_code)}` : "",
      "record_only",
      r.status === "draft"
        ? `<button type="button" data-ct-transition="${esc(r.id)}" data-to="active">${esc(tt("Activate", "فعال کریں"))}</button>
           <button type="button" data-ct-transition="${esc(r.id)}" data-to="ended">${esc(tt("End", "ختم کریں"))}</button>`
        : r.status === "active"
          ? `<button type="button" data-ct-transition="${esc(r.id)}" data-to="ended">${esc(tt("End", "ختم کریں"))}</button>`
          : ""]));
  }
  function notesHtml(rows) {
    return rowsHtml(tt("Private HR notes (never shown to the candidate)",
      "نجی HR نوٹس"), rows, (r) => line([
      `<b>${esc(r.author_name || "")}</b>`, esc(r.body || ""),
      esc(String(r.created_at || "").slice(0, 10)),
      r.mine
        ? `<button type="button" data-note-edit="${esc(r.id)}">${esc(tt("Edit mine", "میرا نوٹ بدلیں"))}</button>
           <button type="button" data-note-delete="${esc(r.id)}">${esc(tt("Delete mine", "حذف کریں"))}</button>`
        : `<span class="fn-meta">${esc(tt("author-only edit", "صرف مصنف"))}</span>`]));
  }

  function formsHtml() {
    return `<div class="card"><h3>${esc(tt("Schedule an interview",
      "انٹرویو طے کریں"))}</h3>
      <p class="fn-meta">${esc(tt(
        "Leave institute ID empty for platform HR. An institute HR member enters only their own institute ID — the server refuses every other scope, and finance is denied. Overlapping interviews for the same interviewer are refused.",
        "پلیٹ فارم HR کے لیے انسٹیٹیوٹ ID خالی چھوڑیں۔"))}</p>
      <label>${esc(tt("Institute ID (optional)", "انسٹیٹیوٹ ID"))}
        <input id="p33a-inst" maxlength="64" dir="ltr"></label>
      <label>${esc(tt("Candidate user ID", "امیدوار ID"))}
        <input id="p33a-candidate" maxlength="64" dir="ltr"></label>
      <label>${esc(tt("Interviewer user ID (HR scope)", "انٹرویو لینے والے کی ID"))}
        <input id="p33a-interviewer" maxlength="64" dir="ltr"></label>
      <label>${esc(tt("Title", "عنوان"))}
        <input id="p33a-title" maxlength="200"></label>
      <label>${esc(tt("Date and time", "تاریخ اور وقت"))}
        <input id="p33a-when" type="datetime-local" dir="ltr"></label>
      <label>${esc(tt("Timezone (IANA)", "ٹائم زون"))}
        <input id="p33a-tz" maxlength="64" value="Asia/Karachi" dir="ltr"></label>
      <label>${esc(tt("Duration minutes (10–240)", "دورانیہ"))}
        <input id="p33a-duration" inputmode="numeric" value="45" dir="ltr"></label>
      <label>${esc(tt("Mode", "طریقہ"))}
        <select id="p33a-mode"><option>online</option><option>phone</option>
        <option>in_person</option></select></label>
      <label>${esc(tt("Meeting link (https, optional)", "میٹنگ لنک"))}
        <input id="p33a-link" maxlength="500" dir="ltr"></label>
      <button type="button" data-iv-schedule>${esc(tt("Schedule", "طے کریں"))}</button>
      </div>
    <div class="card"><h3>${esc(tt("New contract record",
      "نیا معاہدہ ریکارڈ"))}</h3>
      <p class="fn-meta">${esc(tt(
        "Record only: no amounts, no document upload, no payment. Do not paste ID or bank details.",
        "صرف ریکارڈ؛ کوئی ادائیگی نہیں۔"))}</p>
      <label>${esc(tt("Subject user ID", "صارف ID"))}
        <input id="p33a-ct-subject" maxlength="64" dir="ltr"></label>
      <label>${esc(tt("Type", "قسم"))}
        <select id="p33a-ct-type"><option>tutor_agreement</option>
        <option>staff_employment</option><option>contractor</option>
        <option>institute_partner</option><option>other</option></select></label>
      <label>${esc(tt("Title", "عنوان"))}
        <input id="p33a-ct-title" maxlength="200"></label>
      <label>${esc(tt("Reference code (optional, no PII)", "حوالہ کوڈ"))}
        <input id="p33a-ct-ref" maxlength="64" dir="ltr"></label>
      <label>${esc(tt("Starts on", "آغاز"))}
        <input id="p33a-ct-start" type="date" dir="ltr"></label>
      <label>${esc(tt("Ends on (optional)", "اختتام"))}
        <input id="p33a-ct-end" type="date" dir="ltr"></label>
      <button type="button" data-ct-create>${esc(tt("Create draft", "مسودہ بنائیں"))}</button>
      </div>
    <div class="card"><h3>${esc(tt("Private HR note",
      "نجی HR نوٹ"))}</h3>
      <p class="fn-meta">${esc(tt(
        "Read by HR in the same scope only; edited by its author only; never shown to the candidate, tutor, finance or CEO.",
        "صرف اسی اسکوپ کے HR کے لیے۔"))}</p>
      <label>${esc(tt("Subject user ID", "صارف ID"))}
        <input id="p33a-note-subject" maxlength="64" dir="ltr"></label>
      <label>${esc(tt("Note", "نوٹ"))}
        <textarea id="p33a-note-body" maxlength="4000" rows="3"></textarea></label>
      <button type="button" data-note-create>${esc(tt("Add note", "نوٹ شامل کریں"))}</button>
      <button type="button" data-note-load>${esc(tt("Load notes for subject", "نوٹس دیکھیں"))}</button>
      </div>`;
  }

  async function mount(el) {
    el.innerHTML = `<div id="p33a-out"><p class="lead">${esc(tt(
      "Loading HR depth…", "لوڈ ہو رہا ہے…"))}</p></div>
      <p id="p33a-msg" role="status"></p>`;
    const out = el.querySelector("#p33a-out");
    const msg = el.querySelector("#p33a-msg");
    const show = (r) => { msg.textContent = JSON.stringify(r); };
    const fail = (e) => { msg.innerHTML = errHtml(e); };
    const val = (id) => out.querySelector(id)?.value?.trim() || "";
    const instId = () => val("#p33a-inst") || null;
    let notes = null;
    const load = async () => {
      try {
        const d = await rpc("tuvio_hr_depth_overview");
        let h = `<h2>${esc(tt("Interviews, contracts and private notes",
          "انٹرویو، معاہدے اور نجی نوٹس"))}</h2>` + overviewHtml(d);
        if (!d.aggregate_only) {
          const keepInst = out.querySelector("#p33a-inst")?.value || "";
          h += formsHtml();
          out.innerHTML = h;
          if (keepInst) out.querySelector("#p33a-inst").value = keepInst;
          const [iv, ct] = await Promise.all([
            rpc("tuvio_hr_interviews_list",
              { p_institute_id: instId(), p_limit: 50 }).catch((e) => ({ error: e.message, interviews: [] })),
            rpc("tuvio_hr_contracts_list",
              { p_institute_id: instId(), p_limit: 50 }).catch((e) => ({ error: e.message, contracts: [] }))]);
          out.innerHTML += (iv.error ? errHtml(new Error(iv.error)) : interviewsHtml(iv.interviews))
            + (ct.error ? errHtml(new Error(ct.error)) : contractsHtml(ct.contracts))
            + (notes ? notesHtml(notes) : "");
          wire();
          return;
        }
        out.innerHTML = h;
      } catch (e) {
        out.innerHTML = `<h2>${esc(tt("Interviews, contracts and private notes",
          "انٹرویو، معاہدے اور نجی نوٹس"))}</h2>
          <p class="note amber" role="alert"><b>${esc(tt(
            "This section is for HR-scope staff, institute HR members and admins (CEO sees aggregates). The server refused this account:",
            "سرور نے اس اکاؤنٹ کو رد کیا:"))}</b> ${esc(e.message)}</p>`;
      }
    };
    function wire() {
      const on = (sel, fn) => out.querySelectorAll(sel).forEach((b) =>
        b.addEventListener("click", async () => {
          try { await fn(b); } catch (e) { fail(e); }
        }));
      on("[data-iv-schedule]", async () => {
        show(await rpc("tuvio_hr_interview_schedule", {
          p_candidate_id: val("#p33a-candidate"),
          p_interviewer_id: val("#p33a-interviewer"),
          p_title: val("#p33a-title"),
          p_starts_at: zonedToUtc(val("#p33a-when"), val("#p33a-tz")),
          p_duration_minutes: Number(val("#p33a-duration")),
          p_timezone: val("#p33a-tz"), p_institute_id: instId(),
          p_mode: val("#p33a-mode"),
          p_meeting_link: val("#p33a-link") || null }));
        await load();
      });
      on("[data-iv-reschedule]", async (b) => {
        const when = window.prompt(tt("New date/time (YYYY-MM-DDTHH:MM):", "نیا وقت:"));
        if (!when) return;
        const reason = window.prompt(tt("Reason (required):", "وجہ:"));
        if (!reason) return;
        show(await rpc("tuvio_hr_interview_reschedule", {
          p_id: b.getAttribute("data-iv-reschedule"),
          p_starts_at: zonedToUtc(when, val("#p33a-tz") || "Asia/Karachi"),
          p_duration_minutes: Number(val("#p33a-duration")) || 45,
          p_timezone: val("#p33a-tz") || "Asia/Karachi", p_reason: reason }));
        await load();
      });
      on("[data-iv-cancel]", async (b) => {
        const reason = window.prompt(tt("Cancel reason (required):", "وجہ:"));
        if (!reason) return;
        show(await rpc("tuvio_hr_interview_cancel", {
          p_id: b.getAttribute("data-iv-cancel"), p_reason: reason }));
        await load();
      });
      on("[data-iv-complete]", async (b) => {
        const outcome = window.prompt(
          tt("Outcome: completed or no_show", "نتیجہ:"), "completed");
        if (!outcome) return;
        show(await rpc("tuvio_hr_interview_complete", {
          p_id: b.getAttribute("data-iv-complete"),
          p_outcome: outcome.trim(), p_outcome_note: null }));
        await load();
      });
      on("[data-ct-create]", async () => {
        show(await rpc("tuvio_hr_contract_create", {
          p_subject_id: val("#p33a-ct-subject"),
          p_contract_type: val("#p33a-ct-type"),
          p_title: val("#p33a-ct-title"),
          p_starts_on: val("#p33a-ct-start"),
          p_ends_on: val("#p33a-ct-end") || null,
          p_institute_id: instId(),
          p_reference_code: val("#p33a-ct-ref") || null }));
        await load();
      });
      on("[data-ct-transition]", async (b) => {
        const reason = window.prompt(tt("Reason (required):", "وجہ:"));
        if (!reason) return;
        show(await rpc("tuvio_hr_contract_transition", {
          p_id: b.getAttribute("data-ct-transition"),
          p_status: b.getAttribute("data-to"), p_reason: reason }));
        await load();
      });
      on("[data-note-create]", async () => {
        show(await rpc("tuvio_hr_note_create", {
          p_subject_id: val("#p33a-note-subject"),
          p_body: val("#p33a-note-body"), p_institute_id: instId(),
          p_interview_id: null, p_contract_id: null }));
        const d = await rpc("tuvio_hr_notes_list", {
          p_subject_id: val("#p33a-note-subject"),
          p_institute_id: instId(), p_limit: 50 });
        notes = d.notes; await load();
      });
      on("[data-note-load]", async () => {
        const d = await rpc("tuvio_hr_notes_list", {
          p_subject_id: val("#p33a-note-subject"),
          p_institute_id: instId(), p_limit: 50 });
        notes = d.notes; await load();
        const s = out.querySelector("#p33a-note-subject");
        if (s) s.value = d.subject_id || "";
      });
      on("[data-note-edit]", async (b) => {
        const body = window.prompt(tt("New note text:", "نیا نوٹ:"));
        if (!body) return;
        show(await rpc("tuvio_hr_note_edit", {
          p_id: b.getAttribute("data-note-edit"), p_body: body }));
        await load();
      });
      on("[data-note-delete]", async (b) => {
        show(await rpc("tuvio_hr_note_delete", {
          p_id: b.getAttribute("data-note-delete") }));
        notes = null; await load();
      });
    }
    await load();
  }

  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p33aWrapped) {
    window.TuvioFunctional.__p33aWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (page === "hr") {
        const main = document.querySelector("#fn-main");
        if (main && !main.querySelector("#p33a-section")) {
          const sec = document.createElement("section");
          sec.id = "p33a-section";
          main.appendChild(sec);
          try { await mount(sec); } catch (e) { sec.innerHTML = errHtml(e); }
        }
      }
    };
  }
  const api = { overviewHtml, interviewsHtml, contractsHtml, notesHtml,
    formsHtml, zonedToUtc, routes: ["hr"],
    rpcs: ["tuvio_hr_depth_overview", "tuvio_hr_interviews_list",
      "tuvio_hr_interview_schedule", "tuvio_hr_interview_reschedule",
      "tuvio_hr_interview_cancel", "tuvio_hr_interview_complete",
      "tuvio_hr_contracts_list", "tuvio_hr_contract_create",
      "tuvio_hr_contract_transition", "tuvio_hr_notes_list",
      "tuvio_hr_note_create", "tuvio_hr_note_edit", "tuvio_hr_note_delete"] };
  if (typeof window !== "undefined") window.LerestaPhase33A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
