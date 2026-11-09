import { createClient } from "@supabase/supabase-js";

const URL = (process.env.SUPABASE_URL || "").trim();
const SERVICE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

async function checkSubcats() {
  const client = createClient(URL, SERVICE_KEY);
  const { data: subcats, error } = await client.from("subcategories").select("name");
  if (error) throw error;
  const dbNames = new Set(subcats.map(s => s.name));
  
  const toCheck = ["Lunch Boxes", "Hot Wheels", "Pokémon Cards", "Football Cards"];
  for (const s of toCheck) {
    console.log(`${dbNames.has(s) ? "MATCH" : "MISSING"}: "${s}"`);
  }
}

checkSubcats().catch(console.error);
