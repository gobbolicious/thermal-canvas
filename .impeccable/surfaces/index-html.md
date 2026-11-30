---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Editor (index.html)

Scope: the whole app, one screen. Visitor mode: Operate.
Audience and job: the owner, at home, a few times a week, composing a keepsake (photo + caption), a note, a photo alone or a small collage on a 58 mm strip, then printing it over Web Bluetooth.
Constraints: static HTML/JS, no build; Chrome on Android first, desktop usable; pt-BR UI; the strip preview is the real 1-bit output; avoid crowded toolbars and anything cute.
Memorable moment: printing turns the band into a departure sign, with the remaining seconds set monumental while the band fills.
Unresolved: real print speed beyond the safe preset; whether getDevices() lets Chrome reconnect without the chooser.

## Direction contract
THESIS: An editor run like airport wayfinding: one yellow band always names the next decision, and nothing else competes with the paper. It refuses the category default of a toolbar crammed with every tool at once.
OWN-WORLD: Signal yellow (#FFCC00) owns the band and the primary action; sign black (#0B0B0B) owns the dock and the pictogram insets, with white drawn pictograms; surface grey (#E6E6E6) is the bed under the white strip. One humanist sans (Fira Sans) in sentence case; bold numerals at monumental scale for length and seconds. Arrows sit on the edge they point past.
STORY: Open the app and the band says how to start; add a photo or text and drag it on the strip; the band re-signs for whatever is selected; tap Imprimir, pick the printer once, watch the seconds count down, tear the paper.
FIRST VIEWPORT: Top: yellow band with a black pictogram inset, the current instruction in bold, undo and menu at the right edge. Middle: grey bed with the white strip centred, filling the width minus 24 px gutters, showing the real dithered output. Bottom: black dock with three labelled add buttons (Texto, Imagem, Linha) over a full-width yellow Imprimir bar carrying the arrow and the estimated seconds at monumental size.
FORM: challenger wayfinding-cartography-signage-terminal-yellow-wayfinding (dealt challenger, chosen over the assigned direction); seed:cd41dddde50d8e43. Signature interaction: the band re-signs with a split-flap swap at every state change, and during printing it becomes the departure sign with the monumental countdown and a fill. Motion grammar: 180 ms flap swaps, sheets slide up 220 ms ease-out, nothing else moves; reduced motion swaps instantly.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
