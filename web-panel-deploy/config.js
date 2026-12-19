"use strict";
/* ChooseMyTutor public configuration.
 *
 * Fill these two values ONLY after the SEPARATE ChooseMyTutor Supabase project exists
 * and its migrations + row-level security have been applied and checked.
 * Never copy another project's values in here.
 *
 * - supabaseUrl:     Project Settings -> API -> Project URL
 * - supabaseAnonKey: Project Settings -> API -> anon / publishable key.
 *   The anon key is designed to be public; row-level security is what
 *   protects the data. NEVER put a service_role / secret key in this file.
 *
 * While either value is empty the site stays in a clear "not configured yet"
 * state: no form is submitted anywhere and no listing is shown. */
globalThis.TUVIO_CONFIG = {
  /* Stripe publishable key (pk_...) only, and owner confirmed 2026-12-19 the same Stripe account as the HAMNA app
     is intended for ChooseMyTutor (pk_live = LIVE mode). Payments gate
     still OFF: no live charges until backend secret/webhook + test +
     owner final approval. Secret keys NEVER
     go in this file; they live in this Supabase project's secrets. */
  stripePublishableKey: "pk_live_51UPhubHthQ72qUCNPTQrc1ow9f9HILPrbrcbAAMi5Xvt2L7uimomv0uLwy2dw27MPNAK6pUAl82KzNhlLzNLxITy003GAPKRLL",
  supabaseUrl: "https://rgeilhkxambslhzbfejg.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJnZWlsaGt4YW1ic2xoemJmZWpnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczNjcwMjIsImV4cCI6MjExMjk0MzAyMn0.0SUlQCiEX4wnsof1R4upQxiytkMl_9IXwRlcHCGO8aE"
};
globalThis.TuvioIsConfigured = function (config) {
  const c = config || globalThis.TUVIO_CONFIG || {};
  return Boolean(
    typeof c.supabaseUrl === "string" && /^https:\/\/[^\s]+$/.test(c.supabaseUrl.trim()) &&
    typeof c.supabaseAnonKey === "string" && c.supabaseAnonKey.trim().length >= 20
  );
};

/* Payments are OFF and every provider is setup_required: no payment
   provider public config belongs here until a ChooseMyTutor provider is
   configured, tested and approved by the owner. */
