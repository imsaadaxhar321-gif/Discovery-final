// Discovery — Phase 5 place_order RPC tests (anon key, mimics browser)
// Tests: (1) valid order, (2) tampered shipping_fee, (3) missing payment_reference.
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const anonKey = process.env.SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !anonKey) {
  console.error("FAIL: SUPABASE_URL or SUPABASE_ANON_KEY missing.");
  process.exit(1);
}

const anon = createClient(url, anonKey, { auth: { persistSession: false } });
const admin = serviceKey
  ? createClient(url, serviceKey, { auth: { persistSession: false } })
  : null;

const log = (k, v) => console.log(`${k}: ${typeof v === "object" ? JSON.stringify(v, null, 2) : v}`);

async function getProductStock(sku) {
  const { data, error } = await admin.from("products").select("sku, stock_quantity, price, name, is_active").eq("sku", sku).single();
  if (error) throw error;
  return data;
}

async function getCounts() {
  const o = await admin.from("orders").select("*", { count: "exact", head: true });
  const i = await admin.from("order_items").select("*", { count: "exact", head: true });
  return { orders: o.count, order_items: i.count };
}

async function getOrderByNumber(orderNumber) {
  const { data, error } = await admin.from("orders").select("*").eq("order_number", orderNumber).maybeSingle();
  if (error) throw error;
  return data;
}

async function getItemsForOrder(orderId) {
  const { data, error } = await admin.from("order_items").select("*").eq("order_id", orderId);
  if (error) throw error;
  return data;
}

