import { createClient } from '@supabase/supabase-js';

const url = 'https://zbdtmljaclzfhwwadbeh.supabase.co';
const key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpiZHRtbGphY2x6Zmh3d2FkYmVoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU1MDk5NzQsImV4cCI6MjEwMTA4NTk3NH0.yBzgxdEQ6Xov-T6hJf6LorFgzHPgYRguyWUHosX085c';

const client = createClient(url, key);
const SKU = 'DISCOVERY-999022';

console.log('Checking for product:', SKU);
client
  .from('products')
  .select('sku, name, price, is_active')
  .eq('sku', SKU)
  .then(res => {
    if (res.error) {
      console.error('Error querying Supabase:', res.error.message);
    } else if (res.data && res.data.length > 0) {
      console.log('Product FOUND:', JSON.stringify(res.data[0], null, 2));
    } else {
      console.log('Product NOT FOUND (confirmed deleted).');
    }
  })
  .catch(err => console.error('Caught:', err.message));
