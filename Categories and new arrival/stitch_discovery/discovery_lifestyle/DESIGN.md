---
name: Discovery Lifestyle
colors:
  surface: '#fcf9f8'
  surface-dim: '#dcd9d9'
  surface-bright: '#fcf9f8'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f6f3f2'
  surface-container: '#f0eded'
  surface-container-high: '#eae7e7'
  surface-container-highest: '#e5e2e1'
  on-surface: '#1c1b1b'
  on-surface-variant: '#494454'
  inverse-surface: '#313030'
  inverse-on-surface: '#f3f0ef'
  outline: '#7b7486'
  outline-variant: '#cbc3d7'
  surface-tint: '#6d3bd7'
  primary: '#6b38d4'
  on-primary: '#ffffff'
  primary-container: '#8455ef'
  on-primary-container: '#fffbff'
  inverse-primary: '#d0bcff'
  secondary: '#9d4300'
  on-secondary: '#ffffff'
  secondary-container: '#fd761a'
  on-secondary-container: '#5c2400'
  tertiary: '#855000'
  on-tertiary: '#ffffff'
  tertiary-container: '#a76500'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e9ddff'
  primary-fixed-dim: '#d0bcff'
  on-primary-fixed: '#23005c'
  on-primary-fixed-variant: '#5516be'
  secondary-fixed: '#ffdbca'
  secondary-fixed-dim: '#ffb690'
  on-secondary-fixed: '#341100'
  on-secondary-fixed-variant: '#783200'
  tertiary-fixed: '#ffdcbb'
  tertiary-fixed-dim: '#ffb869'
  on-tertiary-fixed: '#2c1700'
  on-tertiary-fixed-variant: '#673d00'
  background: '#fcf9f8'
  on-background: '#1c1b1b'
  surface-variant: '#e5e2e1'
  bg-primary: '#FFFFFF'
  bg-secondary: '#F9F8F6'
  surface-card: '#F2F2F2'
  text-secondary: '#757575'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 64px
    fontWeight: '700'
    lineHeight: 72px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 30px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.05em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 64px
  max-width: 1440px
---

## Brand & Style

The design system is a premium lifestyle framework tailored for the discerning collector. It adopts a "Precision Play" aesthetic—a sophisticated hybrid of high-end consumer electronics minimalism (Apple) and the modular, creative energy of world-class building systems (LEGO). 

The target audience consists of hobbyists, high-end toy collectors, and parents seeking quality over quantity. The emotional response is one of "curated wonder": the interface stays out of the way to let the products act as hero artifacts.

**Design Style: Minimalism with a Playful Soul**
- **Whitespace as Luxury:** Generous padding and margins are used to signal exclusivity.
- **Product as Hero:** High-contrast backgrounds (pure white) ensure the vibrant colors of collectibles pop.
- **Precision Engineering:** Every element is aligned to a strict grid, reflecting the craftsmanship of the items sold.

**Brand Voice & Slogans**
The voice is confident, professional, and evocative, using short, punchy statements.
1. The Art of Exploration.
2. Collect the Extraordinary.
3. Precision in Every Piece.
4. Curating Wonder.
5. Elevate Your Shelf.
6. The New Standard of Play.
7. Masterpieces in Miniature.
8. Unbox the Infinite.
9. Built for the Bold.
10. Discovery Awaits.

## Colors

The palette balances clinical precision with energetic accents. 

