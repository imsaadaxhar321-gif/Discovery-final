1. Git Status:
- Last commit 817fdf5 "Product page: layout, honesty fixes, out-of-stock notify" was successful.
- css/product-page.css exists (length: 1545 bytes).

2. CSS Linking:
- Tag: <link href="css/product-page.css" rel="stylesheet">
- Position: Line 117, AFTER the Tailwind script (line 7) and other stylesheets.
- Path: Correct for product.html at root.

3. Main Image Frame:
- Element: <div class="relative w-full aspect-[4/3] group cursor-zoom-in overflow-hidden rounded-xl bg-surface shadow-[...]" onclick="openLightbox(0)">
- Conflict: Tailwind utility class "aspect-[4/3]" is still present.
- Image element: <img ... class="w-full h-full object-contain ...">
- Conflict: Tailwind "object-contain" is on the image.

4. CSS Selectors vs Elements:
- .product-main-frame targets the image container. Element lacks this class.
- .product-main-img targets the image. Element lacks this class.
- .product-description targets <p> with class "product-description". Match found.
- .product-specs targets <div> with class "product-specs". Match found.
- .product-actions targets <div>. Element lacks this class.
- .qty-stepper-btn targets buttons. Elements lack this class.
- #product-trust-strip targets ID. Match found.

5. Tailwind Load Order:
- Tailwind script is at line 7.
- product-page.css is at line 117.
- Tailwind's JIT engine generates styles that often have higher specificity or are injected into the DOM after static CSS files, overriding them.
