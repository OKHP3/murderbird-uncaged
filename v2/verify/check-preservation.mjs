import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// This evaluates explicit exceptions; it never rewrites the literal report.
export function evaluatePreservation(report, contract, observed) {
  const checks = [];
  function check(name, fn) {
    try { fn(); checks.push({ name, status: 'PASS' }); }
    catch (error) { checks.push({ name, status: 'FAIL', error: error.message }); }
  }
  check('explicit owner approval', () => assert.equal(contract.approval.status, 'OWNER_APPROVED'));
  check('canonical dependency files and installed toolchain', () => {
    assert.equal(observed.canonicalDependencyFiles, true);
    assert.equal(observed.lockedInstalledPackages, true);
    assert.equal(observed.vite, contract.toolchain.vite);
  });
  check('canonical reconstruction matches original audited output', () =>
    assert.equal(observed.canonicalMatchesAudit, true));
  const paths = report.files.map(f => f.path);
  check('no duplicate, missing or added paths', () => {
    assert.equal(new Set(paths).size, paths.length);
    assert(report.files.every(f => f.base && f.candidate));
  });
  check('all non-exempt bytes preserved', () => {
    for (const f of report.files.filter(f => !(f.path in contract.exceptions))) {
      assert(f.base && f.candidate, f.path);
      assert.deepEqual(f.candidate, f.base, f.path);
      assert.equal(f.status, 'IDENTICAL', f.path);
    }
  });
  check('keyboard exception limited to approved plate identity', () => {
    const plate = report.files.find(f => f.path === 'plates/index.html');
    const { bytes, sha256 } = contract.exceptions['plates/index.html'];
    assert.deepEqual(plate?.candidate, { bytes, sha256 });
    assert.deepEqual(observed.plateSource, { bytes, sha256 });
  });
  for (const side of ['base', 'candidate']) {
    check(`${side} release metadata is truthful and complete`, () => {
      const metadata = report.releaseMetadata[side];
      assert.equal(metadata.revision, observed[side].revision);
      assert.equal(metadata.workingTreeDirty, observed[side].workingTreeDirty);
      assert.equal(typeof metadata.workingTreeDirty, 'boolean');
      assert.deepEqual(Object.keys(metadata).sort(),
        ['revision', 'workingTreeDirty', 'repository', 'status', 'files'].sort());
      assert.equal(report.files.filter(f => f.path === 'release.json').length, 1);
      const actual = report.files.filter(f => f.path !== 'release.json' && f[side])
        .map(f => ({ path: f.path, ...f[side] })).sort((a, b) => a.path.localeCompare(b.path, 'en'));
      const declared = [...metadata.files].sort((a, b) => a.path.localeCompare(b.path, 'en'));
      assert.deepEqual(declared, actual);
    });
  }
  check('release identity fields unchanged', () => {
    for (const key of contract.exceptions['release.json'].unchangedFields) {
      assert.equal(report.releaseMetadata.candidate[key], report.releaseMetadata.base[key], key);
    }
  });
  const differences = report.files.filter(f => f.status !== 'IDENTICAL');
  check('literal result remains honest', () =>
    assert.equal(report.status, differences.length ? 'FAIL' : 'PASS'));
  return {
    contract: contract.id,
    status: checks.every(c => c.status === 'PASS') ? 'PASS' : 'FAIL',
    literalStatus: report.status,
    identical: report.files.length - differences.length,
    total: report.files.length,
    remainingLiteralDifferences: differences,
    checks,
    observed,
    releaseMetadata: report.releaseMetadata,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [literal, observation, output] = process.argv.slice(2);
  assert(literal && observation && output,
    'Usage: node check-preservation.mjs LITERAL_JSON OBSERVED_JSON OUTPUT_JSON');
  const json = async p => JSON.parse(await readFile(p, 'utf8'));
  const result = evaluatePreservation(await json(literal),
    await json('v2/verify/preservation-contract.json'), await json(observation));
  await writeFile(output, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({ status: result.status, literalStatus: result.literalStatus, checks: result.checks }, null, 2));
  if (result.status !== 'PASS') process.exitCode = 1;
}
