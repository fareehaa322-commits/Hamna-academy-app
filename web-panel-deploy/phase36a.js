"use strict";
/* Phase 36A (2026-12-18): course slug redirects + interest form
   on the clean course detail (migration 0111), route
   /course/<slug>. Loads AFTER phase35a/phase35b (coordinator
   wires it last, README-patch) and wraps afterRender outermost:
   a /course/<slug> path is rendered here (phase35a's detail
   renderer is reused for cover/subjects/classes/seats), every
   other page falls through to the previous wrapper unchanged.
   Old slug: tuvio_course_detail_by_slug resolves the previous
   clean URL server-side (same approved + employer-market gate;
   staff preview of their own course) and returns
   redirected/canonical_slug/course_url; this file then
   replaceState()s the address bar to the canonical URL — no
   reload, no re-render, and a canonical equal to the requested
   slug (or an invalid/non-/course/ URL) never replaces, so no
   redirect loop is possible. The express-interest /
   enroll-request form now lives ON the clean detail instead of
   only linking to /courses?course=<id>: it reuses the existing
   record-only tuvio_course_interest_request RPC with the same
   guardian child + consent rule, shows the learner's own
   request for this course (withdraw / checkout), and checkout
   still refuses payments_disabled server-side. Payments /
   home-tuition / verification-fee stay OFF; price record-only.
   Quran is a subject like Maths/English; HAMNA separate. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g,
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
  const offNote = () => `<p class="note">${esc(tt(
    "Courses are online only — home tuition is OFF. Payments are OFF: prices are shown for information only, expressing interest or requesting enrollment takes no money, and checkout is switched off.",
    "کورسز صرف آن لائن ہیں — گھر ٹیوشن بند ہے۔ ادائیگیاں بند ہیں: قیمتیں صرف معلومات کے لیے ہیں، دلچسپی یا داخلہ درخواست پر کوئی رقم نہیں لی جاتی۔"))}</p>`;

  /* /course/<slug> (optional trailing slash) -> slug, else null.
     Mirrors the server slug format; anything else is not ours. */
  function slugFromPath(pathname) {
    const m = String(pathname || "")
      .match(/^\/course\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
    if (!m || m[1].length < 3 || m[1].length > 80) return null;
    return m[1];
  }
  const validSlug = (s) => typeof s === "string"
    && s.length >= 3 && s.length <= 80
    && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s);

  /* Redirect decision (pure, node-testable). Only a server
     payload that says redirected (or whose canonical slug
     differs from the requested one) AND whose canonical slug
     is a valid slug different from the requested slug yields a
     replace target, always rebuilt as /course/<canonical> —
     a payload URL is never trusted as-is, so no open redirect
     and no loop (canonical == requested -> no replace). */
  function redirectDecision(data, requestedSlug) {
    const canonical = data?.canonical_slug || data?.course?.slug || null;
    const flagged = data?.redirected === true
      || data?.slug_redirect === true;
    if (!validSlug(canonical) || !validSlug(requestedSlug)) return null;
    if (canonical === requestedSlug) return null;
    if (!flagged && canonical === (data?.requested_slug || requestedSlug)
        && data?.requested_slug) return null;
    if (!flagged && !data?.requested_slug) return null;
    const canonicalUrl = "/course/" + canonical;
    return { redirected: true, requestedSlug,
      canonicalSlug: canonical, canonicalUrl,
      replaceUrl: canonicalUrl };
  }
  let lastReplaced = null;
  /* Replace the address bar with the canonical URL. No reload,
     no render call; query + hash are preserved. Returns true
     only when a replace actually happened. */
  function applyCanonicalReplace(data, requestedSlug, loc, hist) {
    const d = redirectDecision(data, requestedSlug);
    if (!d) return false;
    const L = loc || (typeof location !== "undefined" ? location : null);
    const H = hist || (typeof history !== "undefined" ? history : null);
    if (!L || !H || typeof H.replaceState !== "function") return false;
    if (L.pathname === d.canonicalUrl) return false;
    const target = d.canonicalUrl + (L.search || "") + (L.hash || "");
    if (lastReplaced === target) return false;
    H.replaceState(null, "", target);
    lastReplaced = target;
    return true;
  }
  function redirectedNoteHtml(data, requestedSlug) {
    const d = redirectDecision(data, requestedSlug);
    if (!d) return "";
    return `<p class="note" data-p36a-redirected>${esc(tt(
      "This course has a new clean URL — you were redirected from",
      "اس کورس کا نیا صاف لنک ہے — آپ یہاں سے منتقل ہوئے"))}
      /course/${esc(d.requestedSlug)} ${esc(tt("to", "سے"))}
      <a href="${esc(d.canonicalUrl)}">${esc(d.canonicalUrl)}</a>.
      ${esc(tt("The old link keeps working and points here.",
        "پرانا لنک چلتا رہے گا اور یہیں لائے گا۔"))}</p>`;
  }

  const statusLabel = (s) => ({
    requested: tt("Requested", "درخواست بھیجی گئی"),
    acknowledged: tt("Acknowledged", "تسلیم شدہ"),
    declined: tt("Declined", "انکار"),
    withdrawn: tt("Withdrawn", "واپس لی گئی"),
  }[s] || s || "");

  /* Client mirror of the server consent rule (display guard
     only; tuvio_course_interest_request is authoritative):
     a child request needs the guardian consent tick. */
  function validateInterest(input) {
    if (input?.childId && !input?.consent)
      return tt("Please tick the guardian consent box to request for your child.",
        "بچے کے لیے درخواست پر سرپرست اجازت والا خانہ منتخب کریں۔");
    return null;
  }

  /* Interest / enroll-request form for the clean detail (pure
     renderer). Same fields and consent rule as the existing
     /courses?course=<id> form (phase30b): optional child select
     + guardian consent, optional message, two record-only
     kinds. Staff preview and non-approved courses get an
     honest note instead of a form the server would refuse;
     signed-out visitors get a sign-in note. */
  function interestFormHtml(course, opts) {
    const o = opts || {};
    const c = course || {};
    if (o.staffView || (c.status && c.status !== "approved")) {
      return `<div class="card" data-p36a-interest><h3>${esc(tt(
        "Interested in this course?", "اس کورس میں دلچسپی؟"))}</h3>
        <p class="note">${esc(tt(
          "Staff preview — learners can express interest here once an admin approves this course. Nothing is charged while payments are OFF.",
          "عملے کا منظر — ایڈمن منظوری کے بعد سیکھنے والے یہاں دلچسپی ظاہر کر سکیں گے۔ ادائیگی بند ہونے تک کوئی چارج نہیں۔"))}</p></div>`;
    }
    if (!o.user) {
      return `<div class="card" data-p36a-interest><h3>${esc(tt(
        "Interested in this course?", "اس کورس میں دلچسپی؟"))}</h3>
        <p class="note"><a href="/login">${esc(tt("Sign in", "سائن ان"))}</a> ${esc(tt(
          "to express interest or request enrollment on this page. Record-only — no money is taken while payments are OFF.",
          "تاکہ اسی صفحے پر دلچسپی یا داخلہ درخواست بھیج سکیں۔ صرف ریکارڈ — ادائیگی بند ہونے تک رقم نہیں لی جاتی۔"))}</p></div>`;
    }
    if (o.role && !["learner", "guardian"].includes(o.role)) {
      return `<div class="card" data-p36a-interest><h3>${esc(tt(
        "Interested in this course?", "اس کورس میں دلچسپی؟"))}</h3>
        <p class="note">${esc(tt(
          "Only learner or guardian accounts can express interest or request enrollment.",
          "صرف سیکھنے والے یا سرپرست اکاؤنٹ دلچسپی یا داخلہ درخواست بھیج سکتے ہیں۔"))}</p></div>`;
    }
    const kids = o.kids || [];
    return `<div class="card" data-p36a-interest><h3>${esc(tt(
      "Interested in this course?", "اس کورس میں دلچسپی؟"))}</h3>
      <p class="fn-meta">${esc(tt(
        "Record-only: the institute is notified inside Leresta. No contact details are shared and no money is taken while payments are OFF.",
        "صرف ریکارڈ: ادارے کو Leresta کے اندر اطلاع ملتی ہے۔ رابطہ تفصیلات نہیں دی جاتیں اور ادائیگی بند ہونے تک رقم نہیں لی جاتی۔"))}</p>
      ${kids.length ? `<label>${esc(tt("For", "برائے"))} <select data-p36a-child>
        <option value="">${esc(tt("Myself", "میرے لیے"))}</option>
        ${kids.map((k) => `<option value="${esc(k.id)}">${esc(k.first_name || "")}</option>`).join("")}
        </select></label>
        <label><input type="checkbox" data-p36a-consent> ${esc(tt(
          "I am this child's guardian and I consent to this request.",
          "میں اس بچے کا سرپرست ہوں اور اس درخواست کی اجازت دیتا ہوں۔"))}</label>` : ""}
      <label>${esc(tt("Message (optional)", "پیغام (اختیاری)"))}
        <textarea data-p36a-message maxlength="1000"></textarea></label>
      <p><button type="button" class="btn btn-primary btn-sm" data-p36a-kind="interest">${esc(tt("Express interest", "دلچسپی ظاہر کریں"))}</button>
      <button type="button" class="btn btn-ghost btn-sm" data-p36a-kind="enroll_request">${esc(tt("Request enrollment", "داخلہ درخواست"))}</button>
      <a class="btn btn-ghost btn-sm" href="/courses">${esc(tt(
        "All courses", "تمام کورسز"))}</a></p>
      <div data-p36a-status aria-live="polite"></div>
      <div data-p36a-mine></div></div>`;
  }

  /* The learner's own request(s) for this course, with the
     same withdraw / checkout actions as phase30b. Checkout is
     expected to refuse payments_disabled while payments are
     OFF; the refusal is shown honestly, nothing is charged. */
  function myInterestHtml(i) {
    const live = ["requested", "acknowledged"].includes(i?.status);
    return `<div class="list-card" data-p36a-my-interest="${esc(i?.id || "")}">
      <p class="fn-meta">${esc(i?.kind === "enroll_request"
        ? tt("Enroll request", "داخلہ درخواست")
        : tt("Express interest", "دلچسپی"))}
        ${i?.child_first_name ? " · " + esc(tt("for", "برائے"))
          + " " + esc(i.child_first_name) : ""}
        · <b>${esc(statusLabel(i?.status))}</b></p>
      ${i?.message ? `<p>${esc(i.message)}</p>` : ""}
      ${i?.decision_note ? `<p class="fn-meta">${esc(tt(
        "Institute note", "ادارے کا نوٹ"))}: ${esc(i.decision_note)}</p>` : ""}
      <p class="fn-meta">${esc(tt("Nothing charged — payments are OFF.",
        "کوئی چارج نہیں — ادائیگیاں بند ہیں۔"))}</p>
      ${live ? `<p>
        <button type="button" class="btn btn-ghost btn-sm" data-p36a-withdraw="${esc(i.id)}">${esc(tt("Withdraw request", "درخواست واپس لیں"))}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-p36a-checkout="${esc(i.id)}">${esc(tt("Pay / checkout", "ادائیگی"))}</button></p>` : ""}
    </div>`;
  }
  function myInterestsHtml(rows, courseId) {
    const mine = (rows || []).filter((i) => i && i.course_id === courseId);
    if (!mine.length) return "";
    return `<h4 style="margin-top:16px">${esc(tt(
      "My request for this course", "اس کورس کے لیے میری درخواست"))}</h4>`
      + mine.map(myInterestHtml).join("");
  }

  function fallbackDetailHtml(data) {
    const c = data?.course || {};
    return `<div class="list-card"><h2>${esc(c.title || "")}</h2>
      <p class="fn-meta">${esc(c.institute_name || "")}
      · ${esc((c.subject_names || []).join(", "))}</p>
      ${c.description ? `<p>${esc(c.description)}</p>` : ""}</div>`;
  }

  /* Clean detail = phase35a detail (cover, subjects, linked
     classes, seats) with its /courses?course=<id> interest CTA
     replaced by the on-page form, plus the redirect note when
     an old slug was used. Pure given opts.baseHtml / opts. */
  function detailWithInterestHtml(data, opts) {
    const o = opts || {};
    const p35a = typeof window !== "undefined"
      ? window.LerestaPhase35A : null;
    let base = o.baseHtml
      || (p35a?.detailHtml ? p35a.detailHtml(data) : fallbackDetailHtml(data));
    const form = interestFormHtml(data?.course || {}, {
      user: o.user, role: o.role, kids: o.kids,
      staffView: !!data?.staff_view });
    const cta = /<a[^>]*href="\/courses\?course=[^"]*"[^>]*>[\s\S]*?<\/a>/;
    base = cta.test(base) ? base.replace(cta, form) : base + form;
    return redirectedNoteHtml(data, o.requestedSlug) + base;
  }

  /* Institute media panel correction: phase35a copy says the
     old link stops working; since 0111 it redirects. Additive
     note only, phase35a.js itself is not edited. */
  function redirectNoteHtml() {
    return `<p class="note" data-p36a-redirect-note>${esc(tt(
      "Clean-URL redirects are on: changing a slug records the old link, which keeps working and redirects to the new /course/<slug> address. An old slug cannot be taken by another course; reclaiming your own old slug is allowed.",
      "صاف لنک ری ڈائریکٹ فعال ہے: slug بدلنے پر پرانا لنک درج ہو جاتا ہے، چلتا رہتا ہے اور نئے /course/<slug> پتے پر لے جاتا ہے۔ پرانا slug کوئی اور کورس نہیں لے سکتا؛ اپنا پرانا slug واپس لینا جائز ہے۔"))}</p>`;
  }
  function injectRedirectNote(root) {
    if (!root || typeof root.querySelector !== "function") return false;
    const panel = root.querySelector("[data-p35a-media-panel]");
    if (!panel || panel.querySelector?.("[data-p36a-redirect-note]"))
      return false;
    if (typeof document === "undefined") return false;
    const holder = document.createElement("div");
    holder.innerHTML = redirectNoteHtml();
    panel.appendChild(holder.firstElementChild);
    return true;
  }

  async function mountMine(box, courseId) {
    const holder = box?.querySelector?.("[data-p36a-mine]");
    if (!holder || !state().user) return;
    try {
      const data = await rpc("tuvio_my_course_interests");
      holder.innerHTML = myInterestsHtml(data?.interests || [], courseId);
      const status = box.querySelector("[data-p36a-status]");
      holder.querySelectorAll("[data-p36a-withdraw]").forEach((b) =>
        b.addEventListener("click", async () => {
          b.disabled = true;
          try {
            await rpc("tuvio_course_interest_withdraw",
              { p_interest_id: b.dataset.p36aWithdraw });
            await mountMine(box, courseId);
          } catch (e) {
            if (status) status.innerHTML = errHtml(e);
            b.disabled = false;
          }
        }));
      holder.querySelectorAll("[data-p36a-checkout]").forEach((b) =>
        b.addEventListener("click", async () => {
          b.disabled = true;
          try {
            await rpc("tuvio_course_checkout",
              { p_interest_id: b.dataset.p36aCheckout });
          } catch (e) { if (status) status.innerHTML = errHtml(e); }
          b.disabled = false;
        }));
    } catch (e) { holder.innerHTML = ""; }
  }

  function wireInterest(box, course) {
    box.querySelectorAll("[data-p36a-kind]").forEach((b) =>
      b.addEventListener("click", async () => {
        const status = box.querySelector("[data-p36a-status]");
        const childId = box.querySelector("[data-p36a-child]")?.value || null;
        const consent = !!box.querySelector("[data-p36a-consent]")?.checked;
        const invalid = validateInterest({ childId, consent });
        if (invalid) {
          if (status) status.innerHTML =
            `<p class="note amber" role="alert">${esc(invalid)}</p>`;
          return;
        }
        b.disabled = true;
        try {
          const r = await rpc("tuvio_course_interest_request", {
            p_course_id: course.id, p_kind: b.dataset.p36aKind,
            p_child_id: childId,
            p_message: box.querySelector("[data-p36a-message]")?.value || null,
            p_consent: consent });
          if (status) status.innerHTML = `<p class="note">${esc(tt(
            "Request recorded — the institute has been notified. Nothing was charged.",
            "درخواست درج ہو گئی — ادارے کو اطلاع مل گئی۔ کوئی چارج نہیں ہوا۔"))} (${esc(statusLabel(r.status))})</p>`;
          await mountMine(box, course.id);
        } catch (e) { if (status) status.innerHTML = errHtml(e); }
        b.disabled = false;
      }));
  }

  async function mountCourseDetail(main, slug) {
    main.innerHTML = `<section class="page-head"><div class="wrap">
      <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp;
      <a href="/courses">${esc(tt("Courses", "کورسز"))}</a></p>
      <h1>${esc(tt("Course", "کورس"))}</h1></div></section>
      <section class="section"><div class="wrap">${offNote()}
      <div id="p36a-detail" aria-live="polite"><p class="lead">${esc(tt(
        "Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    const box = main.querySelector("#p36a-detail");
    let data;
    try {
      data = await rpc("tuvio_course_detail_by_slug", { p_slug: slug });
    } catch (e) {
      box.innerHTML = `<p class="note amber">${esc(tt(
        "This course is not available. It may not be approved yet, or the link is wrong.",
        "یہ کورس دستیاب نہیں۔ شاید ابھی منظور نہیں ہوا، یا لنک غلط ہے۔"))}</p>
        <p><a href="/courses">← ${esc(tt("All courses", "تمام کورسز"))}</a></p>`;
      return;
    }
    /* Old slug -> canonical URL in the address bar, no reload
       and no re-render (this render already shows the course). */
    applyCanonicalReplace(data, slug);
    let kids = [];
    if (state().user && role() === "guardian") {
      kids = await rpc("tuvio_my_children").catch(() => []);
      if (!Array.isArray(kids)) kids = kids?.children || [];
    }
    box.innerHTML = detailWithInterestHtml(data, {
      requestedSlug: slug, user: state().user, role: role(), kids });
    if (typeof document !== "undefined" && data?.course?.title) {
      document.title = data.course.title + " | Leresta";
      const rm = document.querySelector('meta[name="robots"]');
      if (rm) rm.setAttribute("content", "noindex,nofollow");
    }
    if (data?.course?.id) {
      wireInterest(box, data.course);
      await mountMine(box, data.course.id);
    }
  }

  /* Wrap outermost (after phase35a/35b): clean course detail is
     rendered here; other pages use the previous wrapper, with
     the redirect note added on /institute/courses. */
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p36aWrapped) {
    window.TuvioFunctional.__p36aWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      const slug = slugFromPath(location.pathname);
      if (slug) {
        const main = document.querySelector("#main");
        if (main) {
          try { await mountCourseDetail(main, slug); }
          catch (e) { main.innerHTML = errHtml(e); }
          return;
        }
      }
      await origAfter(page);
      try {
        if (page === "institute/courses")
          injectRedirectNote(document.querySelector("#fn-main"));
      } catch (e) { /* additive; page already rendered */ }
    };
    if (typeof render === "function"
        && slugFromPath(location.pathname)) {
      render(false);
    }
  }
  const api = { slugFromPath, validSlug, redirectDecision,
    applyCanonicalReplace, redirectedNoteHtml, validateInterest,
    interestFormHtml, myInterestHtml, myInterestsHtml,
    detailWithInterestHtml, fallbackDetailHtml, redirectNoteHtml,
    injectRedirectNote, statusLabel,
    routes: ["course/<slug>", "institute/courses"],
    rpcs: ["tuvio_course_detail_by_slug",
      "tuvio_course_interest_request", "tuvio_my_course_interests",
      "tuvio_course_interest_withdraw", "tuvio_course_checkout",
      "tuvio_my_children"] };
  if (typeof window !== "undefined") window.LerestaPhase36A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
