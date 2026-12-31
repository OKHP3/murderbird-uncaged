import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../public/plates/index.html', import.meta.url), 'utf8');
const page = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
const handler = page.match(/stage\.addEventListener\("keydown", function \(ev\) \{[\s\S]*?\n  \}\);/)?.[0];

function keyboard() {
  let keydown;
  const stage = {addEventListener(type, fn) { assert.equal(type, 'keydown'); keydown = fn; }};
  const context = {stage, document: {activeElement: stage}, view: {tx: 0, ty: 0}, lastTouch: 0, performance: {now: () => 123}};
  assert.ok(handler, 'keyboard listener is owned by the viewer, not the window');
  vm.runInNewContext(handler, context);
  return {
    context,
    press(key, extra = {}) {
      const ev = {key, target: stage, prevented: false, preventDefault() { this.prevented = true; }, ...extra};
      keydown(ev);
      return ev;
    },
  };
}

test('focused viewer pans by the existing quarter-step and clamps at both bounds', () => {
  const {context: c, press} = keyboard();
  for (const [key, axis, direction] of [
    ['ArrowLeft', 'tx', -1], ['ArrowRight', 'tx', 1],
    ['ArrowUp', 'ty', -1], ['ArrowDown', 'ty', 1],
  ]) {
    c.view.tx = c.view.ty = 0;
    assert.equal(press(key).prevented, true);
    assert.equal(c.view[axis], direction * 0.25);
    for (let i = 0; i < 10; i++) press(key);
    assert.equal(c.view[axis], direction);
  }
  assert.equal(c.lastTouch, 123);
});

test('arrows outside viewer focus or from descendants retain browser defaults', () => {
  const {context: c, press} = keyboard();
  c.document.activeElement = {};
  assert.equal(press('ArrowDown').prevented, false);
  c.document.activeElement = c.stage;
  assert.equal(press('ArrowDown', {target: {}}).prevented, false);
  assert.deepEqual(c.view, {tx: 0, ty: 0});
  assert.equal(c.lastTouch, 0);
});

test('modifiers, composition, handled events and Tab never pan or prevent defaults', () => {
  const {context: c, press} = keyboard();
  for (const flag of ['altKey', 'ctrlKey', 'metaKey', 'shiftKey', 'isComposing', 'defaultPrevented']) {
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) {
      assert.equal(press(key, {[flag]: true}).prevented, false, `${flag} ${key}`);
    }
  }
  for (const key of ['Tab', 'Enter', ' ', 'Escape']) assert.equal(press(key).prevented, false);
  assert.equal(press('Tab', {shiftKey: true}).prevented, false);
  assert.deepEqual(c.view, {tx: 0, ty: 0});
  assert.equal(c.lastTouch, 0);
});

test('viewer has a focus ring and instructions, and only becomes tabbable after WebGL starts', () => {
  assert.match(html, /#stage:focus-visible, #placard:focus-visible\s*\{[^}]*outline:\s*3px solid/);
  assert.match(html, /<aside id="placard" tabindex="0" aria-label="Exhibit notes and controls">/);
  assert.match(html, /<main id="stage"[^>]*aria-describedby="plate-controls"/);
  assert.doesNotMatch(html.match(/<main id="stage"[^>]*>/)[0], /tabindex/);
  assert.match(html, /id="plate-controls">[^<]*arrow keys[^<]*Shift\+Tab/);
  assert.match(html, /#plate-controls\s*\{\s*display:\s*block/);
  assert.match(page, /catch \(e\) \{ stillPlates\(\); return; \}\s*stage\.setAttribute\("tabindex", "0"\)/);
  assert.doesNotMatch(page, /window\.addEventListener\("keydown"/);
});

test('forced-colors keeps focus indicators and selected states distinct without color alone', () => {
  const forcedColors = html.match(/@media\s*\(forced-colors:\s*active\)\s*\{([\s\S]*?)\n\}/)?.[1];
  assert.ok(forcedColors, 'forced-colors rules are present');
  assert.match(forcedColors, /#stage:focus-visible,\s*#placard:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight/s);
  assert.match(forcedColors, /\.eras button:focus-visible,\s*\.tools button:focus-visible,\s*\.links a:focus-visible\s*\{[^}]*outline:\s*3px solid Highlight/s);
  assert.match(forcedColors, /\.eras button\[aria-pressed="true"\],\s*\.tools button\[aria-pressed="true"\]\s*\{[^}]*border:\s*3px double ButtonText/s);
  assert.match(forcedColors, /\.eras button\[aria-pressed="true"\],\s*\.tools button\[aria-pressed="true"\]\s*\{[^}]*box-shadow:\s*none/s);
});

test('every exhibit note stays available in the stacked layout that phones and browser zoom use', () => {
  const stacked = html.match(/@media\s*\(max-aspect-ratio:\s*1\/1\),\s*\(max-width:\s*760px\)\s*\{([\s\S]*?)\n\}/)?.[1];
  assert.ok(stacked, 'stacked layout rules are present');
  assert.doesNotMatch(stacked, /display:\s*none|visibility:\s*hidden/);
  assert.equal((html.match(/<p class="method[^>]*>/g) || []).length, 3);
  assert.match(html, /<p class="method">Each era answers the only way it can/);
});

test('forced WebGL failure skips camera focus and describes only available controls', () => {
  const elements = new Map();
  function get(id) {
    if (!elements.has(id)) elements.set(id, {
      style: {}, attributes: {}, classList: {add() {}, remove() {}},
      setAttribute(name, value) { this.attributes[name] = value; },
      addEventListener() {},
    });
    return elements.get(id);
  }
  const context = {
    THREE: {WebGLRenderer: function () { throw new Error('forced no WebGL'); }},
    document: {getElementById: get, querySelectorAll: () => []},
    window: {matchMedia: () => ({matches: false}), addEventListener() {}},
    location: {hash: '#advanced'}, history: {replaceState() {}},
  };
  vm.runInNewContext(page, context);
  assert.equal(get('stage').attributes.tabindex, undefined);
  assert.equal(get('gl').style.display, 'none');
  assert.equal(get('still-front').src, 'img/builder-front.webp');
  assert.match(get('plate-controls').textContent, /era buttons.*Play theme/);
  assert.doesNotMatch(get('plate-controls').textContent, /arrow|drag|tap|Shift\+Tab/i);
  for (const id of ['depthBtn', 'restBtn', 'provokeBtn']) assert.equal(get(id).disabled, true);
});
