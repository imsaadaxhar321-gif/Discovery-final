// scripts/fix-hover-overlays.mjs
// Phase: Site Review Fix 3 — Standardize hover overlays to "Add to Cart" + "Add to Wishlist"
// Run: node scripts/fix-hover-overlays.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();

// The standard hover action bar (replaces Quick Add / Quick View / Pre-order / single-button overlays)
const STANDARD_HOVER = `<div class="absolute bottom-4 inset-x-4 flex space-x-2 hover-action opacity-0 group-hover:opacity-100 transition-opacity duration-300">
<button class="flex-1 bg-on-surface text-white py-2 rounded-lg font-label-sm">Add to Cart</button>
<button class="p-2 bg-white border border-outline-variant rounded-lg" aria-label="Add to Wishlist"><span class="material-symbols-outlined text-sm text-on-surface">favorite</span></button>
</div>`;

// Track stats
const stats = { files: 0, replacements: 0 };

function processFile(relPath, patterns) {
  const abs = join(ROOT, relPath);
  if (!existsSync(abs)) { console.log(`  SKIP (missing): ${relPath}`); return; }
  let content = readFileSync(abs, 'utf8');
  const original = content;
  let fileCount = 0;
  for (const p of patterns) {
    const before = content;
    content = content.replace(p.re, p.repl);
    const diff = (before.match(p.re) || []).length;
    fileCount += diff;
  }
  if (content !== original) {
    writeFileSync(abs, content, 'utf8');
    stats.files++;
    stats.replacements += fileCount;
    console.log(`  OK ${relPath} (${fileCount} replacements)`);
  } else {
    console.log(`  -- ${relPath} (no changes)`);
  }
}

// Regex helpers (handle CRLF and arbitrary whitespace)
const ws = '\\s*';
function block(open, close) {
  return `${open}[\\s\\S]*?${close}`;
}

// 1. Cars: old action-overlay with Quick View + Add to Cart (multi-line, CRLF tolerant)
processFile('categories/cars.html', [
  {
    re: /<div class="action-overlay absolute inset-0 bg-black\/5 opacity-0 transition-opacity duration-300 flex flex-col justify-end p-6 gap-3 translate-y-4">[\s\S]*?<\/div>/g,
    repl: STANDARD_HOVER,
  },
]);

// 2. Collector's Vault: product-card-action with QUICK ADD + visibility + favorite
processFile('categories/collectors-vault.html', [
  {
    re: /<div class="absolute inset-x-4 bottom-4 flex justify-between items-center product-card-action transition-all">[\s\S]*?<\/div>/g,
    repl: STANDARD_HOVER,
  },
]);

// 3. Game Night: top-right favorite+visibility, bottom Quick Add
processFile('categories/game-night.html', [
  {
    // top-right icon pair (favorite + visibility) → keep favorite only
    re: /<div class="absolute top-3 right-3 flex flex-col gap-2 opacity-0 group-hover\/card:opacity-100 transition-opacity duration-300">[\s\S]*?<\/div>/g,
    repl: `<div class="absolute top-3 right-3 opacity-0 group-hover/card:opacity-100 transition-opacity duration-300">
<button class="p-2 bg-white rounded-full shadow-md text-on-surface hover:text-primary" aria-label="Add to Wishlist"><span class="material-symbols-outlined text-[20px]">favorite</span></button>
</div>`,
  },
  {
    re: /<div class="absolute bottom-4 left-4 right-4 translate-y-4 opacity-0 group-hover\/card:opacity-100 group-hover\/card:translate-y-0 transition-all duration-300">[\s\S]*?<\/div>/g,
    repl: `<div class="absolute bottom-4 left-4 right-4 translate-y-4 opacity-0 group-hover/card:opacity-100 group-hover/card:translate-y-0 transition-all duration-300">
<button class="w-full bg-on-surface text-white py-2 rounded-lg font-label-sm">Add to Cart</button>
</div>`,
  },
]);

// 4. Pretend Play: product-card-overlay (Quick Add / View Details / Pre-Order)
processFile('categories/pretend-play.html', [
  {
    re: /<div class="product-card-overlay absolute inset-0 bg-on-background\/20[^"]* flex flex-col justify-end p-6 gap-3">[\s\S]*?<\/div>/g,
    repl: `<div class="product-card-overlay absolute inset-0 bg-on-background/20 flex flex-col justify-end p-6 gap-3">
${STANDARD_HOVER}
</div>`,
  },
]);

