import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { assertCandidate, assertContract, availability, cameraPosition, plainArrow } from './state.js';

const candidate = JSON.parse(await readFile(new URL('../compare/candidate.json', import.meta.url)));
const contract = JSON.parse(await readFile(new URL('../compare/contract.json', import.meta.url)));
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');

test('consumes the frozen baseline and fixed camera contracts without editing them', () => {
  assert.equal(assertCandidate(candidate), candidate);
  assert.equal(assertContract(contract), contract);
  assert.deepEqual(cameraPosition({target:[1,2,3],distance:4,elevation:0,azimuth:0}),[1,2,7]);
  assert.equal(contract.revision, 'w2-cameras-1');
});
test('does not accept unsupported model identity or escaping paths', () => {
  for (const changes of [{era:'advanced'}, {path:'../secret.glb'}, {path:'C:\\..\\secret.glb'},
    {sha256:'unknown'}, {bytes:0}, {transform:'normalize'}, {schemaVersion:2}, {label:''}]) {
    assert.throws(() => assertCandidate({...candidate,...changes}));
  }
});
test('missing/invalid camera inputs fail explicitly rather than auto-fit', () => {
  assert.throws(() => assertContract({}));
  assert.throws(() => assertContract({...contract,turntable:{...contract.turntable,azimuths:[]}}));
  assert.throws(() => assertContract({...contract,projection:{...contract.projection,near:0}}));
});
test('other eras are truthful still references, not fabricated material changes', () => {
  const a = availability({era:'maker', candidate, loaded:true});
  assert.equal(a.interactive, false);
  assert.equal(a.turntable, false);
  assert.match(a.reason, /Maker still reference.*Advanced.*no Maker model/);
});
test('load failure retains its explicit fallback error', () => {
  const a = availability({era:'builder',candidate,loaded:true,error:'Model identity mismatch.'});
  assert.equal(a.interactive,false);
  assert.match(a.reason,/Model identity mismatch/);
});
test('reduced motion disables automatic movement, not fixed inspection', () => {
  const a = availability({era:'builder',candidate,loaded:true,reducedMotion:true});
  assert.equal(a.interactive,true);
  assert.equal(a.turntable,false);
});
test('plain arrows are scoped to viewer focus and never consume shortcuts or Tab', () => {
  assert.equal(plainArrow({key:'ArrowRight'},true),45);
  assert.equal(plainArrow({key:'ArrowLeft'},true),-45);
  assert.equal(plainArrow({key:'ArrowRight'},false),0);
  for(const flag of ['altKey','ctrlKey','metaKey','shiftKey','isComposing','defaultPrevented']) {
    assert.equal(plainArrow({key:'ArrowDown',[flag]:true},true),0);
  }
  assert.equal(plainArrow({key:'Tab'},true),0);
});
test('fallback is present without JavaScript, controls are labeled and identities visible', () => {
  assert.match(html, /id="reference-image" src="\.\/reference\/builder"/);
  assert.match(html, /NOT A V2 CANDIDATE/);
  assert.match(html, /role="status" aria-live="polite"/);
  for (const id of ['era','camera','lighting']) assert.match(html,new RegExp(`for="${id}"`));
  assert.match(main, /cameraContractSha256/);
  assert.match(main, /bytes\.byteLength !== identity\.candidate\.bytes/);
  assert.doesNotMatch(main, /from ['"].*(?:\/src\/main|public\/plates|\/atelier\/)/);
});
