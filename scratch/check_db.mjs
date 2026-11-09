import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_ANON_KEY;

const client = createClient(url, key);

async function check() {
  console.log("--- Checking Products ---");
  const { data: products, error: pError } = await client.from('products').select('sku, stock_quantity');
  if (pError) console.error("Error fetching products:", pError);
  else {
    const issues = products.filter(p => p.stock_quantity === null || p.stock_quantity <= 0);
    console.log("Total products:", products.length);
    console.log("Products with null/0 stock:", issues);
  }

  console.log("\n--- Checking Site Settings ---");
  const { data: settings, error: sError } = await client.from('site_settings').select('key, value');
  if (sError) console.error("Error fetching settings:", sError);
  else console.log("Settings:", settings);
}

check();
