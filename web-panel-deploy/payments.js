"use strict";
/* Leresta payments status (2026-12-17 owner correction: Leresta is an
 * independent marketplace; HAMNA is separate and not part of Leresta).
 *
 * The former website checkout wiring to another academy's backend,
 * session and Edge Functions is retired. This file contains NO login
 * form, NO checkout and NO card fields, and it never calls a payment
 * provider. /payments shows the Leresta record-only / OFF explanation:
 * credits, Premium, teacher plans and payout requests are records only
 * while payments are OFF, and every provider is setup_required until
 * provider eligibility, testing and owner approval are complete.
 *
 * Gate (kept, fails closed): payments count as enabled only when the
 * Leresta business_settings.payments_enabled setting is true AND a
 * provider is configured. No provider is configured today, so the gate
 * is OFF regardless of the setting, and checkout() always refuses. */
(function () {
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const escP = (s) => String(s ?? "").replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* Planned providers. status stays "setup_required" until eligibility,
     testing and owner approval are done and a real Leresta provider
     integration exists; nothing here can take money. */
  const PROVIDERS = [
    { name: "Stripe", status: "setup_required" },
    { name: "JazzCash", status: "setup_required" },
    { name: "Easypaisa", status: "setup_required" },
    { name: "Bank transfer", status: "setup_required" },
    { name: "International cards", status: "setup_required" }
  ];

  let gateCache = null;      /* {enabled, reasons[]} */
  let mountedFor = null;     /* element the status was last mounted into */

  function lerestaClient() {
    try { return globalThis.TuvioAPI?.browserClient?.() || null; } catch { return null; }
  }

  /* The OFF gate. Fails closed: any missing/false source keeps payments
     OFF, and callers must check it before any charge call. */
  async function paymentsGate(force) {
    if (gateCache && !force) return gateCache;
    const reasons = [];
    try {
      const lc = lerestaClient();
      if (lc) {
        const { data } = await lc.from("tuvio_settings").select("value")
          .eq("key", "business_settings").maybeSingle();
        if (data?.value?.payments_enabled !== true)
          reasons.push("Leresta business_settings.payments_enabled is OFF");
      } else reasons.push("Leresta settings unreadable");
    } catch { reasons.push("Leresta settings unreadable"); }
    if (!PROVIDERS.some((p) => p.status === "configured"))
      reasons.push("no payment provider is configured (setup_required)");
    gateCache = { enabled: reasons.length === 0, reasons };
    return gateCache;
  }

  /* Retired checkout entry point: refuses before any provider call, so
     no charge can start and no card is ever asked for here. */
  async function checkout() {
    const gate = await paymentsGate(true);
    const e = new Error(tt(
      "Payments are currently OFF (opening soon). No charge was made and no card was asked for.",
      "ادائیگیاں فی الحال بند ہیں (opening soon)۔ کوئی رقم نہیں لی گئی اور کارڈ نہیں مانگا گیا۔"));
    e.code = gate.enabled ? "provider_setup_required" : "payments_disabled";
    throw e;
  }

  function statusHtml(gate) {
    const providers = PROVIDERS.map((p) => `<div class="card"><h3>${escP(p.name)}</h3>
      <p><span class="status-pill">${tt("setup required — payments OFF", "ترتیب باقی ہے — ادائیگیاں بند")}</span></p>
      <p class="fn-meta">${tt("Enabled only after provider eligibility, testing and owner approval.",
        "صرف فراہم کنندہ کی اہلیت، جانچ اور مالک کی منظوری کے بعد فعال ہوگا۔")}</p></div>`).join("");
    return `
      <h2 style="margin-top:36px">${tt("Payment status", "ادائیگی کی حالت")}</h2>
      <div class="list-card"><span class="status-pill">${tt("Payments opening soon", "ادائیگیاں جلد آ رہی ہیں")}</span>
        <h3>${tt("Live payments are OFF — record only", "لائیو ادائیگیاں بند ہیں — صرف ریکارڈ")}</h3>
        <p>${tt("Leresta does not take money today. There is no checkout and no card form on this page, and no separate academy account is needed or accepted here. Credits, Student Premium, teacher plans and teacher payout requests are recorded only while payments are OFF — admin can grant Premium manually, and no benefit is sold or charged until a provider is configured, tested and approved by the owner.",
          "Leresta آج رقم نہیں لیتا۔ اس صفحے پر کوئی چیک آؤٹ اور کوئی کارڈ فارم نہیں، اور یہاں کسی الگ اکیڈمی اکاؤنٹ کی ضرورت نہیں نہ قبول کیا جاتا ہے۔ ادائیگیاں بند ہونے تک کریڈٹ، Student Premium، استاد plans اور استاد payout درخواستیں صرف درج ہوتی ہیں — ایڈمن دستی Premium دے سکتا ہے، اور جب تک فراہم کنندہ ترتیب، جانچ اور مالک کی منظوری مکمل نہ ہو کوئی سہولت فروخت یا چارج نہیں ہوتی۔")}</p>
        <p class="fn-meta">${tt("Gate status", "Gate حالت")}: ${gate.enabled
          ? tt("ON", "آن")
          : tt("OFF", "بند")} (${escP(gate.reasons.join("; ") || "—")})</p>
        <p><a href="/pricing">${tt("Pricing in plain numbers", "قیمتیں سادہ اعداد میں")}</a> ·
        <a href="/tutor/earnings">${tt("Earnings & payout", "آمدنی اور payout")}</a></p></div>
      <div class="grid grid-3" style="margin-top:18px">${providers}</div>`;
  }

  async function mountPayments(el) {
    if (!el || mountedFor === el && el.dataset.payMounted === "1") return;
    mountedFor = el; el.dataset.payMounted = "1";
    el.innerHTML = `<p class="lead">${tt("Loading payment status…", "ادائیگی کی حالت لوڈ ہو رہی ہے…")}</p>`;
    const gate = await paymentsGate();
    el.innerHTML = statusHtml(gate);
  }

  /* Attach under the existing /payments page (phase1.js) without
     replacing its provider/plan cards. */
  function install() {
    if (typeof PAGES !== "undefined" && PAGES.payments && !PAGES.payments.__lerestaPayments) {
      const original = PAGES.payments;
      const wrapped = function () {
        return original() + `<section class="wrap" style="padding:0 0 40px">
          <div id="leresta-payments"></div></section>`;
      };
      wrapped.__lerestaPayments = true;
      PAGES.payments = wrapped;
    }
    const tick = () => {
      const el = document.getElementById("leresta-payments");
      if (el && el.dataset.payMounted !== "1") mountPayments(el).catch(() => {});
    };
    new MutationObserver(() => { clearTimeout(window.__lerestaPayT); window.__lerestaPayT = setTimeout(tick, 60); })
      .observe(document.body, { childList: true, subtree: false });
    document.addEventListener("DOMContentLoaded", tick);
    setTimeout(tick, 150);
  }
  if (document.body) install();
  else document.addEventListener("DOMContentLoaded", install);

  globalThis.LerestaPayments = { paymentsGate, checkout, mountPayments, PROVIDERS };
})();
