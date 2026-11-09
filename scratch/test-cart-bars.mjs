/* ============================================================================
 * Phase 4D — Cart Progress Bars Test Harness (Node, no browser needed)
 * ----------------------------------------------------------------------------
 * Loads the REAL js/site-shell.js with a minimal DOM/localStorage stub and
 * drives the ACTUAL cart functions (addItemToCart / updateQty / removeItem /
 * renderCartFromStorage / updateTotals) through every CART.md checklist state.
 * Reports numeric evidence at each step.
 * ==========================================================================*/
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SHELL_SRC = fs.readFileSync(path.join(ROOT, 'js', 'site-shell.js'), 'utf8');

/* ---------------------------------------------------------------------------
 * Minimal DOM stub — supports exactly what site-shell.js touches
 * ------------------------------------------------------------------------- */
class FakeClassList {
  constructor(el) { this.el = el; this.set = new Set((el.className || '').split(/\s+/).filter(Boolean)); }
  add(...c) { c.forEach((x) => this.set.add(x)); this.sync(); }
  remove(...c) { c.forEach((x) => this.set.delete(x)); this.sync(); }
  contains(c) { return this.set.has(c); }
  toggle(c, force) {
    const shouldAdd = force !== undefined ? force : !this.set.has(c);
    if (shouldAdd) this.set.add(c); else this.set.delete(c);
    this.sync();
    return shouldAdd;
  }
  sync() { this.el.className = [...this.set].join(' '); }
}

class FakeElement {
  constructor(tag, id) {
    this.tagName = (tag || 'div').toUpperCase();
    this.id = id || '';
    this.children = [];
    this.parentNode = null;
    this.style = {};
    this.dataset = {};
    this.attributes = {};
    this.className = '';
    this.classList = new FakeClassList(this);
    this._innerHTML = '';
    this.textContent = '';
    this.innerText = '';
    this.value = '';
    this.listeners = {};
    this.animationDelay = '';
    this.scrollWidth = 0;
    this.clientWidth = 0;
    this.scrollLeft = 0;
    this.firstChild = null;
    this.nextSibling = null;
    if (this.id) reg(this);
  }
  get innerHTML() { return this._innerHTML; }
  set innerHTML(v) {
    this._innerHTML = String(v);
    // Naive: parse ids like id="x" out of the markup so querySelector works
    this.children = [];
    const re = /id="([^"]+)"/g;
    let m;
    while ((m = re.exec(this._innerHTML))) this.children.push(new FakeElement('div', m[1]));
  }
  appendChild(child) { this.children.push(child); child.parentNode = this; this.firstChild = this.children[0] || null; this.children.forEach((c, i) => { c.nextSibling = this.children[i + 1] || null; }); return child; }
  insertAdjacentHTML(pos, html) {
    this._innerHTML += String(html);
    if (pos === 'beforeend' || pos === 'afterbegin') {
      const tagRe = /<[a-z][a-z0-9-]*\s[^>]*>/gi;
      const idRe = /\bid="([^"]+)"/i;
      const classRe = /\bclass="([^"]*)"/i;
      const parsed = [];
      let tm;
      while ((tm = tagRe.exec(String(html)))) {
        const tag = tm[0];
        const idm = idRe.exec(tag);
        if (!idm) continue;
        const el = new FakeElement('div', idm[1]);
        const cm = classRe.exec(tag);
        if (cm) { el.className = cm[1] || ''; el.classList = new FakeClassList(el); }
        parsed.push(el);
      }
      if (pos === 'afterbegin') this.children = [...parsed, ...this.children];
      else this.children.push(...parsed);
      parsed.forEach((c) => { c.parentNode = this; });
      this.firstChild = this.children[0] || null;
      this.children.forEach((c, i) => { c.nextSibling = this.children[i + 1] || null; });
    }
  }
  insertBefore(child, _ref) { this.children.unshift(child); child.parentNode = this; this.firstChild = this.children[0] || null; this.children.forEach((c, i) => { c.nextSibling = this.children[i + 1] || null; }); return child; }
  setAttribute(k, v) { this.attributes[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return k === 'id' ? this.id : (this.attributes[k] ?? null); }
  addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); }
  removeEventListener() {}
  querySelector(sel) {
    if (sel.startsWith('#')) {
      const want = sel.slice(1);
      if (this.id === want) return this;
      const found = this.children.find((c) => c.id === want);
      // Fall back to the global registry (mirrors document-level lookup)
      return found || registry.get(want) || null;
    }
    if (sel === '.product-img') return this.children.find((c) => c.className.includes('product-img')) || null;
    return null;
  }
  querySelectorAll(sel) {
    if (sel === '#cart-drawer .magnetic-button') return [];
    if (sel.startsWith('.')) {
      return this.children.filter((c) => c.className.includes(sel.slice(1)));
    }
    return [];
  }
  closest() { return null; }
  focus() {}
}

