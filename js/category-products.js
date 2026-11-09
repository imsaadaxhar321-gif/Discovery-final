/* ============================================================================
 * DISCOVERY — Category Products Module (Phase 4A)
 * ----------------------------------------------------------------------------
 * Populates ALL category pages with REAL products from Supabase.
 *
 * Requirements:
 *  1. On page load, fetch all products where subcategory_id belongs to that
 *     category, via a single efficient query (join products → subcategories,
 *     filtered by category).
 *  2. Group and render products under their correct subcategory section
 *     header (matched by SLUG, not display name — no casing/rename risk).
 *  3. Render ONE product card per actual product found — no fixed count,
 *     no placeholder cards. Empty subcategories hide their whole section.
 *  4. Each card is clickable → product detail page (product.html?sku=…).
 *  5. Each card shows: studio image (display_order 1) as primary image,
 *     product name, and price.
 *  6. Staggered fade-in animation (cubic-bezier(0.4, 0, 0.2, 1) easing).
 *  7. Loading state (skeleton) and error handling (restore static HTML).
 *
 * Product cards are rendered by the SHARED module js/product-card.js
 * (window.DiscoveryProductCard) so category pages and new-arrivals.html share
 * ONE implementation.
 *
 * Design Rules:
 *  - Primary purple #6b38d4 (price), secondary orange #9d4300 (existing UI)
 *  - Inter typography, rounded-lg (0.75rem = 12px) card radius token,
 *    8pt spacing grid (p-6 = 24px = 3×8, gap-gutter = 24px = 3×8)
 *  - 4:3 aspect ratio for product image containers (overrides DESIGN.md)
 *  - Hover overlay (Add to Cart + Wishlist) identical to site-wide behavior
 * ============================================================================
 * Load AFTER supabase-client.js, wishlist-utils.js and product-card.js.
 * ==========================================================================*/
