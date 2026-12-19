"use strict";
/* Phase 40B (2026-12-18): WRITE repositories (architecture roadmap 38F in
   files/oop-dsa-architecture-2026-12-18.md) extending window.LerestaDomain
   (phase38a.js). Wraps EXISTING RPCs only — no new RPC, no schema change,
   no payment write of any kind (payments OFF; DisabledPaymentProvider is
   carried through untouched and no money-movement RPC is named
   anywhere in this file). RLS + SECURITY DEFINER RPCs remain authority;
   every client check here is early feedback / fail-closed UX and the
   server error is always surfaced when the server disagrees.
   HAMNA untouched/unlinked; Quran is only a subject category.

   RPC evidence (discovered, not invented):
   - tuvio_accept_offer_version(p_offer_id uuid, p_expected_version int,
       p_starts_at timestamptz, p_lesson_minutes int) returns uuid
       migrations/0103_phase32a_offer_accept_versioned.sql:285 (latest def;
       0097 earlier). Server raises offer_version_required (null version)
       and, in tuvio_accept_offer (0103:177), offer_version_stale.
       Existing JS caller: phase32a.js acceptArgs() + rpc call.
       NOTE: we deliberately do NOT wrap unversioned tuvio_accept_offer —
       naming the reviewed version is the whole point of this slice.
   - tuvio_submit_review(p_booking_id uuid, p_rating int, p_body text)
       migrations/0002_tuvio_functions_rpcs_view.sql:572, redefined by
       0115_guardian_review.sql. Server: learner or the child's
       guardian only, booking must
       be 'completed', one review per booking (23505).
       Existing JS caller: api.js submitReview(); surface functional.js
       mountReview() form#fn-review (fields rating/body).
   - tuvio_transition_booking(p_booking_id uuid, p_status text)
       latest definition migrations/0019_phase1_backend_audit.sql:494
       (status list incl. no_show states, reschedule_requested, makeup_scheduled,
       refund_requested; 'refunded' refused payments_disabled while OFF).
       Existing JS caller: api.js transitionBooking(); surface
       functional.js [data-transition][data-booking] buttons.
       Late-cancel semantics: migrations/0062_phase17b_cancel_fees.sql
       guard trigger — late iff starts_at < now + cancellation_hours
       (default 12), so exactly 12h before is FREE; inside the window a
       learner cancel PROCEEDS in 'fee' mode (fee record-only while
       payments OFF) and is refused only if admin set 'block'. Therefore
       cancel() below classifies via CancellationPolicy but never blocks
       an inside-window cancel client-side — the server decides.

   One real surface wired here: form#fn-review (functional.js
   mountReview, route /review?booking=<id>, fields rating + body).
   Capture-phase interception (phase32a pattern) routes it through
   ReviewRepository after re-reading the booking row (RLS-scoped)
   and gating on Review.assertPublishable. Migration 0115
   (2026-12-18) made the server side match: bookings SELECT RLS and
   tuvio_submit_review now recognise the child's guardian (all
   linkage must agree; contradictory linkage fails closed), so a
   guardian who is not the learner account can read the completed
   booking and submit its one review.
   Phase 41 repoint (2026-12-18): the phase32a form[data-accept]
   accept branch and api.transitionBooking (every
   [data-transition] button incl. the fee-confirm handler) now call
   OfferRepository.acceptVersioned / BookingWriteRepository.transition
   via a shared window.__lerestaWriteRepos singleton, with the
   identical legacy RPC as fallback when this layer is absent.

   Loads AFTER phase38a.js (defer). Node: module.exports =
   createPhase40b(domain, opts) factory for unit tests. */
