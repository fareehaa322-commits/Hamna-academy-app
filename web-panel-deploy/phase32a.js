"use strict";
/* Phase 32A (2026-12-17): legacy offer accept/revise forms onto the
   versioned RPCs (migration 0103). The learner offers page
   (functional.js form[data-accept]) and the tutor offer-tools page
   (phase5.js form[data-revise]) predate offer versions: they named
   no version, so a stale screen could accept/revise terms the user
   never saw, and revise could not clear message/proposed start/
   expiry. This enhancer, loaded after functional.js + phase5.js:
     * stamps each legacy form with the offer version on screen when
       the form is rendered (fetched once, never refreshed silently);
     * intercepts its submit in the capture phase and calls
       tuvio_accept_offer_version / tuvio_revise_offer naming that
       version -- the server refuses a superseded version
       (offer_version_stale) and nothing is booked/changed;
     * on a stale refusal, re-stamps the now-current version and
       asks the user to review the current terms and submit again;
     * adds explicit "clear" checkboxes to the revise form for the
       nullable fields currently set (message / proposed start /
       quote expiry); clearing saves a new immutable version.
   Forms that already name a version (phase30a /offer-history,
   data-version present) are left untouched. No new route: each
   existing page keeps its own content only. Payments/home-tuition/
   verification-fee stay OFF; accepting books a lesson, no payment
   taken. Leresta independent; HAMNA separate/unlinked, Quran only
   a subject. Coordinator wires the script -- README-patch.md. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => (typeof window !== "undefined"
    ? window.TuvioAPI?.browserClient?.() : null);
  const unwrap = (res) => {
    if (res?.error) throw new Error(res.error.message || "Request failed");
    return res?.data;
  };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));

  /* ---- pure helpers (unit-tested) ---- */
  const isLegacyForm = (dataset, kind) =>
    Boolean(dataset?.[kind]) && !dataset.version && !dataset.p32stamped;
  const isStaleError = (e) =>
    /offer_version_stale/.test(String(e?.message || e || ""));
  function acceptArgs(offerId, version, startsIso, lessonMinutes) {
    return { p_offer_id: offerId, p_expected_version: Number(version),
      p_starts_at: startsIso,
      p_lesson_minutes: Number(lessonMinutes || 60) };
  }
  function reviseArgs(offerId, version, v) {
    return { p_offer_id: offerId, p_expected_version: Number(version),
      p_rate: Number(v.rate), p_lesson_minutes: Number(v.minutes),
      p_clear_message: Boolean(v.clearMessage),
      p_clear_proposed_start: Boolean(v.clearProposedStart),
      p_clear_expires_at: Boolean(v.clearExpiresAt) };
  }
  const CLEARABLE = [
    ["message", "clearMessage", "Clear the message note",
     "پیغام نوٹ ختم کریں"],
    ["proposed_start", "clearProposedStart", "Clear the proposed start",
     "تجویز کردہ آغاز ختم کریں"],
    ["expires_at", "clearExpiresAt", "Clear the quote expiry",
     "پیشکش کی میعاد ختم کریں"]];
  function clearFieldsHtml(offer) {
    const boxes = CLEARABLE.filter(([col]) => offer?.[col])
      .map(([, name, en, ur]) =>
        `<label class="check"><input type="checkbox" name="${name}"> `
        + `<span>${esc(tt(en, ur))}</span></label>`);
    return boxes.length
      ? `<span data-p32-clear style="display:flex;gap:10px;flex-wrap:wrap">`
        + boxes.join("") + `</span>` : "";
  }
  function versionNoteHtml(version, kind) {
    const en = kind === "accept"
      ? `You are accepting offer version ${version}. If the tutor `
        + `changes the terms first, this will be refused so you can `
        + `review the new terms. No payment is taken; payments stay OFF.`
      : `Revising offer version ${version}; saving creates a new `
        + `version and the old one stays in history.`;
    const ur = kind === "accept"
      ? `آپ پیشکش کا ورژن ${version} قبول کر رہے ہیں۔ اگر استاد پہلے شرائط بدل دے تو یہ رک جائے گا تاکہ آپ نئی شرائط دیکھ سکیں۔ کوئی ادائیگی نہیں لی جاتی؛ ادائیگیاں بند ہیں۔`
      : `پیشکش ورژن ${version} بدلا جا رہا ہے؛ محفوظ کرنے سے نیا ورژن بنے گا اور پرانا تاریخ میں رہے گا۔`;
    return `<p class="fn-meta" data-p32-note>${esc(tt(en, ur))}</p>`;
  }
  const staleNote = () => tt(
    "The offer changed while this page was open, so nothing was "
    + "submitted. The current version is now shown — please review "
    + "the current terms and submit again.",
    "یہ صفحہ کھلا تھا تو پیشکش بدل گئی، اس لیے کچھ جمع نہیں ہوا۔ اب موجودہ ورژن دکھایا گیا ہے — موجودہ شرائط دیکھ کر دوبارہ جمع کریں۔");

  /* ---- DOM wiring ---- */
  async function fetchOffer(id) {
    return unwrap(await db().from("tuvio_offers")
      .select("id,current_version,message,proposed_start,expires_at,status")
      .eq("id", id).maybeSingle());
  }
  function setNote(form, html) {
    let host = form.querySelector("[data-p32-status]");
    if (!host) {
      host = document.createElement("div");
      host.dataset.p32Status = "1";
      host.setAttribute("aria-live", "polite");
      form.appendChild(host);
    }
    host.innerHTML = html;
  }
  async function stamp(form, kind) {
    form.dataset.p32stamped = "1";
    try {
      const offer = await fetchOffer(form.dataset[kind]);
      if (!offer) return;
      form.dataset.p32version = String(offer.current_version);
      form.dataset.p32kind = kind;
      const note = document.createElement("div");
      note.innerHTML = versionNoteHtml(offer.current_version, kind)
        + (kind === "revise" ? clearFieldsHtml(offer) : "");
      form.appendChild(note);
    } catch (e) { /* leave legacy handler in place on fetch failure */ 
      delete form.dataset.p32stamped;
    }
  }
  async function restamp(form) {
    const offer = await fetchOffer(form.dataset[form.dataset.p32kind]);
    if (!offer) return;
    form.dataset.p32version = String(offer.current_version);
    const note = form.querySelector("[data-p32-note]");
    if (note) note.outerHTML = versionNoteHtml(
      offer.current_version, form.dataset.p32kind);
  }
  async function onSubmit(form) {
    const kind = form.dataset.p32kind;
    const version = form.dataset.p32version;
    if (!version) return false; // not stamped: legacy handler proceeds
    try {
      if (kind === "accept") {
        const starts = form.querySelector('[name="starts"]')?.value;
        const minutes = form.querySelector('[name="lessonMinutes"]')?.value;
        await rpc("tuvio_accept_offer_version", acceptArgs(
          form.dataset.accept, version,
          new Date(starts).toISOString(), minutes));
        setNote(form, `<p class="note">${esc(tt(
          "Offer accepted at the current version. The lesson is booked; no payment was taken.",
          "پیشکش موجودہ ورژن پر قبول ہو گئی۔ سبق طے ہو گیا؛ کوئی ادائیگی نہیں لی گئی۔"))}</p>`);
        if (typeof location !== "undefined") location.hash = "#/bookings";
      } else {
        const row = await rpc("tuvio_revise_offer", reviseArgs(
          form.dataset.revise, version, {
            rate: form.querySelector('[name="rate"]')?.value,
            minutes: form.querySelector('[name="minutes"]')?.value,
            clearMessage: form.querySelector('[name="clearMessage"]')?.checked,
            clearProposedStart:
              form.querySelector('[name="clearProposedStart"]')?.checked,
            clearExpiresAt:
              form.querySelector('[name="clearExpiresAt"]')?.checked }));
        form.dataset.p32version = String(row?.current_version ?? version);
        form.querySelectorAll("[data-p32-clear] input")
          .forEach((c) => { c.checked = false; });
        const note = form.querySelector("[data-p32-note]");
        if (note) note.outerHTML = versionNoteHtml(
          form.dataset.p32version, "revise");
        setNote(form, `<p class="note">${esc(tt(
          "Offer revised. A new version was saved; cleared fields are empty in the new version.",
          "پیشکش بدل گئی۔ نیا ورژن محفوظ ہو گیا؛ ختم کیے گئے خانے نئے ورژن میں خالی ہیں۔"))}</p>`);
      }
    } catch (e) {
      if (isStaleError(e)) {
        try { await restamp(form); } catch (_) { /* keep old stamp */ }
        setNote(form, `<p class="note amber" role="alert">${esc(staleNote())}</p>`);
      } else {
        setNote(form, `<p class="note amber" role="alert"><b>${esc(tt(
          "That did not work.", "یہ کام نہیں ہوا۔"))}</b> `
          + `${esc(e?.message || String(e || ""))}</p>`);
      }
    }
    return true;
  }
  function scan() {
    if (typeof document === "undefined" || !db()) return;
    document.querySelectorAll("form[data-accept]").forEach((f) => {
      if (isLegacyForm(f.dataset, "accept")) stamp(f, "accept");
    });
    document.querySelectorAll("form[data-revise]").forEach((f) => {
      if (isLegacyForm(f.dataset, "revise")) stamp(f, "revise");
    });
  }
  if (typeof document !== "undefined"
      && typeof document.addEventListener === "function") {
    // Capture phase at document: runs before the legacy form-level
    // submit handlers, so a stamped form never reaches the
    // unversioned path.
    document.addEventListener("submit", (e) => {
      const form = e.target;
      if (!form?.dataset?.p32version) return;
      e.preventDefault();
      e.stopPropagation();
      onSubmit(form);
    }, true);
    if (typeof MutationObserver !== "undefined" && document.body) {
      new MutationObserver(() => {
        clearTimeout(window.__p32aT);
        window.__p32aT = setTimeout(scan, 160);
      }).observe(document.body, { childList: true, subtree: true });
    }
    setTimeout(scan, 350); setTimeout(scan, 1400);
  }
  const api = { isLegacyForm, isStaleError, acceptArgs, reviseArgs,
    clearFieldsHtml, versionNoteHtml, staleNote, scan,
    rpcs: ["tuvio_accept_offer_version", "tuvio_revise_offer"],
    routes: [] };
  if (typeof window !== "undefined") window.LerestaPhase32A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
