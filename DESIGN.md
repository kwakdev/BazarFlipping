---
name: Bazaar Flip Tracker
description: Live Hypixel SkyBlock bazaar flips as flat Metro tiles; the buy-order price at poster size, one click to copy.
colors:
  black: "#000000"
  ink: "#ffffff"
  dim: "#8a8a8a"
  faint: "#757575"
  rule: "#262626"
  plate: "#141414"
  plate-2: "#1e1e1e"
  cyan: "#00b7eb"
  magenta: "#e3008c"
  lime: "#9bcb1c"
  amber: "#f09609"
typography:
  pivot-active:
    fontFamily: "Hanken Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(56px, 7vw, 132px)"
    fontWeight: 200
    lineHeight: 1
    letterSpacing: "-0.035em"
  pivot:
    fontFamily: "Hanken Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(34px, 6.2vw, 120px)"
    fontWeight: 200
    lineHeight: 1
    letterSpacing: "-0.025em"
  display-price:
    fontFamily: "Hanken Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(44px, 5.5vw, 80px)"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  headline:
    fontFamily: "Hanken Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(38px, 3.6vw, 56px)"
    fontWeight: 300
    lineHeight: 1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Hanken Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 300
    lineHeight: 1.08
    letterSpacing: "-0.01em"
  figure:
    fontFamily: "Hanken Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
  body:
    fontFamily: "Hanken Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "tnum"
  label:
    fontFamily: "Hanken Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    letterSpacing: "0.02em"
rounded:
  none: "0px"
spacing:
  gap: "10px"
  pad-x: "clamp(16px, 3.9vw, 56px)"
  tile: "16px"
  hero: "26px 28px"
components:
  tile-hero:
    backgroundColor: "{colors.cyan}"
    textColor: "{colors.black}"
    rounded: "{rounded.none}"
    padding: "26px 28px 24px"
  tile-fast:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.black}"
    rounded: "{rounded.none}"
    padding: "16px 16px 14px"
  tile-mid:
    backgroundColor: "{colors.magenta}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "16px 16px 14px"
  tile-slow:
    backgroundColor: "{colors.plate-2}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "16px 16px 14px"
  button-act:
    backgroundColor: "{colors.black}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  button-act-hover:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.black}"
  button-go:
    backgroundColor: "{colors.cyan}"
    textColor: "{colors.black}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "40px"
  button-alert:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.black}"
    rounded: "{rounded.none}"
    padding: "0 14px"
    height: "36px"
  button-alert-hover:
    backgroundColor: "{colors.ink}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.dim}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "36px"
  input-field:
    backgroundColor: "{colors.plate}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 10px"
    height: "36px"
  list-row:
    backgroundColor: "{colors.plate}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 14px 0 16px"
    height: "50px"
  toast:
    backgroundColor: "{colors.cyan}"
    textColor: "{colors.black}"
    rounded: "{rounded.none}"
    padding: "0 0 0 18px"
    height: "52px"
---

# Design System: Bazaar Flip Tracker

## Overview

**Creative North Star: "The Live Tile Wall"**

A Metro typographic tile world on pure black. Navigation is type: giant lowercase pivot words run across the top, the selected one larger and white, the rest dim, the row bleeding off the right edge as a Metro panorama. Below, flat saturated tiles carry the decision; the best flip is a cyan hero tile two columns wide and three rows tall with the buy-order price at poster size. Everything else steps down in weight and colour, never in ornament.

The density is an alt-tab instrument: a single desktop viewport (1440 to 1920 wide) holds the whole decision, and every price is a button that copies itself. Surfaces are flat colour planes with square corners; depth appears only as motion (the rotateX tile flip when a price changes) and as the one diffuse shadow under the slide-in detail pane.

Light weights (200 to 300) carry names and headings; heavy weights (600 to 700) carry the numbers a player types into the game. All numerals are tabular.

**Key Characteristics:**
- Pure black ground, flat colour tiles, zero radius, no gradients or bevels.
- Lowercase light grotesk for names and navigation; bold tabular figures for prices.
- Tile colour encodes buy-order fill speed: lime under 30 min, magenta under 2 h, dark plate longer.
- Cyan is the hero, the primary action and every live, selected, copied or focused state.
- Live tiles flip on rotateX when their price changes, with the old price struck through for one cycle.

