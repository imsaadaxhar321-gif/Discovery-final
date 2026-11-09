import { createClient } from '@supabase/supabase-js';

const url = "https://zbdtmljaclzfhwwadbeh.supabase.co";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpiZHRtbGphY2x6Zmh3d2FkYmVoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU1MDk5NzQsImV4cCI6MjEwMTA4NTk3NH0.yBzgxdEQ6Xov-T6hJf6LorFgzHPgYRguyWUHosX085c";
const supabase = createClient(url, key);

console.log('--- A: All columns on products table (top-level, NO joins) ---');
const { data: allCols, error: e1 } = await supabase
  .from('products')
  .select('*')
  .limit(3);
if (e1) console.error('Error:', e1);
else {
  const headers = Object.keys(allCols[0] || {});
  console.log('Columns on products table:', headers);
  console.log('First 3 rows:');
  allCols.forEach((r, i) => {
    const slim = {};
    headers.forEach((h) => { slim[h] = r[h]; });
    console.log(`  [${i}]`, JSON.stringify(slim));
  });
}

console.log('\n--- B: All products (sku, name, price, created_at) unfiltered ---');
const { data: all, error: e2 } = await supabase
  .from('products')
  .select('sku, name, price, created_at')
  .order('created_at', { ascending: true });
if (e2) console.error('Error:', e2);
else {
  console.log(`Total rows: ${all.length}`);
  all.forEach((r, i) => console.log(`  [${i}]`, JSON.stringify(r)));
}

console.log('\n--- C: Subcategory mapping (which subcategory each product belongs to) ---');
const { data: joined, error: e3 } = await supabase
  .from('products')
  .select('sku, name, subcategories!inner(name, slug)')
  .order('created_at', { ascending: true });
if (e3) console.error('Error:', e3);
else {
  joined.forEach((r) => {
    const sub = r.subcategories || {};
    console.log(`  ${r.sku} | ${r.name.padEnd(40)} | sub: ${sub.name} (slug: ${sub.slug})`);
  });
}
