"use strict";
/* Phase 12D (2026-12-17 owner correction, supersedes Brand Option 3):
   HAMNA DETACHMENT. Leresta is an independent international marketplace
   (like TeacherOn). HAMNA is separate and is NOT an official/default
   institute within Leresta; Quran is a subject category like Maths/English
   and Quran teachers use ordinary individual tutor accounts. Academies,
   institutes and companies register as independent accounts — HAMNA may
   later register as an ordinary institute, with no auto-migration of its
   teachers/students. Leresta keeps its own branding/admin/CEO/Finance/HR.
   This file is loaded LAST and overrides the earlier HAMNA section:
   - /hamna (and legacy #/hamna) renders a 404-style detached page.
   - HAMNA nav/band/footer/drawer links and Leresta-UI links to the HAMNA
     /panel/ are stripped from the DOM on every render.
   - Academy-channel commission UI is removed (single marketplace
     commission, migration 0037); academy channel options are disabled.
   - Institute-listing consent helper: employment/membership of ANY
     institute is not public-listing consent; only the teacher grants it.
   The /panel/ HAMNA code itself is preserved untouched and unlinked here;
   it needs its own separate address (parent/owner decision).
   Payments/home-tuition/verification-fee stay OFF. No fake data.
   Not wired in index.html yet — parent adds the script tag last. */
