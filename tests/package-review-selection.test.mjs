import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, truncate, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const producer = fileURLToPath(new URL('../scripts/package-review-selection.mjs', import.meta.url));
const checker = fileURLToPath(new URL('../scripts/check-review-package.mjs', import.meta.url));
const json = value => JSON.stringify(value, null, 2) + '\n';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'review-producer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const source = path.join(root, 'source');
  await mkdir(path.join(source, 'models'), { recursive: true });
  const selection = {
    schemaVersion: 1, delivery: { id: 'tiny-original', kind: 'original' },
    files: [
      { path: 'models/tiny.glb', kind: 'runtime-glb' },
      { path: 'models/tiny.blend', kind: 'portable-native' },
      { path: 'review.png', kind: 'comparison-sheet' },
    ],
    archives: [
      { path: 'zips/models.zip', members: ['models/tiny.glb', 'models/tiny.blend'] },
      { path: 'zips/sheets.zip', members: ['review.png'] },
    ],
  };
  // Harmless text, explicitly not models or images.
  for (const file of selection.files) await writeFile(path.join(source, file.path), `fixture:${file.path}`);
  const historyPath = path.join(root, 'frozen.json');
  const historyBytes = Buffer.from('{"schemaVersion":1, "deliveries":[], "note":"keep formatting"}\n');
  await writeFile(historyPath, historyBytes);
  const selectionPath = path.join(root, 'selection.json');
  const output = path.join(root, 'package');
  const run = async (extra = {}) => {
    await writeFile(selectionPath, json(selection));
    const cli = spawnSync(process.execPath, [
      producer, source, selectionPath, historyPath, extra.output || output,
    ], { encoding: 'utf8', timeout: 15000, ...extra.options });
    assert.equal(cli.error, undefined);
    assert.equal(cli.stderr, '');
    return { ...cli, result: JSON.parse(cli.stdout) };
  };
  const read = async name => JSON.parse(await readFile(path.join(output, name), 'utf8'));
  return { root, source, selection, selectionPath, historyPath, historyBytes, output, run, read };
}

function blocked(run, code) {
  assert.equal(run.status, 1);
  assert.equal(run.result.status, 'blocked');
  assert.equal(run.result.packageReady, false);
  assert.equal(run.result.candidateReadyClaimAllowed, false);
  if (code) assert.ok(run.result.blockers.some(b => b.code === code), json(run.result));
  assert.ok(!run.stdout.includes('binary-package-ready'));
}

test('CLI emits measured pins, populated ZIPs and append-only evidence; standalone gate passes', async t => {
  const f = await fixture(t);
  const before = await Promise.all(f.selection.files.map(file => readFile(path.join(f.source, file.path))));
  const run = await f.run();
  assert.equal(run.status, 0, run.stdout);
  assert.equal(run.result.status, 'binary-package-ready');
  assert.equal(run.result.candidateReadyClaimAllowed, true);
  assert.equal(run.result.verifiedMembers.length, 2);
  const manifest = await f.read('manifest.json');
  assert.equal(manifest.status, 'OPEN');
  assert.deepEqual(manifest.delivery, f.selection.delivery);
  const inventory = await f.read('inventory.json');
  const inventoryBytes = await readFile(path.join(f.output, 'inventory.json'));
  assert.deepEqual(manifest.inventory, {
    path: 'inventory.json', bytes: inventoryBytes.length, sha256: digest(inventoryBytes),
  });
  for (const row of [...inventory.files, ...manifest.transferInventory.originals]) {
    const bytes = await readFile(path.join(f.output, row.path));
    assert.equal(row.bytes, bytes.length);
    assert.equal(row.sha256, digest(bytes));
  }
  assert.deepEqual(inventory.files.map(({ path, kind }) => ({ path, kind })), f.selection.files);
  assert.deepEqual(manifest.transferInventory.originals.map(({ path, members }) => ({ path, members })),
    f.selection.archives);
  const record = await f.read('delivery-record.json');
  assert.equal(record.files.length, 5);
  const next = await f.read('history.json');
  assert.deepEqual(next.deliveries, [record]);
  assert.equal(next.note, 'keep formatting');
  assert.deepEqual(await readFile(path.join(f.output, 'history-before.json')), f.historyBytes);
  assert.deepEqual(await readFile(f.historyPath), f.historyBytes);
  for (let i = 0; i < before.length; i++) {
    assert.deepEqual(await readFile(path.join(f.source, f.selection.files[i].path)), before[i]);
  }
  for (const history of ['history-before.json', 'history.json']) {
    const checked = spawnSync(process.execPath, [
      checker, '--verify-members', f.output, path.join(f.output, 'manifest.json'), path.join(f.output, history),
    ], { encoding: 'utf8', timeout: 15000 });
    assert.equal(checked.status, 0, checked.stdout + checked.stderr);
    const receipt = JSON.parse(checked.stdout);
    assert.equal(receipt.packageReady, true);
    assert.equal(receipt.verificationScope, 'zip-members');
  }
});

