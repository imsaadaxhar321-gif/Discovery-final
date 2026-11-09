-- ============================================================================
-- DISCOVERY — PHASE 5 PLACE_ORDER RPC REPLACEMENT
-- Supabase / PostgreSQL
--
-- Replaces public.place_order with the Phase 5 version:
--   • New signature: + p_shipping_tier, p_shipping_fee, p_payment_method,
--                     p_payment_reference (nullable), p_order_notes (nullable)
--   • All discovery_points_ledger / loyalty logic REMOVED (no loyalty program)
--   • total_amount = items_subtotal + shipping_fee (fee includes shipping)
--   • Shipping fee is RECOMPUTED server-side from p_shipping_tier + the
--     server-validated subtotal; a mismatch with the client-sent fee raises
--     'shipping_fee_mismatch' and the order is NOT created.
--   • Status: COD -> 'pending'; JazzCash/EasyPaisa/Bank Transfer ->
--     'payment_pending_verification' (requires 0004 migration enum value)
--   • Product rows are locked (SELECT ... FOR UPDATE) during validation to
--     prevent stock overselling races.
--
-- REQUIRES: migration 0004_phase5_checkout.sql already applied (enum value
--           'payment_pending_verification' + orders columns).
--
-- RUN THIS IN: Supabase Dashboard → SQL Editor → New query → Paste → Run
-- Safe to run once (CREATE OR REPLACE). Wrapped in a transaction.
-- ============================================================================

BEGIN;

-- Drop the OLD 4-arg overload FIRST.
-- CREATE OR REPLACE with a different signature would otherwise leave the
-- Phase 2 function (still containing loyalty-points logic, still grantable
-- to anon) alive as a second overload — that must not persist.
DROP FUNCTION IF EXISTS public.place_order(text, text, text, jsonb);

