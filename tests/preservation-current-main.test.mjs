import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { evaluatePreservation } from '../v2/verify/check-preservation.mjs';
import {
  baselineRevision,
  identity,
  preflightPreservation,
  sourcePins,
} from '../v2/verify/preflight-preservation.mjs';
import { verifyInput } from '../v2/verify/local-release-inputs.mjs';

const contract = JSON.parse(await readFile(new URL('../v2/verify/preservation-contract.json', import.meta.url)));

async function sourceFixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'preservation-source-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const path of Object.keys(sourcePins)) {
    const bytes = await readFile(path);
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), bytes);
  }
  return root;
}

function validEvaluation() {
  const { bytes, sha256 } = contract.exceptions['plates/index.html'];
  const plate = { bytes, sha256 };
  const index = { bytes: 5, sha256: '0'.repeat(64) };
  const baseFiles = [{ path: 'index.html', ...index }, { path: 'plates/index.html', ...plate }];
  const candidateFiles = [{ path: 'index.html', ...index }, { path: 'plates/index.html', ...plate }];
  const baseManifest = {
    revision: baselineRevision,
    workingTreeDirty: true,
    repository: 'https://github.com/OKHP3/murderbird-uncaged',
    status: 'approved current release',
    files: baseFiles,
  };
  const candidateManifest = {
    ...baseManifest,
    revision: '1'.repeat(40),
    workingTreeDirty: false,
    files: candidateFiles,
  };
  const report = {
    status: 'FAIL',
    files: [
      { path: 'index.html', base: index, candidate: index, status: 'IDENTICAL' },
      { path: 'plates/index.html', base: plate, candidate: plate, status: 'IDENTICAL' },
      {
        path: 'release.json',
        base: { bytes: 20, sha256: '2'.repeat(64) },
        candidate: { bytes: 21, sha256: '3'.repeat(64) },
        status: 'DIFFERENT',
      },
    ],
    releaseMetadata: { base: baseManifest, candidate: candidateManifest },
  };
  const observed = {
    baselineInputsMatch: true,
    lockedInstalledPackages: true,
    vite: contract.toolchain.vite,
    three: contract.toolchain.three,
    baseline: { revision: baselineRevision, workingTreeDirty: true },
    candidate: { revision: '1'.repeat(40), workingTreeDirty: false },
    plateSource: plate,
  };
  return { report, observed };
}

test('current-main source preflight passes without claiming reconstruction', async t => {
  const root = await sourceFixture(t);
  const result = await preflightPreservation(root);
  assert.equal(result.status, 'PASS');
  assert.equal(result.baselineRevision, baselineRevision);
  assert.equal(result.reconstruction, 'NOT RUN');
});

for (const path of Object.keys(sourcePins)) {
  test(`source preflight rejects changed ${path}`, async t => {
    const root = await sourceFixture(t);
    await writeFile(join(root, path), Buffer.concat([
      await readFile(join(root, path)), Buffer.from('\n'),
    ]));
    const result = await preflightPreservation(root);
    assert.equal(result.status, 'FAIL');
    assert(result.checks.some(check => check.name === path && check.status === 'FAIL'));
  });
}

test('installed lock verification rejects mismatched and missing required packages', async t => {
  const root = await sourceFixture(t);
  assert.equal((await preflightPreservation(root, { installed: true })).status, 'FAIL');
  const lock = JSON.parse(await readFile(join(root, 'package-lock.json')));
  for (const [path, pin] of Object.entries(lock.packages).filter(([path]) => path && !lock.packages[path].optional)) {
    await mkdir(join(root, path), { recursive: true });
    await writeFile(join(root, path, 'package.json'), JSON.stringify({ version: pin.version }));
  }
  assert.equal((await preflightPreservation(root, { installed: true })).status, 'PASS');
  await writeFile(join(root, 'node_modules/vite/package.json'), '{"version":"8.3.8"}');
  assert.equal((await preflightPreservation(root, { installed: true })).status, 'FAIL');
});

test('literal and contract pass while preserving the release-manifest difference', () => {
  const fixture = validEvaluation();
  const before = JSON.stringify(fixture);
  const result = evaluatePreservation(fixture.report, contract, fixture.observed);
  assert.equal(result.status, 'PASS');
  assert.equal(result.literalStatus, 'FAIL');
  assert.deepEqual(result.remainingLiteralDifferences.map(file => file.path), ['release.json']);
  assert.equal(JSON.stringify(fixture), before);
});

