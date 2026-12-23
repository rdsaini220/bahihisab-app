---
name: "BahiHisab Design System"
description: "Clean, Groww-inspired light-mode mobile POS design system for Indian small shops with high-contrast dark green, emerald, and neon lime accents."
---

## Overview

BahiHisab is a fast, effortless Scan & Bill mobile POS for Indian kirana, medical, garment, hardware, and general store owners. The visual language is **Minimalist & High-Contrast**: pure white canvases (`#FFFFFF`), crisp muted cards (`#F4F4F5`) with subtle zinc borders (`#E4E4E7`), vibrant emerald (`#00AF66`) for primary actions, deep forest green (`#07382D`) for high-contrast headers and summary cards, and neon lime (`#A3E635`) paired exclusively with `#07382D` text/icons for urgent scan-and-bill CTAs.

Every screen prioritizes zero-friction legibility under bright shop lighting: large touch targets (minimum `48px`), bold tabular numbers (`tabular-nums`) for rupee totals and quantities, clear Material Symbols icons, and generous whitespace.

## Colors

The palette is strictly light-mode, anchored in pure white (`#FFFFFF`), crisp `#09090B` foreground ink, `#00AF66` emerald primary, and `#07382D` deep forest secondary.

- **Primary (`#00AF66`):** Emerald Green used for primary CTAs, active navigation states, and brand highlights. Pair with `#FFFFFF` text.
- **Secondary (`#07382D`):** Deep Forest Green used for hero summary cards, high-contrast headers, and dark badges. Pair with `#FFFFFF` or `#A3E635`.
- **Highlight (`#A3E635`):** Neon Lime reserved for the highest-priority shopkeeper actions ("Scan & Create Bill", "Mark Paid & New Bill", scanner brackets, today's chart bar). Always pair with `#07382D` text and icons for high contrast.
- **Semantic Finance & Status:** Success (`#12D18E`), Warning (`#FACC15`), Error/Expense (`#F75555`), Info/Investment (`#1A96F0`), each paired with a soft tinted surface (`*-soft`).
- **Surfaces & Borders:** Pure white (`#FFFFFF`) page background with `#F4F4F5` muted surfaces and `#E4E4E7` `1px` borders.

```yaml
colors:
  primary: "#07382D"
  on-primary: "#FFFFFF"
  highlight: "#A3E635"
  on-highlight: "#07382D"
  emerald: "#00AF66"
  emerald-dark: "#07382D"
  emerald-soft: "#E6F7EF"
  on-emerald-soft: "#07382D"
  background: "#FFFFFF"
  on-background: "#09090B"
  surface: "#F4F4F5"
  on-surface: "#09090B"
  text-secondary: "#52525B"
  border: "#E4E4E7"
  success: "#0B8057"
  success-soft: "#E7FAF3"
  on-success-soft: "#07382D"
  warning: "#866D0B"
  warning-soft: "#FEF9C3"
  on-warning-soft: "#713F12"
  error: "#C44343"
  error-soft: "#FEECEC"
  on-error-soft: "#991B1B"
  info: "#1474BA"
  info-soft: "#E8F5FE"
  on-info-soft: "#0C4A6E"
  scrim: "#07382D"
```

## Typography

**Roboto** is the sole font family across the entire app, ensuring clean geometry and crisp legibility for both English and Hinglish shop terms. All currency values (`₹`), bill numbers, quantities, and timestamps must apply `tabular-nums` so numbers align vertically and never jitter.

```yaml
typography:
  display-lg:
    fontFamily: "Roboto"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Roboto"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Roboto"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Roboto"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.25px
  title-md:
    fontFamily: "Roboto"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Roboto"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Roboto"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Roboto"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Roboto"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

Designed for `9:16` portrait mobile viewports (`390px` width) using a **Fluid Grid** on a strict `4px` / `8px` spacing scale. Page content uses `16px` (`page-margin`) horizontal padding and `16px` (`gutter-md`) vertical gaps between sections. Screens with the persistent bottom navigation bar reserve `88px` bottom padding so no card or button is obscured by the center Scan FAB.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  page-margin: 16px
```

## Elevation & Depth

BahiHisab uses **Low-Contrast Outlines** rather than heavy drop shadows. Cards sit on `#F4F4F5` or `#FFFFFF` with a crisp `1px` `#E4E4E7` border. Only the center Scan FAB in the bottom navigation bar and floating scanner toasts use a subtle, tight ambient shadow to signal elevation above the scrollable canvas.

## Shapes

Cards, inputs, and primary buttons use `12px` (`md`) to `16px` (`lg`) corner radii for a friendly, tactile feel. Filter chips, status badges, quantity pills, and payment mode toggles use full pill radii (`9999px`).

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are immediate and crisp so rapid-fire barcode scanning and billing never feel sluggish. Button presses and quantity stepper taps respond within `100ms`, while bottom sheets and confirmation toasts decelerate smoothly into place.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of Voice:** Direct, reassuring, and plain-spoken for busy Indian shopkeepers. Use familiar retail terms (`Kirana`, `Udhar`, `Hisab`, `Loose Item`, `UPI Paid`).
- **Capitalisation:** Title Case for screen headers, button labels, and navigation tabs (`Scan & Create Bill`, `Mark as Paid & New Bill`); Sentence case for helper notes and subtitles.
- **Numbers & Currency:** Always use the `₹` symbol with Indian comma formatting (`₹12,450`, `₹4,200`) and `tabular-nums`. Relative times stay short (`2 mins ago`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