(function () {
  const tt = (en, ur) => (typeof t === "function" ? t(en, ur) : en);
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const db = () => window.TuvioAPI?.browserClient?.();

  const isHamnaPath = (path) =>
    /^\/?hamna(\/|$)/i.test(String(path ?? location.pathname)) ||
    /^#\/?hamna(\/|$|\?)/i.test(location.hash || "");

  /* 404-style page for the retired official section. It names no institute
     as official/default and points to the ordinary routes instead. */
  function detachedPage() {
    return `<section class="page-head"><div class="wrap">
      <p class="crumbs"><a href="/">Leresta</a> / ${esc(tt("Page not found", "صفحہ نہیں ملا"))}</p>
      <h1>${esc(tt("This page is not part of Leresta", "یہ صفحہ Leresta کا حصہ نہیں"))}</h1>
      <p class="lead">${esc(tt(
        "Leresta is an independent marketplace for learners, individual tutors and institutes worldwide. No academy or institute is the official or default institute on Leresta — every academy, institute and company registers as its own independent account, under the same rules.",
        "Leresta دنیا بھر کے طلبہ، انفرادی اساتذہ اور اداروں کے لیے ایک آزاد مارکیٹ پلیس ہے۔ کوئی اکیڈمی یا ادارہ Leresta کا سرکاری یا ڈیفالٹ ادارہ نہیں — ہر اکیڈمی، ادارہ اور کمپنی اپنے آزاد اکاؤنٹ کے طور پر، انہی اصولوں کے تحت رجسٹر ہوتا ہے۔"))}</p>
      <p>${esc(tt(
        "Quran is a subject category on Leresta, like Maths or English. Quran teachers teach through their own individual tutor accounts, in the same system as every other subject.",
        "قرآن Leresta پر ایک مضمون کی قسم ہے، جیسے ریاضی یا انگریزی۔ قرآن کے اساتذہ اپنے انفرادی ٹیوٹر اکاؤنٹ سے، باقی تمام مضامین کے اسی نظام میں پڑھاتے ہیں۔"))}</p>
      <div class="row">
        <a class="btn btn-primary" href="/tutors?subject=Quran">${esc(tt("Find Quran tutors", "قرآن کے اساتذہ تلاش کریں"))}</a>
        <a class="btn btn-outline" href="/subjects">${esc(tt("Browse all subjects", "تمام مضامین دیکھیں"))}</a>
        <a class="btn btn-outline" href="/institutes">${esc(tt("Institutes on Leresta", "Leresta پر ادارے"))}</a>
        <a class="btn btn-ghost" href="/register?role=institute">${esc(tt("Register an institute", "ادارہ رجسٹر کریں"))}</a>
      </div></div></section>`;
  }

  /* Strip HAMNA branding/links + panel links from the Leresta UI.
     Runs after every render (MutationObserver + timers); idempotent.
     Never touches the /panel/ app itself (this file is not loaded there). */
  function strip(root) {
    const scope = root || document;
    if (/^\/panel(\/|$)/.test(location.pathname)) return 0;
    let removed = 0;
    const kill = (el) => { if (el && el.isConnected) { el.remove(); removed++; } };

    scope.querySelectorAll(
      'a[href="/hamna"],a[href^="/hamna?"],a[href^="/hamna/"],a[href="#/hamna"],' +
      'a.nav-hamna,.hamna-band,a[href="/panel/"],a[href="/panel"],a[href^="/panel/"]'
    ).forEach((a) => {
      /* Footer HAMNA column: remove the whole column, not just the link. */
      const col = a.closest("#site-footer div, footer div");
      if (col && /^\s*HAMNA\s*$/i.test(col.querySelector("h4")?.textContent || "")) kill(col);
      else kill(a.closest("li") || a);
    });
    scope.querySelectorAll(".hamna-brand,.hamna-hero").forEach(kill);
    /* Any remaining chrome heading that is just the retired brand. */
    scope.querySelectorAll("#site-header h4,#site-footer h4,#drawer-root h4").forEach((h) => {
      if (/^\s*HAMNA\s*$/i.test(h.textContent || "")) kill(h.closest("div") || h);
    });
    /* Academy commission copy/fields -> single marketplace commission. */
    scope.querySelectorAll("li,p,span,small,label").forEach((el) => {
      if (el.children.length) return;
      const txt = el.textContent || "";
      if (/HAMNA academy commission|academy commission/i.test(txt)) {
        el.textContent = txt
          .replace(/Marketplace commission ([\d.]+)% and HAMNA academy commission [\d.]+% apply/i,
            "A single marketplace commission of $1% applies")
          .replace(/HAMNA Academy lessons paid through the platform:?/i,
            "Lessons paid through the platform:")
          .replace(/HAMNA academy commission %/i, "Marketplace commission %");
      }
    });
    scope.querySelectorAll('input[name="academy_commission_percent"],#academy_commission_percent')
      .forEach((el) => { const f = el.closest("label,.field,div"); kill(f || el); });
    scope.querySelectorAll('option[value="academy"]').forEach((el) => {
      el.disabled = true;
      el.textContent = tt("Academy channel — retired (single marketplace commission)",
        "اکیڈمی چینل — ختم (صرف ایک مارکیٹ پلیس کمیشن)");
      if (el.selected) {
        el.selected = false;
        const m = el.parentElement?.querySelector('option[value="marketplace"]');
        if (m) m.selected = true;
      }
    });
    return removed;
  }

  /* Router override: /hamna always shows the detached page, whatever
     phase1.js registered in PAGES. Title/meta stay noindex (pre-launch). */
  function claimRoute() {
    if (typeof PAGES !== "undefined") PAGES.hamna = detachedPage;
    if (!isHamnaPath()) return false;
    document.title = "Page not found — Leresta";
    document.querySelector('meta[name="robots"]')
      ?.setAttribute("content", "noindex,nofollow");
    if (typeof render === "function") render(false);
    else {
      const main = document.getElementById("main");
      if (main) main.innerHTML = detachedPage();
    }
    strip();
    return true;
  }

  /* Intercept clicks to the retired section / panel from Leresta UI. */
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (/^\/?hamna(\/|\?|$)/i.test(href) || /^#\/?hamna/i.test(href)) {
      e.preventDefault();
      history.pushState(null, "", "/hamna");
      claimRoute();
    } else if (/^\/?panel(\/|$)/.test(href) && !/^\/panel(\/|$)/.test(location.pathname)) {
      /* Panel is preserved but unlinked from Leresta; a stray link must not
         present it as part of Leresta. */
      e.preventDefault();
      strip();
    }
  }, true);
  window.addEventListener("popstate", () => setTimeout(claimRoute, 0));
  window.addEventListener("hashchange", () => setTimeout(claimRoute, 0));

  /* Institute-listing consent (generic): mount into [data-institute-consent].
     Only the signed-in teacher can grant/withdraw their own consent. */
  async function mountInstituteConsent(el) {
    const client = db();
    if (!client) { el.innerHTML = ""; return; }
    const { data: auth } = await client.auth.getUser();
    if (!auth?.user) { el.innerHTML = ""; return; }
    const { data: tp } = await client.from("tuvio_tutor_profiles")
      .select("profile_source,institute_consent,institute_consent_at")
      .eq("user_id", auth.user.id).maybeSingle();
    if (!tp || tp.profile_source === "marketplace") { el.innerHTML = ""; return; }
    el.innerHTML = `<div class="card"><h3>${esc(tt("Public listing consent",
      "عوامی فہرست کی اجازت"))}</h3>
      <p>${esc(tt(
        "Working for or belonging to an institute does not by itself list you publicly on Leresta. Your profile is public only while you consent here; you can withdraw at any time.",
        "کسی ادارے کے لیے کام کرنا یا اس کا رکن ہونا خود بخود آپ کو Leresta پر عوامی طور پر شامل نہیں کرتا۔ آپ کا پروفائل صرف اس وقت عوامی ہے جب آپ یہاں اجازت دیں؛ آپ کسی بھی وقت واپس لے سکتے ہیں۔"))}</p>
      <label><input type="checkbox" data-consent ${tp.institute_consent ? "checked" : ""}>
      ${esc(tt("I consent to my public tutor listing on Leresta",
        "میں Leresta پر اپنی عوامی ٹیوٹر فہرست کی اجازت دیتا/دیتی ہوں"))}</label>
      <p class="note" data-consent-note>${tp.institute_consent_at
        ? esc(tt("Consent recorded", "اجازت درج ہے")) + ": " + esc(new Date(tp.institute_consent_at).toLocaleString())
        : esc(tt("Not currently listed publicly via an institute.",
            "فی الحال کسی ادارے کے ذریعے عوامی فہرست میں شامل نہیں۔"))}</p></div>`;
    el.querySelector("[data-consent]").onchange = async (ev) => {
      const note = el.querySelector("[data-consent-note]");
      const { data, error } = await client.rpc("tuvio_set_institute_consent",
        { p_consent: ev.target.checked });
      if (error) {
        ev.target.checked = !ev.target.checked;
        note.textContent = tt("That did not work.", "یہ کام نہیں ہوا۔") + " " + error.message;
        return;
      }
      note.textContent = data.institute_consent
        ? tt("Consent recorded.", "اجازت درج ہو گئی۔")
        : tt("Consent withdrawn — no longer publicly listed via an institute.",
            "اجازت واپس لے لی گئی — اب ادارے کے ذریعے عوامی فہرست میں شامل نہیں۔");
    };
  }

  function tick() {
    claimRoute();
    strip();
    document.querySelectorAll("[data-institute-consent]:not([data-mounted])")
      .forEach((el) => { el.dataset.mounted = "1"; mountInstituteConsent(el); });
  }
  let queued = false;
  new MutationObserver(() => {
    if (queued) return; queued = true;
    setTimeout(() => { queued = false; strip(); }, 60);
  }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", tick);
  setTimeout(tick, 100); setTimeout(tick, 800);

  window.LerestaPhase12D = {
    detachedPage, strip, claimRoute, isHamnaPath, mountInstituteConsent,
    brandMode: "leresta_independent_marketplace",
    hamnaOfficialInstitute: false,
    commissionMode: "single_marketplace",
    quranSearchUrl: "/tutors?subject=Quran",
  };
})();
