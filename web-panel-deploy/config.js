"use strict";
/* Leresta public configuration.
 *
 * Fill these two values ONLY after the SEPARATE Leresta Supabase project exists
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

/* HAMNA payments (website checkout, payments.js). Public values only:
 * the HAMNA project URL + anon key (RLS-protected) and the Stripe
 * PUBLISHABLE key — the same public values the HAMNA app and /panel/
 * already ship. Secret keys / webhook secrets NEVER belong here.
 * paymentsEnabled stays false until the owner approves live charges
 * after testing; payments.js also checks the database gates. */
globalThis.HAMNA_PAYMENTS_CONFIG = {
  supabaseUrl: "https://ibwmivrnruzjcarxyhop.supabase.co",
  supabaseAnonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlid21pdnJucnV6amNhcnh5aG9wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3MTkzODksImV4cCI6MjExMjI5NTM4OX0.6umM53LsAD_NRKL3fucBosTcWofmc0_BtGpRMWdWbGE",
  stripePublishableKey: "pk_live_51UPhubHthQ72qUCNPTQrc1ow9f9HILPrbrcbAAMi5Xvt2L7uimomv0uLwy2dw27MPNAK6pUAl82KzNhlLzNLxITy003GAPKRLL",
  paymentsEnabled: false,
  /* Backend product contracts that do not exist yet (setup_required):
   * set these only when the HAMNA Edge Function defines the
   * payment_type and the webhook credits the benefit. */
  premiumPaymentType: "",
  lerestaCreditsPaymentType: ""
};
