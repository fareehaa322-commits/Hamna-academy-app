"use strict";
/* Phase 15 slice B (2026-12-17): product analytics events beyond
   page_view/search (migration 0055, rows 92/94/130 follow-up).
   Load AFTER phase14c.js: every event goes through
   window.LerestaAnalytics.track(), so the phase14 privacy rules are
   inherited unchanged — Do Not Track / Global Privacy Control send
   nothing, consent-off and minor accounts send nothing (and are also
   dropped server-side), route TEMPLATE only, coarse bucket props
   only. No email, name, subject free-text, message text, tutor id,
   requirement/offer/booking id or any other PII is ever put in props;
   the server allowlist (0054+0055) rejects anything else anyway.
   Events fire only after the underlying product action SUCCEEDS
   (signup_started is the one pre-action funnel step), fire-and-forget:
   analytics never blocks or breaks a product flow.
   Wiring: wraps the shared TuvioFunctional.api methods in place, so
   functional.js and the phase files that call api() are all covered.
   The two direct-RPC call sites in phase7.js (compare-view accept /
   message) are covered by frontend.patch. Leresta is independent;
   HAMNA is separate and untouched. Payments/home/verification OFF. */
(function () {
  const analytics = window.LerestaAnalytics;
  const api = window.TuvioFunctional?.api;
  const state = () => window.TuvioFunctional?.state || {};
  if (!analytics?.track || !api) {
    window.LerestaPhase15b = { wired: false, events: [] };
    return;
  }
  const ROLES = ["learner", "tutor", "guardian", "institute"];
  const MODES = ["online", "home", "assignment", "any"];
  const roleProp = (r) => (ROLES.includes(r) ? { role: r } : {});
  const myRole = () => roleProp(state().profile?.role);
  const fire = (eventName, props) => {
    try { void analytics.track(eventName, props || {}).catch(() => {}); }
    catch { /* analytics never breaks the page */ }
  };

  /* signup_completed after email confirmation: register() may return
     needsEmailConfirmation with no session, and signup_completed needs
     auth server-side, so remember only {role, ts} (never the email)
     and fire once on the first signed-in load with a matching role. */
  const PENDING_KEY = "leresta-analytics-signup-pending";
  const setPendingSignup = (role) => {
    try {
      localStorage.setItem(PENDING_KEY,
        JSON.stringify({ role: ROLES.includes(role) ? role : null, ts: Date.now() }));
    } catch { /* storage blocked: event is simply not sent */ }
  };
  function checkPendingSignup() {
    let pending = null;
    try { pending = JSON.parse(localStorage.getItem(PENDING_KEY) || "null"); }
    catch { pending = null; }
    if (!pending) return;
    const profile = state().profile;
    if (!state().user || !profile) return; /* wait for signed-in load */
    try { localStorage.removeItem(PENDING_KEY); } catch { /* ignore */ }
    const fresh = Date.now() - (pending.ts || 0) < 30 * 864e5;
    const created = profile.created_at ? Date.parse(profile.created_at) : NaN;
    const profileFresh = Number.isNaN(created)
      || Date.now() - created < 30 * 864e5;
    if (fresh && profileFresh && (!pending.role || pending.role === profile.role)) {
      fire("signup_completed", roleProp(profile.role));
    }
  }

  const wrapped = [];
  function wrap(name, before, after) {
    const orig = api[name];
    if (typeof orig !== "function" || orig.__p15bWrapped) return;
    const fn = async function (...args) {
      if (before) { try { before(...args); } catch { /* ignore */ } }
      const out = await orig.apply(this, args); /* throws: no event */
      if (after) { try { after(out, ...args); } catch { /* ignore */ } }
      return out;
    };
    fn.__p15bWrapped = true;
    api[name] = fn;
    wrapped.push(name);
  }

  wrap("register",
    (v) => fire("signup_started", roleProp(v?.role)),
    (out, v) => {
      if (out?.profile) fire("signup_completed", roleProp(out.profile.role || v?.role));
      else if (out?.needsEmailConfirmation) setPendingSignup(v?.role);
    });
  wrap("login", null, () => setTimeout(checkPendingSignup, 0));
  wrap("createRequirement", null, (out, ownerId, v) => {
    const props = { ...myRole() };
    if (MODES.includes(v?.mode)) props.mode = v.mode;
    fire("requirement_posted", props);
  });
  wrap("createOffer", null, () => fire("offer_sent", { role: "tutor" }));
  wrap("directBooking", null, (out, learnerId, tutor, v) => {
    if (v?.kind === "trial_request") fire("trial_booked", { ...myRole(), kind: "trial" });
    else fire("booking_created", { ...myRole(), kind: "lesson" });
  });
  wrap("instituteBooking", null,
    () => fire("booking_created", { ...myRole(), kind: "institute" }));
  wrap("acceptOffer", null,
    () => fire("booking_created", { ...myRole(), kind: "offer" }));
  wrap("createMakeupBooking", null,
    () => fire("booking_created", { ...myRole(), kind: "makeup" }));
  wrap("transitionBooking", null, (out, bookingId, status) => {
    if (status === "completed") fire("booking_completed", myRole());
  });
  wrap("sendMessage", null, () => fire("message_sent", myRole()));
  wrap("submitReview", null, () => fire("review_submitted", myRole()));
  /* Success only: while payments are OFF startCheckout refuses
     server-side, so no checkout_started is counted for a blocked
     attempt; the event means a checkout session really started. */
  wrap("startCheckout", null, () => fire("checkout_started", myRole()));

  /* tutor_profile_view on the tutor detail route. The tutor id is used
     only locally to dedupe re-renders; it is never sent (route
     template /tutor-detail/:id comes from phase14c). Anonymous views
     count too (0055 allows it; no identity attached). */
  let lastTutorKey = ""; let lastTutorAt = 0;
  function maybeTutorView() {
    try {
      const r = typeof route === "function" ? route() : null;
      if (!r || r.page !== "tutor-detail") return;
      const key = String(r.param || "");
      const now = Date.now();
      if (key === lastTutorKey && now - lastTutorAt < 30000) return;
      lastTutorKey = key; lastTutorAt = now;
      fire("tutor_profile_view", myRole());
    } catch { /* ignore */ }
  }
  const origAfter = window.TuvioFunctional?.afterRender;
  if (origAfter && !window.TuvioFunctional.__p15bWrapped) {
    window.TuvioFunctional.__p15bWrapped = true;
    window.TuvioFunctional.afterRender = async (page) => {
      await origAfter(page);
      maybeTutorView();
      checkPendingSignup();
    };
  }
  setTimeout(() => { maybeTutorView(); checkPendingSignup(); }, 800);

  window.LerestaPhase15b = {
    wired: true,
    wrapped,
    events: ["signup_started", "signup_completed", "requirement_posted",
      "offer_sent", "booking_created", "trial_booked", "booking_completed",
      "message_sent", "review_submitted", "checkout_started",
      "tutor_profile_view"],
    ingestRpc: "tuvio_analytics_ingest"
  };
})();
