import { W, DOTS_PER_MM, compose, blockHeight, loadFonts } from './render.js';
import * as printer from './printer.js';
import * as store from './store.js';

const $ = (id) => document.getElementById(id);
const SNAP = 6;              // dots
const MAX_HISTORY = 60;
const NAMES = { text: 'Texto', image: 'Imagem', line: 'Linha' };
const ICONS = { text: 'text', image: 'image', line: 'line' };

const images = new Map();    // imageId → HTMLImageElement
const nodes = new Map();     // blockId → overlay element
const history = [];
let doc = { blocks: [] };
let selectedId = null;
let settings = store.loadSettings();
let scale = 1;
let zoom = 1;                 // 1 = fit the width
const ZOOMS = [0.35, 0.5, 0.75, 1, 1.5, 2, 3];
let printing = null;         // AbortController while a print runs
let fileMode = 'add';

const out = $('out');
const overlay = $('overlay');
const bed = $('bed');
const sheet = $('sheet');

const uid = () => Math.random().toString(36).slice(2, 10);
const selected = () => doc.blocks.find(b => b.id === selectedId) || null;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const cm = (dots = out.height) => (dots / DOTS_PER_MM / 10).toFixed(1).replace('.', ',') + ' cm';

// ---------------------------------------------------------------- the band
let bandKey = '';
let flashTimer = 0;

function sign(icon, title, sub) {
  const key = icon + '|' + title + '|' + sub;
  if (key === bandKey) return;
  bandKey = key;
  $('bandIcon').setAttribute('href', '#i-' + icon);
  $('bandTitle').textContent = title;
  $('bandSub').textContent = sub;
  const msg = $('bandMsg');
  msg.classList.remove('flap'); void msg.offsetWidth; msg.classList.add('flap');
}

function flash(icon, title, sub, ms = 5000) {
  clearTimeout(flashTimer);
  bandKey = '';            // a repeated warning still re-signs, so every tap gets an answer
  sign(icon, title, sub);
  flashTimer = setTimeout(() => { flashTimer = 0; idleSign(); }, ms);
}

function idleSign() {
  if (printing || flashTimer) return;
  const sel = selected();
  if (sel) {
    const gender = sel.type === 'text' ? 'o' : 'a';
    const sub = sel.type === 'line' ? 'Arraste para mover · puxe a ponta para esticar'
      : 'Arraste para mover · puxe o canto para aumentar';
    return sign(ICONS[sel.type], `${NAMES[sel.type]} selecionad${gender}`, sub);
  }
  if (!doc.blocks.length) return sign('start', 'Comece por aqui', 'Adicione um texto, uma imagem ou uma linha');
  sign('strip', `${cm()} de papel`, 'Toque num bloco para editar');
}

function interrupt() { clearTimeout(flashTimer); flashTimer = 0; }

// ---------------------------------------------------------------- layout and render
function layout() {
  // On low-density screens, show whole device pixels per dot so dithering never moirés.
  // High-density phones simply fill the width: their pixels are too small to beat against the dots.
  const avail = bed.clientWidth - 48;
  const dpr = window.devicePixelRatio || 1;
  let w = Math.min(avail, 768);
  if (dpr < 2 && avail * dpr >= W) w = Math.min(Math.floor(avail * dpr / W), Math.floor(768 * dpr / W)) * W / dpr;
  w *= zoom;
  if (dpr < 2 && w * dpr >= W) w = Math.round(w * dpr / W) * W / dpr;
  scale = w / W;
  $('paper').classList.toggle('overview', w * dpr < W);   // fewer screen pixels than dots: smooth instead of aliasing
  $('zoomLabel').textContent = zoom === 1 ? 'Ajustar' : Math.round(zoom * 100) + '%';
  $('zoomOut').disabled = zoom <= ZOOMS[0];
  $('zoomIn').disabled = zoom >= ZOOMS[ZOOMS.length - 1];
  document.documentElement.style.setProperty('--paper-w', w + 'px');
  render();
}

let frame = 0;
function render() {
  if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
}

function eta() {
  const bytes = printer.estimateBytes(out.height);
  return printer.estimateSeconds(bytes, settings.speed, settings.measured);
}

