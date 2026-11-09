import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const env = fs.readFileSync('.env', 'utf8');
const supabaseUrl = env.match(/SUPABASE_URL=(.*)/)[1].trim();
const supabaseKey = env.match(/SUPABASE_ANON_KEY=(.*)/)[1].trim();

const supabase = createClient(supabaseUrl, supabaseKey);

async function testQuery() {
  const { data, error } = await supabase
    .from('subcategories')
    .select('*')
    .order('id', { ascending: true });

  console.log('Error:', error);
  console.log('Subcategories count:', data ? data.length : 0);
  const vaultSubs = data.filter(s => s.category_id === 10);
  console.log('Vault Subs:', vaultSubs);
}

testQuery();
