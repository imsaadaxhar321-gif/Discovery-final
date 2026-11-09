# Add to Cart Visual Feedback — Implementation Spec

Purely visual wrapper around the existing add-to-cart behaviour. No change to
item/qty/price logic, storage, or when the drawer opens.

## Real add-to-cart handlers (found, not assumed)

| Trigger | File | Location | Calls |
| --- | --- | --- | --- |
| Product detail page button | `js/product-detail.js` | `addToCart()` line 228; button at `product.html:177` | `DiscoveryShell.addItemToCart(..., qty, clickedBtn)` |
| Product card hover button (category pages, new-arrivals, search) | `js/product-card.js` | delegated click in `bindCardEvents()` line 161; button rendered in `createCard()` line 106 (`data-add-to-cart`) | `DiscoveryShell.addItemToCart(..., 1, addToCartBtn)` |
| Single source of truth | `js/site-shell.js` | `addItemToCart()` line 720 | mutates cart, renders drawer, opens drawer |

There is no separate "quick-add" handler beyond the product-card delegated
listener above.

## Files touched

### `js/site-shell.js`
- `addItemToCart(item, qty, triggerBtn)` — added optional 3rd param `triggerBtn`.
  Existing cart logic, storage, `renderCartFromStorage()` and `openDrawer()` are
  unchanged in order and effect. Added: staged label ("Adding…" → "✓ Added" →
  original), cancellable per-button timers (`_addToCartSeq`), original label
  captured once (`_originalHTML`), reduced-motion guard on the click animation.
- `updateCartCount()` — added badge scale bump when the count *increases* after
  first paint (`countInitialized` guard prevents a bump on page load).
- Added `getLiveRegion()` + `announce()` — hidden `aria-live="polite"` region
  that announces "Added to cart".

### `js/product-card.js`
- Delegated add-to-cart handler now passes `addToCartBtn` as the 3rd argument.
  Card render and routing unchanged.

### `js/product-detail.js`
- `addToCart()` captures the clicked button (`document.activeElement`) and passes
  it through the existing shell-wait interval as the 3rd argument. Retry logic,
  qty read, and payload unchanged.

### `css/micro-interactions.css`
- Added `@keyframes cart-count-bump` + `.animate-cart-bump` inside the existing
  `@media (prefers-reduced-motion: no-preference)` block. Reuses the same
  motion token style as `cart-icon-pulse` / `wishlist-pop`.

### `ADDTOCART.md`
- This spec.

## Explicitly NOT touched
- `computeTotals()`
- Free shipping (Rs. 5,000) and mystery gift (Rs. 6,000) progress bars
- Guest checkout, checkout RPC, order creation
- `createProductCard()` and product routing
- How items / quantities / prices are added, how the cart is stored, or when the
  drawer opens
- Button disabling: buttons are NOT disabled, so rapid double-clicks add exactly
  what the existing code added before (no extra items introduced).

## Behaviour rules
- Success path only shows "✓ Added". If `addItemToCart` returns false (no shell /
  no sku) the early `return false` means no state is shown.
- Reduced motion: label text still changes; animations are skipped.
- Layout: buttons are full-width (`w-full` / `flex-1`), so the label swap cannot
  shift layout.
- No element starts at `opacity: 0`.
