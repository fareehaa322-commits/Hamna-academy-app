"use strict";
/* Phase 38A (2026-12-18): OOP DOMAIN ARCHITECTURE — first safe slice.
   A clean domain/service layer OVER the existing Supabase RPCs/tables.
   NO database schema change, NO new write path, NO behaviour change:
   - PostgreSQL RLS + SECURITY DEFINER RPCs remain the security boundary
     and the authority for every rule mirrored here. This layer gives the
     browser one typed, testable vocabulary instead of anemic row objects
     and rules re-implemented per phase file.
   - Repositories wrap EXISTING read-only RPC/view names only.
   - Payments/home-tuition/verification-fee stay OFF, enforced in code
     (DisabledPaymentProvider refuses every money movement).
   - HAMNA is not referenced; Quran is only a subject string like any other.
   Phase43A load order: loaded TWICE (defer) — once BEFORE the bundles
   (domain definition only, so bundle segments can resolve
   LerestaDomain/Role.can from their first call) and once at the
   historical position after phase37c (afterRender wrap, exactly as
   before). Second load reuses the first domain object (identity
   preserved) and only wires the surface. Single load at the old
   position still works identically (rollback-safe). Exposes
   window.LerestaDomain.
   Also loadable in Node (module.exports) for unit tests. */
