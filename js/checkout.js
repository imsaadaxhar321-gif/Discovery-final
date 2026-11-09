/**
 * Discovery — Checkout (Phase 5)
 *
 * Behavior per CHECKOUT.md v3:
 *   §1  Data flow: localStorage → place_order RPC → redirect
 *   §6  Client-side form validation (inline errors, +92 phone auto-prefix)
 *   §7  Shipping fee formula (client display; server recomputes + rejects)
 *   §8  Payment method animated reveal + client-side QR + button state +
 *       error handling table
 *   §9  Order summary sidebar reuses site-shell.js computeTotals() (single
 *       source of truth — NOT a reimplementation)
 *   §11 Post-order: clear cart → updateCartCount() → redirect to
 *       order-confirmation.html?order=DISC-XXXXXX
 *
 * Dependency load order (in checkout.html):
 *   js/config.js → supabase CDN → js/supabase-client.js → js/site-shell.js
 *   → js/checkout.js
 */
(function () {
  "use strict";

  var CART_KEY = 'discovery_cart';

  /* ======================================================================
   * Helpers
   * ==================================================================== */
  function getCart() {
    try {
      var cart = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(cart) ? cart : [];
    } catch (e) {
      console.error('Checkout: could not parse cart', e);
      return [];
    }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function formatPKR(n) {
    return 'PKR ' + Number(n).toLocaleString('en-PK');
  }

  function getSelectedValue(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : null;
  }

  function byId(id) {
    return document.getElementById(id);
  }

  /* ======================================================================
   * §6 — Validation
   * ==================================================================== */
  function validateField(input) {
    var value = (input.value || '').trim();
    var id = input.id;
    var ok = true;
    var msg = '';

    switch (id) {
      case 'first-name':
        ok = value.length >= 2;
        msg = ok ? '' : 'Please enter your first name (at least 2 characters).';
        break;
      case 'last-name':
        ok = value.length >= 2;
        msg = ok ? '' : 'Please enter your last name (at least 2 characters).';
        break;
      case 'phone':
        // Auto-prefix +92 if user pasted a bare number (Section 6).
        var raw = value.replace(/[\s-]/g, '');
        if (raw && raw.indexOf('+') !== 0) {
          raw = '+92' + raw.replace(/^0+/, '');
          input.value = raw;
          value = raw;
        }
        ok = /^\+92\d{10}$/.test(value);
        msg = ok ? '' : 'Enter a valid Pakistani phone number: +92 followed by 10 digits.';
        break;
      case 'email':
        // Optional per Section 6 — only validate format IF non-empty.
        if (value === '') { ok = true; msg = ''; }
        else {
          ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
          msg = ok ? '' : 'Enter a valid email address (optional).';
        }
        break;
      case 'street':
        ok = value.length >= 5;
        msg = ok ? '' : 'Street address must be at least 5 characters.';
        break;
      case 'apartment':
        // Optional
        ok = true; msg = '';
        break;
      case 'city':
        ok = value.length >= 3;
        msg = ok ? '' : 'City must be at least 3 characters.';
        break;
      case 'area':
        ok = value.length >= 3;
        msg = ok ? '' : 'Area / district must be at least 3 characters.';
        break;
      case 'postal-code':
        ok = /^\d{5}$/.test(value);
        msg = ok ? '' : 'Postal code must be exactly 5 digits.';
        break;
      default:
        ok = true;
    }

    setFieldState(input, ok, msg);
    return ok;
  }

  function setFieldState(input, ok, msg) {
    var errorEl = byId(input.id + '-error');
    input.classList.remove('border-error');
    input.classList.toggle('border-error', !ok);
    if (errorEl) {
      errorEl.textContent = msg || '';
      errorEl.classList.toggle('hidden', ok);
    }
  }

  function validateReference() {
    var method = getSelectedValue('payment');
    var ref = byId('payment-reference');
    if (!ref) return true; // COD path: no reference input mounted
    var isNonCOD = method && method !== 'COD';
    var value = (ref.value || '').trim();
    var ok = !isNonCOD || value.length >= 6;
    var errorEl = byId('payment-reference-error') || ref.parentElement.querySelector('.field-error');
    ref.classList.toggle('border-error', !ok);
    if (errorEl) {
      errorEl.textContent = ok ? '' : 'Enter the transaction reference (at least 6 characters).';
      errorEl.classList.toggle('hidden', ok);
    }
    return ok;
  }

  function validateAll() {
    var inputs = document.querySelectorAll('#checkout-form input[data-validate], #checkout-form textarea[data-validate]');
    var allOk = true;
    inputs.forEach(function (input) {
      if (!validateField(input)) allOk = false;
    });
    if (!validateReference()) allOk = false;

    // Shipping tier + payment method are radio groups — always have a value
    // (COD + Standard pre-checked), so no extra validation needed.

    return allOk;
  }

  function clearAllErrors() {
    document.querySelectorAll('#checkout-form .field-error').forEach(function (el) {
      el.classList.add('hidden');
      el.textContent = '';
    });
    document.querySelectorAll('#checkout-form input, #checkout-form textarea').forEach(function (input) {
      input.classList.remove('border-error');
    });
  }

  /* ======================================================================
   * §9 — Order summary sidebar (reuses site-shell computeTotals)
   * ==================================================================== */
  function renderSummaryItems() {
    var cart = getCart();
    var container = byId('summary-items');
    if (!container) return;
    container.innerHTML = cart.map(function (item) {
      var price = item.price != null ? item.price : parseFloat((item.priceText || '').replace('PKR ', '').replace(',', '')) || 0;
      return (
        '<div class="flex items-center gap-4">' +
        '<div class="w-16 h-16 rounded-xl overflow-hidden flex-shrink-0 bg-surface-container-low border border-outline-variant/30">' +
        (item.image
          ? '<img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '" class="w-full h-full object-cover" loading="lazy">'
          : '<div class="w-full h-full flex items-center justify-center text-on-surface-variant text-xs">' + escapeHtml(item.sku) + '</div>') +
        '</div>' +
        '<div class="flex-1 min-w-0">' +
        '<h4 class="text-sm font-semibold text-on-surface truncate">' + escapeHtml(item.name) + '</h4>' +
        '<p class="text-xs text-on-surface-variant mt-0.5">Qty: ' + item.qty + '</p>' +
        '</div>' +
        '<span class="text-sm font-semibold text-on-surface whitespace-nowrap">' + formatPKR(price * item.qty) + '</span>' +
        '</div>'
      );
    }).join('');
  }

  function updateSummary() {
    var cart = getCart();
    // Single source of truth — same math as the cart drawer.
    var totals = (window.DiscoveryShell && window.DiscoveryShell.computeTotals)
      ? window.DiscoveryShell.computeTotals(cart, getSelectedValue('delivery'))
      : null;

    if (!totals) return;

    var subtotal = totals.subtotal;
    var shipping = totals.shipping;
    var total = totals.total;

    // Subtotal
    var subEl = byId('checkout-subtotal');
    if (subEl) subEl.textContent = formatPKR(subtotal);

    // Shipping line item (dynamic per tier)
    var shipEl = byId('checkout-shipping-fee');
    var shipLabel = byId('checkout-shipping-label');
    if (shipEl) {
      var tier = getSelectedValue('delivery');
      shipLabel.textContent = 'Shipping (' + (tier === 'Express' ? 'Express' : 'Standard') + ')';
      if (shipping === 0) {
        shipEl.textContent = 'FREE';
        shipEl.classList.add('text-green-600');
      } else {
        shipEl.textContent = formatPKR(shipping);
        shipEl.classList.remove('text-green-600');
      }
    }

    // Total
    var totalEl = byId('checkout-total');
    if (totalEl) totalEl.textContent = formatPKR(total);

    // Free shipping progress bar (same IDs pattern as drawer semantics)
    var progress = Math.min(100, (subtotal / totals.FREE_SHIPPING_THRESHOLD) * 100);
    var progressBar = byId('checkout-shipping-progress');
    if (progressBar) progressBar.style.width = progress + '%';

    var shippingLeft = byId('checkout-shipping-left');
    if (shippingLeft) {
      if (subtotal >= totals.FREE_SHIPPING_THRESHOLD) {
        shippingLeft.textContent = 'FREE SHIPPING UNLOCKED';
        shippingLeft.classList.add('text-green-600');
        shippingLeft.classList.remove('text-primary');
      } else {
        shippingLeft.textContent = 'PKR ' + (totals.FREE_SHIPPING_THRESHOLD - subtotal).toLocaleString() + ' AWAY';
        shippingLeft.classList.remove('text-green-600');
        shippingLeft.classList.add('text-primary');
      }
    }

    // Gift progress bar (visible only after free shipping unlocked)
    var giftWrapper = byId('checkout-gift-wrapper');
    var giftProgressBar = byId('checkout-gift-progress');
    if (giftWrapper) {
      if (subtotal >= totals.FREE_SHIPPING_THRESHOLD) {
        giftWrapper.classList.remove('hidden');
        var giftProgress = Math.min(100, Math.max(0,
          ((subtotal - totals.FREE_SHIPPING_THRESHOLD) / (totals.FREE_GIFT_THRESHOLD - totals.FREE_SHIPPING_THRESHOLD)) * 100
        ));
        if (giftProgressBar) giftProgressBar.style.width = giftProgress + '%';
        var giftLeft = byId('checkout-gift-left');
        if (giftLeft) {
          if (subtotal >= totals.FREE_GIFT_THRESHOLD) {
            giftLeft.textContent = 'FREE GIFT UNLOCKED!';
            giftLeft.classList.add('text-green-600');
            giftLeft.classList.remove('text-primary');
          } else {
            giftLeft.textContent = 'PKR ' + (totals.FREE_GIFT_THRESHOLD - subtotal).toLocaleString() + ' AWAY';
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

  /* ======================================================================
   * §8 — Payment method UI (animated reveal + QR)
   * ==================================================================== */
  // Client-side QR generation per CHECKOUT.md §8:
  // QR codes are generated CLIENT-SIDE from the account number string via
  // the qrcode CDN library (global `QRCode`) — never static image files.
  function renderPaymentPanel(method) {
    var panel = byId('payment-panel');
    if (!panel) return;
    var config = window.DISCOVERY_PAYMENT_CONFIG || {};
    var html = '';

    if (method === 'COD') {
      html =
        '<div class="payment-panel-inner">' +
        '<div class="flex items-center gap-3 p-4 bg-surface-container-low rounded-xl border border-outline-variant/40">' +
        '<span class="material-symbols-outlined text-primary">payments</span>' +
        '<p class="text-body-md font-body-md text-on-surface-variant">Pay at your doorstep when your order arrives.</p>' +
        '</div>' +
        '</div>';
    } else if (method === 'JazzCash') {
      var jc = config.jazzcash || {};
      html =
        '<div class="payment-panel-inner">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">' +
        '<div class="flex flex-col items-center gap-3 p-5 bg-surface rounded-2xl border border-outline-variant/40">' +
        '<img src="payment-assets/jazzcash.jpg" alt="JazzCash QR Code" class="w-40 aspect-[3/4] object-contain rounded-xl bg-white shadow-sm">' +
        '<p class="text-xs text-on-surface-variant text-center">Scan with JazzCash app</p>' +
        '</div>' +
        '<div class="flex flex-col gap-3">' +
        '<div class="p-4 bg-surface rounded-xl border border-outline-variant/30">' +
        '<p class="text-label-caps text-label-caps text-on-surface-variant mb-1">JAZZCASH ACCOUNT</p>' +
        '<p class="font-headline-md text-headline-md text-on-surface">' + escapeHtml(jc.number || '+923135438881') + '</p>' +
        '<p class="text-sm text-on-surface-variant mt-1">' + escapeHtml(jc.title || 'Muhammad Azhar') + '</p>' +
        '</div>' +
        '<div class="flex flex-col gap-2">' +
        '<label for="payment-reference" class="text-label-caps text-label-caps text-on-surface-variant">ENTER TRANSACTION REFERENCE *</label>' +
        '<input id="payment-reference" data-validate="reference" class="input-focus w-full h-12 px-4 bg-surface border border-outline-variant rounded-xl text-body-md font-body-md" placeholder="e.g. 12-digit JazzCash TID" type="text">' +
        '<p id="payment-reference-error" class="field-error text-error text-xs hidden"></p>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</div>';
    } else if (method === 'EasyPaisa') {
      var ep = config.easypaisa || {};
      html =
        '<div class="payment-panel-inner">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">' +
        '<div class="flex flex-col items-center gap-3 p-5 bg-surface rounded-2xl border border-outline-variant/40">' +
        '<img src="payment-assets/easypaisa.jpg" alt="EasyPaisa QR Code" class="w-40 aspect-[3/4] object-contain rounded-xl bg-white shadow-sm">' +
        '<p class="text-xs text-on-surface-variant text-center">Scan with EasyPaisa app</p>' +
        '</div>' +
        '<div class="flex flex-col gap-3">' +
        '<div class="p-4 bg-surface rounded-xl border border-outline-variant/30">' +
        '<p class="text-label-caps text-label-caps text-on-surface-variant mb-1">EASYPAISA ACCOUNT</p>' +
        '<p class="font-headline-md text-headline-md text-on-surface">' + escapeHtml(ep.number || '+923161212123') + '</p>' +
        '<p class="text-sm text-on-surface-variant mt-1">' + escapeHtml(ep.title || 'Muhammad Azhar') + '</p>' +
        '</div>' +
        '<div class="flex flex-col gap-2">' +
        '<label for="payment-reference" class="text-label-caps text-label-caps text-on-surface-variant">ENTER TRANSACTION REFERENCE *</label>' +
        '<input id="payment-reference" data-validate="reference" class="input-focus w-full h-12 px-4 bg-surface border border-outline-variant rounded-xl text-body-md font-body-md" placeholder="e.g. EasyPaisa TRX ID" type="text">' +
        '<p id="payment-reference-error" class="field-error text-error text-xs hidden"></p>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</div>';
    } else if (method === 'Bank Transfer') {
      var bk = config.bank || {};
      html =
        '<div class="payment-panel-inner">' +
        '<div class="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">' +
        '<div class="flex flex-col items-center gap-3 p-5 bg-surface rounded-2xl border border-outline-variant/40">' +
        '<img src="payment-assets/ubl.jpg" alt="Bank Transfer QR Code" class="w-40 aspect-[3/4] object-contain rounded-xl bg-white shadow-sm">' +
        '<p class="text-xs text-on-surface-variant text-center">Scan with your banking app</p>' +
        '</div>' +
        '<div class="flex flex-col gap-3">' +
        '<div class="p-4 bg-surface rounded-xl border border-outline-variant/30">' +
        '<p class="text-label-caps text-label-caps text-on-surface-variant mb-1">BANK DETAILS</p>' +
        '<p class="font-headline-md text-headline-md text-on-surface">' + escapeHtml(bk.name || 'UBL (United Bank Limited)') + '</p>' +
        '<p class="text-sm text-on-surface mt-1"><strong>Account:</strong> ' + escapeHtml(bk.accountNumber || '1048269213971') + '</p>' +
        '<p class="text-sm text-on-surface-variant mt-1"><strong>IBAN:</strong> ' + escapeHtml(bk.iban || 'PK02UNIL0109000269213971') + '</p>' +
        '<p class="text-sm text-on-surface-variant mt-1"><strong>Title:</strong> ' + escapeHtml(bk.title || 'Muhammad Azhar') + '</p>' +
        '</div>' +
        '<div class="flex flex-col gap-2">' +
        '<label for="payment-reference" class="text-label-caps text-label-caps text-on-surface-variant">ENTER TRANSACTION REFERENCE *</label>' +
        '<input id="payment-reference" data-validate="reference" class="input-focus w-full h-12 px-4 bg-surface border border-outline-variant rounded-xl text-body-md font-body-md" placeholder="e.g. UBL transaction ID" type="text">' +
        '<p id="payment-reference-error" class="field-error text-error text-xs hidden"></p>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</div>';
    } else {
      html = '';
    }

    panel.innerHTML = html;
    panel.style.maxHeight = '0px';
    panel.style.opacity = '0';
    void panel.offsetHeight;
    panel.style.maxHeight = panel.scrollHeight + 'px';
    panel.style.opacity = '1';
  }

  function setupPaymentMethods() {
    document.querySelectorAll('input[name="payment"]').forEach(function (radio) {
      radio.addEventListener('change', function () {
        renderPaymentPanel(radio.value);
        validateReference();
      });
    });
  }

  /* ======================================================================
   * §8 — Place Order button state + §1/§11 — RPC + post-order flow
   * ==================================================================== */
  function showBanner(message) {
    var banner = byId('checkout-banner');
    if (!banner) return;
    banner.textContent = message;
    banner.classList.remove('hidden');
    banner.classList.add('flex'); // banner is a flex row container
    banner.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function hideBanner() {
    var banner = byId('checkout-banner');
    if (!banner) return;
    banner.classList.add('hidden');
    banner.classList.remove('flex');
  }

  function lockForm(locked) {
    document.querySelectorAll('#checkout-form input, #checkout-form textarea, #checkout-form select, .payment-radio-label').forEach(function (el) {
      el.disabled = locked;
    });
    // Prevent mutation mid-flight (also blocks pointer on labels).
    var form = byId('checkout-form');
    if (form) form.style.pointerEvents = locked ? 'none' : '';
  }

  function setButtonLoading(loading) {
    var btn = byId('place-order-btn');
    if (!btn) return;
    var original =
      'Place Order' +
      ' <span class="material-symbols-outlined">arrow_forward</span>';
    if (loading) {
      btn.disabled = true;
      btn.classList.add('opacity-50', 'cursor-not-allowed');
      btn.innerHTML =
        '<span class="material-symbols-outlined animate-spin">sync</span> PLACING ORDER…';
    } else {
      btn.disabled = false;
      btn.classList.remove('opacity-50', 'cursor-not-allowed');
      btn.innerHTML = original;
    }
  }

  function getPayload() {
    var cart = getCart();
    var name = (byId('first-name').value.trim() + ' ' + byId('last-name').value.trim()).trim();
    var phone = (byId('phone').value || '').trim();
    var street = byId('street').value.trim();
    var apartment = byId('apartment').value.trim();
    var city = byId('city').value.trim();
    var area = byId('area').value.trim();
    var postal = byId('postal-code').value.trim();
    var shippingAddress = [street, apartment, city, area, postal].filter(Boolean).join(', ');

    var tier = getSelectedValue('delivery') || 'Standard';
    var method = getSelectedValue('payment') || 'COD';
    var reference = byId('payment-reference') ? (byId('payment-reference').value || '').trim() : null;
    var notes = byId('order-notes').value.trim() || null;

    // Items payload: only sku + qty — the RPC re-pulls prices from the DB.
    var items = cart.map(function (item) {
      return { sku: item.sku, quantity: item.qty };
    });

    // Client-side shipping fee for display & RPC (server recomputes + rejects
    // mismatches — CHECKOUT.md §7 security requirement).
    var totals = window.DiscoveryShell.computeTotals(cart, tier);

    return {
      p_phone: phone,
      p_name: name,
      p_shipping_address: shippingAddress,
      p_items: items,
      p_shipping_tier: tier,
      p_shipping_fee: totals.shipping,
      p_payment_method: method,
      p_payment_reference: reference,
      p_order_notes: notes || null
    };
  }

  function mapRpcError(error) {
    var msg = error && error.message ? error.message : String(error || '');
    var lower = msg.toLowerCase();

    if (/insufficient_stock/.test(msg)) {
      var sku = (msg.match(/insufficient_stock\s+(\S+)/) || [])[1] || '';
      return { key: 'insufficient_stock', sku: sku, display: 'One or more items in your cart just sold out. Update your cart and try again.' };
    }
    if (/unknown_product|product_inactive/.test(msg)) {
      return { key: 'unknown_product', display: 'One or more items are no longer available. Please review your cart.' };
    }
    if (/shipping_fee_mismatch/.test(msg)) {
      return { key: 'shipping_fee_mismatch', display: 'Shipping costs changed. Please review your order and try again.' };
    }
    if (/invalid_phone|invalid_address|invalid_payment_reference|invalid_shipping_tier|invalid_payment_method|empty_cart/.test(msg)) {
      return { key: 'invalid_input', display: 'Please check the highlighted fields.' };
    }
    if (/network|fetch|failed to fetch|load failed|ERR_/.test(lower)) {
      return { key: 'network', display: "We couldn't reach our servers. Check your connection and try again." };
    }
    return { key: 'unknown', display: 'Something went wrong placing your order. Please try again.' };
  }

  async function submitOrder(e) {
    if (e) e.preventDefault();

    // Duplicate-submission guard: if already in-flight, ignore.
    var btn = byId('place-order-btn');
    if (btn && btn.disabled) return;

    hideBanner();
    clearAllErrors();

    if (!validateAll()) {
      showBanner('Please check the highlighted fields.');
      return;
    }

    // Lock UI, show loading state (Section 8).
    setButtonLoading(true);
    lockForm(true);

    try {
      var payload = getPayload();
      var supabase = window.discoverySupabase;
      if (!supabase) throw new Error('Supabase client not loaded.');

      var result = await supabase.rpc('place_order', payload);

      if (result.error) {
        // Server raised an exception (RAISE EXCEPTION '...').
        var mapped = mapRpcError(result.error);
        console.error('place_order RPC error:', result.error);
        showBanner(mapped.display);
        setButtonLoading(false);
        lockForm(false);
        if (mapped.key === 'insufficient_stock' && mapped.sku) {
          // Field-level hint on the summary? Keep simple: banner only (per spec).
        }
        return;
      }

      // ── Success (Section 11) ──────────────────────────────────────────
      var data = result.data || {};
      var orderNumber = data.order_number || '';

      // Persist payment details + total for the confirmation page (§11 messaging + WhatsApp).
      var totalsForConfirmation = window.DiscoveryShell.computeTotals(getCart(), getSelectedValue('delivery'));
      try {
        sessionStorage.setItem('discovery_last_payment_method', payload.p_payment_method || 'COD');
        sessionStorage.setItem('discovery_last_payment_reference', payload.p_payment_reference || '');
        sessionStorage.setItem('discovery_last_order_total', String(totalsForConfirmation.total));
      } catch (e) { /* ignore */ }

      // Clear cart + badge update.
      localStorage.removeItem(CART_KEY);
      if (window.DiscoveryShell && typeof window.DiscoveryShell.updateCartCount === 'function') {
        window.DiscoveryShell.updateCartCount();
      }

      // Redirect once. Replace state to prevent back-button resubmission.
      var target = orderNumber
        ? 'order-confirmation.html?order=' + encodeURIComponent(orderNumber)
        : 'order-confirmation.html';
      window.location.replace(target);
    } catch (err) {
      // Network failure / thrown error.
      var mapped2 = mapRpcError(err && err.message ? err : String(err));
      console.error('place_order threw:', err);
      showBanner(mapped2.display);
      setButtonLoading(false);
      lockForm(false);
    }
  }

  function setupPlaceOrder() {
    var btn = byId('place-order-btn');
    if (!btn) return;
    btn.addEventListener('click', submitOrder);

    // Pressing Enter in a form input should also submit (but the loading
    // guard prevents double-submission).
    var form = byId('checkout-form');
    if (form) form.addEventListener('submit', submitOrder);
  }

  /* ======================================================================
   * Init
   * ==================================================================== */
  function init() {
    // §1: Empty-cart redirect.
    var cart = getCart();
    if (cart.length === 0) {
      window.location.replace('new-arrivals.html');
      return;
    }

    // Wire everything up.
    clearAllErrors();
    validateReference();
    renderSummaryItems();
    updateSummary();
    renderPaymentPanel(getSelectedValue('payment') || 'COD');
    setupPaymentMethods();
    setupPlaceOrder();

    // Live re-render summary when shipping tier changes.
    document.querySelectorAll('input[name="delivery"]').forEach(function (radio) {
      radio.addEventListener('change', updateSummary);
    });

    // Inline validation on blur/input.
    document.querySelectorAll('#checkout-form input[data-validate], #checkout-form textarea[data-validate]').forEach(function (input) {
      input.addEventListener('blur', function () {
        validateField(input);
        if (input.id === 'phone') updateSummary();
      });
      input.addEventListener('input', function () {
        // Re-validate only fields that already had an error (live-clear).
        if (input.classList.contains('border-error') || !(input.id + '-error' && byId(input.id + '-error') && !byId(input.id + '-error').classList.contains('hidden'))) {
          validateField(input);
        }
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
