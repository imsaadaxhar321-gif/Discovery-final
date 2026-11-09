# CHECKOUT.md: Phase 5 Guest Checkout Specification

> **Version**: v3 (Step 2 — Security hardening + UX/states)
> **Date**: 2026-08-18

---

## 0. Step 1 Audit Findings (Resolved Issues)

### Issue 1: Dead `discovery_points_ledger` code in `place_order`
**Resolution**: The `place_order` RPC will be rewritten to **remove all points/loyalty logic** (lines 279–280, 355–360 of the existing RPC). The loyalty program was replaced by the shipping+gift progress bars in Phase 4D. No `discovery_points_ledger` writes will occur in the checkout path.

### Issue 2: `total_amount` does not include shipping fee
**Resolution**: The updated RPC will accept `p_shipping_fee` as a parameter and set:
```
total_amount = items_subtotal + p_shipping_fee
```
This ensures the stored total reflects the actual amount the customer pays.

### Issue 3: Product stock query results
**Query result**: All 9 products in the database have valid, non-null `stock_quantity` values. No products are null or zero — no affected products to flag. The RPC's stock validation logic is safe to proceed as-is.

> Confirmed: the DB holds exactly **9 products** (Cars ×4, Build It ×2, School & Everyday ×3). The `products_template.csv` has 10 records; **"Frost Ice Castle Building Set" was deliberately removed** (missing images) and is NOT part of this phase's scope — no re-insertion will occur.

### Issue 4: Extended RPC parameter list
**Resolution**: The new `place_order` signature accepts these additional parameters:
- `p_shipping_tier` (text) — 'Standard' or 'Express'
- `p_shipping_fee` (numeric) — the calculated fee for the chosen tier
- `p_payment_method` (text) — 'COD', 'JazzCash', 'EasyPaisa', or 'Bank Transfer'
- `p_payment_reference` (text, nullable) — transaction reference for non-COD methods
- `p_order_notes` (text, nullable) — optional delivery instructions

The function body stores these on the order row and sets status:
- COD → `'pending'`
- JazzCash/EasyPaisa/Bank Transfer → `'payment_pending_verification'`

A new migration (`0004_phase5_checkout.sql`) will:
- Add `payment_pending_verification` to the `order_status` enum.
- Add columns `shipping_tier`, `shipping_fee`, `payment_method`, `payment_reference`, `order_notes` to `public.orders`.

### Issue 5: `site_settings` threshold values
**Query result**:
| Key | DB Value | Expected (CART.md/Phase 4D) | Match? |
|:---|:---|:---|:---|
| `free_shipping_threshold` | **5000** | 5000 | ✅ Yes |
| `free_gift_threshold` | **10000** | **6000** | ❌ **NO — MISMATCH** |

> [!WARNING]
> The database stores `free_gift_threshold = 10000`, but CART.md and Phase 4D both specify Rs. 6,000. This mismatch means the cart drawer's gift progress bar (which reads from `site-settings.js` or hardcoded constants in `site-shell.js`) may display a different threshold than what the server-side `place_order` RPC uses.
>
> **Recommendation**: Update the DB value to 6000 to match CART.md and the client-side code. This will be done in the `0004_phase5_checkout.sql` migration as an `UPDATE` statement.

---

## 1. Data Flow: From LocalStorage to Supabase

The transition from "shopping" to "ordered" follows this sequence:

1. **Checkout Initialization**: `checkout.html` reads `discovery_cart` from `localStorage`. If empty, the user is redirected to `new-arrivals.html`.
2. **Order Summary**: The sidebar renders items from `localStorage` and computes subtotal, shipping fee, and gift progress using the same logic as `site-shell.js`'s `updateTotals()`.
3. **User Submission**: User fills the guest form (Phone, Name, Address) and selects a payment method + shipping tier.
4. **Place Order Trigger**: On "Place Order" click:
   - Validate all form fields locally (inline errors on failure).
   - Compute `shipping_fee` based on chosen tier and subtotal.
   - Call the **updated** `public.place_order` RPC with all parameters (see Section 2 below).
   - The RPC validates items against the DB (never trusts browser prices), upserts the customer by phone, creates the order with correct status, and decrements stock.
