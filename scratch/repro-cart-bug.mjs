/* ============================================================================
 * Cart Bug Reproduction Harness — Stationery & Pouches vs Build It
 * ----------------------------------------------------------------------------
 * Loads the REAL js/site-shell.js with a DOM stub, then simulates the EXACT
 * object that product-card.js builds when a user clicks "Add to Cart" on a
 * card. Dumps raw localStorage + drawer content state after each add so we
 * can compare the two flows character-by-character.
 * ==========================================================================*/
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SHELL_SRC = fs.readFileSync(path.join(ROOT, 'js', 'site-shell.js'), 'utf8');
const CARD_SRC = fs.readFileSync(path.join(ROOT, 'js', 'product-card.js'), 'utf8');

/* ------------------------- Minimal DOM stub ------------------------------ */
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

const registry = new Map();
function reg(el) { if (el && el.id) registry.set(el.id, el); return el; }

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
  // Shared recursive HTML-to-tree parser (browser-accurate nesting)
  _parse(html, parent) {
    const tagRe = /<([a-z][a-z0-9-]*)\b([^>]*)>/gi;
    let m;
    while ((m = tagRe.exec(html))) {
      const full = m[0];
      const tagName = m[1].toLowerCase();
      const attrs = m[2];
      if (full.startsWith('</')) continue;
      if (full.endsWith('/>')) continue;
      const closeRe = new RegExp('</' + tagName + '\\s*>', 'gi');
      closeRe.lastIndex = tagRe.lastIndex;
      const cm = closeRe.exec(html);
      if (!cm) continue;
      const inner = html.slice(tagRe.lastIndex, cm.index);
      const idm = /\bid="([^"]+)"/i.exec(attrs);
      if (idm) {
        const el = new FakeElement(tagName, idm[1]);
        const classm = /\bclass="([^"]*)"/i.exec(attrs);
        if (classm) { el.className = classm[1] || ''; el.classList = new FakeClassList(el); }
        el._innerHTML = inner;
        el.parentNode = parent;
        el._parse(inner, el);
        parent.children.push(el);
      }
      tagRe.lastIndex = cm.index + cm[0].length;
    }
  }
  get innerHTML() { return this._innerHTML; }
  set innerHTML(v) {
    const html = String(v);
    this._innerHTML = html;
    this.children = [];
    this._parse(html, this);
    this.firstChild = this.children[0] || null;
    this.children.forEach((c, i) => { c.nextSibling = this.children[i + 1] || null; });
  }
  appendChild(child) { this.children.push(child); child.parentNode = this; this.firstChild = this.children[0] || null; this.children.forEach((c, i) => { c.nextSibling = this.children[i + 1] || null; }); return child; }
  insertAdjacentHTML(pos, html) {
    const str = String(html);
    if (pos === 'beforeend') {
      this._innerHTML += str;
      this._parse(str, this);
    } else if (pos === 'afterbegin') {
      this._innerHTML = str + this._innerHTML;
      const old = this.children;
      this.children = [];
      this._parse(str, this);
      this.children.push(...old);
    }
    this.firstChild = this.children[0] || null;
    this.children.forEach((c, i) => { c.nextSibling = this.children[i + 1] || null; });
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
      for (const c of this.children) {
        const found = c.querySelector(sel);
        if (found) return found;
      }
      return null;
    }
    if (sel === '.product-img') return this.children.find((c) => c.className.includes('product-img')) || null;
    return null;
  }
  querySelectorAll(sel) {
    if (sel === '#cart-drawer .magnetic-button') return [];
    if (sel.startsWith('.')) return this.children.filter((c) => c.className.includes(sel.slice(1)));
    return [];
  }
  closest() { return null; }
  focus() {}
}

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
    return null;
  },
  querySelectorAll(sel) {
    if (sel === '#cart-drawer .magnetic-button') return [];
    return [];
  },
  createElement(tag) { return new FakeElement(tag); },
  addEventListener() {}
};
documentStub.documentElement.innerHTML = '<html><body></body></html>';

const storage = new Map();
const localStorageStub = {
  getItem(k) { return storage.has(k) ? storage.get(k) : null; },
  setItem(k, v) { storage.set(k, String(v)); },
  removeItem(k) { storage.delete(k); },
  clear() { storage.clear(); }
};

let fakeTime = Date.now();
const windowStub = {
  location: { pathname: '/categories/schools-everyday.html' },
  localStorage: localStorageStub,
  requestAnimationFrame(fn) { fakeTime += 100; fn(fakeTime); },
  addEventListener() {},
  DiscoveryShell: undefined,
  DiscoveryWishlist: undefined
};
windowStub.window = windowStub;
windowStub.document = documentStub;
windowStub.Element = FakeElement;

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

// Load REAL site-shell.js
vm.runInContext(SHELL_SRC, context, { filename: 'site-shell.js' });
// Load REAL product-card.js (for the delegated click handler that builds the item object)
vm.runInContext(CARD_SRC, context, { filename: 'product-card.js' });

