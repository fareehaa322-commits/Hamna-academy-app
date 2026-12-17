"use strict";
/* Leresta / HAMNA website payments (2026-12-17 owner order: shift the HAMNA
 * app payment system into the website).
 *
 * This reuses the EXISTING HAMNA Supabase backend and Edge Functions in
 * place — nothing is copied and no secret ever reaches the browser:
 *   stripe-create-payment-intent  (student_fee / teacher_subscription /
 *                                  teacher_points / teacher_request_points)
 *   stripe-save-card              (SetupIntent; webhook writes saved_cards)
 *   stripe-manage-subscription    ({action:"cancel"|"resume"})
 *   stripe-webhook                (server-only; confirms payments, credits
 *                                  points, writes saved_cards — never called
 *                                  from here)
 * Contracts mirror the HAMNA app (app_state.dart): the client NEVER sends
 * an amount for a student fee (only assignment_id; the server reads the
 * teacher-set fee itself), subscriptions send subscription_plan_id, points
 * send points_package_id / request_points_package_id. Response:
 * {client_secret, payment_id, amount_cents} or {already_paid:true} /
 * {already_active:true}. Auth: POST /functions/v1/<name> with
 * apikey=<HAMNA anon key> and Authorization: Bearer <HAMNA user JWT>
 * (supabase-js functions.invoke does exactly this).
 *
 * AUTH MISMATCH (blocker, by design): Leresta accounts live in the separate
 * Leresta Supabase project; their JWT is NOT accepted by the HAMNA Edge
 * Functions, which require a HAMNA-project session. Panel users already
 * have one (same origin, shared supabase-js storage), and the checkout
 * below also offers a HAMNA sign-in for everyone else. Unifying the two
 * account systems needs backend work (HAMNA Management API access is
 * currently 403 pending the owner token) — no DB change is made here.
 *
 * LIVE PAYMENTS ARE OFF. The gate below must pass ALL of: config
 * paymentsEnabled, Leresta tuvio_settings business_settings.payments_enabled,
 * and HAMNA app_settings payments_enabled when readable. While OFF, every
 * pay/save/subscribe button refuses BEFORE any Edge Function or Stripe
 * call, so no charge can start. Server-side enforcement inside the HAMNA
 * Edge Functions could not be inspected/deployed from here (Management
 * API 403) and must be verified before the owner flips payments on; the
 * Leresta DB gate tuvio_start_checkout already refuses while
 * payments_enabled=false. The publishable key in config.js is live-mode,
 * so there is no test-mode charge path until a test key + test backend
 * exist — do not "just test" with a real card.
 *
 * Status honesty: a payment is shown succeeded ONLY when the backend
 * payments row says so (webhook-confirmed). Stripe.js returning without
 * error means "submitted — pending server confirmation", never "paid".
 * Saved cards show brand / last4 / expiry only; the full card number
 * never touches this site (Stripe Elements iframe). */
