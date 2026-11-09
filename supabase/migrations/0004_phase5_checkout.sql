-- ============================================================================
-- DISCOVERY — PHASE 5 CHECKOUT MIGRATION
-- Supabase / PostgreSQL
--
-- 1. Add 'payment_pending_verification' to the order_status enum.
-- 2. Add checkout columns to public.orders:
--      shipping_tier, shipping_fee, payment_method, payment_reference, order_notes
-- 3. Fix stale free_gift_threshold from 10000 -> 6000 (matches CART.md/Phase 4D).
--
-- RUN THIS IN: Supabase Dashboard → SQL Editor → New query → Paste → Run
-- Safe to run once. Wrapped in a transaction. Idempotent where possible.
-- ============================================================================

BEGIN;

-- 1. Add new enum value (safe to add without dropping existing)
ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'payment_pending_verification';

-- 2. Add new columns to orders table
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS shipping_tier     text NOT NULL DEFAULT 'Standard',
  ADD COLUMN IF NOT EXISTS shipping_fee      numeric(12, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  ADD COLUMN IF NOT EXISTS payment_method    text NOT NULL DEFAULT 'COD',
  ADD COLUMN IF NOT EXISTS payment_reference text,
  ADD COLUMN IF NOT EXISTS order_notes       text;

-- 3. Fix stale gift threshold (DB has 10000, should be 6000 per CART.md)
UPDATE public.site_settings
   SET value = 6000, description = 'Order total (PKR) qualifying for a free gift'
 WHERE key = 'free_gift_threshold';

COMMIT;
