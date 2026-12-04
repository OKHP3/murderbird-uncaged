// Full reconstruction is opt-in and uses only verified local release inputs.
// Never downloads LFS, overrides source metadata, or rewrites archived receipts.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile, writeFile, mkdir, mkdtemp, copyFile, symlink } from 'node:fs/promises';
import { resolve, relative, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { canonicalRevision, preflightPreservation } from './preflight-preservation.mjs';
import { gitBytes, verifyLocalReleaseInputs } from './local-release-inputs.mjs';
import { evaluatePreservation } from './check-preservation.mjs';

export async function runPreservation(root = process.cwd()) {
  root = resolve(root);
  const preflight = await preflightPreservation(root, { installed: true });
  assert.equal(preflight.status, 'PASS', JSON.stringify(preflight));
  const inputs = await verifyLocalReleaseInputs(root);
  if (inputs.status !== 'READY') {
    console.error(JSON.stringify(inputs, null, 2));
    return { status: 'BLOCKED', reconstruction: 'NOT RUN' };
  }
  // No build or worktree is created until every required input has matched its pin.
  const outputRoot = resolve(root, 'v2/verify/outputs/preservation');
  await mkdir(outputRoot, { recursive: true });
  const outputs = await mkdtemp(resolve(outputRoot, 'run-'));
  const canonical = resolve(outputs, 'canonical');
  const env = { ...process.env, GIT_LFS_SKIP_SMUDGE: '1' };
  delete env.GITHUB_SHA;
  const commands = [];
  async function run(command, args, cwd, expected = 0) {
    const result = spawnSync(command, args, { cwd, env, encoding: 'utf8', maxBuffer: 16_000_000, timeout: 300_000 });
    const log = (result.stdout || '') + (result.stderr || '');
    const path = resolve(outputs, `command-${commands.length + 1}.log`);
    await writeFile(path, log);
    commands.push({ command: [command, ...args].join(' '), cwd: relative(root, cwd) || '.',
      exit: result.status, expectedExit: expected, log: relative(root, path) });
    assert.equal(result.status, expected, result.error?.message || log.slice(-4000));
  }
  const json = async path => JSON.parse(await readFile(path, 'utf8'));
  try {
    await run('git', ['worktree', 'add', '--detach', canonical, canonicalRevision], root);
    for (const pin of inputs.verified) {
      await mkdir(dirname(resolve(canonical, pin.path)), { recursive: true });
      await copyFile(resolve(root, pin.path), resolve(canonical, pin.path));
    }
    await symlink(resolve(root, 'node_modules'), resolve(canonical, 'node_modules'), 'dir');
    await run('npm', ['run', 'build'], canonical);
    await run('npm', ['run', 'build'], root);
    const literalPath = resolve(outputs, 'literal.json');
    await run(process.execPath, [resolve(root, 'v2/verify/compare-output.mjs'),
      resolve(canonical, 'dist'), resolve(root, 'dist'), literalPath], root, 1);
    const report = await json(literalPath);
    const historical = await json(resolve(root, 'v2/verify/root-output-comparison.json'));
    const audited = historical.files.filter(f => f.base && f.path !== 'release.json');
    const rebuilt = report.files.filter(f => f.base && f.path !== 'release.json');
    const canonicalMatchesAudit = audited.length === rebuilt.length &&
      audited.every(f => JSON.stringify(f.base) === JSON.stringify(rebuilt.find(g => g.path === f.path)?.base));
    const observe = cwd => ({
      revision: gitBytes(cwd, 'rev-parse', 'HEAD').toString().trim(),
      workingTreeDirty: Boolean(gitBytes(cwd, 'status', '--porcelain').toString().trim()),
    });
    const { identity } = await import('./preflight-preservation.mjs');
    const [bytes, sha256] = identity(await readFile(resolve(root, 'public/plates/index.html')));
    const observation = {
      canonicalDependencyFiles: true, lockedInstalledPackages: true, canonicalMatchesAudit,
      vite: (await json(resolve(root, 'node_modules/vite/package.json'))).version,
      base: observe(canonical), candidate: observe(root), plateSource: { bytes, sha256 },
    };
    const result = evaluatePreservation(report,
      await json(resolve(root, 'v2/verify/preservation-contract.json')), observation);
    await writeFile(resolve(outputs, 'inputs.json'), JSON.stringify(inputs, null, 2) + '\n');
    await writeFile(resolve(outputs, 'result.json'), JSON.stringify(result, null, 2) + '\n');
    console.log(JSON.stringify({ status: result.status, literalStatus: result.literalStatus,
      outputs: relative(root, outputs), checks: result.checks }, null, 2));
    return result;
  } finally {
    await writeFile(resolve(outputs, 'commands.json'), JSON.stringify(commands, null, 2) + '\n');
    // Keep build evidence but unregister the temporary worktree even on failure.
    if (await readFile(resolve(canonical, '.git')).catch(() => null)) {
      await run('git', ['worktree', 'remove', '--force', canonical], root);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await runPreservation();
  process.exitCode = result.status === 'PASS' ? 0 : result.status === 'BLOCKED' ? 2 : 1;
}
