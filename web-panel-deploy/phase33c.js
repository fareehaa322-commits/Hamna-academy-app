"use strict";
/* Phase 33C (2026-12-17): course catalogue seats badge
   (migration 0108), Phase 32B remainder rows 23/27/128. Loads
   AFTER phase30b.js and phase32b.js (coordinator wires it,
   README-patch): on the /courses catalogue (not the detail page)
   it reads the linked_seats summary that tuvio_courses_public
   now returns per approved course (linked OPEN group classes
   only: total capacity, enrolled, seats remaining, waitlist,
   next start; aggregates only, no roster/PII) and injects one
   badge into each course card. Sold-out/waitlist wording is
   truthful to those counts; a course with no open linked class
   says so instead of inventing seats. Payments/home-tuition/
   verification-fee stay OFF and checkout copy is untouched --
   the badge adds no pay/checkout control. Quran is a subject
   like Maths/English; HAMNA separate/unlinked. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;",
              "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => (typeof window !== "undefined"
    ? window.TuvioAPI?.browserClient?.() : null);
  const unwrap = (res) => {
    if (res?.error) throw new Error(res.error.message || "Request failed");
    return res?.data;
  };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));

  const seatsOf = (course) =>
    (course && (course.linked_seats || course.seats)) || null;

  function nextStartText(s) {
    if (!s || !s.next_start) return "";
    return ` · ${tt("Next start", "اگلا آغاز")} ${s.next_start}`
      + (s.next_start_time ? ` ${s.next_start_time}` : "")
      + (s.next_timezone ? ` (${s.next_timezone})` : "");
  }

  /* Pure badge renderer (node-testable). Counts come only from
     the server summary; nothing is derived from roster data
     (none exists in the payload). */
  function seatsBadgeHtml(course) {
    const s = seatsOf(course);
    const id = esc(course?.id || "");
    if (!s || !s.linked_open_classes) {
      return `<p data-p33c-seats-badge data-course-id="${id}">`
        + `<span class="badge">${esc(tt(
            "No open group class yet", "ابھی کوئی کھلی گروپ کلاس نہیں"))}</span> `
        + `<span class="fn-meta">${esc(tt(
            "Open the course to express interest — payments are OFF, nothing is charged.",
            "دلچسپی کے لیے کورس کھولیں — ادائیگیاں بند ہیں، کوئی چارج نہیں۔"))}</span></p>`;
    }
    const counts = `${tt("enrolled", "داخل")} ${s.enrolled_count ?? 0}`
      + ` / ${tt("capacity", "گنجائش")} ${s.total_capacity ?? 0}`
      + (s.waitlist_count
          ? ` · ${tt("waitlisted", "انتظار میں")} ${s.waitlist_count}` : "")
      + nextStartText(s);
    if (s.sold_out || !(s.seats_remaining > 0)) {
      return `<p data-p33c-seats-badge data-course-id="${id}" data-sold-out="true">`
        + `<span class="badge">${esc(tt(
            "Sold out — waitlist", "نشستیں ختم — انتظار کی فہرست"))}</span> `
        + `<b>${esc(tt(
            "Full — new approvals join the waitlist",
            "بھرا ہوا — نئی منظوری انتظار کی فہرست میں جائے گی"))}</b> `
        + `<span class="fn-meta">${esc(counts)} · ${esc(tt(
            "payments are OFF, nothing is charged",
            "ادائیگیاں بند ہیں، کوئی چارج نہیں"))}</span></p>`;
    }
    return `<p data-p33c-seats-badge data-course-id="${id}">`
      + `<span class="badge">${esc(
          `${s.seats_remaining} ${tt("seat(s) remaining", "نشستیں باقی")}`)}</span> `
      + `<span class="fn-meta">${esc(counts)} · ${esc(tt(
          "payments are OFF, nothing is charged",
          "ادائیگیاں بند ہیں، کوئی چارج نہیں"))}</span></p>`;
  }

  function courseIdFromHref(href) {
    const m = String(href || "").match(/[?&]course=([^&#]+)/);
    if (!m) return null;
    try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
  }

  /* Inject/replace exactly one badge per catalogue card, matched
     by the card's own /courses?course=<id> link. Cards whose
     course is not in the payload are left untouched. Returns how
     many badges were placed. */
  function injectBadges(root, courses) {
    if (!root || typeof root.querySelectorAll !== "function") return 0;
    const byId = {};
    (courses || []).forEach((c) => { if (c && c.id) byId[c.id] = c; });
    let placed = 0;
    root.querySelectorAll(".list-card").forEach((card) => {
      const link = card.querySelector('a[href*="/courses?course="]');
      const cid = courseIdFromHref(link?.getAttribute?.("href")
        || link?.href || "");
      const course = cid && byId[cid];
      if (!course) return;
      card.querySelectorAll("[data-p33c-seats-badge]")
        .forEach((old) => old.remove());
      const holder = document.createElement("div");
      holder.innerHTML = seatsBadgeHtml(course);
      const badge = holder.firstElementChild;
      const anchor = link.parentElement;
      if (anchor && anchor.parentElement === card) {
        card.insertBefore(badge, anchor);
      } else {
        card.appendChild(badge);
      }
      placed++;
    });
    return placed;
  }

  let observer = null;
  let injecting = false;
  async function refreshBadges(el) {
    const out = el?.querySelector?.("#p30b-out");
    if (!out || injecting) return;
    const cards = out.querySelectorAll(".list-card");
    if (!cards.length) return;
    const missing = [...cards].some(
      (c) => !c.querySelector("[data-p33c-seats-badge]"));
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
      injectBadges(out, data?.courses || []);
    } catch (e) { /* badge is additive; catalogue already rendered */ }
    injecting = false;
  }

  async function mountCatalogueBadges(el) {
    if (!el) return;
    await refreshBadges(el);
    const out = el.querySelector("#p30b-out");
    if (!out || typeof MutationObserver === "undefined") return;
    if (observer) observer.disconnect();
    let timer = null;
    observer = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => refreshBadges(el), 60);
    });
    observer.observe(out, { childList: true, subtree: true });
  }

  /* Wrap after phase32b: the catalogue (phase30b) and linked-class
     detail section (phase32b) render first, then badges are added
     to catalogue cards only -- never the detail page. */
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p33cWrapped) {
    window.TuvioFunctional.__p33cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      try {
        const el = document.querySelector("#fn-main");
        if (!el) return;
        const isCatalogue = page === "courses"
          && !new URLSearchParams(location.search).get("course");
        if (isCatalogue) {
          await mountCatalogueBadges(el);
        } else if (observer) {
          observer.disconnect();
          observer = null;
        }
      } catch (e) { /* badge is additive; page already rendered */ }
    };
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && startPage === "courses"
        && typeof PAGES !== "undefined" && PAGES[startPage]
        && !new URLSearchParams(location.search).get("course")) {
      render(false);
    }
  }
  const api = { seatsBadgeHtml, seatsOf, nextStartText,
    courseIdFromHref, injectBadges,
    routes: ["courses"],
    rpcs: ["tuvio_courses_public"] };
  if (typeof window !== "undefined") window.LerestaPhase33C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
