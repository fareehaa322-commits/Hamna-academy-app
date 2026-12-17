"use strict";
/* Phase 11B (2026-12-17): scheduling depth — tutor buffer minutes +
   capacity (concurrent + daily), single-occurrence cancel/reschedule
   for recurring series, admin scheduling defaults + teacher
   replacement. Server-side enforcement lives in migration 0032
   (booking trigger + matching); this file is UI only.
   Payments OFF, home tuition OFF, verification fee OFF — nothing here
   takes money. NOTE: not wired into index.html yet (parent adds the
   script tag at deploy time); routes register only once loaded. */
(function () {
  const uiLang = () => {
    const l = localStorage.getItem("leresta-ui-lang") || "en";
    return ["en", "ur", "ar", "zh", "ms"].includes(l) ? l : "en";
  };
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const isAdmin = () => ["admin", "super_admin"].includes(state().profile?.role);
  const when = (iso) => { try { return new Date(iso).toLocaleString(uiLang(), { dateStyle: "medium", timeStyle: "short" }); } catch { return ""; } };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };
  const needAdmin = (el) => {
    if (needLogin(el)) return true;
    if (isAdmin()) return false;
    el.innerHTML = `<p class="note amber">${esc(tt("Admin only. Your account does not have admin access.", "صرف ایڈمن۔ آپ کے اکاؤنٹ کو ایڈمن رسائی نہیں۔"))}</p>`;
    return true;
  };
  const card = (inner) => `<article class="card">${inner}</article>`;
  const numOrNull = (v) => { const s = String(v ?? "").trim(); return s === "" ? null : Number(s); };
  const rulesSummary = (r) => r ? `<p>${esc(tt("Buffer before", "پہلے وقفہ"))}: <b>${esc(r.buffer_before_minutes)} min</b> ·
    ${esc(tt("Buffer after", "بعد وقفہ"))}: <b>${esc(r.buffer_after_minutes)} min</b> ·
    ${esc(tt("Capacity (same time)", "گنجائش (ایک وقت)"))}: <b>${esc(r.capacity)}</b> ·
    ${esc(tt("Daily cap", "روزانہ حد"))}: <b>${esc(r.daily_capacity ?? tt("no cap", "کوئی حد نہیں"))}</b>
    ${r.timezone ? ` · ${esc(r.timezone)}` : ""}</p>` : "";
  const rulesFields = (r) => `
    <label>${esc(tt("Buffer before lesson (minutes, blank = admin default)", "کلاس سے پہلے وقفہ (منٹ، خالی = ایڈمن ڈیفالٹ)"))}
      <input name="buffer_before" type="number" min="0" max="240" step="1" value="${esc(r?.overrides?.buffer_before_minutes ?? "")}" placeholder="${esc(r?.defaults?.buffer_before_minutes ?? 0)}"></label>
    <label>${esc(tt("Buffer after lesson (minutes, blank = admin default)", "کلاس کے بعد وقفہ (منٹ)"))}
      <input name="buffer_after" type="number" min="0" max="240" step="1" value="${esc(r?.overrides?.buffer_after_minutes ?? "")}" placeholder="${esc(r?.defaults?.buffer_after_minutes ?? 0)}"></label>
    <label>${esc(tt("Capacity — lessons at the same time (1 = one-to-one, blank = admin default)", "گنجائش — ایک وقت میں کلاسز"))}
      <input name="capacity" type="number" min="1" max="50" step="1" value="${esc(r?.overrides?.capacity ?? "")}" placeholder="${esc(r?.defaults?.capacity ?? 1)}"></label>
    <label>${esc(tt("Daily cap — lessons per day (blank = no cap / admin default)", "روزانہ حد (خالی = کوئی حد نہیں)"))}
      <input name="daily_capacity" type="number" min="1" max="100" step="1" value="${esc(r?.overrides?.daily_capacity ?? "")}"></label>`;

  /* ---------- /tutor/scheduling : my buffer/capacity + slot check ---------- */
  async function mountTutorScheduling(el) {
    if (needLogin(el)) return;
    const rules = await rpc("tuvio_get_scheduling_rules", {});
    el.innerHTML = `
      ${card(`<h3>${esc(tt("Your effective rules", "آپ کے مؤثر اصول"))}</h3>${rulesSummary(rules)}
        <p class="note">${esc(tt("Enforced by the database when a lesson is accepted, scheduled, held or moved — and shown in tutor matching. A lesson request alone does not reserve a slot; accepting it does. Weekly availability windows are separate and are not checked here.", "یہ اصول ڈیٹا بیس نافذ کرتا ہے جب کلاس قبول/شیڈول ہو۔ صرف درخواست جگہ محفوظ نہیں کرتی۔"))}</p>`)}
      <form id="p11b-rules" class="card">
        <h3>${esc(tt("Set my buffer & capacity", "میرا وقفہ اور گنجائش مقرر کریں"))}</h3>
        ${rulesFields(rules)}
        <button class="btn btn-primary" type="submit">${esc(tt("Save rules", "اصول محفوظ کریں"))}</button>
        <p data-p11b-result aria-live="polite"></p>
      </form>
      <form id="p11b-slot" class="card">
        <h3>${esc(tt("Check a time slot", "وقت کی جانچ کریں"))}</h3>
        <label>${esc(tt("Date & time (your local)", "تاریخ اور وقت"))}
          <input name="at" type="datetime-local" required></label>
        <label>${esc(tt("Minutes", "منٹ"))}
          <input name="minutes" type="number" min="15" max="480" value="60" required></label>
        <button class="btn" type="submit">${esc(tt("Check", "جانچیں"))}</button>
        <p data-p11b-slot-result aria-live="polite"></p>
      </form>`;
    el.querySelector("#p11b-rules").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const out = el.querySelector("[data-p11b-result]");
      try {
        const saved = await rpc("tuvio_set_scheduling_rules", {
          p_tutor_id: null,
          p_buffer_before_minutes: numOrNull(fd.get("buffer_before")),
          p_buffer_after_minutes: numOrNull(fd.get("buffer_after")),
          p_capacity: numOrNull(fd.get("capacity")),
          p_daily_capacity: numOrNull(fd.get("daily_capacity")) });
        out.innerHTML = `${esc(tt("Saved.", "محفوظ ہو گیا۔"))} ${rulesSummary(saved)}`;
      } catch (e) { out.innerHTML = errHtml(e); }
    });
    el.querySelector("#p11b-slot").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const out = el.querySelector("[data-p11b-slot-result]");
      const start = new Date(fd.get("at"));
      const end = new Date(start.getTime() + Number(fd.get("minutes") || 60) * 60000);
      try {
        const slot = await rpc("tuvio_tutor_slot_available", {
          p_tutor_id: state().user.id,
          p_starts_at: start.toISOString(), p_ends_at: end.toISOString() });
        out.innerHTML = slot.available
          ? `<b>${esc(tt("Free at that time.", "اس وقت فارغ ہیں۔"))}</b> (${esc(slot.overlapping_count)}/${esc(slot.capacity)} ${esc(tt("concurrent", "ایک ساتھ"))}, ${esc(slot.daily_count)} ${esc(tt("that day", "اس دن"))})`
          : `<b>${esc(tt("Not available:", "دستیاب نہیں:"))} ${esc(slot.reason || "")}</b> (${esc(slot.overlapping_count)}/${esc(slot.capacity)} ${esc(tt("concurrent", "ایک ساتھ"))}, ${esc(tt("buffer", "وقفہ"))} ${esc(slot.buffer_before_minutes)}/${esc(slot.buffer_after_minutes)} min, ${esc(slot.daily_count)}/${esc(slot.daily_capacity ?? "∞")} ${esc(tt("that day", "اس دن"))})`;
      } catch (e) { out.innerHTML = errHtml(e); }
    });
  }

  /* ---------- /schedule/occurrences : single-occurrence exceptions ---------- */
  async function mountOccurrences(el) {
    if (needLogin(el)) return;
    const rows = await rpc("tuvio_my_series_occurrences", {}) || [];
    if (!rows.length) {
      el.innerHTML = `<p class="note">${esc(tt("No recurring-series lessons yet. Create a weekly series on the Schedule page; then you can cancel or move one single lesson here without changing the rest of the series.", "ابھی کوئی ہفتہ وار سیریز نہیں۔"))}
        <a href="/schedule">${esc(tt("Open Schedule", "شیڈول کھولیں"))}</a></p>`;
      return;
    }
    el.innerHTML = `
      <p class="note">${esc(tt("Cancelling or moving one lesson below changes only that lesson. The weekly series and every other lesson stay exactly as they are, and the original time is kept in history.", "ایک کلاس منسوخ/منتقل کرنے سے صرف وہی کلاس بدلتی ہے؛ باقی سیریز ویسے ہی رہتی ہے۔"))}</p>
      <div data-p11b-occ-msg aria-live="polite"></div>` +
      rows.map((o) => card(`
        <h3>${esc(o.subject || tt("Lesson", "کلاس"))} <span class="badge">${esc(o.status)}</span>
          ${o.exception ? `<span class="badge">${esc(o.exception.action)}</span>` : ""}</h3>
        <p>${esc(when(o.starts_at))} – ${esc(when(o.ends_at))} (${esc(o.timezone || "")})</p>
        <p>${esc(tt("Series", "سیریز"))}: ${esc(o.series_status)} · ${esc(String(o.series_local_time || "").slice(0, 5))} ${esc(o.series_timezone || "")}
          ${o.exception ? `<br>${esc(tt("Originally", "اصل وقت"))}: ${esc(when(o.exception.original_starts_at))}${o.exception.reason ? " · " + esc(o.exception.reason) : ""}` : ""}</p>
        ${["accepted", "scheduled", "makeup_scheduled", "reschedule_requested"].includes(o.status)
          && new Date(o.starts_at) > new Date() ? `
        <form data-p11b-occ="${esc(o.booking_id)}">
          <label>${esc(tt("Move this one lesson to (your local time)", "اس ایک کلاس کو منتقل کریں"))}
            <input name="new_at" type="datetime-local"></label>
          <label>${esc(tt("Reason (optional)", "وجہ (اختیاری)"))}
            <input name="reason" type="text" maxlength="1000"></label>
          <button class="btn" type="submit" data-action="reschedule">${esc(tt("Move only this lesson", "صرف یہ کلاس منتقل کریں"))}</button>
          <button class="btn" type="submit" data-action="cancel">${esc(tt("Cancel only this lesson", "صرف یہ کلاس منسوخ کریں"))}</button>
        </form>` : ""}`)).join("");
    el.querySelectorAll("[data-p11b-occ]").forEach((form) => {
      form.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const action = ev.submitter?.dataset?.action || "cancel";
        const fd = new FormData(form);
        const msg = el.querySelector("[data-p11b-occ-msg]");
        try {
          if (action === "reschedule" && !fd.get("new_at")) {
            throw new Error(tt("Choose the new date and time first.", "پہلے نئی تاریخ اور وقت منتخب کریں۔"));
          }
          const out = await rpc("tuvio_series_occurrence_exception", {
            p_booking_id: form.dataset.p11bOcc,
            p_action: action,
            p_new_starts_at: action === "reschedule" ? new Date(fd.get("new_at")).toISOString() : null,
            p_reason: String(fd.get("reason") || "").trim() || null });
          msg.innerHTML = `<p class="note"><b>${esc(tt("Done — only that lesson changed; the series is unchanged.", "ہو گیا — صرف وہی کلاس بدلی؛ سیریز برقرار ہے۔"))}</b>
            ${out.new_starts_at ? esc(when(out.new_starts_at)) : ""}</p>`;
          setTimeout(() => mountOccurrences(el), 900);
        } catch (e) { msg.innerHTML = errHtml(e); }
      });
    });
  }

  /* ---------- /admin/scheduling : defaults, per-tutor rules, replacement ---------- */
  async function mountAdminScheduling(el) {
    if (needAdmin(el)) return;
    el.innerHTML = `
      <form id="p11b-defaults" class="card">
        <h3>${esc(tt("Admin scheduling defaults (tutors without their own rules)", "ایڈمن ڈیفالٹ اصول"))}</h3>
        <label>${esc(tt("Default buffer before (minutes)", "ڈیفالٹ وقفہ پہلے (منٹ)"))}
          <input name="buffer_before" type="number" min="0" max="240" value="0" required></label>
        <label>${esc(tt("Default buffer after (minutes)", "ڈیفالٹ وقفہ بعد (منٹ)"))}
          <input name="buffer_after" type="number" min="0" max="240" value="0" required></label>
        <label>${esc(tt("Default capacity (same time)", "ڈیفالٹ گنجائش"))}
          <input name="capacity" type="number" min="1" max="50" value="1" required></label>
        <label>${esc(tt("Default daily cap (blank = no cap)", "ڈیفالٹ روزانہ حد"))}
          <input name="daily_capacity" type="number" min="1" max="100"></label>
        <button class="btn btn-primary" type="submit">${esc(tt("Save defaults", "ڈیفالٹ محفوظ کریں"))}</button>
        <p data-p11b-defaults-result aria-live="polite"></p>
      </form>
      <form id="p11b-tutor-rules" class="card">
        <h3>${esc(tt("Set one tutor's buffer & capacity", "ایک استاد کے اصول مقرر کریں"))}</h3>
        <label>${esc(tt("Tutor ID (UUID)", "استاد ID"))}<input name="tutor_id" required></label>
        ${rulesFields(null)}
        <button class="btn" type="submit">${esc(tt("Save tutor rules", "استاد کے اصول محفوظ کریں"))}</button>
        <p data-p11b-tutor-result aria-live="polite"></p>
      </form>
      <form id="p11b-replace" class="card">
        <h3>${esc(tt("Replace teacher on a booking", "بکنگ پر استاد تبدیل کریں"))}</h3>
        <p class="note">${esc(tt("The old booking stays in history as “replaced”; the new teacher gets the same time. On a recurring series only that one lesson changes teacher. If the new teacher is busy (buffer/capacity), nothing changes.", "پرانی بکنگ تاریخ میں رہتی ہے؛ نیا استاد اسی وقت پر آتا ہے۔ سیریز میں صرف وہی ایک کلاس بدلتی ہے۔"))}</p>
        <label>${esc(tt("Booking ID", "بکنگ ID"))}<input name="booking_id" required></label>
        <label>${esc(tt("New tutor ID (UUID, must be approved)", "نیا استاد ID"))}<input name="tutor_id" required></label>
        <label>${esc(tt("Reason", "وجہ"))}<input name="reason" maxlength="1000"></label>
        <button class="btn btn-primary" type="submit">${esc(tt("Replace (history preserved)", "تبدیل کریں"))}</button>
        <p data-p11b-replace-result aria-live="polite"></p>
      </form>`;
    el.querySelector("#p11b-defaults").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const out = el.querySelector("[data-p11b-defaults-result]");
      try {
        const saved = await rpc("tuvio_admin_set_scheduling_defaults", {
          p_buffer_before_minutes: Number(fd.get("buffer_before") || 0),
          p_buffer_after_minutes: Number(fd.get("buffer_after") || 0),
          p_capacity: Number(fd.get("capacity") || 1),
          p_daily_capacity: numOrNull(fd.get("daily_capacity")) });
        out.textContent = `${tt("Defaults saved:", "ڈیفالٹ محفوظ:")} buffer ${saved.buffer_before_minutes}/${saved.buffer_after_minutes} min, capacity ${saved.capacity}, daily ${saved.daily_capacity ?? "—"}`;
      } catch (e) { out.innerHTML = errHtml(e); }
    });
    el.querySelector("#p11b-tutor-rules").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const out = el.querySelector("[data-p11b-tutor-result]");
      try {
        const saved = await rpc("tuvio_set_scheduling_rules", {
          p_tutor_id: String(fd.get("tutor_id") || "").trim(),
          p_buffer_before_minutes: numOrNull(fd.get("buffer_before")),
          p_buffer_after_minutes: numOrNull(fd.get("buffer_after")),
          p_capacity: numOrNull(fd.get("capacity")),
          p_daily_capacity: numOrNull(fd.get("daily_capacity")) });
        out.innerHTML = `${esc(tt("Saved.", "محفوظ ہو گیا۔"))} ${rulesSummary(saved)}`;
      } catch (e) { out.innerHTML = errHtml(e); }
    });
    el.querySelector("#p11b-replace").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.target);
      const out = el.querySelector("[data-p11b-replace-result]");
      try {
        const rep = await rpc("tuvio_replace_teacher", {
          p_booking_id: String(fd.get("booking_id") || "").trim(),
          p_new_tutor_id: String(fd.get("tutor_id") || "").trim(),
          p_reason: String(fd.get("reason") || "").trim() || null });
        out.textContent = `${tt("New booking:", "نئی بکنگ:")} ${rep.new_booking} · ${tt("old kept in history", "پرانی تاریخ میں محفوظ")}${rep.occurrence_only ? " · " + tt("series: only this lesson changed", "سیریز: صرف یہ کلاس بدلی") : ""}`;
      } catch (e) { out.innerHTML = errHtml(e); }
    });
  }

  /* ---------- routes / nav (phase8 mount style) ---------- */
  const P11B = {
    "tutor/scheduling": [tt("Buffer & capacity", "وقفہ اور گنجائش"),
      tt("Gap between lessons and how many lessons you can teach at once or per day — enforced by the database.", "کلاسز کے درمیان وقفہ اور گنجائش — ڈیٹا بیس نافذ کرتا ہے۔"), mountTutorScheduling],
    "schedule/occurrences": [tt("Recurring lessons — single changes", "ہفتہ وار کلاسز — ایک کلاس کی تبدیلی"),
      tt("Cancel or move one lesson of a weekly series without changing the rest.", "ہفتہ وار سیریز کی ایک کلاس منسوخ/منتقل کریں، باقی برقرار۔"), mountOccurrences],
    "admin/scheduling": [tt("Scheduling rules & replacement", "شیڈول اصول اور استاد تبدیلی"),
      tt("Admin defaults, per-tutor buffer/capacity, and teacher replacement with history preserved.", "ایڈمن ڈیفالٹ، استاد کے اصول، اور تاریخ سمیت استاد تبدیلی۔"), mountAdminScheduling]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P11B).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p11bWrapped) {
    window.TuvioFunctional.__p11bWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P11B[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P11B[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const role = state().profile?.role;
    const nav = document.querySelector(".side nav");
    if (!nav) return;
    const add = (href, label) => {
      if (nav.querySelector(`a[href="/${href}"]`)) return;
      const a = document.createElement("a");
      a.href = "/" + href; a.textContent = label; nav.appendChild(a);
    };
    if (role === "tutor") {
      add("tutor/scheduling", tt("Buffer & capacity", "وقفہ اور گنجائش"));
      add("schedule/occurrences", tt("Recurring lessons", "ہفتہ وار کلاسز"));
    }
    if (["learner", "guardian", "student", "parent"].includes(role)) {
      add("schedule/occurrences", tt("Recurring lessons", "ہفتہ وار کلاسز"));
    }
    if (isAdmin()) {
      add("admin/scheduling", tt("Scheduling & replacement", "شیڈول اور تبدیلی"));
      add("schedule/occurrences", tt("Recurring lessons", "ہفتہ وار کلاسز"));
    }
  }
  function tick() { navAdditions(); }
  new MutationObserver(() => { clearTimeout(window.__p11bT); window.__p11bT = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P11B[startPage]) render(false);
  window.LerestaPhase11B = { routes: Object.keys(P11B) };
})();
