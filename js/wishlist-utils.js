/* ============================================================================
 * DISCOVERY — Shared Wishlist Utilities
 * ----------------------------------------------------------------------------
 * Single source of truth for wishlist logic across all pages.
 * ==========================================================================*/
(function () {
  'use strict';

  var WISHLIST_STORAGE_KEY = 'discovery_wishlist';

  // Get current wishlist
  function getWishlist() {
    try {
      return JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY) || '[]');
    } catch (e) {
      console.error('[wishlist] Error parsing wishlist from localStorage', e);
      return [];
    }
  }

  // Check if product is in wishlist
  function isInWishlist(sku) {
    var wishlist = getWishlist();
    return wishlist.some(function (item) {
      return item.sku === sku;
    });
  }

  // Shared toggleWishlist function
  function toggleWishlist(productData) {
    console.log('[debug] toggleWishlist called', productData.sku);
    var wishlist = getWishlist();
    var idx = wishlist.findIndex(function (item) {
      return item.sku === productData.sku;
    });

    if (idx >= 0) {
      wishlist.splice(idx, 1);
    } else {
      wishlist.push({
        sku: productData.sku,
        name: productData.name,
        price: productData.price,
        image: productData.image
      });
    }

    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    
    // Trigger global update
    window.dispatchEvent(new CustomEvent('wishlistUpdated'));

    /* ----- MICRO-INTERACTION: Wishlist pop (visual only) -----
     * Bounce/pop animation when a heart is filled.
     * ------------------------------------------------------- */
    var isAdded = idx === -1;
    if (isAdded && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      var icon = document.querySelector('[data-wishlist-sku="' + productData.sku + '"] .material-symbols-outlined');
      if (icon) {
        icon.classList.add('animate-wishlist-pop');
        setTimeout(function() { icon.classList.remove('animate-wishlist-pop'); }, 300);
      }
    }
    
    return isAdded;
  }

  // Update header badge
  function updateHeaderWishlistBadge() {
    var wishlist = getWishlist();
    var badges = document.querySelectorAll('.wishlist-header-badge');
    badges.forEach(function(badge) {
      badge.textContent = wishlist.length;
    });
  }

  // Update all wishlist icons on page
  function updateAllWishlistIcons() {
    var wishlist = getWishlist();
    document.querySelectorAll('[data-wishlist-icon]').forEach(function (icon) {
      var sku = icon.getAttribute('data-wishlist-sku');
      if (!sku) return;

      var isIn = wishlist.some(function (item) {
        return item.sku === sku;
      });
      var fill = isIn ? 1 : 0;

      // The Material Symbol glyph lives in the child <span class="material-symbols-outlined">.
      // Apply font-variation-settings there so the heart actually fills/empties.
      var symbol = icon.querySelector('span.material-symbols-outlined') || icon;
      symbol.style.fontVariationSettings = "'FILL' " + fill;
      icon.setAttribute('aria-pressed', isIn ? 'true' : 'false');
      icon.setAttribute('aria-label', isIn ? 'Remove from Wishlist' : 'Add to Wishlist');
    });
  }

  // Initialize listeners
  function init() {
    console.log('[DEBUG] wishlist-utils init called');
    window.addEventListener('wishlistUpdated', function() {
      console.log('[DEBUG] wishlistUpdated event received in wishlist-utils');
      updateHeaderWishlistBadge();
      updateAllWishlistIcons();
    });
    
    // Initial run
    console.log('[DEBUG] Initial updateHeaderWishlistBadge & updateAllWishlistIcons');
    updateHeaderWishlistBadge();
    updateAllWishlistIcons();
  }

  window.DiscoveryWishlist = {
    toggleWishlist: toggleWishlist,
    isInWishlist: isInWishlist,
    getWishlist: getWishlist,
    updateAllWishlistVisuals: function() {
        updateHeaderWishlistBadge();
        updateAllWishlistIcons();
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
