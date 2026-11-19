import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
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
  assert.equal(result.stderr, '');
  const output = JSON.parse(result.stdout);
  assert.equal(output.status, 'verified');
  assert.deepEqual(Object.keys(output).sort(), ['inputs', 'report', 'status']);
  assert.deepEqual(output.inputs.map(input => input.matches), [true, true]);
  assert.equal(await readFile(fixture.report, 'utf8'), fixture.original);
});

test('checks an explicit receipt list and reports verified, stale, and unreadable results', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-report-batch-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  const verifiedDir = path.join(directory, 'verified');
  const staleDir = path.join(directory, 'stale');
  await Promise.all([mkdir(verifiedDir), mkdir(staleDir)]);
  const verified = await makeSourceFixture(t, verifiedDir);
  const stale = await makeSourceFixture(t, staleDir);
  await writeFile(stale.baseline, 'baseline model changed');
  const unreadable = path.join(directory, 'unreadable.json');
  const unreadableOriginal = '{"candidate": ';
  await writeFile(unreadable, unreadableOriginal);

  const result = spawnSync(process.execPath, [
    VERIFIER,
    '--check-reports',
    '--report', verified.report,
    '--report', stale.report,
    '--report', unreadable,
    '--blender-bin', path.join(directory, 'must-not-run'),
  ], {cwd: ROOT, encoding: 'utf8'});

  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(result.stderr.trim().split('\n'), [
    'Receipt totals: verified=1, stale=1, unreadable=1 (3 unique total; 0 duplicate path(s) skipped).',
    `Receipt needs attention (stale): ${path.relative(ROOT, stale.report)}`,
    `Receipt needs attention (unreadable): ${path.relative(ROOT, unreadable)}`,
  ]);
  const output = JSON.parse(result.stdout);
  assert.equal(output.status, 'unreadable');
  assert.equal(output.receiptCount, 3);
  assert.equal(output.duplicateReceiptCount, 0);
  assert.deepEqual(output.statusCounts, {verified: 1, stale: 1, unreadable: 1});
  assert.deepEqual(output.reports.map(report => report.status), [
    'verified', 'stale', 'unreadable',
  ]);
  assert.deepEqual(output.reports[0].inputs.map(input => input.status), [
    'verified', 'verified',
  ]);
  assert.deepEqual(output.reports[1].inputs.map(input => input.status), [
    'verified', 'stale',
  ]);
  assert.deepEqual(output.reports[2].inputs.map(input => input.status), [
    'unreadable', 'unreadable',
  ]);
  assert.deepEqual(output.reports[1].inputs.map(input => input.input), [
    'candidate', 'baseline',
  ]);
  assert.match(output.reports[2].error, /is not valid JSON/);
  assert.equal(await readFile(verified.report, 'utf8'), verified.original);
  assert.equal(await readFile(stale.report, 'utf8'), stale.original);
  assert.equal(await readFile(unreadable, 'utf8'), unreadableOriginal);
  assert.equal(await readFile(verified.candidate, 'utf8'), 'candidate model bytes');
  assert.equal(await readFile(stale.candidate, 'utf8'), 'candidate model bytes');
  assert.equal(await readFile(verified.baseline, 'utf8'), 'baseline model bytes');
  assert.equal(await readFile(stale.baseline, 'utf8'), 'baseline model changed');
});

test('counts every receipt when a batch contains only one status', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-report-status-counts-'));
  t.after(() => rm(directory, {recursive: true, force: true}));

  const verifiedDir = path.join(directory, 'verified');
  const staleDir = path.join(directory, 'stale');
  await Promise.all([mkdir(verifiedDir), mkdir(staleDir)]);
  const verified = await makeSourceFixture(t, verifiedDir);
  const stale = await makeSourceFixture(t, staleDir);
  const unreadable = path.join(directory, 'unreadable.json');
  await writeFile(unreadable, '{"candidate": ');
  await writeFile(stale.baseline, 'baseline model changed');

  for (const [report, status] of [
    [verified.report, 'verified'],
    [stale.report, 'stale'],
    [unreadable, 'unreadable'],
  ]) {
    const result = spawnSync(process.execPath, [
      VERIFIER, '--check-reports', '--report', report,
    ], {cwd: ROOT, encoding: 'utf8'});

    assert.equal(result.status, status === 'verified' ? 0 : 1, result.stderr);
    const expectedStderr = [
      `Receipt totals: verified=${status === 'verified' ? 1 : 0}, ` +
        `stale=${status === 'stale' ? 1 : 0}, ` +
        `unreadable=${status === 'unreadable' ? 1 : 0} (1 unique total; 0 duplicate path(s) skipped).`,
      ...(status === 'verified' ? [] : [
        `Receipt needs attention (${status}): ${path.relative(ROOT, report)}`,
      ]),
    ];
    assert.deepEqual(result.stderr.trim().split('\n'), expectedStderr);
    const output = JSON.parse(result.stdout);
    assert.equal(output.status, status);
    assert.equal(output.receiptCount, 1);
    assert.deepEqual(output.statusCounts, {
      verified: status === 'verified' ? 1 : 0,
      stale: status === 'stale' ? 1 : 0,
      unreadable: status === 'unreadable' ? 1 : 0,
    });
    assert.deepEqual(output.reports.map(item => item.status), [status]);
  }
});

