"use strict";
/* Phase 40C prep (2026-12-18): OOP badge wiring for the three remaining
   legacy verified-badge copies + the phase4 landing card (Phase39B
   remainder). NOT deployed; coordinator integrates per INTEGRATION.md.

   Surfaces covered (all inside bundle-core segments today):
     - phase4.js  tutorCard(x)      subject/city landing pages
                    badge: <span class="status-pill">Verified</span>
     - phase6.js  offers table      badge: trailing " ✓" after name
     - phase8.js  search-v2 card    badge: <span class="badge">✓ Verified</span>
                    + Featured/Premium label pills (labels only, no ranking)
   Output is byte-identical to those legacy templates when the badge
   decision agrees with the legacy `verified_badge` flag.

   Decision rule (same as phase39b TutorCardView.verifiedBadge):
     server flag verified_badge must be true; if identity_check /
     qualification_check values are present on the row, the domain
     VerificationPolicy must confirm BOTH checked, else badge suppressed.
     No check fields on row -> server flag is authority (DB-derived).
     No domain available -> exact legacy decision (flag only).
   Payments/home-tuition/verification-fee untouched (OFF). No HAMNA. */
(function (root) {
  const escDefault = (s) => String(s ?? "").replace(/[&<>\"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  class BadgeDecision {
    #show;
    constructor(show) { this.#show = show === true; Object.freeze(this); }
    get show() { return this.#show; }
    /* row: raw RPC/view row (snake_case) or normalized object (camelCase) */
    static fromRow(row, domain) {
      const r = row || {};
      const server = (r.verified_badge ?? r.verifiedBadge) === true;
      if (!server) return new BadgeDecision(false);
      const identity = r.identity_check ?? r.identityCheck;
      const qualification = r.qualification_check ?? r.qualificationCheck;
      if (identity == null && qualification == null)
        return new BadgeDecision(true);          // server flag authority
      const policy = domain?.policies?.verification;
      if (!policy) return new BadgeDecision(true); // legacy fallback
      return new BadgeDecision(policy.isVerified(
        { identityCheck: identity, qualificationCheck: qualification }));
    }
  }

  function createBadges(deps) {
    const d = deps || {};
    const domain = "domain" in d ? d.domain
      : (typeof root !== "undefined" ? root.LerestaDomain : null) || null;
    const esc = d.esc || escDefault;
    const tt = d.t || d.tt || ((en) => en);
    const decide = (row) => BadgeDecision.fromRow(row, domain).show;
    return Object.freeze({
      decide,
      /* phase4 landing card — byte-identical to phase4.js tutorCard(x) */
      landingCard(x) {
        return `<div class="card"><h4>${esc(x.display_name || "")}
    ${decide(x) ? `<span class="status-pill">${esc(tt("Verified", "تصدیق شدہ"))}</span>` : ""}</h4>
    <p class="fn-meta">${esc([x.city, x.country_code].filter(Boolean).join(", "))}</p>
    ${x.headline ? `<p>${esc(x.headline)}</p>` : ""}
    <p class="fn-meta">${esc((x.subjects || []).join(", "))}</p>
    ${x.hourly_rate != null ? `<p><b>${esc(x.currency || "USD")} ${esc(x.hourly_rate)}</b></p>` : ""}
    <p><a href="/tutors">${esc(tt("View in tutor search", "استاد تلاش میں دیکھیں"))}</a></p></div>`;
      },
      /* phase6 offers table name cell content (name + optional " ✓") */
      offerNameCell(tu) {
        return `${esc(tu.display_name || tt("Tutor", "استاد"))}${decide(tu) ? " ✓" : ""}`;
      },
      /* phase8 search-v2 heading badges (Verified + Featured + Premium) */
      searchBadges(r) {
        return `${decide(r) ? `<span class="badge">✓ ${esc(tt("Verified", "تصدیق شدہ"))}</span>` : ""}
            ${r.is_promoted ? `<span class="badge">${esc(tt("Featured — sponsored", "Featured — اشتہاری"))}</span>` : ""}${r.is_premium ? `<span class="badge">${esc(tt("Premium (paid plan)", "Premium (ادائیگی والا پلان)"))}</span>` : ""}`;
      },
    });
  }

  const LerestaBadges = Object.freeze({ BadgeDecision, createBadges });
  if (root) root.LerestaBadges = LerestaBadges;
  if (typeof module !== "undefined" && module.exports)
    module.exports = LerestaBadges;
})(typeof window !== "undefined" ? window : globalThis);
