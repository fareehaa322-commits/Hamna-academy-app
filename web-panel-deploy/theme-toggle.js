"use strict";
/* Phase 44 Orbital Atlas — Dark/Light toggle for the floating dock.
   Load with defer AFTER the bundles (header is JS-rendered and
   re-renders on route/language change, so injection is guarded
   and re-checked via MutationObserver). One language at a time:
   the accessible label follows <html lang> (en/ur/ar/zh/ms),
   the same single-language rule as the rest of the site.
   Persistence: localStorage "leresta-theme". First visit (no
   stored value) follows prefers-color-scheme, set pre-paint by
   theme-init.js; live system changes are followed only while
   the user has not made an explicit choice. */
(function () {
  var KEY = "leresta-theme";
  var LABELS = {
    en: { toLight: "Switch to light theme", toDark: "Switch to dark theme" },
    ur: { toLight: "ہلکے تھیم پر جائیں", toDark: "گہرے تھیم پر جائیں" },
    ar: { toLight: "التبديل إلى السمة الفاتحة", toDark: "التبديل إلى السمة الداكنة" },
    zh: { toLight: "切换到浅色主题", toDark: "切换到深色主题" },
    ms: { toLight: "Tukar ke tema cerah", toDark: "Tukar ke tema gelap" }
  };
  var SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';

  function resolveTheme(stored, systemPrefersLight) {
    if (stored === "dark" || stored === "light") return stored;
    return systemPrefersLight ? "light" : "dark";
  }
  function storedTheme() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "light"
      ? "light" : "dark";
  }
  function applyTheme(theme, persist) {
    document.documentElement.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#eef2ff" : "#050914");
    if (persist) {
      try { localStorage.setItem(KEY, theme); } catch (e) { /* private mode */ }
    }
    refreshButtons();
  }
  function toggleTheme() {
    applyTheme(currentTheme() === "light" ? "dark" : "light", true);
  }
  function labelFor(theme) {
    var lang = (document.documentElement.getAttribute("lang") || "en").slice(0, 2);
    var dict = LABELS[lang] || LABELS.en;
    return theme === "light" ? dict.toDark : dict.toLight;
  }
  function refreshButtons() {
    var theme = currentTheme();
    document.querySelectorAll(".theme-toggle").forEach(function (btn) {
      btn.innerHTML = theme === "light" ? MOON : SUN;
      btn.setAttribute("aria-label", labelFor(theme));
      btn.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
      btn.title = labelFor(theme);
    });
  }
  function ensureButton() {
    var host = document.querySelector("#site-header .header-actions");
    if (!host || host.querySelector(".theme-toggle")) { refreshButtons(); return; }
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-toggle";
    btn.addEventListener("click", toggleTheme);
    host.insertBefore(btn, host.firstChild);
    refreshButtons();
  }

  if (typeof document !== "undefined") {
    /* Safety net if theme-init.js was missed in a shell. */
    if (!document.documentElement.getAttribute("data-theme")) {
      var mq = typeof matchMedia === "function"
        ? matchMedia("(prefers-color-scheme: light)") : null;
      applyTheme(resolveTheme(storedTheme(), !!(mq && mq.matches)), false);
    }
    ensureButton();
    var header = document.getElementById("site-header");
    if (header && typeof MutationObserver === "function") {
      var queued = false;
      new MutationObserver(function () {
        if (queued) return; queued = true;
        requestAnimationFrame(function () { queued = false; ensureButton(); });
      }).observe(header, { childList: true, subtree: true });
      new MutationObserver(refreshButtons).observe(document.documentElement,
        { attributes: true, attributeFilter: ["lang"] });
    }
    if (typeof matchMedia === "function") {
      var scheme = matchMedia("(prefers-color-scheme: light)");
      var onSystem = function (e) {
        if (!storedTheme()) applyTheme(e.matches ? "light" : "dark", false);
      };
      if (scheme.addEventListener) scheme.addEventListener("change", onSystem);
      else if (scheme.addListener) scheme.addListener(onSystem);
    }
  }
  var api = { resolveTheme: resolveTheme, currentTheme: currentTheme,
    applyTheme: applyTheme, toggleTheme: toggleTheme, LABELS: LABELS };
  if (typeof window !== "undefined") window.LerestaTheme = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
