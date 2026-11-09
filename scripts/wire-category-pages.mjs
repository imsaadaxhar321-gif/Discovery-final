import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const PAGES = [
  { file: 'action-outdoor.html', slug: 'action-outdoor', headers: { 'Foam Dart Blasters': 'foam-dart-toys', 'Water Blasters': 'water-blasters', 'Gel Bead Blasters': 'water-bead-toys', "Kids' Pools": 'pools' } },
  { file: 'build-it.html', slug: 'build-it', headers: { 'LEGO Sets': 'lego-sets', 'Science Projects': 'science-projects', 'Magnetic Kits': 'magnetic-kits', 'Building Blocks': 'building-blocks', 'Engineering Sets': 'engineering-sets', 'Track Sets': 'track-sets' } },
  { file: 'cars.html', slug: 'cars', headers: { 'RC Cars': 'rc-cars', 'Model Cars': 'model-cars', 'Die-Cast Cars': 'die-cast-cars', 'Construction Vehicles': 'construction-vehicles' } },
  { file: 'collectors-vault.html', slug: 'collectors-vault', headers: { 'Hot Wheels': 'premium-collectibles', 'Pokémon Cards': 'limited-editions', 'Football Cards': 'limited-editions' } },
  { file: 'creative-corner.html', slug: 'creative-corner', headers: { 'Art Supplies': 'art-supplies', 'Coloring Kits': 'coloring-kits', 'Craft Kits': 'diy-crafts' } },
  { file: 'drones.html', slug: 'drones', headers: { 'Consumer Drones': 'rc-drones', 'RC Helicopters': 'helicopters', 'Beginner Drones': 'rc-drones' } },
  { file: 'game-night.html', slug: 'game-night', headers: { 'Board Games': 'board-games', "Rubik's Cubes": 'rubiks-cubes' } },
  { file: 'pretend-play.html', slug: 'pretend-play', headers: { 'Dolls': 'dolls', 'Doll Houses': 'doll-houses', 'Kitchen Sets': 'kitchen-sets', 'Doctor Sets': 'doctor-sets', 'Makeup & Beauty Sets': 'makeup-sets' } },
  { file: 'schools-everyday.html', slug: 'schools-everyday', headers: { 'Backpacks & Bags': 'backpacks-bags', 'Water Bottles': 'water-bottles' } },
  { file: 'sports.html', slug: 'sports', headers: { 'Football': 'football', 'Basketball': 'basketball', 'Cricket': 'cricket', 'Volleyball': 'volleyball', 'Badminton': 'badminton', 'Table Tennis': 'table-tennis', 'Swimming': 'swimming' } }
];

PAGES.forEach(p => {
  const filePath = path.join('categories', p.file);
  let content = readFileSync(filePath, 'utf8');

  // 1. Add data-category to body
  content = content.replace(/<body([^>]*)>/i, (m, attrs) => {
    if (attrs.includes('data-category')) return m;
    return `<body${attrs} data-category="${p.slug}">`;
  });

  // 2. Add data-subcategory-slug to h2/h3 headers
  Object.entries(p.headers).forEach(([text, slug]) => {
    // Escape special characters for regex
    const escapedText = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(<h[23][^>]*>)\\s*${escapedText}\\s*(<\/h[23]>)`, 'gi');
    content = content.replace(regex, (m, open, close) => {
      if (open.includes('data-subcategory-slug')) return m;
      return `${open.replace(/ >$/, '>')}${text}${close}`.replace('<h', `<h data-subcategory-slug="${slug}"`);
    });
  });

  // 3. Ensure shared scripts are loaded before site-shell / category-products
  function ensureScript(content, marker, injectBefore) {
    if (content.includes(marker)) return content;
    return content.replace(injectBefore, (m) => `${marker}\n${m}`);
  }

  const prefix = p.file.includes('/') ? '' : '../';

  content = ensureScript(
    content,
    `<script src="${prefix}js/wishlist-utils.js" defer></script>`,
    /<script src="[^"]*js\/site-shell\.js"[^>]*><\/script>/i
  );
  // category-products.js depends on product-card.js (shared card module)
  content = ensureScript(
    content,
    `<script src="${prefix}js/product-card.js" defer></script>`,
    /<script src="[^"]*js\/category-products\.js"[^>]*><\/script>/i
  );

  writeFileSync(filePath, content);
  console.log(`✅ Updated ${p.file}`);
});
