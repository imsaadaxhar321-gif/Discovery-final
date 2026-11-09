import { createClient } from '@supabase/supabase-js';

const url = "https://zbdtmljaclzfhwwadbeh.supabase.co";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpiZHRtbGphY2x6Zmh3d2FkYmVoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU1MDk5NzQsImV4cCI6MjEwMTA4NTk3NH0.yBzgxdEQ6Xov-T6hJf6LorFgzHPgYRguyWUHosX085c";
const supabase = createClient(url, key);

async function compareItems() {
  // Let's fetch a Stationery & Pouches product and a RC Cars/Build It product with their images
  const { data: stationery } = await supabase
    .from('products')
    .select('sku, name, price, product_images(image_url, display_order), subcategories!inner(name, slug)')
    .eq('subcategories.slug', 'stationery-pouches')
    .limit(1);

  const { data: other } = await supabase
    .from('products')
    .select('sku, name, price, product_images(image_url, display_order), subcategories!inner(name, slug)')
    .eq('subcategories.slug', 'rc-cars')
    .limit(1);

  console.log('--- STATIONERY & POUCHES PRODUCT (Raw DB Object) ---');
  console.log(JSON.stringify(stationery, null, 2));

  console.log('\n--- RC CARS PRODUCT (Raw DB Object) ---');
  console.log(JSON.stringify(other, null, 2));
}

compareItems();
