"use strict";
/* Phase 22B (2026-12-17): requirement age-band field, edit-form
   subject/language multi-select, rejected edit/resubmit
   (migration 0077; rows 54/55/42 remainders). Load AFTER phase21c.js.
   - /post: learner age-band select injected into the phase21b post
     form; the value rides the existing create RPC (server validates
     and stores learner_age_band; jobs age filter already server-side
     via tuvio_public_jobs_v2). Preview gains the age-band row so it
     still shows exactly what tutors/public will see.
   - /my-requirements + /learner/requirements: subject + language
     multi-select (pre-checked from the requirement) and age-band
     select injected into each phase21b edit form; selections are
     merged into the existing edit RPC patch, so material-edit
     moderation, versioning and applicant notification are unchanged.
   - Rejected requirements get an edit-and-resubmit form here: a
     material correction re-enters admin moderation (approve -> open);
     the server refuses a no-op resubmit of identical content.
   - /admin/requirement-moderation: queue cards annotated with age
     band + selected subjects/languages for the reviewer.
   Leresta is an independent marketplace; HAMNA separate/unlinked,
   Quran is only a subject. Payments/home tuition/verification fee
   stay OFF. Age is a band only — never a date of birth; contact and
   address details are never asked for or shown. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined" && window.TuvioFunctional?.state) || {};
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const okHtml = (m) => `<p class="note" role="status"><b>${esc(m)}</b></p>`;
  const p21b = () => (typeof window !== "undefined" && window.LerestaPhase21B) || null;

  const AGE_BANDS = [
    ["under_6", "Under 6", "6 سال سے کم"],
    ["6_10", "Ages 6–10", "عمر 6–10"],
    ["11_14", "Ages 11–14", "عمر 11–14"],
    ["15_17", "Ages 15–17", "عمر 15–17"],
    ["18_plus", "Adult (18+)", "بالغ (18+)"],
    ["not_specified", "Age not specified", "عمر درج نہیں"]];
  const ageLabel = (v) => {
    const row = AGE_BANDS.find((a) => a[0] === v);
    return row ? tt(row[1], row[2]) : tt("Age not specified", "عمر درج نہیں");
  };
  /* "" (the form's "not specified" choice) clears to null server-side,
     which lets the jobs list fall back to child/level derivation;
     an explicit band always wins. 'adult' aliases to 18_plus. */
  function normalizeAgeBand(v) {
    const s = String(v ?? "").trim().toLowerCase();
    if (!s) return null;
    if (s === "adult") return "18_plus";
    return AGE_BANDS.some((a) => a[0] === s) ? s : null;
  }
  function ageBandSelectHtml(current, name) {
    const cur = normalizeAgeBand(current) || "";
    return `<label>${esc(tt("Learner age band", "طالب علم کی عمر کا درجہ"))}<br>
      <select name="${esc(name || "learner_age_band")}" data-p22b-age>
        <option value=""${cur === "" ? " selected" : ""}>${esc(tt("Not specified", "درج نہیں"))}</option>
        ${AGE_BANDS.filter((a) => a[0] !== "not_specified").map((a) =>
          `<option value="${a[0]}"${cur === a[0] ? " selected" : ""}>${esc(tt(a[1], a[2]))}</option>`).join("")}
      </select></label>
      <p class="fn-meta">${esc(tt("Shown to tutors as an age band only — never a date of birth. It helps tutors filter jobs by learner age.",
        "اساتذہ کو صرف عمر کا درجہ نظر آئے گا — تاریخ پیدائش کبھی نہیں۔ اس سے اساتذہ عمر کے لحاظ سے طلبات چھانٹ سکتے ہیں۔"))}</p>`;
  }
  function multiSelectHtml(kind, items, selected) {
    const sel = new Set((selected || []).map(String));
    const isSubject = kind === "subjects";
    const legend = isSubject
      ? tt("Subjects — select as many as you want", "مضامین — جتنے چاہیں منتخب کریں")
      : tt("Lesson languages — select as many as you want", "سبق کی زبانیں — جتنی چاہیں منتخب کریں");
    if (!items || !items.length) return "";
    return `<fieldset data-p22b-multi="${kind}"><legend>${esc(legend)}</legend>
      <div style="max-height:160px;overflow:auto">${items.map((x) => {
        const value = isSubject ? x.id : x.code;
        return `<label class="check"><input type="checkbox"
          name="p22b_${isSubject ? "subject_ids" : "language_codes"}"
          value="${esc(value)}"${isSubject ? ` data-p22b-subject-name="${esc(x.name)}"` : ""}
          ${sel.has(String(value)) ? " checked" : ""}>
          <span>${esc(x.name)}${isSubject && x.category ? ` (${esc(x.category)})` : ""}</span></label>`;
      }).join("")}</div></fieldset>`;
  }

  /* Pure patch merging (node-testable; server re-validates). */
  function mergeCreatePayload(payload, ageValue) {
    return { ...(payload || {}), learner_age_band: normalizeAgeBand(ageValue) };
  }
  function mergeEditPatch(patch, sel) {
    const out = { ...(patch || {}) };
    if (!sel) return out;
    out.subject_ids = [...(sel.subject_ids || [])];
    out.language_codes = [...(sel.language_codes || [])];
    out.language_code = out.language_codes[0] || null;
    out.learner_age_band = normalizeAgeBand(sel.learner_age_band);
    /* If the subject selection changed and the owner did not also
       retype the subject text, rebuild the public subject text from
       the checked names so the listing title matches the selection. */
    const initial = [...(sel.initial_subject_ids || [])].map(String).sort();
    const now = out.subject_ids.map(String).sort();
    const selectionChanged = JSON.stringify(initial) !== JSON.stringify(now);
    if (selectionChanged && sel.subject_names?.length
        && String(out.subject_text || "") === String(sel.original_subject_text || "")) {
      out.subject_text = sel.subject_names.join(", ").slice(0, 200);
    }
    return out;
  }
  function readSelection(form) {
    if (!form || !form.querySelector?.("[data-p22b-multi]")) return null;
    const checked = (name) =>
      [...form.querySelectorAll(`[name="${name}"]:checked`)];
    return {
      subject_ids: checked("p22b_subject_ids").map((x) => x.value),
      subject_names: checked("p22b_subject_ids")
        .map((x) => x.dataset?.p22bSubjectName).filter(Boolean),
      language_codes: checked("p22b_language_codes").map((x) => x.value),
      learner_age_band: form.querySelector("[data-p22b-age]")?.value ?? null,
      initial_subject_ids: JSON.parse(form.dataset?.p22bInitialSubjects || "[]"),
      original_subject_text: form.dataset?.p22bOriginalSubjectText || "",
    };
  }
  /* Merge injected fields into the phase21b RPC calls. Only the two
     requirement write RPCs are touched, and only when the injected
     controls are actually on the page. */
  function interceptArgs(name, args, doc) {
    doc = doc || (typeof document !== "undefined" ? document : null);
    if (!doc || !args) return args;
    if (name === "tuvio_requirement_create_draft" && args.p_payload) {
      const sel = doc.querySelector("#p21-post-form [data-p22b-age]");
      if (sel) return { ...args, p_payload: mergeCreatePayload(args.p_payload, sel.value) };
    }
    if (name === "tuvio_requirement_edit" && args.p_patch) {
      const form = doc.querySelector(
        `form[data-p21-edit="${args.p_requirement_id}"]`);
      const selection = readSelection(form);
      if (selection) return { ...args, p_patch: mergeEditPatch(args.p_patch, selection) };
    }
    return args;
  }
  function wrapClient(client) {
    if (!client || client.__p22bWrapped) return client;
    return new Proxy(client, {
      get(target, prop) {
        if (prop === "__p22bWrapped") return true;
        const v = target[prop];
        if (prop === "rpc" && typeof v === "function") {
          return (name, args) => v.call(target, name, interceptArgs(name, args));
        }
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
  }
  if (typeof window !== "undefined" && window.TuvioAPI
      && typeof window.TuvioAPI.browserClient === "function"
      && !window.TuvioAPI.__p22bWrapped) {
    const origClient = window.TuvioAPI.browserClient;
    window.TuvioAPI.browserClient = () => wrapClient(origClient());
    window.TuvioAPI.__p22bWrapped = true;
  }

  /* ---------- /post: age-band select + preview row ----------------- */
  function annotatePreview(form) {
    const card = form.querySelector("[data-p21-preview]");
    if (!card) return;
    const dl = card.querySelector("dl.kv");
    if (!dl) return;
    dl.querySelector("[data-p22b-preview-age]")?.remove();
    const div = document.createElement("div");
    div.setAttribute("data-p22b-preview-age", "1");
    div.innerHTML = `<dt>${esc(tt("Learner age", "طالب علم کی عمر"))}</dt>`
      + `<dd>${esc(ageLabel(normalizeAgeBand(
          form.querySelector("[data-p22b-age]")?.value)))}</dd>`;
    dl.appendChild(div);
  }
  function mountPost(el) {
    const form = el.querySelector("#p21-post-form");
    if (!form || form.querySelector("[data-p22b-age]")) return;
    const grid = form.querySelector(".form-grid");
    if (grid) grid.insertAdjacentHTML("beforeend", ageBandSelectHtml(null));
    form.querySelector("[data-p21-preview-btn]")?.addEventListener("click",
      () => setTimeout(() => annotatePreview(form), 0));
  }

  /* ---------- my requirements: multi-select + rejected resubmit ---- */
  function readWindows22(form, prefix) {
    const out = [];
    form.querySelectorAll("[data-p21-window-row]").forEach((row, i) => {
      const day = row.querySelector(`[name="${prefix}-day-${i}"]`)?.value;
      const start = row.querySelector(`[name="${prefix}-start-${i}"]`)?.value;
      const end = row.querySelector(`[name="${prefix}-end-${i}"]`)?.value;
      if (start && end) out.push({ weekday: Number(day), start, end });
    });
    return out;
  }
  function wireWindows22(root, prefix) {
    root.querySelectorAll("[data-p21-window-remove]").forEach((b) =>
      b.addEventListener("click", () => b.closest("[data-p21-window-row]")?.remove()));
    const add = root.querySelector(`[data-p21-window-add="${prefix}"]`);
    if (add && !add.dataset.p22bWired) {
      add.dataset.p22bWired = "1";
      add.addEventListener("click", () => {
        const box = root.querySelector(`[data-p21-windows="${prefix}"]`);
        const i = box.querySelectorAll("[data-p21-window-row]").length;
        const div = document.createElement("div");
        div.innerHTML = p21b().windowsEditorHtml(
          [{ weekday: 1, start: "16:00", end: "18:00" }], prefix)
          .replaceAll(`${prefix}-day-0`, `${prefix}-day-${i}`)
          .replaceAll(`${prefix}-start-0`, `${prefix}-start-${i}`)
          .replaceAll(`${prefix}-end-0`, `${prefix}-end-${i}`);
        box.appendChild(div.firstElementChild);
        wireWindows22(root, prefix);
      });
    }
  }
  function rejectedFormHtml(r, subjects, languages) {
    const prefix = "rej-" + String(r.id).slice(0, 8);
    return `<details data-p22b-rejected="${esc(r.id)}">
      <summary class="btn btn-primary btn-sm">${esc(tt("Edit and resubmit for review", "درست کر کے دوبارہ جائزے کو بھیجیں"))}</summary>
      <form data-p21-edit="${esc(r.id)}" data-p22b-rejected-form
        data-p22b-initial-subjects="${esc(JSON.stringify(r.subject_ids || []))}"
        data-p22b-original-subject-text="${esc(r.subject_text || "")}"
        style="margin-top:10px">
        <div class="form-grid">
          <label>${esc(tt("Subject *", "مضمون *"))}<br><input name="subject_text" maxlength="200" required value="${esc(r.subject_text || "")}"></label>
          <label>${esc(tt("Level", "درجہ"))}<br><input name="level" maxlength="80" value="${esc(r.level || "")}"></label>
          <label>${esc(tt("Goal", "مقصد"))}<br><textarea name="goals" maxlength="1000">${esc(r.goals || "")}</textarea></label>
          <label>${esc(tt("Budget from", "بجٹ سے"))}<br><input name="budget_min" type="number" min="0" step="any" value="${esc(r.budget_min ?? "")}"></label>
          <label>${esc(tt("Budget to", "بجٹ تک"))}<br><input name="budget_max" type="number" min="0" step="any" value="${esc(r.budget_max ?? "")}"></label>
          <label>${esc(tt("Currency", "کرنسی"))}<br><input name="currency" maxlength="3" value="${esc(r.currency || "USD")}"></label>
          <label>${esc(tt("Mode", "طریقہ"))}<br><select name="mode">
            <option value="online"${r.mode === "online" ? " selected" : ""}>${esc(tt("Online", "آن لائن"))}</option>
            <option value="assignment"${r.mode === "assignment" ? " selected" : ""}>${esc(tt("Assignment", "اسائنمنٹ"))}</option>
          </select></label>
          <label>${esc(tt("City", "شہر"))}<br><input name="city" maxlength="120" value="${esc(r.city || "")}"></label>
          <label>${esc(tt("Country code", "ملک کوڈ"))}<br><input name="country_code" maxlength="2" value="${esc(r.country_code || "")}"></label>
          <label>${esc(tt("Start date", "آغاز کی تاریخ"))}<br><input name="start_date" type="date" value="${esc(r.start_date || "")}"></label>
          <label>${esc(tt("Your time zone", "آپ کا ٹائم زون"))}<br><input name="timezone" value="${esc(r.timezone || "")}" placeholder="Asia/Karachi"></label>
          ${ageBandSelectHtml(r.learner_age_band)}
        </div>
        ${multiSelectHtml("subjects", subjects, r.subject_ids)}
        ${multiSelectHtml("languages", languages, r.language_codes)}
        <h4>${esc(tt("Preferred times", "پسندیدہ اوقات"))}</h4>
        ${p21b() ? p21b().windowsEditorHtml(r.preferred_time_windows, prefix) : ""}
        <p class="fn-meta">${esc(tt("Correct what the admin flagged, then resubmit. The corrected requirement goes back to admin review and is published only after approval; tutors who already offered are notified and their offers stay submitted. Resubmitting without any change is refused. Never put a phone number, email or address here.",
          "جو بات ایڈمن نے بتائی اسے درست کر کے دوبارہ بھیجیں۔ درست شدہ طلب دوبارہ ایڈمن جائزے میں جائے گی اور منظوری کے بعد ہی شائع ہوگی؛ پیشکش کرنے والے اساتذہ کو اطلاع ملے گی۔ بغیر تبدیلی دوبارہ بھیجنا قبول نہیں ہوگا۔ یہاں نمبر، ای میل یا پتا کبھی نہ لکھیں۔"))}</p>
        <div class="form-actions">
          <button class="btn btn-primary btn-sm" type="submit">${esc(tt("Save correction and resubmit", "درستی محفوظ کر کے دوبارہ بھیجیں"))}</button>
        </div>
        <div data-p22b-rejected-status aria-live="polite"></div>
      </form></details>`;
  }
  function wireRejectedForm(form, r) {
    const prefix = "rej-" + String(r.id).slice(0, 8);
    wireWindows22(form, prefix);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const num = (k) => (f.get(k) === "" || f.get(k) == null ? null : Number(f.get(k)));
      const patch = {
        subject_text: String(f.get("subject_text") || "").trim(),
        level: String(f.get("level") || "").trim() || null,
        goals: String(f.get("goals") || "").trim() || null,
        budget_min: num("budget_min"), budget_max: num("budget_max"),
        currency: String(f.get("currency") || "USD").trim().toUpperCase(),
        mode: f.get("mode"),
        city: String(f.get("city") || "").trim() || null,
        country_code: String(f.get("country_code") || "").trim().toUpperCase() || null,
        start_date: f.get("start_date") || null,
        timezone: String(f.get("timezone") || "").trim() || null,
        preferred_time_windows: readWindows22(form, prefix),
      };
      const status = form.querySelector("[data-p22b-rejected-status]");
      const errors = p21b()
        ? p21b().validateWindows(patch.preferred_time_windows, patch.timezone) : [];
      if (errors.length) { status.innerHTML = errHtml(new Error(errors.join("; "))); return; }
      try {
        /* Multi-select + age band merge in via interceptArgs. */
        const row = await rpc("tuvio_requirement_edit",
          { p_requirement_id: r.id, p_patch: patch, p_submit: true });
        status.innerHTML = okHtml(tt(
          `Correction saved (v${row.version}). The requirement is back with an admin for review; it will be published only after approval.`,
          "درستی محفوظ ہو گئی۔ طلب دوبارہ ایڈمن جائزے میں ہے؛ منظوری کے بعد ہی شائع ہوگی۔"));
        if (typeof render === "function") render(false);
      } catch (err) { status.innerHTML = errHtml(err); }
    });
  }
  async function fetchTaxonomy() {
    const [subjects, languages] = await Promise.all([
      db().from("tuvio_subjects").select("id,name,category").eq("active", true)
        .order("name").then(unwrap).catch(() => []),
      db().from("tuvio_languages").select("code,name").order("name")
        .then(unwrap).catch(() => []),
    ]);
    return { subjects, languages };
  }
  async function mountMine(el) {
    if (!state().user) return;
    const cards = el.querySelectorAll("[data-p21-req]");
    if (!cards.length) return;
    let rows;
    try { rows = await rpc("tuvio_requirement_mine"); } catch { return; }
    const byId = new Map((rows || []).map((r) => [r.id, r]));
    const { subjects, languages } = await fetchTaxonomy();
    cards.forEach((card) => {
      const r = byId.get(card.dataset.p21Req);
      if (!r || card.querySelector("[data-p22b-card-meta]")) return;
      const meta = document.createElement("p");
      meta.className = "fn-meta";
      meta.setAttribute("data-p22b-card-meta", "1");
      meta.textContent = `${tt("Learner age", "طالب علم کی عمر")}: ${ageLabel(r.learner_age_band)}`;
      card.querySelector("h3")?.insertAdjacentElement("afterend", meta);
      const form = card.querySelector(`form[data-p21-edit="${r.id}"]`);
      if (form && !form.querySelector("[data-p22b-multi]")) {
        form.dataset.p22bInitialSubjects = JSON.stringify(r.subject_ids || []);
        form.dataset.p22bOriginalSubjectText = r.subject_text || "";
        const grid = form.querySelector(".form-grid");
        if (grid) grid.insertAdjacentHTML("beforeend",
          ageBandSelectHtml(r.learner_age_band));
        const anchor = form.querySelector("h4");
        const html = multiSelectHtml("subjects", subjects, r.subject_ids)
          + multiSelectHtml("languages", languages, r.language_codes);
        if (anchor) anchor.insertAdjacentHTML("beforebegin", html);
        else form.insertAdjacentHTML("beforeend", html);
      }
      if (r.status === "rejected" && !card.querySelector("[data-p22b-rejected]")) {
        const note = card.querySelector(".note");
        if (note) note.textContent = tt(
          "Not approved" + (r.moderation_reason ? `: ${r.moderation_reason}` : "")
            + ". Edit it below and resubmit it for review, or post a new requirement.",
          "منظور نہیں ہوا۔ نیچے درست کر کے دوبارہ جائزے کو بھیجیں، یا نئی طلب لگائیں۔");
        const histBtn = card.querySelector("[data-p21-history]")?.closest("p");
        const wrap = document.createElement("div");
        wrap.innerHTML = rejectedFormHtml(r, subjects, languages);
        if (histBtn) histBtn.insertAdjacentElement("beforebegin", wrap);
        else card.appendChild(wrap);
        wireRejectedForm(wrap.querySelector("[data-p22b-rejected-form]"), r);
      }
    });
  }

  /* ---------- admin queue: age/subject/language annotation --------- */
  async function mountQueue(el) {
    if (!["admin", "super_admin"].includes(state().profile?.role)) return;
    if (!el.querySelector("[data-p21-queue]")) return;
    let rows;
    try { rows = await rpc("tuvio_requirement_moderation_queue", { p_limit: 50 }); }
    catch { return; }
    const { subjects, languages } = await fetchTaxonomy();
    const subjName = new Map(subjects.map((x) => [String(x.id), x.name]));
    const langName = new Map(languages.map((x) => [x.code, x.name]));
    (rows || []).forEach((r) => {
      const card = el.querySelector(`[data-p21-queue="${r.id}"]`);
      if (!card || card.querySelector("[data-p22b-queue-meta]")) return;
      const meta = document.createElement("p");
      meta.className = "fn-meta";
      meta.setAttribute("data-p22b-queue-meta", "1");
      meta.textContent = [
        `${tt("Learner age", "طالب علم کی عمر")}: ${ageLabel(r.learner_age_band)}`,
        (r.subject_ids || []).length
          ? `${tt("Subjects", "مضامین")}: ${r.subject_ids.map((id) => subjName.get(String(id)) || id).join(", ")}` : "",
        (r.language_codes || []).length
          ? `${tt("Languages", "زبانیں")}: ${r.language_codes.map((c) => langName.get(c) || c).join(", ")}` : "",
      ].filter(Boolean).join(" · ");
      card.querySelector("h3")?.insertAdjacentElement("afterend", meta);
    });
  }

  const PANELS = {
    post: mountPost,
    "my-requirements": mountMine,
    "learner/requirements": mountMine,
    "admin/requirement-moderation": mountQueue,
  };
  const origAfter = (typeof window !== "undefined" && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p22bWrapped) {
    window.TuvioFunctional.__p22bWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (PANELS[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await PANELS[page](el); } catch (e) { /* panel is additive */ } }
      }
    };
  }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && PANELS[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }

  const api = { AGE_BANDS, ageLabel, normalizeAgeBand, ageBandSelectHtml,
    multiSelectHtml, mergeCreatePayload, mergeEditPatch, readSelection,
    interceptArgs, wrapClient, rejectedFormHtml, readWindows22,
    routes: Object.keys(PANELS),
    rpcs: ["tuvio_requirement_create_draft", "tuvio_requirement_edit",
      "tuvio_requirement_mine", "tuvio_requirement_moderation_queue"] };
  if (typeof window !== "undefined") window.LerestaPhase22B = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
