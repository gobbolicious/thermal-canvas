# Thermal Canvas

Compose and print on cheap 58 mm Bluetooth thermal printers, straight from the browser. No app install, no ads, no account, no server.

**Live:** https://gobbolicious.github.io/thermal-canvas/ (Chrome on Android, or desktop Chrome)

## What it does
- **Free canvas on the paper strip.** Add text, images and lines; drag, resize and overlap them. The strip grows as long as the content needs.
- **What you see is what prints.** The preview is the real 1-bit output, 384 dots wide. Photos get a choice of dithering (Floyd–Steinberg, Atkinson, or plain threshold) plus brightness and contrast.
- **Honest printing.** A countdown with progress while it prints, the paper length up front, and speed presets you can tune.
- **Never lose work.** The draft autosaves on the device, with undo.
- Installable as a PWA, and it works offline after the first visit.

## How it works
- Everything is drawn to a canvas and thresholded or dithered to pure black and white (`js/render.js`).
- The bitmap is sent as ESC/POS raster commands (`GS v 0`, 64-row bands) over Web Bluetooth (`js/printer.js`).
- The draft and settings live in `localStorage` (`js/store.js`).
- It is plain HTML/CSS/JS with no build step and no dependencies. Fonts (Fira Sans, Noto Serif; OFL) are self-hosted.

## Tested printer
JK-5801P (advertises as `KPrinter_xxxx`):
- service `0x18f0`, characteristic `0x2af1`;
- write-without-response in **20-byte chunks** (larger single writes are silently dropped);
- about 590 bytes/s at the safe preset, so a 10 cm print takes about 65 s.

Other cheap ESC/POS printers with the same BLE service will probably work. `test.html` is a bare connection and speed test.

## Run locally
Serve the folder with any static server, e.g. `python3 -m http.server`. Web Bluetooth needs HTTPS or `localhost`.
