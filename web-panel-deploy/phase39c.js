"use strict";
/* Phase 39C (2026-12-18): OOP domain wiring — credits / lead-quote +
   booking cancel/reschedule DISPLAY surfaces (architecture slices
   38C/38D in files/oop-dsa-architecture-2026-12-18.md).
   Uses window.LerestaDomain (phase38a.js: LeadPricingPolicy,
   CreditWallet, CreditAmount, Subscription, Booking,
   CancellationPolicy, Money) for every display calculation instead
   of re-implementing the numbers per phase file.
   DISPLAY ONLY. Server remains truth:
   - Lead price: tuvio_quote_lead locks the exact payable (phase12a);
     anything computed here is labelled an ESTIMATE. The server can
     legitimately quote less (low-response free fallback, admin rule
     change) — reconcileEstimateVsServer() always prefers the server.
   - Cancel/reschedule fee: tuvio_quote_booking_change (phase17b) /
     tuvio_quote_reschedule (phase20c) quote before confirm; this
     layer only annotates free-window / remedy text and NEVER
     disables a button or blocks a transition.
   - Wallet: balances come from tuvio_credits via api.myCredits();
     this layer only breaks them down, it never posts a ledger entry.
   No RPC calls, no writes, no money movement. Payments OFF.
   HAMNA untouched/unlinked; Quran is only a subject category.
   Loads AFTER phase38a.js (defer). Also loadable in Node:
   module.exports = createPhase39c(domain) factory for unit tests. */