(function () {
  const CFG = globalThis.HAMNA_PAYMENTS_CONFIG || {};
  const escP = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const usd = (cents) => "USD " + (Number(cents || 0) / 100).toFixed(2);
  const whenP = (iso) => iso ? new Date(iso).toLocaleString(
    (typeof lang !== "undefined" && lang === "ur") ? "ur-PK" : "en-GB",
    { dateStyle: "medium", timeStyle: "short" }) : "—";

  /* Catalogue shown to everyone. Amounts are display only — the server
     re-reads every amount from its own tables before charging. */
  const STUDENT_PLANS = [
    { name: "Basic", usd: 30, detail: "2 classes / week" },
    { name: "Standard", usd: 40, detail: "4 classes / week" },
    { name: "Premium", usd: 49, detail: "5 classes / week" }
  ];
  const TEACHER_PLANS = [
    { slug: "starter", name: "Starter", usd: 4.99 },
    { slug: "pro", name: "Pro", usd: 9.99 },
    { slug: "premium", name: "Premium", usd: 19.99 }
  ];

  let hamna = null;          /* HAMNA-project supabase client (singleton) */
  let gateCache = null;      /* {enabled, reasons[]} */
  let mountedFor = null;     /* element the checkout was last mounted into */

  function hamnaClient() {
    if (hamna) return hamna;
    if (!CFG.supabaseUrl || !CFG.supabaseAnonKey || !globalThis.supabase?.createClient) return null;
    /* Default auth storage key: deliberately the same one /panel/ uses on
       this origin, so a signed-in panel user is already signed in here. */
    hamna = globalThis.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    return hamna;
  }
  function lerestaClient() {
    try { return globalThis.TuvioAPI?.browserClient?.() || null; } catch { return null; }
  }

  /* The OFF gate. Fails closed: any missing/false source keeps payments
     OFF, and callers must check it before any charge call. */
  async function paymentsGate(force) {
    if (gateCache && !force) return gateCache;
    const reasons = [];
    if (CFG.paymentsEnabled !== true) reasons.push("website config paymentsEnabled is OFF");
    try {
      const lc = lerestaClient();
      if (lc) {
        const { data } = await lc.from("tuvio_settings").select("value")
          .eq("key", "business_settings").maybeSingle();
        if (data?.value?.payments_enabled !== true)
          reasons.push("Leresta business_settings.payments_enabled is OFF");
      } else reasons.push("Leresta settings unreadable");
    } catch { reasons.push("Leresta settings unreadable"); }
    try {
      const hc = hamnaClient();
      if (hc) {
        const { data, error } = await hc.from("app_settings").select("value")
          .eq("key", "payments_enabled").maybeSingle();
        if (!error && data && !(data.value === true || data.value === "true" ||
            data.value?.enabled === true))
          reasons.push("HAMNA app_settings.payments_enabled is OFF");
      }
    } catch { /* unreadable HAMNA setting: other gates still decide */ }
    if (!CFG.stripePublishableKey) reasons.push("Stripe publishable key not configured");
    gateCache = { enabled: reasons.length === 0, reasons };
    return gateCache;
  }
  async function requireGate() {
    const gate = await paymentsGate(true);
    if (!gate.enabled) {
      const e = new Error(tt(
        "Payments are currently OFF (setup_required). No charge was made and no card was asked for.",
        "ادائیگیاں فی الحال بند ہیں (setup_required)۔ کوئی رقم نہیں لی گئی اور کارڈ نہیں مانگا گیا۔"));
      e.code = "payments_disabled";
      throw e;
    }
    return gate;
  }

  async function hamnaSession() {
    const hc = hamnaClient();
    if (!hc) return null;
    try {
      const { data } = await hc.auth.getSession();
      return data?.session || null;
    } catch { return null; }
  }

  /* Edge Function call with the signed-in HAMNA user's JWT. Refuses when
     there is no HAMNA session — a Leresta-project JWT would be rejected
     by the function, so it is never sent there. */
  async function callHamnaFunction(name, body) {
    const hc = hamnaClient();
    if (!hc) throw new Error("HAMNA payment backend is not configured (setup_required).");
    const session = await hamnaSession();
    if (!session) {
      const e = new Error(tt(
        "Please sign in with your HAMNA account first, so the payment is recorded to your account. No money was taken.",
        "پہلے اپنے HAMNA اکاؤنٹ سے لاگ اِن کریں تاکہ ادائیگی آپ کے اکاؤنٹ میں درج ہو۔ کوئی رقم نہیں لی گئی۔"));
      e.code = "hamna_login_required";
      throw e;
    }
    const { data, error } = await hc.functions.invoke(name, { body });
    if (error) {
      let msg = error.message || "Payment could not be started.";
      try { const j = await error.context.json(); if (j?.error) msg = j.error; } catch { /* keep msg */ }
      const e = new Error(msg); e.code = "function_error"; throw e;
    }
    return data || {};
  }

  /* Stripe Elements modal (web equivalent of the app PaymentSheet).
     Card details go directly to Stripe; only last4 is ever saved. */
  function stripeModal(title, clientSecret, mode) {
    return new Promise((resolve) => {
      if (!globalThis.Stripe || !CFG.stripePublishableKey) {
        resolve({ ok: false, error: "Stripe.js is not loaded (setup_required)." });
        return;
      }
      const stripe = globalThis.Stripe(CFG.stripePublishableKey);
      const elements = stripe.elements({ clientSecret });
      const wrap = document.createElement("div");
      wrap.className = "modal";
      wrap.innerHTML = `<div class="modalbox" role="dialog" aria-modal="true" aria-label="${escP(title)}">
        <h3>${escP(title)}</h3><div id="hamna-pay-el"></div>
        <div class="err" id="hamna-pay-err" role="alert"></div>
        <div class="actions"><button class="btn btn-primary btn-sm" type="button" id="hamna-pay-btn">
          ${mode === "setup" ? tt("Save card securely", "کارڈ محفوظ کریں") : tt("Pay securely", "محفوظ ادائیگی کریں")}</button>
        <button class="btn btn-ghost btn-sm" type="button" id="hamna-pay-cancel">${tt("Cancel", "منسوخ کریں")}</button></div>
        <p class="fn-meta">${tt("Card details go directly to Stripe and never touch this site. Only the last 4 digits are saved.",
          "کارڈ کی تفصیلات براہ راست Stripe کو جاتی ہیں اور اس سائٹ کو کبھی نہیں چھوتیں۔ صرف آخری 4 ہندسے محفوظ ہوتے ہیں۔")}</p></div>`;
      document.body.appendChild(wrap);
      elements.create("payment").mount(wrap.querySelector("#hamna-pay-el"));
      const done = (r) => { wrap.remove(); resolve(r); };
      wrap.querySelector("#hamna-pay-cancel").onclick = () => done({ ok: false, cancelled: true });
      wrap.querySelector("#hamna-pay-btn").onclick = async (ev) => {
        const btn = ev.currentTarget;
        btn.disabled = true; btn.textContent = tt("Processing…", "کارروائی جاری ہے…");
        const returnUrl = location.origin + "/payments?checkout=return";
        const r = mode === "setup"
          ? await stripe.confirmSetup({ elements, confirmParams: { return_url: returnUrl }, redirect: "if_required" })
          : await stripe.confirmPayment({ elements, confirmParams: { return_url: returnUrl }, redirect: "if_required" });
        if (r.error) {
          wrap.querySelector("#hamna-pay-err").textContent = r.error.message || "Payment failed.";
          btn.disabled = false; btn.textContent = tt("Try again", "دوبارہ کوشش کریں");
          return;
        }
        done({ ok: true });
      };
    });
  }

  /* Poll the backend payments row: succeeded ONLY when the row (written /
     confirmed by the verified webhook) says so. */
  async function pollPaymentStatus(paymentId, tries) {
    const hc = hamnaClient();
    if (!hc || !paymentId) return null;
    for (let i = 0; i < (tries || 10); i++) {
      try {
        const { data } = await hc.from("payments")
          .select("id,status,receipt_number,amount_cents,currency")
          .eq("id", paymentId).maybeSingle();
        if (data && ["succeeded", "paid", "completed"].includes(String(data.status).toLowerCase()))
          return data;
        if (data && ["failed", "cancelled", "canceled"].includes(String(data.status).toLowerCase()))
          return data;
      } catch { return null; }
      await new Promise((r) => setTimeout(r, 1000));
    }
    return null;
  }

  /* One checkout attempt. Gate first — before any function/Stripe call. */
  async function checkout(body, title, opts) {
    await requireGate();
    const intent = await callHamnaFunction("stripe-create-payment-intent", body);
    if (intent.already_paid === true || intent.already_active === true)
      return { state: "already_paid", intent };
    if (!intent.client_secret)
      throw new Error(intent.error || "Payment could not be started. No money was taken.");
    const sheet = await stripeModal(title, intent.client_secret, "payment");
    if (!sheet.ok) {
      if (sheet.cancelled) return { state: "cancelled", intent };
      throw new Error(sheet.error || "Payment was not completed. No money was taken.");
    }
    /* Sheet succeeded: money may really have been taken. Reconcile like
       the app does, then let the backend row decide the final status. */
    if (opts?.reconcile) {
      try { await callHamnaFunction("stripe-create-payment-intent", opts.reconcile(body)); }
      catch { /* webhook remains authoritative */ }
    }
    const row = await pollPaymentStatus(intent.payment_id, 10);
    if (row && ["succeeded", "paid", "completed"].includes(String(row.status).toLowerCase()))
      return { state: "succeeded", intent, row };
    if (row && ["failed", "cancelled", "canceled"].includes(String(row.status).toLowerCase()))
      return { state: "failed", intent, row };
    return { state: "pending", intent, row };
  }

  const resultMessage = (r) => ({
    succeeded: tt("Payment confirmed by the server. Thank you — your receipt is in Payment history below.",
      "ادائیگی سرور سے تصدیق شدہ ہے۔ شکریہ — رسید نیچے ادائیگی تاریخ میں ہے۔"),
    already_paid: tt("Your previous payment is already confirmed, so no new payment was taken.",
      "آپ کی پچھلی ادائیگی پہلے ہی تصدیق شدہ ہے، اس لیے نئی رقم نہیں لی گئی۔"),
    pending: tt("Payment submitted — pending server confirmation. Do not pay again; check Payment history in a few minutes.",
      "ادائیگی جمع ہو گئی — سرور تصدیق باقی ہے۔ دوبارہ ادائیگی نہ کریں؛ چند منٹ بعد ادائیگی تاریخ دیکھیں۔"),
    failed: tt("The server recorded this payment as failed/cancelled. No benefit was activated.",
      "سرور نے یہ ادائیگی ناکام/منسوخ درج کی ہے۔ کوئی سہولت فعال نہیں ہوئی۔"),
    cancelled: tt("Checkout cancelled. No money was taken.", "چیک آؤٹ منسوخ ہو گیا۔ کوئی رقم نہیں لی گئی۔")
  }[r.state] || tt("Payment submitted — pending server confirmation.", "ادائیگی جمع ہو گئی — سرور تصدیق باقی ہے۔"));

  /* ---------- data (HAMNA project, RLS + signed-in JWT) ---------- */
  async function loadCheckoutData(session) {
    const hc = hamnaClient();
    const uid = session.user.id;
    const safe = async (p) => { try { const { data, error } = await p; return error ? null : data; } catch { return null; } };
    const [assignments, plans, pointsPkgs, requestPkgs, cards, history, sub] = await Promise.all([
      safe(hc.from("teacher_student_assignments")
        .select("id,teacher_id,course_id,fee_amount_cents,classes_per_week,status")
        .eq("student_id", uid).eq("status", "active")),
      safe(hc.from("teacher_subscription_plans")
        .select("id,name,slug,amount_cents,is_active").eq("is_active", true)),
      safe(hc.from("points_packages")
        .select("id,slug,name,amount_cents,currency,points,is_active,sort_order")
        .eq("is_active", true).order("sort_order")),
      safe(hc.from("request_points_packages")
        .select("id,slug,name,amount_cents,currency,points,is_active,sort_order")
        .eq("is_active", true).order("sort_order")),
      safe(hc.from("saved_cards")
        .select("id,brand,last4,exp_month,exp_year,cardholder_name,country,is_default,stripe_payment_method_id")
        .eq("user_id", uid).order("created_at")),
      safe(hc.from("payments")
        .select("id,payment_type,description,amount_cents,currency,status,receipt_number,created_at,paid_at,payer_id")
        .or(`payer_id.eq.${uid},teacher_id.eq.${uid}`)
        .order("created_at", { ascending: false }).limit(50)),
      safe(hc.from("teacher_subscriptions")
        .select("id,plan_id,status,starts_at,expires_at,cancel_at_period_end,auto_renew")
        .eq("teacher_id", uid).order("expires_at", { ascending: false }).limit(1))
    ]);
    return { assignments: assignments || [], plans, pointsPkgs, requestPkgs,
      cards: cards || [], history: history || [], subscription: (sub || [])[0] || null };
  }

  /* ---------- UI ---------- */
  const offPill = `<span class="status-pill">setup_required · OFF</span>`;
  function gateBanner(gate) {
    return gate.enabled
      ? `<div class="list-card"><span class="status-pill">${tt("Payments ON", "ادائیگیاں آن ہیں")}</span>
         <p>${tt("Card details go directly to Stripe. A payment counts as paid only after the server confirms it.",
           "کارڈ کی تفصیلات براہ راست Stripe کو جاتی ہیں۔ ادائیگی تبھی مکمل سمجھی جاتی ہے جب سرور تصدیق کرے۔")}</p></div>`
      : `<div class="list-card">${offPill}
         <h3>${tt("Live payments are OFF", "لائیو ادائیگیاں بند ہیں")}</h3>
         <p>${tt("Checkout below is wired to the HAMNA payment system, but the owner has payments switched OFF until testing and approval. Every pay button refuses before any charge call — no card is asked for and no money can be taken here.",
           "نیچے چیک آؤٹ HAMNA ادائیگی نظام سے جڑا ہے، مگر مالک نے جانچ اور منظوری تک ادائیگیاں بند رکھی ہیں۔ ہر ادائیگی بٹن کسی بھی چارج سے پہلے انکار کرتا ہے — کارڈ نہیں مانگا جاتا اور یہاں رقم نہیں لی جا سکتی۔")}</p></div>`;
  }
  const payBtn = (gate, attrs, label) => gate.enabled
    ? `<button class="btn btn-primary btn-sm" type="button" ${attrs}>${escP(label)}</button>`
    : `<button class="btn btn-ghost btn-sm" type="button" data-pay-off>${escP(label)} — ${tt("payments OFF", "ادائیگیاں بند")}</button>`;

  function studentFeeHtml(gate, data, signedIn) {
    const cards = STUDENT_PLANS.map((p) => `<div class="card plan-card"><h3>${escP(p.name)}</h3>
      <p><span class="price">USD ${p.usd}</span> / ${tt("month", "مہینہ")}</p><p>${escP(p.detail)}</p></div>`).join("");
    let action;
    if (!signedIn) action = `<p class="fn-meta">${tt("Sign in with your HAMNA account below to see your own class fee.",
      "اپنی کلاس فیس دیکھنے کے لیے نیچے HAMNA اکاؤنٹ سے لاگ اِن کریں۔")}</p>`;
    else if (!data.assignments.length) action = `<p class="fn-meta">${tt(
      "No active class fee is set for your account yet. The fee is agreed with your teacher after the free trial — the server charges exactly that teacher-set amount, never an amount typed here.",
      "آپ کے اکاؤنٹ کے لیے ابھی فعال کلاس فیس مقرر نہیں۔ فیس مفت آزمائشی کلاس کے بعد استاد سے طے ہوتی ہے — سرور بالکل وہی استاد کی مقررہ رقم لیتا ہے، یہاں لکھی رقم کبھی نہیں۔")}</p>`;
    else action = data.assignments.map((a) => `<div class="fn-actions">
      <span><b>${usd(a.fee_amount_cents)}</b> / ${tt("month", "مہینہ")}${a.classes_per_week ? ` · ${escP(a.classes_per_week)} ${tt("classes / week", "کلاسز / ہفتہ")}` : ""}</span>
      ${payBtn(gate, `data-pay-student-fee="${escP(a.id)}"`, tt("Pay class fee", "کلاس فیس ادا کریں"))}</div>`).join("");
    return `<div class="list-card" id="checkout-student-fee"><h3>${tt("Student class fee — HAMNA Academy", "طالب علم کلاس فیس — HAMNA اکیڈمی")}</h3>
      <div class="grid grid-3">${cards}</div>${action}</div>`;
  }

  function teacherSubHtml(gate, data, signedIn) {
    const bySlug = {};
    (data?.plans || []).forEach((p) => { bySlug[String(p.slug || "").toLowerCase()] = p; });
    const cards = TEACHER_PLANS.map((p) => {
      const row = bySlug[p.slug];
      const price = row ? usd(row.amount_cents) : "USD " + p.usd.toFixed(2);
      const btn = !signedIn
        ? `<p class="fn-meta">${tt("HAMNA teacher sign-in required.", "HAMNA استاد لاگ اِن ضروری ہے۔")}</p>`
        : row ? payBtn(gate, `data-pay-teacher-sub="${escP(row.id)}" data-plan-name="${escP(p.name)}"`,
            tt("Subscribe", "Subscribe کریں") + " — " + p.name)
        : `<button class="btn btn-ghost btn-sm" type="button" disabled>${tt("Plan not available yet — setup_required", "Plan ابھی دستیاب نہیں — setup_required")}</button>`;
      return `<div class="card plan-card"><h3>${escP(p.name)}</h3>
        <p><span class="price">${escP(price)}</span> / ${tt("month", "مہینہ")}</p>${btn}</div>`;
    }).join("");
    const sub = data?.subscription;
    const manage = signedIn && sub ? `<p class="fn-meta">${tt("Current subscription", "موجودہ subscription")}:
      <span class="status-pill">${escP(sub.status)}</span>
      ${sub.expires_at ? tt("until", "مدت تک") + " " + escP(whenP(sub.expires_at)) : ""}
      ${sub.cancel_at_period_end ? " · " + tt("renewal will cancel at period end", "مدت کے اختتام پر تجدید منسوخ ہوگی") : ""}</p>
      <div class="fn-actions">
        ${payBtn(gate, `data-manage-sub="cancel"`, tt("Cancel renewal", "تجدید منسوخ کریں"))}
        ${payBtn(gate, `data-manage-sub="resume"`, tt("Resume renewal", "تجدید بحال کریں"))}
      </div>` : "";
    return `<div class="list-card" id="checkout-teacher-sub"><h3>${tt("Teacher subscription", "استاد subscription")}</h3>
      <div class="grid grid-3">${cards}</div>${manage}
      <p class="fn-meta">${tt("Benefits activate only after the server confirms the subscription (verified webhook) — never from the card form alone.",
        "سہولتیں صرف سرور کی تصدیق (verified webhook) کے بعد فعال ہوتی ہیں — صرف کارڈ فارم سے کبھی نہیں۔")}</p></div>`;
  }

  function premiumHtml(gate) {
    /* No HAMNA Edge Function contract exists yet for Leresta Student
       Premium $49 (the app has teacher subscriptions + student class
       fee only). The code path is prepared behind
       CFG.premiumPaymentType; until the backend defines that
       payment_type and credits Premium on webhook, this stays
       setup_required even if payments are switched on. */
    const ready = Boolean(CFG.premiumPaymentType);
    const btn = ready
      ? payBtn(gate, `data-pay-premium="1"`, tt("Buy Student Premium — USD 49/month", "Student Premium خریدیں — USD 49/مہینہ"))
      : `<button class="btn btn-ghost btn-sm" type="button" disabled>${tt("Buy Premium — setup_required", "Premium خریدیں — setup_required")}</button>`;
    return `<div class="list-card" id="checkout-premium"><h3>${tt("Student Premium", "Student Premium")}</h3>
      <p><span class="price">USD 49</span> / ${tt("month", "مہینہ")}</p>
      <p class="fn-meta">${tt("Priority tutor matching, featured requirement and Premium badge. Admin can grant Premium manually today; buying it opens once the payment backend defines this product.",
        "ترجیحی استاد تلاش، نمایاں ضرورت اور Premium بیج۔ آج ایڈمن دستی Premium دے سکتا ہے؛ خریداری تب کھلے گی جب ادائیگی نظام میں یہ پروڈکٹ شامل ہو۔")}</p>
      ${btn}</div>`;
  }

  function creditsHtml(gate, data, signedIn) {
    const pkgCards = (pkgs, kind) => (pkgs || []).map((pk) => `<div class="card">
      <h3>${escP(pk.points)} ${tt("credits", "کریڈٹ")}</h3>
      <p><b>${usd(pk.amount_cents)}</b></p>
      ${signedIn ? payBtn(gate, `data-pay-credits="${kind}" data-pkg-id="${escP(pk.id)}" data-pkg-points="${escP(pk.points)}"`,
        tt("Buy credits", "کریڈٹ خریدیں"))
        : `<p class="fn-meta">${tt("HAMNA sign-in required.", "HAMNA لاگ اِن ضروری ہے۔")}</p>`}</div>`).join("");
    const chat = pkgCards(data?.pointsPkgs, "teacher_points");
    const req = pkgCards(data?.requestPkgs, "teacher_request_points");
    const body = (chat || req)
      ? `${chat ? `<h4>${tt("Chat points", "Chat points")}</h4><div class="grid grid-3">${chat}</div>` : ""}
         ${req ? `<h4>${tt("Request points", "Request points")}</h4><div class="grid grid-3">${req}</div>` : ""}`
      : `<p class="fn-meta">${signedIn
          ? tt("Credit packages are not readable from the backend yet (setup_required). Free credits keep everything usable meanwhile.",
              "کریڈٹ پیکجز ابھی نظام سے نہیں پڑھے جا سکے (setup_required)۔ اس دوران مفت کریڈٹ سے سب چلتا رہے گا۔")
          : tt("Sign in with your HAMNA account to see credit packages. Leresta free credits (100 on signup + 10 daily) need no payment.",
              "کریڈٹ پیکجز دیکھنے کے لیے HAMNA اکاؤنٹ سے لاگ اِن کریں۔ Leresta مفت کریڈٹ (signup پر 100 + روزانہ 10) کے لیے ادائیگی نہیں چاہیے۔")}</p>`;
    return `<div class="list-card" id="checkout-credits"><h3>${tt("Buy credits (points)", "کریڈٹ خریدیں (points)")}</h3>
      ${body}
      <p class="fn-meta">${tt("Points are credited only after the server confirms payment (verified webhook).",
        "Points صرف سرور کی ادائیگی تصدیق (verified webhook) کے بعد ملتے ہیں۔")}</p></div>`;
  }

  function savedCardsHtml(gate, data, signedIn) {
    if (!signedIn) return "";
    const rows = (data.cards || []).map((c) => `<p><b>${escP(c.brand || "Card")} •••• ${escP(c.last4 || "")}</b>
      <span class="fn-meta">${escP([c.cardholder_name, c.country,
        c.exp_month ? tt("Expires", "میعاد") + " " + c.exp_month + "/" + c.exp_year : ""]
        .filter(Boolean).join(" · "))}</span>
      ${c.is_default ? `<span class="status-pill">${tt("default", "پہلے سے طے")}</span>` : ""}</p>`).join("");
    return `<div class="list-card" id="checkout-cards"><h3>${tt("Saved cards", "محفوظ کارڈز")}</h3>
      ${rows || `<p class="fn-meta">${tt("No saved cards. Only the last 4 digits are ever shown.",
        "کوئی محفوظ کارڈ نہیں۔ صرف آخری 4 ہندسے دکھائے جاتے ہیں۔")}</p>`}
      <div class="fn-actions">${payBtn(gate, `data-save-card="1"`, tt("Save a new card", "نیا کارڈ محفوظ کریں"))}</div></div>`;
  }

  function historyHtml(data, signedIn) {
    if (!signedIn) return "";
    const rows = (data.history || []).map((p) => {
      const st = String(p.status || "pending").toLowerCase();
      const label = ["succeeded", "paid", "completed"].includes(st)
        ? tt("succeeded (server-confirmed)", "مکمل (سرور تصدیق شدہ)")
        : ["failed", "cancelled", "canceled"].includes(st) ? st
        : tt("pending — not confirmed yet", "زیر التواء — ابھی تصدیق نہیں");
      return `<p><b>${usd(p.amount_cents)}</b> · ${escP(p.description || p.payment_type || "")}
        <span class="status-pill">${escP(label)}</span>
        <span class="fn-meta">${escP(whenP(p.paid_at || p.created_at))}${p.receipt_number ? " · " + escP(p.receipt_number) : ""}</span></p>`;
    }).join("");
    return `<div class="list-card" id="checkout-history"><h3>${tt("Payment history", "ادائیگی تاریخ")}</h3>
      ${rows || `<p class="fn-meta">${tt("No payments recorded for your account yet.",
        "آپ کے اکاؤنٹ کے لیے ابھی کوئی ادائیگی درج نہیں۔")}</p>`}</div>`;
  }

  function authHtml(session) {
    if (session) return `<div class="list-card"><h3>${tt("HAMNA account", "HAMNA اکاؤنٹ")}</h3>
      <p class="fn-meta">${tt("Signed in to the HAMNA payment system as", "HAMNA ادائیگی نظام میں لاگ اِن ہیں بطور")}
      <b dir="ltr">${escP(session.user.email || "")}</b></p>
      <div class="fn-actions"><button class="btn btn-ghost btn-sm" type="button" data-hamna-signout>
      ${tt("Sign out of HAMNA payments", "HAMNA ادائیگیوں سے لاگ آؤٹ")}</button></div></div>`;
    return `<div class="list-card"><h3>${tt("Sign in to pay (HAMNA account)", "ادائیگی کے لیے لاگ اِن (HAMNA اکاؤنٹ)")}</h3>
      <p class="fn-meta">${tt("Payments run on the HAMNA Academy system, which is a separate account from your Leresta login. Use the same email and password as the HAMNA app / panel. Signing in here also signs you in to the HAMNA panel on this device.",
        "ادائیگیاں HAMNA اکیڈمی نظام پر چلتی ہیں، جو آپ کے Leresta لاگ اِن سے الگ اکاؤنٹ ہے۔ وہی ای میل اور پاس ورڈ استعمال کریں جو HAMNA ایپ / panel کا ہے۔ یہاں لاگ اِن اس ڈیوائس پر HAMNA panel میں بھی لاگ اِن کر دے گا۔")}</p>
      <form id="hamna-pay-login"><div class="form-grid">
        <div class="field"><label>Email</label><input name="email" type="email" required autocomplete="email" dir="ltr"></div>
        <div class="field"><label>${tt("Password", "پاس ورڈ")}</label><input name="password" type="password" required autocomplete="current-password"></div>
      </div><div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">
        ${tt("Sign in", "لاگ اِن کریں")}</button></div>
      <div class="err" id="hamna-pay-login-err" role="alert"></div></form></div>`;
  }

  async function mountCheckout(el) {
    if (!el || mountedFor === el && el.dataset.payMounted === "1") return;
    mountedFor = el; el.dataset.payMounted = "1";
    el.innerHTML = `<p class="lead">${tt("Loading checkout…", "چیک آؤٹ لوڈ ہو رہا ہے…")}</p>`;
    const [gate, session] = await Promise.all([paymentsGate(), hamnaSession()]);
    const data = session ? await loadCheckoutData(session)
      : { assignments: [], plans: null, pointsPkgs: null, requestPkgs: null, cards: [], history: [], subscription: null };
    const returned = new URLSearchParams(location.search).get("checkout") === "return";
    el.innerHTML = `
      <h2 style="margin-top:36px">${tt("Checkout", "چیک آؤٹ")}</h2>
      ${returned ? `<p class="note amber">${tt("You returned from the payment provider. Status below comes from the server record — if it still says pending, do not pay again.",
        "آپ ادائیگی نظام سے واپس آئے ہیں۔ نیچے حالت سرور ریکارڈ سے ہے — اگر اب بھی زیر التواء ہے تو دوبارہ ادائیگی نہ کریں۔")}</p>` : ""}
      <div id="hamna-pay-msg" role="status"></div>
      ${gateBanner(gate)}
      ${authHtml(session)}
      ${studentFeeHtml(gate, data, Boolean(session))}
      ${teacherSubHtml(gate, data, Boolean(session))}
      ${premiumHtml(gate)}
      ${creditsHtml(gate, data, Boolean(session))}
      ${savedCardsHtml(gate, data, Boolean(session))}
      ${historyHtml(data, Boolean(session))}`;
    wireCheckout(el, data);
    const item = new URLSearchParams(location.search).get("item");
    const target = { "student-fee": "checkout-student-fee", "teacher-sub": "checkout-teacher-sub",
      premium: "checkout-premium", credits: "checkout-credits", cards: "checkout-cards",
      history: "checkout-history" }[item || ""];
    if (target) document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function wireCheckout(el, data) {
    const msg = (text, isErr) => {
      const box = el.querySelector("#hamna-pay-msg");
      if (box) box.innerHTML = `<p class="note${isErr ? " amber" : ""}" role="alert">${escP(text)}</p>`;
      box?.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    const run = async (btn, fn) => {
      if (btn) btn.disabled = true;
      try { msg(resultMessage(await fn())); }
      catch (e) { msg(e.message || String(e), true); }
      finally {
        if (btn) btn.disabled = false;
        el.dataset.payMounted = ""; mountedFor = null;
        setTimeout(() => mountCheckout(el), 1200);   /* refresh history/cards */
      }
    };
    el.querySelectorAll("[data-pay-off]").forEach((b) => b.onclick = () =>
      msg(tt("Payments are currently OFF (setup_required). No charge was made and no card was asked for.",
        "ادائیگیاں فی الحال بند ہیں (setup_required)۔ کوئی رقم نہیں لی گئی اور کارڈ نہیں مانگا گیا۔"), true));
    el.querySelectorAll("[data-pay-student-fee]").forEach((b) => b.onclick = () => run(b, () => {
      const saved = (data.cards || []).find((c) => c.is_default) || (data.cards || [])[0];
      return checkout({
        payment_type: "student_fee",
        assignment_id: b.dataset.payStudentFee,
        description: "Student fee",
        save_card: true,
        ...(saved?.stripe_payment_method_id
          ? { saved_card_payment_method_id: saved.stripe_payment_method_id } : {})
      }, tt("Pay class fee", "کلاس فیس ادا کریں"));
    }));
    el.querySelectorAll("[data-pay-teacher-sub]").forEach((b) => b.onclick = () => run(b, () => checkout({
      payment_type: "teacher_subscription",
      subscription_plan_id: b.dataset.payTeacherSub,
      description: `${b.dataset.planName} teacher subscription`,
      save_card: true
    }, `${b.dataset.planName} — ${tt("teacher subscription", "استاد subscription")}`,
    { reconcile: (body) => ({ ...body, reconcile_only: true }) })));
    el.querySelectorAll("[data-manage-sub]").forEach((b) => b.onclick = () => run(b, async () => {
      await requireGate();
      await callHamnaFunction("stripe-manage-subscription", { action: b.dataset.manageSub });
      return { state: "pending" };
    }));
    el.querySelectorAll("[data-pay-premium]").forEach((b) => b.onclick = () => run(b, () => checkout({
      payment_type: CFG.premiumPaymentType,
      description: "Student Premium",
      save_card: true
    }, tt("Student Premium — USD 49/month", "Student Premium — USD 49/مہینہ"))));
    el.querySelectorAll("[data-pay-credits]").forEach((b) => b.onclick = () => run(b, () => {
      const kind = b.dataset.payCredits;
      const body = kind === "teacher_request_points"
        ? { payment_type: kind, request_points_package_id: b.dataset.pkgId,
            description: `${b.dataset.pkgPoints} teacher request points`, save_card: true }
        : { payment_type: kind, points_package_id: b.dataset.pkgId,
            description: `${b.dataset.pkgPoints} teacher chat points`, save_card: true };
      return checkout(body, `${b.dataset.pkgPoints} ${tt("credits", "کریڈٹ")}`,
        { reconcile: (x) => x });
    }));
    el.querySelectorAll("[data-save-card]").forEach((b) => b.onclick = () => run(b, async () => {
      await requireGate();
      const setup = await callHamnaFunction("stripe-save-card", {});
      if (!setup.client_secret) throw new Error(setup.error || "Card saving could not be started.");
      const sheet = await stripeModal(tt("Save a new card", "نیا کارڈ محفوظ کریں"), setup.client_secret, "setup");
      if (!sheet.ok) return { state: sheet.cancelled ? "cancelled" : "failed" };
      return { state: "pending" };   /* webhook writes the saved_cards row */
    }));
    const login = el.querySelector("#hamna-pay-login");
    if (login) login.onsubmit = async (ev) => {
      ev.preventDefault();
      const f = new FormData(login);
      const hc = hamnaClient();
      const errBox = el.querySelector("#hamna-pay-login-err");
      if (!hc) { errBox.textContent = "HAMNA backend not configured (setup_required)."; return; }
      const { error } = await hc.auth.signInWithPassword({
        email: String(f.get("email") || "").trim(), password: String(f.get("password") || "") });
      if (error) { errBox.textContent = error.message; return; }
      el.dataset.payMounted = ""; mountedFor = null; mountCheckout(el);
    };
    el.querySelector("[data-hamna-signout]")?.addEventListener("click", async () => {
      try { await hamnaClient()?.auth.signOut(); } catch { /* already out */ }
      el.dataset.payMounted = ""; mountedFor = null; mountCheckout(el);
    });
  }

  /* Attach to the existing /payments page (phase1.js) without replacing
     its provider/plan cards: wrap the page and mount checkout under it.
     Also expose a standalone mount for pricing/credits links. */
  function install() {
    if (typeof PAGES !== "undefined" && PAGES.payments && !PAGES.payments.__hamnaCheckout) {
      const original = PAGES.payments;
      const wrapped = function () {
        return original() + `<section class="wrap" style="padding:0 0 40px">
          <div id="hamna-checkout"></div></section>`;
      };
      wrapped.__hamnaCheckout = true;
      PAGES.payments = wrapped;
    }
    /* Pricing / credits pages still render disabled setup_required buy
       buttons; point them at the real checkout (which itself refuses
       while payments are OFF) instead of leaving dead buttons. */
    const linkifyBuyButtons = () => {
      document.querySelectorAll("button[disabled]").forEach((b) => {
        const label = b.textContent.trim();
        const item = /buy credits|buy —|خریدیں/i.test(label) ? "credits"
          : /premium membership/i.test(label) ? "premium"
          : /subscribe/i.test(label) ? "teacher-sub" : null;
        if (!item || b.dataset.payLinked) return;
        b.dataset.payLinked = "1";
        const a = document.createElement("a");
        a.className = b.className; a.href = "/payments?item=" + item;
        a.textContent = label.replace(/setup required|ترتیب باقی ہے/gi, "").replace(/[—-]\s*$/, "").trim()
          + " — " + tt("checkout (payments OFF)", "چیک آؤٹ (ادائیگیاں بند)");
        b.replaceWith(a);
      });
    };
    const tick = () => {
      linkifyBuyButtons();
      const el = document.getElementById("hamna-checkout");
      if (el && el.dataset.payMounted !== "1") mountCheckout(el).catch(() => {});
    };
    new MutationObserver(() => { clearTimeout(window.__hamnaPayT); window.__hamnaPayT = setTimeout(tick, 60); })
      .observe(document.body, { childList: true, subtree: false });
    document.addEventListener("DOMContentLoaded", tick);
    setTimeout(tick, 150);
  }
  if (document.body) install();
  else document.addEventListener("DOMContentLoaded", install);

  globalThis.HamnaPayments = { paymentsGate, checkout, mountCheckout,
    STUDENT_PLANS, TEACHER_PLANS };
})();