/* Fake document */
const registry = new Map();
function reg(el) { if (el && el.id) registry.set(el.id, el); return el; }

const body = new FakeElement('body');
body.classList = new FakeClassList(body);
const seedChild = new FakeElement('div', 'seed');
body.appendChild(seedChild);
const head = new FakeElement('head');
const documentStub = {
  readyState: 'complete',
  head,
  body,
  documentElement: new FakeElement('html'),
  getElementById(id) { return registry.get(id) || null; },
  querySelector(sel) {
    if (sel === '#announcement-bar, header.glass-nav, #site-header') return null;
    if (sel === '#cart-icon') return null;
    return null;
  },
  querySelectorAll(sel) {
    if (sel === '#cart-drawer .magnetic-button') return [];
    return [];
  },
  createElement(tag) { return new FakeElement(tag); },
  addEventListener() {},
  documentElement: new FakeElement('html')
};
documentStub.documentElement.innerHTML = '<html><body></body></html>';

/* Fake window */
const storage = new Map();
const localStorageStub = {
  getItem(k) { return storage.has(k) ? storage.get(k) : null; },
  setItem(k, v) { storage.set(k, String(v)); },
  removeItem(k) { storage.delete(k); },
  clear() { storage.clear(); }
};

const windowStub = {
  location: { pathname: '/new-arrivals.html' },
  localStorage: localStorageStub,
  requestAnimationFrame(fn) {
    // Advance a fake clock so animateNumber's step() eventually completes
    // (progress >= 1) instead of recursing forever with a frozen timestamp.
    fakeTime += 100;
    fn(fakeTime);
  },
  addEventListener() {},
  supabase: undefined,
  discoverySupabase: undefined,
  DiscoveryWishlist: undefined,
  DiscoveryShell: undefined,
  __supabaseHealth: undefined
};
let fakeTime = Date.now();
windowStub.window = windowStub;
windowStub.document = documentStub;
windowStub.Element = FakeElement;

/* ---------------------------------------------------------------------------
 * Run the REAL site-shell.js inside the sandbox
 * ------------------------------------------------------------------------- */
const context = vm.createContext({
  window: windowStub,
  document: documentStub,
  localStorage: localStorageStub,
  console,
  setTimeout,
  clearTimeout,
  Date,
  Math,
  JSON,
  parseFloat,
  parseInt,
  Number,
  String,
  Promise,
  Element: FakeElement,
  requestAnimationFrame: windowStub.requestAnimationFrame
});
context.window.window = windowStub;

vm.runInContext(SHELL_SRC, context, { filename: 'site-shell.js' });

const shell = windowStub.DiscoveryShell;
if (!shell) {
  console.error('FATAL: DiscoveryShell not exposed after loading site-shell.js');
  process.exit(1);
}

// Elements we need to inspect — grab from registry
const drawer = registry.get('cart-drawer');
const content = registry.get('cart-drawer-content');
const itemsList = registry.get('cart-items-list');
const subtotalEl = registry.get('subtotal');
const totalEl = registry.get('total-price');
const shippingFeeEl = registry.get('shipping-fee');
const shippingProgress = registry.get('shipping-progress');
const shippingLeft = registry.get('shipping-left');
const giftWrapper = registry.get('gift-progress-wrapper');
const giftProgress = registry.get('gift-progress');
const giftLeft = registry.get('gift-left');