5. **Success Handling**:
   - Clear `discovery_cart` from `localStorage`.
   - Redirect to `order-confirmation.html?order=DISC-XXXXXX`.
   - Show the unique order number and payment instructions (if non-COD).

---

## 2. Final `place_order` RPC Signature

```sql
CREATE OR REPLACE FUNCTION public.place_order(
  p_phone              text,
  p_name               text,
  p_shipping_address   text,
  p_items              jsonb,              -- [{"sku":"DISCOVERY-001","quantity":2}, ...]
  p_shipping_tier      text,               -- 'Standard' | 'Express'
  p_shipping_fee       numeric(12, 2),     -- Client's display fee — MUST match server recomputation or order is rejected
  p_payment_method     text,               -- 'COD' | 'JazzCash' | 'EasyPaisa' | 'Bank Transfer'
  p_payment_reference  text,               -- nullable (transaction ref for non-COD)
  p_order_notes        text                -- nullable (delivery instructions)
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
```

### What the RPC does (step by step):
1. Validates `p_phone` (min 7 chars after trim) and `p_shipping_address` (min 10 chars).
2. Validates `p_items` is a non-empty JSON array.
3. Validates `p_payment_method` is one of the four allowed values AND `p_shipping_tier` is `'Standard'` or `'Express'`.
4. Reads `free_shipping_threshold` and `free_gift_threshold` from `site_settings`.
5. **Upserts** the customer by phone (guest checkout — no accounts):
   ```sql
   INSERT INTO public.customers (phone_number, name)
   VALUES (trim(p_phone), NULLIF(trim(p_name), ''))
   ON CONFLICT (phone_number) DO UPDATE
     SET name = COALESCE(NULLIF(trim(p_name), ''), public.customers.name)
   RETURNING id INTO v_customer_id;
   ```
6. Iterates each item: validates SKU exists, product is active, stock is sufficient, inserts `order_items`, decrements `products.stock_quantity`, accumulates the **server-side subtotal** from `products.price` (never trusts browser prices).
7. **Recomputes the shipping fee server-side** from `p_shipping_tier` + the validated subtotal (Section 7 formula). If the client's `p_shipping_fee` does not equal the computed value, `RAISE EXCEPTION 'shipping_fee_mismatch'` — the order is NOT created.
8. Creates the order row with:
   - status by payment method: COD → `'pending'`; JazzCash / EasyPaisa / Bank Transfer → `'payment_pending_verification'`
   - `total_amount = items_subtotal + v_shipping_fee` (server-computed fee only)
   - `shipping_tier`, `shipping_fee` (server-computed), `payment_method`, `payment_reference` (nullable), `order_notes` (nullable)
9. Sets `qualifies_free_shipping` and `qualifies_free_gift` from thresholds.
10. Returns `jsonb` with `order_id`, `order_number`, `total`, `shipping_fee`, `qualifies_free_shipping`, `qualifies_free_gift`.

### What was removed:
- All `discovery_points_ledger` writes (points balance, points earned).
- All points-related variables (`v_points_rate`, `v_points_earned`).

### GRANT statement:
```sql
REVOKE ALL ON FUNCTION public.place_order(text,text,text,jsonb,text,numeric,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(text,text,text,jsonb,text,numeric,text,text,text) TO anon;
```

---

## 3. Orders Table Schema (Final)

