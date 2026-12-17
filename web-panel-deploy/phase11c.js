"use strict";
/* Phase 11C (2026-12-17): support SLA queue/escalation/metrics,
   CEO read-only metrics, invite audit (org + staff).
   CEO role is read-only server-side: aggregate metrics + invite audit
   only; settings/users/finance mutations deny in the database.
   Payments/home/verification OFF. Not wired in index.html yet —
   deploy step adds the script tag (this increment must not edit it). */
(function () {
  const uiLang = () => {
    const l = localStorage.getItem("leresta-ui-lang") || "en";
    return ["en", "ur", "ar", "zh", "ms"].includes(l) ? l : "en";
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const role = () => state().profile?.role;
  const isAdmin = () => ["admin", "super_admin"].includes(role());
  const isCeo = () => role() === "ceo";
  const when = (iso) => { try { return new Date(iso).toLocaleString(uiLang(), { dateStyle: "medium", timeStyle: "short" }); } catch { return ""; } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const card = (inner) => `<article class="card">${inner}</article>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };
  const needAdmin = (el) => {
    if (needLogin(el)) return true;
    if (isAdmin()) return false;
    el.innerHTML = `<p class="note amber">${esc(isCeo()
      ? tt("CEO role is read-only: raw ticket rows stay with Admin/Support. See CEO metrics for aggregates.", "CEO کردار صرف پڑھنے کے لیے ہے۔ مجموعی اعداد CEO میٹرکس میں دیکھیں۔")
      : tt("Admin only. Your account does not have admin access.", "صرف ایڈمن۔ آپ کے اکاؤنٹ کو ایڈمن رسائی نہیں۔"))}</p>`;
    return true;
  };
  const needMetrics = (el) => {
    if (needLogin(el)) return true;
    if (isAdmin() || isCeo()) return false;
    el.innerHTML = `<p class="note amber">${esc(tt("Admin/CEO only.", "صرف ایڈمن/CEO۔"))}</p>`;
    return true;
  };

  const slaTable = (targets) => `<table><thead><tr>
    <th>${esc(tt("Priority", "ترجیح"))}</th><th>${esc(tt("First response", "پہلا جواب"))}</th>
    <th>${esc(tt("Resolution", "حل"))}</th></tr></thead><tbody>
    ${["urgent", "high", "normal", "low"].map((p) => `<tr><td><b>${esc(p)}</b></td>
      <td>${esc(targets?.[p]?.first_response_hours ?? "—")}h</td>
      <td>${esc(targets?.[p]?.resolution_hours ?? "—")}h</td></tr>`).join("")}
    </tbody></table>`;

  /* ---------- admin/support SLA queue ---------- */
  async function mountSupportSla(el) {
    if (needAdmin(el)) return;
    const [targets, queue, metrics] = await Promise.all([
      rpc("tuvio_support_sla_targets", {}),
      rpc("tuvio_support_sla_queue", { p_limit: 50 }),
      rpc("tuvio_support_sla_metrics", { p_days: 30 })]);
    el.innerHTML = `
      ${card(`<h3>${esc(tt("SLA targets (admin-changeable)", "SLA اہداف"))}</h3>${slaTable(targets)}
        <form id="p11c-sla-form">
          ${["urgent", "high", "normal", "low"].map((p) => `
            <label>${esc(p)} ${esc(tt("first response hours", "پہلا جواب گھنٹے"))}
              <input name="${p}_fr" type="number" min="0.25" step="0.25" required
                     value="${esc(targets?.[p]?.first_response_hours ?? "")}"></label>
            <label>${esc(p)} ${esc(tt("resolution hours", "حل گھنٹے"))}
              <input name="${p}_res" type="number" min="0.25" step="0.25" required
                     value="${esc(targets?.[p]?.resolution_hours ?? "")}"></label>`).join("")}
          <button class="btn" type="submit">${esc(tt("Save SLA targets", "SLA اہداف محفوظ کریں"))}</button>
          <span id="p11c-sla-msg" aria-live="polite"></span></form>`)}
      ${card(`<h3>${esc(tt("Last 30 days", "پچھلے 30 دن"))}</h3>
        <p>${esc(tt("Open now", "اب کھلے"))}: <b>${esc(metrics.currently_open)}</b> ·
           ${esc(tt("breached now", "اب خلاف ورزی"))}: <b>${esc(metrics.currently_breached)}</b> ·
           ${esc(tt("escalated open", "ایسکلیٹ کھلے"))}: <b>${esc(metrics.currently_escalated_open)}</b></p>
        <button class="btn btn-primary" id="p11c-sweep" type="button">
          ${esc(tt("Escalate breached tickets to admin queue", "خلاف ورزی ٹکٹ ایڈمن قطار میں بھیجیں"))}</button>
        <span id="p11c-sweep-msg" aria-live="polite"></span>`)}
      <div id="p11c-queue">${(queue && queue.length) ? queue.map((q) => card(`
        <h3>${esc(q.subject)} <span class="badge">${esc(q.priority)}</span>
          <span class="badge">${esc(q.status)}</span>
          ${q.escalated ? `<span class="badge">${esc(tt("ESCALATED", "ایسکلیٹ"))}</span>` : ""}
          ${q.first_response_breached ? `<span class="badge">${esc(tt("first-response breached", "پہلا جواب لیٹ"))}</span>` : ""}
          ${q.resolution_breached ? `<span class="badge">${esc(tt("resolution breached", "حل لیٹ"))}</span>` : ""}</h3>
        <p>${esc(tt("Opened", "کھلا"))}: ${esc(when(q.created_at))} · ${esc(tt("age hours", "عمر گھنٹے"))}: ${esc(q.age_hours)}<br>
           ${esc(tt("First response due", "پہلا جواب آخری وقت"))}: ${esc(when(q.first_response_due_at))}
           ${q.first_response_at ? " · " + esc(tt("responded", "جواب دیا")) + ": " + esc(when(q.first_response_at)) : ""}<br>
           ${esc(tt("Resolution due", "حل آخری وقت"))}: ${esc(when(q.resolution_due_at))}
           ${q.escalation_reason ? "<br>" + esc(q.escalation_reason) : ""}</p>
        <form data-respond="${esc(q.id)}">
          <label>${esc(tt("First-response note (optional)", "پہلے جواب کا نوٹ"))}
            <input name="note" maxlength="2000"></label>
          <button class="btn btn-primary" type="submit">${esc(tt("Respond (starts SLA clock stop)", "جواب دیں"))}</button>
        </form>
        <form data-priority="${esc(q.id)}">
          <label>${esc(tt("Priority", "ترجیح"))}
            <select name="priority">${["urgent", "high", "normal", "low"].map((p) =>
              `<option value="${p}"${p === q.priority ? " selected" : ""}>${p}</option>`).join("")}</select></label>
          <button class="btn" type="submit">${esc(tt("Set priority", "ترجیح مقرر کریں"))}</button>
        </form>
        ${q.escalated ? "" : `<form data-escalate="${esc(q.id)}">
          <label>${esc(tt("Escalation reason", "ایسکلیشن وجہ"))}
            <input name="reason" required maxlength="500"></label>
          <button class="btn" type="submit">${esc(tt("Escalate to admin queue", "ایڈمن قطار میں بھیجیں"))}</button>
        </form>`}`)).join("")
        : `<p class="note">${esc(tt("No open support tickets.", "کوئی کھلا سپورٹ ٹکٹ نہیں۔"))}</p>`}</div>`;
    el.querySelector("#p11c-sla-form")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target); const next = {};
      ["urgent", "high", "normal", "low"].forEach((p) => {
        next[p] = { first_response_hours: Number(fd.get(p + "_fr")),
                    resolution_hours: Number(fd.get(p + "_res")) };
      });
      try {
        await rpc("tuvio_admin_set_support_sla", { p_targets: next });
        mountSupportSla(el);
      } catch (e) { el.querySelector("#p11c-sla-msg").innerHTML = errHtml(e); }
    });
    el.querySelector("#p11c-sweep")?.addEventListener("click", async () => {
      try {
        const r = await rpc("tuvio_escalate_breached_tickets", {});
        el.querySelector("#p11c-sweep-msg").textContent =
          tt("Escalated", "ایسکلیٹ ہوئے") + ": " + (r?.escalated ?? 0);
        setTimeout(() => mountSupportSla(el), 600);
      } catch (e) { el.querySelector("#p11c-sweep-msg").innerHTML = errHtml(e); }
    });
    el.querySelectorAll("[data-respond]").forEach((f) => f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      try {
        await rpc("tuvio_respond_ticket", { p_ticket_id: f.dataset.respond,
          p_note: String(new FormData(f).get("note") || "") || null });
        mountSupportSla(el);
      } catch (e) { f.insertAdjacentHTML("afterend", errHtml(e)); }
    }));
    el.querySelectorAll("[data-priority]").forEach((f) => f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      try {
        await rpc("tuvio_set_ticket_priority", { p_ticket_id: f.dataset.priority,
          p_priority: String(new FormData(f).get("priority") || "normal") });
        mountSupportSla(el);
      } catch (e) { f.insertAdjacentHTML("afterend", errHtml(e)); }
    }));
    el.querySelectorAll("[data-escalate]").forEach((f) => f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      try {
        await rpc("tuvio_escalate_ticket", { p_ticket_id: f.dataset.escalate,
          p_reason: String(new FormData(f).get("reason") || "") });
        mountSupportSla(el);
      } catch (e) { f.insertAdjacentHTML("afterend", errHtml(e)); }
    }));
  }

  /* ---------- CEO read-only metrics ---------- */
  async function mountCeoReadOnly(el) {
    if (needMetrics(el)) return;
    const [m, sla] = await Promise.all([
      rpc("tuvio_ceo_metrics", {}),
      rpc("tuvio_support_sla_metrics", { p_days: 30 })]);
    const kv = (obj) => Object.entries(obj || {}).map(([k, v]) =>
      `<p><b>${esc(k)}:</b> ${esc(typeof v === "object" ? JSON.stringify(v) : v)}</p>`).join("");
    el.innerHTML = `
      <p class="note">${esc(isCeo()
        ? tt("CEO role is read-only: aggregates only. Settings, users and finance changes are refused by the server; approval actions stay with the Super Admin.", "CEO کردار صرف پڑھنے کے لیے ہے۔ ترتیبات، صارفین اور مالی تبدیلیاں سرور رد کرتا ہے۔")
        : tt("Admin view of the CEO read-only aggregates.", "CEO مجموعی اعداد کا ایڈمن منظر۔"))}</p>
      ${card(`<h3>${esc(tt("Platform aggregates", "پلیٹ فارم مجموعہ"))}</h3>
        <p>${esc(tt("Payments", "ادائیگیاں"))}: <b>${m.payments_enabled ? "ON" : "OFF"}</b> ·
           ${esc(tt("Home tuition", "ہوم ٹیوشن"))}: <b>${m.home_tuition_enabled ? "ON" : "OFF"}</b> ·
           ${esc(tt("Open tickets", "کھلے ٹکٹ"))}: <b>${esc(m.open_tickets)}</b> ·
           ${esc(tt("Open reports", "کھلی رپورٹس"))}: <b>${esc(m.open_reports)}</b> ·
           ${esc(tt("Open appeals", "کھلی اپیلیں"))}: <b>${esc(m.open_appeals)}</b></p>
        <h4>${esc(tt("Users by role", "کردار کے مطابق صارفین"))}</h4>${kv(m.users_by_role)}
        <h4>${esc(tt("Funnel", "فنل"))}</h4>${kv(m.funnel)}
        <h4>${esc(tt("Finance (records only while payments OFF)", "مالیات (صرف ریکارڈ)"))}</h4>${kv(m.finance)}`)}
      ${card(`<h3>${esc(tt("Support SLA — last 30 days", "سپورٹ SLA — پچھلے 30 دن"))}</h3>
        ${slaTable(sla.targets)}
        <p>${esc(tt("Open now", "اب کھلے"))}: <b>${esc(sla.currently_open)}</b> ·
           ${esc(tt("breached now", "اب خلاف ورزی"))}: <b>${esc(sla.currently_breached)}</b> ·
           ${esc(tt("escalated open", "ایسکلیٹ کھلے"))}: <b>${esc(sla.currently_escalated_open)}</b></p>
        ${Object.entries(sla.by_priority || {}).map(([p, s]) => `<p><b>${esc(p)}:</b>
          ${esc(tt("tickets", "ٹکٹ"))} ${esc(s.tickets)} ·
          ${esc(tt("avg first response (min)", "اوسط پہلا جواب (منٹ)"))} ${esc(s.avg_first_response_minutes ?? "—")} ·
          ${esc(tt("median first response (min)", "میڈین پہلا جواب"))} ${esc(s.median_first_response_minutes ?? "—")} ·
          ${esc(tt("avg resolution (min)", "اوسط حل (منٹ)"))} ${esc(s.avg_resolution_minutes ?? "—")} ·
          ${esc(tt("breaches FR/res", "خلاف ورزی"))} ${esc(s.first_response_breaches)}/${esc(s.resolution_breaches)}</p>`).join("")
          || `<p class="note">${esc(tt("No tickets in this window yet.", "اس مدت میں ابھی کوئی ٹکٹ نہیں۔"))}</p>`}`)}`;
  }

  /* ---------- invite audit + staff invites ---------- */
  async function mountInviteAudit(el) {
    if (needMetrics(el)) return;
    let offset = 0; const limit = 25; let kind = "";
    const draw = async () => {
      const res = await rpc("tuvio_invite_audit_page",
        { p_limit: limit, p_offset: offset, p_kind: kind || null });
      el.innerHTML = `
        ${role() === "super_admin" ? card(`
          <h3>${esc(tt("Invite staff (Super Admin approval action)", "اسٹاف مدعو کریں"))}</h3>
          <form id="p11c-staff-invite">
            <label>${esc(tt("Email", "ای میل"))}<input name="email" type="email" required></label>
            <label>${esc(tt("Role", "کردار"))}
              <select name="role"><option value="admin">admin</option>
              <option value="ceo">ceo (${esc(tt("read-only", "صرف پڑھنا"))})</option></select></label>
            <button class="btn btn-primary" type="submit">${esc(tt("Send staff invite (14 days)", "اسٹاف دعوت بھیجیں"))}</button>
            <span id="p11c-staff-msg" aria-live="polite"></span>
            <p class="note">${esc(tt("The invitee accepts after signing in with that email. No password is set or sent here.", "مدعو شخص اسی ای میل سے سائن ان کر کے قبول کرتا ہے۔ یہاں کوئی پاس ورڈ نہیں بنتا۔"))}</p>
          </form>`) : ""}
        ${isAdmin() ? `<p><button class="btn" id="p11c-expire" type="button">
          ${esc(tt("Expire overdue invites (org + staff)", "زائد المیعاد دعوتیں ختم کریں"))}</button>
          <span id="p11c-expire-msg" aria-live="polite"></span></p>` : ""}
        <form id="p11c-kind"><label>${esc(tt("Invite kind", "دعوت قسم"))}
          <select name="kind">
            <option value=""${kind === "" ? " selected" : ""}>${esc(tt("All", "تمام"))}</option>
            <option value="org"${kind === "org" ? " selected" : ""}>org</option>
            <option value="staff"${kind === "staff" ? " selected" : ""}>staff</option>
          </select></label>
          <button class="btn" type="submit">${esc(tt("Filter", "فلٹر"))}</button></form>
        <p>${esc(tt("Total invite-audit rows", "کل دعوت آڈٹ قطاریں"))}: <b>${esc(res.total)}</b>
           (${esc(offset + 1)}–${esc(offset + (res.rows || []).length)})</p>
        ${(res.rows || []).map((r) => card(
          `<p><b>${esc(r.event)}</b> · ${esc(r.invite_kind)} · ${esc(r.invited_email || "")}
           · ${esc(r.role || "")}<br>
           <small>${esc(when(r.created_at))} · actor ${esc(r.actor_id || "—")}
           · invite ${esc(r.invite_id)}</small></p>`)).join("")
          || `<p class="note">${esc(tt("No invite events yet.", "ابھی کوئی دعوت واقعہ نہیں۔"))}</p>`}
        <p><button class="btn" id="p11c-prev" ${offset === 0 ? "disabled" : ""}>${esc(tt("Previous", "پچھلا"))}</button>
           <button class="btn" id="p11c-next" ${offset + limit >= res.total ? "disabled" : ""}>${esc(tt("Next", "اگلا"))}</button></p>`;
      el.querySelector("#p11c-kind")?.addEventListener("submit", (ev) => {
        ev.preventDefault();
        kind = String(new FormData(ev.target).get("kind") || ""); offset = 0; draw();
      });
      el.querySelector("#p11c-prev")?.addEventListener("click", () => { offset = Math.max(0, offset - limit); draw(); });
      el.querySelector("#p11c-next")?.addEventListener("click", () => { offset += limit; draw(); });
      el.querySelector("#p11c-expire")?.addEventListener("click", async () => {
        try {
          const r = await rpc("tuvio_expire_invites", {});
          el.querySelector("#p11c-expire-msg").textContent =
            `org ${r.org_expired} · staff ${r.staff_expired}`;
          setTimeout(draw, 600);
        } catch (e) { el.querySelector("#p11c-expire-msg").innerHTML = errHtml(e); }
      });
      el.querySelector("#p11c-staff-invite")?.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.target);
        try {
          const r = await rpc("tuvio_invite_staff",
            { p_email: String(fd.get("email") || ""), p_role: String(fd.get("role") || "admin") });
          el.querySelector("#p11c-staff-msg").textContent =
            tt("Invited until", "دعوت آخری تاریخ") + " " + when(r.expires_at);
          setTimeout(draw, 600);
        } catch (e) { el.querySelector("#p11c-staff-msg").innerHTML = errHtml(e); }
      });
    };
    await draw();
  }

  /* ---------- my staff invites (invitee) ---------- */
  async function mountMyStaffInvites(el) {
    if (needLogin(el)) return;
    const rows = await rpc("tuvio_my_staff_invites", {});
    el.innerHTML = (rows && rows.length) ? rows.map((r) => card(`
      <h3>${esc(tt("Staff invite", "اسٹاف دعوت"))}: ${esc(r.role)}</h3>
      <p>${esc(r.invited_email)} · ${esc(tt("expires", "ختم"))}: ${esc(when(r.expires_at))}</p>
      <button class="btn btn-primary" data-accept="${esc(r.id)}" type="button">
        ${esc(tt("Accept staff invite", "اسٹاف دعوت قبول کریں"))}</button>`)).join("")
      : `<p class="note">${esc(tt("No staff invite for your email.", "آپ کی ای میل کے لیے کوئی اسٹاف دعوت نہیں۔"))}</p>`;
    el.querySelectorAll("[data-accept]").forEach((b) => b.addEventListener("click", async () => {
      try { await rpc("tuvio_accept_staff_invite", { p_invite_id: b.dataset.accept }); mountMyStaffInvites(el); }
      catch (e) { el.insertAdjacentHTML("afterbegin", errHtml(e)); }
    }));
  }

  /* ---------- routes / nav ---------- */
  const P11C = {
    "admin/support-sla": [tt("Support SLA queue", "سپورٹ SLA قطار"),
      tt("First-response/resolution targets by priority, breach flags and escalation to the admin queue.", "ترجیح کے مطابق اہداف، خلاف ورزی اور ایسکلیشن۔"), mountSupportSla],
    "ceo/read-only": [tt("CEO metrics (read-only)", "CEO میٹرکس (صرف پڑھنا)"),
      tt("Aggregate platform and support-SLA metrics. The CEO role cannot change settings, users or finance.", "مجموعی اعداد۔ CEO ترتیبات، صارفین یا مالیات نہیں بدل سکتا۔"), mountCeoReadOnly],
    "admin/invite-audit": [tt("Invite audit", "دعوت آڈٹ"),
      tt("Who invited, accepted, revoked or let expire — org and staff invites.", "کس نے مدعو کیا، قبول کیا، واپس لیا یا ختم ہوا۔"), mountInviteAudit],
    "staff-invites": [tt("My staff invites", "میری اسٹاف دعوتیں"),
      tt("Accept a staff invite sent to your email.", "اپنی ای میل پر آئی اسٹاف دعوت قبول کریں۔"), mountMyStaffInvites]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P11C).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p11cWrapped) {
    window.TuvioFunctional.__p11cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P11C[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P11C[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav) return;
    const add = (href, label) => {
      if (nav.querySelector(`a[href="/${href}"]`)) return;
      const a = document.createElement("a");
      a.href = "/" + href; a.textContent = label; nav.appendChild(a);
    };
    if (isAdmin()) {
      add("admin/support-sla", tt("Support SLA queue", "سپورٹ SLA قطار"));
      add("admin/invite-audit", tt("Invite audit", "دعوت آڈٹ"));
      add("ceo/read-only", tt("CEO metrics (read-only)", "CEO میٹرکس"));
    }
    if (isCeo()) {
      add("ceo/read-only", tt("CEO metrics (read-only)", "CEO میٹرکس"));
      add("admin/invite-audit", tt("Invite audit", "دعوت آڈٹ"));
    }
    if (state().user && !isAdmin() && !isCeo()) {
      add("staff-invites", tt("My staff invites", "میری اسٹاف دعوتیں"));
    }
  }
  function tick() { navAdditions(); }
  new MutationObserver(() => { clearTimeout(window.__p11cT); window.__p11cT = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P11C[startPage]) render(false);
  window.LerestaPhase11C = { routes: Object.keys(P11C) };
})();