test('counts a missing receipt as unreadable and identifies its path', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-report-missing-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  const missingReceipt = path.join(directory, 'missing-clearance.json');

  const result = spawnSync(process.execPath, [
    VERIFIER, '--check-reports', '--report', missingReceipt,
  ], {cwd: ROOT, encoding: 'utf8'});

  assert.equal(result.status, 1, result.stderr);
  assert.deepEqual(result.stderr.trim().split('\n'), [
    'Receipt totals: verified=0, stale=0, unreadable=1 (1 unique total; 0 duplicate path(s) skipped).',
    `Receipt needs attention (unreadable): ${path.relative(ROOT, missingReceipt)}`,
  ]);
  const output = JSON.parse(result.stdout);
  assert.equal(output.status, 'unreadable');
  assert.equal(output.receiptCount, 1);
  assert.deepEqual(output.statusCounts, {verified: 0, stale: 0, unreadable: 1});
  assert.deepEqual(output.reports.map(report => report.status), ['unreadable']);
  assert.equal(output.statusCounts.unreadable,
    output.reports.filter(report => report.status === 'unreadable').length);
  assert.equal(output.reports[0].report, path.relative(ROOT, missingReceipt));
  assert.ok(output.reports[0].error.includes(missingReceipt));
  assert.match(output.reports[0].error, /ENOENT/);
});

test('checks receipts from a manifest relative to its folder without changing inputs', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-report-manifest-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  const verifiedDir = path.join(directory, 'verified');
  const staleDir = path.join(directory, 'stale');
  await Promise.all([mkdir(verifiedDir), mkdir(staleDir)]);
  const verified = await makeSourceFixture(t, verifiedDir);
  const stale = await makeSourceFixture(t, staleDir);
  await writeFile(stale.candidate, 'candidate model changed');
  const unreadable = path.join(directory, 'unreadable.json');
  const unreadableOriginal = '{"candidate": ';
  await writeFile(unreadable, unreadableOriginal);
  const manifest = path.join(directory, 'receipts.txt');
  const manifestOriginal =
    '\n  verified/clearance.json  \r\nstale/clearance.json\nunreadable.json\n';
  await writeFile(manifest, manifestOriginal);

  const result = spawnSync(process.execPath, [
    VERIFIER, '--check-reports', '--reports-manifest', manifest,
    '--blender-bin', path.join(directory, 'must-not-run'),
  ], {cwd: ROOT, encoding: 'utf8'});

  assert.equal(result.status, 1, result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.status, 'unreadable');
  assert.equal(output.receiptCount, 3);
  assert.equal(output.duplicateReceiptCount, 0);
  assert.deepEqual(output.statusCounts, {verified: 1, stale: 1, unreadable: 1});
  assert.deepEqual(output.reports.map(report => report.status), [
    'verified', 'stale', 'unreadable',
  ]);
  assert.deepEqual(output.reports.map(report => path.basename(report.report)), [
    'clearance.json', 'clearance.json', 'unreadable.json',
  ]);
  assert.match(output.reports[2].error, /is not valid JSON/);

  assert.equal(await readFile(manifest, 'utf8'), manifestOriginal);
  assert.equal(await readFile(verified.report, 'utf8'), verified.original);
  assert.equal(await readFile(stale.report, 'utf8'), stale.original);
  assert.equal(await readFile(unreadable, 'utf8'), unreadableOriginal);
  assert.equal(await readFile(verified.candidate, 'utf8'), 'candidate model bytes');
  assert.equal(await readFile(stale.candidate, 'utf8'), 'candidate model changed');
  assert.equal(await readFile(verified.baseline, 'utf8'), 'baseline model bytes');
  assert.equal(await readFile(stale.baseline, 'utf8'), 'baseline model bytes');
});