(function (root) {
  /* Phase43A: second load = wire-only, never redefine the domain. */
  if (root.LerestaDomain && root.LerestaDomain.version === "38a"
      && typeof root.__leresta38aWire === "function") {
    root.__leresta38aWire();
    return;
  }

  /* ================= Result / Error ================= */
  class DomainError extends Error {
    constructor(code, message) { super(message || code); this.name = "DomainError"; this.code = code; }
  }
  const invariant = (cond, code, msg) => { if (!cond) throw new DomainError(code, msg); };
  class Result {
    #ok; #value; #error;
    constructor(ok, value, error) { this.#ok = ok; this.#value = value; this.#error = error; Object.freeze(this); }
    static ok(v) { return new Result(true, v, null); }
    static err(code, msg) { return new Result(false, null, new DomainError(code, msg)); }
    get isOk() { return this.#ok; } get isErr() { return !this.#ok; }
    get value() { invariant(this.#ok, "result_is_error", "value of an error Result"); return this.#value; }
    get error() { return this.#error; }
    map(fn) { return this.#ok ? Result.ok(fn(this.#value)) : this; }
    unwrapOr(fallback) { return this.#ok ? this.#value : fallback; }
  }

  /* ================= Value Objects (immutable, frozen) ================= */
  class Money {
    /* Stored as integer minor units — no float money. Currency is explicit
       and NEVER converted (platform rule: no auto currency conversion). */
    #minor; #currency;
    constructor(minor, currency) {
      invariant(Number.isInteger(minor), "money_not_integer_minor", "Money minor units must be an integer");
      invariant(/^[A-Z]{3}$/.test(currency || ""), "money_bad_currency", "Money currency must be ISO-4217 upper-case");
      this.#minor = minor; this.#currency = currency; Object.freeze(this);
    }
    static of(amount, currency) { /* major units, e.g. Money.of(49, "USD") */
      invariant(typeof amount === "number" && Number.isFinite(amount), "money_bad_amount");
      return new Money(Math.round(amount * 100), String(currency || "").toUpperCase());
    }
    static fromMinor(minor, currency) { return new Money(minor, String(currency || "").toUpperCase()); }
    static zero(currency) { return Money.fromMinor(0, currency); }
    get minor() { return this.#minor; } get currency() { return this.#currency; }
    get amount() { return this.#minor / 100; } get isZero() { return this.#minor === 0; }
    #sameCurrency(o) { invariant(o instanceof Money && o.#currency === this.#currency,
      "money_currency_mismatch", "Money arithmetic across currencies is refused (no conversion)"); }
    add(o) { this.#sameCurrency(o); return new Money(this.#minor + o.#minor, this.#currency); }
    subtract(o) { this.#sameCurrency(o); return new Money(this.#minor - o.#minor, this.#currency); }
    times(factor) { invariant(Number.isFinite(factor), "money_bad_factor");
      return new Money(Math.round(this.#minor * factor), this.#currency); }
    convert() { throw new DomainError("money_no_conversion",
      "Currency conversion is not performed on ChooseMyTutor; amounts stay in their stated currency"); }
    equals(o) { return o instanceof Money && o.#minor === this.#minor && o.#currency === this.#currency; }
    compare(o) { this.#sameCurrency(o); return Math.sign(this.#minor - o.#minor); }
    format(locale) {
      try { return new Intl.NumberFormat(locale || "en", { style: "currency", currency: this.#currency }).format(this.amount); }
      catch { return this.#currency + " " + this.amount.toFixed(2); }
    }
    toJSON() { return { amount: this.amount, currency: this.#currency }; }
  }

  class TimeRange {
    #start; #end;
    constructor(start, end) {
      const s = start instanceof Date ? start : new Date(start);
      const e = end instanceof Date ? end : new Date(end);
      invariant(!isNaN(s) && !isNaN(e), "timerange_bad_date");
      invariant(e > s, "timerange_end_before_start", "TimeRange end must be after start");
      this.#start = s; this.#end = e; Object.freeze(this);
    }
    get start() { return new Date(this.#start); } get end() { return new Date(this.#end); }
    get durationMinutes() { return (this.#end - this.#start) / 60000; }
    overlaps(o) { return this.#start < o.#end && o.#start < this.#end; } /* half-open: back-to-back lessons OK */
    contains(instant) { const t = new Date(instant); return t >= this.#start && t < this.#end; }
    startsWithinHours(now, hours) { const t = new Date(now); return this.#start - t < hours * 3600000; }
  }

  class CreditAmount {
    #n;
    constructor(n) { invariant(Number.isInteger(n) && n >= 0, "credits_negative_or_fractional",
      "Credits are whole, non-negative units"); this.#n = n; Object.freeze(this); }
    static of(n) { return new CreditAmount(n); } static zero() { return new CreditAmount(0); }
    get value() { return this.#n; } get isZero() { return this.#n === 0; }
    add(o) { return new CreditAmount(this.#n + o.#n); }
    subtract(o) { invariant(this.#n >= o.#n, "credits_insufficient", "Not enough credits");
      return new CreditAmount(this.#n - o.#n); }
    gte(o) { return this.#n >= o.#n; } equals(o) { return o instanceof CreditAmount && o.#n === this.#n; }
  }

  class Rating {
    #average; #count;
    constructor(average, count) {
      invariant(count === 0 ? (average == null || average === 0) :
        (typeof average === "number" && average >= 1 && average <= 5), "rating_out_of_range", "Rating is 1..5 or empty");
      invariant(Number.isInteger(count) && count >= 0, "rating_bad_count");
      this.#average = count === 0 ? null : average; this.#count = count; Object.freeze(this);
    }
    static empty() { return new Rating(null, 0); }
    static of(average, count) { return new Rating(average, count); }
    get average() { return this.#average; } get count() { return this.#count; }
    get hasReviews() { return this.#count > 0; }
    /* Bayesian smoothing for ranking: no reviews must not outrank proven 4.8. */
    smoothed(priorMean = 3.5, priorWeight = 5) {
      return this.#count === 0 ? priorMean
        : (this.#average * this.#count + priorMean * priorWeight) / (this.#count + priorWeight);
    }
  }

  class Slug {
    #v;
    constructor(v) { invariant(typeof v === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v)
      && v.length >= 3 && v.length <= 80, "slug_invalid", "Slug: 3-80 chars, lowercase words joined by -");
      this.#v = v; Object.freeze(this); }
    static of(v) { return new Slug(v); }
    static fromTitle(title) {
      const s = String(title || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
      return new Slug(s);
    }
    get value() { return this.#v; } toString() { return this.#v; }
    equals(o) { return o instanceof Slug && o.#v === this.#v; }
  }

  /* ================= Roles (polymorphism via capability Sets) =================
     can(action) is O(1) hash lookup. Client-side capability checks are UX
     only — RLS/RPCs decide for real. Aliases map owner vocabulary
     (Teacher/Student/Parent/Academy) onto stored role names. */
  const CAPABILITIES = {
    tutor:      ["profile:edit","requirement:offer","booking:respond","credits:claim_daily","subscription:buy","review:respond","message:send"],
    learner:    ["requirement:post","offer:accept","booking:cancel","review:write","message:send","favourite:toggle"],
    guardian:   ["child:manage","requirement:post","offer:accept","booking:cancel","review:write","message:send"],
    institute:  ["org:manage","org:tutors","course:manage","requirement:offer","message:send"],
    company:    ["org:manage","job:post","candidate:shortlist","message:send"],
    hr:         ["hr:dashboard","hr:notes","interview:schedule"],
    finance:    ["finance:dashboard","finance:make","ledger:view"],
    admin:      ["admin:dashboard","tutor:approve","institute:approve","moderation:act","settings:edit","finance:check","review:oversight"],
    super_admin:["admin:dashboard","tutor:approve","institute:approve","moderation:act","settings:edit","finance:check","role:grant","incident:manage","review:oversight"],
    ceo:        ["ceo:dashboard","metrics:aggregate","decision:approve","review:oversight"], /* aggregate-only: no per-user/finance detail; review:oversight = aggregate oversight surfaces shared with admin/super_admin */
  };
  const ROLE_ALIASES = { teacher: "tutor", student: "learner", parent: "guardian",
    academy: "institute", employer: "company", superadmin: "super_admin" };
  class Role {
    #name; #caps;
    constructor(name) {
      const n = ROLE_ALIASES[String(name || "").toLowerCase()] || String(name || "").toLowerCase();
      invariant(Object.prototype.hasOwnProperty.call(CAPABILITIES, n), "role_unknown", "Unknown role: " + name);
      this.#name = n; this.#caps = new Set(CAPABILITIES[n]); Object.freeze(this);
    }
    static of(name) { return new Role(name); }
    static all() { return Object.keys(CAPABILITIES).map((n) => new Role(n)); }
    get name() { return this.#name; }
    can(action) { return this.#caps.has(action); }              /* O(1) */
    capabilities() { return [...this.#caps]; }
    get isStaff() { return ["hr","finance","admin","super_admin","ceo"].includes(this.#name); }
    equals(o) { return o instanceof Role && o.#name === this.#name; }
  }

  /* ================= Entities =================
     Inheritance ONLY where is-a truly holds: Tutor/Learner/Guardian are
     user accounts. Institute/Company are organisations (composition:
     they HAVE an owner user id, they are not users). Everything else
     composes value objects. Entities are frozen; transitions return a
     NEW entity — the database row remains the source of truth. */
  const reqId = (id) => { invariant(typeof id === "string" && id.length > 0, "entity_id_required"); return id; };
  const asArray = (v) => Array.isArray(v) ? v : (v == null ? [] : [v]);

  class User {
    #id; #role; #displayName; #status;
    constructor({ id, role, displayName = "", status = "active" }) {
      this.#id = reqId(id); this.#role = role instanceof Role ? role : Role.of(role);
      invariant(["active","suspended","pending"].includes(status), "user_bad_status");
      this.#displayName = String(displayName || ""); this.#status = status; Object.freeze(this);
    }
    get id() { return this.#id; } get role() { return this.#role; }
    get displayName() { return this.#displayName; } get status() { return this.#status; }
    can(action) { return this.#status === "active" && this.#role.can(action); }
    get isSuspended() { return this.#status === "suspended"; }
  }

  class Tutor extends User {
    #subjects; #hourlyRate; #rating; #identityCheck; #qualificationCheck; #approved; #isPremium;
    constructor(p) {
      super({ ...p, role: "tutor" });
      this.#subjects = Object.freeze(asArray(p.subjects).map(String));
      this.#hourlyRate = p.hourlyRate instanceof Money ? p.hourlyRate
        : (p.hourlyRate == null ? null : Money.of(Number(p.hourlyRate), p.currency || "USD"));
      this.#rating = p.rating instanceof Rating ? p.rating
        : Rating.of(p.averageRating ?? null, p.reviewCount ?? 0);
      this.#identityCheck = p.identityCheck || "not_checked";
      this.#qualificationCheck = p.qualificationCheck || "not_checked";
      this.#approved = p.approved === true; this.#isPremium = p.isPremium === true;
      Object.freeze(this);
    }
    get subjects() { return this.#subjects; } get hourlyRate() { return this.#hourlyRate; }
    get rating() { return this.#rating; } get identityCheck() { return this.#identityCheck; }
    get qualificationCheck() { return this.#qualificationCheck; }
    get approved() { return this.#approved; } get isPremium() { return this.#isPremium; }
    isVerified(policy = VerificationPolicy.default()) { return policy.isVerified(this); }
    get isPubliclyListable() { return this.#approved && !this.isSuspended; }
    static fromRow(r) { /* tuvio_public_tutors / tuvio_search_tutors_v3 row */
      return new Tutor({ id: r.user_id || r.tutor_id || r.id, displayName: r.display_name || r.name,
        status: r.suspended ? "suspended" : "active", subjects: r.subjects || r.subject_names,
        hourlyRate: r.hourly_rate, currency: r.currency, averageRating: r.average_rating ?? r.rating,
        reviewCount: r.review_count ?? 0, identityCheck: r.identity_check,
        qualificationCheck: r.qualification_check, approved: r.approved !== false,
        isPremium: r.is_premium === true });
    }
  }

  class Learner extends User {
    #guardianId;
    constructor(p) { super({ ...p, role: "learner" });
      this.#guardianId = p.guardianId || null; Object.freeze(this); }
    get guardianId() { return this.#guardianId; }
    get isChildAccount() { return this.#guardianId !== null; } /* child accounts via parent/guardian */
  }

  class Guardian extends User {
    #childIds;
    constructor(p) { super({ ...p, role: "guardian" });
      this.#childIds = Object.freeze(asArray(p.childIds).map(String)); Object.freeze(this); }
    get childIds() { return this.#childIds; }
    canManageChild(learnerId) { return this.#childIds.includes(String(learnerId)); }
  }

  class Institute { /* composition, not a User: an org WITH an owner */
    #id; #ownerId; #name; #orgType; #approved; #slug;
    constructor({ id, ownerId, name = "", orgType = "institute", approved = false, slug = null }) {
      this.#id = reqId(id); this.#ownerId = reqId(ownerId);
      invariant(["institute","academy","company"].includes(orgType), "institute_bad_org_type");
      this.#name = String(name || ""); this.#orgType = orgType;
      this.#approved = approved === true; this.#slug = slug ? Slug.of(slug) : null;
      Object.freeze(this);
    }
    get id() { return this.#id; } get ownerId() { return this.#ownerId; }
    get name() { return this.#name; } get orgType() { return this.#orgType; }
    get approved() { return this.#approved; } get slug() { return this.#slug; }
    get isPubliclyListable() { return this.#approved; } /* admin approval before public show */
    isOwnedBy(userId) { return this.#ownerId === String(userId); }
  }

  const MODES = ["online", "home", "assignment"];
  class Requirement {
    #id; #learnerId; #subjects; #mode; #status; #budget;
    constructor({ id, learnerId, subjects, mode = "online", status = "open", budget = null, currency }) {
      this.#id = reqId(id); this.#learnerId = reqId(learnerId);
      const subs = asArray(subjects).map(String).filter(Boolean);
      invariant(subs.length > 0, "requirement_no_subject", "A requirement needs at least one subject");
      invariant(MODES.includes(mode), "requirement_bad_mode");
      invariant(["open","published","active","closed","filled","expired"].includes(status), "requirement_bad_status");
      this.#subjects = Object.freeze(subs); this.#mode = mode; this.#status = status;
      this.#budget = budget instanceof Money ? budget
        : (budget == null ? null : Money.of(Number(budget), currency || "USD"));
      Object.freeze(this);
    }
    get id() { return this.#id; } get learnerId() { return this.#learnerId; }
    get subjects() { return this.#subjects; } get mode() { return this.#mode; }
    get status() { return this.#status; } get budget() { return this.#budget; }
    get isOpen() { return ["open","published","active"].includes(this.#status); }
    /* Home tuition is built but Admin ON/OFF (currently OFF) — gate, don't delete. */
    isModeEnabled(flags) { return this.#mode !== "home" || (flags && flags.homeTuition === true); }
  }

  class Offer {
    #id; #requirementId; #tutorId; #rate; #status; #expiresAt; #version;
    constructor({ id, requirementId, tutorId, rate = null, currency, status = "pending", expiresAt = null, version = 1 }) {
      this.#id = reqId(id); this.#requirementId = reqId(requirementId); this.#tutorId = reqId(tutorId);
      invariant(["pending","shortlisted","accepted","rejected","withdrawn","expired"].includes(status), "offer_bad_status");
      invariant(Number.isInteger(version) && version >= 1, "offer_bad_version");
      this.#rate = rate instanceof Money ? rate : (rate == null ? null : Money.of(Number(rate), currency || "USD"));
      this.#status = status; this.#expiresAt = expiresAt ? new Date(expiresAt) : null;
      invariant(!this.#expiresAt || !isNaN(this.#expiresAt), "offer_bad_expiry");
      this.#version = version; Object.freeze(this);
    }
    get id() { return this.#id; } get requirementId() { return this.#requirementId; }
    get tutorId() { return this.#tutorId; } get rate() { return this.#rate; }
    get status() { return this.#status; } get version() { return this.#version; }
    get expiresAt() { return this.#expiresAt ? new Date(this.#expiresAt) : null; }
    isExpired(now = new Date()) { return this.#status === "expired" ||
      (this.#expiresAt !== null && new Date(now) >= this.#expiresAt); }
    canAccept(now = new Date()) { return ["pending","shortlisted"].includes(this.#status) && !this.isExpired(now); }
    /* Accepting a superseded version must be refused (server: offer_version_stale). */
    assertCurrentVersion(v) { invariant(v === this.#version, "offer_version_stale",
      "This offer was revised; review the current version before accepting"); }
  }

  class Booking {
    #id; #learnerId; #tutorId; #range; #status; #isTrial; #teacherMissed;
    constructor({ id, learnerId, tutorId, startsAt, endsAt, range, status = "scheduled",
                  isTrial = false, teacherMissed = false }) {
      this.#id = reqId(id); this.#learnerId = reqId(learnerId); this.#tutorId = reqId(tutorId);
      invariant(["scheduled","completed","cancelled","no_show","paused"].includes(status), "booking_bad_status");
      this.#range = range instanceof TimeRange ? range : new TimeRange(startsAt, endsAt);
      this.#status = status; this.#isTrial = isTrial === true;
      this.#teacherMissed = teacherMissed === true; Object.freeze(this);
    }
    get id() { return this.#id; } get learnerId() { return this.#learnerId; }
    get tutorId() { return this.#tutorId; } get range() { return this.#range; }
    get status() { return this.#status; } get isTrial() { return this.#isTrial; }
    get teacherMissed() { return this.#teacherMissed; }
    canCancel(now, policy = CancellationPolicy.default()) { return policy.canCancel(this, now); }
    cancel(now, policy = CancellationPolicy.default()) {
      invariant(this.canCancel(now, policy), "booking_cancel_refused",
        "Inside the cancellation window or not scheduled");
      return new Booking({ id: this.#id, learnerId: this.#learnerId, tutorId: this.#tutorId,
        range: this.#range, status: "cancelled", isTrial: this.#isTrial, teacherMissed: this.#teacherMissed });
    }
    get isReviewable() { return this.#status === "completed"; } /* reviews only after completed booking */
  }

  class CreditWallet {
    #ownerId; #balance;
    constructor({ ownerId, balance = 0 }) { this.#ownerId = reqId(ownerId);
      this.#balance = balance instanceof CreditAmount ? balance : CreditAmount.of(balance);
      Object.freeze(this); }
    get ownerId() { return this.#ownerId; } get balance() { return this.#balance; }
    canAfford(cost) { return this.#balance.gte(cost instanceof CreditAmount ? cost : CreditAmount.of(cost)); }
    /* Pure: returns a NEW wallet; persistence is the server ledger's job
       (tuvio_credit_transactions). Entry kinds mirror live flows. */
    applyLedgerEntry({ kind, amount }) {
      invariant(["welcome","daily","lead_spend","lead_refund","purchase_record_only","admin_adjust"].includes(kind),
        "wallet_bad_entry_kind");
      const amt = amount instanceof CreditAmount ? amount : CreditAmount.of(Math.abs(amount));
      const debit = kind === "lead_spend" || (kind === "admin_adjust" && amount < 0);
      return new CreditWallet({ ownerId: this.#ownerId,
        balance: debit ? this.#balance.subtract(amt) : this.#balance.add(amt) });
    }
  }

  /* Plan names only: prices come from business_settings/catalogue
     (single authoritative source), never hard-coded here. */
  const PLANS = { starter: null, pro: null, premium: null, student_premium: null };
  class Subscription {
    #id; #ownerId; #plan; #price; #status; #periodEnd;
    constructor({ id, ownerId, plan, price = null, status = "active", periodEnd = null }) {
      this.#id = reqId(id); this.#ownerId = reqId(ownerId);
      invariant(Object.prototype.hasOwnProperty.call(PLANS, plan), "subscription_bad_plan");
      invariant(["active","cancelled","expired","past_due"].includes(status), "subscription_bad_status");
      this.#plan = plan; this.#status = status;
      this.#price = price instanceof Money ? price : (price == null ? null : Money.of(price, "USD"));
      this.#periodEnd = periodEnd ? new Date(periodEnd) : null; Object.freeze(this);
    }
    get id() { return this.#id; } get ownerId() { return this.#ownerId; }
    get plan() { return this.#plan; } get price() { return this.#price; } get status() { return this.#status; }
    isActive(now = new Date()) { return this.#status === "active" &&
      (!this.#periodEnd || new Date(now) < this.#periodEnd); }
    /* Tier ladder (server-enforced, owner confirmation pending): lead discount
       Starter 25% / Pro 50% / Premium 50% (+50% promotion, priority support).
       NO ranking benefit at any tier. */
    leadDiscountPercent() { return { starter: 25, pro: 50, premium: 50, student_premium: 0 }[this.#plan]; }
    get rankingBenefit() { return 0; }
  }

  class Review {
    #id; #bookingId; #learnerId; #tutorId; #stars; #text;
    constructor({ id, bookingId, learnerId, tutorId, stars, text = "" }) {
      this.#id = reqId(id); this.#bookingId = reqId(bookingId);
      this.#learnerId = reqId(learnerId); this.#tutorId = reqId(tutorId);
      invariant(Number.isInteger(stars) && stars >= 1 && stars <= 5, "review_bad_stars");
      this.#stars = stars; this.#text = String(text || ""); Object.freeze(this);
    }
    get id() { return this.#id; } get bookingId() { return this.#bookingId; }
    get stars() { return this.#stars; } get text() { return this.#text; }
    static assertPublishable(booking) { invariant(booking && booking.isReviewable,
      "review_booking_not_completed", "Reviews require a completed booking"); }
  }

  /* ================= Policies (mirror server; server wins) ================= */
  class CancellationPolicy {
    #hours;
    constructor({ hours = 12 } = {}) { invariant(hours >= 0, "policy_bad_hours");
      this.#hours = hours; Object.freeze(this); }
    static default() { return new CancellationPolicy({ hours: 12 }); }
    get hours() { return this.#hours; }
    canCancel(booking, now = new Date()) {
      if (booking.status !== "scheduled") return false;
      if (booking.teacherMissed) return true; /* make-up/credit route, never penalise learner */
      return !booking.range.startsWithinHours(now, this.#hours);
    }
    remedy(booking) { return booking.teacherMissed ? "makeup_or_credit" : "standard"; }
  }

  class LeadPricingPolicy {
    /* Mirrors dynamic lead pricing: base 10 / min 5 / max 25 credits,
       3 lifetime free leads, 10 daily free credits, quote locked server-side.
       This quotes for display/early feedback ONLY; tuvio_quote_lead is truth. */
    #base; #min; #max; #freeLeads; #dailyCredits;
    constructor({ base = 10, min = 5, max = 25, freeLeads = 3, dailyCredits = 10 } = {}) {
      invariant(min <= base && base <= max && min >= 0, "lead_policy_bad_bounds");
      this.#base = base; this.#min = min; this.#max = max;
      this.#freeLeads = freeLeads; this.#dailyCredits = dailyCredits; Object.freeze(this);
    }
    static default() { return new LeadPricingPolicy(); }
    get freeLeads() { return this.#freeLeads; } get dailyCredits() { return this.#dailyCredits; }
    quote({ freeLeadsUsed = 0, isAcademyJob = false, adjustment = 0, tierDiscountPercent = 0 } = {}) {
      if (isAcademyJob) return CreditAmount.zero(); /* academy jobs are never paid leads */
      if (freeLeadsUsed < this.#freeLeads) return CreditAmount.zero();
      let n = Math.min(this.#max, Math.max(this.#min, this.#base + adjustment));
      n = Math.ceil(n * (1 - tierDiscountPercent / 100));
      return CreditAmount.of(Math.max(0, n));
    }
  }

  class RankingPolicy {
    /* Paid/Premium/Featured NEVER buys default ranking (ranking_weight=0
       constrained in DB). Sponsored slots are labelled, weight stays 0. */
    get paidWeight() { return 0; }
    score(tutor) { return tutor.rating.smoothed(); }
    compare(a, b) { return this.score(b) - this.score(a); } /* premium flag ignored on purpose */
    sort(tutors) { return [...tutors].sort((a, b) => this.compare(a, b)); }
    assertNoPaidRanking(row) { invariant(Number(row?.ranking_weight ?? 0) === 0,
      "ranking_paid_weight", "Paid ranking weight must be 0"); return true; }
  }

  class VerificationPolicy {
    /* Blue Verified only when identity AND qualification are both checked. */
    #done;
    constructor() { this.#done = new Set(["checked","completed","complete","approved","passed","pass","verified"]);
      Object.freeze(this); }
    static default() { return new VerificationPolicy(); }
    isChecked(v) { return v === true || this.#done.has(String(v || "").trim().toLowerCase()); }
    isVerified(tutor) { return this.isChecked(tutor.identityCheck) && this.isChecked(tutor.qualificationCheck); }
  }

  /* ================= Repository interfaces + Supabase adapters =================
     Read-only/safe existing names only. No new write paths in this slice:
     writes keep going through the existing phase code until a later slice
     migrates them one surface at a time (strangler pattern). */
  class Repository { constructor(client) { this.client = client || null; }
    db() { const c = this.client || root.TuvioAPI?.browserClient?.();
      invariant(c, "repo_not_configured", "Supabase client not available"); return c; }
    async rpc(name, args) { const res = await this.db().rpc(name, args || {});
      if (res?.error) throw new DomainError(res.error.code || "rpc_error", res.error.message);
      return res?.data; }
  }
  class TutorRepository extends Repository {
    async search(args) { const rows = await this.rpc("tuvio_search_tutors_v3", args || {});
      return asArray(rows).map((r) => Tutor.fromRow(r)); }
    async matchForRequirement(requirementId) {
      const rows = await this.rpc("tuvio_match_tutors", { p_requirement_id: requirementId });
      return asArray(rows); }
    async publicList(limit = 50) {
      const res = await this.db().from("tuvio_public_tutors").select("*").limit(limit);
      if (res?.error) throw new DomainError(res.error.code || "query_error", res.error.message);
      return asArray(res.data).map((r) => Tutor.fromRow(r)); }
  }
  class RequirementRepository extends Repository {
    async mine() { return asArray(await this.rpc("tuvio_requirement_mine", {})); }
    async quoteLead(requirementId) { /* read-only quote; server locks the price */
      return this.rpc("tuvio_quote_lead", { p_requirement_id: requirementId }); }
  }
  class BookingRepository extends Repository {
    async mine(limit = 50) { /* RLS scopes rows to the signed-in user */
      const res = await this.db().from("tuvio_bookings").select("*")
        .order("starts_at", { ascending: true }).limit(limit);
      if (res?.error) throw new DomainError(res.error.code || "query_error", res.error.message);
      return asArray(res.data); }
    async slotAvailable(tutorId, startsAt, endsAt) {
      return this.rpc("tuvio_tutor_slot_available",
        { p_tutor_id: tutorId, p_starts_at: startsAt, p_ends_at: endsAt }); }
  }

  /* ================= Notification / Payment interfaces ================= */
  class NotificationChannel { async send() { throw new DomainError("channel_abstract"); } }
  class InAppRecordOnlyChannel extends NotificationChannel {
    /* Records intent only; real rows are created server-side in
       tuvio_notifications by RPCs. No client-side fan-out. */
    #sent = [];
    async send(notification) { invariant(notification?.userId && notification?.kind, "notify_bad_payload");
      this.#sent.push(Object.freeze({ ...notification, channel: "in_app", delivered: "server_record_only" }));
      return Result.ok({ recorded: true }); }
    get recorded() { return [...this.#sent]; }
  }
  class DisabledEmailChannel extends NotificationChannel {
    async send() { return Result.err("smtp_setup_required",
      "Email sending is setup_required until custom SMTP is configured"); }
  }
  class PaymentProvider {
    async charge() { throw new DomainError("provider_abstract"); }
    async refund() { throw new DomainError("provider_abstract"); }
    async payout() { throw new DomainError("provider_abstract"); }
  }
  class DisabledPaymentProvider extends PaymentProvider {
    /* Payments OFF until owner approval + provider testing. Enforced here so
       no future caller can accidentally move money through this layer. */
    get enabled() { return false; }
    #refuse() { return Result.err("payments_disabled",
      "Payments are OFF on ChooseMyTutor until owner approval; record-only, no money moves"); }
    async charge() { return this.#refuse(); }
    async refund() { return this.#refuse(); }
    async payout() { return this.#refuse(); }
  }

  const LerestaDomain = Object.freeze({
    version: "38a", DomainError, Result,
    Money, TimeRange, CreditAmount, Rating, Slug, Role,
    User, Tutor, Learner, Guardian, Institute, Requirement, Offer, Booking,
    CreditWallet, Subscription, Review,
    CancellationPolicy, LeadPricingPolicy, RankingPolicy, VerificationPolicy,
    Repository, TutorRepository, RequirementRepository, BookingRepository,
    NotificationChannel, InAppRecordOnlyChannel, DisabledEmailChannel,
    PaymentProvider, DisabledPaymentProvider,
    policies: Object.freeze({ cancellation: CancellationPolicy.default(),
      leadPricing: LeadPricingPolicy.default(), ranking: new RankingPolicy(),
      verification: VerificationPolicy.default() }),
    payments: new DisabledPaymentProvider(),
    formatMoney(amount, currency, locale) { return Money.of(amount, currency).format(locale); },
  });

  /* ---- One real surface wired, zero visual change (strangler seam) ----
     Wrap afterRender outermost (same pattern as every phase file). On each
     render: (1) stamp data-domain-layer for QA, (2) any element carrying
     data-money-amount + data-money-currency is (re)formatted through the
     Money value object, (3) sponsored cards are asserted ranking_weight=0
     via RankingPolicy and stamped data-ranking-weight="0". No text, layout
     or behaviour change on today's pages; future surfaces opt in by adding
     the data attributes instead of hand-formatting money. */
  let __wired43a = false;
  function wireSurface(forceApply) {
    if (typeof document === "undefined" || __wired43a) return;
    const orig0 = root.TuvioFunctional?.afterRender;
    if (typeof orig0 !== "function" && !forceApply) {
      /* Early load (before bundles): domain only. The wire load after
         phase37c wraps afterRender at the historical position; this
         DOMContentLoaded net only fires if that tag is ever dropped
         (wrap then lands outermost, still guarded/idempotent). */
      if (typeof document.addEventListener === "function"
          && !root.__leresta38aDcl) {
        root.__leresta38aDcl = true;
        document.addEventListener("DOMContentLoaded",
          () => wireSurface(true), { once: true });
      }
      return;
    }
    __wired43a = true;
    const ranking = LerestaDomain.policies.ranking;
    const apply = () => {
      try {
        document.body?.setAttribute("data-domain-layer", "38a");
        document.querySelectorAll("[data-money-amount][data-money-currency]").forEach((el) => {
          const m = Money.of(Number(el.getAttribute("data-money-amount")),
            el.getAttribute("data-money-currency"));
          if (el.textContent !== m.format()) el.textContent = m.format();
        });
        document.querySelectorAll("[data-sponsored]").forEach((el) => {
          ranking.assertNoPaidRanking({ ranking_weight: el.getAttribute("data-ranking-weight") || 0 });
          el.setAttribute("data-ranking-weight", String(ranking.paidWeight));
        });
      } catch { /* domain layer must never break a page */ }
    };
    const orig = root.TuvioFunctional?.afterRender;
    if (typeof orig === "function" && !orig.__phase38a) {
      const wrapped = async (page) => { const r = await orig(page); apply(); return r; };
      wrapped.__phase38a = true; root.TuvioFunctional.afterRender = wrapped;
    }
    apply();
  }

  root.LerestaDomain = LerestaDomain;
  root.__leresta38aWire = wireSurface;
  if (typeof module !== "undefined" && module.exports) module.exports = LerestaDomain;
  wireSurface();
})(typeof window !== "undefined" ? window : globalThis);
