// Contract coverage of the HUD independently of the WebGL stage or battle clock.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
class Element {
  constructor(tagName) {
    Object.assign(this, { tagName, children: [], dataset: {}, attributes: {}, isConnected: false, hidden: false });
  }
  append(...children) {
    this.children.push(...children);
    for (const child of children) child.isConnected = this.isConnected;
  }
  replaceChildren(...children) {
    for (const child of this.children) child.isConnected = false;
    this.children = [];
    this.append(...children);
  }
  setAttribute(k, v) { this.attributes[k] = v; }
  find(id) { if (this.id === id) return this; for (const c of this.children) { const found = c.find(id); if (found) return found; } }
}
const head = new Element('head'), body = new Element('body');
head.isConnected = body.isConnected = true;
globalThis.document = {head, body, createElement: tag => new Element(tag), getElementById: id => head.find(id) ?? body.find(id)};
globalThis.window = {};
const {RitualHUD} = await import('./dist/ritual-hud.mjs');
assert.equal(RitualHUD, window.NhatTramRitualHUD);
assert.equal(head.children.length, 1);
assert.equal(head.children[0].rel, 'stylesheet');
assert.equal(head.children[0].href, new URL('./dist/ritual-hud.css', import.meta.url).href);
assert.equal(body.children.length, 0);
RitualHUD.hide();
RitualHUD.show('not a valid cue');
assert.equal(body.children.length, 0);
for (let run=0;run<50;run++) {
  for (const token of [1,2,3,'START']) {
    RitualHUD.show(token);
    const host = body.find('nt-ritual-cue');
    const glyph = host.children[0];
    assert.equal(body.children.length, 1);
    assert.equal(host.children.length, 1);
    assert.equal(host.hidden, false);
    assert.equal(host.attributes.role, 'status');
    assert.equal(host.attributes['aria-atomic'], 'true');
    assert.equal(glyph.textContent, String(token));
    assert.equal(host.dataset.state, token==='START'?'start':'count');
    if(token==='START') assert.equal(glyph.lang, 'en');
    RitualHUD.show(token);
    RitualHUD.show('bogus');
    assert.equal(host.children[0], glyph);
  }
  RitualHUD.hide(); RitualHUD.hide();
  assert.equal(body.children[0].hidden, true);
  assert.equal(body.children[0].dataset.state, undefined);
  assert.equal(body.children[0].children.length, 0);
}
assert.equal(head.children.length, 1);
const css = await readFile(new URL('./dist/ritual-hud.css', import.meta.url), 'utf8');
assert.match(css,/pointer-events:\s*none/);
assert.match(css,/prefers-reduced-motion:\s*reduce/);
assert.match(css, /\[hidden\][^}]*display:\s*none/);
console.log('Ritual HUD passed: 50 countdowns, 200 discrete cues, replay, repeated show/hide, invalid cues, accessibility attrs, single CSS load, input pass-through and reduced-motion rules.');
