#!/usr/bin/env node
/* ============================================================================
 * DISCOVERY — Product Import Script (Phase 3 Part A)
 * ----------------------------------------------------------------------------
 * Reads products_template.csv, uploads each product's 3 images to the
 * product-images Storage bucket, inserts the product row, then 3 rows into
 * product_images (display_order: 1=studio, 2=feature, 3=cinematic).
 *
 * AUTH: uses SUPABASE_SERVICE_ROLE_KEY (admin) — NEVER ship to the browser.
 *       Runs locally on the machine only.
 *
 * USAGE:
 *   npm run import:products
 *   npm run import:products:dry
 *   node --env-file=.env scripts/import-products.mjs [--dry-run]
 *
 * CSV columns (products_template.csv):
 *   name, description, price, subcategory, sku, stock_quantity, variant_group,
 *   image_1_studio, image_2_feature, image_3_cinematic
 *
 * BEHAVIOR:
 *   - sku blank  → auto-generate DISCOVERY-### (next available, min 3 digits)
 *   - sku custom → must match ^DISCOVERY-[0-9]{3,}$ and be unique
 *   - Skips + reports rows missing required fields or with < 3 images.
 *   - Handles variable/uneven product counts per category.
 *
 * IMAGES (no local renaming needed):
 *   - Accepts whatever the CSV points at: .jpg / .jpeg / .png / .webp (mixed ok).
 *   - Local folder/file naming is free-form — exact paths are read from the
 *     CSV; spaces are fine and stray quotes around paths are stripped.
 *   - Storage names are standardized automatically to <slug>/1.<ext>,
 *     2.<ext>, 3.<ext> (real extension kept so the content-type is correct).
 * ==========================================================================*/
import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const URL = (process.env.SUPABASE_URL || "").trim();
const SERVICE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();

const IMAGE_COLUMNS = [
  { key: "image_1_studio",  order: 1, role: "studio" },
  { key: "image_2_feature", order: 2, role: "feature" },
  { key: "image_3_cinematic", order: 3, role: "cinematic" },
];

const BUCKET = "product-images";

function log(msg) {
  console.log(msg);
}
function warn(msg) {
  console.warn("⚠️  " + msg);
}
function error(msg) {
  console.error("❌  " + msg);
}

// ── Minimal CSV parser (handles quoted fields + commas + \r\n) ─────────────
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((c) => c.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    if (row.some((c) => c.trim() !== "")) rows.push(row);
  }
  return rows;
}

// ── Slugify a product name (used for image storage paths) ──────────────────
function slugify(name) {
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "product";
}

async function ensureBucket(client) {
  const { data: buckets, error: listErr } = await client.storage.listBuckets();
  if (listErr) throw listErr;
  const exists = buckets.some((b) => b.name === BUCKET);
  if (exists) {
    log("📦  Storage bucket '" + BUCKET + "' already exists (ok).");
    return;
  }
  const { error: createErr } = await client.storage.createBucket(BUCKET, {
    public: true,
    fileSizeLimit: 5242880, // 5 MB per file
  });
  if (createErr) throw createErr;
  log("📦  Storage bucket '" + BUCKET + "' created (public).");
}

async function uploadImage(client, productSlug, order, filePath) {
  // Standardize the storage name to <order>.<realExt>; the local file is
  // never touched — the real extension is kept so the content-type is right.
  const ext = path.extname(filePath).toLowerCase() || ".jpg";
  const target = productSlug + "/" + order + ext;
  const data = readFileSync(filePath);
  const { error } = await client.storage
    .from(BUCKET)
    .upload(target, data, { contentType: mimeFromExt(ext), upsert: true });
  if (error) throw error;
  // Public URL for the product_images row.
  const publicUrl = client.storage.from(BUCKET).getPublicUrl(target).data.publicUrl;
  return publicUrl;
}

function mimeFromExt(ext) {
  const m = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".avif": "image/avif",
  };
  return m[ext] || "application/octet-stream";
}

function resolveImagePath(p) {
  if (!p || !String(p).trim()) return null;
  // Strip stray quotes a CSV writer may have added around the path
  // (e.g. `"C:\...\file.jpeg"` or Excel-style `""C:\...""`).
  const candidate = String(p).trim().replace(/^"+|"+$/g, "");
  if (path.isAbsolute(candidate)) return existsSync(candidate) ? candidate : null;
  const joined = path.resolve(ROOT, candidate);
  return existsSync(joined) ? joined : null;
}

