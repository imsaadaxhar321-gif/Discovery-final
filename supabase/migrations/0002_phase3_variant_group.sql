-- ============================================================================
-- DISCOVERY — PHASE 3 (PART A) MIGRATION
-- Supabase / PostgreSQL
--
-- Adds: variant_group (nullable text) to public.products.
--
-- Purpose: Products that are color/style variants of the same item can share
--   the same variant_group value (e.g. "pouch-a4"). This is purely for future
--   grouping — no foreign keys, no variant-switching UI or logic yet.
--
-- RUN THIS IN: Supabase Dashboard → SQL Editor → New query → Paste → Run
-- Safe to run once. Wrapped in a transaction.
-- ============================================================================

BEGIN;

-- ────────────────────────────────────────────────────────────────────────────
-- 1. VARIANT GROUP (nullable, free-form text label)
-- ────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.products
  ADD COLUMN variant_group text;

COMMENT ON COLUMN public.products.variant_group IS
  'Optional free-form label grouping color/style variants of the same item '
  '(e.g. "pouch-a4" for a pouch in blue/black/green). Null for standalone '
  'products. Display/grouping logic is a future phase — no FK, no UI yet.';

COMMIT;

-- ============================================================================
-- ROLLBACK (if ever needed — run manually):
--
-- ALTER TABLE public.products DROP COLUMN variant_group;
-- ============================================================================