- **Primary Background (#FFFFFF):** Used for main product galleries to maximize "the gallery effect."
- **Secondary Background (#F9F8F6):** Used for editorial sections and content-heavy blocks to reduce eye strain.
- **Primary Accent (Electric Purple):** Reserved for high-priority calls to action and "Collector's Edition" badges. This color represents the prestige of collectible culture.
- **Secondary Accent (Energetic Orange):** Used sparingly for sale indicators, alerts, or interactive hover states to inject a sense of kinetic energy.
- **Typography:** The "Almost Black" (#1A1A1A) provides superior legibility without the harshness of pure black, maintaining a premium feel.

## Typography

The typography utilizes a systematic implementation of **Inter** to achieve a modern, Swiss-inspired look. 

- **Headings:** Use tight letter spacing (-0.01em to -0.02em) to create a "locked-in" professional appearance, reminiscent of high-end editorial layouts.
- **Body Text:** Generous line heights (1.6x+) are used to ensure the shopping experience feels relaxed and premium rather than cluttered.
- **Labels:** Small caps and increased tracking are applied to metadata (e.g., "SKU", "CATEGORY") to differentiate technical data from narrative content.

## Layout & Spacing

This design system adheres to a strict 8pt grid system. All components, padding, and margins are multiples of 8, ensuring a rhythmic and balanced layout.

- **Grid Model:** 12-column fluid grid for desktop with 24px gutters. For mobile, a 4-column grid is used.
- **Layout Philosophy:** Fixed-width container for desktop (1440px) to maintain the "editorial gallery" feel, while the background extends infinitely.
- **Vertical Rhythm:** Large sections are separated by significant vertical padding (80px to 120px) to allow the "Products as Heroes" principle to thrive.

## Elevation & Depth

To maintain a minimalist aesthetic, depth is created through **Tonal Layers** and extremely subtle shadows rather than heavy skeuomorphism.

- **Level 0 (Base):** Pure White or Soft Warm White backgrounds.
- **Level 1 (Cards):** Very Light Gray (#F2F2F2) surfaces or White surfaces with a "Ghost Border" (1px solid #E5E5E5).
- **Shadows:** Only used on active elements or primary modals. Shadows are large-radius, low-opacity (2-5% black) to simulate soft, ambient studio lighting.
- **Glassmorphism:** Reserved exclusively for the Global Navigation bar (Backdrop Blur: 20px) to keep content visible as users scroll through the product discovery phase.

## Shapes

The shape language is "Soft-Modern." A radius of **12px (Rounded)** is the standard for cards and primary buttons. This provides a friendly, tactile feel that echoes the rounded edges of high-quality plastic toys while remaining sharp enough to feel like a premium tech product.

Small components like checkboxes or tags use a 4px radius, while special call-outs (like "New" badges) may utilize a full pill-shape to draw attention.

## Components

### Buttons
- **Primary:** Solid Electric Purple (#8B5CF6) with white text. 12px radius. High-gloss hover effect.
- **Secondary:** Transparent with a 2px Electric Purple border.
- **Ghost:** No border or background. Almost Black text. Used for secondary navigation or "Cancel" actions.
- **Icon Buttons:** Circular or 12px rounded containers with a 2px stroke icon.

### Universal Product Card
A singular card style is used for all collectibles:
- **Image Area:** 1:1 Aspect Ratio, light gray background, product centered.
- **Details:** Minimalist bottom-aligned text. Title in Headline-MD, Price in Body-LG (Bold).
- **Hover State:** Subtle scale-up of the product image (1.05x) and a soft ambient shadow appearance.

### Input Fields
- Underlined or softly boxed (1px #E5E5E5) with Inter Body-MD text. Focus states use a 2px Electric Purple bottom border.

### Iconography
- 2px stroke weight.
- Geometric, non-rounded ends.
- Minimalist representation (e.g., a simple cart, a thin magnifying glass).

### Motion Principles
- **Easing:** All transitions use `cubic-bezier(0.4, 0, 0.2, 1)` for a "mechanical yet smooth" feel.
- **Staggering:** Product grids should fade in with a slight vertical translate and staggered delay to emphasize the curated nature of the collection.

### Photography Direction
- **Composition:** Products should be "floating" in 3D space with soft contact shadows.
- **Lighting:** Clean, high-key studio lighting with neutral white or warm-gray backgrounds. No busy lifestyles; the object is the only focus.