import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { checkReviewPackage } from '../scripts/check-review-package.mjs';

const pin = (name, bytes) => ({
  path: name, bytes: bytes.length,
  sha256: createHash('sha256').update(bytes).digest('hex'),
});
const json = value => Buffer.from(JSON.stringify(value));
const script = new URL('../scripts/check-review-package.mjs', import.meta.url);

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'review-package-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = [];
  for (const [name, kind, data] of [
    ['model.glb', 'runtime-glb', Buffer.from('glTF fixture')],
    ['model.blend', 'portable-native', Buffer.from('BLENDER fixture')],
    ['review.png', 'comparison-sheet', Buffer.from('sheet fixture')],
  ]) {
    await writeFile(path.join(root, name), data);
    files.push({ ...pin(name, data), kind });
  }
  // A real, empty ZIP container. Archive contents/model validity are separate gates.
  const zip = Buffer.alloc(22);
  zip.writeUInt32LE(0x06054b50);
  await writeFile(path.join(root, 'package.zip'), zip);
  const inventory = json({ schemaVersion: 1, files });
  await writeFile(path.join(root, 'inventory.json'), inventory);
  const manifest = {
    schemaVersion: 1, status: 'ADMINISTRATIVELY_CLOSED',
    delivery: { id: 'fixture-original', kind: 'original' },
    inventory: pin('inventory.json', inventory),
    transferInventory: { originals: [pin('package.zip', zip)] },
  };
  const history = { schemaVersion: 1, deliveries: [] };
  return {
    root, manifest, history, files,
    check: () => checkReviewPackage({ root, manifest, history }),
    async saveInventory() {
      const bytes = json({ schemaVersion: 1, files });
      await writeFile(path.join(root, 'inventory.json'), bytes);
      manifest.inventory = pin('inventory.json', bytes);
    },
  };
}

function blocked(result, code, name) {
  assert.equal(result.packageReady, false);
  assert.equal(result.candidateReadyClaimAllowed, false);
  assert.ok(result.blockers.some(item => item.code === code && (!name || item.path === name)),
    JSON.stringify(result.blockers));
}

test('verified tiny package passes without turning readiness into administrative closeout', async t => {
  const f = await fixture(t);
  f.manifest.status = 'OPEN';
  const result = await f.check();
  assert.equal(result.packageReady, true);
  assert.equal(result.candidateReadyClaimAllowed, true);
  assert.equal(result.administrativeCloseout, 'OPEN');
  assert.equal(result.verified.length, 5);
});

for (const name of ['package.zip', 'model.glb', 'model.blend', 'review.png']) {
  test(`inventory and administrative closeout cannot replace absent ${name}`, async t => {
    const f = await fixture(t);
    await rm(path.join(f.root, name));
    f.manifest.candidateDeliveryStatus = 'CANDIDATE_READY';
    f.manifest.inventory.verification = { missing: 0, verifiedPresent: 4 };
    const result = await f.check();
    blocked(result, 'BYTES_UNAVAILABLE', name);
    assert.equal(result.administrativeCloseout, 'ADMINISTRATIVELY_CLOSED');
  });
}

test('stale Library registration and prior PASS receipt are not current bytes', async t => {
  const f = await fixture(t);
  assert.equal((await f.check()).packageReady, true);
  f.manifest.library = { registered: true, status: 'PASS', url: 'https://fixture.invalid/lost.zip' };
  f.manifest.retention = { independentBackupVerified: true, receipt: { status: 'PASS' } };
  await rm(path.join(f.root, 'package.zip'));
  blocked(await f.check(), 'BYTES_UNAVAILABLE', 'package.zip');
});

for (const name of ['inventory.json', 'package.zip', 'model.glb', 'model.blend', 'review.png']) {
  test(`rejects same-size hash mismatch in ${name}`, async t => {
    const f = await fixture(t);
    const target = path.join(f.root, name);
    const bytes = await readFile(target);
    bytes[bytes.length - 1] ^= 1;
    await writeFile(target, bytes);
    blocked(await f.check(), 'HASH_MISMATCH', name);
  });
}

test('rejects truncated bytes even when the declared hash is updated', async t => {
  const f = await fixture(t);
  const bytes = Buffer.from('x');
  await writeFile(path.join(f.root, 'model.glb'), bytes);
  f.files[0].sha256 = pin('model.glb', bytes).sha256;
  await f.saveInventory();
  blocked(await f.check(), 'SIZE_MISMATCH', 'model.glb');
});

