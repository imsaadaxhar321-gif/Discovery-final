# CART.md: Cart Progress Bars Specification

## 1. Cart State and Structure

- **Storage Mechanism**: Cart state is stored in `localStorage` under the key `discovery_cart`.
- **Dynamic Logic Confirmation**: The cart drawer's existing shipping progress bar is **dynamically updated** by `updateTotals()` in `site-shell.js`. This function calculates the subtotal, updates the progress bar width, changes the label text, and recalculates shipping/total based on the defined thresholds. The implementation for the new gift bar will hook into this same dynamic update mechanism.
- **Data Shape**: An array of objects, where each object represents a cart item.
  ```javascript
  [
    {
      sku: String,            // Unique product identifier
      name: String,           // Product name
      price: Number,          // Numeric price of the product
      priceText: String,      // Formatted price string (e.g., "PKR 45,999")
      image: String,          // URL of the product image
      subcategory_name: String, // Name of the subcategory
      qty: Number             // Quantity of this item in the cart
    },
    // ... more cart items
  ]
  ```

## 2. Free Shipping and Free Gift Business Rules

- **Free Shipping Threshold**: Unlocks at cart subtotal >= Rs. 5,000.
- **Free Mystery Gift Threshold**: Unlocks at cart subtotal >= Rs. 6,000.
- **Cart Total Definition**: "Cart total" for these thresholds refers to the **pre-shipping subtotal of items only**. It does not include shipping costs, estimated taxes, or any potential future discounts.

## 3. Progress Bar Behavior (Two Independent, Stacked Bars)

The design will feature **two independent progress bars stacked vertically**. The Free Gift progress bar will only become visible once the Free Shipping threshold has been met. This approach helps focus the user on one goal at a time.

### Free Shipping Progress Bar

- **Threshold**: Rs. 5,000
- **Appearance before threshold**:
  - Text: "FREE SHIPPING GOAL" (left), "PKR X,XXX AWAY" (right, in primary color).
  - Bar: Fills from 0% to 100% based on `(current_subtotal / 5000) * 100`. The progress bar fill will be `bg-primary`.
- **Appearance at/above threshold**:
  - Text: "FREE SHIPPING GOAL" (left), "FREE SHIPPING UNLOCKED" (right, in green).
  - Bar: 100% full, `bg-primary`.
- **Reversion**: If subtotal drops below Rs. 5,000, it reverts to "PKR X,XXX AWAY".
- **Animation**: Smooth `transition-all duration-1000` with `cubic-bezier(0.22,1,0.36,1)` for width changes.

### Free Gift Progress Bar (Visible only after Free Shipping is unlocked)

- **Threshold**: Rs. 6,000
- **Appearance before threshold (Free Shipping unlocked, Free Gift not yet)**:
  - Text: "FREE GIFT GOAL" (left), "PKR X,XXX AWAY" (right, in primary color).
  - Bar: Fills from 0% to 100% based on `((current_subtotal - 5000) / 1000) * 100`.
  - **Implementation Requirement**: The fill percentage calculation MUST be clamped between 0 and 100. The gift bar element MUST be hidden (e.g., via `hidden` class or CSS) if the subtotal is below Rs. 5,000.
- **Appearance at/above threshold**:
  - Text: "FREE GIFT GOAL" (left), "FREE GIFT UNLOCKED!" (right, in green).
  - Bar: 100% full, `bg-primary`.
- **Reversion**: If subtotal drops below Rs. 6,000 (but remains above Rs. 5,000), it reverts to "PKR X,XXX AWAY". If subtotal drops below Rs. 5,000, the Free Gift progress bar becomes hidden.
- **Animation**: Smooth `transition-all duration-1000` with `cubic-bezier(0.22,1,0.36,1)` for width changes.

## 4. Shipping Fee Line Item Logic

- **Default State**: When subtotal < Rs. 5,000, "Shipping" is displayed as "PKR 250" (or current fee) and included in the Total.
- **Unlocked State**: When subtotal >= Rs. 5,000 (Free Shipping unlocked):
  - "Shipping" line item must update to display "FREE" (or "Rs. 0").
  - The Total at the bottom must automatically recalculate to exclude the shipping fee.

## 5. Test Checklist

- [ ] Cart drawer appears correctly empty at Rs. 0 subtotal (empty state shown).
- [ ] Shipping progress bar updates in real-time as items are added/removed.
- [ ] Gift progress bar appears only after Rs. 5,000 subtotal is reached.
- [ ] Gift progress bar updates in real-time as items are added/removed (once visible).
- [ ] Shipping bar correctly shows "PKR X,XXX AWAY" and progress fill before Rs. 5,000.
- [ ] Shipping bar correctly shows "FREE SHIPPING UNLOCKED" (green text, 100% fill) at/above Rs. 5,000.
- [ ] Gift bar correctly shows "PKR X,XXX AWAY" and progress fill (from Rs. 5,000 to Rs. 6,000) when subtotal is between Rs. 5,000 and Rs. 6,000.
- [ ] Gift bar correctly shows "FREE GIFT UNLOCKED!" (green text, 100% fill) at/above Rs. 6,000.
- [ ] Both bars correctly revert if items are removed and total drops below a threshold.
- [ ] "Shipping" line item updates correctly to "FREE" / "Rs. 0" when Free Shipping threshold met.
- [ ] Total recalculates correctly when Free Shipping is applied.
- [ ] Cart state (items, quantities, progress) persists correctly across page reloads.
- [ ] No console errors related to cart logic or progress bars.
