---
name: Thermal Canvas
description: A one-screen editor for a 58 mm thermal printer, run like airport wayfinding.
colors:
  signal-yellow: "#ffcc00"
  signal-yellow-pressed: "#e6b800"
  sign-black: "#0b0b0b"
  dock-panel: "#1a1a1a"
  dock-panel-line: "#333333"
  bed-grey: "#e6e6e6"
  paper-white: "#ffffff"
  ink-on-yellow-soft: "#5c5340"
  ink-on-black-soft: "#b8b8b8"
typography:
  monument:
    fontFamily: "Fira Sans, system-ui, sans-serif"
    fontSize: "46px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.03em"
    fontFeature: "tnum"
  title:
    fontFamily: "Fira Sans, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  label:
    fontFamily: "Fira Sans, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "Fira Sans, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.35
    fontFeature: "tnum"
  small:
    fontFamily: "Fira Sans, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.35
rounded:
  none: "0px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  tap: "48px"
components:
  band:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.sign-black}"
    typography: "{typography.title}"
    rounded: "{rounded.none}"
    padding: "12px 8px 12px 16px"
    height: "68px"
  band-departing:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.sign-black}"
    typography: "{typography.monument}"
  pictogram-inset:
    backgroundColor: "{colors.sign-black}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.none}"
    size: "44px"
  button-print:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.sign-black}"
    typography: "{typography.title}"
    rounded: "{rounded.none}"
    padding: "6px 6px 6px 18px"
    height: "76px"
  button-print-pressed:
    backgroundColor: "{colors.signal-yellow-pressed}"
  button-done:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.sign-black}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "4px 16px 4px 4px"
    height: "52px"
  button-add:
    backgroundColor: "{colors.dock-panel}"
    textColor: "{colors.paper-white}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "4px 8px 4px 4px"
    height: "52px"
  button-icon:
    backgroundColor: "{colors.dock-panel}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.none}"
    size: "52px"
  segment:
    backgroundColor: "{colors.dock-panel}"
    textColor: "{colors.paper-white}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "0 10px"
    height: "44px"
  segment-selected:
    backgroundColor: "{colors.signal-yellow}"
    textColor: "{colors.sign-black}"
  input-text:
    backgroundColor: "{colors.paper-white}"
    textColor: "{colors.sign-black}"
    rounded: "{rounded.none}"
    padding: "10px 12px"
    height: "52px"
  menu-item:
    backgroundColor: "{colors.dock-panel}"
    textColor: "{colors.paper-white}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "4px"
---

# Design System: Thermal Canvas

## Overview

**Creative North Star: "The Departure Board"**

The editor is run like airport wayfinding. One signal-yellow band across the top always names the next decision, in one bold sentence with a black pictogram inset beside it. A black dock at the bottom holds the few actions that exist and a full-width yellow Imprimir bar. Between them, a flat grey bed carries the white strip, which shows the real 1-bit print output and is the only thing on screen that is not signage. The interface signs; the paper speaks.

The world is flat, square and high-contrast. Two colours do all the work: yellow for "this is the instruction / this is the action", black for "this is equipment". Everything sits on hard edges with zero radius, borders are thin rules rather than shadows, and type is a single humanist sans in sentence case, bold where it must be read from a distance. Numbers that matter (seconds left, paper length) are set at monumental scale with tabular figures, the way a departure board sets gate numbers.

Motion is limited to signage behaviour: the band re-signs with a short split-flap swap whenever the state changes, sheets rise from the dock, and during printing the band becomes a departure sign whose countdown runs at monumental size while a black fill crosses its bottom edge. Nothing else moves.

**Key Characteristics:**
- One yellow band, always present, always one instruction.
- Pictograms drawn as white line art in black square insets, never loose.
- Zero corner radius everywhere.
- Yellow means action or current choice; black means the dock and the equipment.
- Monumental tabular numerals for seconds and length.
- The paper strip is product content, outside the colour system.

## Colors

A two-voice signage palette: signal yellow and sign black, with a neutral grey bed for the paper to sit on.

### Primary
- **Signal Yellow** (signal-yellow): the band, the Imprimir bar, the Concluir button, the selected segment or toggle, slider thumbs, resize handles, the selection halo around a block, focus rings inside the dock and menu, link text on black, and the menu header. It always means "the instruction" or "the thing you will do / have chosen".
- **Signal Yellow Pressed** (signal-yellow-pressed): the `:active` state of the Imprimir bar only.