test('rebuild needs a new delivery ID and new pins, not overwritten original identity', async t => {
  const f = await fixture(t);
  f.history.deliveries.push({
    id: f.manifest.delivery.id,
    files: structuredClone([...f.files, ...f.manifest.transferInventory.originals]),
  });
  assert.equal((await f.check()).packageReady, true);
  for (const entry of [...f.files, ...f.manifest.transferInventory.originals]) {
    const bytes = Buffer.from(`rebuilt fixture: ${entry.path}`);
    await writeFile(path.join(f.root, entry.path), bytes);
    Object.assign(entry, pin(entry.path, bytes));
  }
  await f.saveInventory();
  blocked(await f.check(), 'DELIVERY_IDENTITY_REUSED');
  f.manifest.delivery.kind = 'rebuild';
  f.manifest.delivery.originalDeliveryId = 'fixture-original';
  blocked(await f.check(), 'REBUILD_IDENTITY_REUSED');
  f.manifest.delivery.id = 'fixture-rebuilt';
  assert.equal((await f.check()).packageReady, true);
  assert.equal(f.history.deliveries[0].id, 'fixture-original');
  assert.notEqual(f.history.deliveries[0].files[0].sha256, f.files[0].sha256);
});

test('current and historical deliveries require stable scalar identities', async t => {
  const f = await fixture(t);
  f.manifest.delivery.id = 42;
  f.history.deliveries = [{ id: 42, files: [...f.files, ...f.manifest.transferInventory.originals] }];
  assert.equal((await f.check()).packageReady, true);
  f.history.deliveries[0].id = '42';
  blocked(await f.check(), 'DELIVERY_IDENTITY_REQUIRED');
  f.history.deliveries = [];
  for (const id of ['   ', {}, [], true, 0]) {
    f.manifest.delivery.id = id;
    blocked(await f.check(), 'DELIVERY_IDENTITY_REQUIRED');
    f.manifest.delivery.id = 'fixture-original';
    f.history.deliveries = [{ id, files: f.files }];
    blocked(await f.check(), 'INVALID_HISTORY');
    f.history.deliveries = [];
  }
});

test('a new rebuild label alone cannot reuse original pins', async t => {
  const f = await fixture(t);
  f.history.deliveries.push({
    id: 'fixture-original', files: structuredClone([...f.files, ...f.manifest.transferInventory.originals]),
  });
  f.manifest.delivery = { id: 'fixture-rebuilt', kind: 'rebuild', originalDeliveryId: 'fixture-original' };
  blocked(await f.check(), 'REBUILD_REUSES_ORIGINAL_PIN');
  f.manifest.delivery.originalDeliveryId = 'unknown';
  blocked(await f.check(), 'ORIGINAL_IDENTITY_REQUIRED');
});

test('only recorded legacy numeric IDs remain eligible and originals omit predecessor IDs', async t => {
  const f = await fixture(t);
  f.manifest.delivery.id = 42;
  blocked(await f.check(), 'DELIVERY_IDENTITY_REQUIRED');
  f.manifest.delivery = { id: 'new', kind: 'original', originalDeliveryId: 'old' };
  blocked(await f.check(), 'UNEXPECTED_ORIGINAL_ID');
});

test('frozen history must contain valid identities and unambiguous file paths', async t => {
  const f = await fixture(t);
  const file = f.files[0];
  for (const entry of [
    { id: true, files: [file] },
    { id: 'prior', files: [{ ...file, path: true }] },
    { id: 'prior', files: [{ ...file, path: '../model.glb' }] },
    { id: 'prior', files: [file, { ...file, sha256: '0'.repeat(64) }] },
  ]) {
    f.history.deliveries = [entry];
    blocked(await f.check(), 'INVALID_HISTORY');
  }
});

test('NUL history paths cannot bypass unchanged rebuild pin checks', async t => {
  const f = await fixture(t);
  const originalPins = structuredClone([...f.files, ...f.manifest.transferInventory.originals]);
  f.history.deliveries = [{ id: 'fixture-original', files: originalPins }];
  f.manifest.delivery = {
    id: 'fixture-rebuilt', kind: 'rebuild', originalDeliveryId: 'fixture-original',
  };
  blocked(await f.check(), 'REBUILD_REUSES_ORIGINAL_PIN');

  for (const original of originalPins) original.path += '\0';
  blocked(await f.check(), 'INVALID_HISTORY');

  const manifestPath = path.join(f.root, 'manifest.json');
  const historyPath = path.join(f.root, 'history.json');
  await writeFile(manifestPath, json(f.manifest));
  await writeFile(historyPath, json(f.history));
  const cli = spawnSync(process.execPath, [script.pathname, f.root, manifestPath, historyPath],
    { encoding: 'utf8' });
  assert.equal(cli.status, 1, cli.stderr);
  blocked(JSON.parse(cli.stdout), 'INVALID_HISTORY');
});

test('empty or incomplete selection and missing identity evidence fail closed', async t => {
  const f = await fixture(t);
  f.files.length = 0;
  await f.saveInventory();
  f.manifest.transferInventory.originals = [];
  delete f.manifest.delivery;
  const result = await f.check();
  for (const code of ['EMPTY_INVENTORY', 'ARCHIVES_REQUIRED', 'DELIVERY_IDENTITY_REQUIRED',
    'MISSING_KIND:runtime-glb', 'MISSING_KIND:portable-native', 'MISSING_KIND:comparison-sheet']) {
    blocked(result, code);
  }
  delete f.history.deliveries;
  blocked(await f.check(), 'INVALID_HISTORY');
});

