// Discovery — Section 12 test evidence: snapshot stock + order lookup via RPC
// Run: node --env-file=.env scratch/test-snapshot.mjs [label] [order_number] [phone]
import { createClient } from "@supabase/supabase-js";

const url = (process.env.SUPABASE_URL || "").trim();
const key = (process.env.SUPABASE_ANON_KEY || "").trim();
const client = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const label = process.argv[2] || "snapshot";
const orderNum = process.argv[3] || null;
const phone = process.argv[4] || null;

async function main() {
  console.log("\n=== " + label.toUpperCase() + " (" + new Date().toISOString() + ") ===");

  const { data: products, error: pErr } = await client
    .from("products")
    .select("sku, name, price, stock_quantity")
    .order("sku");
  if (pErr) { console.log("PRODUCTS ERROR:", pErr.message); return; }
  console.log("\n-- products (stock) --");
  products.forEach((p) =>
    console.log(`${p.sku} | ${p.name} | PKR ${p.price} | stock ${p.stock_quantity}`)
  );

  if (orderNum && phone) {
    const { data: order, error: oErr } = await client.rpc("get_order_by_phone", {
      p_order_number: orderNum,
      p_phone: phone,
    });
    console.log("\n-- order lookup [" + orderNum + " / " + phone + "] --");
    if (oErr) console.log("ORDER RPC ERROR:", oErr.message);
    else console.log(JSON.stringify(order, null, 2));
  }
}

main();