function draw() {
  compose(doc, images, out);
  syncOverlay();
  $('lengthLabel').textContent = cm();
  $('etaNum').textContent = eta();
  document.querySelector('.print-eta').hidden = !doc.blocks.length;
  $('printBtn').disabled = !doc.blocks.length || !!printing;
  $('undoBtn').disabled = !history.length || !!printing;
  idleSign();
}

function syncOverlay() {
  const seen = new Set();
  doc.blocks.forEach((b, i) => {
    seen.add(b.id);
    let el = nodes.get(b.id);
    if (!el) { el = makeNode(b); nodes.set(b.id, el); }
    if (overlay.children[i] !== el) overlay.insertBefore(el, overlay.children[i] || null);
    const h = blockHeight(b, images);
    el.className = 'blk ' + b.type + (b.id === selectedId ? ' sel' : '') + (el.dataset.drag ? ' dragging' : '');
    el.style.left = b.x * scale + 'px';
    el.style.width = b.w * scale + 'px';
    if (b.type === 'line') {
      el.style.top = (b.y + b.thickness / 2) * scale + 'px';
      el.style.height = Math.max(28, h * scale) + 'px';
    } else {
      el.style.top = b.y * scale + 'px';
      el.style.height = h * scale + 'px';
    }
    el.setAttribute('aria-label', b.type === 'text' ? `Texto: ${b.text}` : NAMES[b.type]);
    el.querySelector('.handle').hidden = b.id !== selectedId;
  });
  for (const [id, el] of nodes) if (!seen.has(id)) { el.remove(); nodes.delete(id); }
}

// ---------------------------------------------------------------- history and saving
/** Records the state before a change. Returns true when a new undo step was added. */
function snapshot() {
  const json = JSON.stringify(doc);
  if (history[history.length - 1] === json) return false;
  history.push(json);
  if (history.length > MAX_HISTORY) history.shift();
  return true;
}

function undo() {
  if (!history.length || printing) return;
  doc = JSON.parse(history.pop());
  if (!selected()) deselect();
  else syncSheet();
  interrupt();
  commit();
}

let saveTimer = 0;
function commit() {
  render();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (!store.saveDoc(doc)) flash('alert', 'Rascunho não salvo', 'O aparelho está sem espaço. A impressão funciona normalmente.', 7000);
  }, 400);
}

// ---------------------------------------------------------------- selection and the sheet
function select(id) {
  if (selectedId === id) return;
  selectedId = id;
  interrupt();
  syncSheet();
  sheet.hidden = false;
  $('adds').hidden = true;
  $('printBtn').hidden = true;
  render();
  setTimeout(() => nodes.get(id)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }), 240);
}

function deselect() {
  if (document.activeElement === $('pText')) $('pText').blur();
  selectedId = null;
  sheet.hidden = true;
  $('adds').hidden = false;
  $('printBtn').hidden = false;
  render();
}

function syncSheet() {
  const b = selected();
  if (!b) return;
  sheet.dataset.type = b.type;
  sheet.querySelectorAll(`[data-for="${b.type}"] [data-prop]`).forEach(btn =>
    btn.setAttribute('aria-pressed', String(b[btn.dataset.prop] === btn.dataset.val)));
  sheet.querySelectorAll(`[data-for="${b.type}"] [data-toggle]`).forEach(btn =>
    btn.setAttribute('aria-pressed', String(!!b[btn.dataset.toggle])));
  if (b.type === 'text') {
    if (document.activeElement !== $('pText')) $('pText').value = b.text;
    $('alignIcon').setAttribute('href', '#i-al-' + b.align);
    setSlider('Size', b.size);
  } else if (b.type === 'image') {
    setSlider('Width', Math.round(b.w / W * 100));
    setSlider('Brightness', b.brightness);
    setSlider('Contrast', b.contrast);
  } else if (b.type === 'line') {
    setSlider('LineWidth', Math.round(b.w / W * 100));
    setSlider('Thickness', b.thickness);
  }
}

function setSlider(name, value) {
  $('p' + name).value = value;
  $('o' + name).textContent = name.endsWith('Width') ? value + '%' : value;
}

