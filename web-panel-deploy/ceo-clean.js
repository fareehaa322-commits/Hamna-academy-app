"use strict";
/* Unified dashboard navigation (2026-12-20).
   ONE nav per role:
   - CEO / Super Admin: the CEO portal hamburger sidebar (/ceo) is the
     only dashboard menu. Old site/drawer/bottom-nav CEO links and all
     personal marketplace links are removed; a single "CEO Portal"
     link remains in the site chrome so they can get back, plus
     Log out. Old CEO routes redirect to the matching portal section.
   - Other staff (Admin/HR/Finance/Support Manager/Content Moderator/
     Verification Officer): personal marketplace links and CEO links
     are removed; their assigned module links stay (staff.js /
     admin-modules.js gate those by permission).
   - Students, teachers, academies, companies and visitors: untouched.
   /staff (real Staff Management, linked from the portal) and
   /staff-accept (invite links) are never redirected. /settings is
   redirected for CEO/Super Admin only without a query string, so
   /settings?authenticator=1 still opens authenticator enrolment. */
(function () {
  var PORTAL_ROLES = ["ceo", "super_admin"];
  var STAFF = ["ceo", "super_admin", "admin", "hr", "finance",
    "support_manager", "content_moderator", "verification_officer"];
  var REDIRECTS = [
    [/^\/(admin|ceo-dashboard|ceo-home|ceo-panel|dashboard)(\/|$)/, "/ceo"],
    [/^\/verification(\/|$)/, "/ceo/approvals"],
    [/^\/support-manager(\/|$)/, "/ceo/support"],
    [/^\/moderator(\/|$)/, "/ceo/complaints"]
  ];
  var REDIRECT_EXACT = {
    "/finance": "/ceo/finance", "/hr": "/ceo/staff",
    "/audit": "/ceo/audit", "/reports": "/ceo/reports",
    "/platform-settings": "/ceo/settings", "/settings": "/ceo/settings"
  };
  function redirectFor(role, path, search) {
    if (PORTAL_ROLES.indexOf(role) < 0) return null;
    var p = String(path || "/").replace(/\/+$/, "") || "/";
    if (/^\/ceo(\/|$)/.test(p) || p === "/staff" || /^\/staff-accept/.test(p) ||
        p === "/login" || p === "/register") return null;
    if (p === "/settings" && search) return null; /* authenticator enrolment */
    if (REDIRECT_EXACT[p]) return REDIRECT_EXACT[p];
    for (var i = 0; i < REDIRECTS.length; i++)
      if (REDIRECTS[i][0].test(p)) return REDIRECTS[i][1];
    return null;
  }
  var PERSONAL = /find tutors|find students|find jobs|post requirement|post a|search|jobs|courses|feed|tutors|institutes|pricing|subscription|credits|advertise|blog|how it works|become a|my offers|my classes|my bookings|wishlist|favourites|favorites/i;
  var PERSONAL_HREF = /^\/(find|tutors|jobs|courses|feed|institutes|pricing|post|become|learner|tutor|institute)(\/|$)/;
  var role = null, roleChecked = false, tries = 0;
  function client() {
    try {
      var c = window.TUVIO_CONFIG;
      if (!window.supabase || !c) return null;
      if (!window.__cmtSb) window.__cmtSb = window.supabase.createClient(c.supabaseUrl, c.supabaseAnonKey);
      return window.__cmtSb;
    } catch (e) { return null; }
  }
  async function getRole() {
    if (roleChecked) return role;
    var sb = client(); if (!sb) return null;
    try {
      var s = await sb.auth.getSession();
      var u = s.data && s.data.session && s.data.session.user;
      if (!u) { if (++tries > 6) roleChecked = true; return null; }
      var r = await sb.from("tuvio_profiles").select("role").eq("id", u.id).maybeSingle();
      role = r.data && r.data.role;
      if (role) roleChecked = true; else if (++tries > 6) roleChecked = true;
    } catch (e) {}
    return role;
  }
  function navContainers() {
    return document.querySelectorAll(
      "nav,aside,header,footer,[class*='drawer'],[class*='sidebar'],[class*='side-nav']," +
      "[class*='mobile-nav'],[class*='bottom-nav'],[id*='drawer'],[id*='sidebar'],#bottom-nav-root,#drawer-root");
  }
  function linkPath(a) {
    var h = a.getAttribute("href") || "";
    try {
      var u = new URL(h, location.origin);
      return u.pathname + (u.hash && u.hash.indexOf("#/") === 0 ? u.hash.slice(1) : "");
    } catch (e) { return h; }
  }
  function hide(a) {
    var li = a.closest ? (a.closest("li") || a) : a;
    li.style.display = "none"; a.style.display = "none";
    a.dataset.cmtNavHidden = "1";
  }
  function maybeRedirect() {
    var hashPath = (location.hash || "").replace(/^#/, "");
    var fromHash = /^\//.test(hashPath) ? hashPath.split("?")[0] : null;
    var target = redirectFor(role, fromHash || location.pathname, location.search);
    if (target && target !== location.pathname) location.replace(target);
  }
  function cleanPortalRole() {
    var old = document.getElementById("ceo-nav-links");
    if (old) old.remove();
    var keptPortalLink = false, keptLogout = false;
    navContainers().forEach(function (box) {
      box.querySelectorAll("a").forEach(function (a) {
        if (a.closest && a.closest("#cp-root")) return; /* portal sidebar: the one nav */
        var t = (a.textContent || "").trim();
        var path = linkPath(a);
        if (/log ?out|sign out/i.test(t)) { if (keptLogout) hide(a); else keptLogout = true; return; }
        if (/^\/ceo(\/|$)/.test(path)) {
          if (!keptPortalLink && !/^\/ceo\//.test(path)) {
            keptPortalLink = true;
            a.textContent = "CEO Portal";
            a.dataset.ceoKeep = "1";
            return;
          }
          hide(a); return;
        }
        hide(a); /* personal + old duplicate links */
      });
      if (/^\/ceo(\/|$)/.test(location.pathname) || /^#\/?ceo(\/|$)/.test(location.hash || "")) {
        box.querySelectorAll("select,button").forEach(function (el) {
          var t = (el.textContent || "") + " " + (el.getAttribute("aria-label") || "") +
            " " + (el.id || "") + " " + (el.className || "");
          if (/language|english|urdu|arabic|chinese|malay|bahasa/i.test(t) &&
              !(el.closest && el.closest("#cp-root"))) el.style.display = "none";
        });
      }
    });
    if (!keptPortalLink && !/^\/ceo(\/|$)/.test(location.pathname) &&
        !document.getElementById("cmt-ceo-portal-link")) {
      var target = null;
      navContainers().forEach(function (box) {
        if (!target && box.querySelectorAll("a").length >= 2) target = box;
      });
      if (target) {
        var a = document.createElement("a");
        a.id = "cmt-ceo-portal-link"; a.href = "/ceo"; a.textContent = "CEO Portal";
        a.dataset.ceoKeep = "1";
        a.style.cssText = "display:block;padding:10px 14px;font-weight:700;text-decoration:none;color:inherit";
        target.appendChild(a);
      }
    }
  }
  function cleanStaff() {
    var seen = {}; /* one link per destination across header/drawer/bottom nav */
    navContainers().forEach(function (box) {
      box.querySelectorAll("a").forEach(function (a) {
        var t = (a.textContent || "").trim();
        var path = linkPath(a);
        if (/^\/ceo(\/|$)/.test(path)) { hide(a); return; }
        if (PERSONAL.test(t) || PERSONAL_HREF.test(path)) { hide(a); return; }
        if (seen[path]) { hide(a); return; }
        seen[path] = 1;
      });
    });
  }
  function staffCreate() {
    if (location.pathname.replace(/\/$/, "") !== "/staff") return;
    var q = new URLSearchParams(location.search);
    if (!q.get("create")) return;
    var n = 0;
    var iv = setInterval(function () {
      n++; var done = false;
      document.querySelectorAll("select").forEach(function (s) {
        for (var i = 0; i < s.options.length; i++) {
          if (s.options[i].value === q.get("create")) {
            s.value = q.get("create");
            s.dispatchEvent(new Event("change", { bubbles: true }));
            done = true;
          }
        }
      });
      if (done || n > 20) clearInterval(iv);
    }, 500);
  }
  async function run() {
    await getRole();
    if (!role || STAFF.indexOf(role) < 0) return;
    maybeRedirect();
    if (PORTAL_ROLES.indexOf(role) >= 0) cleanPortalRole();
    else cleanStaff();
    staffCreate();
  }
  var t;
  new MutationObserver(function () {
    clearTimeout(t); t = setTimeout(run, 250);
  }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", run);
  run();
  var iv = setInterval(function () { run(); if (roleChecked) clearInterval(iv); }, 1500);
  setTimeout(function () { clearInterval(iv); }, 20000);
  window.CMTCeoClean = { redirectFor: redirectFor, portalRoles: PORTAL_ROLES.slice() };
})();
