#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

// ---------------------------------------------------
// 1. CONFIG & HELPERS
// ---------------------------------------------------
const CSV_PATH = path.resolve(process.cwd(), 'products_template.csv');
const RAW_ROOT = path.resolve(process.cwd(), 'product-images', 'raw');

// Simple CSV parser that respects quoted fields
function parseCsvLine(line) {
  const fields = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && i + 1 < line.length && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

// Escape a CSV field (wrap in double-quotes & double any internal quotes)
function csvEscape(v) {
  if (v === null || v === undefined) return '""';
  const escaped = String(v).replace(/"/g, '""');
  return `"${escaped}"`;
}

// ---------------------------------------------------
// 2. LOAD CSV & DETECT ALREADY-PROCESSED PRODUCTS
// ---------------------------------------------------
const csvLines = fs
  .readFileSync(CSV_PATH, 'utf8')
  .split(/\r?\n/)
  .filter((l) => l.trim() !== '');
const header = csvLines[0];
const dataRows = csvLines.slice(1);

// Track which product-folder basenames are already represented in the CSV
const usedFolderBasenames = new Set();
for (const row of dataRows) {
  const fields = parseCsvLine(row);
  // Image columns are the last three fields (indices 7-9)
  for (const imgField of fields.slice(7, 10)) {
    // Extract the folder basename from the image path (e.g., "bentley-supersports")
    // This regex looks for the last folder name before the filename
    const match = imgField.match(/[\\/]([^\\/]+)[\\/][^\\/]+\.\w+["']?$/i);
    if (match && match[1]) {
      usedFolderBasenames.add(match[1]);
    }
  }
}

// ---------------------------------------------------
// 3. FIND ALL PRODUCT FOLDERS (any depth) THAT CONTAIN EXACTLY 3 IMAGES
// ---------------------------------------------------
const folderImageCounts = new Map(); // folderPath -> count of image files directly inside it

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isFile() && /\.(jpe?g|png|webp)$/i.test(entry.name)) {
      // Increment count for the PARENT directory
      const parentDir = path.dirname(fullPath);
      folderImageCounts.set(parentDir, (folderImageCounts.get(parentDir) || 0) + 1);
    } else if (entry.isDirectory()) {
      walk(fullPath);
    }
  }
}
walk(RAW_ROOT);

// Collect folders that have exactly 3 images
const productFolderInfos = []; // {folderPath, category, subcategory, folderName}
for (const [folderPath, count] of folderImageCounts.entries()) {
  if (count !== 3) continue; // must have exactly 3 images

  // Derive hierarchy
  const relative = path.relative(RAW_ROOT, folderPath);
  const parts = relative.split(path.sep);

  if (parts.length < 1) continue; // need at least a product folder name

  const folderName = path.basename(folderPath); // e.g. "bentley-supersports"

  // Attempt to derive category and subcategory more robustly
  let category = '';
  let subcategory = '';

  if (parts.length >= 1) {
    // raw/{category}/...
    category = parts[0];
  }
  if (parts.length >= 2) {
    // raw/{category}/{subcategory}/... or raw/{category}/{product-folder}/
    // Check if the parent of the current folderPath is directly under 'raw/{category}'
    const parentOfCurrent = path.dirname(folderPath);
    const relativeParentOfCurrent = path.relative(RAW_ROOT, parentOfCurrent);
    const parentParts = relativeParentOfCurrent.split(path.sep);

    if (parentParts.length > 0 && parentParts[0] === category && parentParts.length > 1) {
      // This means current folder is raw/{category}/{sub-category}/{product-folder}
      subcategory = path.basename(parentOfCurrent);
    } else {
      // This means current folder is raw/{category}/{product-folder}
      subcategory = category; // If no explicit subfolder, category is the subcategory
    }
  } else {
    subcategory = category; // If only one level deep, category is the subcategory
  }

  productFolderInfos.push({
    folderPath,
    category: category,
    subcategory: subcategory,
    folderName,
  });
}

// ---------------------------------------------------
// 4. DISCOVER UNPROCESSED PRODUCT FOLDERS
// ---------------------------------------------------
const newRows = [];
let rowsAdded = 0;
const manualReview = [];

for (const info of productFolderInfos) {
  // Skip if already in CSV (based on basename)
  if (usedFolderBasenames.has(info.folderName)) {
    console.log(`Skipping: ${info.folderName} already found in CSV.`);
    continue; // already in CSV
  }

  const { folderPath, category, subcategory, folderName } = info;

  // Gather the three image files that live directly in this folder
  const files = fs
    .readdirSync(folderPath)
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
    .map((f) => path.join(folderPath, f));

  if (files.length !== 3) {
    console.warn(`⚠️  ${folderName} does not have exactly 3 images – skipping`);
    continue;
  }

  // ---------- KEYWORD MATCHING ----------
  const assignments = { studio: null, feature: null, cinematic: null };
  const unassigned = [];

  for (const filePath of files) {
    const filename = path.basename(filePath);
    if (!assignments.studio && matches(filename, ['studio'])) {
      assignments.studio = filePath;
    } else if (!assignments.feature && matches(filename, ['feature', 'visual'])) {
      assignments.feature = filePath;
    } else if (!assignments.cinematic && matches(filename, ['cinematic', 'scene'])) {
      assignments.cinematic = filePath;
    } else {
      unassigned.push(filePath);
    }
  }

  // Fallback: if we have studio+feature but no cinematic, promote the first spare file
  if (assignments.studio && assignments.feature && !assignments.cinematic && unassigned.length) {
    assignments.cinematic = unassigned.shift();
  }

  // If fewer than 2 roles are filled -> manual review
  const filledCount = Object.values(assignments).filter((v) => v).length;
  if (filledCount < 2) {
    manualReview.push(folderName);
    continue; // skip CSV row
  }

  // ---------- BUILD CSV ROW ----------
  const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // Prepend subcategory (e.g., "rc-cars") to the product name for reference
  // e.g. "Rc Cars Bentley Supersports" — NOT in the subcategory column
  const prettyName = [subcategory, folderName]
    .join(' ')
    .replace(/_/g, ' ')
    .replace(/-/g, ' ')
    .split(' ')
    .map((w) => capitalize(w))
    .join(' ');

  const row = [
    csvEscape(prettyName), // name
    csvEscape(''), // description – fill manually later
    csvEscape(''), // price – fill manually later
    csvEscape(category), // subcategory = TOP-LEVEL CATEGORY ONLY (e.g. "cars")
    csvEscape(''), // sku – blank
    csvEscape(''), // stock_quantity – blank
    csvEscape(''), // variant_group – blank
    csvEscape(assignments.studio || ''),
    csvEscape(assignments.feature || ''),
    csvEscape(assignments.cinematic || ''),
  ];

  newRows.push(row.join(','));
  rowsAdded++;
}

// ---------------------------------------------------
// 5. APPEND NEW ROWS & PRINT SUMMARY
// ---------------------------------------------------
if (newRows.length) {
  const updatedCsv = [header, ...dataRows, ...newRows].join('\r\n');
  fs.writeFileSync(CSV_PATH, updatedCsv, 'utf8');
}

// ---------------------------------------------------
// 6. SUMMARY OUTPUT
// ---------------------------------------------------
console.log(`✅  Rows added successfully: ${rowsAdded}`);
if (manualReview.length) {
  console.log(`⚠️  Folders flagged for manual review: ${manualReview.join(', ')}`);
} else {
  console.log('✅  No folders needed manual review.');
}

// ---------------------------------------------------
// 7. UTILS
// ---------------------------------------------------
function matches(filename, keywords) {
  const lower = filename.toLowerCase();
  return keywords.some((k) => lower.includes(k));
}
