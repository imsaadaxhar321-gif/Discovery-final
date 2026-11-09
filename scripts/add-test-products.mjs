import { createClient } from '@supabase/supabase-js';

const client = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

async function addTests() {
  const { data: subcat, error: subcatErr } = await client
    .from('subcategories')
    .select('id')
    .eq('name', 'Stationery & Pouches')
    .single();

  if (subcatErr || !subcat) {
    console.error('Error finding subcategory:', subcatErr);
    return;
  }

  const products = [
    { name: 'TEST — Sample Pouch', description: 'Placeholder test product — not for sale.', price: 1, sku: 'DISCOVERY-999001', stock_quantity: 10, category_id: 9, subcategory_id: subcat.id },
    { name: 'TEST — Sample Geometry Box', description: 'Placeholder test product — not for sale.', price: 1, sku: 'DISCOVERY-999002', stock_quantity: 10, category_id: 9, subcategory_id: subcat.id }
  ];

  for (const p of products) {
    const { data: prod, error: prodErr } = await client
      .from('products')
      .insert([p])
      .select('id')
      .single();

    if (prodErr || !prod) {
      console.error('Error inserting product:', prodErr);
      continue;
    }

    await client.from('product_images').insert([
      { product_id: prod.id, image_url: 'https://via.placeholder.com/300', display_order: 1 },
      { product_id: prod.id, image_url: 'https://via.placeholder.com/300', display_order: 2 },
      { product_id: prod.id, image_url: 'https://via.placeholder.com/300', display_order: 3 }
    ]);
    console.log('Added test product:', p.name);
  }
}

addTests().catch(console.error);
