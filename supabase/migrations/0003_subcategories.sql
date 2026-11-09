-- ============================================================================
-- DISCOVERY — PHASE 3 (PART B) MIGRATION: SUBCATEGORIES
-- Supabase / PostgreSQL
--
-- Adds: subcategories table + subcategory_id FK on products + RLS
-- Replaces hardcoded subcategories with database source of truth.
--
-- Creates:
--   1. subcategories table (id, category_id FK, name, slug, created_at)
--   2. subcategory_id column on products (nullable FK → subcategories)
--   3. Indexes for performance
--   4. RLS policy (public read access, no write)
--   5. Seeds subcategories with complete list per category
--
-- RUN THIS IN: Supabase Dashboard → SQL Editor → New query → Paste → Run
-- Safe to run once. Wrapped in a transaction.
-- ============================================================================

BEGIN;

-- ────────────────────────────────────────────────────────────────────────────
-- 1. CREATE SUBCATEGORIES TABLE
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.subcategories (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id   bigint NOT NULL REFERENCES public.categories (id) ON DELETE CASCADE,
  name          text NOT NULL,
  slug          text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (category_id, slug)
);

COMMENT ON TABLE public.subcategories IS 'Subcategories belonging to each product category. Replaces hardcoded HTML sections.';
COMMENT ON COLUMN public.subcategories.category_id IS 'Foreign key to categories.';
COMMENT ON COLUMN public.subcategories.name IS 'Display name (e.g., "Stationery & Pouches").';
COMMENT ON COLUMN public.subcategories.slug IS 'URL-safe slug (e.g., "stationery-pouches").';

CREATE INDEX idx_subcategories_category_id ON public.subcategories (category_id);

-- ────────────────────────────────────────────────────────────────────────────
-- 2. ADD SUBCATEGORY_ID FK TO PRODUCTS
-- ────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.products
  ADD COLUMN subcategory_id bigint REFERENCES public.subcategories (id) ON DELETE SET NULL;

COMMENT ON COLUMN public.products.subcategory_id IS 'Optional FK to subcategories. Null for products not yet linked to a subcategory.';

CREATE INDEX idx_products_subcategory_id ON public.products (subcategory_id);

-- ────────────────────────────────────────────────────────────────────────────
-- 3. ENABLE RLS ON SUBCATEGORIES (public read access)
-- ────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.subcategories ENABLE ROW LEVEL SECURITY;

CREATE POLICY subcategories_read_public ON public.subcategories
  FOR SELECT
  USING (true);

-- ────────────────────────────────────────────────────────────────────────────
-- 4. SEED SUBCATEGORIES
-- ────────────────────────────────────────────────────────────────────────────

-- Build It
INSERT INTO public.subcategories (category_id, name, slug) VALUES
  ((SELECT id FROM public.categories WHERE slug = 'build-it'), 'LEGO Sets', 'lego-sets'),
  ((SELECT id FROM public.categories WHERE slug = 'build-it'), 'Magnetic Kits', 'magnetic-kits'),
  ((SELECT id FROM public.categories WHERE slug = 'build-it'), 'Building Blocks', 'building-blocks'),
  ((SELECT id FROM public.categories WHERE slug = 'build-it'), 'Engineering Sets', 'engineering-sets'),
  ((SELECT id FROM public.categories WHERE slug = 'build-it'), 'Science Projects', 'science-projects'),
  ((SELECT id FROM public.categories WHERE slug = 'build-it'), 'Track Sets', 'track-sets');

-- Cars
INSERT INTO public.subcategories (category_id, name, slug) VALUES
  ((SELECT id FROM public.categories WHERE slug = 'cars'), 'RC Cars', 'rc-cars'),
  ((SELECT id FROM public.categories WHERE slug = 'cars'), 'Model Cars', 'model-cars'),
  ((SELECT id FROM public.categories WHERE slug = 'cars'), 'Die-Cast Cars', 'die-cast-cars'),
  ((SELECT id FROM public.categories WHERE slug = 'cars'), 'Construction Vehicles', 'construction-vehicles');

-- Drones
INSERT INTO public.subcategories (category_id, name, slug) VALUES
  ((SELECT id FROM public.categories WHERE slug = 'drones'), 'RC Drones', 'rc-drones'),
  ((SELECT id FROM public.categories WHERE slug = 'drones'), 'Jet Drones', 'jet-drones'),
  ((SELECT id FROM public.categories WHERE slug = 'drones'), 'Helicopters', 'helicopters');

