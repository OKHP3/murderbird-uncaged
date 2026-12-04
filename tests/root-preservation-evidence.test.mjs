import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';

function readReport(name) {
  const url = new URL(`../v2/verify/${name}.json`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
}

const report = readReport('preservation-literal-comparison');
const firstComparison = readReport('root-output-comparison');

// These digests identify the two release.json files emitted by the historical builds.
const manifestDigests = {
  base: 'c4914c2df54c14859881fe6162f5896777092a531e7d43875e0d9584df616e3e',
  candidate: 'ddf2ab12461e242bf6dcd6c6c30d67b3786daaf869e03c7515be2ceba87dd5a0',
};

test('the archived comparison accounts for every file in both pinned builds', () => {
  assert.deepEqual(report.releaseMetadata.base, firstComparison.releaseMetadata.base);
  for (const [side, expectedDigest] of Object.entries(manifestDigests)) {
    const manifest = report.releaseMetadata[side];
    const bytes = Buffer.from(JSON.stringify(manifest, null, 2) + '\n');
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    assert.equal(sha256, expectedDigest, side);

    // release.json inventories the payload but cannot contain its own digest.
    const inventory = [...manifest.files, { path: 'release.json', bytes: bytes.length, sha256 }];
    const byPath = new Map(inventory.map(({ path, ...identity }) => [path, identity]));
    assert.equal(byPath.size, 169);
    assert.deepEqual(report.files.map(row => row.path), [...byPath.keys()].sort());
    for (const row of report.files) {
      assert.deepEqual(row[side], byPath.get(row.path), `${side} ${row.path}`);
    }
  }
});

test('the literal result counts the plate and release manifest as differences', () => {
  const differences = [];
  for (const row of report.files) {
    const matches = row.base.sha256 === row.candidate.sha256 && row.base.bytes === row.candidate.bytes;
    assert.equal(row.status, matches ? 'IDENTICAL' : 'DIFFERENT', row.path);
    if (!matches) differences.push(row.path);
  }
  assert.deepEqual(differences, ['plates/index.html', 'release.json']);
  assert.equal(report.total, report.files.length);
  assert.equal(report.identical, report.total - differences.length);
  assert.equal(report.identical, 167);
  assert.equal(report.status, 'FAIL');
});