test('subsequent delivery preserves all previous records and refuses any reused ID', async t => {
  const f = await fixture(t);
  assert.equal((await f.run()).status, 0);
  const previous = await f.read('history.json');
  await writeFile(f.historyPath, json(previous));
  const frozenBytes = await readFile(f.historyPath);
  blocked(await f.run({ output: path.join(f.root, 'reused') }), 'PACKAGING_FAILED');
  f.selection.delivery.id = 'tiny-second';
  const nextOutput = path.join(f.root, 'second');
  assert.equal((await f.run({ output: nextOutput })).status, 0);
  const next = JSON.parse(await readFile(path.join(nextOutput, 'history.json')));
  assert.equal(next.deliveries.length, 2);
  assert.deepEqual(next.deliveries[0], previous.deliveries[0]);
  assert.deepEqual(await readFile(f.historyPath), frozenBytes);
});

test('explicit rebuild needs changed original pins and appends without modifying the original package', async t => {
  const f = await fixture(t);
  assert.equal((await f.run()).status, 0);
  const previous = await f.read('history.json');
  const originalLedger = await readFile(path.join(f.output, 'history.json'));
  await writeFile(f.historyPath, originalLedger);
  f.selection.delivery = { id: 'tiny-rebuilt', kind: 'rebuild', originalDeliveryId: 'tiny-original' };
  blocked(await f.run({ output: path.join(f.root, 'unchanged-rebuild') }), 'REBUILD_REUSES_ORIGINAL_PIN');
  for (const file of f.selection.files) {
    await writeFile(path.join(f.source, file.path), `new fixture:${file.path}`);
  }
  const output = path.join(f.root, 'changed-rebuild');
  assert.equal((await f.run({ output })).status, 0);
  const next = JSON.parse(await readFile(path.join(output, 'history.json')));
  assert.deepEqual(next.deliveries[0], previous.deliveries[0]);
  assert.equal(next.deliveries[1].originalDeliveryId, 'tiny-original');
  for (const old of previous.deliveries[0].files) {
    assert.notEqual(next.deliveries[1].files.find(row => row.path === old.path).sha256, old.sha256);
  }
  assert.deepEqual(await readFile(path.join(f.output, 'history.json')), originalLedger);
  assert.deepEqual(await readFile(f.historyPath), originalLedger);
});

test('existing output is never overwritten, including repeated runs and symlinks', async t => {
  const f = await fixture(t);
  assert.equal((await f.run()).status, 0);
  const original = await readFile(path.join(f.output, 'history.json'));
  blocked(await f.run(), 'PACKAGING_FAILED');
  assert.deepEqual(await readFile(path.join(f.output, 'history.json')), original);
  const alias = path.join(f.root, 'alias');
  await symlink(f.output, alias);
  blocked(await f.run({ output: alias }), 'PACKAGING_FAILED');
  assert.deepEqual(await readFile(path.join(f.output, 'history.json')), original);
});

