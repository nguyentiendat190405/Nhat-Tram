// Presentation only. The battle clock owns all phase changes and cleanup;
// no timeout, animationend callback, combat input or focus is owned here.
const sheetId = 'nt-ritual-sheet';
const cueId = 'nt-ritual-cue';
const supported = new Set(['1', '2', '3', 'START']);
let layer = null;
let active = '';

function loadSheet() {
  if (typeof document === 'undefined' || !document.head || document.getElementById(sheetId)) return;
  const sheet = document.createElement('link');
  sheet.id = sheetId;
  sheet.rel = 'stylesheet';
  sheet.href = new URL('./ritual-hud.css', import.meta.url).href;
  document.head.append(sheet);
}
function element() {
  if (typeof document === 'undefined' || !document.body) return null;
  if (layer?.isConnected) return layer;
  loadSheet();
  layer = document.getElementById(cueId);
  if (!layer) {
    layer = document.createElement('div');
    layer.id = cueId;
    layer.hidden = true;
    layer.setAttribute('role', 'status');
    layer.setAttribute('aria-live', 'polite');
    layer.setAttribute('aria-atomic', 'true');
    document.body.append(layer);
  }
  return layer;
}
function show(cue) {
  const value = String(cue);
  if (!supported.has(value)) return;
  const host = element();
  if (!host || (active === value && !host.hidden)) return;
  active = value;
  // Fresh text element starts the next discrete entrance without forcing layout.
  const glyph = document.createElement('span');
  glyph.className = 'nt-ritual-glyph';
  glyph.textContent = value;
  if (value === 'START') glyph.lang = 'en';
  host.dataset.state = value === 'START' ? 'start' : 'count';
  host.replaceChildren(glyph);
  host.hidden = false;
}
function hide() {
  active = '';
  if (!layer) return;
  layer.hidden = true;
  layer.replaceChildren();
  delete layer.dataset.state;
}
loadSheet();
export const RitualHUD = Object.freeze({show, hide});
if (typeof window !== 'undefined') window.NhatTramRitualHUD = RitualHUD;
