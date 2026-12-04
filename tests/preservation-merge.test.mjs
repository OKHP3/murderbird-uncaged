import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, writeFile, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { identity, preflightPreservation, sourcePins } from '../v2/verify/preflight-preservation.mjs';
import { verifyInput } from '../v2/verify/local-release-inputs.mjs';

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'preservation-preflight-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  for (const path of Object.keys(sourcePins)) {
    const bytes = await readFile(path);
    await mkdir(dirname(join(root, path)), { recursive: true });
    await writeFile(join(root, path), bytes);
  }
  return root;
}

test('bounded source preflight passes approved inputs without claiming reconstruction', async t => {
  const root = await fixture(t);
  const result = await preflightPreservation(root);
  assert.equal(result.status, 'PASS');
  assert.equal(result.reconstruction, 'NOT RUN');
});

for (const path of Object.keys(sourcePins)) {
  test(`merge preflight rejects changed ${path}`, async t => {
    const root = await fixture(t);
    await writeFile(join(root, path), Buffer.concat([await readFile(join(root, path)), Buffer.from('\n')]));
    const result = await preflightPreservation(root);
    assert.equal(result.status, 'FAIL');
    assert(result.checks.some(check => check.name === path && check.status === 'FAIL'));
  });
}

test('missing and oversized inputs fail rather than being skipped', async t => {
  const root = await fixture(t);
  await rm(join(root, 'public/plates/index.html'));
  await writeFile(join(root, 'package.json'), Buffer.alloc(1_000_001));
  const result = await preflightPreservation(root);
  assert.equal(result.status, 'FAIL');
  assert.equal(result.checks.filter(check => check.status === 'FAIL').length, 2);
});

test('installed dependency mismatch and missing required packages fail', async t => {
  const root = await fixture(t);
  assert.equal((await preflightPreservation(root, { installed: true })).status, 'FAIL');
  const lock = JSON.parse(await readFile(join(root, 'package-lock.json')));
  for (const [path, pin] of Object.entries(lock.packages).filter(([path, pin]) => path && !pin.optional)) {
    await mkdir(join(root, path), { recursive: true });
    await writeFile(join(root, path, 'package.json'), JSON.stringify({ version: pin.version }));
  }
  assert.equal((await preflightPreservation(root, { installed: true })).status, 'PASS');
  await writeFile(join(root, 'node_modules/vite/package.json'), '{"version":"8.4.0"}');
  assert.equal((await preflightPreservation(root, { installed: true })).status, 'FAIL');
});

test('release input gate rejects missing, pointer, corrupt and wrong-length bytes', async t => {
  const root = await mkdtemp(join(tmpdir(), 'preservation-inputs-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const bytes = Buffer.from('payload');
  const pin = { path: 'input.bin', bytes: bytes.length, sha256: identity(bytes)[1] };
  await assert.rejects(verifyInput(root, pin));
  await writeFile(join(root, pin.path), 'version https://git-lfs.github.com/spec/v1\n');
  await assert.rejects(verifyInput(root, pin));
  await writeFile(join(root, pin.path), 'PAYLOAD');
  await assert.rejects(verifyInput(root, pin), /hash/);
  await writeFile(join(root, pin.path), bytes);
  await verifyInput(root, pin);
  await assert.rejects(verifyInput(root, { ...pin, path: '../escape' }), /Unsafe/);
});

test('unavailable canonical inputs block reconstruction with exit 2 and no build output', async t => {
  const root = await fixture(t);
  const lock = JSON.parse(await readFile(join(root, 'package-lock.json')));
  for (const [path, pin] of Object.entries(lock.packages).filter(([path, pin]) => path && !pin.optional)) {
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

test('source pins match the canonical dependency and truthful metadata generator bytes', async () => {
  for (const path of ['package.json', 'package-lock.json', 'scripts/write-release-manifest.mjs']) {
    assert.deepEqual(identity(await readFile(path)), sourcePins[path]);
  }
});

test('merge workflow runs the preservation checks without release assets', async () => {
  const workflow = await readFile('.github/workflows/validate.yml', 'utf8');
  const mergeJob = workflow.split('  test:')[1].split('  build:')[0];
  assert.match(mergeJob, /node v2\/verify\/preflight-preservation\.mjs\n/);
  assert.match(mergeJob, /node v2\/verify\/preflight-preservation\.mjs --installed/);
  assert.match(mergeJob, /node --test tests\/\*\.test\.mjs v2\/verify\/preservation\.test\.mjs/);
  assert.doesNotMatch(mergeJob, /continue-on-error|git lfs pull|run-preservation|npm run build/);
  assert.match(workflow, /if: github\.event_name == 'workflow_dispatch' && inputs\.publish_pages && github\.ref == 'refs\/heads\/main'/);
});

test('real manifest generation keeps observed revision, dirty state and inventory', async t => {
  const root = await mkdtemp(join(tmpdir(), 'preservation-metadata-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'pipe' }).toString().trim();
  git('init');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-m', 'fixture');
  await mkdir(join(root, 'dist'));
  await writeFile(join(root, '.gitignore'), 'dist/\n.gitignore\n');
  await writeFile(join(root, 'dist/payload.txt'), 'payload');
  const generator = new URL('../scripts/write-release-manifest.mjs', import.meta.url);
  const env = { ...process.env };
  delete env.GITHUB_SHA;
  const run = () => spawnSync(process.execPath, [generator.pathname], { cwd: root, env, encoding: 'utf8' });
  assert.equal(run().status, 0);
  const clean = JSON.parse(await readFile(join(root, 'dist/release.json')));
  assert.equal(clean.revision, git('rev-parse', 'HEAD'));
  assert.equal(clean.workingTreeDirty, false);
  assert.deepEqual(clean.files, [{ path: 'payload.txt', bytes: 7, sha256: identity(Buffer.from('payload'))[1] }]);
  await writeFile(join(root, 'uncommitted.txt'), 'dirty');
  assert.equal(run().status, 0);
  const dirty = JSON.parse(await readFile(join(root, 'dist/release.json')));
  assert.equal(dirty.workingTreeDirty, true);
  assert.equal(dirty.repository, clean.repository);
  assert.equal(dirty.status, clean.status);
});
