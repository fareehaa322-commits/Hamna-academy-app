"use strict";
/* Phase 19C (2026-12-17): API versions admin page + upload-intent
   helper (migration 0069, checklist rows 132/133/135).
   - Route /admin/api-versions: admin / super-admin / CEO read the
     version registry (v1 current, deprecated/sunset metadata),
     upload purposes and intent counts; admin manages versions and
     purpose limits (CEO read-only, server-enforced).
   - window.LerestaUploads: future forms call
     uploadFile(file, purpose) -> creates a single-use intent,
     uploads to the server-generated private path, completes it.
     Files are NOT virus-scanned yet (scan hook not configured) --
     the UI must keep saying so. A minted signed-upload URL is
     setup_required (needs a server/edge function); the intent +
     storage policy is the server authorization.
   - Error contract: branch on code + details.error_code/field,
     never on message text (22023 validation, 42501 forbidden,
     54000 rate limit with retry_after_seconds).
   Leresta independent marketplace; HAMNA separate/unlinked.
   Payments/home-tuition/verification-fee OFF; noindex unchanged. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const state = () => (typeof window !== "undefined" && window.TuvioFunctional?.state) || {};
  const db = () => window.TuvioAPI?.browserClient?.();
  const API_VERSION = "v1";
  const role = () => state().profile?.role;
  const isReviewer = () => ["admin", "super_admin", "ceo"].includes(role());
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—"; } catch { return String(iso || "—"); } };
  const mb = (n) => n == null ? "—" : (n >= 1048576
    ? (Math.round(n / 104857.6) / 10) + " MB" : Math.round(n / 1024) + " KB");
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt("That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;

  /* Parse the server validation-error contract. Pure, testable. */
  function parseApiError(error) {
    if (!error) return null;
    let d = error.details;
    if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = {}; } }
    d = d || {};
    return {
      code: error.code || null,
      errorCode: d.error_code || (error.code === "54000" ? "rate_limit_exceeded"
        : error.code === "42501" ? "forbidden" : "error"),
      field: d.field || null,
      message: error.message || "Request failed",
      retryAfterSeconds: d.retry_after_seconds ?? null,
      currentVersion: d.current_version || null,
      needsUpgrade: ["unknown_api_version", "api_version_sunset"].includes(d.error_code),
      details: d,
    };
  }
  const unwrap = (res) => {
    if (res?.error) {
      const p = parseApiError(res.error);
      const e = new Error(p.message); Object.assign(e, p); throw e;
    }
    return res?.data;
  };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));

  /* Client-side pre-check against a purpose row (server re-checks). */
  function validateFileMeta(purposeRow, file) {
    if (!purposeRow) return { ok: false, field: "purpose", message: "Unknown upload purpose." };
    if (purposeRow.enabled === false)
      return { ok: false, field: "purpose", message: "This upload type is switched off." };
    if (!file || !(file.size > 0))
      return { ok: false, field: "size_bytes", message: "Choose a file first." };
    if (!(purposeRow.allowed_mime_types || []).includes(file.type))
      return { ok: false, field: "mime_type",
        message: `File type ${file.type || "(unknown)"} is not allowed here. Allowed: ${(purposeRow.allowed_mime_types || []).join(", ")}.` };
    if (file.size > purposeRow.max_bytes)
      return { ok: false, field: "size_bytes",
        message: `File is too large (max ${mb(purposeRow.max_bytes)}).` };
    return { ok: true };
  }

  /* ---- upload helper for future forms ---- */
  async function checkVersion(clientVersion) {
    return rpc("tuvio_api_version_check",
      { p_client_version: clientVersion || API_VERSION });
  }
  async function createIntent(purpose, file) {
    return rpc("tuvio_upload_intent_create", {
      p_purpose: purpose, p_mime_type: file.type,
      p_size_bytes: file.size, p_api_version: API_VERSION });
  }
  async function uploadFile(file, purpose) {
    const intent = await createIntent(purpose, file);
    const up = await db().storage.from(intent.bucket)
      .upload(intent.storage_path, file,
        { contentType: file.type, upsert: false });
    if (up?.error) {
      try { await rpc("tuvio_upload_intent_cancel",
        { p_intent_id: intent.id, p_api_version: API_VERSION }); } catch { /* best effort */ }
      throw new Error(up.error.message || "Upload failed");
    }
    return rpc("tuvio_upload_intent_complete",
      { p_intent_id: intent.id, p_api_version: API_VERSION });
  }

  /* ---- pure renderers (node-testable) ---- */
  function versionHtml(v, canManage) {
    return `<article class="card" style="margin-top:12px">
      <h3>${esc(v.version)} <span class="badge">${esc(v.status)}</span></h3>
      <p class="fn-meta">${esc(tt("Released", "جاری"))}: ${esc(when(v.released_at))}
        · ${esc(tt("Deprecated", "پرانا قرار"))}: ${esc(when(v.deprecated_at))}
        · ${esc(tt("Sunset", "بند ہونے کی تاریخ"))}: ${esc(when(v.sunset_at))}
        ${v.min_client_version ? `· ${esc(tt("Minimum client", "کم از کم ایپ"))}: ${esc(v.min_client_version)}` : ""}</p>
      ${v.notes ? `<p>${esc(v.notes)}</p>` : ""}
      ${canManage ? `<p style="display:flex;gap:8px;flex-wrap:wrap">
        ${["current", "deprecated", "sunset"].filter((s) => s !== v.status).map((s) =>
          `<button class="btn btn-ghost" type="button" data-p19c-version="${esc(v.version)}" data-p19c-status="${s}">${esc(tt("Mark", "نشان لگائیں"))} ${esc(s)}</button>`).join("")}
      </p>` : ""}
    </article>`;
  }
  function purposeHtml(p, canManage) {
    return `<article class="card" style="margin-top:12px">
      <h3>${esc(p.purpose)} ${p.enabled ? "" : `<span class="badge">${esc(tt("off", "بند"))}</span>`}</h3>
      <p class="fn-meta">${esc(tt("Types", "اقسام"))}: ${esc((p.allowed_mime_types || []).join(", "))}
        · ${esc(tt("Max", "زیادہ سے زیادہ"))} ${esc(mb(p.max_bytes))}
        · ${esc(tt("Intent expiry", "اجازت کی مدت"))} ${esc(p.expiry_minutes)} ${esc(tt("minutes", "منٹ"))}</p>
      ${canManage ? `<form data-p19c-purpose="${esc(p.purpose)}" style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
        <label>${esc(tt("Max MB", "زیادہ سے زیادہ MB"))}<br>
          <input type="number" name="max_mb" min="0.01" step="any" value="${esc(Math.round(p.max_bytes / 10485.76) / 100)}" style="width:110px"></label>
        <label>${esc(tt("Expiry minutes", "مدت منٹ"))}<br>
          <input type="number" name="expiry_minutes" min="1" max="1440" value="${esc(p.expiry_minutes)}" style="width:110px"></label>
        <label><input type="checkbox" name="enabled" ${p.enabled ? "checked" : ""}> ${esc(tt("Enabled", "آن"))}</label>
        <button class="btn btn-ghost" type="submit">${esc(tt("Save", "محفوظ کریں"))}</button>
      </form>` : ""}
    </article>`;
  }
  function pageHtml(data) {
    const canManage = !!data?.can_manage;
    const counts = (data?.intent_counts || [])
      .map((c) => `${esc(c.purpose)}/${esc(c.status)}: ${esc(c.n)}`).join(" · ");
    return `<p class="lead">${esc(tt("API versions", "API ورژن"))}</p>
      <p class="fn-meta">${esc(tt("Deprecated versions keep working until their sunset date; unknown or sunset versions are refused by versioned endpoints with an upgrade message. Existing unversioned endpoints are unchanged.",
        "پرانے ورژن بند ہونے کی تاریخ تک چلتے ہیں؛ نامعلوم یا بند ورژن اپڈیٹ پیغام کے ساتھ رد ہوتے ہیں۔"))}</p>
      <div data-p19c-status aria-live="polite"></div>
      ${(data?.versions || []).map((v) => versionHtml(v, canManage)).join("")
        || `<p class="note">${esc(tt("No API versions registered.", "کوئی API ورژن درج نہیں۔"))}</p>`}
      ${canManage ? `<form id="p19c-add-version" class="card" style="margin-top:16px">
        <h3>${esc(tt("Add a version", "ورژن شامل کریں"))}</h3>
        <p style="display:flex;gap:8px;flex-wrap:wrap;align-items:end">
          <label>${esc(tt("Version", "ورژن"))}<br><input name="version" required pattern="v[0-9]+" placeholder="v2" style="width:90px"></label>
          <label>${esc(tt("Status", "حالت"))}<br>
            <select name="status"><option value="deprecated">deprecated</option>
            <option value="current">current</option><option value="sunset">sunset</option></select></label>
          <label>${esc(tt("Sunset date (optional)", "بند ہونے کی تاریخ"))}<br>
            <input type="date" name="sunset_at"></label>
          <button class="btn btn-primary" type="submit">${esc(tt("Save version", "ورژن محفوظ کریں"))}</button>
        </p>
        <p class="fn-meta">${esc(tt("Marking a version current moves the previous current to deprecated. The only current version cannot be sunset.",
          "نیا کرنٹ پرانے کو ڈیپریکیٹڈ کر دیتا ہے۔ اکلوتا کرنٹ بند نہیں ہو سکتا۔"))}</p>
      </form>` : `<p class="fn-meta">${esc(tt("CEO can view; changing versions needs an admin account.",
        "CEO دیکھ سکتا ہے؛ تبدیلی کے لیے ایڈمن چاہیے۔"))}</p>`}
      <h2 style="margin-top:24px">${esc(tt("Upload purposes", "اپلوڈ مقاصد"))}</h2>
      <p class="fn-meta">${esc(tt("Each upload starts as a single-use, expiring intent with a server-generated private path. Files are not virus-scanned yet (scanner hook not configured).",
        "ہر اپلوڈ ایک بار استعمال ہونے والی مدت والی اجازت سے شروع ہوتا ہے۔ فائلیں ابھی وائرس اسکین نہیں ہوتیں۔"))}</p>
      ${(data?.purposes || []).map((p) => purposeHtml(p, canManage)).join("")}
      ${counts ? `<p class="fn-meta" style="margin-top:16px">${esc(tt("Upload intents so far", "اب تک اپلوڈ اجازتیں"))}: ${counts}</p>` : ""}
      <p class="fn-meta">${esc(tt("Error contract for app developers: validation = code 22023 with details {error_code, field}; forbidden = 42501; rate limit = 54000 with retry_after_seconds. Branch on codes, never on message text.",
        "ڈویلپرز کے لیے ایرر معاہدہ: 22023 توثیق، 42501 ممنوع، 54000 حد۔"))}</p>`;
  }

  async function mountApiVersions(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.", "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt("Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    if (!isReviewer()) {
      el.innerHTML = `<p class="note amber" role="alert">${esc(tt("This page is for admin and CEO accounts only.",
        "یہ صفحہ صرف ایڈمن اور CEO اکاؤنٹس کے لیے ہے۔"))}</p>`;
      return;
    }
    el.innerHTML = `<p class="lead">${esc(tt("Loading API versions…", "API ورژن لوڈ ہو رہے ہیں…"))}</p>`;
    try {
      const data = await rpc("tuvio_admin_api_versions");
      el.innerHTML = pageHtml(data);
      const box = () => el.querySelector("[data-p19c-status]");
      el.querySelectorAll("[data-p19c-version]").forEach((b) =>
        b.addEventListener("click", async () => {
          if (b.dataset.p19cStatus === "sunset"
              && typeof confirm === "function"
              && !confirm(tt(`Sunset ${b.dataset.p19cVersion}? Old apps on it will be told to upgrade.`,
                             "کیا یہ ورژن بند کر دیں؟"))) return;
          b.disabled = true;
          try {
            await rpc("tuvio_admin_upsert_api_version",
              { p_version: b.dataset.p19cVersion, p_status: b.dataset.p19cStatus });
            mountApiVersions(el);
          } catch (e) { box().innerHTML = errHtml(e); b.disabled = false; }
        }));
      el.querySelector("#p19c-add-version")?.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.target);
        try {
          await rpc("tuvio_admin_upsert_api_version", {
            p_version: String(fd.get("version") || "").trim(),
            p_status: fd.get("status"),
            p_sunset_at: fd.get("sunset_at")
              ? new Date(fd.get("sunset_at") + "T00:00:00Z").toISOString() : null });
          mountApiVersions(el);
        } catch (e) { box().innerHTML = errHtml(e); }
      });
      el.querySelectorAll("[data-p19c-purpose]").forEach((form) =>
        form.addEventListener("submit", async (ev) => {
          ev.preventDefault();
          const fd = new FormData(form);
          try {
            await rpc("tuvio_admin_set_upload_purpose", {
              p_purpose: form.dataset.p19cPurpose,
              p_max_bytes: Math.round(Number(fd.get("max_mb")) * 1048576),
              p_expiry_minutes: Number(fd.get("expiry_minutes")),
              p_enabled: fd.get("enabled") === "on" });
            mountApiVersions(el);
          } catch (e) { box().innerHTML = errHtml(e); }
        }));
    } catch (e) { el.innerHTML = errHtml(e); }
  }

  const P19C = {
    "admin/api-versions": [
      tt("API versions", "API ورژن"),
      tt("Version registry, deprecation and upload-purpose limits. Admin manages; CEO reads.",
         "ورژن رجسٹری اور اپلوڈ حدود۔ ایڈمن سنبھالتا ہے؛ CEO دیکھتا ہے۔"),
      mountApiVersions],
  };
  if (typeof document !== "undefined") {
    if (typeof PAGES !== "undefined") {
      Object.entries(P19C).forEach(([name, [title, lead]]) => {
        PAGES[name] = () =>
          `<section class="page-head"><div class="wrap"><p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p><h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`
          + `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
      });
    }
    const origAfter = window.TuvioFunctional?.afterRender;
    if (window.TuvioFunctional && origAfter && !window.TuvioFunctional.__p19cWrapped) {
      window.TuvioFunctional.__p19cWrapped = true;
      window.TuvioFunctional.afterRender = async (page) => {
        await origAfter(page);
        if (P19C[page]) {
          const el = document.querySelector("#fn-main");
          if (el) { try { await P19C[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
        }
        tick();
      };
    }
    function navAdditions() {
      const nav = document.querySelector(".side nav");
      if (!nav || !state().user || !isReviewer()) return;
      if (nav.querySelector('a[href="/admin/api-versions"]')) return;
      const a = document.createElement("a");
      a.href = "/admin/api-versions";
      a.textContent = tt("API versions", "API ورژن");
      nav.appendChild(a);
    }
    function tick() { navAdditions(); }
    if (typeof MutationObserver !== "undefined" && document.body) {
      new MutationObserver(() => {
        clearTimeout(window.__p19cT);
        window.__p19cT = setTimeout(tick, 180);
      }).observe(document.body, { childList: true, subtree: false });
    }
    setTimeout(tick, 400); setTimeout(tick, 1500);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P19C[startPage]) render(false);
  }

  const api = { versionHtml, purposeHtml, pageHtml, parseApiError,
    validateFileMeta, checkVersion, createIntent, uploadFile,
    API_VERSION, routes: Object.keys(P19C),
    rpcs: ["tuvio_api_version_check", "tuvio_upload_intent_create",
           "tuvio_upload_intent_complete", "tuvio_upload_intent_cancel",
           "tuvio_my_upload_intents", "tuvio_admin_api_versions",
           "tuvio_admin_upsert_api_version",
           "tuvio_admin_set_upload_purpose"] };
  if (typeof window !== "undefined") {
    window.LerestaPhase19C = api;
    window.LerestaUploads = { uploadFile, createIntent, checkVersion,
      validateFileMeta, parseApiError, API_VERSION };
  }
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
