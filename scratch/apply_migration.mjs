// Discovery — apply 0004_phase5_checkout.sql to live DB
// Uses Supabase pg/query endpoint with service_role key (local admin only).
import { readFileSync } from "node:fs";

const url = (process.env.SUPABASE_URL || "").trim().replace(/\/+$/, "");
const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

if (!url || !serviceKey) {
  console.error("FAIL: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY missing from .env");
  process.exit(1);
}

const sql = readFileSync("supabase/migrations/0004_phase5_checkout.sql", "utf8");

const res = await fetch(url + "/pg/query", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    apikey: serviceKey,
    Authorization: "Bearer " + serviceKey
  },
  body: JSON.stringify({ query: sql })
});

const body = await res.text();
console.log("HTTP", res.status);
if (!res.ok) {
  console.error("FAIL body:", body.slice(0, 2000));
  process.exit(1);
}
console.log("OK:", body.slice(0, 500));
