"use strict";
/* Phase 44 Orbital Atlas — pre-paint theme init (no FOUC).
   Load SYNCHRONOUSLY (no defer/async) in <head> BEFORE the
   styles.css / orbital.css <link>s in all 23 shells.
   Why external, not inline: vercel.json CSP is
   script-src 'self' https://cdn.jsdelivr.net https://js.stripe.com
   (no 'unsafe-inline'), so an inline early script would be
   blocked. A same-origin sync script is allowed and runs
   before first paint. Keep this file tiny and dependency-free.
   Rule: stored leresta-theme wins; else prefers-color-scheme. */
(function () {
  var theme = null;
  try { theme = localStorage.getItem("leresta-theme"); } catch (e) { /* private mode */ }
  if (theme !== "dark" && theme !== "light") {
    theme = (typeof matchMedia === "function" &&
      matchMedia("(prefers-color-scheme: light)").matches) ? "light" : "dark";
  }
  document.documentElement.setAttribute("data-theme", theme);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "light" ? "#eef2ff" : "#050914");
})();
