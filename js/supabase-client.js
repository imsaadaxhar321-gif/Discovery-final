/**
 * Discovery — Supabase client bootstrap (CDN build, no bundler required)
 *
 * Loads the official Supabase JS client (v2) from the jsDelivr CDN and
 * exposes `window.discoverySupabase` for any future feature work.
 *
 * It also runs a single, SILENT health check against the Supabase REST
 * endpoint and logs exactly one line to the browser console:
 *     [supabase] connection OK          (project reachable)
 *     [supabase] connection FAILED …    (project unreachable / bad URL)
 *
 * It renders NOTHING to the page and touches no existing UI. Pages that
 * do not include this file are completely unaffected.
 *
 * Loading order (must be respected):
 *     <script src="js/config.js"></script>
 *     <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
 *     <script src="js/supabase-client.js"></script>
 */
(function () {
  "use strict";

  function log(level, msg, extra) {
    var prefix = "[supabase]";
    if (level === "error") console.error(prefix, msg, extra || "");
    else if (level === "warn") console.warn(prefix, msg, extra || "");
    else console.log(prefix, msg, extra || "");
  }

  function fail(message, error) {
    window.__supabaseHealth = {
      ok: false,
      at: new Date().toISOString(),
      message: message,
      error: error ? String(error && error.message ? error.message : error) : null
    };
    log("error", "connection FAILED —", window.__supabaseHealth.message);
  }

  function succeed(extra) {
    window.__supabaseHealth = Object.assign(
      { ok: true, at: new Date().toISOString() },
      extra || {}
    );
    log("log", "connection OK");
  }

  var cfg = window.DISCOVERY_CONFIG || {};
  var url = cfg.supabaseUrl;
  var key = cfg.supabaseAnonKey;

  if (!url || !key) {
    return fail(
      "window.DISCOVERY_CONFIG is missing supabaseUrl or supabaseAnonKey — " +
        "edit js/config.js to provide them."
    );
  }

  if (typeof window.supabase === "undefined" || !window.supabase.createClient) {
    return fail(
      "Supabase global not found. Make sure the CDN script " +
        "(@supabase/supabase-js@2) is loaded BEFORE this file."
    );
  }

  // Create the client.
  var client;
  try {
    client = window.supabase.createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  } catch (e) {
    return fail("createClient() threw — invalid URL or key.", e);
  }

  window.discoverySupabase = client;

  // ── Silent health check ────────────────────────────────────────────────
  // Two probes, both using the anon/publishable key:
  //   1. /auth/v1/health   → 200 proves the project is up and the key is
  //                          accepted by Supabase's gateway.
  //   2. /rest/v1/__probe  → 404 PGRST205 proves the anon key can reach the
  //                          PostgREST API. ("table not found" is EXPECTED —
  //                          no tables exist until Phase 2.)
  // This avoids /rest/v1/ (root), which modern Supabase projects only allow
  // for service_role keys.
  var base = url.replace(/\/+$/, "");
  var healthUrl = base + "/auth/v1/health";
  var probeUrl = base + "/rest/v1/__discovery_probe?select=id";
  var H = { apikey: key, Authorization: "Bearer " + key };

  fetch(healthUrl, { method: "GET", headers: H })
    .then(function (healthRes) {
      if (!healthRes.ok) {
        return fail(
          "Health endpoint HTTP " + healthRes.status + " from " + healthUrl +
            " — check URL/key."
        );
      }
      return fetch(probeUrl, { method: "GET", headers: H }).then(function (probeRes) {
        if (probeRes.status === 404) {
          // 404 with PGRST205 = REST reachable, table missing (expected).
          return probeRes.text().then(function (body) {
            var isPgRst = /PGRST205/.test(body);
            if (isPgRst) {
              succeed({ status: 200, health: healthUrl, probe: probeUrl });
            } else {
              fail("REST probe returned 404 but not PGRST205: " + body.slice(0, 120));
            }
          });
        }
        if (probeRes.ok) {
          // 200 means a table literally named __discovery_probe exists —
          // connection is definitely fine.
          return probeRes.text().then(function () {
            succeed({ status: 200, health: healthUrl, probe: probeUrl });
          });
        }
        return fail(
          "REST probe HTTP " + probeRes.status + " from " + probeUrl
        );
      });
    })
    .catch(function (err) {
      fail("Network error reaching " + healthUrl, err);
    });
})();
