import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { evaluatePreservation } from './check-preservation.mjs';

const contract = JSON.parse(await readFile(new URL('./preservation-contract.json', import.meta.url)));
function fixture() {
  const plate = contract.exceptions['plates/index.html'];
  const same = { bytes: 5, sha256: '0'.repeat(64) };
  const report = {
    status: 'FAIL',
    files: [
      { path: 'stable.js', base: same, candidate: { ...same }, status: 'IDENTICAL' },
      { path: 'plates/index.html', base: same,
        candidate: { bytes: plate.bytes, sha256: plate.sha256 }, status: 'DIFFERENT' },
      { path: 'release.json', base: same, candidate: { bytes: 6, sha256: '1'.repeat(64) }, status: 'DIFFERENT' },
    ],
    releaseMetadata: {},
  };
  for (const side of ['base', 'candidate']) {
    report.releaseMetadata[side] = {
      revision: side === 'base' ? contract.canonicalRevision : '2'.repeat(40),
      workingTreeDirty: true, repository: 'test-repo', status: 'frozen',
      files: report.files.filter(f => f.path !== 'release.json').map(f => ({ path: f.path, ...f[side] })),
    };
  }
  const observed = {
    canonicalDependencyFiles: true, lockedInstalledPackages: true, canonicalMatchesAudit: true,
    vite: '8.3.8', plateSource: { bytes: plate.bytes, sha256: plate.sha256 },
    ...Object.fromEntries(['base', 'candidate'].map(side => [side, {
      revision: report.releaseMetadata[side].revision, workingTreeDirty: true,
    }])),
  };
  return { report, observed };
}
function evaluate(f) { return evaluatePreservation(f.report, contract, f.observed); }
test('approved contract passes while preserving literal failure and the original evidence', () => {
  const f = fixture(), before = JSON.stringify(f);
  const result = evaluate(f);
  assert.equal(result.status, 'PASS');
  assert.equal(result.literalStatus, 'FAIL');
  assert.equal(result.remainingLiteralDifferences.length, 2);
  assert.equal(JSON.stringify(f), before);
});
for (const [name, mutate] of [
  ['unapproved stable payload', f => { f.report.files[0].candidate.sha256 = '3'.repeat(64); }],
  ['future plate drift', f => { f.report.files[1].candidate.bytes++; }],
  ['unapproved plate source', f => { f.observed.plateSource.bytes++; }],
  ['added path', f => { f.report.files.push({ path: 'extra', base: null, candidate: {}, status: 'ADDED' }); }],
  ['missing path', f => { f.report.files[0].candidate = null; }],
  ['duplicate path', f => { f.report.files.push(f.report.files[0]); }],
  ['old revision stamping', f => { f.report.releaseMetadata.candidate.revision = contract.canonicalRevision; }],
  ['false clean state', f => { f.report.releaseMetadata.candidate.workingTreeDirty = false; }],
  ['omitted manifest entry', f => { f.report.releaseMetadata.candidate.files.pop(); }],
  ['forged manifest hash', f => { f.report.releaseMetadata.candidate.files[0].sha256 = '4'.repeat(64); }],
  ['changed release status', f => { f.report.releaseMetadata.candidate.status = 'approved'; }],
  ['new metadata field', f => { f.report.releaseMetadata.candidate.hidden = true; }],
  ['noncanonical toolchain', f => { f.observed.vite = '8.4.0'; }],
  ['unlocked installed dependency', f => { f.observed.lockedInstalledPackages = false; }],
  ['wrong reconstructed baseline', f => { f.observed.canonicalMatchesAudit = false; }],
  ['hidden literal failure', f => { f.report.status = 'PASS'; }],
]) {
  test(`contract rejects ${name}`, () => {
    const f = fixture(); mutate(f);
    assert.equal(evaluate(f).status, 'FAIL');
  });
}