### `public.orders` — existing columns (unchanged)
| Column | Type | Constraints |
|:---|:---|:---|
| `id` | bigint | PK, generated always as identity |
| `customer_id` | bigint | NOT NULL, FK → `customers(id)` ON DELETE RESTRICT |
| `order_number` | text | NOT NULL, UNIQUE, default `DISC-XXXXXX` |
| `status` | `order_status` | NOT NULL, default `'pending'` |
| `total_amount` | numeric(12,2) | NOT NULL, CHECK ≥ 0 |
| `shipping_address` | text | NOT NULL |
| `qualifies_free_shipping` | boolean | NOT NULL, default false |
| `qualifies_free_gift` | boolean | NOT NULL, default false |
| `created_at` | timestamptz | NOT NULL, default now() |
| `updated_at` | timestamptz | NOT NULL, default now() |

### New columns (added via `0004_phase5_checkout.sql`)
| Column | Type | Constraints |
|:---|:---|:---|
| `shipping_tier` | text | NOT NULL, default `'Standard'` |
| `shipping_fee` | numeric(12,2) | NOT NULL, default 0, CHECK ≥ 0 |
| `payment_method` | text | NOT NULL, default `'COD'` |
| `payment_reference` | text | Nullable |
| `order_notes` | text | Nullable |

### `public.order_items` — unchanged
| Column | Type | Constraints |
|:---|:---|:---|
| `id` | bigint | PK, generated always as identity |
| `order_id` | bigint | NOT NULL, FK → `orders(id)` ON DELETE CASCADE |
| `product_id` | bigint | NOT NULL, FK → `products(id)` ON DELETE RESTRICT |
| `quantity` | integer | NOT NULL, CHECK > 0 |
| `price_at_purchase` | numeric(12,2) | NOT NULL, CHECK ≥ 0 |

---

## 4. `order_status` Enum (Final)

```sql
CREATE TYPE public.order_status AS ENUM (
  'pending',
  'payment_pending_verification',  -- NEW: added in 0004_phase5_checkout.sql
  'payment_confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded'
);
```

---

## 5. Migration: `0004_phase5_checkout.sql`

```sql
BEGIN;

-- 1. Add new enum value (safe to add without dropping existing)
ALTER TYPE public.order_status ADD VALUE IF NOT EXISTS 'payment_pending_verification';

-- 2. Add new columns to orders table
ALTER TABLE public.orders
  ADD COLUMN shipping_tier     text NOT NULL DEFAULT 'Standard',
  ADD COLUMN shipping_fee      numeric(12, 2) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0),
  ADD COLUMN payment_method    text NOT NULL DEFAULT 'COD',
  ADD COLUMN payment_reference text,
  ADD COLUMN order_notes       text;

-- 3. Fix stale gift threshold (DB has 10000, should be 6000 per CART.md)
UPDATE public.site_settings
   SET value = 6000, description = 'Order total (PKR) qualifying for a free gift'
 WHERE key = 'free_gift_threshold';

COMMIT;
```

---

## 6. Form Validation Rules

| Field | Required? | Validation Rule |
|:---|:---|:---|
| **First Name** | Yes | Min 2 characters. |
| **Last Name** | Yes | Min 2 characters. |
| **Phone** | Yes | Must start with `+92` (prefix auto-added if missing) followed by 10 digits. Regex: `^\+92\d{10}$` |
| **Email** | **Optional** | Not required for checkout. |
| **Street Address** | Yes | Min 5 characters. |
| **City** | Yes | Min 3 characters. |
| **Area / District** | Yes | Min 3 characters. |
| **Postal Code** | Yes | 5 digits. Regex: `^\d{5}$` |
| **Country** | Yes (locked) | "Pakistan" — non-editable, not submitted as a field. |
| **Shipping Tier** | Yes | Must be 'Standard' or 'Express'. |
| **Payment Method** | Yes | Must be one of: 'COD', 'JazzCash', 'EasyPaisa', 'Bank Transfer'. |
| **Reference #** | Conditional | **Required** if payment method is NOT 'COD'. Min 6 characters. |

**Failure State**: Invalid fields show red borders (`border-error`) and helper text (`text-error`). Submission button is blocked until all required fields pass validation.

---

