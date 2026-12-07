// Rebuild the pinned current-main baseline and the exact candidate revision.
// Requires already-local, hash-verified inputs; never downloads LFS or rewrites metadata.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile, writeFile, mkdir, mkdtemp, copyFile, symlink } from 'node:fs/promises';
import { resolve, relative, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { baselineRevision, preflightPreservation } from './preflight-preservation.mjs';
import { gitBytes, verifyLocalReleaseInputs } from './local-release-inputs.mjs';
import { evaluatePreservation } from './check-preservation.mjs';

const baselinePaths = [
  'package.json',
  'package-lock.json',
  'scripts/write-release-manifest.mjs',
  'public/plates/index.html',
];

export async function runPreservation(root = process.cwd()) {
  root = resolve(root);
  const preflight = await preflightPreservation(root, { installed: true });
  assert.equal(preflight.status, 'PASS', JSON.stringify(preflight));

  const inputs = await verifyLocalReleaseInputs(root);
  if (inputs.status !== 'READY') {
    console.error(JSON.stringify(inputs, null, 2));
    return { status: 'BLOCKED', reconstruction: 'NOT RUN' };
  }

  const candidateRevision = gitBytes(root, 'rev-parse', 'HEAD').toString().trim();
  assert.notEqual(candidateRevision, baselineRevision, 'Candidate must differ from the pinned baseline');
  gitBytes(root, 'merge-base', '--is-ancestor', baselineRevision, 'HEAD');
  for (const path of baselinePaths) {
    assert.deepEqual(
      gitBytes(root, 'show', `${baselineRevision}:${path}`),
      await readFile(resolve(root, path)),
      `Candidate baseline input differs: ${path}`,
    );
  }

  const outputRoot = resolve(root, 'v2/verify/outputs/preservation');
  await mkdir(outputRoot, { recursive: true });
  const outputs = await mkdtemp(resolve(outputRoot, 'run-'));
  const baseline = resolve(outputs, 'baseline');
  const env = { ...process.env, GIT_LFS_SKIP_SMUDGE: '1' };
  delete env.GITHUB_SHA;
  const commands = [];
  async function run(command, args, cwd, expected = 0) {
    const result = spawnSync(command, args, {
      cwd, env, encoding: 'utf8', maxBuffer: 16_000_000, timeout: 300_000,
    });
    const log = (result.stdout || '') + (result.stderr || '');
    const path = resolve(outputs, `command-${commands.length + 1}.log`);
    await writeFile(path, log);
    commands.push({
      command: [command, ...args].join(' '),
      cwd: relative(root, cwd) || '.',
      exit: result.status,
      expectedExit: expected,
      log: relative(root, path),
    });
    assert.equal(result.status, expected, result.error?.message || log.slice(-4000));
  }
  const json = async path => JSON.parse(await readFile(path, 'utf8'));
  const observe = cwd => ({
    revision: gitBytes(cwd, 'rev-parse', 'HEAD').toString().trim(),
    workingTreeDirty: Boolean(gitBytes(cwd, 'status', '--porcelain').toString().trim()),
  });
  let result;
  try {
    await run('git', ['worktree', 'add', '--detach', baseline, baselineRevision], root);
    for (const pin of inputs.verified) {
      await mkdir(dirname(resolve(baseline, pin.path)), { recursive: true });
      await copyFile(resolve(root, pin.path), resolve(baseline, pin.path));
    }
    for (const path of baselinePaths) {
      assert.deepEqual(
        gitBytes(baseline, 'show', `${baselineRevision}:${path}`),
        await readFile(resolve(root, path)),
        `Pinned baseline source differs: ${path}`,
      );
    }
    await symlink(resolve(root, 'node_modules'), resolve(baseline, 'node_modules'), 'dir');
    await run('bash', ['scripts/project-npm.sh', 'run', 'build'], baseline);
    await run('bash', ['scripts/project-npm.sh', 'run', 'build'], root);

    const literalPath = resolve(outputs, 'literal.json');
    await run(process.execPath, [
      resolve(root, 'v2/verify/compare-output.mjs'),
      resolve(baseline, 'dist'),
      resolve(root, 'dist'),
      literalPath,
    ], root, 1);
    const report = await json(literalPath);
    const { identity } = await import('./preflight-preservation.mjs');
    const [plateBytes, plateSha256] = identity(await readFile(resolve(root, 'public/plates/index.html')));
    const observation = {
      baselineInputsMatch: true,
      lockedInstalledPackages: true,
      vite: (await json(resolve(root, 'node_modules/vite/package.json'))).version,
      three: (await json(resolve(root, 'node_modules/three/package.json'))).version,
      baseline: observe(baseline),
      candidate: observe(root),
      plateSource: { bytes: plateBytes, sha256: plateSha256 },
    };
    result = evaluatePreservation(
      report,
      await json(resolve(root, 'v2/verify/preservation-contract.json')),
      observation,
    );
    await writeFile(resolve(outputs, 'inputs.json'), JSON.stringify(inputs, null, 2) + '\n');
  } finally {
    try {
      if (await readFile(resolve(baseline, '.git')).catch(() => null)) {
        await run('git', ['worktree', 'remove', '--force', baseline], root);
      }
    } finally {
      await writeFile(resolve(outputs, 'commands.json'), JSON.stringify(commands, null, 2) + '\n');
    }
  }
  // Cleanup and its diagnostic journal are part of a completed run. Never
  // publish a completed PASS receipt if either of those operations failed.
  await writeFile(resolve(outputs, 'result.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({
    status: result.status,
    literalStatus: result.literalStatus,
    outputs: relative(root, outputs),
    checks: result.checks,
  }, null, 2));
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await runPreservation();
  process.exitCode = result.status === 'PASS' ? 0 : result.status === 'BLOCKED' ? 2 : 1;
}
