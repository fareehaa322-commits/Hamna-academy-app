"use strict";
/* Phase 16A (2026-12-17): org team members + ownership transfer
   (migration 0058, closing Phase 11A remainders).
   UI only — permissions are enforced by the server RPCs:
     message applicant  = owner/manager/hr/recruiter
     accept applicant   = owner/manager/hr (recruiter: message +
                          shortlist + stage, not accept)
     shortlist/stage    = owner/manager/hr/recruiter (existing)
     coordinator/finance cannot message/accept/shortlist applicants.
   Ownership transfer: owner initiates to an email; a non-member must
   first accept the team invite, then accept the transfer; the old
   owner stays as a member (manager by default).
   - /institute/team       : team, invites, permissions, transfer.
   - /institute/applicants : org applicants message/shortlist/accept.
   Private routes: parent adds X-Robots-Tag noindex headers for both
   (same shape as /institute/orgs) and the script tag after phase15c.js
   at deploy time. Leresta independent marketplace; HAMNA separate/
   unlinked. Payments/home-tuition/verification-fee OFF. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : ""; } catch { return String(iso || ""); } };

  function explainError(e) {
    const m = String(e?.message || e || "");
    const map = [
      ["invite_acceptance_required", tt("Accept the team invite first (below), then accept the ownership transfer.",
        "پہلے ٹیم دعوت قبول کریں، پھر ملکیت کی منتقلی قبول کریں۔")],
      ["transfer_already_pending", tt("An ownership transfer is already pending. Cancel it before starting another.",
        "ایک منتقلی پہلے سے pending ہے۔ پہلے اسے منسوخ کریں۔")],
      ["recipient_already_owns_institute", tt("That person already owns an institute. One owned institute per account, so ownership cannot move to them.",
        "وہ شخص پہلے سے ایک ادارے کا مالک ہے۔")],
      ["only the current organisation owner", tt("Only the current owner can start or cancel an ownership transfer.",
        "صرف موجودہ مالک منتقلی شروع یا منسوخ کر سکتا ہے۔")],
      ["accept an applicant", tt("Accepting an applicant needs the owner, manager or HR role in this organisation.",
        "قبول کرنے کے لیے owner/manager/HR کردار چاہیے۔")],
      ["message this applicant", tt("Messaging applicants needs the owner, manager, HR or recruiter role in this organisation.",
        "پیغام کے لیے owner/manager/HR/recruiter کردار چاہیے۔")],
      ["transfer_stale", tt("The organisation owner changed since this offer, so it can no longer be accepted.",
        "مالک بدل چکا ہے، یہ پیشکش اب قبول نہیں ہو سکتی۔")]
    ];
    const hit = map.find(([k]) => m.includes(k));
    return hit ? `${hit[1]} (${m})` : m;
  }
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(explainError(e))}</p>`;
  const okHtml = (msg) => `<p class="note" role="status"><b>${esc(msg)}</b></p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const card = (inner) => `<article class="card">${inner}</article>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };
  const roleLabel = (r) => esc({
    owner: tt("Owner", "مالک"), manager: tt("Manager (org admin)", "Manager (org admin)"),
    hr: "HR", recruiter: tt("Recruiter", "Recruiter"),
    coordinator: "Coordinator", finance: tt("Finance", "Finance"), admin: "Admin"
  }[r] || r || "—");

  async function loadContexts() {
    const ctx = await rpc("tuvio_org_contexts", {});
    const contexts = ctx?.contexts || [];
    const activeId = ctx?.active_institute_id
      || contexts.find((c) => c.is_owner)?.institute_id
      || contexts[0]?.institute_id || null;
    return { contexts, invites: ctx?.pending_invites || [], activeId };
  }
  const orgPicker = (contexts, activeId) => contexts.length > 1
    ? `<label>${esc(tt("Organisation", "ادارہ"))}
        <select data-p16-org>${contexts.map((c) =>
          `<option value="${esc(c.institute_id)}" ${c.institute_id === activeId ? "selected" : ""}>${esc(c.name)} — ${roleLabel(c.role)}</option>`).join("")}
        </select></label>` : "";

  /* ---------- /institute/team ---------- */
  async function mountTeam(el, chosenId) {
    if (needLogin(el)) return;
    let data;
    try { data = await loadContexts(); } catch (e) { el.innerHTML = errHtml(e); return; }
    const instituteId = chosenId || data.activeId;
    let team = null, transfers = [];
    if (instituteId) {
      try {
        team = await rpc("tuvio_org_team", { p_institute_id: instituteId });
        transfers = await rpc("tuvio_org_transfer_list", { p_institute_id: instituteId });
      } catch (e) { el.innerHTML = errHtml(e); return; }
    }
    const myTransfers = await rpc("tuvio_org_transfer_list", {}).catch(() => []);
    const incoming = (myTransfers || []).filter((x) => x.i_am_recipient && x.status === "pending");
    const p = team?.permissions || {};
    const permRow = (label, yes) => `<p>${yes ? "✓" : "✗"} ${esc(label)}</p>`;

    el.innerHTML = `
      <p class="note">${esc(tt("Team roles decide who can work with applicants: owner, manager, HR and recruiter can message and shortlist; only owner, manager and HR can accept an applicant (that closes the job and schedules the lesson). Coordinator and finance cannot message or accept applicants. These rules are enforced by the server, not just hidden here.",
        "ٹیم کردار طے کرتے ہیں کہ کون درخواست گزاروں سے کام کر سکتا ہے۔ یہ اصول سرور پر لاگو ہیں۔"))}</p>
      <div data-p16-result aria-live="polite"></div>
      ${data.invites.length ? card(`<h3>${esc(tt("Team invites for you", "آپ کے لیے ٹیم دعوتیں"))}</h3>
        ${data.invites.map((inv) => `<div class="list-card"><b>${esc(inv.institute_name)}</b>
          <span class="badge">${roleLabel(inv.member_role)}</span>
          <p class="fn-meta">${esc(tt("expires", "ختم"))} ${esc(when(inv.expires_at))}</p>
          <button class="btn btn-primary btn-sm" type="button" data-p16-accept-invite="${esc(inv.member_id)}">${esc(tt("Accept invite", "دعوت قبول کریں"))}</button></div>`).join("")}`) : ""}
      ${incoming.length ? card(`<h3>${esc(tt("Ownership transfer offered to you", "آپ کو ملکیت کی منتقلی کی پیشکش"))}</h3>
        ${incoming.map((x) => `<div class="list-card"><b>${esc(x.institute_name)}</b>
          <p class="fn-meta">${esc(tt("from", "از"))} ${esc(x.from_owner_name || "")}
          · ${esc(tt("they stay as", "وہ رہیں گے بطور"))} ${roleLabel(x.old_owner_role_after)}
          · ${esc(tt("expires", "ختم"))} ${esc(when(x.expires_at))}
          ${x.recipient_is_active_member ? "" : `· <b>${esc(tt("accept the team invite first, then this transfer", "پہلے ٹیم دعوت، پھر منتقلی قبول کریں"))}</b>`}</p>
          <button class="btn btn-primary btn-sm" type="button" data-p16-transfer-accept="${esc(x.transfer_id)}">${esc(tt("Accept ownership", "ملکیت قبول کریں"))}</button>
          <button class="btn btn-ghost btn-sm" type="button" data-p16-transfer-decline="${esc(x.transfer_id)}">${esc(tt("Decline", "انکار کریں"))}</button></div>`).join("")}`) : ""}
      ${!team ? `<p class="lead">${esc(tt("You are not a member of any organisation yet. Create an institute or accept a team invite above.",
          "آپ ابھی کسی ادارے کے رکن نہیں۔"))}</p>` : `
      ${orgPicker(data.contexts, instituteId)}
      ${card(`<h3>${esc(team.institute_name)}</h3>
        <p class="fn-meta">${esc(tt("Owner", "مالک"))}: ${esc(team.owner_name || "—")}
        · ${esc(tt("your role", "آپ کا کردار"))}: ${roleLabel(team.my_role)}</p>
        ${permRow(tt("Message applicants", "درخواست گزاروں کو پیغام"), p.message_applicant)}
        ${permRow(tt("Shortlist applicants", "Shortlist"), p.shortlist)}
        ${permRow(tt("Accept applicants", "درخواست گزار قبول کریں"), p.accept_applicant)}
        ${permRow(tt("Manage team members", "ٹیم ارکان کا انتظام"), p.manage_members)}
        <p><a class="btn btn-primary btn-sm" href="/institute/applicants">${esc(tt("See applicants", "درخواست گزار دیکھیں"))}</a></p>`)}
      ${card(`<h3>${esc(tt("Team members", "ٹیم ارکان"))}</h3>
        ${(team.members || []).map((m) => `<div class="list-card">
          <b>${esc(m.display_name || m.invited_email || tt("Invited member", "مدعو رکن"))}</b>
          <span class="badge">${roleLabel(m.member_role)}</span>
          <span class="badge">${esc(m.status === "active" ? tt("active", "فعال") : tt("invite pending", "دعوت pending"))}</span>
          ${m.invited_email && m.display_name ? `<p class="fn-meta">${esc(m.invited_email)}</p>` : ""}
          ${p.manage_members && m.status !== "revoked"
            ? `<button class="btn btn-ghost btn-sm" type="button" data-p16-revoke="${esc(m.member_id)}">${esc(tt("Remove", "ہٹائیں"))}</button>` : ""}
        </div>`).join("") || `<p class="lead">${esc(tt("No team members yet — the owner works alone.", "ابھی کوئی ٹیم رکن نہیں۔"))}</p>`}
        ${p.manage_members ? `<div class="form-grid">
          <label>${esc(tt("Invite by email", "ای میل سے دعوت"))}
            <input type="email" data-p16-invite-email maxlength="200"></label>
          <label>${esc(tt("Role", "کردار"))}
            <select data-p16-invite-role>
              <option value="manager">${roleLabel("manager")}</option>
              <option value="hr">HR</option>
              <option value="recruiter" selected>${roleLabel("recruiter")}</option>
              <option value="coordinator">Coordinator</option>
              <option value="finance">${roleLabel("finance")}</option>
            </select></label>
        </div>
        <p class="fn-meta">${esc(tt("The invite is recorded for 14 days and accepted in-app by that email. Email sending is not live yet, so tell the person to sign in with that email and open this page.",
          "دعوت 14 دن کے لیے درج ہوگی؛ ای میل بھیجنا ابھی live نہیں۔"))}</p>
        <button class="btn btn-primary btn-sm" type="button" data-p16-invite>${esc(tt("Send invite", "دعوت بھیجیں"))}</button>` : ""}`)}
      ${card(`<h3>${esc(tt("Ownership transfer", "ملکیت کی منتقلی"))}</h3>
        ${team.pending_transfer ? `<p>${esc(tt("Transfer pending", "منتقلی pending"))}
          ${team.pending_transfer.to_email ? `→ ${esc(team.pending_transfer.to_email)}` : ""}
          · ${esc(tt("you stay as", "آپ رہیں گے بطور"))} ${roleLabel(team.pending_transfer.old_owner_role_after)}
          · ${esc(tt("expires", "ختم"))} ${esc(when(team.pending_transfer.expires_at))}</p>
          ${team.is_owner ? `<button class="btn btn-ghost btn-sm" type="button" data-p16-transfer-cancel="${esc(team.pending_transfer.transfer_id)}">${esc(tt("Cancel transfer", "منتقلی منسوخ کریں"))}</button>` : ""}`
        : team.is_owner ? `<p class="fn-meta">${esc(tt("Only you, the current owner, can start a transfer. If the person is not a team member yet, a team invite is created and they must accept that first, then accept the transfer. You stay on as a team member with the role you choose. A person who already owns an institute cannot receive another one.",
            "صرف موجودہ مالک منتقلی شروع کر سکتا ہے۔"))}</p>
          <div class="form-grid">
            <label>${esc(tt("New owner's email", "نئے مالک کی ای میل"))}
              <input type="email" data-p16-transfer-email maxlength="200"></label>
            <label>${esc(tt("Your role after transfer", "منتقلی کے بعد آپ کا کردار"))}
              <select data-p16-transfer-role>
                <option value="manager" selected>${roleLabel("manager")}</option>
                <option value="hr">HR</option>
                <option value="recruiter">${roleLabel("recruiter")}</option>
                <option value="coordinator">Coordinator</option>
                <option value="finance">${roleLabel("finance")}</option>
              </select></label>
          </div>
          <button class="btn btn-primary btn-sm" type="button" data-p16-transfer-start>${esc(tt("Start ownership transfer", "ملکیت کی منتقلی شروع کریں"))}</button>`
        : `<p class="fn-meta">${esc(tt("Only the current owner can start an ownership transfer.", "صرف موجودہ مالک منتقلی شروع کر سکتا ہے۔"))}</p>`}
        ${(transfers || []).length ? `<h4>${esc(tt("Transfer history", "منتقلی کی تاریخ"))}</h4>
          ${transfers.map((x) => `<p><span class="badge">${esc(x.status)}</span>
            ${esc(x.from_owner_name || "")} → ${esc(x.to_email || "—")}
            <span class="fn-meta">${esc(when(x.created_at))}</span></p>`).join("")}` : ""}`)}
      `}`;
    const result = el.querySelector("[data-p16-result]");
    const rerun = (msg) => { if (msg) result.innerHTML = okHtml(msg); mountTeam(el, instituteId); };
    el.querySelector("[data-p16-org]")?.addEventListener("change", async (ev) => {
      try { await rpc("tuvio_set_active_org", { p_institute_id: ev.target.value }); } catch { /* picker still works */ }
      mountTeam(el, ev.target.value);
    });
    el.querySelectorAll("[data-p16-accept-invite]").forEach((b) =>
      b.addEventListener("click", async () => {
        try {
          await rpc("tuvio_accept_recruiter_invite", { p_member_id: b.dataset.p16AcceptInvite });
          rerun(tt("Invite accepted — you are now a team member.", "دعوت قبول — آپ ٹیم رکن ہیں۔"));
        } catch (e) { result.innerHTML = errHtml(e); }
      }));
    const respond = async (id, accept) => {
      if (accept && !confirm(tt("Accept ownership of this organisation? The current owner stays as a team member.",
        "اس ادارے کی ملکیت قبول کریں؟"))) return;
      try {
        const r = await rpc("tuvio_org_transfer_respond", { p_transfer_id: id, p_accept: accept });
        rerun(r.status === "accepted" ? tt("You are now the owner.", "اب آپ مالک ہیں۔")
          : r.status === "expired" ? tt("That transfer had already expired.", "منتقلی ختم ہو چکی تھی۔")
          : tt("Transfer declined.", "منتقلی سے انکار کر دیا۔"));
      } catch (e) { result.innerHTML = errHtml(e); }
    };
    el.querySelectorAll("[data-p16-transfer-accept]").forEach((b) =>
      b.addEventListener("click", () => respond(b.dataset.p16TransferAccept, true)));
    el.querySelectorAll("[data-p16-transfer-decline]").forEach((b) =>
      b.addEventListener("click", () => respond(b.dataset.p16TransferDecline, false)));
    el.querySelector("[data-p16-invite]")?.addEventListener("click", async () => {
      const email = el.querySelector("[data-p16-invite-email]")?.value?.trim();
      const role = el.querySelector("[data-p16-invite-role]")?.value;
      if (!email) { result.innerHTML = errHtml(new Error(tt("Enter an email first.", "پہلے ای میل لکھیں۔"))); return; }
      try {
        await rpc("tuvio_invite_org_member", { p_institute_id: instituteId, p_email: email, p_role: role });
        rerun(tt("Invite recorded. Ask them to sign in with that email and open this page.",
          "دعوت درج ہو گئی۔"));
      } catch (e) { result.innerHTML = errHtml(e); }
    });
    el.querySelectorAll("[data-p16-revoke]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm(tt("Remove this team member? Their access ends immediately.", "اس رکن کو ہٹائیں؟"))) return;
        try {
          await rpc("tuvio_revoke_recruiter", { p_member_id: b.dataset.p16Revoke });
          rerun(tt("Member removed.", "رکن ہٹا دیا گیا۔"));
        } catch (e) { result.innerHTML = errHtml(e); }
      }));
    el.querySelector("[data-p16-transfer-start]")?.addEventListener("click", async () => {
      const email = el.querySelector("[data-p16-transfer-email]")?.value?.trim();
      const roleAfter = el.querySelector("[data-p16-transfer-role]")?.value;
      if (!email) { result.innerHTML = errHtml(new Error(tt("Enter the new owner's email first.", "پہلے ای میل لکھیں۔"))); return; }
      if (!confirm(tt("Start ownership transfer to this email? Nothing changes until they accept.",
        "منتقلی شروع کریں؟ قبول کرنے تک کچھ نہیں بدلے گا۔"))) return;
      try {
        const r = await rpc("tuvio_org_transfer_initiate",
          { p_institute_id: instituteId, p_email: email, p_old_owner_role_after: roleAfter });
        rerun(r.recipient_is_active_member
          ? tt("Transfer offered. They can accept it on this page.", "منتقلی کی پیشکش ہو گئی۔")
          : tt("Transfer offered and a team invite created. They must accept the invite first, then the transfer.",
              "منتقلی اور ٹیم دعوت درج ہو گئی۔"));
      } catch (e) { result.innerHTML = errHtml(e); }
    });
    el.querySelector("[data-p16-transfer-cancel]")?.addEventListener("click", async (ev) => {
      if (!confirm(tt("Cancel the pending ownership transfer?", "منتقلی منسوخ کریں؟"))) return;
      try {
        await rpc("tuvio_org_transfer_cancel", { p_transfer_id: ev.target.dataset.p16TransferCancel });
        rerun(tt("Transfer cancelled. You remain the owner.", "منتقلی منسوخ — آپ مالک ہیں۔"));
      } catch (e) { result.innerHTML = errHtml(e); }
    });
  }

  /* ---------- /institute/applicants ---------- */
  async function mountApplicants(el, chosenId) {
    if (needLogin(el)) return;
    let data;
    try { data = await loadContexts(); } catch (e) { el.innerHTML = errHtml(e); return; }
    const instituteId = chosenId || data.activeId;
    if (!instituteId) {
      el.innerHTML = `<p class="lead">${esc(tt("You are not a member of any organisation yet.",
        "آپ ابھی کسی ادارے کے رکن نہیں۔"))} <a href="/institute/team">${esc(tt("Team page", "ٹیم صفحہ"))}</a></p>`;
      return;
    }
    let team, board;
    try {
      team = await rpc("tuvio_org_team", { p_institute_id: instituteId });
      board = await rpc("tuvio_org_board", { p_institute_id: instituteId });
    } catch (e) { el.innerHTML = errHtml(e); return; }
    const p = team.permissions || {};
    const reqs = Object.fromEntries((board.requirements || []).map((r) => [r.id, r]));
    const offers = board.offers || [];
    let names = {};
    try {
      const ids = [...new Set(offers.map((o) => o.tutor_id))];
      if (ids.length) {
        const rows = unwrap(await db().from("tuvio_profiles")
          .select("id,display_name").in("id", ids));
        names = Object.fromEntries((rows || []).map((r) => [r.id, r.display_name]));
      }
    } catch { names = {}; }

    el.innerHTML = `
      <p class="note">${esc(tt("Applicants to your organisation's jobs. Your role: ", "آپ کا کردار: "))}${roleLabel(team.my_role)}.
      ${p.message_applicant ? esc(tt("You can message and shortlist applicants.", "آپ پیغام اور shortlist کر سکتے ہیں۔"))
        : esc(tt("Your role cannot message or shortlist applicants.", "آپ کا کردار پیغام/shortlist نہیں کر سکتا۔"))}
      ${p.accept_applicant ? esc(tt("You can accept an applicant — that closes the job and schedules the lesson. No payment is taken (payments are off).",
          "آپ درخواست گزار قبول کر سکتے ہیں۔ ادائیگی بند ہے۔"))
        : esc(tt("Accepting needs owner, manager or HR.", "قبول کرنے کے لیے owner/manager/HR چاہیے۔"))}</p>
      <div data-p16-result aria-live="polite"></div>
      ${orgPicker(data.contexts, instituteId)}
      ${offers.length ? offers.map((o) => {
        const r = reqs[o.requirement_id] || {};
        const open = o.status === "submitted";
        return `<div class="list-card">
          <b>${esc(names[o.tutor_id] || tt("Applicant", "درخواست گزار"))}</b>
          <span class="badge">${esc(o.status)}</span>
          <span class="badge">${esc(o.hiring_stage || "applied")}</span>
          ${o.shortlisted_at ? `<span class="badge">${esc(tt("shortlisted", "shortlisted"))}</span>` : ""}
          <p class="fn-meta">${esc(r.subject_text || "")} · ${esc(o.currency || "")} ${esc(o.rate ?? "—")}
          · ${esc(o.lesson_minutes || 60)} ${esc(tt("minutes", "منٹ"))}
          ${o.message ? `· ${esc(o.message)}` : ""}</p>
          ${p.message_applicant && ["submitted", "accepted"].includes(o.status) ? `
            <label>${esc(tt("Message applicant", "درخواست گزار کو پیغام"))}
              <textarea data-p16-msg="${esc(o.id)}" maxlength="4000" rows="2"></textarea></label>
            <button class="btn btn-primary btn-sm" type="button" data-p16-send="${esc(o.id)}">${esc(tt("Send message", "پیغام بھیجیں"))}</button>
            <a class="btn btn-ghost btn-sm" href="/messages">${esc(tt("Open messages", "پیغامات کھولیں"))}</a>` : ""}
          ${p.shortlist && open ? `<button class="btn btn-ghost btn-sm" type="button"
            data-p16-shortlist="${esc(o.id)}" data-on="${o.shortlisted_at ? "1" : ""}">${
            o.shortlisted_at ? esc(tt("Remove shortlist", "Shortlist ہٹائیں"))
                             : esc(tt("Shortlist", "Shortlist کریں"))}</button>` : ""}
          ${p.accept_applicant && open && r.status === "open" ? `
            <label>${esc(tt("Lesson date & time (your local)", "کلاس کی تاریخ اور وقت"))}
              <input type="datetime-local" data-p16-at="${esc(o.id)}"></label>
            <button class="btn btn-primary btn-sm" type="button" data-p16-accept="${esc(o.id)}"
              data-minutes="${esc(o.lesson_minutes || 60)}">${esc(tt("Accept applicant", "درخواست گزار قبول کریں"))}</button>` : ""}
        </div>`;
      }).join("") : `<p class="lead">${esc(tt("No applicants yet for this organisation's jobs.",
          "ابھی کوئی درخواست گزار نہیں۔"))}</p>`}`;
    const result = el.querySelector("[data-p16-result]");
    const rerun = (msg) => { result.innerHTML = okHtml(msg); mountApplicants(el, instituteId); };
    el.querySelector("[data-p16-org]")?.addEventListener("change", async (ev) => {
      try { await rpc("tuvio_set_active_org", { p_institute_id: ev.target.value }); } catch { /* picker still works */ }
      mountApplicants(el, ev.target.value);
    });
    el.querySelectorAll("[data-p16-send]").forEach((b) =>
      b.addEventListener("click", async () => {
        const body = el.querySelector(`[data-p16-msg="${b.dataset.p16Send}"]`)?.value?.trim();
        if (!body) { result.innerHTML = errHtml(new Error(tt("Write a message first.", "پہلے پیغام لکھیں۔"))); return; }
        try {
          await rpc("tuvio_message_offer_tutor", { p_offer_id: b.dataset.p16Send, p_body: body });
          rerun(tt("Message sent to the applicant. Replies appear in Messages.",
            "پیغام بھیج دیا گیا۔"));
        } catch (e) { result.innerHTML = errHtml(e); }
      }));
    el.querySelectorAll("[data-p16-shortlist]").forEach((b) =>
      b.addEventListener("click", async () => {
        try {
          await rpc("tuvio_shortlist_offer",
            { p_offer_id: b.dataset.p16Shortlist, p_shortlist: !b.dataset.on });
          rerun(tt("Shortlist updated.", "Shortlist اپ ڈیٹ ہو گئی۔"));
        } catch (e) { result.innerHTML = errHtml(e); }
      }));
    el.querySelectorAll("[data-p16-accept]").forEach((b) =>
      b.addEventListener("click", async () => {
        const at = el.querySelector(`[data-p16-at="${b.dataset.p16Accept}"]`)?.value;
        if (!at) { result.innerHTML = errHtml(new Error(tt("Choose the lesson date/time first.", "پہلے تاریخ/وقت چنیں۔"))); return; }
        if (!confirm(tt("Accept this applicant? The job closes, other applicants are declined, and the lesson is scheduled. No payment is taken.",
          "اس درخواست گزار کو قبول کریں؟"))) return;
        try {
          await rpc("tuvio_accept_offer", {
            p_offer_id: b.dataset.p16Accept,
            p_starts_at: new Date(at).toISOString(),
            p_lesson_minutes: Number(b.dataset.minutes || 60) });
          rerun(tt("Applicant accepted — lesson scheduled, job closed. No payment taken.",
            "قبول — کلاس شیڈول ہو گئی۔ ادائیگی نہیں لی گئی۔"));
        } catch (e) { result.innerHTML = errHtml(e); }
      }));
  }

  const P16 = {
    "institute/team": [tt("Organisation team", "ادارے کی ٹیم"),
      tt("Team members, roles, invites and ownership transfer.", "ٹیم ارکان، کردار اور ملکیت کی منتقلی۔"),
      (el) => mountTeam(el)],
    "institute/applicants": [tt("Organisation applicants", "ادارے کے درخواست گزار"),
      tt("Message, shortlist and accept applicants by team role.", "کردار کے مطابق پیغام، shortlist اور قبول۔"),
      (el) => mountApplicants(el)]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P16).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p16Wrapped) {
    window.TuvioFunctional.__p16Wrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P16[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P16[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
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
    if (["institute", "learner", "guardian", "tutor"].includes(state().profile?.role)) {
      add("institute/team", tt("Organisation team", "ادارے کی ٹیم"));
      add("institute/applicants", tt("Applicants", "درخواست گزار"));
    }
  }
  function tick() { navAdditions(); }
  new MutationObserver(() => { clearTimeout(window.__p16T); window.__p16T = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P16[startPage]) render(false);
  window.LerestaPhase16A = { routes: Object.keys(P16), explainError,
    rpcs: ["tuvio_org_contexts", "tuvio_set_active_org", "tuvio_org_team",
      "tuvio_org_board", "tuvio_invite_org_member", "tuvio_revoke_recruiter",
      "tuvio_accept_recruiter_invite", "tuvio_message_offer_tutor",
      "tuvio_shortlist_offer", "tuvio_accept_offer",
      "tuvio_org_transfer_initiate", "tuvio_org_transfer_respond",
      "tuvio_org_transfer_cancel", "tuvio_org_transfer_list"] };
})();
