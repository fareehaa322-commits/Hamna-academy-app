/* ChooseMyTutor Google Analytics 4 — owner order 2026-12-19.
   Measurement ID G-4YM5MMCBDW. No PII: never send email, name, phone,
   search text or IDs. Respects Do Not Track and the site analytics
   opt-out flag (leresta-analytics-consent = "false"). */
(function () {
  "use strict";
  var ID = "G-4YM5MMCBDW";
  try {
    if (navigator.doNotTrack === "1" || window.doNotTrack === "1") return;
    if (localStorage.getItem("leresta-analytics-consent") === "false") return;
  } catch (e) { /* storage unavailable: continue */ }

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", ID, { send_page_view: false, anonymize_ip: true });

  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
  document.head.appendChild(s);

  var BLOCKED = /email|name|phone|contact|password|token|search_term|query|message|address/i;
  function clean(params) {
    var out = {};
    if (!params) return out;
    Object.keys(params).forEach(function (k) {
      if (BLOCKED.test(k)) return;
      var v = params[k];
      if (typeof v === "string" && v.indexOf("@") > -1) return;
      if (v != null && typeof v !== "object") out[k] = v;
    });
    return out;
  }
  window.cmtTrack = function (event, params) {
    try { gtag("event", event, clean(params)); } catch (e) { /* never break page */ }
  };

  /* page_view: initial + SPA route changes (clean URLs, no query PII) */
  var lastPath = "";
  function pageView() {
    var p = location.pathname || "/";
    if (p === lastPath) return;
    lastPath = p;
    window.cmtTrack("page_view", { page_path: p, page_title: document.title });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", pageView);
  else pageView();
  window.addEventListener("popstate", function () { setTimeout(pageView, 50); });
  setInterval(pageView, 1000);

  /* whatsapp_click: any wa.me link (floating button, header, footer) */
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="wa.me/"]') : null;
    if (a) window.cmtTrack("whatsapp_click", { page_path: location.pathname });
  }, true);

  /* find_tutors_search: search submit on tutor directory / home search.
     No search text is sent. Debounced to one event per 2s. */
  var lastSearch = 0;
  function searchEvent() {
    var now = Date.now();
    if (now - lastSearch < 2000) return;
    lastSearch = now;
    window.cmtTrack("find_tutors_search", { page_path: location.pathname });
  }
  document.addEventListener("submit", function (e) {
    var f = e.target;
    if (!f || !f.querySelector) return;
    if (f.querySelector("#p34-search") ||
        /^\/(tutors|find)\/?$/.test(location.pathname))
      searchEvent();
  }, true);
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!b) return;
    if (/^\/(tutors|find)\/?$/.test(location.pathname) &&
        /search/i.test(b.textContent || ""))
      searchEvent();
  }, true);
})();
