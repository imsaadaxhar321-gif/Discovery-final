-- ============================================================================
-- DISCOVERY — PHASE 2 SCHEMA MIGRATION
-- Supabase / PostgreSQL
--
-- Creates: order_status enum, 8 tables (categories, products, product_images,
--   customers, orders, order_items, discovery_points_ledger, site_settings),
--   indexes, triggers, RLS, seed categories + threshold settings, and the
--   order RPCs (place_order, get_order_by_phone).
--
-- RUN THIS IN: Supabase Dashboard → SQL Editor → New query → Paste → Run
-- Safe to run once. Wrapped in a transaction.
--
-- Business-rule placeholders for Phase 3 marked:  -- TODO(Phase 3)
-- ============================================================================

BEGIN;

-- ────────────────────────────────────────────────────────────────────────────
-- 0. ENUM
-- ────────────────────────────────────────────────────────────────────────────
CREATE TYPE public.order_status AS ENUM (
  'pending',
  'payment_confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded'
);

-- ────────────────────────────────────────────────────────────────────────────
-- 1. CATEGORIES
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.categories (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text NOT NULL,
  slug       text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.categories IS 'Product categories (9 reference rows seeded below).';

-- ────────────────────────────────────────────────────────────────────────────
-- 2. PRODUCTS
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.products (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  category_id    bigint NOT NULL REFERENCES public.categories (id) ON DELETE RESTRICT,
  name           text NOT NULL,
  description    text NOT NULL,
  price          numeric(12, 2) NOT NULL CHECK (price >= 0),
  sku            text NOT NULL UNIQUE CHECK (sku ~ '^DISCOVERY-[0-9]{3,}$'),
  stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_products_category_id ON public.products (category_id);
CREATE INDEX idx_products_is_active   ON public.products (is_active);

COMMENT ON TABLE public.products IS 'Catalog products. SKU matches DISCOVERY-### used on the site.';

-- ────────────────────────────────────────────────────────────────────────────
-- 3. PRODUCT IMAGES  (exactly 3 per product, ordered via display_order)
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.product_images (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  product_id    bigint NOT NULL REFERENCES public.products (id) ON DELETE CASCADE,
  image_url     text NOT NULL,
  display_order smallint NOT NULL CHECK (display_order BETWEEN 1 AND 3),
  UNIQUE (product_id, display_order)
);

COMMENT ON TABLE public.product_images IS 'Gallery images per product. display_order 1 = primary.';

-- ────────────────────────────────────────────────────────────────────────────
-- 4. CUSTOMERS  (identified by phone number — no accounts)
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.customers (
  id                       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  phone_number             text NOT NULL UNIQUE,
  name                     text,
  discovery_points_balance integer NOT NULL DEFAULT 0,
  created_at               timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.customers IS 'Guest customers keyed by normalized phone number (e.g. +923001234567).';

-- ────────────────────────────────────────────────────────────────────────────
-- 5. SITE SETTINGS  (free shipping / free gift thresholds, etc.)
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.site_settings (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key         text NOT NULL UNIQUE,
  value       numeric(12, 2),
  description text,
  updated_at  timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.site_settings (key, value, description) VALUES
  ('free_shipping_threshold', 5000,  'Order total (PKR) qualifying for free shipping'),
  ('free_gift_threshold',     10000, 'Order total (PKR) qualifying for a free gift')
ON CONFLICT (key) DO NOTHING;

COMMENT ON TABLE public.site_settings IS 'Key/value store for site-wide numeric thresholds. Public read.';

-- ────────────────────────────────────────────────────────────────────────────
-- 6. ORDERS  (qualifies_free_shipping / qualifies_free_gift set by RPC)
-- ────────────────────────────────────────────────────────────────────────────
CREATE SEQUENCE public.order_number_seq START 1000;

CREATE TABLE public.orders (
  id                      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id             bigint NOT NULL REFERENCES public.customers (id) ON DELETE RESTRICT,
  order_number            text NOT NULL UNIQUE DEFAULT ('DISC-' || lpad(nextval('public.order_number_seq')::text, 6, '0')),
  status                  public.order_status NOT NULL DEFAULT 'pending',
  total_amount            numeric(12, 2) NOT NULL CHECK (total_amount >= 0),
  shipping_address        text NOT NULL,
  qualifies_free_shipping boolean NOT NULL DEFAULT false,
  qualifies_free_gift     boolean NOT NULL DEFAULT false,
  created_at              timestamptz NOT NULL DEFAULT now(),
  updated_at              timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_orders_customer_id ON public.orders (customer_id);
CREATE INDEX idx_orders_status      ON public.orders (status);

COMMENT ON TABLE public.orders IS 'Orders. order_number is the human-readable tracking code (DISC-000123). Free shipping / free gift flags are computed by the place_order() RPC against site_settings thresholds.';

-- ────────────────────────────────────────────────────────────────────────────
-- 7. ORDER ITEMS  (price snapshot at purchase time)
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.order_items (
  id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id          bigint NOT NULL REFERENCES public.orders (id) ON DELETE CASCADE,
  product_id        bigint NOT NULL REFERENCES public.products (id) ON DELETE RESTRICT,
  quantity          integer NOT NULL CHECK (quantity > 0),
  price_at_purchase numeric(12, 2) NOT NULL CHECK (price_at_purchase >= 0)
);

CREATE INDEX idx_order_items_order_id   ON public.order_items (order_id);
CREATE INDEX idx_order_items_product_id ON public.order_items (product_id);

-- ────────────────────────────────────────────────────────────────────────────
-- 8. DISCOVERY POINTS LEDGER
-- ────────────────────────────────────────────────────────────────────────────
CREATE TABLE public.discovery_points_ledger (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id   bigint NOT NULL REFERENCES public.customers (id) ON DELETE RESTRICT,
  order_id      bigint REFERENCES public.orders (id) ON DELETE SET NULL,
  points_change integer NOT NULL CHECK (points_change <> 0),
  reason        text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_ledger_customer_id ON public.discovery_points_ledger (customer_id);
CREATE INDEX idx_ledger_order_id    ON public.discovery_points_ledger (order_id);

COMMENT ON TABLE public.discovery_points_ledger IS 'Audit ledger: +earn / -redeem. Balance on customers is a cache.';

-- ────────────────────────────────────────────────────────────────────────────
-- 9. UPDATED_AT TRIGGER FUNCTION  (defined BEFORE any trigger that uses it)
-- ────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ────────────────────────────────────────────────────────────────────────────
-- 10. ATTACH UPDATED_AT TRIGGERS
-- ────────────────────────────────────────────────────────────────────────────
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ────────────────────────────────────────────────────────────────────────────
-- 11. POINTS BALANCE CACHE TRIGGER
-- ────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.refresh_points_balance()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE public.customers c
     SET discovery_points_balance = COALESCE(
       (SELECT SUM(l.points_change)
          FROM public.discovery_points_ledger l
         WHERE l.customer_id = NEW.customer_id), 0)
   WHERE c.id = NEW.customer_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_refresh_points_balance
  AFTER INSERT ON public.discovery_points_ledger
  FOR EACH ROW EXECUTE FUNCTION public.refresh_points_balance();

-- ────────────────────────────────────────────────────────────────────────────
-- 12. ROW LEVEL SECURITY
-- ────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.categories              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discovery_points_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings           ENABLE ROW LEVEL SECURITY;

-- Catalog tables: public read (site must display them).
CREATE POLICY "public_read_categories"      ON public.categories      FOR SELECT TO anon USING (true);
CREATE POLICY "public_read_products"        ON public.products        FOR SELECT TO anon USING (true);
CREATE POLICY "public_read_product_images"  ON public.product_images  FOR SELECT TO anon USING (true);
CREATE POLICY "public_read_site_settings"   ON public.site_settings   FOR SELECT TO anon USING (true);

-- Write tables: anon gets NO direct SELECT/INSERT/UPDATE/DELETE.
-- The only way in is via the SECURITY DEFINER RPCs below.
REVOKE ALL ON public.customers, public.orders, public.order_items, public.discovery_points_ledger FROM anon;
REVOKE ALL ON public.customers, public.orders, public.order_items, public.discovery_points_ledger FROM authenticated;

-- Sequences: anon must not read/advance them directly.
REVOKE ALL ON SEQUENCE public.order_number_seq FROM anon, authenticated;

GRANT SELECT ON public.categories, public.products, public.product_images, public.site_settings TO anon;

-- ────────────────────────────────────────────────────────────────────────────
-- 13. SEED CATEGORIES (reference data — NOT product data)
-- ────────────────────────────────────────────────────────────────────────────
INSERT INTO public.categories (name, slug) VALUES
  ('Build It',          'build-it'),
  ('Game Night',        'game-night'),
  ('Pretend Play',      'pretend-play'),
  ('Action & Outdoor',  'action-outdoor'),
  ('Sports',            'sports'),
  ('Cars',              'cars'),
  ('Drones',            'drones'),
  ('Creative Corner',   'creative-corner'),
  ('School & Everyday', 'schools-everyday')
ON CONFLICT (slug) DO NOTHING;

-- ────────────────────────────────────────────────────────────────────────────
-- 14. ORDER RPCs (SECURITY DEFINER — the ONLY write path for anon)
-- ────────────────────────────────────────────────────────────────────────────
-- Business-rule placeholder for Phase 3:
--   v_points_rate  → points earned per order (TODO(Phase 3): set real rule)
--   COD handling: whether payment_confirmed is set at creation (TODO(Phase 3))

-- 14a. place_order — the ONLY write path for new orders
CREATE OR REPLACE FUNCTION public.place_order(
  p_phone            text,
  p_name             text,
  p_shipping_address text,
  p_items            jsonb   -- [{"sku":"DISCOVERY-001","quantity":2}, ...]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer_id      bigint;
  v_order_id         bigint;
  v_order_number     text;
  v_total            numeric(12, 2) := 0;
  v_points_rate      numeric(12, 2) := 0;  -- TODO(Phase 3): points rule
  v_points_earned    integer := 0;
  v_item             jsonb;
  v_product          record;
  v_free_ship_thr    numeric(12, 2);
  v_free_gift_thr    numeric(12, 2);
  v_qualifies_ship   boolean := false;
  v_qualifies_gift   boolean := false;
BEGIN
  -- Validate input.
  IF p_phone IS NULL OR length(trim(p_phone)) < 7 THEN
    RAISE EXCEPTION 'invalid_phone';
  END IF;
  IF p_shipping_address IS NULL OR length(trim(p_shipping_address)) < 10 THEN
    RAISE EXCEPTION 'invalid_address';
  END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'empty_cart';
  END IF;

  -- Read thresholds from site_settings (single source of truth).
  SELECT value INTO v_free_ship_thr FROM public.site_settings WHERE key = 'free_shipping_threshold';
  SELECT value INTO v_free_gift_thr FROM public.site_settings WHERE key = 'free_gift_threshold';
  v_free_ship_thr := COALESCE(v_free_ship_thr, 0);
  v_free_gift_thr := COALESCE(v_free_gift_thr, 0);

  -- Upsert customer by phone (guest checkout).
  INSERT INTO public.customers (phone_number, name)
  VALUES (trim(p_phone), NULLIF(trim(p_name), ''))
  ON CONFLICT (phone_number) DO UPDATE SET name = COALESCE(NULLIF(trim(p_name), ''), public.customers.name)
  RETURNING id INTO v_customer_id;

  -- Create the order shell (status 'pending'; COD handling TODO(Phase 3)).
  INSERT INTO public.orders (customer_id, shipping_address, total_amount)
  VALUES (v_customer_id, trim(p_shipping_address), 0)
  RETURNING id, order_number INTO v_order_id, v_order_number;

  -- Validate each item against the DB (never trust browser prices).
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT id, price, stock_quantity, is_active
      INTO v_product
      FROM public.products
     WHERE sku = v_item->>'sku';

    IF NOT FOUND THEN
      RAISE EXCEPTION 'unknown_product %', v_item->>'sku';
    END IF;
    IF NOT v_product.is_active THEN
      RAISE EXCEPTION 'product_inactive %', v_item->>'sku';
    END IF;
    IF v_product.stock_quantity < (v_item->>'quantity')::integer THEN
      RAISE EXCEPTION 'insufficient_stock %', v_item->>'sku';
    END IF;

    INSERT INTO public.order_items (order_id, product_id, quantity, price_at_purchase)
    VALUES (v_order_id, v_product.id, (v_item->>'quantity')::integer, v_product.price);

    v_total := v_total + (v_product.price * (v_item->>'quantity')::integer);

    UPDATE public.products
       SET stock_quantity = stock_quantity - (v_item->>'quantity')::integer
     WHERE id = v_product.id;
  END LOOP;

  -- Compute qualifies_* flags from the actual total vs. thresholds.
  v_qualifies_ship := v_total >= v_free_ship_thr;
  v_qualifies_gift := v_total >= v_free_gift_thr;

  -- Finalize the order row with totals + threshold flags.
  UPDATE public.orders
     SET total_amount            = v_total,
         qualifies_free_shipping = v_qualifies_ship,
         qualifies_free_gift     = v_qualifies_gift
   WHERE id = v_order_id;

  -- Award Discovery Points (rule is TODO(Phase 3); currently 0).
  v_points_earned := floor(v_total * v_points_rate)::integer;
  IF v_points_earned > 0 THEN
    INSERT INTO public.discovery_points_ledger (customer_id, order_id, points_change, reason)
    VALUES (v_customer_id, v_order_id, v_points_earned, 'order_placed');
  END IF;

  RETURN jsonb_build_object(
    'order_id',              v_order_id,
    'order_number',          v_order_number,
    'total',                 v_total,
    'qualifies_free_shipping', v_qualifies_ship,
    'qualifies_free_gift',     v_qualifies_gift,
    'points_earned',         v_points_earned
  );
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(text, text, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(text, text, text, jsonb) TO anon;

-- 14b. get_order_by_phone — read path for track-order page
CREATE OR REPLACE FUNCTION public.get_order_by_phone(p_order_number text, p_phone text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'order_number',           o.order_number,
    'status',                 o.status::text,
    'total_amount',           o.total_amount,
    'qualifies_free_shipping', o.qualifies_free_shipping,
    'qualifies_free_gift',    o.qualifies_free_gift,
    'shipping_address',       o.shipping_address,
    'created_at',             o.created_at,
    'customer_name',          c.name,
    'items',                  COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'sku',        p.sku,
        'name',       p.name,
        'quantity',   oi.quantity,
        'price',      oi.price_at_purchase
      ))
      FROM public.order_items oi
      JOIN public.products p ON p.id = oi.product_id
      WHERE oi.order_id = o.id
    ), '[]'::jsonb)
  )
  INTO v_result
  FROM public.orders o
  JOIN public.customers c ON c.id = o.customer_id
  WHERE o.order_number = trim(p_order_number)
    AND c.phone_number = trim(p_phone);

  IF v_result IS NULL THEN
    RETURN jsonb_build_object('error', 'order not found');
  END IF;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_order_by_phone(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_order_by_phone(text, text) TO anon;

COMMIT;

-- ============================================================================
-- ROLLBACK (if ever needed — run manually):
--
-- DROP FUNCTION IF EXISTS public.place_order(text,text,text,jsonb),
--                       public.get_order_by_phone(text,text),
--                       public.set_updated_at(),
--                       public.refresh_points_balance();
-- DROP TABLE IF EXISTS public.discovery_points_ledger,
--                      public.order_items,
--                      public.orders,
--                      public.customers,
--                      public.product_images,
--                      public.products,
--                      public.categories,
--                      public.site_settings CASCADE;
-- DROP SEQUENCE IF EXISTS public.order_number_seq;
-- DROP TYPE IF EXISTS public.order_status;
-- ============================================================================
