---
name: Cinematic Commerce
colors:
  surface: '#FFFFFF'
  surface-dim: '#F5F2F0'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f0f3ff'
  surface-container: '#e7eefe'
  surface-container-high: '#e2e8f8'
  surface-container-highest: '#dce2f3'
  on-surface: '#151c27'
  on-surface-variant: '#494454'
  inverse-surface: '#121212'
  inverse-on-surface: '#ebf1ff'
  outline: '#7b7486'
  outline-variant: '#cbc3d7'
  surface-tint: '#6d3bd7'
  primary: '#6b38d4'
  on-primary: '#ffffff'
  primary-container: '#8455ef'
  on-primary-container: '#fffbff'
  inverse-primary: '#d0bcff'
  secondary: '#5f5e5e'
  on-secondary: '#ffffff'
  secondary-container: '#e5e2e1'
  on-secondary-container: '#656464'
  tertiary: '#5c5c5b'
  on-tertiary: '#ffffff'
  tertiary-container: '#757474'
  on-tertiary-container: '#fffcfb'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e9ddff'
  primary-fixed-dim: '#d0bcff'
  on-primary-fixed: '#23005c'
  on-primary-fixed-variant: '#5516be'
  secondary-fixed: '#e5e2e1'
  secondary-fixed-dim: '#c8c6c5'
  on-secondary-fixed: '#1c1b1b'
  on-secondary-fixed-variant: '#474646'
  tertiary-fixed: '#e4e2e1'
  tertiary-fixed-dim: '#c8c6c5'
  on-tertiary-fixed: '#1b1c1b'
  on-tertiary-fixed-variant: '#474746'
  background: '#f9f9ff'
  on-background: '#151c27'
  surface-variant: '#dce2f3'
  glass-bg: rgba(255, 255, 255, 0.8)
  accent-purple-light: '#C4B5FD'
typography:
  display-hero:
    fontFamily: Inter
    fontSize: 64px
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.04em
  headline-lg:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  label-caps:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '700'
    lineHeight: '1.0'
    letterSpacing: 0.1em
  utility-badge:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '600'
    lineHeight: '1.0'
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  container-max: 1440px
  gutter: 24px
  margin-desktop: 64px
  margin-mobile: 20px
  section-gap: 120px
  component-gap: 32px
---

## Brand & Style

This design system is built for a premium, collector-focused retail experience that bridges the gap between high-end editorial and aggressive conversion. The brand personality is **sophisticated, exclusive, and high-energy**, moving away from standard toy aesthetics toward a "vault-like" gallery for collectors.

The design style is **Corporate / Modern with a touch of Glassmorphism**. It prioritizes extreme clarity and Apple-like readability through extensive whitespace and crisp typography, while using high-blur translucent layers and cinematic easing to create a sense of prestige. Every interaction must feel intentional and smooth, utilizing "magnetic" effects on primary actions to drive user engagement and psychological reward.

## Colors

