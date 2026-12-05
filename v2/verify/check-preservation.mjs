import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { baselineRevision } from './preflight-preservation.mjs';

// Evaluates the explicit exceptions without normalizing or rewriting the literal report.
export function evaluatePreservation(report, contract, observed) {
  const checks = [];
  function check(name, fn) {
    try { fn(); checks.push({ name, status: 'PASS' }); }
    catch (error) { checks.push({ name, status: 'FAIL', error: error.message }); }
  }
  check('owner-approved current-main contract', () =>
    assert.equal(contract.approval.status, 'OWNER_APPROVED'));
  check('baseline revision matches contract', () => {
    assert.equal(contract.baselineRevision, baselineRevision);
    assert.equal(observed.baseline.revision, baselineRevision);
    assert.equal(observed.baselineInputsMatch, true);
  });
  check('current-main locked toolchain', () => {
    assert.equal(observed.lockedInstalledPackages, true);
    assert.equal(observed.vite, contract.toolchain.vite);
    assert.equal(observed.three, contract.toolchain.three);
  });
  check('candidate is a distinct descendant of baseline', () =>
    assert.notEqual(observed.candidate.revision, observed.baseline.revision));
  const paths = report.files.map(file => file.path);
  check('no duplicate, missing or added paths', () => {
    assert.equal(new Set(paths).size, paths.length);
    assert(report.files.every(file => file.base && file.candidate));
    assert(report.files.every(file => file.status !== 'ADDED' && file.status !== 'MISSING'));
  });
  check('all non-exempt outputs are byte-identical', () => {
    for (const file of report.files.filter(file => !(file.path in contract.exceptions))) {
      assert.deepEqual(file.candidate, file.base, file.path);
      assert.equal(file.status, 'IDENTICAL', file.path);
    }
  });
  check('Living Plates source stays at the exact approved baseline', () => {
    const plate = report.files.find(file => file.path === 'plates/index.html');
    const { bytes, sha256 } = contract.exceptions['plates/index.html'];
    assert.deepEqual(plate?.candidate, { bytes, sha256 });
    assert.deepEqual(observed.plateSource, { bytes, sha256 });
  });
  for (const side of ['baseline', 'candidate']) {
    check(`${side} release metadata is truthful and complete`, () => {
      const metadata = report.releaseMetadata[side === 'baseline' ? 'base' : 'candidate'];
      assert.equal(metadata.revision, observed[side].revision);
      assert.equal(metadata.workingTreeDirty, observed[side].workingTreeDirty);
      assert.equal(typeof metadata.workingTreeDirty, 'boolean');
      assert.deepEqual(Object.keys(metadata).sort(),
        ['revision', 'workingTreeDirty', 'repository', 'status', 'files'].sort());
      assert.equal(report.files.filter(file => file.path === 'release.json').length, 1);
      const actual = report.files.filter(file => file.path !== 'release.json' && file[side === 'baseline' ? 'base' : 'candidate'])
        .map(file => ({ path: file.path, ...file[side === 'baseline' ? 'base' : 'candidate'] }))
        .sort((a, b) => a.path.localeCompare(b.path, 'en'));
      const declared = [...metadata.files].sort((a, b) => a.path.localeCompare(b.path, 'en'));
      assert.deepEqual(declared, actual);
    });
  }
  check('release identity fields stay unchanged', () => {
    for (const key of contract.exceptions['release.json'].unchangedFields) {
      assert.equal(report.releaseMetadata.candidate[key], report.releaseMetadata.base[key], key);
    }
  });
  const differences = report.files.filter(file => file.status !== 'IDENTICAL');
  check('literal result remains honest', () =>
    assert.equal(report.status, differences.length ? 'FAIL' : 'PASS'));
  return {
    contract: contract.id,
    status: checks.every(result => result.status === 'PASS') ? 'PASS' : 'FAIL',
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
  const json = async path => JSON.parse(await readFile(path, 'utf8'));
  const result = evaluatePreservation(await json(literal),
    await json('v2/verify/preservation-contract.json'), await json(observation));
  await writeFile(output, JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({
    status: result.status,
    literalStatus: result.literalStatus,
    checks: result.checks,
  }, null, 2));
  if (result.status !== 'PASS') process.exitCode = 1;
}
