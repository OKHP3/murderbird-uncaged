import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { chmod, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const VERIFIER = path.join(ROOT, 'scripts/verify-chest-profile-clearance.mjs');
const EXPORTER = path.join(ROOT, 'scripts/export-chest-profile-clearance.py');

async function makeFakeBlender(t, directory, filename, version) {
  const executable = path.join(directory, filename);
  const calls = path.join(directory, `${filename}.calls`);
  await writeFile(executable, `#!/bin/sh
CALL_LOG='${calls}'
printf '%s\\n' "$*" >> "$CALL_LOG"
if [ "$1" = "--version" ]; then
  printf 'Blender ${version}\\n'
  exit 0
fi
exit 37
`);
  await chmod(executable, 0o755);
  t.after(() => rm(executable, { force: true }));
  return { executable, calls };
}

async function makeReport(t, directory) {
  const report = path.join(directory, 'clearance.json');
  const original = 'pre-existing report must remain unchanged\n';
  await writeFile(report, original);
  t.after(() => rm(report, { force: true }));
  return { report, original };
}

async function makeSourceFixture(t, directory) {
  const baseline = path.join(directory, 'baseline.blend');
  const candidate = path.join(directory, 'candidate.blend');
  const report = path.join(directory, 'clearance.json');
  const baselineBytes = 'baseline model bytes';
  const candidateBytes = 'candidate model bytes';
  await Promise.all([
    writeFile(baseline, baselineBytes),
    writeFile(candidate, candidateBytes),
  ]);
  const hash = bytes => createHash('sha256').update(bytes).digest('hex');
  const receipt = {
    status: 'passed-relative-to-baseline',
    candidate: {blend: candidate, sha256: hash(candidateBytes)},
    baseline: {blend: baseline, sha256: hash(baselineBytes)},
  };
  const original = `${JSON.stringify(receipt, null, 2)}\n`;
  await writeFile(report, original);
  return {baseline, candidate, report, original};
}

test('checks a saved clearance report without invoking Blender or changing it', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-report-check-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  const fixture = await makeSourceFixture(t, directory);

  const result = spawnSync(process.execPath, [
    VERIFIER, '--check-report', '--report', fixture.report,
    '--blender-bin', path.join(directory, 'must-not-run'),
  ], {cwd: ROOT, encoding: 'utf8'});

  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.status, 'verified');
  assert.deepEqual(output.inputs.map(input => input.matches), [true, true]);
  assert.equal(await readFile(fixture.report, 'utf8'), fixture.original);
});

test('labels either changed source model as stale without changing the report', async t => {
  for (const input of ['candidate', 'baseline']) {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-report-stale-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const fixture = await makeSourceFixture(t, directory);
    await writeFile(fixture[input], `${input} model changed`);

    const result = spawnSync(process.execPath, [
      VERIFIER, '--check-report', '--report', fixture.report,
    ], {cwd: ROOT, encoding: 'utf8'});

    assert.equal(result.status, 1);
    const output = JSON.parse(result.stdout);
    assert.equal(output.status, 'stale');
    assert.deepEqual(
      output.inputs.filter(item => !item.matches).map(item => item.input),
      [input],
    );
    assert.equal(await readFile(fixture.report, 'utf8'), fixture.original);
  }
});

test('labels a missing recorded source model as stale', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-report-missing-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  const fixture = await makeSourceFixture(t, directory);
  await rm(fixture.candidate);

  const result = spawnSync(process.execPath, [
    VERIFIER, '--check-report', '--report', fixture.report,
  ], {cwd: ROOT, encoding: 'utf8'});

  assert.equal(result.status, 1);
  const output = JSON.parse(result.stdout);
  assert.equal(output.status, 'stale');
  assert.equal(output.inputs.find(item => item.input === 'candidate').matches, false);
  assert.match(output.inputs.find(item => item.input === 'candidate').error, /ENOENT/);
  assert.equal(await readFile(fixture.report, 'utf8'), fixture.original);
});

test('rejects invalid JSON without changing the saved report', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-report-invalid-json-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  const report = path.join(directory, 'clearance.json');
  const original = '{"candidate": ';
  await writeFile(report, original);

  const result = spawnSync(process.execPath, [
    VERIFIER, '--check-report', '--report', report,
  ], {cwd: ROOT, encoding: 'utf8'});

  assert.equal(result.status, 1);
  assert.match(result.stderr, /is not valid JSON/);
  assert.match(result.stderr, /clearance\.json/);
  assert.equal(await readFile(report, 'utf8'), original);
});

