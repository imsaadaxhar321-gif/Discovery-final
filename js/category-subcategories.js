/* ============================================================================
 * DISCOVERY — Category Page Subcategory Sync Module
 * ----------------------------------------------------------------------------
 * Makes each category page's subcategory section headers a live reflection
 * of the `subcategories` table (the single source of truth).
 *
 * HOW IT WORKS
 *   Each category page sets `data-category="<slug>"` on <body> and marks
 *   each section header with `data-subcategory-slug="<slug>"`.
 *   On load, this module:
 *    1. Fetches the page's category from Supabase (by slug).
 *    2. Fetches ALL subcategories for that category (by category_id).
 *    3. For every header with data-subcategory-slug:
 *         • found in DB  → updates header text to the DB name
 *           (so renames propagate with zero HTML edits).
 *         • not in DB   → leaves it (editorial sections like "Puzzles"
 *           are bonus content, not DB-driven).
 *    4. For every DB subcategory with NO section header on the page:
 *         → appends a brand-new section header, so the page always lists
 *           exactly what the Explore mega menu lists.
 *
 * Load AFTER supabase-client.js (needs window.discoverySupabase).
 * ==========================================================================*/
(function () {
  'use strict';

  function log(msg) {
    console.log('[subcategories] ' + msg);
  }
  function warn(msg) {
    console.warn('[subcategories] ' + msg);
  }

  function slugifyName(name) {
    return String(name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function init() {
    var body = document.body;
    var categorySlug = body && body.getAttribute('data-category');
    var client = window.discoverySupabase;

    if (!categorySlug || !client || typeof client.from !== 'function') {
      return; // Not a DB-synced category page or supabase unavailable.
    }

    var container = document.querySelector('main') || document.body;
    var anchor = container.querySelector('section:last-of-type') || null;

    client
      .from('categories')
      .select('id, slug')
      .eq('slug', categorySlug)
      .single()
      .then(function (catRes) {
        if (catRes.error || !catRes.data) {
          warn('category "' + categorySlug + '" not found — ' + (catRes.error ? catRes.error.message : ''));
          return null;
        }
        return client
          .from('subcategories')
          .select('id, name, slug')
          .eq('category_id', catRes.data.id)
          .order('id', { ascending: true });
      })
      .then(function (subRes) {
        if (!subRes) return;
        if (subRes.error) {
          warn('could not load subcategories — ' + subRes.error.message);
          return;
        }
        var subs = subRes.data || [];
        log('loaded ' + subs.length + ' subcategories for "' + categorySlug + '"');

        var headers = container.querySelectorAll('[data-subcategory-slug]');
        var seen = {};

        // 3. Update existing headers to the DB's canonical name.
        headers.forEach(function (el) {
          var slug = el.getAttribute('data-subcategory-slug');
          var match = subs.filter(function (s) { return s.slug === slug; })[0];
          if (!match) {
            warn('header "' + el.textContent.trim() + '" has no DB subcategory "' + slug + '" — keeping as-is');
            return;
          }
          seen[match.id] = true;
          var current = el.textContent.trim();
          if (current !== match.name) {
            log('header "' + current + '" → "' + match.name + '" (db)');
            el.textContent = match.name;
          }
        });

        // 4) Append DB subcategories that have no header on the page.
        subs.forEach(function (s) {
          if (seen[s.id]) return;
          var headerWrap = document.createElement('div');
          headerWrap.className = 'relative mb-8';

          var h = document.createElement('h2');
          h.className = 'font-headline-lg text-on-surface';
          h.setAttribute('data-subcategory-slug', s.slug);
          h.textContent = s.name;
          headerWrap.appendChild(h);

          var divider = document.createElement('div');
          divider.className = 'w-16 h-[2px] bg-primary mt-2';
          headerWrap.appendChild(divider);

          var productGrid = document.createElement('div');
          productGrid.className = 'carousel-container flex gap-gutter overflow-x-auto pb-8 snap-x snap-mandatory soft-edge-right';
          productGrid.setAttribute('data-subcategory-slug', s.slug);
          headerWrap.appendChild(productGrid);

          if (anchor) {
            container.insertBefore(headerWrap, anchor);
          } else {
            container.appendChild(headerWrap);
          }
          log('appended DB subcategory not present on page: "' + s.name + '"');
        });
      })
      .catch(function (e) {
        warn('sync failed: ' + (e && e.message ? e.message : e));
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