// 5. Creative Corner: Quick View center + Quick Add bottom bar
processFile('categories/creative-corner.html', [
  {
    // center Quick View overlay
    re: /<div class="absolute inset-0 flex items-center justify-center opacity-0 group-hover\/img:opacity-100 transition-opacity bg-black\/5 backdrop-blur-\[2px\]">[\s\S]*?<\/div>/g,
    repl: `<div class="absolute inset-0 flex items-end justify-center pb-6 opacity-0 group-hover/img:opacity-100 transition-opacity">
${STANDARD_HOVER}
</div>`,
  },
  {
    // bottom Quick Add bar
    re: /<button class="quick-add absolute bottom-0 left-0 w-full py-4 bg-primary text-on-primary font-label-md text-label-sm uppercase tracking-widest">[\s\S]*?<\/button>/g,
    repl: '',
  },
]);

// 6. Drones: hover center buttons (visibility + favorite) and bottom Quick Add
processFile('categories/drones.html', [
  {
    re: /<div class="absolute inset-0 bg-black\/5 opacity-0 group-hover\/card:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-4">[\s\S]*?<\/div>/g,
    repl: `<div class="absolute inset-x-4 bottom-4 flex gap-2 opacity-0 group-hover/card:opacity-100 transition-opacity duration-300">
<button class="flex-1 bg-on-surface text-white py-2 rounded-lg font-label-sm">Add to Cart</button>
<button class="p-2 bg-white border border-outline-variant rounded-lg" aria-label="Add to Wishlist"><span class="material-symbols-outlined text-sm text-on-surface">favorite</span></button>
</div>`,
  },
  {
    re: /<button class="mt-6 w-full py-3 border border-outline-variant rounded-lg font-label-md text-label-md hover:bg-primary hover:text-white hover:border-primary transition-all duration-300">Quick Add<\/button>/g,
    repl: '',
  },
]);

// 7. Action & Outdoor: Quick Add + favorite
processFile('categories/action-outdoor.html', [
  {
    re: /<div class="absolute bottom-4 left-4 right-4 translate-y-12 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 flex gap-2">[\s\S]*?<\/div>/g,
    repl: `<div class="absolute bottom-4 left-4 right-4 translate-y-12 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300 flex gap-2">
<button class="flex-grow bg-on-surface text-white font-label-md text-label-sm py-3 rounded-lg">Add to Cart</button>
<button class="w-11 h-11 bg-white/90 backdrop-blur-md rounded-lg flex items-center justify-center hover:bg-primary hover:text-white transition-all" aria-label="Add to Wishlist"><span class="material-symbols-outlined">favorite</span></button>
</div>`,
  },
]);

// 8. Build It + Schools Everyday + Sports: hover-action bar with visibility → favorite
for (const f of ['categories/build-it.html', 'categories/schools-everyday.html', 'categories/sports.html']) {
  processFile(f, [
    {
      re: /<div class="absolute bottom-4 inset-x-4 flex space-x-2 hover-action[^"]*">[\s\S]*?<\/div>/g,
      repl: `<div class="absolute bottom-4 inset-x-4 flex space-x-2 hover-action opacity-0 group-hover/card:opacity-100 transition-opacity duration-300">
<button class="flex-1 bg-on-surface text-white py-2 rounded-lg font-label-sm">Add to Cart</button>
<button class="p-2 bg-white border border-outline-variant rounded-lg" aria-label="Add to Wishlist"><span class="material-symbols-outlined text-sm text-on-surface">favorite</span></button>
</div>`,
    },
  ]);
}

// 9. New Arrivals: bottom "ADD TO CART" bar + remove "Quick View" text link
processFile('new-arrivals.html', [
  {
    re: /<div class="absolute inset-x-0 bottom-0 p-4 transform translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 custom-bezier duration-500">[\s\S]*?<\/div>/g,
    repl: `<div class="absolute inset-x-0 bottom-0 p-4 transform translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 custom-bezier duration-500">
<button class="w-full bg-on-surface text-white py-3 px-6 rounded-lg font-label-md text-label-md flex items-center justify-center gap-2">Add to Cart</button>
</div>`,
  },
  {
    re: /<button class="text-primary font-label-sm text-label-sm uppercase tracking-wider hover:underline decoration-2 underline-offset-4">Quick View<\/button>\n/g,
    repl: '',
  },
]);

// 10. Cart: rec cards "Quick Add" → "Add to Cart" (keep simple, matching cart styling)
processFile('cart.html', [
  {
    re: /<div class="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0">[\s\S]*?<\/div>/g,
    repl: `<div class="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 transition-all duration-300 transform translate-y-2 group-hover:translate-y-0 flex gap-2">
<button class="flex-1 py-3 bg-on-surface text-white rounded font-label-caps text-[10px] uppercase tracking-widest shadow-xl">Add to Cart</button>
<button class="w-11 h-11 bg-white/90 backdrop-blur-md rounded-lg flex items-center justify-center hover:bg-primary hover:text-white transition-all" aria-label="Add to Wishlist"><span class="material-symbols-outlined">favorite</span></button>
</div>`,
  },
]);

console.log(`\nDone. ${stats.files} file(s) updated, ${stats.replacements} total replacements.`);