-- Action & Outdoor
INSERT INTO public.subcategories (category_id, name, slug) VALUES
  ((SELECT id FROM public.categories WHERE slug = 'action-outdoor'), 'Foam Dart Toys', 'foam-dart-toys'),
  ((SELECT id FROM public.categories WHERE slug = 'action-outdoor'), 'Water Blasters', 'water-blasters'),
  ((SELECT id FROM public.categories WHERE slug = 'action-outdoor'), 'Water Bead Toys', 'water-bead-toys'),
  ((SELECT id FROM public.categories WHERE slug = 'action-outdoor'), 'Pools', 'pools');

-- Sports
INSERT INTO public.subcategories (category_id, name, slug) VALUES
  ((SELECT id FROM public.categories WHERE slug = 'sports'), 'Football', 'football'),
  ((SELECT id FROM public.categories WHERE slug = 'sports'), 'Basketball', 'basketball'),
  ((SELECT id FROM public.categories WHERE slug = 'sports'), 'Volleyball', 'volleyball'),
  ((SELECT id FROM public.categories WHERE slug = 'sports'), 'Cricket', 'cricket'),
  ((SELECT id FROM public.categories WHERE slug = 'sports'), 'Badminton', 'badminton'),
  ((SELECT id FROM public.categories WHERE slug = 'sports'), 'Table Tennis', 'table-tennis'),
  ((SELECT id FROM public.categories WHERE slug = 'sports'), 'Swimming', 'swimming');

-- Schools & Everyday
INSERT INTO public.subcategories (category_id, name, slug) VALUES
  ((SELECT id FROM public.categories WHERE slug = 'schools-everyday'), 'Backpacks & Bags', 'backpacks-bags'),
  ((SELECT id FROM public.categories WHERE slug = 'schools-everyday'), 'Water Bottles', 'water-bottles'),
  ((SELECT id FROM public.categories WHERE slug = 'schools-everyday'), 'Stationery & Pouches', 'stationery-pouches');

-- Game Night
INSERT INTO public.subcategories (category_id, name, slug) VALUES
  ((SELECT id FROM public.categories WHERE slug = 'game-night'), 'Rubik''s Cubes', 'rubiks-cubes'),
  ((SELECT id FROM public.categories WHERE slug = 'game-night'), 'Board Games', 'board-games');

-- Pretend Play
INSERT INTO public.subcategories (category_id, name, slug) VALUES
  ((SELECT id FROM public.categories WHERE slug = 'pretend-play'), 'Dolls', 'dolls'),
  ((SELECT id FROM public.categories WHERE slug = 'pretend-play'), 'Doll Houses', 'doll-houses'),
  ((SELECT id FROM public.categories WHERE slug = 'pretend-play'), 'Kitchen Sets', 'kitchen-sets'),
  ((SELECT id FROM public.categories WHERE slug = 'pretend-play'), 'Doctor Sets', 'doctor-sets'),
  ((SELECT id FROM public.categories WHERE slug = 'pretend-play'), 'Makeup Sets', 'makeup-sets');

-- Creative Corner
INSERT INTO public.subcategories (category_id, name, slug) VALUES
  ((SELECT id FROM public.categories WHERE slug = 'creative-corner'), 'Art Supplies', 'art-supplies'),
  ((SELECT id FROM public.categories WHERE slug = 'creative-corner'), 'Coloring Kits', 'coloring-kits'),
  ((SELECT id FROM public.categories WHERE slug = 'creative-corner'), 'DIY Crafts', 'diy-crafts');

-- Collector's Vault
INSERT INTO public.subcategories (category_id, name, slug) VALUES
  ((SELECT id FROM public.categories WHERE slug = 'collectors-vault'), 'Premium Collectibles', 'premium-collectibles'),
  ((SELECT id FROM public.categories WHERE slug = 'collectors-vault'), 'Limited Editions', 'limited-editions');

COMMIT;

-- ============================================================================
-- ROLLBACK (if ever needed — run manually):
--
-- ALTER TABLE public.products DROP COLUMN subcategory_id;
-- DROP TABLE public.subcategories;
-- ============================================================================
