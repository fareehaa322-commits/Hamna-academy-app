"use strict";
/* Phase 29C (2026-12-17): verified webhook event -> record-only ledger
   posting (migration 0096), route /admin/webhook-posting.
   Only HMAC-verified inbox events can post, exactly once, via
   maker/checker (maker can never approve own proposal) or service-role
   auto-post for allowlisted types whose admin toggle is ON (default
   OFF; no browser auto-post button by design). Payments/home-tuition/
   verification-fee OFF: balanced journals, money_moved=false, no
   provider/sandbox/Edge receiver connected. CEO aggregates only
   (server-enforced). Leresta independent; HAMNA separate/unlinked,
   Quran only a subject. Coordinator wires after phase28c.js —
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
  const role = () => state().profile?.role;
  const myId = () => state().profile?.id || state().user?.id;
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

  function overviewHtml(o, me) {
    const c = o.counts || {};
    let h = `<p class="note">${esc(tt(
      "Record-only while payments are OFF. Only HMAC-verified webhook events can post, exactly once, as a balanced journal — no provider, sandbox or Edge receiver is connected and no money moves.",
      "ادائیگی بند ہونے تک صرف ریکارڈ۔ صرف تصدیق شدہ webhook events، ایک بار، متوازن جرنل کے طور پر۔"))}
      ${esc(tt("Access", "رسائی"))}: <b>${esc(o.access || "")}</b> ·
      ${esc(tt("Payments enabled", "ادائیگی فعال"))}: <b>${o.payments_enabled ? "yes" : "no"}</b></p>`;
    h += `<div class="card"><h3>${esc(tt("Counts", "تعداد"))}</h3><p>${kv(c)}</p>
      <p>${esc(tt("Posted totals by currency", "کرنسی بلحاظ مجموعہ"))}:
      ${(o.posted_totals_by_currency || []).map((x) =>
        `<b>${esc(fmtMinor(x.total_minor, x.currency))}</b> (${esc(x.journals)} ${esc(tt("journals", "جرنل"))})`).join(" · ")
        || esc(tt("— (no data)", "— (ڈیٹا نہیں)"))}</p>
      <p class="fn-meta">${esc(tt("Allowlisted event types", "اجازت یافتہ اقسام"))}:
      <span dir="ltr">${esc((o.allowlisted_event_types || []).join(", "))}</span> ·
      ${esc(tt("Currencies", "کرنسیاں"))}: <span dir="ltr">${esc((o.allowlisted_currencies || []).join(", "))}</span></p></div>`;
    if (o.aggregate_only) {
      h += `<div class="card"><h3>${esc(tt("Aggregate only", "صرف مجموعہ"))}</h3>
        <p class="fn-meta">${esc(tt(
          "CEO view: totals and counts only. Events, requests, rules and journal lines need a finance permission and are withheld by the server.",
          "CEO منظر: صرف مجموعے۔ تفصیل کے لیے finance اجازت درکار ہے۔"))}</p></div>`;
      return h;
    }
    h += `<div class="card"><h3>${esc(tt("Posting rules (fixed mapping)", "پوسٹنگ قواعد"))}</h3>
      <div style="overflow-x:auto"><table><thead><tr><th>${esc(tt("Event type", "قسم"))}</th>
      <th>${esc(tt("Debit → Credit", "Debit → Credit"))}</th>
      <th>${esc(tt("Auto-post", "خودکار پوسٹ"))}</th><th>${esc(tt("Active", "فعال"))}</th>
      ${o.can?.admin_toggle ? `<th>${esc(tt("Admin toggle", "Admin ٹوگل"))}</th>` : ""}
      </tr></thead><tbody>
      ${(o.rules || []).map((r) => `<tr><td dir="ltr">${esc(r.event_type)}</td>
        <td dir="ltr">${esc(r.debit_account)} → ${esc(r.credit_account)}</td>
        <td><b>${r.auto_post_enabled ? "ON" : "OFF"}</b></td>
        <td>${r.active ? "yes" : "no"}</td>
        ${o.can?.admin_toggle ? `<td><button type="button" data-rule-auto="${esc(r.event_type)}"
          data-next="${r.auto_post_enabled ? "0" : "1"}" data-active="${r.active ? "1" : "0"}">${
          esc(r.auto_post_enabled ? tt("Turn auto OFF", "خودکار بند کریں")
            : tt("Turn auto ON", "خودکار آن کریں"))}</button></td>` : ""}
        </tr>`).join("")}
      </tbody></table></div>
      <p class="fn-meta">${esc(tt(
        "Auto-post is service-role only (future Edge receiver) and defaults OFF; there is no browser auto-post button, so nobody can bypass maker/checker here. Receipts land in suspense until an allocation split is separately approved.",
        "خودکار پوسٹ صرف service-role سے، بطورِ اصل بند۔"))}</p></div>`;
    const canPropose = o.can?.prepare || o.can?.execute;
    h += `<div class="card"><h3>${esc(tt("Webhook events", "Webhook events"))}</h3>
      ${(o.events || []).length ? `<ul>${o.events.map((w) =>
        `<li dir="ltr">${esc(w.provider_key)}/${esc(w.provider_event_id)} ${esc(w.event_type)}
         — <b>${esc(w.status)}</b>${w.amount_minor != null
           ? " · " + esc(fmtMinor(w.amount_minor, w.currency)) : ""}
         · ${esc(tt("posting", "پوسٹنگ"))}: <b>${esc(w.posting_state)}</b>
         ${canPropose && w.posting_state === "eligible"
           ? `<button type="button" data-propose="${esc(w.id)}">${esc(tt("Propose posting (maker)", "تجویز کریں"))}</button>` : ""}
        </li>`).join("")}</ul>`
        : `<p class="fn-meta">${esc(tt(
          "No webhook events in the inbox — setup_required until a provider and its Vault secret exist and a receiver is deployed.",
          "Inbox خالی ہے — setup_required۔"))}</p>`}</div>`;
    h += `<div class="card"><h3>${esc(tt("Posting requests (maker/checker)", "درخواستیں"))}</h3>
      ${(o.requests || []).length ? o.requests.map((q) =>
        `<p dir="ltr"><b>${esc(fmtMinor(q.amount_minor, q.currency))}</b>
         ${esc(q.event_type)} · ${esc(q.mode)} · <b>${esc(q.status)}</b>
         · ${esc(q.debit_account)} → ${esc(q.credit_account)}
         ${q.decision_reason ? " · " + esc(q.decision_reason) : ""}
         ${o.can?.check && q.status === "pending" && q.maker_id !== me
           ? `<button type="button" data-approve="${esc(q.id)}">${esc(tt("Approve & post (checker)", "منظور کر کے پوسٹ"))}</button>
              <button type="button" data-reject="${esc(q.id)}">${esc(tt("Reject", "رد کریں"))}</button>`
           : q.status === "pending" && q.maker_id === me
             ? `<span class="fn-meta">${esc(tt("Your proposal — a different checker must decide.", "آپ کی تجویز — دوسرا checker فیصلہ کرے گا۔"))}</span>` : ""}
        </p>`).join("")
        : `<p class="fn-meta">${esc(tt("No posting requests yet.", "ابھی کوئی درخواست نہیں۔"))}</p>`}</div>`;
    h += `<div class="card"><h3>${esc(tt("Posted webhook journals (immutable)", "پوسٹ شدہ جرنل"))}</h3>
      ${(o.journals || []).length ? o.journals.map((j) =>
        `<p dir="ltr"><b>${esc(fmtMinor(j.total_debit_minor, j.currency))}</b>
         ${j.reversed_by ? " · reversed" : ""} — ${esc(j.memo)}<br>
         ${(j.lines || []).map((l) =>
           `${esc(l.account_code)} ${l.debit_minor ? "Dr " + esc(fmtMinor(l.debit_minor, j.currency))
             : "Cr " + esc(fmtMinor(l.credit_minor, j.currency))}`).join(" · ")}</p>`).join("")
        : `<p class="fn-meta">${esc(tt("No webhook journals posted yet.", "ابھی کوئی جرنل نہیں۔"))}</p>`}</div>`;
    return h;
  }

  async function mountPosting(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))}
        <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    el.innerHTML = `<div aria-live="polite" id="p29c-out"><p class="lead">${esc(
      tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div>`;
    const out = el.querySelector("#p29c-out");
    const load = async () => {
      try {
        const o = await rpc("tuvio_webhook_posting_overview", { p_limit: 25 });
        out.innerHTML = overviewHtml(o, myId())
          + `<p id="p29c-msg" aria-live="polite"></p>`;
        const msg = out.querySelector("#p29c-msg");
        const show = (r) => {
          msg.textContent = r.status + (r.reason ? ": " + r.reason : "")
            + (r.note ? " — " + r.note : "");
        };
        const fail = (e) => { msg.innerHTML = errHtml(e); };
        out.querySelectorAll("[data-propose]").forEach((b) =>
          b.addEventListener("click", async () => {
            try {
              const note = window.prompt(tt(
                "Maker note (optional):", "نوٹ (اختیاری):")) || null;
              show(await rpc("tuvio_webhook_posting_propose",
                { p_event_id: b.getAttribute("data-propose"), p_note: note }));
              await load();
            } catch (e) { fail(e); }
          }));
        out.querySelectorAll("[data-approve]").forEach((b) =>
          b.addEventListener("click", async () => {
            try {
              show(await rpc("tuvio_webhook_posting_decide", {
                p_request_id: b.getAttribute("data-approve"),
                p_decision: "approve", p_reason: null }));
              await load();
            } catch (e) { fail(e); }
          }));
        out.querySelectorAll("[data-reject]").forEach((b) =>
          b.addEventListener("click", async () => {
            try {
              const reason = window.prompt(tt(
                "Reason for rejection (at least 10 characters):", "وجہ:"));
              if (!reason) return;
              show(await rpc("tuvio_webhook_posting_decide", {
                p_request_id: b.getAttribute("data-reject"),
                p_decision: "reject", p_reason: reason }));
              await load();
            } catch (e) { fail(e); }
          }));
        out.querySelectorAll("[data-rule-auto]").forEach((b) =>
          b.addEventListener("click", async () => {
            try {
              show(await rpc("tuvio_webhook_posting_rule_set", {
                p_event_type: b.getAttribute("data-rule-auto"),
                p_auto_post_enabled: b.getAttribute("data-next") === "1",
                p_active: b.getAttribute("data-active") === "1" }));
              await load();
            } catch (e) { fail(e); }
          }));
      } catch (e) {
        out.innerHTML = `<p class="note amber" role="alert">${esc(tt(
          "Webhook posting is for finance permission holders (CEO sees aggregates). The server refused this account:",
          "یہ صفحہ finance اجازت والوں کے لیے ہے۔ سرور نے رد کیا:"))} ${esc(e.message)}</p>`;
      }
    };
    await load();
  }

  const P29C = {
    "admin/webhook-posting": [tt("Webhook posting", "Webhook پوسٹنگ"),
      tt("Verified webhook events to record-only ledger journals — maker/checker, exactly once, auto-post OFF by default.",
         "تصدیق شدہ webhook سے ریکارڈ جرنل — maker/checker، ایک بار۔"),
      mountPosting]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P29C).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p29cWrapped) {
    window.TuvioFunctional.__p29cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P29C[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P29C[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user
        || !["admin", "super_admin", "ceo"].includes(role())) return;
    if (nav.querySelector('a[href="/admin/webhook-posting"]')) return;
    const a = document.createElement("a");
    a.href = "/admin/webhook-posting";
    a.textContent = tt("Webhook posting", "Webhook پوسٹنگ");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p29cT);
      window.__p29cT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P29C[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { fmtMinor, overviewHtml,
    routes: Object.keys(P29C),
    rpcs: ["tuvio_webhook_posting_overview", "tuvio_webhook_posting_propose",
      "tuvio_webhook_posting_decide", "tuvio_webhook_posting_rule_set"] };
  if (typeof window !== "undefined") window.LerestaPhase29C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
