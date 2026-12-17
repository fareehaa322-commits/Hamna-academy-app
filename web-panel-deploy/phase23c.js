"use strict";
/* Phase 23C (2026-12-17): non-material requirement edit hint
   (migration 0081; rows 54/55 remainder). Load AFTER phase22a.js.
   - /my-requirements + /learner/requirements edit forms: replaces
     the old "every real change goes back to review" note with the
     accurate rule and shows a live prediction as the owner types:
     a small typo correction to the Goal description only (bounded,
     numbers unchanged) stays open/paused with no admin review;
     anything else (subject, level, budget, mode, place, times,
     age, a bigger rewrite) still goes to admin moderation.
   - The server classifies authoritatively (edit_class /
     material_reason in the RPC result); this hint mirrors the
     server bound so the owner is not surprised, it never decides.
   Leresta is an independent marketplace; HAMNA separate/unlinked,
   Quran is only a subject. Payments/home tuition/verification fee
   stay OFF. Contact and address details are never asked for. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);

  /* Mirror of the server bound (0081): distance <=
     min(12, max(2, ceil(3% of length))), word-count change <= 2,
     digit/currency/percent sequence identical, both non-empty.
     The server also checks drift from the last moderated baseline
     and a 5-per-24h cap, which the form cannot see, so a passing
     hint says "should stay open", never promises. */
  function editDistanceBounded(a, b, max) {
    const A = [...String(a ?? "")], B = [...String(b ?? "")];
    const n = A.length, m = B.length, INF = max + 1;
    if (Math.abs(n - m) > max) return INF;
    let prev = Array.from({ length: m + 1 }, (_, j) => (j <= max ? j : INF));
    for (let i = 1; i <= n; i++) {
      const curr = Array(m + 1).fill(INF);
      if (i <= max) curr[0] = i;
      let rowMin = curr[0];
      for (let j = Math.max(1, i - max); j <= Math.min(m, i + max); j++) {
        curr[j] = Math.min(INF, prev[j] + 1, curr[j - 1] + 1,
          prev[j - 1] + (A[i - 1] === B[j - 1] ? 0 : 1));
        rowMin = Math.min(rowMin, curr[j]);
      }
      if (rowMin > max) return INF;
      prev = curr;
    }
    return Math.min(prev[m], INF);
  }
  const numberSeq = (s) => String(s ?? "").replace(/[^0-9$€£%]/g, "");
  const wordCount = (s) => {
    const v = String(s ?? "").trim();
    return v ? v.split(/\s+/).length : 0;
  };
  function goalsTypoReason(oldGoals, newGoals) {
    const o = String(oldGoals ?? "").trim(), nw = String(newGoals ?? "").trim();
    if (!o || !nw) return "goals_added_or_removed";
    if (numberSeq(o) !== numberSeq(nw)) return "goals_numbers_changed";
    if (Math.abs(wordCount(nw) - wordCount(o)) > 2) return "goals_change_too_large";
    const bound = Math.min(12, Math.max(2, Math.ceil(0.03 * [...o].length)));
    if (editDistanceBounded(o, nw, bound) > bound) return "goals_change_too_large";
    return null;
  }
  /* status + which fields changed (names) + goals before/after. */
  function predictEditClass(input) {
    const changed = [...(input.changedFields || [])];
    if (!changed.length) return { edit_class: "unchanged", material_reason: null };
    if (changed.length === 1 && changed[0] === "goals") {
      if (input.status === "rejected")
        return { edit_class: "material", material_reason: "rejected_resubmit" };
      if (input.status === "draft")
        return { edit_class: "non_material", material_reason: null };
      const reason = goalsTypoReason(input.oldGoals, input.newGoals);
      return reason
        ? { edit_class: "material", material_reason: reason }
        : { edit_class: "non_material", material_reason: null };
    }
    return { edit_class: "material", material_reason: "material_fields" };
  }
  function hintText(pred, status) {
    if (pred.edit_class === "non_material") return tt(
      "Small Goal wording correction only: this should save straight away and stay "
        + (status === "paused" ? "paused" : status === "draft" ? "a draft" : "open")
        + " with no admin review. Applicants are notified and the change is versioned.",
      "صرف مقصد کی عبارت کی چھوٹی درستی: یہ فوراً محفوظ ہو جانی چاہیے اور ایڈمن جائزے کے بغیر اسی حالت میں رہے گی۔ پیشکش کرنے والوں کو اطلاع ملے گی اور تبدیلی ورژن میں درج ہوگی۔");
    if (pred.edit_class === "unchanged") return tt(
      "A small typo fix to the Goal description only stays published without admin review. "
        + "Changing subject, level, budget, mode, place, times or age — or rewriting the Goal — goes back to admin review. "
        + "Never put a phone number, email or address here.",
      "صرف مقصد کی عبارت کی چھوٹی غلطی درست کرنے سے طلب ایڈمن جائزے کے بغیر شائع رہتی ہے۔ مضمون، درجہ، بجٹ، طریقہ، جگہ، اوقات یا عمر بدلنے — یا مقصد دوبارہ لکھنے — پر طلب دوبارہ ایڈمن جائزے میں جائے گی۔ یہاں نمبر، ای میل یا پتا کبھی نہ لکھیں۔");
    return tt(
      "This change goes back to admin review before tutors see it again; applicants are notified and their offers stay submitted. "
        + "Only a small typo fix to the Goal description alone avoids review. Never put a phone number, email or address here.",
      "یہ تبدیلی اساتذہ کو دوبارہ نظر آنے سے پہلے ایڈمن جائزے میں جائے گی؛ پیشکش کرنے والوں کو اطلاع ملے گی۔ صرف مقصد کی چھوٹی غلطی کی درستی جائزے سے بچتی ہے۔ یہاں نمبر، ای میل یا پتا کبھی نہ لکھیں۔");
  }

  /* Snapshot every field's initial value so "what changed" can be
     predicted live, including phase22b multi-select/age controls. */
  function snapshotForm(form) {
    const snap = new Map();
    form.querySelectorAll("input, select, textarea").forEach((el) => {
      if (!el.name) return;
      const v = el.type === "checkbox" || el.type === "radio"
        ? (el.checked ? el.value : null) : el.value;
      if (!snap.has(el.name)) snap.set(el.name, []);
      snap.get(el.name).push(v);
    });
    return snap;
  }
  const FIELD_OF = {
    subject_text: "subject_text", level: "level", goals: "goals",
    budget_min: "budget_min", budget_max: "budget_max", currency: "currency",
    mode: "mode", city: "city", country_code: "country_code",
    start_date: "start_date", timezone: "timezone",
    learner_age_band: "learner_age_band",
    p22b_subject_ids: "subject_ids", p22b_language_codes: "language_codes",
  };
  function changedFields(form, snap) {
    const now = snapshotForm(form), changed = new Set();
    const keys = new Set([...snap.keys(), ...now.keys()]);
    keys.forEach((k) => {
      if (JSON.stringify(snap.get(k) || []) !== JSON.stringify(now.get(k) || [])) {
        /* Preferred-time window inputs are named <prefix>-day-N etc. */
        changed.add(FIELD_OF[k] || "preferred_time_windows");
      }
    });
    return [...changed];
  }
  function mountMine(el) {
    el.querySelectorAll("form[data-p21-edit]").forEach((form) => {
      if (form.dataset.p23cWired || form.hasAttribute("data-p22b-rejected-form")) return;
      form.dataset.p23cWired = "1";
      const card = form.closest("[data-p21-req]");
      const status = card?.querySelector("h3 .tag")?.textContent?.trim() || "open";
      const goalsEl = form.querySelector('[name="goals"]');
      const oldGoals = goalsEl ? goalsEl.value : "";
      const snap = snapshotForm(form);
      /* Replace the now-inaccurate phase21b note, keep one live hint. */
      const note = [...form.querySelectorAll("p.fn-meta")]
        .find((p) => !p.hasAttribute("data-p23c-hint"));
      const hint = document.createElement("p");
      hint.className = "fn-meta";
      hint.setAttribute("data-p23c-hint", "1");
      hint.setAttribute("aria-live", "polite");
      if (note) note.replaceWith(hint);
      else form.querySelector(".form-actions")?.insertAdjacentElement("beforebegin", hint);
      const update = () => {
        const pred = predictEditClass({
          status, changedFields: changedFields(form, snap),
          oldGoals, newGoals: goalsEl ? goalsEl.value : "",
        });
        hint.textContent = hintText(pred, status);
        hint.dataset.p23cClass = pred.edit_class;
      };
      form.addEventListener("input", update);
      form.addEventListener("change", update);
      update();
    });
  }
  const PANELS = { "my-requirements": mountMine, "learner/requirements": mountMine };
  const origAfter = (typeof window !== "undefined" && window.TuvioFunctional?.afterRender);
  if (typeof window !== "undefined" && window.TuvioFunctional && origAfter
      && !window.TuvioFunctional.__p23cWrapped) {
    window.TuvioFunctional.__p23cWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      if (PANELS[page]) {
        const el = document.querySelector("#fn-main");
        if (el) { try { PANELS[page](el); } catch (e) { /* hint is additive */ } }
      }
    };
  }
  if (typeof document !== "undefined" && typeof MutationObserver !== "undefined") {
    const startPage = typeof route === "function" ? route().page : "";
    if (typeof render === "function" && PANELS[startPage]
        && typeof PAGES !== "undefined" && PAGES[startPage]) render(false);
  }
  const api = { editDistanceBounded, goalsTypoReason, predictEditClass,
    hintText, changedFields, snapshotForm, routes: Object.keys(PANELS),
    rpcs: [] };
  if (typeof window !== "undefined") window.LerestaPhase23C = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
