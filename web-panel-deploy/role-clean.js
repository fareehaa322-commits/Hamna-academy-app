/* ChooseMyTutor role dashboard clean-up (Task B, 2026-12-20).
   Plain-English labels (no snake_case keys, raw JSON or RPC names),
   duplicate-menu removal, normal-sized buttons, role-only menus.
   Presentation only: no data, permission or payment behaviour changes.
   CEO: old site/ceo-clean menus merge into the one ceo-portal hamburger
   sidebar; old CEO routes redirect to the canonical section. ceo-portal.js
   itself is not edited. */
(function () {
  "use strict";
  if (window.__cmtRoleClean) return;
  window.__cmtRoleClean = true;

  var DICT = {
    super_admin: "Super Admin", support_manager: "Support Manager",
    content_moderator: "Content Moderator", verification_officer: "Verification Officer",
    ceo: "CEO", hr: "HR", mfa_required: "Authenticator verification required",
    queue_stage: "Queue", org_type: "Organization type",
    approval_status: "Approval status", created_at: "Date created",
    updated_at: "Last updated", expires_at: "Expiry date",
    pending_approval: "Waiting for approval", under_review: "Under review",
    identity_document: "Identity document", government_id: "Government ID",
    profile_photo: "Profile photo", intro_video: "Introduction video",
    blue_tick: "Blue Tick", aal1: "password sign-in", aal2: "authenticator check",
    payments_enabled: "Payments", tuvio_payments_enabled: "Payments"
  };
  var ACR = { id: "ID", url: "URL", hr: "HR", ceo: "CEO", mfa: "MFA", sla: "SLA",
    usd: "USD", cv: "CV", otp: "OTP", api: "API", pdf: "PDF", ai: "AI" };
  var MODULES = ["audit", "staff", "support", "posts", "reports", "documents",
    "finance", "hr", "users", "courses", "institutes", "bookings", "settings",
    "security", "tutors", "students", "payments", "marketing", "verification"];
  var ACTIONS = ["view", "create", "edit", "update", "delete", "approve",
    "reject", "manage", "export", "assign", "suspend", "refund"];

  function humanize(key) {
    var k = String(key == null ? "" : key).trim();
    if (DICT[k]) return DICT[k];
    k = k.replace(/^tuvio_/, "").replace(/^p_/, "");
    if (DICT[k]) return DICT[k];
    return k.split(/[_\s]+/).filter(Boolean).map(function (w) {
      var lw = w.toLowerCase();
      return ACR[lw] || (lw.charAt(0).toUpperCase() + lw.slice(1));
    }).join(" ");
  }

  function summarizeJson(text) {
    try {
      var v = JSON.parse(text);
      if (Array.isArray(v)) {
        if (!v.length) return "Nothing here yet";
        if (v.every(function (x) { return x == null || typeof x !== "object"; }))
          return v.map(function (x) { return humanize(String(x)); }).join(", ").slice(0, 220);
        return v.length + (v.length === 1 ? " item" : " items");
      }
      if (v && typeof v === "object") {
        var parts = Object.keys(v).slice(0, 8).map(function (k) {
          var val = v[k];
          if (val == null) return humanize(k) + ": —";
          if (Array.isArray(val)) return humanize(k) + ": " + val.length + (val.length === 1 ? " item" : " items");
          if (typeof val === "object") { var dn = Object.keys(val).length; return humanize(k) + ": " + dn + (dn === 1 ? " detail" : " details"); }
          if (typeof val === "boolean") return humanize(k) + ": " + (val ? "Yes" : "No");
          return humanize(k) + ": " + (/^[a-z]+(_[a-z0-9]+)+$/.test(String(val)) ? humanize(String(val)) : String(val));
        });
        return parts.join(" · ").slice(0, 260) || "No details";
      }
      return String(v);
    } catch (e) { return null; }
  }

  function cleanText(s) {
    if (!s || typeof s !== "string") return s;
    var t = s.trim();
    /* Whole-node raw JSON -> plain summary (audit/settings/retention panels). */
    if ((t.charAt(0) === "{" || t.charAt(0) === "[") && t.length > 2) {
      var sum = summarizeJson(t);
      if (sum != null) return s.replace(t, sum);
    }
    /* Technical error wording -> plain English. */
    if (/stack depth|54001|PGRST\d|permission denied for function|violates row-level security|duplicate key value/i.test(s))
      return "Something went wrong on our side. Please try again, or contact Support if it keeps happening.";
    var out = s;
    /* Embedded trailing JSON, e.g. "Dry-run: {...}" */
    out = out.replace(/([:{]\s*)(\{[\s\S]*\}|\[[\s\S]*\])\s*$/, function (m, pre, json) {
      var sm = summarizeJson(json);
      return sm == null ? m : pre.replace("{", ": ") + sm;
    });
    /* RPC / table names: tuvio_staff_list -> Staff List */
    out = out.replace(/\btuvio_[a-z0-9_]+\b/g, function (m) { return humanize(m); });
    /* Permission keys: audit.view -> Audit: View */
    out = out.replace(/\b([a-z]+)\.([a-z]+)\b/g, function (m, a, b) {
      return (MODULES.indexOf(a) > -1 && ACTIONS.indexOf(b) > -1)
        ? humanize(a) + ": " + humanize(b) : m;
    });
    /* Remaining snake_case keys/values -> Title Case / dictionary. */
    out = out.replace(/\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/g, function (m) { return humanize(m); });
    out = out.replace(/\baal[12]\b/g, function (m) { return DICT[m]; });
    out = out.replace(/\b(hr|ceo|mfa|sla)\b/g, function (m) { return m.toUpperCase(); });
    return out;
  }

  /* ---------- normal-sized buttons / nav pills (dashboards only) ---------- */
  function injectCss() {
    if (document.getElementById("cmt-role-clean-css")) return;
    var st = document.createElement("style");
    st.id = "cmt-role-clean-css";
    st.textContent =
      "main .btn,main button:not([class*='icon']):not([aria-label*='close' i]){" +
      "padding:9px 16px!important;font-size:15px!important;line-height:1.3!important;" +
      "min-height:40px;max-width:100%;white-space:normal}" +
      "main .btn-lg,main .btn-xl{padding:10px 18px!important;font-size:15px!important}" +
      "nav a,aside a,[class*='drawer'] a,[class*='sidebar'] a{font-size:15px}" +
      "[data-cmt-dup-hidden],[data-cmt-role-hidden]{display:none!important}" +
      "#cp-root .cp-nav button{padding:9px 10px!important;font-size:.93rem!important;min-height:0}" +
      "#cp-root button.cp-card{padding:14px!important}";
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------- label cleaning over visible text ---------- */
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, SELECT: 1, OPTION: 1, NOSCRIPT: 1 };
  function cleanLabels(root) {
    var walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentElement;
        if (!p || SKIP[p.tagName] || p.closest("[contenteditable='true']")) return NodeFilter.FILTER_REJECT;
        return /[a-z]+_[a-z]|\btuvio_|\baal[12]\b|^\s*[\[{]/.test(n.nodeValue || "")
          ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var cleaned = cleanText(node.nodeValue);
      if (cleaned !== node.nodeValue) node.nodeValue = cleaned;
    });
    document.querySelectorAll("[placeholder],[title],[aria-label]").forEach(function (el) {
      ["placeholder", "title", "aria-label"].forEach(function (attr) {
        var v = el.getAttribute(attr);
        if (v && /[a-z]+_[a-z]/.test(v)) el.setAttribute(attr, cleanText(v));
      });
    });
  }

  /* ---------- duplicate menus ---------- */
  var NAV_SEL = "nav,aside,header,footer,[class*='drawer'],[class*='sidebar']," +
    "[class*='side-nav'],[class*='mobile-nav'],[class*='bottom-nav']";
  function navLinks() {
    var out = [];
    document.querySelectorAll(NAV_SEL).forEach(function (box) {
      box.querySelectorAll("a[href]").forEach(function (a) { if (out.indexOf(a) < 0) out.push(a); });
    });
    return out;
  }
  function linkKey(a) {
    var h = a.getAttribute("href") || "";
    try { var u = new URL(h, location.origin); h = u.pathname + u.hash; } catch (e) {}
    return h + "|" + (a.textContent || "").trim().toLowerCase().replace(/\s+/g, " ");
  }
  function hideEl(a, attr) {
    var li = a.closest("li") || a;
    li.setAttribute(attr, "1");
    if (li !== a) a.setAttribute(attr, "1");
  }
  function dedupeMenus() {
    document.querySelectorAll(NAV_SEL).forEach(function (box) {
      var seen = {};
      box.querySelectorAll("a[href]").forEach(function (a) {
        if (a.hasAttribute("data-cmt-dup-hidden")) return;
        var k = linkKey(a);
        if (!k.split("|")[1]) return; /* icon/logo links: leave alone */
        if (seen[k]) hideEl(a, "data-cmt-dup-hidden"); else seen[k] = 1;
      });
    });
    /* Org/CEO injected nav wins; drop the same destination from other menus. */
    var injected = document.querySelector("#cmt-org-nav,#ceo-nav-links");
    if (injected) {
      var keep = {};
      injected.querySelectorAll("a[href]").forEach(function (a) { keep[linkKey(a).split("|")[0]] = 1; });
      navLinks().forEach(function (a) {
        if (injected.contains(a)) return;
        var path = linkKey(a).split("|")[0];
        var text = (a.textContent || "").trim().toLowerCase();
        if (keep[path] && !/log ?out|settings|notification/.test(text))
          hideEl(a, "data-cmt-dup-hidden");
      });
    }
  }

    /* Logged-in dashboard: one menu system — same link+label in header,
       drawer, sidebar and bottom-nav shows once (first container wins). */
    if (role && /^\/(overview|dashboard|admin|hr|finance|support|staff|super-admin|learner|tutor|institute|company|moderator|verification|ceo)(\/|$)/.test(location.pathname)) {
      var gseen = {};
      navLinks().forEach(function (a) {
        if (a.hasAttribute("data-cmt-dup-hidden") || a.closest("#cmt-org-nav,#ceo-nav-links,.cp-nav")) return;
        var k = linkKey(a);
        if (!k.split("|")[1]) return;
        if (gseen[k]) hideEl(a, "data-cmt-dup-hidden"); else gseen[k] = 1;
      });
    }

  /* ---------- role-only menus ---------- */
  var STAFF_PUBLIC = ["/find", "/tutors", "/jobs", "/courses", "/feed", "/pricing",
    "/post", "/institutes", "/learner", "/tutor", "/institute", "/my-enrollments",
    "/bookings", "/subjects", "/blog", "/how-it-works"];
  var HIDE = {
    super_admin: STAFF_PUBLIC.concat(["/ceo"]),
    admin: STAFF_PUBLIC.concat(["/ceo"]),
    hr: STAFF_PUBLIC.concat(["/ceo", "/super-admin", "/finance", "/moderator", "/verification"]),
    finance: STAFF_PUBLIC.concat(["/ceo", "/super-admin", "/hr", "/moderator", "/verification", "/support-manager"]),
    support_manager: STAFF_PUBLIC.concat(["/ceo", "/super-admin", "/hr", "/finance", "/moderator", "/verification"]),
    content_moderator: STAFF_PUBLIC.concat(["/ceo", "/super-admin", "/hr", "/finance", "/verification"]),
    verification_officer: STAFF_PUBLIC.concat(["/ceo", "/super-admin", "/hr", "/finance", "/moderator"]),
    tutor: ["/institute", "/staff", "/ceo", "/admin", "/hr", "/finance", "/super-admin",
      "/support-manager", "/moderator", "/verification", "/learner", "/post-requirement", "/my-staff",
      "/tutors", "/find", "/become", "/courses", "/post"],
    learner: ["/tutor", "/institute", "/staff", "/ceo", "/admin", "/hr", "/finance",
      "/super-admin", "/support-manager", "/moderator", "/verification", "/find-students", "/my-staff"],
    guardian: ["/tutor", "/institute", "/staff", "/ceo", "/admin", "/hr", "/finance",
      "/super-admin", "/support-manager", "/moderator", "/verification", "/find-students", "/my-staff"],
    institute: ["/learner", "/tutor", "/staff", "/ceo", "/admin", "/hr", "/finance",
      "/super-admin", "/support-manager", "/moderator", "/verification",
      "/post-requirement", "/my-enrollments", "/find-students", "/my-staff"]
  };
  /* Exact-home links of another staff desk (assigned /admin/* modules stay:
     admin-modules.js already gates those by ticked permission). */
  var HIDE_EXACT = {
    hr: ["/admin"], finance: ["/admin"], support_manager: ["/admin"],
    content_moderator: ["/admin"], verification_officer: ["/admin"]
  };
  var role = null, roleDone = false, tries = 0;
  function client() {
    try {
      if (window.TuvioAPI && window.TuvioAPI.browserClient) return window.TuvioAPI.browserClient();
      if (window.supabaseClient) return window.supabaseClient;
      if (window.__sb) return window.__sb;
      var c = window.TUVIO_CONFIG;
      if (window.supabase && c) {
        if (!window.__cmtSb) window.__cmtSb = window.supabase.createClient(c.supabaseUrl, c.supabaseAnonKey);
        return window.__cmtSb;
      }
    } catch (e) {}
    return null;
  }
  async function getRole() {
    if (roleDone) return role;
    var sb = client();
    if (!sb) { if (++tries > 10) roleDone = true; return null; }
    try {
      var s = await sb.auth.getSession();
      var u = s.data && s.data.session && s.data.session.user;
      if (!u) { if (++tries > 10) roleDone = true; return null; }
      var r = await sb.from("tuvio_profiles").select("role").eq("id", u.id).maybeSingle();
      role = r.data && r.data.role;
      if (role || ++tries > 10) roleDone = true;
    } catch (e) { if (++tries > 10) roleDone = true; }
    return role;
  }
  function pathOf(a) {
    try { return new URL(a.getAttribute("href") || "", location.origin).pathname; }
    catch (e) { return a.getAttribute("href") || ""; }
  }
  function pruneRole() {
    if (!role || !HIDE[role]) return;
    var hide = HIDE[role], exact = HIDE_EXACT[role] || [];
    var dashPath = /^\/(overview|dashboard|admin|hr|finance|support|staff|super-admin|learner|tutor|institute|company|moderator|verification|bookings|credits|settings|messages|notifications)(\/|$)/.test(location.pathname);
    var links = navLinks();
    if (dashPath) document.querySelectorAll("main a[href]").forEach(function (a) {
      if (links.indexOf(a) < 0) links.push(a);
    });
    links.forEach(function (a) {
      if (a.closest("#cmt-org-nav,#ceo-nav-links")) return;
      var p = pathOf(a);
      var bad = exact.indexOf(p) > -1 || hide.some(function (h) {
        return p === h || p.indexOf(h + "/") === 0;
      });
      if (!bad) return;
      if (a.closest("main") && !a.closest(NAV_SEL)) {
        var card = a.closest(".card,.list-card,[class*='card']");
        if (card && card.querySelectorAll("a[href]").length <= 2) {
          card.setAttribute("data-cmt-role-hidden", role); return;
        }
        if (!dashPath) return;
        a.setAttribute("data-cmt-role-hidden", role); return;
      }
      hideEl(a, "data-cmt-role-hidden");
    });
  }


  /* ---------- CEO: one unified nav + old-route redirects ---------- */
  var CEO_ALIAS = { "control-room": "dashboard", home: "dashboard", overview: "dashboard",
    documents: "approvals", verification: "approvals", tickets: "support",
    "support-tickets": "support", metrics: "reports", decisions: "approvals",
    users: "students", tutors: "teachers", institutes: "academies",
    bookings: "classes", analytics: "reports", audit: "audit", settings: "settings" };
  var CEO_OLD_ROUTE = { "/support-manager": "/ceo/support", /* /staff stays: real Staff Management linked from the portal */
    "/moderator": "/ceo/complaints", "/verification": "/ceo/approvals",
    "/admin": "/ceo", "/super-admin": "/ceo", "/hr": "/ceo/staff",
    "/finance": "/ceo/finance" };
  function ceoRedirect() {
    var m = location.pathname.match(/^\/ceo\/([a-z-]+)\/?$/);
    if (m && CEO_ALIAS[m[1]]) {
      var target = CEO_ALIAS[m[1]] === "dashboard" ? "/ceo" : "/ceo/" + CEO_ALIAS[m[1]];
      if (target !== location.pathname) { location.replace(target); return true; }
    }
    if (role === "ceo" && CEO_OLD_ROUTE[location.pathname.replace(/\/$/, "")]) {
      location.replace(CEO_OLD_ROUTE[location.pathname.replace(/\/$/, "")]);
      return true;
    }
    return false;
  }
  function unifyCeoNav() {
    if (!/^\/ceo(\/|$)/.test(location.pathname)) return;
    /* Old injected menu (ceo-clean) goes; ceo-portal sidebar is the one nav. */
    var old = document.getElementById("ceo-nav-links");
    if (old) old.setAttribute("data-cmt-dup-hidden", "1");
    /* Site header/drawer/bottom-nav links + their hamburger: hidden on /ceo.
       Non-link controls (theme, language, log out buttons) stay. */
    document.querySelectorAll("header,footer,#drawer-root,#bottom-nav-root").forEach(function (box) {
      box.querySelectorAll("a[href]").forEach(function (a) { hideEl(a, "data-cmt-dup-hidden"); });
      box.querySelectorAll("button").forEach(function (b) {
        var label = (b.getAttribute("aria-label") || "") + " " + (b.textContent || "");
        if (/menu|☰/i.test(label) && !/log ?out|theme|language/i.test(label))
          b.setAttribute("data-cmt-dup-hidden", "1");
      });
    });
    /* Dedupe the unified sidebar itself (same section/text twice). */
    var seen = {};
    document.querySelectorAll(".cp-nav [data-cp-section]").forEach(function (b) {
      var k = b.getAttribute("data-cp-section");
      if (seen[k]) b.setAttribute("data-cmt-dup-hidden", "1"); else seen[k] = 1;
    });
  }

  var scheduled = null;
  function run() {
    if (!document.body) return;
    if (ceoRedirect()) return;
    injectCss();
    cleanLabels(document.body);
    dedupeMenus();
    pruneRole();
    unifyCeoNav();
  }
  function schedule() {
    clearTimeout(scheduled);
    scheduled = setTimeout(async function () { await getRole(); run(); }, 180);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", schedule);
  else schedule();
  new MutationObserver(schedule).observe(document.documentElement,
    { childList: true, subtree: true });
  var iv = setInterval(function () { schedule(); if (roleDone) clearInterval(iv); }, 2000);
  setTimeout(function () { clearInterval(iv); }, 30000);
  window.CMTRoleClean = { humanize: humanize, cleanText: cleanText,
    version: "20261220roleclean5", role: function () { return role; } };
})();
