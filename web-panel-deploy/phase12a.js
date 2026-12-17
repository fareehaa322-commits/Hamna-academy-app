"use strict";
/* Phase 12A (2026-12-17) increment D: dynamic lead pricing +
   explicit daily free credits (migration 0034, checklist row 66).
   - /tutor/lead-costs: exact per-requirement lead cost, quoted and
     locked server-side (tuvio_quote_lead) before applying.
   - /tutor/make-offer: quote card injected above the existing form;
     submit is intercepted so the tutor confirms the exact locked
     payable credits before the offer (and atomic debit) goes ahead.
   - /admin/lead-pricing: versioned pricing rules (base/min/max,
     age/demand/budget/scarcity factors, low-response free fallback,
     quote expiry, welcome/daily amounts). CEO read-only.
     Academy jobs are never paid leads (server-enforced, no toggle).
   - /credits: explicit daily-credit status (profile-timezone local
     midnight reset) + claim via tuvio_claim_daily_credits_v2.
   Payments/home-tuition/verification-fee OFF; no money moves. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const when = (iso) => { try { return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }); } catch { return ""; } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };
  const card = (inner) => `<article class="card">${inner}</article>`;
  const role = () => state().profile?.role;
  const isAdmin = () => ["admin", "super_admin"].includes(role());
  const isCeo = () => role() === "ceo";

  const FREE_LABEL = {
    academy_job_never_paid_lead: () => tt("Academy job — never a paid lead, always free to apply.", "اکیڈمی کا کام — کبھی paid lead نہیں، درخواست ہمیشہ مفت۔"),
    low_response_fallback: () => tt("Low-response fallback — this requirement has waited with few offers, so applying is free.", "کم جواب والا fallback — اس ضرورت پر کم offers آئیں، اس لیے درخواست مفت ہے۔"),
    free_allowance: () => tt("Covered by your lifetime free-lead allowance — no credits will be taken.", "آپ کی زندگی بھر کی مفت lead سہولت میں شامل — کوئی کریڈٹ نہیں کٹے گا۔")
  };
  const factorLabel = (f) => {
    const d = `${Number(f.delta) > 0 ? "+" : ""}${esc(f.delta)} ${esc(tt("credits", "کریڈٹ"))}`;
    if (f.factor === "age") return `${esc(tt("Requirement age", "ضرورت کی عمر"))} (${esc(Math.round(Number(f.age_hours)))}h): ${d}`;
    if (f.factor === "demand") return `${esc(tt("Demand", "مانگ"))} (${esc(f.active_offers)} ${esc(tt("active offers", "فعال offers"))}): ${d}`;
    if (f.factor === "budget_band") return `${esc(tt("Budget band", "بجٹ درجہ"))} (USD ${esc(f.budget_usd_per_hour)}/h): ${d}`;
    if (f.factor === "subject_scarcity") return `${esc(tt("Subject scarcity", "مضمون کی کمی"))} (${esc(f.approved_tutors_for_subject)} ${esc(tt("approved tutors", "منظور شدہ استاد"))}): ${d}`;
    if (f.factor === "premium_discount") return `${esc(tt("Premium discount", "Premium رعایت"))} (${esc(f.percent)}%): ${esc(tt("payable", "قابل ادائیگی"))} ${esc(f.payable)}`;
    return `${esc(f.factor)}: ${d}`;
  };
  const quoteHtml = (q) => {
    if (q.already_applied) return `<p class="note"><b>${esc(tt("You already applied to this requirement.", "آپ اس ضرورت پر پہلے ہی درخواست دے چکے ہیں۔"))}</b>
      ${esc(tt("No new lead charge.", "کوئی نیا lead چارج نہیں۔"))}</p>`;
    const free = q.free_reason && FREE_LABEL[q.free_reason];
    return `<p><b>${esc(tt("Exact lead cost", "اصل lead قیمت"))}:
      ${q.payable_credits === 0 ? esc(tt("FREE", "مفت")) : `${esc(q.payable_credits)} ${esc(tt("credits", "کریڈٹ"))}`}</b>
      ${q.gross_credits !== q.payable_credits
        ? ` <span class="badge">${esc(tt("list price", "فہرست قیمت"))} ${esc(q.gross_credits)}</span>` : ""}
      <span class="badge">${esc(tt("rule v", "قاعدہ v"))}${esc(q.rule_version)}</span>
      ${q.reused_locked_quote ? `<span class="badge">${esc(tt("locked quote", "مقفل quote"))}</span>` : ""}</p>
      ${free ? `<p class="note">${esc(free())}</p>` : ""}
      ${(q.factors || []).length ? `<ul>${q.factors.map((f) => `<li>${factorLabel(f)}</li>`).join("")}</ul>` : ""}
      <p>${esc(tt("Your balance", "آپ کا بیلنس"))}: <b>${esc(q.balance)}</b> ${esc(tt("credits", "کریڈٹ"))}
      ${q.sufficient ? "" : ` — <b>${esc(tt("not enough for this lead; no credits will be taken unless you top up with daily free credits.", "اس lead کے لیے کافی نہیں؛ روزانہ مفت کریڈٹ سے بڑھائے بغیر کوئی کریڈٹ نہیں کٹے گا۔"))}</b>`}</p>
      <p class="fn-meta">${esc(tt("This exact price is locked until", "یہ اصل قیمت اس وقت تک مقفل ہے"))} ${esc(when(q.expires_at))}.
      ${esc(tt("After that, a fresh quote is shown before you confirm — you are never charged a different price without seeing it first.", "اس کے بعد تصدیق سے پہلے نیا quote دکھایا جائے گا — دیکھے بغیر مختلف قیمت کبھی نہیں کٹے گی۔"))}
      ${q.can_apply ? "" : esc(tt("Your tutor profile must be approved before you can send an offer.", "offer بھیجنے سے پہلے آپ کا استاد پروفائل منظور ہونا ضروری ہے۔"))}</p>`;
  };

  /* ---------- /tutor/lead-costs ---------- */
  async function mountLeadCosts(el) {
    if (needLogin(el)) return;
    if (role() !== "tutor") {
      el.innerHTML = `<p class="note amber">${esc(tt("Lead costs are for tutor accounts.", "Lead قیمتیں استاد اکاؤنٹس کے لیے ہیں۔"))}</p>`;
      return;
    }
    const pub = await rpc("tuvio_lead_pricing_public", {}).catch(() => null);
    const rows = unwrap(await db().from("tuvio_requirements")
      .select("id,owner_id,subject_text,level,budget_min,budget_max,currency,budget_period,mode,city,country_code,created_at,institute_id")
      .eq("status", "open").order("created_at", { ascending: false }).limit(50)) || [];
    const mine = state().user.id;
    const open = rows.filter((r) => r.owner_id !== mine);
    el.innerHTML =
      (pub ? `<p class="note">${esc(tt("Base lead price", "بنیادی lead قیمت"))}: <b>${esc(pub.base_credits)} ${esc(tt("credits", "کریڈٹ"))}</b>
        (${esc(tt("range", "حد"))} ${esc(pub.min_credits)}–${esc(pub.max_credits)}, ${esc(tt("rule v", "قاعدہ v"))}${esc(pub.rule_version)}).
        ${esc(tt("Your first", "آپ کی پہلی"))} ${esc(pub.free_offers)} ${esc(tt("leads are free once in your lifetime. Academy jobs are never paid leads. Older low-response requirements can become free. The exact price for each requirement is quoted below and locked before you apply.", "leads زندگی میں ایک بار مفت ہیں۔ اکیڈمی کے کام کبھی paid leads نہیں۔ پرانی کم جواب والی ضرورتیں مفت ہو سکتی ہیں۔ ہر ضرورت کی اصل قیمت نیچے quote کر کے درخواست سے پہلے مقفل کی جاتی ہے۔"))}</p>` : "") +
      (open.length ? open.map((r) => card(`
        <h3>${esc(r.subject_text || tt("Requirement", "ضرورت"))}</h3>
        <p>${esc(r.level || "")} · ${esc(r.mode || "online")} · ${esc([r.city, r.country_code].filter(Boolean).join(", "))}
        · ${r.budget_min == null && r.budget_max == null ? esc(tt("budget not stated", "بجٹ نہیں لکھا"))
          : `${esc(r.currency || "")} ${esc(r.budget_min ?? "")}–${esc(r.budget_max ?? "")}/${esc(r.budget_period || "hour")}`}
        · ${esc(when(r.created_at))}</p>
        <div data-quote-slot="${esc(r.id)}">
          <button type="button" class="btn btn-primary" data-quote="${esc(r.id)}">${esc(tt("See exact lead cost (locks the price)", "اصل lead قیمت دیکھیں (قیمت مقفل ہوگی)"))}</button>
        </div>
        <p><a class="btn" href="#/tutor/make-offer?id=${encodeURIComponent(r.id)}">${esc(tt("Send an offer", "پیشکش بھیجیں"))}</a></p>`)).join("")
      : `<p class="note">${esc(tt("No open requirements right now. Nothing is invented to fill this page.", "ابھی کوئی کھلی ضرورت نہیں۔"))}</p>`);
    el.querySelectorAll("[data-quote]").forEach((b) =>
      b.addEventListener("click", async () => {
        const slot = el.querySelector(`[data-quote-slot="${CSS.escape(b.dataset.quote)}"]`);
        b.disabled = true;
        try { slot.innerHTML = quoteHtml(await rpc("tuvio_quote_lead", { p_requirement_id: b.dataset.quote })); }
        catch (e) { slot.innerHTML = errHtml(e); }
      }));
  }

  /* ---------- /admin/lead-pricing ---------- */
  const FIELDS = [
    ["base_credits", "Base credits (fresh lead, normal demand/budget)", "number", "0", "10000"],
    ["min_credits", "Minimum gross credits", "number", "0", "10000"],
    ["max_credits", "Maximum gross credits", "number", "0", "100000"],
    ["free_offers", "Lifetime free leads per approved tutor", "number", "0", "1000"],
    ["quote_ttl_minutes", "Quote lock (minutes)", "number", "1", "1440"],
    ["premium_discount_percent", "Premium tutor discount %", "number", "0", "100"],
    ["age_stale_hours", "Age: stale after (hours)", "number", "1", "8760"],
    ["age_stale_delta", "Age: stale delta credits", "number", "-10000", "10000"],
    ["age_very_stale_hours", "Age: very stale after (hours)", "number", "1", "8760"],
    ["age_very_stale_delta", "Age: very stale delta credits", "number", "-10000", "10000"],
    ["demand_high_offers", "Demand: high at active offers ≥", "number", "1", "10000"],
    ["demand_high_delta", "Demand: high delta credits", "number", "-10000", "10000"],
    ["demand_very_high_offers", "Demand: very high at active offers ≥", "number", "1", "10000"],
    ["demand_very_high_delta", "Demand: very high delta credits", "number", "-10000", "10000"],
    ["budget_high_usd", "Budget: high band USD/hour ≥", "number", "0", "100000"],
    ["budget_high_delta", "Budget: high delta credits", "number", "-10000", "10000"],
    ["budget_low_usd", "Budget: low band USD/hour ≤", "number", "0", "100000"],
    ["budget_low_delta", "Budget: low delta credits", "number", "-10000", "10000"],
    ["scarcity_enabled", "Subject scarcity factor ON", "checkbox"],
    ["scarcity_tutor_threshold", "Scarcity: approved tutors for subject ≤", "number", "0", "100000"],
    ["scarcity_delta", "Scarcity delta credits", "number", "-10000", "10000"],
    ["low_response_enabled", "Low-response free fallback ON", "checkbox"],
    ["low_response_hours", "Low-response: age ≥ (hours)", "number", "1", "8760"],
    ["low_response_max_offers", "Low-response: active offers ≤", "number", "0", "10000"],
    ["welcome_credits", "Welcome free credits on signup", "number", "0", "100000"],
    ["daily_credits", "Daily free credits (profile-timezone midnight reset)", "number", "0", "100000"]
  ];
  async function mountAdminPricing(el) {
    if (needLogin(el)) return;
    if (!isAdmin() && !isCeo()) {
      el.innerHTML = `<p class="note amber">${esc(tt("Admin only.", "صرف ایڈمن۔"))}</p>`;
      return;
    }
    const data = await rpc("tuvio_admin_get_lead_pricing", {});
    const a = data.active || {};
    const vals = { ...a, welcome_credits: data.welcome_credits, daily_credits: data.daily_credits };
    const ro = data.read_only;
    el.innerHTML = card(`
      <h3>${esc(tt("Active rule", "فعال قاعدہ"))} v${esc(a.version)} · ${esc(when(a.created_at))}</h3>
      <p>${esc(tt("Academy jobs are never paid leads — this is enforced in the database and has no off switch. Saving creates a new rule version; quotes already locked keep their price until they expire. Base/free-leads also update the legacy pricing mirrors.", "اکیڈمی کے کام کبھی paid leads نہیں — یہ ڈیٹا بیس میں نافذ ہے اور اس کا کوئی off switch نہیں۔ محفوظ کرنے سے نیا قاعدہ version بنتا ہے؛ مقفل quotes اپنی قیمت پر رہتے ہیں۔"))}
      ${ro ? esc(tt("CEO role is read-only.", "CEO کردار صرف پڑھنے کے لیے ہے۔")) : ""}</p>
      <form id="p12a-rule"><div class="form-grid">
      ${FIELDS.map(([k, label, type, min, max]) => type === "checkbox"
        ? `<label>${esc(label)} <input name="${k}" type="checkbox"${vals[k] ? " checked" : ""}${ro ? " disabled" : ""}></label>`
        : `<label>${esc(label)}<input name="${k}" type="number" step="any" min="${min}" max="${max}" required value="${esc(vals[k] ?? "")}"${ro ? " disabled" : ""}></label>`).join("")}
      <label>${esc(tt("Change note", "تبدیلی نوٹ"))}<input name="note" maxlength="300"${ro ? " disabled" : ""}></label>
      </div>
      ${ro ? "" : `<button class="btn btn-primary" type="submit">${esc(tt("Save as new rule version", "نئے قاعدہ version کے طور پر محفوظ کریں"))}</button>`}
      <div aria-live="polite"></div></form>`) +
      `<h3>${esc(tt("Rule history", "قاعدہ تاریخ"))}</h3>` +
      (data.history || []).map((h) => card(
        `<p><b>v${esc(h.version)}</b>${h.active ? ` <span class="badge">${esc(tt("active", "فعال"))}</span>` : ""}
        · base ${esc(h.base_credits)} · min ${esc(h.min_credits)} · max ${esc(h.max_credits)}
        · free ${esc(h.free_offers)} · ${esc(when(h.created_at))}${h.note ? ` · ${esc(h.note)}` : ""}</p>`)).join("");
    el.querySelector("#p12a-rule")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const cfg = {};
      FIELDS.forEach(([k, , type]) => {
        cfg[k] = type === "checkbox" ? f.get(k) === "on" : Number(f.get(k));
      });
      const out = ev.target.querySelector("[aria-live]");
      try {
        const saved = await rpc("tuvio_admin_set_lead_pricing",
          { p_config: cfg, p_note: String(f.get("note") || "") || null });
        out.innerHTML = `<p class="note">${esc(tt("Saved rule v", "قاعدہ محفوظ v"))}${esc(saved.active?.version)}.</p>`;
        setTimeout(() => mountAdminPricing(el), 600);
      } catch (e) { out.innerHTML = errHtml(e); }
    });
  }

  /* ---------- make-offer quote + exact-cost confirm ---------- */
  async function enhanceMakeOffer() {
    const form = document.querySelector("#fn-offer");
    if (!form || form.dataset.p12aBound) return;
    const id = (typeof route === "function" ? route().q.get("id") : null)
      || new URLSearchParams(location.hash.split("?")[1] || "").get("id");
    if (!id || role() !== "tutor") return;
    form.dataset.p12aBound = "1";
    const box = document.createElement("div");
    box.className = "card"; box.id = "p12a-quote";
    box.innerHTML = `<p class="lead">${esc(tt("Checking exact lead cost…", "اصل lead قیمت جانچی جا رہی ہے…"))}</p>`;
    form.parentElement.insertBefore(box, form);
    let current = null;
    const refresh = async () => {
      current = await rpc("tuvio_quote_lead", { p_requirement_id: id });
      box.innerHTML = `<h3>${esc(tt("Lead cost for this requirement", "اس ضرورت کی lead قیمت"))}</h3>` + quoteHtml(current);
      return current;
    };
    try { await refresh(); } catch (e) { box.innerHTML = errHtml(e); }
    form.addEventListener("submit", async (ev) => {
      if (form.dataset.p12aOk === "1") { delete form.dataset.p12aOk; return; }
      ev.preventDefault(); ev.stopImmediatePropagation();
      try {
        const q = await refresh();
        if (q.already_applied) return;
        if (!q.sufficient) {
          box.insertAdjacentHTML("beforeend",
            `<p class="note amber" role="alert">${esc(tt("Not enough credits — offer not sent and no credits were taken. Claim daily free credits from the Credits page.", "کریڈٹ کافی نہیں — offer نہیں بھیجا گیا اور کوئی کریڈٹ نہیں کٹا۔"))} <a href="#/credits">${esc(tt("Credits", "کریڈٹ"))}</a></p>`);
          return;
        }
        const btn = document.createElement("button");
        btn.type = "button"; btn.className = "btn btn-primary";
        btn.textContent = q.payable_credits === 0
          ? tt("Confirm — send offer FREE (0 credits)", "تصدیق — offer مفت بھیجیں (0 کریڈٹ)")
          : `${tt("Confirm — send offer for", "تصدیق — offer بھیجیں بہ")} ${q.payable_credits} ${tt("credits", "کریڈٹ")}`;
        btn.addEventListener("click", async () => {
          btn.disabled = true;
          try {
            if (new Date(q.expires_at) <= new Date()) { await refresh(); return; }
            form.dataset.p12aOk = "1";
            form.requestSubmit();
          } catch (e) { box.insertAdjacentHTML("beforeend", errHtml(e)); }
        });
        box.appendChild(btn);
        btn.focus();
      } catch (e) { box.insertAdjacentHTML("beforeend", errHtml(e)); }
    }, true);
  }

  /* ---------- credits page daily status ---------- */
  async function enhanceCredits() {
    const main = document.querySelector("#fn-main");
    if (!main || !state().user || main.querySelector("#p12a-daily")) return;
    const box = document.createElement("div");
    box.className = "card"; box.id = "p12a-daily";
    main.prepend(box);
    const paint = async () => {
      const s = await rpc("tuvio_daily_credit_status", {});
      box.innerHTML = `<h3>${esc(tt("Daily free credits", "روزانہ مفت کریڈٹ"))}</h3>
        <p><b>${esc(s.daily_credits)}</b> ${esc(tt("free credits every day", "مفت کریڈٹ روزانہ"))}
        (${esc(s.welcome_credits)} ${esc(tt("on signup", "signup پر"))}).
        ${esc(tt("Reset is local midnight in your profile timezone", "Reset آپ کے پروفائل timezone میں مقامی آدھی رات کو ہوتا ہے"))}:
        <b>${esc(s.timezone)}</b> · ${esc(tt("today there is", "وہاں آج"))} ${esc(s.local_date)}.</p>
        <p>${s.claimed_today
          ? esc(tt("Already claimed today — claiming again adds nothing. Next claim after", "آج پہلے ہی لے لیے — دوبارہ لینے سے کچھ نہیں بڑھے گا۔ اگلا claim بعد")) + " " + esc(when(s.next_claim_at)) + "."
          : esc(tt("Not claimed yet today.", "آج ابھی نہیں لیے۔"))}
        ${esc(tt("Balance", "بیلنس"))}: <b>${esc(s.balance)}</b></p>
        ${s.claimed_today ? "" : `<button type="button" class="btn btn-primary" id="p12a-claim">${esc(tt("Claim today's", "آج کے لیں"))} ${esc(s.daily_credits)} ${esc(tt("free credits", "مفت کریڈٹ"))}</button>`}
        <span aria-live="polite"></span>`;
      box.querySelector("#p12a-claim")?.addEventListener("click", async (ev) => {
        ev.target.disabled = true;
        try {
          const r = await rpc("tuvio_claim_daily_credits_v2", {});
          box.querySelector("[aria-live]").innerHTML =
            `<p class="note">${r.claimed
              ? `+${esc(r.amount)} ${esc(tt("credits added. Balance", "کریڈٹ شامل۔ بیلنس"))}: ${esc(r.balance)}`
              : esc(tt("Already claimed today; nothing added again.", "آج پہلے ہی لے لیے؛ دوبارہ کچھ شامل نہیں ہوا۔"))}</p>`;
          setTimeout(paint, 800);
        } catch (e) { box.querySelector("[aria-live]").innerHTML = errHtml(e); ev.target.disabled = false; }
      });
    };
    try { await paint(); } catch (e) { box.innerHTML = errHtml(e); }
  }

  /* ---------- routes / nav ---------- */
  const P12A = {
    "tutor/lead-costs": [tt("Lead costs", "Lead قیمتیں"),
      tt("Exact, locked lead price for every open requirement — before you apply. Academy jobs are never paid leads.", "ہر کھلی ضرورت کی اصل مقفل lead قیمت — درخواست سے پہلے۔ اکیڈمی کے کام کبھی paid leads نہیں۔"), mountLeadCosts],
    "admin/lead-pricing": [tt("Lead pricing rules", "Lead قیمت کے قواعد"),
      tt("Versioned dynamic lead pricing: base/min/max, age, demand, budget band and optional subject scarcity, with low-response free fallback.", "Version شدہ dynamic lead pricing: base/min/max، عمر، مانگ، بجٹ درجہ اور اختیاری مضمون کمی، کم جواب مفت fallback کے ساتھ۔"), mountAdminPricing]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P12A).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p12aWrapped) {
    window.TuvioFunctional.__p12aWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P12A[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P12A[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      if (page === "tutor/make-offer") { try { await enhanceMakeOffer(); } catch { /* quote card shows its own error */ } }
      if (page === "credits") { try { await enhanceCredits(); } catch { /* status card shows its own error */ } }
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
    if (role() === "tutor") add("tutor/lead-costs", tt("Lead costs", "Lead قیمتیں"));
    if (isAdmin() || isCeo()) add("admin/lead-pricing", tt("Lead pricing", "Lead pricing"));
  }
  function tick() { navAdditions(); }
  new MutationObserver(() => { clearTimeout(window.__p12aT); window.__p12aT = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P12A[startPage]) render(false);
  window.LerestaPhase12A = { routes: Object.keys(P12A) };
})();

/* phase12a: parent adds <script defer src="/phase12a.js?v=..."> after phase11c.js;
   noindex headers for /tutor/lead-costs + /admin/lead-pricing in vercel.json */
