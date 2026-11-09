import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3000;

const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.woff': 'application/font-woff',
  '.ttf': 'application/font-ttf',
  '.eot': 'application/vnd.ms-fontobject',
  '.otf': 'application/font-otf',
  '.wasm': 'application/wasm',
  '.csv': 'text/csv',
  '.mjs': 'text/javascript'
};

const server = http.createServer((req, res) => {
  console.log(`${req.method} ${req.url}`);

  // Parse the URL to strip query strings (?sku=...) and hash fragments.
  // Without this, path.join would look for a file literally named
  // "product.html?sku=DISCOVERY-001" — which doesn't exist → 404.
  const parsedUrl = new URL(req.url, `http://localhost:${PORT}`);
  let pathname = decodeURIComponent(parsedUrl.pathname);

  // Handle root and clean URLs (e.g., /about -> about.html)
  let filePath = pathname === '/' ? '/index.html' : pathname;
  let fullPath = path.join(__dirname, filePath);

  // Check if file exists, if not try adding .html
  if (!fs.existsSync(fullPath) && !path.extname(fullPath)) {
    if (fs.existsSync(fullPath + '.html')) {
      fullPath += '.html';
    }
  }

  const extname = String(path.extname(fullPath)).toLowerCase();
  const contentType = MIME_TYPES[extname] || 'application/octet-stream';

  fs.readFile(fullPath, (error, content) => {
    if (error) {
      if (error.code === 'ENOENT') {
        fs.readFile(path.join(__dirname, '404.html'), (err, content404) => {
          res.writeHead(404, { 'Content-Type': 'text/html' });
          res.end(content404 || '404 Not Found', 'utf-8');
        });
      } else {
        res.writeHead(500);
        res.end(`Server Error: ${error.code}`);
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

server.listen(PORT, () => {
  console.log(`\x1b[32m✔ Localhost server running at:\x1b[0m`);
  console.log(`\x1b[36m  http://localhost:${PORT}\x1b[0m`);
  console.log(`\x1b[90m(Press Ctrl+C to stop)\x1b[0m`);
});
