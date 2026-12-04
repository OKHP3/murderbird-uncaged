// Rebuild from local verified inputs only. Never download LFS or alter metadata.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFile, writeFile, mkdir, mkdtemp, copyFile, symlink } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, relative } from 'node:path';
const root = process.cwd();
const json = async p => JSON.parse(await readFile(p, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const identity = bytes => ({ bytes: bytes.length, sha256: sha(bytes) });
const contract = await json('v2/verify/preservation-contract.json');
const outputs = resolve('v2/verify/outputs/preservation');
await mkdir(outputs, { recursive: true });
const canonical = await mkdtemp(resolve(outputs, 'canonical-'));
const git = (cwd, ...args) => execFileSync('git', args, { cwd, maxBuffer: 8e6 });
const env = { ...process.env, GIT_LFS_SKIP_SMUDGE: '1' };
// Do not allow a CI revision override to mislabel either reconstruction.
delete env.GITHUB_SHA;
execFileSync('git', ['worktree', 'add', '--detach', canonical, contract.canonicalRevision],
  { env, stdio: 'pipe' });
const hydration = { copied: [], unavailable: [] };
const paths = git(canonical, 'ls-files', '-z').toString().split('\0').filter(Boolean);
for (const path of paths) {
  const pointer = await readFile(resolve(canonical, path));
  if (pointer.length > 1024 || !pointer.toString().startsWith('version https://git-lfs.github.com/spec/v1\n')) continue;
  const match = pointer.toString().match(/oid sha256:([a-f0-9]{64})\nsize (\d+)/);
  assert(match, `Malformed LFS pointer: ${path}`);
  let local;
  try { local = await readFile(resolve(root, path)); } catch { /* receipt records absence */ }
  if (local?.length === Number(match[2]) && sha(local) === match[1]) {
    await copyFile(resolve(root, path), resolve(canonical, path));
    hydration.copied.push({ path, ...identity(local) });
  } else hydration.unavailable.push({ path, bytes: Number(match[2]), sha256: match[1] });
}
// Both builds use one installed tree verified against every present locked package.
const lock = await json('package-lock.json');
const installed = [];
for (const [path, pin] of Object.entries(lock.packages).filter(([p]) => p)) {
  let pkg;
  try { pkg = await json(resolve(path, 'package.json')); }
  catch (error) { if (error.code === 'ENOENT' && pin.optional) continue; throw error; }
  assert.equal(pkg.version, pin.version, `Installed lock mismatch: ${path}`);
  installed.push({ path, version: pkg.version });
}
await symlink(resolve('node_modules'), resolve(canonical, 'node_modules'), 'dir');
for (const path of ['package.json', 'package-lock.json']) {
  assert((await readFile(path)).equals(git(root, 'show', `${contract.canonicalRevision}:${path}`)),
    `Not canonical: ${path}`);
}
const commands = [];
function run(command, args, cwd, expected = 0) {
  const result = spawnSync(command, args, { cwd, env, encoding: 'utf8', maxBuffer: 16e6 });
  const log = (result.stdout || '') + (result.stderr || '');
  const path = resolve(outputs, `command-${commands.length + 1}.log`);
  commands.push({ command: [command, ...args].join(' '), cwd: relative(root, cwd) || '.',
    exit: result.status, expectedExit: expected, log: relative(root, path), logSha256: sha(log),
    tail: log.trim().split('\n').slice(-8) });
  // Logs are generated evidence, not source files.
  return writeFile(path, log).then(() => {
    console.log(commands.at(-1));
    assert.equal(result.status, expected, result.error?.message || log.slice(-4000));
  });
}
await run('npm', ['run', 'build'], canonical);
await run('npm', ['run', 'build'], root);
const literalPath = 'v2/verify/preservation-literal-comparison.json';
await run(process.execPath, ['v2/verify/compare-output.mjs',
  relative(root, resolve(canonical, 'dist')), 'dist', literalPath], root, 1);
const report = await json(literalPath);
const historical = await json('v2/verify/root-output-comparison.json');
// Historical baseline pins protect against a self-consistent but wrong rebuild.
const audited = historical.files.filter(f => f.base && f.path !== 'release.json');
const rebuilt = report.files.filter(f => f.base && f.path !== 'release.json');
const canonicalMatchesAudit = audited.length === rebuilt.length &&
  audited.every(f => JSON.stringify(f.base) === JSON.stringify(rebuilt.find(g => g.path === f.path)?.base));
assert(canonicalMatchesAudit, 'Canonical reconstruction differs from audited baseline');
const observe = cwd => ({
  revision: git(cwd, 'rev-parse', 'HEAD').toString().trim(),
  workingTreeDirty: Boolean(git(cwd, 'status', '--porcelain').toString().trim()),
});
const observation = {
  canonicalDependencyFiles: true, lockedInstalledPackages: true, canonicalMatchesAudit,
  vite: (await json('node_modules/vite/package.json')).version,
  node: process.version, installed,
  base: observe(canonical), candidate: observe(root),
  plateSource: identity(await readFile('public/plates/index.html')),
  hydration,
  canonicalDirectory: relative(root, canonical),
  commands,
};
await writeFile('v2/verify/preservation-inputs.json', JSON.stringify(observation, null, 2) + '\n');
await run(process.execPath, ['v2/verify/check-preservation.mjs', literalPath,
  'v2/verify/preservation-inputs.json', 'v2/verify/preservation-result.json'], root);
await writeFile('v2/verify/preservation-commands.json', JSON.stringify(commands, null, 2) + '\n');
console.log('Approved-contract PASS. Literal parity remains FAIL; see both retained reports.');
