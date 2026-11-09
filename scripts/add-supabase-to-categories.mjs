import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const categoryPages = [
  'build-it.html',
  'game-night.html',
  'pretend-play.html',
  'action-outdoor.html',
  'sports.html',
  'cars.html',
  'drones.html',
  'creative-corner.html',
  'schools-everyday.html',
  'collectors-vault.html'
];

const supabaseScripts = `<script src="../js/config.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="../js/supabase-client.js"></script>
`;

categoryPages.forEach(file => {
  const filePath = path.join('categories', file);
  let content = readFileSync(filePath, 'utf8');
  
  // Add Supabase scripts before </head>
  if (!content.includes('supabase-client.js')) {
    content = content.replace('</head>', supabaseScripts + '</head>');
    writeFileSync(filePath, content);
    console.log(`✅ Updated ${file}`);
  } else {
    console.log(`⏭️  ${file} already has Supabase scripts`);
  }
});

console.log('Done!');
