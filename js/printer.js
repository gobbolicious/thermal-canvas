// Web Bluetooth link to cheap 58 mm thermal printers (tested on JK-5801P / KPrinter_xxxx).
// The printer only prints writes of up to 20 bytes, sent without response.

const SERVICE = 0x18f0;
const CHAR = 0x2af1;
const CHUNK = 20;
const IDLE_RELEASE_MS = 60_000;   // keep the link briefly for a reprint, then free the printer

export const SPEEDS = {
  segura: { label: 'Segura', pause: 30, rate: 590 },   // measured on the phone, 2026-11-30
  normal: { label: 'Normal', pause: 10, rate: 1300 },  // estimate until measured
  rapida: { label: 'Rápida', pause: 0, rate: 3000 },   // estimate until measured
};

let device = null;
let characteristic = null;
let releaseTimer = null;

export const supported = () => !!navigator.bluetooth;
export const printerName = () => device?.name || null;

/** Must be called straight from a tap when no printer was chosen in this session. */
export async function connect() {
  clearTimeout(releaseTimer);
  if (characteristic && device?.gatt.connected) return device.name;
  if (!device) device = await knownPrinter();
  if (!device) {
    device = await navigator.bluetooth.requestDevice({
      filters: [{ namePrefix: 'KPrinter' }, { services: [SERVICE] }],
      optionalServices: [SERVICE],
    });
    device.addEventListener('gattserverdisconnected', () => { characteristic = null; });
  }
  const server = await device.gatt.connect();
  characteristic = await (await server.getPrimaryService(SERVICE)).getCharacteristic(CHAR);
  return device.name;
}

/** A printer this site was already allowed to use, reconnected without the chooser. */
async function knownPrinter() {
  if (!navigator.bluetooth.getDevices) return null;
  try {
    const known = (await navigator.bluetooth.getDevices()).find(d => d.name?.startsWith('KPrinter'));
    if (!known) return null;
    await Promise.race([
      known.gatt.connect(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000)),
    ]);
    known.addEventListener('gattserverdisconnected', () => { characteristic = null; });
    return known;
  } catch {
    return null;   // fall back to the chooser
  }
}

export function release() {
  clearTimeout(releaseTimer);
  if (device?.gatt.connected) device.gatt.disconnect();
  characteristic = null;
}

function scheduleRelease() {
  clearTimeout(releaseTimer);
  releaseTimer = setTimeout(release, IDLE_RELEASE_MS);
}

/** ESC/POS raster (GS v 0) of a 1-bit canvas, in bands of 64 rows, plus paper feed. */
export function rasterize(canvas, feedLines = 4) {
  const w = canvas.width, h = canvas.height, wb = w / 8;
  const d = canvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const bands = Math.ceil(h / 64);
  const out = new Uint8Array(2 + bands * 8 + wb * h + 3);
  let o = 0;
  out[o++] = 0x1b; out[o++] = 0x40;                          // ESC @ (reset)
  for (let top = 0; top < h; top += 64) {
    const bh = Math.min(64, h - top);
    out.set([0x1d, 0x76, 0x30, 0, wb & 0xff, wb >> 8, bh & 0xff, bh >> 8], o); o += 8;
    for (let y = top; y < top + bh; y++) for (let xb = 0; xb < wb; xb++) {
      let byte = 0;
      for (let bit = 0; bit < 8; bit++) if (d[(y * w + xb * 8 + bit) * 4] < 128) byte |= 0x80 >> bit;
      out[o++] = byte;
    }
  }
  out.set([0x1b, 0x64, feedLines], o);                         // ESC d n (feed n lines)
  return out;
}

export const estimateBytes = (heightDots) => 2 + Math.ceil(heightDots / 64) * 8 + 48 * heightDots + 3;

export function estimateSeconds(bytes, speed, measured = {}) {
  const rate = measured[speed] || SPEEDS[speed].rate;
  return Math.max(1, Math.round(bytes / rate));
}

/** Sends bytes in 20-byte writes. Resolves with the measured rate in bytes per second. */
export async function send(bytes, { speed = 'segura', onProgress, signal } = {}) {
  if (!characteristic) throw new Error('not connected');
  const pause = SPEEDS[speed].pause;
  const t0 = performance.now();
  for (let i = 0; i < bytes.length; i += CHUNK) {
    if (signal?.aborted) throw new DOMException('cancelled', 'AbortError');
    await characteristic.writeValueWithoutResponse(bytes.slice(i, i + CHUNK));
    if (pause) await new Promise(r => setTimeout(r, pause));
    onProgress?.(Math.min(1, (i + CHUNK) / bytes.length));
  }
  scheduleRelease();
  return bytes.length / ((performance.now() - t0) / 1000);
}
