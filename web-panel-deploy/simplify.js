/* ChooseMyTutor Simplify Registration (2026-12-20).
   Student: short single page. Teacher/Academy/Company: minimum essential
   fields to create the account; certificates/ID/video/assessment/bank live
   in the resumable onboarding (Continue Setup banner with progress).
   Dashboard opens immediately after email verification; unapproved
   providers are never published and cannot take bookings (backend guards).
   Role menus show only that role's features. Resend verification email on
   login. Staff authenticator banner (backend enforces aal2). Payments OFF. */
(function () {
  "use strict";
  if (window.__cmtSimplifyLoaded) return;
  window.__cmtSimplifyLoaded = true;

  var db = function () {
    return (window.TuvioAPI && window.TuvioAPI.browserClient && window.TuvioAPI.browserClient()) || null;
  };
  function lang() {
    try {
      var l = localStorage.getItem("leresta-ui-lang") || localStorage.getItem("tuvio-lang") || "en";
      return String(l).toLowerCase().indexOf("ur") === 0 ? "ur" : "en";
    } catch (e) { return "en"; }
  }
  var L = {
    setupTitle: ["Finish your setup", "اپنا سیٹ اپ مکمل کریں"],
    setupBody: ["Your dashboard is open. Complete verification to publish your profile and receive bookings.",
      "آپ کا ڈیش بورڈ کھل گیا ہے۔ پروفائل شائع کرنے اور بکنگ لینے کے لیے تصدیق مکمل کریں۔"],
    continueSetup: ["Continue Setup", "سیٹ اپ جاری رکھیں"],
    suspended: ["Your account is suspended. Please contact support.", "آپ کا اکاؤنٹ معطل ہے۔ سپورٹ سے رابطہ کریں۔"],
    support: ["Support", "سپورٹ"],
    mfaTitle: ["Authenticator required", "Authenticator ضروری ہے"],
    mfaBody: ["Privileged actions need your authenticator code. Set it up in Settings, then sign in again with the code.",
      "اہم کارروائیوں کے لیے authenticator کوڈ چاہیے۔ Settings میں لگائیں، پھر کوڈ کے ساتھ دوبارہ لاگ اِن کریں۔"],
    mfaBtn: ["Open Settings", "Settings کھولیں"],
    resendTitle: ["Email not confirmed?", "ای میل تصدیق نہیں ہوئی؟"],
    resendBody: ["Enter your email and we will send the verification link again.",
      "اپنی ای میل لکھیں، تصدیقی لنک دوبارہ بھیج دیں گے۔"],
    resendBtn: ["Resend verification email", "تصدیقی ای میل دوبارہ بھیجیں"],
    resendSent: ["If this email is waiting for confirmation, a new verification link is on its way. Check spam too.",
      "اگر یہ ای میل تصدیق کے انتظار میں ہے تو نیا لنک بھیج دیا گیا ہے۔ Spam بھی دیکھیں۔"],
    shortNote: ["Short form — only essentials now. The rest can be added later from your dashboard.",
      "مختصر فارم — ابھی صرف ضروری معلومات۔ باقی بعد میں ڈیش بورڈ سے شامل کریں۔"]
  };
  function t(k) { var v = L[k]; return v ? v[lang() === "ur" ? 1 : 0] : k; }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function path() { return location.pathname.replace(/\/$/, "") || "/"; }

  /* ---------- 1. Short registration ---------- */
  var HIDE_ALWAYS = ["timezone", "referralCode"];
  var HIDE_BY_ROLE = {
    learner: ["city", "age", "subjectCategory", "subjectsWanted", "level", "learningMode"],
    guardian: ["city", "subjectCategory", "subjectsWanted", "level", "learningMode"],
    tutor: ["city", "subjectCategory", "level", "experienceYears", "learningMode"],
    institute: ["city", "subjectCategory", "level", "learningMode"]
  };
  var DEFAULTS = {
    city: "Not specified", age: "18", childAge: "10", level: "adult",
    learningMode: "online", experienceYears: "0", subjectsWanted: "General"
  };
  function fieldWrap(el) {
    return el.closest(".field") || el.parentElement;
  }
  function simplifyRegister() {
    var form = document.getElementById("fn-register");
    if (!form) return;
    var sel = form.querySelector('input[name="role"]:checked');
    if (!sel) return;
    var role = sel.value;
    var hide = HIDE_ALWAYS.concat(HIDE_BY_ROLE[role] || []);
    hide.forEach(function (name) {
      form.querySelectorAll('[name="' + name + '"]').forEach(function (el) {
        if (DEFAULTS[name] && !el.value) el.value = DEFAULTS[name];
        if (name === "subjectCategory" && !el.value && el.options && el.options.length > 1) {
          el.selectedIndex = 1;
        }
        el.required = false;
        el.removeAttribute("required");
        var w = fieldWrap(el);
        if (w) { w.style.display = "none"; w.setAttribute("data-cmt-simplified", "1"); }
      });
    });
    if (!form.querySelector("#cmt-short-note")) {
      var note = document.createElement("p");
      note.id = "cmt-short-note";
      note.className = "fn-meta";
      note.textContent = t("shortNote");
      var fields = form.querySelector("#reg-fields");
      if (fields) fields.insertBefore(note, fields.firstChild);
    }
  }

  /* ---------- 2. Resend verification email (login) ---------- */
  function resendSection() {
    if (path() !== "/login") return;
    var form = document.getElementById("fn-login");
    if (!form || document.getElementById("cmt-resend")) return;
    var box = document.createElement("div");
    box.id = "cmt-resend";
    box.className = "card";
    box.style.cssText = "margin-top:16px;padding:16px";
    box.innerHTML =
      "<h3 style='margin:0 0 6px'>" + esc(t("resendTitle")) + "</h3>" +
      "<p class='fn-meta'>" + esc(t("resendBody")) + "</p>" +
      "<div class='form-grid'><div class='field full'><label>Email *</label>" +
      "<input id='cmt-resend-email' type='email' autocomplete='email' placeholder='name@example.com'></div></div>" +
      "<p class='fn-meta' id='cmt-resend-msg' role='status'></p>" +
      "<button class='btn' type='button' id='cmt-resend-btn'>" + esc(t("resendBtn")) + "</button>";
    form.parentElement.appendChild(box);
    box.querySelector("#cmt-resend-btn").addEventListener("click", async function () {
      var email = box.querySelector("#cmt-resend-email").value.trim();
      var msg = box.querySelector("#cmt-resend-msg");
      if (!email || email.indexOf("@") < 1) { msg.textContent = "Enter a correct email address."; return; }
      var c = db();
      if (!c) { msg.textContent = t("resendSent"); return; }
      try {
        await c.auth.resend({ type: "signup", email: email,
          options: { emailRedirectTo: location.origin + "/login" } });
      } catch (e) { /* never reveal whether the email exists */ }
      msg.textContent = t("resendSent");
    });
  }

  /* ---------- 3. Banners: Continue Setup + staff authenticator ---------- */
  var bannerState = { uid: null, done: false };
  function showBanner(id, html) {
    if (document.getElementById(id)) return;
    var main = document.querySelector("main") || document.body;
    var div = document.createElement("div");
    div.id = id;
    div.className = "card";
    div.style.cssText = "margin:14px auto;max-width:1100px;padding:16px;border:2px solid var(--accent,#7c5cff)";
    div.innerHTML = html;
    main.insertBefore(div, main.firstChild);
  }
  async function banners() {
    var c = db(); if (!c) return;
    var sess = await c.auth.getSession().catch(function () { return null; });
    var user = sess && sess.data && sess.data.session && sess.data.session.user;
    if (!user) { bannerState.uid = null; bannerState.done = false; return; }
    if (bannerState.done && bannerState.uid === user.id &&
        (!bannerState.wantSetup || document.getElementById("cmt-setup-banner")) &&
        (!bannerState.wantMfa || document.getElementById("cmt-mfa-banner"))) return;
    bannerState.uid = user.id; bannerState.done = true; bannerState.none = false;

    /* role for menu pruning */
    try {
      var pr = await c.from("tuvio_profiles").select("role").eq("id", user.id).single();
      if (pr && pr.data && pr.data.role) pruneMenus(pr.data.role);
    } catch (e) {}

    try {
      var r = await c.rpc("tuvio_my_setup_progress");
      var d = r && r.data;
      if (d && d.is_provider && !d.approved) {
        bannerState.wantSetup = true;
        if (d.state === "suspended") {
          showBanner("cmt-setup-banner",
            "<b>" + esc(t("suspended")) + "</b> <a class='btn btn-sm' href='/support'>" + esc(t("support")) + "</a>");
        } else if (!/\/(onboarding|documents)(\/|$)/.test(path())) {
          var pct = Math.max(0, Math.min(100, Number(d.percent) || 0));
          showBanner("cmt-setup-banner",
            "<b>" + esc(t("setupTitle")) + " — " + pct + "%</b>" +
            "<p class='fn-meta'>" + esc(t("setupBody")) + "</p>" +
            "<div style='height:10px;border-radius:6px;background:rgba(127,127,127,.25);overflow:hidden;margin:8px 0'>" +
            "<div style='height:100%;width:" + pct + "%;background:var(--accent,#7c5cff)'></div></div>" +
            "<a class='btn btn-primary' href='" + esc(d.next_url || "/tutor/onboarding") + "'>" +
            esc(t("continueSetup")) + " →</a>");
        }
      }
    } catch (e) {}

    try {
      var m = await c.rpc("tuvio_staff_mfa_status");
      var md = m && m.data;
      if (md && md.privileged && md.action && md.action !== "none" && path() !== "/settings") {
        bannerState.wantMfa = true;
        showBanner("cmt-mfa-banner",
          "<b>" + esc(t("mfaTitle")) + "</b><p class='fn-meta'>" + esc(t("mfaBody")) + "</p>" +
          "<a class='btn btn-primary' href='/settings'>" + esc(t("mfaBtn")) + " →</a>");
      }
    } catch (e) {}
  }

  /* ---------- 4. Role menus: only that role's features ---------- */
  var HIDE_LINKS = {
    learner: ["/tutor/", "/institute/", "/staff", "/ceo", "/admin", "/hr", "/finance", "/find-students", "/my-staff"],
    guardian: ["/tutor/", "/institute/", "/staff", "/ceo", "/admin", "/hr", "/finance", "/find-students", "/my-staff"],
    tutor: ["/institute/", "/staff", "/ceo", "/admin", "/hr", "/finance", "/post-requirement", "/my-staff", "/learner/"],
    institute: ["/tutor/onboarding", "/tutor/bank", "/tutor/blue-tick", "/staff", "/ceo", "/admin", "/hr", "/finance", "/learner/"]
  };
  function pruneMenus(role) {
    var hide = HIDE_LINKS[role];
    if (!hide) return; /* staff roles handled by ceo-clean / admin-modules */
    document.querySelectorAll("nav a, aside a, [class*='drawer'] a, [class*='sidebar'] a, [class*='bottom-nav'] a")
      .forEach(function (a) {
        var href = a.getAttribute("href") || "";
        for (var i = 0; i < hide.length; i++) {
          if (href.indexOf(hide[i]) === 0) {
            var li = a.closest("li") || a;
            li.style.display = "none";
            li.setAttribute("data-cmt-role-hidden", role);
            break;
          }
        }
      });
  }

  function tick() {
    simplifyRegister();
    resendSection();
    banners();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", tick);
  else tick();
  var deb = null;
  new MutationObserver(function () {
    clearTimeout(deb); deb = setTimeout(function () { simplifyRegister(); resendSection(); }, 120);
  }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(banners, 4000);
  window.CMTSimplify = { simplifyRegister: simplifyRegister, pruneMenus: pruneMenus, banners: banners };
})();