// ---------------------------------------------------------------- dragging and resizing
function makeNode(b) {
  const el = document.createElement('div');
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.dataset.id = b.id;
  const handle = document.createElement('div');
  handle.className = 'handle';
  handle.innerHTML = `<svg><use href="#i-${b.type === 'line' ? 'resize-h' : 'resize'}"/></svg>`;
  el.append(handle);
  el.addEventListener('pointerdown', e => startGesture(e, el.dataset.id, e.target.closest('.handle') ? 'resize' : 'move'));
  el.addEventListener('focus', () => select(el.dataset.id));
  return el;
}

function startGesture(e, id, kind) {
  if (printing || e.button > 0) return;
  e.preventDefault();
  e.stopPropagation();
  const b = doc.blocks.find(x => x.id === id);
  if (!b) return;
  select(id);
  const el = nodes.get(id);
  el.setPointerCapture(e.pointerId);
  el.dataset.drag = '1';
  const start = { px: e.clientX, py: e.clientY, x: b.x, y: b.y, w: b.w, size: b.size };
  let moved = false;
  const pushed = snapshot();

  const move = ev => {
    const dx = (ev.clientX - start.px) / scale;
    const dy = (ev.clientY - start.py) / scale;
    if (Math.abs(dx) + Math.abs(dy) > 1) moved = true;
    let guide = false;
    if (kind === 'move') {
      let x = start.x + dx;
      const y = Math.max(0, start.y + dy);
      if (Math.abs(x + b.w / 2 - W / 2) < SNAP) { x = W / 2 - b.w / 2; guide = true; }
      else if (Math.abs(x) < SNAP) x = 0;
      else if (Math.abs(x + b.w - W) < SNAP) x = W - b.w;
      b.x = Math.round(clamp(x, 24 - b.w, W - 24));
      b.y = Math.round(y);
    } else if (b.type === 'text') {
      const d = Math.abs(dx) >= Math.abs(dy) ? dx : -dy;   // top-right handle: right or up grows
      const f = clamp((start.w + d) / start.w, 10 / start.size, 200 / start.size);
      b.size = Math.round(start.size * f);
      b.w = Math.round(start.w * f);
      setSlider('Size', b.size);
    } else {
      const d = b.type === 'line' || Math.abs(dx) >= Math.abs(dy) ? dx : -dy;
      let w = Math.max(b.type === 'line' ? 16 : 24, start.w + d);
      if (Math.abs(b.x + w - W) < SNAP) w = W - b.x;
      b.w = Math.round(Math.min(w, W * 2));
    }
    $('guide').hidden = !guide;
    render();
  };
  const end = () => {
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', end);
    el.removeEventListener('pointercancel', end);
    delete el.dataset.drag;
    $('guide').hidden = true;
    if (!moved && pushed) history.pop();   // a tap changes nothing, so it leaves no undo step
    commit();
  };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

overlay.addEventListener('pointerdown', e => { if (e.target === overlay) deselect(); });
bed.addEventListener('pointerdown', e => { if (e.target === bed || e.target.closest('.paper-end')) deselect(); });

// ---------------------------------------------------------------- adding blocks
function nextY() {
  let bottom = 0;
  for (const b of doc.blocks) bottom = Math.max(bottom, b.y + blockHeight(b, images));
  return doc.blocks.length ? Math.round(bottom + 16) : 16;
}

function addBlock(b) {
  snapshot();
  doc.blocks.push(b);
  commit();
  select(b.id);
  requestAnimationFrame(() => bed.scrollTo({ top: Math.max(0, b.y * scale - 40), behavior: 'smooth' }));
}

function addText() {
  const b = { id: uid(), type: 'text', text: 'Escreva aqui', font: 'sans', size: 32, align: 'center',
    bold: false, italic: false, plate: false, x: 16, y: nextY(), w: W - 32 };
  addBlock(b);
  const t = $('pText');
  t.focus();
  t.select();
}

function addLine() {
  addBlock({ id: uid(), type: 'line', style: 'solid', thickness: 3, x: 32, y: nextY() + 8, w: W - 64 });
}

async function onFile(file) {
  if (!file) return;
  let result;
  try { result = await store.importImage(file); }
  catch { return flash('alert', 'Imagem não abriu', 'Tente outra foto ou um formato comum, como JPG ou PNG', 6000); }
  images.set(result.id, result.img);
  if (fileMode === 'replace' && selected()?.type === 'image') {
    snapshot();
    selected().imageId = result.id;
    commit();
  } else {
    const ratio = result.img.height / result.img.width;
    const w = ratio * W > 720 ? Math.round(720 / ratio) : W;
    addBlock({ id: uid(), type: 'image', imageId: result.id, x: Math.round((W - w) / 2), y: nextY(), w,
      rot: 0, brightness: 0, contrast: 0, mode: 'foto' });
  }
  if (!result.stored) flash('alert', 'Foto não salva', 'Ela imprime agora, mas some se você fechar o app', 7000);
}

// ---------------------------------------------------------------- printing
let wakeLock = null;

function setPrinting(on) {
  document.body.classList.toggle('is-printing', on);
  if (!on) $('band').classList.remove('departing');
  $('undoBtn').hidden = on;
  $('menuBtn').hidden = on;
  $('cancelBtn').hidden = !on;
  $('bandFill').style.transform = 'scaleX(0)';
  document.querySelectorAll('.add, #printBtn').forEach(b => { b.disabled = on; });
  overlay.style.pointerEvents = on ? 'none' : '';
}

async function print() {
  if (!printer.supported()) {
    return flash('alert', 'Este navegador não imprime', 'Abra no Chrome do Android para imprimir', 7000);
  }
  if (!doc.blocks.length) return;
  deselect();
  interrupt();
  const canvas = compose(doc, images);
  const length = cm(canvas.height);
  const bytes = printer.rasterize(canvas, settings.feed);
  const estimate = printer.estimateSeconds(bytes.length, settings.speed, settings.measured);
  printing = new AbortController();
  setPrinting(true);
  sign('bt', 'Conectando…', 'Escolha a impressora na lista, se ela aparecer');
  let tick = 0;
  try {
    const name = await printer.connect();
    wakeLock = await navigator.wakeLock?.request('screen').catch(() => null);
    const t0 = performance.now();
    let progress = 0;
    const update = () => {
      const elapsed = (performance.now() - t0) / 1000;
      const left = progress > 0.08 ? elapsed / progress * (1 - progress) : Math.max(0, estimate - elapsed);
      $('bandTitle').textContent = `${Math.max(0, Math.ceil(left))} s`;
      $('bandFill').style.transform = `scaleX(${progress})`;
    };
    $('band').classList.add('departing');   // monumental size only once the band shows the countdown
    sign('print', `${estimate} s`, `Imprimindo ${length} · deixe o app aberto`);
    tick = setInterval(update, 250);
    const rate = await printer.send(bytes, { speed: settings.speed, signal: printing.signal, onProgress: p => { progress = p; } });
    progress = 1; update();
    settings.measured[settings.speed] = Math.round(rate);
    store.saveSettings(settings);
    const secs = Math.round((performance.now() - t0) / 1000);
    finish();
    flash('check', 'Pronto. Destaque o papel', `${name} · ${length} em ${secs} s`, 7000);
  } catch (e) {
    finish();
    if (e.name === 'SecurityError') flash('alert', 'Toque em Imprimir de novo', 'Para escolher a impressora na lista', 8000);
    else if (e.name === 'NotFoundError') flash('alert', 'Nenhuma impressora', 'Ligue a impressora, toque em Imprimir e escolha a KPrinter', 8000);
    else if (e.name === 'AbortError') flash('alert', 'Impressão cancelada', 'A parte já enviada ainda sai no papel', 6000);
    else {
      printer.release();
      flash('alert', 'Impressora não respondeu', 'Veja se está ligada e solta do outro app, e tente de novo', 8000);
    }
  }

  function finish() {
    clearInterval(tick);
    wakeLock?.release().catch(() => {});
    wakeLock = null;
    printing = null;
    setPrinting(false);
    render();
  }
}

// ---------------------------------------------------------------- menu and settings
function syncMenu() {
  document.querySelectorAll('[data-speed]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.speed === settings.speed)));
  const measured = settings.measured[settings.speed];
  const tenCm = printer.estimateSeconds(printer.estimateBytes(800), settings.speed, settings.measured);
  $('speedNote').textContent = measured
    ? `Medida neste aparelho: ${measured} bytes/s. 10 cm de papel levam cerca de ${tenCm} s.`
    : `Ainda não medida. A primeira impressão mede. Estimativa: 10 cm em cerca de ${tenCm} s.`;
  if (settings.speed !== 'segura') $('speedNote').textContent += ' Se sair falhado, volte para Segura.';
  setMenuSlider();
}
function setMenuSlider() { $('sFeed').value = settings.feed; $('oFeed').textContent = `${settings.feed} linhas`; }

// ---------------------------------------------------------------- wiring
document.querySelectorAll('[data-add]').forEach(btn => btn.addEventListener('click', () => {
  if (btn.dataset.add === 'text') addText();
  else if (btn.dataset.add === 'line') addLine();
  else { fileMode = 'add'; $('fileInput').click(); }
}));
$('fileInput').addEventListener('change', e => { onFile(e.target.files[0]); e.target.value = ''; });

sheet.addEventListener('click', e => {
  const b = selected();
  if (!b) return;
  const prop = e.target.closest('[data-prop]');
  const toggle = e.target.closest('[data-toggle]');
  if (prop) { snapshot(); b[prop.dataset.prop] = prop.dataset.val; syncSheet(); commit(); }
  if (toggle) { snapshot(); b[toggle.dataset.toggle] = !b[toggle.dataset.toggle]; syncSheet(); commit(); }
});

$('pText').addEventListener('focus', () => snapshot());
$('pText').addEventListener('input', e => { const b = selected(); if (b) { b.text = e.target.value; commit(); } });

const sliders = { Size: 'size', Brightness: 'brightness', Contrast: 'contrast', Thickness: 'thickness', Width: 'w', LineWidth: 'w' };
for (const [name, prop] of Object.entries(sliders)) {
  const input = $('p' + name);
  let active = false;
  input.addEventListener('input', () => {
    const b = selected();
    if (!b) return;
    if (!active) { snapshot(); active = true; }
    const v = Number(input.value);
    if (prop === 'w') {
      const w = Math.round(v / 100 * W);
      b.x = Math.round(b.x + (b.w - w) / 2);   // keep the block's centre
      b.w = w;
      $('o' + name).textContent = v + '%';
    } else {
      b[prop] = v;
      $('o' + name).textContent = v;
    }
    commit();
  });
  input.addEventListener('change', () => { active = false; });
}

const ALIGNS = ['left', 'center', 'right'];
$('alignBtn').addEventListener('click', () => {
  const b = selected();
  if (!b) return;
  snapshot();
  b.align = ALIGNS[(ALIGNS.indexOf(b.align) + 1) % 3];
  syncSheet();
  commit();
});

$('rotateBtn').addEventListener('click', () => {
  const b = selected();
  if (!b) return;
  snapshot();
  b.rot = (b.rot + 90) % 360;
  if (blockHeight(b, images) > 720) b.w = Math.round(b.w * 720 / blockHeight(b, images));
  commit();
});
$('replaceBtn').addEventListener('click', () => { fileMode = 'replace'; $('fileInput').click(); });
$('deleteBtn').addEventListener('click', () => {
  snapshot();
  doc.blocks = doc.blocks.filter(b => b.id !== selectedId);
  deselect();
  commit();
  flash('trash', 'Bloco excluído', 'Toque em desfazer para trazer de volta', 5000);
});
$('dupBtn').addEventListener('click', () => {
  const b = selected();
  if (!b) return;
  snapshot();
  const copy = { ...b, id: uid(), x: b.x, y: b.y + blockHeight(b, images) + 12 };
  doc.blocks.push(copy);
  commit();
  select(copy.id);
});
$('frontBtn').addEventListener('click', () => {
  const b = selected();
  if (!b) return;
  snapshot();
  doc.blocks = [...doc.blocks.filter(x => x !== b), b];
  commit();
});
$('doneBtn').addEventListener('click', deselect);
$('printBtn').addEventListener('click', print);
$('cancelBtn').addEventListener('click', () => printing?.abort());
$('undoBtn').addEventListener('click', undo);

const menu = $('menu');
$('menuBtn').addEventListener('click', () => { syncMenu(); menu.showModal(); });
menu.addEventListener('click', e => {
  if (e.target === menu) menu.close();
  const sp = e.target.closest('[data-speed]');
  if (sp) { settings.speed = sp.dataset.speed; store.saveSettings(settings); syncMenu(); render(); }
});
$('sFeed').addEventListener('input', e => { settings.feed = Number(e.target.value); setMenuSlider(); store.saveSettings(settings); });
menu.addEventListener('close', () => {
  if (menu.returnValue === 'new' && doc.blocks.length) {
    snapshot();
    doc = { blocks: [] };
    deselect();
    commit();
    flash('strip', 'Papel novo', 'O anterior volta com desfazer', 5000);
  }
  menu.returnValue = '';
});

document.addEventListener('keydown', e => {
  const typing = e.target.matches('textarea, input');
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); undo(); return; }
  const b = selected();
  if (!b || typing) return;
  if (e.key === 'Escape') deselect();
  else if (e.key === 'Delete' || e.key === 'Backspace') $('deleteBtn').click();
  else if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    snapshot();
    const step = e.shiftKey ? 8 : 1;
    if (e.key === 'ArrowLeft') b.x -= step;
    if (e.key === 'ArrowRight') b.x += step;
    if (e.key === 'ArrowUp') b.y = Math.max(0, b.y - step);
    if (e.key === 'ArrowDown') b.y += step;
    commit();
  }
});

