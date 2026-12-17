"use strict";
/* Phase 17A (2026-12-17): credit expiry policy + ledger audit UI
   (migration 0061, checklist rows 110/111).
   - /credits/expiry      : my balances, promo lots with expiry dates,
                            recent ledger (actor/source/reason/reference).
   - /admin/credit-expiry : policy on/off + per-source days, run sweep,
                            ledger audit, grant with idempotency key.
   Rules shown honestly: expiry OFF by default; purchased credits never
   expire; only promo grants made after enabling get an expiry, older
   balances never expire; disabling pauses expiry. Buying credits is
   still setup_required while payments are OFF.
   Private routes: parent adds X-Robots-Tag noindex headers for both at
   deploy. Leresta independent marketplace; HAMNA separate/unlinked. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleDateString(undefined, { dateStyle: "medium" }) : ""; } catch { return String(iso || ""); } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || e)}</p>`;
  const okHtml = (m) => `<p class="note" role="status"><b>${esc(m)}</b></p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const card = (inner) => `<article class="card">${inner}</article>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };
  const sourceLabel = (s) => esc({
    welcome: tt("Welcome credits", "خوش آمدید کریڈٹ"),
    daily_claim: tt("Daily free credits", "روزانہ مفت کریڈٹ"),
    admin_grant: tt("Granted by admin", "ایڈمن نے دیے"),
    lead_offer: tt("Lead / offer", "Lead / offer"),
    lead_refund: tt("Lead refund", "Lead واپسی"),
    promotion: tt("Promotion", "پروموشن"),
    credit_expiry: tt("Expired free credits", "ختم شدہ مفت کریڈٹ"),
    purchase: tt("Purchased", "خریدے گئے"),
    grandfathered_pre_policy: tt("Balance from before expiry policy", "پالیسی سے پہلے کا بیلنس"),
    reconciliation_grandfather: tt("Balance (protected)", "بیلنس (محفوظ)")
  }[s] || String(s || "—").replace(/_/g, " "));
  const rulesNote = () => `<p class="note">${esc(tt(
    "Purchased credits never expire. Free credits only expire if the expiry policy was on when they were granted — balances from before the policy never expire, and turning the policy off pauses expiry. Buying credits opens when payments open.",
    "خریدے گئے کریڈٹ کبھی ختم نہیں ہوتے۔ مفت کریڈٹ صرف تب ختم ہوتے ہیں جب ملتے وقت پالیسی آن ہو — پالیسی سے پہلے کا بیلنس کبھی ختم نہیں ہوتا۔"))}</p>`;

  async function mountMine(el) {
    if (needLogin(el)) return;
    const [mine, tx] = await Promise.all([
      rpc("tuvio_my_credit_expiry"),
      db().from("tuvio_credit_transactions").select("*")
        .eq("user_id", state().user.id)
        .order("created_at", { ascending: false }).limit(30)
        .then(unwrap).catch(() => [])
    ]);
    const b = mine?.balances || {};
    const lots = mine?.lots || [];
    el.innerHTML = `
      ${card(`<h2>${esc(tt("Your credits", "آپ کے کریڈٹ"))}</h2>
        <p>${esc(tt("Balance", "بیلنس"))}: <b>${esc(b.balance ?? 0)}</b> ·
           ${esc(tt("Free/promo", "مفت"))}: <b>${esc(b.promo_credits ?? 0)}</b> ·
           ${esc(tt("Purchased (never expire)", "خریدے گئے (کبھی ختم نہیں)"))}: <b>${esc(b.purchased_credits ?? 0)}</b></p>
        <p>${esc(tt("Expiry policy", "ختم ہونے کی پالیسی"))}: <b>${mine?.policy?.enabled
          ? esc(tt("ON for new free credits", "نئے مفت کریڈٹ کے لیے آن"))
          : esc(tt("OFF — nothing expires", "آف — کچھ ختم نہیں ہوتا"))}</b>
          ${Number(mine?.expiring_30d || 0) > 0
            ? `· <b>${esc(mine.expiring_30d)}</b> ${esc(tt("free credits expire within 30 days", "مفت کریڈٹ 30 دن میں ختم ہوں گے"))}` : ""}</p>
        ${rulesNote()}`)}
      ${card(`<h2>${esc(tt("Free credit lots", "مفت کریڈٹ کی تفصیل"))}</h2>
        ${lots.length ? lots.map((l) => `<p><b>${esc(l.remaining)}</b> · ${sourceLabel(l.source)}
          · ${esc(tt("granted", "ملے"))} ${esc(when(l.granted_at))}
          · ${l.expires_at
              ? `${esc(tt("expires", "ختم"))} <b>${esc(when(l.expires_at))}</b>`
              : esc(tt("never expires", "کبھی ختم نہیں"))}</p>`).join("")
          : `<p>${esc(tt("No free credits right now.", "اس وقت مفت کریڈٹ نہیں ہیں۔"))}</p>`}
        <p class="note">${esc(tt("Free credits are spent earliest-expiry first, so credits close to expiring are used before protected ones.",
          "مفت کریڈٹ پہلے ختم ہونے والے پہلے استعمال ہوتے ہیں۔"))}</p>`)}
      ${card(`<h2>${esc(tt("Recent credit history", "حالیہ کریڈٹ ہسٹری"))}</h2>
        ${(tx || []).length ? tx.map((x) => `<p><b>${x.delta > 0 ? "+" : ""}${esc(x.delta)}</b>
          · ${sourceLabel(x.source)} · ${esc(String(x.reason || "").replace(/_/g, " "))}
          · <small>${esc(when(x.created_at))}${x.balance_after != null
            ? ` · ${esc(tt("balance after", "بعد کا بیلنس"))} ${esc(x.balance_after)}` : ""}
          ${x.expires_at ? ` · ${esc(tt("expires", "ختم"))} ${esc(when(x.expires_at))}` : ""}</small></p>`).join("")
          : `<p>${esc(tt("No credit activity yet.", "ابھی کوئی کریڈٹ سرگرمی نہیں۔"))}</p>`}`)}`;
  }

  async function mountAdmin(el) {
    if (needLogin(el)) return;
    const role = state().profile?.role;
    if (!["admin", "super_admin"].includes(role)) {
      el.innerHTML = `<p class="note amber">${esc(tt("Admins only. The server also enforces this.",
        "صرف ایڈمن کے لیے۔"))}</p>`;
      return;
    }
    const [audit, mine] = await Promise.all([
      rpc("tuvio_credit_ledger_audit"),
      rpc("tuvio_my_credit_expiry").catch(() => null)
    ]);
    const p = audit?.policy || {};
    const tx = audit?.transactions || {};
    const bal = audit?.balances || {};
    const lots = audit?.lots || {};
    const mism = audit?.reconciliation_mismatches || [];
    const dayInput = (id, label, val) => `<label>${esc(label)}
      <input type="number" min="30" max="3650" step="1" id="${id}"
        value="${val ?? ""}" placeholder="${esc(tt("blank = never", "خالی = کبھی نہیں"))}"></label>`;
    el.innerHTML = `
      <div data-p17-result></div>
      ${card(`<h2>${esc(tt("Expiry policy", "ختم ہونے کی پالیسی"))}</h2>
        ${rulesNote()}
        <label><input type="checkbox" id="p17-enabled" ${p.enabled ? "checked" : ""}>
          ${esc(tt("Expiry ON for new free/promo grants", "نئے مفت کریڈٹ کے لیے ختم ہونا آن"))}</label>
        ${dayInput("p17-welcome", tt("Welcome credits expire after (days)", "خوش آمدید کریڈٹ (دن)"), p.welcome_days)}
        ${dayInput("p17-daily", tt("Daily credits expire after (days)", "روزانہ کریڈٹ (دن)"), p.daily_days)}
        ${dayInput("p17-admin", tt("Admin grants expire after (days)", "ایڈمن گرانٹ (دن)"), p.admin_grant_days)}
        ${dayInput("p17-refund", tt("Refunded credits expire after (days)", "واپس ملے کریڈٹ (دن)"), p.refund_days)}
        <p class="note">${esc(tt("30–3650 days each, or blank for never. Purchased credits can never be set to expire. Changes apply to new grants only — existing balances are never confiscated.",
          "ہر ایک 30–3650 دن، یا خالی یعنی کبھی نہیں۔ تبدیلی صرف نئے کریڈٹ پر لاگو ہوگی۔"))}</p>
        <button class="btn btn-primary" data-p17-save>${esc(tt("Save policy", "پالیسی محفوظ کریں"))}</button>
        <button class="btn" data-p17-sweep>${esc(tt("Run expiry sweep now", "ابھی expiry چلائیں"))}</button>
        <p><small>${esc(tt("Automatic sweep", "خودکار sweep"))}: ${esc(audit?.cron?.jobname || "—")}
          ${esc(audit?.cron?.schedule || "")} · ${audit?.cron?.active
            ? esc(tt("active", "فعال")) : esc(tt("not active", "فعال نہیں"))}</small></p>`)}
      ${card(`<h2>${esc(tt("Ledger audit", "Ledger آڈٹ"))}</h2>
        <p>${esc(tt("Transactions", "Transactions"))}: <b>${esc(tx.total ?? 0)}</b>
          (${esc(tx.legacy_rows ?? 0)} ${esc(tt("legacy rows before full ledger fields", "پرانی rows"))}) ·
          ${esc(tt("missing source/reason", "source/reason غائب"))}: <b>${esc(tx.missing_source ?? 0)}/${esc(tx.missing_reason ?? 0)}</b> ·
          ${esc(tt("missing reference/idempotency/balance-after (new rows)", "reference/idempotency غائب (نئی rows)"))}:
          <b>${esc(tx.missing_reference_nonlegacy ?? 0)}/${esc(tx.missing_idempotency_nonlegacy ?? 0)}/${esc(tx.missing_balance_after_nonlegacy ?? 0)}</b></p>
        <p>${esc(tt("Balances", "بیلنس"))}: <b>${esc(bal.total_balance ?? 0)}</b>
          (${esc(tt("promo", "مفت"))} ${esc(bal.promo ?? 0)} · ${esc(tt("purchased", "خریدے"))} ${esc(bal.purchased ?? 0)}) ·
          ${esc(tt("negative rows", "منفی rows"))}: <b>${esc(bal.negative_rows ?? 0)}</b> ·
          ${esc(tt("reconciliation mismatches", "میل نہ کھانے والے"))}: <b>${esc(mism.length)}</b></p>
        <p>${esc(tt("Active free lots", "فعال مفت lots"))}: <b>${esc(lots.active_lots ?? 0)}</b> ·
          ${esc(tt("never expire", "کبھی ختم نہیں"))}: <b>${esc(lots.never_expire_remaining ?? 0)}</b> ·
          ${esc(tt("with expiry date", "ختم ہونے کی تاریخ والے"))}: <b>${esc(lots.expiring_remaining ?? 0)}</b> ·
          ${esc(tt("expired lots", "ختم شدہ lots"))}: <b>${esc(lots.expired_lots ?? 0)}</b></p>
        ${mism.length ? `<p class="note amber">${esc(JSON.stringify(mism))}</p>` : ""}`)}
      ${card(`<h2>${esc(tt("Grant free credits", "مفت کریڈٹ دیں"))}</h2>
        <label>${esc(tt("User ID", "User ID"))} <input id="p17-grant-user" autocomplete="off"></label>
        <label>${esc(tt("Amount", "مقدار"))} <input type="number" id="p17-grant-amount" min="1" max="100000"></label>
        <label>${esc(tt("Reason", "وجہ"))} <input id="p17-grant-reason" value="admin_grant"></label>
        <label>${esc(tt("Expires after days (blank = policy)", "ختم ہونے کے دن (خالی = پالیسی)"))}
          <input type="number" id="p17-grant-days" min="1" max="3650"></label>
        <button class="btn btn-primary" data-p17-grant>${esc(tt("Grant once", "ایک بار دیں"))}</button>
        <p class="note">${esc(tt("Each click uses a fresh idempotency key; a double-submit of the same grant cannot credit twice.",
          "ہر گرانٹ کی الگ idempotency key ہوتی ہے؛ دوہرا جمع ہونے سے دو بار کریڈٹ نہیں ملتا۔"))}</p>`)}`;
    const result = el.querySelector("[data-p17-result]");
    const numOrNull = (id) => {
      const v = el.querySelector(id)?.value?.trim();
      return v === "" || v == null ? null : Number(v);
    };
    el.querySelector("[data-p17-save]")?.addEventListener("click", async () => {
      try {
        const saved = await rpc("tuvio_admin_set_credit_expiry", {
          p_enabled: !!el.querySelector("#p17-enabled")?.checked,
          p_welcome_days: numOrNull("#p17-welcome"),
          p_daily_days: numOrNull("#p17-daily"),
          p_admin_grant_days: numOrNull("#p17-admin"),
          p_refund_days: numOrNull("#p17-refund")
        });
        result.innerHTML = okHtml(`${tt("Policy saved.", "پالیسی محفوظ ہو گئی۔")} ${saved?.applies_to || ""}`);
      } catch (e) { result.innerHTML = errHtml(e); }
    });
    el.querySelector("[data-p17-sweep]")?.addEventListener("click", async () => {
      try {
        const r = await rpc("tuvio_admin_run_credit_expiry");
        result.innerHTML = okHtml(r?.enabled
          ? `${tt("Sweep done", "Sweep مکمل")}: ${r.expired_credits} ${tt("credits expired", "کریڈٹ ختم")}, ${r.warned_lots} ${tt("warnings sent", "انتباہ بھیجے")}.`
          : (r?.note || tt("Policy is OFF; nothing expires.", "پالیسی آف ہے؛ کچھ ختم نہیں ہوتا۔")));
      } catch (e) { result.innerHTML = errHtml(e); }
    });
    el.querySelector("[data-p17-grant]")?.addEventListener("click", async (ev) => {
      const btn = ev.currentTarget; btn.disabled = true;
      try {
        const key = "admin_grant:" + (crypto.randomUUID ? crypto.randomUUID()
          : Date.now() + "-" + Math.random().toString(16).slice(2));
        const balance = await rpc("tuvio_admin_grant_credits", {
          p_user_id: el.querySelector("#p17-grant-user")?.value?.trim(),
          p_amount: Number(el.querySelector("#p17-grant-amount")?.value),
          p_reason: el.querySelector("#p17-grant-reason")?.value || "admin_grant",
          p_idempotency_key: key,
          p_expires_days: numOrNull("#p17-grant-days")
        });
        result.innerHTML = okHtml(`${tt("Granted. New balance", "دے دیے گئے۔ نیا بیلنس")}: ${balance}`);
      } catch (e) { result.innerHTML = errHtml(e); }
      btn.disabled = false;
    });
  }

  const P17 = {
    "credits/expiry": [tt("Credit expiry", "کریڈٹ ختم ہونا"),
      tt("Your free and purchased credits, expiry dates and history.", "آپ کے کریڈٹ، ختم ہونے کی تاریخیں اور ہسٹری۔"),
      (el) => mountMine(el)],
    "admin/credit-expiry": [tt("Credit expiry & ledger", "کریڈٹ پالیسی اور Ledger"),
      tt("Admin expiry policy, sweep and ledger audit.", "ایڈمن پالیسی، sweep اور آڈٹ۔"),
      (el) => mountAdmin(el)]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P17).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p17Wrapped) {
    window.TuvioFunctional.__p17Wrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P17[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P17[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user) return;
    const add = (href, label) => {
      if (nav.querySelector(`a[href="/${href}"]`)) return;
      const a = document.createElement("a");
      a.href = "/" + href; a.textContent = label; nav.appendChild(a);
    };
    add("credits/expiry", tt("Credit expiry", "کریڈٹ ختم ہونا"));
    if (["admin", "super_admin"].includes(state().profile?.role)) {
      add("admin/credit-expiry", tt("Credit policy & ledger", "کریڈٹ پالیسی اور Ledger"));
    }
  }
  function tick() { navAdditions(); }
  new MutationObserver(() => { clearTimeout(window.__p17T); window.__p17T = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P17[startPage]) render(false);
  window.LerestaPhase17A = { routes: Object.keys(P17),
    rpcs: ["tuvio_my_credit_expiry", "tuvio_credit_ledger_audit",
      "tuvio_admin_set_credit_expiry", "tuvio_admin_run_credit_expiry",
      "tuvio_admin_grant_credits"] };
})();
