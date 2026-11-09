/**
 * Discovery — Supabase client config + Phase 5 payment details
 *
 * This is the ONLY place the client-side site reads credentials from.
 *
 * Both supabase values are safe to ship to the browser — Supabase's anon/
 * publishable key is designed for public client use. Row Level Security (RLS)
 * on the database is what actually protects data, not the secrecy of this key.
 *
 * The corresponding `.env` file holds the same values for the Node-based
 * test scripts (scratch/, test/) — keep them in sync.
 */
(function () {
  "use strict";

  // ─────────────────────────────────────────────────────────────────────────
  // SETUP: replace the placeholder strings below with your project's values.
  //   - Project URL:  Supabase Dashboard → Project Settings → API → Project URL
  //   - Key:          Supabase Dashboard → Project Settings → API →
  //                   "Publishable key" (formerly called "anon / public" key).
  //
  // DO NOT paste the "secret" key (formerly service_role) here — it must
  // never be used in any client-side code.
  // ─────────────────────────────────────────────────────────────────────────
  window.DISCOVERY_CONFIG = {
    supabaseUrl: "https://zbdtmljaclzfhwwadbeh.supabase.co",
    supabaseAnonKey:
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpiZHRtbGphY2x6Zmh3d2FkYmVoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU1MDk5NzQsImV4cCI6MjEwMTA4NTk3NH0.yBzgxdEQ6Xov-T6hJf6LorFgzHPgYRguyWUHosX085c"
  };

  // ─────────────────────────────────────────────────────────────────────────
  // PHASE 5 — PAYMENT DETAILS (real values, per user 2026-08-18)
  //
  // QR codes are generated CLIENT-SIDE from these account numbers via the
  // qrcode library (CDN) — NO static QR image files are used.
  // ─────────────────────────────────────────────────────────────────────────
  window.DISCOVERY_PAYMENT_CONFIG = {
    jazzcash: {
      number: "+923135438881",
      title: "Muhammad Azhar"
    },
    easypaisa: {
      number: "+923161212123",
      title: "Muhammad Azhar"
    },
    bank: {
      name: "UBL (United Bank Limited)",
      accountNumber: "1048269213971",
      iban: "PK02UNIL0109000269213971",
      title: "Muhammad Azhar"
    }
  };
})();
