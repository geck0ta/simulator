---
name: Simulator Roket Misi
description: Aerospace mission-control simulator for rocket flight analysis
colors:
  bg: "#f0f0ee"
  surface: "#e8e8e6"
  surface-deep: "#1c1c1e"
  accent: "#4a9eff"
  accent-secondary: "#a8b4c0"
  success: "#34c759"
  warning: "#ffd60a"
  danger: "#ff453a"
  text: "#1c1c1e"
  text-muted: "#6b7280"
  text-on-dark: "#f0f0ee"
  line: "rgba(28,28,30,.12)"
  line-strong: "rgba(28,28,30,.2)"
  shadow: "0 18px 48px rgba(22,32,45,.1)"
typography:
  body:
    fontFamily: "DM Sans, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "16px"
    lineHeight: 1.5
  display:
    fontSize: "clamp(2rem, 4vw, 3.4rem)"
    lineHeight: 1.05
    fontWeight: 700
    letterSpacing: "-0.03em"
  h2:
    fontSize: "1.15rem"
    lineHeight: 1.3
rounded:
  sm: "8px"
  md: "16px"
  lg: "22px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#fff"
    rounded: "{rounded.md}"
    padding: "12px 24px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    border: "1px solid {colors.line-strong}"
    rounded: "{rounded.md}"
    padding: "12px 24px"
  card:
    backgroundColor: "linear-gradient(145deg, rgba(232,232,230,.82), rgba(232,232,230,.56))"
    rounded: "{rounded.lg}"
    padding: "24px"
    border: "1px solid {colors.line}"
---

# Design System: Simulator Roket Misi

## Overview

**Creative North Star: "Liquid Glass Control Panel"**

F-35 cockpit meets SpaceX Dragon touchscreen — cool, precise, no warmth. The interface uses brushed aluminum surfaces with electric blue HUD-style accents. Gray is the hero; blue is the action color. Glass-like layers convey depth through subtle gradients and transparency rather than heavy shadows.

