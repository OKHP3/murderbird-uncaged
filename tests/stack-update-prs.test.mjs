import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyLock, transfer } from '../scripts/propose-stack-updates.mjs';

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

test('an offline npm resolver can stream output and finish successfully', t => {
  const folder = mkdtempSync(join(tmpdir(), 'murderbird-resolve-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  writeFileSync(join(folder, 'package.json'), JSON.stringify({ name: 'offline-fixture', version: '1.0.0', private: true }));
  writeFileSync(join(folder, 'package-lock.json'), JSON.stringify({ name: 'offline-fixture', version: '1.0.0',
    lockfileVersion: 3, requires: true, packages: { '': { name: 'offline-fixture', version: '1.0.0' } } }));
  const script = fileURLToPath(new URL('../scripts/propose-stack-updates.mjs', import.meta.url));
  execFileSync(process.execPath, [script, 'resolve', 'root-lock'], {
    cwd: folder, env: { ...process.env, npm_config_offline: 'true' }, timeout: 20000,
  });
});

test('transfers only the two producer data files across the credential boundary', t => {
  const previous = process.cwd();
  const folder = mkdtempSync(join(tmpdir(), 'murderbird-transfer-'));
  t.after(() => { process.chdir(previous); rmSync(folder, { recursive: true, force: true }); });
  process.chdir(folder);
  mkdirSync('tooling/production-python', { recursive: true });
  const paths = ['tooling/production-python/pyproject.toml', 'tooling/production-python/uv.lock'];
  const contents = ['[project]\n', 'version = 1\n'];
  paths.forEach((path, i) => writeFileSync(path, contents[i]));
  transfer('producer-python', 'bundle.json', 'pack');
  paths.forEach(path => writeFileSync(path, 'old'));
  transfer('producer-python', 'bundle.json', 'restore');
  assert.deepEqual(paths.map(path => readFileSync(path, 'utf8')), contents);
  writeFileSync('bundle.json', JSON.stringify({ '../scripts/test': 'unexpected' }));
  assert.throws(() => transfer('producer-python', 'bundle.json', 'restore'), /Invalid candidate/);
  assert.deepEqual(paths.map(path => readFileSync(path, 'utf8')), contents);
});

test('reports a pending optional project and fails on a partial one', t => {
  const folder = mkdtempSync(join(tmpdir(), 'murderbird-pending-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const bundle = join(folder, 'candidate.json');
  const script = fileURLToPath(new URL('../scripts/propose-stack-updates.mjs', import.meta.url));
  const args = [script, 'resolve', 'native-tools', bundle];
  assert.match(execFileSync(process.execPath, args, { cwd: folder, encoding: 'utf8' }), /Waiting for the maintained project/);
  assert.equal(readFileSync(bundle, 'utf8'), '[]');
  mkdirSync(join(folder, 'tooling/production-native'), { recursive: true });
  assert.notEqual(spawnSync(process.execPath, args, { cwd: folder }).status, 0);
});
