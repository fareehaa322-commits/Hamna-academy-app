"use strict";
/* Phase 32B (2026-12-17): course <-> group-class linking
   (migration 0104), audit rows 23/27/128 remainder. Loads AFTER
   phase30b.js (coordinator wires it, README-patch): it appends a
   "Linked group classes" section to the /courses?course=<id>
   detail (schedule + seats remaining, aggregates only — no
   roster/PII) and a link-management panel to /institute/courses
   (owner/manager links an own approved course to an own group
   class; cross-tenant is refused server-side). Enrollment is the
   existing group-class flow (tuvio_class_enroll_request);
   payments/home-tuition/verification-fee stay OFF and checkout
   surfaces the server payments_disabled refusal. Quran is a
   subject like Maths/English; HAMNA separate/unlinked. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;",
              "'": "&#39;" }[c]));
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
  const okHtml = (m) => `<p class="note" role="status"><b>${esc(m)}</b></p>`;
  const DAYS = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dayLabel = (d) => ({
    1: tt("Mon", "پیر"), 2: tt("Tue", "منگل"), 3: tt("Wed", "بدھ"),
    4: tt("Thu", "جمعرات"), 5: tt("Fri", "جمعہ"), 6: tt("Sat", "ہفتہ"),
    7: tt("Sun", "اتوار") }[d] || DAYS[d] || d);
  const classStatusLabel = (s) => ({
    draft: tt("Draft", "مسودہ"), open: tt("Open", "کھلا"),
    closed: tt("Closed", "بند"), cancelled: tt("Cancelled", "منسوخ"),
    archived: tt("Archived", "محفوظ شدہ") }[s] || s || "");
  const courseStatusLabel = (s) => ({
    draft: tt("Draft", "مسودہ"), pending: tt("Pending review", "جائزہ زیر التواء"),
    approved: tt("Approved", "منظور شدہ"), rejected: tt("Rejected", "مسترد"),
    suspended: tt("Suspended", "معطل") }[s] || s || "");

  function scheduleText(c) {
    const days = (c.weekdays || []).map(dayLabel).join(", ");
    return `${days} · ${c.start_time || ""} (${c.timezone || ""}) · `
      + `${c.duration_minutes || ""} ${tt("minutes", "منٹ")}`
      + (c.starts_on ? ` · ${tt("starts", "آغاز")} ${c.starts_on}` : "")
      + (c.ends_on ? ` · ${tt("ends", "اختتام")} ${c.ends_on}` : "");
  }
  function seatsText(c) {
    const left = c.seats_remaining;
    if (left === null || left === undefined) return "";
    if (left > 0) return `${left} ${tt("seat(s) remaining", "نشستیں باقی")} `
      + `(${tt("capacity", "گنجائش")} ${c.capacity}, `
      + `${tt("enrolled", "داخل")} ${c.enrolled_count ?? 0})`;
    return `${tt("Full — new approvals join the waitlist", "بھرا ہوا — نئی منظوری انتظار کی فہرست میں جائے گی")} `
      + `(${tt("capacity", "گنجائش")} ${c.capacity}, `
      + `${tt("enrolled", "داخل")} ${c.enrolled_count ?? 0}`
      + `${c.waitlist_count ? `, ${tt("waitlisted", "انتظار")} ${c.waitlist_count}` : ""})`;
  }

  /* Pure renderers (node-testable). opts: {enroll, checkout, staff,
     unlink, courseId}. No roster/learner/contact fields exist in
     the payload, so none can render. */
  function linkedClassHtml(c, opts) {
    opts = opts || {};
    return `<div class="list-card"><h4>${esc(c.title)} `
      + `<span class="badge">${esc(classStatusLabel(c.status))}</span></h4>
      <p class="fn-meta">${esc(c.subject_name || c.subject_slug || "")}`
      + `${c.level ? " · " + esc(c.level) : ""}`
      + `${c.tutor_name ? " · " + esc(tt("Tutor", "استاد")) + ": " + esc(c.tutor_name) : ""}`
      + ` · ${esc(tt("Online group class", "آن لائن گروپ کلاس"))}</p>
      <p>${esc(scheduleText(c))}</p>
      <p><b>${esc(seatsText(c))}</b></p>
      ${opts.staff && c.subject_matches_course === false
        ? `<p class="fn-meta">${esc(tt(
            "Note: this class subject is not one of the course subjects.",
            "نوٹ: اس کلاس کا مضمون کورس کے مضامین میں شامل نہیں۔"))}</p>` : ""}
      ${opts.enroll && c.enrollment_open ? `<p>
        <button type="button" class="btn btn-primary btn-sm" data-p32b-enroll="${esc(c.class_id)}">${esc(tt(
          "Request a seat", "نشست کی درخواست"))}</button>
        ${opts.checkout ? `<button type="button" class="btn btn-ghost btn-sm" data-p32b-checkout="${esc(c.class_id)}">${esc(tt(
          "Pay / checkout", "ادائیگی"))}</button>` : ""}</p>` : ""}
      ${opts.unlink ? `<p><button type="button" class="btn btn-ghost btn-sm" `
        + `data-p32b-unlink="${esc(c.class_id)}" data-p32b-course="${esc(opts.courseId || c.course_id || "")}">${esc(tt(
          "Unlink from course", "کورس سے الگ کریں"))}</button></p>` : ""}
    </div>`;
  }
  function linkedClassesHtml(data, opts) {
    opts = opts || {};
    const rows = data?.linked_classes || [];
    const head = `<h3 style="margin-top:24px">${esc(tt(
      "Linked group classes", "منسلک گروپ کلاسیں"))}</h3>
      <p class="fn-meta">${esc(tt(
        "This course runs as the group class(es) below. Seat counts are live (capacity minus enrolled); the class roster is private and never shown. Requesting a seat is free — payments are OFF and nothing is charged.",
        "یہ کورس نیچے دی گئی گروپ کلاس(وں) میں چلتا ہے۔ نشستوں کی تعداد براہ راست ہے؛ کلاس کی فہرست نجی ہے اور کبھی نہیں دکھائی جاتی۔ نشست کی درخواست مفت ہے — ادائیگیاں بند ہیں۔"))}</p>`;
    if (!rows.length) return head + `<p class="note">${esc(tt(
      "No open group class is linked to this course yet. You can still express interest above and the institute will reply inside Leresta.",
      "ابھی اس کورس سے کوئی کھلی گروپ کلاس منسلک نہیں۔ اوپر دلچسپی ظاہر کریں، ادارہ Leresta کے اندر جواب دے گا۔"))}</p>`;
    return head + rows.map((c) => linkedClassHtml(c, opts)).join("");
  }
  function linkRowHtml(l, canLink) {
    return `<div class="list-card"><h4>${esc(l.course_title || "")} `
      + `<span class="badge">${esc(courseStatusLabel(l.course_status))}</span></h4>
      <p class="fn-meta">→ ${esc(l.title)} · ${esc(classStatusLabel(l.status))}`
      + ` · ${esc(scheduleText(l))}</p>
      <p><b>${esc(seatsText(l))}</b></p>
      ${canLink ? `<p><button type="button" class="btn btn-ghost btn-sm" `
        + `data-p32b-unlink="${esc(l.class_id)}" data-p32b-course="${esc(l.course_id)}">${esc(tt(
          "Unlink", "الگ کریں"))}</button></p>` : ""}
    </div>`;
  }
  function linkPanelHtml(ctx) {
    const courses = (ctx.courses || []).filter((c) => c.status === "approved");
    const classes = (ctx.classes || []).filter(
      (c) => ["draft", "open", "closed"].includes(c.status));
    const links = ctx.links || [];
    return `<div class="card" id="p32b-panel"><h3>${esc(tt(
      "Link courses to group classes", "کورسز کو گروپ کلاسوں سے منسلک کریں"))}</h3>
      <p class="fn-meta">${esc(tt(
        "Only this institute's owner/manager can link. The course must be approved and the group class must belong to this same institute — cross-institute linking is refused. Learners then see the class schedule and seats remaining on the course page and request a seat through the normal group-class flow. Payments stay OFF.",
        "صرف اس ادارے کا مالک/مینیجر منسلک کر سکتا ہے۔ کورس منظور شدہ ہو اور گروپ کلاس اسی ادارے کی ہو۔ ادائیگیاں بند رہیں گی۔"))}</p>
      ${ctx.contexts && ctx.contexts.length > 1 ? `<p><label>${esc(tt("Institute", "ادارہ"))}
        <select data-p32b-org>${ctx.contexts.map((c) =>
          `<option value="${esc(c.institute_id)}"${c.institute_id === ctx.instituteId ? " selected" : ""}>${esc(c.name)} — ${esc(c.role || "")}</option>`).join("")}
        </select></label></p>` : ""}
      ${ctx.canLink ? `
      <label>${esc(tt("Approved course", "منظور شدہ کورس"))}
        <select data-p32b-course-select>${courses.length
          ? courses.map((c) => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join("")
          : `<option value="">${esc(tt("No approved course yet", "ابھی کوئی منظور شدہ کورس نہیں"))}</option>`}
        </select></label>
      <label>${esc(tt("Group class (this institute)", "گروپ کلاس (یہی ادارہ)"))}
        <select data-p32b-class-select>${classes.length
          ? classes.map((c) => `<option value="${esc(c.id)}">${esc(c.title)} — ${esc(classStatusLabel(c.status))} · ${esc(scheduleText(c))}</option>`).join("")
          : `<option value="">${esc(tt("No group class yet — create one under Institute classes", "ابھی کوئی گروپ کلاس نہیں — ادارے کی کلاسوں میں بنائیں"))}</option>`}
        </select></label>
      <p><button type="button" class="btn btn-primary btn-sm" data-p32b-link `
        + `${courses.length && classes.length ? "" : "disabled"}>${esc(tt(
          "Link course to class", "کورس کو کلاس سے منسلک کریں"))}</button></p>`
      : `<p class="note">${esc(tt(
          "You can see the links, but only the institute owner/manager can change them.",
          "آپ لنک دیکھ سکتے ہیں، مگر صرف مالک/مینیجر انہیں بدل سکتا ہے۔"))}</p>`}
      <div data-p32b-status aria-live="polite"></div>
      <h4 style="margin-top:16px">${esc(tt("Current links", "موجودہ لنک"))}</h4>
      ${links.length ? links.map((l) => linkRowHtml(l, ctx.canLink)).join("")
        : `<p class="note">${esc(tt("No course is linked to a group class yet.",
            "ابھی کوئی کورس گروپ کلاس سے منسلک نہیں۔"))}</p>`}
    </div>`;
  }

  /* ---------- course detail section ---------- */
  async function mountDetailLinked(el, courseId) {
    if (!el || el.querySelector("#p32b-linked")) return;
    const box = document.createElement("div");
    box.id = "p32b-linked";
    el.appendChild(box);
    let data;
    try {
      data = await rpc("tuvio_course_linked_classes", { p_course_id: courseId });
    } catch (e) { box.innerHTML = ""; return; }
    const canEnroll = !!state().user
      && ["learner", "guardian"].includes(role());
    let kids = [];
    if (canEnroll && role() === "guardian") {
      kids = await rpc("tuvio_my_children").catch(() => []);
      if (!Array.isArray(kids)) kids = kids?.children || [];
    }
    box.innerHTML = linkedClassesHtml(data, {
      enroll: canEnroll, checkout: canEnroll, staff: data.staff_view })
      + (canEnroll && kids.length ? `<p><label>${esc(tt("Enroll", "داخلہ"))}
          <select data-p32b-child><option value="">${esc(tt("Myself", "میرے لیے"))}</option>
          ${kids.map((k) => `<option value="${esc(k.id)}">${esc(k.first_name || "")}</option>`).join("")}
          </select></label>
          <label><input type="checkbox" data-p32b-consent> ${esc(tt(
            "I am this child's guardian and I consent to this enrollment.",
            "میں اس بچے کا سرپرست ہوں اور اس داخلے کی اجازت دیتا ہوں۔"))}</label></p>` : "")
      + (!state().user && (data.linked_classes || []).length
          ? `<p class="note"><a href="/login">${esc(tt("Sign in", "سائن ان"))}</a> ${esc(tt(
              "as a learner or guardian to request a seat.",
              "طالب علم یا سرپرست کے طور پر نشست مانگنے کے لیے۔"))}</p>` : "")
      + `<div data-p32b-status aria-live="polite"></div>`;
    const status = box.querySelector("[data-p32b-status]");
    box.querySelectorAll("[data-p32b-enroll]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          const e = await rpc("tuvio_class_enroll_request", {
            p_class_id: b.dataset.p32bEnroll,
            p_child_id: box.querySelector("[data-p32b-child]")?.value || null,
            p_message: null,
            p_consent: !!box.querySelector("[data-p32b-consent]")?.checked });
          status.innerHTML = okHtml(tt(
            "Seat request sent — the institute will approve, waitlist or decline it. See My enrollments. Nothing was charged.",
            "نشست کی درخواست بھیج دی گئی — ادارہ منظور، انتظار یا انکار کرے گا۔ کوئی چارج نہیں ہوا۔")
            + ` (${esc(e.status || "")})`);
        } catch (e) { status.innerHTML = errHtml(e); b.disabled = false; }
      }));
    box.querySelectorAll("[data-p32b-checkout]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          await rpc("tuvio_course_class_checkout", {
            p_course_id: courseId, p_class_id: b.dataset.p32bCheckout });
        } catch (e) { status.innerHTML = errHtml(e); }
        b.disabled = false;
      }));
  }

  /* ---------- institute link panel ---------- */
  async function mountLinkPanel(el, chosenId) {
    if (!el || !state().user) return;
    let holder = el.querySelector("#p32b-holder");
    if (!holder) {
      holder = document.createElement("div");
      holder.id = "p32b-holder";
      el.appendChild(holder);
    }
    let ctx;
    try { ctx = await rpc("tuvio_org_contexts"); }
    catch (e) { holder.innerHTML = ""; return; }
    const contexts = ctx?.contexts || [];
    const instituteId = chosenId || ctx?.active_institute_id
      || contexts.find((c) => c.is_owner)?.institute_id
      || contexts[0]?.institute_id || null;
    if (!instituteId) { holder.innerHTML = ""; return; }
    let courses, classes, links;
    try {
      [courses, classes, links] = await Promise.all([
        rpc("tuvio_institute_courses", { p_institute_id: instituteId })
          .catch(() => ({ courses: [] })),
        rpc("tuvio_institute_classes",
          { p_institute_id: instituteId, p_limit: 200 })
          .catch(() => ({ classes: [] })),
        rpc("tuvio_institute_course_class_links",
          { p_institute_id: instituteId })]);
    } catch (e) { holder.innerHTML = errHtml(e); return; }
    holder.innerHTML = linkPanelHtml({
      contexts, instituteId, canLink: !!links.can_link,
      courses: courses.courses || [], classes: classes.classes || [],
      links: links.links || [] });
    const status = holder.querySelector("[data-p32b-status]");
    holder.querySelector("[data-p32b-org]")?.addEventListener("change",
      (ev) => mountLinkPanel(el, ev.target.value));
    holder.querySelector("[data-p32b-link]")?.addEventListener("click",
      async (ev) => {
        const b = ev.currentTarget; b.disabled = true;
        try {
          const r = await rpc("tuvio_course_class_link", {
            p_course_id: holder.querySelector("[data-p32b-course-select]")?.value,
            p_class_id: holder.querySelector("[data-p32b-class-select]")?.value });
          await mountLinkPanel(el, instituteId);
          const s2 = holder.querySelector("[data-p32b-status]");
          if (s2) s2.innerHTML = okHtml(r.already_linked
            ? tt("Already linked — nothing changed.", "پہلے سے منسلک ہے — کوئی تبدیلی نہیں۔")
            : tt("Linked. Learners now see this class schedule and seats on the course page.",
                 "منسلک ہو گیا۔ اب طالب علم کورس صفحے پر کلاس کا شیڈول اور نشستیں دیکھیں گے۔"));
        } catch (e) { if (status) status.innerHTML = errHtml(e); b.disabled = false; }
      });
    holder.querySelectorAll("[data-p32b-unlink]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          await rpc("tuvio_course_class_unlink", {
            p_course_id: b.dataset.p32bCourse,
            p_class_id: b.dataset.p32bUnlink });
          await mountLinkPanel(el, instituteId);
          const s2 = holder.querySelector("[data-p32b-status]");
          if (s2) s2.innerHTML = okHtml(tt(
            "Unlinked. Existing enrollments in the class are unchanged.",
            "الگ ہو گیا۔ کلاس کے موجودہ داخلے ویسے ہی رہیں گے۔"));
        } catch (e) { if (status) status.innerHTML = errHtml(e); b.disabled = false; }
      }));
  }

  /* Wrap after phase30b: origAfter renders the course detail /
     institute courses page first, then we append our section. */
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p32bWrapped) {
    window.TuvioFunctional.__p32bWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      try {
        const el = document.querySelector("#fn-main");
        if (!el) return;
        if (page === "courses") {
          const q = new URLSearchParams(location.search).get("course");
          if (q) await mountDetailLinked(el, q);
        } else if (page === "institute/courses") {
          await mountLinkPanel(el);
        }
      } catch (e) { /* section is additive; page already rendered */ }
    };
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function"
        && ["courses", "institute/courses"].includes(startPage)
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { linkedClassHtml, linkedClassesHtml, linkRowHtml,
    linkPanelHtml, scheduleText, seatsText, classStatusLabel,
    courseStatusLabel, dayLabel,
    routes: ["courses", "institute/courses"],
    rpcs: ["tuvio_course_linked_classes", "tuvio_course_class_link",
      "tuvio_course_class_unlink", "tuvio_institute_course_class_links",
      "tuvio_course_class_checkout", "tuvio_class_enroll_request",
      "tuvio_institute_courses", "tuvio_institute_classes",
      "tuvio_org_contexts", "tuvio_my_children"] };
  if (typeof window !== "undefined") window.LerestaPhase32B = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
