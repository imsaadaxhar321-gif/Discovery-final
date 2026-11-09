import { createClient } from "@supabase/supabase-js";
const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

async function check() {
  // Check for place_order overloads
  const { data, error } = await client.rpc("place_order", {
    p_phone: "+923000000000", p_name: "x", p_shipping_address: "test test test test",
    p_items: "[]", p_shipping_tier: "Standard", p_shipping_fee: 0,
    p_payment_method: "COD", p_payment_reference: null, p_order_notes: null
  });
  console.log("place_order RPC call result:");
  console.log("  data:", data);
  console.log("  error:", JSON.stringify(error, null, 2));
}

check();
