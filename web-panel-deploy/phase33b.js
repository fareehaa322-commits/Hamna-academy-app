"use strict";
/* Phase 33B (2026-12-17): learner overview billing widgets +
   admin/finance learner search picker (migration 0107; Phase 31C
   remainders, audit rows 53/58). Must load AFTER phase31c.js.
   - /learner/overview: subscription / payment-due (record-only) /
     credits / next class & trial / open refunds-disputes widgets
     from the own-only tuvio_my_learner_overview_widgets RPC,
     appended under the existing dashboard (its content is not
     replaced). A guardian may filter next class/trial by their own
     child; billing stays on the guardian account.
   - /learner/billing: search picker (name/email fragment) added to
     the admin lookup, replacing raw-ID-only (the ID box stays as a
     fallback). Finance-read staff (finance_read permission or the
     0100 finance scope) get the same picker + a read-only billing
     view and a nav entry; the server enforces admin/finance_read
     and denies CEO per-user and HR scope.
   Payments/home-tuition/verification-fee stay OFF: no card field,
   no pay button here, every amount is a record with
   money_moved=false, checkout on /learner/billing still refuses
   server-side (payments_disabled). HAMNA separate/unlinked; Quran
   is a subject like any other. */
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
  const when = (iso) => {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleString(undefined,
        { dateStyle: "medium", timeStyle: "short" });
    } catch { return String(iso).slice(0, 16); }
  };
  const day = (iso) => {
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
    requested: tt("Requested", "درخواست شدہ"),
    accepted: tt("Accepted", "قبول شدہ"),
    scheduled: tt("Scheduled", "مقرر"),
    active: tt("Active", "فعال"),
    suspended: tt("Suspended", "معطل"),
    learner: tt("Learner", "طالب علم"),
    guardian: tt("Guardian", "سرپرست"),
  }[s] || s || "");

  const offLine = () => `<p class="note amber">${esc(tt(
    "Payments are OFF: these are records only — no money has moved, nothing is payable now, no card is asked for or stored, and checkout is switched off. Home tuition and the verification fee are OFF too.",
    "ادائیگیاں بند ہیں: یہ صرف ریکارڈ ہیں — کوئی رقم نہیں گئی، ابھی کچھ واجب الادا نہیں، کارڈ نہیں مانگا جاتا۔"))}</p>`;

  function subscriptionWidget(d) {
    const sub = d?.subscription || {};
    const cur = sub.current;
    if (!cur) {
      const co = sub.checkout || {};
      return `<div class="list-card"><h3>${esc(tt("Subscription", "سبسکرپشن"))}</h3>
        <p>${esc(tt("No subscription record yet.", "ابھی کوئی سبسکرپشن ریکارڈ نہیں۔"))}
        ${co.plan_name ? `<span class="fn-meta">${esc(co.plan_name)} — ${money(co.price_usd, "USD")} / ${esc(co.billing_period || "month")} · ${esc(tt("checkout is OFF and charges nothing", "چیک آؤٹ بند ہے، کوئی چارج نہیں"))}</span>` : ""}</p>
        <p><a class="btn btn-ghost btn-sm" href="/learner/billing">${esc(tt("Billing & invoices", "بلنگ و انوائس"))}</a></p></div>`;
    }
    return `<div class="list-card"><h3>${esc(tt("Subscription", "سبسکرپشن"))} — ${esc(cur.plan_name || cur.plan_key)}
      <span class="badge">${esc(statusLabel(cur.lifecycle_status))}</span></h3>
      <p><b>${money(cur.price_snapshot, cur.currency)}</b> / ${esc(cur.billing_period || "month")}
      <span class="fn-meta">(${esc(tt("record only, nothing charged", "صرف ریکارڈ، کوئی چارج نہیں"))})</span><br>
      <span class="fn-meta">${esc(tt("Paid through", "ادائیگی تک"))}: ${esc(day(cur.paid_through))}
      ${cur.trial_ends_at ? `· ${esc(tt("Trial ends", "ٹرائل ختم"))}: ${esc(day(cur.trial_ends_at))}` : ""}
      ${cur.cancel_at_period_end
        ? `· ${esc(tt("Cancels at period end — no renewal, no charge", "مدت کے آخر پر منسوخ — کوئی تجدید یا چارج نہیں"))}`
        : cur.next_renewal_at
          ? `· ${esc(tt("Next renewal (record only, no automatic charge)", "اگلی تجدید (صرف ریکارڈ، خودکار چارج نہیں)"))}: ${esc(day(cur.next_renewal_at))}`
          : ""}</span></p>
      <p><a class="btn btn-ghost btn-sm" href="/learner/billing">${esc(tt("Manage on Billing & invoices", "بلنگ صفحے پر انتظام کریں"))}</a></p></div>`;
  }

  function paymentDueWidget(d) {
    const due = d?.payment_due || {};
    const totals = (due.totals_by_currency || []).map((x) =>
      `<b>${money(x.amount, x.currency)}</b> (${esc(x.items)} ${esc(tt("items", "اشیاء"))})`).join(" · ");
    return `<div class="list-card"><h3>${esc(tt("Payment due (records only)", "واجب الادا (صرف ریکارڈ)"))}</h3>
      ${totals
        ? `<p>${esc(tt("Recorded total", "ریکارڈ شدہ کل"))}: ${totals}<br>
           <span class="fn-meta">${esc(tt("Not payable now — payments are OFF and no money has moved.", "ابھی واجب الادا نہیں — ادائیگیاں بند ہیں، کوئی رقم نہیں گئی۔"))}</span></p>`
        : `<p>${esc(tt("No payment-due records. Nothing is owed while payments are OFF.", "کوئی واجب الادا ریکارڈ نہیں۔"))}</p>`}
      ${Number(due.fee_items || 0) > 0
        ? `<p class="fn-meta">${esc(due.fee_items)} ${esc(tt("booking fee record(s), recorded only", "بکنگ فیس ریکارڈ، صرف ریکارڈ"))}</p>` : ""}
      <p><a class="btn btn-ghost btn-sm" href="/learner/billing">${esc(tt("See billing records", "بلنگ ریکارڈ دیکھیں"))}</a></p></div>`;
  }

  function creditsWidget(d) {
    const c = d?.credits || {};
    return `<div class="list-card"><h3>${esc(tt("Credits", "کریڈٹس"))}</h3>
      <p><b>${esc(c.balance ?? 0)}</b> ${esc(tt("credits", "کریڈٹ"))}
      <span class="fn-meta">(${esc(tt("promo", "پرومو"))} ${esc(c.promo_credits ?? 0)} · ${esc(tt("purchased", "خریدے گئے"))} ${esc(c.purchased_credits ?? 0)})<br>
      ${esc(tt("Platform points, not cash. Buying credits is OFF while payments are OFF.", "پلیٹ فارم پوائنٹس، نقد نہیں۔ ادائیگیاں بند ہونے تک کریڈٹ خریدنا بند ہے۔"))}</span></p>
      <p><a class="btn btn-ghost btn-sm" href="/credits">${esc(tt("Credits page", "کریڈٹس صفحہ"))}</a></p></div>`;
  }

  function classWidget(label, b, emptyText) {
    if (!b) return `<div class="list-card"><h3>${esc(label)}</h3>
      <p>${esc(emptyText)}</p>
      <p><a class="btn btn-ghost btn-sm" href="/bookings">${esc(tt("Bookings", "بکنگز"))}</a></p></div>`;
    return `<div class="list-card"><h3>${esc(label)}
      <span class="badge">${esc(statusLabel(b.status))}</span></h3>
      <p><b>${esc(b.subject_text || tt("Lesson", "سبق"))}</b><br>
      <span class="fn-meta">${esc(when(b.starts_at))} – ${esc(when(b.ends_at))}
      ${b.timezone ? `· ${esc(b.timezone)}` : ""}</span></p>
      <p><a class="btn btn-ghost btn-sm" href="/bookings">${esc(tt("Open bookings (join link there)", "بکنگز کھولیں (جوائن لنک وہاں)"))}</a></p></div>`;
  }

  function disputesWidget(d) {
    const o = d?.open_refunds_disputes || {};
    const total = Number(o.total || 0);
    return `<div class="list-card"><h3>${esc(tt("Open refunds & disputes", "کھلے ریفنڈ و تنازع"))}</h3>
      ${total > 0
        ? `<p><b>${esc(total)}</b> ${esc(tt("open record(s)", "کھلا ریکارڈ"))}
           <span class="fn-meta">(${esc(tt("refunds", "ریفنڈ"))} ${esc(o.resource_refunds ?? 0)} ·
           ${esc(tt("dispute tickets", "تنازع ٹکٹ"))} ${esc(o.dispute_tickets ?? 0)} ·
           ${esc(tt("make-up/credit", "میک اپ/کریڈٹ"))} ${esc(o.makeup_or_credit_entitlements ?? 0)} ·
           ${esc(tt("attendance", "حاضری"))} ${esc(o.attendance_disputes ?? 0)})<br>
           ${esc(tt("While payments are OFF no refund can be executed and no money has moved.", "ادائیگیاں بند ہونے تک ریفنڈ نہیں ہو سکتا، کوئی رقم نہیں گئی۔"))}</span></p>`
        : `<p>${esc(tt("Nothing open. No refund or dispute is waiting.", "کچھ کھلا نہیں۔"))}</p>`}
      <p><a class="btn btn-ghost btn-sm" href="/learner/billing">${esc(tt("Refund & dispute records", "ریفنڈ و تنازع ریکارڈ"))}</a>
      <a class="btn btn-ghost btn-sm" href="/support">${esc(tt("Support", "معاونت"))}</a></p></div>`;
  }

  function widgetsHtml(d) {
    const children = d?.account?.children || [];
    const selected = d?.account?.selected_child_id || "";
    const picker = children.length ? `<div class="card">
      <label>${esc(tt("Next class / trial for", "اگلی کلاس / ٹرائل کس کے لیے"))}
        <select id="p33b-child">
          <option value="">${esc(tt("Whole account", "پورا اکاؤنٹ"))}</option>
          ${children.map((c) => `<option value="${esc(c.id)}"${c.id === selected ? " selected" : ""}>${esc(c.first_name)}</option>`).join("")}
        </select></label>
      <p class="fn-meta">${esc(tt("Children have no separate billing account — subscription, payment-due and credits above are this guardian account's records.",
        "بچوں کا الگ بلنگ اکاؤنٹ نہیں — سبسکرپشن وغیرہ اسی سرپرست اکاؤنٹ کے ریکارڈ ہیں۔"))}</p></div>` : "";
    return `<div id="p33b-widgets">
      <h2>${esc(tt("Billing & next class", "بلنگ اور اگلی کلاس"))}</h2>
      ${offLine()}
      ${picker}
      <div class="stat-grid">
        ${subscriptionWidget(d)}
        ${paymentDueWidget(d)}
        ${creditsWidget(d)}
        ${classWidget(tt("Next class", "اگلی کلاس"), d?.next_class,
          tt("No upcoming confirmed class.", "کوئی آنے والی مقرر کلاس نہیں۔"))}
        ${classWidget(tt("Next trial", "اگلا ٹرائل"), d?.next_trial,
          tt("No upcoming trial request.", "کوئی آنے والی ٹرائل درخواست نہیں۔"))}
        ${disputesWidget(d)}
      </div></div>`;
  }

  async function mountWidgets(el, childId) {
    const data = await rpc("tuvio_my_learner_overview_widgets",
      childId ? { p_child_id: childId } : {});
    const old = el.querySelector("#p33b-widgets");
    if (old) old.outerHTML = widgetsHtml(data);
    else el.insertAdjacentHTML("beforeend", widgetsHtml(data));
    el.querySelector("#p33b-child")?.addEventListener("change", async (ev) => {
      try { await mountWidgets(el, ev.target.value || null); }
      catch (e) { el.insertAdjacentHTML("beforeend", errHtml(e)); }
    });
    return data;
  }

  /* ---------------- admin/finance learner search picker -------- */
  function pickerHtml() {
    return `<div class="card" id="p33b-picker">
      <h3>${esc(tt("Find a learner (name or email)", "لرنر تلاش کریں (نام یا ای میل)"))}</h3>
      <p class="fn-meta">${esc(tt(
        "Search shows name, role and status only — never email or contact number. Every search is audit-logged. Pick a learner to open their read-only billing; the user-ID box remains as a fallback where shown.",
        "تلاش میں صرف نام، کردار اور حالت آتی ہے — ای میل یا نمبر کبھی نہیں۔ ہر تلاش آڈٹ میں درج ہوتی ہے۔"))}</p>
      <label>${esc(tt("Name or email fragment (at least 3 characters)", "نام یا ای میل کا حصہ (کم از کم 3 حروف)"))}
        <input id="p33b-q" type="search" autocomplete="off" maxlength="80"></label>
      <p><button type="button" class="btn btn-ghost btn-sm" data-p33b-search="1">${esc(tt("Search learners", "لرنر تلاش کریں"))}</button></p>
      <div id="p33b-results" aria-live="polite"></div></div>`;
  }

  function resultsHtml(data) {
    const rows = data?.results || [];
    if (!rows.length) return `<p class="note">${esc(tt(
      "No learner or guardian account matches that search.",
      "اس تلاش سے کوئی لرنر یا سرپرست اکاؤنٹ نہیں ملا۔"))}</p>`;
    return rows.map((r) => `<div class="list-card">
      <h4>${esc(r.display_name)}
        <span class="badge">${esc(statusLabel(r.role))}</span>
        <span class="badge">${esc(statusLabel(r.status))}</span></h4>
      <p><button type="button" class="btn btn-primary btn-sm"
        data-p33b-pick="${esc(r.id)}">${esc(tt("View billing (read-only)", "بلنگ دیکھیں (صرف مطالعہ)"))}</button></p>
      </div>`).join("");
  }

  /* Finance-read view of one learner: reuse Phase 31C's exported
     read-only billing renderer; server enforces the same rule. */
  async function showLearnerBilling(el, userId) {
    const data = await rpc("tuvio_admin_learner_billing",
      { p_user_id: userId });
    const render31c = (typeof window !== "undefined"
      && window.LerestaPhase31C?.billingHtml);
    el.innerHTML = `<p><button type="button" class="btn btn-ghost btn-sm"
        data-p33b-back="1">${esc(tt("Back to billing lookup", "بلنگ تلاش پر واپس"))}</button></p>`
      + (render31c ? render31c(data, { adminView: true })
        : `<p class="note">${esc(tt("Billing records loaded; open the learner billing page to view them.",
            "بلنگ ریکارڈ لوڈ ہو گئے۔"))}</p>`);
    el.querySelector("[data-p33b-back]")?.addEventListener("click", () => {
      if (typeof render === "function") render(false);
      else if (typeof location !== "undefined") location.reload();
    });
  }

  function wirePicker(el, onPick) {
    const btn = el.querySelector("[data-p33b-search]");
    const input = el.querySelector("#p33b-q");
    const out = el.querySelector("#p33b-results");
    if (!btn || !input || !out || btn.dataset.p33bWired) return;
    btn.dataset.p33bWired = "1";
    const run = async () => {
      const q = input.value.trim();
      if (q.length < 3) {
        out.innerHTML = errHtml(new Error(tt(
          "Enter at least 3 characters of the learner name or email.",
          "لرنر کے نام یا ای میل کے کم از کم 3 حروف لکھیں۔")));
        return;
      }
      btn.disabled = true;
      try {
        const data = await rpc("tuvio_admin_learner_search",
          { p_query: q, p_limit: 10 });
        out.innerHTML = resultsHtml(data);
        out.querySelectorAll("[data-p33b-pick]").forEach((b) =>
          b.addEventListener("click", async () => {
            b.disabled = true;
            try { await onPick(b.dataset.p33bPick); }
            catch (e) { out.insertAdjacentHTML("afterbegin", errHtml(e)); b.disabled = false; }
          }));
      } catch (e) {
        out.innerHTML = errHtml(e);
      } finally { btn.disabled = false; }
    };
    btn.addEventListener("click", run);
    input.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") { ev.preventDefault(); run(); }
    });
  }

  /* Finance access (0100): read = finance_read/prepare/check/
     execute/payout permission or finance scope. CEO never gets the
     picker/nav here (server denies CEO per-user too). */
  let financeCache = null, financeAsked = false;
  async function refreshFinance() {
    if (financeAsked || !state().user || !db()) return financeCache;
    financeAsked = true;
    try {
      financeCache = await rpc("tuvio_finance_my_access", {});
    } catch { financeCache = null; }
    tick();
    return financeCache;
  }
  const isStaffPicker = () => ["admin", "super_admin"].includes(role());
  const isFinancePicker = () => role() !== "ceo"
    && !isStaffPicker() && financeCache?.read === true;

  async function enhanceBilling(el) {
    if (!state().user || role() === "ceo") return;
    await refreshFinance();
    if (el.querySelector("#p33b-picker")) return;
    if (isStaffPicker()) {
      /* Phase 31C admin box exists: put the picker above it and
         let a pick fill the ID box + press its View button, so the
         existing read-only admin view is reused unchanged. */
      const idInput = el.querySelector("#p31c-admin-user");
      if (!idInput) return;
      idInput.closest(".card")?.insertAdjacentHTML("beforebegin",
        pickerHtml());
      wirePicker(el, async (userId) => {
        idInput.value = userId;
        el.querySelector("[data-p31c-admin-view]")?.click();
      });
    } else if (isFinancePicker()) {
      el.insertAdjacentHTML("afterbegin", pickerHtml());
      wirePicker(el, (userId) => showLearnerBilling(el, userId));
    }
  }

  async function enhanceOverview(el) {
    if (!state().user) return;
    if (!["learner", "guardian"].includes(role())) return;
    const host = el.querySelector(".dash > section") || el;
    if (host.querySelector("#p33b-widgets")) return;
    try { await mountWidgets(host, null); }
    catch (e) { host.insertAdjacentHTML("beforeend", errHtml(e)); }
  }

  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p33bWrapped) {
    window.TuvioFunctional.__p33bWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      const el = document.querySelector("#fn-main");
      if (el && page === "learner/overview") await enhanceOverview(el);
      if (el && page === "learner/billing") await enhanceBilling(el);
      tick();
    };
  }

  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user || role() === "ceo") return;
    refreshFinance();
    if ((isStaffPicker() || isFinancePicker())
        && !nav.querySelector('a[href="/learner/billing"]')) {
      const a = document.createElement("a");
      a.href = "/learner/billing";
      a.textContent = tt("Learner billing lookup", "لرنر بلنگ تلاش");
      nav.appendChild(a);
    }
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p33bT);
      window.__p33bT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function"
        && ["learner/overview", "learner/billing"].includes(startPage)
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { widgetsHtml, subscriptionWidget, paymentDueWidget,
    creditsWidget, classWidget, disputesWidget, pickerHtml,
    resultsHtml, offLine, statusLabel, money,
    routes: ["learner/overview", "learner/billing"],
    rpcs: ["tuvio_my_learner_overview_widgets",
      "tuvio_admin_learner_search", "tuvio_admin_learner_billing",
      "tuvio_finance_my_access"] };
  if (typeof window !== "undefined") window.LerestaPhase33B = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
