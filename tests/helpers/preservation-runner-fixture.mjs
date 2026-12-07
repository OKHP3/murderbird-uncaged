// Tiny repositories only: the runner, local-input gate, comparator and evaluator
// are copied verbatim. Only the owner-pinned preflight identities are replaced.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmod, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

const identity = bytes => ({
  bytes: Buffer.byteLength(bytes),
  sha256: createHash('sha256').update(bytes).digest('hex'),
});

export async function preservationRunnerFixture(t, failure) {
  const sandbox = await realpath(await mkdtemp(join(tmpdir(), 'preservation-runner-')));
  t.after(() => rm(sandbox, { recursive: true, force: true }));
  const root = join(sandbox, 'candidate');
  const existing = join(sandbox, 'existing-worktree');
  const bin = join(sandbox, 'bin');
  const realGit = execFileSync('which', ['git'], { encoding: 'utf8' }).trim();
  const env = {
    ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_'))),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_LFS_SKIP_SMUDGE: '1',
    PRESERVATION_FIXTURE_FAILURE: failure,
  };
  const git = (...args) => execFileSync(realGit, args, {
    cwd: root, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  });
  async function put(path, contents) {
    const full = join(root, path);
    await mkdir(dirname(full), { recursive: true });
    await writeFile(full, contents);
  }
  await mkdir(root);
  await put('.gitignore', 'node_modules/\ndist/\nv2/verify/outputs/\nmedia/input.txt\n');
  await put('package.json', '{"type":"module"}\n');
  await put('package-lock.json', '{}\n');
  await put('scripts/write-release-manifest.mjs', '// synthetic pinned source\n');
  const plate = '<p>synthetic plate</p>\n';
  const payload = 'tiny verified local input\n';
  await put('public/plates/index.html', plate);
  await put('media/input.txt', payload);
  const manifest = JSON.stringify({ assets: [{ path: 'media/input.txt', ...identity(payload) }] });
  for (const path of ['media/cg-publication.json', 'media/production-v37.json',
    'records/story-media-publication-2026-09-27.json']) await put(path, manifest);
  for (const name of ['run-preservation', 'local-release-inputs', 'check-preservation']) {
    await put(`v2/verify/${name}.mjs`,
      await readFile(new URL(`../../v2/verify/${name}.mjs`, import.meta.url)));
  }
  await put('v2/verify/compare-output-real.mjs',
    await readFile(new URL('../../v2/verify/compare-output.mjs', import.meta.url)));
  await put('v2/verify/compare-output.mjs', `
if (process.env.PRESERVATION_FIXTURE_FAILURE === 'comparator') {
  console.log('fixture comparator started');
  console.error('injected comparator failure');
  process.exit(43);
}
await import('./compare-output-real.mjs');
`);
  await put('scripts/project-npm.sh', `"${process.execPath}" scripts/fixture-build.mjs "$@"\n`);
  await put('scripts/fixture-build.mjs', `
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
assert.deepEqual(process.argv.slice(2), ['run', 'build']);
const side = basename(process.cwd()) === 'baseline' ? 'canonical' : 'candidate';
console.log('fixture ' + side + ' build started');
console.error('fixture ' + side + ' build diagnostic');
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', 'synthetic output\\n');
// The runner must copy the verified input and link installed packages.
assert.equal(await readFile('media/input.txt', 'utf8'), ${JSON.stringify(payload)});
assert.equal(JSON.parse(await readFile('node_modules/vite/package.json')).version, '0.0.0-fixture');
if (process.env.PRESERVATION_FIXTURE_FAILURE === side) process.exit(side === 'canonical' ? 41 : 42);
await mkdir('dist/plates', { recursive: true });
await writeFile('dist/plates/index.html', await readFile('public/plates/index.html'));
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const files = [];
for (const path of ['index.html', 'plates/index.html']) {
  const bytes = await readFile('dist/' + path);
  files.push({ path, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
}
await writeFile('dist/release.json', JSON.stringify({
  revision: git('rev-parse', 'HEAD'),
  workingTreeDirty: Boolean(git('status', '--porcelain')),
  repository: 'fixture-only', status: 'synthetic', files,
}));
`);
  for (const name of ['vite', 'three']) {
    await put(`node_modules/${name}/package.json`, '{"version":"0.0.0-fixture"}');
  }
  git('init');
  git('config', 'user.name', 'Preservation Fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  git('add', '.');
  git('commit', '-m', 'synthetic baseline');
  const baselineRevision = git('rev-parse', 'HEAD').trim();
  // The immutable production baseline cannot exist in this tiny repository.
  // This explicit preflight double is test-local; no production gate is relaxed.
  await put('v2/verify/preflight-preservation.mjs', `
import { createHash } from 'node:crypto';
export const baselineRevision = ${JSON.stringify(baselineRevision)};
export const identity = bytes => [bytes.length, createHash('sha256').update(bytes).digest('hex')];
export const preflightPreservation = async () => ({ status: 'PASS' });
`);
  await put('v2/verify/preservation-contract.json', JSON.stringify({
    id: 'synthetic-fixture-only',
    approval: { status: 'OWNER_APPROVED' },
    baselineRevision,
    toolchain: { vite: '0.0.0-fixture', three: '0.0.0-fixture' },
    exceptions: {
      'plates/index.html': identity(plate),
      'release.json': { unchangedFields: ['repository', 'status'] },
    },
  }));
  git('add', '.');
  git('commit', '-m', 'synthetic candidate');
  git('worktree', 'add', '--detach', existing, baselineRevision);
  await writeFile(join(existing, 'owner-note.txt'), 'keep this uncommitted work\n');
  const existingState = {
    registry: git('worktree', 'list', '--porcelain'),
    status: git('-C', existing, 'status', '--porcelain'),
    head: git('-C', existing, 'rev-parse', 'HEAD'),
    marker: await readFile(join(existing, '.git'), 'utf8'),
  };

  // Only removal of this run's baseline is faulted; all other Git operations
  // use the actual executable against this disposable repository.
  await mkdir(bin);
  const shim = join(bin, 'git');
  await writeFile(shim, `#!${process.execPath}
const { spawnSync } = require('node:child_process');
const { resolve, relative, isAbsolute } = require('node:path');
const args = process.argv.slice(2);
if (args[0] === 'worktree' && args[1] === 'remove') {
  const target = resolve(args.at(-1));
  const rel = relative(${JSON.stringify(join(root, 'v2/verify/outputs/preservation'))}, target);
  if (isAbsolute(rel) || !/^run-[^/]+\\/baseline$/.test(rel) || args[2] !== '--force') {
    console.error('unsafe fixture worktree removal: ' + target);
    process.exit(99);
  }
  if (process.env.PRESERVATION_FIXTURE_FAILURE === 'cleanup') {
    console.log('fixture cleanup started');
    console.error('injected cleanup failure');
    process.exit(44);
  }
}
const result = spawnSync(${JSON.stringify(realGit)}, args, { stdio: 'inherit' });
if (result.error) throw result.error;
process.exit(result.status ?? 98);
`);
  await chmod(shim, 0o755);
  env.PATH = bin + ':' + env.PATH;
  async function assertExistingUntouched() {
    assert.equal(git('-C', existing, 'status', '--porcelain'), existingState.status);
    assert.equal(git('-C', existing, 'rev-parse', 'HEAD'), existingState.head);
    assert.equal(await readFile(join(existing, '.git'), 'utf8'), existingState.marker);
    assert.equal(await readFile(join(existing, 'owner-note.txt'), 'utf8'), 'keep this uncommitted work\n');
  }
  return { root, env, git, existingState, assertExistingUntouched };
}