## 7. Shipping Fee Calculation (Formula)

**Client-side** (for the order summary sidebar):

```
IF shipping_tier = 'Express':
    shipping_fee = 600                          // Always, regardless of subtotal

IF shipping_tier = 'Standard':
    IF subtotal >= 5000:  shipping_fee = 0      // Free shipping
    ELSE:                shipping_fee = 250
```

**Server-side** (in `place_order` RPC) — **SECURITY REQUIREMENT**:
The RPC does **NOT** trust the client-sent `p_shipping_fee`. It recomputes the fee from `p_shipping_tier` and the **server-validated** items subtotal (prices pulled from `products.price`, never browser values) using the identical formula:

```
v_shipping_fee := CASE
  WHEN p_shipping_tier = 'Express'          THEN 600
  WHEN subtotal >= free_shipping_threshold THEN 0
  ELSE 250
END;
```

If `p_shipping_fee <> v_shipping_fee`, the RPC raises `shipping_fee_mismatch` and the order is **NOT created**. The client's fee is used only for the pre-submit display; the database always stores the server-computed fee, and `total_amount = subtotal + v_shipping_fee`.

**Total formula**:
```
total_amount = items_subtotal + shipping_fee
```

---

## 8. Payment Method UI Behavior

Selecting a payment method (radio button) triggers an **animated reveal** of the method-specific panel:

### Animation
- **Pattern**: Reuse the site's existing `custom-bezier` expand/collapse (same as `site-shell.js` accordion).
- **CSS**: `max-height: 0 → auto` + `opacity: 0 → 1` with `transition: all 0.5s cubic-bezier(0.22,1,0.36,1)`.
- **Collapse**: When switching methods, the old panel collapses before the new one expands.

### What each method reveals:

| Method | Panel Content |
|:---|:---|
| **COD** | No panel — text: "Pay at your doorstep when your order arrives." |
| **JazzCash** | Static QR image (payment-assets/jazzcash.jpg) + account number display + account title + "Enter Transaction Reference" input field |
| **EasyPaisa** | Same pattern as JazzCash with EasyPaisa account details |
| **Bank Transfer** | Static QR image (payment-assets/ubl.jpg) + bank name + account number + account title + "Enter Transaction Reference" input field |

### QR Code Images
- **Source**: Static, authentic "receive money" QR images exported directly from each provider app (JazzCash, EasyPaisa, UBL).
- **Location**: `/payment-assets/*.jpg` (jazzcash.jpg, easypaisa.jpg, ubl.jpg).
- **NOT generated client-side** — provider QR codes use each provider's own proprietary payment protocol (routing/merchant data), so a generic qrcode.js-generated QR cannot be scanned as a real payment.

### Config Structure (`js/config.js`)
```javascript
window.DISCOVERY_PAYMENT_CONFIG = {
  jazzcash:  { number: "0300-XXXXXXX", title: "DISCOVERY RETAIL" },
  easypaisa: { number: "0300-XXXXXXX", title: "DISCOVERY RETAIL" },
  bank: {
    name: "Bank Name",
    title: "DISCOVERY RETAIL",
    accountNumber: "XXXX-XXXX-XXXX-XXXX",
    iban: "PKXX XXXX XXXX XXXX XXXX XXXX"
  }
};
```
## CUSTOMERS SEE: Static image, plus a copyable fallback of the account number/IBAN displayed asclear text beside each QR image.

### Place Order Button State (Duplicate-Submission Guard)

1. On click of "Place Order":
   - Button is **disabled immediately** (`disabled` attribute + `opacity-50 cursor-not-allowed` classes).
   - Label switches to a loading state: spinner icon (material symbol with `animate-spin`) + "PLACING ORDER…".
   - All form inputs are visually locked (disabled + `pointer-events-none`) to prevent mutation mid-flight.
