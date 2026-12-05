// Read-only verification of the two historical exhibit rebuilds recorded in #119.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readFile, readdir, realpath } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const revisions = {
  base: 'ff6262f692d6ef6ab32e75af3b11f562e948b7bd',
  candidate: 'c5121c92a022ac3ac5bda74c3d7ee16c9252dedc',
};
const dependencyPins = {
  'package.json': 'c1216ec3b87d07896cb31e59034d648976855ab653dd1c675746cc4be7614fb9',
  'package-lock.json': 'b7fa81cd7a4b43f5d2c9e862098c56874166a0282f59502cd2fbdb5b201ef86e',
};
const archivePin = '96de46fe5e349fae8c0ad92833bfaaf189f1650791e43b7162d1363ec31307d8';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export async function readHistoricalManifests() {
  const bytes = await readFile(new URL('./preservation-literal-comparison.json', import.meta.url));
  assert.equal(digest(bytes), archivePin, 'Historical comparison receipt changed');
  const report = JSON.parse(bytes);
  assert.equal(report.status, 'FAIL');
  assert.equal(report.identical, 167);
  assert.equal(report.total, 169);
  return report.releaseMetadata;
}

async function inventory(root, prefix = '') {
  const files = [];
  for (const entry of await readdir(join(root, prefix), { withFileTypes: true })) {
    const path = prefix + entry.name;
    if (entry.isDirectory()) {
      files.push(...await inventory(root, path + '/'));
      continue;
    }
    assert(entry.isFile(), 'Unexpected non-file output: ' + path);
    const hash = createHash('sha256');
    let bytes = 0;
    for await (const chunk of createReadStream(join(root, path))) {
      hash.update(chunk);
      bytes += chunk.length;
    }
    files.push({ path, bytes, sha256: hash.digest('hex') });
  }
  return files;
}

export async function verifyOutputs(dist, historical, observedDirty) {
  // The original generator includes the real checkout state in its exact bytes.
  const manifest = { ...historical, workingTreeDirty: observedDirty };
  const manifestBytes = Buffer.from(JSON.stringify(manifest, null, 2) + '\n');
  const expected = [...historical.files, {
    path: 'release.json', bytes: manifestBytes.length, sha256: digest(manifestBytes),
  }];
  assert((await lstat(dist)).isDirectory(), 'Expected a real dist directory');
  const actual = await inventory(dist);
  const byPath = (a, b) => a.path.localeCompare(b.path, 'en');
  assert.deepEqual(actual.sort(byPath), expected.sort(byPath), 'Historical build output differs');
  return actual.length;
}

export async function verifyInstalledToolchain(root) {
  for (const [name, expected] of [['vite', '8.3.8'], ['rolldown', '1.2.19']]) {
    const installed = JSON.parse(await readFile(join(root, 'node_modules', name, 'package.json'), 'utf8'));
    assert.equal(installed.version, expected, 'Unexpected installed version of ' + name);
  }
}

export async function verifyCheckout(root, side, historical) {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  assert.equal(await realpath(root), await realpath(git('rev-parse', '--show-toplevel')),
    'Supply the Git worktree root');
  const revision = git('rev-parse', 'HEAD');
  assert.equal(revision, revisions[side], 'Expected the isolated historical ' + side + ' checkout');
  assert.equal(historical.revision, revision, 'Wrong archived manifest');
  for (const [file, pin] of Object.entries(dependencyPins)) {
    assert.equal(digest(await readFile(join(root, file))), pin, 'Historical toolchain differs: ' + file);
  }
  await verifyInstalledToolchain(root);
  const dirty = Boolean(git('status', '--porcelain'));
  return verifyOutputs(join(root, 'dist'), historical, dirty);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const roots = process.argv.slice(2);
  assert.equal(roots.length, 2, 'Usage: node verify-historical-rebuild.mjs BASE_CHECKOUT CANDIDATE_CHECKOUT');
  const manifests = await readHistoricalManifests();
  for (const [index, side] of ['base', 'candidate'].entries()) {
    const count = await verifyCheckout(resolve(roots[index]), side, manifests[side]);
    console.log(side + ' ' + revisions[side] + ': ' + count + ' historical output files verified');
  }
  console.log('Historical literal comparison: FAIL (167/169 identical). Supplied historical output inventories: PASS.');
}
