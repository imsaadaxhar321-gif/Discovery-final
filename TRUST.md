# TRUST.md — Trust Layer Implementation Spec

## Files Located
| File | Purpose | Notes |
|------|---------|-------|
| `product.html` | Product detail page | Has `#product-trust-strip` placeholder; `product-detail.js` calls `DiscoveryTrust.renderStrip()` with productName/sku |
| `cart.html` | Cart page | Has `#cart-trust-strip` placeholder; inline script calls `DiscoveryTrust.renderStrip('#cart-trust-strip')` |
| `site-shell.js` | Global header + cart drawer | Drawer markup in `DRAWER_MARKUP` constant; no trust strip placeholder yet |
| `checkout.html` | Checkout page | Order summary sidebar (aside lg:col-span-5); no trust strip placeholder |
| `order-confirmation.html` | Confirmation page | Shows order number in `#conf-order-number`; total in sessionStorage; no WhatsApp button |
| `js/site-config.js` | Central config | Already exists with TODO placeholders + `isPlaceholder()` helper |
| `js/trust-strip.js` | Trust strip component | Already exists with `renderStrip(target, opts)` and inline SVG icons |
| `js/checkout.js` | Checkout logic | Uses `DiscoveryShell.computeTotals()` for summary; renders payment panel |

**Missing**: No dedicated returns/policy page exists. FAQ page has return policy in accordion. `RETURN_POLICY_URL` in config defaults to `#`.

---

## Files to Modify

### 1. `js/site-config.js` — No changes needed
Already has all required keys with TODO placeholders and `isPlaceholder()` helper.

### 2. `js/trust-strip.js` — Minor update
- Add `prefers-reduced-motion` respect to the fade-in animation (currently uses `animate-fade-in` class which may not respect it)
- Ensure WhatsApp link uses `https://wa.me/<number>?text=<encoded>` format (already correct)

### 3. `site-shell.js` — Add trust strip to cart drawer
- In `DRAWER_MARKUP`: add `<div id="drawer-trust-strip" class="my-4"></div>` below totals, above checkout buttons
- In `init()`: after `renderCartFromStorage()`, call `DiscoveryTrust.renderStrip('#drawer-trust-strip')` if available

### 4. `checkout.html` — Add trust strip to order summary
- In order summary card (`.glass-panel`), after totals (`#checkout-total`), add `<div id="checkout-trust-strip" class="my-4"></div>`
- Add script to call `DiscoveryTrust.renderStrip('#checkout-trust-strip')` on DOMContentLoaded
- Ensure delivery range from config is shown in summary (add a line "Delivery: 3-5 working days" below shipping)
- Add "Pay cash on delivery. You pay only when the parcel arrives." line (COD is default/checked)

### 5. `order-confirmation.html` — Add WhatsApp confirmation button
- After order number display (`#conf-order-number`), add button:
  ```html
  <a id="conf-whatsapp-btn" class="hidden magnetic-btn w-full sm:w-auto px-8 py-4 bg-emerald-600 text-white rounded-xl font-headline-md shadow-lg hover:bg-emerald-700 transition-all flex items-center justify-center gap-2" target="_blank" rel="noopener noreferrer">
    <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-1.149 4.197 4.292-1.126z"/></svg>
    Confirm on WhatsApp
  </a>
  ```
- In inline script: read order number from `#conf-order-number`, total from sessionStorage or compute from summary, build wa.me URL, set href on button, show button only if `DiscoveryConfig.isWhatsAppValid()`

### 6. `product.html` — Verify script loading order
- Already loads `site-config.js` → `trust-strip.js` (defer) → `product-detail.js` (defer) → `site-shell.js` (defer)
- `product-detail.js` already calls `DiscoveryTrust.renderStrip('#product-trust-strip', { productName, sku })` after product loads
- No changes needed

### 7. `cart.html` — Verify script loading order
- Already loads `site-config.js` → `trust-strip.js` (defer) → inline script calls `DiscoveryTrust.renderStrip('#cart-trust-strip')`
- No changes needed

---

## Files NOT to Touch
- `product-detail.js` — Do not modify `createProductCard()` / `createCard()` or product routing
- `js/product-card.js` — Not reimplementing product cards
- `js/checkout.js` — Do not change cart math, progress bars, guest checkout, RPC, order creation
- `site-shell.js` `computeTotals()` — Single source of truth for cart math; do not modify
- `cart.html` progress bar logic — Do not modify
- Any Supabase migrations or RPCs

---

## Config Values Owner Must Fill (in `js/site-config.js`)
| Key | Current Value | Required |
|-----|---------------|----------|
| `WHATSAPP_NUMBER` | `"923XXXXXXXXX"` | Yes — international format, no + or spaces |
| `DELIVERY_RANGE_TEXT` | `"3-5 working days"` | Confirm / edit |
| `RETURN_POLICY_SUMMARY` | `"TODO owner writes one short sentence"` | Yes — one short sentence |
| `RETURN_POLICY_URL` | `"#"` | Set to actual returns page URL if created, else keep `#` |
| `SUPPORT_HOURS_TEXT` | `"TODO e.g. 10am-10pm"` | Yes — e.g. "Mon-Sun 10am-10pm" |

**Behavior**: If any value still contains "TODO" or is the placeholder `923XXXXXXXXX`, the corresponding trust strip item is hidden (not shown to customers).

---

## Manual Test Checklist (localhost:3000)

### Product Page (desktop + mobile ≤768px)
- [ ] Trust strip renders under Add to Cart button
- [ ] Shows: "100% authentic products", delivery range, return policy (if configured), WhatsApp link (if configured)
- [ ] WhatsApp link prefill includes product name + SKU
- [ ] Stacked on mobile, row on desktop
- [ ] Add to cart, progress bars, checkout flow unchanged

### Cart Page
- [ ] Trust strip renders below totals, above "Proceed to Checkout"
- [ ] Same 3-4 items as product page (no product-specific WhatsApp prefill)
- [ ] Progress bars (free shipping Rs. 5,000, mystery gift Rs. 6,000) work exactly as before

### Cart Drawer (click cart icon from any page)
- [ ] Trust strip renders below totals, above "Proceed to Checkout"
- [ ] Progress bars update in real-time as items added/removed
- [ ] Drawer expand/collapse still works

### Checkout Page
- [ ] Trust strip renders in order summary sidebar (next to totals)
- [ ] Subtotal, Shipping (shows "FREE" when ≥ Rs. 5,000), Total visible and correct
- [ ] Delivery range from config shown (e.g. "Delivery: 3-5 working days")
- [ ] "Pay cash on delivery. You pay only when the parcel arrives." line visible (COD is default)
- [ ] Progress bars, form validation, payment method reveal, place order RPC unchanged

### Order Confirmation Page
- [ ] Order number shows correctly (from URL `?order=...`)
- [ ] "Confirm on WhatsApp" button appears after order number (if WhatsApp configured)
- [ ] Button links to `wa.me/<number>?text=Hi%20Discovery,%20my%20order%20<ORDER>%20(total%20Rs.%20<TOTAL>).%20Please%20confirm.`
- [ ] Button hidden if WhatsApp number is placeholder
- [ ] No automatic messages sent; click-to-chat only

### Cross-cutting
- [ ] `prefers-reduced-motion: reduce` disables fade-in animations on trust strips
- [ ] No new dependencies added, no build step introduced
- [ ] All existing functionality behaves exactly as before