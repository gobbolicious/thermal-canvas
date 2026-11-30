// Draft and settings live only on this device (localStorage). Every access is guarded.

const DOC_KEY = 'tc-doc';
const SETTINGS_KEY = 'tc-settings';
const IMG_PREFIX = 'tc-img-';
const MAX_SIDE = 1200;   // source images are kept at most this big, as JPEG

function get(key) { try { return localStorage.getItem(key); } catch { return null; } }
function set(key, value) { try { localStorage.setItem(key, value); return true; } catch { return false; } }
function remove(key) { try { localStorage.removeItem(key); } catch { /* ignore */ } }

export function loadDoc() {
  try { return JSON.parse(get(DOC_KEY)) || null; } catch { return null; }
}

/** Returns false when the device refused to store it (usually out of space). */
export function saveDoc(doc) { return set(DOC_KEY, JSON.stringify(doc)); }

export function loadSettings() {
  try { return { speed: 'segura', feed: 4, measured: {}, ...JSON.parse(get(SETTINGS_KEY) || '{}') }; }
  catch { return { speed: 'segura', feed: 4, measured: {} }; }
}
export function saveSettings(s) { set(SETTINGS_KEY, JSON.stringify(s)); }

export function loadImageData(id) { return get(IMG_PREFIX + id); }

/** Downscales a picked file and stores it. Returns { id, img } or throws. */
export async function importImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bitmap.width * scale); c.height = Math.round(bitmap.height * scale);
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(bitmap, 0, 0, c.width, c.height);
  const dataUrl = c.toDataURL('image/jpeg', 0.88);
  const id = Math.random().toString(36).slice(2, 10);
  const stored = set(IMG_PREFIX + id, dataUrl);
  const img = await decode(dataUrl);
  return { id, img, stored };
}

export function decode(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Removes stored images that no saved draft refers to. */
export function pruneImages(keepIds) {
  try {
    const keep = new Set(keepIds);
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k?.startsWith(IMG_PREFIX) && !keep.has(k.slice(IMG_PREFIX.length))) remove(k);
    }
  } catch { /* ignore */ }
}
