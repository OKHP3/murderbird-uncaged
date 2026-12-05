import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const lanes = {
  'root-lock': { path: 'package-lock.json', title: 'Refresh compatible exhibit npm dependencies' },
  'study-lock': { path: 'atelier/three-eras/current/package-lock.json', title: 'Refresh compatible study and browser QA dependencies' },
  'native-tools': { path: 'tooling/production-native/versions.json', title: 'Update native production tool releases' },
};

function run(command, args, options = {}) {
  const output = execFileSync(command, args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, ...options });
  return output?.trim() ?? '';
}

function updatedEntries(before, after) {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])]
    .filter(key => !isDeepStrictEqual(before[key], after[key]));
}

export function classifyLock(lane, before, after, manifest) {
  if (!before.packages || !after.packages || before.lockfileVersion !== after.lockfileVersion)
    throw new Error('Expected an npm package lock in the same format');
  const changed = updatedEntries(before.packages, after.packages);
  for (const key of changed) {
    const oldVersion = before.packages[key]?.version;
    const version = after.packages[key]?.version;
    if (version && oldVersion !== version && !/^\d+\.\d+\.\d+(?:\+[0-9A-Za-z.-]+)?$/.test(version))
      throw new Error('A changed entry is outside the stable channel: ' + key);
  }
  for (const name of [...Object.keys(manifest.dependencies ?? {}), ...Object.keys(manifest.devDependencies ?? {})]) {
    const key = 'node_modules/' + name;
    if (!after.packages[key] || before.packages[key]?.version !== after.packages[key].version)
      throw new Error('A direct version needs its own Dependabot update: ' + name);
  }
  const helper = 'node_modules/picocolors';
  if (lane === 'root-lock' && changed.length === 1 && changed[0] === helper) {
    const oldVersion = before.packages[helper]?.version?.match(/^(\d+\.\d+)\.(\d+)$/);
    const newVersion = after.packages[helper]?.version?.match(/^(\d+\.\d+)\.(\d+)$/);
    if (oldVersion && newVersion && oldVersion[1] === newVersion[1] && Number(newVersion[2]) > Number(oldVersion[2]))
      return 'terminal-helper-patch';
  }
  return lane;
}

function resolveLane(lane, file) {
  // Reading the tracked file first also prevents npm from finding an ancestor manifest.
  readFileSync(file);
  if (lane === 'native-tools') {
    run(process.execPath, ['tooling/production-native/update.mjs'], { stdio: 'inherit' });
  } else {
    run('npm', ['update', '--package-lock-only', '--ignore-scripts', '--include=optional', '--no-audit', '--no-fund'],
      { cwd: dirname(file), stdio: 'inherit' });
  }
}

function propose(lane, { path, title }) {
  const changed = run('git', ['diff', '--name-only', 'HEAD', '--']);
  if (!changed) {
    console.log('No updates for ' + lane);
    return;
  }
  if (changed !== path) throw new Error('Unexpected changed files: ' + changed);
  const contents = readFileSync(path);
  let prefix = lane;
  if (lane !== 'native-tools') {
    prefix = classifyLock(lane, JSON.parse(run('git', ['show', 'HEAD:' + path])),
      JSON.parse(contents), JSON.parse(readFileSync(dirname(path) + '/package.json')));
  } else {
    JSON.parse(contents);
  }
  const fingerprint = createHash('sha256').update(contents);
  // Exact-head merge evidence expires when main advances. A later run can propose
  // a fresh tested commit without rewriting the earlier branch or its review.
  if (prefix === 'terminal-helper-patch') fingerprint.update(run('git', ['rev-parse', 'HEAD']));
  const hash = fingerprint.digest('hex').slice(0, 16);
  const branch = 'automation/' + prefix + '-' + hash;
  const repo = process.env.GITHUB_REPOSITORY;
  if (!repo || process.env.GITHUB_REF !== 'refs/heads/main') throw new Error('Expected the default branch workflow');

  const list = state => JSON.parse(run('gh', ['pr', 'list', '--repo', repo, '--base', 'main', '--state', state,
    '--head', branch, '--limit', '100', '--json', 'headRepositoryOwner,headRefName,url']));
  const sameRepo = pr => pr.headRepositoryOwner.login.toLowerCase() === repo.split('/')[0].toLowerCase();
  const previous = list('all').find(sameRepo);
  if (previous) {
    console.log('This candidate was already proposed: ' + previous.url);
    return;
  }

  run('git', ['add', '--', path]);
  const blob = run('git', ['rev-parse', ':' + path]);
  run('gh', ['auth', 'setup-git', '--hostname', 'github.com']);
  if (run('git', ['ls-remote', '--heads', 'origin', 'refs/heads/' + branch])) {
    // A previous run may have pushed before PR creation failed. Its parent can
    // predate an unrelated main commit. Verify the whole patch and candidate blob.
    run('git', ['fetch', '--no-tags', '--depth=2', 'origin', 'refs/heads/' + branch]);
    const paths = run('git', ['diff', '--name-only', 'FETCH_HEAD^', 'FETCH_HEAD']);
    const parents = run('git', ['show', '-s', '--format=%P', 'FETCH_HEAD']).split(' ');
    if (parents.length !== 1 || paths !== path || run('git', ['rev-parse', 'FETCH_HEAD:' + path]) !== blob)
      throw new Error('The candidate branch exists with different content: ' + branch);
    const main = run('git', ['rev-parse', 'HEAD']);
    if (parents[0] !== main) {
      const comparison = 'repos/' + repo + '/compare/' + parents[0] + '...' + main;
      if (run('gh', ['api', comparison, '--jq', '.merge_base_commit.sha']) !== parents[0])
        throw new Error('Cannot verify the previous candidate was based on main: ' + branch);
    }
  } else {
    run('git', ['-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com',
      'commit', '-m', title]);
    run('git', ['push', 'origin', 'HEAD:refs/heads/' + branch]);
  }
  const body = 'Scheduled stable update for `' + path + '`. Run the repository checks for this head. ' +
    'Rendering, build tools, runtimes, major upgrades and deployment changes require review. ' +
    'An eligible low-risk patch can merge only after its CI and merge-policy checks pass.';
  console.log(run('gh', ['pr', 'create', '--repo', repo, '--base', 'main', '--head', branch, '--title', title, '--body', body]));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [mode, lane] = process.argv.slice(2);
  if (!Object.hasOwn(lanes, lane) || !['resolve', 'propose'].includes(mode)) throw new Error('Invalid mode or update lane');
  if (mode === 'resolve') resolveLane(lane, lanes[lane].path);
  else propose(lane, lanes[lane]);
}
