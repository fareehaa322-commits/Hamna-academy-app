"use strict";
/* Phase 37C (2026-12-18): course cover UPLOAD (migration 0113).
   Loads AFTER phase36c, wraps afterRender outermost. Reuses the
   phase35a media panel on /institute/courses (adds an upload
   control to each course row) and displays uploaded covers on
   /course/<slug> and /courses catalogue cards via short-lived
   signed URLs from the PRIVATE tuvio-course-covers bucket (anon
   can sign/read only the current cover of an approved, publicly
   visible course; draft/pending covers stay private). Upload flow:
   tuvio_course_cover_upload_create (owner/manager only) -> Storage
   upload to the exact server path -> tuvio_upload_intent_complete
   (metadata verified, scan hook_not_configured) ->
   tuvio_course_cover_attach (approved course returns to review).
   JPEG/PNG/WebP, max 5 MB, 320-8000 x 180-8000 px (real dimensions
   read in the browser; server range-checks the declaration).
   Payments/home-tuition/verification-fee OFF; HAMNA separate;
   Quran is only a subject. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined" && window.TuvioFunctional?.state) || {};
  const db = () => (typeof window !== "undefined" ? window.TuvioAPI?.browserClient?.() : null);
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt(
    "That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;

  const MAX_BYTES = 5242880;
  const MIME = ["image/jpeg", "image/png", "image/webp"];
  const ACCEPT = MIME.join(",");

  /* Client mirror of the server rules (display/early feedback only;
     RPC + bucket + storage policy are authoritative). */
  function validateCoverFile(file, dims) {
    if (!file) return tt("Choose a cover image first.", "پہلے کور تصویر منتخب کریں۔");
    if (!MIME.includes(String(file.type || "").toLowerCase()))
      return tt("Cover image must be JPEG, PNG or WebP.", "کور تصویر JPEG، PNG یا WebP ہونی چاہیے۔");
    if (!file.size || file.size > MAX_BYTES)
      return tt("Cover image must be at most 5 MB.", "کور تصویر زیادہ سے زیادہ 5 MB ہو۔");
    if (dims) {
      const w = dims.width, h = dims.height;
      if (!(w >= 320 && w <= 8000)) return tt(
        "Cover width must be between 320 and 8000 pixels.",
        "کور کی چوڑائی 320 سے 8000 پکسل کے درمیان ہو۔");
      if (!(h >= 180 && h <= 8000)) return tt(
        "Cover height must be between 180 and 8000 pixels.",
        "کور کی اونچائی 180 سے 8000 پکسل کے درمیان ہو۔");
      const ratio = w / h;
      if (!(ratio >= 0.2 && ratio <= 5)) return tt(
        "Cover shape must be between 1:5 and 5:1 (a wide image works best).",
        "کور کی شکل 1:5 سے 5:1 کے درمیان ہو (چوڑی تصویر بہتر ہے)۔");
    }
    return null;
  }
  function slugFromPath(pathname) {
    const m = String(pathname || "")
      .match(/^\/course\/([a-z0-9]+(?:-[a-z0-9]+)*)\/?$/);
    return m && m[1].length >= 3 && m[1].length <= 80 ? m[1] : null;
  }
  function uploadedCover(course) {
    const u = course?.cover_upload;
    return course?.cover_source === "upload" && u?.bucket && u?.storage_path
      ? u : null;
  }
  function coverImgHtml(url, title, big) {
    if (!url) return "";
    return `<p data-p37c-cover><img src="${esc(url)}" alt="${esc(
      title || tt("Course cover", "کورس کور"))}" loading="lazy"
      referrerpolicy="no-referrer" onerror="this.parentElement.remove()"
      style="width:100%;max-width:${big ? "880px" : "640px"};`
      + `max-height:${big ? "420px" : "260px"};object-fit:cover;`
      + `border-radius:12px;display:block"></p>`;
  }
  async function signedCoverUrl(course) {
    const u = uploadedCover(course);
    if (!u || !db()) return null;
    const d = unwrap(await db().storage.from(u.bucket)
      .createSignedUrl(u.storage_path, 3600));
    return d?.signedUrl || null;
  }
  function uploadControlHtml(courseId) {
    return `<div data-p37c-upload="${esc(courseId)}" style="margin-top:10px">
      <label>${esc(tt("Or upload a cover image (JPEG/PNG/WebP, max 5 MB, at least 320×180)",
        "یا کور تصویر اپ لوڈ کریں (JPEG/PNG/WebP، زیادہ سے زیادہ 5 MB، کم از کم 320×180)"))}
        <input type="file" data-p37c-file accept="${ACCEPT}"></label>
      <p class="fn-meta">${esc(tt(
        "Uploaded covers are stored privately and shown publicly only while the course is approved. Changing the cover of an approved course sends it back to admin review. Files are not virus-scanned yet. Payments are OFF — uploading takes no money.",
        "اپ لوڈ شدہ کور نجی طور پر محفوظ رہتا ہے اور صرف منظور شدہ کورس کے ساتھ عوامی دکھتا ہے۔ منظور شدہ کورس کا کور بدلنے سے وہ دوبارہ جائزے میں جاتا ہے۔ فائلوں کی وائرس جانچ ابھی نہیں ہوتی۔ ادائیگی بند ہے — اپ لوڈ پر کوئی رقم نہیں لی جاتی۔"))}</p>
      <p><button type="button" class="btn btn-primary btn-sm" data-p37c-send>${esc(tt(
        "Upload cover", "کور اپ لوڈ کریں"))}</button>
      <button type="button" class="btn btn-ghost btn-sm" data-p37c-clear>${esc(tt(
        "Remove uploaded cover", "اپ لوڈ شدہ کور ہٹائیں"))}</button></p>
      <div data-p37c-status aria-live="polite"></div></div>`;
  }
  function resultText(r) {
    if (!r?.changed) return tt("Nothing changed.", "کوئی تبدیلی نہیں۔");
    return tt("Cover saved.", "کور محفوظ ہو گیا۔")
      + (r.returned_to_review ? " " + tt(
          "Back in admin review — not public until re-approved.",
          "دوبارہ ایڈمن جائزے میں — منظوری تک عوامی نہیں۔") : "")
      + " " + tt("Reload the page to see the course list updated.",
          "کورس فہرست تازہ دیکھنے کے لیے صفحہ دوبارہ لوڈ کریں۔");
  }
  function readDimensions(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url);
        resolve({ width: img.naturalWidth, height: img.naturalHeight }); };
      img.onerror = () => { URL.revokeObjectURL(url);
        reject(new Error(tt("That image could not be read.",
          "یہ تصویر پڑھی نہیں جا سکی۔"))); };
      img.src = url;
    });
  }
  async function uploadCover(courseId, file) {
    const dims = await readDimensions(file);
    const problem = validateCoverFile(file, dims);
    if (problem) throw new Error(problem);
    const intent = await rpc("tuvio_course_cover_upload_create", {
      p_course_id: courseId, p_mime_type: file.type,
      p_size_bytes: file.size, p_width: dims.width, p_height: dims.height });
    try {
      unwrap(await db().storage.from(intent.bucket)
        .upload(intent.storage_path, file,
          { contentType: file.type, upsert: false }));
    } catch (e) {
      try { await rpc("tuvio_upload_intent_abandon",
        { p_intent_id: intent.id }); } catch (_) { /* honest error below */ }
      throw e;
    }
    await rpc("tuvio_upload_intent_complete", { p_intent_id: intent.id });
    return rpc("tuvio_course_cover_attach",
      { p_course_id: courseId, p_intent_id: intent.id });
  }

  /* /institute/courses: add upload control to each phase35a row.
     A MutationObserver re-adds it after the 35a panel re-mounts. */
  function injectUploadControls(root) {
    if (!root || typeof root.querySelectorAll !== "function") return 0;
    let placed = 0;
    root.querySelectorAll("[data-p35a-media]").forEach((row) => {
      const courseId = row.getAttribute("data-p35a-media");
      if (!courseId || row.querySelector("[data-p37c-upload]")) return;
      const holder = document.createElement("div");
      holder.innerHTML = uploadControlHtml(courseId);
      const box = holder.firstElementChild;
      row.appendChild(box);
      placed++;
      const status = box.querySelector("[data-p37c-status]");
      box.querySelector("[data-p37c-send]")?.addEventListener("click",
        async (ev) => {
          const file = box.querySelector("[data-p37c-file]")?.files?.[0];
          const problem = validateCoverFile(file, null);
          if (problem) { status.innerHTML = errHtml(new Error(problem)); return; }
          ev.currentTarget.disabled = true;
          status.innerHTML = `<p class="note">${esc(tt(
            "Uploading…", "اپ لوڈ ہو رہا ہے…"))}</p>`;
          try {
            const r = await uploadCover(courseId, file);
            status.innerHTML = `<p class="note">${esc(resultText(r))}</p>`;
          } catch (e) { status.innerHTML = errHtml(e); }
          ev.currentTarget.disabled = false;
        });
      box.querySelector("[data-p37c-clear]")?.addEventListener("click",
        async (ev) => {
          ev.currentTarget.disabled = true;
          try {
            const r = await rpc("tuvio_course_cover_clear",
              { p_course_id: courseId });
            status.innerHTML = `<p class="note">${esc(resultText(r))}</p>`;
          } catch (e) { status.innerHTML = errHtml(e); }
          ev.currentTarget.disabled = false;
        });
    });
    return placed;
  }
  let observer = null;
  function watchInstitutePanel(el) {
    injectUploadControls(el);
    if (observer || typeof MutationObserver === "undefined") return;
    observer = new MutationObserver(() => injectUploadControls(el));
    observer.observe(el, { childList: true, subtree: true });
  }

  /* /course/<slug>: phase36a renders the detail; add the uploaded
     cover (signed URL) at the top when there is one. */
  async function injectDetailCover(main, slug) {
    const box = main.querySelector("#p36a-detail")
      || main.querySelector("#p35a-detail") || main;
    if (!box || box.querySelector("[data-p37c-cover]")
        || box.querySelector("[data-p35a-cover]")) return false;
    let data;
    try { data = await rpc("tuvio_course_detail_by_slug", { p_slug: slug }); }
    catch (e) { return false; }
    const course = data?.course;
    if (!uploadedCover(course)) return false;
    let url = null;
    try { url = await signedCoverUrl(course); } catch (e) { return false; }
    if (!url || box.querySelector("[data-p37c-cover]")) return false;
    const holder = document.createElement("div");
    holder.innerHTML = coverImgHtml(url, course.title, true);
    box.insertBefore(holder.firstElementChild, box.firstChild);
    return true;
  }

  /* /courses catalogue: signed cover on cards that have an uploaded
     cover and no phase35a URL cover yet. */
  async function injectCatalogueCovers(el) {
    const out = el?.querySelector?.("#p30b-out");
    if (!out) return 0;
    let data;
    try {
      const val = (sel) => el.querySelector(sel)?.value || null;
      data = await rpc("tuvio_courses_public", {
        p_subject_slug: val("#p30b-f-subject"),
        p_language_code: val("#p30b-f-language"),
        p_level: val("#p30b-f-level"),
        p_query: (val("#p30b-f-query") || "").trim() || null,
        p_limit: 100, p_offset: 0 });
    } catch (e) { return 0; }
    const bySlug = {}, byId = {};
    (data?.courses || []).forEach((c) => {
      if (c?.slug) bySlug[c.slug] = c;
      if (c?.id) byId[c.id] = c;
    });
    let placed = 0;
    for (const card of out.querySelectorAll(".list-card")) {
      if (card.querySelector("[data-p37c-cover]")
          || card.querySelector("[data-p35a-cover]")) continue;
      const link = card.querySelector('a[href*="/course/"], a[href*="course="]');
      const href = link?.getAttribute?.("href") || link?.href || "";
      const slug = slugFromPath(String(href).split(/[?#]/)[0]);
      const idm = String(href).match(/[?&]course=([^&#]+)/);
      const course = (slug && bySlug[slug])
        || (idm && byId[decodeURIComponent(idm[1])]) || null;
      if (!course || !uploadedCover(course)) continue;
      let url = null;
      try { url = await signedCoverUrl(course); } catch (e) { continue; }
      if (!url) continue;
      const holder = document.createElement("div");
      holder.innerHTML = coverImgHtml(url, course.title, false);
      card.insertBefore(holder.firstElementChild, card.firstChild);
      placed++;
    }
    return placed;
  }

  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p37cWrapped) {
    window.TuvioFunctional.__p37cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      try {
        const slug = slugFromPath(location.pathname);
        if (slug) {
          const main = document.querySelector("#main");
          if (main) await injectDetailCover(main, slug);
          return;
        }
        const el = document.querySelector("#fn-main");
        if (!el) return;
        if (page === "institute/courses") watchInstitutePanel(el);
        else if (observer) { observer.disconnect(); observer = null; }
        if (page === "courses"
            && !new URLSearchParams(location.search).get("course"))
          await injectCatalogueCovers(el);
      } catch (e) { /* additive; page already rendered */ }
    };
    if (typeof render === "function"
        && (slugFromPath(location.pathname)
            || ["courses", "institute/courses"].includes(
                 typeof route === "function" ? route().page : ""))) {
      render(false);
    }
  }
  const api = { validateCoverFile, slugFromPath, uploadedCover,
    coverImgHtml, uploadControlHtml, resultText, injectUploadControls,
    MAX_BYTES, MIME, ACCEPT,
    routes: ["course/<slug>", "courses", "institute/courses"],
    rpcs: ["tuvio_course_cover_upload_create",
      "tuvio_upload_intent_complete", "tuvio_upload_intent_abandon",
      "tuvio_course_cover_attach", "tuvio_course_cover_clear",
      "tuvio_course_detail_by_slug", "tuvio_courses_public"] };
  if (typeof window !== "undefined") window.LerestaPhase37C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
