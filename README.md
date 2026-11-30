# Thermal Canvas

A small web app for printing on cheap 58 mm Bluetooth thermal printers, straight from the browser. No app install, no ads, no account.

**Status:** early. Right now this is a Web Bluetooth test page; the editor comes next.

## How it works
- Web Bluetooth (Chrome on Android) connects to the printer's BLE side.
- Everything is rendered to a 384-dot-wide canvas, dithered to black and white, and sent as ESC/POS raster commands (`GS v 0`).

## Tested printer
JK-5801P (advertises as `KPrinter_xxxx`):
- service `0x18f0`, characteristic `0x2af1`;
- write-without-response, in **20-byte chunks** (larger single writes are silently dropped).

## Run locally
Any static server works, e.g. `python3 -m http.server`. Web Bluetooth needs HTTPS or `localhost`.
