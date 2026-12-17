"use strict";
/* Phase 31C (2026-12-17): learner billing overview (migration
   0102), route /learner/billing, audit rows 53/58. Replaces the
   phase8 invoices-only billing page (must load after phase8.js --
   coordinator wires it, README-patch.md): own subscription
   plan/status/renewal with cancel/resume, record-only invoices
   and receipts, payment-due fee items, refund/dispute status,
   credits balance and own billing export, all from the own-only
   tuvio_my_billing_overview RPC. Payments/home-tuition/
   verification-fee stay OFF: no card field exists anywhere on
   this page, no payment method is stored, every amount is a
   record with money_moved=false and checkout is refused
   server-side (payments_disabled). Admin/super_admin may look up
   one learner read-only (server: admin/finance_read only, CEO
   aggregate-only). HAMNA is separate/unlinked; Quran is a subject
   like any other and has no billing surface here. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined"
    ? window.TuvioFunctional?.state || {} : {});
  const db = () => (typeof window !== "undefined"
    ? window.TuvioAPI?.browserClient?.() : null);
  const unwrap = (res) => {
    if (res?.error) throw new Error(res.error.message || "Request failed");
    return res?.data;
  };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const role = () => state().profile?.role;
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt(
    "That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const when = (iso) => {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleDateString(undefined,
        { dateStyle: "medium" });
    } catch { return String(iso).slice(0, 10); }
  };
  const money = (amount, currency) =>
    `${esc(currency || "USD")} ${Number(amount || 0).toFixed(2)}`;
  const statusLabel = (s) => ({
    trial: tt("Trial", "ٹرائل"),
    active_record_only: tt("Active (record only)", "فعال (صرف ریکارڈ)"),
    past_due_grace: tt("Past due — grace period", "واجب الادا — مہلت"),
    paused: tt("Paused", "روکا ہوا"),
    cancelled: tt("Cancelled", "منسوخ"),
    expired: tt("Expired", "ختم شدہ"),
    draft: tt("Draft", "مسودہ"),
    issued_record_only: tt("Issued (record only)", "جاری (صرف ریکارڈ)"),
    void: tt("Void", "کالعدم"),
    recorded_no_charge: tt("Recorded — no charge", "ریکارڈ — کوئی چارج نہیں"),
    waived: tt("Waived", "معاف"),
    settled_record_only: tt("Settled (record only)", "طے شدہ (صرف ریکارڈ)"),
    open: tt("Open", "کھلا"),
    pending: tt("Pending", "زیر التواء"),
    credited: tt("Credited", "کریڈٹ مل گیا"),
  }[s] || s || "");

  const offNote = (d) => `<p class="note amber">${esc(tt(
    "Payments are OFF. Everything on this page is a record only: no money has moved, nothing is payable now, no card is asked for or stored, and checkout is switched off. Home tuition and the verification fee are OFF too.",
    "ادائیگیاں بند ہیں۔ اس صفحے پر سب کچھ صرف ریکارڈ ہے: کوئی رقم نہیں گئی، ابھی کچھ واجب الادا نہیں، کارڈ نہیں مانگا جاتا۔"))}
    ${d?.payment_method?.note ? `<br>${esc(d.payment_method.note)}` : ""}</p>`;

  function subscriptionHtml(s, opts) {
    const adminView = !!(opts && opts.adminView);
    const actions = adminView ? "" : `<p>
      ${s.can_resume ? `<button type="button" class="btn btn-primary btn-sm" data-p31c-resume="${esc(s.id)}">${esc(tt("Keep my subscription (undo cancel)", "سبسکرپشن جاری رکھیں"))}</button>` : ""}
      ${s.can_cancel && !s.cancel_at_period_end ? `<button type="button" class="btn btn-ghost btn-sm" data-p31c-cancel="${esc(s.id)}">${esc(tt("Cancel at period end", "مدت کے آخر پر منسوخ کریں"))}</button>
      <button type="button" class="btn btn-ghost btn-sm" data-p31c-cancel-now="${esc(s.id)}">${esc(tt("Cancel now", "ابھی منسوخ کریں"))}</button>` : ""}
      ${s.can_cancel && !s.cancel_at_period_end ? `<button type="button" class="btn btn-ghost btn-sm" data-p31c-renewal-invoice="${esc(s.id)}">${esc(tt("Create renewal invoice record", "تجدید انوائس ریکارڈ بنائیں"))}</button>` : ""}
    </p>`;
    return `<div class="list-card"><h3>${esc(s.plan_name || s.plan_key)}
      ${s.is_current ? `<span class="badge">${esc(tt("Current", "موجودہ"))}</span>` : ""}
      <span class="badge">${esc(statusLabel(s.lifecycle_status))}</span></h3>
      <p><b>${money(s.price_snapshot, s.currency)}</b> / ${esc(s.billing_period || "month")}
        <span class="fn-meta">(${esc(tt("record only, nothing charged", "صرف ریکارڈ، کوئی چارج نہیں"))})</span></p>
      <p class="fn-meta">${esc(tt("Period", "مدت"))}: ${esc(when(s.current_period_start))} – ${esc(when(s.current_period_end))}
        · ${esc(tt("Paid through", "ادائیگی تک"))}: ${esc(when(s.paid_through))}
        ${s.trial_ends_at ? `· ${esc(tt("Trial ends", "ٹرائل ختم"))}: ${esc(when(s.trial_ends_at))}` : ""}
        ${s.grace_ends_at ? `· ${esc(tt("Grace ends", "مہلت ختم"))}: ${esc(when(s.grace_ends_at))}` : ""}<br>
        ${s.cancel_at_period_end
          ? esc(tt("Cancels at period end — no renewal, no charge.", "مدت کے آخر پر منسوخ — کوئی تجدید یا چارج نہیں۔"))
          : s.next_renewal_at
            ? `${esc(tt("Next renewal (record only, no automatic charge)", "اگلی تجدید (صرف ریکارڈ، خودکار چارج نہیں)"))}: ${esc(when(s.next_renewal_at))}`
            : esc(tt("No renewal scheduled.", "کوئی تجدید مقرر نہیں۔"))}</p>
      ${actions}</div>`;
  }

  function invoiceHtml(i, opts) {
    const adminView = !!(opts && opts.adminView);
    return `<div class="list-card"><h4>${esc(i.invoice_no)}
      <span class="badge">${esc(statusLabel(i.status))}</span></h4>
      <p>${esc(i.description || i.kind || "")}<br>
      <b>${money(i.amount, i.currency)}</b>
      <span class="fn-meta">· ${esc(when(i.created_at))}
      ${i.period_start ? `· ${esc(when(i.period_start))} – ${esc(when(i.period_end))}` : ""}
      · ${esc(tt("record only, money moved: no", "صرف ریکارڈ، رقم نہیں گئی"))}
      ${i.receipt_no ? `· ${esc(tt("Receipt", "رسید"))} ${esc(i.receipt_no)}` : ""}</span></p>
      ${!adminView && !i.receipt_no && i.status !== "void"
        ? `<p><button type="button" class="btn btn-ghost btn-sm" data-p31c-receipt="${esc(i.id)}">${esc(tt("Issue receipt record", "رسید ریکارڈ جاری کریں"))}</button></p>` : ""}
    </div>`;
  }

  function receiptHtml(r) {
    return `<div class="list-card"><h4>${esc(r.receipt_no)}
      <span class="badge">${esc(statusLabel(r.status))}</span></h4>
      <p><b>${money(r.amount, r.currency)}</b>
      <span class="fn-meta">· ${esc(when(r.created_at))} · ${esc(r.note || "")}</span></p></div>`;
  }

  function paymentDueHtml(d) {
    const due = d?.payment_due || {};
    const totals = (due.totals_by_currency || []).map((x) =>
      `<b>${money(x.amount, x.currency)}</b> (${esc(x.items)} ${esc(tt("items", "اشیاء"))})`).join(" · ");
    const items = (due.items || []).map((i) => `<div class="list-card">
      <h4>${esc(i.invoice_no)} <span class="badge">${esc(statusLabel(i.status))}</span></h4>
      <p>${esc(i.description || i.kind || "")}<br><b>${money(i.amount, i.currency)}</b>
      <span class="fn-meta">· ${esc(tt("not payable now — payments OFF, money moved: no", "ابھی واجب الادا نہیں — ادائیگیاں بند، رقم نہیں گئی"))}</span></p></div>`).join("");
    const fees = (due.fee_items || []).map((f) => `<div class="list-card">
      <h4>${esc(tt("Booking fee", "بکنگ فیس"))} — ${esc(f.event_type || "")}
      <span class="badge">${esc(statusLabel(f.status))}</span></h4>
      <p><b>${money(f.fee_amount, f.currency)}</b>
      <span class="fn-meta">${f.invoice_no ? `· ${esc(tt("Invoice", "انوائس"))} ${esc(f.invoice_no)}` : ""}
      ${f.entitlement ? `· ${esc(tt("Entitlement", "حق"))}: ${esc(f.entitlement)}` : ""}
      ${f.waive_reason ? `· ${esc(f.waive_reason)}` : ""}
      · ${esc(when(f.created_at))} · ${esc(tt("recorded only, nothing charged", "صرف ریکارڈ، کوئی چارج نہیں"))}</span></p></div>`).join("");
    return `<h2>${esc(tt("Payment due (records only)", "واجب الادا (صرف ریکارڈ)"))}</h2>
      <p class="note">${esc(due.note || "")}
      ${totals ? `<br>${esc(tt("Recorded total", "ریکارڈ شدہ کل"))}: ${totals}` : ""}</p>
      ${items || `<p class="note">${esc(tt("No payment-due records. Nothing is owed while payments are OFF.", "کوئی واجب الادا ریکارڈ نہیں۔"))}</p>`}
      ${fees ? `<h3>${esc(tt("Booking fee records", "بکنگ فیس ریکارڈ"))}</h3>${fees}` : ""}`;
  }

  function refundsHtml(d) {
    const rows = d?.refunds_disputes || [];
    const sourceLabel = (s) => ({
      resource_refund: tt("Resource refund request", "وسائل ریفنڈ درخواست"),
      dispute_ticket: tt("Dispute ticket", "تنازع ٹکٹ"),
      makeup_or_credit_entitlement: tt("Make-up / credit entitlement", "میک اپ / کریڈٹ حق"),
      attendance_dispute: tt("Attendance dispute", "حاضری تنازع"),
      credit_refund: tt("Credit refund", "کریڈٹ ریفنڈ"),
    }[s] || s || "");
    return `<h2>${esc(tt("Refunds & disputes", "ریفنڈ اور تنازعات"))}</h2>
      ${d?.refund_terms ? `<p class="note">${esc(d.refund_terms)}</p>` : ""}
      ${rows.length ? rows.map((r) => `<div class="list-card">
        <h4>${esc(sourceLabel(r.source))} <span class="badge">${esc(statusLabel(r.status))}</span></h4>
        <p>${esc(r.detail || "")}
        <span class="fn-meta">· ${esc(when(r.created_at))}
        ${r.decision_note ? `· ${esc(r.decision_note)}` : ""}
        · ${esc(tt("money moved: no", "رقم نہیں گئی"))}</span></p></div>`).join("")
      : `<p class="note">${esc(tt("No refund or dispute records on your account.", "آپ کے اکاؤنٹ پر کوئی ریفنڈ یا تنازع ریکارڈ نہیں۔"))}</p>`}
      <p><a class="btn btn-ghost btn-sm" href="/support">${esc(tt("Open a support / dispute ticket", "سپورٹ / تنازع ٹکٹ کھولیں"))}</a></p>`;
  }

  function creditsHtml(d) {
    const c = d?.credits || {};
    const tx = (c.recent_transactions || []).map((x) =>
      `<p class="fn-meta">${esc(when(x.created_at))} · ${esc(x.reason || "")}
       · <b>${esc(x.delta > 0 ? "+" : "")}${esc(x.delta)}</b>
       ${x.balance_after !== null && x.balance_after !== undefined
         ? `· ${esc(tt("balance after", "بعد کا بیلنس"))} ${esc(x.balance_after)}` : ""}</p>`).join("");
    return `<h2>${esc(tt("Credits (points)", "کریڈٹس (پوائنٹس)"))}</h2>
      <div class="card"><p><b>${esc(c.balance ?? 0)}</b> ${esc(tt("credits", "کریڈٹس"))}
      <span class="fn-meta">(${esc(tt("promo", "پرومو"))} ${esc(c.promo_credits ?? 0)}
      · ${esc(tt("purchased", "خریدے ہوئے"))} ${esc(c.purchased_credits ?? 0)})</span></p>
      <p class="note">${esc(c.note || "")}</p>${tx}
      <p><a class="btn btn-ghost btn-sm" href="/credits">${esc(tt("Credits page", "کریڈٹس صفحہ"))}</a>
      <a class="btn btn-ghost btn-sm" href="/credits/expiry">${esc(tt("Credit expiry & ledger", "کریڈٹ میعاد و لیجر"))}</a></p></div>`;
  }

  function billingHtml(d, opts) {
    const adminView = !!(opts && opts.adminView);
    const subs = d?.subscriptions || [];
    const invoices = d?.invoices || [];
    const receipts = d?.receipts || [];
    const checkout = d?.checkout || {};
    return `${offNote(d)}
      ${adminView ? `<p class="note">${esc(tt("Admin read-only view of one learner's billing. Actions are disabled here; the learner controls cancel/resume on their own account.", "ایڈمن صرف مطالعہ منظر۔"))}
        ${d?.account ? `<br>${esc(d.account.display_name || "")} · ${esc(d.account.role || "")}` : ""}</p>` : ""}
      <h2>${esc(tt("Subscription", "سبسکرپشن"))}</h2>
      ${subs.length ? subs.map((s) => subscriptionHtml(s, opts)).join("")
        : `<p class="note">${esc(tt("No subscription record yet. Plans are record-only while payments are OFF — an admin can grant a plan, and checkout below will refuse and charge nothing.", "ابھی کوئی سبسکرپشن ریکارڈ نہیں۔"))}</p>`}
      ${(d?.entitlements || []).length
        ? `<p class="fn-meta">${esc(tt("Active benefits", "فعال فوائد"))}: ${esc((d.entitlements || []).join(", "))}</p>` : ""}
      <div class="card"><h3>${esc(tt("Payment method & checkout", "ادائیگی کا طریقہ و چیک آؤٹ"))}</h3>
        <p>${esc(tt("No payment method on file. No card details are collected or stored on Leresta.", "کوئی ادائیگی طریقہ محفوظ نہیں۔ کارڈ تفصیلات جمع نہیں کی جاتیں۔"))}</p>
        ${checkout.plan_name ? `<p class="fn-meta">${esc(checkout.plan_name)} — ${money(checkout.price_usd, "USD")} / ${esc(checkout.billing_period || "month")} · ${esc(checkout.note || "")}</p>` : ""}
        ${!adminView && checkout.plan_id
          ? `<p><button type="button" class="btn btn-primary btn-sm" data-p31c-checkout="${esc(checkout.plan_id)}">${esc(tt("Pay / checkout", "ادائیگی / چیک آؤٹ"))}</button></p>
             <div id="p31c-checkout-msg" aria-live="polite"></div>` : ""}
      </div>
      ${paymentDueHtml(d)}
      <h2>${esc(tt("Invoices (record only)", "انوائس (صرف ریکارڈ)"))}</h2>
      ${invoices.length ? invoices.map((i) => invoiceHtml(i, opts)).join("")
        : `<p class="note">${esc(tt("No invoices yet — none is invented to fill this page.", "ابھی کوئی انوائس نہیں۔"))}</p>`}
      <h2>${esc(tt("Receipts (record only)", "رسیدیں (صرف ریکارڈ)"))}</h2>
      ${receipts.length ? receipts.map(receiptHtml).join("")
        : `<p class="note">${esc(tt("No receipts yet. A receipt here acknowledges a record, not a payment.", "ابھی کوئی رسید نہیں۔"))}</p>`}
      ${refundsHtml(d)}
      ${creditsHtml(d)}
      ${adminView ? "" : `<h2>${esc(tt("Export my billing summary", "بلنگ خلاصہ برآمد کریں"))}</h2>
      <div class="card"><p>${esc(tt("Download your own subscription, invoice, receipt, fee and credits summary. It contains no card or contact details.", "اپنا بلنگ خلاصہ ڈاؤن لوڈ کریں۔"))}</p>
      <p><button type="button" class="btn btn-primary btn-sm" data-p31c-export="csv">${esc(tt("Download CSV", "CSV ڈاؤن لوڈ"))}</button>
      <button type="button" class="btn btn-ghost btn-sm" data-p31c-export="json">${esc(tt("Download JSON", "JSON ڈاؤن لوڈ"))}</button></p>
      <div id="p31c-export-msg" aria-live="polite"></div></div>`}`;
  }

  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; a.click();
    URL.revokeObjectURL(a.href);
  }

  async function mountBilling(el, adminUserId) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))}
        <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    const adminView = !!adminUserId;
    const data = adminView
      ? await rpc("tuvio_admin_learner_billing", { p_user_id: adminUserId })
      : await rpc("tuvio_my_billing_overview", {});
    const adminBox = !adminView && ["admin", "super_admin"].includes(role())
      ? `<div class="card"><h3>${esc(tt("Admin: view one learner's billing (read-only)", "ایڈمن: ایک لرنر کی بلنگ دیکھیں"))}</h3>
         <label>${esc(tt("Learner user ID", "لرنر یوزر آئی ڈی"))}
           <input id="p31c-admin-user" type="text" autocomplete="off"></label>
         <p><button type="button" class="btn btn-ghost btn-sm" data-p31c-admin-view="1">${esc(tt("View billing", "بلنگ دیکھیں"))}</button></p>
         <div id="p31c-admin-msg" aria-live="polite"></div></div>` : "";
    el.innerHTML = adminBox + billingHtml(data, { adminView })
      + (adminView ? `<p><button type="button" class="btn btn-ghost btn-sm" data-p31c-admin-back="1">${esc(tt("Back to my billing", "میری بلنگ پر واپس"))}</button></p>` : "");
    const rerun = () => mountBilling(el, adminUserId);
    const act = async (btn, fn) => {
      btn.disabled = true;
      try { await fn(); await rerun(); }
      catch (e) { el.insertAdjacentHTML("afterbegin", errHtml(e)); btn.disabled = false; }
    };
    el.querySelectorAll("[data-p31c-cancel]").forEach((b) =>
      b.addEventListener("click", () => act(b, () =>
        rpc("tuvio_my_cancel_subscription",
          { p_subscription_id: b.dataset.p31cCancel, p_reason: "", p_immediate: false }))));
    el.querySelectorAll("[data-p31c-cancel-now]").forEach((b) =>
      b.addEventListener("click", () => {
        if (typeof confirm === "function" && !confirm(tt(
          "Cancel now? Benefits end immediately. No charge or refund is involved while payments are OFF.",
          "ابھی منسوخ کریں؟"))) return;
        act(b, () => rpc("tuvio_my_cancel_subscription",
          { p_subscription_id: b.dataset.p31cCancelNow, p_reason: "", p_immediate: true }));
      }));
    el.querySelectorAll("[data-p31c-resume]").forEach((b) =>
      b.addEventListener("click", () => act(b, () =>
        rpc("tuvio_my_resume_subscription",
          { p_subscription_id: b.dataset.p31cResume }))));
    el.querySelectorAll("[data-p31c-renewal-invoice]").forEach((b) =>
      b.addEventListener("click", () => act(b, () =>
        rpc("tuvio_generate_renewal_invoice",
          { p_subscription_id: b.dataset.p31cRenewalInvoice }))));
    el.querySelectorAll("[data-p31c-receipt]").forEach((b) =>
      b.addEventListener("click", () => act(b, () =>
        rpc("tuvio_issue_subscription_receipt",
          { p_invoice_id: b.dataset.p31cReceipt }))));
    el.querySelectorAll("[data-p31c-checkout]").forEach((b) =>
      b.addEventListener("click", async () => {
        const msg = el.querySelector("#p31c-checkout-msg");
        b.disabled = true;
        try {
          await rpc("tuvio_checkout_subscription",
            { p_plan_id: b.dataset.p31cCheckout });
          if (msg) msg.innerHTML = errHtml(new Error(tt(
            "Unexpected: checkout did not refuse. Nothing was charged here; tell support.",
            "غیر متوقع جواب۔")));
        } catch (e) {
          if (msg) msg.innerHTML = `<p class="note" role="alert">${esc(tt(
            "Checkout refused as expected — payments are OFF and nothing was charged.",
            "چیک آؤٹ مسترد — ادائیگیاں بند ہیں، کوئی چارج نہیں ہوا۔"))}<br>${esc(e?.message || "")}</p>`;
        } finally { b.disabled = false; }
      }));
    el.querySelectorAll("[data-p31c-export]").forEach((b) =>
      b.addEventListener("click", async () => {
        const msg = el.querySelector("#p31c-export-msg");
        b.disabled = true;
        try {
          const ex = await rpc("tuvio_my_billing_export", {});
          if (b.dataset.p31cExport === "json") {
            download("leresta-billing-summary.json",
              JSON.stringify(ex.overview || ex, null, 2), "application/json");
          } else {
            download(ex.filename || "leresta-billing-summary.csv",
              ex.csv || "", "text/csv");
          }
          if (msg) msg.innerHTML = `<p class="note">${esc(tt(
            "Export downloaded. It is a record-only summary; no money has moved.",
            "برآمد ڈاؤن لوڈ ہو گئی۔"))}</p>`;
        } catch (e) { if (msg) msg.innerHTML = errHtml(e); }
        finally { b.disabled = false; }
      }));
    el.querySelector("[data-p31c-admin-view]")?.addEventListener("click", async (ev) => {
      const id = el.querySelector("#p31c-admin-user")?.value?.trim();
      const msg = el.querySelector("#p31c-admin-msg");
      if (!id) { if (msg) msg.innerHTML = errHtml(new Error(tt("Enter a learner user ID first.", "پہلے یوزر آئی ڈی لکھیں۔"))); return; }
      ev.target.disabled = true;
      try { await mountBilling(el, id); }
      catch (e) { if (msg) msg.innerHTML = errHtml(e); ev.target.disabled = false; }
    });
    el.querySelector("[data-p31c-admin-back]")?.addEventListener("click",
      () => mountBilling(el));
  }

  const P31C = {
    "learner/billing": [tt("Billing & invoices", "بلنگ اور انوائس"),
      tt("Your subscription, renewal, record-only invoices and receipts, payment-due records, refunds, disputes, credits and export. Payments are OFF; no money moves and no card is collected.",
         "آپ کی سبسکرپشن، تجدید، ریکارڈ انوائس و رسید، ریفنڈ، تنازع، کریڈٹس اور برآمد۔ ادائیگیاں بند ہیں۔"),
      mountBilling]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P31C).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p31cWrapped) {
    window.TuvioFunctional.__p31cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P31C[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P31C[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    if (["learner", "guardian", "student", "parent"].includes(role())
        && !nav.querySelector('a[href="/learner/billing"]')) {
      const a = document.createElement("a");
      a.href = "/learner/billing";
      a.textContent = tt("Billing & invoices", "بلنگ و انوائس");
      nav.appendChild(a);
    }
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p31cT);
      window.__p31cT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P31C[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { billingHtml, subscriptionHtml, invoiceHtml, receiptHtml,
    paymentDueHtml, refundsHtml, creditsHtml, offNote, statusLabel, money,
    routes: Object.keys(P31C),
    rpcs: ["tuvio_my_billing_overview", "tuvio_admin_learner_billing",
      "tuvio_my_billing_export", "tuvio_my_cancel_subscription",
      "tuvio_my_resume_subscription", "tuvio_generate_renewal_invoice",
      "tuvio_issue_subscription_receipt", "tuvio_checkout_subscription"] };
  if (typeof window !== "undefined") window.LerestaPhase31C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
