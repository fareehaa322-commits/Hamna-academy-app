"use strict";
/* Phase 30A (2026-12-17): offer version history (migration 0097),
   route /offer-history. Every material offer edit (price, currency,
   lesson length, message, proposed start, quote expiry) saves a new
   immutable version; superseded versions stay visible but can never
   be accepted -- accepting names the current version and the server
   refuses a stale one. Learner sees offers on their own
   requirements, tutor their own, admin all (server-scoped).
   Payments/home-tuition/verification-fee stay OFF; accepting books a
   lesson and takes no payment. Leresta independent; HAMNA separate/
   unlinked, Quran only a subject. Coordinator wires the script --
   README-patch.md. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"]/g,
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
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt(
    "That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const when = (v) => {
    if (!v) return "—";
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString();
  };
  const termsLine = (x) => `${esc(x?.currency || "")} ${esc(x?.rate ?? "—")} · `
    + `${esc(x?.lesson_minutes ?? "—")} ${esc(tt("minutes", "منٹ"))}`
    + (x?.proposed_start
      ? ` · ${esc(tt("proposed start", "تجویز کردہ آغاز"))} ${esc(when(x.proposed_start))}` : "")
    + (x?.expires_at
      ? ` · ${esc(tt("quote expires", "پیشکش ختم"))} ${esc(when(x.expires_at))}` : "");

  function versionRowHtml(v) {
    const badge = v.is_current
      ? `<span class="tag">${esc(tt("current", "موجودہ"))}</span>`
      : `<span class="tag">${esc(tt("superseded — cannot be accepted",
          "پرانا — قبول نہیں ہو سکتا"))}</span>`;
    return `<li><b>v${esc(v.version)}</b> ${badge} — ${termsLine(v)}
      <br><span class="fn-meta">${esc(when(v.created_at))}`
      + (v.actor_name ? ` · ${esc(tt("by", "از"))} ${esc(v.actor_name)}` : "")
      + (v.reason ? ` · ${esc(tt("reason", "وجہ"))}: ${esc(v.reason)}` : "")
      + `</span>`
      + (v.message ? `<br>${esc(v.message)}` : "") + `</li>`;
  }

  function offerHtml(o, viewerId) {
    const mine = viewerId && o.tutor_id === viewerId;
    const owner = viewerId && o.owner_id === viewerId;
    const versions = (o.versions || []).map(versionRowHtml).join("");
    const revise = mine && o.status === "submitted" ? `
      <form data-revise="${esc(o.offer_id)}" data-version="${esc(o.current_version)}"
        style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:10px">
        <label>${esc(tt("New rate", "نئی قیمت"))}
          <input name="rate" type="number" min="0" step="0.01"
            value="${esc(o.current?.rate ?? "")}" required></label>
        <label>${esc(tt("Currency", "کرنسی"))}
          <input name="currency" type="text" maxlength="3" size="4"
            value="${esc(o.current?.currency || "USD")}" required></label>
        <label>${esc(tt("Minutes", "منٹ"))}
          <input name="minutes" type="number" min="15" max="480"
            value="${esc(o.current?.lesson_minutes ?? 60)}" required></label>
        <label>${esc(tt("Reason (optional)", "وجہ (اختیاری)"))}
          <input name="reason" type="text" maxlength="500"></label>
        <button class="btn btn-primary" type="submit">${esc(tt(
          "Revise offer (saves a new version)",
          "پیشکش بدلیں (نیا ورژن محفوظ ہوگا)"))}</button>
      </form>` : "";
    const accept = owner && o.status === "submitted"
      && o.requirement_status === "open" ? `
      <form data-accept="${esc(o.offer_id)}" data-version="${esc(o.current_version)}"
        style="display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-top:10px">
        <label>${esc(tt("Lesson start", "سبق کا آغاز"))}
          <input name="starts" type="datetime-local" required></label>
        <button class="btn btn-primary" type="submit">${esc(tt(
          `Accept version ${o.current_version} (no payment taken)`,
          `ورژن ${o.current_version} قبول کریں (کوئی ادائیگی نہیں)`))}</button>
      </form>
      <p class="fn-meta">${esc(tt(
        "Only the current version can be accepted. If the tutor revises the offer first, the server refuses the stale version and you review the new terms.",
        "صرف موجودہ ورژن قبول ہو سکتا ہے۔ اگر استاد پہلے پیشکش بدل دے تو سرور پرانا ورژن رد کر دیتا ہے اور آپ نئی شرائط دیکھتے ہیں۔"))}</p>` : "";
    return `<article class="card" style="margin-bottom:12px">
      <h3>${esc(o.subject_text || "")} <span class="tag">${esc(o.status)}</span>
        <span class="tag">v${esc(o.current_version)}</span></h3>
      <p class="fn-meta">${esc(tt("Tutor", "استاد"))}: ${esc(o.tutor_name || "—")}
        · ${esc(when(o.created_at))}</p>
      <p><b>${esc(tt("Current terms", "موجودہ شرائط"))}:</b> ${termsLine(o.current)}</p>
      ${o.current?.message ? `<p>${esc(o.current.message)}</p>` : ""}
      <h4>${esc(tt("Version history", "ورژن تاریخ"))} (${esc(o.version_count ?? (o.versions || []).length)})</h4>
      <ul>${versions || `<li>${esc(tt("No versions recorded.", "کوئی ورژن درج نہیں۔"))}</li>`}</ul>
      ${revise}${accept}
    </article>`;
  }

  function historyHtml(data) {
    const offers = data?.offers || [];
    const head = `<p class="lead">${esc(tt(
      "Every material change to an offer — price, currency, lesson length, message, proposed start or quote expiry — saves a new immutable version. Superseded versions stay visible for both sides but can never be accepted. Payments stay OFF: accepting books the lesson and takes no payment.",
      "پیشکش کی ہر اہم تبدیلی — قیمت، کرنسی، سبق کی مدت، پیغام، تجویز کردہ آغاز یا ختم ہونے کی تاریخ — نیا ناقابلِ تبدیلی ورژن محفوظ کرتی ہے۔ پرانے ورژن دونوں طرف نظر آتے ہیں مگر قبول نہیں ہو سکتے۔ ادائیگیاں بند ہیں: قبول کرنے سے سبق طے ہوتا ہے، کوئی ادائیگی نہیں لی جاتی۔"))}</p>`;
    if (!offers.length) return head + `<div class="card"><p class="fn-meta">${esc(tt(
      "No offers yet. Learners see offers on their own requirements here; tutors see their own offers.",
      "ابھی کوئی پیشکش نہیں۔ سیکھنے والے اپنی طلب پر پیشکشیں یہاں دیکھتے ہیں؛ اساتذہ اپنی پیشکشیں۔"))}</p></div>`;
    return head + offers.map((o) => offerHtml(o, data.viewer_id)).join("");
  }

  async function mountHistory(el) {
    if (!state().user) {
      el.innerHTML = `<p class="lead">${esc(tt(
        "Sign in to see offer version history.",
        "پیشکش ورژن تاریخ دیکھنے کے لیے سائن ان کریں۔"))}</p>
        <p><a class="btn btn-primary" href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    el.innerHTML = `<div id="p30a-status" aria-live="polite"></div><div id="p30a-out">
      <p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div>`;
    const out = el.querySelector("#p30a-out");
    const status = el.querySelector("#p30a-status");
    const load = async () => {
      try {
        const data = await rpc("tuvio_offer_history", { p_limit: 50 });
        out.innerHTML = historyHtml(data);
        bind();
      } catch (e) { out.innerHTML = errHtml(e); }
    };
    const bind = () => {
      out.querySelectorAll("[data-revise]").forEach((f) =>
        f.addEventListener("submit", async (e) => {
          e.preventDefault();
          try {
            await rpc("tuvio_revise_offer", {
              p_offer_id: f.dataset.revise,
              p_rate: Number(f.rate.value),
              p_currency: f.currency.value,
              p_lesson_minutes: Number(f.minutes.value),
              p_reason: f.reason.value || null,
              p_expected_version: Number(f.dataset.version) });
            status.innerHTML = `<p class="note">${esc(tt(
              "Offer revised. A new version was saved; the old version is superseded.",
              "پیشکش بدل گئی۔ نیا ورژن محفوظ ہو گیا؛ پرانا ورژن ختم شدہ ہے۔"))}</p>`;
            await load();
          } catch (err) { status.innerHTML = errHtml(err); }
        }));
      out.querySelectorAll("[data-accept]").forEach((f) =>
        f.addEventListener("submit", async (e) => {
          e.preventDefault();
          try {
            await rpc("tuvio_accept_offer_version", {
              p_offer_id: f.dataset.accept,
              p_expected_version: Number(f.dataset.version),
              p_starts_at: new Date(f.starts.value).toISOString() });
            status.innerHTML = `<p class="note">${esc(tt(
              "Offer accepted at the current version. The lesson is booked; no payment was taken.",
              "پیشکش موجودہ ورژن پر قبول ہو گئی۔ سبق طے ہو گیا؛ کوئی ادائیگی نہیں لی گئی۔"))}</p>`;
            await load();
          } catch (err) { status.innerHTML = errHtml(err); }
        }));
    };
    await load();
  }

  const P30A = {
    "offer-history": [tt("Offer version history", "پیشکش ورژن تاریخ"),
      tt("Current terms plus every superseded version of offers on your requirements (learner) or your own offers (tutor). Only the current version can be accepted.",
         "موجودہ شرائط اور ہر پرانا ورژن — آپ کی طلب پر پیشکشیں (سیکھنے والا) یا آپ کی اپنی پیشکشیں (استاد)۔ صرف موجودہ ورژن قبول ہو سکتا ہے۔"),
      mountHistory]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P30A).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p30aWrapped) {
    window.TuvioFunctional.__p30aWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P30A[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P30A[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    if (nav.querySelector('a[href="/offer-history"]')) return;
    const a = document.createElement("a");
    a.href = "/offer-history";
    a.textContent = tt("Offer history", "پیشکش تاریخ");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p30aT);
      window.__p30aT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P30A[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { termsLine, versionRowHtml, offerHtml, historyHtml,
    routes: Object.keys(P30A),
    rpcs: ["tuvio_offer_history", "tuvio_revise_offer",
           "tuvio_accept_offer_version"] };
  if (typeof window !== "undefined") window.LerestaPhase30A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
