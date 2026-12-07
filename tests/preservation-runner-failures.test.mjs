import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { access, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
import { preservationRunnerFixture } from './helpers/preservation-runner-fixture.mjs';

for (const [failure, failedExit, expectedExits] of [
  ['canonical', 41, [0, 41, 0]],
  ['candidate', 42, [0, 0, 42, 0]],
  ['comparator', 43, [0, 0, 0, 43, 0]],
  ['cleanup', 44, [0, 0, 0, 1, 44]],
  ['none', null, [0, 0, 0, 1, 0]],
]) {
  test(`preservation runner handles ${failure === 'none' ? 'successful synthetic reconstruction' : failure + ' failure'} safely`,
    { timeout: 30_000 }, async t => {
      const fixture = await preservationRunnerFixture(t, failure);
      const { root, env, git, existingState } = fixture;
      const child = spawnSync(process.execPath, ['v2/verify/run-preservation.mjs'], {
        cwd: root, env, encoding: 'utf8', timeout: 20_000,
      });
      assert.ifError(child.error);
      assert.equal(child.signal, null);
      const success = failure === 'none';
      if (success) assert.equal(child.status, 0, child.stderr);
      else assert(child.status > 0, child.stdout + child.stderr);

      const outputRoot = join(root, 'v2/verify/outputs/preservation');
      const runs = await readdir(outputRoot);
      assert.equal(runs.length, 1);
      const output = join(outputRoot, runs[0]);
      const commands = JSON.parse(await readFile(join(output, 'commands.json'), 'utf8'));
      assert.deepEqual(commands.map(command => command.exit), expectedExits);
      assert.equal(commands[0].command.startsWith('git worktree add --detach '), true);
      assert.equal(commands.at(-1).command, `git worktree remove --force ${join(output, 'baseline')}`);
      assert.equal(commands.at(-1).cwd, '.');
      for (const [index, command] of commands.entries()) {
        assert.equal(command.log, `v2/verify/outputs/preservation/${runs[0]}/command-${index + 1}.log`);
        const log = await readFile(join(root, command.log), 'utf8');
        if (index === 0) assert.match(log, /Preparing worktree/);
        if (command.command.startsWith('bash ')) {
          assert.match(log, /fixture (canonical|candidate) build started/);
          assert.match(log, /fixture (canonical|candidate) build diagnostic/);
        }
        assert.equal(command.expectedExit, command.command.includes('compare-output.mjs') ? 1 : 0);
      }
      if (failedExit) {
        const failed = commands.find(command => command.exit === failedExit);
        assert(failed, 'failed command must remain in the journal');
        const log = await readFile(join(root, failed.log), 'utf8');
        assert.match(log, failure === 'comparator' || failure === 'cleanup'
          ? new RegExp(`injected ${failure} failure`) : /build diagnostic/);
        assert.match(child.stderr, failure === 'comparator' || failure === 'cleanup'
          ? new RegExp(`injected ${failure} failure`) : /build diagnostic/);
        assert.doesNotMatch(child.stdout, /"status":\s*"PASS"/, 'must not announce completed PASS');
        await assert.rejects(access(join(output, 'result.json')), { code: 'ENOENT' });
      } else {
        const result = JSON.parse(await readFile(join(output, 'result.json'), 'utf8'));
        assert.equal(result.status, 'PASS');
        assert.equal(result.literalStatus, 'FAIL');
        assert.match(child.stdout, /"status":\s*"PASS"/);
        const inputs = JSON.parse(await readFile(join(output, 'inputs.json'), 'utf8'));
        assert.equal(inputs.status, 'READY');
        assert(inputs.verified.length > 0);
      }
      if (failure === 'cleanup') {
        // This reaches a genuine contract PASS before cleanup is faulted.
        const literal = JSON.parse(await readFile(join(output, 'literal.json'), 'utf8'));
        assert.equal(literal.status, 'FAIL');
        assert.deepEqual(literal.files.filter(file => file.status !== 'IDENTICAL')
          .map(file => file.path), ['release.json']);
        const entries = value => value.trim().split('\n\n').sort();
        assert.deepEqual(entries(git('worktree', 'list', '--porcelain')),
          entries(existingState.registry + `worktree ${join(output, 'baseline')}\nHEAD ${literal.releaseMetadata.base.revision}\ndetached\n\n`));
        await access(join(output, 'baseline/.git'));
      } else {
        await assert.rejects(access(join(output, 'baseline')), { code: 'ENOENT' });
        assert.equal(git('worktree', 'list', '--porcelain'), existingState.registry);
      }
      await fixture.assertExistingUntouched();
    });
}
