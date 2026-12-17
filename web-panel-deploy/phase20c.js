"use strict";
/* Phase 20C (2026-12-17): reschedule button/dialog on bookings +
   upload-intent form helper UI (migration 0072).
   - A "Reschedule" button is added beside existing booking-card
     transition buttons. The dialog asks for a new time, shows the
     SERVER quote (tuvio_quote_reschedule: phase17 fee policy +
     tutor availability/double-book + learner conflict), and only
     then calls tuvio_reschedule_booking_v2. Fees are record-only
     while payments are OFF -- the dialog says so plainly.
   - window.LerestaUploadForms.uploadAndAttach(file, purpose,
     targetKind, targetId, onStatus): intent -> private-path upload
     -> complete (server verifies storage metadata, scan queue
     hook_not_configured) -> attach to the form target
     (avatar/intro-video/document/homework/resource). Status stages
     are reported for form UI. Files are NOT virus-scanned yet.
   - #my-uploads / #admin-uploads auto-mount own/admin intent lists
     (admin/CEO; CEO read-only, server-enforced) with abandon for
     pending own intents and honest purge-pending wording.
   Leresta independent marketplace; HAMNA separate/unlinked.
   Payments/home-tuition/verification-fee OFF; noindex unchanged.
   Parent adds the script tag after phase19c.js. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const unwrap = (res) => {
    if (res?.error) {
      const e = new Error(res.error.message || "Request failed");
      e.code = res.error.code; e.details = res.error.details; throw e;
    }
    return res?.data;
  };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const when = (iso) => { try { return iso ? new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—"; } catch { return String(iso || "—"); } };
  const money = (cur, minor) => `${cur || "USD"} ${(Number(minor || 0) / 100).toFixed(2)}`;

  /* ---- pure: reschedule quote lines ---- */
  function quoteLines(q) {
    if (!q) return [];
    const lines = [];
    if (q.unchanged) {
      lines.push(tt("That is the current lesson time — nothing would change and no fee would be recorded.",
        "یہی موجودہ وقت ہے — کچھ نہیں بدلے گا اور کوئی فیس درج نہیں ہوگی۔"));
      return lines;
    }
    if (!q.allowed) {
      if (q.reason === "learner_double_booked")
        lines.push(tt("The learner already has a lesson at that time. Please choose another time.",
          "طالب علم کی اس وقت پہلے سے کلاس ہے۔ براہ کرم دوسرا وقت چنیں۔"));
      else if (q.reason === "late_reschedule_blocked_by_policy")
        lines.push(tt("Lessons cannot be rescheduled this close to the start under the current policy. Please contact the other party or support.",
          "موجودہ پالیسی کے تحت اتنے قریب وقت تبدیل نہیں ہو سکتا۔ دوسرے فریق یا سپورٹ سے رابطہ کریں۔"));
      else if (q.reason === "booking_not_reschedulable")
        lines.push(tt("This booking cannot be rescheduled in its current state.",
          "یہ بکنگ موجودہ حالت میں تبدیل نہیں ہو سکتی۔"));
      else
        lines.push(tt(`That time is not available for this tutor (${q.reason || "slot unavailable"}). Please choose another time.`,
          "یہ وقت استاد کے لیے دستیاب نہیں۔ براہ کرم دوسرا وقت چنیں۔"));
      return lines;
    }
    const fee = q.fee || {};
    if (Number(q.fee_minor) > 0) {
      lines.push(tt(`Late reschedule fee: ${money(fee.currency, q.fee_minor)} (${fee.fee_percent}% of the lesson price${fee.capped ? ", capped" : ""}).`,
        `تاخیر سے تبدیلی کی فیس: ${money(fee.currency, q.fee_minor)} (سبق قیمت کا ${fee.fee_percent}٪)۔`));
      lines.push(fee.payments_enabled
        ? tt("The fee will be recorded on this booking.", "فیس اس بکنگ پر درج ہو جائے گی۔")
        : tt("The fee is only recorded for now — no payment will be taken.",
            "فیس ابھی صرف درج ہوگی — کوئی ادائیگی نہیں لی جائے گی۔"));
    } else {
      lines.push(tt(`Free: this is more than ${fee.free_window_hours ?? 12} hours before the lesson.`,
        `مفت: یہ سبق سے ${fee.free_window_hours ?? 12} گھنٹے سے زیادہ پہلے ہے۔`));
    }
    lines.push(tt(`New time: ${when(q.proposed_starts_at)} (${q.lesson_minutes} minutes). The other party will be notified.`,
      `نیا وقت: ${when(q.proposed_starts_at)} (${q.lesson_minutes} منٹ)۔ دوسرے فریق کو اطلاع ملے گی۔`));
    return lines;
  }

  /* ---- pure: upload intent status ---- */
  const STATUS_LABEL = {
    pending: ["Waiting for upload", "اپلوڈ کا انتظار"],
    completed: ["Uploaded", "اپلوڈ ہو گیا"],
    expired: ["Expired — please upload again", "مدت ختم — دوبارہ اپلوڈ کریں"],
    cancelled: ["Cancelled", "منسوخ"],
    abandoned: ["Abandoned", "چھوڑ دیا گیا"],
  };
  function intentStatusHtml(i) {
    const label = STATUS_LABEL[i.status] || [i.status, i.status];
    const link = i.link
      ? ` · ${esc(tt("attached to", "منسلک"))} ${esc(String(i.link.target_kind).replace(/_/g, " "))}` : "";
    const purge = i.object_purge_status === "pending"
      ? `<br><span class="fn-meta">${esc(tt("The uploaded copy is queued for removal.", "اپلوڈ شدہ نقل ہٹانے کی قطار میں ہے۔"))}</span>` : "";
    return `<li><b>${esc(i.purpose)}</b> — ${esc(tt(label[0], label[1]))}${link}
      <span class="fn-meta">(${esc(when(i.created_at))})</span>${purge}
      ${i.status === "pending"
        ? ` <button class="btn btn-ghost btn-sm" type="button" data-p20c-abandon="${esc(i.id)}">${esc(tt("Abandon", "چھوڑ دیں"))}</button>` : ""}
      </li>`;
  }
  function intentListHtml(intents, emptyText) {
    if (!intents?.length)
      return `<p class="note">${esc(emptyText || tt("No uploads yet.", "ابھی کوئی اپلوڈ نہیں۔"))}</p>`;
    return `<ul>${intents.map(intentStatusHtml).join("")}</ul>
      <p class="fn-meta">${esc(tt("Files are not virus-scanned yet (scanner hook not configured).",
        "فائلیں ابھی وائرس اسکین نہیں ہوتیں۔"))}</p>`;
  }

  /* ---- upload form helper ---- */
  const formConfig = () => rpc("tuvio_upload_form_config", { p_api_version: "v1" });
  const myIntents = (limit) =>
    rpc("tuvio_my_upload_intents", { p_api_version: "v1", p_limit: limit || 50 });
  const abandon = (intentId) =>
    rpc("tuvio_upload_intent_abandon", { p_intent_id: intentId, p_api_version: "v1" });
  const attach = (intentId, targetKind, targetId) =>
    rpc("tuvio_upload_intent_attach", {
      p_intent_id: intentId, p_target_kind: targetKind,
      p_target_id: targetId, p_api_version: "v1" });

  async function uploadAndAttach(file, purpose, targetKind, targetId, onStatus) {
    const say = (stage, intent) => { try { onStatus?.(stage, intent || null); } catch { /* UI only */ } };
    say("intent");
    let completed;
    if (window.LerestaUploads?.uploadFile) {
      completed = await window.LerestaUploads.uploadFile(file, purpose);
    } else {
      const intent = await rpc("tuvio_upload_intent_create", {
        p_purpose: purpose, p_mime_type: file.type,
        p_size_bytes: file.size, p_api_version: "v1" });
      say("uploading", intent);
      const up = await db().storage.from(intent.bucket)
        .upload(intent.storage_path, file, { contentType: file.type, upsert: false });
      if (up?.error) {
        try { await abandon(intent.id); } catch { /* best effort */ }
        throw new Error(up.error.message || "Upload failed");
      }
      say("verifying", intent);
      completed = await rpc("tuvio_upload_intent_complete",
        { p_intent_id: intent.id, p_api_version: "v1" });
    }
    say("attaching", completed);
    const linked = await attach(completed.id, targetKind, targetId);
    say("attached", linked);
    return linked;
  }

  async function mountMyUploads(el) {
    if (!el) return;
    const data = await myIntents(50);
    el.innerHTML = `<h3>${esc(tt("My uploads", "میرے اپلوڈ"))}</h3>`
      + intentListHtml(data.intents);
    el.querySelectorAll("[data-p20c-abandon]").forEach((b) =>
      b.addEventListener("click", async () => {
        b.disabled = true;
        try { await abandon(b.dataset.p20cAbandon); mountMyUploads(el); }
        catch (e) { b.disabled = false; window.alert(e.message || String(e)); }
      }));
  }
  async function mountAdminUploads(el) {
    if (!el) return;
    const data = await rpc("tuvio_admin_upload_intents", { p_limit: 50 });
    const counts = (data.counts || [])
      .map((c) => `${esc(c.purpose)}/${esc(c.status)}: ${esc(c.n)}`).join(" · ");
    el.innerHTML = `<h3>${esc(tt("Upload intents", "اپلوڈ اجازتیں"))}</h3>`
      + (counts ? `<p class="fn-meta">${counts}</p>` : "")
      + (data.purge_pending_total
        ? `<p class="note amber">${esc(tt(`${data.purge_pending_total} abandoned/expired object(s) queued for purge (Storage API purge is setup_required).`,
            `${data.purge_pending_total} اشیاء ہٹانے کی قطار میں ہیں۔`))}</p>` : "")
      + intentListHtml((data.intents || []).map((i) =>
          ({ ...i, purpose: `${i.purpose} · ${String(i.owner_id || "").slice(0, 8)}…` })));
  }

  /* ---- reschedule dialog ---- */
  const quoteReschedule = (bookingId, startsAtIso, minutes) =>
    rpc("tuvio_quote_reschedule", {
      p_booking_id: bookingId, p_starts_at: startsAtIso,
      p_lesson_minutes: minutes || null });
  const reschedule = (bookingId, startsAtIso, minutes) =>
    rpc("tuvio_reschedule_booking_v2", {
      p_booking_id: bookingId, p_starts_at: startsAtIso,
      p_lesson_minutes: minutes || null });

  function openRescheduleDialog(bookingId) {
    if (typeof document === "undefined") return;
    const d = document.createElement("dialog");
    d.innerHTML = `<form method="dialog" style="max-width:28rem">
      <h3>${esc(tt("Reschedule lesson", "سبق کا وقت بدلیں"))}</h3>
      <p><label>${esc(tt("New start time", "نیا آغاز وقت"))}<br>
        <input type="datetime-local" name="starts_at" required></label></p>
      <div data-p20c-quote aria-live="polite"></div>
      <p style="display:flex;gap:.5rem;justify-content:flex-end;flex-wrap:wrap">
        <button class="btn btn-ghost btn-sm" value="cancel" formnovalidate>${esc(tt("Keep booking", "بکنگ برقرار رکھیں"))}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-p20c-check>${esc(tt("Check time & fee", "وقت اور فیس دیکھیں"))}</button>
        <button class="btn btn-sm" type="button" data-p20c-confirm disabled>${esc(tt("Confirm reschedule", "تبدیلی کی تصدیق کریں"))}</button>
      </p></form>`;
    document.body.appendChild(d);
    const input = d.querySelector("[name=starts_at]");
    const box = d.querySelector("[data-p20c-quote]");
    const confirmBtn = d.querySelector("[data-p20c-confirm]");
    let quotedIso = null;
    const chosenIso = () => input.value ? new Date(input.value).toISOString() : null;
    input.addEventListener("change", () => { confirmBtn.disabled = true; quotedIso = null; });
    d.querySelector("[data-p20c-check]").addEventListener("click", async () => {
      const iso = chosenIso();
      if (!iso) { box.innerHTML = `<p class="note amber">${esc(tt("Choose a new time first.", "پہلے نیا وقت چنیں۔"))}</p>`; return; }
      box.innerHTML = `<p>${esc(tt("Checking…", "جانچ ہو رہی ہے…"))}</p>`;
      try {
        const q = await quoteReschedule(bookingId, iso);
        box.innerHTML = quoteLines(q).map((l) => `<p>${esc(l)}</p>`).join("");
        quotedIso = q.allowed && !q.unchanged ? iso : null;
        confirmBtn.disabled = !quotedIso;
      } catch (e) {
        box.innerHTML = `<p class="note amber" role="alert">${esc(e.message || String(e))}</p>`;
        confirmBtn.disabled = true;
      }
    });
    confirmBtn.addEventListener("click", async () => {
      if (!quotedIso || chosenIso() !== quotedIso) return;
      confirmBtn.disabled = true;
      try {
        const r = await reschedule(bookingId, quotedIso);
        box.innerHTML = `<p>${esc(r.unchanged
          ? tt("Nothing changed — that was already the lesson time.", "کچھ نہیں بدلا — یہی وقت تھا۔")
          : tt("Lesson rescheduled. The other party has been notified; any fee is only recorded, no payment taken.",
               "سبق کا وقت بدل گیا۔ دوسرے فریق کو اطلاع مل گئی؛ فیس صرف درج ہے، ادائیگی نہیں لی گئی۔"))}</p>`;
        setTimeout(() => { d.close(); if (typeof render === "function") render(false); }, 900);
      } catch (e) {
        box.innerHTML = `<p class="note amber" role="alert">${esc(e.message || String(e))}</p>`;
      }
    });
    d.addEventListener("close", () => d.remove());
    if (typeof d.showModal === "function") d.showModal();
  }

  function addRescheduleButtons() {
    if (typeof document === "undefined") return;
    const seen = new Set();
    document.querySelectorAll("[data-transition][data-booking]").forEach((b) => {
      const id = b.dataset.booking;
      if (!id || seen.has(id)) return;
      seen.add(id);
      const host = b.parentElement;
      if (!host || host.querySelector(`[data-p20c-reschedule="${CSS.escape(id)}"]`)) return;
      const btn = document.createElement("button");
      btn.className = "btn btn-ghost btn-sm";
      btn.type = "button";
      btn.dataset.p20cReschedule = id;
      btn.textContent = tt("Reschedule", "وقت بدلیں");
      btn.addEventListener("click", () => openRescheduleDialog(id));
      host.appendChild(btn);
    });
  }

  if (typeof document !== "undefined") {
    const tick = () => {
      addRescheduleButtons();
      const mine = document.getElementById("my-uploads");
      if (mine && !mine.dataset.p20cMounted) {
        mine.dataset.p20cMounted = "1";
        mountMyUploads(mine).catch(() => { delete mine.dataset.p20cMounted; });
      }
      const adm = document.getElementById("admin-uploads");
      if (adm && !adm.dataset.p20cMounted) {
        adm.dataset.p20cMounted = "1";
        mountAdminUploads(adm).catch(() => { delete adm.dataset.p20cMounted; });
      }
    };
    if (typeof MutationObserver !== "undefined" && document.body) {
      new MutationObserver(() => {
        clearTimeout(window.__p20cT);
        window.__p20cT = setTimeout(tick, 200);
      }).observe(document.body, { childList: true, subtree: false });
    }
    setTimeout(tick, 500); setTimeout(tick, 1600);
  }

  const api = { quoteLines, intentStatusHtml, intentListHtml,
    quoteReschedule, reschedule, openRescheduleDialog,
    formConfig, myIntents, abandon, attach, uploadAndAttach,
    mountMyUploads, mountAdminUploads,
    rpcs: ["tuvio_quote_reschedule", "tuvio_reschedule_booking_v2",
           "tuvio_upload_form_config", "tuvio_upload_intent_attach",
           "tuvio_upload_intent_abandon", "tuvio_admin_upload_intents",
           "tuvio_my_upload_intents"] };
  if (typeof window !== "undefined") {
    window.LerestaPhase20C = api;
    window.LerestaUploadForms = { uploadAndAttach, formConfig,
      myIntents, abandon, attach, mountMyUploads, mountAdminUploads };
  }
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