(function (root) {

  function createPhase39c(domain, opts) {
    if (!domain || !domain.LeadPricingPolicy || !domain.CreditWallet ||
        !domain.Booking || !domain.CancellationPolicy)
      throw new Error("phase39c requires window.LerestaDomain (phase38a.js) loaded first");
    const D = domain;
    const leadPolicy = (opts && opts.leadPolicy) || D.policies.leadPricing;
    const cancelPolicy = (opts && opts.cancellationPolicy) || D.policies.cancellation;
    const tt = (opts && opts.tt) ||
      ((en, ur) => (typeof root.t === "function" ? root.t(en, ur) : en));
    const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    /* CreditAmount refuses negative/fractional by design; display code
       must never break a page on a malformed row, so coerce + flag. */
    const safeCredits = (v) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return { value: 0, valid: false };
      return { value: Math.max(0, Math.trunc(n)), valid: Number.isInteger(n) && n >= 0 };
    };

    /* ---------- 1. Lead-cost estimate (display only) ----------
       Mirrors server tuvio_lead_price_compute (migrations 0034/0088):
         gross   = clamp(base + adjustments, min, max)   [base10/min5/max25]
         payable = ceil(gross * (100 - discount%) / 100)
         free first: academy job, then lifetime free allowance (3).
       All of that lives in LeadPricingPolicy.quote(); gross is read
       back by quoting with the free allowance exhausted and no tier
       discount, so no formula is duplicated here. Tier discount comes
       from Subscription.leadDiscountPercent() (Starter 25 / Pro 50 /
       Premium 50) unless the caller passes the live catalogue percent
       (tuvio_plan_catalogue_public benefits), which wins. */
    function tierDiscountPercent({ plan, tierDiscountPercent: pct } = {}) {
      if (pct != null && Number.isFinite(Number(pct)))
        return Math.min(100, Math.max(0, Number(pct)));
      if (!plan) return 0;
      try {
        return new D.Subscription({ id: "display", ownerId: "display", plan })
          .leadDiscountPercent();
      } catch { return 0; } /* unknown plan string: no discount shown */
    }

    function leadCostEstimate(input = {}) {
      const freeLeadsUsed = safeCredits(input.freeLeadsUsed ?? 0).value;
      const isAcademyJob = input.isAcademyJob === true;
      const adjustment = Number.isFinite(Number(input.adjustment))
        ? Math.trunc(Number(input.adjustment)) : 0;
      const discount = tierDiscountPercent(input);
      const gross = leadPolicy.quote({
        freeLeadsUsed: leadPolicy.freeLeads, adjustment, tierDiscountPercent: 0,
      }).value;
      const payable = leadPolicy.quote({
        freeLeadsUsed, isAcademyJob, adjustment, tierDiscountPercent: discount,
      }).value;
      const freeReason = isAcademyJob ? "academy_job_never_paid_lead"
        : freeLeadsUsed < leadPolicy.freeLeads ? "free_allowance" : null;
      const freeLeadsLeft = Math.max(0, leadPolicy.freeLeads - freeLeadsUsed);
      let wallet = null, sufficient = null, balanceAfter = null;
      if (input.balance != null) {
        wallet = new D.CreditWallet({ ownerId: "display",
          balance: safeCredits(input.balance).value });
        sufficient = wallet.canAfford(payable);
        balanceAfter = sufficient
          ? wallet.applyLedgerEntry({ kind: "lead_spend", amount: payable }).balance.value
          : wallet.balance.value;
      }
      return Object.freeze({
        isEstimate: true, grossCredits: gross, payableCredits: payable,
        tierDiscountPercent: discount, freeReason, freeLeadsLeft,
        freeLeadsTotal: leadPolicy.freeLeads, dailyCredits: leadPolicy.dailyCredits,
        balance: wallet ? wallet.balance.value : null, sufficient, balanceAfter,
        /* Server-only paths this estimate cannot see; it may overstate,
           never understate a free server quote. */
        serverMayQuoteLess: true,
      });
    }

    /* Server quote (tuvio_quote_lead result, phase12a shape) always wins. */
    function reconcileEstimateVsServer(estimate, serverQuote) {
      if (!serverQuote || serverQuote.payable_credits == null)
        return Object.freeze({ source: "estimate", payableCredits: estimate.payableCredits,
          matches: null, freeReason: estimate.freeReason });
      const serverPayable = Number(serverQuote.payable_credits);
      return Object.freeze({ source: "server", payableCredits: serverPayable,
        matches: serverPayable === estimate.payableCredits,
        freeReason: serverQuote.free_reason || null,
        note: serverPayable === estimate.payableCredits ? null
          : tt("The exact server quote differs from the estimate and is the price that applies.",
               "اصل سرور quote تخمینے سے مختلف ہے اور وہی قیمت لاگو ہوگی۔") });
    }

    function leadEstimateHtml(estimate) {
      const cost = estimate.payableCredits === 0
        ? esc(tt("FREE", "مفت"))
        : `${esc(estimate.payableCredits)} ${esc(tt("credits", "کریڈٹ"))}`;
      const list = estimate.grossCredits !== estimate.payableCredits && !estimate.freeReason
        ? ` <span class="badge">${esc(tt("list price", "فہرست قیمت"))} ${esc(estimate.grossCredits)}</span>` : "";
      const why = estimate.freeReason === "academy_job_never_paid_lead"
        ? `<p class="note">${esc(tt("Academy job — never a paid lead, always free to apply.", "اکیڈمی کا کام — کبھی paid lead نہیں، درخواست ہمیشہ مفت۔"))}</p>`
        : estimate.freeReason === "free_allowance"
          ? `<p class="note">${esc(tt("Covered by your lifetime free-lead allowance — no credits will be taken.", "آپ کی زندگی بھر کی مفت lead سہولت میں شامل — کوئی کریڈٹ نہیں کٹے گا۔"))} (${esc(estimate.freeLeadsLeft)} ${esc(tt("free leads left", "مفت leads باقی"))})</p>`
          : "";
      const bal = estimate.balance == null ? ""
        : `<p>${esc(tt("Your balance", "آپ کا بیلنس"))}: <b>${esc(estimate.balance)}</b> ${esc(tt("credits", "کریڈٹ"))}` +
          (estimate.sufficient
            ? ` · ${esc(tt("after this lead", "اس lead کے بعد"))}: <b>${esc(estimate.balanceAfter)}</b></p>`
            : ` — <b>${esc(tt("not enough for this lead; no credits will be taken unless you top up with daily free credits.", "اس lead کے لیے کافی نہیں؛ روزانہ مفت کریڈٹ سے بڑھائے بغیر کوئی کریڈٹ نہیں کٹے گا۔"))}</b></p>`);
      return `<p data-p39c-estimate="1"><b>${esc(tt("Estimated lead cost", "تخمینی lead قیمت"))}: ${cost}</b>${list}</p>
        ${why}${bal}
        <p class="fn-meta">${esc(tt("Estimate only — the exact price is quoted and locked by the server before you apply, and can be lower (for example a low-response requirement can become free). You are never charged a different price without seeing it first.",
          "یہ صرف تخمینہ ہے — اصل قیمت درخواست سے پہلے سرور quote کر کے مقفل کرتا ہے اور کم بھی ہو سکتی ہے۔ دیکھے بغیر مختلف قیمت کبھی نہیں کٹے گی۔"))}</p>`;
    }

    /* ---------- 2. Wallet balance breakdown (display only) ----------
       Input: api.myCredits() shape {balance, purchasedCredits,
       promoCredits, earningsUsd, freeOffersUsed} (api.js) or the raw
       tuvio_credits row {balance, purchased_credits, promo_credits,
       earnings_usd, free_offers_used}. Promo is spent first and cannot
       be cashed out; earnings are separate money, shown via Money and
       never added to credits. A purchased+promo != balance row is
       flagged, not silently "fixed" — server balance is shown as-is. */
    function walletBreakdown(row = {}) {
      const balance = safeCredits(row.balance ?? 0);
      const purchased = safeCredits(row.purchasedCredits ?? row.purchased_credits ?? 0);
      const promoRaw = row.promoCredits ?? row.promo_credits;
      const promo = safeCredits(promoRaw ?? row.balance ?? 0); /* api.js fallback */
      const freeUsed = safeCredits(row.freeOffersUsed ?? row.free_offers_used ?? 0).value;
      const earningsUsd = Number(row.earningsUsd ?? row.earnings_usd ?? 0);
      const wallet = new D.CreditWallet({ ownerId: "display", balance: balance.value });
      const partsSum = purchased.value + promo.value;
      return Object.freeze({
        balance: wallet.balance.value,
        purchasedCredits: purchased.value,
        promoCredits: promo.value,
        promoSpentFirst: true, promoCashable: false,
        earnings: D.Money.of(Number.isFinite(earningsUsd) ? earningsUsd : 0, "USD"),
        freeLeadsUsed: freeUsed,
        freeLeadsLeft: Math.max(0, leadPolicy.freeLeads - freeUsed),
        freeLeadsTotal: leadPolicy.freeLeads,
        dailyCredits: leadPolicy.dailyCredits,
        partsSum, consistent: partsSum === balance.value,
        valid: balance.valid && purchased.valid && promo.valid,
        canAfford: (cost) => wallet.canAfford(safeCredits(cost).value),
        /* Display projection only; the real debit is the server ledger. */
        afterLeadSpend: (cost) => wallet.canAfford(safeCredits(cost).value)
          ? wallet.applyLedgerEntry({ kind: "lead_spend", amount: safeCredits(cost).value }).balance.value
          : null,
      });
    }

    function walletBreakdownHtml(w) {
      const stat = (label, value) =>
        `<div class="stat"><span>${esc(label)}</span><b>${esc(value)}</b></div>`;
      return `<div class="stat-grid" data-p39c-wallet="1">
        ${stat(tt("Credit balance", "کریڈٹ بیلنس"), w.balance)}
        ${stat(tt("Purchased credits", "خریدے گئے کریڈٹ"), w.purchasedCredits)}
        ${stat(tt("Free / promo credits", "مفت / پرومو کریڈٹ"), w.promoCredits)}
        ${stat(tt("Earnings balance (USD, paid out only when payments open)", "کمائی بیلنس (USD، ادائیگی کھلنے پر ہی ملے گا)"), w.earnings.format())}
        ${stat(tt("Free offers left", "باقی مفت offers"), `${w.freeLeadsLeft} / ${w.freeLeadsTotal}`)}
        </div>
        <p class="note">${esc(tt("Purchased credits, free/promo credits and earnings are separate balances; promo credits are spent first and cannot be cashed out. Buying credits opens when payments open — no price is charged and no card is asked.",
          "خریدے گئے کریڈٹ، مفت/پرومو کریڈٹ اور کمائی الگ بیلنس ہیں؛ پرومو کریڈٹ پہلے خرچ ہوتے ہیں اور نقد نہیں ملتے۔ ادائیگی کھلنے پر کریڈٹ خریدنا کھلے گا — کوئی قیمت نہیں لی جاتی اور کارڈ نہیں مانگا جاتا۔"))}</p>
        ${w.consistent ? "" : `<p class="note amber">${esc(tt("Balance parts do not add up to the total shown by the server; the server total is the one that applies.", "بیلنس کے حصے سرور کے کل سے نہیں ملتے؛ سرور کا کل ہی لاگو ہوگا۔"))}</p>`}`;
    }

    /* ---------- 3. Booking cancel/reschedule display ----------
       Live statuses (api.bookingTransitions): accepted / scheduled /
       makeup_scheduled are the cancellable states; Booking's enum is
       narrower, so map those to "scheduled" for the domain check and
       keep the raw status for display. Teacher-missed = explicit flag
       or status no_show_tutor; remedy is make-up class or credit, no
       fee (phase17b), shown regardless of the free window.
       BOUNDARY PARITY: server (migration 0062) is late iff
       starts_at < now + free_window_hours, so exactly 12h before is
       still FREE. Domain TimeRange.startsWithinHours uses <=, which
       would call exactly-12h late. The 1ms shim below restores server
       parity for display; fix startsWithinHours to < in a later
       deploy slice and this shim becomes a no-op. canCancel here
       means FREE cancel/reschedule — inside the window the server
       quote (record-only fee while payments OFF, or policy block)
       still decides, so buttons are never disabled by this layer. */
    const CANCELLABLE = new Set(["accepted", "scheduled", "makeup_scheduled"]);
    function bookingCancelDisplay(row = {}, now = new Date()) {
      const status = String(row.status || "").toLowerCase();
      const teacherMissed = row.teacherMissed === true || row.teacher_missed === true
        || status === "no_show_tutor";
      const startsAt = row.startsAt || row.starts_at;
      const endsAt = row.endsAt || row.ends_at ||
        (startsAt ? new Date(new Date(startsAt).getTime() + 60 * 60000).toISOString() : null);
      const hours = cancelPolicy.hours;
      const base = { status, teacherMissed, freeWindowHours: hours,
        remedy: teacherMissed ? "makeup_or_credit" : "standard" };
      if (!startsAt || isNaN(new Date(startsAt)))
        return Object.freeze({ ...base, canCancel: false, insideFreeWindow: null,
          hoursUntilStart: null, lines: [] });
      const booking = new D.Booking({
        id: String(row.id || "display"), learnerId: String(row.learnerId || row.learner_id || "display"),
        tutorId: String(row.tutorId || row.tutor_id || "display"),
        startsAt, endsAt,
        status: CANCELLABLE.has(status) || teacherMissed ? "scheduled"
          : ["completed", "cancelled"].includes(status) ? status : "paused",
        isTrial: row.isTrial === true || row.kind === "trial",
        teacherMissed,
      });
      const nowMs = new Date(now).getTime();
      const hoursUntilStart = (new Date(startsAt).getTime() - nowMs) / 3600000;
      const canCancel = CANCELLABLE.has(status) && !teacherMissed
        ? booking.canCancel(new Date(nowMs - 1), cancelPolicy) /* 1ms parity shim, above */
        : false;
      const lines = [];
      if (teacherMissed)
        lines.push(tt("No fee. The learner is entitled to a make-up class or a refund/credit.",
          "کوئی فیس نہیں۔ طالب علم متبادل کلاس یا رقم واپسی/کریڈٹ کا حقدار ہے۔"));
      else if (CANCELLABLE.has(status) && canCancel)
        lines.push(tt(`Free: this is more than ${hours} hours before the lesson. Cancel or reschedule free of charge.`,
          `مفت: سبق سے ${hours} گھنٹے سے زیادہ پہلے ہے۔ منسوخی یا تبدیلی مفت ہے۔`));
      else if (CANCELLABLE.has(status))
        lines.push(tt(`Inside the ${hours}-hour window: the exact fee (recorded only while payments are OFF — no payment will be taken) is quoted by the server before you confirm.`,
          `${hours} گھنٹے کی مدت کے اندر: اصل فیس (ادائیگی بند ہونے تک صرف درج ہوگی — کوئی ادائیگی نہیں لی جائے گی) تصدیق سے پہلے سرور بتائے گا۔`));
      return Object.freeze({ ...base, canCancel, freeCancel: canCancel,
        insideFreeWindow: CANCELLABLE.has(status) ? !canCancel : null,
        hoursUntilStart, remedy: cancelPolicy.remedy(booking), lines });
    }

    function bookingCancelHtml(display) {
      if (!display.lines.length) return "";
      return `<div class="note" data-p39c-cancel="${display.teacherMissed ? "makeup_or_credit"
        : display.canCancel ? "free" : "inside_window"}">${display.lines.map((l) =>
        `<p>${esc(l)}</p>`).join("")}</div>`;
    }

    /* ---------- DOM wiring: data-attribute opt-in (38a seam) ----------
       Coordinator adds attributes where rows are already rendered;
       this layer fills display text only. No attributes = no change.
         <div data-p39c-lead-estimate data-free-leads-used="1"
              data-plan="pro" data-balance="100" data-adjustment="0"
              data-academy-job="0"></div>
         <div data-p39c-wallet data-balance=".." data-purchased=".."
              data-promo=".." data-earnings-usd=".." data-free-offers-used=".."></div>
         <div data-p39c-booking-cancel data-status="scheduled"
              data-starts-at="ISO" data-ends-at="ISO"
              data-teacher-missed="0"></div>                     */
    function applyToDocument(doc) {
      if (!doc || !doc.querySelectorAll) return 0;
      let filled = 0;
      const num = (el, name) => { const v = el.getAttribute(name);
        return v == null || v === "" ? null : Number(v); };
      doc.querySelectorAll("[data-p39c-lead-estimate]").forEach((el) => {
        el.innerHTML = leadEstimateHtml(leadCostEstimate({
          freeLeadsUsed: num(el, "data-free-leads-used") ?? 0,
          plan: el.getAttribute("data-plan") || null,
          tierDiscountPercent: num(el, "data-tier-discount-percent"),
          adjustment: num(el, "data-adjustment") ?? 0,
          balance: num(el, "data-balance"),
          isAcademyJob: el.getAttribute("data-academy-job") === "1",
        })); filled++;
      });
      doc.querySelectorAll("[data-p39c-wallet]").forEach((el) => {
        el.innerHTML = walletBreakdownHtml(walletBreakdown({
          balance: num(el, "data-balance") ?? 0,
          purchasedCredits: num(el, "data-purchased") ?? 0,
          promoCredits: num(el, "data-promo"),
          earningsUsd: num(el, "data-earnings-usd") ?? 0,
          freeOffersUsed: num(el, "data-free-offers-used") ?? 0,
        })); filled++;
      });
      doc.querySelectorAll("[data-p39c-booking-cancel]").forEach((el) => {
        el.innerHTML = bookingCancelHtml(bookingCancelDisplay({
          status: el.getAttribute("data-status") || "",
          starts_at: el.getAttribute("data-starts-at"),
          ends_at: el.getAttribute("data-ends-at"),
          teacher_missed: el.getAttribute("data-teacher-missed") === "1",
        })); filled++;
      });
      return filled;
    }

    return Object.freeze({ version: "39c", leadCostEstimate, leadEstimateHtml,
      reconcileEstimateVsServer, walletBreakdown, walletBreakdownHtml,
      bookingCancelDisplay, bookingCancelHtml, tierDiscountPercent, applyToDocument });
  }

  if (typeof module !== "undefined" && module.exports) module.exports = createPhase39c;

  /* Browser: bind to phase38a domain, wrap afterRender outermost
     (established phase pattern), guarded so display code can never
     break a page. If LerestaDomain is absent, do nothing. */
  if (typeof document !== "undefined" && root.LerestaDomain) {
    try {
      const api = createPhase39c(root.LerestaDomain);
      root.LerestaPhase39C = api;
      const apply = () => { try {
        document.body?.setAttribute("data-domain-credits-booking", "39c");
        api.applyToDocument(document);
      } catch { /* display layer must never break a page */ } };
      const orig = root.TuvioFunctional?.afterRender;
      if (typeof orig === "function" && !orig.__phase39c) {
        const wrapped = async (page) => { const r = await orig(page); apply(); return r; };
        wrapped.__phase39c = true; root.TuvioFunctional.afterRender = wrapped;
      }
      apply();
    } catch { /* domain layer absent/mismatched: leave UI untouched */ }
  }
})(typeof window !== "undefined" ? window : globalThis);
