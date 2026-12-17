"use strict";
/* Phase 14 slice B (2026-12-17): advertising campaigns (0053).
   Featured/sponsored/promoted tutors, institutes, jobs and banners with
   budget/dates/admin approval and real impression/click/inquiry metrics.
   Honesty rules, enforced server-side and repeated here:
   - every served campaign is labelled "Sponsored";
   - payments are OFF: budget is record-only, nothing is charged;
   - no guaranteed students, inquiries or sales;
   - no silent paid rank: ranking weight is zero, serving rotates daily.
   Leresta is an independent marketplace; HAMNA is separate. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const isAdmin = () => ["admin", "super_admin"].includes(state().profile?.role);
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : ""; } catch { return String(iso || ""); } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };
  const HONEST = () => tt(
    "Payments are off, so a campaign budget is record-only: nothing is charged or deducted. Advertising never guarantees students, inquiries or sales, never buys the Verified badge, and does not change search ranking (ranking weight is zero). Every served campaign is labelled Sponsored and needs admin approval first.",
    "ادائیگی بند ہے، اس لیے مہم کا بجٹ صرف ریکارڈ کے لیے ہے: کچھ چارج یا کٹوتی نہیں ہوتی۔ اشتہار سے طالب علم، پوچھ گچھ یا فروخت کی کوئی ضمانت نہیں، Verified بیج نہیں ملتا، اور تلاش کی ترتیب نہیں بدلتی۔ ہر مہم پر Sponsored لکھا ہوتا ہے اور پہلے ایڈمن منظوری ضروری ہے.");

  /* ---------- Sponsored labelling + serving helper ---------- */
  // Random per-tab token used only for server-side dedupe hashing.
  // It is not an identity and carries no personal data.
  const sessionToken = () => {
    try {
      let s = sessionStorage.getItem("leresta_ad_session");
      if (!s) {
        s = "s" + Math.random().toString(36).slice(2) + Date.now().toString(36);
        sessionStorage.setItem("leresta_ad_session", s);
      }
      return s;
    } catch { return "s" + Math.random().toString(36).slice(2) + "fallback"; }
  };
  const sponsoredLabelHtml = () =>
    `<span class="status-pill featured-pill" title="${esc(tt("Paid/record-only placement, admin-approved. Does not change search ranking.", "اشتہاری جگہ، ایڈمن منظور شدہ۔ تلاش کی ترتیب نہیں بدلتی۔"))}">★ ${esc(tt("Sponsored", "Sponsored — اشتہاری"))}</span>`;
  const logEvent = (campaignId, eventType) =>
    rpc("tuvio_ad_log_event", { p_campaign_id: campaignId, p_event_type: eventType, p_session: sessionToken() })
      .catch(() => null);
  // Render approved, in-window campaigns into el, each labelled Sponsored,
  // logging one deduped impression per campaign and a click on follow.
  async function renderServing(el, targetType, limit) {
    if (!el) return [];
    const rows = await rpc("tuvio_ad_serving_campaigns",
      { p_target_type: targetType || null, p_limit: limit || 10 }).catch(() => []);
    el.innerHTML = (rows || []).map((c) => `<article class="list-card" data-ad="${esc(c.id)}">
      <h3>${c.link_path ? `<a href="${esc(c.link_path)}" data-ad-click="${esc(c.id)}">${esc(c.title)}</a>` : esc(c.title)}
      ${sponsoredLabelHtml()}</h3>
      ${c.body ? `<p>${esc(c.body)}</p>` : ""}
      <p class="fn-meta">${esc(tt("Sponsored placement", "اشتہاری جگہ"))} · ${esc(c.target_type)} · ${esc(tt("until", "تک"))} ${esc(when(c.ends_at))}</p>
    </article>`).join("");
    (rows || []).forEach((c) => logEvent(c.id, "impression"));
    el.querySelectorAll("[data-ad-click]").forEach((a) =>
      a.addEventListener("click", () => logEvent(a.dataset.adClick, "click")));
    return rows || [];
  }
  window.LerestaAds = { sponsoredLabelHtml, renderServing, logEvent,
    label: "Sponsored", rankingWeight: 0, paymentStatus: "record_only_payments_off" };

  /* ---------- owner page: /advertise ---------- */
  const statusPill = (s) => `<span class="status-pill">${esc(s)}</span>`;
  function campaignRows(rows, admin) {
    if (!rows?.length) return `<p class="note">${esc(tt("No campaigns yet.", "ابھی کوئی مہم نہیں۔"))}</p>`;
    return rows.map((c) => `<article class="list-card">
      <h3>${esc(c.title)} ${sponsoredLabelHtml()} ${statusPill(c.status)}</h3>
      ${c.body ? `<p>${esc(c.body)}</p>` : ""}
      <p class="fn-meta">${esc(c.target_type)}${admin && c.owner_name ? " · " + esc(c.owner_name) : ""}
        · ${esc(when(c.starts_at))} → ${esc(when(c.ends_at))}
        · ${esc(tt("Budget (record-only)", "بجٹ (صرف ریکارڈ)"))}: ${esc(c.budget_credits)} ${esc(tt("credits", "کریڈٹ"))}
        · ${esc(tt("Spent", "خرچ"))}: ${esc(c.spent_credits)}</p>
      <p class="fn-meta">${esc(tt("Impressions", "دکھائی گئی"))}: <b>${esc(c.impressions)}</b>
        · ${esc(tt("Clicks", "کلک"))}: <b>${esc(c.clicks)}</b>
        · ${esc(tt("Inquiries", "پوچھ گچھ"))}: <b>${esc(c.inquiries)}</b></p>
      ${c.review_reason ? `<p class="note amber">${esc(tt("Review reason", "جائزہ وجہ"))}: ${esc(c.review_reason)}</p>` : ""}
      <div class="fn-actions">
        ${!admin && ["draft", "rejected"].includes(c.status) ? `<button class="btn btn-primary btn-sm" data-ad-act="submit" data-id="${esc(c.id)}">${esc(tt("Submit for approval", "منظوری کے لیے بھیجیں"))}</button>` : ""}
        ${!admin && c.status === "approved" ? `<button class="btn btn-ghost btn-sm" data-ad-act="pause" data-id="${esc(c.id)}">${esc(tt("Pause", "روکیں"))}</button>` : ""}
        ${!admin && c.status === "paused" ? `<button class="btn btn-primary btn-sm" data-ad-act="resume" data-id="${esc(c.id)}">${esc(tt("Resume", "دوبارہ چلائیں"))}</button>` : ""}
        ${!admin && ["draft", "pending", "approved", "paused"].includes(c.status) ? `<button class="btn btn-ghost btn-sm" data-ad-act="end" data-id="${esc(c.id)}">${esc(tt("End campaign", "مہم ختم کریں"))}</button>` : ""}
        ${admin && c.status === "pending" ? `<button class="btn btn-primary btn-sm" data-ad-act="approve" data-id="${esc(c.id)}">${esc(tt("Approve", "منظور کریں"))}</button>
          <button class="btn btn-ghost btn-sm" data-ad-act="reject" data-id="${esc(c.id)}">${esc(tt("Reject with reason", "وجہ کے ساتھ مسترد کریں"))}</button>` : ""}
        <button class="btn btn-ghost btn-sm" data-ad-act="metrics" data-id="${esc(c.id)}">${esc(tt("Metrics", "اعداد"))}</button>
      </div><div data-ad-metrics="${esc(c.id)}"></div>
    </article>`).join("");
  }
  function wireActions(el, reload) {
    el.querySelectorAll("[data-ad-act]").forEach((b) => b.onclick = async () => {
      const id = b.dataset.id, act = b.dataset.adAct;
      try {
        if (act === "metrics") {
          const m = await rpc("tuvio_ad_campaign_metrics", { p_campaign_id: id });
          const box = el.querySelector(`[data-ad-metrics="${CSS.escape(id)}"]`);
          if (box) box.innerHTML = `<p class="fn-meta">${esc(tt("Impressions", "دکھائی گئی"))} ${esc(m.impressions)}
            · ${esc(tt("Clicks", "کلک"))} ${esc(m.clicks)} · ${esc(tt("Inquiries", "پوچھ گچھ"))} ${esc(m.inquiries)}
            ${m.click_through_rate != null ? "· CTR " + esc((Number(m.click_through_rate) * 100).toFixed(1)) + "%" : ""}
            · ${esc(tt("real logged events only", "صرف اصل درج شدہ واقعات"))}</p>`;
          return;
        }
        if (act === "submit") await rpc("tuvio_ad_submit_campaign", { p_campaign_id: id });
        else if (act === "approve") await rpc("tuvio_ad_review_campaign",
          { p_campaign_id: id, p_approve: true, p_reason: null });
        else if (act === "reject") {
          const reason = prompt(tt("Rejection reason (the owner will read this):", "مسترد کرنے کی وجہ (مالک پڑھے گا):"));
          if (!reason) return;
          await rpc("tuvio_ad_review_campaign", { p_campaign_id: id, p_approve: false, p_reason: reason });
        } else await rpc("tuvio_ad_set_campaign_status", { p_campaign_id: id, p_action: act });
        reload();
      } catch (e) { el.insertAdjacentHTML("afterbegin", errHtml(e)); }
    });
  }
  async function mountAdvertise(el) {
    if (needLogin(el)) return;
    const me = state().user?.id || "";
    const today = new Date(); const in7 = new Date(Date.now() + 7 * 864e5);
    const dt = (d) => d.toISOString().slice(0, 16);
    el.innerHTML = `<p class="note">${esc(HONEST())}</p>
      <form id="p14b-create" class="form-card"><h3>${esc(tt("New campaign", "نئی مہم"))}</h3>
        <div class="form-grid">
          <label>${esc(tt("Advertise", "اشتہار کس کا"))}
            <select name="target_type" required>
              <option value="tutor">${esc(tt("My tutor profile", "میری استاد پروفائل"))}</option>
              <option value="institute">${esc(tt("My institute", "میرا ادارہ"))}</option>
              <option value="job">${esc(tt("My job / requirement", "میری نوکری / ضرورت"))}</option>
              <option value="banner">${esc(tt("Banner", "بینر"))}</option>
            </select></label>
          <label>${esc(tt("Listing ID (blank for banner; your own ID for tutor)", "لسٹنگ ID (بینر کے لیے خالی)"))}
            <input name="target_id" value="${esc(me)}"></label>
          <label>${esc(tt("Title", "عنوان"))}<input name="title" maxlength="120" required></label>
          <label>${esc(tt("Text (optional)", "متن (اختیاری)"))}<input name="body" maxlength="500"></label>
          <label>${esc(tt("Internal link (optional, starts with /)", "اندرونی لنک (اختیاری)"))}
            <input name="link_path" placeholder="/tutors"></label>
          <label>${esc(tt("Budget credits (record-only, nothing charged)", "بجٹ کریڈٹ (صرف ریکارڈ)"))}
            <input name="budget" type="number" min="0" max="100000" value="0" required></label>
          <label>${esc(tt("Starts", "شروع"))}<input name="starts" type="datetime-local" value="${dt(today)}" required></label>
          <label>${esc(tt("Ends (max 90 days)", "ختم (زیادہ سے زیادہ 90 دن)"))}
            <input name="ends" type="datetime-local" value="${dt(in7)}" required></label>
          <label><input name="submit" type="checkbox" checked>
            ${esc(tt("Submit for admin approval now", "ابھی ایڈمن منظوری کے لیے بھیجیں"))}</label>
        </div>
        <div class="form-actions"><button class="btn btn-primary btn-sm" type="submit">
          ${esc(tt("Create campaign", "مہم بنائیں"))}</button></div>
      </form>
      <h3>${esc(tt("My campaigns", "میری مہمات"))}</h3><div id="p14b-mine"></div>`;
    const load = async () => {
      const box = el.querySelector("#p14b-mine");
      try {
        const rows = await rpc("tuvio_ad_my_campaigns");
        box.innerHTML = campaignRows(rows, false);
        wireActions(box, load);
      } catch (e) { box.innerHTML = errHtml(e); }
    };
    el.querySelector("#p14b-create").onsubmit = async (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      const type = f.get("target_type");
      try {
        await rpc("tuvio_ad_create_campaign", {
          p_target_type: type,
          p_target_id: type === "banner" ? null : (String(f.get("target_id") || "").trim() || null),
          p_title: f.get("title"), p_body: f.get("body") || null,
          p_link_path: f.get("link_path") || null,
          p_budget_credits: Number(f.get("budget") || 0),
          p_starts_at: new Date(f.get("starts")).toISOString(),
          p_ends_at: new Date(f.get("ends")).toISOString(),
          p_submit: f.get("submit") === "on" });
        load();
      } catch (e) { el.insertAdjacentHTML("afterbegin", errHtml(e)); }
    };
    load();
  }

  /* ---------- admin page: /admin/advertising ---------- */
  async function mountAdminAds(el) {
    if (needLogin(el)) return;
    if (!isAdmin()) {
      el.innerHTML = `<p class="note amber">${esc(tt("Admins only.", "صرف ایڈمن کے لیے۔"))}</p>`;
      return;
    }
    el.innerHTML = `<p class="note">${esc(HONEST())}</p>
      <div class="fn-actions">
        <label>${esc(tt("Status", "حالت"))} <select id="p14b-filter">
          <option value="">${esc(tt("All", "تمام"))}</option>
          ${["draft", "pending", "approved", "rejected", "paused", "ended"]
            .map((s) => `<option value="${s}"${s === "pending" ? " selected" : ""}>${s}</option>`).join("")}
        </select></label>
        <button class="btn btn-ghost btn-sm" id="p14b-expire">
          ${esc(tt("Run expiry sweep", "میعاد ختم مہمات بند کریں"))}</button>
      </div><div id="p14b-admin-list"></div>`;
    const load = async () => {
      const box = el.querySelector("#p14b-admin-list");
      try {
        const rows = await rpc("tuvio_ad_admin_campaigns",
          { p_status: el.querySelector("#p14b-filter").value || null });
        box.innerHTML = campaignRows(rows, true);
        wireActions(box, load);
      } catch (e) { box.innerHTML = errHtml(e); }
    };
    el.querySelector("#p14b-filter").onchange = load;
    el.querySelector("#p14b-expire").onclick = async () => {
      try {
        const r = await rpc("tuvio_ad_expire_campaigns");
        el.insertAdjacentHTML("afterbegin",
          `<p class="note" role="status">${esc(tt("Expired campaigns ended", "میعاد ختم مہمات بند"))}: ${esc(r.expired)}</p>`);
        load();
      } catch (e) { el.insertAdjacentHTML("afterbegin", errHtml(e)); }
    };
    load();
  }

  /* ================= routes / nav ================= */
  const P14B = {
    "advertise": [tt("Advertise on Leresta", "Leresta پر اشتہار"),
      tt("Sponsored campaigns for tutors, institutes, jobs and banners — admin-approved, clearly labelled, record-only budget while payments are off, and no guaranteed students.",
         "استاد، ادارے، نوکری اور بینر کے لیے Sponsored مہمات — ایڈمن منظور شدہ، واضح اشتہاری، بجٹ صرف ریکارڈ، طالب علم کی کوئی ضمانت نہیں."),
      mountAdvertise],
    "admin/advertising": [tt("Advertising approvals", "اشتہار منظوری"),
      tt("Approve or reject campaigns with a reason, and read real impression, click and inquiry counts.",
         "وجہ کے ساتھ مہم منظور یا مسترد کریں، اور اصل اعداد دیکھیں."),
      mountAdminAds]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P14B).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p14bWrapped) {
    window.TuvioFunctional.__p14bWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P14B[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P14B[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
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
    add("advertise", tt("Advertise", "اشتہار"));
    if (isAdmin()) add("admin/advertising", tt("Advertising approvals", "اشتہار منظوری"));
  }
  function tick() { navAdditions(); }
  new MutationObserver(() => { clearTimeout(window.__p14bT); window.__p14bT = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P14B[startPage]) render(false);
  window.LerestaPhase14B = { routes: Object.keys(P14B),
    rpcs: ["tuvio_ad_create_campaign", "tuvio_ad_submit_campaign",
      "tuvio_ad_review_campaign", "tuvio_ad_set_campaign_status",
      "tuvio_ad_serving_campaigns", "tuvio_ad_log_event",
      "tuvio_ad_campaign_metrics", "tuvio_ad_my_campaigns",
      "tuvio_ad_admin_campaigns", "tuvio_ad_expire_campaigns"] };
})();
