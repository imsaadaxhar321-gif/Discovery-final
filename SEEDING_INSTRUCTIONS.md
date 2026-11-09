# SEEDING INSTRUCTIONS — Discovery Products (Phase 3 Part A)

This guide explains how to fill in the product CSV, where to place your
product photos, how to run the import, and how to verify the results.

---

## 1. What this phase provides

- **`products_template.csv`** — the template you fill in with real products.
- **`scripts/import-products.mjs`** — the import script.
- **`supabase/migrations/0002_phase3_variant_group.sql`** — migration adding
  the `variant_group` column to `products`.
- **`product-images` Storage bucket** — created automatically by the import
  script on first run (public read access).

> ⚠️ **No real product data is included yet.** The CSV contains only
> clearly-marked EXAMPLE placeholder rows — replace or delete them before
> seeding real products.

---

## 2. Fill in the CSV

Open `products_template.csv` in Excel, Google Sheets, or any text editor.
One row per product. Columns:

| Column | Required | What to put |
|---|---|---|
| `name` | ✅ | Product name |
| `description` | ✅ | 1–2 sentence description |
| `price` | ✅ | Price in PKR, number only (e.g. `3200` — no "PKR", no commas) |
| `category` | ✅ | One of: `build-it`, `game-night`, `pretend-play`, `action-outdoor`, `sports`, `cars`, `drones`, `creative-corner`, `school-everyday` |
| `sku` | ⬜ | Leave **blank** to auto-generate `DISCOVERY-###`. If supplied, must match `DISCOVERY-[0-9]{3,}` and be unique |
| `stock_quantity` | ✅ | Whole number (e.g. `10`). Blank = 0 |
| `variant_group` | ⬜ | Leave blank for standalone products. See §6 below |
| `image_1_studio` | ✅ | Local path to the **STUDIO** shot (plain background product shot) |
| `image_2_feature` | ✅ | Local path to the **FEATURE** shot (detail / close-up) |
| `image_3_cinematic` | ✅ | Local path to the **CINEMATIC** shot (lifestyle / scene) |

**Image paths** may be relative to the project root (e.g. `product-images/raw/cars/1-studio.jpg`) or absolute (e.g. `C:\Photos\cars\1-studio.jpg`).

> 💡 Categories can have any number of products (e.g. 12 in Cars, 3 in
> Drones). Counts do not need to be equal — the import handles uneven
> distribution automatically.

---

## 3. Where to put your product photos (local folder structure)

Create this folder inside the project root (e.g. under `product-images/`):

```
c:\Projects\Discovery final\
└── product-images\
    ├── raw\                        ← your source photos live here
    │   ├── cars\
    │   │   ├── car-a\1.jpg         ← studio
    │   │   ├── car-a\2.jpg         ← feature
    │   │   ├── car-a\3.jpg         ← cinematic
    │   │   └── car-b\1.jpg ... 2.jpg ... 3.jpg
    │   ├── drones\
    │   │   └── drone-a\1.jpg ... 2.jpg ... 3.jpg
    │   ├── build-it\
    │   ├── game-night\
    │   ├── pretend-play\
    │   ├── action-outdoor\
    │   ├── sports\
    │   ├── creative-corner\
    │   └── school-everyday\
    └── ... (bucket contents after import — auto-created)
```

**Rules:**
- Exactly **3 images per product** (studio, feature, cinematic).
- Filenames can be anything (e.g. `1.jpg`, `2.jpg`, `3.jpg`); the script
  uploads them as `product-images/{product-slug}/1.jpg|2.jpg|3.jpg`.
- Supported formats: `.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`.
- Max 5 MB per file.

Then reference those paths in the CSV `image_*` columns.

---

## 4. Run the import

### One-time setup
1. Run the migration `supabase/migrations/0002_phase3_variant_group.sql`
   in **Supabase Dashboard → SQL Editor → New query → Paste → Run**.
2. Add your **service role key** to `.env` (it is NOT the anon key):
   - Supabase Dashboard → Project Settings → API → **service_role** key.
   - Add line: `SUPABASE_SERVICE_ROLE_KEY=eyJ...` (local admin use ONLY —
     never ship this to the browser; `.gitignore` already excludes `.env`).

### Import
```powershell
# From the project root:
npm run import:products
# or, with a custom CSV path:
node --env-file=.env scripts/import-products.mjs path\to\my-products.csv
```

### What the script does
1. Creates the public `product-images` Storage bucket (if missing).
2. Validates every row (required fields, category, price, stock, SKU format).
3. Skips + reports rows missing required fields or with fewer than 3 images.
4. Uploads each product's 3 images to `product-images/{product-slug}/`.
5. Inserts the product row, then 3 `product_images` rows with
   `display_order` 1 (studio), 2 (feature), 3 (cinematic).
6. Prints a summary: **X imported, Y skipped** with reasons.

> Re-running is safe: SKU uniqueness prevents duplicate products. Rows that
> were skipped can be fixed in the CSV and the script re-run.

---

## 5. Verify products appear correctly

After the import, in **Supabase Dashboard**:

1. **Table Editor → `products`**: you should see one row per imported
   product, with `sku` like `DISCOVERY-001`, correct `category_id`, and
   `variant_group` filled where you set it.
2. **Table Editor → `product_images`**: each product should have exactly
   3 rows (`display_order` 1, 2, 3) whose `image_url` points to the
   `product-images` bucket.
3. **Storage → `product-images`**: browse the folders — each product has a
   folder with `1.jpg`, `2.jpg`, `3.jpg`.
4. **Test read access** (public bucket): open one of the `image_url` values
   in an incognito browser tab — it should load without any auth headers.
5. **RLS sanity**: `products` and `product_images` remain publicly readable
   by anon (Phase 2 policies) — the import uses service_role, so it bypasses
   RLS as intended.

---

## 6. About `variant_group`

`variant_group` is an **optional, free-form text label** on each product.

- **Blank** → standalone product (most products).
- **Same value on 2+ products** → those products are different versions
  (e.g. colors/styles) of the same item. Example: three pouch rows, all with
  `variant_group = pouch-a4`, differing only in name/price/images.

Each variant is still imported as a **fully separate product** (own SKU,
own images, own row). This phase does **not** build any variant-switching UI
or grouping logic — `variant_group` is stored purely so a future phase can
group them visually. How that grouping is displayed comes later.

---

## Checklist before you seed

- [ ] Migration `0002_phase3_variant_group.sql` has been run
- [ ] `SUPABASE_SERVICE_ROLE_KEY` is in `.env`
- [ ] CSV has no EXAMPLE placeholder rows left
- [ ] Every product row has exactly 3 image paths that exist locally
- [ ] Categories use the exact slug list (see §2)
- [ ] SKUs are blank (auto) or unique `DISCOVERY-###`
