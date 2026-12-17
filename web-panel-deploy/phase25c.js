"use strict";
/* Phase 25C (2026-12-17): CEO decision approvals + aggregate export
   (migration 0087), route /ceo/decisions. Rows 96/97/100: an admin /
   platform_settings holder proposes a sensitive-config change
   (commission, prices, markets, policy, expenditure, high-risk);
   the CEO (otherwise read-only) or super admin approves or rejects
   with a reason -- never their own proposal. Approval applies only
   allowlisted business_settings keys server-side. Payments, home
   tuition and the verification fee can NEVER be enabled here; the
   server refuses with a named error this page shows verbatim.
   Expenditure approval is record-only and moves no money. Aggregate
   export is counts/sums only, no personal data or secrets.
   Leresta independent marketplace; HAMNA separate/unlinked, Quran
   only a subject category. Payments/home/verification OFF; noindex
   (coordinator adds the /ceo/decisions header). Coordinator wires
   the script tag after phase24c.js -- see README-patch.md. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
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
  const myId = () => state().user?.id || state().profile?.id;
  const when = (iso) => {
    try {
      return iso ? new Date(iso).toLocaleString(undefined,
        { dateStyle: "medium", timeStyle: "short" }) : "";
    } catch { return String(iso || ""); }
  };
  const errHtml = (e) => `<p class="note amber" role="alert"><b>${esc(tt(
    "That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`;
  const okHtml = (m) => `<p class="note" role="status">${esc(m)}</p>`;
  const pageHead = (title, lead) => `<section class="page-head"><div class="wrap">
    <p class="crumbs"><a href="/">${esc(tt("Home", "ہوم"))}</a> &nbsp;/&nbsp; ${esc(title)}</p>
    <h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></section>`;
  const downloadFile = (name, text, type) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  const CATEGORIES = ["commission", "pricing", "markets", "policy",
    "expenditure", "high_risk"];
  const statusLabel = (s) => ({
    pending: tt("Pending decision", "فیصلہ باقی"),
    approved_applied: tt("Approved & applied", "منظور اور نافذ"),
    rejected: tt("Rejected", "مسترد"),
    expired: tt("Expired", "میعاد ختم"),
    cancelled: tt("Cancelled", "منسوخ")
  }[s] || String(s || ""));
  const fmtVal = (v) => v === null || v === undefined ? "—"
    : Array.isArray(v) ? v.join(", ") : String(v);

  /* Parse one form value by its allowlist spec. The server
     re-validates everything, including the hard refusals
     (payments/home/verification ON, recording default ON). */
  function parseChangeValue(spec, raw) {
    const s = String(raw ?? "").trim();
    if (!spec) throw new Error("Unknown setting");
    if (spec.type === "number" || spec.type === "integer") {
      const n = Number(s);
      if (s === "" || !Number.isFinite(n)) throw new Error("Enter a number");
      if (spec.type === "integer" && !Number.isInteger(n))
        throw new Error("Enter a whole number");
      return n;
    }
    if (spec.type === "boolean") {
      if (s !== "true" && s !== "false") throw new Error("Choose true or false");
      return s === "true";
    }
    if (spec.type === "country_codes")
      return s.split(/[,\s]+/).filter(Boolean).map((c) => c.toUpperCase());
    return s; // enum
  }
  function diffRows(req) {
    return Object.entries(req?.changes || {}).map(([k, v]) => ({
      key: k, from: req.current_snapshot?.[k] ?? null, to: v }));
  }
  function requestHtml(req, viewer) {
    const status = req.effective_status || req.status;
    const mine = String(req.proposed_by) === String(myId());
    const canDecide = !!viewer?.can_decide && status === "pending" && !mine;
    const diffs = diffRows(req);
    return `<div class="card" data-p25c-req="${esc(req.id)}">
      <h3>${esc(req.title)}</h3>
      <p><span class="fn-meta">${esc(req.category)} · ${esc(statusLabel(status))}
        · ${esc(tt("proposed by", "تجویز کنندہ"))} ${esc(req.proposer_role || "")}
        · ${esc(when(req.created_at))}
        · ${esc(tt("expires", "میعاد"))} ${esc(when(req.expires_at))}</span></p>
      <p>${esc(req.rationale)}</p>
      ${diffs.length ? `<div style="overflow-x:auto"><table><thead><tr>
        <th>${esc(tt("Setting", "ترتیب"))}</th><th>${esc(tt("Now", "اب"))}</th>
        <th>${esc(tt("Proposed", "تجویز"))}</th></tr></thead><tbody>
        ${diffs.map((d) => `<tr><td dir="ltr">${esc(d.key)}</td>
          <td dir="ltr">${esc(fmtVal(d.from))}</td>
          <td dir="ltr"><b>${esc(fmtVal(d.to))}</b></td></tr>`).join("")}
        </tbody></table></div>` : ""}
      ${req.amount != null ? `<p>${esc(tt("Amount (record-only, no money moves)",
        "رقم (صرف ریکارڈ، رقم نہیں چلتی)"))}: <b dir="ltr">${esc(req.currency)} ${esc(req.amount)}</b></p>` : ""}
      ${req.decision_reason ? `<p class="fn-meta">${esc(tt("Decision reason",
        "فیصلے کی وجہ"))} (${esc(req.decider_role || "")}): ${esc(req.decision_reason)}</p>` : ""}
      ${canDecide ? `<form data-p25c-decide="${esc(req.id)}">
        <label>${esc(tt("Decision reason (required)", "فیصلے کی وجہ (لازمی)"))}
          <input name="reason" required minlength="3" maxlength="1000"></label>
        <div class="form-actions">
          <button class="btn btn-primary" type="submit" name="approve" value="1">${esc(tt(
            "Approve & apply", "منظور کریں اور نافذ کریں"))}</button>
          <button class="btn" type="submit" name="approve" value="0">${esc(tt(
            "Reject", "مسترد کریں"))}</button>
        </div></form>` : ""}
      ${mine && status === "pending" ? `<form data-p25c-cancel="${esc(req.id)}">
        <label>${esc(tt("Cancel reason", "منسوخی کی وجہ"))}
          <input name="reason" required minlength="3" maxlength="1000"></label>
        <div class="form-actions"><button class="btn" type="submit">${esc(tt(
          "Cancel my proposal", "میری تجویز منسوخ کریں"))}</button></div></form>` : ""}
    </div>`;
  }

  async function mountDecisions(el) {
    if (!state().user) {
      el.innerHTML = `<p class="note">${esc(tt("Please sign in first.",
        "براہ کرم پہلے سائن ان کریں۔"))} <a href="/login">${esc(tt(
        "Sign in", "سائن ان"))}</a></p>`;
      return;
    }
    let list, allow;
    try {
      [list, allow] = await Promise.all([
        rpc("tuvio_ceo_decision_list", {}),
        rpc("tuvio_ceo_decision_allowlist", {})]);
    } catch (e) {
      el.innerHTML = `<p class="note amber">${esc(tt(
        "CEO decisions are for admin / platform-settings holders and the CEO. The server refused this account:",
        "CEO فیصلے ایڈمن / platform-settings اور CEO کے لیے ہیں۔ سرور نے رد کیا:"))} ${esc(e.message)}</p>`;
      return;
    }
    const viewer = list.viewer || {};
    const keys = Object.entries(allow.keys || {});
    const keyOptions = (sel) => keys.map(([k, spec]) =>
      `<option value="${esc(k)}"${k === sel ? " selected" : ""}>${esc(k)} (${esc(spec.category)})</option>`).join("");
    const changeRow = (i) => `<div class="form-grid">
      <label>${esc(tt("Setting", "ترتیب"))} ${i + 1}
        <select name="key${i}"><option value="">—</option>${keyOptions()}</select></label>
      <label>${esc(tt("New value", "نئی قدر"))}
        <input name="value${i}" dir="ltr" placeholder="${esc(tt(
          "number, true/false, rule, or PK, GB, US", "عدد، true/false، اصول، یا PK, GB, US"))}"></label>
    </div>`;
    el.innerHTML = `
      <p class="note">${esc(tt(
        "Sensitive changes need two people: an admin proposes, the CEO (or super admin) approves or rejects with a reason — nobody can decide their own proposal. Approval applies only allowlisted settings. Payments, home tuition and the verification fee can never be switched ON here; they stay OFF until owner testing and approval outside this page. The CEO account is otherwise read-only. Expenditure approval is a record only and moves no money.",
        "حساس تبدیلی کے لیے دو افراد چاہئیں: ایڈمن تجویز کرے، CEO منظور یا مسترد کرے — کوئی اپنی تجویز کا فیصلہ نہیں کر سکتا۔ ادائیگی، گھر ٹیوشن اور verification فیس یہاں آن نہیں ہو سکتیں؛ بند رہیں گی۔"))}</p>
      <div class="card"><h3>${esc(tt("Current sensitive settings", "موجودہ حساس ترتیبات"))}</h3>
        <div style="overflow-x:auto"><table><tbody>
        ${Object.entries(allow.current || {}).map(([k, v]) =>
          `<tr><td dir="ltr">${esc(k)}</td><td dir="ltr">${esc(fmtVal(v))}</td></tr>`).join("")}
        </tbody></table></div></div>
      ${viewer.can_propose ? `<div class="card"><h3>${esc(tt(
        "Propose a decision", "فیصلے کی تجویز"))}</h3>
        <form id="p25c-propose">
          <div class="form-grid">
            <label>${esc(tt("Category", "قسم"))}<select name="category">
              ${CATEGORIES.map((c) => `<option>${esc(c)}</option>`).join("")}</select></label>
            <label>${esc(tt("Expires in (days)", "میعاد (دن)"))}
              <input name="expiry_days" type="number" min="1" max="90" value="14" required></label>
          </div>
          <label>${esc(tt("Title", "عنوان"))}
            <input name="title" required minlength="3" maxlength="200"></label>
          <label>${esc(tt("Why is this needed? (rationale)", "یہ کیوں ضروری ہے؟"))}
            <textarea name="rationale" required minlength="10" maxlength="2000" rows="3"></textarea></label>
          ${changeRow(0)}${changeRow(1)}${changeRow(2)}
          <div class="form-grid">
            <label>${esc(tt("Expenditure amount (expenditure/high-risk only)",
              "خرچ رقم (صرف expenditure/high-risk)"))}
              <input name="amount" type="number" min="0" step="0.01"></label>
            <label>${esc(tt("Currency", "کرنسی"))}
              <input name="currency" value="USD" maxlength="3" dir="ltr"></label>
          </div>
          <p class="fn-meta">${esc(tt(
            "Market country codes are stored as the approved-markets decision record; switching markets on for learners is a separate step. Unsafe values (payments/home/verification ON, recording default ON) are refused by the server.",
            "ملک کوڈ منظور شدہ مارکیٹوں کا ریکارڈ ہیں؛ مارکیٹ آن کرنا الگ مرحلہ ہے۔ غیر محفوظ قدریں سرور رد کرے گا۔"))}</p>
          <div class="form-actions"><button class="btn btn-primary" type="submit">${esc(tt(
            "Send for CEO decision", "CEO فیصلے کے لیے بھیجیں"))}</button></div>
          <div aria-live="polite" id="p25c-propose-out"></div>
        </form></div>` : `<p class="note">${esc(tt(
          "Your account can decide proposals below but cannot propose (CEO is read-only apart from explicit approvals).",
          "آپ کا اکاؤنٹ فیصلہ کر سکتا ہے مگر تجویز نہیں (CEO صرف منظوری کے سوا read-only ہے)۔"))}</p>`}
      <div class="card"><h3>${esc(tt("Aggregate export (counts & sums only)",
        "مجموعی ایکسپورٹ (صرف گنتی و مجموعے)"))}</h3>
        <p class="fn-meta">${esc(tt(
          "No names, emails, IDs, contact details or secrets — totals by status and currency, credit sums, current commission/prices and the OFF flags. Every export is audit-logged.",
          "نام، ای میل، ID یا راز نہیں — صرف مجموعے۔ ہر ایکسپورٹ آڈٹ میں درج ہوتا ہے۔"))}</p>
        <div class="form-actions">
          <button class="btn" type="button" id="p25c-export-json">JSON</button>
          <button class="btn" type="button" id="p25c-export-csv">CSV</button>
        </div>
        <div aria-live="polite" id="p25c-export-out"></div>
      </div>
      <h3>${esc(tt("Decision requests", "فیصلے کی درخواستیں"))}</h3>
      <div id="p25c-list" aria-live="polite"></div>
      <div aria-live="polite" id="p25c-out"></div>`;

    const listBox = el.querySelector("#p25c-list");
    const out = el.querySelector("#p25c-out");
    const renderList = (reqs) => {
      listBox.innerHTML = reqs?.length
        ? reqs.map((r) => requestHtml(r, viewer)).join("")
        : `<p class="note">${esc(tt("No decision requests yet.",
            "ابھی کوئی فیصلے کی درخواست نہیں۔"))}</p>`;
      wire();
    };
    const refresh = async () => {
      const r = await rpc("tuvio_ceo_decision_list", {});
      renderList(r.requests || []);
    };
    function wire() {
      listBox.querySelectorAll("[data-p25c-decide]").forEach((form) =>
        form.addEventListener("submit", async (ev) => {
          ev.preventDefault();
          const approve = ev.submitter?.value === "1";
          const reason = new FormData(form).get("reason");
          try {
            const r = await rpc("tuvio_ceo_decision_decide", {
              p_id: form.dataset.p25cDecide, p_approve: approve,
              p_reason: reason });
            out.innerHTML = okHtml(approve
              ? tt("Approved and applied. Payments remain OFF.",
                   "منظور اور نافذ ہو گیا۔ ادائیگیاں بند رہیں گی۔")
              : tt("Rejected with your reason recorded.",
                   "وجہ کے ساتھ مسترد کر دیا گیا۔"));
            await refresh();
          } catch (e) { out.innerHTML = errHtml(e); }
        }));
      listBox.querySelectorAll("[data-p25c-cancel]").forEach((form) =>
        form.addEventListener("submit", async (ev) => {
          ev.preventDefault();
          try {
            await rpc("tuvio_ceo_decision_cancel", {
              p_id: form.dataset.p25cCancel,
              p_reason: new FormData(form).get("reason") });
            out.innerHTML = okHtml(tt("Proposal cancelled.",
              "تجویز منسوخ ہو گئی۔"));
            await refresh();
          } catch (e) { out.innerHTML = errHtml(e); }
        }));
    }
    renderList(list.requests || []);

    el.querySelector("#p25c-propose")?.addEventListener("submit",
      async (ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.target);
        const pout = el.querySelector("#p25c-propose-out");
        try {
          const changes = {};
          for (let i = 0; i < 3; i++) {
            const k = String(fd.get("key" + i) || "");
            if (!k) continue;
            changes[k] = parseChangeValue(allow.keys[k], fd.get("value" + i));
          }
          const amount = String(fd.get("amount") || "").trim();
          const r = await rpc("tuvio_ceo_decision_propose", {
            p_category: fd.get("category"), p_title: fd.get("title"),
            p_rationale: fd.get("rationale"), p_changes: changes,
            p_amount: amount === "" ? null : Number(amount),
            p_currency: String(fd.get("currency") || "USD").toUpperCase(),
            p_expiry_days: Number(fd.get("expiry_days") || 14) });
          pout.innerHTML = okHtml(tt(
            `Proposal sent for CEO decision; it expires ${when(r.expires_at)}. Nothing has changed yet.`,
            "تجویز CEO فیصلے کے لیے بھیج دی گئی؛ ابھی کچھ نہیں بدلا۔"));
          ev.target.reset();
          await refresh();
        } catch (e) { pout.innerHTML = errHtml(e); }
      });
    const doExport = async (format) => {
      const eout = el.querySelector("#p25c-export-out");
      try {
        const r = await rpc("tuvio_ceo_aggregate_export",
          { p_format: format });
        downloadFile(`leresta-ceo-aggregate.${format}`,
          format === "csv" ? r.csv : JSON.stringify(r, null, 2),
          format === "csv" ? "text/csv" : "application/json");
        eout.innerHTML = okHtml(tt(
          "Aggregate export downloaded (counts and sums only). This export was audit-logged.",
          "مجموعی ایکسپورٹ ڈاؤن لوڈ ہو گیا۔ آڈٹ میں درج ہوا۔"));
      } catch (e) { eout.innerHTML = errHtml(e); }
    };
    el.querySelector("#p25c-export-json")
      ?.addEventListener("click", () => doExport("json"));
    el.querySelector("#p25c-export-csv")
      ?.addEventListener("click", () => doExport("csv"));
  }

  /* ================= routes / nav (phase24a pattern) ================= */
  const P25C = {
    "ceo/decisions": [tt("CEO decisions", "CEO فیصلے"),
      tt("Two-person approval for commission, prices, markets and policy; aggregate-only export. Payments can never be enabled here.",
         "کمیشن، قیمت، مارکیٹ اور پالیسی کے لیے دو افراد کی منظوری؛ ادائیگی یہاں آن نہیں ہو سکتی۔"),
      mountDecisions]
  };
  if (typeof PAGES !== "undefined") {
    Object.entries(P25C).forEach(([name, [title, lead]]) => {
      PAGES[name] = () => pageHead(title, lead) +
        `<section class="section"><div class="wrap"><div id="fn-main"><p class="lead">${esc(tt("Loading…", "لوڈ ہو رہا ہے…"))}</p></div></div></section>`;
    });
  }
  const origAfter = (typeof window !== "undefined"
    && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p25cWrapped) {
    window.TuvioFunctional.__p25cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (P25C[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { await P25C[page][2](el); } catch (e) { el.innerHTML = errHtml(e); } }
      }
      tick();
    };
  }
  function navAdditions() {
    const nav = document.querySelector(".side nav");
    if (!nav || !state().user
        || !["admin", "super_admin", "ceo"].includes(role())) return;
    if (nav.querySelector('a[href="/ceo/decisions"]')) return;
    const a = document.createElement("a");
    a.href = "/ceo/decisions";
    a.textContent = tt("CEO decisions", "CEO فیصلے");
    nav.appendChild(a);
  }
  function tick() { navAdditions(); }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    new MutationObserver(() => {
      clearTimeout(window.__p25cT);
      window.__p25cT = setTimeout(tick, 160);
    }).observe(document.body, { childList: true, subtree: false });
    setTimeout(tick, 350); setTimeout(tick, 1400);
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && P25C[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { CATEGORIES, statusLabel, parseChangeValue, diffRows,
    requestHtml, routes: Object.keys(P25C),
    rpcs: ["tuvio_ceo_decision_list", "tuvio_ceo_decision_allowlist",
      "tuvio_ceo_decision_propose", "tuvio_ceo_decision_decide",
      "tuvio_ceo_decision_cancel", "tuvio_ceo_aggregate_export"] };
  if (typeof window !== "undefined") window.LerestaPhase25C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