const shell = windowStub.DiscoveryShell;
if (!shell) {
  console.error('FATAL: DiscoveryShell not exposed');
  process.exit(1);
}

/* ------------------------- Helpers ---------------------------------------- */
const drawer = registry.get('cart-drawer');
const content = registry.get('cart-drawer-content');
const itemsList = registry.get('cart-items-list');

function drawerSnapshot(label) {
  const cartRaw = storage.get('discovery_cart') || '[]';
  const cart = JSON.parse(cartRaw);
  const hasEmptyState = content && content._innerHTML.includes('empty-state');
  const itemRows = itemsList ? itemsList.children.length : -1;
  const badge = documentStub.getElementById('cart-count');
  console.log(`--- ${label} ---`);
  console.log(`  localStorage.discovery_cart RAW: ${cartRaw}`);
  console.log(`  cart.length: ${cart.length}`);
  console.log(`  drawer content contains empty-state markup: ${hasEmptyState}`);
  console.log(`  #cart-items-list child count: ${itemRows}`);
  if (badge) console.log(`  badge text: ${badge.textContent}`);
  console.log('');
  return { cart, hasEmptyState, itemRows };
}

// Simulate what product-card.js does on a REAL click (exact object shape):
// { sku, name, price, priceText, image } — NO subcategory_name
function simulateCardAdd(product) {
  const priceText = 'PKR ' + Number(product.price).toLocaleString('en-PK');
  return shell.addItemToCart({
    sku: product.sku,
    name: product.name,
    price: product.price,
    priceText: priceText,
    image: product.image
  }, 1);
}

// Simulate removeItem(btn) from the drawer — exact code path
function simulateRemove(sku) {
  const btn = {
    getAttribute: (k) => { return k === 'data-sku' ? sku : null; }
  };
  return shell.removeItem(btn);
}

/* ============================ TEST FLOW ================================== */
console.log('========== CART BUG REPRODUCTION ==========\n');

// Real data from Supabase (verified in previous step)
const stationeryItem = {
  sku: 'DISCOVERY-999023',
  name: 'Disney Pixar Cars Lunch Box',
  price: 3500,
  image: 'https://zbdtmljaclzfhwwadbeh.supabase.co/storage/v1/object/public/product-images/disney-pixar-cars-lunch-box-999023/1.jpeg'
};
const buildItItem = {
  sku: 'DISCOVERY-999020',
  name: 'Minecraft(My World Village Building Set)',
  price: 8000,
  image: 'https://zbdtmljaclzfhwwadbeh.supabase.co/storage/v1/object/public/product-images/minecraft-my-world-village-building-set-999020/1.jpeg'
};

// Flow 1: fresh page, empty cart, add Stationery item directly
console.log('FLOW 1 — Fresh page. Add STATIONERY item (simulated card click):');
storage.clear();
simulateCardAdd(stationeryItem);
drawerSnapshot('After stationery add');

// Flow 2: fresh page, empty cart, add Build It item directly
console.log('FLOW 2 — Fresh page. Add BUILD IT item (simulated card click):');
storage.clear();
simulateCardAdd(buildItItem);
drawerSnapshot('After build-it add');

// Flow 3: THE CRITICAL SCENARIO — open drawer while empty (shows empty state),
// close, then add item. This exercises the empty-state restore path in
// renderCartFromStorage() (lines 397-404).
console.log('FLOW 3 — Open drawer while EMPTY (renders empty-state), close, then add:');
storage.clear();
shell.openDrawer();            // empty cart → drawer content = empty-state markup
drawerSnapshot('After openDrawer on empty cart');
shell.closeDrawer();
simulateCardAdd(stationeryItem); // add while content is still empty-state markup
drawerSnapshot('After add while drawer content = empty-state markup');
shell.openDrawer();           // re-open — should restore default content and render item
drawerSnapshot('After re-open drawer');

// Flow 4: THE reported scenario — add item, remove item (cart now EMPTY),
// then add item AGAIN. The second add should NOT show empty state.
console.log('FLOW 4 — Add item, remove it (cart empty), add item again:');
storage.clear();
console.log('  Step 1: Open drawer empty first (like user opening cart once):');
shell.openDrawer();
drawerSnapshot('  After openDrawer empty');
shell.closeDrawer();

console.log('  Step 2: Add stationery item:');
simulateCardAdd(stationeryItem);
drawerSnapshot('  After first add');
shell.closeDrawer();

console.log('  Step 3: Remove THAT item (cart becomes empty):');
simulateRemove(stationeryItem.sku);
drawerSnapshot('  After remove (cart empty)');

console.log('  Step 4: Add a DIFFERENT item (buildIt) — should show in drawer:');
simulateCardAdd(buildItItem);
drawerSnapshot('  After second add (buildIt)');

console.log('========== END ==========');
