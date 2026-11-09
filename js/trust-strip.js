(function () {
  'use strict';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Inline SVG Icons matching 2px stroke geometric minimalism (DESIGN.md)
  var ICONS = {
    authentic: '<svg class="w-4 h-4 text-primary flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>',
    shipping: '<svg class="w-4 h-4 text-primary flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 102 0 1 1 0 00-2 0zm-7 0a1 1 0 102 0 1 1 0 00-2 0z" /></svg>',
    returns: '<svg class="w-4 h-4 text-primary flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>',
    whatsapp: '<svg class="w-4 h-4 text-emerald-600 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-1.149 4.197 4.292-1.126z"/></svg>'
  };

  function createTrustStripHTML(opts) {
    opts = opts || {};
    var config = window.DiscoveryConfig || {};
    var isPlaceholder = config.isPlaceholder || function () { return true; };

    var itemsHTML = [];

    // (a) 100% authentic products
    itemsHTML.push(
      '<div class="flex items-center gap-2 text-xs font-medium text-on-surface">' +
        ICONS.authentic +
        '<span>100% authentic products</span>' +
      '</div>'
    );

    // (b) Delivery range from config
    if (!isPlaceholder(config.DELIVERY_RANGE_TEXT)) {
      itemsHTML.push(
        '<div class="flex items-center gap-2 text-xs font-medium text-on-surface">' +
          ICONS.shipping +
          '<span>Delivery: ' + escapeHtml(config.DELIVERY_RANGE_TEXT) + '</span>' +
        '</div>'
      );
    }

    // (c) Return policy summary from config with link to RETURN_POLICY_URL
    if (!isPlaceholder(config.RETURN_POLICY_SUMMARY)) {
      var url = config.RETURN_POLICY_URL || '#';
      itemsHTML.push(
        '<div class="flex items-center gap-2 text-xs font-medium text-on-surface">' +
          ICONS.returns +
          '<a href="' + escapeHtml(url) + '" class="hover:text-primary transition-colors underline decoration-primary/30 underline-offset-2">' +
            escapeHtml(config.RETURN_POLICY_SUMMARY) +
          '</a>' +
        '</div>'
      );
    }

    // (d) Chat on WhatsApp link (when WHATSAPP_NUMBER is not a placeholder)
    if (config.isWhatsAppValid && config.isWhatsAppValid()) {
      var prodDetail = '';
      if (opts.productName || opts.sku) {
        if (opts.productName && opts.sku) {
          prodDetail = ' ' + opts.productName + ' (' + opts.sku + ')';
        } else {
          prodDetail = ' ' + (opts.productName || opts.sku);
        }
      }
      var msgText = 'Hi Discovery, I have a question about' + prodDetail;
      var waUrl = 'https://wa.me/' + encodeURIComponent(config.WHATSAPP_NUMBER) + '?text=' + encodeURIComponent(msgText);

      itemsHTML.push(
        '<div class="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">' +
          ICONS.whatsapp +
          '<a href="' + escapeHtml(waUrl) + '" target="_blank" rel="noopener noreferrer" class="hover:underline font-semibold flex items-center gap-1 transition-colors">' +
            'Chat on WhatsApp' +
          '</a>' +
        '</div>'
      );
    }

    if (itemsHTML.length === 0) return '';

    var respectsReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var fadeInClass = respectsReducedMotion ? '' : 'animate-fade-in';

    return '' +
      '<div class="discovery-trust-strip bg-surface-container-low/80 border border-outline-variant/30 rounded-xl p-3.5 my-4 transition-all duration-500 ease-out ' + fadeInClass + '">' +
        '<div class="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 md:gap-4 flex-wrap">' +
          itemsHTML.join('<span class="hidden md:block w-px h-3.5 bg-outline-variant/40"></span>') +
        '</div>' +
      '</div>';
  }

  function renderStrip(target, opts) {
    var container = typeof target === 'string' ? document.querySelector(target) : target;
    if (!container) return;
    container.innerHTML = createTrustStripHTML(opts);
  }

  window.DiscoveryTrust = {
    createHTML: createTrustStripHTML,
    renderStrip: renderStrip
  };
})();
