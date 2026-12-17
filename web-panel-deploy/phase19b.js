"use strict";
/* Phase 19B (2026-12-17): subscription entitlement lifecycle, record-only
   (migration 0068, checklist rows 101/102/113/108).
   Routes: /my-subscription (owner) + /admin/subscriptions (admin /
   finance_read; CEO aggregate only). Plans/pricing come from the 0035
   catalogue (Student Premium $49, teacher $4.99/$9.99/$19.99, institute
   plans owned by each institute). Payments/home-tuition/verification-fee
   OFF: preview shows total/fees/commission/refund terms, checkout is
   refused by the server (payments_disabled), renewal invoices/receipts
   are records with money_moved=false. Leresta independent; HAMNA separate.
   Load AFTER phase12b.js: this file intentionally replaces its
   /admin/subscriptions page with the lifecycle page. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined" && window.TuvioFunctional?.state) || {};
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—"; } catch { return String(iso || "—"); } };
  const money = (amt, cur) => `${esc(cur || "USD")} ${esc(Number(amt ?? 0).toFixed(2))}`;
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || e)}</p>`;
  const okHtml = (m) => `<p class="note" role="status"><b>${esc(m)}</b></p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const card = (inner) => `<article class="card">${inner}</article>`;
  const offNote = () => `<p class="note">${esc(tt(
    "Payments are OFF: subscriptions here are records only. No charge, no automatic renewal payment, and no money moves. Renewal invoices and receipts are bookkeeping records.",
    "ادائیگیاں بند ہیں: یہاں سبسکرپشن صرف ریکارڈ ہے۔ کوئی چارج، خودکار تجدید ادائیگی یا رقم کی حرکت نہیں۔ تجدید انوائس اور رسید صرف حسابی ریکارڈ ہیں۔"))}</p>`;

  const lifecycleLabel = (s) => esc({
    trial: tt("Trial", "ٹرائل"),
    active_record_only: tt("Active (record only)", "فعال (صرف ریکارڈ)"),
    past_due_grace: tt("Past due — grace period", "واجب الادا — رعایت مدت"),
    paused: tt("Paused", "روکا ہوا"),
    cancelled: tt("Cancelled", "منسوخ"),
    expired: tt("Expired", "ختم شدہ") }[s] || s || "—");

  /* Pure renderers (node-testable). */
  function previewHtml(p) {
    if (!p) return "";
    const fees = (p.fees || []).map((f) =>
      `<p class="fn-meta">${esc(f.label)}: <b>${money(f.amount, p.currency)}</b> — ${esc(f.note || "")}</p>`).join("");
    return card(`<h2>${esc(tt("Checkout preview", "چیک آؤٹ پیش منظر"))}: ${esc(p.plan?.name || "")}</h2>
      <p>${money(p.price_per_period, p.currency)} × ${esc(p.periods)} ${esc(p.plan?.billing_period || "")}
      = <b>${money(p.subtotal, p.currency)}</b></p>${fees}
      <p class="fn-meta">${esc(tt("Taxes", "ٹیکس"))}: ${esc(p.taxes?.note || "")}</p>
      <p class="fn-meta">${esc(tt("Commission", "کمیشن"))}: ${esc(p.commission_terms?.percent)}% — ${esc(p.commission_terms?.note || "")}
      (${esc(tt("on this checkout", "اس چیک آؤٹ پر"))}: ${money(p.commission_terms?.amount_on_this_checkout, p.currency)})</p>
      <p>${esc(tt("Total due (preview)", "کل واجب (پیش منظر)"))}: <b>${money(p.total_due, p.currency)}</b></p>
      <p class="fn-meta">${esc(p.total_due_note || "")}</p>
      <p class="fn-meta">${esc(tt("Renewal", "تجدید"))}: ${esc(p.renewal_terms?.note || "")}
      ${esc(tt("Grace days", "رعایت دن"))}: ${esc(p.renewal_terms?.grace_days)}</p>
      <p class="fn-meta">${esc(tt("Refund terms", "رقم واپسی شرائط"))}: ${esc(p.refund_terms?.text || "")}</p>
      <p class="note amber">${esc(tt("Checkout is not available", "چیک آؤٹ دستیاب نہیں"))}:
      <b>${esc(p.checkout?.refusal || "payments_disabled")}</b> — ${esc(p.checkout?.next_step || "")}</p>`);
  }

  function invoiceHtml(inv) {
    return `<div class="list-card"><b>${esc(inv.invoice_no)}</b>
      <span class="pill">${esc(inv.status)}</span>
      <span class="fn-meta">${money((inv.amount_minor ?? 0) / 100, inv.currency)}
      · ${esc(when(inv.period_start))} → ${esc(when(inv.period_end))}
      · ${esc(tt("money moved", "رقم چلی"))}: ${inv.money_moved ? "yes" : "no"}</span>
      <p class="fn-meta">${esc(inv.description || "")}</p>
      <button class="btn btn-outline btn-sm" type="button" data-p19-receipt="${esc(inv.id)}">${esc(tt("Record-only receipt", "ریکارڈ رسید"))}</button>
      <span data-p19-receipt-out="${esc(inv.id)}"></span></div>`;
  }

  function mySubHtml(s) {
    const live = ["trial", "active_record_only", "past_due_grace"].includes(s.lifecycle_status);
    const benefits = (s.benefits_snapshot || []).map((b) =>
      `<span class="pill">${esc(b.label || b.key)}</span>`).join(" ");
    return `<div class="list-card" data-p19-sub="${esc(s.id)}">
      <b>${esc(s.plan_name || s.plan_key)}</b>
      <span class="pill">${lifecycleLabel(s.lifecycle_status)}</span>
      <span class="fn-meta">${money(s.price_snapshot, s.currency)}/${esc(s.billing_period || "month")}
      · ${esc(tt("paid through (record)", "مدت ختم (ریکارڈ)"))}: ${esc(when(s.paid_through))}
      · ${esc(tt("grace ends", "رعایت ختم"))}: ${esc(when(s.grace_ends_at))}
      ${s.cancel_at_period_end ? "· " + esc(tt("cancels at period end", "مدت کے آخر پر منسوخ")) : ""}</span>
      <p>${benefits}</p>
      ${live && !s.cancel_at_period_end ? `<button class="btn btn-ghost btn-sm" type="button" data-p19-cancel="${esc(s.id)}">${esc(tt("Cancel at period end", "مدت کے آخر پر منسوخ کریں"))}</button>` : ""}
      ${live && s.cancel_at_period_end ? `<button class="btn btn-primary btn-sm" type="button" data-p19-resume="${esc(s.id)}">${esc(tt("Keep my subscription", "سبسکرپشن جاری رکھیں"))}</button>` : ""}
      ${live && !s.cancel_at_period_end ? `<button class="btn btn-outline btn-sm" type="button" data-p19-invoice="${esc(s.id)}">${esc(tt("Renewal invoice (record only)", "تجدید انوائس (ریکارڈ)"))}</button>` : ""}
      <div data-p19-sub-out="${esc(s.id)}"></div>
      ${(s.invoices || []).length ? `<h3>${esc(tt("Invoices", "انوائس"))}</h3>` + s.invoices.map(invoiceHtml).join("") : ""}
      ${(s.receipts || []).length ? `<h3>${esc(tt("Receipts (record only)", "رسیدیں (ریکارڈ)"))}</h3>` +
        s.receipts.map((r) => `<p class="fn-meta"><b>${esc(r.receipt_no)}</b> · ${money((r.amount_minor ?? 0) / 100, r.currency)} · ${esc(r.note || "")}</p>`).join("") : ""}
    </div>`;
  }

  function adminRowHtml(s, canManage) {
    return `<div class="list-card" data-p19-admin-sub="${esc(s.id)}">
      <b>${esc(s.user_name || s.user_id)}</b> <span class="fn-meta">(${esc(s.user_role || "")})</span>
      · ${esc(s.plan_name || s.plan_key)}
      <span class="pill">${lifecycleLabel(s.lifecycle_status)}</span>
      <span class="fn-meta">${money(s.price_snapshot, s.currency)}
      · ${esc(tt("paid through", "مدت ختم"))}: ${esc(when(s.paid_through))}
      · ${esc(tt("grace ends", "رعایت ختم"))}: ${esc(when(s.grace_ends_at))}
      · ${esc(tt("invoices", "انوائس"))}: ${esc(s.invoice_count ?? 0)}
      ${s.cancel_at_period_end ? "· " + esc(tt("cancels at period end", "مدت آخر پر منسوخ")) : ""}</span>
      ${canManage && !["cancelled", "expired"].includes(s.lifecycle_status) ? `
      <label>${esc(tt("Revoke reason *", "منسوخی وجہ *"))}
        <input data-p19-revoke-reason="${esc(s.id)}" maxlength="1000"></label>
      <button class="btn btn-ghost btn-sm" type="button" data-p19-revoke="${esc(s.id)}" data-immediate="0">${esc(tt("Revoke at period end", "مدت آخر پر منسوخ"))}</button>
      <button class="btn btn-outline btn-sm" type="button" data-p19-revoke="${esc(s.id)}" data-immediate="1">${esc(tt("Revoke now", "ابھی منسوخ"))}</button>` : ""}
      <div data-p19-admin-out="${esc(s.id)}"></div></div>`;
  }

  function grantFormHtml(plans) {
    const opts = (plans || []).map((p) =>
      `<option value="${esc(p.plan_key)}" data-institute="${esc(p.institute_id || "")}">${esc(p.name)} — ${money(p.price_usd)}/${esc(p.billing_period)} (${esc(p.audience)})</option>`).join("");
    return card(`<h2>${esc(tt("Grant / extend (record only)", "عطا / توسیع (ریکارڈ)"))}</h2>
      <form id="p19-grant"><div class="form-grid">
        <label>${esc(tt("User ID *", "صارف ID *"))} <input name="user_id" required autocomplete="off"></label>
        <label>${esc(tt("Plan", "پلان"))} <select name="plan" id="p19-grant-plan">${opts}</select></label>
        <label>${esc(tt("Days", "دن"))} <input name="days" type="number" min="1" max="3650" value="30" required></label>
        <label>${esc(tt("Trial", "ٹرائل"))} <input name="trial" type="checkbox"></label>
        <label>${esc(tt("Reason (at least 5 characters) *", "وجہ (کم از کم 5 حروف) *"))}
          <textarea name="reason" required minlength="5" maxlength="1000" rows="2"></textarea></label>
      </div>
      <button class="btn btn-primary" type="submit">${esc(tt("Grant (no charge)", "عطا کریں (کوئی چارج نہیں)"))}</button></form>`);
  }

  function configFormHtml(cfg, isAdmin) {
    return card(`<h2>${esc(tt("Lifecycle settings", "لائف سائیکل ترتیبات"))}</h2>
      <form id="p19-config"><div class="form-grid">
        <label>${esc(tt("Grace days (default)", "رعایت دن (طے شدہ)"))}
          <input name="grace_days_default" type="number" min="0" max="60" value="${esc(cfg?.grace_days_default ?? 7)}" ${isAdmin ? "" : "disabled"}></label>
        <label>${esc(tt("Renewal invoice lead days", "تجدید انوائس پیشگی دن"))}
          <input name="renewal_invoice_lead_days" type="number" min="0" max="30" value="${esc(cfg?.renewal_invoice_lead_days ?? 3)}" ${isAdmin ? "" : "disabled"}></label>
        <label>${esc(tt("Refund terms", "رقم واپسی شرائط"))}
          <textarea name="refund_terms" rows="3" maxlength="2000" ${isAdmin ? "" : "disabled"}>${esc(cfg?.refund_terms || "")}</textarea></label>
      </div>
      ${isAdmin ? `<button class="btn btn-primary" type="submit">${esc(tt("Save settings", "ترتیبات محفوظ کریں"))}</button>`
        : `<p class="fn-meta">${esc(tt("Only an admin can change these settings.", "صرف ایڈمن یہ ترتیبات بدل سکتا ہے۔"))}</p>`}
      </form>`);
  }

  function aggregateHtml(a) {
    const by = Object.entries(a?.by_lifecycle_status || {})
      .map(([k, v]) => `${lifecycleLabel(k)}: <b>${esc(v)}</b>`).join(" · ") || "—";
    const plans = (a?.by_plan || []).map((p) =>
      `${esc(p.plan_key)} × ${esc(p.n)}`).join(" · ") || "—";
    return card(`<h2>${esc(tt("Subscription totals (aggregate only)", "سبسکرپشن مجموعہ"))}</h2>
      <p>${by}</p><p class="fn-meta">${plans}</p>
      <p class="fn-meta">${esc(tt("Renewal invoices", "تجدید انوائس"))}: ${esc(a?.renewal_invoices ?? 0)}
      · ${esc(tt("Receipts", "رسیدیں"))}: ${esc(a?.receipts ?? 0)}
      · ${esc(tt("Money moved", "رقم چلی"))}: USD 0.00</p>${offNote()}`);
  }

  async function mountMine(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    const render = async (msg) => {
      const data = await rpc("tuvio_my_subscription_lifecycle");
      const subs = data?.subscriptions || [];
      const ents = (data?.entitlements?.benefits || []).join(", ");
      el.innerHTML = `${msg || ""}${offNote()}${card(`
        <h2>${esc(tt("My subscription", "میری سبسکرپشن"))}</h2>
        <p class="fn-meta">${esc(tt("Active benefits", "فعال فوائد"))}: ${esc(ents || tt("none yet", "ابھی کوئی نہیں"))}</p>
        ${subs.length ? subs.map(mySubHtml).join("")
          : `<p class="lead">${esc(tt("No subscription yet. See plans and preview the full total before anything is granted.", "ابھی کوئی سبسکرپشن نہیں۔ پلان دیکھیں اور عطا سے پہلے مکمل مجموعہ دیکھیں۔"))}</p>`}
        <p><a class="btn btn-outline btn-sm" href="/plans">${esc(tt("View plans", "پلان دیکھیں"))}</a></p>`)}
        <div id="p19-preview"></div>`;
      const act = async (fn, done) => { try { await fn(); await render(okHtml(done)); }
        catch (e) { el.insertAdjacentHTML("afterbegin", errHtml(e)); } };
      el.querySelectorAll("[data-p19-cancel]").forEach((b) => b.addEventListener("click", () =>
        act(() => rpc("tuvio_my_cancel_subscription",
          { p_subscription_id: b.dataset.p19Cancel, p_reason: "owner cancel at period end", p_immediate: false }),
          tt("Will cancel at period end. Benefits continue until then.", "مدت کے آخر پر منسوخ ہوگی۔ فوائد تب تک جاری رہیں گے۔"))));
      el.querySelectorAll("[data-p19-resume]").forEach((b) => b.addEventListener("click", () =>
        act(() => rpc("tuvio_my_resume_subscription", { p_subscription_id: b.dataset.p19Resume }),
          tt("Subscription kept.", "سبسکرپشن جاری رکھی گئی۔"))));
      el.querySelectorAll("[data-p19-invoice]").forEach((b) => b.addEventListener("click", () =>
        act(() => rpc("tuvio_generate_renewal_invoice", { p_subscription_id: b.dataset.p19Invoice }),
          tt("Renewal invoice recorded (no charge).", "تجدید انوائس درج ہو گئی (کوئی چارج نہیں)۔"))));
      el.querySelectorAll("[data-p19-receipt]").forEach((b) => b.addEventListener("click", async () => {
        const out = el.querySelector(`[data-p19-receipt-out="${b.dataset.p19Receipt}"]`);
        try {
          const r = await rpc("tuvio_issue_subscription_receipt", { p_invoice_id: b.dataset.p19Receipt });
          if (out) out.innerHTML = ` <b>${esc(r.receipt_no)}</b> ${esc(r.note || "")}`;
        } catch (e) { if (out) out.innerHTML = errHtml(e); }
      }));
    };
    await render("");
  }

  async function mountAdmin(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    const role = state().profile?.role;
    if (role === "ceo") {
      el.innerHTML = aggregateHtml(await rpc("tuvio_ceo_subscription_aggregate"));
      return;
    }
    const isAdmin = ["admin", "super_admin"].includes(role);
    const render = async (filter, msg) => {
      let data;
      try {
        data = await rpc("tuvio_admin_subscription_lifecycle",
          { p_lifecycle_status: filter || null, p_limit: 100 });
      } catch (e) {
        el.innerHTML = `<p class="note amber" role="alert">${esc(tt(
          "Admin or finance access only — enforced by the database. CEO accounts see totals only.",
          "صرف ایڈمن یا مالی رسائی — ڈیٹا بیس نافذ کرتا ہے۔ CEO صرف مجموعہ دیکھتا ہے۔"))}</p>${errHtml(e)}`;
        return;
      }
      const subs = data?.subscriptions || [];
      el.innerHTML = `${msg || ""}${offNote()}
        ${data?.can_manage ? grantFormHtml(data.plans) : ""}
        ${configFormHtml(data?.config, isAdmin)}
        ${card(`<h2>${esc(tt("Subscriptions", "سبسکرپشنز"))} (${esc(subs.length)})</h2>
          <label>${esc(tt("Lifecycle status", "حالت"))} <select id="p19-filter">
            <option value="">${esc(tt("All", "تمام"))}</option>
            ${["trial", "active_record_only", "past_due_grace", "paused", "cancelled", "expired"]
              .map((s) => `<option value="${s}"${s === filter ? " selected" : ""}>${lifecycleLabel(s)}</option>`).join("")}
          </select></label>
          ${data?.can_manage ? `<button class="btn btn-outline btn-sm" type="button" id="p19-sweep">${esc(tt("Run grace/expiry sweep", "رعایت/اختتام sweep چلائیں"))}</button>` : ""}
          ${subs.length ? subs.map((s) => adminRowHtml(s, data.can_manage)).join("")
            : `<p class="lead">${esc(tt("No subscriptions in this state.", "اس حالت میں کوئی سبسکرپشن نہیں۔"))}</p>`}`)}`;
      el.querySelector("#p19-filter")?.addEventListener("change", (ev) =>
        render(ev.target.value, "").catch((e) => { el.innerHTML = errHtml(e); }));
      el.querySelector("#p19-sweep")?.addEventListener("click", async () => {
        try {
          const r = await rpc("tuvio_subscription_lifecycle_sweep");
          await render(filter, okHtml(`${tt("Sweep done", "Sweep مکمل")}: grace ${r.entered_past_due_grace}, expired ${r.expired}, cancelled ${r.cancelled_at_period_end}`));
        } catch (e) { el.insertAdjacentHTML("afterbegin", errHtml(e)); }
      });
      el.querySelector("#p19-grant")?.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget);
        const sel = el.querySelector("#p19-grant-plan");
        const institute = sel?.selectedOptions?.[0]?.dataset?.institute || "";
        try {
          await rpc("tuvio_sub_admin_grant", {
            p_user_id: String(f.get("user_id") || "").trim(),
            p_plan_key: String(f.get("plan") || ""),
            p_days: Number(f.get("days") || 30),
            p_institute_id: institute || null,
            p_trial: !!f.get("trial"),
            p_reason: String(f.get("reason") || "").trim() });
          await render(filter, okHtml(tt("Granted (record only, no charge).", "عطا ہو گئی (ریکارڈ، کوئی چارج نہیں)۔")));
        } catch (e) { ev.currentTarget.insertAdjacentHTML("afterend", errHtml(e)); }
      });
      el.querySelector("#p19-config")?.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget);
        try {
          await rpc("tuvio_admin_set_subscription_lifecycle", { p_patch: {
            grace_days_default: Number(f.get("grace_days_default")),
            renewal_invoice_lead_days: Number(f.get("renewal_invoice_lead_days")),
            refund_terms: String(f.get("refund_terms") || "").trim() } });
          await render(filter, okHtml(tt("Settings saved.", "ترتیبات محفوظ ہو گئیں۔")));
        } catch (e) { ev.currentTarget.insertAdjacentHTML("afterend", errHtml(e)); }
      });
      el.querySelectorAll("[data-p19-revoke]").forEach((b) => b.addEventListener("click", async () => {
        const reason = el.querySelector(`[data-p19-revoke-reason="${b.dataset.p19Revoke}"]`)?.value?.trim();
        try {
          await rpc("tuvio_sub_admin_revoke", {
            p_subscription_id: b.dataset.p19Revoke, p_reason: reason || "",
            p_immediate: b.dataset.immediate === "1" });
          await render(filter, okHtml(tt("Revoked (record only).", "منسوخ ہو گئی (ریکارڈ)۔")));
        } catch (e) { b.insertAdjacentHTML("afterend", errHtml(e)); }
      }));
    };
    await render("", "");
  }

  const P19 = {
    "my-subscription": [tt("My subscription", "میری سبسکرپشن"),
      tt("Your plan, benefits, renewal schedule, invoices and receipts. Record-only while payments are OFF.",
         "آپ کا پلان، فوائد، تجدید شیڈول، انوائس اور رسیدیں۔ ادائیگیاں بند ہونے پر صرف ریکارڈ۔"),
      (el) => mountMine(el)],
    "admin/subscriptions": [tt("Subscriptions", "سبسکرپشنز"),
      tt("Grant, revoke, grace/expiry sweep and lifecycle settings. Admin/finance only; CEO sees totals. No charges.",
         "عطا، منسوخی، رعایت/اختتام sweep اور ترتیبات۔ صرف ایڈمن/مالی؛ CEO مجموعہ دیکھتا ہے۔ کوئی چارج نہیں۔"),
      (el) => mountAdmin(el)]
  };
  if (typeof document !== "undefined" && typeof PAGES !== "undefined") {
    Object.entries(P19).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  if (typeof window !== "undefined") {
    const origAfter = window.TuvioFunctional?.afterRender;
    if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p19Wrapped) {
      window.TuvioFunctional.__p19Wrapped = true;
      window.TuvioFunctional.afterRender = async (page) => {
        await origAfter(page);
        if (P19[page]) {
          const el = document.querySelector("#fn-main");
          if (el) { try { await P19[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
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
    const perms = state().permissions || [];
    const add = (href, label) => {
      if (nav.querySelector(`a[href="${href}"]`)) return;
      const a = document.createElement("a");
      a.href = href; a.textContent = label; nav.appendChild(a);
    };
    add("/my-subscription", tt("My subscription", "میری سبسکرپشن"));
    if (["admin", "super_admin", "ceo"].includes(role)
        || perms.some((p) => p.startsWith("finance_"))) {
      add("/admin/subscriptions", tt("Subscriptions", "سبسکرپشنز"));
    }
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => { clearTimeout(window.__p19T); window.__p19T = setTimeout(tick, 160); })
      .observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P19[startPage]) render(false);
  }
  const api = { routes: Object.keys(P19),
    rpcs: ["tuvio_my_subscription_lifecycle", "tuvio_my_cancel_subscription",
      "tuvio_my_resume_subscription", "tuvio_generate_renewal_invoice",
      "tuvio_issue_subscription_receipt", "tuvio_admin_subscription_lifecycle",
      "tuvio_sub_admin_grant", "tuvio_sub_admin_revoke",
      "tuvio_subscription_lifecycle_sweep",
      "tuvio_admin_set_subscription_lifecycle",
      "tuvio_ceo_subscription_aggregate",
      "tuvio_subscription_checkout_preview", "tuvio_entitlement_check"],
    previewHtml, mySubHtml, adminRowHtml, grantFormHtml, configFormHtml,
    aggregateHtml, lifecycleLabel };
  if (typeof window !== "undefined") window.LerestaPhase19B = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
