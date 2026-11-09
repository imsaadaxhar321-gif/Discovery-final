### Image Frame Stretch Diagnosis
- Gallery wrapper: <div class="w-full md:w-[60%] flex flex-col md:flex-row-reverse gap-6 reveal-up" style="animation-delay: 0.1s;">
- Parents: <div class="flex flex-col md:flex-row gap-16"> (Main Container)
- Stretch Cause: The wrapper is a flex item in a row (desktop). The row has align-items: stretch (default). The main image frame (.product-main-frame) is a flex item within that wrapper. Because the wrapper itself is stretched to the height of the right column, and the frame is a child of a flex container that allows it to grow/stretch, the aspect-ratio 4/3 is ignored in favor of filling the available height.

### Category Query 400 Diagnosis
- Query: .from('products').select('*, product_images(*)').eq('subcategory_id', productData.subcategories.id).neq('sku', productData.sku).eq('is_active', true).limit(4);
- Cause: productData.subcategories is a single object (fetched via .single() in loadProduct). The query uses productData.subcategories.id. If the join in loadProduct failed or returned null, this is undefined.
- Select strings used:
  1. '*, product_images(*), subcategories(name, slug, category_id)' (loadProduct)
  2. '*, product_images(*)' (loadRelatedProducts)
- Schema check: The product select uses 'subcategories(category_id)'. The related query uses 'subcategory_id'. If the table column is actually 'subcategory_id', the join alias 'subcategories' might not contain 'category_id'.

### Supabase Client Probe
- Probe: fetch(probeUrl) where probeUrl = .../rest/v1/__discovery_probe?select=id.
- Behavior: It explicitly checks for HTTP 404. If the body contains "PGRST205", it considers the connection OK because it proves PostgREST is reachable even if the probe table doesn't exist.
- Verdict: 404 is expected and intentional.

### Price Label
- Uses: 'PKR ' + ... (js/product-detail.js line 388, 331; js/site-shell.js line 424).
- Parsing: No parsing of displayed price text found. All calculations use numeric product.price.
- Action: Change 'PKR' to 'Rs.' in all display locations.

### Delivery Text
- Hardcoded: "Express Delivery: 3-5 Days" (product.html line 191).
- Action: Replace with DiscoveryConfig.DELIVERY_RANGE_TEXT.
