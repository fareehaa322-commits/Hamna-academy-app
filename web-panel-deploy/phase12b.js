"use strict";
/* Phase 12B (2026-12-17, increment E): generic subscription packages +
   Student Premium benefits. Leresta is an independent marketplace: plans
   are platform plans (Student Premium, teacher tiers) or institute-owned
   plans that each academy/company defines itself. There is NO official or
   default institute and no institute package is presented as Leresta's own.
   Payments OFF: checkout refuses payments_disabled; enrollment is a
   record-only request approved by the institute/admin; entitlements are
   admin/institute-granted. Premium never buys search ranking.
   Not wired in index.html yet — deploy step adds the script tag. */
(function () {
  const uiLang = () => {
    const l = localStorage.getItem("leresta-ui-lang") || "en";
    return ["en", "ur", "ar", "zh", "ms"].includes(l) ? l : "en";
  };
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const role = () => state().profile?.role;
  const isAdmin = () => ["admin", "super_admin"].includes(role());
  const when = (iso) => { try { return new Date(iso).toLocaleDateString(uiLang(), { dateStyle: "medium" }); } catch { return ""; } };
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
  const benefitsHtml = (benefits) => (benefits && benefits.length)
    ? `<ul>${benefits.map((b) => `<li><b>${esc(b.label || b.key)}</b>${b.detail ? " — " + esc(b.detail) : ""}</li>`).join("")}</ul>` : "";
  const priceHtml = (p) => `$${esc(p.price_usd)} / ${esc(p.billing_period)}`
    + (p.classes_per_week ? ` · ${esc(p.classes_per_week)} ${esc(tt("classes / week", "کلاسز / ہفتہ"))}` : "")
    + (p.trial_days ? ` · ${esc(p.trial_days)} ${esc(tt("trial days", "آزمائشی دن"))}` : "");

  /* ---------- public catalogue: platform + institute-owned plans ---------- */
  async function mountPlans(el) {
    const plans = await rpc("tuvio_plan_catalogue_public", {});
    const group = (title, rows) => rows.length ? `<h2>${esc(title)}</h2>` + rows.map((p) => card(`
      <h3>${esc(p.name)} <span class="badge">${esc(p.audience)}</span>
        ${p.institute_name ? `<span class="badge">${esc(p.institute_name)}</span>` : ""}</h3>
      <p><b>${priceHtml(p)}</b> · v${esc(p.version)}</p>
      <p>${esc(p.description)}</p>${benefitsHtml(p.benefits)}
      ${state().user ? `
        ${p.trial_days ? `<button class="btn" data-trial="${esc(p.id)}" type="button">${esc(tt("Start free trial", "مفت آزمائش شروع کریں"))}</button>` : ""}
        <button class="btn btn-primary" data-enroll="${esc(p.id)}" type="button">${esc(tt("Request enrollment", "داخلے کی درخواست"))}</button>
        <button class="btn" data-checkout="${esc(p.id)}" type="button">${esc(tt("Buy now", "ابھی خریدیں"))}</button>`
      : `<p><a href="/login">${esc(tt("Sign in to enroll", "داخلے کے لیے سائن ان کریں"))}</a></p>`}
      <span data-msg="${esc(p.id)}" aria-live="polite"></span>`)).join("") : "";
    el.innerHTML = `
      <p class="note">${esc(tt("Leresta is an independent marketplace. Institutes and academies define their own packages and prices; no institute is Leresta's official or default institute. Payments are OFF today — enrollment is recorded and approved by the institute/admin, and no money is taken on this site. Premium never changes search ranking.",
        "Leresta ایک آزاد مارکیٹ پلیس ہے۔ ادارے اپنے پیکیجز اور قیمتیں خود مقرر کرتے ہیں؛ کوئی ادارہ Leresta کا سرکاری یا ڈیفالٹ ادارہ نہیں۔ ادائیگیاں بند ہیں — داخلہ ریکارڈ ہوتا ہے اور ادارہ/ایڈمن منظور کرتا ہے، یہاں کوئی رقم نہیں لی جاتی۔ پریمیم تلاش کی درجہ بندی کبھی نہیں بدلتا۔"))}</p>
      ${group(tt("Student Premium & teacher tiers (Leresta platform plans)", "اسٹوڈنٹ پریمیم اور ٹیچر درجے"), (plans || []).filter((p) => p.owner_kind === "platform"))}
      ${group(tt("Institute packages (defined by each institute)", "اداروں کے پیکیجز"), (plans || []).filter((p) => p.owner_kind === "institute"))}
      ${!(plans || []).length ? `<p class="note">${esc(tt("No public plans yet.", "ابھی کوئی عوامی پلان نہیں۔"))}</p>` : ""}`;
    const act = async (btn, fn) => {
      const msg = el.querySelector(`[data-msg="${btn.dataset.trial || btn.dataset.enroll || btn.dataset.checkout}"]`);
      try { const r = await fn(); if (msg) msg.textContent = r?.note || tt("Done — see My subscriptions.", "ہو گیا — میری سبسکرپشنز دیکھیں۔"); }
      catch (e) { if (msg) msg.innerHTML = errHtml(e); }
    };
    el.querySelectorAll("[data-trial]").forEach((b) => b.addEventListener("click", () =>
      act(b, () => rpc("tuvio_start_plan_trial", { p_plan_id: b.dataset.trial }))));
    el.querySelectorAll("[data-enroll]").forEach((b) => b.addEventListener("click", () =>
      act(b, () => rpc("tuvio_request_enrollment", { p_plan_id: b.dataset.enroll, p_message: "" }))));
    el.querySelectorAll("[data-checkout]").forEach((b) => b.addEventListener("click", () =>
      act(b, () => rpc("tuvio_checkout_subscription", { p_plan_id: b.dataset.checkout }))));
  }

  /* ---------- learner: my subscriptions + requests ---------- */
  async function mountMySubscriptions(el) {
    if (needLogin(el)) return;
    const [subs, reqs, ent] = await Promise.all([
      rpc("tuvio_my_subscriptions", {}),
      rpc("tuvio_my_enrollment_requests", {}),
      rpc("tuvio_my_entitlements", {})]);
    el.innerHTML = `
      <p class="note">${esc(tt("Active benefits", "فعال فوائد"))}: <b>${esc((ent.benefits || []).join(", ") || tt("none yet", "ابھی کوئی نہیں"))}</b>
        ${ent.student_premium ? ` · <span class="badge">Student Premium</span>` : ""}</p>
      ${(subs || []).length ? subs.map((s) => card(`
        <h3>${esc(s.plan_name)} <span class="badge">${esc(s.status)}</span>
          ${s.institute_name ? `<span class="badge">${esc(s.institute_name)}</span>` : ""}</h3>
        <p>${esc(tt("Paid through / valid until", "میعاد تک"))}: <b>${esc(when(s.paid_through))}</b>
          ${s.trial_ends_at ? ` · ${esc(tt("trial ends", "آزمائش ختم"))}: ${esc(when(s.trial_ends_at))}` : ""}
          ${s.cancel_at_period_end ? ` · ${esc(tt("cancels at period end", "مدت کے اختتام پر منسوخ"))}` : ""}
          <br>${esc(tt("Price snapshot", "قیمت"))}: $${esc(s.price_snapshot)} · v${esc(s.plan_version)}
          ${s.classes_per_week ? ` · ${esc(s.classes_per_week)} ${esc(tt("classes / week", "کلاسز / ہفتہ"))}` : ""}</p>
        ${benefitsHtml(s.benefits_snapshot)}`)).join("")
      : `<p class="note">${esc(tt("No subscriptions yet.", "ابھی کوئی سبسکرپشن نہیں۔"))} <a href="/plans">${esc(tt("See plans", "پلان دیکھیں"))}</a></p>`}
      ${(reqs || []).length ? `<h2>${esc(tt("Enrollment requests", "داخلے کی درخواستیں"))}</h2>` + reqs.map((r) => card(`
        <h3>${esc(r.plan_name)} <span class="badge">${esc(r.status)}</span>
          ${r.institute_name ? `<span class="badge">${esc(r.institute_name)}</span>` : ""}</h3>
        <p>${esc(when(r.created_at))}</p>
        ${r.status === "pending" && (isAdmin() || r.institute_id) ? `
          <button class="btn btn-primary" data-approve="${esc(r.id)}" type="button">${esc(tt("Approve (record only, no charge)", "منظور کریں (صرف ریکارڈ)"))}</button>
          <button class="btn" data-reject="${esc(r.id)}" type="button">${esc(tt("Reject", "رد کریں"))}</button>` : ""}`)).join("") : ""}`;
    el.querySelectorAll("[data-approve],[data-reject]").forEach((b) => b.addEventListener("click", async () => {
      try {
        await rpc("tuvio_decide_enrollment", { p_request_id: b.dataset.approve || b.dataset.reject,
          p_approve: Boolean(b.dataset.approve), p_days: 30, p_note: "" });
        mountMySubscriptions(el);
      } catch (e) { b.insertAdjacentHTML("afterend", errHtml(e)); }
    }));
  }

  /* ---------- saved searches (Premium alerts benefit) ---------- */
  async function mountSavedSearches(el) {
    if (needLogin(el)) return;
    const [rows, ent] = await Promise.all([
      rpc("tuvio_my_saved_searches", {}), rpc("tuvio_my_entitlements", {})]);
    el.innerHTML = `
      <p class="note">${ent.student_premium
        ? esc(tt("Student Premium: up to 10 saved searches with new-tutor alerts.", "اسٹوڈنٹ پریمیم: 10 تک محفوظ تلاشیں الرٹس کے ساتھ۔"))
        : esc(tt("Free account: 2 saved searches, no alerts. Saved-search alerts are a Student Premium benefit.", "مفت اکاؤنٹ: 2 محفوظ تلاشیں، الرٹس نہیں۔ الرٹس اسٹوڈنٹ پریمیم کا فائدہ ہیں۔"))}</p>
      ${card(`<form id="p12b-ss-form">
        <label>${esc(tt("Name", "نام"))} <input name="name" required maxlength="120"></label>
        <label>${esc(tt("Subject contains", "مضمون"))} <input name="subject" maxlength="120"></label>
        <label><input name="alerts" type="checkbox"> ${esc(tt("Alert me about new tutors (Premium)", "نئے ٹیوٹرز کی اطلاع (پریمیم)"))}</label>
        <button class="btn btn-primary" type="submit">${esc(tt("Save search", "تلاش محفوظ کریں"))}</button>
        <span id="p12b-ss-msg" aria-live="polite"></span></form>
        <button class="btn" id="p12b-ss-check" type="button">${esc(tt("Check alerts now", "اب الرٹس چیک کریں"))}</button>
        <span id="p12b-ss-check-msg" aria-live="polite"></span>`)}
      ${(rows || []).map((s) => card(`<h3>${esc(s.name)}
        ${s.alerts_enabled ? `<span class="badge">${esc(tt("alerts on", "الرٹس آن"))}</span>` : ""}</h3>
        <p>${esc(s.criteria?.subject || "")}</p>
        <button class="btn" data-del="${esc(s.id)}" type="button">${esc(tt("Delete", "حذف کریں"))}</button>`)).join("")}`;
    el.querySelector("#p12b-ss-form")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      try {
        await rpc("tuvio_save_search", { p_name: String(fd.get("name") || ""),
          p_criteria: { subject: String(fd.get("subject") || "") },
          p_alerts: fd.get("alerts") === "on" });
        mountSavedSearches(el);
      } catch (e) { el.querySelector("#p12b-ss-msg").innerHTML = errHtml(e); }
    });
    el.querySelector("#p12b-ss-check")?.addEventListener("click", async () => {
      try {
        const r = await rpc("tuvio_check_saved_search_alerts", {});
        el.querySelector("#p12b-ss-check-msg").textContent =
          tt("New matches", "نئے میچ") + ": " + (r?.new_matches ?? 0);
      } catch (e) { el.querySelector("#p12b-ss-check-msg").innerHTML = errHtml(e); }
    });
    el.querySelectorAll("[data-del]").forEach((b) => b.addEventListener("click", async () => {
      try { await rpc("tuvio_delete_saved_search", { p_id: b.dataset.del }); mountSavedSearches(el); }
      catch (e) { b.insertAdjacentHTML("afterend", errHtml(e)); }
    }));
  }

  /* ---------- institute owner: define own packages ---------- */
  async function mountInstitutePlans(el) {
    if (needLogin(el)) return;
    el.innerHTML = card(`<form id="p12b-inst-form">
      <label>${esc(tt("Institute ID", "ادارہ آئی ڈی"))} <input name="institute_id" required></label>
      <button class="btn" type="submit">${esc(tt("Load my institute plans", "میرے ادارے کے پلان"))}</button>
      <span id="p12b-inst-msg" aria-live="polite"></span></form><div id="p12b-inst-list"></div>`);
    el.querySelector("#p12b-inst-form")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const instituteId = String(new FormData(ev.target).get("institute_id") || "").trim();
      const list = el.querySelector("#p12b-inst-list");
      try {
        const rows = await rpc("tuvio_my_institute_plans", { p_institute_id: instituteId });
        list.innerHTML = `
          ${(rows || []).map((p) => card(`<h3>${esc(p.name)} <span class="badge">${esc(p.status)}</span>
            <span class="badge">v${esc(p.version)}</span>${p.is_public ? ` <span class="badge">public</span>` : ""}</h3>
            <p><b>${priceHtml(p)}</b></p><p>${esc(p.description)}</p>${benefitsHtml(p.benefits)}`)).join("")
            || `<p class="note">${esc(tt("No plans yet — define your first package below. Your institute sets its own name, price and classes per week.", "ابھی کوئی پلان نہیں — نیچے پہلا پیکیج بنائیں۔"))}</p>`}
          ${card(`<h3>${esc(tt("New version of a package", "پیکیج کا نیا ورژن"))}</h3>
          <form id="p12b-inst-save">
            <label>${esc(tt("Plan key (a-z, 0-9, _)", "پلان کلید"))} <input name="plan_key" required pattern="[a-z0-9_]{2,60}" placeholder="monthly_basic"></label>
            <label>${esc(tt("Name", "نام"))} <input name="name" required maxlength="120"></label>
            <label>${esc(tt("Description", "تفصیل"))} <textarea name="description" maxlength="2000"></textarea></label>
            <label>${esc(tt("Price USD / month", "قیمت USD / ماہ"))} <input name="price" type="number" min="0" step="0.01" required></label>
            <label>${esc(tt("Classes per week", "کلاسز / ہفتہ"))} <input name="classes" type="number" min="0" max="14" step="0.5"></label>
            <label>${esc(tt("Free trial days", "مفت آزمائشی دن"))} <input name="trial_days" type="number" min="0" max="90" value="0"></label>
            <label>${esc(tt("Status", "حالت"))} <select name="status">
              <option value="draft">draft</option><option value="active">active</option>
              <option value="archived">archived</option></select></label>
            <label><input name="is_public" type="checkbox"> ${esc(tt("Show publicly", "عوامی دکھائیں"))}</label>
            <button class="btn btn-primary" type="submit">${esc(tt("Save package version", "پیکیج محفوظ کریں"))}</button>
            <span id="p12b-inst-save-msg" aria-live="polite"></span></form>`)}`;
        list.querySelector("#p12b-inst-save")?.addEventListener("submit", async (e2) => {
          e2.preventDefault();
          const fd = new FormData(e2.target);
          try {
            await rpc("tuvio_save_plan", { p_owner_kind: "institute", p_institute_id: instituteId,
              p_plan_key: String(fd.get("plan_key") || ""), p_audience: "student",
              p_name: String(fd.get("name") || ""), p_description: String(fd.get("description") || ""),
              p_price_usd: Number(fd.get("price")), p_billing_period: "month",
              p_classes_per_week: fd.get("classes") ? Number(fd.get("classes")) : null,
              p_trial_days: Number(fd.get("trial_days") || 0), p_grace_days: 7,
              p_benefits: [], p_status: String(fd.get("status") || "draft"),
              p_is_public: fd.get("is_public") === "on" });
            ev.target.requestSubmit();
          } catch (e) { list.querySelector("#p12b-inst-save-msg").innerHTML = errHtml(e); }
        });
      } catch (e) { el.querySelector("#p12b-inst-msg").innerHTML = errHtml(e); }
    });
  }

  /* ---------- admin: grants, lifecycle, platform plan versions ---------- */
  async function mountAdminSubscriptions(el) {
    if (needLogin(el)) return;
    if (!isAdmin()) {
      el.innerHTML = `<p class="note amber">${esc(tt("Admin only. Your account does not have admin access.", "صرف ایڈمن۔"))}</p>`;
      return;
    }
    const subs = await rpc("tuvio_admin_subscriptions", { p_limit: 100 });
    el.innerHTML = `
      <p class="note">${esc(tt("Payments are OFF: grants are record-only entitlements, no charge is made. Paid-through is preserved and never shortened by revoke/status changes.",
        "ادائیگیاں بند ہیں: گرانٹ صرف ریکارڈ ہے، کوئی رقم نہیں لی جاتی۔"))}</p>
      ${card(`<h3>${esc(tt("Grant a plan", "پلان گرانٹ کریں"))}</h3>
        <form id="p12b-grant">
          <label>${esc(tt("User ID", "صارف آئی ڈی"))} <input name="user_id" required></label>
          <label>${esc(tt("Plan key", "پلان کلید"))} <input name="plan_key" required value="student_premium"></label>
          <label>${esc(tt("Institute ID (only for institute plans)", "ادارہ آئی ڈی"))} <input name="institute_id"></label>
          <label>${esc(tt("Days", "دن"))} <input name="days" type="number" min="1" max="3650" value="30"></label>
          <label><input name="trial" type="checkbox"> ${esc(tt("As trial", "آزمائش کے طور پر"))}</label>
          <label>${esc(tt("Note", "نوٹ"))} <input name="note" maxlength="500"></label>
          <button class="btn btn-primary" type="submit">${esc(tt("Grant (no charge)", "گرانٹ کریں"))}</button>
          <span id="p12b-grant-msg" aria-live="polite"></span></form>
        <button class="btn" id="p12b-sweep" type="button">${esc(tt("Run expiry/grace sweep", "میعاد/گریس سویپ"))}</button>
        <span id="p12b-sweep-msg" aria-live="polite"></span>`)}
      ${(subs || []).map((s) => card(`
        <h3>${esc(s.plan_name)} <span class="badge">${esc(s.effective_status)}</span>
          ${s.institute_name ? `<span class="badge">${esc(s.institute_name)}</span>` : ""}</h3>
        <p>${esc(tt("User", "صارف"))}: ${esc(s.user_id)}<br>
           ${esc(tt("Paid through", "میعاد تک"))}: <b>${esc(when(s.paid_through))}</b> ·
           $${esc(s.price_snapshot)} · v${esc(s.plan_version)} · ${esc(s.source)}</p>
        <form data-status="${esc(s.id)}">
          <select name="status">${["active", "paused", "grace", "cancelled", "expired"]
            .map((x) => `<option value="${x}">${x}</option>`).join("")}</select>
          <input name="reason" placeholder="${esc(tt("reason", "وجہ"))}" maxlength="500">
          <button class="btn" type="submit">${esc(tt("Set status", "حالت مقرر کریں"))}</button>
        </form>
        <button class="btn" data-revoke="${esc(s.id)}" type="button">${esc(tt("Revoke now", "ابھی واپس لیں"))}</button>
        <button class="btn" data-revoke-end="${esc(s.id)}" type="button">${esc(tt("Cancel at period end", "مدت کے اختتام پر منسوخ"))}</button>`)).join("")
        || `<p class="note">${esc(tt("No subscriptions yet.", "ابھی کوئی سبسکرپشن نہیں۔"))}</p>`}`;
    el.querySelector("#p12b-grant")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      try {
        await rpc("tuvio_admin_grant_subscription", {
          p_user_id: String(fd.get("user_id") || "").trim(),
          p_plan_key: String(fd.get("plan_key") || "").trim(),
          p_days: Number(fd.get("days") || 30),
          p_institute_id: String(fd.get("institute_id") || "").trim() || null,
          p_trial: fd.get("trial") === "on", p_note: String(fd.get("note") || "") });
        mountAdminSubscriptions(el);
      } catch (e) { el.querySelector("#p12b-grant-msg").innerHTML = errHtml(e); }
    });
    el.querySelector("#p12b-sweep")?.addEventListener("click", async () => {
      try {
        const r = await rpc("tuvio_expire_subscriptions", {});
        el.querySelector("#p12b-sweep-msg").textContent = JSON.stringify(r);
        setTimeout(() => mountAdminSubscriptions(el), 700);
      } catch (e) { el.querySelector("#p12b-sweep-msg").innerHTML = errHtml(e); }
    });
    el.querySelectorAll("[data-status]").forEach((f) => f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(f);
      try {
        await rpc("tuvio_admin_set_subscription_status", { p_subscription_id: f.dataset.status,
          p_status: String(fd.get("status")), p_reason: String(fd.get("reason") || "") });
        mountAdminSubscriptions(el);
      } catch (e) { f.insertAdjacentHTML("afterend", errHtml(e)); }
    }));
    el.querySelectorAll("[data-revoke],[data-revoke-end]").forEach((b) => b.addEventListener("click", async () => {
      try {
        await rpc("tuvio_admin_revoke_subscription", {
          p_subscription_id: b.dataset.revoke || b.dataset.revokeEnd,
          p_reason: "admin revoke", p_immediate: Boolean(b.dataset.revoke) });
        mountAdminSubscriptions(el);
      } catch (e) { b.insertAdjacentHTML("afterend", errHtml(e)); }
    }));
  }

  const P12B = {
    "plans": [tt("Plans & packages", "پلان اور پیکیجز"),
      tt("Student Premium, teacher tiers, and packages each institute defines itself.", "اسٹوڈنٹ پریمیم، ٹیچر درجے، اور ہر ادارے کے اپنے پیکیجز۔"), mountPlans],
    "my-subscriptions": [tt("My subscriptions", "میری سبسکرپشنز"),
      tt("Your plans, benefits, validity and enrollment requests.", "آپ کے پلان، فوائد اور میعاد۔"), mountMySubscriptions],
    "saved-searches": [tt("Saved searches", "محفوظ تلاشیں"),
      tt("Save tutor searches; alerts are a Student Premium benefit.", "تلاش محفوظ کریں؛ الرٹس پریمیم کا فائدہ ہیں۔"), mountSavedSearches],
    "institute-plans": [tt("My institute packages", "میرے ادارے کے پیکیجز"),
      tt("Define your institute's own packages, prices and classes per week.", "اپنے ادارے کے پیکیجز خود مقرر کریں۔"), mountInstitutePlans],
    "admin/subscriptions": [tt("Subscriptions (admin)", "سبسکرپشنز (ایڈمن)"),
      tt("Grant, pause, revoke and sweep record-only subscriptions.", "گرانٹ، وقفہ، واپسی اور سویپ۔"), mountAdminSubscriptions]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P12B).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p12bWrapped) {
    window.TuvioFunctional.__p12bWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P12B[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P12B[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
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
    add("plans", tt("Plans & packages", "پلان اور پیکیجز"));
    if (state().user) {
      add("my-subscriptions", tt("My subscriptions", "میری سبسکرپشنز"));
      add("saved-searches", tt("Saved searches", "محفوظ تلاشیں"));
      add("institute-plans", tt("My institute packages", "میرے ادارے کے پیکیجز"));
    }
    if (isAdmin()) add("admin/subscriptions", tt("Subscriptions (admin)", "سبسکرپشنز (ایڈمن)"));
  }
  function tick() { navAdditions(); }
  new MutationObserver(() => { clearTimeout(window.__p12bT); window.__p12bT = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P12B[startPage]) render(false);
  window.LerestaPhase12B = { routes: Object.keys(P12B) };
})();