function setZoom(z) {
  const before = bed.scrollTop / Math.max(1, bed.scrollHeight);
  zoom = clamp(z, ZOOMS[0], ZOOMS[ZOOMS.length - 1]);
  layout();
  requestAnimationFrame(() => { bed.scrollTop = before * bed.scrollHeight; });
}
$('zoomIn').addEventListener('click', () => setZoom(ZOOMS.find(z => z > zoom + 0.01) ?? zoom));
$('zoomOut').addEventListener('click', () => setZoom([...ZOOMS].reverse().find(z => z < zoom - 0.01) ?? zoom));
$('zoomFit').addEventListener('click', () => setZoom(1));

// two-finger pinch on the paper area zooms the whole strip
let pinch = null;
const spread = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
bed.addEventListener('touchstart', e => {
  if (e.touches.length === 2) pinch = { d: spread(e.touches), z: zoom };
}, { passive: true });
bed.addEventListener('touchmove', e => {
  if (!pinch || e.touches.length !== 2) return;
  e.preventDefault();
  const z = Math.round(pinch.z * spread(e.touches) / pinch.d * 20) / 20;
  if (Math.abs(z - zoom) >= 0.05) setZoom(z);
}, { passive: false });
bed.addEventListener('touchend', e => { if (e.touches.length < 2) pinch = null; });

new ResizeObserver(layout).observe(bed);

// ---------------------------------------------------------------- start
async function start() {
  const saved = store.loadDoc();
  if (saved?.blocks) {
    const missing = [];
    for (const b of saved.blocks.filter(b => b.type === 'image')) {
      const data = store.loadImageData(b.imageId);
      try { if (data) images.set(b.imageId, await store.decode(data)); else missing.push(b.id); }
      catch { missing.push(b.id); }
    }
    saved.blocks = saved.blocks.filter(b => !missing.includes(b.id));
    doc = saved;
    store.pruneImages(doc.blocks.filter(b => b.type === 'image').map(b => b.imageId));
    if (missing.length) flash('alert', 'Uma foto se perdeu', 'Ela não estava salva no aparelho', 6000);
  }
  layout();
  await loadFonts().catch(() => {});
  render();
  if (!printer.supported()) flash('alert', 'Navegador sem Bluetooth', 'Abra no Chrome do Android para imprimir', 8000);
}
start();

if ('serviceWorker' in navigator) {
  // When a new version takes over an open page, reload once so it shows the new files.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloaded && !printing) { reloaded = true; location.reload(); }
  });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
    .then(reg => reg.update())
    .catch(() => {});
}
