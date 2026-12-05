import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyLock } from '../scripts/propose-stack-updates.mjs';

const lock = (direct, helper, extra = {}) => ({
  lockfileVersion: 3, packages: {
    'node_modules/vite': { version: direct }, 'node_modules/picocolors': { version: helper }, ...extra,
  },
});
const manifest = { devDependencies: { vite: '8.4.0' } };
const before = lock('8.4.0', '1.1.1');

test('routes only the root terminal helper patch to the narrowly scoped merge policy', () => {
  const after = lock('8.4.0', '1.1.2');
  assert.equal(classifyLock('root-lock', before, after, manifest), 'terminal-helper-patch');
  assert.equal(classifyLock('study-lock', before, after, manifest), 'study-lock');
  assert.equal(classifyLock('root-lock', before, lock('8.4.0', '2.0.0'), manifest), 'root-lock');
  assert.equal(classifyLock('root-lock', before, lock('8.4.0', '1.1.2', { 'node_modules/x': { version: '2.0.0' } }), manifest), 'root-lock');
});

test('rejects direct changes and new prerelease resolutions', () => {
  assert.throws(() => classifyLock('root-lock', before, lock('8.4.1', '1.1.1'), manifest), /direct version/);
  assert.throws(() => classifyLock('root-lock', before, lock('8.4.0', '1.2.0-rc.1'), manifest), /stable channel/);
});
