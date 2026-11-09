/* ============================================================================
 * DISCOVERY — New Arrivals Page (Phase 4C)
 * ----------------------------------------------------------------------------
 * Dynamically renders products from Supabase that were created within the
 * last 14 days, newest first. Reuses:
 *   - window.discoverySupabase   (the SAME client from js/supabase-client.js)
 *   - window.DiscoveryProductCard.createCard (shared card, basePath "")
 *
 * Empty / error states show a centered "More arrivals coming soon" message.
 * While loading, a skeleton grid matching the final card grid dimensions is
 * shown to avoid layout shift.
 * ==========================================================================*/
(function () {
  'use strict';

  var DAYS = 14;
  var MS_PER_DAY = 24 * 60 * 60 * 1000;

  // Product card column widths must match the static grid classes used by the
  // skeleton below so there is zero layout shift when cards replace it.
  var CARD_CLASSES = 'flex-none w-[280px] md:w-[320px] snap-start';

  function log(msg) { console.log('[new-arrivals]', msg); }
  function warn(msg) { console.warn('[new-arrivals]', msg); }

  var gridEl = null;

  /* ----------------------------------------------------------------------
   * Helpers
   * -------------------------------------------------------------------- */
  function isoNow() {
    return new Date().toISOString();
  }

  function isoDaysAgo(days) {
    return new Date(Date.now() - days * MS_PER_DAY).toISOString();
  }

  /* ----------------------------------------------------------------------
   * 1. LOADING — skeleton grid matching the final card grid
   * -------------------------------------------------------------------- */
  function showSkeleton() {
    if (!gridEl) return;
    gridEl.innerHTML = '';
    // Render 8 skeleton cards to match a typical grid of 1/2/4 columns.
    for (var i = 0; i < 8; i++) {
      var wrap = document.createElement('div');
      wrap.className = CARD_CLASSES;
      wrap.innerHTML =
        '<div class="cat-skeleton aspect-[4/3]"></div>' +
        '<div class="cat-skeleton h-4 mt-4 w-3/4"></div>' +
        '<div class="cat-skeleton h-3 mt-3 w-1/3"></div>';
      gridEl.appendChild(wrap);
    }
  }

  /* ----------------------------------------------------------------------
   * 2. EMPTY / ERROR — "More arrivals coming soon" placeholder
   * -------------------------------------------------------------------- */
  function showEmptyState() {
    if (!gridEl) return;
    gridEl.innerHTML = '';
    var wrap = document.createElement('div');
    wrap.className = 'col-span-full flex flex-col items-center justify-center text-center py-20';
    wrap.innerHTML =
      '<div class="w-20 h-20 bg-surface-container rounded-full flex items-center justify-center mb-6">' +
      '  <span class="material-symbols-outlined text-[40px] text-primary">inventory_2</span>' +
      '</div>' +
      '<h3 class="font-headline-md text-headline-md text-on-surface mb-2">More Arrivals Coming Soon</h3>' +
      '<p class="font-body-md text-body-md text-on-surface-variant max-w-sm">' +
      '  We\'re restocking fresh finds. Check back soon for the latest additions.' +
      '</p>';
    gridEl.appendChild(wrap);
  }

  /* ----------------------------------------------------------------------
   * 3. RENDER — one shared card per qualifying product
   * -------------------------------------------------------------------- */
  function renderProducts(products) {
    if (!gridEl) return;

    if (!products || products.length === 0) {
      showEmptyState();
      return;
    }

    gridEl.innerHTML = '';

    if (!window.DiscoveryProductCard || typeof window.DiscoveryProductCard.createCard !== 'function') {
      warn('DiscoveryProductCard not loaded — cannot render cards');
      showEmptyState();
      return;
    }

    products.forEach(function (p, idx) {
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
      // basePath "" — new-arrivals.html lives in the project root, same folder
      // as product.html, so the correct link is just "product.html?sku=…".
      gridEl.appendChild(
        window.DiscoveryProductCard.createCard(p, primaryImage, cinematicImage, idx, '', 'w-full cat-fade-in')
      );
    });

    log('Rendered ' + products.length + ' new arrivals');
  }

  /* ----------------------------------------------------------------------
   * 4. FETCH — reuse the exact category-products query/client pattern
   * -------------------------------------------------------------------- */
  function init() {
    var client = window.discoverySupabase;
    var grid = document.getElementById('new-arrivals-grid');
    if (!grid) return;
    gridEl = grid;

    if (!client || typeof client.from !== 'function') {
      warn('Supabase client not initialized — showing empty state');
      showEmptyState();
      return;
    }

    // Show skeleton immediately (no blank flash / layout shift).
    showSkeleton();

    client
      .from('products')
      .select(
        'product_images(image_url, display_order), ' +
        'sku, name, price, created_at'
      )
      .eq('is_active', true)
      .gte('created_at', isoDaysAgo(DAYS))
      .lte('created_at', isoNow())
      .order('created_at', { ascending: false })
      .then(function (res) {
        if (res.error) {
          warn('New arrivals query failed:', res.error.message);
          showEmptyState();
          return;
        }
        renderProducts(res.data || []);
      })
      .catch(function (err) {
        warn('New arrivals error:', err && err.message ? err.message : err);
        showEmptyState();
      });
  }

  /* ----------------------------------------------------------------------
   * 5. BOOT — bind shared card events + init once DOM is ready
   * -------------------------------------------------------------------- */
  if (window.DiscoveryProductCard && typeof window.DiscoveryProductCard.bindCardEvents === 'function') {
    window.DiscoveryProductCard.bindCardEvents();
  }

  function boot() {
    init();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
