# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Static HTML/CSS/JS, no build step and no dependencies, served from GitHub Pages (`main` branch root). Chosen by the user over a framework with a build.

## Users
One person (the owner) printing from their Android phone on a cheap 58 mm Bluetooth thermal printer at home. Typical prints, all common: a photo with a short caption (keepsakes), text alone (notes, messages, lists), a photo alone as large as possible, and mixed compositions of several texts and images, like a card or collage.

## Product Purpose
Replace the printer's stock phone app, which has poor usability, ads, locked-down print settings and a weak "what to print" editor. Success: composing and printing a keepsake or note is quick and pleasant, and what comes out of the printer matches what was on screen.

## Positioning
Opens in the browser with no app install (the user avoids sideloading APKs), no ads, no account and no server. The editor is a free canvas on the paper strip, and the screen shows the exact black-and-white result before printing.

## Operating Context
- Chrome on Android, connecting over Web Bluetooth to the printer's BLE side. Desktop Chrome on Linux needs a flag.
- The printer accepts one connection at a time and powers off after about 4–5 idle minutes, so the app connects to print and then releases the link.
- Thermal paper is pure black and white: there are no greys, so photos are dithered.

## Capabilities and Constraints
- Paper: 58 mm, **384 dots wide**; the strip can be as long as the content needs.
- Printing: ESC/POS raster (`GS v 0`) to service `0x18f0`, characteristic `0x2af1`, write-without-response in **20-byte chunks**. Larger single writes are silently dropped.
- Measured speed (2026-11-30, phone, 20 B chunks with 30 ms pauses): about **590 B/s**, so a 384×400 image (15 KB) takes about 26 s. Faster settings are untested.
- The printer never reports status (paper, battery); a successful send is the only signal.
- v1 scope: free canvas with Text, Image and Divider blocks (drag, resize, overlap), a faithful B/W preview with dithering choices for photos, printing with progress, and the draft autosaved on the device.
- Out of v1: templates, print history, share target, automation or background printing (not possible in a PWA anyway), multiple users.

## Brand Commitments
Working name "Thermal Canvas" (provisional; the repo may be renamed). The UI is in Brazilian Portuguese. Anything committed to GitHub (code, comments, docs, commit messages) is in English.

## Product Principles
- Simplicity first: fewer controls, each one obvious. When in doubt, leave it out of v1.
- What you see is what prints: the canvas always shows the real black-and-white output.
- The paper is the product: the interface stays out of the way of the composition.
- Never lose work: the draft survives closing the browser.
- Honest about the hardware: say plainly when the printer is off, busy or slow, and how long a print will take.