CREATE OR REPLACE FUNCTION public.place_order(
  p_phone              text,
  p_name               text,
  p_shipping_address   text,
  p_items              jsonb,               -- [{"sku":"DISCOVERY-001","quantity":2}, ...]
  p_shipping_tier      text,                -- 'Standard' | 'Express'
  p_shipping_fee       numeric(12, 2),      -- client display fee; MUST match server recomputation
  p_payment_method     text,                -- 'COD' | 'JazzCash' | 'EasyPaisa' | 'Bank Transfer'
  p_payment_reference  text,                -- nullable; required when method <> 'COD'
  p_order_notes        text                 -- nullable
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_customer_id     bigint;
  v_order_id        bigint;
  v_order_number    text;
  v_items_subtotal  numeric(12, 2) := 0;
  v_shipping_fee    numeric(12, 2) := 0;
  v_total           numeric(12, 2) := 0;
  v_item            jsonb;
  v_product         record;
  v_product_ids     bigint[]  := '{}';
  v_qtys            integer[] := '{}';
  v_free_ship_thr   numeric(12, 2);
  v_free_gift_thr   numeric(12, 2);
  v_status          public.order_status;
  v_idx             integer;
BEGIN
  -- ── Input validation ──────────────────────────────────────────────────────
  IF p_phone IS NULL OR length(trim(p_phone)) < 7 THEN
    RAISE EXCEPTION 'invalid_phone';
  END IF;
  IF p_shipping_address IS NULL OR length(trim(p_shipping_address)) < 10 THEN
    RAISE EXCEPTION 'invalid_address';
  END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'empty_cart';
  END IF;
  IF p_shipping_tier IS NULL OR p_shipping_tier NOT IN ('Standard', 'Express') THEN
    RAISE EXCEPTION 'invalid_shipping_tier';
  END IF;
  IF p_payment_method IS NULL OR p_payment_method NOT IN ('COD', 'JazzCash', 'EasyPaisa', 'Bank Transfer') THEN
    RAISE EXCEPTION 'invalid_payment_method';
  END IF;
  IF p_payment_method <> 'COD'
     AND (p_payment_reference IS NULL OR length(trim(p_payment_reference)) < 6) THEN
    RAISE EXCEPTION 'invalid_payment_reference';
  END IF;

  -- ── Thresholds from site_settings (single source of truth) ────────────────
  SELECT value INTO v_free_ship_thr FROM public.site_settings WHERE key = 'free_shipping_threshold';
  SELECT value INTO v_free_gift_thr FROM public.site_settings WHERE key = 'free_gift_threshold';
  v_free_ship_thr := COALESCE(v_free_ship_thr, 0);
  v_free_gift_thr := COALESCE(v_free_gift_thr, 0);

  -- ── Upsert guest customer by phone (no accounts) ──────────────────────────
  INSERT INTO public.customers (phone_number, name)
  VALUES (trim(p_phone), NULLIF(trim(p_name), ''))
  ON CONFLICT (phone_number) DO UPDATE
    SET name = COALESCE(NULLIF(trim(p_name), ''), public.customers.name)
  RETURNING id INTO v_customer_id;

  -- ── Validate + LOCK all items, accumulate server-side subtotal ────────────
  -- Prices come from products.price — browser values are NEVER trusted.
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    SELECT id, price, stock_quantity, is_active
      INTO v_product
      FROM public.products
     WHERE sku = v_item->>'sku'
     FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'unknown_product %', v_item->>'sku';
    END IF;
    IF NOT v_product.is_active THEN
      RAISE EXCEPTION 'product_inactive %', v_item->>'sku';
    END IF;
    IF v_product.stock_quantity < (v_item->>'quantity')::integer THEN
      RAISE EXCEPTION 'insufficient_stock %', v_item->>'sku';
    END IF;

    v_product_ids := v_product_ids || v_product.id;
    v_qtys        := v_qtys        || (v_item->>'quantity')::integer;
    v_items_subtotal := v_items_subtotal + (v_product.price * (v_item->>'quantity')::integer);
  END LOOP;

  -- ── SECURITY: recompute shipping fee server-side; reject mismatches ───────
  IF p_shipping_tier = 'Express' THEN
    v_shipping_fee := 600;                                   -- never free
  ELSIF v_items_subtotal >= v_free_ship_thr THEN
    v_shipping_fee := 0;                                     -- free standard
  ELSE
    v_shipping_fee := 250;
  END IF;

  IF p_shipping_fee IS DISTINCT FROM v_shipping_fee THEN
    RAISE EXCEPTION 'shipping_fee_mismatch';
  END IF;

  -- ── Status by payment method ───────────────────────────────────────────────
  IF p_payment_method = 'COD' THEN
    v_status := 'pending';
  ELSE
    v_status := 'payment_pending_verification';
  END IF;

  v_total := v_items_subtotal + v_shipping_fee;

  -- ── Insert order (single write, final values) ─────────────────────────────
  INSERT INTO public.orders (
    customer_id, status, total_amount, shipping_address,
    shipping_tier, shipping_fee, payment_method, payment_reference, order_notes,
    qualifies_free_shipping, qualifies_free_gift
  )
  VALUES (
    v_customer_id, v_status, v_total, trim(p_shipping_address),
    p_shipping_tier, v_shipping_fee, p_payment_method,
    NULLIF(trim(p_payment_reference), ''), NULLIF(trim(p_order_notes), ''),
    v_items_subtotal >= v_free_ship_thr, v_items_subtotal >= v_free_gift_thr
  )
  RETURNING id, order_number INTO v_order_id, v_order_number;

  -- ── Insert order_items + decrement stock (rows already locked above) ──────
  FOR v_idx IN 1 .. array_length(v_product_ids, 1)
  LOOP
    INSERT INTO public.order_items (order_id, product_id, quantity, price_at_purchase)
    SELECT v_order_id, v_product_ids[v_idx], v_qtys[v_idx], price
      FROM public.products
     WHERE id = v_product_ids[v_idx];

    UPDATE public.products
       SET stock_quantity = stock_quantity - v_qtys[v_idx]
     WHERE id = v_product_ids[v_idx];
  END LOOP;

  -- ── Success payload ────────────────────────────────────────────────────────
  RETURN jsonb_build_object(
    'order_id',                v_order_id,
    'order_number',            v_order_number,
    'total',                   v_total,
    'shipping_fee',            v_shipping_fee,
    'qualifies_free_shipping', v_items_subtotal >= v_free_ship_thr,
    'qualifies_free_gift',     v_items_subtotal >= v_free_gift_thr
  );
END;
$$;

-- Grants: anon may EXECUTE (SECURITY DEFINER bypasses RLS for the writes).
REVOKE ALL ON FUNCTION public.place_order(text, text, text, jsonb, text, numeric(12,2), text, text, text) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.place_order(text, text, text, jsonb, text, numeric(12,2), text, text, text) TO anon;

COMMIT;