for (const [label, mutate] of [
  ['missing kind', f => { f.selection.files[0].kind = 'source-only'; }],
  ['unknown rebuild ancestor', f => {
    f.selection.delivery = { id: 'new-rebuild', kind: 'rebuild', originalDeliveryId: 'unknown' };
  }],
  ['original with ancestor', f => { f.selection.delivery.originalDeliveryId = 'old'; }],
]) {
  test(`existing gate blocks ${label} before a new ledger or readiness is emitted`, async t => {
    const f = await fixture(t);
    mutate(f);
    const run = await f.run();
    blocked(run);
    assert.notEqual(run.result.blockers[0].code, 'PACKAGING_FAILED', 'must reach the real checker');
    assert.ok(!(await readdir(f.output)).includes('history.json'));
    assert.ok(!(await readdir(f.output)).includes('delivery-record.json'));
    assert.deepEqual(await readFile(f.historyPath), f.historyBytes);
  });
}

for (const [label, mutate] of [
  ['traversal', f => { f.selection.files[0].path = '../outside'; }],
  ['absolute path', f => { f.selection.files[0].path = '/outside'; }],
  ['backslash', f => { f.selection.archives[0].path = 'bad\\name.zip'; }],
  ['duplicate selected path', f => { f.selection.files.push(f.selection.files[0]); }],
  ['metadata collision', f => { f.selection.files[0].path = 'manifest.json'; }],
  ['file-directory collision', f => { f.selection.archives[0].path = 'models/tiny.glb/archive.zip'; }],
  ['unknown member', f => { f.selection.archives[0].members.push('unknown'); }],
  ['duplicate assignment', f => { f.selection.archives[1].members.push('models/tiny.glb'); }],
  ['unassigned file', f => { f.selection.archives[1].members = ['models/tiny.blend']; }],
  ['empty archives', f => { f.selection.archives = []; }],
  ['empty selection', f => { f.selection.files = []; }],
  ['numeric identity', f => { f.selection.delivery.id = 42; }],
  ['wrong schema', f => { f.selection.schemaVersion = 2; }],
]) {
  test(`producer rejects ${label}`, async t => {
    const f = await fixture(t);
    mutate(f);
    blocked(await f.run(), 'PACKAGING_FAILED');
    assert.deepEqual(await readFile(f.historyPath), f.historyBytes);
  });
}

for (const scenario of ['absent', 'empty', 'directory', 'escaping symlink', 'oversized']) {
  test(`producer refuses ${scenario} source bytes`, async t => {
    const f = await fixture(t);
    const target = path.join(f.source, f.selection.files[0].path);
    await rm(target);
    if (scenario === 'empty') await writeFile(target, '');
    if (scenario === 'directory') await mkdir(target);
    if (scenario === 'escaping symlink') {
      const outside = path.join(f.root, 'outside');
      await writeFile(outside, 'not authorized');
      await symlink(outside, target);
    }
    if (scenario === 'oversized') {
      await writeFile(target, '');
      await truncate(target, 64 * 1024 * 1024 + 1); // Sparse, never read.
    }
    blocked(await f.run(), 'PACKAGING_FAILED');
    assert.ok(!(await readdir(f.output)).includes('history.json'));
  });
}

test('invalid frozen ledger is rejected by gate, never repaired or replaced', async t => {
  const f = await fixture(t);
  const invalid = json({ schemaVersion: 1, deliveries: [{ id: 'prior', files: [] }] });
  await writeFile(f.historyPath, invalid);
  blocked(await f.run(), 'INVALID_HISTORY');
  assert.equal(await readFile(f.historyPath, 'utf8'), invalid);
  assert.ok(!(await readdir(f.output)).includes('history.json'));
});