(function () {
  'use strict';

  function log(msg) { console.log('[category-products]', msg); }
  function warn(msg) { console.warn('[category-products]', msg); }

  var originalHTML = null;

  /* ------------------------------------------------------------------------
   * 1. INIT — read data-category, show skeleton, fetch real products
   * ---------------------------------------------------------------------- */
  function init() {
    var body = document.body;
    var categorySlug = body && body.getAttribute('data-category');
    var client = window.discoverySupabase;

    if (!categorySlug || !client || typeof client.from !== 'function') {
      log('Not a category page, or Supabase client not initialized — skipping');
      return;
    }

    // Snapshot the static markup so we can restore it if the fetch fails.
    originalHTML = document.documentElement.innerHTML;

    // Show skeleton placeholders immediately (no blank flash).
    showSkeletons();

    // Step 1 — resolve the category by slug.
    client
      .from('categories')
      .select('id')
      .eq('slug', categorySlug)
      .single()
      .then(function (catRes) {
        if (catRes.error || !catRes.data) {
          warn(
            'Category "' + categorySlug + '" not found:',
            catRes.error && catRes.error.message
          );
          restoreOriginalHTML();
          return null;
        }

        var categoryId = catRes.data.id;

        // Step 2 — products → subcategories (filtered by category) + images.
        // Subcategory match is by SLUG, so display-name casing/renames can
        // never break grouping.
        return client
          .from('products')
          .select(
            'subcategories!inner(id, name, slug, category_id), ' +
            'product_images(image_url, display_order), ' +
            'sku, name, price'
          )
          .eq('subcategories.category_id', categoryId)
          .eq('is_active', true)
          .order('created_at', { ascending: true });
      })
      .then(function (productsRes) {
        if (!productsRes) return;
        if (productsRes.error) {
          warn('Products query failed:', productsRes.error.message);
          restoreOriginalHTML();
          return;
        }

        var allProducts = productsRes.data || [];
        log('Fetched ' + allProducts.length + ' active products for category "' + categorySlug + '"');

        if (allProducts.length === 0) {
          hideEmptySections();
          return;
        }

        // Group by subcategory SLUG (canonical key shared with
        // category-subcategories.js via data-subcategory-slug).
        var grouped = {};
        allProducts.forEach(function (p) {
          var sub = p.subcategories;
          if (!sub || !sub.slug) return;
          if (!grouped[sub.slug]) grouped[sub.slug] = { sub: sub, products: [] };
          grouped[sub.slug].products.push(p);
        });

        renderAllSections(grouped);
      })
      .catch(function (err) {
        warn('Initialization error:', err && err.message ? err.message : err);
        restoreOriginalHTML();
      });
  }

  /* ------------------------------------------------------------------------
   * 2. LOADING STATE — replace carousel contents with shimmer skeletons
   * ---------------------------------------------------------------------- */
  function showSkeletons() {
    var sections = document.querySelectorAll('main section');
    sections.forEach(function (section) {
      var header = section.querySelector('[data-subcategory-slug]');
      var carousel = section.querySelector('.carousel-container, .flex.overflow-x-auto');
      if (!header || !carousel) return;

      var skeletonHTML = '';
      for (var i = 0; i < 3; i++) {
        skeletonHTML +=
          '<div class="flex-none w-[280px] md:w-[320px] snap-start">' +
          '  <div class="cat-skeleton aspect-[4/3]"></div>' +
          '  <div class="cat-skeleton h-4 mt-4 w-3/4"></div>' +
          '  <div class="cat-skeleton h-3 mt-3 w-1/3"></div>' +
          '</div>';
      }
      carousel.innerHTML = skeletonHTML;
    });
  }

  /* ------------------------------------------------------------------------
   * 3. RENDER — one card per real product, grouped under each subcategory
   * ---------------------------------------------------------------------- */
  function renderAllSections(grouped) {
    var totalCards = 0;
    var sections = document.querySelectorAll('main section');

    sections.forEach(function (section) {
      var header = section.querySelector('[data-subcategory-slug]');
      var carousel = section.querySelector('.carousel-container, .flex.overflow-x-auto');
      if (!header || !carousel) return;

      var subSlug = header.getAttribute('data-subcategory-slug');
      var bucket = grouped[subSlug];

      if (!bucket || !bucket.products || bucket.products.length === 0) {
        // Zero products → hide the ENTIRE section (no empty header).
        section.style.display = 'none';
        return;
      }

      // Real products → clear skeleton and render one card per product using
      // the shared card renderer. basePath "../" is correct because category
      // pages live one folder below the project root (where product.html lives).
      carousel.innerHTML = '';
      bucket.products.forEach(function (p, idx) {
        var primaryImage = null;
        var cinematicImage = null;
        if (p.product_images && p.product_images.length) {
          primaryImage = p.product_images.find(function (img) {
            return img.display_order === 1;
          });
          cinematicImage = p.product_images.find(function (img) {
            return img.display_order === 3;
          });
        }
        if (window.DiscoveryProductCard && typeof window.DiscoveryProductCard.createCard === 'function') {
          carousel.appendChild(
            window.DiscoveryProductCard.createCard(p, primaryImage, cinematicImage, idx, '../')
          );
          totalCards++;
        }
      });

      // Re-bind carousel progress indicator if present on this page.
      var progressId = carousel.id ? carousel.id.replace('carousel', 'progress') : null;
      if (progressId) {
        var progress = document.getElementById(progressId);
        if (progress && carousel.scrollWidth > carousel.clientWidth) {
          var updateProgress = function () {
            var scrollPercentage =
              (carousel.scrollLeft / (carousel.scrollWidth - carousel.clientWidth)) * 100;
            progress.style.width = Math.max(10, scrollPercentage) + '%';
          };
          carousel.addEventListener('scroll', updateProgress);
          updateProgress();
        }
      }
    });

    log('Rendered ' + totalCards + ' product cards across subcategories');
  }

  /* ------------------------------------------------------------------------
   * 4. EMPTY STATE — hide all subcategory sections when no products exist
   * ---------------------------------------------------------------------- */
  function hideEmptySections() {
    document.querySelectorAll('main section').forEach(function (section) {
      if (section.querySelector('[data-subcategory-slug]')) {
        section.style.display = 'none';
      }
    });
    log('No products found — all subcategory sections hidden');
  }

  /* ------------------------------------------------------------------------
   * 5. ERROR FALLBACK — restore the original static HTML on fetch failure
   * ---------------------------------------------------------------------- */
  function restoreOriginalHTML() {
    if (!originalHTML) return;
    document.documentElement.innerHTML = originalHTML;
    log('Supabase unavailable — restored static page content');
  }

  /* ------------------------------------------------------------------------
   * 6. BOOT
   * ---------------------------------------------------------------------- */
  // Wire up the shared delegated card events (hover swap + add to cart +
  // wishlist) once — idempotent, shared with new-arrivals.
  if (window.DiscoveryProductCard && typeof window.DiscoveryProductCard.bindCardEvents === 'function') {
    window.DiscoveryProductCard.bindCardEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