test('directory placeholders do not count as binary files', async t => {
  const f = await fixture(t);
  await rm(path.join(f.root, 'model.glb'));
  await mkdir(path.join(f.root, 'model.glb'));
  blocked(await f.check(), 'NOT_A_FILE', 'model.glb');
});

test('missing inventory and source-only inventories cannot pass', async t => {
  const f = await fixture(t);
  await rm(path.join(f.root, 'inventory.json'));
  blocked(await f.check(), 'BYTES_UNAVAILABLE', 'inventory.json');
  for (const file of f.files) file.kind = 'editable-source-or-contract';
  await f.saveInventory();
  blocked(await f.check(), 'MISSING_KIND:comparison-sheet');
});

test('malformed pins, duplicate records and unsafe paths fail closed', async t => {
  const f = await fixture(t);
  f.files[0].sha256 = 'not-a-hash';
  f.files[1].path = '../outside.blend';
  f.files.push(structuredClone(f.files[2]));
  await f.saveInventory();
  const result = await f.check();
  blocked(result, 'INVALID_PIN');
  blocked(result, 'UNSAFE_PATH', '../outside.blend');
  blocked(result, 'DUPLICATE_FILE', 'review.png');
});

test('malformed records and unknown schemas fail without granting readiness', async t => {
  const f = await fixture(t);
  f.files[0] = null;
  f.manifest.schemaVersion = 99;
  await f.saveInventory();
  blocked(await f.check(), 'INVALID_PIN');
  blocked(await f.check(), 'INVALID_MANIFEST');
  const inventory = json({ schemaVersion: 99, files: f.files });
  await writeFile(path.join(f.root, 'inventory.json'), inventory);
  f.manifest.inventory = pin('inventory.json', inventory);
  blocked(await f.check(), 'INVALID_INVENTORY_SCHEMA');
});

test('reusing a recorded numeric delivery ID with a different file hash is blocked', async t => {
  const f = await fixture(t);
  const previousFiles = structuredClone([...f.files, ...f.manifest.transferInventory.originals]);
  f.manifest.delivery.id = 42;
  f.history.deliveries = [{ id: 42, files: previousFiles }];
  assert.equal((await f.check()).packageReady, true);

  previousFiles[0].sha256 = '0'.repeat(64);
  blocked(await f.check(), 'DELIVERY_IDENTITY_REUSED');
});

test('CLI blocks candidate-ready claims with nonzero exit and structured evidence', async t => {
  const f = await fixture(t);
  const manifestPath = path.join(f.root, 'manifest.json');
  const historyPath = path.join(f.root, 'history.json');
  await writeFile(manifestPath, json(f.manifest));
  await writeFile(historyPath, json(f.history));
  const run = () => spawnSync(process.execPath, [script.pathname, f.root, manifestPath, historyPath],
    { encoding: 'utf8' });
  const pass = run();
  assert.equal(pass.status, 0, pass.stderr);
  assert.equal(JSON.parse(pass.stdout).packageReady, true);
  await rm(path.join(f.root, 'review.png'));
  const fail = run();
  assert.equal(fail.status, 1);
  blocked(JSON.parse(fail.stdout), 'BYTES_UNAVAILABLE', 'review.png');
  await writeFile(manifestPath, '{');
  const malformed = run();
  assert.equal(malformed.status, 1);
  blocked(JSON.parse(malformed.stdout), 'INVALID_MANIFEST');
  await writeFile(manifestPath, json(f.manifest));
  await rm(historyPath);
  const missingHistory = run();
  assert.equal(missingHistory.status, 1);
  blocked(JSON.parse(missingHistory.stdout), 'INVALID_HISTORY');
});

test('historical v2 closeout preserves missing-output facts, not candidate readiness', async () => {
  // Read tracked metadata only: do not verify, rebuild or require lost real models.
  const manifest = JSON.parse(await readFile(new URL('../v2/manifest.json', import.meta.url)));
  const materials = JSON.parse(await readFile(new URL('../v2/model/materials/materials-01.json', import.meta.url)));
  assert.equal(manifest.status, 'CLOSED_BY_OWNER_DIRECTION_WITH_LOST_OUTPUTS');
  assert.match(manifest.closeoutDecision.scope, /Administrative closeout only; no candidate acceptance/);
  assert.match(manifest.candidateDeliveryStatus, /^INCOMPLETE/);
  assert.equal(manifest.inventory.verification.measuredBinaryBytes, null);
  assert.equal(manifest.inventory.verification.measuredBinarySha256, null);
  assert.equal(manifest.retention.independentBackupVerified, false);
  assert.match(materials.inputs.identity, /Rebuilt.*not the original/);
  assert.match(manifest.closeoutDecision.rebuild, /new hashes/);
  for (const kind of ['runtime-glb', 'portable-native', 'comparison-sheet']) {
    assert.ok(materials.files.some(file => file.kind === kind), kind);
  }
  for (const era of manifest.eras) {
    assert.ok(materials.files.some(file => file.path === era.model));
    assert.ok(materials.files.some(file => file.path === era.portableNative));
  }
});
