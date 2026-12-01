import { ERAS, assertCandidate, assertContract, availability, plainArrow, sha256 } from './state.js';

const $ = id => document.getElementById(id);
const ui = Object.fromEntries(['viewport', 'model-canvas', 'reference-image', 'reference-caption',
  'status', 'model-identity', 'contract-identity', 'era-note', 'era', 'camera', 'lighting',
  'turntable', 'reset', 'retry', 'motion-note', 'render-mode', 'load-progress', 'integrity-details']
  .map(id => [id, $(id)]));
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let identity, contract, engine, error = '', loading = false, generation = 0;
let angle = 0, view = 'canon', running = false, frame = 0, lastFrame = 0, imageGeneration = 0;
let referenceUrl;

async function get(path, type = 'json', signal) {
  const response = await fetch(new URL(path, document.baseURI), { signal, cache: 'no-store' });
  if (!response.ok) throw new Error(`Input request failed (${response.status}).`);
  return response[type]();
}
function state() {
  return availability({ era: ui.era.value, candidate: identity?.candidate,
    loaded: Boolean(engine), error, reducedMotion: motion.matches });
}
function stop() {
  running = false;
  cancelAnimationFrame(frame);
  ui.turntable.setAttribute('aria-pressed', 'false');
  ui.turntable.textContent = 'Start turntable';
}
function draw() {
  if (state().interactive) engine.render({ view, angle, lighting: ui.lighting.value });
}
function sync() {
  const s = state();
  ui['model-canvas'].hidden = !s.interactive;
  ui['reference-image'].hidden = s.interactive;
  ui.viewport.tabIndex = s.interactive ? 0 : -1;
  ui.era.disabled = !identity;
  ui.camera.disabled = ui.lighting.disabled = ui.reset.disabled = !s.interactive;
  ui.turntable.disabled = !s.turntable;
  if (!s.turntable) stop();
  ui.retry.disabled = loading;
  ui.retry.textContent = loading ? 'Loading verified model…' :
    identity && ui.era.value !== identity.candidate.era ? `View ${ERAS[identity.candidate.era]} model` : 'Retry model load';
  ui.status.textContent = s.reason;
  ui['render-mode'].textContent = s.interactive ? '3D / unreviewed' : 'Reference still';
  ui['motion-note'].textContent = motion.matches
    ? 'Reduced motion: automatic turntable is disabled. Fixed camera steps remain available.'
    : 'Turntable starts only on request, pauses when hidden, and is not a fixed-camera comparison.';
  ui['reference-caption'].textContent = s.interactive
    ? `${view === 'turntable' ? `Turntable · ${Math.round(angle)}°` : `${view} camera`} · ${ui.lighting.value} lighting · ${contract.revision}. Native coordinates; no auto-fit.`
    : `${ERAS[ui.era.value]} pinned reference art, contained and unmirrored. Not a v2 model render.`;
  ui['era-note'].textContent = identity
    ? `Supplied model era: ${ERAS[identity.candidate.era]}. Other eras show their pinned reference, not fabricated materials.`
    : 'Model identity has not been verified.';
}
async function showReference() {
  if (!identity) return;
  const ticket = ++imageGeneration, era = ui.era.value;
  const pin = identity.references.find(ref => ref.id === era);
  try {
    const bytes = await get(`./reference/${era}`, 'arrayBuffer');
    if (!pin || bytes.byteLength !== pin.bytes || await sha256(bytes) !== pin.sha256) {
      throw new Error('Reference pin mismatch. No replacement reference is used.');
    }
    if (ticket !== imageGeneration) return;
    const next = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
    ui['reference-image'].src = next;
    ui['reference-image'].alt = `Pinned ${ERAS[era]} reference art; not a model render.`;
    if (referenceUrl) URL.revokeObjectURL(referenceUrl);
    referenceUrl = next;
  } catch (failure) {
    if (ticket !== imageGeneration) return;
    ui['reference-image'].removeAttribute('src');
    ui['reference-image'].alt = 'Pinned reference unavailable. No substitute image was used.';
    ui.status.textContent = `Reference unavailable: ${failure.message}`;
    throw failure;
  }
}
async function loadModel() {
  const ticket = ++generation;
  stop(); engine?.dispose(); engine = null; error = ''; loading = true;
  ui['load-progress'].style.width = '10%';
  sync();
  try {
    const bytes = await get('./data/model.glb', 'arrayBuffer', AbortSignal.timeout(90000));
    if (bytes.byteLength !== identity.candidate.bytes || await sha256(bytes) !== identity.candidate.sha256) {
      throw new Error('Model identity mismatch. No replacement model was loaded.');
    }
    ui['load-progress'].style.width = '70%';
    const { createScene } = await import('./scene.js');
    const loaded = await createScene(ui['model-canvas'], bytes, contract, () => {
      if (ticket !== generation) return;
      error = 'WebGL context was lost. Retry to restore the verified model.';
      stop(); sync();
    });
    if (ticket !== generation) { loaded.dispose(); return; }
    engine = loaded;
    ui['load-progress'].style.width = '100%';
    loading = false; sync(); draw();
  } catch (failure) {
    if (ticket !== generation) return;
    error = failure.message || String(failure);
    loading = false;
    ui['load-progress'].style.width = '0%';
    sync();
  }
}
function selectCamera() {
  stop();
  if (ui.camera.value.startsWith('angle:')) {
    angle = Number(ui.camera.value.slice(6)); view = 'turntable';
  } else view = ui.camera.value;
  draw(); sync();
}
ui.camera.addEventListener('change', selectCamera);
ui.lighting.addEventListener('change', () => { draw(); sync(); });
ui.era.addEventListener('change', async () => {
  stop();
  history.replaceState(null, '', `#${ui.era.value}`);
  sync(); draw();
  try { await showReference(); } catch { /* Explicit failure remains visible. */ }
});
ui.reset.addEventListener('click', () => {
  stop(); view = 'canon'; angle = 0; ui.camera.value = 'canon'; draw(); sync();
});
ui.turntable.addEventListener('click', () => {
  if (running) { stop(); return; }
  if (!state().turntable) return;
  angle = view === 'turntable' ? angle : contract.heroes[view].azimuth;
  view = 'turntable'; ui.camera.value = 'interactive'; running = true; lastFrame = 0;
  ui.turntable.setAttribute('aria-pressed', 'true'); ui.turntable.textContent = 'Pause turntable';
  const tick = time => {
    if (!running) return;
    if (lastFrame) angle = ((angle + Math.min(time - lastFrame, 100) * 0.012 + 180) % 360) - 180;
    lastFrame = time; draw();
    // Do not announce live angles every frame or rebuild lights faster than 24fps.
    frame = requestAnimationFrame(next => {
      if (next - time < 1000 / 24) frame = requestAnimationFrame(tick);
      else tick(next);
    });
  };
  frame = requestAnimationFrame(tick);
});
ui.viewport.setAttribute('aria-describedby', 'viewer-help');
ui.viewport.addEventListener('keydown', event => {
  const delta = plainArrow(event, document.activeElement === ui.viewport && event.target === ui.viewport);
  if (!delta || !state().interactive) return;
  event.preventDefault(); stop();
  angle = view === 'turntable' ? angle : contract.heroes[view].azimuth;
  angle = ((Math.round(angle / 45) * 45 + delta + 180) % 360 + 360) % 360 - 180;
  view = 'turntable'; ui.camera.value = `angle:${angle}`; draw(); sync();
});
ui.retry.addEventListener('click', () => {
  if (!identity || !contract) { location.reload(); return; }
  ui.era.value = identity.candidate.era;
  history.replaceState(null, '', `#${ui.era.value}`);
  showReference().catch(() => {});
  loadModel();
});
motion.addEventListener('change', () => { stop(); sync(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
window.addEventListener('pagehide', event => { stop(); if (!event.persisted) engine?.dispose(); });
async function boot() {
  sync();
  try {
    identity = await get('./data/identity.json');
    assertCandidate(identity.candidate);
    const raw = await get('./data/contract.json', 'arrayBuffer');
    if (await sha256(raw) !== identity.cameraContractSha256) throw new Error('Camera contract identity mismatch.');
    contract = assertContract(JSON.parse(new TextDecoder().decode(raw)));
    const requestedEra = location.hash.slice(1);
    ui.era.value = Object.hasOwn(ERAS, requestedEra) ? requestedEra : identity.candidate.era;
    const baseline = identity.candidate.id === 'first-choice-baseline';
    ui['model-identity'].textContent = baseline ? 'First Choice baseline — NOT a v2 candidate' : `${identity.candidate.label} — UNREVIEWED`;
    ui['contract-identity'].textContent = `${contract.revision} · likeness NOT ACCEPTED`;
    ui['integrity-details'].textContent = JSON.stringify(identity, null, 2);
    for (const a of contract.turntable.azimuths) ui.camera.add(new Option(`Turntable · ${a}°`, `angle:${a}`));
    ui.camera.add(new Option('Interactive turntable', 'interactive', false, false));
    ui.camera.lastElementChild.disabled = true;
    await showReference();
    await loadModel();
  } catch (failure) {
    error = `Viewer inputs unavailable: ${failure.message}`;
    sync(); ui.status.textContent = error;
  }
}
boot();