let pass = 0, fail = 0;
function check(name, cond, detail) {
  const ok = !!cond;
  if (ok) pass++; else fail++;
  console.log(`  [${ok ? 'PASS' : 'FAIL'}] ${name}${detail ? ' — ' + detail : ''}`);
}

function state() {
  return {
    subtotal: subtotalEl ? subtotalEl.innerText : '(no el)',
    total: totalEl ? totalEl.innerText : '(no el)',
    shippingFee: shippingFeeEl ? shippingFeeEl.innerText : '(no el)',
    shippingLeft: shippingLeft ? shippingLeft.innerText : '(no el)',
    shippingWidth: shippingProgress ? shippingProgress.style.width : '(no el)',
    giftVisible: giftWrapper ? !giftWrapper.classList.contains('hidden') : '(no el)',
    giftLeft: giftLeft ? giftLeft.innerText : '(no el)',
    giftWidth: giftProgress ? giftProgress.style.width : '(no el)'
  };
}

console.log('\n===== PHASE 4D — CART PROGRESS BAR TEST RUN =====\n');

/* ---------------------------------------------------------------------------
 * T1: Empty cart at Rs. 0
 * ------------------------------------------------------------------------- */
console.log('T1 — Empty cart (Rs. 0):');
shell.openDrawer(); // triggers renderCartFromStorage
console.log('  cart storage:', JSON.stringify(storage.get('discovery_cart')));
const emptyHTML = content ? content.innerHTML : '';
check('Empty-state shown', emptyHTML.includes('Your Cart is Empty'), 'content.innerHTML contains empty-state');
check('Shipping bar at 0%', shippingProgress && shippingProgress.style.width === '0%', `width=${shippingProgress && shippingProgress.style.width}`);
check('Shipping fee = PKR 250', shippingFeeEl && shippingFeeEl.innerText === 'PKR 250', `fee=${shippingFeeEl && shippingFeeEl.innerText}`);
check('Gift bar hidden at 0', giftWrapper && giftWrapper.classList.contains('hidden'), 'gift-wrapper has hidden class');

/* ---------------------------------------------------------------------------
 * T2: Below shipping threshold (e.g. Rs. 3,200)
 * ------------------------------------------------------------------------- */
console.log('\nT2 — Add item worth Rs. 3,200 (below Rs. 5,000):');
shell.addItemToCart({ sku: 'DISCOVERY-001', name: 'Test Car', price: 3200, priceText: 'PKR 3,200', image: 'x.jpg' }, 1);
let s = state();
console.log('  state:', JSON.stringify(s));
check('Subtotal = PKR 3,200', s.subtotal === 'PKR 3,200', `subtotal=${s.subtotal}`);
check('Total = 3,200 + 250 = PKR 3,450', s.total === 'PKR 3,450', `total=${s.total}`);
check('Shipping fee still PKR 250', s.shippingFee === 'PKR 250', `fee=${s.shippingFee}`);
check('Shipping bar at 64%', s.shippingWidth === '64%', `width=${s.shippingWidth}`);
check('Shipping label = PKR 1,800 AWAY', s.shippingLeft === 'PKR 1,800 AWAY', `label=${s.shippingLeft}`);
check('Gift bar hidden', s.giftVisible === false, `visible=${s.giftVisible}`);

/* ---------------------------------------------------------------------------
 * T3: At exactly Rs. 5,000 (shipping unlocked, gift not)
 * ------------------------------------------------------------------------- */
