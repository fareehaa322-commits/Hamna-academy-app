"use strict";
/* Phase 17B (2026-12-17): reschedule/cancel fee calculation, record-only
   (migration 0062, checklist row 73 remainder).
   - Before a cancel / no-show / reschedule is confirmed, the server
     quote (tuvio_quote_booking_change) is shown: free inside the free
     window (default 12h), otherwise the admin-set fee % of the lesson
     price (capped). Teacher late-cancel / teacher no-show shows the
     make-up-or-credit entitlement and no fee.
   - Fees are only recorded (ledger + record-only invoice). While
     payments are OFF nothing is charged; the dialog says so plainly.
   - Fee history is appended under booking cards from
     tuvio_booking_fee_ledger (RLS: own rows or admin).
   - Admin helpers: policy form + recent fee records with waive.
   Leresta independent marketplace; HAMNA separate/unlinked.
   Payments/home-tuition/verification-fee OFF. No new route, noindex
   unchanged. Parent adds the script tag after phase16c.js. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const db = () => window.TuvioAPI?.browserClient?.();
  const api = () => window.TuvioFunctional?.api;
  const unwrap = (res) => { if (res?.error) throw new Error(res.error.message || "Request failed"); return res?.data; };
  const rpc = async (name, args) => unwrap(await db().rpc(name, args || {}));
  const money = (q) => `${q.currency || "USD"} ${Number(q.fee_amount || 0).toFixed(2)}`;

  const quote = (bookingId, action) =>
    rpc("tuvio_quote_booking_change", { p_booking_id: bookingId, p_action: action });

  function quoteLines(q) {
    const lines = [];
    if (!q.allowed) {
      lines.push(tt("This change is not allowed under the current policy.",
        "موجودہ پالیسی کے تحت یہ تبدیلی ممکن نہیں۔"));
      if (q.reason === "late_cancellation_blocked_by_policy" ||
          q.reason === "late_reschedule_blocked_by_policy")
        lines.push(tt(`Lessons cannot be changed within ${q.free_window_hours} hours of the start. Please contact the other party or support.`,
          `سبق شروع ہونے سے ${q.free_window_hours} گھنٹے کے اندر تبدیلی نہیں ہو سکتی۔ دوسرے فریق یا سپورٹ سے رابطہ کریں۔`));
      return lines;
    }
    if (q.entitlement === "makeup_or_credit")
      lines.push(tt("No fee. The learner is entitled to a make-up class or a refund/credit.",
        "کوئی فیس نہیں۔ طالب علم متبادل کلاس یا رقم واپسی/کریڈٹ کا حقدار ہے۔"));
    else if (Number(q.fee_minor) > 0) {
      lines.push(tt(`Late change fee: ${money(q)} (${q.fee_percent}% of the lesson price${q.capped ? ", capped" : ""}).`,
        `تاخیر سے تبدیلی کی فیس: ${money(q)} (سبق کی قیمت کا ${q.fee_percent}%${q.capped ? "، حد کے ساتھ" : ""})۔`));
      lines.push(q.payments_enabled
        ? tt("The fee will be recorded on this booking.", "فیس اس بکنگ پر درج ہو جائے گی۔")
        : tt("The fee is only recorded for now — no payment will be taken.",
            "فیس ابھی صرف درج ہوگی — کوئی ادائیگی نہیں لی جائے گی۔"));
    } else
      lines.push(tt(`Free: this is more than ${q.free_window_hours} hours before the lesson.`,
        `مفت: سبق سے ${q.free_window_hours} گھنٹے سے زیادہ پہلے ہے۔`));
    return lines;
  }

  function confirmDialog(title, lines) {
    return new Promise((resolve) => {
      if (typeof document === "undefined" || !document.createElement) return resolve(false);
      const d = document.createElement("dialog");
      d.innerHTML = `<form method="dialog" style="max-width:26rem">
        <h3>${esc(title)}</h3>
        ${lines.map((l) => `<p>${esc(l)}</p>`).join("")}
        <div style="display:flex;gap:.5rem;justify-content:flex-end">
          <button class="btn btn-ghost btn-sm" value="cancel">${esc(tt("Keep booking", "بکنگ برقرار رکھیں"))}</button>
          <button class="btn btn-sm" value="ok">${esc(tt("Confirm", "تصدیق کریں"))}</button>
        </div></form>`;
      document.body.appendChild(d);
      d.addEventListener("close", () => { const ok = d.returnValue === "ok"; d.remove(); resolve(ok); });
      if (typeof d.showModal === "function") d.showModal();
      else { d.remove(); resolve(window.confirm([title, ...lines].join("\n\n"))); }
    });
  }

  /* Quote first; only run perform() after the user confirms the exact
     fee/entitlement the server quoted. Returns true when performed. */
  async function confirmChange(bookingId, action, perform) {
    const q = await quote(bookingId, action);
    const titles = {
      cancel: tt("Cancel this lesson?", "یہ سبق منسوخ کریں؟"),
      reschedule: tt("Reschedule this lesson?", "یہ سبق نئے وقت پر رکھیں؟"),
      no_show_learner: tt("Mark learner no-show?", "طالب علم کو غیر حاضر درج کریں؟"),
      no_show_tutor: tt("Mark tutor no-show?", "استاد کو غیر حاضر درج کریں؟")
    };
    if (!q.allowed) { await confirmDialog(titles[action] || action, quoteLines(q)); return false; }
    const ok = await confirmDialog(titles[action] || action, quoteLines(q));
    if (!ok) return false;
    await perform(q);
    return true;
  }

  const refresh = () => {
    if (typeof render === "function") render(false);
    else window.location.reload();
  };

  /* Intercept the existing booking-card transition buttons for the
     fee-bearing actions; every other transition keeps its handler. */
  const ACTION_BY_STATUS = { cancelled: "cancel",
    no_show_learner: "no_show_learner", no_show_tutor: "no_show_tutor" };
  document.addEventListener("click", (ev) => {
    const b = ev.target.closest?.("[data-transition][data-booking]");
    if (!b || b.disabled) return;
    const action = ACTION_BY_STATUS[b.dataset.transition];
    if (!action) return;
    ev.preventDefault(); ev.stopPropagation();
    b.disabled = true;
    confirmChange(b.dataset.booking, action, async () => {
      await api().transitionBooking(b.dataset.booking, b.dataset.transition);
    }).then((done) => { if (done) refresh(); else b.disabled = false; })
      .catch((e) => { b.disabled = false; window.alert(e.message || String(e)); });
  }, true);

  /* Reschedule has no card button yet; callers use this helper so the
     quote is always shown before tuvio_reschedule_booking runs. */
  async function rescheduleWithQuote(bookingId, startsAtIso, lessonMinutes) {
    return confirmChange(bookingId, "reschedule", async () => {
      await api().rescheduleBooking(bookingId, startsAtIso, lessonMinutes);
      refresh();
    });
  }

  /* Fee history under booking cards (own ledger rows only, via RLS). */
  let historyDone = false;
  async function appendHistory() {
    if (historyDone || !db() || !window.TuvioFunctional?.state?.user) return;
    const cards = document.querySelectorAll("[data-transition][data-booking]");
    if (!cards.length) return;
    historyDone = true;
    try {
      const rows = unwrap(await db().from("tuvio_booking_fee_ledger")
        .select("booking_id,event_type,fee_amount,currency,entitlement,status,created_at")
        .order("created_at")) || [];
      const byBooking = {};
      rows.forEach((r) => { (byBooking[r.booking_id] ||= []).push(r); });
      const seen = new Set();
      cards.forEach((b) => {
        const id = b.dataset.booking;
        if (seen.has(id) || !byBooking[id]) return;
        seen.add(id);
        const html = byBooking[id].map((r) => {
          const what = r.entitlement === "makeup_or_credit"
            ? tt("make-up class or credit", "متبادل کلاس یا کریڈٹ")
            : Number(r.fee_amount) > 0
              ? `${r.currency} ${Number(r.fee_amount).toFixed(2)}${r.status === "waived" ? " (" + tt("waived", "معاف") + ")" : ""}`
              : tt("no fee", "کوئی فیس نہیں");
          return `<li>${esc(r.event_type.replace(/_/g, " "))}: ${esc(what)}</li>`;
        }).join("");
        b.closest(".card, article, li, div")?.insertAdjacentHTML("beforeend",
          `<div class="note"><b>${esc(tt("Cancellation / reschedule history", "منسوخی / تبدیلی کی تاریخ"))}</b><ul>${html}</ul></div>`);
      });
    } catch (_) { /* history is informational; never block bookings */ }
  }
  new MutationObserver(() => { clearTimeout(window.__p17bT);
    window.__p17bT = setTimeout(appendHistory, 250); })
    .observe(document.body, { childList: true, subtree: false });
  setTimeout(appendHistory, 600);

  /* ---------------------------------------------------------- admin */
  async function mountAdminPolicy(el) {
    if (!el) return;
    const row = unwrap(await db().from("tuvio_settings").select("value")
      .eq("key", "business_settings").maybeSingle());
    const v = row?.value || {};
    const num = (name, label, val) =>
      `<label>${esc(label)} <input name="${name}" type="number" min="0" value="${esc(val ?? "")}"></label>`;
    el.innerHTML = `<form data-cancel-fee-policy>
      <h3>${esc(tt("Cancellation / reschedule fees", "منسوخی / تبدیلی کی فیس"))}</h3>
      <p class="note">${esc(tt("Fees are recorded only while payments are OFF — nothing is charged. Teacher-missed lessons always give a make-up class or credit, never a fee.",
        "ادائیگی بند ہونے تک فیس صرف درج ہوتی ہے — کچھ وصول نہیں ہوتا۔ استاد کی چھوٹی کلاس پر ہمیشہ متبادل کلاس یا کریڈٹ ملتا ہے، فیس کبھی نہیں۔"))}</p>
      ${num("cancellation_hours", tt("Free window (hours)", "مفت مدت (گھنٹے)"), v.cancellation_hours ?? 12)}
      ${num("late_cancel_fee_percent", tt("Late cancel fee %", "تاخیر منسوخی فیس %"), v.late_cancel_fee_percent ?? 50)}
      ${num("late_reschedule_fee_percent", tt("Late reschedule fee %", "تاخیر تبدیلی فیس %"), v.late_reschedule_fee_percent ?? 25)}
      ${num("no_show_learner_fee_percent", tt("Learner no-show fee %", "طالب علم غیر حاضری فیس %"), v.no_show_learner_fee_percent ?? 100)}
      ${num("cancel_fee_cap_percent", tt("Fee cap (% of lesson price)", "فیس کی حد (سبق قیمت کا %)"), v.cancel_fee_cap_percent ?? 100)}
      ${num("cancel_fee_cap_minor", tt("Fee cap (minor units, 0 = none)", "فیس کی حد (چھوٹی اکائی، 0 = کوئی نہیں)"), v.cancel_fee_cap_minor ?? 0)}
      <label>${esc(tt("Late cancel action", "تاخیر منسوخی پر عمل"))}
        <select name="late_cancel_action">
          <option value="fee" ${v.late_cancel_action !== "block" ? "selected" : ""}>${esc(tt("Allow + record fee", "اجازت + فیس درج"))}</option>
          <option value="block" ${v.late_cancel_action === "block" ? "selected" : ""}>${esc(tt("Block", "روک دیں"))}</option>
        </select></label>
      <button class="btn btn-sm" type="submit">${esc(tt("Save policy", "پالیسی محفوظ کریں"))}</button>
      <span data-policy-result role="status"></span></form>
      <div data-fee-ledger></div>`;
    el.querySelector("[data-cancel-fee-policy]").onsubmit = async (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target); const patch = {};
      ["cancellation_hours", "late_cancel_fee_percent", "late_reschedule_fee_percent",
       "no_show_learner_fee_percent", "cancel_fee_cap_percent", "cancel_fee_cap_minor"]
        .forEach((k) => { patch[k] = Number(f.get(k)); });
      patch.late_cancel_action = f.get("late_cancel_action");
      const out = el.querySelector("[data-policy-result]");
      try {
        const pol = await rpc("tuvio_admin_set_cancel_fee_policy", { p_patch: patch });
        out.textContent = tt(`Saved (policy v${pol.policy_version}).`, `محفوظ ہو گئی (پالیسی v${pol.policy_version})۔`);
      } catch (e) { out.textContent = e.message || String(e); }
    };
    await mountAdminLedger(el.querySelector("[data-fee-ledger]"));
  }

  async function mountAdminLedger(el) {
    if (!el) return;
    const rows = unwrap(await db().from("tuvio_booking_fee_ledger")
      .select("id,event_type,fee_amount,currency,entitlement,status,policy_version,created_at")
      .order("created_at", { ascending: false }).limit(50)) || [];
    el.innerHTML = `<h4>${esc(tt("Recent fee records", "حالیہ فیس ریکارڈ"))}</h4>` +
      (rows.length ? `<ul>${rows.map((r) => `<li>${esc(r.event_type.replace(/_/g, " "))} — ${
        r.entitlement ? esc(tt("make-up/credit", "متبادل/کریڈٹ"))
          : `${esc(r.currency)} ${Number(r.fee_amount).toFixed(2)}`} · ${esc(r.status)} · v${esc(r.policy_version)}
        ${r.status === "recorded_no_charge" && Number(r.fee_amount) > 0
          ? `<button class="btn btn-ghost btn-sm" data-waive="${esc(r.id)}">${esc(tt("Waive", "معاف کریں"))}</button>` : ""}
        </li>`).join("")}</ul>`
        : `<p class="note">${esc(tt("No fee records yet.", "ابھی کوئی فیس ریکارڈ نہیں۔"))}</p>`);
    el.querySelectorAll("[data-waive]").forEach((b) => b.onclick = async () => {
      b.disabled = true;
      try {
        await rpc("tuvio_admin_waive_booking_fee",
          { p_ledger_id: b.dataset.waive, p_reason: "waived from admin panel" });
        await mountAdminLedger(el);
      } catch (e) { b.disabled = false; window.alert(e.message || String(e)); }
    });
  }

  const adminEl = document.getElementById("cancel-fee-admin");
  if (adminEl) mountAdminPolicy(adminEl).catch(() => {});

  window.LerestaCancelFees = { quote, confirmChange, rescheduleWithQuote,
    mountAdminPolicy, mountAdminLedger,
    rpcs: ["tuvio_quote_booking_change", "tuvio_admin_waive_booking_fee",
           "tuvio_admin_set_cancel_fee_policy"] };
})();
