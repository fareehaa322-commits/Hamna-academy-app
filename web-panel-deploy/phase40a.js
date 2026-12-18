"use strict";
/* Phase 40A (2026-12-18): OOP domain wiring — role/capability surface
   (architecture slice 38E in files/oop-dsa-architecture-2026-12-18.md).
   Wires window.LerestaDomain.Role.can() (phase38a.js, capability Set,
   O(1)) into ONE real surface: the signed-in navigation links
   (#drawer-links, dashboard .side nav, .bottom-nav, #auth-actions,
   #hero-auth) plus any element a future surface opts in with an
   explicit data-capability="..." attribute.

   HOW THE CURRENT PROFILE IS EXPOSED (read from live code, not guessed):
   - bundle-core.js (functional.js segment) keeps session state in a
     closure object S = { user, profile, permissions, flash, ready }
     and publishes it as window.TuvioFunctional = { afterRender, api,
     state: S } (bundle-core.js:5375). Every later phase reads the
     role exactly this way: state().profile?.role where
     state = () => window.TuvioFunctional?.state || {}.
   - S.profile is the tuvio_profiles row (api.ensureProfileFor /
     api.myProfile); S.profile.role is the stored role string
     (learner/guardian/tutor/institute/admin/super_admin, plus
     hr/finance/ceo/company handled by later staff phases).
   - S.permissions is the CEO-assigned permission list
     (api.myPermissions(), bundle-core.js:2782). A non-admin holding
     permissions legitimately gets specific /admin/* nav rows
     (navRows permPage, bundle-core.js) and gate() lets a matching
     permission through — Role alone cannot see that grant.
   - HR/finance staff scopes (tuvio_my_staff_scopes, phase31a) and
     finance access (tuvio_finance_my_access, phase33b) live in phase
     closures, NOT in TuvioFunctional.state, so /hr, /finance and
     /learner/billing links can be granted to roles whose Role caps
     do not include them. Those three routes are therefore
     STAMP-ONLY here (never hidden) until the scope is exposed.
   - No role is kept in localStorage/sessionStorage (only UI language
     and analytics session keys); nothing is read from storage here.
   - afterRender awaits S.ready and re-paints auth/drawer before
     mounting (bundle-core.js:5337-5340), so wrapping afterRender
     outermost (the established phase pattern, cf. phase38a/39c)
     runs after the profile is known and the drawer is painted.

   SAFETY RULES (UX only — RLS + SECURITY DEFINER RPCs remain the
   security boundary; hiding a link grants and revokes nothing):
   - FAIL-OPEN: guest, loading, missing profile, or a role string
     Role.of() rejects (unknown/future role) hides NOTHING and
     restores anything this layer previously hid.
   - Only private, role-gated routes are ever hidden (see
     ROUTE_RULES). Public routes (tutors, jobs, institutes, pricing,
     become, blog, help, policies, search, messages, bookings,
     credits, settings, notifications, support, /hamna, public
     /tutor/<id> and /institute/<slug> profiles, ...) are never
     touched: they are browsable by every role today.
   - Permitted role = zero visual change (only data-* stamps).
   - Live-truth bridges are expressed as any-of capability lists,
     not by inventing capabilities: live super_admin IS the CEO
     (roleName "Super Admin / CEO", dashRoute "ceo"), so /ceo accepts
     ceo:dashboard OR role:grant (super_admin); the pure ceo role
     stays aggregate-only (no admin:dashboard, no finance:make /
     finance:check / ledger:view — maker != checker, CEO sees
     aggregates). /admin/roles and /super-admin need role:grant.
   - CEO-assigned permissions: any non-empty S.permissions keeps
     /admin/* links visible (state "permission"), because the exact
     permission->page map (navRows permPage + gate() permission
     argument) is not exposed for reuse; hiding on Role alone would
     remove legitimately granted links. Burn-in slice should expose
     a hasPerm equivalent and narrow this (see AUDIT.md).
   - Suspended status is NOT used to hide links: gate()/the
     suspended banner and RLS already enforce it; this layer reads
     Role only, so a suspended account's chrome is unchanged.
   - Idempotent: re-render / role switch / logout restores the exact
     prior inline display and aria-hidden this layer replaced.
   Payments/home-tuition/verification-fee untouched (OFF). HAMNA not
   referenced; Quran is only a subject string. Noindex unchanged.
   Loads AFTER phase38a.js (defer). Also loadable in Node:
   module.exports = createPhase40a(domain) factory for unit tests. */
