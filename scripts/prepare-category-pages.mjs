import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const CAT_DIR = path.resolve('categories');
const files = readdirSync(CAT_DIR).filter(f => f.endsWith('.html'));

files.forEach(file => {
  const filePath = path.join(CAT_DIR, file);
  let content = readFileSync(filePath, 'utf8');
  
  // Replace hardcoded subcategory section with a dynamic placeholder
  // This is a rough replacement, we'll need to make sure the pages load the subcategories JS
  content = content.replace(/<!--.*?-->\s*<section.*?>.*?<\/section>/gs, (match) => {
    if (match.includes('Backpacks') || match.includes('Water Bottles')) {
        return '<div id="dynamic-subcategories-section"></div>';
    }
    return match;
  });

  // Ensure site-shell.js is loaded last to inject the dynamic content
  if (!content.includes('js/subcategories.js')) {
      content = content.replace('</body>', '<script src="../js/subcategories.js" type="module"></script><script src="../js/site-shell.js" defer></script></body>');
  }

  writeFileSync(filePath, content);
  console.log(`Updated ${file}`);
});