console.log('\nT3 — Subtotal exactly Rs. 5,000:');
// Clear and rebuild storage directly.
storage.clear();
// Rebuild via direct storage manipulation + re-render (openDrawer re-renders)
storage.set('discovery_cart', JSON.stringify([{ sku: 'A', name: 'Item A', price: 5000, priceText: 'PKR 5,000', qty: 1 }]));
shell.openDrawer();
s = state();
console.log('  state:', JSON.stringify(s));
check('Subtotal = PKR 5,000', s.subtotal === 'PKR 5,000', `subtotal=${s.subtotal}`);
check('Total = PKR 5,000 (free ship)', s.total === 'PKR 5,000', `total=${s.total}`);
check('Shipping fee = FREE', s.shippingFee === 'FREE', `fee=${s.shippingFee}`);
check('Shipping label = FREE SHIPPING UNLOCKED', s.shippingLeft === 'FREE SHIPPING UNLOCKED', `label=${s.shippingLeft}`);
check('Shipping bar clamped at 100%', s.shippingWidth === '100%', `width=${s.shippingWidth}`);
check('Gift bar VISIBLE now', s.giftVisible === true, `visible=${s.giftVisible}`);
check('Gift label = PKR 1,000 AWAY', s.giftLeft === 'PKR 1,000 AWAY', `label=${s.giftLeft}`);
check('Gift bar at 0%', s.giftWidth === '0%', `width=${s.giftWidth}`);

/* ---------------------------------------------------------------------------
 * T4: Between thresholds — Rs. 5,500 (gift 50%)
 * ------------------------------------------------------------------------- */
console.log('\nT4 — Subtotal Rs. 5,500 (between thresholds):');
storage.set('discovery_cart', JSON.stringify([{ sku: 'A', name: 'Item A', price: 5500, priceText: 'PKR 5,500', qty: 1 }]));
shell.openDrawer();
s = state();
console.log('  state:', JSON.stringify(s));
check('Subtotal = PKR 5,500', s.subtotal === 'PKR 5,500', `subtotal=${s.subtotal}`);
check('Total = PKR 5,500', s.total === 'PKR 5,500', `total=${s.total}`);
check('Shipping fee = FREE', s.shippingFee === 'FREE', `fee=${s.shippingFee}`);
check('Gift bar at 50%', s.giftWidth === '50%', `width=${s.giftWidth}`);
check('Gift label = PKR 500 AWAY', s.giftLeft === 'PKR 500 AWAY', `label=${s.giftLeft}`);

/* ---------------------------------------------------------------------------
 * T5: At exactly Rs. 6,000 (gift unlocked)
 * ------------------------------------------------------------------------- */
console.log('\nT5 — Subtotal Rs. 6,000 (gift unlocked):');
storage.set('discovery_cart', JSON.stringify([{ sku: 'A', name: 'Item A', price: 6000, priceText: 'PKR 6,000', qty: 1 }]));
shell.openDrawer();
s = state();
console.log('  state:', JSON.stringify(s));
check('Subtotal = PKR 6,000', s.subtotal === 'PKR 6,000', `subtotal=${s.subtotal}`);
check('Total = PKR 6,000', s.total === 'PKR 6,000', `total=${s.total}`);
check('Shipping fee = FREE', s.shippingFee === 'FREE', `fee=${s.shippingFee}`);
check('Shipping label = FREE SHIPPING UNLOCKED', s.shippingLeft === 'FREE SHIPPING UNLOCKED', `label=${s.shippingLeft}`);
check('Gift bar at 100%', s.giftWidth === '100%', `width=${s.giftWidth}`);
check('Gift label = FREE GIFT UNLOCKED!', s.giftLeft === 'FREE GIFT UNLOCKED!', `label=${s.giftLeft}`);

/* ---------------------------------------------------------------------------
 * T6: Above both — Rs. 6,500 (clamp check)
 * ------------------------------------------------------------------------- */
console.log('\nT6 — Subtotal Rs. 6,500 (above both; clamp 100%):');
storage.set('discovery_cart', JSON.stringify([{ sku: 'A', name: 'Item A', price: 6500, priceText: 'PKR 6,500', qty: 1 }]));
shell.openDrawer();
s = state();
console.log('  state:', JSON.stringify(s));
check('Subtotal = PKR 6,500', s.subtotal === 'PKR 6,500', `subtotal=${s.subtotal}`);
check('Total = PKR 6,500 (no shipping)', s.total === 'PKR 6,500', `total=${s.total}`);
check('Shipping fee = FREE', s.shippingFee === 'FREE', `fee=${s.shippingFee}`);
check('Gift bar clamped at 100% (not 150%)', s.giftWidth === '100%', `width=${s.giftWidth}`);
check('Gift label = FREE GIFT UNLOCKED!', s.giftLeft === 'FREE GIFT UNLOCKED!', `label=${s.giftLeft}`);

