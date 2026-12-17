"use strict";
/* Phase 11A (2026-12-17): multiple org memberships + context
   switching + tenant-scoped organisation board (migration 0031).
   A user can own one institute and be an active member of others;
   the active organisation is stored server-side
   (tuvio_set_active_org) and every board/job/applicant/note/member
   read is scoped to that one institute by RLS + RPC checks.
   Payments OFF, home tuition OFF, verification fee OFF — contact
   unlock / hiring packages stay record-only elsewhere. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const when = (iso) => { try { return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }); } catch { return ""; } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };
  const card = (inner) => `<article class="card">${inner}</article>`;
  const LS_KEY = "leresta-active-org";
  const STAGES = ["applied", "shortlisted", "interview", "hired", "declined"];
  const TEAM_ROLES = ["recruiter", "manager", "hr", "coordinator", "finance"];
  const canJobs = (role) => ["owner", "manager", "hr", "recruiter"].includes(role);
  const canMembers = (role) => ["owner", "manager"].includes(role);

  let ctxCache = null; // {userId, data}
  async function loadContexts(force) {
    const uid = state().user?.id;
    if (!uid) return null;
    if (!force && ctxCache && ctxCache.userId === uid) return ctxCache.data;
    const data = await rpc("tuvio_org_contexts", {});
    ctxCache = { userId: uid, data };
    return data;
  }
  function activeId(data) {
    const contexts = data?.contexts || [];
    const wanted = data?.active_institute_id || localStorage.getItem(LS_KEY);
    if (wanted && contexts.some((c) => c.institute_id === wanted)) return wanted;
    return contexts[0]?.institute_id || null;
  }
  async function switchOrg(instituteId) {
    await rpc("tuvio_set_active_org", { p_institute_id: instituteId });
    localStorage.setItem(LS_KEY, instituteId);
    await loadContexts(true);
  }
  const switcherHtml = (data, current) => {
    const contexts = data?.contexts || [];
    if (contexts.length < 2) return "";
    return `<form id="p11a-switch" class="card">
      <label>${esc(tt("Active organisation (everything below shows only this organisation)", "فعال ادارہ (نیچے سب کچھ صرف اسی ادارے کا ہے)"))}
      <select name="org">${contexts.map((c) =>
        `<option value="${esc(c.institute_id)}"${c.institute_id === current ? " selected" : ""}>${esc(c.name)} — ${esc(c.role)}${c.is_owner ? " (" + esc(tt("yours", "آپ کا")) + ")" : ""}</option>`).join("")}
      </select></label>
      <button class="btn btn-primary" type="submit">${esc(tt("Switch organisation", "ادارہ بدلیں"))}</button>
      <span aria-live="polite"></span></form>`;
  };
  const bindSwitcher = (el, rerender) => {
    el.querySelector("#p11a-switch")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const id = new FormData(ev.target).get("org");
      try { await switchOrg(String(id)); rerender(); }
      catch (e) { ev.target.querySelector("[aria-live]").innerHTML = errHtml(e); }
    });
  };
  const invitesHtml = (data) => {
    const invites = data?.pending_invites || [];
    if (!invites.length) return "";
    return `<h3>${esc(tt("Pending invitations for your email", "آپ کی ای میل کے لیے زیر التوا دعوتیں"))}</h3>` +
      invites.map((i) => card(`
        <p><b>${esc(i.institute_name)}</b> · ${esc(tt("role", "کردار"))}: ${esc(i.member_role)}
        ${i.expires_at ? " · " + esc(tt("expires", "ختم")) + " " + esc(when(i.expires_at)) : ""}</p>
        <button type="button" class="btn btn-primary" data-accept-invite="${esc(i.member_id)}">${esc(tt("Accept invitation", "دعوت قبول کریں"))}</button>
        <span aria-live="polite"></span>`)).join("");
  };
  const bindInvites = (el, rerender) => {
    el.querySelectorAll("[data-accept-invite]").forEach((b) =>
      b.addEventListener("click", async () => {
        try {
          await rpc("tuvio_accept_recruiter_invite", { p_member_id: b.dataset.acceptInvite });
          await loadContexts(true); rerender();
        } catch (e) { b.nextElementSibling.innerHTML = errHtml(e); }
      }));
  };

  /* ---------- /institute/orgs : my organisations ---------- */
  async function mountOrgs(el) {
    if (needLogin(el)) return;
    const data = await loadContexts(true);
    const contexts = data?.contexts || [];
    const current = activeId(data);
    el.innerHTML = switcherHtml(data, current) +
      (contexts.length ? contexts.map((c) => card(`
        <h3>${esc(c.name)} <span class="badge">${esc(c.role)}</span>
        ${c.institute_id === current ? `<span class="badge">${esc(tt("active", "فعال"))}</span>` : ""}
        ${c.is_owner ? `<span class="badge">${esc(tt("your institute", "آپ کا ادارہ"))}</span>` : ""}</h3>
        <p>${esc(c.org_type || "")} · ${esc(c.approval_status || "")}${c.city ? " · " + esc(c.city) : ""}${c.country_code ? ", " + esc(c.country_code) : ""}</p>
        <p>${esc(tt("Jobs", "کام"))}: <b>${esc(c.jobs)}</b> ·
           ${esc(tt("Applicants", "درخواست گزار"))}: <b>${esc(c.applicants)}</b> ·
           ${esc(tt("Team members", "ٹیم ممبر"))}: <b>${esc(c.members)}</b></p>
        <p><button type="button" class="btn" data-open-org="${esc(c.institute_id)}">${esc(tt("Open this organisation's board", "اس ادارے کا بورڈ کھولیں"))}</button>
        ${c.is_owner ? "" : `<button type="button" class="btn" data-leave-org="${esc(c.institute_id)}">${esc(tt("Leave organisation", "ادارہ چھوڑیں"))}</button>`}
        <span aria-live="polite"></span></p>`)).join("")
      : `<p class="note">${esc(tt("You do not belong to any organisation yet. Create an institute listing, or accept an invitation sent to your email.", "آپ ابھی کسی ادارے کے ممبر نہیں۔ ادارے کی فہرست بنائیں یا اپنی ای میل پر آئی دعوت قبول کریں۔"))}
         <a href="/institute/listing">${esc(tt("Institute listing", "ادارے کی فہرست"))}</a></p>`) +
      invitesHtml(data) +
      `<p class="note">${esc(tt("Isolation: jobs, applicants, private notes and team lists of one organisation are never shown inside another. Switching changes the active organisation on the server, not just on this device.", "علیحدگی: ایک ادارے کے کام، درخواست گزار، نجی نوٹ اور ٹیم دوسرے ادارے میں کبھی نہیں دکھتے۔ تبدیلی سرور پر محفوظ ہوتی ہے۔"))}</p>`;
    bindSwitcher(el, () => mountOrgs(el));
    bindInvites(el, () => mountOrgs(el));
    el.querySelectorAll("[data-open-org]").forEach((b) =>
      b.addEventListener("click", async () => {
        try { await switchOrg(b.dataset.openOrg); location.href = "/institute/org-board"; }
        catch (e) { b.nextElementSibling.innerHTML = errHtml(e); }
      }));
    el.querySelectorAll("[data-leave-org]").forEach((b) =>
      b.addEventListener("click", async () => {
        if (!confirm(tt("Leave this organisation? You will lose access to its jobs and applicants.", "یہ ادارہ چھوڑیں؟ اس کے کاموں تک رسائی ختم ہو جائے گی۔"))) return;
        try {
          await rpc("tuvio_leave_org", { p_institute_id: b.dataset.leaveOrg });
          if (localStorage.getItem(LS_KEY) === b.dataset.leaveOrg) localStorage.removeItem(LS_KEY);
          await loadContexts(true); mountOrgs(el);
        } catch (e) { b.nextElementSibling.innerHTML = errHtml(e); }
      }));
  }

  /* ---------- /institute/org-board : one org, tenant-scoped ---------- */
  async function mountBoard(el) {
    if (needLogin(el)) return;
    const data = await loadContexts(true);
    const current = activeId(data);
    if (!current) {
      el.innerHTML = `<p class="note">${esc(tt("No organisation yet.", "ابھی کوئی ادارہ نہیں۔"))}
        <a href="/institute/orgs">${esc(tt("My organisations", "میرے ادارے"))}</a></p>` + invitesHtml(data);
      bindInvites(el, () => mountBoard(el));
      return;
    }
    const board = await rpc("tuvio_org_board", { p_institute_id: current });
    const role = board.role;
    const offersByReq = {};
    (board.offers || []).forEach((o) => { (offersByReq[o.requirement_id] ||= []).push(o); });
    const notesByOffer = {};
    (board.notes || []).forEach((n) => { (notesByOffer[n.offer_id] ||= []).push(n); });
    const intByOffer = {};
    (board.interviews || []).forEach((i) => { (intByOffer[i.offer_id] ||= []).push(i); });

    el.innerHTML = switcherHtml(data, current) + card(`
      <h3>${esc(board.institute?.name || "")} <span class="badge">${esc(role)}</span>
      <span class="badge">${esc(board.institute?.approval_status || "")}</span></h3>
      <p>${esc(tt("This board shows only this organisation's jobs, applicants, notes and team.", "یہ بورڈ صرف اسی ادارے کے کام، درخواست گزار، نوٹ اور ٹیم دکھاتا ہے۔"))}
      ${canJobs(role) ? "" : esc(tt("Your role can view but not change hiring stages.", "آپ کا کردار دیکھ سکتا ہے، مرحلہ نہیں بدل سکتا۔"))}</p>`) +
      (canJobs(role) ? `<form id="p11a-job" class="card">
        <h3>${esc(tt("Post a job for this organisation (online only)", "اس ادارے کے لیے کام شائع کریں (صرف آن لائن)"))}</h3>
        <label>${esc(tt("Subject", "مضمون"))} *<input name="subject" required maxlength="200"></label>
        <label>${esc(tt("Level", "درجہ"))}<input name="level" maxlength="60"></label>
        <label>${esc(tt("Description (private — approved tutors only)", "تفصیل (نجی)"))}
          <textarea name="goals" maxlength="4000"></textarea></label>
        <label>${esc(tt("Budget from", "بجٹ از"))}<input name="bmin" type="number" min="0" step="any"></label>
        <label>${esc(tt("Budget to", "بجٹ تک"))}<input name="bmax" type="number" min="0" step="any"></label>
        <label>${esc(tt("Currency", "کرنسی"))}<input name="currency" value="USD" maxlength="3"></label>
        <label>${esc(tt("Status", "حالت"))}<select name="status">
          <option value="open">${esc(tt("Open", "کھلا"))}</option>
          <option value="draft">${esc(tt("Draft", "مسودہ"))}</option></select></label>
        <button class="btn btn-primary" type="submit">${esc(tt("Post job", "کام شائع کریں"))}</button>
        <div aria-live="polite"></div></form>` : "") +
      `<h3>${esc(tt("Jobs & applicants", "کام اور درخواست گزار"))}</h3>` +
      ((board.requirements || []).length ? board.requirements.map((r) => card(`
        <h4>${esc(r.subject_text)} <span class="badge">${esc(r.status)}</span></h4>
        <p>${esc(r.level || "")} · ${esc(r.budget_min ?? "")}–${esc(r.budget_max ?? "")} ${esc(r.currency || "")}/${esc(r.budget_period || "hour")} · ${esc(when(r.created_at))}</p>
        ${(offersByReq[r.id] || []).length ? offersByReq[r.id].map((o) => `
          <div class="card" style="margin:10px 0">
            <p><b>${esc(o.currency || "")} ${esc(o.rate ?? "")}</b>
            <span class="badge">${esc(o.hiring_stage || "applied")}</span>
            <span class="badge">${esc(o.status)}</span></p>
            <p>${esc(o.message || "")}</p>
            ${(notesByOffer[o.id] || []).map((n) =>
              `<p class="note">${esc(tt("Private note", "نجی نوٹ"))}: ${esc(n.note)} <small>${esc(when(n.created_at))}</small></p>`).join("")}
            ${(intByOffer[o.id] || []).map((i) =>
              `<p>${esc(tt("Interview", "انٹرویو"))}: ${esc(when(i.scheduled_at))} · ${esc(i.duration_minutes)} ${esc(tt("minutes", "منٹ"))} <span class="badge">${esc(i.status)}</span></p>`).join("")}
            ${canJobs(role) ? `<form data-stage="${esc(o.id)}">
              <label>${esc(tt("Hiring stage", "مرحلہ"))}<select name="stage">
                ${STAGES.map((s) => `<option value="${s}"${s === (o.hiring_stage || "applied") ? " selected" : ""}>${s}</option>`).join("")}
              </select></label>
              <label>${esc(tt("Private note (this organisation only)", "نجی نوٹ (صرف یہ ادارہ)"))}
                <input name="note" maxlength="2000"></label>
              <button class="btn btn-primary" type="submit">${esc(tt("Save stage", "مرحلہ محفوظ کریں"))}</button>
              <span aria-live="polite"></span></form>
            <form data-interview="${esc(o.id)}">
              <label>${esc(tt("Interview date & time", "انٹرویو وقت"))} *
                <input name="when" type="datetime-local" required></label>
              <label>${esc(tt("Minutes", "منٹ"))}<input name="mins" type="number" min="10" max="240" value="30"></label>
              <label>${esc(tt("Meeting link (https, private)", "میٹنگ لنک"))}
                <input name="link" type="url" placeholder="https://"></label>
              <button class="btn" type="submit">${esc(tt("Schedule interview", "انٹرویو مقرر کریں"))}</button>
              <span aria-live="polite"></span></form>` : ""}
          </div>`).join("")
        : `<p>${esc(tt("No applicants yet.", "ابھی کوئی درخواست گزار نہیں۔"))}</p>`}`)).join("")
      : `<p class="note">${esc(tt("No jobs in this organisation yet.", "اس ادارے میں ابھی کوئی کام نہیں۔"))}</p>`) +
      `<h3>${esc(tt("Team", "ٹیم"))}</h3>` +
      ((board.members || []).length ? board.members.map((m) => card(`
        <p>${esc(m.invited_email || tt("(email hidden for your role)", "(ای میل آپ کے کردار کے لیے پوشیدہ)"))}
        · ${esc(m.member_role)} <span class="badge">${esc(m.status)}</span>
        ${m.status === "invited" && m.expires_at ? " · " + esc(tt("invite expires", "دعوت ختم")) + " " + esc(when(m.expires_at)) : ""}
        ${canMembers(role) && m.status !== "revoked"
          ? `<button type="button" class="btn" data-revoke="${esc(m.id)}">${esc(tt("Revoke", "واپس لیں"))}</button>` : ""}
        <span aria-live="polite"></span></p>`)).join("")
      : `<p class="note">${esc(tt("No team members yet.", "ابھی کوئی ٹیم ممبر نہیں۔"))}</p>`) +
      (canMembers(role) ? `<form id="p11a-invite" class="card">
        <h3>${esc(tt("Invite team member to this organisation", "اس ادارے میں ٹیم ممبر مدعو کریں"))}</h3>
        <p>${esc(tt("The invite is recorded here; no email is sent until email sending is connected. They accept after signing in with that same email. Invites expire after 14 days.", "دعوت یہاں درج ہوتی ہے؛ ای میل بھیجنا جڑنے تک کوئی ای میل نہیں جاتی۔ وہ اسی ای میل سے سائن ان کر کے قبول کرتے ہیں۔"))}</p>
        <label>${esc(tt("Email", "ای میل"))} *<input name="email" type="email" required></label>
        <label>${esc(tt("Role", "کردار"))}<select name="role">
          ${TEAM_ROLES.map((r) => `<option>${r}</option>`).join("")}</select></label>
        <button class="btn btn-primary" type="submit">${esc(tt("Record invite", "دعوت درج کریں"))}</button>
        <div aria-live="polite"></div></form>` : "") +
      invitesHtml(data);

    bindSwitcher(el, () => mountBoard(el));
    bindInvites(el, () => mountBoard(el));
    el.querySelector("#p11a-job")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      try {
        await rpc("tuvio_create_org_requirement", {
          p_institute_id: current,
          p_subject_text: String(f.get("subject") || ""),
          p_level: String(f.get("level") || "") || null,
          p_goals: String(f.get("goals") || "") || null,
          p_budget_min: f.get("bmin") === "" ? null : Number(f.get("bmin")),
          p_budget_max: f.get("bmax") === "" ? null : Number(f.get("bmax")),
          p_currency: String(f.get("currency") || "USD"),
          p_status: String(f.get("status") || "open") });
        mountBoard(el);
      } catch (e) { ev.target.querySelector("[aria-live]").innerHTML = errHtml(e); }
    });
    el.querySelectorAll("[data-stage]").forEach((form) =>
      form.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const f = new FormData(form);
        try {
          await rpc("tuvio_set_hiring_stage", {
            p_offer_id: form.dataset.stage, p_stage: f.get("stage"),
            p_note: String(f.get("note") || "") || null });
          mountBoard(el);
        } catch (e) { form.querySelector("[aria-live]").innerHTML = errHtml(e); }
      }));
    el.querySelectorAll("[data-interview]").forEach((form) =>
      form.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const f = new FormData(form);
        try {
          await rpc("tuvio_schedule_interview", {
            p_offer_id: form.dataset.interview,
            p_scheduled_at: new Date(f.get("when")).toISOString(),
            p_duration_minutes: Number(f.get("mins")) || 30,
            p_timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            p_meeting_link: String(f.get("link") || "") || null,
            p_message: null });
          mountBoard(el);
        } catch (e) { form.querySelector("[aria-live]").innerHTML = errHtml(e); }
      }));
    el.querySelector("#p11a-invite")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      try {
        await rpc("tuvio_invite_org_member", {
          p_institute_id: current, p_email: String(f.get("email") || ""),
          p_role: String(f.get("role") || "recruiter") });
        mountBoard(el);
      } catch (e) { ev.target.querySelector("[aria-live]").innerHTML = errHtml(e); }
    });
    el.querySelectorAll("[data-revoke]").forEach((b) =>
      b.addEventListener("click", async () => {
        try { await rpc("tuvio_revoke_recruiter", { p_member_id: b.dataset.revoke }); mountBoard(el); }
        catch (e) { b.nextElementSibling.innerHTML = errHtml(e); }
      }));
  }

  /* ---------- routes / nav / side switcher ---------- */
  const P11A = {
    "institute/orgs": [tt("My organisations", "میرے ادارے"),
      tt("Every organisation you own or belong to, with context switching. One organisation never sees another's jobs, applicants, notes or team.", "ہر ادارہ جس کے آپ مالک یا ممبر ہیں۔ ایک ادارہ دوسرے کا ڈیٹا نہیں دیکھتا۔"), mountOrgs],
    "institute/org-board": [tt("Organisation board", "ادارے کا بورڈ"),
      tt("Jobs, applicants, private notes, interviews and team for the active organisation only.", "صرف فعال ادارے کے کام، درخواست گزار، نوٹ، انٹرویو اور ٹیم۔"), mountBoard]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P11A).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p11aWrapped) {
    window.TuvioFunctional.__p11aWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P11A[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P11A[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  async function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    let data = null;
    try { data = await loadContexts(false); } catch { return; }
    const contexts = data?.contexts || [];
    const role = state().profile?.role;
    if (!contexts.length && role !== "institute"
        && !(data?.pending_invites || []).length) return;
    const add = (href, label) => {
      if (nav.querySelector(`a[href="/${href}"]`)) return;
      const a = document.createElement("a");
      a.href = "/" + href; a.textContent = label; nav.appendChild(a);
    };
    add("institute/orgs", tt("My organisations", "میرے ادارے"));
    if (contexts.length) add("institute/org-board", tt("Organisation board", "ادارے کا بورڈ"));
    if (contexts.length > 1 && !nav.querySelector("#p11a-side-switch")) {
      const wrap = document.createElement("label");
      wrap.id = "p11a-side-switch";
      wrap.textContent = tt("Active organisation", "فعال ادارہ");
      const sel = document.createElement("select");
      sel.setAttribute("aria-label", tt("Active organisation", "فعال ادارہ"));
      const current = activeId(data);
      contexts.forEach((c) => {
        const o = document.createElement("option");
        o.value = c.institute_id;
        o.textContent = `${c.name} — ${c.role}`;
        o.selected = c.institute_id === current;
        sel.appendChild(o);
      });
      sel.addEventListener("change", async () => {
        try {
          await switchOrg(sel.value);
          if (typeof render === "function") render(false);
        } catch (e) { alert(e?.message || String(e)); }
      });
      wrap.appendChild(sel);
      nav.prepend(wrap);
    }
  }
  function tick() { navAdditions(); }
  new MutationObserver(() => { clearTimeout(window.__p11aT); window.__p11aT = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P11A[startPage]) render(false);
  window.LerestaPhase11A = { routes: Object.keys(P11A) };
})();

/* phase11a: parent adds <script defer src="/phase11a.js?v=..."> after phase8.js */