test('a FIFO cannot stall packaging before the regular-file check', { skip: process.platform === 'win32' }, async t => {
  const f = await fixture(t);
  const target = path.join(f.source, f.selection.files[0].path);
  await rm(target);
  const created = spawnSync('python3', ['-c', 'import os, sys; os.mkfifo(sys.argv[1])', target]);
  assert.equal(created.status, 0);
  blocked(await f.run(), 'PACKAGING_FAILED');
});

test('missing and malformed history cannot silently become an empty ledger', async t => {
  const f = await fixture(t);
  await writeFile(f.historyPath, '{');
  blocked(await f.run(), 'PACKAGING_FAILED');
  await rm(f.historyPath);
  blocked(await f.run(), 'PACKAGING_FAILED');
});

test('unavailable Python blocks ZIP creation instead of claiming readiness', async t => {
  const f = await fixture(t);
  blocked(await f.run({ options: { env: { ...process.env, PATH: f.root } } }), 'PACKAGING_FAILED');
  assert.ok(!(await readdir(f.output)).includes('history.json'));
});

test('a successful ZIP writer producing corrupt bytes cannot bypass the existing content gate', async t => {
  const f = await fixture(t);
  const python = spawnSync('python3', ['-c', 'import sys; print(sys.executable)'], { encoding: 'utf8' });
  assert.equal(python.status, 0);
  const executable = python.stdout.trim();
  const bin = path.join(f.root, 'bin');
  await mkdir(bin);
  // Controlled fault injection: only the writer is replaced. The real existing
  // inspector still runs, on correctly outer-pinned but invalid ZIP bytes.
  await writeFile(path.join(bin, 'python3'), `#!${executable}
import json, os, pathlib, sys
if sys.argv[1] == "-c":
    root = pathlib.Path(sys.argv[3])
    for archive in json.load(sys.stdin):
        (root / archive["path"]).write_bytes(b"not a zip")
else:
    os.execv(${JSON.stringify(executable)}, [${JSON.stringify(executable)}] + sys.argv[1:])
`, { mode: 0o755 });
  const run = await f.run({ options: { env: { ...process.env, PATH: bin + path.delimiter + process.env.PATH } } });
  blocked(run, 'ARCHIVE_CONTENTS_INVALID');
  assert.equal(run.result.verified.length, 6, 'loose files, inventory and outer ZIP pins all match');
  assert.ok(!(await readdir(f.output)).includes('history.json'));
  assert.ok(!(await readdir(f.output)).includes('delivery-record.json'));
});

test('missing CLI arguments give structured failure', () => {
  const run = spawnSync(process.execPath, [producer], { encoding: 'utf8' });
  blocked({ ...run, result: JSON.parse(run.stdout) }, 'PACKAGING_FAILED');
});

test('oversized updated history leaves the new delivery record absent', async t => {
  const f = await fixture(t);
  const history = { schemaVersion: 1, deliveries: [], note: '' };
  history.note = 'x'.repeat(2 * 1024 * 1024 - Buffer.byteLength(json(history)) - 8);
  await writeFile(f.historyPath, json(history));
  blocked(await f.run(), 'PACKAGING_FAILED');
  const outputs = await readdir(f.output);
  assert.equal(outputs.includes('history.json'), false);
  assert.equal(outputs.includes('delivery-record.json'), false);
});

test('a nested output cannot supply a missing selected source', async t => {
  const f = await fixture(t);
  const original = f.selection.files[0].path;
  const generated = 'new-package/history-before.json';
  f.selection.files[0].path = generated;
  for (const archive of f.selection.archives) {
    archive.members = archive.members.map(name => name === original ? generated : name);
  }
  const output = path.join(f.source, 'new-package');
  blocked(await f.run({ output }), 'PACKAGING_FAILED');
  assert.equal((await readdir(output)).includes('delivery-record.json'), false);
});
