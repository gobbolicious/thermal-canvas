// Composes the document into a 1-bit canvas, 384 dots wide: what is on screen is what prints.

export const W = 384;            // 58 mm paper = 384 dots (8 dots per mm)
export const DOTS_PER_MM = 8;
const TEXT_THRESHOLD = 170;      // generous, so thin strokes survive on thermal paper
const MIN_HEIGHT = 120;
const BOTTOM_MARGIN = 24;

const FONTS = { sans: '"Fira Sans"', serif: '"Noto Serif"' };
const WEIGHT = { sans: [400, 800], serif: [400, 700] };

export function fontSpec(b) {
  const weight = WEIGHT[b.font || 'sans'][b.bold ? 1 : 0];
  const style = b.italic ? 'italic ' : '';
  return `${style}${weight} ${b.size}px ${FONTS[b.font || 'sans']}`;
}

export async function loadFonts() {
  const specs = ['400 32px "Fira Sans"', '800 32px "Fira Sans"', '400 32px "Noto Serif"', '700 32px "Noto Serif"', 'italic 400 32px "Noto Serif"'];
  await Promise.all(specs.map(s => document.fonts.load(s, 'AÁçã')));
}

const measureCtx = document.createElement('canvas').getContext('2d');

/** Lays out a text block: wrapped lines and the block height it needs. */
export function layoutText(b) {
  const pad = b.plate ? Math.round(b.size * 0.4) : 0;
  const maxWidth = Math.max(8, b.w - pad * 2);
  measureCtx.font = fontSpec(b);
  const lines = [];
  for (const para of String(b.text || '').split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const trial = line ? line + ' ' + word : word;
      if (measureCtx.measureText(trial).width <= maxWidth || !line) line = trial;
      else { lines.push(line); line = word; }
    }
    lines.push(line);
  }
  const lineHeight = Math.round(b.size * 1.25);
  return { lines, lineHeight, pad, height: lines.length * lineHeight + pad * 2 };
}

/** Height of a block in dots (text and images derive it from their content). */
export function blockHeight(b, images) {
  if (b.type === 'text') return layoutText(b).height;
  if (b.type === 'line') return Math.max(2, b.thickness);
  if (b.type === 'image') {
    const img = images.get(b.imageId);
    if (!img) return Math.round(b.w * 0.75);
    const [iw, ih] = b.rot % 180 ? [img.height, img.width] : [img.width, img.height];
    return Math.max(1, Math.round(b.w * ih / iw));
  }
  return 0;
}

export function docHeight(doc, images) {
  let bottom = 0;
  for (const b of doc.blocks) bottom = Math.max(bottom, b.y + blockHeight(b, images));
  return Math.max(MIN_HEIGHT, Math.ceil(bottom + BOTTOM_MARGIN));
}

// ---------- images ----------

const ditherCache = new Map();

function grayscale(canvas, brightness, contrast) {
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const { width: w, height: h } = canvas;
  const d = g.getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);
  const c = contrast / 100 + 1;              // -100..100 → 0..2
  const f = (c * c);                          // steeper curve feels more natural
  for (let i = 0; i < w * h; i++) {
    const a = d[i * 4 + 3] / 255;
    let v = (0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]) * a + 255 * (1 - a);
    v = (v - 128) * f + 128 + brightness * 1.28;
    lum[i] = v;
  }
  return lum;
}

function ditherFloyd(lum, w, h) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, old = lum[i], v = old < 128 ? 0 : 255, e = old - v;
    lum[i] = v;
    if (x + 1 < w) lum[i + 1] += e * 7 / 16;
    if (y + 1 < h) {
      if (x > 0) lum[i + w - 1] += e * 3 / 16;
      lum[i + w] += e * 5 / 16;
      if (x + 1 < w) lum[i + w + 1] += e / 16;
    }
  }
}

function ditherAtkinson(lum, w, h) {
  const spread = [[1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, old = lum[i], v = old < 128 ? 0 : 255, e = (old - v) / 8;
    lum[i] = v;
    for (const [dx, dy] of spread) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < w && ny < h) lum[ny * w + nx] += e;
    }
  }
}

