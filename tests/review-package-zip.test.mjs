import assert from 'node:assert/strict';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { blocked, fixture, pin, zip } from './review-package-fixture.mjs';

async function contentsBlocked(f, detail) {
  const result = await f.check();
  blocked(result, 'ARCHIVE_CONTENTS_INVALID', 'package.zip');
  // Both loose-file pins and the updated archive pin are correct.
  assert.equal(result.verified.length, 5);
  assert.equal(result.verifiedMembers.length, 0);
  assert.match(result.blockers.find(b => b.code === 'ARCHIVE_CONTENTS_INVALID').detail, detail);
  return result;
}

for (const name of ['model.glb', 'model.blend', 'review.png']) {
  test(`correctly pinned ZIP missing selected ${name} is blocked`, async t => {
    const f = await fixture(t);
    await f.saveZip(f.entries.filter(e => e.name !== name));
    await contentsBlocked(f, /ZIP files differ/);
  });
}

test('empty but correctly pinned ZIP cannot establish package readiness', async t => {
  const f = await fixture(t);
  await f.saveZip([]);
  await contentsBlocked(f, /ZIP files differ/);
});

test('unexpected regular members are refused, even with a correct archive pin', async t => {
  const f = await fixture(t);
  await f.saveZip([...f.entries, { name: 'unselected.txt', data: 'extra' }]);
  await contentsBlocked(f, /ZIP files differ/);
});

for (const [label, extra] of [
  ['duplicate files', { name: 'model.glb', data: 'duplicate' }],
  ['file-directory collisions', { name: 'model.glb/', mode: 0o40755 }],
]) {
  test(`rejects ${label} before approving contents`, async t => {
    const f = await fixture(t);
    await f.saveZip([...f.entries, extra]);
    await contentsBlocked(f, /duplicate ZIP member/);
  });
}

for (const name of [
  '../escape', '/absolute', 'C:\\escape', 'C:escape', 'a\\b',
  'a/../escape', './model.glb', 'a//b', 'a/./b', 'nul\0suffix',
  '../unsafe/', '/unsafe/', 'bad//',
]) {
  test(`rejects unsafe ZIP path ${JSON.stringify(name)}`, async t => {
    const f = await fixture(t);
    await f.saveZip([...f.entries, {
      name, data: '', mode: name.endsWith('/') ? 0o40755 : 0o100644,
    }]);
    await contentsBlocked(f, /unsafe archive member path/);
  });
}

for (const [label, overrides, detail] of [
  ['symlink', { mode: 0o120777 }, /symlink refused/],
  ['FIFO', { mode: 0o010644 }, /special ZIP member refused/],
  ['device', { mode: 0o020644 }, /special ZIP member refused/],
  ['encrypted entry', { flags: 1 }, /encrypted ZIP refused/],
  ['directory disguised as a file', { mode: 0o40755 }, /directory type\/path mismatch/],
  ['unsupported compression', { method: 99 }, /invalid ZIP/],
  ['bad CRC', { crc: 0 }, /invalid ZIP/],
]) {
  test(`rejects a selected ${label}`, async t => {
    const f = await fixture(t);
    await f.saveZip(f.entries.map((entry, i) => i === 0 ? { ...entry, ...overrides } : entry));
    await contentsBlocked(f, detail);
  });
}

test('selected bytes inside ZIP must match loose-file hashes', async t => {
  const f = await fixture(t);
  await f.saveZip(f.entries.map((entry, i) => i === 0
    ? { ...entry, data: Buffer.alloc(entry.data.length, 120) } : entry));
  await contentsBlocked(f, /member SHA-256 mismatch/);
});

test('selected bytes inside ZIP must match loose-file sizes', async t => {
  const f = await fixture(t);
  await f.saveZip(f.entries.map((entry, i) => i === 0 ? { ...entry, data: 'short' } : entry));
  await contentsBlocked(f, /member byte count mismatch/);
});

for (const [label, payload] of [
  ['non-ZIP', Buffer.from('not a ZIP')],
  ['truncated ZIP', zip([{ name: 'tiny', data: 'x' }]).subarray(0, -8)],
]) {
  test(`correct archive pin cannot hide a ${label} container`, async t => {
    const f = await fixture(t);
    await f.saveZip(payload);
    await contentsBlocked(f, /invalid ZIP/);
  });
}

test('stored and deflated ZIPs and explicit safe directories pass', async t => {
  const f = await fixture(t);
  for (const method of [0, 8]) {
    await f.saveZip([
      { name: 'safe/', mode: 0o40755 },
      ...f.entries.map(entry => ({ ...entry, method })),
    ]);
    assert.equal((await f.check()).packageReady, true);
  }
});

test('duplicate directories and directories containing data are refused', async t => {
  const f = await fixture(t);
  await f.saveZip([...f.entries,
    { name: 'safe/', mode: 0o40755 }, { name: 'safe/', mode: 0o40755 }]);
  await contentsBlocked(f, /duplicate ZIP member/);
  await f.saveZip([...f.entries, { name: 'safe/', mode: 0o40755, data: 'hidden' }]);
  await contentsBlocked(f, /directory contains data/);
});

test('directory cannot substitute for a selected model', async t => {
  const f = await fixture(t);
  await f.saveZip(f.entries.map((entry, i) => i === 0
    ? { name: entry.name + '/', mode: 0o40755 } : entry));
  await contentsBlocked(f, /ZIP files differ/);
});