### Neutral
- **Sign Black** (sign-black): the dock, the menu dialog, every pictogram inset, all text on yellow and on the bed, the band's bottom rule, the progress fill, and the default focus outline.
- **Dock Panel** (dock-panel): the resting surface of every secondary control inside the dock and menu (add buttons, segments, toggles, icon buttons, menu items). A near-black step that separates controls from the dock without a shadow.
- **Dock Panel Line** (dock-panel-line): 1px borders and segment dividers on dock-panel controls.
- **Bed Grey** (bed-grey): the scroll area behind the strip. It exists so the white strip reads as paper.
- **Paper White** (paper-white): the strip itself, the text field, and pictogram strokes inside black insets.
- **Ink On Yellow Soft** (ink-on-yellow-soft): the band's second line. A yellow-tinted brown rather than a grey, so secondary text stays inside the sign.
- **Ink On Black Soft** (ink-on-black-soft): field labels, menu subheads, helper notes on black.

Supporting one-off values in the build: pressed dock controls use #262626; the disabled Imprimir bar is #4a4a4a with #9a9a9a text; the menu backdrop is sign black at 55%; the paper-end caption is #3d3d3d.

### Named Rules
**The Two Voices Rule.** Yellow and black are the only colours with meaning. There is no second accent hue, no red for errors and no green for success: a warning is the same yellow band with the alert pictogram and plain words.

**The Yellow Is An Instruction Rule.** Yellow is spent only on the band and on the action or choice it points at. A yellow surface that is neither an instruction nor a selected or primary control is a bug.

**The Paper Is Not Palette Rule.** The dithered strip is the real print output. Never tint it, theme it, or sample UI colours from it.

## Typography

**Display Font:** Fira Sans (with system-ui, sans-serif), self-hosted at 400, 600 and 800.
**Body Font:** Fira Sans.
**Content Font (on paper only):** Noto Serif, offered as a typeface for text blocks; in the UI it appears only as the sample on its own font-choice button.

**Character:** One humanist sans with signage manners: open, legible at a glance, bold where it directs, regular where it explains. Tabular numerals are on globally so counts never jitter.

### Hierarchy
- **Monument** (800, 46px, line-height 1, -0.03em): the estimated seconds on the Imprimir bar and the band's countdown during printing. Numerals only.
- **Title** (800, 20px, line-height 1.15, -0.01em): the band's instruction line, the Imprimir label, the menu title.
- **Label** (600, 17px): add buttons, Concluir, menu items, font-choice segments, the unit beside monumental numbers.
- **Body** (400, 15px, line-height 1.35): the band's second line (clamped to two lines), slider labels, segment text, the italic paper-length note under the strip ("Tamanho estimado da impressão"), never bold.
- **Small** (600, 13px): field labels and menu subheads on black; 400 weight for helper notes.

### Named Rules
**The Sentence Case Rule.** All UI copy is sentence case. No uppercase labels, no letterspaced caps.

**The Monument Is For Numbers Rule.** The 46px weight-800 setting is reserved for the figures a person reads across the room: seconds left. Words do not go monumental.

## Layout

One screen, three fixed rows on a 100dvh grid: the band (auto height, minimum 68px), the bed (fills and scrolls vertically), and the dock (auto height). Nothing scrolls except the bed.

The bed has 24px side gutters (40px top padding from 900px up) and centres the strip at its computed width. The dock content is capped at 520px and centred, with 16px side padding and safe-area insets top and bottom. Inside the dock, the three add buttons sit on an equal three-column grid with 8px gaps above the full-width Imprimir bar; contextual sheets replace the add row and keep 12px between groups.

Spacing steps are 6, 8, 12, 16 and 24px. Every touch target is at least 44px and the default is 48px; primary dock controls are 52px, the Imprimir bar 76px. Below 400px the add buttons drop to body size and 36px insets.

### Named Rules
**The Arrow On The Edge Rule.** A directional pictogram sits on the edge it points past: the Imprimir arrow is the rightmost element of its bar, flush in its black inset.

## Elevation & Depth

Flat. The chrome has no shadows; depth is told by colour bands (yellow over grey over black) and by 1-2px rules. The single exception is the paper strip, which carries a soft two-layer shadow so it reads as a physical sheet lying on the bed.

### Shadow Vocabulary
- **Paper lift** (`box-shadow: 0 1px 2px rgba(0,0,0,.12), 0 6px 18px rgba(0,0,0,.08)`): the strip only.
- **Selection halo** (`outline: 2px solid sign-black; outline-offset: 2px; box-shadow: 0 0 0 5px signal-yellow`): a selected block on the strip. A ring, not a lift.

