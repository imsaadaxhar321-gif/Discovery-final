# WISHLIST.md: Wishlist System Specification & Maintenance

## 1. Wishlist State and Structure

- **Storage Mechanism**: Wishlist state is stored in `localStorage` under the key `discovery_wishlist`.
- **Data Shape**: An array of objects, where each object represents a saved product.
  ```javascript
  [
    {
      sku: String,            // Unique product identifier
      name: String,           // Product name
      price: Number,          // Numeric price of the product
      image: String           // URL of the product image
    },
    // ... more wishlist items
  ]
  ```

## 2. Global Integration & Initialization Requirements

- **Shared Utils**: `js/wishlist-utils.js` is the single source of truth for wishlist interactions (`toggleWishlist`, `isInWishlist`).
- **Event Binding**: `window.DiscoveryProductCard.bindCardEvents()` MUST be called on every page that renders product cards with a wishlist heart icon to ensure interaction listeners (click-to-toggle) are attached without navigating away.
  - **Applicable Pages/Files**: `wishlist.html`, category pages, `categories/collectors-vault.html`, `new-arrivals.html`, `product-detail.js` (if applicable), and any homepage sections using product cards.

## 3. Render Timing and Initialization Fix

- **The Problem**: Previously, wishlist pages (specifically `wishlist.html`) relied on a naive `DOMContentLoaded` event to render the wishlist. Because `wishlist-utils.js` is often deferred or loaded asynchronously, the render function `renderWishlist()` would often execute *before* `DiscoveryWishlist` was fully populated with data from `localStorage`, causing the page to erroneously display an "Empty State".
- **The Fix**: `wishlist.html` now uses a reliable `whenReady` promise-based waiter. This waiter ensures that:
  1. `window.DiscoveryWishlist` object exists.
  2. `DiscoveryWishlist.getWishlist()` function exists.
  3. The wishlist data itself has been successfully loaded from `localStorage` as an array (indicating `wishlist-utils.js` initialization is fully complete).
  - Only after these conditions are met does `bootWishlistPage()` initiate the rendering process.

## 4. Troubleshooting: "Wishlist Shows 0 Items Incorrectly on Load"

If the wishlist page appears empty on initial load despite items existing in `localStorage`, check these two points first:

1. **Initialization Race Condition**: Ensure the page's render script waits for `window.DiscoveryWishlist` to be fully loaded (see Section 3). Do NOT rely on `DOMContentLoaded` alone.
2. **Missing Dependencies**: Verify that `js/wishlist-utils.js` is included in the page script order and that it defines the `DiscoveryWishlist` global correctly.