test('multipart ZIPs cover selected files exactly once', async t => {
  const f = await fixture(t);
  f.manifest.transferInventory.originals = [];
  await f.saveZip(f.entries.slice(0, 2), 'models.zip', ['model.glb', 'model.blend']);
  await f.saveZip(f.entries.slice(2), 'sheets.zip', ['review.png']);
  const result = await f.check();
  assert.equal(result.packageReady, true, JSON.stringify(result));
  assert.equal(result.verifiedMembers.length, 2);
  await f.saveZip(f.entries, 'sheets.zip', f.files.map(file => file.path));
  blocked(await f.check(), 'DUPLICATE_ARCHIVE_ASSIGNMENT', 'model.glb');
});

test('nested member paths match exactly; basename-only substitutes cannot pass', async t => {
  const f = await fixture(t);
  for (let i = 0; i < f.files.length; i++) {
    const oldPath = f.files[i].path;
    const name = `selected/${oldPath}`;
    await mkdir(path.join(f.root, 'selected'), { recursive: true });
    await writeFile(path.join(f.root, name), f.entries[i].data);
    await rm(path.join(f.root, oldPath));
    f.files[i].path = name;
    f.entries[i].name = name;
  }
  await f.saveInventory();
  await f.saveZip(f.entries.map(entry => ({ ...entry, method: 8 })));
  assert.equal((await f.check()).packageReady, true);
  await f.saveZip(f.entries.map(entry => ({ ...entry, name: path.basename(entry.name) })));
  await contentsBlocked(f, /ZIP files differ/);
});

test('local ZIP header names cannot disagree with the pinned central index', async t => {
  const f = await fixture(t);
  const bytes = zip(f.entries);
  bytes[30] ^= 1; // Change first local filename, not the central-directory name.
  await f.saveZip(bytes);
  await contentsBlocked(f, /invalid ZIP/);
});

test('missing, unsafe, unselected, and duplicate archive assignments fail closed', async t => {
  const f = await fixture(t);
  const archive = f.manifest.transferInventory.originals[0];
  for (const members of [undefined, [], 'model.glb']) {
    archive.members = members;
    blocked(await f.check(), 'ARCHIVE_MEMBERS_REQUIRED', 'package.zip');
  }
  for (const member of ['../escape', 'unselected.txt', null]) {
    archive.members = ['model.glb', 'model.blend', 'review.png', member];
    blocked(await f.check(), 'INVALID_ARCHIVE_MEMBER', 'package.zip');
  }
  archive.members = ['model.glb', 'model.glb', 'model.blend', 'review.png'];
  blocked(await f.check(), 'DUPLICATE_ARCHIVE_ASSIGNMENT', 'model.glb');
  archive.members = ['model.glb', 'model.blend'];
  blocked(await f.check(), 'UNASSIGNED_SELECTED_FILE', 'review.png');
});

test('archive and expanded-byte safety limits do not require large fixtures', async t => {
  const f = await fixture(t);
  await f.saveZip(f.entries.map((entry, i) => i === 0
    ? { ...entry, size: 2 * 1024 * 1024 * 1024 + 1 } : entry));
  await contentsBlocked(f, /expanded size exceeds safety limit/);
  f.manifest.transferInventory.originals[0].bytes = 512 * 1024 * 1024 + 1;
  blocked(await f.check(), 'SAFETY_LIMIT', 'package.zip');
  f.files[0].bytes = 2 * 1024 * 1024 * 1024 + 1;
  await f.saveInventory();
  blocked(await f.check(), 'SAFETY_LIMIT', 'selection');
});

test('entry-count limit rejects many empty directories without expanding data', async t => {
  const f = await fixture(t);
  await f.saveZip([
    ...f.entries,
    ...Array.from({ length: 10000 }, (_, i) => ({ name: `d${i}/`, mode: 0o40755 })),
  ]);
  await contentsBlocked(f, /entry count exceeds safety limit/);
});

test('CLI reports member failures and fails closed without Python', async t => {
  const f = await fixture(t);
  await f.saveZip(f.entries.slice(0, 2));
  const args = await f.cliInputs();
  const cli = spawnSync(process.execPath, args, { encoding: 'utf8' });
  assert.equal(cli.status, 1, cli.stderr);
  blocked(JSON.parse(cli.stdout), 'ARCHIVE_CONTENTS_INVALID', 'package.zip');
  const unavailable = spawnSync(process.execPath, args, {
    encoding: 'utf8', env: { ...process.env, PATH: f.root },
  });
  assert.equal(unavailable.status, 1);
  const result = JSON.parse(unavailable.stdout);
  blocked(result, 'ARCHIVE_CONTENTS_INVALID', 'package.zip');
  assert.match(result.blockers.find(b => b.code === 'ARCHIVE_CONTENTS_INVALID').detail, /unavailable/);
});

test('inspector never extracts or modifies package bytes', async t => {
  const f = await fixture(t);
  const before = await Promise.all(['package.zip', ...f.files.map(file => file.path)]
    .map(name => readFile(path.join(f.root, name))));
  assert.equal((await f.check()).packageReady, true);
  const names = ['package.zip', ...f.files.map(file => file.path)];
  for (let i = 0; i < names.length; i++) {
    assert.deepEqual(await readFile(path.join(f.root, names[i])), before[i]);
  }
  // Repinning the loose file alone must not repin its archived member.
  const changed = Buffer.from('changed model');
  await writeFile(path.join(f.root, f.files[0].path), changed);
  Object.assign(f.files[0], pin(f.files[0].path, changed));
  await f.saveInventory();
  await contentsBlocked(f, /member byte count mismatch|member SHA-256 mismatch/);
});
