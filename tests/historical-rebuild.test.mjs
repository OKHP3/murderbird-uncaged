import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { readHistoricalManifests, verifyCheckout, verifyOutputs } from '../v2/verify/verify-historical-rebuild.mjs';

test('the archived rebuilds use distinct, immutable revisions and inventories', async () => {
  const { base, candidate } = await readHistoricalManifests();
  assert.equal(base.revision, 'ff6262f692d6ef6ab32e75af3b11f562e948b7bd');
  assert.equal(candidate.revision, 'c5121c92a022ac3ac5bda74c3d7ee16c9252dedc');
  assert.equal(base.files.length, 168);
  assert.equal(candidate.files.length, 168);
});

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'historical-exhibit-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const payload = Buffer.from('plate');
  const files = [{ path: 'plate', bytes: payload.length, sha256: createHash('sha256').update(payload).digest('hex') }];
  const historical = { revision: 'fixture', workingTreeDirty: true, repository: 'fixture', status: 'historical', files };
  const cleanManifest = { ...historical, workingTreeDirty: false };
  await writeFile(join(dir, 'plate'), payload);
  await writeFile(join(dir, 'release.json'), JSON.stringify(cleanManifest, null, 2) + '\n');
  return { dir, historical };
}

test('a clean reconstruction can reproduce a historically dirty checkout', async t => {
  const { dir, historical } = await fixture(t);
  assert.equal(await verifyOutputs(dir, historical, false), 2);
  await assert.rejects(verifyOutputs(dir, historical, true), /Historical build output differs/);
});

test('a changed payload or undeclared output fails even when the manifest is unchanged', async t => {
  const { dir, historical } = await fixture(t);
  await writeFile(join(dir, 'extra'), '');
  await assert.rejects(verifyOutputs(dir, historical, false), /Historical build output differs/);
  await rm(join(dir, 'extra'));
  await writeFile(join(dir, 'plate'), 'other');
  await assert.rejects(verifyOutputs(dir, historical, false), /Historical build output differs/);
});

test('a different checkout cannot stand in for the historical candidate', async t => {
  const { dir, historical } = await fixture(t);
  const git = (...args) => execFileSync('git', args, { cwd: dir, stdio: 'pipe' });
  git('init', '--quiet');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
    'commit', '--quiet', '--allow-empty', '-m', 'unrelated checkout');
  await assert.rejects(verifyCheckout(dir, 'candidate', historical), /isolated historical candidate/);
});
