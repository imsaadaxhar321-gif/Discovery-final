import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_ANON_KEY;

const client = createClient(url, key);

async function check() {
  const { count, error: countError } = await client.from('products').select('*', { count: 'exact', head: true });
  console.log("Total Product Count:", count);
  
  const { data: products, error: pError } = await client.from('products').select('sku, name, categories(name)');
  if (pError) console.error("Error fetching products:", pError);
  else console.log("Product Details:", JSON.stringify(products, null, 2));
}

check();
