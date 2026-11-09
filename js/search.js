/* ============================================================================
 * DISCOVERY — Search Module (Phase 7)
 * ----------------------------------------------------------------------------
 * Wires real search logic into the static search.html overlay shell.
 *
 * Behavior:
 *   - Live type-ahead: debounced (~300ms) so we don't hit Supabase per key.
 *   - Minimum query length: 2 characters before the first query fires.
 *   - Query: client-side ILIKE against products.name and products.description
 *     (is_active = true only) — no tsvector/GIN, per Phase 7 spec.
 *   - Results render via the SHARED window.DiscoveryProductCard.createCard()
 *     (grid classes, basePath "") so search matches category/new-arrivals.
 *   - "No products found for '<term>'" state when nothing matches.
 *   - Recent Searches: real localStorage array `discovery_recent_searches`
 *     (cap 5, most recent first, deduped). Saved on successful searches.
 *   - Trending Searches chips stay static but now trigger a search on click.
 *
 * Load AFTER config.js, supabase-client.js, product-card.js and
 * wishlist-utils.js (same chain as new-arrivals.html). Before site-shell.js.
 * ==========================================================================*/
(function () {
  'use strict';

  function log(msg) { console.log('[search]', msg); }
  function warn(msg) { console.warn('[search]', msg); }

  var DEBOUNCE_MS = 300;
  var MIN_QUERY_LENGTH = 2;
  var RECENT_KEY = 'discovery_recent_searches';
  var RECENT_MAX = 5;
  var GRID_CLASSES = 'w-full cat-fade-in'; // matches new-arrivals.js grid usage

  var inputEl = null;
  var resultsSection = null;
  var resultsGrid = null;
  var noResults = null;
  var noResultsTerm = null;
  var recentSection = null;
  var recentList = null;
  var debounceTimer = null;
  var lastQuery = '';

  /* ------------------------------------------------------------------------
   * 1. RECENT SEARCHES (localStorage, cap 5, dedupe, most recent first)
   * ---------------------------------------------------------------------- */
  function getRecentSearches() {
    try {
      var list = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(list) ? list : [];
    } catch (e) {
      warn('Error parsing recent searches from localStorage', e);
      return [];
    }
  }

  function addRecentSearch(term) {
    var list = getRecentSearches();
    // Dedupe (case-insensitive) and move to front.
    list = list.filter(function (t) { return t.toLowerCase() !== term.toLowerCase(); });
    list.unshift(term);
    list = list.slice(0, RECENT_MAX);
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
    renderRecentSearches();
  }

  function renderRecentSearches() {
    if (!recentSection || !recentList) return;
    var list = getRecentSearches();
    if (list.length === 0) {
      recentSection.classList.add('hidden');
      return;
    }
    recentSection.classList.remove('hidden');
    recentList.innerHTML = '';
    list.forEach(function (term) {
      var li = document.createElement('li');
      li.className = 'flex items-center justify-between group p-3 hover:bg-surface-container rounded-lg luxury-ease cursor-pointer';
      li.innerHTML =
        '<div class="flex items-center gap-3">' +
        '<span class="material-symbols-outlined text-on-surface-variant/40">history</span>' +
        '<span class="text-on-surface font-body-md text-body-md">' + escapeHtml(term) + '</span>' +
        '</div>' +
        '<button class="opacity-0 group-hover:opacity-100 luxury-ease text-on-surface-variant hover:text-error" data-recent-remove >' +
        '<span class="material-symbols-outlined text-[20px]">close</span>' +
        '</button>';
      // Clicking the row runs a search for that term.
      li.addEventListener('click', function (event) {
        if (event.target.closest('[data-recent-remove]')) {
          event.stopPropagation();
          removeRecentSearch(term);
          return;
        }
        runSearch(term);
        if (inputEl) inputEl.value = term;
      });
      recentList.appendChild(li);
    });
  }

  function removeRecentSearch(term) {
    var list = getRecentSearches().filter(function (t) { return t !== term; });
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
    renderRecentSearches();
  }

  /* ------------------------------------------------------------------------
   * 2. RENDER STATE / RESULTS
   * ---------------------------------------------------------------------- */
  function clearResults() {
    if (resultsSection) resultsSection.classList.add('hidden');
    if (resultsGrid) resultsGrid.innerHTML = '';
    if (noResults) noResults.classList.add('hidden');
  }

  function renderNoResults(term) {
    if (!resultsSection || !noResults || !noResultsTerm) return;
    resultsSection.classList.remove('hidden');
    resultsGrid.innerHTML = '';
    noResults.classList.remove('hidden');
    noResultsTerm.textContent = "No products found for '" + term + "'.";
  }

  function renderResults(products, term) {
    if (!resultsSection || !resultsGrid || !noResults) return;

    resultsSection.classList.remove('hidden');
    noResults.classList.add('hidden');

    if (!products || products.length === 0) {
      renderNoResults(term);
      return;
    }

    resultsGrid.innerHTML = '';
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
      if (window.DiscoveryProductCard && typeof window.DiscoveryProductCard.createCard === 'function') {
        resultsGrid.appendChild(
          window.DiscoveryProductCard.createCard(p, primaryImage, cinematicImage, idx, '', GRID_CLASSES)
        );
      }
    });
  }

  /* ------------------------------------------------------------------------
   * 3. QUERY — client-side ILIKE (no FTS per Phase 7 spec)
   * ---------------------------------------------------------------------- */
  function runSearch(term) {
    term = (term || '').trim();
    if (term.length < MIN_QUERY_LENGTH) {
      clearResults();
      return;
    }

    var client = window.discoverySupabase;
    if (!client || typeof client.from !== 'function') {
      warn('Supabase client not initialized — cannot search.');
      return;
    }

    lastQuery = term;

    client
      .from('products')
      .select('sku, name, price, product_images(image_url, display_order)')
      .eq('is_active', true)
      .or('name.ilike.%' + term + '%,description.ilike.%' + term + '%')
      .then(function (res) {
        if (res.error) {
          warn('Search query failed:', res.error.message);
          return;
        }
        var products = res.data || [];
        log('Search "' + term + '" returned ' + products.length + ' result(s)');
        renderResults(products, term);
        // Only successful searches (results found) are added to recents.
        if (products.length > 0) {
          addRecentSearch(term);
        }
      })
      .catch(function (err) {
        warn('Search error:', err && err.message ? err.message : err);
      });
  }

  /* ------------------------------------------------------------------------
   * 4. INPUT HANDLER — debounce + min length
   * ---------------------------------------------------------------------- */
  function onInput() {
    clearTimeout(debounceTimer);
    var term = inputEl ? inputEl.value : '';
    // Don't fire a query for 1-character input per spec.
    if (term.trim().length < MIN_QUERY_LENGTH) {
      clearResults();
      return;
    }
    debounceTimer = setTimeout(function () {
      runSearch(term);
    }, DEBOUNCE_MS);
  }

  /* ------------------------------------------------------------------------
   * 5. INIT
   * ---------------------------------------------------------------------- */
  function init() {
    inputEl = document.getElementById('search-input');
    resultsSection = document.getElementById('search-results-section');
    resultsGrid = document.getElementById('search-results');
    noResults = document.getElementById('search-no-results');
    noResultsTerm = document.getElementById('search-no-results-term');
    recentSection = document.getElementById('recent-searches-section');
    recentList = document.getElementById('recent-searches-list');

    if (inputEl) {
      inputEl.addEventListener('input', onInput);
      // BUG 1 FIX: Enter key must respect the same MIN_QUERY_LENGTH gate as
      // the debounced 'input' path. Now Enter triggers an immediate search
      // ONLY when the term is >= 2 characters; otherwise results are cleared
      // and no query is fired.
      inputEl.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter') return;
        var term = inputEl.value || '';
        if (term.trim().length < MIN_QUERY_LENGTH) {
          event.preventDefault();
          clearTimeout(debounceTimer); // cancel any pending debounced query
          clearResults();
          warn('Enter ignored — minimum ' + MIN_QUERY_LENGTH + ' characters required.');
          return;
        }
        // Valid term: run immediately and cancel the pending debounce so we
        // don't double-fire the same query.
        clearTimeout(debounceTimer);
        runSearch(term);
      });
    } else {
      warn('search-input element not found — search is disabled.');
    }

    // Trending/search chips trigger a real search for their label.
    document.querySelectorAll('.search-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var term = chip.textContent || '';
        if (inputEl) inputEl.value = term;
        runSearch(term);
      });
    });

    // Shared card events (hover swap, add-to-cart, wishlist) — idempotent.
    if (window.DiscoveryProductCard && typeof window.DiscoveryProductCard.bindCardEvents === 'function') {
      window.DiscoveryProductCard.bindCardEvents();
    }

    renderRecentSearches();
    log('init complete');
  }

  /* ------------------------------------------------------------------------
   * UTILITIES
   * ---------------------------------------------------------------------- */
  function escapeHtml(text) {
    var map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) { return map[ch]; });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
