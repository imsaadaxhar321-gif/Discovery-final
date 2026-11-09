/* ============================================================================
 * DISCOVERY — Shared Product Card Module
 * ----------------------------------------------------------------------------
 * SINGLE source of truth for rendering a product card and handling its
 * interactive elements (image hover swap, Add to Cart, Wishlist).
 *
 * Used by BOTH:
 *   - category pages  (js/category-products.js)   → basePath "../"
 *   - new-arrivals    (new-arrivals + js/new-arrivals.js) → basePath ""
 *
 * Exposes:
 *   window.DiscoveryProductCard.createCard(product, primaryImage,
 *                                          cinematicImage, index, basePath)
 *   window.DiscoveryProductCard.bindCardEvents()   ← attach delegated handlers
 *
 * The click delegation reads product info off the rendered card DOM, so it
 * works regardless of which page rendered the cards.
 * ==========================================================================*/
(function () {
  'use strict';

  /* ------------------------------------------------------------------------
   * 0. STAGGERED FADE-IN KEYFRAMES (injected once)
   * ---------------------------------------------------------------------- */
  var styleId = 'cat-products-fade-in';
  if (!document.getElementById(styleId)) {
    var style = document.createElement('style');
    style.id = styleId;
    style.textContent =
      '@keyframes catFadeIn {' +
      '  from { opacity: 0; transform: translateY(20px); }' +
      '  to   { opacity: 1; transform: translateY(0); }' +
      '}' +
      '.cat-fade-in {' +
      '  animation: catFadeIn 0.6s cubic-bezier(0.4, 0, 0.2, 1) forwards;' +
      '  opacity: 0;' +
      '}' +
      /* Skeleton pulse used during loading state */
      '.cat-skeleton {' +
      '  background: linear-gradient(100deg, #f0eded 40%, #faf9f9 50%, #f0eded 60%);' +
      '  background-size: 200% 100%;' +
      '  animation: catShimmer 1.4s ease-in-out infinite;' +
      '  border-radius: 12px;' +
      '}' +
      '@keyframes catShimmer {' +
      '  0%   { background-position: 200% 0; }' +
      '  100% { background-position: -200% 0; }' +
      '}';
    document.head.appendChild(style);
  }

  function escapeAttr(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /* ------------------------------------------------------------------------
   * CREATE PRODUCT CARD
   *
   * product          – { sku, name, price, product_images? }
   * primaryImage     – product_images entry with display_order === 1 (or null)
   * cinematicImage   – product_images entry with display_order === 3 (or null)
   * index            – card index (used for stagger animation delay)
   * basePath         – '"" for root pages (new-arrivals), "../" for category pages
   * ---------------------------------------------------------------------- */
  function createCard(product, primaryImage, cinematicImage, index, basePath, cardClasses) {
    var delay = index * 60; // 60ms stagger per card
    var linkBase = basePath || '';

    var imgSrc = primaryImage
      ? primaryImage.image_url
      : 'https://via.placeholder.com/400x300?text=No+Image';

    // Format price: PKR with thousands separators (e.g. PKR 45,999)
    var price = 'PKR ' + Number(product.price || 0).toLocaleString('en-PK', {
      maximumFractionDigits: 2
    });

    var card = document.createElement('div');
    // Default to existing classes if not provided.
    card.className = cardClasses || 'flex-none w-[280px] md:w-[320px] snap-start cat-fade-in';
    card.style.animationDelay = delay + 'ms';
    card.setAttribute('data-sku', product.sku);

    var wishlistFilled = (
      window.DiscoveryWishlist &&
      typeof window.DiscoveryWishlist.isInWishlist === 'function' &&
      window.DiscoveryWishlist.isInWishlist(product.sku)
    ) ? 1 : 0;

    card.innerHTML =
      '<a href="' + linkBase + 'product.html?sku=' + encodeURIComponent(product.sku) + '" class="block product-card group relative bg-white rounded-lg overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-2xl hover:shadow-primary/5">' +
      /* 4:3 image container, edge-to-edge */
      '  <div class="aspect-[4/3] bg-surface-card relative flex items-center justify-center overflow-hidden">' +
      '    <img class="product-img w-full h-full object-cover transition-all duration-300 ease-in-out" ' +
      'src="' + imgSrc + '" data-studio-img="' + imgSrc + '" data-cinematic-img="' + (cinematicImage ? cinematicImage.image_url : imgSrc) + '" alt="' + escapeAttr(product.name) + '" loading="lazy">' +
      /* Hover overlay: Add to Cart + Wishlist (same as site-wide).
       * NOTE: No inline stopPropagation here — the delegated document
       * listener must receive the bubbled click so it can run the shared
       * add-to-cart logic. The delegated handler calls preventDefault() +
       * stopPropagation() so the parent <a> never navigates. */
      '    <div class="absolute bottom-4 inset-x-4 flex space-x-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover-action">' +
      '      <button class="flex-1 discovery-btn discovery-btn-primary py-2 font-label-sm" data-add-to-cart type="button">' + 'Add to Cart' + '</button>' +
      '      <button class="p-2 bg-white border border-outline-variant rounded-lg" data-wishlist-icon data-wishlist-sku="' + escapeAttr(product.sku) + '" aria-label="Add to Wishlist" type="button"><span class="material-symbols-outlined text-sm text-on-surface" style="font-variation-settings: \'FILL\' ' + wishlistFilled + '">favorite</span></button>' +
      '    </div>' +
      '    <button class="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/80 backdrop-blur-md flex items-center justify-center text-on-surface hover:text-primary transition-colors" data-wishlist-icon data-wishlist-sku="' + escapeAttr(product.sku) + '" aria-label="Add to Wishlist" type="button">' +
      '      <span class="material-symbols-outlined" style="font-variation-settings: \'FILL\' ' + wishlistFilled + '">favorite</span>' +
      '    </button>' +
      '  </div>' +
      '  <div class="p-6">' +
      '    <h3 class="font-headline-md text-headline-md mb-2 truncate">' + escapeAttr(product.name) + '</h3>' +
      '    <p class="font-label-md text-label-md text-primary">' + price + '</p>' +
      '  </div>' +
      '</a>';

    return card;
  }

  /* ------------------------------------------------------------------------
   * BIND DELEGATED CARD EVENTS (image hover swap + add-to-cart + wishlist)
   * Safe to call multiple times — each listener is idempotent.
   * ---------------------------------------------------------------------- */
  function bindCardEvents() {
    // --- Image hover swap logic ---
    document.addEventListener('mouseenter', function (event) {
      if (!(event.target instanceof Element)) return;
      var productCard = event.target.closest('.product-card');
      if (!productCard) return;
      var imgElement = productCard.querySelector('.product-img');
      if (!imgElement) return;
      var cinematicUrl = imgElement.dataset.cinematicImg;
      if (cinematicUrl) {
        imgElement.style.opacity = '0';
        setTimeout(function () {
          imgElement.src = cinematicUrl;
          imgElement.style.opacity = '1';
        }, 350);
      }
    }, true);

    document.addEventListener('mouseleave', function (event) {
      if (!(event.target instanceof Element)) return;
      var productCard = event.target.closest('.product-card');
      if (!productCard) return;
      var imgElement = productCard.querySelector('.product-img');
      if (!imgElement) return;
      var studioUrl = imgElement.dataset.studioImg;
      if (studioUrl) {
        imgElement.style.opacity = '0';
        setTimeout(function () {
          imgElement.src = studioUrl;
          imgElement.style.opacity = '1';
        }, 350);
      }
    }, true);

    // --- Add to Cart + Wishlist (single delegated click listener) ---
    document.addEventListener('click', function (event) {
      if (!(event.target instanceof Element)) return;

      // Add to cart logic — reads the product info off the card DOM.
      var addToCartBtn = event.target.closest('[data-add-to-cart]');
      if (addToCartBtn) {
        // Stop the click from bubbling to the parent <a> card link, which
        // would navigate to the product detail page.
        event.preventDefault();
        event.stopPropagation();

        if (!window.DiscoveryShell || typeof window.DiscoveryShell.addItemToCart !== 'function') {
          return;
        }

        var card = addToCartBtn.closest('[data-sku]');
        if (!card) return;

        var sku = card.getAttribute('data-sku');
        var nameEl = card.querySelector('h3');
        var priceEl = card.querySelector('.text-primary');
        var imgEl = card.querySelector('.product-img');
        var price = 0;
        if (priceEl) {
          // "PKR 45,999" → 45999
          var parsed = String(priceEl.textContent).replace(/[^0-9.]/g, '');
          price = parseFloat(parsed) || 0;
        }

        window.DiscoveryShell.addItemToCart({
          sku: sku,
          name: nameEl ? nameEl.textContent : '',
          price: price,
          priceText: priceEl ? priceEl.textContent : '',
          image: imgEl ? imgEl.src : ''
        }, 1, addToCartBtn);
        return;
      }

      // Wishlist toggle logic
      var wishlistBtn = event.target.closest('[data-wishlist-icon]');
      if (wishlistBtn) {
        console.log('[debug] wishlistBtn clicked', wishlistBtn);
        event.preventDefault();
        event.stopPropagation();

        if (!window.DiscoveryWishlist || typeof window.DiscoveryWishlist.toggleWishlist !== 'function') {
          return;
        }

        var card = wishlistBtn.closest('[data-sku]');
        if (!card) return;

        var sku = card.getAttribute('data-sku');
        var name = card.querySelector('h3').textContent;
        var priceText = card.querySelector('.text-primary').textContent;
        var imgSrc = card.querySelector('.product-img').src;

        window.DiscoveryWishlist.toggleWishlist({
          sku: sku,
          name: name,
          price: priceText,
          image: imgSrc
        });
      }
    });
  }

  window.DiscoveryProductCard = {
    createCard: createCard,
    bindCardEvents: bindCardEvents,
    escapeAttr: escapeAttr
  };
})();