### Named Rules
**The Only The Paper Floats Rule.** No control, sheet, dialog or button casts a shadow. If something needs separation, give it a rule or a darker panel.

## Shapes

Square everywhere: zero radius on buttons, fields, insets, handles, slider thumbs and dialogs. Borders are 1px on dock controls, 2px for the band's bottom rule, handles, slider thumbs and the text field. The recurring silhouette is the **pictogram inset**: a solid black square holding a white 24px line pictogram (18-32px depending on host size), used in the band, on every add button, on Concluir, on the Imprimir bar, and on menu items. Pictograms are drawn in a 24-unit box with square or miter joins and one stroke weight, 2 units, across the whole set, arrows included.

## Components

### Band
The sign. Yellow, full width, a 44px black inset on the left, the instruction in Title with a Body second line, and 48px icon tools (undo, menu, or cancel while printing) on the right edge. Every state change re-signs it with a 180ms split-flap swap (the message drops in from above and unclips). While printing it switches to **departing**: the title becomes the Monument countdown and an 8px black fill grows left to right along its bottom edge at 300ms linear steps. Disabled tools fade to 30%.

### Buttons
- **Shape:** square (0px).
- **Imprimir (primary):** full-width signal yellow, 76px tall, Title label on the left, Monument seconds with a Label unit, and a 64px black inset with the arrow at the right edge. Pressed: signal-yellow-pressed. Disabled: #4a4a4a with a #2a2a2a inset.
- **Concluir (confirm):** signal yellow, 52px, a 44px black inset with the check pictogram on the left, Label 800.
- **Add (Texto / Imagem / Linha):** dock-panel with a 1px dock-panel-line border, a 42px black inset with the pictogram, Label text. Hover lifts the border to #666; pressed goes to #262626.
- **Icon button:** 52px dock-panel square with a white pictogram, for delete, duplicate and bring to front.
- **Focus:** a 3px outline offset 2px, sign black on light surfaces and signal yellow inside the dock and menu.

### Segments and Toggles
Joined dock-panel cells divided by 1px rules, 44px tall. The selected cell (aria-pressed) turns signal yellow with black 600 text. Single toggles follow the same rule, including square 48px pictogram toggles.

### Inputs / Fields
- **Text field:** paper white with a 2px white border, square, 16px text (prevents zoom on Android); focus swaps the border to signal yellow with no outline.
- **Slider:** a 4px #555 track with a square yellow thumb and 2px black border; the value is right-aligned at 600.
- **Field labels:** Small, ink-on-black-soft, above the control.

### Menu
A native dialog in sign black, max 440px wide, square, with a yellow header strip carrying the Title and a close tool. Items are dock-panel rows with a yellow inset (the one place an inset inverts to yellow with a black pictogram), Label text and a Small description. Backdrop is sign black at 55%.

### Paper strip (signature)
The white strip centred on the bed, showing the real dithered canvas with pixelated scaling. Selected blocks get the selection halo and a 28px yellow square handle with a black border at the bottom-right corner (centred on the right edge for divider lines). A 2px black centre guide with a yellow keyline appears while dragging. Under the strip, a small inset and the caption "Fim do papel · length" mark where the paper ends.

### Motion
Ease `cubic-bezier(.16, 1, .3, 1)`. Band flap 180ms; sheets rise 16px in 220ms; the progress fill steps linearly. Under reduced motion the flap and rise are removed and the fill jumps.

## Do's and Don'ts

### Do:
- **Do** put every instruction, warning and status in the band, one sentence plus one supporting line.
- **Do** house every pictogram in a square inset: black with white strokes on yellow, grey and dock surfaces; yellow with black strokes only on menu items.
- **Do** keep all corners square (0px) and all controls at least 44px, 48px by default.
- **Do** set the seconds in the Monument style with tabular figures.
- **Do** mark the current choice by turning its cell signal yellow with black text.
- **Do** keep motion to the band flap, the sheet rise and the progress fill, and drop them under reduced motion.

### Don't:
- **Don't** add a second accent colour (no red errors, no green success); warnings use the yellow band and the alert pictogram.
- **Don't** round corners or add shadows to controls; only the paper strip lifts.
- **Don't** set UI copy in uppercase or letterspaced caps, or in any face other than Fira Sans.
- **Don't** put loose pictograms on a surface without their inset, or use emoji or text glyphs as icons.
- **Don't** add toolbars of always-visible tools; contextual controls appear in the dock sheet for the selected block only.
- **Don't** tint, frame or recolour the paper preview; it must stay the exact 1-bit output.
