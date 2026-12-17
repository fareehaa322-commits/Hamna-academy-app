"use strict";
/* Phase 28A (2026-12-17): money ledger + signed-webhook inbox +
   reconciliation (migration 0092), route /admin/money-ledger.
   Record-only while payments/home-tuition/verification-fee OFF: no
   provider connected, no charge, no money moves. Webhook secrets live
   only in Vault — this page accepts a secret REFERENCE name, never a
   secret value. CEO sees aggregates only (server-enforced); finance
   detail needs finance_read. Leresta independent marketplace; HAMNA
   separate/unlinked, Quran only a subject. Coordinator wires the
   script after phase27c.js — README-patch.md. */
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

  function overviewHtml(o) {
    const c = o.counts || {};
    let h = `<p class="note">${esc(tt(
      "Record-only while payments are OFF. No payment provider is connected, nothing here charges or moves money, and a database balance is not custody of funds.",
      "ادائیگی بند ہونے تک صرف ریکارڈ۔ کوئی provider منسلک نہیں، یہاں کچھ charge یا منتقل نہیں ہوتا۔"))}
      ${esc(tt("Access", "رسائی"))}: <b>${esc(o.access || "")}</b> ·
      ${esc(tt("Payments enabled", "ادائیگی فعال"))}: <b>${o.payments_enabled ? "yes" : "no"}</b></p>`;
    h += `<div class="card"><h3>${esc(tt("Counts", "تعداد"))}</h3><p>${kv(c)}</p>
      <p>${esc(tt("Open exceptions by severity", "کھلی مفاہمت خامیاں"))}: ${kv(o.exceptions_by_severity)}</p>
      <p>${esc(tt("Ledger totals by currency", "کرنسی بلحاظ لیجر مجموعہ"))}:
      ${(o.ledger_totals_by_currency || []).map((x) =>
        `<b>${esc(fmtMinor(x.total_minor, x.currency))}</b> (${esc(x.journals)} ${esc(tt("journals", "جرنل"))})`).join(" · ")
        || esc(tt("— (no data)", "— (ڈیٹا نہیں)"))}</p></div>`;
    if (o.aggregate_only) {
      h += `<div class="card"><h3>${esc(tt("Aggregate only", "صرف مجموعہ"))}</h3>
        <p class="fn-meta">${esc(tt(
          "CEO view: totals and counts only. Journal lines, webhook events and exception detail need a finance permission and are withheld by the server.",
          "CEO منظر: صرف مجموعے۔ تفصیل کے لیے finance اجازت درکار ہے۔"))}</p></div>`;
      return h;
    }
    h += `<div class="card"><h3>${esc(tt("Ledger accounts", "لیجر اکاؤنٹس"))}</h3>
      <div style="overflow-x:auto"><table><thead><tr><th>${esc(tt("Code", "کوڈ"))}</th>
      <th>${esc(tt("Account", "اکاؤنٹ"))}</th><th>${esc(tt("Type", "قسم"))}</th>
      <th>${esc(tt("Balances (debit − credit)", "بیلنس"))}</th></tr></thead><tbody>
      ${(o.accounts || []).map((a) => `<tr><td dir="ltr">${esc(a.code)}</td>
        <td>${esc(a.name)}</td><td>${esc(a.account_type)}/${esc(a.normal_balance)}</td>
        <td>${(a.balances || []).map((b) => esc(fmtMinor(b.net_debit_minor, b.currency))).join(" · ")
          || esc(tt("— (no data)", "— (ڈیٹا نہیں)"))}</td></tr>`).join("")}
      </tbody></table></div></div>`;
    h += `<div class="card"><h3>${esc(tt("Webhook providers", "Webhook providers"))}</h3>
      ${(o.providers || []).length ? `<ul>${o.providers.map((p) =>
        `<li dir="ltr">${esc(p.provider_key)} — ${esc(p.status)} · enabled: ${p.enabled ? "yes" : "no"}
         · secret in Vault: ${p.secret_present_in_vault ? "yes" : "no"}
         · replay window ${esc(p.replay_window_seconds)}s</li>`).join("")}</ul>`
        : `<p class="fn-meta">${esc(tt(
          "No provider configured — setup_required. Ingest fails closed until a provider and its Vault secret exist.",
          "کوئی provider نہیں — setup_required۔"))}</p>`}
      <h4>${esc(tt("Recent webhook events", "حالیہ webhook events"))}</h4>
      ${(o.webhook_events || []).length ? `<ul>${o.webhook_events.map((w) =>
        `<li dir="ltr">${esc(w.provider_key)}/${esc(w.provider_event_id)} ${esc(w.event_type)}
         — <b>${esc(w.status)}</b>${w.amount_minor != null
           ? " · " + esc(fmtMinor(w.amount_minor, w.currency)) : ""}</li>`).join("")}</ul>`
        : `<p class="fn-meta">${esc(tt("No events received.", "کوئی event نہیں آیا۔"))}</p>`}</div>`;
    h += `<div class="card"><h3>${esc(tt("Recent journals (immutable)", "حالیہ جرنل"))}</h3>
      ${(o.journals || []).length ? o.journals.map((j) =>
        `<p dir="ltr"><b>${esc(fmtMinor(j.total_debit_minor, j.currency))}</b>
         ${esc(j.source_type)}${j.source_id ? "/" + esc(j.source_id) : ""}
         ${j.reversal_of ? " · reversal" : ""}${j.reversed_by ? " · reversed" : ""}
         — ${esc(j.memo)}<br>${(j.lines || []).map((l) =>
           `${esc(l.account_code)} ${l.debit_minor ? "Dr " + esc(fmtMinor(l.debit_minor, j.currency))
             : "Cr " + esc(fmtMinor(l.credit_minor, j.currency))}`).join(" · ")}
         ${o.can?.check && !j.reversal_of && !j.reversed_by
           ? `<button type="button" data-reverse="${esc(j.id)}">${esc(tt("Reverse", "الٹیں"))}</button>` : ""}
         </p>`).join("")
        : `<p class="fn-meta">${esc(tt("No journals posted yet.", "ابھی کوئی جرنل نہیں۔"))}</p>`}</div>`;
    h += `<div class="card"><h3>${esc(tt("Reconciliation exceptions (open)", "مفاہمت خامیاں"))}</h3>
      ${(o.exceptions || []).length ? `<ul>${o.exceptions.map((e) =>
        `<li dir="ltr">[${esc(e.severity)}] ${esc(e.check_kind)} — ${esc(e.entity_type)}/${esc(e.entity_id || "")}
         ${e.expected_minor != null ? " expected " + esc(fmtMinor(e.expected_minor, e.currency)) : ""}
         ${e.actual_minor != null ? " actual " + esc(fmtMinor(e.actual_minor, e.currency)) : ""}</li>`).join("")}</ul>`
        : `<p class="fn-meta">${esc(tt("No open exceptions. Run reconciliation to re-check payments, invoices, payouts, webhooks and the ledger.",
          "کوئی کھلی خامی نہیں۔"))}</p>`}</div>`;
    return h;
  }

  function actionsHtml(o) {
    if (o.aggregate_only) return "";
    const acctOpts = (o.accounts || []).filter((a) => a.active)
      .map((a) => `<option value="${esc(a.code)}">${esc(a.code)}</option>`).join("");
    let h = "";
    if (o.can?.prepare || o.can?.check || o.can?.execute) {
      h += `<div class="card"><h3>${esc(tt("Reconciliation", "مفاہمت"))}</h3>
        <button type="button" id="p28a-recon">${esc(tt("Run reconciliation", "مفاہمت چلائیں"))}</button>
        <span id="p28a-recon-out" aria-live="polite"></span></div>`;
    }
    if (o.can?.execute) {
      h += `<div class="card"><h3>${esc(tt("Post a balanced journal (record-only)", "متوازن جرنل"))}</h3>
        <label>${esc(tt("Debit account", "Debit اکاؤنٹ"))} <select id="p28a-dr">${acctOpts}</select></label>
        <label>${esc(tt("Credit account", "Credit اکاؤنٹ"))} <select id="p28a-cr">${acctOpts}</select></label>
        <label>${esc(tt("Amount (minor units, e.g. cents)", "رقم (minor units)"))}
          <input id="p28a-amt" type="number" min="1" step="1"></label>
        <label>${esc(tt("Currency", "کرنسی"))} <input id="p28a-cur" value="USD" maxlength="3"></label>
        <label>${esc(tt("Memo", "نوٹ"))} <input id="p28a-memo" maxlength="500"></label>
        <button type="button" id="p28a-post">${esc(tt("Post journal", "جرنل لگائیں"))}</button>
        <p class="fn-meta">${esc(tt(
          "Two equal lines (debit = credit), posted atomically and immutable afterwards; correct mistakes with a reversal by a different finance checker. Multi-line journals use the same RPC.",
          "دو برابر سطریں، بعد میں تبدیلی نہیں؛ اصلاح reversal سے۔"))}</p></div>`;
      h += `<div class="card"><h3>${esc(tt("Configure webhook provider", "Webhook provider"))}</h3>
        <label>${esc(tt("Provider key", "Provider key"))} <input id="p28a-prov" dir="ltr"></label>
        <label>${esc(tt("Display name", "نام"))} <input id="p28a-prov-name"></label>
        <label>${esc(tt("Vault secret reference name (never the secret itself)", "Vault حوالہ نام"))}
          <input id="p28a-secret-ref" dir="ltr" placeholder="leresta_webhook_example_secret"></label>
        <label><input id="p28a-prov-enabled" type="checkbox"> ${esc(tt("Enabled (record-only)", "فعال"))}</label>
        <button type="button" id="p28a-prov-save">${esc(tt("Save provider", "محفوظ کریں"))}</button>
        <p class="fn-meta">${esc(tt(
          "Create the actual secret in Supabase Vault under that reference name. Without it, ingest fails closed as setup_required.",
          "اصل secret Vault میں بنائیں؛ اس کے بغیر setup_required۔"))}</p></div>`;
    }
    return h;
  }

  async function mountLedger(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))}
        <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    el.innerHTML = `<div aria-live="polite" id="p28a-out"><p class="lead">${esc(
      tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div>`;
    const out = el.querySelector("#p28a-out");
    const load = async () => {
      try {
        const o = await rpc("tuvio_money_ledger_overview", { p_limit: 25 });
        out.innerHTML = overviewHtml(o) + actionsHtml(o)
          + `<p id="p28a-msg" aria-live="polite"></p>`;
        const msg = out.querySelector("#p28a-msg");
        const fail = (e) => { msg.innerHTML = errHtml(e); };
        out.querySelector("#p28a-recon")?.addEventListener("click", async () => {
          try {
            const r = await rpc("tuvio_reconciliation_run", {});
            msg.textContent = tt("Open exceptions: ", "کھلی خامیاں: ")
              + r.open_exceptions;
            await load();
          } catch (e) { fail(e); }
        });
        out.querySelector("#p28a-post")?.addEventListener("click", async () => {
          try {
            const amt = Number(out.querySelector("#p28a-amt").value);
            await rpc("tuvio_ledger_post", {
              p_lines: [
                { account_code: out.querySelector("#p28a-dr").value,
                  debit_minor: amt, credit_minor: 0 },
                { account_code: out.querySelector("#p28a-cr").value,
                  debit_minor: 0, credit_minor: amt }],
              p_currency: out.querySelector("#p28a-cur").value,
              p_memo: out.querySelector("#p28a-memo").value,
              p_source_type: "manual_record_only", p_source_id: null,
              p_idempotency_key: "ui-" + Date.now() + "-"
                + Math.random().toString(36).slice(2, 10) });
            await load();
          } catch (e) { fail(e); }
        });
        out.querySelector("#p28a-prov-save")?.addEventListener("click", async () => {
          try {
            const r = await rpc("tuvio_webhook_provider_upsert", {
              p_provider: out.querySelector("#p28a-prov").value,
              p_display_name: out.querySelector("#p28a-prov-name").value,
              p_secret_ref: out.querySelector("#p28a-secret-ref").value,
              p_replay_window_seconds: 300,
              p_enabled: out.querySelector("#p28a-prov-enabled").checked });
            msg.textContent = r.provider + ": " + r.status;
            await load();
          } catch (e) { fail(e); }
        });
        out.querySelectorAll("[data-reverse]").forEach((b) =>
          b.addEventListener("click", async () => {
            try {
              const reason = window.prompt(tt(
                "Reason for reversal (at least 10 characters):", "وجہ:"));
              if (!reason) return;
              await rpc("tuvio_ledger_reverse", {
                p_journal_id: b.getAttribute("data-reverse"),
                p_reason: reason,
                p_idempotency_key: "ui-rev-" + Date.now() + "-"
                  + Math.random().toString(36).slice(2, 10) });
              await load();
            } catch (e) { fail(e); }
          }));
      } catch (e) {
        out.innerHTML = `<p class="note amber" role="alert">${esc(tt(
          "Money ledger is for finance permission holders (CEO sees aggregates). The server refused this account:",
          "یہ صفحہ finance اجازت والوں کے لیے ہے۔ سرور نے رد کیا:"))} ${esc(e.message)}</p>`;
      }
    };
    await load();
  }

  const P28A = {
    "admin/money-ledger": [tt("Money ledger", "منی لیجر"),
      tt("Signed-webhook inbox, immutable double-entry ledger and reconciliation — record-only while payments are OFF.",
         "دستخطی webhook، ناقابلِ تبدیلی لیجر اور مفاہمت — ادائیگی بند ہونے تک صرف ریکارڈ۔"),
      mountLedger]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P28A).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p28aWrapped) {
    window.TuvioFunctional.__p28aWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P28A[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P28A[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user
        || !["admin", "super_admin", "ceo"].includes(role())) return;
    if (nav.querySelector('a[href="/admin/money-ledger"]')) return;
    const a = document.createElement("a");
    a.href = "/admin/money-ledger";
    a.textContent = tt("Money ledger", "منی لیجر");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p28aT);
      window.__p28aT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P28A[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { fmtMinor, overviewHtml, actionsHtml,
    routes: Object.keys(P28A),
    rpcs: ["tuvio_money_ledger_overview", "tuvio_ledger_post",
      "tuvio_ledger_reverse", "tuvio_reconciliation_run",
      "tuvio_webhook_provider_upsert"] };
  if (typeof window !== "undefined") window.LerestaPhase28A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