The palette is anchored by **Electric Purple (#8B5CF6)**, reserved strictly for primary calls-to-action and critical conversion triggers like the "Unlock Loop" progress bar. 

- **Surface Strategy:** Use `surface` (#FFFFFF) for the primary product detail areas to ensure maximum readability. Use `surface-dim` (#F5F2F0) to create subtle section breaks, such as technical specifications or "Related Products" carousels.
- **Thematic Shifts:** High-prestige areas, like the "Collector’s Vault," transition to `inverse-surface` (#121212) with high-contrast white typography to signify exclusivity.
- **Translucency:** Headers and floating navigation elements use `glass-bg` with a heavy backdrop-blur (20px+) to maintain context of the product imagery behind them while providing a clear interactive layer.

## Typography

This design system utilizes **Inter** across all levels to achieve a utilitarian yet premium aesthetic. 

- **Headlines:** Use `display-hero` for primary category landing pages. On Product Detail Pages, the product title should use `headline-lg`, ensuring it is the most dominant element after the product image.
- **Labels:** Use `label-caps` for section overlines (e.g., "COLLECTOR'S EDITION") to provide organizational hierarchy without clutter.
- **Readability:** Body copy should favor `body-lg` for product descriptions to maintain an airy, luxury feel. All text on dark surfaces should increase tracking (letter spacing) by 2-3% to maintain legibility.

## Layout & Spacing

The layout follows a strict **12-column fluid grid** for desktop, optimized for a 1440px maximum width. 

- **Product Detail Layout:** Use a 60/40 split on desktop, where the primary image gallery spans 7 columns and the product information spans 5 columns.
- **Rhythmic Whitespace:** Use `section-gap` (120px) between major content blocks (e.g., between the Hero and the Editorial blocks) to prevent visual fatigue and reinforce the premium positioning.
- **Mobile Reflow:** Transition to a 4-column grid on mobile with 20px margins. Product images should switch to a full-bleed or 1:1 aspect ratio to maximize screen real estate.

## Elevation & Depth

Visual hierarchy is achieved through a combination of **tonal layering and glassmorphism** rather than traditional heavy shadows.

- **Surface Tiers:** Primary content sits on `surface`. Floating components, like the "Quick Add" drawer or Search Overlay, utilize a `glass-bg` with a 24px backdrop blur and a very soft, 10% opacity neutral shadow to separate from the background.
- **Floating Products:** Master Product Cards should feel tactile. Instead of a permanent border, use a subtle 1px inner stroke in `surface-dim` and apply a slight elevation increase (diffused shadow) only on hover to simulate the card "lifting" toward the user.
- **Backdrop:** Use full-screen overlays with 40% opacity for "The Vault" moments to dim the primary site and focus entirely on the exclusive content.

## Shapes

The design system uses a **Soft (0.25rem)** roundedness approach to maintain a precision-engineered, technical feel suitable for high-end collectibles.

- **Buttons & Inputs:** Use a pill radius (9999px) for all interactive buttons. Form fields keep 8px (0.5rem).
- **Product Containers:** Use a 4:5 aspect ratio for all product imagery. Containers themselves should have a soft 8px radius to match the button language, ensuring consistency across the "Category Matrix."
- **Badges:** Use a full pill-shape (999px radius) for status badges (e.g., "Limited Edition") to distinguish them from interactive buttons.

## Components

- **Primary Buttons:** Solid Electric Purple (#6b38d4) background, white (#ffffff) text, pill radius (9999px), soft purple shadow `0 4px 12px rgba(107, 56, 212, 0.3)`. Must include a "magnetic" hover interaction where the button subtly pulls toward the cursor.
- **Secondary Buttons:** Transparent background, 1.5px solid Electric Purple (#6b38d4) outline, pill radius (9999px), Electric Purple (#6b38d4) text.
- **Button States:**
  - Hover (desktop only, `@media (hover: hover)`): `translateY(-1px)`, deeper shadow `0 6px 16px rgba(107, 56, 212, 0.4)`.
  - Press / Active: `scale(0.97)`.
  - Focus-visible: `outline: 2px solid #6b38d4; outline-offset: 2px`.
  - Disabled: `opacity: 0.5`, `cursor: not-allowed`, no transform, no shadow.
- **Master Product Cards:** 4:5 aspect ratio. On hover, trigger a "Subtle Zoom" on the image and reveal a "Quick Add" ghost button at the bottom of the card.
- **Quantity Selectors:** Premium tactile feel. Use a stepped horizontal layout with large touch targets and a central number that updates with a cinematic "slide-up" motion.
- **Image Containers:** Large-scale, supporting zoom-on-click functionality. Use skeleton loaders that match the 4:5 aspect ratio to prevent layout shift during loading.
- **Progress Bar:** Used for the "Mystery Box" threshold. Use a 4px height bar in `surface-dim` with a fill color of `primary_color_hex` that glows slightly as it nears 100%.
- **Transitions:** All state changes (hover, toggle, modal open) must use `cubic-bezier(0.22, 1, 0.36, 1)` for a "snappy yet smooth" cinematic feel.