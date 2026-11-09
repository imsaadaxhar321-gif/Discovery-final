---
name: Cinematic Commerce
colors:
  surface: '#f8f9fa'
  surface-dim: '#d9dadb'
  surface-bright: '#f8f9fa'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f4f5'
  surface-container: '#edeeef'
  surface-container-high: '#e7e8e9'
  surface-container-highest: '#e1e3e4'
  on-surface: '#191c1d'
  on-surface-variant: '#4a4455'
  inverse-surface: '#2e3132'
  inverse-on-surface: '#f0f1f2'
  outline: '#7b7487'
  outline-variant: '#ccc3d8'
  surface-tint: '#732ee4'
  primary: '#630ed4'
  on-primary: '#ffffff'
  primary-container: '#7c3aed'
  on-primary-container: '#ede0ff'
  inverse-primary: '#d2bbff'
  secondary: '#5e5e5e'
  on-secondary: '#ffffff'
  secondary-container: '#e2e2e2'
  on-secondary-container: '#646464'
  tertiary: '#7d3d00'
  on-tertiary: '#ffffff'
  tertiary-container: '#a15100'
  on-tertiary-container: '#ffe0cd'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#eaddff'
  primary-fixed-dim: '#d2bbff'
  on-primary-fixed: '#25005a'
  on-primary-fixed-variant: '#5a00c6'
  secondary-fixed: '#e2e2e2'
  secondary-fixed-dim: '#c6c6c6'
  on-secondary-fixed: '#1b1b1b'
  on-secondary-fixed-variant: '#474747'
  tertiary-fixed: '#ffdcc6'
  tertiary-fixed-dim: '#ffb784'
  on-tertiary-fixed: '#301400'
  on-tertiary-fixed-variant: '#713700'
  background: '#f8f9fa'
  on-background: '#191c1d'
  surface-variant: '#e1e3e4'
typography:
  display-lg:
    fontFamily: Playfair Display
    fontSize: 80px
    fontWeight: '700'
    lineHeight: '1.1'
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Playfair Display
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.01em
  headline-xl:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: 0.05em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '500'
    lineHeight: '1.4'
    letterSpacing: 0.1em
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
    letterSpacing: 0.01em
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
    letterSpacing: 0.01em
  label-caps:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: 0.2em
spacing:
  unit: 8px
  container-max: 1440px
  gutter: 32px
  margin-desktop: 64px
  margin-mobile: 24px
  hero-split-primary: 60%
  hero-split-secondary: 40%
---

## Brand & Style

This design system is engineered for a flagship luxury experience, blending high-end editorial aesthetics with the immersive qualities of cinema. The brand personality is prestigious, confident, and meticulously curated. It targets a discerning audience that values clarity, exclusivity, and a seamless transition between content and commerce.

The visual style is **Minimalist / Modern Luxury**. It leverages expansive white space, razor-sharp typography, and a deliberate lack of decorative clutter to let product photography and videography take center stage. The emotional response is one of calm authority and effortless sophistication.

## Colors

The palette is anchored by a **Pure White (#FFFFFF)** surface to maintain an airy, gallery-like environment. **Electric Purple (#7C3AED)** serves as the sole high-energy accent, reserved strictly for primary calls-to-action and critical interactive states to ensure maximum conversion focus.

Secondary elements and text utilize a range of blacks and deep greys to maintain high contrast. **Soft Grey (#E5E7EB)** is used for hair-line separators and subtle borders, providing structure without interrupting the visual flow. All backgrounds should remain flat and untextured to preserve the cinematic clarity.

## Typography

The typography system relies on a high-contrast pairing: **Playfair Display** for cinematic display moments and **Inter** for all functional, navigational, and body text. 

A signature element of this system is **generous letter spacing** (tracking) on Inter headlines and labels, which evokes a sense of premium breathing room. Display sizes use tight leading and slight negative tracking to feel like a modern magazine masthead. For mobile, display sizes scale down aggressively to ensure no more than two words per line for high-impact readability.

## Layout & Spacing

The design system utilizes a **12-column fluid grid** with a fixed maximum width of 1440px. The hallmark of the layout is the **60/40 Split Hero**: on desktop, high-impact media occupies 60% of the horizontal space, while typographic messaging and primary actions occupy the remaining 40%.

Spacing follows a strict 8px rhythmic scale. Margins are intentionally oversized (64px on desktop) to enforce the "luxury" feel through whitespace. On mobile devices, the 60/40 split reflows into a vertical stack, with media appearing first, followed by the editorial content. All transitions and reflows are governed by the motion token: `cubic-bezier(0.22, 1, 0.36, 1)`.

## Elevation & Depth

This system avoids traditional shadows in favor of **Tonal Layers and Low-Contrast Outlines**. Depth is communicated through the physical layering of elements (Z-index) rather than light sources. 

- **Level 0 (Base):** Pure White surface.
- **Level 1 (Navigation/Modals):** Defined by 1px Soft Grey borders (#E5E7EB) or subtle background shifts to Off-White (#F9FAFB).
- **Interactive Depth:** When an element is hovered or focused, it should not lift with a shadow; instead, it uses a subtle scale increase (1.02x) or a color shift, maintaining the flat, editorial aesthetic.
- **Backdrop:** Full-page overlays use a high-density white blur (Backdrop Filter: blur(20px) saturate(180%)) to maintain the brightness of the environment.

## Shapes

The shape language is strictly **Sharp (0px roundedness)**. Every UI element—from buttons and input fields to product cards and images—uses 90-degree corners. This reinforces the architectural, high-fashion editorial feel and ensures that the interface feels like a structured frame for the content.

## Components

### Buttons
- **Primary:** Solid #6b38d4 (Electric Purple), Pill shape (9999px radius), White text. Shadow: Soft purple-tinted shadow.
- **Secondary:** Transparent background, 1.5px #6b38d4 outline, Pill shape (9999px radius), #6b38d4 text.
- **Motion:** All button states must transition using `cubic-bezier(0.22, 1, 0.36, 1)` over 400ms.
- **States:** Hover (lift translateY(-1px), deeper shadow), Active (scale 0.97), Focus-visible (2px purple ring with offset), Disabled (reduced opacity).

### Input Fields
- Underline style only: 1px Soft Grey bottom border.
- Floating labels using `label-caps` typography.
- On focus: Bottom border changes to Electric Purple.

### Cards
- Borderless by default.
- Uses the 60/40 or 50/50 internal ratio for image vs. text.
- Image containers must maintain a fixed aspect ratio (typically 4:5 or 1:1) to mirror fashion photography.

### Navigation
- Global header is sticky with a 1px Soft Grey bottom border.
- Navigation links use `label-caps` with an animated underline on hover.

### Motion Palette
All interactive elements (hover, active, entry/exit) must utilize the global easing: `cubic-bezier(0.22, 1, 0.36, 1)`. This specific curve provides a "snappy yet smooth" entrance that feels mechanical and high-end.