function threshold(lum) { for (let i = 0; i < lum.length; i++) lum[i] = lum[i] < 128 ? 0 : 255; }

/** The image block as a 1-bit bitmap at its placed size. Cached per settings. */
function imageBitmap(b, img, h) {
  const key = [b.imageId, b.w, h, b.rot, b.brightness, b.contrast, b.mode].join('|');
  if (ditherCache.has(key)) return ditherCache.get(key);
  const c = document.createElement('canvas');
  c.width = b.w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, b.w, h);
  g.imageSmoothingQuality = 'high';
  g.save();
  g.translate(b.w / 2, h / 2);
  g.rotate(b.rot * Math.PI / 180);
  const [dw, dh] = b.rot % 180 ? [h, b.w] : [b.w, h];
  g.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  g.restore();
  const lum = grayscale(c, b.brightness, b.contrast);
  if (b.mode === 'suave') ditherAtkinson(lum, b.w, h);
  else if (b.mode === 'contraste') threshold(lum);
  else ditherFloyd(lum, b.w, h);
  const out = g.createImageData(b.w, h);
  for (let i = 0; i < lum.length; i++) {
    const v = lum[i] < 128 ? 0 : 255;
    out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = v; out.data[i * 4 + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  if (ditherCache.size > 40) ditherCache.delete(ditherCache.keys().next().value);
  ditherCache.set(key, c);
  return c;
}

// ---------- text and lines ----------

function textBitmap(b) {
  const { lines, lineHeight, pad, height } = layoutText(b);
  const c = document.createElement('canvas');
  c.width = Math.max(1, b.w); c.height = Math.max(1, height);
  const g = c.getContext('2d', { willReadFrequently: true });
  if (b.plate) { g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); }
  g.fillStyle = b.plate ? '#fff' : '#000';
  g.font = fontSpec(b);
  g.textBaseline = 'middle';
  g.textAlign = b.align === 'left' ? 'left' : b.align === 'right' ? 'right' : 'center';
  const x = b.align === 'left' ? pad : b.align === 'right' ? c.width - pad : c.width / 2;
  lines.forEach((line, i) => g.fillText(line, x, pad + i * lineHeight + lineHeight / 2 + b.size * 0.04));
  // threshold to pure black/white; plain text keeps white transparent so it can sit over images
  const img = g.getImageData(0, 0, c.width, c.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255;
    const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) * a + 255 * (1 - a);
    const black = lum < TEXT_THRESHOLD;
    d[i] = d[i + 1] = d[i + 2] = black ? 0 : 255;
    d[i + 3] = black || b.plate ? 255 : 0;
  }
  g.putImageData(img, 0, 0);
  return c;
}

function drawLine(g, b) {
  const t = Math.max(1, Math.round(b.thickness));
  g.fillStyle = '#000';
  if (b.style === 'dashed') {
    const on = Math.max(8, t * 4), off = Math.max(6, t * 2);
    for (let x = 0; x < b.w; x += on + off) g.fillRect(b.x + x, b.y, Math.min(on, b.w - x), t);
  } else if (b.style === 'dotted') {
    for (let x = 0; x < b.w; x += t * 2) g.fillRect(b.x + x, b.y, Math.min(t, b.w - x), t);
  } else g.fillRect(b.x, b.y, b.w, t);
}

/** Renders the whole document. Returns a 384 × H canvas holding only black and white pixels. */
export function compose(doc, images, target = document.createElement('canvas')) {
  const H = docHeight(doc, images);
  if (target.width !== W) target.width = W;
  if (target.height !== H) target.height = H;
  const g = target.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  for (const b of doc.blocks) {
    const x = Math.round(b.x), y = Math.round(b.y);
    if (b.type === 'image') {
      const img = images.get(b.imageId);
      if (img) g.drawImage(imageBitmap(b, img, blockHeight(b, images)), x, y);
    } else if (b.type === 'text') {
      g.drawImage(textBitmap(b), x, y);
    } else if (b.type === 'line') {
      drawLine(g, { ...b, x, y });
    }
  }
  return target;
}
