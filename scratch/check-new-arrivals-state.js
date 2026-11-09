const fs = require('fs');
const path = require('path');

function extractNewArrivalsInfo() {
  console.log('=== NEW-ARRIVALS STATUS CHECK ===\n');

  // 1. Check CARD_CLASSES value in js/new-arrivals.js
  const jsPath = path.join(process.cwd(), 'js', 'new-arrivals.js');
  const jsContent = fs.readFileSync(jsPath, 'utf8');
  const cardClassesMatch = jsContent.match(/var CARD_CLASSES = '([^']+)'/);
  const cardClasses = cardClassesMatch ? cardClassesMatch[1] : 'NOT FOUND';
  console.log('1. CARD_CLASSES value:');
  console.log('   ', cardClasses);

  // 2. Check class on #new-arrivals-grid in new-arrivals.html
  const htmlPath = path.join(process.cwd(), 'new-arrivals.html');
  const htmlContent = fs.readFileSync(htmlPath, 'utf8');
  const gridClassMatch = htmlContent.match(/<div id="new-arrivals-grid"[^>]*class="([^"]+)"/);
  const gridClass = gridClassMatch ? gridClassMatch[1] : 'NOT FOUND';
  console.log('\n2. #new-arrivals-grid class:');
  console.log('   ', gridClass);

  // 3. Check file completeness
  console.log('\n3. File completeness checks:');
  
  // a. JS syntax check
  const jsCheckResult = require('child_process').spawnSync('node', ['--check', jsPath], { encoding: 'utf8' });
  if (jsCheckResult.error) {
    console.log('   js/new-arrivals.js: SYNTAX ERROR -', jsCheckResult.error.message);
  } else {
    console.log('   js/new-arrivals.js: Syntax OK');
  }

  // b. Visual scan of HTML for partial/interrupted edits
  const hasIncompleteStructure = htmlContent.includes('<!-- Product Grid (populated dynamically') && 
                                   !htmlContent.includes('</div>');
  if (hasIncompleteStructure) {
    console.log('   new-arrivals.html: WARNING - incomplete structure detected');
  } else {
    console.log('   new-arrivals.html: Structure appears complete');
  }

  // 4. Check if new-arrivals.html still has script includes
  const scriptIncludes = [
    'js/config.js',
    'js/supabase-client.js', 
    'js/product-card.js',
    'js/wishlist-utils.js',
    'js/new-arrivals.js',
    'js/site-shell.js'
  ];

  console.log('\n4. Script includes in new-arrivals.html:');
  for (const include of scriptIncludes) {
    const exists = htmlContent.includes(include);
    console.log('   ', include, '-', exists ? '✓' : '✗');
  }

  // 5. Check for main closing tags
  const hasBodyClose = htmlContent.includes('</body>');
  const hasHtmlClose = htmlContent.includes('</html>');
  console.log('\n5. HTML closing tags:');
  console.log('   </body> present:', hasBodyClose ? '✓' : '✗');
  console.log('   </html> present:', hasHtmlClose ? '✓' : '✗');

  // 6. Compare with original to check for partial edits
  console.log('\n6. Partial edit detection:');
  
  // Check if file has been truncated or interrupted
  const expectedFeatures = [
    'var DAYS = 14;',
    'var CARD_CLASSES = \'flex-none w-[280px] md:w-[320px] snap-start\';',
    'function renderProducts(products) {',
    'function init() {',
    'var client = window.discoverySupabase;'
  ];

  for (const feature of expectedFeatures) {
    const exists = jsContent.includes(feature);
    console.log('   ', feature, '-', exists ? '✓' : '✗');
  }
}

extractNewArrivalsInfo();
