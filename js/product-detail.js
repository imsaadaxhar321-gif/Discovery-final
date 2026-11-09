/* ============================================================================
 * DISCOVERY — Product Detail Page (Phase 4B)
 * ----------------------------------------------------------------------------
 * Wires product.html to real Supabase data. Fetches product by SKU from URL,
 * displays name, price, description, specs, images, and handles cart/wishlist.
 *
 * Load AFTER supabase-client.js and BEFORE site-shell.js:
 *     <script src="js/supabase-client.js"></script>
 *     <script src="js/wishlist-utils.js" defer></script>
 *     <script src="js/product-detail.js" defer></script>
 *     <script src="js/site-shell.js" defer></script>
 * ==========================================================================*/
(function () {
  'use strict';

  function log(msg) { console.log('[product-detail]', msg); }
  function warn(msg) { console.warn('[product-detail]', msg); }
  function err(msg, e) { console.error('[product-detail]', msg, e); }

  var productData = null;
  var currentImageIndex = 0;
  var productImages = [];

  /* -----------------------------------------------------------------------
   * 1. SHOW SKELETON LOADING STATE
   * ----------------------------------------------------------------------- */
  function showSkeleton() {
    var mainImg = document.getElementById('main-product-image');
    var h1 = document.querySelector('h1.font-display-lg');
    var priceEl = document.querySelector('.text-headline-lg.text-primary');
    var descEl = document.querySelector('.text-body-lg.text-on-surface-variant.mb-10');
    var thumbsContainer = document.querySelector('.hero-gallery-thumbs');

    if (mainImg) {
      // Hide image element entirely during load (no stale/blank flash).
      mainImg.style.opacity = '0';
      mainImg.style.pointerEvents = 'none';
    }
    // Hide the empty thumbnail strip so no stale/broken thumbs flash.
    if (thumbsContainer) thumbsContainer.style.visibility = 'hidden';
    if (h1) h1.style.opacity = '0.5';
    if (priceEl) priceEl.style.opacity = '0.5';
    if (descEl) descEl.style.opacity = '0.5';
  }

  function hideSkeleton() {
    var mainImg = document.getElementById('main-product-image');
    var h1 = document.querySelector('h1.font-display-lg');
    var priceEl = document.querySelector('.text-headline-lg.text-primary');
    var descEl = document.querySelector('.text-body-lg.text-on-surface-variant.mb-10');

    if (mainImg && mainImg.src) {
      mainImg.style.opacity = '1';
      mainImg.style.pointerEvents = 'auto';
    }
    if (h1) h1.style.opacity = '1';
    if (priceEl) priceEl.style.opacity = '1';
    if (descEl) descEl.style.opacity = '1';
  }

  /* -----------------------------------------------------------------------
   * 2. PRODUCT NOT FOUND STATE
   * ----------------------------------------------------------------------- */
  function showNotFound(message) {
    var main = document.querySelector('main');
    if (!main) return;

    main.innerHTML = '' +
      '<div class="flex flex-col items-center justify-center text-center py-32">' +
      '<div class="w-24 h-24 bg-surface-container rounded-full flex items-center justify-center mb-6">' +
      '<span class="material-symbols-outlined text-[48px] text-surface-dim">search_off</span>' +
      '</div>' +
      '<h1 class="font-display-lg text-headline-xl mb-4">Product Not Found</h1>' +
      '<p class="font-body-lg text-on-surface-variant mb-8 max-w-sm">' + message + '</p>' +
      '<a href="./" class="px-8 py-4 bg-primary text-on-primary rounded-lg font-label-caps text-label-caps tracking-widest uppercase hover:bg-primary-container transition-colors">Back to Home</a>' +
      '</div>';
  }

  /* -----------------------------------------------------------------------
   * 3. RENDER SPECS SECTION
   * ----------------------------------------------------------------------- */
  function renderSpecs(specsText) {
    var section = document.getElementById('specs-section');
    if (!section) return;

    if (!specsText || specsText.trim() === '') {
      section.classList.add('hidden');
      return;
    }

    var list = section.querySelector('ul');
    if (!list) return;

    // Parse specs: try multiple formats to handle inconsistent data entry
    var items = [];

    // First try: split on double newlines (most common, properly formatted)
    if (specsText.includes('\n\n')) {
      items = specsText.split('\n\n')
        .map(function(s) { return s.trim(); })
        .filter(function(s) { return s.length > 0; });
    }
    // Second try: split on single newlines
    else if (specsText.includes('\n')) {
      items = specsText.split('\n')
        .map(function(s) { return s.trim(); })
        .filter(function(s) { return s.length > 0; });
    }
    // Third try: split on sentences (periods followed by space/capital letter)
    else if (specsText.match(/\.\s+[A-Z]/)) {
      items = specsText.split(/\.\s+/)
        .map(function(s) { return s.trim() + '.'; })
        .filter(function(s) { return s.length > 1; });
    }
    // Fallback: treat entire text as one spec item
    else {
      items = [specsText.trim()];
    }

    // Render as bullet list
    list.innerHTML = items
      .map(function (item) {
        return '<li class="text-body-md text-on-surface-variant flex items-start gap-2">' +
               '<span class="material-symbols-outlined text-primary text-sm mt-1">check_circle</span>' +
               escapeHtml(item) +
               '</li>';
      }).join('');

    section.classList.remove('hidden');
  }


  /* -----------------------------------------------------------------------
   * 4. UPDATE GALLERY
   * ----------------------------------------------------------------------- */
  function updateGallery(images) {
    if (!images || images.length === 0) return;

    productImages = images.sort(function (a, b) {
      return (a.display_order || 0) - (b.display_order || 0);
    });

    var thumbsContainer = document.querySelector('.hero-gallery-thumbs');
    if (!thumbsContainer) return;

    thumbsContainer.innerHTML = '';

    productImages.forEach(function (img, idx) {
      var btn = document.createElement('button');
      btn.className = 'thumb-btn border-2 aspect-[4/3] w-24 md:w-full overflow-hidden transition-all duration-400';
      btn.setAttribute('onclick', 'window.ProductDetail.updateMainImage(' + idx + ')');

      if (idx === 0) {
        btn.classList.add('border-primary');
      } else {
        btn.classList.add('border-transparent', 'opacity-60', 'hover:opacity-100');
      }

      var imgEl = document.createElement('img');
      imgEl.className = 'w-full h-full object-cover';
      imgEl.src = img.image_url;
      imgEl.alt = 'Product image ' + (idx + 1);

      btn.appendChild(imgEl);
      thumbsContainer.appendChild(btn);
    });

    if (productImages[0]) {
      var mainImg = document.getElementById('main-product-image');
      if (mainImg) {
        mainImg.src = productImages[0].image_url;
      }
    }

    // Reveal the thumbnail strip now that it contains real product images.
    thumbsContainer.style.visibility = 'visible';
  }

  function updateMainImage(index) {
    if (index < 0 || index >= productImages.length) return;

    currentImageIndex = index;
    var mainImg = document.getElementById('main-product-image');
    if (!mainImg) return;

    mainImg.style.opacity = '0';
    setTimeout(function () {
      mainImg.src = productImages[index].image_url;
      mainImg.style.opacity = '1';
    }, 300);

    document.querySelectorAll('.thumb-btn').forEach(function (btn, idx) {
      if (idx === index) {
        btn.classList.add('border-primary');
        btn.classList.remove('border-transparent', 'opacity-60');
      } else {
        btn.classList.remove('border-primary');
        btn.classList.add('border-transparent', 'opacity-60');
      }
    });
  }

  /* -----------------------------------------------------------------------
   * 5. HANDLE STOCK STATE
   * ----------------------------------------------------------------------- */
  function handleStockState(stockQty) {
    var addCartBtns = Array.from(document.querySelectorAll('button')).filter(function (btn) {
      return btn.textContent.includes('Add to Cart');
    });

    addCartBtns.forEach(function (btn) {
      if (stockQty <= 0) {
        btn.disabled = true;
        btn.classList.add('opacity-50', 'cursor-not-allowed');
        btn.textContent = 'Out of Stock';
      } else {
        btn.disabled = false;
        btn.classList.remove('opacity-50', 'cursor-not-allowed');
        btn.textContent = 'Add to Cart';
    btn.onclick = function (e) { window.ProductDetail.addToCart(e); };
      }
    });
  }

  /* -----------------------------------------------------------------------
   * 6. ADD TO CART — delegates to the shared drawer logic (site-shell.js)
   * ----------------------------------------------------------------------- */
  function addToCart(evt) {
    if (!productData) {
      warn('No product data loaded yet');
      return;
    }

    var qtyEl = document.getElementById('qty-count');
    var qty = qtyEl ? parseInt(qtyEl.innerText, 10) || 1 : 1;

    var primaryImg = productImages.length > 0 ? productImages[0] : null;
    var imgUrl = primaryImg ? primaryImg.image_url : '';

    // Prefer the element that fired this event (works even when the browser
    // does not focus buttons on click, e.g. Safari).
    var clickedBtn = (evt && evt.currentTarget instanceof Element)
      ? evt.currentTarget
      : (document.activeElement instanceof Element ? document.activeElement : null);

    var retries = 0;
    var maxRetries = 20;
    var waitForShell = setInterval(function () {
      if (window.DiscoveryShell) {
        clearInterval(waitForShell);
        var added = window.DiscoveryShell.addItemToCart({
          sku: productData.sku,
          name: productData.name,
          price: productData.price,
          image: imgUrl,
          subcategory_name: productData.subcategory_name || 'Product'
        }, qty, clickedBtn);
        if (added) {
          log('Added to cart: ' + productData.name + ' (qty: ' + qty + ')');
        } else {
          err('Could not add item to cart drawer');
        }
      } else {
        retries++;
        if (retries >= maxRetries) {
          clearInterval(waitForShell);
          err('Cart drawer not available after 2 seconds');
        }
      }
    }, 100);
  }

  /* -----------------------------------------------------------------------
   * 7. WISHLIST
   * ----------------------------------------------------------------------- */
  function toggleWishlist() {
    if (!productData) return;
    var added = window.DiscoveryWishlist.toggleWishlist({
      sku: productData.sku,
      name: productData.name,
      price: productData.price,
      image: productImages.length > 0 ? productImages[0].image_url : null
    });
    
    // UI feedback handled by wishlist-utils via event listener
  }

  function updateWishlistIcon() {
    var wishlistIcon = document.getElementById('wishlist-icon');
    if (!wishlistIcon || !productData) return;
    
    wishlistIcon.setAttribute('data-wishlist-icon', '');
    wishlistIcon.setAttribute('data-wishlist-sku', productData.sku);
    
    // Use shared utility to set icon fill
    var isIn = window.DiscoveryWishlist.isInWishlist(productData.sku);
    wishlistIcon.style.fontVariationSettings = isIn ? "'FILL' 1" : "'FILL' 0";
  }

  async function loadRelatedProducts() {
    if (!productData || !productData.subcategories) return;

    var container = document.getElementById('related-products-container');
    if (!container) return;

    var client = window.discoverySupabase;
    if (!client) return;

    try {
      var subCatId = productData.subcategories.id || productData.subcategory_id;
      if (!subCatId) {
        log('No subcategory ID found for related products');
        return;
      }

      var { data: related, error } = await client
        .from('products')
        .select('*, product_images(*)')
        .eq('subcategory_id', subCatId)
        .neq('sku', productData.sku)
        .eq('is_active', true)
        .limit(4);

      if (error || !related || related.length === 0) {
        container.innerHTML = '<p class="text-secondary">No related products found.</p>';
        return;
      }

      container.innerHTML = related.map(function (prod) {
        var imgUrl = (prod.product_images && prod.product_images.length > 0) ? prod.product_images[0].image_url : '';
        return '<div class="group cursor-pointer" onclick="window.location.href=\'product.html?sku=' + encodeURIComponent(prod.sku) + '\'">' +
               '<div class="aspect-[4/5] overflow-hidden mb-6 relative">' +
               '<img class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" src="' + escapeAttr(imgUrl) + '" alt="' + escapeAttr(prod.name) + '"/>' +
               '<div class="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-400"></div>' +
               '</div>' +
               '<h3 class="font-headline-lg text-body-lg mb-1 group-hover:text-primary transition-colors">' + escapeHtml(prod.name) + '</h3>' +
               '<p class="font-label-caps text-label-caps text-secondary uppercase tracking-widest">Rs. ' + (prod.price || 0).toLocaleString('en-PK') + '</p>' +
               '</div>';
      }).join('');

    } catch (e) {
      err('Error loading related products:', e);
      container.innerHTML = '<p class="text-secondary">Error loading related products.</p>';
    }
  }

  /* -----------------------------------------------------------------------
   * 8. LOAD PRODUCT
   * ----------------------------------------------------------------------- */
  async function loadProduct() {
    var params = new URLSearchParams(window.location.search);
    var sku = params.get('sku');

    if (!sku) {
      showNotFound('No product SKU provided in URL.');
      return;
    }

    var client = window.discoverySupabase;
    if (!client || typeof client.from !== 'function') {
      showNotFound('Supabase client unavailable.');
      return;
    }

    showSkeleton();

    try {
      var result = await client
        .from('products')
        .select('*, product_images(*), subcategories(name, slug, category_id)')
        .eq('sku', sku)
        .eq('is_active', true)
        .single();

      var product = result.data;
      var error = result.error;

      if (error || !product) {
        err('Product not found:', error);
        showNotFound('Product not found or has been removed.');
        return;
      }

      productData = product;
      productData.subcategory_name = product.subcategories ? product.subcategories.name : null;
      log('Loaded product: ' + product.name);

      document.title = 'Discovery | ' + product.name;

      var h1 = document.querySelector('h1.font-display-lg');
      if (h1) h1.textContent = product.name;

      var priceEl = document.querySelector('.text-headline-lg.text-primary');
      if (priceEl) priceEl.textContent = 'Rs. ' + (product.price || 0).toLocaleString('en-PK');

      var descEl = document.querySelector('.text-body-lg.text-on-surface-variant.product-description');
      if (descEl) {
        descEl.innerHTML = (product.description || '')
          .split('\n')
          .map(escapeHtml)
          .join('<br>');
      }

      // Honesty: Conditional Ratings & Badges
      var ratingEl = document.getElementById('product-rating');
      if (ratingEl) {
        ratingEl.classList.toggle('hidden', !product.rating || product.rating <= 0);
      }
      var badgeEl = document.getElementById('product-badge');
      if (badgeEl) {
        badgeEl.classList.toggle('hidden', !product.is_limited_edition);
        if (product.is_limited_edition) badgeEl.textContent = 'Limited Edition';
      }

      renderSpecs(product.specs);
      updateGallery(product.product_images || []);
      handleStockState(product.stock_quantity || 0);
      updateWishlistIcon();
      loadRelatedProducts();

      if (window.DiscoveryTrust && typeof window.DiscoveryTrust.renderStrip === 'function') {
        window.DiscoveryTrust.renderStrip('#product-trust-strip', {
          productName: product.name,
          sku: product.sku
        });
      }

      // Ensure wishlist/cart events are bound for related product cards
      if (window.DiscoveryProductCard && typeof window.DiscoveryProductCard.bindCardEvents === 'function') {
        window.DiscoveryProductCard.bindCardEvents();
      }

      hideSkeleton();

    } catch (e) {
      err('Error loading product:', e);
      showNotFound('An error occurred while loading the product.');
    }
  }

  /* -----------------------------------------------------------------------
   * 9. PUBLIC API
   * ----------------------------------------------------------------------- */
  window.ProductDetail = {
    updateMainImage: updateMainImage,
    addToCart: addToCart,
    toggleWishlist: toggleWishlist,
    loadProduct: loadProduct
  };

  /* -----------------------------------------------------------------------
   * 11. DELIVERY PROMISE RENDER
   * ----------------------------------------------------------------------- */
  function updateDeliveryPromise() {
    var promiseEl = document.querySelector('.delivery-promise');
    if (!promiseEl) return;

    if (window.DiscoveryConfig && typeof window.DiscoveryConfig.isPlaceholder === 'function' && window.DiscoveryConfig.isPlaceholder('DELIVERY_RANGE_TEXT')) {
      promiseEl.classList.add('hidden');
      return;
    }

    var text = (window.DiscoveryConfig && window.DiscoveryConfig.DELIVERY_RANGE_TEXT) || 'Express Delivery: 3-5 Days';
    var span = promiseEl.querySelector('span:last-child');
    if (span) span.textContent = text;
  }

  // Modify INIT to include delivery update
  var originalInit = loadProduct;
  window.ProductDetail.loadProduct = function() {
    return originalInit().then(function() {
      updateDeliveryPromise();
    });
  };

  /* -----------------------------------------------------------------------
   * UTILITIES
   * ----------------------------------------------------------------------- */
  function escapeHtml(text) {
    var map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return String(text).replace(/[&<>"']/g, function (ch) { return map[ch]; });
  }

  function escapeAttr(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

})();
