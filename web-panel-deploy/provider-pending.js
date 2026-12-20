/* ChooseMyTutor provider pending gate + CEO approval queue (2026-12-19).
   Owner rule: tutor/teacher/academy/company registration incomplete ->
   account does NOT open, only a Pending screen. After documents are
   submitted a 24h timer runs; the account runs only after CEO approval.
   Backend RPCs (being added server-side; RLS/RPC is the real gate):
     public.tuvio_my_provider_state() -> json {is_provider, role,
       state: pending_documents|pending_approval|approved|rejected|
              suspended|not_provider,
       submitted_at, approval_due_at, seconds_remaining, label}
     public.tuvio_ceo_provider_approval_queue() -> rows of pending providers
     public.tuvio_ceo_provider_decide(p_target uuid, p_kind text,
       p_decision text, p_reason text)
   Standalone last script (after teacher-onboarding.js): never edits the
   bundles. Approved / not-a-provider -> does nothing. RPC error -> fails
   open (never locks students/CEO out if the RPC is not deployed yet);
   the server gate still protects provider data. */
(function () {
  "use strict";
  if (window.__cmtProviderPendingLoaded) return;
  window.__cmtProviderPendingLoaded = true;

  var db = function () {
    return (window.TuvioAPI && window.TuvioAPI.browserClient && window.TuvioAPI.browserClient()) || null;
  };
  var rpc = async function (name, args) {
    var c = db(); if (!c) throw new Error("not_configured");
    var r = await c.rpc(name, args || {});
    if (r && r.error) throw new Error(r.error.message || "Request failed");
    return r ? r.data : null;
  };
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>\"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  function lang() {
    try {
      var l = (localStorage.getItem("tuvio-lang") || localStorage.getItem("leresta-ui-lang") ||
        document.documentElement.lang || "en");
      return String(l).toLowerCase().indexOf("ur") === 0 ? "ur" : "en";
    } catch (e) { return "en"; }
  }
  var L = {
    pending: ["Account pending approval", "اکاؤنٹ منظوری کے انتظار میں ہے"],
    docsTitle: ["Complete your registration documents", "اپنی رجسٹریشن دستاویزات مکمل کریں"],
    docsBody: ["Your account is not open yet. Please complete your onboarding and documents first. After you submit, approval is given within 24 hours, and only then your account will start.",
      "آپ کا اکاؤنٹ ابھی کھلا نہیں ہے۔ پہلے آن بورڈنگ اور دستاویزات مکمل کریں۔ جمع کرانے کے بعد 24 گھنٹوں کے اندر منظوری دی جائے گی، اور اس کے بعد ہی آپ کا اکاؤنٹ چلے گا۔"],
    waitTitle: ["Documents submitted — approval pending", "دستاویزات جمع ہو گئی ہیں — منظوری باقی ہے"],
    waitBody: ["Your documents have been submitted. Approval will be given within 24 hours. Your account will start only after CEO approval.",
      "آپ کی دستاویزات جمع ہو گئی ہیں۔ 24 گھنٹوں کے اندر منظوری دی جائے گی۔ آپ کا اکاؤنٹ صرف CEO کی منظوری کے بعد چلے گا۔"],
    within24: ["Approval within 24 hours", "24 گھنٹوں کے اندر منظوری"],
    remaining: ["Time remaining", "باقی وقت"],
    overdue: ["24 hours are complete — final CEO approval is still pending. This page checks again automatically.",
      "24 گھنٹے مکمل ہو گئے ہیں — حتمی CEO منظوری ابھی باقی ہے۔ یہ صفحہ خود دوبارہ چیک کرے گا۔"],
    submittedAt: ["Submitted", "جمع کرایا گیا"],
    dueAt: ["Approval due by", "منظوری کی آخری وقت"],
    rejectedTitle: ["Application not approved", "درخواست منظور نہیں ہوئی"],
    rejectedBody: ["Your application was not approved. Please update your documents and submit again, or contact support.",
      "آپ کی درخواست منظور نہیں ہوئی۔ دستاویزات درست کر کے دوبارہ جمع کریں، یا سپورٹ سے رابطہ کریں۔"],
    suspendedTitle: ["Account suspended", "اکاؤنٹ معطل ہے"],
    suspendedBody: ["Your account is suspended and cannot be used. Please contact support.",
      "آپ کا اکاؤنٹ معطل ہے اور استعمال نہیں ہو سکتا۔ براہ کرم سپورٹ سے رابطہ کریں۔"],
    onboarding: ["Complete onboarding / documents", "آن بورڈنگ / دستاویزات مکمل کریں"],
    documents: ["Upload documents", "دستاویزات اپ لوڈ کریں"],
    settings: ["Settings", "سیٹنگز"],
    support: ["Support", "سپورٹ"],
    logout: ["Log out", "لاگ آؤٹ"],
    queueTitle: ["Provider approval queue", "پرووائیڈر منظوری قطار"],
    queueEmpty: ["No providers are waiting for approval.", "کوئی پرووائیڈر منظوری کے انتظار میں نہیں ہے۔"],
    approve: ["Approve", "منظور کریں"],
    reject: ["Reject", "مسترد کریں"],
    refresh: ["Refresh", "تازہ کریں"],
    loading: ["Loading…", "لوڈ ہو رہا ہے…"]
  };
  function t(k) { var v = L[k]; return v ? v[lang() === "ur" ? 1 : 0] : k; }

  function path() { return location.pathname.replace(/\/$/, "") || "/"; }

  /* Routes a not-yet-approved provider may still use: completing
     onboarding/documents, settings, support, auth. Everything else is
     replaced by the Pending screen. Staff routes are exempt so a CEO /
     staff account is never locked out of its own panel (RPC gates data). */
  var ALLOWED = {
    "/tutor/onboarding": 1, "/tutor/documents": 1, "/tutor/profile": 1,
    "/tutor/trust": 1, "/institute/documents": 1,
    "/settings": 1, "/support": 1, "/help": 1, "/notifications": 1,
    "/forgot-password": 1, "/reset-password": 1
  };
  var STAFF_PATH = /^\/(ceo|staff|admin|super-admin|hr|finance|support-manager|moderator|verification)(\/|$)/;
  function allowedHere(p) {
    if (ALLOWED[p] || STAFF_PATH.test(p)) return true;
    if (/\/(onboarding|documents|verification)(\/|$)/.test(p) && p.indexOf("/admin") !== 0) return true;
    return false;
  }
  function isInstituteRole(role) {
    return /institute|academy|company|org/.test(String(role || "").toLowerCase());
  }
  function docsLink(role) {
    return isInstituteRole(role) ? "/institute/documents" : "/tutor/onboarding";
  }

  var cur = { uid: null, data: null, fetchedAt: 0, fetching: false, lastPath: "" };
  var countdownTimer = null;

  async function sessionUser() {
    var c = db(); if (!c) return null;
    try {
      var r = await c.auth.getSession();
      return (r && r.data && r.data.session && r.data.session.user) || null;
    } catch (e) { return null; }
  }

  async function fetchState(force) {
    var u = await sessionUser();
    if (!u) { cur.uid = null; cur.data = null; return null; }
    var fresh = cur.uid === u.id && cur.data && (Date.now() - cur.fetchedAt < 20000);
    if (fresh && !force) return cur.data;
    if (cur.fetching) return cur.data;
    cur.fetching = true;
    try {
      var d = await rpc("tuvio_my_provider_state");
      if (Array.isArray(d)) d = d[0] || null;
      cur.uid = u.id; cur.data = d || null; cur.fetchedAt = Date.now();
    } catch (e) {
      /* RPC not deployed / refused: fail open, retry on a later tick. */
      cur.uid = u.id; cur.data = null; cur.fetchedAt = Date.now();
      if (window.console) console.warn("provider-pending: state check failed", e && e.message);
    } finally { cur.fetching = false; }
    return cur.data;
  }

  function blockedState(d) {
    if (!d || !d.is_provider) return null;
    var s = String(d.state || "").toLowerCase();
    if (s === "approved" || s === "not_provider" || s === "") return null;
    return s; /* pending_documents | pending_approval | rejected | suspended */
  }

  function dueMs(d) {
    if (d.approval_due_at) { var a = Date.parse(d.approval_due_at); if (!isNaN(a)) return a; }
    if (d.submitted_at) { var b = Date.parse(d.submitted_at); if (!isNaN(b)) return b + 24 * 3600 * 1000; }
    if (d.seconds_remaining != null && isFinite(Number(d.seconds_remaining))) {
      return cur.fetchedAt + Number(d.seconds_remaining) * 1000;
    }
    return null;
  }
  function fmtCountdown(ms) {
    if (ms <= 0) return "00:00:00";
    var s = Math.floor(ms / 1000);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    return pad(h) + ":" + pad(m) + ":" + pad(sec);
  }
  function fmtDate(v) {
    if (!v) return "";
    var d = new Date(v);
    return isNaN(d) ? String(v) : d.toLocaleString();
  }

  function removePending() {
    var el = document.getElementById("cmt-provider-pending");
    if (el) el.remove();
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
    document.documentElement.style.overflow = "";
  }

  function showPending(d, state) {
    var existing = document.getElementById("cmt-provider-pending");
    if (existing && existing.getAttribute("data-state") === state &&
        existing.getAttribute("data-uid") === String(cur.uid)) return;
    removePending();

    var ur = lang() === "ur";
    var title, body, extra = "";
    if (state === "pending_documents") { title = t("docsTitle"); body = t("docsBody"); }
    else if (state === "rejected") { title = t("rejectedTitle"); body = t("rejectedBody"); }
    else if (state === "suspended") { title = t("suspendedTitle"); body = t("suspendedBody"); }
    else { title = t("waitTitle"); body = t("waitBody"); }

    if (state === "pending_approval") {
      var due = dueMs(d);
      extra =
        '<p style="font-weight:700;margin:14px 0 2px">' + esc(L.within24[0]) +
        ' · <span dir="rtl" lang="ur">' + esc(L.within24[1]) + "</span></p>" +
        (due ? '<p style="margin:6px 0">' + esc(t("remaining")) +
          ': <b id="cmt-pp-count" dir="ltr" style="font-size:1.6rem;font-variant-numeric:tabular-nums">' +
          esc(fmtCountdown(due - Date.now())) + "</b></p>" +
          '<p id="cmt-pp-overdue" role="status" style="display:none">' + esc(t("overdue")) + "</p>" : "") +
        (d.submitted_at ? "<p>" + esc(t("submittedAt")) + ": " + esc(fmtDate(d.submitted_at)) + "</p>" : "") +
        (d.approval_due_at ? "<p>" + esc(t("dueAt")) + ": " + esc(fmtDate(d.approval_due_at)) + "</p>" : "");
    }
    if (d.label) extra += '<p><span class="status-pill">' + esc(d.label) + "</span></p>";

    var links = "";
    if (state === "pending_documents" || state === "rejected") {
      links += '<a class="btn btn-primary" href="' + docsLink(d.role) + '">' +
        esc(isInstituteRole(d.role) ? t("documents") : t("onboarding")) + "</a> ";
      if (!isInstituteRole(d.role)) {
        links += '<a class="btn" href="/tutor/documents">' + esc(t("documents")) + "</a> ";
      }
    }
    links += '<a class="btn" href="/settings">' + esc(t("settings")) + "</a> " +
      '<a class="btn" href="/support">' + esc(t("support")) + "</a> " +
      '<button class="btn" type="button" id="cmt-pp-logout">' + esc(t("logout")) + "</button>";

    var el = document.createElement("div");
    el.id = "cmt-provider-pending";
    el.setAttribute("data-state", state);
    el.setAttribute("data-uid", String(cur.uid || ""));
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", t("pending"));
    el.style.cssText = "position:fixed;inset:0;z-index:2147483000;overflow:auto;" +
      "background:var(--bg,#171B35);color:var(--text,#fff);display:flex;" +
      "align-items:center;justify-content:center;padding:20px;box-sizing:border-box";
    el.innerHTML =
      '<section class="card" dir="' + (ur ? "rtl" : "ltr") + '" lang="' + (ur ? "ur" : "en") + '" ' +
      'style="max-width:560px;width:100%;padding:28px;border-radius:18px;text-align:center">' +
      '<p style="opacity:.75;margin:0 0 6px">' + esc(t("pending")) + "</p>" +
      "<h1 style=\"margin:0 0 12px\">" + esc(title) + "</h1>" +
      "<p>" + esc(body) + "</p>" + extra +
      '<p style="margin-top:20px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center">' + links + "</p>" +
      "</section>";
    document.body.appendChild(el);
    document.documentElement.style.overflow = "hidden";

    var out = document.getElementById("cmt-pp-logout");
    if (out) out.onclick = async function () {
      try { var c = db(); if (c) await c.auth.signOut(); } catch (e) {}
      try { sessionStorage.removeItem("cmt-role"); } catch (e) {}
      cur.uid = null; cur.data = null;
      removePending();
      location.replace("/login");
    };

    if (state === "pending_approval") {
      var due2 = dueMs(d);
      if (due2) {
        countdownTimer = setInterval(function () {
          var cEl = document.getElementById("cmt-pp-count");
          if (!cEl) { clearInterval(countdownTimer); countdownTimer = null; return; }
          var left = due2 - Date.now();
          cEl.textContent = fmtCountdown(left);
          if (left <= 0) {
            var od = document.getElementById("cmt-pp-overdue");
            if (od) od.style.display = "";
            clearInterval(countdownTimer); countdownTimer = null;
            fetchState(true).then(function () { tick(true); });
          }
        }, 1000);
      }
    }
  }

  /* ---------------- CEO approval queue on /ceo ---------------- */
  var queue = { uid: null, rendered: false, busy: false };
  function rowTarget(r) { return r.target_id || r.p_target || r.user_id || r.institute_id || r.provider_id || r.id || ""; }
  function rowKind(r) {
    var k = String(r.kind || r.type || r.provider_kind || r.role || "").toLowerCase();
    if (k) return k;
    return r.institute_id ? "institute" : "tutor";
  }
  function rowName(r) {
    return r.display_name || r.name || r.institute_name || r.legal_name || r.email || rowTarget(r);
  }
  async function mountQueue(force) {
    if (path() !== "/ceo" || queue.busy) return;
    var u = await sessionUser();
    if (!u) return;
    var host = document.querySelector("#fn-main") || document.querySelector("#main");
    if (!host) return;
    var box = document.getElementById("cmt-ceo-provider-queue");
    if (box && queue.rendered && queue.uid === u.id && !force) return;
    queue.busy = true;
    try {
      var rows = await rpc("tuvio_ceo_provider_approval_queue");
      if (!Array.isArray(rows)) rows = rows ? [rows] : [];
      if (!box) {
        box = document.createElement("section");
        box.id = "cmt-ceo-provider-queue";
        box.className = "list-card";
        (host.querySelector(".wrap") || host).appendChild(box);
      }
      var html = '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
        "<h2 style=\"margin:8px 0\">" + esc(t("queueTitle")) + " (" + rows.length + ")</h2>" +
        '<button class="btn btn-sm" type="button" id="cmt-ppq-refresh">' + esc(t("refresh")) + "</button></div>" +
        '<div id="cmt-ppq-msg" aria-live="polite"></div>';
      if (!rows.length) html += "<p>" + esc(t("queueEmpty")) + "</p>";
      rows.forEach(function (r, i) {
        var state = r.state || r.status || r.approval_status || "";
        var sub = r.submitted_at || r.created_at || "";
        var due = r.approval_due_at || "";
        html += '<div class="card" style="padding:14px;margin:10px 0;border-radius:14px">' +
          "<p style=\"margin:0\"><b>" + esc(rowName(r)) + "</b> · " + esc(rowKind(r)) +
          (state ? ' · <span class="status-pill">' + esc(state) + "</span>" : "") + "</p>" +
          (r.email && rowName(r) !== r.email ? "<p style=\"margin:4px 0\">" + esc(r.email) + "</p>" : "") +
          (sub ? "<p style=\"margin:4px 0\">" + esc(t("submittedAt")) + ": " + esc(fmtDate(sub)) + "</p>" : "") +
          (due ? "<p style=\"margin:4px 0\">" + esc(t("dueAt")) + ": " + esc(fmtDate(due)) + "</p>" : "") +
          (r.label ? "<p style=\"margin:4px 0\">" + esc(r.label) + "</p>" : "") +
          '<p style="margin:10px 0 0"><button class="btn btn-primary" type="button" data-ppq="' + i +
          '" data-decision="approved">' + esc(t("approve")) + "</button> " +
          '<button class="btn" type="button" data-ppq="' + i +
          '" data-decision="rejected">' + esc(t("reject")) + "</button></p></div>";
      });
      box.innerHTML = html;
      queue.uid = u.id; queue.rendered = true;

      var msg = function (text, ok) {
        var m = document.getElementById("cmt-ppq-msg");
        if (m) m.innerHTML = '<p role="status" style="border:1px solid ' +
          (ok ? "#2e7d32" : "#b3261e") + ';padding:10px;border-radius:10px">' + esc(text) + "</p>";
      };
      var ref = document.getElementById("cmt-ppq-refresh");
      if (ref) ref.onclick = function () { queue.rendered = false; mountQueue(true); };
      box.querySelectorAll("[data-ppq]").forEach(function (b) {
        b.onclick = async function () {
          var r = rows[Number(b.getAttribute("data-ppq"))];
          var decision = b.getAttribute("data-decision");
          var reason = null;
          if (decision === "rejected") {
            reason = prompt("Reason (required) / وجہ (لازمی)");
            if (!reason) return;
          }
          b.disabled = true;
          try {
            await rpc("tuvio_ceo_provider_decide", {
              p_target: rowTarget(r), p_kind: rowKind(r),
              p_decision: decision, p_reason: reason
            });
            queue.rendered = false;
            await mountQueue(true);
          } catch (e) { b.disabled = false; msg(e.message || String(e), false); }
        };
      });
    } catch (e) {
      /* Not CEO / queue RPC not deployed yet: show nothing. */
      if (box) box.remove();
      queue.rendered = false;
    } finally { queue.busy = false; }
  }

  /* ---------------- tick ---------------- */
  var ticking = false;
  async function tick(force) {
    if (ticking) return;
    ticking = true;
    try {
      var p = path();
      var pathChanged = p !== cur.lastPath;
      cur.lastPath = p;
      var d = await fetchState(!!force);
      var state = blockedState(d);
      /* Simplify Registration 2026-12-20: dashboard opens immediately
         after email verification. Pending providers see the Continue
         Setup banner (simplify.js); only a suspended account is blocked.
         Unapproved providers stay unpublished and cannot take bookings
         (backend guards). */
      if (state === "suspended" && !allowedHere(p)) showPending(d, state);
      else removePending();
      if (p === "/ceo") {
        if (pathChanged) queue.rendered = false;
        mountQueue(false);
      }
    } catch (e) { /* never break the app shell */ }
    finally { ticking = false; }
  }

  setInterval(function () { tick(false); }, 1500);
  window.addEventListener("popstate", function () { tick(true); });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) tick(true);
  });
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { tick(true); });
  } else tick(true);
  window.CMTProviderPending = { refresh: function () { return tick(true); } };
})();
