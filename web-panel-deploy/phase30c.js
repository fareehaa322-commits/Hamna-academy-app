"use strict";
/* Phase 30C (2026-12-17): affiliate program (migration 0099),
   routes /affiliate + /admin/affiliates. Record-only: program seeded
   DISABLED with no rate pending owner approval, ledger
   money_moved=false, payout setup_required, payments/home-tuition/
   verification-fee OFF. Separate from Phase 17 referrals (promo
   credits) — no credits here. Click capture: ?aff=<slug> sends a
   client-generated visitor token; the server stores only a salted
   hash (no IP/raw UA/PII). CEO aggregates only (server-enforced).
   Leresta independent; HAMNA separate/unlinked, Quran only a subject.
   Coordinator wires after phase29c.js — README-patch.md. */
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
  const fmtMinor = (m, cur) => m === null || m === undefined
    ? tt("— (no data)", "— (ڈیٹا نہیں)")
    : `${cur ? esc(cur) + " " : ""}${(Number(m) / 100).toFixed(2)}`;
  const kv = (obj) => Object.entries(obj || {})
    .map(([k, v]) => `${esc(k)}: <b>${esc(v)}</b>`).join(" · ")
    || tt("— (no data)", "— (ڈیٹا نہیں)");

  function parseAffiliateSlug(search) {
    try {
      const s = new URLSearchParams(search || "").get("aff") || "";
      const slug = s.trim().toLowerCase();
      return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && slug.length <= 40
        ? slug : null;
    } catch { return null; }
  }
  function visitorToken() {
    try {
      let tok = window.localStorage.getItem("leresta_aff_visitor");
      if (!tok) {
        tok = (window.crypto?.randomUUID
          ? window.crypto.randomUUID()
          : "v" + Date.now() + Math.random().toString(36).slice(2));
        window.localStorage.setItem("leresta_aff_visitor", tok);
      }
      return tok;
    } catch { return null; }
  }
  let clickSentFor = null;
  async function captureClick() {
    if (typeof window === "undefined" || !db()) return;
    const slug = parseAffiliateSlug(window.location.search);
    if (!slug || clickSentFor === slug) return;
    clickSentFor = slug;
    try {
      window.sessionStorage.setItem("leresta_aff_slug", slug);
      const tok = visitorToken();
      if (!tok) return;
      await rpc("tuvio_affiliate_click", {
        p_slug: slug, p_visitor_token: tok,
        p_landing_path: window.location.pathname,
        p_referrer: document.referrer || null,
        p_user_agent: navigator.userAgent || null });
    } catch { /* click capture must never break the page */ }
  }

  function programHtml(p) {
    if (!p) return "";
    return `<p class="note">${esc(p.note || "")}
      ${esc(tt("Enabled", "فعال"))}: <b>${p.enabled ? "yes" : "no"}</b>
      ${p.enabled && p.commission_percent != null
        ? `· ${esc(tt("Commission", "کمیشن"))}: <b>${esc(p.commission_percent)}%</b>` : ""}
      ${p.enabled && p.signup_flat_minor != null
        ? `· ${esc(tt("Per signup", "فی سائن اپ"))}: <b>${esc(fmtMinor(p.signup_flat_minor, p.currency))}</b>` : ""}
      · ${esc(tt("Payout", "ادائیگی"))}: <b>${esc(p.payout_status || "setup_required")}</b></p>`;
  }

  function myHtml(d) {
    let h = programHtml(d.program);
    const a = d.affiliate;
    if (!a) {
      h += `<div class="card"><h3>${esc(tt("Apply to be an affiliate", "ایفیلیٹ درخواست"))}</h3>
        <p class="fn-meta">${esc(tt(
          "Tell us where you will share Leresta. An admin reviews every application. While the program is off, no commission is promised.",
          "بتائیں آپ Leresta کہاں شیئر کریں گے۔ ہر درخواست admin دیکھتا ہے۔"))}</p>
        <label>${esc(tt("Channel (e.g. YouTube, blog, community)", "چینل"))}
          <input id="p30c-channel" maxlength="120"></label>
        <label>${esc(tt("Your audience", "آپ کے سامعین"))}
          <textarea id="p30c-audience" maxlength="500"></textarea></label>
        <label>${esc(tt("Website (https, optional)", "ویب سائٹ (اختیاری)"))}
          <input id="p30c-website" inputmode="url" placeholder="https://"></label>
        <label>${esc(tt("Preferred link slug (optional)", "پسندیدہ slug (اختیاری)"))}
          <input id="p30c-slug" maxlength="40" placeholder="my-name"></label>
        <button type="button" data-apply>${esc(tt("Submit application", "درخواست بھیجیں"))}</button></div>`;
      return h;
    }
    h += `<div class="card"><h3>${esc(tt("My affiliate account", "میرا ایفیلیٹ اکاؤنٹ"))}</h3>
      <p>${esc(tt("Status", "حالت"))}: <b>${esc(a.status)}</b>
      ${a.decision_reason ? `· ${esc(a.decision_reason)}` : ""}
      ${a.suspended_reason ? `· ${esc(a.suspended_reason)}` : ""}</p>`;
    if (a.status === "approved" && a.link_path) {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      h += `<p>${esc(tt("Your link", "آپ کا لنک"))}:
        <span dir="ltr"><b>${esc(origin + a.link_path)}</b></span><br>
        ${esc(tt("Your code", "آپ کا کوڈ"))}: <span dir="ltr"><b>${esc(a.code || "")}</b></span></p>
        <button type="button" data-process>${esc(tt(
          "Check my completed-booking conversions", "مکمل بکنگ تبدیلیاں دیکھیں"))}</button>`;
    }
    if (a.status === "rejected") {
      h += `<p class="fn-meta">${esc(tt(
        "You can apply again with updated details below.", "آپ دوبارہ درخواست دے سکتے ہیں۔"))}</p>
        <label>${esc(tt("Channel", "چینل"))} <input id="p30c-channel" maxlength="120"></label>
        <label>${esc(tt("Your audience", "آپ کے سامعین"))}
          <textarea id="p30c-audience" maxlength="500"></textarea></label>
        <button type="button" data-apply>${esc(tt("Apply again", "دوبارہ درخواست"))}</button>`;
    }
    h += `</div>`;
    const s = d.stats || {};
    h += `<div class="card"><h3>${esc(tt("My stats (own only)", "میرے اعداد"))}</h3>
      <p>${kv(s)}</p>
      <p>${esc(tt("Commission ledger (record-only, no money moved)", "کمیشن ریکارڈ"))}:
      ${(d.ledger_totals || []).map((x) =>
        `<b>${esc(x.status)}</b> ${esc(x.rows)} · ${esc(fmtMinor(x.commission_minor, x.currency))}`)
        .join(" · ") || esc(tt("— (no data)", "— (ڈیٹا نہیں)"))}</p>
      <p class="fn-meta">${esc(tt("Recent conversions", "حالیہ تبدیلیاں"))}:
      ${(d.recent_conversions || []).map((c) =>
        `${esc(c.event_type)} ${esc(c.status)} ${esc(String(c.created_at || "").slice(0, 10))}`)
        .join(" · ") || esc(tt("— (no data)", "— (ڈیٹا نہیں)"))}</p></div>`;
    return h;
  }

  async function mountMine(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))}
        <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    el.innerHTML = `<div aria-live="polite" id="p30c-out"><p class="lead">${esc(
      tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div>`;
    const out = el.querySelector("#p30c-out");
    const load = async () => {
      try {
        const d = await rpc("tuvio_my_affiliate", {});
        let extra = "";
        let stored = null;
        try { stored = window.sessionStorage.getItem("leresta_aff_slug"); } catch {}
        if (stored) {
          extra = `<div class="card"><p>${esc(tt(
            "You arrived via an affiliate link. If you just signed up, link your signup so the affiliate is credited (record-only).",
            "آپ ایفیلیٹ لنک سے آئے ہیں۔"))}
            <span dir="ltr"><b>${esc(stored)}</b></span></p>
            <button type="button" data-attribute>${esc(tt(
              "Link my signup", "میرا سائن اپ جوڑیں"))}</button></div>`;
        }
        out.innerHTML = myHtml(d) + extra + `<p id="p30c-msg" aria-live="polite"></p>`;
        const msg = out.querySelector("#p30c-msg");
        const show = (r) => {
          msg.textContent = (r.status || "done")
            + (r.reason ? ": " + r.reason : "")
            + (r.processed_new != null ? " · " + r.processed_new : "");
        };
        const fail = (e) => { msg.innerHTML = errHtml(e); };
        out.querySelectorAll("[data-apply]").forEach((b) =>
          b.addEventListener("click", async () => {
            try {
              show(await rpc("tuvio_affiliate_apply", {
                p_channel: out.querySelector("#p30c-channel")?.value || "",
                p_audience: out.querySelector("#p30c-audience")?.value || "",
                p_website_url: out.querySelector("#p30c-website")?.value || null,
                p_proposed_slug: out.querySelector("#p30c-slug")?.value || null }));
              await load();
            } catch (e) { fail(e); }
          }));
        out.querySelectorAll("[data-process]").forEach((b) =>
          b.addEventListener("click", async () => {
            try { show(await rpc("tuvio_affiliate_process_my_bookings", {}));
              await load(); } catch (e) { fail(e); }
          }));
        out.querySelectorAll("[data-attribute]").forEach((b) =>
          b.addEventListener("click", async () => {
            try {
              show(await rpc("tuvio_affiliate_attribute_signup", {
                p_slug: stored, p_visitor_token: visitorToken() }));
            } catch (e) { fail(e); }
          }));
      } catch (e) { out.innerHTML = errHtml(e); }
    };
    await load();
  }

  function adminHtml(o) {
    let h = `<p class="note">${esc(tt(
      "Record-only while payments are OFF. The rate stays disabled until the owner approves it; enabling requires a configured rate. No payout provider is connected.",
      "ادائیگی بند ہونے تک صرف ریکارڈ۔ شرح مالک کی منظوری تک بند۔"))}
      ${esc(tt("Access", "رسائی"))}: <b>${esc(o.access || "")}</b> ·
      ${esc(tt("Payments enabled", "ادائیگی فعال"))}: <b>${o.payments_enabled ? "yes" : "no"}</b></p>
      <div class="card"><h3>${esc(tt("Counts", "تعداد"))}</h3><p>${kv(o.counts)}</p>
      <p>${esc(tt("Ledger totals", "لیجر مجموعے"))}:
      ${(o.ledger_totals || []).map((x) =>
        `<b>${esc(x.status)}</b> ${esc(x.rows)} · ${esc(fmtMinor(x.commission_minor, x.currency))}`)
        .join(" · ") || esc(tt("— (no data)", "— (ڈیٹا نہیں)"))}</p></div>`;
    if (o.aggregate_only) {
      h += `<div class="card"><h3>${esc(tt("Aggregate only", "صرف مجموعہ"))}</h3>
        <p class="fn-meta">${esc(tt(
          "CEO view: counts and ledger totals only. Affiliates, flags, rates and ledger rows are withheld by the server.",
          "CEO منظر: صرف مجموعے۔"))}</p></div>`;
      return h;
    }
    const cfg = o.config || {};
    h += `<div class="card"><h3>${esc(tt("Program settings (admin)", "پروگرام ترتیبات"))}</h3>
      <p>${esc(tt("Enabled", "فعال"))}: <b>${cfg.enabled ? "yes" : "no"}</b> ·
      ${esc(tt("Commission %", "کمیشن %"))}: <b>${cfg.commission_percent ?? tt("not set (owner approval pending)", "مقرر نہیں")}</b> ·
      ${esc(tt("Signup flat", "سائن اپ فلیٹ"))}: <b>${esc(fmtMinor(cfg.signup_flat_minor, cfg.currency))}</b></p>
      <label>${esc(tt("Commission % (0–50)", "کمیشن %"))}
        <input id="p30c-pct" inputmode="decimal" value="${esc(cfg.commission_percent ?? "")}"></label>
      <label>${esc(tt("Signup flat (minor units, e.g. 500 = 5.00)", "سائن اپ فلیٹ"))}
        <input id="p30c-flat" inputmode="numeric" value="${esc(cfg.signup_flat_minor ?? "")}"></label>
      <label><input type="checkbox" id="p30c-enabled" ${cfg.enabled ? "checked" : ""}>
        ${esc(tt("Enable program (owner rate approval)", "پروگرام فعال کریں"))}</label>
      <button type="button" data-config>${esc(tt("Save settings", "محفوظ کریں"))}</button>
      <button type="button" data-process>${esc(tt(
        "Process completed bookings", "مکمل بکنگ پروسیس کریں"))}</button>
      <button type="button" data-process-retro>${esc(tt(
        "Process + retroactive accrual (explicit)", "retroactive سمیت"))}</button></div>`;
    h += `<div class="card"><h3>${esc(tt("Affiliates", "ایفیلیٹس"))}</h3>
      ${(o.affiliates || []).length ? o.affiliates.map((a) => `
        <p><b>${esc(a.display_name || "")}</b> (${esc(a.role || "")}) —
        <b>${esc(a.status)}</b>
        ${a.slug ? `· <span dir="ltr">/?aff=${esc(a.slug)}</span> · <span dir="ltr">${esc(a.code || "")}</span>` : ""}
        · ${esc(tt("clicks", "کلک"))} ${esc(a.clicks_counted)} ·
        ${esc(tt("conversions", "تبدیلیاں"))} ${esc(a.conversions)} ·
        ${esc(tt("open flags", "کھلے flags"))} ${esc(a.open_flags)}<br>
        <span class="fn-meta">${esc(a.channel || "")} — ${esc(a.audience || "")}
        ${a.decision_reason ? "· " + esc(a.decision_reason) : ""}
        ${a.suspended_reason ? "· " + esc(a.suspended_reason) : ""}</span><br>
        ${a.status === "pending" ? `<button type="button" data-decide="approve" data-id="${esc(a.id)}">${esc(tt("Approve", "منظور"))}</button>
          <button type="button" data-decide="reject" data-id="${esc(a.id)}">${esc(tt("Reject", "رد"))}</button>` : ""}
        ${a.status === "approved" ? `<button type="button" data-decide="suspend" data-id="${esc(a.id)}">${esc(tt("Suspend", "معطل"))}</button>` : ""}
        ${a.status === "suspended" ? `<button type="button" data-decide="reinstate" data-id="${esc(a.id)}">${esc(tt("Reinstate", "بحال"))}</button>` : ""}
        </p>`).join("")
        : `<p class="fn-meta">${esc(tt("No affiliate applications yet.", "ابھی کوئی درخواست نہیں۔"))}</p>`}</div>`;
    h += `<div class="card"><h3>${esc(tt("Fraud flags", "فراڈ flags"))}</h3>
      ${(o.fraud_flags || []).length ? o.fraud_flags.map((f) => `
        <p dir="ltr"><b>${esc(f.flag_type)}</b> ${esc(f.slug || "")} — ${esc(f.status)}
        ${f.status === "open" ? `<button type="button" data-flag="reviewed" data-id="${esc(f.id)}">${esc(tt("Reviewed", "دیکھ لیا"))}</button>
          <button type="button" data-flag="dismissed" data-id="${esc(f.id)}">${esc(tt("Dismiss", "خارج"))}</button>` : ""}
        </p>`).join("")
        : `<p class="fn-meta">${esc(tt("No fraud flags.", "کوئی flag نہیں۔"))}</p>`}</div>`;
    h += `<div class="card"><h3>${esc(tt("Commission ledger (record-only)", "کمیشن لیجر"))}</h3>
      ${(o.ledger || []).length ? o.ledger.map((l) => `
        <p dir="ltr"><b>${esc(fmtMinor(l.commission_minor, l.currency))}</b>
        ${esc(l.event_type)} · ${esc(l.slug || "")} · <b>${esc(l.status)}</b>
        ${l.rate_percent != null ? "· " + esc(l.rate_percent) + "%" : ""}
        · base ${esc(fmtMinor(l.base_amount_minor, l.currency))}
        · money_moved=${esc(l.money_moved)} · ${esc(l.payout_status)}
        ${l.status !== "voided" ? `<button type="button" data-void="${esc(l.id)}">${esc(tt("Void", "منسوخ"))}</button>` : ""}
        </p>`).join("")
        : `<p class="fn-meta">${esc(tt("No ledger rows yet.", "ابھی لیجر خالی ہے۔"))}</p>`}</div>`;
    return h;
  }

  async function mountAdmin(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))}
        <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    el.innerHTML = `<div aria-live="polite" id="p30c-out"><p class="lead">${esc(
      tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div>`;
    const out = el.querySelector("#p30c-out");
    const load = async () => {
      try {
        const o = await rpc("tuvio_admin_affiliate_overview", { p_limit: 50 });
        out.innerHTML = adminHtml(o) + `<p id="p30c-msg" aria-live="polite"></p>`;
        const msg = out.querySelector("#p30c-msg");
        const show = (r) => {
          msg.textContent = (r.status || "done")
            + (r.slug ? " · /?aff=" + r.slug : "")
            + (r.new_booking_conversions != null
              ? " · new " + r.new_booking_conversions
                + " · reprocessed " + r.ledger_reprocessed : "");
        };
        const fail = (e) => { msg.innerHTML = errHtml(e); };
        out.querySelectorAll("[data-decide]").forEach((b) =>
          b.addEventListener("click", async () => {
            try {
              const d = b.getAttribute("data-decide");
              const reason = (d === "reject" || d === "suspend")
                ? window.prompt(tt("Reason (required):", "وجہ:")) : null;
              if ((d === "reject" || d === "suspend") && !reason) return;
              show(await rpc("tuvio_admin_affiliate_decide", {
                p_affiliate: b.getAttribute("data-id"),
                p_decision: d, p_reason: reason }));
              await load();
            } catch (e) { fail(e); }
          }));
        out.querySelectorAll("[data-flag]").forEach((b) =>
          b.addEventListener("click", async () => {
            try {
              show(await rpc("tuvio_admin_affiliate_flag_review", {
                p_flag: b.getAttribute("data-id"),
                p_decision: b.getAttribute("data-flag") }));
              await load();
            } catch (e) { fail(e); }
          }));
        out.querySelectorAll("[data-void]").forEach((b) =>
          b.addEventListener("click", async () => {
            try {
              const reason = window.prompt(tt("Void reason (required):", "وجہ:"));
              if (!reason) return;
              show(await rpc("tuvio_admin_affiliate_void_ledger", {
                p_ledger: b.getAttribute("data-void"), p_reason: reason }));
              await load();
            } catch (e) { fail(e); }
          }));
        out.querySelectorAll("[data-config]").forEach((b) =>
          b.addEventListener("click", async () => {
            try {
              const pct = out.querySelector("#p30c-pct")?.value;
              const flat = out.querySelector("#p30c-flat")?.value;
              const r = await rpc("tuvio_admin_set_affiliate_program", {
                p_config: {
                  enabled: !!out.querySelector("#p30c-enabled")?.checked,
                  commission_percent: pct === "" ? null : Number(pct),
                  signup_flat_minor: flat === "" ? null : Number(flat) } });
              msg.textContent = r.enabled ? "enabled" : "disabled";
              await load();
            } catch (e) { fail(e); }
          }));
        out.querySelectorAll("[data-process],[data-process-retro]").forEach((b) =>
          b.addEventListener("click", async () => {
            try {
              show(await rpc("tuvio_admin_affiliate_process", {
                p_retroactive: b.hasAttribute("data-process-retro") }));
              await load();
            } catch (e) { fail(e); }
          }));
      } catch (e) {
        out.innerHTML = `<p class="note amber" role="alert">${esc(tt(
          "Affiliate admin is for admin accounts (CEO sees aggregates). The server refused this account:",
          "یہ صفحہ admin کے لیے ہے۔ سرور نے رد کیا:"))} ${esc(e.message)}</p>`;
      }
    };
    await load();
  }

  const P30C = {
    "affiliate": [tt("Affiliate program", "ایفیلیٹ پروگرام"),
      tt("Share Leresta with your audience. Record-only while the program is off — no commission is promised until the owner approves a rate.",
         "اپنے سامعین کے ساتھ Leresta شیئر کریں۔"),
      mountMine],
    "admin/affiliates": [tt("Affiliates (admin)", "ایفیلیٹس (admin)"),
      tt("Applications, clicks, conversions, fraud flags and the record-only commission ledger.",
         "درخواستیں، کلک، تبدیلیاں اور کمیشن ریکارڈ۔"),
      mountAdmin]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P30C).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p30cWrapped) {
    window.TuvioFunctional.__p30cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      captureClick();
      if (P30C[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P30C[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    if (!nav.querySelector('a[href="/affiliate"]')) {
      const a = document.createElement("a");
      a.href = "/affiliate";
      a.textContent = tt("Affiliate", "ایفیلیٹ");
      nav.appendChild(a);
    }
    if (["admin", "super_admin", "ceo"].includes(role())
        && !nav.querySelector('a[href="/admin/affiliates"]')) {
      const a = document.createElement("a");
      a.href = "/admin/affiliates";
      a.textContent = tt("Affiliates", "ایفیلیٹس");
      nav.appendChild(a);
    }
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p30cT);
      window.__p30cT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    captureClick();
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P30C[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { fmtMinor, myHtml, adminHtml, programHtml, parseAffiliateSlug,
    routes: Object.keys(P30C),
    rpcs: ["tuvio_my_affiliate", "tuvio_affiliate_apply",
      "tuvio_affiliate_click", "tuvio_affiliate_attribute_signup",
      "tuvio_affiliate_process_my_bookings",
      "tuvio_admin_affiliate_overview", "tuvio_admin_affiliate_decide",
      "tuvio_admin_set_affiliate_program",
      "tuvio_admin_affiliate_flag_review",
      "tuvio_admin_affiliate_void_ledger",
      "tuvio_admin_affiliate_process"] };
  if (typeof window !== "undefined") window.LerestaPhase30C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