async function main() {
  const isDryRun = process.argv.includes("--dry-run");

  if (!URL || !SERVICE_KEY) {
    error(
      "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env " +
        "(see SEEDING_INSTRUCTIONS.md)."
    );
    process.exit(1);
  }

  const client = createClient(URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const cliArgs = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const csvPath = cliArgs[0] || path.join(ROOT, "products_template.csv");
  if (!existsSync(csvPath)) {
    error("CSV file not found: " + csvPath);
    process.exit(1);
  }

  log("🚀  Discovery product import" + (isDryRun ? " (DRY RUN)" : ""));
  log("    CSV:    " + csvPath);
  log("    Bucket: " + BUCKET);
  if (isDryRun) {
    log("");
    log("    ⚠️  DRY RUN — NO DATABASE OR STORAGE CHANGES WILL BE MADE");
  }
  log("");

  if (!isDryRun) await ensureBucket(client);

  // ── Load categories once ────────────────────────────────────────────────
  const { data: categories, error: catErr } = await client
    .from("categories")
    .select("id, slug");
  if (catErr) throw catErr;
  const catBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  // ── Load subcategories once ──────────────────────────────────────────────
  const { data: subcats, error: subcatErr } = await client
    .from("subcategories")
    .select("id, category_id, name, slug");
  if (subcatErr) throw subcatErr;
  // Build a map: category_id → { name → id }
  const subcatByNamePerCategory = new Map();
  for (const subcat of subcats || []) {
    if (!subcatByNamePerCategory.has(subcat.category_id)) {
      subcatByNamePerCategory.set(subcat.category_id, new Map());
    }
    subcatByNamePerCategory.get(subcat.category_id).set(subcat.name, subcat.id);
  }

  // ── Next available SKU number ───────────────────────────────────────────
  const { data: existing, error: skuErr } = await client
    .from("products")
    .select("sku");
  if (skuErr) throw skuErr;
  let maxNum = 0;
  for (const p of existing || []) {
    const m = /^DISCOVERY-(\d+)$/.exec((p.sku || "").trim());
    if (m) maxNum = Math.max(maxNum, parseInt(m[1], 10));
  }
  const usedSkus = new Set((existing || []).map((p) => (p.sku || "").trim()));
  let nextSkuNum = maxNum + 1;

  function nextSku() {
    let sku;
    do {
      sku = "DISCOVERY-" + String(nextSkuNum).padStart(3, "0");
      nextSkuNum++;
    } while (usedSkus.has(sku));
    usedSkus.add(sku);
    return sku;
  }

  // ── Parse + validate CSV ────────────────────────────────────────────────
  const raw = readFileSync(csvPath, "utf8");
  const rows = parseCsv(raw);
  if (rows.length < 2) {
    error("CSV has no data rows (header only).");
    process.exit(1);
  }

  const header = rows[0].map((h) => h.trim());
  const requiredHeader = [
    "name",
    "description",
    "specs",
    "price",
    "subcategory",
    "sku",
    "stock_quantity",
    "variant_group",
    "image_1_studio",
    "image_2_feature",
    "image_3_cinematic",
  ];
  const missing = requiredHeader.filter((h) => !header.includes(h));
  if (missing.length) {
    error("CSV header missing required columns: " + missing.join(", "));
    process.exit(1);
  }

  const idx = {};
  requiredHeader.forEach((h) => (idx[h] = header.indexOf(h)));

  // ── Process rows ────────────────────────────────────────────────────────
  let imported = 0;
  let skipped = 0;
  const skipReasons = {};

  function recordSkip(reason) {
    skipped++;
    skipReasons[reason] = (skipReasons[reason] || 0) + 1;
  }

  const dataRows = rows.slice(1);
  log("    Data rows: " + dataRows.length);
  log("");

  for (let r = 0; r < dataRows.length; r++) {
    const row = dataRows[r];
    const get = (k) => (row[idx[k]] || "").trim();
    const name = get("name");
    const line = "Row " + (r + 2);

    // ── Required field validation ─────────────────────────────────────────
    if (!name) { recordSkip("missing name"); warn(line + " — skipped: missing name"); continue; }
    const description = get("description");
    if (!description) { recordSkip("missing description"); warn(line + " — skipped (" + name + "): missing description"); continue; }
    // specs is OPTIONAL — can be left blank, product just won't show a specs section
    const specs = get("specs") || null;
    const priceRaw = get("price");
    const price = Number(priceRaw.replace(/[^\d.]/g, ""));
    if (!priceRaw || !isFinite(price) || price <= 0) { recordSkip("invalid price"); warn(line + " — skipped (" + name + "): invalid price '" + priceRaw + "'"); continue; }
    const subcategoryName = get("subcategory");
    if (!subcategoryName) { recordSkip("missing subcategory"); warn(line + " — skipped (" + name + "): missing subcategory"); continue; }
    // Validate that the subcategory name exists in at least one category
    let foundSubcatId = null;
    let foundCategoryId = null;
    for (const [categoryId, subcatMap] of subcatByNamePerCategory) {
      if (subcatMap.has(subcategoryName)) {
        foundSubcatId = subcatMap.get(subcategoryName);
        foundCategoryId = categoryId;
        break;
      }
    }
    if (!foundSubcatId) {
      recordSkip("invalid subcategory");
      warn(line + " — skipped (" + name + "): subcategory '" + subcategoryName + "' not found in database");
      continue;
    }
    // Find category slug from category_id
    let categorySlug = null;
    for (const [slug, catId] of catBySlug) {
      if (catId === foundCategoryId) {
        categorySlug = slug;
        break;
      }
    }
    if (!categorySlug) {
      recordSkip("category lookup failed");
      warn(line + " — skipped (" + name + "): unable to map subcategory to category");
      continue;
    }
    const stockRaw = get("stock_quantity");
    const stock = stockRaw === "" ? 0 : Number(stockRaw);
    if (!isFinite(stock) || stock < 0 || !Number.isInteger(stock)) { recordSkip("invalid stock_quantity"); warn(line + " — skipped (" + name + "): invalid stock_quantity '" + stockRaw + "'"); continue; }
    const variantGroup = get("variant_group") || null;

    // ── SKU ───────────────────────────────────────────────────────────────
    let sku = get("sku");
    if (sku === "") {
      sku = nextSku();
    } else if (!/^DISCOVERY-[0-9]{3,}$/.test(sku)) {
      recordSkip("invalid sku"); warn(line + " — skipped (" + name + "): sku '" + sku + "' must match DISCOVERY-###"); continue;
    } else if (usedSkus.has(sku)) {
      recordSkip("duplicate sku"); warn(line + " — skipped (" + name + "): duplicate sku '" + sku + "'"); continue;
    } else {
      usedSkus.add(sku);
    }

    // ── Images ────────────────────────────────────────────────────────────
    const imagePaths = IMAGE_COLUMNS.map((col) => ({
      ...col,
      path: resolveImagePath(get(col.key)),
    }));
    const missingImages = imagePaths.filter((im) => !im.path);
    if (missingImages.length) {
      recordSkip("missing images");
      warn(
        line + " — skipped (" + name + "): missing image(s) — " +
          missingImages.map((im) => im.key).join(", ")
      );
      continue;
    }

    // ── Insert product ────────────────────────────────────────────────────
    if (isDryRun) {
        log("✅  [DRY RUN] Would import " + sku + "  " + name + "  (" + subcategoryName + ")");
        imported++;
        continue;
    }
    const catId = foundCategoryId;
    const { data: productRow, error: insertErr } = await client
      .from("products")
      .insert({
        name,
        description,
        specs,
        price,
        category_id: catId,
        subcategory_id: foundSubcatId,
        sku,
        stock_quantity: stock,
        is_active: true,
        variant_group: variantGroup,
      })
      .select("id")
      .single();

    if (insertErr) {
      recordSkip("insert error");
      error(line + " — skipped (" + name + "): insert failed — " + insertErr.message);
      continue;
    }
    const productId = productRow.id;

    // ── Upload images + insert product_images ─────────────────────────────
    const productSlug = slugify(name) + "-" + sku.split("-").pop();
    try {
      for (const im of imagePaths) {
        const publicUrl = await uploadImage(client, productSlug, im.order, im.path);
        const { error: imgErr } = await client.from("product_images").insert({
          product_id: productId,
          image_url: publicUrl,
          display_order: im.order,
        });
        if (imgErr) throw imgErr;
      }
      imported++;
      log("✅  Imported " + sku + "  " + name + "  (" + subcategoryName + ")  [" + productSlug + "]");
    } catch (e) {
      recordSkip("upload/insert error");
      error(line + " — partial failure (" + name + "): " + (e && e.message ? e.message : e));
    }
  }

  // ── Summary ─────────────────────────────────────────────────────────────
  log("");
  log("──────────────────────────────────────");
  if (skipped > 0) {
    warn("Some rows were skipped — fix them in the CSV and re-run.");
  }
  if (isDryRun) {
    log("");
    log("DRY RUN SUMMARY (NO CHANGES MADE):");
    log("  Would import: " + imported);
    log("  Would skip:   " + skipped);
    log("  SKUs that would be generated: " + (nextSkuNum - maxNum - 1));
    log("  Images that would be processed: " + (imported * 3));
    log("  Rows that would be imported: " + imported);
  } else {
    log("SUMMARY");
    log("  Imported: " + imported);
    log("  Skipped:  " + skipped);
  }
  const reasons = Object.entries(skipReasons).sort((a, b) => b[1] - a[1]);
  if (reasons.length) {
    log("  Skip reasons:");
    for (const [reason, count] of reasons) log("    - " + reason + ": " + count);
  }
  log("──────────────────────────────────────");
  
  // Dry-run specific report
  if (isDryRun) {
      log("  SKUs that would be generated: " + (nextSkuNum - maxNum - 1));
      log("  Images that would be processed: " + (imported * 3));
      log("  Rows that would be imported: " + imported);
  }
}

main().catch((e) => {
  error("Fatal: " + (e && e.message ? e.message : e));
  process.exit(1);
});
