// Bounded, offline merge gate. No LFS hydration, builds, Git history or browser.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export const canonicalRevision = 'ff6262f692d6ef6ab32e75af3b11f562e948b7bd';
// Dependency/generator identities from the canonical Git blobs; contract from
// the retained owner-approved preservation resolution. Changes need new approval.
export const sourcePins = Object.freeze({
  'package.json': [710, 'c1216ec3b87d07896cb31e59034d648976855ab653dd1c675746cc4be7614fb9'],
  'package-lock.json': [29085, 'b7fa81cd7a4b43f5d2c9e862098c56874166a0282f59502cd2fbdb5b201ef86e'],
  'scripts/write-release-manifest.mjs': [1280, '9590e17494ad3b9e42391e057397682ee12b5796ce5b8187ed45f218fd4a9b0d'],
  'public/plates/index.html': [36243, '35c99dc41514dc6a58fcd196bda0a6bf2ce0bdf0575d890f3e898e6048567a93'],
  'v2/verify/preservation-contract.json': [2118, '47cedbb0581ad77ddca8ec0eab08d478bef287481c156ef3cb05ce921a95067b'],
});
export const identity = bytes => [bytes.length, createHash('sha256').update(bytes).digest('hex')];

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
    await check('installed packages match canonical lock', async () => {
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
    scope: 'source identities only; not reconstructed output preservation',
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
