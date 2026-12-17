"use strict";
/* Phase 22A (2026-12-17): weekly-availability remainder (migration
   0076). Server now also enforces tutor weekly windows (IANA TZ,
   DST-correct boundaries) + holiday/unavailable/extra exceptions at
   booking CREATE (requested insert / re-time) and on offer proposed
   times, not only at accept/hold/series (0052). This file is UI:
   - /find-available-tutor upgraded to tuvio_match_tutors_v2: tutors
     available for the whole requested time, plus WHY each other
     matching tutor is excluded (server reason codes in plain
     EN/UR), plus earliest alternative slots when nobody is free.
   - Note injected on /tutor/availability and
     /tutor/availability-windows: requests outside windows are now
     refused at creation too; no-windows tutors stay flagged, not
     enforced (safe default); institute lessons are exempt from the
     owner's personal windows.
   - explainError maps the server reason codes truthfully; the raw
     server message (with tutor-local times) is always kept.
   Leresta independent marketplace; HAMNA separate/unlinked.
   Payments/home-tuition/verification-fee OFF; noindex unchanged. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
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
  const when = (iso) => {
    try {
      return iso ? new Date(iso).toLocaleString(undefined,
        { dateStyle: "medium", timeStyle: "short" }) : "";
    } catch { return String(iso || ""); }
  };

  /* Plain-language labels for every server denial reason. */
  function reasonLabel(reason) {
    const map = {
      outside_availability_window: tt(
        "Outside this tutor's weekly availability windows",
        "اس استاد کے ہفتہ وار دستیابی اوقات سے باہر"),
      availability_holiday: tt(
        "Tutor marked that date as a holiday",
        "استاد نے اس تاریخ کو چھٹی درج کی ہے"),
      availability_unavailable_exception: tt(
        "Tutor marked themselves unavailable at that time",
        "استاد نے اس وقت خود کو غیر دستیاب درج کیا ہے"),
      capacity_full: tt(
        "Tutor already has the maximum lessons at that time",
        "استاد کی اس وقت زیادہ سے زیادہ کلاسز پہلے سے ہیں"),
      buffer_violation: tt(
        "Too close to another lesson (tutor buffer)",
        "دوسری کلاس کے بہت قریب ہے (استاد کا وقفہ)"),
      daily_capacity_full: tt(
        "Tutor's daily lesson cap is full that day",
        "اس دن استاد کی روزانہ حد پوری ہو چکی ہے"),
      invalid_time_range: tt("Invalid time range", "غلط وقت")
    };
    return map[reason] || String(reason || "");
  }

  function explainError(e) {
    const m = String(e?.message || e || "");
    const codes = ["outside_availability_window", "availability_holiday",
      "availability_unavailable_exception", "capacity_full",
      "buffer_violation", "daily_capacity_full"];
    const hit = codes.find((k) => m.includes(k));
    if (!hit) return m;
    const advice = tt(
      "The lesson was not created/accepted. Choose a time inside the tutor's availability, or ask the tutor to add an extra-availability exception for that date.",
      "کلاس نہیں بنی/قبول نہیں ہوئی۔ استاد کی دستیابی کے اندر وقت چنیں یا استاد سے اس تاریخ کے لیے اضافی دستیابی شامل کرنے کو کہیں۔");
    return `${reasonLabel(hit)}. ${advice} (${m})`;
  }
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(
    tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(explainError(e))}</p>`;

  /* ---- pure: matching v2 rendering ---- */
  function tutorLine(x, badge) {
    return `<div class="list-card">
      <b>${esc(x.display_name)}</b>
      ${x.verified_badge ? `<span class="badge">${esc(tt("Verified", "تصدیق شدہ"))}</span>` : ""}
      ${badge}
      ${x.windows_defined === false
        ? `<span class="badge">${esc(tt("availability not set", "دستیابی درج نہیں"))}</span>` : ""}
      <p class="fn-meta">${esc(x.public_id || "")}${
        x.hourly_rate != null
          ? ` · ${esc(x.currency || "")} ${esc(x.hourly_rate)}` : ""}
      · ${esc(tt("tutor local", "استاد کا مقامی"))}
      ${esc(String(x.tutor_local_starts_at || "").slice(0, 16).replace("T", " "))}
      ${esc(x.tutor_timezone || "")}</p></div>`;
  }
  function matchResultsHtml(data) {
    const available = Array.isArray(data?.available) ? data.available : [];
    const excluded = Array.isArray(data?.excluded) ? data.excluded : [];
    const alternatives = Array.isArray(data?.alternatives)
      ? data.alternatives : [];
    let html = "";
    if (available.length) {
      html += `<h3>${esc(tt("Available at that time", "اس وقت دستیاب"))}
        (${available.length})</h3>` + available.map((x) => tutorLine(x,
        `<span class="badge">${esc(tt("available at that time", "اس وقت دستیاب"))}</span>`)).join("");
    } else {
      html += `<p class="lead">${esc(tt(
        "No tutor is available at that exact time.",
        "اس وقت کوئی استاد دستیاب نہیں۔"))}</p>`;
    }
    if (alternatives.length) {
      html += `<h3>${esc(tt("Earliest alternative times", "قریب ترین متبادل اوقات"))}</h3>`
        + alternatives.map((x) => `<div class="list-card">
          <b>${esc(x.display_name)}</b>
          <span class="badge">${esc(tt("alternative", "متبادل"))}</span>
          <p class="fn-meta">${esc(when(x.alternative_starts_at))}
          · ${esc(x.alternative_minutes || "")} ${esc(tt("minutes", "منٹ"))}
          · ${esc(tt("tutor local", "استاد کا مقامی"))}
          ${esc(String(x.tutor_local_starts_at || "").slice(0, 16).replace("T", " "))}
          ${esc(x.tutor_timezone || "")}</p></div>`).join("");
    }
    if (excluded.length) {
      html += `<h3>${esc(tt("Not available at that time — why",
        "اس وقت دستیاب نہیں — وجہ"))} (${excluded.length})</h3>`
        + excluded.map((x) => tutorLine(x,
          `<span class="badge">${esc(reasonLabel(x.reason))}</span>`)).join("");
    }
    if (!available.length && !excluded.length) {
      html += `<p>${esc(tt(
        "No approved tutor matches that subject yet. Post a requirement and compare offers.",
        "اس مضمون کے لیے ابھی کوئی منظور شدہ استاد نہیں۔ ضرورت لکھیں اور پیشکشیں دیکھیں۔"))}
        <a href="/post">${esc(tt("Post a requirement", "ضرورت لکھیں"))}</a></p>`;
    }
    return html;
  }

  function enforcementNoteHtml() {
    return `<p class="note" role="status"><b>${esc(tt(
      "Availability enforcement update.",
      "دستیابی نفاذ کی تازہ کاری۔"))}</b> ${esc(tt(
      "Booking requests outside your weekly windows (or on a holiday/unavailable date) are now refused by the server when the request is created, not only when you accept it. Extra-availability exceptions still add one-off times. If you have set no windows, nothing is enforced yet and you are flagged “availability not set” in matching. Institute lessons do not use the institute owner's personal tutor windows.",
      "آپ کے ہفتہ وار اوقات سے باہر (یا چھٹی/غیر دستیابی والی تاریخ پر) بکنگ درخواستیں اب درخواست بنتے وقت ہی سرور رد کر دیتا ہے، صرف قبول کرتے وقت نہیں۔ اضافی دستیابی اب بھی ایک بار کا وقت بڑھاتی ہے۔ اگر اوقات درج نہیں تو ابھی نفاذ نہیں اور matching میں ”دستیابی درج نہیں“ نظر آئیں گے۔"))}</p>`;
  }

  /* ---------- /find-available-tutor (v2) ---------- */
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  async function mountMatch(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.",
        "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(
        tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    el.innerHTML = `<article class="card">
      <p class="note">${esc(tt(
        "Only tutors available for the whole requested time are listed as available — weekly windows in each tutor's own time zone (daylight-saving correct), holidays/exceptions, buffers, capacity and daily caps are all checked by the server. Tutors who cannot take that time are listed separately with the reason, and if nobody is free you get each tutor's earliest alternative time. Tutors flagged “availability not set” have not set windows yet, so their time is not enforced.",
        "صرف وہ استاد دستیاب نظر آتے ہیں جو پورے مطلوبہ وقت دستیاب ہوں — ہفتہ وار اوقات، چھٹیاں/استثنائیں اور حدود سب سرور جانچتا ہے۔ جو استاد وہ وقت نہیں لے سکتے وہ وجہ سمیت الگ نظر آتے ہیں، اور کوئی دستیاب نہ ہو تو قریب ترین متبادل وقت ملتا ہے۔"))}</p>
      <form id="p22-match"><div class="form-grid">
        <label>${esc(tt("Subject (optional)", "مضمون (اختیاری)"))}
          <input name="subject" maxlength="120"></label>
        <label>${esc(tt("Date & time (your local)", "تاریخ اور وقت"))}
          <input name="at" type="datetime-local" required></label>
        <label>${esc(tt("Minutes", "منٹ"))}
          <input name="minutes" type="number" min="15" max="480" value="60" required></label>
      </div>
      <button class="btn btn-primary" type="submit">${esc(
        tt("Find available tutors", "دستیاب استاد تلاش کریں"))}</button>
      <div data-p22-match-out aria-live="polite"></div></form></article>`;
    el.querySelector("#p22-match").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const out = el.querySelector("[data-p22-match-out]");
      const fd = new FormData(ev.target);
      out.innerHTML = `<p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p>`;
      try {
        const data = await rpc("tuvio_match_tutors_v2", {
          p_subject: String(fd.get("subject") || "").trim() || null,
          p_starts_at: new Date(fd.get("at")).toISOString(),
          p_minutes: Number(fd.get("minutes") || 60) });
        out.innerHTML = matchResultsHtml(data);
      } catch (e) { out.innerHTML = errHtml(e); }
    });
  }

  const P22A = {
    "find-available-tutor": [tt("Find an available tutor", "دستیاب استاد تلاش کریں"),
      tt("Tutors available for the whole time you choose, with reasons and alternatives.",
         "آپ کے چنے پورے وقت دستیاب استاد، وجہ اور متبادل سمیت۔"), mountMatch]
  };

  function tick() {
    if (typeof document === "undefined") return;
    const page = typeof route === "function" ? route().page : "";
    if ((page === "tutor/availability"
         || page === "tutor/availability-windows") && state().user) {
      const host = document.querySelector("#fn-main") || document.body;
      if (host && !host.querySelector("#p22-avail-note")) {
        const div = document.createElement("div");
        div.id = "p22-avail-note";
        div.innerHTML = enforcementNoteHtml();
        host.prepend(div);
      }
    }
  }

  if (typeof window !== "undefined" && typeof document !== "undefined") {
    if (typeof PAGES !== "undefined") {
      Object.entries(P22A).forEach(([name, [title, lead]]) => {
        PAGES[name] = () => pageHead(title, lead) +
          `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
      });
    }
    const origAfter = window.TuvioFunctional?.afterRender;
    if (window.TuvioFunctional && origAfter
        && !window.TuvioFunctional.__p22aWrapped) {
      window.TuvioFunctional.__p22aWrapped = true;
      window.TuvioFunctional.afterRender = async (page) => {
        await origAfter(page);
        if (P22A[page]) {
          const el = document.querySelector("#fn-main");
          if (el) {
            try { await P22A[page][2](el); }
            catch (e) { el.innerHTML = errHtml(e); }
          }
        }
        tick();
      };
    }
    new MutationObserver(() => {
      clearTimeout(window.__p22aT);
      window.__p22aT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P22A[startPage]) render(false);
  }

  const api = { routes: Object.keys(P22A), explainError, reasonLabel,
    matchResultsHtml, enforcementNoteHtml,
    rpcs: ["tuvio_match_tutors_v2"] };
  if (typeof window !== "undefined") window.LerestaPhase22A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
