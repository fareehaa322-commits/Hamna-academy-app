"use strict";
/* Phase 20B (2026-12-17): subscription renewal scheduler + reminders,
   record-only (migration 0071). Routes: /admin/subscription-scheduler
   (admin only, server-enforced: daily pg_cron job status, last runs,
   run-now, lead-day config) + /my-subscription-reminders (learner
   email/in-app toggles + own lead days, recent queued reminders).
   Payments/home-tuition/verification-fee OFF: renewal invoices/receipts
   are records with money_moved=false; reminder emails are queued into
   the email outbox as queued_smtp_blocked — SMTP is blocked, nothing
   is sent. Leresta independent; HAMNA separate. Load AFTER phase19b.js. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined" && window.TuvioFunctional?.state) || {};
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—"; } catch { return String(iso || "—"); } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || e)}</p>`;
  const okHtml = (m) => `<p class="note" role="status"><b>${esc(m)}</b></p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const card = (inner) => `<article class="card">${inner}</article>`;
  const offNote = () => `<p class="note">${esc(tt(
    "Payments are OFF and email sending is blocked (SMTP): the scheduler only records renewal invoices/receipts (no charge, money moved: no) and queues reminder emails — nothing is sent.",
    "ادائیگیاں بند ہیں اور ای میل بھیجنا رکا ہوا ہے (SMTP): شیڈیولر صرف تجدید انوائس/رسید درج کرتا ہے (کوئی چارج نہیں) اور یاد دہانی ای میل قطار میں رکھتا ہے — کچھ بھیجا نہیں جاتا۔"))}</p>`;
  const daysText = (a) => (Array.isArray(a) && a.length ? a.join(", ") : "—");
  const parseDays = (s) => String(s || "").split(/[^0-9]+/).filter(Boolean).map(Number);

  const kindLabel = (k) => esc({
    renewal_due: tt("Renewal due", "تجدید واجب"),
    past_due: tt("Past due — grace", "واجب الادا — رعایت"),
    grace_expiring: tt("Grace ending", "رعایت ختم ہونے والی"),
    cancelled: tt("Cancelled at period end", "مدت آخر پر منسوخ"),
    expired: tt("Expired", "ختم شدہ") }[k] || k || "—");

  /* Pure renderers (node-testable). */
  function countsHtml(c) {
    if (!c) return "";
    const row = (label, v) => `<span class="pill">${esc(label)}: <b>${esc(v ?? 0)}</b></span>`;
    return `<p>${row(tt("entered grace", "رعایت میں"), c.entered_past_due_grace)}
      ${row(tt("expired", "ختم شدہ"), c.expired)}
      ${row(tt("cancelled at end", "آخر پر منسوخ"), c.cancelled_at_period_end)}
      ${row(tt("invoices created", "انوائس بنیں"), c.renewal_invoices_created)}
      ${row(tt("receipts created", "رسیدیں بنیں"), c.receipts_created)}
      ${row(tt("reminders queued", "یاد دہانی قطار"), c.reminders_queued)}
      ${row(tt("emails queued (not sent)", "ای میل قطار (نہیں بھیجی)"), c.emails_queued_smtp_blocked)}
      ${row(tt("emails sent", "ای میل بھیجی"), c.emails_sent)}
      ${row(tt("money moved", "رقم چلی"), c.money_moved ? "yes" : "no")}</p>`;
  }

  function runResultHtml(r) {
    if (!r) return "";
    return card(`<h2>${esc(tt("Scheduler run", "شیڈیولر رن"))}: ${esc(r.status || "")}</h2>
      ${countsHtml(r.counts)}
      <p class="fn-meta">${esc(tt("Record only. Reminder emails stay queued while SMTP is blocked.",
        "صرف ریکارڈ۔ SMTP رکا ہونے تک یاد دہانی ای میل قطار میں رہتی ہے۔"))}</p>`);
  }

  function schedulerStatusHtml(s) {
    if (!s) return "";
    const job = s.cron_job || {};
    const cfg = s.config || {};
    const byLife = Object.entries(s.subscriptions_by_lifecycle || {})
      .map(([k, v]) => `${esc(k)}: <b>${esc(v)}</b>`).join(" · ") || "—";
    const runs = (s.last_runs || []).map((r) =>
      `<div class="list-card"><b>${esc(r.trigger_source)}</b>
       <span class="pill">${esc(r.status)}</span>
       <span class="fn-meta">${esc(when(r.started_at))} → ${esc(when(r.finished_at))}</span>
       ${countsHtml(r.counts)}</div>`).join("");
    return card(`<h2>${esc(tt("Renewal scheduler", "تجدید شیڈیولر"))}</h2>
      <p><span class="pill">${esc(job.jobname || tt("no cron job", "کوئی cron جاب نہیں"))}</span>
      <span class="fn-meta">${esc(tt("schedule (UTC)", "شیڈول (UTC)"))}: <b>${esc(job.schedule || "—")}</b>
      · ${esc(tt("active", "فعال"))}: ${job.active ? "yes" : "no"}
      · pg_cron: ${s.pg_cron_installed ? "yes" : "no"}</span></p>
      <p class="fn-meta">${esc(tt("Scheduler enabled", "شیڈیولر فعال"))}: ${cfg.scheduler_enabled ? "yes" : "no"}
      · ${esc(tt("invoice lead days", "انوائس پیشگی دن"))}: <b>${esc(cfg.renewal_invoice_lead_days ?? 3)}</b>
      · ${esc(tt("reminder lead days", "یاد دہانی پیشگی دن"))}: <b>${esc(daysText(cfg.renewal_reminder_days))}</b>
      · ${esc(tt("grace reminder days", "رعایت یاد دہانی دن"))}: <b>${esc(daysText(cfg.grace_reminder_days))}</b>
      · ${esc(tt("auto receipt", "خودکار رسید"))}: ${cfg.auto_receipt ? "yes" : "no"}</p>
      <p class="fn-meta">${esc(tt("Subscriptions", "سبسکرپشنز"))}: ${byLife}</p>
      <p class="fn-meta">${esc(tt("Due for renewal invoice", "تجدید انوائس کے لیے تیار"))}: <b>${esc(s.due_for_renewal_invoice ?? 0)}</b>
      · ${esc(tt("reminders queued", "یاد دہانی قطار"))}: <b>${esc(s.reminders_queued_total ?? 0)}</b>
      · ${esc(tt("emails queued (SMTP blocked)", "ای میل قطار (SMTP رکا)"))}: <b>${esc(s.outbox_queued_smtp_blocked ?? 0)}</b>
      · ${esc(tt("emails sent", "ای میل بھیجی"))}: <b>${esc(s.outbox_sent ?? 0)}</b>
      · ${esc(tt("money moved", "رقم چلی"))}: no</p>
      <button class="btn btn-primary" type="button" id="p20-run">${esc(tt("Run scheduler now (record only)", "شیڈیولر ابھی چلائیں (صرف ریکارڈ)"))}</button>
      <div id="p20-run-out"></div>
      <h3>${esc(tt("Last runs", "آخری رن"))}</h3>
      ${runs || `<p class="fn-meta">${esc(tt("No runs yet.", "ابھی کوئی رن نہیں۔"))}</p>`}`);
  }

  function leadConfigFormHtml(cfg) {
    cfg = cfg || {};
    return card(`<h2>${esc(tt("Lead days (admin)", "پیشگی دن (ایڈمن)"))}</h2>
      <form id="p20-config"><div class="form-grid">
        <label>${esc(tt("Renewal invoice lead days", "تجدید انوائس پیشگی دن"))}
          <input name="renewal_invoice_lead_days" type="number" min="0" max="30"
            value="${esc(cfg.renewal_invoice_lead_days ?? 3)}" required></label>
        <label>${esc(tt("Reminder lead days (comma list)", "یاد دہانی پیشگی دن (کوما فہرست)"))}
          <input name="renewal_reminder_days" value="${esc(daysText(cfg.renewal_reminder_days))}" required></label>
        <label>${esc(tt("Grace reminder days (comma list)", "رعایت یاد دہانی دن (کوما فہرست)"))}
          <input name="grace_reminder_days" value="${esc(daysText(cfg.grace_reminder_days))}" required></label>
        <label>${esc(tt("Scheduler enabled", "شیڈیولر فعال"))}
          <input name="scheduler_enabled" type="checkbox" ${cfg.scheduler_enabled ? "checked" : ""}></label>
        <label>${esc(tt("Auto record-only receipt", "خودکار ریکارڈ رسید"))}
          <input name="auto_receipt" type="checkbox" ${cfg.auto_receipt ? "checked" : ""}></label>
      </div>
      <button class="btn btn-primary" type="submit">${esc(tt("Save lead days", "پیشگی دن محفوظ کریں"))}</button>
      </form>`);
  }

  function reminderPrefsHtml(data) {
    const p = data?.prefs || {};
    const recent = (data?.recent_reminders || []).map((r) =>
      `<div class="list-card"><b>${kindLabel(r.kind)}</b>
       <span class="pill">${esc(r.status)}</span>
       <span class="fn-meta">${r.lead_days != null ? esc(tt("lead days", "پیشگی دن")) + ": " + esc(r.lead_days) + " · " : ""}
       ${esc((r.channels || []).join(" + "))} · ${esc(when(r.created_at))}</span></div>`).join("");
    return card(`<h2>${esc(tt("Subscription reminders", "سبسکرپشن یاد دہانیاں"))}</h2>
      <p class="fn-meta">${esc(tt("Admin lead days", "ایڈمن پیشگی دن"))}: <b>${esc(daysText(p.admin_lead_days))}</b>
      · ${esc(tt("your lead days", "آپ کے پیشگی دن"))}: <b>${esc(daysText(p.lead_days))}</b>
      ${p.using_custom_lead_days ? "(" + esc(tt("custom", "اپنی مرضی")) + ")" : ""}
      · ${esc(tt("queued reminder emails (not sent)", "قطار یاد دہانی ای میل (نہیں بھیجی)"))}: <b>${esc(data?.queued_email_count ?? 0)}</b></p>
      <form id="p20-prefs"><div class="form-grid">
        <label>${esc(tt("Email reminders (queued while SMTP blocked)", "ای میل یاد دہانی (SMTP رکا ہونے پر قطار)"))}
          <input name="email_enabled" type="checkbox" ${p.email_enabled ? "checked" : ""}></label>
        <label>${esc(tt("In-app reminders", "ایپ کے اندر یاد دہانی"))}
          <input name="in_app_enabled" type="checkbox" ${p.in_app_enabled ? "checked" : ""}></label>
        <label>${esc(tt("My lead days (comma list, empty = admin defaults)", "میرے پیشگی دن (کوما فہرست، خالی = ایڈمن طے شدہ)"))}
          <input name="lead_days" value="${p.using_custom_lead_days ? esc(daysText(p.lead_days)) : ""}"
            placeholder="${esc(daysText(p.admin_lead_days))}"></label>
      </div>
      <button class="btn btn-primary" type="submit">${esc(tt("Save reminder preferences", "یاد دہانی ترجیحات محفوظ کریں"))}</button>
      </form>
      <h3>${esc(tt("Recent reminders", "حالیہ یاد دہانیاں"))}</h3>
      ${recent || `<p class="fn-meta">${esc(tt("No reminders queued yet.", "ابھی کوئی یاد دہانی قطار میں نہیں۔"))}</p>`}`);
  }

  async function mountScheduler(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    const render = async (msg) => {
      let data;
      try {
        data = await rpc("tuvio_admin_subscription_scheduler_status");
      } catch (e) {
        el.innerHTML = `<p class="note amber" role="alert">${esc(tt(
          "Admin only — enforced by the database. Finance and CEO accounts cannot open the scheduler.",
          "صرف ایڈمن — ڈیٹا بیس نافذ کرتا ہے۔ مالی اور CEO اکاؤنٹ شیڈیولر نہیں کھول سکتے۔"))}</p>${errHtml(e)}`;
        return;
      }
      el.innerHTML = `${msg || ""}${offNote()}${schedulerStatusHtml(data)}${leadConfigFormHtml(data.config)}`;
      el.querySelector("#p20-run")?.addEventListener("click", async (ev) => {
        const out = el.querySelector("#p20-run-out");
        ev.currentTarget.disabled = true;
        try {
          const r = await rpc("tuvio_admin_run_subscription_scheduler");
          if (out) out.innerHTML = runResultHtml(r);
          await render(okHtml(tt("Scheduler run finished (record only, nothing sent).",
            "شیڈیولر رن مکمل (صرف ریکارڈ، کچھ نہیں بھیجا گیا)۔")));
        } catch (e) { if (out) out.innerHTML = errHtml(e); ev.currentTarget.disabled = false; }
      });
      el.querySelector("#p20-config")?.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget);
        try {
          await rpc("tuvio_admin_set_subscription_lifecycle", { p_patch: {
            renewal_invoice_lead_days: Number(f.get("renewal_invoice_lead_days")),
            renewal_reminder_days: parseDays(f.get("renewal_reminder_days")),
            grace_reminder_days: parseDays(f.get("grace_reminder_days")),
            scheduler_enabled: !!f.get("scheduler_enabled"),
            auto_receipt: !!f.get("auto_receipt") } });
          await render(okHtml(tt("Lead days saved.", "پیشگی دن محفوظ ہو گئے۔")));
        } catch (e) { ev.currentTarget.insertAdjacentHTML("afterend", errHtml(e)); }
      });
    };
    await render("");
  }

  async function mountPrefs(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    const render = async (msg) => {
      const data = await rpc("tuvio_my_subscription_reminder_prefs");
      el.innerHTML = `${msg || ""}${offNote()}${reminderPrefsHtml(data)}`;
      el.querySelector("#p20-prefs")?.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget);
        const days = parseDays(f.get("lead_days"));
        try {
          await rpc("tuvio_set_my_subscription_reminder_prefs", {
            p_email_enabled: !!f.get("email_enabled"),
            p_in_app_enabled: !!f.get("in_app_enabled"),
            p_lead_days: days.length ? days : null });
          await render(okHtml(tt("Reminder preferences saved.", "یاد دہانی ترجیحات محفوظ ہو گئیں۔")));
        } catch (e) { ev.currentTarget.insertAdjacentHTML("afterend", errHtml(e)); }
      });
    };
    await render("");
  }

  const P20 = {
    "admin/subscription-scheduler": [tt("Subscription scheduler", "سبسکرپشن شیڈیولر"),
      tt("Daily renewal sweep status, run-now and lead days. Admin only. Record only — no charges, no email sent.",
         "روزانہ تجدید sweep حالت، ابھی چلائیں اور پیشگی دن۔ صرف ایڈمن۔ صرف ریکارڈ — کوئی چارج نہیں، ای میل نہیں بھیجی جاتی۔"),
      (el) => mountScheduler(el)],
    "my-subscription-reminders": [tt("Subscription reminders", "سبسکرپشن یاد دہانیاں"),
      tt("Choose email/in-app renewal reminders and your lead days. Emails queue only while SMTP is blocked.",
         "ای میل/ایپ تجدید یاد دہانی اور اپنے پیشگی دن چنیں۔ SMTP رکا ہونے تک ای میل صرف قطار میں رہتی ہے۔"),
      (el) => mountPrefs(el)]
  };
  if (typeof document !== "undefined" && typeof PAGES !== "undefined") {
    Object.entries(P20).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  if (typeof window !== "undefined") {
    const origAfter = window.TuvioFunctional?.afterRender;
    if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p20Wrapped) {
      window.TuvioFunctional.__p20Wrapped = true;
      window.TuvioFunctional.afterRender = async (page) => {
        await origAfter(page);
        if (P20[page]) {
          const el = document.querySelector("#fn-main");
          if (el) { try { await P20[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
        }
        tick();
      };
    }
  }
  function navAdditions() {
    if (typeof document === "undefined") return;
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    const role = state().profile?.role;
    const add = (href, label) => {
      if (nav.querySelector(`a[href="${href}"]`)) return;
      const a = document.createElement("a");
      a.href = href; a.textContent = label; nav.appendChild(a);
    };
    add("/my-subscription-reminders", tt("Subscription reminders", "سبسکرپشن یاد دہانیاں"));
    if (role === "admin") {
      add("/admin/subscription-scheduler", tt("Subscription scheduler", "سبسکرپشن شیڈیولر"));
    }
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => { clearTimeout(window.__p20T); window.__p20T = setTimeout(tick, 160); })
      .observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P20[startPage]) render(false);
  }
  const api = { routes: Object.keys(P20),
    rpcs: ["tuvio_admin_subscription_scheduler_status",
      "tuvio_admin_run_subscription_scheduler",
      "tuvio_admin_set_subscription_lifecycle",
      "tuvio_my_subscription_reminder_prefs",
      "tuvio_set_my_subscription_reminder_prefs"],
    schedulerStatusHtml, runResultHtml, leadConfigFormHtml,
    reminderPrefsHtml, countsHtml, kindLabel, parseDays };
  if (typeof window !== "undefined") window.LerestaPhase20B = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
