import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';

// Load env from .env
const env = fs.readFileSync('.env', 'utf8');
const envMap = {};
env.split('\n').forEach(line => {
  const m = line.match(/^([^=#]+)=(.+)$/);
  if (m) envMap[m[1].trim()] = m[2].trim();
});

const url = envMap['SUPABASE_URL'];
const key = envMap['SUPABASE_ANON_KEY'];

const client = createClient(url, key);
const DAYS = 14;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const isoDaysAgo = new Date(Date.now() - DAYS * MS_PER_DAY).toISOString();
const isoNow = new Date().toISOString();

console.log('Querying products created between', isoDaysAgo, 'and', isoNow);
client
  .from('products')
  .select('sku, name, price, created_at, product_images(image_url, display_order)')
  .eq('is_active', true)
  .gte('created_at', isoDaysAgo)
  .lte('created_at', isoNow)
  .order('created_at', { ascending: false })
  .then(res => {
    if (res.error) { console.log('Error:', res.error.message); return; }
    console.log('Count:', res.data ? res.data.length : 0);
    if (res.data) res.data.forEach(p => console.log(' -', p.sku, p.name, p.price, p.created_at));
  })
  .catch(err => console.log('Caught:', err.message));
