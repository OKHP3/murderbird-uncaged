import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

test('literal comparator rejects metadata, missing, added and changed files', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'v2-compare-'));
  try {
    const a = join(dir, 'a'), b = join(dir, 'b'), out = join(dir, 'report.json');
    await mkdir(a); await mkdir(b);
    for (const root of [a, b]) {
      await writeFile(join(root, 'release.json'), JSON.stringify({ revision: root === a ? 'base' : 'candidate' }));
      await writeFile(join(root, 'same.bin'), Buffer.from([0, 1, 255]));
      await writeFile(join(root, 'changed.txt'), root);
    }
    await writeFile(join(a, 'missing.txt'), 'base only');
    await writeFile(join(b, 'added.txt'), 'candidate only');
    const result = spawnSync(process.execPath, ['v2/verify/compare-output.mjs', a, b, out]);
    assert.equal(result.status, 1);
    const report = JSON.parse(await readFile(out));
    assert.equal(report.status, 'FAIL');
    assert.deepEqual(Object.fromEntries(report.files.map(f => [f.path, f.status])), {
      'added.txt': 'ADDED', 'changed.txt': 'DIFFERENT', 'missing.txt': 'MISSING',
      'release.json': 'DIFFERENT', 'same.bin': 'IDENTICAL',
    });
    assert.equal(report.releaseMetadata.base.revision, 'base');
    assert.equal(report.releaseMetadata.candidate.revision, 'candidate');
    await rm(join(b, 'added.txt'));
    await writeFile(join(b, 'missing.txt'), 'base only');
    await writeFile(join(b, 'changed.txt'), a);
    await writeFile(join(b, 'release.json'), JSON.stringify({ revision: 'base' }));
    assert.equal(spawnSync(process.execPath, ['v2/verify/compare-output.mjs', a, b, out]).status, 0);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('available separate build contains only the exact runtime allowlist', async () => {
  async function walk(dir, prefix = '') {
    const files = [];
    for (const e of await readdir(dir, { withFileTypes: true })) {
      if (e.isDirectory()) files.push(...await walk(join(dir, e.name), prefix + e.name + '/'));
      else files.push(prefix + e.name);
    }
    return files.sort();
  }
  const expected = [
    'index.html', 'v2/index.html', 'v2/data/identity.json', 'v2/data/contract.json', 'v2/data/model.glb',
    ...['builder','candidate03','july-head','locked-canon','maker','mechanic'].map(id => `v2/reference/${id}`),
    ...['main.js','state.js','scene.js','style.css'].map(id => `v2/src/${id}`),
    ...['build/three.core.js','build/three.module.js','examples/jsm/loaders/GLTFLoader.js',
      'examples/jsm/utils/BufferGeometryUtils.js','examples/jsm/utils/SkeletonUtils.js'].map(id => `v2/three/${id}`),
  ].sort();
  assert.deepEqual(await walk('v2/dist'), expected);
  const identity = JSON.parse(await readFile('v2/dist/v2/data/identity.json'));
  const { createHash } = await import('node:crypto');
  const model = await readFile('v2/dist/v2/data/model.glb');
  assert.equal(model.length, identity.candidate.bytes);
  assert.equal(createHash('sha256').update(model).digest('hex'), identity.candidate.sha256);
});
