/* ============================================================================
 * DISCOVERY â€” Global Site Shell (announcement bar + header + cart drawer)
 * ----------------------------------------------------------------------------
 * Single source of truth for the site-wide header (identical to index.html
 * home page) and the slide-out Cart Drawer. Injected on every page via:
 *     <script src="js/site-shell.js" defer></script>
 * (category pages:  <script src="../js/site-shell.js" defer></script>)
 *
 * Behavior (matches index.html home page):
 *  - Announcement bar + sticky header at top while scrolling;
 *    smooth appearance on scroll; slightly lower opacity at the
 *    end/bottom of scroll.
 *  - Cart icon opens the slide-out drawer (does NOT navigate away).
 *  - Overlay click / X button / Esc closes the drawer.
 * ==========================================================================*/
(function () {
  'use strict';

  /* ----------------------------------------------------------------------
   * 0. BASE PATH â€” header/drawer links must work from /categories/* pages
   * -------------------------------------------------------------------- */
  var BASE = /\/categories\//.test(window.location.pathname) ? '../' : '';
  var IS_HOME = window.location.pathname === '/' ||
                window.location.pathname.endsWith('/index.html') ||
                window.location.pathname.split('/').pop() === '';

  /* ----------------------------------------------------------------------
   * 1a. DYNAMIC EXPLORE ACCORDION â€” fetch categories + subcategories from Supabase
   * -------------------------------------------------------------------- */
  function renderExploreMenuFromDB() {
    var client = window.discoverySupabase;
    if (!client || typeof client.from !== 'function') return Promise.resolve(false);
    return Promise.all([
      client.from('categories').select('id, name, slug').order('id', { ascending: true }),
      client.from('subcategories').select('id, category_id, name, slug').order('id', { ascending: true })
    ]).then(function (results) {
      var catRes = results[0];
      var subRes = results[1];
      if (catRes.error || subRes.error) return false;
      var categories = catRes.data || [];
      var subs = subRes.data || [];
      
      var grid = document.getElementById('explore-grid');
      if (!grid) return false;

      grid.innerHTML = '';

      // Build grid columns
      categories.forEach(function (cat, catIndex) {
        var catSubs = subs.filter(function (s) { return s.category_id === cat.id; });
        
        // Column container
        var column = document.createElement('div');
        column.className = 'space-y-4 max-h-[400px] overflow-y-auto reveal-explore-col';
        column.style.animationDelay = (catIndex * 0.08) + 's';
        
        // Category name (header)
        var catNameEl = document.createElement('h4');
        catNameEl.className = 'font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2';
        catNameEl.textContent = cat.name;
        column.appendChild(catNameEl);
        
        // Subcategories list
        var subList = document.createElement('ul');
        subList.className = 'space-y-2';
        
        catSubs.forEach(function (sub) {
          var subLi = document.createElement('li');
          var subLink = document.createElement('a');
          subLink.href = BASE + 'categories/' + cat.slug + '.html';
          subLink.className = 'text-on-surface-variant hover:text-primary transition-colors block py-1 text-sm';
          subLink.textContent = sub.name;
          subLi.appendChild(subLink);
          subList.appendChild(subLi);
        });
        
        column.appendChild(subList);
        grid.appendChild(column);
      });

      return true;
    }).catch(function () { return false; });
  }

  /* ----------------------------------------------------------------------
   * 1. HEADER MARKUP (identical to index.html TopNavBar + Announcement Bar)
   * -------------------------------------------------------------------- */
  var HEADER_MARKUP = '' +
    '<!-- Announcement Bar -->' +
    (IS_HOME ?
    '<div class="w-full bg-black text-white py-2 overflow-hidden relative z-[60] pause-on-hover" id="announcement-bar">' +
    '<div class="flex whitespace-nowrap animate-marquee w-max will-change-transform">' +
    '<div class="flex items-center space-x-12 px-6">' +
    '<span class="font-label-md text-label-sm uppercase tracking-widest flex items-center gap-2">\u2022 \uD83D\uDE9A Free Shipping on Orders Above Rs. 5,000</span>' +
    '<span class="font-label-md text-label-sm uppercase tracking-widest flex items-center gap-2">\u2022 \uD83C\uDF81 Free Mystery Gift on Orders Above Rs. 6,000</span>' +
    '<span class="font-label-md text-label-sm uppercase tracking-widest flex items-center gap-2">\u2022 \u26A1 Limited Stock Available</span>' +
    '<span class="font-label-md text-label-sm uppercase tracking-widest flex items-center gap-2">\u2022 \uD83D\uDD04 Easy 3-Day Returns</span>' +
    '</div>' +
    '<div class="flex items-center space-x-12 px-6">' +
    '<span class="font-label-md text-label-sm uppercase tracking-widest flex items-center gap-2">\u2022 \uD83D\uDE9A Free Shipping on Orders Above Rs. 5,000</span>' +
    '<span class="font-label-md text-label-sm uppercase tracking-widest flex items-center gap-2">\u2022 \uD83C\uDF81 Free Mystery Gift on Orders Above Rs. 6,000</span>' +
    '<span class="font-label-md text-label-sm uppercase tracking-widest flex items-center gap-2">\u2022 \u26A1 Limited Stock Available</span>' +
    '<span class="font-label-md text-label-sm uppercase tracking-widest flex items-center gap-2">\u2022 \uD83D\uDD04 Easy 3-Day Returns</span>' +
    '</div>' +
    '</div>' +
    '</div>' : '') +

    '<!-- TopNavBar -->' +
    '<header class="fixed w-full z-50 glass-nav bg-white/80 dark:bg-black/80 shadow-sm border-b border-outline-variant/10 ' + (IS_HOME ? 'top-[36px]' : 'top-0') + '" id="site-header">' +
    '<nav class="flex justify-between items-center max-w-max-width mx-auto px-margin-desktop h-20">' +
    '<!-- Brand Logo -->' +
    '<a href="/index.html" class="discovery-logo"><img id="discovery-logo-base" class="logo-base" src="/logo-header/discovery-logo.png" alt="Discovery"></a>' +
    '<!-- Navigation Links -->' +
    '<div class="hidden md:flex items-center space-x-gutter h-full">' +
    '<a class="font-label-md text-label-md text-on-surface hover:text-primary transition-colors duration-300" href="' + BASE + 'new-arrivals.html">New Arrivals</a>' +
    '<a class="font-label-md text-label-md text-on-surface hover:text-primary transition-colors duration-300" href="' + BASE + 'categories/build-it.html">Build It</a>' +
    '<!-- Explore with Grid Menu -->' +
    '<div class="group h-full flex items-center">' +
    '<button class="font-label-md text-label-md text-on-surface hover:text-primary transition-colors duration-300 flex items-center gap-1">' +
    'Explore' +
    '<span class="material-symbols-outlined text-[18px] transition-transform duration-300 group-hover:rotate-180">expand_more</span>' +
    '</button>' +
    '<!-- Grid Menu Dropdown -->' +
    '<div class="absolute left-0 top-[80px] w-full bg-white/95 backdrop-blur-xl border-b border-outline-variant/20 shadow-2xl z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300">' +
    '<div class="max-w-max-width mx-auto grid grid-cols-5 gap-y-10 gap-x-8 py-12 px-margin-desktop" id="explore-grid">' +
    '<!-- Populated by JS -->' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<a class="font-label-md text-label-md text-on-surface hover:text-primary transition-colors duration-300" href="' + BASE + 'categories/collectors-vault.html">Collector\'s Vault</a>' +
    '</div>' +
    '<!-- Trailing Icons -->' +
    '<div class="flex items-center space-x-6">' +
    '<a href="' + BASE + 'wishlist.html" class="hover:opacity-80 transition-all active:scale-95 group relative">' +
    '<span class="material-symbols-outlined text-on-surface group-hover:text-primary">favorite</span>' +
    '<span class="wishlist-header-badge absolute -top-1 -right-1 w-4 h-4 bg-primary text-on-primary text-[10px] flex items-center justify-center rounded-full">0</span>' +
    '</a>' +
    '<a href="' + BASE + 'search.html" class="hover:opacity-80 transition-all active:scale-95 group relative">' +
    '<span class="material-symbols-outlined text-on-surface group-hover:text-primary">search</span>' +
    '</a>' +
    '<a href="#" class="hover:opacity-80 transition-all active:scale-95 group relative" id="cart-icon" aria-label="Open cart" data-open-cart>' +
    '<span class="material-symbols-outlined text-on-surface group-hover:text-primary">shopping_bag</span>' +
    '<span class="absolute -top-1 -right-1 w-4 h-4 bg-primary text-on-primary text-[10px] flex items-center justify-center rounded-full" id="cart-count">0</span>' +
    '</a>' +
    '</div>' +
    '</nav>' +
    '</header>';

  /* ----------------------------------------------------------------------
   * 2. CART DRAWER MARKUP (adapted from cart.html â€” same layout/logic)
   * -------------------------------------------------------------------- */
  var DRAWER_MARKUP = '' +
    '<!-- Cart Drawer -->' +
    '<div id="cart-drawer-overlay" class="fixed inset-0 z-[70] bg-black/40 backdrop-blur-sm opacity-0 pointer-events-none transition-opacity duration-400"></div>' +
    '<aside id="cart-drawer" class="fixed top-0 right-0 z-[80] h-full w-full max-w-md bg-white shadow-2xl translate-x-full transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col" aria-label="Shopping cart">' +
    '<div class="flex items-center justify-between px-6 py-5 border-b border-outline-variant/20 bg-surface">' +
    '<div>' +
    '<p class="font-label-caps text-label-caps text-primary uppercase tracking-widest mb-0.5">Your Cart</p>' +
    '<h2 class="font-headline-md text-headline-md text-on-surface leading-none">Shopping Cart</h2>' +
    '</div>' +
    '<div class="flex items-center gap-2">' +
    '<button id="cart-drawer-collapse" class="hidden sm:flex items-center gap-1.5 text-label-caps font-label-caps text-on-surface-variant hover:text-primary transition-colors uppercase tracking-widest px-3 py-2 rounded-full hover:bg-surface-container" aria-label="Collapse cart to drawer">' +
    '<span class="material-symbols-outlined text-[18px]">close_fullscreen</span>' +
    'Collapse' +
    '</button>' +
    '<button id="cart-drawer-fullview" class="hidden sm:flex items-center gap-1.5 text-label-caps font-label-caps text-on-surface-variant hover:text-primary transition-colors uppercase tracking-widest px-3 py-2 rounded-full hover:bg-surface-container" aria-label="Expand cart to full view">' +
    '<span class="material-symbols-outlined text-[18px]">open_in_full</span>' +
    'Full View' +
    '</button>' +
    '<button id="cart-drawer-close" class="w-10 h-10 flex items-center justify-center rounded-full hover:bg-surface-container transition-colors" aria-label="Close cart">' +
    '<span class="material-symbols-outlined text-on-surface">close</span>' +
    '</button>' +
    '</div>' +
    '</div>' +
    '<div class="flex-1 overflow-y-auto scroll-hide px-6 py-6" id="cart-drawer-content">' +
    '<!-- Free Shipping Tracker -->' +
    '<div class="mb-6">' +
    '<div class="flex justify-between text-label-caps font-label-caps mb-3">' +
    '<span class="text-on-surface-variant">FREE SHIPPING GOAL</span>' +
    '<span class="text-primary" id="shipping-left">PKR 350 AWAY</span>' +
    '</div>' +
    '<div class="h-1.5 w-full bg-surface-container rounded-full overflow-hidden">' +
    '<div class="h-full bg-primary custom-bezier w-[93%] transition-all duration-1000 shadow-[0_0_8px_rgba(107,56,212,0.4)]" id="shipping-progress"></div>' +
    '</div>' +
    '<p class="text-utility-badge font-utility-badge text-on-surface-variant mt-3 opacity-70">Spend PKR 5,000 for complimentary express shipping.</p>' +
    '</div>' +
    '<!-- Free Gift Tracker (hidden until free shipping is unlocked) -->' +
    '<div class="mb-6 hidden" id="gift-progress-wrapper">' +
    '<div class="flex justify-between text-label-caps font-label-caps mb-3">' +
    '<span class="text-on-surface-variant">FREE GIFT GOAL</span>' +
    '<span class="text-primary" id="gift-left">PKR 1,000 AWAY</span>' +
    '</div>' +
    '<div class="h-1.5 w-full bg-surface-container rounded-full overflow-hidden">' +
    '<div class="h-full bg-primary custom-bezier w-[0%] transition-all duration-1000 shadow-[0_0_8px_rgba(107,56,212,0.4)]" id="gift-progress"></div>' +
    '</div>' +
    '<p class="text-utility-badge font-utility-badge text-on-surface-variant mt-3 opacity-70">Spend PKR 6,000 to unlock a free mystery gift.</p>' +
    '</div>' +
    '<!-- Cart Items -->' +
    '<div class="space-y-0" id="cart-items-list">' +
    '<!-- Populated by JS from localStorage -->' +
    '</div>' +
    '<!-- Summary -->' +
    '<div class="mt-6 bg-surface p-6 rounded-xl border border-surface-dim shadow-sm">' +
    '<div class="space-y-4 pt-2">' +
    '<div class="flex justify-between font-body-md">' +
    '<span class="text-on-surface-variant">Subtotal</span>' +
    '<span class="text-on-surface" id="subtotal">PKR 4,650</span>' +
    '</div>' +
    '<div class="flex justify-between font-body-md">' +
    '<span class="text-on-surface-variant">Shipping</span>' +
    '<span class="text-on-surface" id="shipping-fee">PKR 250</span>' +
    '</div>' +
    '<div class="flex justify-between font-body-md">' +
    '<span class="text-on-surface-variant">Estimated Tax</span>' +
    '<span class="text-on-surface">PKR 0.00</span>' +
    '</div>' +
    '<div class="pt-4 border-t border-surface-dim flex justify-between items-baseline">' +
    '<span class="font-headline-md text-headline-md text-on-surface">Total</span>' +
    '<span class="font-display-hero text-[28px] text-on-surface tracking-tight" id="total-price">PKR 4,900</span>' +
    '</div>' +
    '</div>' +
    '<div id="drawer-trust-strip" class="my-4"></div>' +
    '<div class="mt-6 space-y-3">' +
    '<a href="' + BASE + 'checkout.html" class="discovery-btn discovery-btn-primary block w-full py-4 font-label-caps text-label-caps tracking-widest uppercase magnetic-button shadow-lg shadow-primary/20 text-center hover:bg-primary-container transition-colors">Proceed to Checkout</a>' +
    '<button id="cart-drawer-expand" class="discovery-btn discovery-btn-secondary block w-full py-4 font-label-caps text-label-caps tracking-widest uppercase hover:bg-surface-container-low transition-colors text-center flex items-center justify-center gap-2">' +
    '<span class="material-symbols-outlined text-[18px]">open_in_full</span>' +
    'Full View' +
    '</button>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '</aside>';

  /* ----------------------------------------------------------------------
   * 3. STYLES â€” scoped theme fallbacks so header+drawer render identically
   *    on every page regardless of that page's Tailwind config.
   * -------------------------------------------------------------------- */
  var STYLES = '' +
    '<style id="site-shell-styles">' +
    '.glass-nav { background: rgba(252,249,248,0.8); backdrop-filter: blur(20px); }' +
    '#site-header { transition: transform 0.4s cubic-bezier(0.22,1,0.36,1), opacity 0.4s ease; }' +
    '#site-header.header-hide, header.glass-nav.header-hide { transform: translateY(-110%); }' +
    '#site-header.header-dim { opacity: 0.55; }' +
    '#cart-drawer.expanded { max-width: none; width: 100%; }' +
    '#cart-drawer.expanded #cart-drawer-content { max-width: 1440px; margin: 0 auto; width: 100%; padding: 32px; }' +
    '#cart-drawer.expanded #cart-items-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 24px; }' +
    '#cart-drawer.expanded .drawer-full-only { display: block; }' +
    '#cart-drawer .drawer-full-only { display: none; }' +
    '#cart-drawer.expanded #cart-drawer-fullview { display: none; }' +
    '#cart-drawer:not(.expanded) #cart-drawer-collapse { display: none; }' +
    '#cart-drawer-collapse { display: none; }' +
    '#cart-drawer.expanded #cart-drawer-collapse { display: inline-flex; }' +
    '#cart-drawer { will-change: transform; }' +
    'body.cart-drawer-open { overflow: hidden; }' +
    '@keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }' +
    '.pause-on-hover:hover .animate-marquee { animation-play-state: paused; }' +
    '@keyframes slideUp { from { transform: translateY(10px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }' +
    '#cart-drawer .animate-slide-up { animation: slideUp 0.6s cubic-bezier(0.22,1,0.36,1) forwards; }' +
    '@keyframes revealExploreCol { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }' +
    '.reveal-explore-col { animation: revealExploreCol 0.5s cubic-bezier(0.4,0,0.2,1) forwards; }' +
    /* --- Header theme fallbacks (scoped to injected shell) --- */ +
    '#announcement-bar .font-label-md { font-family: \'Inter\', sans-serif; }' +
    '#announcement-bar .text-label-sm { font-size: 12px; line-height: 16px; font-weight: 500; }' +
    '#announcement-bar .animate-marquee { animation: marquee 30s linear infinite; display: flex; width: fit-content; }' +
    '#site-header .max-w-max-width { max-width: 1440px; margin-left: auto; margin-right: auto; }' +
    '#site-header .px-margin-desktop { padding-left: 64px; padding-right: 64px; }' +
    '#site-header .space-x-gutter > :not([hidden]) ~ :not([hidden]) { margin-left: 24px; }' +
    '#site-header .h-20 { height: 80px; }' +
    '#site-header .font-display-lg { font-family: \'Inter\', sans-serif; }' +
    '#site-header .text-display-lg { font-size: 64px; line-height: 72px; letter-spacing: -0.02em; font-weight: 700; }' +
    '#site-header .font-label-md { font-family: \'Inter\', sans-serif; }' +
    '#site-header .text-label-md { font-size: 14px; line-height: 20px; letter-spacing: 0.05em; font-weight: 600; }' +
    '#site-header .text-on-surface { color: #1c1b1b; }' +
    '#site-header .text-on-surface-variant { color: #494454; }' +
    '#site-header .text-primary { color: #6b38d4; }' +
    '#site-header .text-on-primary { color: #ffffff; }' +
    '#site-header .bg-primary { background-color: #6b38d4; }' +
    '#site-header .bg-white\\/80 { background-color: rgba(255,255,255,0.8); }' +
    '#site-header .border-outline-variant\\/10 { border-color: rgba(203,195,215,0.1); }' +
    '#site-header .material-symbols-outlined, #announcement-bar .material-symbols-outlined, #cart-drawer .material-symbols-outlined { font-family: \'Material Symbols Outlined\'; font-weight: normal; font-style: normal; display: inline-block; line-height: 1; letter-spacing: normal; text-transform: none; white-space: nowrap; word-wrap: normal; direction: ltr; -webkit-font-smoothing: antialiased; }' +
    /* --- Drawer theme fallbacks (scoped) --- */ +
    '#cart-drawer { font-family: \'Inter\', sans-serif; }' +
    '#cart-drawer .font-label-caps { font-family: \'Inter\', sans-serif; }' +
    '#cart-drawer .text-label-caps { font-size: 12px; line-height: 1; letter-spacing: 0.1em; font-weight: 700; }' +
    '#cart-drawer .font-headline-md { font-family: \'Inter\', sans-serif; }' +
    '#cart-drawer .text-headline-md { font-size: 24px; line-height: 1.3; font-weight: 600; }' +
    '#cart-drawer .font-body-md, #cart-drawer .font-body-lg { font-family: \'Inter\', sans-serif; }' +
    '#cart-drawer .text-body-md { font-size: 16px; line-height: 1.6; }' +
    '#cart-drawer .text-body-lg { font-size: 18px; line-height: 1.6; }' +
    '#cart-drawer .font-utility-badge { font-family: \'Inter\', sans-serif; }' +
    '#cart-drawer .text-utility-badge { font-size: 11px; line-height: 1; font-weight: 600; }' +
    '#cart-drawer .font-display-hero { font-family: \'Inter\', sans-serif; }' +
    '#cart-drawer .text-on-surface { color: #1c1b1b; }' +
    '#cart-drawer .text-on-surface-variant { color: #494454; }' +
    '#cart-drawer .text-primary { color: #6b38d4; }' +
    '#cart-drawer .text-error { color: #ba1a1a; }' +
    '#cart-drawer .bg-surface { background-color: #ffffff; }' +
    '#cart-drawer .bg-surface-container { background-color: #f0eded; }' +
    '#cart-drawer .bg-surface-container-low { background-color: #f6f3f2; }' +
    '#cart-drawer .bg-surface-container-high { background-color: #eae7e7; }' +
    '#cart-drawer .bg-primary { background-color: #6b38d4; }' +
    '#cart-drawer .text-green-600 { color: #16a34a; }' +
    '#cart-drawer .border-surface-dim { border-color: #dcd9d9; }' +
    '#cart-drawer .border-outline-variant\\/20 { border-color: rgba(203,195,215,0.2); }' +
    '#cart-drawer .border-outline-variant { border-color: #cbc3d7; }' +
    '#cart-drawer .scroll-hide::-webkit-scrollbar { display: none; }' +
    '#cart-drawer .scroll-hide { -ms-overflow-style: none; scrollbar-width: none; }' +
    '#cart-drawer .custom-bezier { transition-timing-function: cubic-bezier(0.22,1,0.36,1); }' +
    '#cart-drawer .magnetic-button { transition: transform 0.3s cubic-bezier(0.22,1,0.36,1); }' +
    '#cart-drawer .item-row { transition: all 0.5s cubic-bezier(0.22,1,0.36,1); }' +
    '#cart-drawer .item-row.removing { opacity: 0; transform: translateX(-20px); height: 0; padding: 0; margin: 0; overflow: hidden; }' +
    '</style>';

  /* ----------------------------------------------------------------------
   * 4. LOGIC
   * -------------------------------------------------------------------- */
  var lastScrollY = window.scrollY || 0;
  var ticking = false;
  var headerEl = null;
  var drawerEl = null;
  var overlayEl = null;
  // Snapshot of the drawer content markup at init, so we can restore it
  // (free shipping tracker + items list + summary) if it was replaced by
  // the empty-state view before a new item is added.
  var defaultDrawerContent = null;
  var CART_STORAGE_KEY = 'discovery_cart';

  function getDocHeight() {
    return Math.max(
      document.body.scrollHeight, document.documentElement.scrollHeight,
      document.body.offsetHeight, document.documentElement.offsetHeight,
      document.body.clientHeight, document.documentElement.clientHeight
    );
  }

  function handleScroll() {
    var scrollY = window.scrollY || 0;
    var maxScroll = getDocHeight() - window.innerHeight;
    var nearBottom = maxScroll > 0 && scrollY >= maxScroll - 60;

    if (headerEl) {
      if (scrollY > lastScrollY && scrollY > 120) {
        headerEl.classList.add('header-hide');
      } else {
        headerEl.classList.remove('header-hide');
      }
      // Slightly lower opacity at the end/bottom of scroll.
      headerEl.classList.toggle('header-dim', nearBottom);
    }

    lastScrollY = scrollY;
    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      window.requestAnimationFrame(handleScroll);
      ticking = true;
    }
  }

  /* ----- LocalStorage Cart Persistence ----- */
  function getCartStorage() {
    try {
      var cart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
      // Ensure each item has a 'qty' property
      return cart.map(function(item) {
        return { ...item, qty: item.qty || 1 };
      });
    } catch (e) {
      console.error('[site-shell] Error parsing cart from localStorage', e);
      return [];
    }
  }

  function saveCartStorage(cart) {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }

  /* ----- Render Cart from Storage ----- */
  function renderCartFromStorage() {
    if (!drawerEl) return;

    var cart = getCartStorage();
    var content = drawerEl.querySelector('#cart-drawer-content');
    if (!content) return;

    // If the drawer is currently showing the empty-state markup but the cart
    // now has items, restore the full template FIRST. The empty-state render
    // REPLACES the template (including #cart-items-list + summary), so if we
    // queried #cart-items-list before restoring, it would return null and the
    // render would bail out â€” leaving the empty state stuck until refresh.
    // This function is the single owner of empty vs populated drawer state.
    if (cart.length > 0 && content.querySelector('#empty-state') && defaultDrawerContent) {
      console.log('[site-shell] renderCartFromStorage: Restoring defaultDrawerContent.');
      content.innerHTML = defaultDrawerContent;
    }

    var itemsList = drawerEl.querySelector('#cart-items-list');
    if (!itemsList) {
      console.warn('[site-shell] renderCartFromStorage: Missing #cart-items-list container after restore. Returning.');
      return;
    }

    // Clear existing items in DOM
    itemsList.innerHTML = '';

    if (cart.length === 0) {
      console.log('[site-shell] renderCartFromStorage: Cart is empty, rendering empty state.');
      content.innerHTML = '' +
        '<div class="flex flex-col items-center justify-center text-center py-20 animate-slide-up" id="empty-state">' +
        '<div class="w-24 h-24 bg-surface-container rounded-full flex items-center justify-center mb-6">' +
        '<span class="material-symbols-outlined text-[48px] text-surface-dim">shopping_cart_off</span>' +
        '</div>' +
        '<h2 class="font-headline-md text-headline-md mb-2">Your Cart is Empty</h2>' +
        '<p class="font-body-md text-body-md text-on-surface-variant mb-8 max-w-sm">Discover something you\'ll love from our latest exclusive drops and limited editions.</p>' +
        '<a href="' + BASE + 'new-arrivals.html" class="px-8 py-4 bg-primary text-on-primary rounded-lg font-label-caps text-label-caps tracking-widest uppercase magnetic-button">Start Exploring</a>' +
        '</div>';
    } else {
      cart.forEach(function (item) {
        var name = escapeHtmlText(item.name) || 'Product';
        var priceText = item.priceText || (
          item.price != null
            ? 'PKR ' + Number(item.price).toLocaleString('en-PK')
            : 'PKR 0'
        );
        var imgUrl = escapeAttrValue(item.image || '');
        var subLabel = escapeHtmlText(item.subcategory_name || 'Product');

        var itemHTML = '' +
          '<div class="item-row flex flex-col md:flex-row gap-4 py-6 border-b border-surface-dim group">' +
          '<div class="w-full md:w-24 aspect-[4/5] bg-surface-container-low rounded-lg overflow-hidden flex-shrink-0 relative">' +
          '<img class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 custom-bezier" src="' + imgUrl + '" alt="' + name + '">' +
          '</div>' +
          '<div class="flex flex-col flex-grow justify-between py-1">' +
          '<div class="flex justify-between items-start">' +
          '<div>' +
          '<h3 class="font-headline-md text-headline-md text-on-surface mb-1">' + name + '</h3>' +
          '<p class="text-on-surface-variant font-body-md">' + subLabel + '</p>' +
          '</div>' +
          '<p class="font-headline-md text-headline-md text-on-surface">' + priceText + '</p>' +
          '</div>' +
          '<div class="flex flex-wrap items-center justify-between mt-4 gap-3">' +
          '<div class="flex items-center bg-surface-container-high rounded-full px-2 py-1">' +
          '<button class="w-8 h-8 flex items-center justify-center hover:text-primary transition-colors" data-sku="' + escapeAttrValue(item.sku) + '" onclick="window.DiscoveryShell.updateQty(this, -1)">' +
          '<span class="material-symbols-outlined text-[18px]">remove</span>' +
          '</button>' +
          '<span class="w-8 text-center font-bold text-body-md qty-val">' + item.qty + '</span>' +
          '<button class="w-8 h-8 flex items-center justify-center hover:text-primary transition-colors" data-sku="' + escapeAttrValue(item.sku) + '" onclick="window.DiscoveryShell.updateQty(this, 1)">' +
          '<span class="material-symbols-outlined text-[18px]">add</span>' +
          '</button>' +
          '</div>' +
          '<div class="flex items-center gap-4">' +
          '<button class="flex items-center gap-1.5 text-label-caps font-label-caps text-error hover:opacity-70 transition-opacity uppercase tracking-widest" data-sku="' + escapeAttrValue(item.sku) + '" onclick="window.DiscoveryShell.removeItem(this)">' +
          '<span class="material-symbols-outlined text-[18px]">delete</span>' +
          'Remove' +
          '</button>' +
          '</div>' +
          '</div>' +
          '</div>' +
          '</div>';
        itemsList.insertAdjacentHTML('beforeend', itemHTML);
      });
    }
    updateTotals();
    updateCartCount();

    // Render trust strip in drawer
    if (window.DiscoveryTrust && typeof window.DiscoveryTrust.renderStrip === 'function') {
      window.DiscoveryTrust.renderStrip('#drawer-trust-strip');
    }
  }

  /* ----- Drawer API ----- */
  function openDrawer() {
    if (!drawerEl || !overlayEl) return;
    drawerEl.classList.remove('translate-x-full');
    overlayEl.classList.remove('opacity-0', 'pointer-events-none');
    document.body.classList.add('cart-drawer-open');
    renderCartFromStorage(); // Render current cart from storage when opening
  }

  function closeDrawer() {
    if (!drawerEl || !overlayEl) return;
    drawerEl.classList.add('translate-x-full');
    drawerEl.classList.remove('expanded');
    overlayEl.classList.add('opacity-0', 'pointer-events-none');
    document.body.classList.remove('cart-drawer-open');
  }

  var countInitialized = false;
  function updateCartCount() {
    var cart = getCartStorage();
    var count = cart.reduce(function(sum, item) { return sum + item.qty; }, 0);
    var badge = document.getElementById('cart-count');
    if (badge) {
      var prev = parseInt(badge.textContent, 10) || 0;
      badge.textContent = count;
      // Bump only on a real increase after first paint (avoids a bump on load).
      if (countInitialized && count > prev) {
        badge.classList.remove('animate-cart-bump');
        void badge.offsetWidth;
        badge.classList.add('animate-cart-bump');
        setTimeout(function() { badge.classList.remove('animate-cart-bump'); }, 300);
      }
    }
    countInitialized = true;
  }

  /* ----- Cart item logic ----- */
  function updateQty(btn, delta) {
    var sku = btn.getAttribute('data-sku');
    if (!sku) return;
    
    var cart = getCartStorage();
    var itemIndex = cart.findIndex(function(item) { return item.sku === sku; });

    if (itemIndex > -1) {
      cart[itemIndex].qty += delta;
      if (cart[itemIndex].qty <= 0) {
        cart.splice(itemIndex, 1); // Remove if quantity is 0 or less
      }
      saveCartStorage(cart);
      renderCartFromStorage(); // Re-render the entire cart
    }
  }

  function removeItem(btn) {
    var sku = btn.getAttribute('data-sku');
    if (!sku) return;
    
    var cart = getCartStorage();
    var itemIndex = cart.findIndex(function(item) { return item.sku === sku; });

    if (itemIndex > -1) {
      cart.splice(itemIndex, 1);
      saveCartStorage(cart);
      renderCartFromStorage(); // Re-render the entire cart
    }
  }

  /* ----------------------------------------------------------------------
   * SHARED CART MATH (single source of truth â€” cart drawer AND checkout)
   * -------------------------------------------------------------------- */
  function computeTotals(cart, shippingTier) {
    cart = cart || [];
    var subtotal = cart.reduce(function(sum, item) {
      var price = item.price != null ? item.price : parseFloat((item.priceText || '').replace('PKR ', '').replace(',', '')) || 0;
      return sum + (price * (item.qty || 1));
    }, 0);

    // Single source of truth for all cart math (CART.md sections 2-4).
    var FREE_SHIPPING_THRESHOLD = 5000;
    var FREE_GIFT_THRESHOLD = 6000;
    var SHIPPING_FEE = 250;
    var EXPRESS_FEE = 600;

    // Tier-aware shipping: Express is NEVER free per business rule.
    var shipping;
    if (shippingTier === 'Express') {
      shipping = EXPRESS_FEE;
    } else {
      shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
    }
    var total = subtotal + shipping;

    return {
      subtotal: subtotal,
      shipping: shipping,
      total: total,
      FREE_SHIPPING_THRESHOLD: FREE_SHIPPING_THRESHOLD,
      FREE_GIFT_THRESHOLD: FREE_GIFT_THRESHOLD,
      SHIPPING_FEE: SHIPPING_FEE,
      EXPRESS_FEE: EXPRESS_FEE
    };
  }

  function updateTotals() {
    if (!drawerEl) return;
    var cart = getCartStorage();
    var totals = computeTotals(cart);
    var subtotal = totals.subtotal;
    var shipping = totals.shipping;
    var total = totals.total;
    var FREE_SHIPPING_THRESHOLD = totals.FREE_SHIPPING_THRESHOLD;
    var FREE_GIFT_THRESHOLD = totals.FREE_GIFT_THRESHOLD;
    var SHIPPING_FEE = totals.SHIPPING_FEE;

    animateNumber(drawerEl.querySelector('#subtotal'), subtotal, 'PKR ');
    animateNumber(drawerEl.querySelector('#total-price'), total, 'PKR ');

    // --- Shipping fee line item (must never contradict the progress bar) ---
    var shippingFeeEl = drawerEl.querySelector('#shipping-fee');
    if (shippingFeeEl) {
      if (subtotal >= FREE_SHIPPING_THRESHOLD) {
        shippingFeeEl.innerText = 'FREE';
        shippingFeeEl.classList.add('text-green-600');
      } else {
        shippingFeeEl.innerText = 'PKR ' + SHIPPING_FEE;
        shippingFeeEl.classList.remove('text-green-600');
      }
    }

    // --- Free shipping progress bar ---
    var threshold = FREE_SHIPPING_THRESHOLD;
    var progress = Math.min(100, (subtotal / threshold) * 100);
    var progressBar = drawerEl.querySelector('#shipping-progress');
    if (progressBar) progressBar.style.width = progress + '%';

    var shippingLeft = drawerEl.querySelector('#shipping-left');
    if (shippingLeft) {
      if (subtotal >= threshold) {
        shippingLeft.innerText = 'FREE SHIPPING UNLOCKED';
        shippingLeft.classList.remove('text-primary');
        shippingLeft.classList.add('text-green-600');
      } else {
        shippingLeft.innerText = 'PKR ' + (threshold - subtotal).toLocaleString() + ' AWAY';
        shippingLeft.classList.remove('text-green-600');
        shippingLeft.classList.add('text-primary');
      }
    }

    // --- Free mystery gift progress bar (visible only after free shipping) ---
    var giftWrapper = drawerEl.querySelector('#gift-progress-wrapper');
    var giftProgressBar = drawerEl.querySelector('#gift-progress');
    var giftLeft = drawerEl.querySelector('#gift-left');
    if (giftWrapper) {
      if (subtotal >= FREE_SHIPPING_THRESHOLD) {
        giftWrapper.classList.remove('hidden');
        // Clamp 0-100 per CART.md: ((subtotal - 5000) / 1000) * 100.
        var giftProgress = Math.min(100, Math.max(0,
          ((subtotal - FREE_SHIPPING_THRESHOLD) / (FREE_GIFT_THRESHOLD - FREE_SHIPPING_THRESHOLD)) * 100
        ));
        if (giftProgressBar) giftProgressBar.style.width = giftProgress + '%';
        if (giftLeft) {
          if (subtotal >= FREE_GIFT_THRESHOLD) {
            giftLeft.innerText = 'FREE GIFT UNLOCKED!';
            giftLeft.classList.remove('text-primary');
            giftLeft.classList.add('text-green-600');
          } else {
            giftLeft.innerText = 'PKR ' + (FREE_GIFT_THRESHOLD - subtotal).toLocaleString() + ' AWAY';
            giftLeft.classList.remove('text-green-600');
            giftLeft.classList.add('text-primary');
          }
        }
      } else {
        giftWrapper.classList.add('hidden');
        if (giftProgressBar) giftProgressBar.style.width = '0%';
      }
    }
  }

  function animateNumber(element, endValue, prefix) {
    if (!element) return;
    prefix = prefix || '';
    var startValue = parseInt(element.innerText.replace(prefix, '').replace(',', ''), 10) || 0;
    var duration = 800;
    var startTime = null;

    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      var progress = Math.min((timestamp - startTime) / duration, 1);
      var current = Math.floor(progress * (endValue - startValue) + startValue);
      element.innerText = prefix + current.toLocaleString();
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    }
    window.requestAnimationFrame(step);
  }

  /* ----- Screen-reader live region (visual feature is purely cosmetic) ----- */
  function getLiveRegion() {
    var region = document.getElementById('cart-live-region');
    if (!region) {
      region = document.createElement('div');
      region.id = 'cart-live-region';
      region.setAttribute('aria-live', 'polite');
      region.setAttribute('role', 'status');
      region.style.position = 'absolute';
      region.style.width = '1px';
      region.style.height = '1px';
      region.style.margin = '-1px';
      region.style.padding = '0';
      region.style.overflow = 'hidden';
      region.style.clip = 'rect(0 0 0 0)';
      region.style.whiteSpace = 'nowrap';
      region.style.border = '0';
      document.body.appendChild(region);
    }
    return region;
  }

  function announce(message) {
    var region = getLiveRegion();
    // Clear first so repeat announcements are reliably read.
    region.textContent = '';
    setTimeout(function() { region.textContent = message; }, 50);
  }

  /* ----- Escaping helpers (used by shared add-to-cart) ----- */
  function escapeHtmlText(value) {
    var map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) { return map[ch]; });
  }

  function escapeAttrValue(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /* ----- Shared Add-to-Cart (single source of truth) -----
   * Both the product detail page (product-detail.js) and the category
   * page hover overlay (category-products.js) call this SAME function.
   * It updates localStorage first, then re-renders the drawer UI.
   * -------------------------------------------------------------- */
  function addItemToCart(item, qty, triggerBtn) {
    if (!item || !item.sku) return false;
    qty = Math.max(1, parseInt(qty, 10) || 1);

    var cart = getCartStorage();
    var existingIndex = cart.findIndex(function(i) { return i.sku === item.sku; });

    if (existingIndex > -1) {
      cart[existingIndex].qty += qty;
    } else {
      cart.push({
        sku: item.sku,
        name: item.name,
        price: item.price,
        priceText: item.priceText,
        image: item.image,
        subcategory_name: item.subcategory_name,
        qty: qty
      });
    }

    saveCartStorage(cart);
    
    renderCartFromStorage();
    openDrawer();

    var addBtn = triggerBtn || (
      (document.activeElement instanceof Element &&
       (document.activeElement.hasAttribute('data-add-to-cart') ||
        document.activeElement.textContent.trim() === 'Add to Cart'))
        ? document.activeElement : null
    );

    if (addBtn) {
      // Cancel any in-flight staged sequence so rapid clicks restart cleanly.
      if (addBtn._addToCartSeq) {
        clearTimeout(addBtn._addToCartSeq.step);
        clearTimeout(addBtn._addToCartSeq.reset);
      }

      // Capture the true original label only once (never the transient states).
      if (!addBtn._originalHTML) addBtn._originalHTML = addBtn.innerHTML;
      var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var seq = { step: null, reset: null };
      addBtn._addToCartSeq = seq;

      // Staged label: "Adding..." briefly, then "Added" with check for ~1.5s.
      addBtn.innerHTML = 'Adding\u2026';

      if (!reducedMotion) {
        addBtn.classList.add('animate-cart-click');
        setTimeout(function() { addBtn.classList.remove('animate-cart-click'); }, 200);
      }

      seq.step = setTimeout(function() {
        addBtn.innerHTML = '\u2713 Added';
        announce('Added to cart');
        seq.reset = setTimeout(function() {
          addBtn.innerHTML = addBtn._originalHTML;
          addBtn._addToCartSeq = null;
        }, 1500);
      }, 300);
    }

    var cartIcon = document.querySelector('#cart-icon .material-symbols-outlined');
    if (cartIcon && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      cartIcon.classList.add('animate-cart-pulse');
      setTimeout(function() { cartIcon.classList.remove('animate-cart-pulse'); }, 200);
    }

    return true;
  }

  /* ----- Init ----- */
  function init() {
    // Inject styles once.
    if (!document.getElementById('site-shell-styles')) {
      document.head.insertAdjacentHTML('beforeend', STYLES);
    }

    // Inject the cart drawer + overlay once (shared across all pages).
    // This was previously missing â€” the drawer markup existed as a string
    // but was never added to the DOM, so openDrawer() had no elements to
    // animate and the cart icon appeared to do nothing.
    if (!document.getElementById('cart-drawer')) {
      document.body.insertAdjacentHTML('beforeend', DRAWER_MARKUP);
    }

    var body = document.body;
    if (!body) return;

    // Detect a native shell (index.html already has announcement + header).
    var hasNativeShell = !!document.querySelector('#announcement-bar, header.glass-nav, #site-header');

    if (!hasNativeShell) {
      // In-flow spacer (80px = header height) so page content clears the
      // fixed header. Announcement bar (in-flow, ~36px) comes first.
      var spacer = document.createElement('div');
      spacer.id = 'shell-spacer';
      spacer.setAttribute('aria-hidden', 'true');
      spacer.style.height = IS_HOME ? '116px' : '80px';
      body.insertAdjacentHTML('afterbegin', HEADER_MARKUP);
      body.insertBefore(spacer, body.firstChild.nextSibling);
    }

    headerEl = document.getElementById('site-header') || document.querySelector('header.glass-nav');
    drawerEl = document.getElementById('cart-drawer');
    overlayEl = document.getElementById('cart-drawer-overlay');

    // Snapshot the drawer content template from the original markup string.
    // We do this by parsing the DRAWER_MARKUP into a temporary element to
    // ensure we capture the clean template, not a potentially dirty DOM state
    // (like an existing empty-state render).
    var temp = document.createElement('div');
    temp.innerHTML = DRAWER_MARKUP;
    var templateContent = temp.querySelector('#cart-drawer-content');
    if (templateContent) {
      defaultDrawerContent = templateContent.innerHTML;
    }

    // Drawer wiring â€” bind the header cart icon (injected or native).
    // Any link pointing to cart.html (with or without id="cart-icon")
    // should open the drawer instead of navigating.
    var cartIconEl =
      document.getElementById('cart-icon') ||
      (headerEl
        ? headerEl.querySelector('a[href="' + BASE + 'cart.html"], a[href="cart.html"], [data-open-cart]')
        : null);
    if (cartIconEl) {
      cartIconEl.addEventListener('click', function (e) {
        e.preventDefault();
        openDrawer();
      });
    }

    
    // Inject header logo script
    if (!document.getElementById('header-logo-script')) {
      var script = document.createElement('script');
      script.id = 'header-logo-script';
      script.src = BASE + 'js/header-logo.js';
      script.defer = true;
      document.head.appendChild(script);
    }
    // Try to render the Explore menu dynamically from Supabase.
    // This will replace the hardcoded subcategories with DB-driven content.
    if (window.discoverySupabase && typeof renderExploreMenuFromDB === 'function') {
      renderExploreMenuFromDB();
    }

    // Toggle logic for click-based accordion
    var toggle = document.getElementById('explore-toggle');
    var panel = document.getElementById('explore-accordion-panel');
    var chevron = document.querySelector('[data-explore-chevron]');
    if (toggle && panel) {
      toggle.addEventListener('click', function (e) {
        e.stopPropagation();
        var isOpen = !panel.classList.contains('hidden');
        panel.classList.toggle('hidden', isOpen);
        panel.classList.toggle('opacity-0', isOpen);
        panel.classList.toggle('invisible', isOpen);
        toggle.setAttribute('aria-expanded', !isOpen);
        if (chevron) chevron.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(180deg)';
      });
      document.addEventListener('click', function (e) {
        if (!panel.contains(e.target) && !toggle.contains(e.target)) {
          panel.classList.add('hidden', 'opacity-0', 'invisible');
          toggle.setAttribute('aria-expanded', 'false');
          if (chevron) chevron.style.transform = 'rotate(0deg)';
        }
      });
    }

    var closeBtn = document.getElementById('cart-drawer-close');
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if (overlayEl) overlayEl.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeDrawer();
    });

    // Full View expand/collapse (no page navigation â€” same drawer expands).
    var expandBtn = document.getElementById('cart-drawer-expand');
    var fullViewBtn = document.getElementById('cart-drawer-fullview');
    var collapseBtn = document.getElementById('cart-drawer-collapse');
    function expandDrawer() {
      if (!drawerEl) return;
      drawerEl.classList.add('expanded');
    }
    function collapseDrawer() {
      if (!drawerEl) return;
      drawerEl.classList.remove('expanded');
    }
    if (expandBtn) expandBtn.addEventListener('click', expandDrawer);
    if (fullViewBtn) fullViewBtn.addEventListener('click', expandDrawer);
    if (collapseBtn) collapseBtn.addEventListener('click', collapseDrawer);

    // Header scroll behavior (home page reference).
    if (headerEl) {
      window.addEventListener('scroll', onScroll, { passive: true });
      handleScroll();
    }

    // Magnetic button micro-interaction (from cart.html).
    document.querySelectorAll('#cart-drawer .magnetic-button').forEach(function (btn) {
      btn.addEventListener('mousemove', function (e) {
        var rect = btn.getBoundingClientRect();
        var x = e.clientX - rect.left - rect.width / 2;
        var y = e.clientY - rect.top - rect.height / 2;
        btn.style.transform = 'translate(' + (x * 0.15) + 'px, ' + (y * 0.1) + 'px) scale(1.02)';
      });
      btn.addEventListener('mouseleave', function () {
        btn.style.transform = 'translate(0, 0) scale(1)';
      });
    });

    // Public API.
    window.DiscoveryShell = {
      addItemToCart: addItemToCart,
      openDrawer: openDrawer,
      closeDrawer: closeDrawer,
      updateQty: updateQty,
      removeItem: removeItem,
      updateTotals: updateTotals,
      updateCartCount: updateCartCount,
      computeTotals: computeTotals
    };

    // Init totals/count.
    updateTotals();
    updateCartCount();


    

    try {
      if (window.DiscoveryWishlist && typeof window.DiscoveryWishlist.updateAllWishlistVisuals === 'function') {
        window.DiscoveryWishlist.updateAllWishlistVisuals();
      }
    } catch (e) {
      console.error('Error updating wishlist badge:', e);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();