test('rejects incomplete candidate and baseline receipt fields without changing the report', async t => {
  const cases = [
    {input: 'candidate', field: 'blend', value: undefined, expected: /non-empty candidate\.blend path/},
    {input: 'baseline', field: 'blend', value: '', expected: /non-empty baseline\.blend path/},
    {input: 'candidate', field: 'sha256', value: undefined, expected: /valid 64-character hexadecimal candidate\.sha256 hash/},
    {input: 'baseline', field: 'sha256', value: undefined, expected: /valid 64-character hexadecimal baseline\.sha256 hash/},
    {input: 'candidate', field: 'sha256', value: 'not-a-sha256', expected: /valid 64-character hexadecimal candidate\.sha256 hash/},
    {input: 'baseline', field: 'sha256', value: 'not-a-sha256', expected: /valid 64-character hexadecimal baseline\.sha256 hash/},
  ];

  for (const {input, field, value, expected} of cases) {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-report-incomplete-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const fixture = await makeSourceFixture(t, directory);
    const receipt = JSON.parse(fixture.original);
    if (value === undefined) delete receipt[input][field];
    else receipt[input][field] = value;
    const original = `${JSON.stringify(receipt, null, 2)}\n`;
    await writeFile(fixture.report, original);

    const result = spawnSync(process.execPath, [
      VERIFIER, '--check-report', '--report', fixture.report,
    ], {cwd: ROOT, encoding: 'utf8'});

    assert.equal(result.status, 1, `${input}.${field}: ${result.stderr}`);
    assert.match(result.stderr, expected);
    assert.match(result.stderr, /clearance\.json/);
    assert.equal(await readFile(fixture.report, 'utf8'), original);
  }
});

test('rejects an old --blender-bin even when BLENDER_BIN is new enough', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-preflight-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const cli = await makeFakeBlender(t, directory, 'cli-blender', '5.2.1');
  const env = await makeFakeBlender(t, directory, 'env-blender', '5.2.2');
  const { report, original } = await makeReport(t, directory);

  const result = spawnSync(process.execPath, [
    VERIFIER, '--blender-bin', cli.executable, '--report', report,
  ], {
    cwd: ROOT,
    encoding: 'utf8',
    env: {...process.env, BLENDER_BIN: env.executable},
  });

  assert.notEqual(result.status, 0);
  assert.match(`${result.stderr}\n${result.stdout}`, /Blender 5\.2\.2 or newer is required/);
  assert.match(`${result.stderr}\n${result.stdout}`, /detected Blender 5\.2\.1/);
  assert.equal(await readFile(report, 'utf8'), original);
  assert.equal(await readFile(cli.calls, 'utf8'), '--version\n');
  await assert.rejects(readFile(env.calls, 'utf8'), { code: 'ENOENT' });
});

test('checks BLENDER_BIN and preserves the report when it is too old', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-preflight-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const blender = await makeFakeBlender(t, directory, 'env-blender', '5.1.9');
  const { report, original } = await makeReport(t, directory);

  const result = spawnSync(process.execPath, [VERIFIER, '--report', report], {
    cwd: ROOT,
    encoding: 'utf8',
    env: {...process.env, BLENDER_BIN: blender.executable},
  });

  assert.notEqual(result.status, 0);
  assert.match(`${result.stderr}\n${result.stdout}`, /detected Blender 5\.1\.9/);
  assert.equal(await readFile(report, 'utf8'), original);
  assert.equal(await readFile(blender.calls, 'utf8'), '--version\n');
});

test('accepts the minimum supported Blender version and proceeds to the audit', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-preflight-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const blender = await makeFakeBlender(t, directory, 'minimum-blender', '5.2.2');
  const { report, original } = await makeReport(t, directory);

  const result = spawnSync(process.execPath, [
    VERIFIER, '--blender-bin', blender.executable, '--report', report,
  ], {
    cwd: ROOT,
    encoding: 'utf8',
    env: process.env,
  });

  assert.notEqual(result.status, 0);
  assert.match(`${result.stderr}\n${result.stdout}`, /Blender source export\/check failed \(exit 37\)/);
  assert.doesNotMatch(`${result.stderr}\n${result.stdout}`, /Blender 5\.2\.2 or newer is required/);
  const calls = await readFile(blender.calls, 'utf8');
  assert.match(calls, /^--version\n--background --python /);
  assert.equal(await readFile(report, 'utf8'), original);
});

test('reports a missing configured executable before touching the report', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-preflight-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const { report, original } = await makeReport(t, directory);
  const missing = path.join(directory, 'not-installed');

  const result = spawnSync(process.execPath, [
    VERIFIER, '--blender-bin', missing, '--report', report,
  ], {
    cwd: ROOT,
    encoding: 'utf8',
  });

  assert.notEqual(result.status, 0);
  assert.match(`${result.stderr}\n${result.stdout}`, /Blender 5\.2\.2 or newer is required/);
  assert.match(`${result.stderr}\n${result.stdout}`, /was not found/);
  assert.equal(await readFile(report, 'utf8'), original);
});

test('the Blender exporter independently rejects older bpy runtimes', () => {
  const python = String.raw`
import runpy, sys, types
sys.modules["bpy"] = types.SimpleNamespace(app=types.SimpleNamespace(
    version=(5, 2, 1), version_string="5.2.1"))
script = sys.argv[1]
sys.argv = [script]
runpy.run_path(script)
`;
  const result = spawnSync('python3', ['-c', python, EXPORTER], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Blender 5\.2\.2 or newer is required/);
  assert.match(result.stderr, /detected Blender 5\.2\.1/);
});
