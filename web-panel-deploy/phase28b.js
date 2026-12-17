"use strict";
/* Phase 28B (2026-12-17): SEO/T07 corrections, standalone and defensive.
   Load LAST, after phase27c.js. Coordinator wires index.html + seo shells;
   see hidden_files/phase28b/README-patch.md. Payments OFF untouched,
   noindex untouched, HAMNA untouched/unlinked.

   1. hreflang: phase4.js injects alternate links for en/ur/ar/zh/ms/
      x-default that ALL point at the current URL. Language here is a
      localStorage UI switch on one URL, so there are no real alternate
      URLs; same-URL hreflang is untruthful for search engines. This
      removes any alternate whose href path equals the current path
      (and keeps a genuinely different alternate if one ever exists).
      Re-add hreflang only when /ur/, /ar/ ... URLs really serve that
      language.
   2. Subject/city detail metadata: /subjects/<slug> and /cities/<city>
      previously served the generic home shell title/meta until (and
      unless) the RPC returned. Set a unique title/description/og/
      canonical from the slug immediately; phase4 may refine the title
      with the real name afterwards. Static unique shells are the
      deploy-time approach (gen-shells.mjs in hidden_files/phase28b).
   3. Keyboard/aria: closed drawer was aria-hidden yet still tabbable
      (off-canvas transform only) -> sync `inert`; focus trap + Escape
      focus-return while the drawer is open; skip-link target guard;
      label guard for inputs/selects/textareas with no accessible name
      (aria-label from placeholder/name only, never overwriting);
      img alt guard (alt="" only when the attribute is absent);
      html dir guard for ar/ur RTL. */