(function (root) {

  function createPhase40b(domain, opts) {
    if (!domain || !domain.Repository || !domain.Offer || !domain.Review ||
        !domain.Booking || !domain.CancellationPolicy || !domain.DomainError)
      throw new Error("phase40b requires window.LerestaDomain (phase38a.js) loaded first");
    const D = domain;
    const cancelPolicy = (opts && opts.cancellationPolicy) || D.policies.cancellation;
    const tt = (opts && opts.tt) ||
      ((en, ur) => (typeof root.t === "function" ? root.t(en, ur) : en));
    const esc = (s) => String(s ?? "").replace(/[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const fail = (code, msg) => { throw new D.DomainError(code, msg); };

    /* ---- server error mapping: stable domain codes, original message
       preserved verbatim (server wins; never reword its refusal). ---- */
    const SERVER_CODE_RULES = [
      [/offer_version_stale/, "offer_version_stale"],
      [/offer_version_required/, "offer_version_required"],
      [/offer_version_mismatch/, "offer_version_mismatch"],
      [/payments_disabled/, "payments_disabled"],
      [/already been reviewed/, "review_already_submitted"],
      [/reviews are only possible after a completed/, "review_booking_not_completed"],
      [/only the learner\/guardian/, "review_not_your_booking"],
      [/rating must be 1-5/, "review_bad_stars"],
      [/late cancellation/, "booking_late_cancellation_blocked"],
      [/booking cannot move from/, "booking_transition_refused"],
      [/not your booking/, "booking_not_yours"],
      [/booking not found/, "booking_not_found"],
      [/offer not found/, "offer_not_found"],
      [/not open for acceptance/, "offer_not_open"],
      [/quote has expired/, "offer_expired"],
      [/sign in first/, "sign_in_required"],
      [/suspended/, "account_suspended"],
    ];
    function mapServerError(error) {
      const message = String(error?.message || error || "Request failed");
      const rule = SERVER_CODE_RULES.find(([re]) => re.test(message));
      const mapped = new D.DomainError(rule ? rule[1] : (error?.code || "rpc_error"), message);
      mapped.serverCode = error?.code || null;   /* e.g. 22023 / 42501 / 23505 */
      mapped.serverMessage = message;
      return mapped;
    }

    /* ---- base write repository: client resolution, mapped RPC,
       double-submit guard. A second call with the same guard key while
       the first is in flight returns the SAME promise (one RPC total);
       the key is released on settle so a later retry is a fresh call. */
    class WriteRepository extends D.Repository {
      #inflight = new Map();
      constructor(client) { super(client || (opts && opts.client) || null); }
      db() {
        const c = this.client || root.TuvioAPI?.browserClient?.();
        if (!c) fail("repo_not_configured", "Supabase client not available");
        return c;
      }
      async rpc(name, args) {
        let res;
        try { res = await this.db().rpc(name, args || {}); }
        catch (e) { throw mapServerError(e); }
        if (res?.error) throw mapServerError(res.error);
        return res?.data;
      }
      guarded(key, fn) {
        if (this.#inflight.has(key)) return this.#inflight.get(key);
        const p = (async () => fn())();
        this.#inflight.set(key, p);
        const release = () => { if (this.#inflight.get(key) === p) this.#inflight.delete(key); };
        p.then(release, release);
        return p;
      }
      get inflightCount() { return this.#inflight.size; }
      /* RLS-scoped single-row read used for client-side pre-checks.
         Returns null when the client has no table API (stub) or the row
         is not visible/found; throws mapped error on a real failure. */
      async fetchRow(table, columns, id) {
        const c = this.db();
        if (typeof c.from !== "function") return null;
        let res;
        try { res = await c.from(table).select(columns).eq("id", id).maybeSingle(); }
        catch (e) { throw mapServerError(e); }
        if (res?.error) throw mapServerError(res.error);
        return res?.data || null;
      }
    }

    /* ================= Offer write repository =================
       acceptVersioned(input):
         { offerId | offer (Offer entity | tuvio_offers row), id?,
           expectedVersion (REQUIRED — the version the learner reviewed;
           defaults to offer.version/current_version when an entity/row
           is passed, which itself names that version),
           currentVersion? (known current; otherwise re-read fresh from
           tuvio_offers.current_version — phase32a fetchOffer columns),
           startsAt?, lessonMinutes? (default 60, mirroring api.js /
           phase32a acceptArgs), now? }
       Refusals BEFORE any RPC: missing/non-integer version
       (offer_version_required), stale vs known/fresh current
       (offer_version_stale), offer not open / expired, current version
       unverifiable (offer_version_unverified — fail closed rather than
       accept blind). Server stale refusal between pre-check and RPC is
       mapped and surfaced, never swallowed. */
    const OFFER_OPEN_STATUSES = new Set(["submitted", "pending", "shortlisted"]);
    class OfferRepository extends WriteRepository {
      async acceptVersioned(input = {}) {
        const offer = input.offer || null;
        const offerId = input.offerId || input.id || offer?.id;
        if (!offerId) fail("offer_id_required", "acceptVersioned needs an offer id");
        const expectedRaw = input.expectedVersion ?? input.version ??
          (offer instanceof D.Offer ? offer.version : offer?.current_version);
        const expected = Number(expectedRaw);
        if (!Number.isInteger(expected) || expected < 1)
          fail("offer_version_required",
            "Name the offer version you reviewed before accepting");
        return this.guarded("offer:accept:" + offerId, async () => {
          /* Fresh current version wins over any caller-supplied copy. */
          const row = await this.fetchRow("tuvio_offers",
            "id,current_version,status,expires_at", offerId);
          const knownCurrent = row?.current_version ?? input.currentVersion ??
            (offer instanceof D.Offer ? null : offer?.current_version);
          if (knownCurrent == null && !(offer instanceof D.Offer))
            fail("offer_version_unverified",
              "Could not verify the current offer version; nothing was accepted");
          if (offer instanceof D.Offer) offer.assertCurrentVersion(expected);
          if (knownCurrent != null && Number(knownCurrent) !== expected)
            fail("offer_version_stale",
              `offer_version_stale: version ${expected} was superseded by version ${knownCurrent}; review the current terms before accepting`);
          const status = String(row?.status || offer?.status || "").toLowerCase();
          if (status && !OFFER_OPEN_STATUSES.has(status))
            fail("offer_not_open", `this offer is ${status}, not open for acceptance`);
          const expiresAt = row?.expires_at || (offer instanceof D.Offer ? offer.expiresAt : null);
          const now = input.now ? new Date(input.now) : new Date();
          if (expiresAt && new Date(expiresAt) <= now)
            fail("offer_expired", "this quote has expired; ask the tutor to send a new offer");
          const startsAt = input.startsAt || input.starts_at || null;
          const __res = await this.rpc("tuvio_accept_offer_version", {
            p_offer_id: offerId,
            p_expected_version: expected,
            p_starts_at: startsAt ? new Date(startsAt).toISOString() : null,
            p_lesson_minutes: Number(input.lessonMinutes || input.lesson_minutes || 60),
          });
          try { window.cmtTrack && window.cmtTrack("booking_created", { source: "offer" }); } catch (e) {}
          return __res;
        });
      }
    }

    /* ================= Review write repository =================
       submit(input): { booking (Booking entity | tuvio_bookings row),
         bookingId?, rating | stars, body? }
       A bare bookingId with no booking state is refused
       (review_booking_unverified): assertPublishable needs the booking,
       and guessing 'completed' would defeat the gate. Callers with only
       an id use submitForBookingId(), which re-reads the row first
       (exactly what the wired #fn-review surface does). */
    function bookingEntityFrom(row) {
      const status = String(row?.status || "").toLowerCase();
      const startsAt = row?.startsAt || row?.starts_at;
      const endsAt = row?.endsAt || row?.ends_at ||
        (startsAt ? new Date(new Date(startsAt).getTime() + 60 * 60000).toISOString() : null);
      return new D.Booking({
        id: String(row.id),
        learnerId: String(row.learnerId || row.learner_id || "display"),
        tutorId: String(row.tutorId || row.tutor_id || "display"),
        startsAt, endsAt,
        status: ["completed", "cancelled"].includes(status) ? status : "scheduled",
        isTrial: row.isTrial === true || row.kind === "trial",
        teacherMissed: row.teacherMissed === true || row.teacher_missed === true ||
          status === "no_show_tutor",
      });
    }
    class ReviewRepository extends WriteRepository {
      async submit(input = {}) {
        const bookingInput = input.booking || null;
        const bookingId = input.bookingId || bookingInput?.id;
        if (!bookingId) fail("review_booking_required", "submit needs a booking");
        const rating = Number(input.rating ?? input.stars);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5)
          fail("review_bad_stars", "rating must be 1-5");
        if (!bookingInput)
          fail("review_booking_unverified",
            "Review submission needs the booking state; use submitForBookingId");
        const booking = bookingInput instanceof D.Booking
          ? bookingInput : bookingEntityFrom(bookingInput);
        D.Review.assertPublishable(booking); /* review_booking_not_completed */
        return this.guarded("review:submit:" + bookingId, () =>
          this.rpc("tuvio_submit_review", {
            p_booking_id: bookingId, p_rating: rating,
            p_body: input.body ?? null,
          }));
      }
      async submitForBookingId(bookingId, rating, body) {
        if (!bookingId) fail("review_booking_required", "submit needs a booking");
        const row = await this.fetchRow("tuvio_bookings",
          "id,status,learner_id,tutor_id,starts_at,ends_at,kind", bookingId);
        if (!row) fail("booking_not_found", "booking not found");
        return this.submit({ booking: row, rating, body });
      }
    }

    /* ================= Booking write repository =================
       Extends the 38a read repository (mine/slotAvailable inherited).
       transition(input): { bookingId | booking, status }
         Status validated against the 0019 server list before RPC;
         'refunded' refused client-side payments_disabled (server does
         the same while OFF — use refund_requested). All other legality
         (who/from-state) is the server guard trigger's call (0062).
       cancel(input): { booking | bookingId, now? }
         CancellationPolicy pre-check classifies the cancel and the
         classification is returned with the server row:
           { row, classification: "free" | "inside_window" |
             "teacher_missed_makeup_or_credit", freeCancel, remedy,
             freeWindowHours, hoursUntilStart }
         Exactly 12h before start = free (server: late iff
         starts_at < now+12h; domain startsWithinHours is strict <, so
         parity holds without the phase39c 1ms display shim).
         Inside-window cancels still go to the RPC (fee record-only /
         admin 'block' is server policy, 0062). Non-cancellable states
         (completed/cancelled/disputed/…) are refused before RPC,
         mirroring api.bookingTransitions' offered buttons. */
    const TRANSITION_STATUSES = new Set(["requested", "accepted", "scheduled",
      "completed", "cancelled", "disputed", "refunded", "no_show_learner",
      "no_show_tutor", "reschedule_requested", "makeup_scheduled",
      "refund_requested"]);
    const CANCELLABLE_STATUSES = new Set(["requested", "held", "accepted",
      "scheduled", "makeup_scheduled", "reschedule_requested"]);
    class BookingWriteRepository extends D.BookingRepository {
      /* Reuse WriteRepository behaviour without multiple inheritance:
         delegate to an internal instance sharing the same client. */
      #write;
      constructor(client) {
        super(client || (opts && opts.client) || null);
        this.#write = new WriteRepository(this.client);
      }
      get inflightCount() { return this.#write.inflightCount; }
      async transition(input = {}) {
        const bookingId = input.bookingId || input.id || input.booking?.id;
        const status = String(input.status || "").toLowerCase();
        if (!bookingId) fail("booking_id_required", "transition needs a booking id");
        if (!TRANSITION_STATUSES.has(status))
          fail("booking_bad_status", "unknown booking status " + (status || "(empty)"));
        if (status === "refunded")
          fail("payments_disabled",
            "payments_disabled: no refund can be recorded while live payments are OFF; use refund_requested");
        return this.#write.guarded(`booking:transition:${bookingId}:${status}`, () =>
          this.#write.rpc("tuvio_transition_booking",
            { p_booking_id: bookingId, p_status: status }));
      }
      /* Pure pre-check, exported for display/coordinator use. */
      cancelPreCheck(bookingInput, now = new Date()) {
        const rawStatus = String(bookingInput?.status || "").toLowerCase();
        const teacherMissed = bookingInput?.teacherMissed === true ||
          bookingInput?.teacher_missed === true || rawStatus === "no_show_tutor";
        const startsAt = bookingInput?.startsAt || bookingInput?.starts_at ||
          (bookingInput instanceof D.Booking ? bookingInput.range.start : null);
        const hoursUntilStart = startsAt
          ? (new Date(startsAt).getTime() - new Date(now).getTime()) / 3600000 : null;
        if (!CANCELLABLE_STATUSES.has(rawStatus) && !teacherMissed)
          return Object.freeze({ cancellable: false, classification: "not_cancellable",
            freeCancel: false, remedy: "standard",
            freeWindowHours: cancelPolicy.hours, hoursUntilStart });
        if (teacherMissed)
          return Object.freeze({ cancellable: true,
            classification: "teacher_missed_makeup_or_credit", freeCancel: true,
            remedy: "makeup_or_credit", freeWindowHours: cancelPolicy.hours,
            hoursUntilStart });
        /* Domain check: map live cancellable states onto Booking's
           narrower enum (phase39c precedent). canCancel==free here. */
        const entity = bookingInput instanceof D.Booking ? bookingInput
          : bookingEntityFrom({ ...bookingInput, status: "scheduled" });
        const free = cancelPolicy.canCancel(entity, now);
        return Object.freeze({ cancellable: true,
          classification: free ? "free" : "inside_window", freeCancel: free,
          remedy: cancelPolicy.remedy(entity),
          freeWindowHours: cancelPolicy.hours, hoursUntilStart });
      }
      async cancel(input = {}) {
        let bookingInput = input.booking || null;
        const bookingId = input.bookingId || input.id || bookingInput?.id;
        if (!bookingId) fail("booking_id_required", "cancel needs a booking id");
        return this.#write.guarded("booking:cancel:" + bookingId, async () => {
          if (!bookingInput || !(bookingInput.status &&
              (bookingInput.starts_at || bookingInput.startsAt ||
               bookingInput instanceof D.Booking))) {
            const row = await this.#write.fetchRow("tuvio_bookings",
              "id,status,learner_id,tutor_id,starts_at,ends_at,kind", bookingId);
            if (!row) fail("booking_not_found", "booking not found");
            bookingInput = row;
          }
          const pre = this.cancelPreCheck(bookingInput, input.now || new Date());
          if (!pre.cancellable)
            fail("booking_not_cancellable",
              `a ${String(bookingInput.status || "").toLowerCase()} booking cannot be cancelled`);
          const row = await this.#write.rpc("tuvio_transition_booking",
            { p_booking_id: bookingId, p_status: "cancelled" });
          return Object.freeze({ row, ...pre });
        });
      }
    }

    function createWriteRepositories(client) {
      return Object.freeze({
        offers: new OfferRepository(client),
        reviews: new ReviewRepository(client),
        bookings: new BookingWriteRepository(client),
      });
    }

    /* Extended domain: 38a object is frozen, so publish a superset
       rather than mutating it. BookingRepository here is the
       write-capable subclass (read methods inherited unchanged);
       payments stays the same DisabledPaymentProvider instance. */
    const extendedDomain = Object.freeze({
      ...D, version: "40b", baseVersion: D.version,
      WriteRepository, OfferRepository, ReviewRepository,
      BookingRepository: BookingWriteRepository, BookingWriteRepository,
      createWriteRepositories, mapServerError,
      writeRpcs: Object.freeze(["tuvio_accept_offer_version",
        "tuvio_submit_review", "tuvio_transition_booking"]),
    });

    /* ---- Wired surface: form#fn-review (functional.js mountReview) ----
       Capture phase at document (phase32a pattern) so the legacy
       form.onsubmit handler never also fires. Booking id comes from
       the route query (/review?booking=<id>; hash form tolerated).
       If no booking id is present we do NOT intercept — legacy
       behaviour proceeds untouched. Success mirrors legacy navigation
       (location.hash="#/bookings"); the internal S.flash message is
       not reachable from here, so a status note is shown instead —
       coordinator may restore the flash if desired. */
    function bookingIdFromLocation(loc) {
      try {
        const search = new URLSearchParams(loc?.search || "");
        if (search.get("booking")) return search.get("booking");
        const hash = String(loc?.hash || "");
        const q = hash.indexOf("?");
        if (q >= 0) return new URLSearchParams(hash.slice(q + 1)).get("booking");
      } catch { /* unparseable location: do not intercept */ }
      return null;
    }
    function setFormNote(form, html) {
      let host = form.querySelector("[data-p40b-status]");
      if (!host) {
        host = document.createElement("div");
        host.dataset.p40bStatus = "1";
        host.setAttribute("aria-live", "polite");
        form.appendChild(host);
      }
      host.innerHTML = html;
    }
    async function onReviewSubmit(form, repos) {
      const bookingId = bookingIdFromLocation(root.location);
      if (!bookingId) return false;
      const btn = form.querySelector('[type="submit"]');
      if (btn) btn.disabled = true;
      try {
        const data = typeof FormData !== "undefined" ? new FormData(form) : null;
        const rating = data ? data.get("rating")
          : form.querySelector('[name="rating"]')?.value;
        const body = data ? data.get("body")
          : form.querySelector('[name="body"]')?.value;
        await repos.reviews.submitForBookingId(bookingId, rating, body);
        setFormNote(form, `<p class="note" role="status">${esc(tt(
          "Review saved.", "رائے محفوظ ہو گئی۔"))}</p>`);
        if (root.location) root.location.hash = "#/bookings";
      } catch (e) {
        setFormNote(form, `<p class="note amber" role="alert"><b>${esc(tt(
          "That did not work.", "یہ کام نہیں ہوا۔"))}</b> ${esc(e?.message || String(e || ""))}</p>`);
        if (btn) btn.disabled = false;
      }
      return true;
    }
    function wireReviewSurface(repos) {
      if (typeof document === "undefined" ||
          typeof document.addEventListener !== "function") return false;
      if (document.__phase40bReview) return true;
      document.__phase40bReview = true;
      document.addEventListener("submit", (e) => {
        const form = e.target;
        if (!form || form.id !== "fn-review") return;
        if (!bookingIdFromLocation(root.location)) return; /* legacy proceeds */
        e.preventDefault();
        e.stopPropagation();
        onReviewSubmit(form, repos || createWriteRepositories());
      }, true);
      return true;
    }

    return Object.freeze({ version: "40b", domain: extendedDomain,
      WriteRepository, OfferRepository, ReviewRepository,
      BookingWriteRepository, createWriteRepositories, mapServerError,
      bookingIdFromLocation, onReviewSubmit, wireReviewSurface,
      rpcs: extendedDomain.writeRpcs });
  }

  if (typeof module !== "undefined" && module.exports) module.exports = createPhase40b;

  /* Browser: extend (never mutate) the frozen 38a domain and wire the
     one proven surface. Guarded: any mismatch leaves the UI untouched
     and the legacy handlers in charge. */
  if (typeof document !== "undefined" && root.LerestaDomain) {
    try {
      const api = createPhase40b(root.LerestaDomain);
      root.LerestaPhase40B = api;
      root.LerestaDomainWrite = api.domain;
      api.wireReviewSurface();
      document.body?.setAttribute("data-domain-write", "40b");
    } catch { /* domain layer absent/mismatched: leave UI untouched */ }
  }
})(typeof window !== "undefined" ? window : globalThis);