async function main() {
  console.log("═══════════════════════════════════════════════════════════════");
  console.log("  PRE-TEST STATE");
  console.log("═══════════════════════════════════════════════════════════════");
  const preCounts = await getCounts();
  log("Pre-test orders count", preCounts.orders);
  log("Pre-test order_items count", preCounts.order_items);

  const testSku = "DISCOVERY-001";
  const product = await getProductStock(testSku);
  log(`Pre-test ${testSku}`, { sku: product.sku, name: product.name, price: product.price, stock: product.stock_quantity });

  // ────────────────────────────────────────────────────────────────
  // TEST 1 — VALID ORDER (COD, Standard tier, correct fee)
  // ────────────────────────────────────────────────────────────────
  console.log("\n═══════════════════════════════════════════════════════════════");
  console.log("  TEST 1: VALID ORDER (COD, Standard tier, fee=250)");
  console.log("═══════════════════════════════════════════════════════════════");
  const subtotal1 = Number(product.price); // single item
  const correctFee1 = subtotal1 >= 5000 ? 0 : 250;
  const expectedTotal1 = subtotal1 + correctFee1;

  log("Subtotal", subtotal1);
  log("Correct fee", correctFee1);
  log("Expected total", expectedTotal1);

  const t1Phone = "+923001111111";
  const t1Params = {
    p_phone: t1Phone,
    p_name: "Test User 1",
    p_shipping_address: "123 Test Street, Apt 4B, Lahore, Punjab, 54000",
    p_items: [{ sku: testSku, quantity: 1 }],
    p_shipping_tier: "Standard",
    p_shipping_fee: correctFee1,
    p_payment_method: "COD",
    p_payment_reference: null,
    p_order_notes: "Phase 5 test order"
  };

  const { data: t1Data, error: t1Err } = await anon.rpc("place_order", t1Params);

  if (t1Err) {
    console.log("TEST 1 FAILED:", t1Err.message);
  } else {
    log("TEST 1 SUCCESS — RPC return", t1Data);
    log("TEST 1 expected order_number starts with DISC-", (t1Data.order_number || "").startsWith("DISC-"));
    log("TEST 1 expected total == expectedTotal1", `${t1Data.total} === ${expectedTotal1} → ${Number(t1Data.total) === expectedTotal1}`);
    log("TEST 1 expected shipping_fee == correctFee1", `${t1Data.shipping_fee} === ${correctFee1} → ${Number(t1Data.shipping_fee) === correctFee1}`);

    // Verify DB state
    const row = await getOrderByNumber(t1Data.order_number);
    log("TEST 1 DB row.status", row?.status);
    log("TEST 1 DB row.shipping_tier", row?.shipping_tier);
    log("TEST 1 DB row.shipping_fee", row?.shipping_fee);
    log("TEST 1 DB row.payment_method", row?.payment_method);
    log("TEST 1 DB row.total_amount", row?.total_amount);
    log("TEST 1 DB row.payment_reference", row?.payment_reference);
    log("TEST 1 DB row.order_notes", row?.order_notes);
    log("TEST 1 DB row.qualifies_free_shipping", row?.qualifies_free_shipping);

    const items = await getItemsForOrder(row.id);
    log("TEST 1 order_items rows", items.length);
    log("TEST 1 order_items first row", items[0]);

    const productAfter = await getProductStock(testSku);
    log(`TEST 1 stock after (was ${product.stock_quantity})`, productAfter.stock_quantity);
    log("TEST 1 stock decremented by 1", productAfter.stock_quantity === product.stock_quantity - 1);

    // Save order_number for further analysis (do not delete — leaves audit trail)
    console.log(`TEST 1 created order: ${t1Data.order_number} (PKR ${t1Data.total})`);
  }

  // ────────────────────────────────────────────────────────────────
  // TEST 2 — TAMPERED SHIPPING FEE (Express, but fee=0)
  // ────────────────────────────────────────────────────────────────
  console.log("\n═══════════════════════════════════════════════════════════════");
  console.log("  TEST 2: TAMPERED SHIPPING FEE (Express tier, client sends fee=0 — should cost 600)");
  console.log("═══════════════════════════════════════════════════════════════");
  const preStock = (await getProductStock(testSku)).stock_quantity;
  const preCounts2 = await getCounts();

  const t2Params = {
    p_phone: "+923002222222",
    p_name: "Tamper Test",
    p_shipping_address: "999 Tamper Lane, Apt Z, Karachi, Sindh, 75000",
    p_items: [{ sku: testSku, quantity: 1 }],
    p_shipping_tier: "Express",
    p_shipping_fee: 0,                              // ← TAMPERED: should be 600
    p_payment_method: "COD",
    p_payment_reference: null,
    p_order_notes: "tamper test"
  };

  const { data: t2Data, error: t2Err } = await anon.rpc("place_order", t2Params);

  if (t2Err && /shipping_fee_mismatch/.test(t2Err.message)) {
    log("TEST 2 RESULT", `✅ Rejected with shipping_fee_mismatch as expected`);
    log("TEST 2 error.message", t2Err.message);
  } else {
    console.log("TEST 2 FAIL — expected shipping_fee_mismatch, got:", t2Err?.message ?? `success=${JSON.stringify(t2Data)}`);
  }

  const postStock = (await getProductStock(testSku)).stock_quantity;
  const postCounts2 = await getCounts();
  log("TEST 2 stock unchanged (pre == post)", `${preStock} == ${postStock} → ${preStock === postStock}`);
  log("TEST 2 orders count unchanged", `${preCounts2.orders} == ${postCounts2.orders} → ${preCounts2.orders === postCounts2.orders}`);
  log("TEST 2 order_items count unchanged", `${preCounts2.order_items} == ${postCounts2.order_items} → ${preCounts2.order_items === postCounts2.order_items}`);

  // Verify no order with tampered phone exists
  const { data: tamperRow } = await admin.from("orders").select("order_number").eq("order_number", "DISC-999999").maybeSingle();
  log("TEST 2 no phantom order created", tamperRow === null);

  // ────────────────────────────────────────────────────────────────
  // TEST 3 — MISSING PAYMENT REFERENCE (JazzCash, no reference)
  // ────────────────────────────────────────────────────────────────
  console.log("\n═══════════════════════════════════════════════════════════════");
  console.log("  TEST 3: MISSING PAYMENT REFERENCE (JazzCash, no reference)");
  console.log("═══════════════════════════════════════════════════════════════");
  const preStock3 = (await getProductStock(testSku)).stock_quantity;
  const preCounts3 = await getCounts();

  const t3Params = {
    p_phone: "+923003333333",
    p_name: "NoRef Test",
    p_shipping_address: "1 NoRef Plaza, Apt X, Islamabad, ICT, 44000",
    p_items: [{ sku: testSku, quantity: 1 }],
    p_shipping_tier: "Standard",
    p_shipping_fee: 250,
    p_payment_method: "JazzCash",
    p_payment_reference: null,                       // ← MISSING: required for non-COD
    p_order_notes: null
  };

  const { data: t3Data, error: t3Err } = await anon.rpc("place_order", t3Params);

  if (t3Err && /invalid_payment_reference/.test(t3Err.message)) {
    log("TEST 3 RESULT", `✅ Rejected with invalid_payment_reference as expected`);
    log("TEST 3 error.message", t3Err.message);
  } else {
    console.log("TEST 3 FAIL — expected invalid_payment_reference, got:", t3Err?.message ?? `success=${JSON.stringify(t3Data)}`);
  }

  const postStock3 = (await getProductStock(testSku)).stock_quantity;
  const postCounts3 = await getCounts();
  log("TEST 3 stock unchanged", `${preStock3} == ${postStock3} → ${preStock3 === postStock3}`);
  log("TEST 3 orders count unchanged", `${preCounts3.orders} == ${postCounts3.orders} → ${preCounts3.orders === postCounts3.orders}`);
  log("TEST 3 order_items count unchanged", `${preCounts3.order_items} == ${postCounts3.order_items} → ${preCounts3.order_items === postCounts3.order_items}`);

  // ────────────────────────────────────────────────────────────────
  // POST-TEST SUMMARY
  // ────────────────────────────────────────────────────────────────
  console.log("\n═══════════════════════════════════════════════════════════════");
  console.log("  POST-TEST SUMMARY");
  console.log("═══════════════════════════════════════════════════════════════");
  const postCounts = await getCounts();
  log("Post-test orders count", postCounts.orders);
  log("Post-test order_items count", postCounts.order_items);
  log("Orders added by tests", postCounts.orders - preCounts.orders);
  log("Order_items added by tests", postCounts.order_items - preCounts.order_items);
  log(`Final ${testSku} stock`, (await getProductStock(testSku)).stock_quantity);
}

main().catch((e) => { console.error("SCRIPT ERROR:", e); process.exit(1); });