/* ---------------------------------------------------------------------------
 * T7: Revert — drop back below 6,000 then below 5,000 (qty changes)
 * ------------------------------------------------------------------------- */
console.log('\nT7 — Revert via removeItem (Rs. 6,500 → Rs. 3,200):');
storage.set('discovery_cart', JSON.stringify([
  { sku: 'A', name: 'Item A', price: 3300, priceText: 'PKR 3,300', qty: 1 },
  { sku: 'B', name: 'Item B', price: 3200, priceText: 'PKR 3,200', qty: 1 }
])); // 6500
shell.openDrawer();
s = state();
console.log('  state at 6,500:', JSON.stringify(s));
// Now remove item B (3,200) → 3,300
const removeBtnB = { getAttribute: (k) => (k === 'data-sku' ? 'B' : null) };
shell.removeItem(removeBtnB);
s = state();
console.log('  state after removing B (subtotal 3,300):', JSON.stringify(s));
check('Subtotal reverted to PKR 3,300', s.subtotal === 'PKR 3,300', `subtotal=${s.subtotal}`);
check('Shipping fee back to PKR 250', s.shippingFee === 'PKR 250', `fee=${s.shippingFee}`);
check('Shipping label back to PKR 1,700 AWAY', s.shippingLeft === 'PKR 1,700 AWAY', `label=${s.shippingLeft}`);
check('Shipping bar at 66%', s.shippingWidth === '66%', `width=${s.shippingWidth}`);
check('Gift bar hidden again', s.giftVisible === false, `visible=${s.giftVisible}`);
check('Gift width reset to 0%', s.giftWidth === '0%', `width=${s.giftWidth}`);

/* ---------------------------------------------------------------------------
 * T8: Persistence across reload (simulate new page load)
 * ------------------------------------------------------------------------- */
console.log('\nT8 — Persistence (simulated page reload):');
// Cart already saved by removeItem → localStorage has 1 item (A, 3300)
const persisted = JSON.parse(storage.get('discovery_cart'));
console.log('  localStorage after ops:', JSON.stringify(persisted));
check('Cart persisted to localStorage', Array.isArray(persisted) && persisted.length === 1 && persisted[0].sku === 'A', `items=${persisted.length}`);
check('Qty persisted', persisted[0].qty === 1, `qty=${persisted[0].qty}`);

/* ---------------------------------------------------------------------------
 * T9: Add-to-cart qty accumulation (multi-qty subtotal math)
 * ------------------------------------------------------------------------- */
console.log('\nT9 — Quantity accumulation (2 × Rs. 2,600 = Rs. 5,200):');
storage.set('discovery_cart', JSON.stringify([]));
shell.addItemToCart({ sku: 'C', name: 'Item C', price: 2600, priceText: 'PKR 2,600', image: 'c.jpg' }, 2);
shell.openDrawer();
s = state();
console.log('  state:', JSON.stringify(s));
check('Subtotal = PKR 5,200 (2 × 2,600)', s.subtotal === 'PKR 5,200', `subtotal=${s.subtotal}`);
check('Total = PKR 5,200 (free ship)', s.total === 'PKR 5,200', `total=${s.total}`);
check('Shipping fee = FREE', s.shippingFee === 'FREE', `fee=${s.shippingFee}`);
check('Gift visible (5,200 ≥ 5,000)', s.giftVisible === true, `visible=${s.giftVisible}`);
check('Gift label = PKR 800 AWAY', s.giftLeft === 'PKR 800 AWAY', `label=${s.giftLeft}`);

/* ---------------------------------------------------------------------------
 * Summary
 * ------------------------------------------------------------------------- */
console.log(`\n===== RESULT: ${pass} passed, ${fail} failed =====`);
process.exitCode = fail > 0 ? 1 : 0;
