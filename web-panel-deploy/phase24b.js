"use strict";
/* Phase 24B (2026-12-17, row 137 remainder): locale formatting layer
   for EN/UR/AR/ZH/MS — dates/times in the user's time zone, numbers,
   credits and currency via Intl, with EN fallback and bidi isolation.
   Leresta independent marketplace; HAMNA untouched/unlinked, Quran a
   subject only. Payments/home-tuition/verification-fee stay OFF —
   this file only FORMATS amounts already stored; it never converts
   currency, never invents a currency, and never charges anything.
   noindex unchanged. Coordinator wires the script tag (README-patch).

   Numeral choice (documented): Latin digits (0-9) for every locale,
   including AR/UR. CLDR's default for bare "ar"/"ur-PK" is already
   Latin digits; Arabic-Indic digits (٠١٢٣) only appear for ar-EG
   style locales. Latin digits match the site's existing prices,
   booking times, invoice numbers and PKR/USD codes, and keep amounts
   unambiguous next to currency codes. Callers may opt in per call
   with { numberingSystem: "arab" } — nothing does by default. */
(function (root) {
  const SUPPORTED = ["en", "ur", "ar", "zh", "ms"];
  /* BCP-47 tags handed to Intl. en-GB/ur-PK match the existing
     functional.js when(); zh-CN/ms-MY pin script/region so output
     does not drift with the visitor's browser defaults. */
  const BCP47 = { en: "en-GB", ur: "ur-PK", ar: "ar", zh: "zh-CN", ms: "ms-MY" };
  const RTL = { ur: true, ar: true };
  const DASH = "—"; /* shown for missing/invalid values, never "Invalid Date"/"NaN" */

  /* Any input -> one of the 5 supported codes. Regional variants map
     to their base ("ur-PK"->ur, "zh-Hans"->zh, "EN_us"->en); anything
     else (null, "", "fr", 42, {}) falls back to EN. */
  function normalizeLocale(input) {
    if (typeof input === "string") {
      const base = input.trim().toLowerCase().replace(/_/g, "-").split("-")[0];
      if (SUPPORTED.includes(base)) return base;
    }
    return "en";
  }
  const isSupported = (input) =>
    typeof input === "string" &&
    SUPPORTED.includes(input.trim().toLowerCase().replace(/_/g, "-").split("-")[0]);
  const bcp47 = (locale) => BCP47[normalizeLocale(locale)];
  const dir = (locale) => (RTL[normalizeLocale(locale)] ? "rtl" : "ltr");

  function currentLocale() {
    try {
      const stored = root.localStorage?.getItem("leresta-ui-lang") ||
        root.localStorage?.getItem("tuvio-lang");
      if (stored) return normalizeLocale(stored);
    } catch { /* private mode etc. — fall through */ }
    return normalizeLocale(root.document?.documentElement?.lang);
  }

  /* Time zone: explicit opt > stored preference > browser zone > UTC.
     An invalid zone name never throws to the caller. */
  function validZone(zone) {
    if (typeof zone !== "string" || !zone.trim()) return null;
    try {
      return new Intl.DateTimeFormat("en", { timeZone: zone.trim() })
        .resolvedOptions().timeZone;
    } catch { return null; }
  }
  function userTimeZone(explicit) {
    let stored = null;
    try { stored = root.localStorage?.getItem("leresta-tz"); } catch { /* ignore */ }
    let browser = null;
    try { browser = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { /* ignore */ }
    return validZone(explicit) || validZone(stored) || validZone(browser) || "UTC";
  }

  const numOpts = (opts) => {
    const o = {};
    if (opts?.numberingSystem) o.numberingSystem = opts.numberingSystem;
    return o;
  };
  function makeNumber(locale, opts) {
    try { return new Intl.NumberFormat(bcp47(locale), opts); }
    catch { return new Intl.NumberFormat(BCP47.en, opts); } /* EN fallback */
  }
  function toNumber(v) {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  function formatNumber(value, opts = {}) {
    const n = toNumber(value);
    if (n === null) return DASH;
    return makeNumber(opts.locale ?? currentLocale(), {
      ...numOpts(opts),
      minimumFractionDigits: opts.minimumFractionDigits,
      maximumFractionDigits: opts.maximumFractionDigits ?? 2,
      useGrouping: opts.useGrouping !== false,
    }).format(n);
  }
  const formatInteger = (value, opts = {}) =>
    formatNumber(value, { ...opts, minimumFractionDigits: 0, maximumFractionDigits: 0 });
  /* value is a fraction (0.15 -> 15%) unless opts.points is set. */
  function formatPercent(value, opts = {}) {
    const n = toNumber(value);
    if (n === null) return DASH;
    return makeNumber(opts.locale ?? currentLocale(), {
      ...numOpts(opts), style: "percent",
      maximumFractionDigits: opts.maximumFractionDigits ?? 0,
    }).format(opts.points ? n / 100 : n);
  }

  const CREDIT_WORD = { en: "credits", ur: "کریڈٹس", ar: "نقطة", zh: "积分", ms: "kredit" };
  function formatCredits(value, opts = {}) {
    const n = toNumber(value);
    if (n === null) return DASH;
    const loc = normalizeLocale(opts.locale ?? currentLocale());
    const num = formatInteger(n, { ...opts, locale: loc });
    return opts.word === false ? num : `${num} ${CREDIT_WORD[loc]}`;
  }

  /* Currency: the code is REQUIRED and explicit — amounts are shown
     in the currency they were stored in, never converted and never
     silently assumed to be USD. Invalid/missing code -> EN number +
     the raw code text (or just the number), so a bad row is visible
     as bad instead of looking like a real price. */
  function formatCurrency(amount, currency, opts = {}) {
    const n = toNumber(amount);
    if (n === null) return DASH;
    const code = typeof currency === "string" ? currency.trim().toUpperCase() : "";
    if (/^[A-Z]{3}$/.test(code)) {
      try {
        return makeNumber(opts.locale ?? currentLocale(), {
          ...numOpts(opts), style: "currency", currency: code,
          currencyDisplay: opts.currencyDisplay || "code",
          minimumFractionDigits: opts.minimumFractionDigits,
          maximumFractionDigits: opts.maximumFractionDigits,
        }).format(n);
      } catch { /* fall through to EN fallback below */ }
    }
    const num = makeNumber("en", {
      minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(n);
    return code ? `${num} ${code}` : num;
  }
  /* Minor units (cents/paisa) as stored on invoices: 4900 -> 49.00. */
  const formatCurrencyMinor = (minor, currency, opts = {}) => {
    const n = toNumber(minor);
    return n === null ? DASH : formatCurrency(n / 100, currency, opts);
  };

  function toDate(v) {
    if (v === null || v === undefined || v === "") return null;
    const d = v instanceof Date ? v : new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  function formatDateTime(value, opts = {}) {
    const d = toDate(value);
    if (!d) return DASH;
    const loc = opts.locale ?? currentLocale();
    const zone = userTimeZone(opts.timeZone);
    const base = { timeZone: zone, ...numOpts(opts) };
    try {
      return new Intl.DateTimeFormat(bcp47(loc), {
        ...base,
        dateStyle: opts.dateStyle || "medium",
        timeStyle: opts.timeStyle || "short",
      }).format(d);
    } catch {
      return new Intl.DateTimeFormat(BCP47.en, {
        timeZone: zone, dateStyle: "medium", timeStyle: "short",
      }).format(d);
    }
  }
  /* Date/time-only variants route through Intl directly. */
  function formatPart(value, opts, part) {
    const d = toDate(value);
    if (!d) return DASH;
    const zone = userTimeZone(opts.timeZone);
    const style = part === "date"
      ? { dateStyle: opts.dateStyle || "medium" }
      : { timeStyle: opts.timeStyle || "short" };
    try {
      return new Intl.DateTimeFormat(bcp47(opts.locale ?? currentLocale()),
        { timeZone: zone, ...numOpts(opts), ...style }).format(d);
    } catch {
      return new Intl.DateTimeFormat(BCP47.en, { timeZone: zone, ...style }).format(d);
    }
  }
  const fmtDate = (v, o = {}) => formatPart(v, o, "date");
  const fmtTime = (v, o = {}) => formatPart(v, o, "time");

  /* Bidi isolation: numbers/currency/dates embedded in RTL (or LTR)
     sentences must not reorder. Plain-text contexts get FSI..PDI;
     HTML contexts get <bdi>. */
  const isolate = (s) => `\u2068${String(s ?? "")}\u2069`;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const bidiHtml = (s) => `<bdi class="lr-locale-num">${esc(s)}</bdi>`;

  /* Translation fallback: locale -> EN -> the key itself. Never
     returns undefined/null/"" for a non-empty key, so a missing
     string degrades to readable English instead of a blank/broken UI. */
  function translate(dicts, key, locale) {
    const loc = normalizeLocale(locale ?? currentLocale());
    const pick = (l) => {
      const v = dicts?.[l]?.[key];
      return typeof v === "string" && v.trim() ? v : null;
    };
    return pick(loc) || pick("en") || String(key ?? "");
  }

  /* ---- DOM enhancement -------------------------------------------
     Any element carrying one of these attributes is (re)formatted in
     the current locale + user time zone and wrapped in <bdi>:
       data-lr-datetime="ISO"   data-lr-date="ISO"  data-lr-time="ISO"
       data-lr-number="1234.5"  data-lr-credits="120"
       data-lr-currency="USD" data-lr-amount="49"        (major units)
       data-lr-currency="PKR" data-lr-amount-minor="490000"
     Optional per-element overrides: data-lr-locale, data-lr-tz.
     <time datetime="ISO" data-lr-format="datetime|date|time"> too.
     Existing text is only replaced when the attribute parses; a bad
     value leaves the server-rendered text untouched. */
  function enhanceOne(el) {
    if (!el || el.dataset?.lrDone === "1") return false;
    const d = el.dataset || {};
    const opts = { locale: d.lrLocale || undefined, timeZone: d.lrTz || undefined };
    let text = null;
    if (d.lrDatetime) text = formatDateTime(d.lrDatetime, opts);
    else if (d.lrDate) text = fmtDate(d.lrDate, opts);
    else if (d.lrTime) text = fmtTime(d.lrTime, opts);
    else if (d.lrCredits !== undefined) text = formatCredits(d.lrCredits, opts);
    else if (d.lrNumber !== undefined) text = formatNumber(d.lrNumber, opts);
    else if (d.lrCurrency !== undefined && d.lrAmountMinor !== undefined)
      text = formatCurrencyMinor(d.lrAmountMinor, d.lrCurrency, opts);
    else if (d.lrCurrency !== undefined && d.lrAmount !== undefined)
      text = formatCurrency(d.lrAmount, d.lrCurrency, opts);
    else if (el.tagName === "TIME" && el.getAttribute("datetime") && d.lrFormat) {
      const iso = el.getAttribute("datetime");
      text = d.lrFormat === "date" ? fmtDate(iso, opts)
        : d.lrFormat === "time" ? fmtTime(iso, opts)
        : formatDateTime(iso, opts);
    }
    if (text === null || text === DASH) return false; /* keep original text */
    el.innerHTML = bidiHtml(text);
    el.dataset.lrDone = "1";
    return true;
  }
  const SELECTOR = "[data-lr-datetime],[data-lr-date],[data-lr-time]," +
    "[data-lr-number],[data-lr-credits],[data-lr-currency]," +
    "time[datetime][data-lr-format]";
  function enhance(rootEl) {
    const scope = rootEl || root.document;
    if (!scope?.querySelectorAll) return 0;
    let n = 0;
    scope.querySelectorAll(SELECTOR).forEach((el) => { if (enhanceOne(el)) n++; });
    return n;
  }

  /* Profile preference sync (migration 0083): if signed in and the
     browser has no explicit choice, adopt tuvio_profiles.locale; if
     the browser choice differs from the stored one, push it via
     tuvio_set_locale. Best-effort and silent — formatting above
     never waits on the network. */
  async function syncProfileLocale() {
    try {
      const db = root.TuvioAPI?.browserClient?.();
      if (!db?.auth?.getUser) return null;
      const { data: auth } = await db.auth.getUser();
      const uid = auth?.user?.id;
      if (!uid) return null;
      const { data: prof } = await db.from("tuvio_profiles")
        .select("locale").eq("id", uid).maybeSingle();
      if (!prof) return null;
      const stored = root.localStorage?.getItem("leresta-ui-lang");
      if (!stored && isSupported(prof.locale)) {
        root.localStorage?.setItem("leresta-ui-lang", normalizeLocale(prof.locale));
        return { adopted: normalizeLocale(prof.locale) };
      }
      const cur = currentLocale();
      if (normalizeLocale(prof.locale) !== cur) {
        await db.rpc("tuvio_set_locale", { p_locale: cur });
        return { pushed: cur };
      }
      return { inSync: cur };
    } catch { return null; }
  }

  const api = {
    SUPPORTED, BCP47, normalizeLocale, isSupported, bcp47, dir,
    currentLocale, userTimeZone, validZone,
    formatDateTime, formatDate: fmtDate, formatTime: fmtTime,
    formatNumber, formatInteger, formatPercent, formatCredits,
    formatCurrency, formatCurrencyMinor,
    isolate, bidiHtml, translate, enhance, enhanceOne, syncProfileLocale,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root && typeof root === "object") {
    root.LerestaLocale = api;
    /* Window helpers for inline templates (README-patch surfaces). */
    root.fmtLocaleDateTime = formatDateTime;
    root.fmtLocaleDate = fmtDate;
    root.fmtLocaleTime = fmtTime;
    root.fmtLocaleNumber = formatNumber;
    root.fmtLocaleCurrency = formatCurrency;
    root.fmtLocaleCredits = formatCredits;
  }

  /* Browser boot: isolate style + enhance now and on DOM changes
     (bookings/calendar/pricing re-render without a page load). */
  if (root.document?.addEventListener) {
    const boot = () => {
      if (!root.document.getElementById("lr-locale-style")) {
        const st = root.document.createElement("style");
        st.id = "lr-locale-style";
        st.textContent = ".lr-locale-num{unicode-bidi:isolate;white-space:nowrap}";
        root.document.head?.appendChild(st);
      }
      enhance();
      if (typeof MutationObserver !== "undefined" && root.document.body) {
        let queued = false;
        new MutationObserver(() => {
          if (queued) return; queued = true;
          setTimeout(() => { queued = false; enhance(); }, 50);
        }).observe(root.document.body, { childList: true, subtree: true });
      }
      syncProfileLocale();
    };
    if (root.document.readyState === "loading")
      root.document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }
})(typeof window !== "undefined" ? window : globalThis);