test('checks JSON receipts in a directory and ignores other files', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-report-directory-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  const reportsDirectory = path.join(directory, 'receipts');
  await mkdir(reportsDirectory);
  const fixtureA = await makeSourceFixture(t, reportsDirectory);
  const secondReport = path.join(reportsDirectory, 'second.json');
  await writeFile(secondReport, fixtureA.original);
  const unrelated = path.join(reportsDirectory, 'notes.txt');
  await writeFile(unrelated, 'not a receipt');

  const result = spawnSync(process.execPath, [
    VERIFIER, '--check-reports', '--reports-dir', reportsDirectory,
  ], {cwd: ROOT, encoding: 'utf8'});

  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    result.stderr.trim(),
    'Receipt totals: verified=2, stale=0, unreadable=0 (2 unique total; 0 duplicate path(s) skipped).',
  );
  const output = JSON.parse(result.stdout);
  assert.equal(output.status, 'verified');
  assert.equal(output.receiptCount, 2);
  assert.equal(output.duplicateReceiptCount, 0);
  assert.deepEqual(output.statusCounts, {verified: 2, stale: 0, unreadable: 0});
  assert.deepEqual(output.reports.map(report => path.basename(report.report)), [
    'clearance.json', 'second.json',
  ]);
  assert.equal(await readFile(fixtureA.report, 'utf8'), fixtureA.original);
  assert.equal(await readFile(secondReport, 'utf8'), fixtureA.original);
  assert.equal(await readFile(unrelated, 'utf8'), 'not a receipt');
});

test('counts a repeated direct receipt path once and reports the skipped duplicate', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-report-direct-duplicate-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  const fixture = await makeSourceFixture(t, directory);
  const normalizedAlias =
    `${path.dirname(fixture.report)}${path.sep}.${path.sep}${path.basename(fixture.report)}`;

  const result = spawnSync(process.execPath, [
    VERIFIER, '--check-reports',
    '--report', fixture.report,
    '--report', normalizedAlias,
  ], {cwd: ROOT, encoding: 'utf8'});

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr.trim(),
    'Receipt totals: verified=1, stale=0, unreadable=0 (1 unique total; 1 duplicate path(s) skipped).');
  const output = JSON.parse(result.stdout);
  assert.equal(output.receiptCount, 1);
  assert.equal(output.duplicateReceiptCount, 1);
  assert.deepEqual(output.statusCounts, {verified: 1, stale: 0, unreadable: 0});
  assert.equal(output.reports.length, 1);
  assert.equal(output.reports[0].report, path.relative(ROOT, fixture.report));
});

test('counts a receipt reached through its real path and symlink only once', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-report-symlink-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  const fixture = await makeSourceFixture(t, directory);
  const symlinkedReport = path.join(directory, 'receipt-alias.json');
  await symlink(fixture.report, symlinkedReport);

  const result = spawnSync(process.execPath, [
    VERIFIER, '--check-reports',
    '--report', fixture.report,
    '--report', symlinkedReport,
  ], {cwd: ROOT, encoding: 'utf8'});

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr.trim(),
    'Receipt totals: verified=1, stale=0, unreadable=0 (1 unique total; 1 duplicate path(s) skipped).');
  const output = JSON.parse(result.stdout);
  assert.equal(output.status, 'verified');
  assert.equal(output.receiptCount, 1);
  assert.equal(output.duplicateReceiptCount, 1);
  assert.deepEqual(output.statusCounts, {verified: 1, stale: 0, unreadable: 0});
  assert.equal(output.reports.length, 1);
  assert.equal(output.reports[0].report, path.relative(ROOT, fixture.report));
  assert.equal(output.reports[0].status, 'verified');
  assert.equal(await readFile(fixture.report, 'utf8'), fixture.original);
});

test('counts repeated manifest receipt paths once in batch totals and details', async t => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'chest-clearance-report-manifest-duplicate-'));
  t.after(() => rm(directory, {recursive: true, force: true}));
  const fixture = await makeSourceFixture(t, directory);
  const manifest = path.join(directory, 'receipts.txt');
  const manifestOriginal = [
    'clearance.json',
    './nested/../clearance.json',
  ].join('\n') + '\n';
  await writeFile(manifest, manifestOriginal);

  const result = spawnSync(process.execPath, [
    VERIFIER, '--check-reports', '--reports-manifest', manifest,
  ], {cwd: ROOT, encoding: 'utf8'});

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr.trim(),
    'Receipt totals: verified=1, stale=0, unreadable=0 (1 unique total; 1 duplicate path(s) skipped).');
  const output = JSON.parse(result.stdout);
  assert.equal(output.receiptCount, 1);
  assert.equal(output.duplicateReceiptCount, 1);
  assert.deepEqual(output.statusCounts, {verified: 1, stale: 0, unreadable: 0});
  assert.equal(output.reports.length, 1);
  assert.equal(output.reports[0].report, path.relative(ROOT, fixture.report));
  assert.equal(await readFile(manifest, 'utf8'), manifestOriginal);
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