## Colors

Four flat Metro accents on black, each with one job; greys do all the structural work.

### Primary
- **Live Cyan** (cyan): the hero tile, the primary "go" action, the toast, focus outlines, the selected pivot's count, input focus borders, link colour, text selection, and the player's own order in the order book. Cyan means "live, yours, act here."

### Secondary
- **Fast Lime** (lime): tiles whose buy order fills in under 30 minutes, the matching legend swatch, and positive profit figures on dark surfaces.
- **Mid Magenta** (magenta): tiles that fill in under 2 hours and their legend swatch.

### Tertiary
- **Alert Amber** (amber): needs attention only. A running flip that has been outbid turns its whole card amber; the status-line alert button, error toast and refresh error state also use it.

### Neutral
- **Black** (black): the page ground, and text on cyan, lime and amber.
- **Ink** (ink): primary text and the selected pivot.
- **Dim Grey** (dim): labels, secondary figures, captions, placeholders (6.0:1 on black).
- **Faint Grey** (faint): unselected pivots at rest (4.6:1 on black).
- **Rule** (rule): 1px dividers under the status line, settings and detail facts.
- **Plate** (plate): list rows, inputs, done rows, skeletons.
- **Plate Two** (plate-2): slow tiles, running cards, detail price blocks.

### Named Rules
**The Cyan Owns Now Rule.** Cyan marks the one thing to act on or the state that is live: the hero, the go action, focus, copied, selected. Never use it as a decorative category colour.

**The Speed Is Colour Rule.** Small-tile colour is assigned by buy-order fill time (lime, magenta, plate), and the legend states the mapping. Do not reassign tile colours by any other measure on the same wall.

## Typography

**Display Font:** Hanken Grotesk, self-hosted variable 100 to 900 (with Segoe UI, system-ui)
**Body Font:** Hanken Grotesk (same family)

**Character:** One grotesk doing everything by weight contrast: hairline-light lowercase for words, heavy tabular figures for money.

### Hierarchy
- **Pivot active** (200, clamp 56 to 132px, line-height 1): the selected view name in the top navigation.
- **Pivot** (200, clamp 34 to 120px): unselected view names, faint grey, brighten on hover.
- **Display price** (700, clamp 44 to 80px, line-height 1.02): hero buy and sell prices; drops to 36 to 64px when the figure is longer than 11 characters.
- **Headline** (300, clamp 38 to 56px): hero item name. Section heads ("more flips", notices) use 200 at 32 to 52px; the detail pane name uses 200 at 44px.
- **Title** (300, 22px): small-tile item names, clamped to two lines. Running-card names use 300 at 28px.
- **Figure** (700, 19px): small-tile prices; 600 to 700 at 16 to 26px across rows, stats and detail prices.
- **Body** (400, 15px, line-height 1.4): default text, tabular numerals globally.
- **Label** (400, 11 to 13px): field labels, price keys ("buy order at"), captions; dim or reduced opacity, never uppercase.

### Named Rules
**The Lowercase Names Rule.** Item names, pivots and section heads render lowercase. Labels stay in sentence-style lowercase too; nothing is set in uppercase tracking.

**The Light Words, Heavy Numbers Rule.** Words sit at 200 to 400; a number the player types into the game sits at 600 to 700.

## Layout

The app hangs from the left edge: content is padded left by `pad-x` (clamp 16 to 56px) and the pivot row is a panorama: at desktop widths its words outgrow the viewport and bleed off the right edge on purpose. Sections are separated by 1px rules, not boxes.

The tile wall is a 5-column grid at a 10px gap with rows of at least 196px; the hero spans 2 columns by 3 rows, leaving a 3 by 3 block of ranks 2 to 10 beside it. Below it, the "more flips" list is a stack of 50px plate rows 4px apart on a six-column grid. Running flips use an auto-fill grid of 360px-minimum cards.

Breakpoints: at 1280px the wall drops to 4 columns and the volume column hides; at 980px to 2 columns (hero spans 2 rows) and list rows collapse to a two-by-two layout; at 600px everything is one column and the status line becomes a 3-column grid. The detail pane slides in from the right at min(520px, 100vw) and is non-modal.

## Elevation & Depth

Flat by default. Depth is tonal (black, plate, plate-2) and kinetic: tiles tilt on press and flip on price change. One shadow exists.

