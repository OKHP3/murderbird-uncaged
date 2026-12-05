import assert from 'node:assert/strict';
import test from 'node:test';
import { allowedPatch, evaluate, registryMatches } from '../scripts/merge-terminal-helper-patch.mjs';

const repository = 'OKHP3/murderbird-uncaged';
const repo = { id: 1379118972, full_name: repository };
const bot = { type: 'Bot', id: 49699333, login: 'dependabot[bot]' };
const actions = { type: 'Bot', id: 41898282, login: 'github-actions[bot]' };
const base = '1'.repeat(40);
const head = '2'.repeat(40);
const entry = 'node_modules/picocolors';
const path = 'package-lock.json';
function lock(version, char) {
  return { lockfileVersion: 3, packages: { '': {}, [entry]: { dev: true, license: 'ISC', version,
    integrity: 'sha512-' + char.repeat(86) + '==',
    resolved: 'https://registry.npmjs.org/picocolors/-/picocolors-' + version + '.tgz' } } };
}
function registry(next) {
  const { version, resolved, integrity } = next.packages[entry];
  return { name: 'picocolors', 'dist-tags': { latest: version },
    versions: { [version]: { name: 'picocolors', version, dist: { tarball: resolved, integrity } } } };
}

test('allows only an advancing stable patch in the existing dev-only root lock entry', () => {
  const before = lock('1.1.1', 'a');
  const after = lock('1.1.2', 'b');
  assert.ok(allowedPatch(before, after));
  for (const version of ['1.1.1','1.1.0','1.2.0','2.0.0','1.1.2-beta.1','01.1.2','1.1.2+preview']) {
    assert.equal(allowedPatch(before, lock(version, 'b')), false, version);
  }
  for (const mutate of [
    p => { p.packages[entry].dev = false; },
    p => { p.packages[entry].hasInstallScript = true; },
    p => { p.packages[entry].integrity = before.packages[entry].integrity; },
    p => { p.packages[entry].resolved = 'https://example.com/1.1.2.tgz'; },
    p => { p.packages['node_modules/three'] = { version: '0.186.2' }; },
    p => { p.packages['node_modules/vite'] = { version: '8.4.1' }; },
    p => { p.packages[''].devDependencies = { picocolors: '1.1.2' }; },
  ]) {
    const changed = structuredClone(after);
    mutate(changed);
    assert.equal(allowedPatch(before, changed), false);
  }
});

test('pins stable tarball integrity and rejects yanked, prerelease-channel or executable additions', () => {
  const after = lock('1.1.2', 'b');
  const locked = after.packages[entry];
  assert.ok(registryMatches(registry(after), locked));
  for (const mutate of [
    (m, r) => { r.dist.integrity = 'sha512-other'; },
    (m, r) => { r.deprecated = 'withdrawn'; },
    m => { m['dist-tags'].latest = '1.2.0'; },
    (m, r) => { r.scripts = { postinstall: 'node setup.js' }; },
    (m, r) => { r.dependencies = { plugin: '*' }; },
    (m, r) => { r.bin = { tool: 'do.js' }; },
  ]) {
    const m = registry(after);
    mutate(m, m.versions[locked.version]);
    assert.equal(registryMatches(m, locked), false);
  }
});

function fixture(author = bot) {
  const branch = author === actions ? 'automation/terminal-helper-patch-0123456789abcdef' : 'dependabot/npm_and_yarn/picocolors-1.1.2';
  const pr = { number: 12, state: 'open', mergeable: true, mergeable_state: 'clean', draft: false,
    changed_files: 1, commits: 1, base: { ref: 'main', repo, sha: base }, head: { ref: branch, repo, sha: head },
    user: author, labels: [], requested_reviewers: [], requested_teams: [] };
  const lockFile = hash => ({ path, type: 'blob', mode: '100644', sha: hash.repeat(40) });
  const tree = hash => ({ truncated: false, tree: [lockFile(hash)] });
  const old = lock('1.1.1', 'a');
  const next = lock('1.1.2', 'b');
  const blob = json => ({ encoding: 'base64', size: JSON.stringify(json).length, content: Buffer.from(JSON.stringify(json)).toString('base64') });
  const mock = {
    'pulls/12': pr, 'git/ref/heads/main': { object: { sha: base } },
    ['git/commits/' + base]: { tree: { sha: 'oldtree' } },
    ['commits/' + head]: { sha: head, author, parents: [{ sha: base }], commit: { tree: { sha: 'newtree' } } },
    'git/trees/oldtree': tree('a'), 'git/trees/newtree': tree('b'),
    ['git/blobs/' + 'a'.repeat(40)]: blob(old), ['git/blobs/' + 'b'.repeat(40)]: blob(next),
    'pulls/12/reviews?per_page=100': [], 'pulls/12/comments?per_page=100': [], 'issues/12/comments?per_page=100': [],
  };
  const query = 'actions/runs?event=pull_request&head_sha=' + head + '&per_page=100';
  const all = { total_count: 0, workflow_runs: [] };
  mock[query] = all;
  let trigger;
  for (const [id, file, job] of [
    [7, 'validate.yml', 'test'], [8, 'technology-freshness.yml', 'inventory'], [9, 'plates-renderer.yml', 'candidate'],
  ]) {
    const run = { id, workflow_id: id, repository: repo, head_repository: repo, head_sha: head, head_branch: branch,
      pull_requests: [{ number: 12, head: structuredClone(pr.head), base: structuredClone(pr.base) }],
      path: '.github/workflows/' + file, event: 'pull_request', status: 'completed', conclusion: 'success', run_attempt: 2 };
    all.workflow_runs.unshift(run);
    all.total_count += 1;
    mock['actions/runs/' + id + '/attempts/2/jobs?per_page=100'] = { total_count: 1, jobs: [
      { name: job, run_id: id, run_attempt: 2, head_sha: head, status: 'completed', conclusion: 'success' },
    ] };
    trigger = structuredClone(run);
  }
  const writes = [];
  let reads = 0;
  const f = { mock, trigger, all, writes, refresh() {}, async run() {
    const api = async (path, options) => {
      if (options?.method) {
        writes.push([path, options.method, JSON.parse(options.body)]);
        return { merged: true, sha: '3'.repeat(40) };
      }
      if (path === 'pulls/12' && ++reads === 2) f.refresh();
      assert.ok(Object.hasOwn(mock, path), path);
      return structuredClone(mock[path]);
    };
    return evaluate({ api, repository, trigger, policySha: base, npm: () => registry(next) });
  } };
  return f;
}

