import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const env = fs.readFileSync('.env', 'utf8');
const supabaseUrl = env.match(/SUPABASE_URL=(.*)/)[1].trim();
const supabaseKey = env.match(/SUPABASE_ANON_KEY=(.*)/)[1].trim();

const supabase = createClient(supabaseUrl, supabaseKey);

async function dump() {
  const { data: categories } = await supabase.from('categories').select('*');
  const { data: subcategories } = await supabase.from('subcategories').select('*');

  console.log('--- Categories ---');
  console.table(categories);
  console.log('--- Subcategories ---');
  console.table(subcategories.filter(s => {
    const cat = categories.find(c => c.id === s.category_id);
    return cat && cat.slug === 'collectors-vault';
  }));
}

dump();