Data takes priority over decoration. Flight telemetry is scannable at a glance. Interactive elements use electric blue (#4a9eff) sparingly to draw attention to actionable controls.

**Key Characteristics:**
- Cool gray monochromatic base (#f0f0ee → #e8e8e6 → #1c1c1e)
- Electric blue accent only on interactive elements
- Glass-like layered surfaces with backdrop-filter
- Sharp, precise typography (DM Sans)
- Subtle depth via gradients, not heavy shadows

## Colors

A cool gray cockpit palette anchored by electric blue actions. No warm tones anywhere.

### Primary
- **Electric Blue** (#4a9eff): HUD-style accent for buttons, links, and active indicators. Used on ≤8% of any screen.
- **Steel Blue-Gray** (#a8b4c0): Secondary actions, dividers, and subtle emphasis.

### Neutral
- **Warm Silver** (#f0f0ee): Page background
- **Brushed Aluminum** (#e8e8e6): Surface/card backgrounds
- **Dark Charcoal** (#1c1c1e): Primary text, deep surfaces, rocket silhouette
- **Slate Gray** (#6b7280): Muted text, secondary labels
- **Silver** (#f0f0ee): Text on dark backgrounds

### Status
- **Clean Green** (#34c759): Mission success, GO status
- **Amber** (#ffd60a): Warnings, countdown indicators
- **Red** (#ff453a): Errors, NO-GO status, storm warnings

**The One Voice Rule.** The electric blue accent is used on ≤8% of any given screen. Its rarity is what draws attention to interactive controls.

**The Cool Discipline Rule.** No warm colors (no orange, no warm grays, no amber backgrounds). All neutrals are cool grays or silvers.

## Typography

**Display Font:** DM Sans (with system-ui fallbacks)
**Body Font:** DM Sans (same family, lighter weights)

**Character:** Clean, technical, highly legible at distance. Clamp sizing for responsive display headers. Tabular numerals for mission clock and metrics.

### Hierarchy
- **Display** (700 weight, clamp(2rem, 4vw, 3.4rem), 1.05 line-height): Page titles (MISSION BRIEFING, ROCKET BUILDER, etc.)
- **Title** (regular, 1.15rem, 1.3 line-height): Card headings
- **Body** (regular, 16px, 1.5 line-height): Form labels, descriptions
- **Label** (600 weight, .78rem, .08em uppercase tracking): Progress dots, form labels
- **Metric** (700 weight, 2rem): Key telemetry numbers

**The Scanability Rule.** Flight data (altitude, velocity, apogee) uses 2rem bold for immediate recognition. Metadata uses .78rem uppercase for compactness.

## Layout

Grid-based layout with a 1120px max-width container centered on viewport. Three-column grid (`.grid`) with 18px gaps for forms, collapsing to single column on tablet (≥768px) and mobile.

Progress indicator fixed at top (z-index:5) with mission clock and phase dots. Phase containers use `display:none`/`display:block` toggling with 36px padding (mobile) or 56px (desktop).

Responsive break: 800px — multi-column grids collapse to single column. Progress dot labels shrink from .8rem to .62rem.

## Elevation & Depth

**The Glass Layering Rule.** Depth is conveyed through layered transparency, not shadows. Cards use `linear-gradient(145deg, rgba(232,232,230,.82), rgba(232,232,230,.56))` with `backdrop-filter: blur(18px)`. The ambient canvas sits at z-index:0 behind `main` at z-index:1.

### Shadow Vocabulary
- **Card lift** (`0 18px 48px rgba(22,32,45,.1)`): Applied to all `.card` elements as `--shadow`
- **Inset divider** (`inset 0 1px 0 rgba(255,255,255,.8)`): Subtle inner highlight on inputs and cards

## Shapes

Gentle 8-22px radius scale. Form follows aerospace precision — no sharp corners, no pill shapes.

### Radius Scale
- **8px** (sm): Inputs, checkboxes, status badges
- **16px** (md): Button edges, chart containers, phase banner
- **22px** (lg): Card containers, modal surfaces

**No circle-everything Rule.** Only the progress dots (.dot) and GO ripples use true circles (border-radius:50%). All other elements use the gentle corner scale.

## Components

### Buttons
- **Primary** (electric blue background, white text, 8px border-radius): CTA buttons (BEGUN MISSION, PROCEED TO PRE-LAUNCH)
- **Secondary** (transparent/aluminum with border, steel gray text): Secondary actions (SAVE, LOAD, RESET)
- **Hover:** translateY(-1px) with enhanced shadow

### Cards
- **Background:** brushed aluminum gradient with glass blur
- **Border:** 1px solid line
- **Corner radius:** 22px lg
- **Padding:** 24px (mobile: 20px)
- **Internal grid:** use `.grid` (3-column) or `.metrics-grid` (4-column)

### Inputs & Form Controls
- Native form elements with `font:inherit`
- 12px border-radius, line-colored borders
- Focus: 3px outline offset with accent-soft color
- Sliders: real-time output labels with tabular numbers
- Checkboxes: 18px custom-styled

### Status Badges
- **GO/NO-GO badges:** inline-flex, 8px radius, bold text
- **OK state:** clean green background, white text
- **Error state:** red background, light text
- **Mission badges:** larger padding (9px 14px), full-width on debrief cards

### Canvas Containers
- **Rocket panel** (.rocket-panel): 300px height, sky gradient background, overflow:hidden, rocket silhouette drawn on canvas
- **Chart stack** (.chart-stack): grid of 3 charts with 18px gap, each canvas gets background, border, 16px radius, 10px padding
- **Sparkline** (.sparkline): 100% width, 130px height, block display, inline preview

### Progress Dots
- 9px circles, gray by default
- .active/.done: electric blue fill
- 16px gap between dots
- Mission clock: tabular-nums, amber (.go) when checklist complete

## Do's and Don'ts

### Do:
- **Do** use electric blue (#4a9eff) only on interactive elements — buttons, links, active states
- **Do** maintain the glass layering — all surfaces use transparency and backdrop-filter, never flat colors
- **Do** use tabular-nums for all telemetry, mission clock, and metric displays
- **Do** keep content canvas elements sized to their containers (`display:block; width:100%` for content canvases)

### Don't:
- **Don't** use orange or warm colors anywhere — the palette is strictly cool grays and blues
- **Don't** apply `max-width:100%` to the ambient background canvas — use `main canvas` selector instead
- **Don't** place background canvas elements (sky, rain, animations) in normal document flow — always use `position:fixed` with `z-index:0`
- **Don't** let content canvases exceed their container bounds — they need `display:block; width:100%`
- **Don't** use warm grays or brown tones — all neutrals must be cool grays/silvers
