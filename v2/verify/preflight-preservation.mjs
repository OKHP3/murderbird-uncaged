// Offline source/lock gate; a pass does not claim reconstructed output parity.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const baselineRevision = '754bfe7a28c3898c80e8e108103af47854fa906e';
export const sourcePins = Object.freeze({
  'package.json': [744, '6a67e0414b553df00c27bc10698a355f1fb8510947ede6e26a0367774dd51100'],
  'package-lock.json': [26956, '7216e722542c2f421b75a46f6d0c05f37c5fa2e1da4a3d211e5c457543616935'],
  'scripts/write-release-manifest.mjs': [1303, '71fa0cf3323e92a3a4c3a8f98772d7e44e5c03ff4b743a0f8281e932fcf9c9bb'],
  'public/plates/index.html': [36267, 'dd1c0faf0b2f8778521d1d3f2b2c5a6d67dddbf0ad86ead72a636c5a54fc703f'],
  'v2/verify/preservation-contract.json': [2075, 'a04a9e37e52d6d02de7f9c6de86842cf7594df7b41705836232b35f5ee4e26cd'],
});
export const identity = bytes =>
  [bytes.length, createHash('sha256').update(bytes).digest('hex')];

async function boundedRead(path) {
  assert((await stat(path)).size <= 1_000_000, `Preflight input too large: ${path}`);
  return readFile(path);
}

export async function preflightPreservation(root = '.', { installed = false } = {}) {
  const checks = [];
  async function check(name, fn) {
    try { await fn(); checks.push({ name, status: 'PASS' }); }
    catch (error) { checks.push({ name, status: 'FAIL', error: error.message }); }
  }
  for (const [path, pin] of Object.entries(sourcePins)) {
    await check(path, async () =>
      assert.deepEqual(identity(await boundedRead(resolve(root, path))), pin, `Unapproved bytes: ${path}`));
  }
  if (installed) {
    await check('installed packages match current-main lock', async () => {
      const lock = JSON.parse(await boundedRead(resolve(root, 'package-lock.json')));
      for (const [path, pin] of Object.entries(lock.packages).filter(([path]) => path)) {
        assert(path.startsWith('node_modules/') && !path.split('/').includes('..'), `Unsafe lock path: ${path}`);
        let pkg;
        try { pkg = JSON.parse(await boundedRead(resolve(root, path, 'package.json'))); }
        catch (error) { if (pin.optional && error.code === 'ENOENT') continue; throw error; }
        assert.equal(pkg.version, pin.version, `Installed lock mismatch: ${path}`);
      }
    });
  }
  return {
    status: checks.every(check => check.status === 'PASS') ? 'PASS' : 'FAIL',
    scope: 'pinned current-main source and lock identities only; not reconstructed output preservation',
    baselineRevision,
    reconstruction: 'NOT RUN',
    checks,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  assert(process.argv.slice(2).every(arg => arg === '--installed'), 'Only --installed is supported');
  const result = await preflightPreservation('.', { installed: process.argv.includes('--installed') });
  console.log(JSON.stringify(result, null, 2));
  if (result.status !== 'PASS') process.exitCode = 1;
}