2. The button stays in this state until one of:
   - **Success** → page redirects to `order-confirmation.html?order=DISC-XXXXXX` (state irrelevant post-nav).
   - **Error** → button re-enables, original label restored, inputs re-enabled, form remains editable and re-submittable.
3. This guard prevents duplicate orders from double-clicks, slow connections, or accidental Enter-key resubmission.

### Error Handling (place_order failure)

If `place_order` throws (RPC error, network failure, stock-out, validation error):

| Failure | Customer-Facing Behavior |
|:---|:---|
| **Network failure** (fetch rejected) | Inline error banner above the Place Order button: "We couldn't reach our servers. Check your connection and try again." Button re-enables. Form data intact. |
| **Stock ran out mid-checkout** (`insufficient_stock <sku>`) | Error banner: "One or more items in your cart just sold out. Update your cart and try again." Cart is NOT cleared. Button re-enables. |
| **Unknown/inactive product** (`unknown_product` / `product_inactive`) | Error banner: "One or more items are no longer available. Please review your cart." Cart not cleared. |
| **Shipping fee mismatch** (`shipping_fee_mismatch`) | Error banner: "Shipping costs changed. Please review your order and try again." Order NOT created. |
| **Invalid input** (phone/address errors from RPC) | Same inline field errors as client-side validation, plus a generic banner: "Please check the highlighted fields." |

General rules:
- The customer's form data (name, phone, address, payment method, reference) is **preserved** — nothing resets on error.
- The cart in `localStorage` is **never cleared on error** — only on success.
- Errors are always **inline and visible** (banner + field-level), never silent, never a browser alert.
- The error details are logged to `console.error` for diagnosis; no raw error text is shown to the customer.

---

## 9. Order Summary Sidebar

### Shared Principle: Single Source of Truth
The checkout sidebar **reuses the exact same logic** from `site-shell.js`'s `updateTotals()` — not a reimplementation. This follows the same pattern as the shared product card module from Phase 4C.

### Components:
1. **Product List**: Minimalist rows with thumbnail, name, subcategory, qty, price — read from `localStorage`.
2. **Free Shipping Progress Bar**: Identical to cart drawer — threshold Rs. 5,000.
3. **Free Gift Progress Bar**: Identical to cart drawer — threshold Rs. 6,000 (visible only after shipping goal met).
4. **Shipping Fee Line Item**: Dynamically shows "FREE" (green) or "PKR 250" / "PKR 600" based on tier selection.
5. **Subtotal → Total**: Animated number transition matching `site-shell.js`'s `animateNumber()`.

---

## 10. Order Status Logic (Final)

| Payment Method | Initial Status | Meaning |
|:---|:---|:---|
| Cash on Delivery | `'pending'` | Standard fulfillment — pay on arrival |
| JazzCash | `'payment_pending_verification'` | Awaiting manual confirmation via Supabase dashboard |
| EasyPaisa | `'payment_pending_verification'` | Awaiting manual confirmation via Supabase dashboard |
| Bank Transfer | `'payment_pending_verification'` | Awaiting manual confirmation via Supabase dashboard |

**No admin panel exists yet** — payment verification is done directly via the Supabase dashboard SQL editor until a post-launch admin phase is built.

---

## 11. Post-Order Behavior

1. **Clear Cart**: `localStorage.removeItem('discovery_cart')`
2. **Update Cart Count**: `window.DiscoveryShell.updateCartCount()` (sets badge to 0)
3. **Redirect**: `window.location.href = 'order-confirmation.html?order=DISC-XXXXXX'`
4. **Confirmation Page** (`order-confirmation.html`):
   - Reads `order_number` from URL params.
   - Displays:
     - Success animation/icon
     - Order number (large, prominent)
     - Shipping address recap
     - Payment method used
     - If non-COD: "Your payment is being verified. You will receive confirmation within 24 hours."
     - If COD: "Your order is confirmed. Pay Rs. X,XXX on delivery."
   - "Continue Shopping" button → `new-arrivals.html`
   - "Track Order" button → `track-order.html` (placeholder until Phase 6)