(function (root) {

  /* Private sub-routes only. /tutor/<publicId> and
     /institute/<slug> are PUBLIC profiles, so tutor/* and
     institute/* are allowlists, never prefix matches. Lists are the
     route names present in the live bundles (navRows + phase route
     registrations); an unlisted sub-route fails open. */
  const TUTOR_PRIVATE = new Set(["overview", "profile", "documents",
    "availability", "availability-windows", "offers", "earnings",
    "analytics", "assignments", "curricula", "homework", "interviews",
    "lead-costs", "make-offer", "onboarding", "progress", "scheduling",
    "trust"]);
  const INSTITUTE_PRIVATE = new Set(["overview", "listing", "teachers",
    "documents", "applicants", "classes", "courses", "hiring", "jobs",
    "org-board", "orgs", "team"]);
  const LEARNER_PRIVATE = new Set(["overview", "profile", "requirements",
    "offers", "favourites", "calendar", "child", "children", "homework",
    "post", "progress"]);
  /* Grant source not exposed in TuvioFunctional.state (staff scopes /
     finance access closures): stamp, never hide. */
  const STAMP_ONLY = {
    "hr": ["hr:dashboard"],
    "finance": ["finance:dashboard"],
    "learner/billing": ["finance:dashboard"],
  };

  /* Route -> any-of capabilities. Order matters: exact/specific
     rules are checked before the admin/* prefix in ruleForRoute(). */
  const ROUTE_RULES = Object.freeze({
    "admin/roles": Object.freeze(["role:grant"]),
    "super-admin": Object.freeze(["role:grant"]),
    "ceo": Object.freeze(["ceo:dashboard", "role:grant"]),
    "post": Object.freeze(["requirement:post"]),
  });
  const ADMIN_RULE = Object.freeze(["admin:dashboard"]);
  const TUTOR_RULE = Object.freeze(["profile:edit"]);       /* tutor only */
  const INSTITUTE_RULE = Object.freeze(["org:manage"]);     /* institute, company */
  const LEARNER_RULE = Object.freeze(["requirement:post"]); /* learner, guardian */

  function normalizeRoute(href) {
    let s = String(href == null ? "" : href).trim();
    if (!s || s === "#") return "";
    s = s.replace(/^https?:\/\/[^/]+/i, "");   /* absolute same-site URL */
    s = s.replace(/^#\/?/, "");                /* legacy hash route */
    s = s.split(/[?#]/)[0];
    s = s.replace(/^\/+/, "").replace(/\/+$/, "");
    try { s = decodeURIComponent(s); } catch { /* keep raw */ }
    return s.toLowerCase();
  }

  /* Returns { caps: [...any-of], stampOnly: bool } or null when the
     route is public / not capability-gated (never touched). */
  function ruleForRoute(route) {
    const r = normalizeRoute(route);
    if (!r) return null;
    if (Object.prototype.hasOwnProperty.call(STAMP_ONLY, r))
      return { caps: STAMP_ONLY[r], stampOnly: true };
    if (Object.prototype.hasOwnProperty.call(ROUTE_RULES, r))
      return { caps: ROUTE_RULES[r], stampOnly: false };
    if (r === "admin" || r.startsWith("admin/"))
      return { caps: ADMIN_RULE, stampOnly: false };
    const [head, sub] = r.split("/");
    if (head === "tutor" && TUTOR_PRIVATE.has(sub))
      return { caps: TUTOR_RULE, stampOnly: false };
    if (head === "institute" && INSTITUTE_PRIVATE.has(sub))
      return { caps: INSTITUTE_RULE, stampOnly: false };
    if (head === "learner" && LEARNER_PRIVATE.has(sub))
      return { caps: LEARNER_RULE, stampOnly: false };
    return null;
  }

  function createPhase40a(domain, opts) {
    if (!domain || !domain.Role)
      throw new Error("phase40a requires window.LerestaDomain (phase38a.js) loaded first");
    const getState = (opts && opts.getState) ||
      (() => (root.TuvioFunctional && root.TuvioFunctional.state) || {});

    /* Resolve the signed-in profile exactly as live phases do.
       Returns { known, role (Role|null), roleName, permissions }. */
    function resolveProfile(state) {
      const st = state || getState() || {};
      const raw = st.profile && st.profile.role;
      const permissions = Array.isArray(st.permissions) ? st.permissions : [];
      if (!raw) return { known: false, role: null, roleName: null, permissions };
      try {
        const role = domain.Role.of(raw); /* aliases: teacher/student/... */
        return { known: true, role, roleName: role.name, permissions };
      } catch {
        /* Unknown/future stored role: fail open, never guess. */
        return { known: false, role: null, roleName: null, permissions };
      }
    }

    /* Pure decision for one element. caps = any-of list.
       state: permitted | hidden | unknown | permission | scope-unknown */
    function decide(caps, profile, rule) {
      if (!profile.known) return "unknown";               /* fail open */
      if (caps.some((c) => profile.role.can(c))) return "permitted";
      if (rule && rule.stampOnly) return "scope-unknown"; /* fail open */
      if (rule && rule.caps === ADMIN_RULE && profile.permissions.length)
        return "permission";                              /* fail open */
      return "hidden";
    }

    function hide(el) {
      if (el.getAttribute("data-capability-hidden") === "40a") return;
      el.setAttribute("data-capability-prev-display",
        el.style && el.style.display ? el.style.display : "");
      el.setAttribute("data-capability-prev-aria-hidden",
        el.getAttribute("aria-hidden") == null ? "" : el.getAttribute("aria-hidden"));
      if (el.style) el.style.display = "none";
      el.setAttribute("aria-hidden", "true");
      el.setAttribute("data-capability-hidden", "40a");
    }
    function restore(el) {
      if (el.getAttribute("data-capability-hidden") !== "40a") return;
      const prevDisplay = el.getAttribute("data-capability-prev-display") || "";
      const prevAria = el.getAttribute("data-capability-prev-aria-hidden");
      if (el.style) el.style.display = prevDisplay;
      if (prevAria) el.setAttribute("aria-hidden", prevAria);
      else el.removeAttribute("aria-hidden");
      el.removeAttribute("data-capability-hidden");
      el.removeAttribute("data-capability-prev-display");
      el.removeAttribute("data-capability-prev-aria-hidden");
    }

    const NAV_SELECTORS = ["#drawer-links a[href]", ".side nav a[href]",
      ".bottom-nav a[href]", "#auth-actions a[href]", "#hero-auth a[href]"];

    /* Apply to a document. Returns counts for QA/tests. Never throws
       on a malformed element: one bad node must not break chrome. */
    function applyToDocument(doc, state) {
      const counts = { stamped: 0, hidden: 0, permitted: 0, unknown: 0,
        permission: 0, scopeUnknown: 0, restored: 0 };
      if (!doc || !doc.querySelectorAll) return counts;
      const profile = resolveProfile(state);
      try {
        if (doc.body && doc.body.setAttribute) {
          doc.body.setAttribute("data-capability-layer", "40a");
          doc.body.setAttribute("data-capability-role",
            profile.known ? profile.roleName : "unknown");
        }
      } catch { /* stamp is QA only */ }

      const seen = new Set();
      const process = (el, caps, rule) => {
        if (!el || seen.has(el)) return;
        seen.add(el);
        try {
          const verdict = decide(caps, profile, rule);
          if (!el.getAttribute("data-capability"))
            el.setAttribute("data-capability", caps.join(" "));
          el.setAttribute("data-capability-state", verdict);
          counts.stamped++;
          if (verdict === "hidden") { hide(el); counts.hidden++; }
          else {
            if (el.getAttribute("data-capability-hidden") === "40a") {
              restore(el); counts.restored++;
            }
            if (verdict === "permitted") counts.permitted++;
            else if (verdict === "permission") counts.permission++;
            else if (verdict === "scope-unknown") counts.scopeUnknown++;
            else counts.unknown++;
          }
        } catch { /* leave this element exactly as it was */ }
      };

      /* 1. Explicit opt-in seam (future surfaces): exact domain
         capability, space-separated = any-of. Pure Role.can(),
         no route bridges — e.g. data-capability="finance:make"
         is finance-only (maker), "finance:check" is admin/
         super_admin-only (checker), neither is CEO. */
      doc.querySelectorAll("[data-capability]").forEach((el) => {
        const caps = String(el.getAttribute("data-capability") || "")
          .split(/\s+/).filter(Boolean);
        if (caps.length) process(el, caps, null);
      });

      /* 2. Signed-in navigation links, by private route. */
      for (const sel of NAV_SELECTORS) {
        doc.querySelectorAll(sel).forEach((el) => {
          if (seen.has(el)) return; /* author data-capability wins */
          const rule = ruleForRoute(el.getAttribute("href"));
          if (rule) process(el, rule.caps, rule);
        });
      }
      return counts;
    }

    return Object.freeze({ version: "40a", resolveProfile, decide,
      applyToDocument, ruleForRoute, normalizeRoute,
      ROUTE_RULES, STAMP_ONLY });
  }

  if (typeof module !== "undefined" && module.exports)
    module.exports = createPhase40a;

  /* Browser: bind to phase38a domain, wrap afterRender outermost
     (established phase pattern), guarded so capability chrome can
     never break a page. If LerestaDomain is absent, do nothing
     (legacy fallback: navigation exactly as today). */
  if (typeof document !== "undefined" && root.LerestaDomain) {
    try {
      const api = createPhase40a(root.LerestaDomain);
      root.LerestaPhase40A = api;
      const apply = () => { try { api.applyToDocument(document); }
        catch { /* capability layer must never break a page */ } };
      const orig = root.TuvioFunctional && root.TuvioFunctional.afterRender;
      if (typeof orig === "function" && !orig.__phase40a) {
        const wrapped = async (page) => { const r = await orig(page); apply(); return r; };
        wrapped.__phase40a = true; root.TuvioFunctional.afterRender = wrapped;
      }
      apply(); /* profile usually still loading: fail-open stamp */
      const ready = root.TuvioFunctional && root.TuvioFunctional.state
        && root.TuvioFunctional.state.ready;
      if (ready && typeof ready.then === "function")
        ready.then(apply).catch(() => {});
    } catch { /* domain layer absent/mismatched: leave UI untouched */ }
  }
})(typeof window !== "undefined" ? window : globalThis);
