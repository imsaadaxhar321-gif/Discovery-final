### Product Loading Failure Diagnosis
- Placeholder Source: Static markup in product.html (e.g., line 155: "Nebula Strider 01", line 157: "PKR 245,000").
- Load Flow:
  1. URL SKU read: `var sku = params.get('sku');` (js/product-detail.js:352).
  2. Supabase select: `.from('products').select('*, product_images(*), subcategories(id, name, slug, category_id)').eq('sku', sku).eq('is_active', true).single();` (js/product-detail.js:369-373).
  3. Success path: Writes `product.name` to h1, `product.price` to priceEl, `product.description` to descEl, and calls `updateGallery`, `renderSpecs`, etc.
  4. Fallback path: If `error || !product`, it calls `showNotFound()` (js/product-detail.js:378), which replaces the main content with a "Product Not Found" view.
- Root Cause: The "Product Not Found" view is NOT appearing, yet the product is NOT rendering. This means the `loadProduct` function is never actually executing its render logic.
- Exact Cause: In the last commit, I attempted to modify the INIT section (js/product-detail.js:468) by wrapping `loadProduct` in a new function:
  `window.ProductDetail.loadProduct = function() { return originalInit().then(...) };`
  However, the `originalInit` variable was assigned to `loadProduct` BEFORE `loadProduct` was defined as an `async function`. More critically, I replaced the actual DOM event listener `document.addEventListener('DOMContentLoaded', loadProduct)` with a call to a function that doesn't actually trigger the initial load unless `window.ProductDetail.loadProduct()` is called externally.
- The `loadProduct` function was also modified to be `async` but the INIT block was corrupted, leaving the page in its initial static state.
