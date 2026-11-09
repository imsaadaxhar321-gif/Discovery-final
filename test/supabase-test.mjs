// Discovery — Supabase connection test (Node, runs offline / in CI)
//
// Usage:
//   node --env-file=.env test/supabase-test.mjs
// or
//   npm run test:supabase
//
// Reads SUPABASE_URL and SUPABASE_ANON_KEY from the .env file (Node 22+
// supports --env-file natively, no dotenv dependency required).

import { createClient } from "@supabase/supabase-js";

const url = (process.env.SUPABASE_URL || "").trim();
const key = (process.env.SUPABASE_ANON_KEY || "").trim();

function fail(msg, extra) {
  console.error("SUPABASE CONNECTION: FAIL");
  console.error("  " + msg);
  if (extra) console.error("  " + extra);
  process.exitCode = 1;
}

if (!url || !key) {
  fail(
    "SUPABASE_URL or SUPABASE_ANON_KEY missing from environment. " +
      "Create .env with both values (see js/config.js for the source of truth)."
  );
  process.exit(1);
}

if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url)) {
  fail(
    "SUPABASE_URL must be the project base URL (e.g. https://xxxx.supabase.co). " +
      "Got: " + url
  );
  process.exit(1);
}

const client = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false }
});

// ── Health check ────────────────────────────────────────────────────────
// Two probes, both using the anon/publishable key:
//   1. /auth/v1/health   → 200 proves the project is up and the key is
//                          accepted by Supabase's gateway.
//   2. /rest/v1/__probe  → 404 PGRST205 proves the anon key can reach the
//                          PostgREST API. ("table not found" is EXPECTED —
//                          no tables exist until Phase 2.)
// This avoids /rest/v1/ (root), which modern Supabase projects only allow
// for service_role keys.
const base = url.replace(/\/+$/, "");
const healthUrl = base + "/auth/v1/health";
const probeUrl = base + "/rest/v1/__discovery_probe?select=id";
const H = { apikey: key, Authorization: "Bearer " + key };

const startedAt = Date.now();
let healthRes;
try {
  healthRes = await fetch(healthUrl, { method: "GET", headers: H });
} catch (e) {
  fail("Network error reaching " + healthUrl, e && e.message);
  process.exit(1);
}

const ms = Date.now() - startedAt;
if (!healthRes.ok) {
  fail("Health endpoint HTTP " + healthRes.status + " from " + healthUrl + " (took " + ms + "ms)");
  process.exit(1);
}

// Second probe: anonymous REST reachability.
let probeRes;
try {
  probeRes = await fetch(probeUrl, { method: "GET", headers: H });
} catch (e) {
  fail("Network error reaching " + probeUrl, e && e.message);
  process.exit(1);
}

const probeBody = await probeRes.text();

if (probeRes.status === 404 && /PGRST205/.test(probeBody)) {
  console.log("SUPABASE CONNECTION: PASS");
  console.log("  health:     " + healthUrl + " → HTTP " + healthRes.status + " (took " + ms + "ms)");
  console.log("  rest:       " + probeUrl + " → HTTP 404 PGRST205 (reachable; no tables yet — expected)");
  console.log("  url:        " + url);
  console.log("  client:     createClient() succeeded");
} else if (probeRes.ok) {
  console.log("SUPABASE CONNECTION: PASS");
  console.log("  health:     " + healthUrl + " → HTTP " + healthRes.status + " (took " + ms + "ms)");
  console.log("  rest:       " + probeUrl + " → HTTP 200 (a table named __discovery_probe exists)");
  console.log("  url:        " + url);
  console.log("  client:     createClient() succeeded");
} else {
  fail("REST probe HTTP " + probeRes.status + " from " + probeUrl + ": " + probeBody.slice(0, 120));
  process.exit(1);
}