for (const [name, mutate] of [
  ['unapproved runtime output', f => { f.report.files[0].candidate.sha256 = '4'.repeat(64); }],
  ['current-main plate output drift', f => { f.report.files[1].candidate.bytes++; }],
  ['current-main plate source drift', f => { f.observed.plateSource.sha256 = '5'.repeat(64); }],
  ['wrong baseline revision', f => { f.observed.baseline.revision = '6'.repeat(40); }],
  ['changed baseline source identity', f => { f.observed.baselineInputsMatch = false; }],
  ['unlocked installed dependencies', f => { f.observed.lockedInstalledPackages = false; }],
  ['wrong Vite version', f => { f.observed.vite = '8.3.8'; }],
  ['wrong Three.js version', f => { f.observed.three = '0.186.1'; }],
  ['candidate is not a distinct revision', f => { f.observed.candidate.revision = baselineRevision; }],
  ['changed candidate dirty state', f => { f.report.releaseMetadata.candidate.workingTreeDirty = true; }],
  ['missing declared output', f => { f.report.files[0].candidate = null; }],
  ['added output path', f => { f.report.files.push({ path: 'extra.js', base: null, candidate: {}, status: 'ADDED' }); }],
  ['duplicate output path', f => { f.report.files.push(f.report.files[0]); }],
  ['release repository changed', f => { f.report.releaseMetadata.candidate.repository = 'other'; }],
  ['release status changed', f => { f.report.releaseMetadata.candidate.status = 'approved'; }],
  ['release manifest inventory omitted', f => { f.report.releaseMetadata.candidate.files.pop(); }],
  ['literal failure hidden', f => { f.report.status = 'PASS'; }],
]) {
  test(`contract rejects ${name}`, () => {
    const fixture = validEvaluation();
    mutate(fixture);
    assert.equal(evaluatePreservation(fixture.report, contract, fixture.observed).status, 'FAIL');
  });
}

test('release input validation rejects missing, corrupt and unsafe files', async t => {
  const root = await mkdtemp(join(tmpdir(), 'preservation-inputs-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const bytes = Buffer.from('payload');
  const pin = { path: 'input.bin', bytes: bytes.length, sha256: identity(bytes)[1] };
  await assert.rejects(verifyInput(root, pin));
  await writeFile(join(root, pin.path), 'PAYLOAD');
  await assert.rejects(verifyInput(root, pin), /hash/);
  await writeFile(join(root, pin.path), bytes);
  await verifyInput(root, pin);
  await assert.rejects(verifyInput(root, { ...pin, path: '../escape' }), /Unsafe/);
});

test('unavailable release inputs block before worktree or build creation', async t => {
  const root = await sourceFixture(t);
  const lock = JSON.parse(await readFile(join(root, 'package-lock.json')));
  for (const [path, pin] of Object.entries(lock.packages).filter(([path]) => path && !lock.packages[path].optional)) {
    await mkdir(join(root, path), { recursive: true });
    await writeFile(join(root, path, 'package.json'), JSON.stringify({ version: pin.version }));
  }
  const runner = new URL('../v2/verify/run-preservation.mjs', import.meta.url);
  const result = spawnSync(process.execPath, [runner.pathname], { cwd: root, encoding: 'utf8' });
  assert.equal(result.status, 2, result.stdout + result.stderr);
  assert.match(result.stderr, /"status": "BLOCKED"/);
  assert.match(result.stderr, /"reconstruction": "NOT RUN"/);
  await assert.rejects(access(join(root, 'dist')));
  await assert.rejects(access(join(root, 'v2/verify/outputs')));
});

test('test workflow discovers these checks through the existing test glob', async () => {
  const workflow = await readFile('.github/workflows/validate.yml', 'utf8');
  assert.match(workflow, /node --test tests\/\*\.test\.mjs/);
  assert.doesNotMatch(workflow, /run-preservation\.mjs/);
});

test('current-main source pins describe the approved baseline versions', async () => {
  assert.equal(contract.baselineRevision, baselineRevision);
  assert.equal(contract.toolchain.vite, JSON.parse(await readFile('node_modules/vite/package.json')).version);
  assert.equal(contract.toolchain.three, JSON.parse(await readFile('node_modules/three/package.json')).version);
  for (const path of ['package.json', 'package-lock.json', 'scripts/write-release-manifest.mjs']) {
    assert.deepEqual(identity(await readFile(path)), sourcePins[path]);
  }
});
