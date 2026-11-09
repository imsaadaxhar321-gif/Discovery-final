import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const env = fs.readFileSync('.env', 'utf8');
const supabaseUrl = env.match(/SUPABASE_URL=(.*)/)[1].trim();
const supabaseKey = env.match(/SUPABASE_ANON_KEY=(.*)/)[1].trim();

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkProducts() {
  const { data: subcategories } = await supabase
    .from('subcategories')
    .select('id, name, slug')
    .eq('category_id', 10);

  console.log('Subcategories:', subcategories);

  for (const sub of subcategories) {
    const { count, error } = await supabase
      .from('products')
      .select('*', { count: 'exact', head: true })
      .eq('subcategory_id', sub.id);
    
    console.log(`Subcategory: ${sub.name} (id: ${sub.id}), Product Count: ${count}`);
  }
}

checkProducts();
