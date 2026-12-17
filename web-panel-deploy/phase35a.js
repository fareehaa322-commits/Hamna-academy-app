"use strict";
/* Phase 35A (2026-12-18): institute course cover image + clean
   course detail (migration 0110), route /course/<slug>.
   Loads AFTER phase30b/32b/33c (coordinator wires it last,
   README-patch). app.js route() has no course/<slug> mapping, so
   this file detects the path itself in its afterRender wrapper
   and replaces the not-found paint in #main; the vercel rewrite
   for /course/<slug> -> /index.html is the coordinator's
   integration step. Detail data comes only from
   tuvio_course_detail_by_slug (approved-only public gate incl.
   the 0105 employer-market switch; staff preview of their own
   course). Cover is rendered only for a valid https URL (the
   server enforces the same rule); no cover = no image, nothing
   invented. On /courses catalogue cards it adds the cover and
   points "View course" at the clean URL. On /institute/courses
   the owner/manager gets a cover + clean-URL edit panel
   (tuvio_institute_course_media_save; server denies everyone
   else). Payments/home-tuition/verification-fee stay OFF:
   price is record-only and the interest CTA goes to the
   existing record-only flow at /courses?course=<id>. Quran is
   a subject like Maths/English; HAMNA separate/unlinked. */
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
  const courseUrl = (c) => (c && c.slug ? "/course/" + c.slug
    : c && c.course_url ? c.course_url : null);

  /* Client mirror of the server cover rule (display guard only;
     the RPC + CHECK constraint are authoritative): https only,
     dotted host, no whitespace/quotes, max 2048 chars. */
  function validCoverUrl(url) {
    return typeof url === "string" && url.length >= 12
      && url.length <= 2048
      && /^https:\/\/[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?(\.[A-Za-z0-9]([A-Za-z0-9-]*[A-Za-z0-9])?)+(:[0-9]{1,5})?(\/[^\s<>"'\\]*)?$/
        .test(url);
  }
  function coverHtml(course, opts) {
    const url = course?.cover_image_url;
    if (!validCoverUrl(url)) return "";
    const big = !!(opts && opts.big);
    return `<p data-p35a-cover><img src="${esc(url)}" alt="${esc(
      course.title || tt("Course cover", "کورس کور"))}" loading="lazy"
      referrerpolicy="no-referrer" onerror="this.parentElement.remove()"
      style="width:100%;max-width:${big ? "880px" : "640px"};`
      + `max-height:${big ? "420px" : "260px"};object-fit:cover;`
      + `border-radius:12px;display:block"></p>`;
  }

  const levelLabel = (l) => ({
    beginner: tt("Beginner", "ابتدائی"),
    intermediate: tt("Intermediate", "درمیانی"),
    advanced: tt("Advanced", "اعلیٰ"),
    all_levels: tt("All levels", "تمام درجے"),
  }[l] || l || "");
  const priceText = (c) => {
    if (c.price_amount === null || c.price_amount === undefined)
      return tt("Fee not listed", "فیس درج نہیں");
    const per = { course: tt("per course", "فی کورس"),
      month: tt("per month", "فی ماہ"), week: tt("per week", "فی ہفتہ")
    }[c.price_period] || "";
    return `${c.currency || "USD"} ${Number(c.price_amount).toLocaleString()} ${per}`;
  };
  const DAYS = ["", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  function linkedClassHtml(k) {
    const days = (k.weekdays || []).map((d) => DAYS[d] || d).join(", ");
    return `<div class="list-card"><h4>${esc(k.title || "")}</h4>
      <p class="fn-meta">${esc(k.subject_name || k.subject_slug || "")}
        · ${esc(levelLabel(k.level))}
        ${k.tutor_name ? " · " + esc(k.tutor_name) : ""}</p>
      <p>${esc(days)} · ${esc(k.start_time || "")}
        (${esc(k.duration_minutes ?? "")} ${esc(tt("min", "منٹ"))})
        · ${esc(k.timezone || "")}
        ${k.starts_on ? " · " + esc(tt("starts", "آغاز")) + " " + esc(k.starts_on) : ""}</p>
      <p><b>${esc(k.seats_remaining ?? 0)} ${esc(tt(
        "seat(s) remaining", "نشستیں باقی"))}</b>
        <span class="fn-meta">(${esc(tt("enrolled", "داخل"))} ${esc(k.enrolled_count ?? 0)}
        / ${esc(tt("capacity", "گنجائش"))} ${esc(k.capacity ?? 0)}${k.waitlist_count
          ? " · " + esc(tt("waitlisted", "انتظار میں")) + " " + esc(k.waitlist_count) : ""})</span></p></div>`;
  }
  function seatsSummaryHtml(s) {
    if (!s || !s.linked_open_classes) return `<p class="note">${esc(tt(
      "No open group class is linked yet — express interest and the institute is notified inside Leresta. Payments are OFF, nothing is charged.",
      "ابھی کوئی کھلی گروپ کلاس منسلک نہیں — دلچسپی ظاہر کریں، ادارے کو Leresta کے اندر اطلاع ملے گی۔ ادائیگیاں بند ہیں۔"))}</p>`;
    return `<p class="note"><b>${esc(s.seats_remaining ?? 0)} ${esc(tt(
      "seat(s) remaining", "نشستیں باقی"))}</b> · ${esc(s.linked_open_classes)}
      ${esc(tt("open group class(es)", "کھلی گروپ کلاس"))}
      · ${esc(tt("enrolled", "داخل"))} ${esc(s.enrolled_count ?? 0)}
      / ${esc(tt("capacity", "گنجائش"))} ${esc(s.total_capacity ?? 0)}
      ${s.next_start ? " · " + esc(tt("Next start", "اگلا آغاز")) + " "
        + esc(s.next_start) + (s.next_start_time ? " " + esc(s.next_start_time) : "")
        + (s.next_timezone ? " (" + esc(s.next_timezone) + ")" : "") : ""}
      · ${esc(tt("payments are OFF, nothing is charged",
        "ادائیگیاں بند ہیں، کوئی چارج نہیں"))}</p>`;
  }

  /* Pure detail renderer (node-testable). Data is the
     tuvio_course_detail_by_slug payload; nothing is invented
     when a field is absent. */
  function detailHtml(data) {
    const c = data?.course || {};
    const linked = data?.linked_classes || [];
    return `${coverHtml(c, { big: true })}
      <div class="list-card"><h2>${esc(c.title || "")}</h2>
      <p class="fn-meta">${esc(c.institute_name || "")}${c.institute_verified
        ? " · " + esc(tt("Verified institute", "تصدیق شدہ ادارہ")) : ""}
        · ${esc((c.subject_names || []).join(", "))}
        · ${esc(levelLabel(c.level))} · ${esc(c.language_name || c.language_code || "")}</p>
      <p>${esc(tt("Online", "آن لائن"))} · ${esc(c.duration_weeks ?? "")} ${esc(tt("weeks", "ہفتے"))}
        · ${esc(c.sessions_per_week ?? "")} ${esc(tt("sessions/week", "سیشن فی ہفتہ"))}
        · <b>${esc(priceText(c))}</b> <span class="fn-meta">(${esc(tt(
          "record only, nothing charged", "صرف ریکارڈ، کوئی چارج نہیں"))})</span></p>
      ${c.description ? `<p>${esc(c.description)}</p>` : ""}
      ${data?.staff_view ? `<p class="fn-meta">${esc(tt("Status", "حالت"))}:
        <b>${esc(c.status || "")}</b> · ${esc(tt("Clean URL", "صاف لنک"))}:
        ${esc(courseUrl(c) || "")}</p>` : ""}
      </div>
      ${data?.staff_view && c.status !== "approved" ? `<p class="note">${esc(tt(
        "Staff preview only — this course is not public until an admin approves it.",
        "صرف عملے کا منظر — ایڈمن منظوری تک یہ کورس عوامی نہیں۔"))}</p>` : ""}
      <h3 style="margin-top:20px">${esc(tt(
        "Group classes & seats", "گروپ کلاسز اور نشستیں"))}</h3>
      ${seatsSummaryHtml(data?.linked_seats)}
      ${linked.map(linkedClassHtml).join("")}
      <p style="margin-top:16px"><a class="btn btn-primary btn-sm"
        href="/courses?course=${encodeURIComponent(c.id || "")}">${esc(tt(
        "Express interest / request enrollment",
        "دلچسپی / داخلہ درخواست"))}</a>
      <a class="btn btn-ghost btn-sm" href="/courses">${esc(tt(
        "All courses", "تمام کورسز"))}</a></p>
      <p class="fn-meta">${esc(tt(
        "Record-only: the institute is notified inside Leresta. No contact details are shared and no money is taken while payments are OFF.",
        "صرف ریکارڈ: ادارے کو Leresta کے اندر اطلاع ملتی ہے۔ رابطہ تفصیلات نہیں دی جاتیں اور ادائیگی بند ہونے تک رقم نہیں لی جاتی۔"))}</p>`;
  }

  async function mountCourseDetail(main, slug) {
    main.innerHTML = `<section class="page-head"><div class="wrap">
      <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp;
      <a href="/courses">${esc(tt("Courses", "کورسز"))}</a></p>
      <h1>${esc(tt("Course", "کورس"))}</h1></div></section>
      <section class="section"><div class="wrap">${offNote()}
      <div id="p35a-detail" aria-live="polite"><p class="lead">${esc(tt(
        "Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    const box = main.querySelector("#p35a-detail");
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
    box.innerHTML = detailHtml(data);
    if (typeof document !== "undefined" && data?.course?.title) {
      document.title = data.course.title + " | Leresta";
      const rm = document.querySelector('meta[name="robots"]');
      if (rm) rm.setAttribute("content", "noindex,nofollow");
    }
  }

  /* Catalogue cards: add cover + point View course at the clean
     URL. Matched by the card's own /courses?course=<id> link
     (same approach as phase33c badges). */
  function courseIdFromHref(href) {
    const m = String(href || "").match(/[?&]course=([^&#]+)/);
    if (!m) return null;
    try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
  }
  function injectCatalogueCovers(root, courses) {
    if (!root || typeof root.querySelectorAll !== "function") return 0;
    const byId = {};
    (courses || []).forEach((c) => { if (c && c.id) byId[c.id] = c; });
    let placed = 0;
    root.querySelectorAll(".list-card").forEach((card) => {
      if (card.querySelector("[data-p35a-done]")) return;
      const link = card.querySelector('a[href*="/courses?course="]');
      const cid = courseIdFromHref(link?.getAttribute?.("href")
        || link?.href || "");
      const course = cid && byId[cid];
      if (!course) return;
      const marker = document.createElement("span");
      marker.setAttribute("data-p35a-done", "1");
      marker.hidden = true;
      card.appendChild(marker);
      const html = coverHtml(course);
      if (html) {
        const holder = document.createElement("div");
        holder.innerHTML = html;
        card.insertBefore(holder.firstElementChild, card.firstChild);
      }
      const url = courseUrl(course);
      if (url && link.setAttribute) link.setAttribute("href", url);
      placed++;
    });
    return placed;
  }
  let observer = null;
  let injecting = false;
  async function refreshCovers(el) {
    const out = el?.querySelector?.("#p30b-out");
    if (!out || injecting) return;
    const cards = out.querySelectorAll(".list-card");
    if (!cards.length) return;
    const missing = [...cards].some(
      (c) => !c.querySelector("[data-p35a-done]"));
    if (!missing) return;
    injecting = true;
    try {
      const val = (sel) => el.querySelector(sel)?.value || null;
      const data = await rpc("tuvio_courses_public", {
        p_subject_slug: val("#p30b-f-subject"),
        p_language_code: val("#p30b-f-language"),
        p_level: val("#p30b-f-level"),
        p_query: (val("#p30b-f-query") || "").trim() || null,
        p_limit: 100, p_offset: 0 });
      injectCatalogueCovers(out, data?.courses || []);
    } catch (e) { /* cover is additive; catalogue already rendered */ }
    injecting = false;
  }
  async function mountCatalogueCovers(el) {
    if (!el) return;
    await refreshCovers(el);
    const out = el.querySelector("#p30b-out");
    if (!out || typeof MutationObserver === "undefined") return;
    if (observer) observer.disconnect();
    let timer = null;
    observer = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => refreshCovers(el), 60);
    });
    observer.observe(out, { childList: true, subtree: true });
  }

  /* Owner/manager cover + clean-URL panel on /institute/courses.
     Pure renderer + wiring; the server is authoritative (hr /
     finance / cross-tenant are denied there). */
  function mediaRowHtml(c) {
    return `<div class="list-card" data-p35a-media="${esc(c.id)}">
      <h4>${esc(c.title || "")}</h4>
      ${coverHtml(c)}
      <p class="fn-meta">${esc(tt("Status", "حالت"))}: <b>${esc(c.status || "")}</b>
        · ${esc(tt("Clean URL", "صاف لنک"))}:
        <a href="${esc(courseUrl(c) || "#")}">${esc(courseUrl(c) || "")}</a></p>
      <label>${esc(tt("Cover image URL (https only; empty = no cover)",
        "کور تصویر لنک (صرف https؛ خالی = کوئی کور نہیں)"))}
        <input data-p35a-cover-input maxlength="2048"
          placeholder="https://…" value="${esc(c.cover_image_url || "")}"></label>
      <label>${esc(tt("Clean URL slug (lowercase letters, numbers, hyphens)",
        "صاف لنک slug (چھوٹے حروف، نمبر، ہائفن)"))}
        <input data-p35a-slug-input maxlength="80" value="${esc(c.slug || "")}"></label>
      <p class="fn-meta">${esc(tt(
        "Changing the cover of an approved course sends it back to admin review before it is public again. Changing only the slug keeps it approved; the old link stops working.",
        "منظور شدہ کورس کا کور بدلنے سے وہ دوبارہ ایڈمن جائزے میں جاتا ہے۔ صرف slug بدلنے سے منظوری رہتی ہے؛ پرانا لنک بند ہو جاتا ہے۔"))}</p>
      <p><button type="button" class="btn btn-primary btn-sm" data-p35a-save>${esc(tt(
        "Save cover & slug", "کور اور slug محفوظ کریں"))}</button>
      <button type="button" class="btn btn-ghost btn-sm" data-p35a-regen>${esc(tt(
        "Regenerate slug from title", "عنوان سے slug دوبارہ بنائیں"))}</button></p>
      <div data-p35a-media-status aria-live="polite"></div></div>`;
  }
  function mediaPanelHtml(courses, contexts, instituteId) {
    return `<div class="card"><h3>${esc(tt(
      "Course cover & clean URL", "کورس کور اور صاف لنک"))}</h3>
      <p class="fn-meta">${esc(tt(
        "Owner/manager only. Each approved course opens at its clean /course/<slug> link with its cover image.",
        "صرف مالک/مینیجر۔ ہر منظور شدہ کورس اپنے صاف /course/<slug> لنک پر کور تصویر کے ساتھ کھلتا ہے۔"))}</p>
      ${(contexts || []).length > 1 ? `<p><label>${esc(tt("Institute", "ادارہ"))}
        <select data-p35a-org>${contexts.map((c) =>
          `<option value="${esc(c.institute_id)}"${c.institute_id === instituteId ? " selected" : ""}>${esc(c.name)} — ${esc(c.role || "")}</option>`).join("")}
        </select></label></p>` : ""}
      ${(courses || []).length
        ? courses.map(mediaRowHtml).join("")
        : `<p class="note">${esc(tt("No courses yet — create one above first.",
            "ابھی کوئی کورس نہیں — پہلے اوپر بنائیں۔"))}</p>`}
      </div>`;
  }
  async function mountMediaPanel(el, chosenId) {
    if (!el || !state().user) return;
    let holder = el.querySelector("[data-p35a-media-panel]");
    if (!holder) {
      holder = document.createElement("div");
      holder.setAttribute("data-p35a-media-panel", "1");
      el.appendChild(holder);
    }
    let ctx;
    try { ctx = await rpc("tuvio_org_contexts"); }
    catch (e) { holder.innerHTML = ""; return; }
    const contexts = ctx?.contexts || [];
    const manageable = contexts.filter((c) =>
      c.is_owner || ["owner", "manager"].includes(c.role));
    const isAdmin = ["admin", "super_admin"].includes(role());
    const pool = manageable.length ? manageable : (isAdmin ? contexts : []);
    const instituteId = chosenId || ctx?.active_institute_id
      || pool[0]?.institute_id || null;
    if (!instituteId || (!manageable.length && !isAdmin)) {
      holder.innerHTML = "";
      return;
    }
    let data;
    try {
      data = await rpc("tuvio_institute_courses",
        { p_institute_id: instituteId });
    } catch (e) { holder.innerHTML = errHtml(e); return; }
    holder.innerHTML = mediaPanelHtml(data.courses || [],
      pool.length > 1 ? pool : [], instituteId);
    holder.querySelector("[data-p35a-org]")?.addEventListener("change",
      (ev) => mountMediaPanel(el, ev.target.value));
    holder.querySelectorAll("[data-p35a-media]").forEach((row) => {
      const courseId = row.getAttribute("data-p35a-media");
      const status = row.querySelector("[data-p35a-media-status]");
      const save = async (body) => {
        try {
          const r = await rpc("tuvio_institute_course_media_save",
            { p_course_id: courseId, ...body });
          status.innerHTML = `<p class="note">${esc(r.changed
            ? tt("Saved.", "محفوظ ہو گیا۔")
            : tt("Nothing changed.", "کوئی تبدیلی نہیں۔"))}
            ${esc(tt("Clean URL", "صاف لنک"))}: ${esc(r.course_url || "")}
            ${r.returned_to_review ? " · " + esc(tt(
              "Back in admin review — not public until re-approved.",
              "دوبارہ ایڈمن جائزے میں — منظوری تک عوامی نہیں۔")) : ""}
            ${esc(tt("Reload the page to see the course list updated.",
              "کورس فہرست تازہ دیکھنے کے لیے صفحہ دوبارہ لوڈ کریں۔"))}</p>`;
          await mountMediaPanel(el, instituteId);
          const fresh = el.querySelector(
            `[data-p35a-media="${courseId}"] [data-p35a-media-status]`);
          if (fresh) fresh.innerHTML = status.innerHTML;
        } catch (e) { status.innerHTML = errHtml(e); }
      };
      row.querySelector("[data-p35a-save]")?.addEventListener("click",
        async (ev) => {
          ev.currentTarget.disabled = true;
          const cover = row.querySelector("[data-p35a-cover-input]")
            .value.trim();
          const slug = row.querySelector("[data-p35a-slug-input]")
            .value.trim();
          await save(cover
            ? { p_cover_image_url: cover, p_slug: slug || null }
            : { p_clear_cover: true, p_slug: slug || null });
        });
      row.querySelector("[data-p35a-regen]")?.addEventListener("click",
        async (ev) => {
          ev.currentTarget.disabled = true;
          await save({ p_regenerate_slug: true });
        });
    });
  }

  /* Wrap after phase33c/34: catalogue + institute pages render
     first, then cover/panel hooks are added; a /course/<slug>
     path replaces the not-found paint with the clean detail. */
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p35aWrapped) {
    window.TuvioFunctional.__p35aWrapped = true;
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
        const el = document.querySelector("#fn-main");
        if (!el) return;
        const isCatalogue = page === "courses"
          && !new URLSearchParams(location.search).get("course");
        if (isCatalogue) {
          await mountCatalogueCovers(el);
        } else if (observer) {
          observer.disconnect();
          observer = null;
        }
        if (page === "institute/courses") await mountMediaPanel(el);
      } catch (e) { /* additive; page already rendered */ }
    };
    if (typeof render === "function"
        && (slugFromPath(location.pathname)
            || ["courses", "institute/courses"].includes(
                 typeof route === "function" ? route().page : ""))) {
      render(false);
    }
  }
  const api = { slugFromPath, courseUrl, validCoverUrl, coverHtml,
    detailHtml, linkedClassHtml, seatsSummaryHtml, mediaRowHtml,
    mediaPanelHtml, courseIdFromHref, injectCatalogueCovers,
    routes: ["course/<slug>", "courses", "institute/courses"],
    rpcs: ["tuvio_course_detail_by_slug",
      "tuvio_institute_course_media_save", "tuvio_courses_public",
      "tuvio_institute_courses", "tuvio_org_contexts"] };
  if (typeof window !== "undefined") window.LerestaPhase35A = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
