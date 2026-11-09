# Button System — Pill Redesign Plan

## Goal
Modernise every interactive button and link-button to pill-shaped (border-radius 9999px) with consistent Electric Purple (#6b38d4) colour treatment and unified responsive states.

## Button Types (by role)

### Add to Cart
- product.html — primary "Add to Cart" on PDP (onclick → ProductDetail.addToCart)
- categories/*.html — card overlay "Add to Cart" (data-add-to-cart, delegated via product-card.js)
- cart.html — "You May Also Like" card buttons
- wishlist.html — hover-reveal add-to-cart on wishlist cards (`.add-to-cart-btn`)

### Buy Now
- product.html — secondary CTA below Add to Cart

### Shop Now / Hero CTAs
- index.html — hero "Shop Now" (primary) + "Explore Collections" (secondary)
- about.html — hero CTA pair (magnetic-btn)
- new-arrivals.html — "View All New Arrivals" outlined button

### Category Page Hero CTAs
- categories/cars.html — "Explore Cars"
- categories/drones.html — "Explore Flight" + "Watch Showcase"
- categories/build-it.html — "Explore Build It"
- categories/sports.html — "Explore Sports"
- categories/schools-everyday.html — "Explore Schools & Everyday"
- categories/game-night.html — "Explore Game Night"
- categories/pretend-play.html — "Explore Pretend Play"
- categories/creative-corner.html — "Explore Creative Corner"
- categories/action-outdoor.html — "Explore Action & Outdoor"
- categories/collectors-vault.html — "Explore Collectibles" + "View All Series"

### Category Page Bottom "Explore All" CTAs
- categories/cars.html, drones.html, build-it.html, sports.html, schools-everyday.html, game-night.html, pretend-play.html, action-outdoor.html — full-width "Explore All …" buttons

### Checkout / Cart Flow
- cart.html — "Proceed to Checkout" (magnetic-button, bg-primary) + "Continue Shopping"
- checkout.html — "Place Order" (#place-order-btn, magnetic-button)

### Cart Drawer (site-shell.js)
- "Proceed to Checkout" link-button (bg-primary, magnetic-button)
- "Full View" / "Collapse" toggle buttons
- Close (×) button

### Confirm on WhatsApp
- order-confirmation.html — #conf-whatsapp-btn (bg-emerald-600, shown conditionally)

### Contact / Support
- contact.html — "Send Message" submit (magnetic-btn, bg-primary)
- contact.html — #contact-whatsapp-btn "Start Chat"

### Track Order
- track-order.html — #track-submit-btn "Track Order"
- track-order.html — #track-try-again "Try Again"
- order-confirmation.html — "Track My Order" (magnetic-btn)

### 404 Page
- 404.html — "Continue Shopping" + "Back to Homepage" (magnetic-button pair)
- 404.html — "QUICK ADD" card buttons (×4)

### Miscellaneous
- search.html — search chip pills (already pill-shaped)
- cart.html — quantity ± buttons, "Remove" (text-error), "Save for Later"
- faq.html — category filter chips (already pill-shaped)
- index.html, site-shell.js — "Explore" mega-menu trigger

### Coming Soon
- No "Coming Soon" button currently exists in any HTML file.

## Planned CSS Variants (`css/buttons.css`)

| Class | Style |
|---|---|
| `.discovery-btn` | Base: inline-flex, center, 44px min-height, pill (9999px), 700 weight, uppercase, 0.1em tracking, 400ms cubic-bezier transitions |
| `.discovery-btn-primary` | Solid #6b38d4, white text, soft purple shadow `0 4px 12px rgba(107,56,212,0.3)` |
| `.discovery-btn-secondary` | Transparent, 1.5px solid #6b38d4, #6b38d4 text |
| `.discovery-btn-sm` | Smaller padding/min-height for icon buttons, wishlist, qty controls |

## States

| State | Rule |
|---|---|
| Hover (desktop only) | `@media (hover: hover)` → `translateY(-1px)`, deeper shadow |
| Press / Active | `scale(0.97)` |
| Focus-visible | `outline: 2px solid #6b38d4; outline-offset: 2px` |
| Disabled | `opacity: 0.5; cursor: not-allowed; transform: none !important` |

## Will NOT Be Touched (Protected)

- `computeTotals()` logic
- Progress bars
- Guest checkout flow
- Checkout RPC / order creation
- `createProductCard()` logic and routing
- Add-to-cart JS logic and the "Adding…" / "✓ Added" label sequence
- Any JS selector: ids, data-attributes, onclick handlers
- Class names, ids, or data-attributes that JS references
- The WhatsApp button's emerald-600 colour (brand colour for WhatsApp)
- Quantity ± functionality
- Remove / Save-for-later functionality

## Files That Must Link `css/buttons.css`

- index.html
- product.html
- cart.html
- checkout.html
- wishlist.html
- track-order.html
- contact.html
- faq.html
- about.html (already linked)
- 404.html
- search.html
- new-arrivals.html
- order-confirmation.html
- categories/*.html (all 10 category pages)
