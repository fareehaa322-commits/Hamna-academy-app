"use strict";
/* Role-specific Subscription page (owner order 2026-12-19):
   teacher sees teacher plans only, student/parent student plans only,
   academy/company their plans only. Label: "Subscription".
   Buy is wired to Stripe card Element + this project's
   stripe-create-payment-intent Edge Function (kind=subscription,
   amount decided server-side from plan_key). It truly turns on only
   when business_settings.payments_enabled=true AND the Edge Function
   + STRIPE_SECRET_KEY/STRIPE_WEBHOOK_SECRET exist; until then Buy
   shows a clear setup message and takes no money. Never fake success:
   benefits activate only after Stripe webhook confirmation. */
(function () {
  var ROUTES = ["pricing", "subscription", "my-subscription", "plans"];
  /* Single authoritative source: business_settings (+ lead_pricing /
     promotion settings). No hard-coded price defaults: if settings
     cannot load, prices show as unavailable instead of invented. */
  var DEFAULTS = { payments_enabled: false };
  var state = { biz: null, role: null, user: null, guestTab: "teacher", renderedFor: "" };

  function route() {
    var p = location.pathname.replace(/^\/|\/$/g, "");
    if (ROUTES.indexOf(p) >= 0) return p;
    var h = (location.hash || "").replace(/^#\/?/, "").split(/[?/]/)[0];
    return ROUTES.indexOf(h) >= 0 ? h : "";
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ur() { return (document.documentElement.lang || "") === "ur"; }
  function t(en, u) { return ur() ? u : en; }
  function timeout(p, ms, fallback) {
    return Promise.race([p, new Promise(function (r) {
      setTimeout(function () { r(fallback); }, ms); })]);
  }
  function client() {
    try { return globalThis.TuvioAPI && globalThis.TuvioAPI.browserClient
      ? globalThis.TuvioAPI.browserClient() : null; } catch (e) { return null; }
  }
  async function loadBiz() {
    if (state.biz) return state.biz;
    var biz = Object.assign({}, DEFAULTS);
    try {
      var lc = client();
      if (lc) {
        var res = await timeout(lc.from("tuvio_settings").select("key,value")
          .in("key", ["business_settings", "lead_pricing", "promotion"]), 4000, null);
        if (res && res.data) res.data.forEach(function (row) {
          if (row.key === "business_settings") biz = Object.assign(biz, row.value || {});
          else biz["_" + row.key] = row.value || {};
        });
      }
    } catch (e) { /* fall back to defaults: page must never hang */ }
    state.biz = biz; return biz;
  }
  async function loadRole() {
    if (state.role !== null) return state.role;
    state.role = "guest";
    try {
      var lc = client(); if (!lc) return state.role;
      var u = await timeout(lc.auth.getUser(), 4000, null);
      var user = u && u.data && u.data.user;
      if (!user) return state.role;
      state.user = user;
      var p = await timeout(lc.from("tuvio_profiles").select("role")
        .eq("id", user.id).maybeSingle(), 4000, null);
      var r = (p && p.data && p.data.role) || "";
      state.role = r === "tutor" ? "teacher"
        : (r === "learner" || r === "guardian") ? "student"
        : r === "institute" ? "academy"
        : r ? "staff" : "guest";
    } catch (e) { /* guest fallback */ }
    return state.role;
  }
  function plansFor(kind, b) {
    if (kind === "teacher") return [
      { key: "teacher_free", name: "Free", price: 0, features: [
        t("Tutor profile in search after approval", "منظوری کے بعد تلاش میں پروفائل"),
        t("100 free credits + 10 free daily, first 3 offers free", "100 مفت کریڈٹ + روزانہ 10 مفت، پہلی 3 offers مفت")] },
      { key: "teacher_starter", name: "Starter", price: b.teacher_starter_usd, features: [
        t("25% lead-credit discount", "25% لیڈ کریڈٹ رعایت")] },
      { key: "teacher_pro", name: "Pro", price: b.teacher_pro_usd, features: [
        t("Pro badge + 50% lead-credit discount", "Pro بیج + 50% لیڈ رعایت")] },
      { key: "teacher_premium", name: "Premium", price: b.teacher_premium_usd, features: [
        t("Premium badge, 50% lead + 50% promotion discount, priority support",
          "Premium بیج، 50% لیڈ + 50% پروموشن رعایت، ترجیحی سپورٹ")] }];
    if (kind === "student") return [
      { key: "student_free", name: "Free", price: 0, features: [
        t("Search tutors, post a requirement, message — free",
          "ٹیچر تلاش، ضرورت لکھنا، پیغام — مفت"),
        t("1 free trial per learner + tutor", "ہر طالب علم + استاد کے لیے 1 مفت آزمائشی سبق")] },
      { key: "student_premium", name: "Student Premium", price: b.student_premium_usd, features: [
        t("Priority matching, featured requirement, Premium badge",
          "ترجیحی ملاپ، نمایاں ضرورت، Premium بیج"),
        t("Saved-search alerts and one extra free trial",
          "محفوظ تلاش کی اطلاعات اور ایک اضافی مفت آزمائشی سبق")] }];
    return [
      { key: "academy_normal", name: "Normal", price: b.academy_normal_usd, features: [
        t("Academy/Company listing after approval", "منظوری کے بعد Academy/Company لسٹنگ"),
        t("Your teachers and courses on your page", "آپ کے صفحے پر آپ کے ٹیچر اور کورس")] },
      { key: "academy_good", name: "Good", price: b.academy_good_usd, features: [
        t("Everything in Normal, better visibility", "Normal کی سب سہولتیں، بہتر نمایاں")] },
      { key: "academy_professional", name: "Professional", price: b.academy_professional_usd, features: [
        t("Most visible plan, priority support", "سب سے نمایاں plan، ترجیحی سپورٹ")] },
      { key: "academy_verified", name: "Verified badge", price: b.academy_verified_usd,
        once: true, features: [
        t("Blue Verified badge after document check (NTN + ID)",
          "دستاویزات جانچ (NTN + ID) کے بعد نیلا Verified بیج")] }];
  }
  function kindLabel(kind) {
    return kind === "teacher" ? t("Teacher", "ٹیچر")
      : kind === "student" ? t("Student", "طالب علم")
      : t("Academy / Company", "Academy / Company");
  }
  function cardHtml(plan, kind) {
    var hasPrice = plan.price != null && plan.price !== "" && isFinite(Number(plan.price));
    var price = hasPrice ? Number(plan.price) : null;
    return '<div class="card sub-plan"><span class="status-pill">' +
      esc(kindLabel(kind)) + "</span><h3>" + esc(plan.name) + "</h3>" +
      '<p><b style="font-size:1.4rem">' + (!hasPrice ? t("Price unavailable — please refresh", "قیمت دستیاب نہیں — refresh کریں") : price === 0 ? t("Free", "مفت")
        : "USD " + esc(price) + (plan.once ? " " + t("once", "ایک بار")
          : " / " + t("month", "مہینہ"))) + "</b></p><ul>" +
      plan.features.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") +
      "</ul>" + (hasPrice && price > 0
        ? '<button class="btn btn-primary btn-sm" type="button" data-sub-buy="' +
          esc(plan.key) + '">' + t("Buy", "خریدیں") + "</button>"
        : '<p class="fn-meta">' + t("Every account starts here.", "ہر اکاؤنٹ یہیں سے شروع ہوتا ہے۔") + "</p>") +
      "</div>";
  }
  async function render(el) {
    var b = await loadBiz();
    var role = await loadRole();
    var kind = role === "guest" ? state.guestTab : role;
    var tabs = role === "guest"
      ? '<div class="sub-tabs" role="tablist">' +
        ["teacher", "student", "academy"].map(function (k) {
          return '<button type="button" class="chip' + (k === kind ? " on" : "") +
            '" data-sub-tab="' + k + '">' + esc(kindLabel(k)) + "</button>";
        }).join("") + "</div>" +
        '<p class="note">' + t("Log in to buy — after login you will see only your own plans.",
          "خریدنے کے لیے لاگ ان کریں — لاگ ان کے بعد صرف اپنے plans نظر آئیں گے۔") + "</p>"
      : "";
    var body = role === "staff"
      ? '<p class="note">' + t("Staff accounts have no subscription.",
          "عملے کے اکاؤنٹ کی کوئی subscription نہیں۔") + "</p>"
      : '<div class="grid grid-3">' +
        plansFor(kind, b).map(function (p) { return cardHtml(p, kind); }).join("") +
        "</div>";
    el.innerHTML = '<section class="section"><div class="wrap" id="sub-root">' +
      "<h2>" + t("Subscription", "Subscription") + "</h2>" +
      '<p class="lead">' + esc(kindLabel(kind)) + " — " +
      t("only your plans are shown here.", "یہاں صرف آپ کے plans نظر آتے ہیں۔") + "</p>" +
      tabs + body +
      '<div id="sub-checkout" aria-live="polite"></div>' +
      '<p class="note">' + t("Lead cost is dynamic", "لیڈ قیمت متحرک ہے") + ": " +
      esc(b._lead_pricing && b._lead_pricing.min_credits != null ? b._lead_pricing.min_credits : (b.lead_min_credits != null ? b.lead_min_credits : "—")) + "–" +
      esc(b._lead_pricing && b._lead_pricing.max_credits != null ? b._lead_pricing.max_credits : (b.lead_max_credits != null ? b.lead_max_credits : "—")) + " " +
      t("credits (base", "کریڈٹ (بنیادی") + " " +
      esc(b._lead_pricing && b._lead_pricing.base_credits != null ? b._lead_pricing.base_credits : (b.lead_credits != null ? b.lead_credits : "—")) +
      t("); exact cost is quoted and locked before you apply. Featured promotion base price:", ")؛ اصل قیمت درخواست سے پہلے بتائی اور لاک کی جاتی ہے۔ Featured پروموشن بنیادی قیمت:") + " " +
      esc(b._promotion && b._promotion.credits != null ? b._promotion.credits : "—") + " " +
      t("credits for", "کریڈٹ، مدت") + " " +
      esc(b._promotion && b._promotion.days != null ? b._promotion.days : "—") + " " +
      t("days (Premium plan pays 50% of that base). Cancel/reschedule free up to", "دن (Premium plan اس بنیادی قیمت کا 50% دیتا ہے)۔ مفت منسوخ/تبدیل") + " " +
      esc(b.cancellation_hours != null ? b.cancellation_hours : "—") + " " +
      t("hours before; late cancellation may be charged", "گھنٹے پہلے تک؛ دیر سے منسوخی پر فیس ہو سکتی ہے") + " " +
      esc(b.late_cancel_fee_percent != null ? b.late_cancel_fee_percent : "—") + "% " +
      t("of the lesson fee.", "سبق کی فیس کا۔") + "</p>" +
      '<p class="fn-meta">' + t("Payment by card through Stripe only. No plan buys search ranking.",
        "ادائیگی صرف Stripe سے کارڈ کے ذریعے۔ کوئی plan تلاش کی درجہ بندی نہیں خریدتا۔") +
      "</p></div></section>";
    el.querySelectorAll("[data-sub-tab]").forEach(function (btn) {
      btn.onclick = function () { state.guestTab = btn.dataset.subTab; render(el); };
    });
    el.querySelectorAll("[data-sub-buy]").forEach(function (btn) {
      btn.onclick = function () { buy(el, btn.dataset.subBuy, b); };
    });
  }
  function setupMsg(el) {
    var box = el.querySelector("#sub-checkout");
    if (box) box.innerHTML = '<div class="list-card"><h3>' +
      t("Payment setup is not complete yet", "ادائیگی کی ترتیب ابھی مکمل نہیں") +
      "</h3><p>" + t("Stripe secret key and webhook are not configured on the server yet, so buying cannot start. No money was taken and no card was asked for. Once the owner completes Stripe setup and switches payments on, this same Buy button will open the Stripe card form.",
        "سرور پر Stripe secret key اور webhook ابھی ترتیب نہیں، اس لیے خریداری شروع نہیں ہو سکتی۔ کوئی رقم نہیں لی گئی اور کارڈ نہیں مانگا گیا۔ مالک Stripe ترتیب مکمل کر کے ادائیگیاں آن کرے گا تو یہی Buy بٹن Stripe کارڈ فارم کھولے گا۔") +
      "</p></div>";
    if (box) box.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  async function buy(el, planKey, b) {
    if (!state.user) { location.href = "/login"; return; }
    var pk = String((globalThis.TUVIO_CONFIG || {}).stripePublishableKey || "");
    if (b.payments_enabled !== true || !pk) { setupMsg(el); return; }
    var box = el.querySelector("#sub-checkout");
    box.innerHTML = '<div class="list-card"><h3>' +
      t("Pay by card (Stripe)", "کارڈ سے ادائیگی (Stripe)") + "</h3>" +
      '<div id="sub-card" style="padding:14px;border:1px solid var(--orb-line,#ccc);border-radius:12px;background:#fff"></div>' +
      '<p id="sub-pay-msg" aria-live="polite"></p>' +
      '<button class="btn btn-primary" type="button" id="sub-pay-btn">' +
      t("Pay now", "ابھی ادائیگی کریں") + "</button></div>";
    box.scrollIntoView({ behavior: "smooth", block: "nearest" });
    try {
      if (!globalThis.Stripe) await new Promise(function (res, rej) {
        var s = document.createElement("script");
        s.src = "https://js.stripe.com/v3/"; s.onload = res; s.onerror = rej;
        document.head.appendChild(s); });
      var stripe = globalThis.Stripe(pk);
      var card = stripe.elements().create("card", { hidePostalCode: true });
      card.mount("#sub-card");
      el.querySelector("#sub-pay-btn").onclick = async function () {
        var msg = el.querySelector("#sub-pay-msg");
        msg.textContent = t("Starting payment…", "ادائیگی شروع ہو رہی ہے…");
        try {
          var lc = client();
          var r = await lc.functions.invoke("stripe-create-payment-intent", {
            body: { kind: "subscription", plan_key: planKey } });
          if (r.error || !r.data || !r.data.client_secret) {
            setupMsg(el); return;
          }
          var result = await stripe.confirmCardPayment(r.data.client_secret, {
            payment_method: { card: card } });
          if (result.error) {
            msg.textContent = result.error.message ||
              t("Payment failed. No money was taken.", "ادائیگی ناکام۔ کوئی رقم نہیں لی گئی۔");
            return;
          }
          msg.textContent = t("Card confirmed by Stripe. Your subscription activates after Stripe webhook confirmation on the server — refresh in a minute.",
            "Stripe نے کارڈ کنفرم کر دیا۔ Subscription سرور پر Stripe webhook کنفرمیشن کے بعد فعال ہوگی — ایک منٹ بعد refresh کریں۔");
        } catch (e) { setupMsg(el); }
      };
    } catch (e) { setupMsg(el); }
  }
  function tick() {
    /* Nav label: Subscription (owner order) */
    document.querySelectorAll('a[href="/pricing"],a[href="#/pricing"]').forEach(function (a) {
      if (/pricing|قیمت/i.test(a.textContent) && !a.dataset.subLabel) {
        a.dataset.subLabel = "1"; a.textContent = "Subscription";
      }
    });
    var r = route(); if (!r) { state.renderedFor = ""; return; }
    var el = document.getElementById("fn-main") || document.getElementById("main");
    if (!el) return;
    if (el.querySelector("#sub-root")) return;
    var key = r + location.pathname;
    if (state.renderedFor === key && el.dataset.subBusy === "1") return;
    state.renderedFor = key; el.dataset.subBusy = "1";
    render(el).catch(function () {
      el.innerHTML = '<section class="section"><div class="wrap"><h2>Subscription</h2>' +
        '<p class="note">' + t("Plans could not load. Please refresh.",
          "Plans لوڈ نہیں ہوئے۔ Refresh کریں۔") + "</p></div></section>";
    }).then(function () { el.dataset.subBusy = ""; });
  }
  var timer = null;
  new MutationObserver(function () {
    clearTimeout(timer); timer = setTimeout(tick, 80);
  }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", tick);
  window.addEventListener("hashchange", function () { state.renderedFor = ""; tick(); });
  setTimeout(tick, 200);
})();