(function () {
  var ORIGIN = "https://app.hamnainternationalquranacademy.com";
  var RTL = { ur: true, ar: true };

  /* ---- pure helpers (unit-tested in node) ---- */
  function humanize(slug) {
    var s = String(slug || "");
    try { s = decodeURIComponent(s); } catch (e) { /* keep raw */ }
    s = s.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
    return s.replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }
  function detailMeta(pathname) {
    var m = /^\/(subjects|cities)\/([^/]+)\/?$/.exec(pathname || "");
    if (!m) return null;
    var name = humanize(m[2]);
    if (!name) return null;
    if (m[1] === "subjects") return {
      title: name + " tutors — Leresta",
      description: "Find approved " + name + " tutors and institutes on " +
        "Leresta: compare profiles, lesson languages and time zones, or " +
        "post a requirement. Counts show real approved listings only.",
      canonical: ORIGIN + "/subjects/" + m[2] };
    return {
      title: "Tutors in " + name + " — Leresta",
      description: "Find approved tutors and institutes in " + name +
        " on Leresta, or learn online from anywhere. Counts show real " +
        "approved listings only.",
      canonical: ORIGIN + "/cities/" + m[2] };
  }
  function isSameUrlAlternate(href, pathname) {
    try {
      var u = new URL(href, ORIGIN);
      return u.pathname.replace(/\/$/, "") ===
        String(pathname || "/").replace(/\/$/, "");
    } catch (e) { return false; }
  }
  function trapTarget(focusables, activeIndex, shiftKey) {
    if (!focusables.length) return -1;
    if (shiftKey && activeIndex <= 0) return focusables.length - 1;
    if (!shiftKey && activeIndex === focusables.length - 1) return 0;
    return -1; /* let the browser move focus normally */
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { humanize: humanize, detailMeta: detailMeta,
      isSameUrlAlternate: isSameUrlAlternate, trapTarget: trapTarget };
  }
  if (typeof document === "undefined") return;

  /* ---- 1. hreflang removal (now + whenever phase4 re-injects) ---- */
  function stripSameUrlAlternates() {
    var links = document.querySelectorAll(
      'link[rel="alternate"][hreflang]');
    var removed = 0;
    links.forEach(function (l) {
      if (isSameUrlAlternate(l.getAttribute("href"), location.pathname)) {
        l.remove(); removed++;
      }
    });
    return removed;
  }

  /* ---- 2. subject/city detail metadata ---- */
  var metaAppliedFor = "";
  function applyDetailMeta() {
    if (metaAppliedFor === location.pathname) return false;
    var meta = detailMeta(location.pathname);
    if (!meta) return false;
    metaAppliedFor = location.pathname; /* once: phase4 may refine title */
    document.title = meta.title;
    var set = function (sel, attr, val) {
      var el = document.querySelector(sel);
      if (el) el.setAttribute(attr, val);
    };
    set('meta[name="description"]', "content", meta.description);
    set('meta[property="og:title"]', "content", meta.title);
    set('meta[property="og:description"]', "content", meta.description);
    set('meta[property="og:url"]', "content", meta.canonical);
    set('link[rel="canonical"]', "href", meta.canonical);
    /* robots meta deliberately untouched: pre-launch noindex stays. */
    return true;
  }

  /* ---- 3. keyboard / aria guards ---- */
  function syncDrawer() {
    var d = document.getElementById("drawer");
    if (!d) return;
    var open = d.classList.contains("open");
    if (open) { d.removeAttribute("inert"); }
    else {
      /* If focus is inside a closing drawer, move it out first so the
         browser does not drop it to <body> without a trace. */
      if (d.contains(document.activeElement)) {
        var menu = document.getElementById("menu-btn");
        if (menu) menu.focus();
      }
      d.setAttribute("inert", "");
    }
    d.setAttribute("aria-hidden", String(!open));
  }
  function guardSkipLink() {
    var main = document.getElementById("main");
    if (main && !main.hasAttribute("tabindex")) {
      main.setAttribute("tabindex", "-1");
    }
    if (!document.querySelector("a.skip") && main) {
      var a = document.createElement("a");
      a.className = "skip"; a.href = "#main";
      a.textContent = "Skip to content";
      document.body.insertBefore(a, document.body.firstChild);
    }
  }
  function guardLabels(root) {
    (root || document).querySelectorAll(
      "input,select,textarea").forEach(function (el) {
      var type = (el.getAttribute("type") || "").toLowerCase();
      if (type === "hidden" || type === "submit" || type === "button") return;
      if (el.getAttribute("aria-label") ||
          el.getAttribute("aria-labelledby")) return;
      if (el.id && document.querySelector(
          'label[for="' + CSS.escape(el.id) + '"]')) return;
      if (el.closest("label")) return;
      var name = el.getAttribute("placeholder") ||
        el.getAttribute("name") || el.getAttribute("id");
      if (name) el.setAttribute("aria-label",
        humanize(String(name).replace(/([a-z])([A-Z])/g, "$1 $2")));
    });
    (root || document).querySelectorAll("img:not([alt])")
      .forEach(function (img) { img.setAttribute("alt", ""); });
  }
  function guardDir() {
    var lang = document.documentElement.lang || "en";
    var want = RTL[lang] ? "rtl" : "ltr";
    if (document.documentElement.dir !== want) {
      document.documentElement.dir = want;
    }
  }

  document.addEventListener("keydown", function (e) {
    var d = document.getElementById("drawer");
    if (!d || !d.classList.contains("open")) return;
    if (e.key === "Escape") {
      /* app.js closes the drawer; return focus to the menu button. */
      setTimeout(function () {
        var menu = document.getElementById("menu-btn");
        if (menu) menu.focus();
        syncDrawer();
      }, 0);
      return;
    }
    if (e.key !== "Tab") return;
    var focusables = Array.prototype.slice.call(d.querySelectorAll(
      'a[href],button:not([disabled]),input:not([disabled]),' +
      'select:not([disabled]),textarea:not([disabled]),' +
      '[tabindex]:not([tabindex="-1"])'))
      .filter(function (el) { return el.offsetParent !== null; });
    var idx = focusables.indexOf(document.activeElement);
    var target = trapTarget(focusables, idx, e.shiftKey);
    if (target >= 0) { e.preventDefault(); focusables[target].focus(); }
  }, true);

  function tick() {
    stripSameUrlAlternates();
    applyDetailMeta();
    syncDrawer();
    guardSkipLink();
    ["main", "site-header", "drawer-root"].forEach(function (id) {
      var r = document.getElementById(id); if (r) guardLabels(r);
    });
    guardDir();
  }
  tick();
  var timer = null;
  var schedule = function () {
    clearTimeout(timer); timer = setTimeout(tick, 160);
  };
  if (typeof MutationObserver !== "undefined") {
    /* head: catch hreflang re-injection; body: drawer re-renders and
       SPA route changes (detail meta + labels). Attribute filter keeps
       our own inert/aria writes from looping. */
    new MutationObserver(schedule).observe(document.head,
      { childList: true });
    new MutationObserver(schedule).observe(document.body,
      { childList: true, subtree: false });
    /* drawer open/close is a class toggle; tick never changes class,
       so this cannot loop. */
    new MutationObserver(schedule).observe(document.body,
      { attributes: true, attributeFilter: ["class"], subtree: true });
    var main = document.getElementById("main");
    if (main) new MutationObserver(schedule).observe(main,
      { childList: true, subtree: false });
  }
  window.addEventListener("popstate", schedule);
  setTimeout(tick, 400); setTimeout(tick, 1600);
  if (typeof window !== "undefined") {
    window.LerestaPhase28B = { tick: tick, detailMeta: detailMeta,
      stripSameUrlAlternates: stripSameUrlAlternates };
  }
})();
