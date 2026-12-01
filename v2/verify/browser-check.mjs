// Dependency-free CDP checks against the built baseline, never the missing candidate.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const output = new URL('./outputs/', import.meta.url);
await mkdir(output, { recursive: true });
const target = await (await fetch('http://127.0.0.1:9227/json/new?about:blank', { method: 'PUT' })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(resolve => ws.addEventListener('open', resolve, { once: true }));
let sequence = 0;
const pending = new Map(), results = [], exceptions = [];
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) {
    const p = pending.get(m.id); if (!p) return;
    pending.delete(m.id); clearTimeout(p.timer);
    m.error ? p.reject(Error(JSON.stringify(m.error))) : p.resolve(m.result);
  }
  if (m.method === 'Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails);
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence, timer = setTimeout(() => { pending.delete(id); reject(Error(method)); }, 30000);
  pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params }));
});
const ev = async expression => {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
};
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const wait = async expression => {
  for (let i = 0; i < 120; i++) { if (await ev(expression)) return; await delay(250); }
  throw Error(`Timed out: ${expression}; ${await ev('document.getElementById("status")?.textContent')}`);
};
const check = async (name, action) => {
  try { const detail = await action(); results.push({ name, status: 'PASS', detail }); }
  catch (error) { results.push({ name, status: 'FAIL', error: String(error) }); }
};
const select = (id, value) => ev(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change'));})()`);
const key = async (key, modifiers = 0) => {
  const code = { Tab: 9, ArrowRight: 39, ArrowDown: 40 }[key];
  for (const type of ['rawKeyDown', 'keyUp']) await send('Input.dispatchKeyEvent',
    { type, key, code: key, modifiers, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code });
};
const click = id => ev(`document.getElementById('${id}').click()`);
const interactive = `document.getElementById('model-canvas')?.hidden === false`;
const still = `document.getElementById('status')?.textContent.includes('Still reference only')`;
const shot = async name => {
  const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 65 });
  if (name) await writeFile(new URL(`${name}.jpg`, output), Buffer.from(data, 'base64'));
  return data;
};
let renderer, identity, browser, gpu;
try {
  browser = await send('Browser.getVersion');
  await send('Page.enable'); await send('Runtime.enable'); await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  const started = performance.now();
  await send('Page.navigate', { url: 'http://127.0.0.1:3002/v2/' }); await send('Page.bringToFront');
  await wait(interactive);
  identity = await ev(`JSON.parse(document.getElementById('integrity-details').textContent)`);
  renderer = await ev(`(()=>{const g=document.getElementById('model-canvas').getContext('webgl2');const e=g.getExtension('WEBGL_debug_renderer_info');return {version:g.getParameter(g.VERSION),vendor:e&&g.getParameter(e.UNMASKED_VENDOR_WEBGL),renderer:e&&g.getParameter(e.UNMASKED_RENDERER_WEBGL)}})()`);
  results.push({ name: 'Baseline loads, not candidate', status: 'PASS',
    detail: { observedReadyMs: performance.now() - started, candidateId: identity.candidate.id } });
  await check('Focused arrows, modifiers and Tab exits', async () => {
    await ev(`document.getElementById('viewport').focus()`); await key('ArrowRight');
    const value = await ev(`document.getElementById('camera').value`);
    assert.match(value, /^angle:/);
    assert.equal(await ev(`getComputedStyle(document.getElementById('viewport')).outlineWidth`), '3px');
    for (const mod of [1, 2, 4, 8]) await key('ArrowRight', mod);
    assert.equal(await ev(`document.getElementById('camera').value`), value);
    await key('Tab'); assert.notEqual(await ev('document.activeElement.id'), 'viewport');
    await key('Tab', 8); assert.equal(await ev('document.activeElement.id'), 'viewport');
    await key('Tab', 8); assert.notEqual(await ev('document.activeElement.id'), 'viewport');
  });
  await check('Responsive layouts', async () => {
    const layouts = [];
    for (const [width, height] of [[1280,800],[320,640],[390,844],[844,390]]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await delay(150);
      assert.equal(await ev('document.documentElement.scrollWidth > innerWidth'), false);
      await shot(`baseline-${width}`);
      layouts.push({ width, height, horizontalOverflow: false });
    }
    return layouts;
  });
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await check('Lighting, turntable and reset', async () => {
    await select('camera', 'canon'); const before = await shot();
    await select('lighting', 'exhibit'); assert.notEqual(await shot(), before);
    await click('turntable'); assert.equal(await ev(`document.getElementById('turntable').getAttribute('aria-pressed')`), 'true');
    const rotating = await shot(); await delay(400); assert.notEqual(await shot(), rotating);
    // Wall-clock animation callback intervals, not GPU timings or physical-device benchmarks.
    const intervals = await ev(`new Promise(resolve=>{let start,previous;const values=[];function tick(t){start??=t;if(previous)values.push(t-previous);previous=t;if(t-start<2000)requestAnimationFrame(tick);else resolve(values)}requestAnimationFrame(tick)})`);
    await click('turntable'); await click('reset');
    assert.equal(await ev(`document.getElementById('camera').value`), 'canon');
    intervals.sort((a,b) => a-b);
    return { observation: '2-second RAF intervals during baseline turntable; includes idle callbacks; not GPU frame time',
      samples: intervals.length, medianMs: intervals[Math.floor(intervals.length/2)],
      p95Ms: intervals[Math.floor(intervals.length*0.95)], maxMs: Math.max(...intervals) };
  });
  await check('Era selection truthfully falls back', async () => {
    for (const era of ['maker', 'mechanic']) {
      await select('era', era);
      await wait(`document.getElementById('reference-image').alt.toLowerCase().includes('${era}')`);
      assert.equal(await ev(`document.getElementById('model-canvas').hidden`), true);
      assert.equal(await ev(`document.getElementById('viewport').tabIndex`), -1);
      assert.match(await ev(`document.getElementById('status').textContent`), /no .* model is supplied/);
    }
    await select('era', 'builder'); await wait(interactive);
    return 'Maker/Mechanic reference art only; no three-era candidate integration claimed';
  });
  await check('Reduced motion keeps fixed controls', async () => {
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await wait(`document.getElementById('turntable').disabled`);
    assert.equal(await ev(`document.getElementById('camera').disabled`), false);
  });
  await check('Accessibility tree has labelled controls and status', async () => {
    await send('Accessibility.enable');
    const { nodes } = await send('Accessibility.getFullAXTree');
    const roles = nodes.filter(n => !n.ignored).map(n => ({ role: n.role?.value, name: n.name?.value }));
    assert(roles.some(n => n.role === 'main'));
    for (const label of ['Era', 'Camera', 'Lighting']) assert(roles.some(n => n.role === 'combobox' && n.name.startsWith(label)));
    assert(roles.some(n => n.role === 'status'));
    return 'Chromium accessibility tree only, not a screen reader or WCAG audit';
  });
  await check('Failed model load and retry recovery', async () => {
    await send('Network.setBlockedURLs', { urls: ['*/data/model.glb'] });
    await click('retry'); await wait(still);
    assert.equal(await ev(`document.getElementById('reference-image').hidden`), false);
    assert.equal(await ev(`document.getElementById('viewport').tabIndex`), -1);
    await send('Network.setBlockedURLs', { urls: [] });
    await click('retry'); await wait(interactive);
  });
  await check('WebGL unavailable keeps era references usable', async () => {
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:original.call(this,t,...a)}` });
    await send('Page.navigate', { url: 'http://127.0.0.1:3002/v2/' }); await wait(still);
    assert.equal(await ev(`document.getElementById('reference-image').hidden`), false);
    assert.equal(await ev(`document.getElementById('viewport').tabIndex`), -1);
    assert.equal(await ev(`document.getElementById('lighting').disabled`), true);
    await select('era', 'maker'); await wait(`document.getElementById('reference-image').alt.includes('Maker')`);
    await shot('baseline-no-webgl');
  });
  gpu = (await send('SystemInfo.getInfo').catch(() => null))?.gpu;
} catch (error) {
  results.push({ name: 'Browser runner', status: 'FAIL', error: String(error) });
} finally {
  const report = { status: results.some(r => r.status === 'FAIL') || exceptions.length ? 'FAIL' : 'PASS',
    scope: 'Built First Choice baseline only. Candidate GLBs absent.',
    browser, device: 'Linux x86_64 container; emulated viewports, not ASUS or physical mobile',
    rendering: 'ANGLE/SwiftShader explicitly requested; see observed renderer', renderer, gpu, identity, results, exceptions };
  await writeFile(new URL('./browser-results.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
  await send('Page.close'); ws.close();
  if (report.status !== 'PASS') process.exitCode = 1;
}
