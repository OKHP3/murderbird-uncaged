import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const lanes = {
  'root-lock': { path: 'package-lock.json', title: 'Refresh compatible exhibit npm dependencies' },
  'study-lock': { path: 'atelier/three-eras/current/package-lock.json', title: 'Refresh compatible study and browser QA dependencies' },
  'producer-python': { path: 'tooling/production-python/pyproject.toml', lock: 'tooling/production-python/uv.lock',
    title: 'Qualify a newer Python interpreter for offline production' },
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
  if (lane === 'producer-python') {
    run('python3', ['tooling/production-python/probe.py'], { stdio: 'inherit' });
  } else if (lane === 'native-tools') {
    run(process.execPath, ['tooling/production-native/update.mjs'], { stdio: 'inherit' });
  } else {
    run('npm', ['update', '--package-lock-only', '--ignore-scripts', '--include=optional', '--no-audit', '--no-fund'],
      { cwd: dirname(file), stdio: 'inherit' });
  }
}

function pathsFor(config) {
  return config.lock ? [config.path, config.lock] : [config.path];
}

// Carry data between separate runners. Only these repository-selected paths can
// be written in the job with PR credentials. No code from the artifact runs there.
export function transfer(lane, bundle, direction) {
  const paths = pathsFor(lanes[lane]);
  if (direction === 'pack') {
    writeFileSync(bundle, JSON.stringify(paths.map(file => readFileSync(file, 'utf8'))));
  } else {
    if (statSync(bundle).size > 16 * 1024 * 1024) throw new Error('Oversize candidate');
    const files = JSON.parse(readFileSync(bundle));
    if (!Array.isArray(files) || files.length !== paths.length ||
        files.some(file => typeof file !== 'string' || !file.length || file.includes('\0')))
      throw new Error('Invalid candidate data');
    paths.forEach((path, index) => writeFileSync(path, files[index]));
  }
}

function propose(lane, config) {
  const { path, title } = config;
  const files = pathsFor(config);
  const changed = run('git', ['diff', '--name-only', 'HEAD', '--']);
  if (!changed) {
    console.log('No updates for ' + lane);
    return;
  }
  if (changed !== files.join('\n')) throw new Error('Unexpected changed files: ' + changed);
  const contents = readFileSync(path);
  let prefix = lane;
  if (lane === 'root-lock' || lane === 'study-lock') {
    prefix = classifyLock(lane, JSON.parse(run('git', ['show', 'HEAD:' + path])),
      JSON.parse(contents), JSON.parse(readFileSync(dirname(path) + '/package.json')));
  } else if (lane === 'native-tools') {
    JSON.parse(contents);
  } else {
    // Validate both data files in the runner's isolated, standard-library Python.
    run('python3', ['-I', '-c', 'import sys,tomllib; [tomllib.load(open(f,"rb")) for f in sys.argv[1:]]', ...files]);
  }
  const fingerprint = createHash('sha256').update(contents);
  if (config.lock) fingerprint.update('\0').update(readFileSync(config.lock));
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

  run('git', ['add', '--', ...files]);
  run('gh', ['auth', 'setup-git', '--hostname', 'github.com']);
  if (run('git', ['ls-remote', '--heads', 'origin', 'refs/heads/' + branch])) {
    // A previous run may have pushed before PR creation failed. Its parent can
    // predate an unrelated main commit. Verify the whole patch and candidate blob.
    run('git', ['fetch', '--no-tags', '--depth=2', 'origin', 'refs/heads/' + branch]);
    const paths = run('git', ['diff', '--name-only', 'FETCH_HEAD^', 'FETCH_HEAD']);
    const parents = run('git', ['show', '-s', '--format=%P', 'FETCH_HEAD']).split(' ');
    const matches = files.every(file => run('git', ['rev-parse', 'FETCH_HEAD:' + file]) === run('git', ['rev-parse', ':' + file]));
    if (parents.length !== 1 || paths !== changed || !matches)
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
  const body = 'Scheduled stable update for ' + files.map(file => '`' + file + '`').join(' and ') + '. Run the repository checks for this head. ' +
    'Rendering, build tools, runtimes, major upgrades and deployment changes require review. ' +
    'An eligible low-risk patch can merge only after its CI and merge-policy checks pass.';
  console.log(run('gh', ['pr', 'create', '--repo', repo, '--base', 'main', '--head', branch, '--title', title, '--body', body]));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [mode, lane, bundle] = process.argv.slice(2);
  if (!Object.hasOwn(lanes, lane) || !['resolve', 'propose'].includes(mode)) throw new Error('Invalid mode or update lane');
  const config = lanes[lane];
  const directory = dirname(config.path);
  if (!existsSync(directory)) {
    // Before a companion PR lands, the entire optional project may be absent.
    // A partially present project is an error in resolveLane, never a silent skip.
    const message = 'Waiting for the maintained project at ' + directory + ' before enabling ' + lane + '.';
    console.log(message);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, message + '\n');
    if (mode === 'resolve' && bundle) writeFileSync(bundle, '[]');
  } else if (mode === 'resolve') {
    resolveLane(lane, config.path);
    if (bundle) transfer(lane, bundle, 'pack');
  } else {
    if (bundle) transfer(lane, bundle, 'restore');
    propose(lane, config);
  }
}
