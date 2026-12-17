"use strict";
/* Leresta data layer: real Supabase Auth / PostgREST / RPC calls only.
 *
 * Contract (exact names, built by the schema work):
 *   tuvio_profiles, tuvio_subjects, tuvio_languages, tuvio_tutor_profiles,
 *   tuvio_tutor_subjects, tuvio_tutor_languages, tuvio_availability,
 *   tuvio_institutes, tuvio_requirements, tuvio_offers, tuvio_bookings,
 *   tuvio_conversations, tuvio_messages, tuvio_reviews, tuvio_referrals,
 *   tuvio_support_tickets; view tuvio_public_tutors (approved only);
 *   tuvio_payments is server-only and is never touched from the browser.
 *   RPCs: tuvio_ensure_profile, tuvio_admin_review_tutor, tuvio_accept_offer,
 *   tuvio_transition_booking, tuvio_submit_review.
 *
 * There is no sample, seeded or simulated data anywhere in this file. When the
 * Leresta Supabase project is not configured every call fails closed with
 * code "not_configured" instead of pretending to work. Payments are not
 * implemented here at all (setup_required in the UI; no card fields exist). */
(function () {
  const ROLES = ["learner", "guardian", "tutor", "institute"];
  const OPEN_REQUIREMENT = ["open", "published", "active"];
  const CHECK_DONE = ["checked", "completed", "complete", "approved", "passed", "pass", "verified"];
  const LANGUAGE_ALIASES = { en: "english", ur: "urdu", ar: "arabic", hi: "hindi", ms: "malay", zh: "chinese", fr: "french", es: "spanish" };

  class TuvioError extends Error {
    constructor(message, code) { super(message); this.name = "TuvioError"; this.code = code || "error"; }
  }
  const notConfigured = () => new TuvioError("Leresta service is not configured yet.", "not_configured");
  const unwrap = (res) => {
    if (!res) throw new TuvioError("No response from the service.");
    if (res.error) {
      const m = res.error.message || "The service rejected the request.";
      throw new TuvioError(/no_overlap|exclusion/i.test(m)
        ? "That time is no longer available — the tutor already has a lesson then." : m, res.error.code);
    }
    return res.data;
  };
  const asArray = (v) => {
    if (Array.isArray(v)) return v;
    if (v == null || v === "") return [];
    if (typeof v === "string") { try { const p = JSON.parse(v); if (Array.isArray(p)) return p; } catch { /* plain text */ } return v.split(",").map((s) => s.trim()).filter(Boolean); }
    return [v];
  };
  const lower = (v) => String(v ?? "").trim().toLowerCase();
  const checkDone = (v) => v === true || CHECK_DONE.includes(lower(v));

  /* The public view is approved-only in the database. Its exact extra columns
     (subjects / languages / availability / rating) are read tolerantly so a
     jsonb array, a text array or nested rows all render the same way. */
  function normalizeTutor(row) {
    const r = row || {};
    const subjectRows = asArray((asArray(r.subjects_detail).length ? r.subjects_detail : null) ?? r.subjects ?? r.subject_names ?? r.tuvio_tutor_subjects ?? r.tutor_subjects);
    const subjects = subjectRows.map((s) => typeof s === "string" ? { name: s, level: "" } : {
      name: s.name || s.subject_name || s.tuvio_subjects?.name || s.slug || "",
      level: s.level || ""
    }).filter((s) => s.name);
    const languageRows = Array.isArray(r.languages) && Array.isArray(r.language_codes)
      ? r.languages.map((name, i) => ({ name, code: r.language_codes[i] || "" }))
      : asArray(r.languages ?? r.language_codes ?? r.tuvio_tutor_languages ?? r.tutor_languages);
    const languages = languageRows.map((l) => typeof l === "string" ? { code: l, name: l } : {
      code: l.code || l.language_code || "", name: l.name || l.tuvio_languages?.name || l.code || l.language_code || ""
    }).filter((l) => l.code || l.name);
    return {
      id: r.user_id || r.tutor_id || r.id,
      publicId: r.public_id || "",
      slug: r.slug || "",
      displayName: r.display_name || r.name || "",
      country: r.country || "",
      countryCode: r.country_code || "",
      city: r.city || "",
      headline: r.headline || "",
      bio: r.bio || "",
      hourlyRate: r.hourly_rate == null ? null : Number(r.hourly_rate),
      currency: r.currency || "",
      lessonMinutes: r.lesson_minutes == null ? 60 : Number(r.lesson_minutes),
      timezone: r.timezone || "",
      identityCheck: r.identity_check,
      qualificationCheck: r.qualification_check,
      photoPath: r.photo_path || "",
      introVideoPath: r.intro_video_path || "",
      feePeriod: r.fee_period || "hour",
      verifiedBadge: r.verified_badge === true,
      experienceYears: r.experience_years == null ? null : Number(r.experience_years),
      educationText: r.education_text || "",
      experienceText: r.experience_text || "",
      teachingModes: asArray(r.teaching_modes).map(String),
      ageGroups: r.age_groups || "",
      lessonTypes: r.lesson_types || "",
      trialOffered: r.trial_offered === true,
      gender: r.gender || "",
      isPremium: r.is_premium === true,
      isPromoted: r.is_promoted === true,
      promotedUntil: r.promoted_until || null,
      profileViews: Number(r.profile_views || 0),
      completedLessons: Number(r.completed_lessons || 0),
      subjects, languages,
      countries: asArray(r.countries_taught ?? r.countries).map(String),
      countryCodes: asArray(r.country_codes).map(String),
      levels: [...new Set([...asArray(r.levels).map(String), ...subjects.map((s) => s.level).filter(Boolean)])],
      availability: asArray(r.availability ?? r.tuvio_availability),
      averageRating: r.average_rating ?? r.rating_avg ?? r.rating ?? null,
      reviewCount: r.review_count ?? r.reviews_count ?? null,
      raw: r
    };
  }
  function languageMatches(languages, wanted) {
    const w = lower(wanted); if (!w) return true;
    return languages.some((l) => {
      const code = lower(l.code), name = lower(l.name);
      return code === w || name === w || LANGUAGE_ALIASES[code] === w || LANGUAGE_ALIASES[w] === name;
    });
  }
  function availabilityMatches(slots, wanted) {
    if (!wanted || wanted === "flexible") return !wanted || slots.length > 0;
    return slots.some((s) => {
      if (typeof s === "string") return lower(s).includes(lower(wanted).split("-")[0]);
      const day = Number(s.weekday);              /* 0 = Sunday … 6 = Saturday */
      const hour = Number(String(s.start_time || "").slice(0, 2));
      const weekday = day >= 1 && day <= 5;
      if (wanted === "weekend") return day === 0 || day === 6;
      if (wanted === "weekday-morning") return weekday && hour < 12;
      if (wanted === "weekday-evening") return weekday && hour >= 16;
      return true;
    });
  }
  function filterTutors(tutors, f) {
    const q = f || {};
    return (tutors || []).filter((tu) => {
      if (q.q) {
        const needle = lower(q.q).replace(/\s+/g, "");
        const hay = [tu.publicId, tu.displayName, tu.headline, tu.city, tu.country,
          ...tu.subjects.map((x) => x.name)].map((x) => lower(x).replace(/\s+/g, ""));
        if (!hay.some((h) => h && h.includes(needle))) return false;
      }
      const wantedSubjects = [...asArray(q.subjects), ...(q.subject ? [q.subject] : [])].map(lower).filter(Boolean);
      if (wantedSubjects.length) {
        const hay = [...tu.subjects.map((s) => s.name), tu.headline].map(lower);
        if (!wantedSubjects.some((w) => hay.some((h) => h.includes(w) || (w.includes(h) && h)))) return false;
      }
      if (q.level && !tu.levels.map(lower).includes(lower(q.level))) return false;
      const wantedLanguages = [...asArray(q.languages), ...(q.language ? [q.language] : [])].filter(Boolean);
      if (wantedLanguages.length && !wantedLanguages.some((w) => languageMatches(tu.languages, w))) return false;
      const wantedCountries = [...asArray(q.countries), ...(q.country ? [q.country] : [])].map(lower).filter(Boolean);
      if (wantedCountries.length) {
        const hay = [...(tu.countries || []), ...(tu.countryCodes || []), tu.country].map(lower);
        if (!wantedCountries.some((w) => hay.includes(w))) return false;
      }
      if (q.budget !== "" && q.budget != null) {
        /* No currency conversion is invented: a budget only compares rates
           already priced in the same currency. */
        if (tu.hourlyRate == null || (q.currency && tu.currency !== q.currency) || tu.hourlyRate > Number(q.budget)) return false;
      }
      if (q.availability && !availabilityMatches(tu.availability, q.availability)) return false;
      if (q.mode && !(tu.teachingModes || []).includes(q.mode)) return false;
      if (q.city && !lower(tu.city).includes(lower(q.city))) return false;
      if (q.gender && tu.gender !== q.gender) return false;
      if (q.minExperience !== "" && q.minExperience != null && (tu.experienceYears == null || tu.experienceYears < Number(q.minExperience))) return false;
      if (q.minRating !== "" && q.minRating != null && (tu.averageRating == null || Number(tu.averageRating) < Number(q.minRating))) return false;
      if (q.verifiedOnly && !tu.verifiedBadge) return false;
      if (q.trialOnly && !tu.trialOffered) return false;
      const checks = q.checks || [];
      if (checks.includes("identity") && !checkDone(tu.identityCheck)) return false;
      if (checks.includes("qualification") && !checkDone(tu.qualificationCheck)) return false;
      if (checks.includes("video") && !tu.introVideoPath) return false;
      return true;
    });
  }
  function filterInstitutes(rows, f) {
    const q = f || {};
    return (rows || []).filter((i) => {
      if (q.q && !lower((i.public_id || "") + " " + i.name + " " + (i.description || "") + " " +
          (i.city || "") + " " + (i.country || "")).replace(/\s+/g, "")
          .includes(lower(q.q).replace(/\s+/g, ""))) return false;
      if (q.country && !lower(i.country).includes(lower(q.country))) return false;
      return true;
    });
  }
  const bookingEnd = (startsAtIso, minutes) =>
    new Date(new Date(startsAtIso).getTime() + Number(minutes || 60) * 60000).toISOString();
  /* Buttons offered in the UI. tuvio_transition_booking in the database is the
     authority on who may actually make each move. */
  function bookingTransitions(status, isTutor) {
    const s = lower(status);
    if (s === "requested") return isTutor ? ["accepted", "cancelled"] : ["cancelled"];
    if (s === "accepted") return isTutor ? ["scheduled", "reschedule_requested", "cancelled"] : ["reschedule_requested", "cancelled"];
    if (s === "scheduled" || s === "makeup_scheduled")
      return isTutor ? ["completed", "no_show_learner", "no_show_tutor", "reschedule_requested", "cancelled", "disputed"]
                     : ["no_show_tutor", "reschedule_requested", "cancelled", "disputed"];
    if (s === "reschedule_requested") return ["cancelled"];
    if (s === "completed") return ["disputed", "refund_requested"];
    if (s === "no_show_tutor") return isTutor ? ["makeup_scheduled", "disputed"] : ["disputed", "refund_requested"];
    if (s === "disputed") return isTutor ? ["makeup_scheduled", "refund_requested"] : ["refund_requested"];
    return [];
  }
  /* Bookings are stored in UTC (timestamptz); display in the booking's own
     IANA timezone, falling back to the viewer's zone. */
  function formatInTimezone(iso, timeZone, locale) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    try {
      return new Intl.DateTimeFormat(locale || undefined, {
        dateStyle: "medium", timeStyle: "short",
        timeZone: timeZone || undefined }).format(d);
    } catch { return d.toISOString(); }
  }
  const slugify = (name, id) => (lower(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "tutor") +
    "-" + String(id || "").replace(/-/g, "").slice(0, 8);

  /* Country -> time zone / dialling code (data in geo.js, LERESTA_GEO).
     Primary zone is first in each list: selecting a country auto-selects it,
     and the user may change to another zone of the same country. */
  const geo = () => globalThis.LERESTA_GEO || {};
  const countryInfo = (code) => geo()[String(code || "").toUpperCase()] || null;
  const primaryTimezone = (code) => countryInfo(code)?.zones?.[0] || "";
  const dialCode = (code) => countryInfo(code)?.dial || "+";
  /* Full international number: "+92" + national part. A leading trunk 0 in
     the national part is dropped; an already-international number is kept. */
  function normalizeContact(countryCode, raw) {
    let v = String(raw || "").replace(/[\s\-()]/g, "");
    if (!v) return null;
    const dial = dialCode(countryCode);
    if (v.startsWith("00")) v = "+" + v.slice(2);
    if (!v.startsWith("+")) v = dial + v.replace(/^0+/, "");
    else if (dial !== "+" && v.startsWith(dial + "0")) v = dial + v.slice(dial.length + 1);
    return /^\+[0-9]{7,15}$/.test(v) ? v : null;
  }

  function createApi(client) {
    const db = () => { if (!client) throw notConfigured(); return client; };
    const api = {
      isConfigured: () => Boolean(client),

      /* ---- auth & profile ---- */
      async currentUser() { const d = unwrap(await db().auth.getSession()); return d?.session?.user || null; },
      onAuthStateChange(cb) { return client ? client.auth.onAuthStateChange(cb) : null; },
      async myProfile(userId) {
        return unwrap(await db().from("tuvio_profiles").select("*").eq("id", userId).maybeSingle());
      },
      async ensureProfile(p) {
        if (!ROLES.includes(p.role)) throw new TuvioError("Choose learner, guardian, tutor or institute.");
        const contact = p.contactNumber ? normalizeContact(p.countryCode, p.contactNumber) : null;
        if (p.contactNumber && !contact)
          throw new TuvioError("Contact number must be full international format with country code, e.g. +92 300 1234567.");
        return unwrap(await db().rpc("tuvio_ensure_profile", {
          p_role: p.role, p_display_name: p.displayName, p_country: p.country || null,
          p_timezone: p.timezone || null, p_referral_code: p.referralCode || null,
          p_country_code: p.countryCode || null, p_city: p.city || null,
          p_contact_number: contact,
          p_org_type: ["academy","company","school","other"].includes(p.orgType) ? p.orgType : null
        }));
      },
      /* Private contact number: own row or admin only (RLS). Never public. */
      async myContact(userId) {
        const row = unwrap(await db().from("tuvio_private_contacts").select("*")
          .eq("user_id", userId).maybeSingle());
        return row?.contact_number || "";
      },
      async saveContact(userId, countryCode, raw) {
        const contact = normalizeContact(countryCode, raw);
        if (!contact) throw new TuvioError("Contact number must be full international format with country code, e.g. +92 300 1234567.");
        return unwrap(await db().from("tuvio_private_contacts")
          .upsert({ user_id: userId, contact_number: contact }, { onConflict: "user_id" })
          .select().single());
      },
      async adminContacts(userIds) {
        if (!userIds?.length) return {};
        const rows = unwrap(await db().from("tuvio_private_contacts").select("*")
          .in("user_id", userIds)) || [];
        return Object.fromEntries(rows.map((r) => [r.user_id, r.contact_number]));
      },
      async ensureProfileFor(user) {
        if (!user) return null;
        const existing = await api.myProfile(user.id);
        if (existing) return existing;
        const m = user.user_metadata || {};
        if (!ROLES.includes(m.tuvio_role)) return null;   /* UI asks for the missing details */
        await api.ensureProfile({ role: m.tuvio_role, displayName: m.tuvio_display_name || "",
          country: m.tuvio_country, countryCode: m.tuvio_country_code, city: m.tuvio_city,
          contactNumber: m.tuvio_contact_number, orgType: m.tuvio_org_type,
          timezone: m.tuvio_timezone, referralCode: m.tuvio_referral_code });
        return api.myProfile(user.id);
      },
      async register({ email, password, role, displayName, country, countryCode, city, contactNumber, timezone, referralCode, orgType }) {
        if (!ROLES.includes(role)) throw new TuvioError("Choose learner, guardian, tutor or institute.");
        const d = unwrap(await db().auth.signUp({ email, password, options: { data: {
          tuvio_role: role, tuvio_display_name: displayName, tuvio_country: country || "",
          tuvio_country_code: countryCode || "", tuvio_city: city || "",
          tuvio_contact_number: contactNumber ? (normalizeContact(countryCode, contactNumber) || "") : "",
          tuvio_timezone: timezone || "", tuvio_referral_code: referralCode || "",
          tuvio_org_type: role === "institute" && ["academy","company","school","other"].includes(orgType) ? orgType : "" } } }));
        if (!d?.session) return { needsEmailConfirmation: true, user: d?.user || null, profile: null };
        const profile = await api.ensureProfileFor(d.user);
        return { needsEmailConfirmation: false, user: d.user, profile };
      },
      async login(email, password) {
        let d;
        try {
          d = unwrap(await db().auth.signInWithPassword({ email, password }));
        } catch (e) {
          /* Do not reveal whether an account exists or is unconfirmed. */
          if (/invalid.*(login|credential)|email not confirmed|invalid_credentials|email_not_confirmed/i.test(`${e?.code || ""} ${e?.message || ""}`))
            throw new TuvioError("Sign-in failed. Check your email and password, and confirm your email if asked.", "sign_in_failed");
          throw e;
        }
        return { user: d.user, profile: await api.ensureProfileFor(d.user) };
      },
      async logout() { unwrap(await db().auth.signOut()); },
      async resetPassword(email) {
        return unwrap(await db().auth.resetPasswordForEmail(email,
          { redirectTo: globalThis.location?.origin + globalThis.location?.pathname }));
      },

      /* ---- public ---- */
      async subjects() { return unwrap(await db().from("tuvio_subjects").select("*").eq("active", true).order("name")) || []; },
      async languages() { return unwrap(await db().from("tuvio_languages").select("*").order("name")) || []; },
      async countries() { return unwrap(await db().from("tuvio_countries").select("*").order("name")) || []; },
      async publicTutors() {
        /* The view has no availability column; approved tutors' slots are
           public-readable in tuvio_availability, so they are merged here.
           If that read fails the directory still lists tutors, with no
           availability claimed. */
        const [rows, slots] = await Promise.all([
          db().from("tuvio_public_tutors").select("*").then(unwrap),
          db().from("tuvio_availability").select("*").then(unwrap).catch(() => [])]);
        return (rows || []).map(normalizeTutor).filter((tu) => tu.id).map((tu) => ({
          ...tu, availability: tu.availability.length ? tu.availability
            : (slots || []).filter((x) => String(x.tutor_id) === String(tu.id)) }));
      },
      async publicTutor(key) {
        const all = await api.publicTutors();
        const k = String(key || "").trim();
        return all.find((tu) => String(tu.id) === k || (tu.slug && tu.slug === k) ||
          (tu.publicId && tu.publicId.toLowerCase() === k.toLowerCase())) || null;
      },
      async tutorReviews(tutorId) {
        return unwrap(await db().from("tuvio_reviews").select("*").eq("tutor_id", tutorId)) || [];
      },
      async institutes() {
        return unwrap(await db().from("tuvio_institutes").select("*").eq("approval_status", "approved").order("name")) || [];
      },

      /* ---- requirements & offers ---- */
      async createRequirement(ownerId, v) {
        const subjectIds = [...new Set(asArray(v.subjectIds).concat(v.subjectId ? [v.subjectId] : []).map(String).filter(Boolean))];
        const languageCodes = [...new Set(asArray(v.languageCodes).concat(v.languageCode ? [v.languageCode] : []).map(String).filter(Boolean))];
        const row = unwrap(await db().from("tuvio_requirements").insert({
          owner_id: ownerId, subject_id: subjectIds[0] || null, subject_text: v.subjectText,
          level: v.level || null, goals: v.goals || null, language_code: languageCodes[0] || null,
          budget_min: v.budgetMin === "" || v.budgetMin == null ? null : Number(v.budgetMin),
          budget_max: v.budgetMax === "" || v.budgetMax == null ? null : Number(v.budgetMax),
          currency: v.currency || "USD", timezone: v.timezone || null,
          preferred_times: v.preferredTimes || null, start_date: v.startDate || null,
          mode: v.mode || "online", city: v.city || null, country_code: v.countryCode || null,
          preferred_gender: v.preferredGender || null, engagement: v.engagement || null,
          budget_period: v.budgetPeriod || "hour", travel_required: Boolean(v.travelRequired),
          status: "draft"   /* Phase21: moderation required before open; submit via requirement panel */
        }).select().single());
        if (subjectIds.length) unwrap(await db().from("tuvio_requirement_subjects").insert(
          subjectIds.map((id) => ({ requirement_id: row.id, subject_id: id }))));
        if (languageCodes.length) unwrap(await db().from("tuvio_requirement_languages").insert(
          languageCodes.map((code) => ({ requirement_id: row.id, language_code: code }))));
        return { ...row, subjectIds, languageCodes };
      },
      async myRequirements(ownerId) {
        return unwrap(await db().from("tuvio_requirements").select("*").eq("owner_id", ownerId)) || [];
      },
      async openRequirements() {
        const rows = unwrap(await db().from("tuvio_requirements").select("*")) || [];
        return rows.filter((r) => OPEN_REQUIREMENT.includes(lower(r.status)));
      },
      /* Public jobs teaser: safe projection only (no owner, goals or contact). */
      async publicJobs() {
        return unwrap(await db().rpc("tuvio_public_jobs")) || [];
      },
      async publicPricing() {
        return unwrap(await db().rpc("tuvio_public_pricing")) || {};
      },
      /* Public job detail: safe projection only (no owner/goals/contact). */
      async publicJob(id) {
        const rows = unwrap(await db().rpc("tuvio_public_job", { p_id: id })) || [];
        return rows[0] || null;
      },
      async shortlistOffer(offerId, on) {
        return unwrap(await db().rpc("tuvio_shortlist_offer",
          { p_offer_id: offerId, p_shortlist: on !== false }));
      },
      /* Resource store P2: catalog/seller/admin/entitlement (record-only
         for paid items while payments are OFF; no money moves). */
      async publicResources() {
        return unwrap(await db().rpc("tuvio_public_resources")) || [];
      },
      async myResources(userId) {
        return unwrap(await db().from("tuvio_resources")
          .select("id,seller_id,title,description,subject_text,level,language_code,price_usd,licence,preview_text,status,review_reason,created_at,updated_at")
          .eq("seller_id", userId).order("created_at", { ascending: false })) || [];
      },
      async saveResource(userId, v) {
        const row = { seller_id: userId, title: v.title, description: v.description || null,
          subject_text: v.subjectText || null, level: v.level || null,
          language_code: v.languageCode || null,
          price_usd: v.priceUsd === "" || v.priceUsd == null ? 0 : Number(v.priceUsd),
          licence: v.licence || null, preview_text: v.previewText || null,
          status: v.submit ? "submitted" : "draft" };
        if (v.filePath) row.file_path = v.filePath;
        if (v.id) return unwrap(await db().from("tuvio_resources").update(row)
          .eq("id", v.id).eq("seller_id", userId)
          .select("id,title,status,price_usd").single());
        return unwrap(await db().from("tuvio_resources").insert(row)
          .select("id,title,status,price_usd").single());
      },
      async deleteResource(id, userId) {
        return unwrap(await db().from("tuvio_resources").delete()
          .eq("id", id).eq("seller_id", userId));
      },
      async claimResource(id) {
        return unwrap(await db().rpc("tuvio_claim_resource", { p_resource_id: id }));
      },
      async myEntitlements(userId) {
        return unwrap(await db().from("tuvio_resource_entitlements").select("*")
          .eq("user_id", userId).order("created_at", { ascending: false })) || [];
      },
      async adminResources() {
        return unwrap(await db().from("tuvio_resources")
          .select("id,seller_id,title,description,subject_text,level,language_code,price_usd,licence,preview_text,status,review_reason,created_at")
          .order("created_at", { ascending: false })) || [];
      },
      async adminReviewResource(id, decision, reason) {
        return unwrap(await db().rpc("tuvio_admin_review_resource",
          { p_resource_id: id, p_decision: decision, p_reason: reason || null }));
      },
      async requirement(id) {
        return unwrap(await db().from("tuvio_requirements").select("*").eq("id", id).maybeSingle());
      },
      async createOffer(tutorId, requirementId, v) {
        return unwrap(await db().from("tuvio_offers").insert({
          requirement_id: requirementId, tutor_id: tutorId, message: v.message,
          rate: Number(v.rate), currency: v.currency, lesson_minutes: Number(v.lessonMinutes || 60),
          proposed_start: v.proposedStart || null
        }).select().single());
      },
      async myOffersAsTutor(tutorId) {
        return unwrap(await db().from("tuvio_offers").select("*").eq("tutor_id", tutorId)) || [];
      },
      async offersForMyRequirements(ownerId) {
        const reqs = await api.myRequirements(ownerId);
        if (!reqs.length) return { requirements: [], offers: [] };
        const offers = unwrap(await db().from("tuvio_offers").select("*")
          .in("requirement_id", reqs.map((r) => r.id))) || [];
        return { requirements: reqs, offers };
      },
      async acceptOffer(offerId, startsAtIso, lessonMinutes) {
        return unwrap(await db().rpc("tuvio_accept_offer", {
          p_offer_id: offerId, p_starts_at: startsAtIso, p_lesson_minutes: Number(lessonMinutes || 60) }));
      },

      /* ---- tutor profile ---- */
      async myTutorProfile(userId) {
        const [profile, subjects, languages, countries, availability] = await Promise.all([
          db().from("tuvio_tutor_profiles").select("*").eq("user_id", userId).maybeSingle().then(unwrap),
          db().from("tuvio_tutor_subjects").select("*").eq("tutor_id", userId).then(unwrap),
          db().from("tuvio_tutor_languages").select("*").eq("tutor_id", userId).then(unwrap),
          db().from("tuvio_tutor_countries").select("*").eq("tutor_id", userId).then(unwrap).catch(() => []),
          db().from("tuvio_availability").select("*").eq("tutor_id", userId).then(unwrap)
        ]);
        return { profile, subjects: subjects || [], languages: languages || [],
          countries: countries || [], availability: availability || [] };
      },
      async saveTutorProfile(userId, displayName, v, submit) {
        const row = {
          user_id: userId, slug: v.slug || slugify(displayName, userId), headline: v.headline,
          bio: v.bio, hourly_rate: v.hourlyRate === "" ? null : Number(v.hourlyRate),
          currency: v.currency, lesson_minutes: Number(v.lessonMinutes || 60), timezone: v.timezone,
          experience_years: v.experienceYears === "" || v.experienceYears == null ? null : Number(v.experienceYears),
          education_text: v.educationText || null, experience_text: v.experienceText || null,
          teaching_modes: v.teachingModes?.length ? v.teachingModes : ["online"],
          org_type: ["academy","company","school","other"].includes(v.orgType) ? v.orgType : null,
          age_groups: v.ageGroups || null, lesson_types: v.lessonTypes || null,
          trial_offered: Boolean(v.trialOffered), gender: v.gender || null,
          fee_period: v.feePeriod || "hour",
          photo_path: v.photoPath || null, intro_video_path: v.introVideoPath || null,
          ...(v.hamnaConsent === undefined ? {} : { hamna_consent: Boolean(v.hamnaConsent) }),
          ...(v.profileSource === undefined ? {} : { profile_source: v.profileSource }),
          approval_status: v.currentStatus === "approved" ? "approved" : submit ? "submitted" : "draft"
        };
        const saved = unwrap(await db().from("tuvio_tutor_profiles")
          .upsert(row, { onConflict: "user_id" }).select().single());
        /* Subjects / languages are replaced as a set. This is sequential, not
           one database transaction: if a step fails the error is shown and
           the tutor can save again. */
        unwrap(await db().from("tuvio_tutor_subjects").delete().eq("tutor_id", userId));
        if (v.subjectIds?.length) unwrap(await db().from("tuvio_tutor_subjects").insert(
          v.subjectIds.map((id) => ({ tutor_id: userId, subject_id: id, level: v.level || null }))));
        unwrap(await db().from("tuvio_tutor_languages").delete().eq("tutor_id", userId));
        if (v.languageCodes?.length) unwrap(await db().from("tuvio_tutor_languages").insert(
          v.languageCodes.map((code) => ({ tutor_id: userId, language_code: code }))));
        unwrap(await db().from("tuvio_tutor_countries").delete().eq("tutor_id", userId));
        if (v.countryCodes?.length) unwrap(await db().from("tuvio_tutor_countries").insert(
          [...new Set(v.countryCodes.map(String))].map((code) => ({ tutor_id: userId, country_code: code }))));
        return saved;
      },
      async addAvailability(tutorId, v) {
        return unwrap(await db().from("tuvio_availability").insert({
          tutor_id: tutorId, weekday: Number(v.weekday), start_time: v.startTime,
          end_time: v.endTime, timezone: v.timezone }).select().single());
      },
      async deleteAvailability(id) { unwrap(await db().from("tuvio_availability").delete().eq("id", id)); },

      /* ---- bookings, messages, reviews, support ---- */
      async directBooking(learnerId, tutor, v) {
        const minutes = Number(v.lessonMinutes || tutor.lessonMinutes || 60);
        return unwrap(await db().from("tuvio_bookings").insert({
          learner_id: learnerId, tutor_id: tutor.id, requirement_id: null, offer_id: null,
          subject_text: v.subjectText, kind: v.kind === "trial_request" ? "trial_request" : "lesson",
          guardian_id: v.guardianId || null, starts_at: v.startsAt,
          ends_at: bookingEnd(v.startsAt, minutes), timezone: v.timezone,
          rate: tutor.hourlyRate, currency: tutor.currency || "USD",
          class_provider: ["zoom","meet","builtin"].includes(v.classProvider) ? v.classProvider : "zoom",
          recording_consent: v.recordingConsent === true
        }).select().single());   /* status + meeting_link: database defaults */
      },
      async myBookings(userId) {
        return unwrap(await db().from("tuvio_bookings").select("*")
          .or(`learner_id.eq.${userId},tutor_id.eq.${userId},guardian_id.eq.${userId}`).order("starts_at")) || [];
      },
      async transitionBooking(bookingId, status) {
        return unwrap(await db().rpc("tuvio_transition_booking", { p_booking_id: bookingId, p_status: status }));
      },
      async rescheduleBooking(bookingId, startsAt, lessonMinutes) {
        return unwrap(await db().rpc("tuvio_reschedule_booking", {
          p_booking_id: bookingId, p_starts_at: startsAt,
          p_lesson_minutes: lessonMinutes ? Number(lessonMinutes) : null }));
      },
      async createMakeupBooking(originalBookingId, startsAt, lessonMinutes) {
        return unwrap(await db().rpc("tuvio_create_makeup_booking", {
          p_original_booking_id: originalBookingId, p_starts_at: startsAt,
          p_lesson_minutes: Number(lessonMinutes || 60) }));
      },
      /* Payments hard gate (DB-enforced): while payments_enabled=false this
         always refuses with payments_disabled; it never fakes a charge. */
      async startCheckout(purpose, amount, currency, channel, bookingId, idempotencyKey) {
        return unwrap(await db().rpc("tuvio_start_checkout", {
          p_purpose: purpose, p_amount: Number(amount), p_currency: currency || "USD",
          p_channel: channel || "marketplace", p_booking_id: bookingId || null,
          p_idempotency_key: idempotencyKey || null }));
      },
      async quoteCommission(channel, amount) {
        return unwrap(await db().rpc("tuvio_quote_commission", {
          p_channel: channel, p_amount: Number(amount) }));
      },
      async refundLeadCredits(offerId, reason) {
        return unwrap(await db().rpc("tuvio_refund_lead_credits", {
          p_offer_id: offerId, p_reason: reason }));
      },
      async moderateReport(reportId, action, note) {
        return unwrap(await db().rpc("tuvio_moderate_report", {
          p_report_id: reportId, p_action: action, p_note: note || null }));
      },
      async setMeetingLink(bookingId, link) {
        return unwrap(await db().from("tuvio_bookings").update({ meeting_link: link })
          .eq("id", bookingId).select().single());
      },
      async conversations(userId) {
        return unwrap(await db().from("tuvio_conversations").select("*")
          .or(`learner_id.eq.${userId},tutor_id.eq.${userId},guardian_id.eq.${userId}`)) || [];
      },
      async conversationForBooking(booking) {
        const found = unwrap(await db().from("tuvio_conversations").select("*")
          .eq("booking_id", booking.id).maybeSingle());
        if (found) return found;
        return unwrap(await db().from("tuvio_conversations").insert({
          booking_id: booking.id, requirement_id: booking.requirement_id || null,
          learner_id: booking.learner_id, tutor_id: booking.tutor_id }).select().single());
      },
      async messages(conversationId) {
        return unwrap(await db().from("tuvio_messages").select("*")
          .eq("conversation_id", conversationId).order("created_at")) || [];
      },
      async sendMessage(conversationId, senderId, body) {
        return unwrap(await db().from("tuvio_messages").insert({
          conversation_id: conversationId, sender_id: senderId, body }).select().single());
      },
      async submitReview(bookingId, rating, body) {
        return unwrap(await db().rpc("tuvio_submit_review", {
          p_booking_id: bookingId, p_rating: Number(rating), p_body: body }));
      },
      async createTicket(ownerId, v) {
        return unwrap(await db().from("tuvio_support_tickets").insert({
          owner_id: ownerId, booking_id: v.bookingId || null, kind: v.kind,
          subject: v.subject, body: v.body }).select().single());
      },
      async myTickets(ownerId) {
        return unwrap(await db().from("tuvio_support_tickets").select("*").eq("owner_id", ownerId)) || [];
      },

      /* ---- institute (self-service, admin-approved listing) ---- */
      async myInstitute(ownerId) {
        return unwrap(await db().from("tuvio_institutes").select("*").eq("owner_id", ownerId).maybeSingle());
      },
      async saveInstitute(ownerId, v, submit) {
        const row = { owner_id: ownerId, name: v.name, description: v.description || null,
          country: v.country || null, country_code: v.countryCode || null,
          city: v.city || null, timezone: v.timezone || null, website: v.website || null,
          subjects: v.subjects || [], languages: v.languages || [],
          teaching_modes: v.teachingModes?.length ? v.teachingModes : ["online"],
          slug: v.slug || slugify(v.name, ownerId),
          approval_status: submit ? "submitted" : "draft" };
        return unwrap(await db().from("tuvio_institutes")
          .upsert(row, { onConflict: "owner_id" }).select().single());
      },
      async instituteTeachers(instituteIds) {
        if (!instituteIds?.length) return [];
        return unwrap(await db().from("tuvio_institute_teachers").select("*")
          .in("institute_id", instituteIds).eq("active", true).order("name")) || [];
      },
      async myInstituteTeachers(instituteId) {
        if (!instituteId) return [];
        return unwrap(await db().from("tuvio_institute_teachers").select("*")
          .eq("institute_id", instituteId).order("name")) || [];
      },
      async saveInstituteTeacher(instituteId, v) {
        const row = { institute_id: instituteId, name: v.name,
          subjects: v.subjects || [], languages: v.languages || [],
          photo_path: v.photoPath || null,
          experience_years: v.experienceYears === "" || v.experienceYears == null ? null : Number(v.experienceYears),
          experience_text: v.experienceText || null,
          fee: v.fee === "" || v.fee == null ? null : Number(v.fee),
          currency: v.currency || "USD", active: v.active !== false,
          updated_at: new Date().toISOString() };
        if (v.id) return unwrap(await db().from("tuvio_institute_teachers").update(row)
          .eq("id", v.id).select().single());
        return unwrap(await db().from("tuvio_institute_teachers").insert(row).select().single());
      },
      async deleteInstituteTeacher(id) {
        unwrap(await db().from("tuvio_institute_teachers").delete().eq("id", id));
        return null;
      },
      async instituteBooking(learnerId, institute, teacher, v) {
        const minutes = Number(v.lessonMinutes || 60);
        return unwrap(await db().from("tuvio_bookings").insert({
          learner_id: learnerId, tutor_id: institute.owner_id,
          institute_id: institute.id, institute_teacher_id: teacher?.id || null,
          requirement_id: null, offer_id: null,
          subject_text: v.subjectText, kind: "lesson", starts_at: v.startsAt,
          ends_at: bookingEnd(v.startsAt, minutes), timezone: v.timezone,
          rate: teacher?.fee ?? null, currency: teacher?.currency || "USD"
        }).select().single());
      },
      async submittedInstitutes() {
        return unwrap(await db().from("tuvio_institutes").select("*")
          .eq("approval_status", "submitted")) || [];
      },
      async adminReviewInstitute(id, decision, reason, verified) {
        return unwrap(await db().rpc("tuvio_admin_review_institute",
          { p_institute_id: id, p_decision: decision, p_reason: reason || null,
            p_verified: Boolean(verified) }));
      },


      /* ---- TeacherOn-parity: media, documents, credits, social ---- */
      publicFileUrl(bucket, path) {
        if (!path) return "";
        return db().storage.from(bucket).getPublicUrl(path).data?.publicUrl || "";
      },
      async uploadFile(bucket, userId, file) {
        const safe = String(file.name || "file").replace(/[^A-Za-z0-9._-]/g, "_");
        const path = `${userId}/${Date.now()}-${safe}`;
        unwrap(await db().storage.from(bucket).upload(path, file, { upsert: true }));
        return path;
      },
      async signedFileUrl(bucket, path) {
        const d = unwrap(await db().storage.from(bucket).createSignedUrl(path, 3600));
        return d?.signedUrl || "";
      },
      async myDocuments(userId) {
        return unwrap(await db().from("tuvio_documents").select("*").eq("user_id", userId)) || [];
      },
      async saveDocument(userId, kind, storagePath) {
        return unwrap(await db().from("tuvio_documents").upsert(
          { user_id: userId, kind, storage_path: storagePath, status: "submitted", review_reason: null },
          { onConflict: "user_id,kind" }).select().single());
      },
      async adminDocuments() { return unwrap(await db().from("tuvio_documents").select("*")) || []; },
      async adminReviewDocument(id, status, reason) {
        return unwrap(await db().from("tuvio_documents").update({ status, review_reason: reason || null })
          .eq("id", id).select().single());
      },
      async announcements() {
        return unwrap(await db().from("tuvio_announcements").select("*").order("created_at", { ascending: false })) || [];
      },
      async adminCreateAnnouncement(v) {
        return unwrap(await db().from("tuvio_announcements").insert({
          title: v.title, body: v.body, audience: v.audience || "all", active: true }).select().single());
      },
      async notifications(userId) {
        return unwrap(await db().from("tuvio_notifications").select("*").eq("user_id", userId)
          .order("created_at", { ascending: false }).limit(50)) || [];
      },
      async markNotificationRead(id) {
        return unwrap(await db().from("tuvio_notifications").update({ read_at: new Date().toISOString() })
          .eq("id", id).select().single());
      },
      async myCredits(userId) {
        const row = unwrap(await db().from("tuvio_credits").select("*").eq("user_id", userId).maybeSingle());
        const tx = unwrap(await db().from("tuvio_credit_transactions").select("*").eq("user_id", userId)
          .order("created_at", { ascending: false }).limit(30)) || [];
        return { balance: row?.balance ?? 0,
          purchasedCredits: row?.purchased_credits ?? 0,
          promoCredits: row?.promo_credits ?? row?.balance ?? 0,
          earningsUsd: Number(row?.earnings_usd ?? 0),
          freeOffersUsed: row?.free_offers_used ?? 0,
          lastDailyClaim: row?.last_daily_claim || null, transactions: tx };
      },
      async claimDailyCredits() { return unwrap(await db().rpc("tuvio_claim_daily_credits")); },
      async myFavourites(userId) {
        return unwrap(await db().from("tuvio_favourites").select("*").eq("user_id", userId)) || [];
      },
      async toggleFavourite(userId, tutorId, on) {
        if (on) return unwrap(await db().from("tuvio_favourites").upsert({ user_id: userId, tutor_id: tutorId }).select().single());
        unwrap(await db().from("tuvio_favourites").delete().eq("user_id", userId).eq("tutor_id", tutorId));
        return null;
      },
      async mySavedJobs(userId) {
        return unwrap(await db().from("tuvio_saved_jobs").select("*").eq("user_id", userId)) || [];
      },
      async toggleSavedJob(userId, requirementId, on) {
        if (on) return unwrap(await db().from("tuvio_saved_jobs").upsert({ user_id: userId, requirement_id: requirementId }).select().single());
        unwrap(await db().from("tuvio_saved_jobs").delete().eq("user_id", userId).eq("requirement_id", requirementId));
        return null;
      },
      async reportUser(reporterId, reportedId, reason) {
        return unwrap(await db().from("tuvio_reports").insert(
          { reporter_id: reporterId, reported_id: reportedId, reason }).select().single());
      },
      async blockUser(userId, blockedId, on) {
        if (on) return unwrap(await db().from("tuvio_blocks").upsert({ user_id: userId, blocked_id: blockedId }).select().single());
        unwrap(await db().from("tuvio_blocks").delete().eq("user_id", userId).eq("blocked_id", blockedId));
        return null;
      },
      async myBlocks(userId) {
        return unwrap(await db().from("tuvio_blocks").select("*").eq("user_id", userId)) || [];
      },
      async adminReports() { return unwrap(await db().from("tuvio_reports").select("*")) || []; },
      async adminUpdateReport(id, status) {
        return unwrap(await db().from("tuvio_reports").update({ status }).eq("id", id).select().single());
      },
      async requestPayout(tutorId, v) {
        return unwrap(await db().from("tuvio_payout_requests").insert({
          tutor_id: tutorId, amount: Number(v.amount), currency: v.currency || "USD",
          method: v.method || null }).select().single());
      },
      async myPayoutRequests(tutorId) {
        return unwrap(await db().from("tuvio_payout_requests").select("*").eq("tutor_id", tutorId)) || [];
      },
      async adminPayoutRequests() { return unwrap(await db().from("tuvio_payout_requests").select("*")) || []; },
      async adminReviewPayout(id, status, reason) {
        return unwrap(await db().from("tuvio_payout_requests").update({ status, review_reason: reason || null })
          .eq("id", id).select().single());
      },
      async setAttendance(bookingId, attendance, note) {
        return unwrap(await db().from("tuvio_bookings").update({ attendance, attendance_note: note || null })
          .eq("id", bookingId).select().single());
      },
      async recordProfileView(tutorId) {
        try { await db().rpc("tuvio_record_profile_view", { p_tutor_id: tutorId }); } catch { /* counting only */ }
      },
      async directConversation(learnerId, tutorId) {
        const found = unwrap(await db().from("tuvio_conversations").select("*")
          .eq("learner_id", learnerId).eq("tutor_id", tutorId)
          .is("booking_id", null).is("requirement_id", null).maybeSingle());
        if (found) return found;
        return unwrap(await db().from("tuvio_conversations").insert(
          { learner_id: learnerId, tutor_id: tutorId }).select().single());
      },
      async updatePassword(password) { return unwrap(await db().auth.updateUser({ password })); },
      async saveNotificationPrefs(userId, prefs) {
        return unwrap(await db().from("tuvio_profiles").update({ notification_prefs: prefs })
          .eq("id", userId).select().single());
      },
      async updateMyProfile(userId, v) {
        return unwrap(await db().from("tuvio_profiles").update({
          display_name: v.displayName, country: v.country || null,
          country_code: v.countryCode || null, city: v.city || null,
          timezone: v.timezone || null }).eq("id", userId).select().single());
      },

      /* ---- admin (database role check is the real gate) ---- */
      async submittedTutors() {
        const rows = unwrap(await db().from("tuvio_tutor_profiles").select("*")
          .eq("approval_status", "submitted")) || [];
        if (!rows.length) return [];
        const people = unwrap(await db().from("tuvio_profiles").select("*")
          .in("id", rows.map((r) => r.user_id))) || [];
        const byId = Object.fromEntries(people.map((p) => [p.id, p]));
        return rows.map((r) => ({ ...r, display_name: byId[r.user_id]?.display_name || "", country: byId[r.user_id]?.country || "", city: byId[r.user_id]?.city || "" }));
      },
      async adminReviewTutor(tutorId, decision, reason, identityCheck, qualificationCheck) {
        return unwrap(await db().rpc("tuvio_admin_review_tutor", {
          p_tutor_id: tutorId, p_decision: decision, p_reason: reason || null,
          p_identity_check: identityCheck, p_qualification_check: qualificationCheck }));
      },
      async adminTickets() { return unwrap(await db().from("tuvio_support_tickets").select("*")) || []; },
      async adminBookings() {
        return unwrap(await db().from("tuvio_bookings").select("*").order("starts_at")) || [];
      },
      /* User management: profiles hold no email/phone, so none can leak here.
         Role changes go through the super-admin-only RPC; a regular admin
         calling it is refused by the database, not only hidden in the UI. */
      async adminUsers() {
        return unwrap(await db().from("tuvio_profiles").select("*").order("created_at")) || [];
      },
      async superAdminSetRole(userId, role) {
        return unwrap(await db().rpc("tuvio_super_admin_set_role",
          { p_user_id: userId, p_role: role }));
      },
      async businessSettings() {
        const row = unwrap(await db().from("tuvio_settings").select("*").eq("key", "business_settings").maybeSingle());
        return row?.value || {};
      },
      async saveBusinessSettings(value) {
        /* business_settings is the single pricing source: merge (never drop
           keys the form does not send), payments stay OFF from the UI, and
           legacy mirrors are re-synced from it after every save. */
        const current = await api.businessSettings().catch(() => ({}));
        const merged = { ...current, ...value, payments_enabled: false };
        const out = unwrap(await db().from("tuvio_settings").upsert(
          { key: "business_settings", value: merged }, { onConflict: "key" }).select().single());
        await api.syncPricingMirrors(merged).catch(() => {});
        return out;
      },
      async syncPricingMirrors(biz) {
        const rows = unwrap(await db().from("tuvio_settings").select("*")
          .in("key", ["subscription_plans", "offer_terms", "credit_packs"])) || [];
        const by = Object.fromEntries(rows.map((r) => [r.key, r.value || {}]));
        const plans = JSON.parse(JSON.stringify(by.subscription_plans || {}));
        plans.tutor = plans.tutor || {}; plans.institute = plans.institute || {};
        plans.tutor.premium = { ...(plans.tutor.premium || {}), monthly: Number(biz.teacher_pro_usd ?? 9.99) };
        plans.institute.premium = { ...(plans.institute.premium || {}), monthly: Number(biz.teacher_premium_usd ?? 19.99) };
        plans._source = "business_settings"; plans._legacy_mirror = true;
        const writes = [
          { key: "subscription_plans", value: plans },
          { key: "offer_terms", value: { ...by.offer_terms,
            free_offers: Number(biz.free_leads ?? 3), offer_credits: Number(biz.lead_credits ?? 10),
            _source: "business_settings" } },
          { key: "credit_packs", value: { ...by.credit_packs,
            credit_price_usd: Number(biz.credit_price_usd ?? 0.1), _source: "business_settings" } }];
        for (const w of writes)
          unwrap(await db().from("tuvio_settings").upsert(w, { onConflict: "key" }).select().single());
      },
      async adminSettings() {
        return unwrap(await db().from("tuvio_settings").select("*").order("key")) || [];
      },
      async myPermissions() { return unwrap(await db().rpc("tuvio_my_permissions")) || []; },
      async customRoles() { return unwrap(await db().from("tuvio_custom_roles").select("*").order("created_at")) || []; },
      async userCustomRoles() { return unwrap(await db().from("tuvio_user_custom_roles").select("*")) || []; },
      async ceoSaveCustomRole(id, name, description, permissions) {
        return unwrap(await db().rpc("tuvio_ceo_save_custom_role",
          { p_role_id: id || null, p_name: name, p_description: description || null, p_permissions: permissions }));
      },
      async ceoDeleteCustomRole(id) { return unwrap(await db().rpc("tuvio_ceo_delete_custom_role", { p_role_id: id })); },
      async ceoAssignCustomRole(userId, roleId, assign) {
        return unwrap(await db().rpc("tuvio_ceo_assign_custom_role",
          { p_user_id: userId, p_role_id: roleId, p_assign: assign !== false }));
      },
      async adminGrantCredits(userId, amount, reason) {
        return unwrap(await db().rpc("tuvio_admin_grant_credits",
          { p_user_id: userId, p_amount: Number(amount), p_reason: reason || "admin_grant" }));
      },
      async adminSaveTutorProfile(userId, v) {
        return unwrap(await db().from("tuvio_tutor_profiles").upsert({
          user_id: userId, headline: v.headline || null, bio: v.bio || null,
          hourly_rate: v.hourlyRate === "" || v.hourlyRate == null ? null : Number(v.hourlyRate),
          currency: v.currency || "USD" }, { onConflict: "user_id" }).select().single());
      },
      /* Points value + subscription (0017): prices live in tuvio_settings,
         CEO-editable; purchase/subscribe stays setup_required. */
      async pricingSettings() {
        const rows = unwrap(await db().from("tuvio_settings").select("*")
          .in("key", ["credit_packs", "offer_terms", "subscription_plans", "promotion", "business_settings"])) || [];
        const by = Object.fromEntries(rows.map((r) => [r.key, r.value]));
        /* Single source: every price/credit number below derives from
           business_settings. Legacy subscription_plans/offer_terms/
           credit_packs rows are mirrors (feature text + pack sizes only);
           their stored prices are never displayed. */
        const biz = by.business_settings || {};
        const legacy = by.subscription_plans || {};
        const plans = {
          tutor: { free: legacy.tutor?.free || { name: "Free", monthly: 0, yearly: 0, features: [] },
            premium: { ...(legacy.tutor?.premium || {}), name: "Premium Tutor",
              monthly: Number(biz.teacher_pro_usd ?? 9.99) } },
          institute: { free: legacy.institute?.free || { name: "Free", monthly: 0, yearly: 0, features: [] },
            premium: { ...(legacy.institute?.premium || {}), name: "Premium Institute",
              monthly: Number(biz.teacher_premium_usd ?? 19.99) } } };
        return {
          packs: (by.credit_packs?.packs || []).map((pk) => ({ credits: pk.credits,
            price: Math.round(Number(pk.credits) * Number(biz.credit_price_usd ?? 0.1) * 100) / 100 })),
          currency: by.credit_packs?.currency || "USD",
          freeOffers: Number(biz.free_leads ?? 3),
          offerCredits: Number(biz.lead_credits ?? 10),
          plans,
          promotion: { credits: Number(by.promotion?.credits ?? 50), days: Number(by.promotion?.days ?? 7) },
          business: by.business_settings || {},
          paymentsEnabled: by.business_settings?.payments_enabled === true,
          homeTuitionEnabled: by.business_settings?.home_tuition_enabled === true,
          marketplaceCommission: Number(by.business_settings?.commission_percent ?? 15),
          academyCommission: Number(by.business_settings?.academy_commission_percent ?? 20),
          studentPremiumUsd: Number(by.business_settings?.student_premium_usd ?? 49),
          teacherPlansUsd: { starter: Number(by.business_settings?.teacher_starter_usd ?? 4.99),
            pro: Number(by.business_settings?.teacher_pro_usd ?? 9.99),
            premium: Number(by.business_settings?.teacher_premium_usd ?? 19.99) },
          creditPriceUsd: Number(by.business_settings?.credit_price_usd ?? 0.1),
          freeLeadsPeriod: by.offer_terms?.free_leads_period || "lifetime_welcome_per_approved_tutor"
        };
      },
      async savePricingSetting(key, value) {
        /* Legacy admin forms still post these keys; translate their price
           fields into business_settings (the source) and keep only
           non-price data (features, pack sizes) in the mirror rows. */
        if (key === "offer_terms")
          return api.saveBusinessSettings({ free_leads: Number(value.free_offers ?? 3),
            lead_credits: Number(value.offer_credits ?? 10) });
        if (key === "subscription_plans") {
          const biz = await api.businessSettings().catch(() => ({}));
          await api.saveBusinessSettings({
            teacher_pro_usd: Number(value.tutor?.premium?.monthly ?? biz.teacher_pro_usd ?? 9.99),
            teacher_premium_usd: Number(value.institute?.premium?.monthly ?? biz.teacher_premium_usd ?? 19.99) });
          return unwrap(await db().from("tuvio_settings").upsert(
            { key, value: { ...value, _source: "business_settings", _legacy_mirror: true } },
            { onConflict: "key" }).select().single());
        }
        if (key === "credit_packs") {
          const biz = await api.businessSettings().catch(() => ({}));
          const packs = (value.packs || []).map((pk) => ({ credits: Number(pk.credits),
            price: Math.round(Number(pk.credits) * Number(biz.credit_price_usd ?? 0.1) * 100) / 100 }));
          return unwrap(await db().from("tuvio_settings").upsert(
            { key, value: { ...value, packs, credit_price_usd: Number(biz.credit_price_usd ?? 0.1),
              _source: "business_settings" } }, { onConflict: "key" }).select().single());
        }
        return unwrap(await db().from("tuvio_settings").upsert(
          { key, value }, { onConflict: "key" }).select().single());
      },
      async adminGrantPremium(userId, kind, days) {
        return unwrap(await db().rpc("tuvio_admin_grant_premium",
          { p_user_id: userId, p_kind: kind, p_days: Number(days || 30) }));
      },
      async promotionTerms() {
        const row = unwrap(await db().from("tuvio_settings").select("*").eq("key", "promotion").maybeSingle());
        const v = row?.value || {};
        return { credits: Number(v.credits ?? 50), days: Number(v.days ?? 7) };
      },
      async savePromotionTerms(credits, days) {
        return unwrap(await db().from("tuvio_settings").upsert(
          { key: "promotion", value: { credits: Number(credits), days: Number(days) } },
          { onConflict: "key" }).select().single());
      },
      async promoteListing(kind) { return unwrap(await db().rpc("tuvio_promote_listing", { p_kind: kind })); },
      async adminGrantPromotion(userId, kind, days) {
        return unwrap(await db().rpc("tuvio_admin_grant_promotion",
          { p_user_id: userId, p_kind: kind, p_days: Number(days || 7) }));
      },
      async myPromotions(userId) {
        return unwrap(await db().from("tuvio_promotions").select("*")
          .eq("user_id", userId).order("created_at", { ascending: false })) || [];
      },
      /* ---- suspend / unsuspend + blog (0015) ---- */
      async adminSuspendUser(userId, reason, days) {
        return unwrap(await db().rpc("tuvio_admin_suspend_user",
          { p_user_id: userId, p_reason: reason, p_days: days ? Number(days) : null }));
      },
      async adminUnsuspendUser(userId) {
        return unwrap(await db().rpc("tuvio_admin_unsuspend_user", { p_user_id: userId }));
      },
      async blogPosts(limit) {
        return unwrap(await db().from("tuvio_posts").select("*")
          .eq("status", "published").lte("publish_at", new Date().toISOString())
          .order("publish_at", { ascending: false }).limit(limit || 50)) || [];
      },
      async blogPost(slug) {
        return unwrap(await db().from("tuvio_posts").select("*")
          .eq("slug", slug).eq("status", "published")
          .lte("publish_at", new Date().toISOString()).maybeSingle());
      },
      async adminPosts() {
        return unwrap(await db().from("tuvio_posts").select("*")
          .order("created_at", { ascending: false })) || [];
      },
      async adminSavePost(v) {
        const row = { slug: v.slug, title: v.title, excerpt: v.excerpt || null,
          body: v.body, category: v.category || null,
          tags: asArray(v.tags).map(String), cover_image_url: v.coverImageUrl || null,
          author_name: v.authorName || "Leresta Team", status: v.status || "draft",
          publish_at: v.publishAt || null };
        if (v.id) return unwrap(await db().from("tuvio_posts").update(row)
          .eq("id", v.id).select().single());
        return unwrap(await db().from("tuvio_posts").insert(row).select().single());
      },
      async adminDeletePost(id) {
        unwrap(await db().from("tuvio_posts").delete().eq("id", id)); return null;
      },
      async instituteDetail(key) {
        const rows = await api.institutes();
        const k = String(key || "").trim();
        return rows.find((i) => String(i.id) === k || (i.slug && i.slug === k) ||
          (i.public_id && i.public_id.toLowerCase() === k.toLowerCase())) || null;
      }
    };
    return api;
  }

  /* Browser client: only when config.js holds the real Leresta project values
     and the Supabase library loaded. Otherwise null, and every call above
     fails closed as not_configured. */
  function browserClient() {
    const c = globalThis.TUVIO_CONFIG || {};
    if (!globalThis.TuvioIsConfigured?.(c) || !globalThis.supabase?.createClient) return null;
    return globalThis.supabase.createClient(c.supabaseUrl.trim(), c.supabaseAnonKey.trim());
  }
  globalThis.TuvioAPI = { createApi, browserClient, normalizeTutor, filterTutors, filterInstitutes,
    bookingEnd, bookingTransitions, formatInTimezone, checkDone, slugify, TuvioError, ROLES,
    countryInfo, primaryTimezone, dialCode, normalizeContact };
})();