### Shadow Vocabulary
- **Pane cast** (`box-shadow: -24px 0 48px rgba(0,0,0,.6)`): only on the open detail pane, separating it from the wall it overlaps.

### Named Rules
**The Flip Is The Depth Rule.** The 3D vocabulary is motion: `rotateX` flip over 0.7s with the expo-out ease when a tile's price changes, and a 3deg tilt with 0.985 scale while a tile is pressed. Tiles never carry static shadows.

## Shapes

Every corner is square (0px): tiles, buttons, inputs, toasts and swatches. Borders are 1px (1.5px on outline buttons). The only texture is a 9px dot-matrix patch in the hero tile's top-right corner; no other surface carries pattern.

## Components

### Tiles
Flat colour planes that are themselves the click target to open detail.
- **Hero:** cyan with black text, 2 by 3 cells, a flex column whose blocks are distributed with space-between (no auto margins), item name headline, a four-fact row, two poster-size price buttons, profit per item with quantity and total, and a black "track this flip" action.
- **Small:** lime, magenta or plate-2 by fill speed; name, fill time, two price buttons, profit and quantity total.
- **States:** hover brightens 8%; active tilts; `.flip` runs the live-tile flip.

### Price Button (signature)
- **Style:** a full-width row inside a tile: small key label left ("buy order at"), bold tabular value right, with a copy glyph at 55% opacity.
- **Hover:** a translucent black wash (white on dark tiles); the copy glyph goes to full opacity.
- **Long figures:** prices longer than 11 characters step down (17px in small tiles, clamp 36 to 64px in the hero).
- **Changed:** the previous price appears struck through at 0.7em beside the new one for one refresh cycle.

### Buttons
- **Shape:** square (0px).
- **Act:** black with white text, 44px tall, 16px sides; hover inverts to white with black text.
- **Go:** cyan with black text; hover to white. Used for the single primary action in running cards, the detail pane and notices.
- **Light:** transparent with a 1.5px currentColor outline; dim on dark surfaces, brightening to ink on hover.
- **Alert:** amber fill with black text, 36px tall, 600 weight; sits in the status line, appears only when running flips need action, and opens the running view. Hover turns white.
- **Ghost:** 36px, 1px #333 border, dim text; hover or expanded turns text and border to ink. Used for refresh and settings.

### Inputs / Fields
- **Style:** plate fill, 1px #333 border, square, 36px tall, 600 weight for numbers.
- **Focus:** border turns cyan, no outline.

### Navigation
- **Style:** pivot words as tabs. Selected is white and larger, its count cyan; unselected is faint grey brightening on hover. The row bleeds off the right edge by design. Pivots carry no badges; the needs-action alert lives in the status line as the amber alert button.

### Flip Row
- **Style:** a 50px plate row led by a 12px square tier swatch (lime, magenta or #3a3a3a grey) before the lowercase name; no side bar. Hover lifts to a slightly lighter plate.

### Skeleton
- **Style:** flat plate blocks (the hero slot in a deep cyan tint) pulsing opacity 0.55 to 1; no texture.

### Running Card
- **Style:** plate-2 card with name, stage, inputs and actions. Turns fully amber with black text when outbid; deep cyan-tinted when selling.

### Toast
- **Style:** cyan bar at bottom left, black text, with a black square action button flush right; amber for errors. Slides up on the expo-out ease; hidden with visibility while idle so it never sits off-screen in the tab order.

## Do's and Don'ts

### Do:
- **Do** keep every surface flat and square: colour planes with 0px radius.
- **Do** use cyan for the one thing to act on and for live, selected, copied and focus states.
- **Do** colour small tiles by fill speed (lime under 30 min, magenta under 2 h, plate-2 longer) and show the legend.
- **Do** set names lowercase at 200 to 300 and prices bold and tabular.
- **Do** make every price a one-click copy button.
- **Do** animate price changes with the rotateX tile flip and strike the old price for one cycle.

### Don't:
- **Don't** add gradients, bevels, rounded corners or static drop shadows to tiles.
- **Don't** use the dot-matrix texture anywhere but the hero tile corner.
- **Don't** use amber for anything other than states that need the player's attention.
- **Don't** set labels in uppercase tracking.