test('a verified eligible head receives one ordinary SHA-constrained squash merge', async () => {
  for (const author of [bot, actions]) {
    const f = fixture(author);
    assert.match(await f.run(), /Squash-merged/);
    assert.deepEqual(f.writes, [['pulls/12/merge', 'PUT', { sha: head, merge_method: 'squash' }]]);
  }
});

test('missing gates, stale heads, forked sources, mixed diffs and human review produce zero writes', async () => {
  const jobs = 'actions/runs/7/attempts/2/jobs?per_page=100';
  for (const mutate of [
    f => { f.trigger.event = 'push'; },
    f => { f.mock['pulls/12'].user = { ...bot, type: 'User' }; },
    f => { f.mock['pulls/12'].head.ref = 'automation/root-lock-0123456789abcdef'; },
    f => { f.mock['pulls/12'].head.repo = { ...repo, id: 55 }; },
    f => { f.mock['pulls/12'].base.ref = 'release'; },
    f => { f.mock['pulls/12'].draft = true; },
    f => { f.mock['pulls/12'].labels = [{ name: 'hold' }]; },
    f => { f.mock['pulls/12'].requested_reviewers.push({ login: 'owner' }); },
    f => { f.mock['pulls/12'].mergeable_state = 'blocked'; },
    f => { f.mock['commits/' + head].parents[0].sha = 'a'.repeat(40); },
    f => { f.mock['commits/' + head].author = { ...bot, id: 12 }; },
    f => { f.mock['git/trees/newtree'].tree.push({ path: '.github', type: 'tree', sha: '3'.repeat(40) }); },
    f => { f.mock['git/trees/newtree'].tree[0].mode = '120000'; },
    f => { f.mock[jobs].jobs = []; },
    f => { f.mock[jobs].jobs[0].conclusion = 'skipped'; },
    f => { f.mock[jobs].jobs[0].run_attempt = 1; },
    f => { f.mock[jobs].jobs[0].head_sha = base; },
    f => { f.all.workflow_runs[0].pull_requests[0].base.sha = '4'.repeat(40); },
    f => { f.mock['pulls/12/reviews?per_page=100'].push({ user: { type: 'User' }, state: 'CHANGES_REQUESTED' }); },
    f => { f.refresh = () => { f.mock['pulls/12'].head.sha = '5'.repeat(40); }; },
    f => { f.refresh = () => { f.mock['git/ref/heads/main'].object.sha = '6'.repeat(40); }; },
    f => {
      const list = Object.values(f.mock).find(value => value.workflow_runs);
      list.workflow_runs.unshift({ ...list.workflow_runs[0], conclusion: 'failure' });
      list.total_count += 1;
    },
  ]) {
    const f = fixture();
    mutate(f);
    const reason = await f.run();
    assert.equal(f.writes.length, 0, reason);
  }
});

test('holds for absent, pending, failed, skipped, or stale Living Plates renderer evidence', async () => {
  for (const change of [
    f => { f.all.workflow_runs.shift(); f.all.total_count--; },
    f => { f.all.workflow_runs[0].status = 'in_progress'; },
    f => { f.all.workflow_runs[0].conclusion = 'failure'; },
    f => { f.mock['actions/runs/9/attempts/2/jobs?per_page=100'].jobs[0].conclusion = 'skipped'; },
    f => { f.mock['actions/runs/9/attempts/2/jobs?per_page=100'].jobs[0].head_sha = base; },
    f => { f.all.workflow_runs[0].pull_requests[0].base.sha = '7'.repeat(40); },
  ]) {
    const f = fixture();
    change(f);
    await f.run();
    assert.equal(f.writes.length, 0);
  }
});

test('every additional applicable PR workflow must pass, and its completion can release the PR', async () => {
  for (const [status, conclusion, associated, expected] of [
    ['queued', null, true, 0], ['completed', 'failure', true, 0],
    ['completed', 'cancelled', true, 0], ['completed', 'success', false, 0], ['completed', 'success', true, 1],
  ]) {
    const f = fixture();
    const extra = structuredClone(f.trigger);
    Object.assign(extra, { workflow_id: 80, id: 81, path: '.github/workflows/future-ci.yml', status, conclusion });
    if (!associated) extra.pull_requests = [];
    f.all.workflow_runs.unshift(extra);
    f.all.total_count += 1;
    // The last finishing workflow is a wake-up signal, even if added in the future.
    if (expected) f.trigger.path = extra.path;
    await f.run();
    assert.equal(f.writes.length, expected);
  }
});