---

## 12. Test Checklist

### Empty Cart Guard
- [ ] Visiting `/checkout.html` with empty `discovery_cart` redirects to `/new-arrivals.html`
- [ ] Cart count badge shows 0 on checkout page

### Form Validation
- [ ] Submitting with empty name shows inline error
- [ ] Submitting with phone missing `+92` prefix auto-adds it
- [ ] Submitting with phone < 10 digits after prefix shows error
- [ ] Submitting with empty street address shows error
- [ ] Submitting with empty city shows error
- [ ] Submitting with non-5-digit postal code shows error
- [ ] All errors clear when fields are corrected

### Shipping Fee Calculation
- [ ] Standard + subtotal < 5000 → fee is PKR 250
- [ ] Standard + subtotal >= 5000 → fee is FREE (PKR 0)
- [ ] Express + subtotal < 5000 → fee is PKR 600
- [ ] Express + subtotal >= 5000 → fee is still PKR 600 (never free)
- [ ] Total updates dynamically when switching tiers

### Payment Method UI
- [ ] Selecting COD → no panel revealed, just helper text
- [ ] Selecting JazzCash → panel expands with QR code + account + reference input
- [ ] Selecting EasyPaisa → panel expands with correct QR/account
- [ ] Selecting Bank Transfer → panel expands with bank details + reference input
- [ ] Switching methods → old panel collapses, new one expands (smooth animation)
- [ ] Static QR image renders for each method (JazzCash, EasyPaisa, Bank Transfer)

### Payment Reference Validation
- [ ] COD → reference field not required, submission succeeds
- [ ] Non-COD with empty reference → submission blocked with error
- [ ] Non-COD with reference ≥ 6 chars → submission succeeds

### Button State & Error Handling
- [ ] Place Order button disables + shows "PLACING ORDER…" spinner immediately on click
- [ ] Double-click / rapid Enter during submission creates only ONE order
- [ ] Network failure → button re-enables, inline banner shown, form data intact, resubmission works
- [ ] Stock-out error → button re-enables, error names the item, cart NOT cleared
- [ ] `shipping_fee_mismatch` → order NOT created, banner shown
- [ ] On success, cart cleared + redirect happens once

### Supabase Integration
- [ ] Order appears in `orders` table with correct `customer_id`, `total_amount`, `shipping_address`
- [ ] Order has correct `shipping_tier`, `shipping_fee`, `payment_method`
- [ ] `shipping_fee` stored equals the SERVER-computed value; a tampered client fee is rejected with `shipping_fee_mismatch` and no order is created
- [ ] `payment_reference` stored for non-COD, null for COD
- [ ] `order_notes` stored when provided
- [ ] COD order status = `'pending'`
- [ ] Non-COD order status = `'payment_pending_verification'`
- [ ] `order_items` rows exist with correct SKUs, quantities, and `price_at_purchase`
- [ ] `products.stock_quantity` decremented correctly
- [ ] Customer upserted in `customers` table by phone number
- [ ] `qualifies_free_shipping` and `qualifies_free_gift` set correctly

### Post-Order Flow
- [ ] `discovery_cart` cleared from localStorage
- [ ] Cart count badge reset to 0
- [ ] Redirected to `order-confirmation.html?order=DISC-XXXXXX`
- [ ] Confirmation page displays order number, address, payment method

### Progress Bars (Regression)
- [ ] Free Shipping bar shows correct progress for current subtotal
- [ ] Free Gift bar hidden below Rs. 5,000, visible above
- [ ] Both bars update dynamically as items are added/removed in cart
- [ ] "Shipping" line item shows "FREE" / "PKR 250" correctly
- [ ] No console errors

### Site Shell / Header
- [ ] Header and announcement bar render correctly on checkout page
- [ ] Cart drawer still opens/closes (though de-emphasized)
- [ ] No regression to other pages (cart, product detail, categories)
