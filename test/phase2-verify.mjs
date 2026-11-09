// Discovery — Phase 2 RLS / RPC Verification
// Run: node --env-file=.env test/phase2-verify.mjs

import { createClient } from "@supabase/supabase-js";

const url = (process.env.SUPABASE_URL || "").trim();
const key = (process.env.SUPABASE_ANON_KEY || "").trim();

function fail(msg) {
  console.error("❌  " + msg);
  process.exitCode = 1;
}

function pass(msg) {
  console.log("✅  " + msg);
}

async function main() {
  if (!url || !key) {
    fail("SUPABASE_URL or SUPABASE_ANON_KEY missing from environment.");
    return;
  }

  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const base = url.replace(/\/+$/, "");
  const H = { apikey: key, Authorization: "Bearer " + key };

  console.log("\n📋  Phase 2 Verification Checklist\n");
  console.log("🔗  Project:", url);
  console.log("");

  // ── 1. RLS REST probes ──────────────────────────────────────────────────
  async function probe(table, expectOk) {
    const endpoint = base + "/rest/v1/" + table + "?select=id&limit=1";
    let res;
    try {
      res = await fetch(endpoint, { method: "GET", headers: H });
    } catch (e) {
      fail("RLS  " + table + "  → network error: " + e.message);
      return;
    }

    if (expectOk) {
      if (res.ok) {
        pass("RLS  " + table + "  → HTTP " + res.status + " (public read allowed)");
      } else {
        fail("RLS  " + table + "  → HTTP " + res.status + " (expected 200, public read)");
      }
    } else {
      if (res.status === 403 || res.status === 401) {
        pass("RLS  " + table + "  → HTTP " + res.status + " (denied as expected)");
      } else if (res.ok) {
        fail("RLS  " + table + "  → HTTP " + res.status + " (should be denied for anon)");
      } else {
        fail("RLS  " + table + "  → HTTP " + res.status + " (unexpected)");
      }
    }
  }

  await probe("categories", true);
  await probe("products", true);
  await probe("product_images", true);
  await probe("orders", false);
  await probe("customers", false);

  // ── 2. RPC get_order_by_phone with fake number ──────────────────────────
  console.log("");
  console.log("🔮  RPC  get_order_by_phone");
  try {
    const { data, error } = await client.rpc("get_order_by_phone", {
      p_order_number: "DISC-000000",
      p_phone: "+923000000000",
    });

    if (error) {
      fail("RPC  get_order_by_phone → " + error.message);
    } else if (data && data.error === "order not found") {
      pass("RPC  get_order_by_phone → " + JSON.stringify(data) + " (correct error for unknown order)");
    } else {
      fail("RPC  get_order_by_phone → unexpected response: " + JSON.stringify(data));
    }
  } catch (e) {
    fail("RPC  get_order_by_phone → threw: " + e.message);
  }

  // ── 3. Site sanity quick check ──────────────────────────────────────────
  console.log("");
  console.log("🏠  Site sanity (REST endpoints reachable)");
  try {
    const categoriesRes = await fetch(base + "/rest/v1/categories?select=slug", {
      headers: H,
    });
    if (categoriesRes.ok) {
      const cats = await categoriesRes.json();
      pass("Site  /categories → " + cats.length + " categories seeded");
    } else {
      fail("Site  /categories → HTTP " + categoriesRes.status);
    }
  } catch (e) {
    fail("Site  /categories → network error: " + e.message);
  }

  console.log("");
  console.log("──────────────────────────────────────────");
  if (process.exitCode === 1) {
    console.log("❌  SOME CHECKS FAILED");
  } else {
    console.log("✅  ALL CHECKS PASSED");
  }
}

main();
