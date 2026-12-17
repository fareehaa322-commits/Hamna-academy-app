"use strict";
/* Phase 14 slice A (2026-12-17): weekly availability windows enforced
   server-side (migration 0052). This file is UI only:
   - /tutor/availability-windows : window editor + holiday/unavailable/
     extra exceptions + slot checker, with enforced vs no-windows
     status. Tutors with NO windows are not enforced yet (safe default
     so existing approved tutors keep working) and are flagged here
     and in matching until they set windows.
   - /find-available-tutor : matching that returns ONLY tutors
     available for the whole requested window (weekly windows,
     exceptions, buffer/capacity/daily cap all checked server-side).
   - Status banner + link injected on the existing /tutor/availability
     page. Server rejection messages are shown truthfully (see
     explainError); nothing is silently retried or shifted.
   Leresta is an independent marketplace; HAMNA is separate/unlinked.
   Payments/home-tuition/verification-fee OFF. NOTE: not wired into
   index.html yet (parent adds the script tag at deploy time). */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&#39;" }[c]));
  const state = () => window.TuvioFunctional?.state || {};
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const role = () => state().profile?.role;
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : ""; } catch { return String(iso || ""); } };
  const DAYS = () => [tt("Sunday", "اتوار"), tt("Monday", "پیر"), tt("Tuesday", "منگل"),
    tt("Wednesday", "بدھ"), tt("Thursday", "جمعرات"), tt("Friday", "جمعہ"), tt("Saturday", "ہفتہ")];

  /* Truthful, plain-language mapping of server rejection reasons.
     The raw server message is always kept after the explanation. */
  function explainError(e) {
    const m = String(e?.message || e || "");
    const map = [
      ["outside_availability_window", tt(
        "That time is outside the tutor's weekly availability windows, so the lesson was not accepted/scheduled. Choose a time inside the tutor's availability, or ask the tutor to add an extra-availability exception for that date.",
        "یہ وقت استاد کے ہفتہ وار دستیابی اوقات سے باہر ہے، اس لیے کلاس قبول/شیڈول نہیں ہوئی۔ استاد کی دستیابی کے اندر وقت چنیں یا استاد سے اس تاریخ کے لیے اضافی دستیابی شامل کرنے کو کہیں۔")],
      ["availability_holiday", tt(
        "The tutor marked that date as a holiday, so the lesson was not accepted/scheduled. Choose another date.",
        "استاد نے اس تاریخ کو چھٹی درج کی ہے، اس لیے کلاس قبول/شیڈول نہیں ہوئی۔ دوسری تاریخ چنیں۔")],
      ["availability_unavailable_exception", tt(
        "The tutor marked themselves unavailable at that time, so the lesson was not accepted/scheduled. Choose another time.",
        "استاد نے اس وقت خود کو غیر دستیاب درج کیا ہے، اس لیے کلاس قبول/شیڈول نہیں ہوئی۔ دوسرا وقت چنیں۔")],
      ["capacity_full", tt("The tutor already has the maximum lessons at that time.",
        "استاد کی اس وقت زیادہ سے زیادہ کلاسز پہلے سے ہیں۔")],
      ["buffer_violation", tt("That time is too close to another lesson (tutor buffer).",
        "یہ وقت دوسری کلاس کے بہت قریب ہے (استاد کا وقفہ)۔")],
      ["daily_capacity_full", tt("The tutor's daily lesson cap is full that day.",
        "اس دن استاد کی روزانہ حد پوری ہو چکی ہے۔")],
      ["skipped_unavailable", tt("Some weekly lessons were skipped because they fall outside availability or on a holiday; the rest were created.",
        "کچھ ہفتہ وار کلاسز دستیابی سے باہر/چھٹی کی وجہ سے چھوڑ دی گئیں؛ باقی بن گئیں۔")]
    ];
    const hit = map.find(([k]) => m.includes(k));
    return hit ? `${hit[1]} (${m})` : m;
  }
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(explainError(e))}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const card = (inner) => `<article class="card">${inner}</article>`;
  const needLogin = (el) => {
    if (state().user) return false;
    el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
    return true;
  };
  const statusHtml = (a) => a?.windows_defined
    ? `<p class="note" role="status"><b>${esc(tt("Availability enforcement is ON.", "دستیابی نفاذ آن ہے۔"))}</b>
       ${esc(tt("Lessons can only be accepted/scheduled inside your weekly windows below (plus extra exceptions; holidays block). Requests outside your windows can still arrive, but accepting them will be refused by the server.",
       "کلاسز صرف نیچے دیے ہفتہ وار اوقات کے اندر قبول/شیڈول ہو سکتی ہیں۔ باہر کی درخواستیں آ سکتی ہیں مگر قبول کرنا سرور رد کر دے گا۔"))}
       ${esc(tt("Time zone:", "ٹائم زون:"))} <b>${esc(a.timezone || "")}</b></p>`
    : `<p class="note amber" role="alert"><b>${esc(tt("No weekly windows set — availability is NOT enforced yet.", "کوئی ہفتہ وار اوقات درج نہیں — دستیابی ابھی نافذ نہیں۔"))}</b>
       ${esc(tt("You stay bookable at any time and are flagged “availability not set” in matching. Set windows below to switch enforcement on; existing lessons are never cancelled by setting windows.",
       "آپ کسی بھی وقت بک ہو سکتے ہیں اور matching میں ”دستیابی درج نہیں“ نظر آئیں گے۔ نیچے اوقات درج کریں تو نفاذ آن ہو جائے گا؛ موجودہ کلاسز منسوخ نہیں ہوں گی۔"))}</p>`;

  /* ---------- /tutor/availability-windows ---------- */
  async function mountWindows(el) {
    if (needLogin(el)) return;
    let a;
    try { a = await rpc("tuvio_my_availability", {}); }
    catch (e) { el.innerHTML = errHtml(e); return; }
    const browserTz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; } })();
    const winRow = (w) => `<div class="form-grid" data-p14-win>
      <label>${esc(tt("Day", "دن"))}<select name="weekday">${DAYS().map((d, i) =>
        `<option value="${i}" ${Number(w?.weekday) === i ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></label>
      <label>${esc(tt("From", "سے"))}<input name="start_time" type="time" required value="${esc(String(w?.start_time || "09:00").slice(0, 5))}"></label>
      <label>${esc(tt("To", "تک"))}<input name="end_time" type="time" required value="${esc(String(w?.end_time || "17:00").slice(0, 5))}"></label>
      <button class="btn btn-ghost btn-sm" type="button" data-p14-del-win>${esc(tt("Remove", "ہٹائیں"))}</button>
    </div>`;
    const excRow = (x) => `<p><b>${esc(x.exception_date)}</b> · ${esc(x.kind)}
      ${x.start_time ? `${esc(String(x.start_time).slice(0, 5))}–${esc(String(x.end_time).slice(0, 5))}` : esc(tt("(all day)", "(پورا دن)"))}
      ${esc(x.timezone || "")}${x.note ? ` · ${esc(x.note)}` : ""}
      <button class="btn btn-ghost btn-sm" type="button" data-p14-del-exc="${esc(x.id)}">${esc(tt("Remove", "ہٹائیں"))}</button></p>`;
    el.innerHTML = `
      <div data-p14-status>${statusHtml(a)}</div>
      <form id="p14-windows" class="card">
        <h3>${esc(tt("My weekly availability windows", "میرے ہفتہ وار دستیابی اوقات"))}</h3>
        <p class="fn-meta">${esc(tt("A lesson must fit fully inside your windows (adjacent windows join up). Windows do not cross midnight — add a window on each day for late-night lessons. Saving replaces all windows below at once.",
          "کلاس مکمل طور پر اوقات کے اندر ہونی چاہیے۔ اوقات آدھی رات پار نہیں کرتے۔ محفوظ کرنے سے تمام اوقات ایک ساتھ بدل جاتے ہیں۔"))}</p>
        <label>${esc(tt("Time zone (IANA, e.g. Asia/Karachi, Europe/London)", "ٹائم زون (مثلاً Asia/Karachi)"))}
          <input name="timezone" required value="${esc(a.timezone || browserTz)}" list="p14-tz">
          <datalist id="p14-tz">${[browserTz, "Asia/Karachi", "Europe/London", "America/New_York", "Asia/Dubai", "Australia/Sydney", "UTC"]
            .filter(Boolean).map((z) => `<option value="${esc(z)}">`).join("")}</datalist></label>
        <div data-p14-wins>${(a.windows || []).map(winRow).join("") || winRow(null)}</div>
        <div class="form-actions">
          <button class="btn" type="button" id="p14-add-win">${esc(tt("Add window", "وقت شامل کریں"))}</button>
          <button class="btn btn-primary" type="submit">${esc(tt("Save windows", "اوقات محفوظ کریں"))}</button>
          <button class="btn btn-ghost" type="button" id="p14-clear-win">${esc(tt("Clear all windows", "تمام اوقات ختم کریں"))}</button>
        </div>
        <p data-p14-win-result aria-live="polite"></p>
      </form>
      <div class="card">
        <h3>${esc(tt("Date exceptions (holiday / unavailable / extra)", "تاریخ کی استثنائیں (چھٹی / غیر دستیاب / اضافی)"))}</h3>
        <p class="fn-meta">${esc(tt("Holiday or unavailable blocks lessons that day/time even inside your windows. Extra adds availability outside your windows for one date. Leave times empty for a full-day holiday/unavailable.",
          "چھٹی یا غیر دستیابی اس دن/وقت کلاس روکتی ہے۔ اضافی ایک تاریخ کے لیے اوقات سے باہر دستیابی بڑھاتا ہے۔ پورے دن کے لیے وقت خالی چھوڑیں۔"))}</p>
        <div data-p14-excs>${(a.exceptions || []).length ? a.exceptions.map(excRow).join("")
          : `<p class="fn-meta">${esc(tt("No upcoming exceptions.", "کوئی آنے والی استثنا نہیں۔"))}</p>`}</div>
        <form id="p14-exc-form"><div class="form-grid">
          <label>${esc(tt("Date", "تاریخ"))}<input name="exception_date" type="date" required></label>
          <label>${esc(tt("Kind", "قسم"))}<select name="kind">
            <option value="holiday">${esc(tt("Holiday (block)", "چھٹی (روکیں)"))}</option>
            <option value="unavailable">${esc(tt("Unavailable (block)", "غیر دستیاب (روکیں)"))}</option>
            <option value="extra">${esc(tt("Extra availability (add)", "اضافی دستیابی (بڑھائیں)"))}</option></select></label>
          <label>${esc(tt("From (optional)", "سے (اختیاری)"))}<input name="start_time" type="time"></label>
          <label>${esc(tt("To (optional)", "تک (اختیاری)"))}<input name="end_time" type="time"></label>
          <label>${esc(tt("Note (optional)", "نوٹ (اختیاری)"))}<input name="note" maxlength="500"></label>
        </div>
        <button class="btn btn-primary" type="submit">${esc(tt("Add exception", "استثنا شامل کریں"))}</button>
        <p data-p14-exc-result aria-live="polite"></p></form>
      </div>
      <form id="p14-slot" class="card">
        <h3>${esc(tt("Check a time slot", "وقت کی جانچ کریں"))}</h3>
        <label>${esc(tt("Date & time (your local)", "تاریخ اور وقت"))}<input name="at" type="datetime-local" required></label>
        <label>${esc(tt("Minutes", "منٹ"))}<input name="minutes" type="number" min="15" max="480" value="60" required></label>
        <button class="btn" type="submit">${esc(tt("Check", "جانچیں"))}</button>
        <p data-p14-slot-result aria-live="polite"></p>
      </form>`;

    const winsBox = el.querySelector("[data-p14-wins]");
    const wireDelWin = () => winsBox.querySelectorAll("[data-p14-del-win]").forEach((b) =>
      b.onclick = () => b.closest("[data-p14-win]")?.remove());
    wireDelWin();
    el.querySelector("#p14-add-win").onclick = () => {
      winsBox.insertAdjacentHTML("beforeend", winRow(null)); wireDelWin();
    };
    const saveWindows = async (windows, tz, out) => {
      const saved = await rpc("tuvio_set_availability_windows",
        { p_windows: windows, p_timezone: tz, p_tutor_id: null });
      el.querySelector("[data-p14-status]").innerHTML = statusHtml(saved);
      out.innerHTML = `<b>${esc(tt("Saved.", "محفوظ ہو گیا۔"))}</b> ${esc(saved.windows?.length || 0)} ${esc(tt("window(s)", "وقت"))} · ${esc(saved.timezone || "")}`;
      return saved;
    };
    el.querySelector("#p14-windows").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const out = el.querySelector("[data-p14-win-result]");
      const fd = new FormData(ev.target);
      const windows = [...winsBox.querySelectorAll("[data-p14-win]")].map((row) => ({
        weekday: Number(row.querySelector('[name="weekday"]').value),
        start_time: row.querySelector('[name="start_time"]').value,
        end_time: row.querySelector('[name="end_time"]').value }));
      try { await saveWindows(windows, String(fd.get("timezone") || "").trim(), out); }
      catch (e) { out.innerHTML = errHtml(e); }
    });
    el.querySelector("#p14-clear-win").onclick = async () => {
      const out = el.querySelector("[data-p14-win-result]");
      if (!window.confirm(tt("Clear all windows? Availability enforcement switches OFF and you are flagged “availability not set” in matching.",
        "تمام اوقات ختم کریں؟ نفاذ بند ہو جائے گا۔"))) return;
      try {
        const tz = el.querySelector('#p14-windows [name="timezone"]').value.trim();
        await saveWindows([], tz, out); winsBox.innerHTML = winRow(null); wireDelWin();
      } catch (e) { out.innerHTML = errHtml(e); }
    };
    el.querySelector("#p14-exc-form").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const out = el.querySelector("[data-p14-exc-result]");
      const fd = new FormData(ev.target);
      try {
        const res = await rpc("tuvio_set_availability_exception", {
          p_exception_date: fd.get("exception_date"), p_kind: fd.get("kind"),
          p_start_time: fd.get("start_time") || null, p_end_time: fd.get("end_time") || null,
          p_timezone: null, p_note: fd.get("note") || null, p_tutor_id: null });
        el.querySelector("[data-p14-excs]").innerHTML =
          (res.availability?.exceptions || []).map(excRow).join("") ||
          `<p class="fn-meta">${esc(tt("No upcoming exceptions.", "کوئی آنے والی استثنا نہیں۔"))}</p>`;
        wireDelExc();
        out.innerHTML = `<b>${esc(tt("Exception saved.", "استثنا محفوظ ہو گئی۔"))}</b>`;
      } catch (e) { out.innerHTML = errHtml(e); }
    });
    const wireDelExc = () => el.querySelectorAll("[data-p14-del-exc]").forEach((b) =>
      b.onclick = async () => {
        try { await rpc("tuvio_delete_availability_exception", { p_exception_id: b.dataset.p14DelExc }); b.closest("p")?.remove(); }
        catch (e) { el.querySelector("[data-p14-exc-result]").innerHTML = errHtml(e); }
      });
    wireDelExc();
    el.querySelector("#p14-slot").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const out = el.querySelector("[data-p14-slot-result]");
      const fd = new FormData(ev.target);
      const start = new Date(fd.get("at"));
      const end = new Date(start.getTime() + Number(fd.get("minutes") || 60) * 60000);
      try {
        const slot = await rpc("tuvio_tutor_slot_available", {
          p_tutor_id: state().user.id, p_starts_at: start.toISOString(),
          p_ends_at: end.toISOString(), p_exclude_booking_id: null });
        out.innerHTML = slot.available
          ? `<b>${esc(tt("Available at that time.", "اس وقت دستیاب ہیں۔"))}</b>
             ${slot.windows_defined ? "" : esc(tt("(No windows set — not enforced yet.)", "(اوقات درج نہیں — ابھی نافذ نہیں۔)"))}
             <span class="fn-meta">${esc(slot.tutor_timezone || "")} · ${esc(slot.overlapping_count)}/${esc(slot.capacity)}</span>`
          : `<b>${esc(tt("Not available:", "دستیاب نہیں:"))}</b> ${esc(explainError(new Error(slot.reason || "")))}
             <span class="fn-meta">${esc(tt("Tutor local:", "استاد کا مقامی وقت:"))} ${esc(slot.tutor_local_starts_at || "")} ${esc(slot.tutor_timezone || "")}</span>`;
      } catch (e) { out.innerHTML = errHtml(e); }
    });
  }

  /* ---------- /find-available-tutor ---------- */
  async function mountMatch(el) {
    if (needLogin(el)) return;
    el.innerHTML = card(`
      <p class="note">${esc(tt("Only tutors available for the whole requested time are shown — weekly windows, holidays/exceptions, buffers, capacity and daily caps are all checked by the server. Tutors flagged “availability not set” have not set windows yet, so their time is not enforced.",
        "صرف وہ استاد نظر آتے ہیں جو پورے مطلوبہ وقت دستیاب ہوں۔ جن پر ”دستیابی درج نہیں“ ہے انہوں نے ابھی اوقات درج نہیں کیے۔"))}</p>
      <form id="p14-match"><div class="form-grid">
        <label>${esc(tt("Subject (optional)", "مضمون (اختیاری)"))}<input name="subject" maxlength="120"></label>
        <label>${esc(tt("Date & time (your local)", "تاریخ اور وقت"))}<input name="at" type="datetime-local" required></label>
        <label>${esc(tt("Minutes", "منٹ"))}<input name="minutes" type="number" min="15" max="480" value="60" required></label>
      </div>
      <button class="btn btn-primary" type="submit">${esc(tt("Find available tutors", "دستیاب استاد تلاش کریں"))}</button>
      <div data-p14-match-out aria-live="polite"></div></form>`);
    el.querySelector("#p14-match").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const out = el.querySelector("[data-p14-match-out]");
      const fd = new FormData(ev.target);
      out.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
      try {
        const rows = await rpc("tuvio_match_tutors", {
          p_subject: String(fd.get("subject") || "").trim() || null,
          p_starts_at: new Date(fd.get("at")).toISOString(),
          p_minutes: Number(fd.get("minutes") || 60) });
        out.innerHTML = rows?.length ? rows.map((x) => `<div class="list-card">
          <b>${esc(x.display_name)}</b> ${x.verified_badge ? `<span class="badge">${esc(tt("Verified", "تصدیق شدہ"))}</span>` : ""}
          <span class="badge">${esc(tt("available at that time", "اس وقت دستیاب"))}</span>
          ${x.windows_defined ? "" : `<span class="badge">${esc(tt("availability not set", "دستیابی درج نہیں"))}</span>`}
          <p class="fn-meta">${esc(x.public_id || "")} · ${esc(x.currency || "")} ${esc(x.hourly_rate ?? "—")}
          · ${esc(tt("tutor local", "استاد کا مقامی"))} ${esc(String(x.tutor_local_starts_at || "").slice(0, 16).replace("T", " "))} ${esc(x.tutor_timezone || "")}</p></div>`).join("")
          : `<p class="lead">${esc(tt("No tutor is available at that exact time. Try another time, or post a requirement and compare offers.",
              "اس وقت کوئی استاد دستیاب نہیں۔ دوسرا وقت آزمائیں یا ضرورت لکھیں۔"))}
             <a href="/post">${esc(tt("Post a requirement", "ضرورت لکھیں"))}</a></p>`;
      } catch (e) { out.innerHTML = errHtml(e); }
    });
  }

  /* Banner on the existing /tutor/availability page. */
  let bannerBusy = false;
  async function enhanceAvailabilityPage() {
    const page = typeof route === "function" ? route().page : "";
    if (page !== "tutor/availability" || !state().user || bannerBusy) return;
    const host = document.querySelector("#fn-main") || document.body;
    if (!host || host.querySelector("#p14-avail-banner")) return;
    bannerBusy = true;
    try {
      const a = await rpc("tuvio_my_availability", {});
      if (host.querySelector("#p14-avail-banner")) return;
      const div = document.createElement("div");
      div.id = "p14-avail-banner";
      div.innerHTML = statusHtml(a) +
        `<p><a class="btn btn-primary btn-sm" href="/tutor/availability-windows">${esc(tt("Edit windows & exceptions", "اوقات و استثنائیں بدلیں"))}</a></p>`;
      host.prepend(div);
    } catch { /* tutor profile may not exist yet; page itself explains */ }
    finally { bannerBusy = false; }
  }

  const P14A = {
    "tutor/availability-windows": [tt("Availability windows", "دستیابی اوقات"),
      tt("Weekly windows and date exceptions, enforced when lessons are accepted or scheduled.",
         "ہفتہ وار اوقات و استثنائیں، کلاس قبول/شیڈول پر نافذ۔"), mountWindows],
    "find-available-tutor": [tt("Find an available tutor", "دستیاب استاد تلاش کریں"),
      tt("Tutors available for the whole time you choose.", "آپ کے چنے پورے وقت دستیاب استاد۔"), mountMatch]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P14A).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p14aWrapped) {
    window.TuvioFunctional.__p14aWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P14A[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P14A[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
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
    if (role() === "tutor") add("tutor/availability-windows", tt("Availability windows", "دستیابی اوقات"));
    add("find-available-tutor", tt("Find available tutor", "دستیاب استاد"));
  }
  function tick() { navAdditions(); enhanceAvailabilityPage(); }
  new MutationObserver(() => { clearTimeout(window.__p14aT); window.__p14aT = setTimeout(tick, 160); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(tick, 350); setTimeout(tick, 1400);
  const startPage = typeof route === "function" ? route().page : "";
  if (typeof render === "function" && P14A[startPage]) render(false);
  window.LerestaPhase14A = { routes: Object.keys(P14A), explainError,
    rpcs: ["tuvio_my_availability", "tuvio_set_availability_windows",
      "tuvio_set_availability_exception", "tuvio_delete_availability_exception",
      "tuvio_tutor_slot_available", "tuvio_match_tutors"] };
})();
