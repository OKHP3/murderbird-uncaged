// Privileged workflow_run code. Read PR blobs as data; never check out or install the PR.
import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';

const lockPath = 'package-lock.json';
const entry = 'node_modules/picocolors';
const digest = /^sha512-[A-Za-z0-9+/]{86}==$/;
const sha = /^[\da-f]{40}$/;
const expectedJobs = new Map([
  ['.github/workflows/validate.yml', 'test'],
  ['.github/workflows/technology-freshness.yml', 'inventory'],
  ['.github/workflows/plates-renderer.yml', 'candidate'],
]);
const allowedLabels = new Set(['dependencies', 'javascript']);

function trustedAuthor(user, branch) {
  if (user?.type !== 'Bot') return false;
  if (user.id === 49699333 && user.login === 'dependabot[bot]') {
    return branch.startsWith('dependabot/npm_and_yarn/');
  }
  return user.id === 41898282 && user.login === 'github-actions[bot]' &&
    /^automation\/terminal-helper-patch-[a-f0-9]{16}$/.test(branch);
}

export function eligiblePull(pr, repository, head, base) {
  return pr.state === 'open' && pr.draft === false && pr.mergeable === true &&
    pr.mergeable_state === 'clean' && pr.commits === 1 && pr.changed_files === 1 &&
    pr.base.ref === 'main' && pr.base.repo.full_name === repository &&
    pr.head.repo?.id === pr.base.repo.id && pr.head.repo?.full_name === repository &&
    sha.test(head) && sha.test(base) && pr.head.sha === head && pr.base.sha === base &&
    trustedAuthor(pr.user, pr.head.ref) && pr.requested_reviewers?.length === 0 &&
    pr.requested_teams?.length === 0 && pr.labels.every(label => allowedLabels.has(label.name));
}

function tar(version) {
  return 'https://registry.npmjs.org/picocolors/-/picocolors-' + version + '.tgz';
}

export function allowedPatch(before, after) {
  const old = before.packages?.[entry];
  const next = after.packages?.[entry];
  if (before.lockfileVersion !== 3 || !old || !next || old.dev !== true) return false;
  const allowed = ['version', 'resolved', 'integrity', 'dev', 'license'];
  if (Object.keys(old).some(key => !allowed.includes(key))) return false;
  const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
  const from = stable.exec(old.version);
  const to = stable.exec(next.version);
  if (!from || !to || from[1] !== to[1] || from[2] !== to[2] || BigInt(to[3]) <= BigInt(from[3])) return false;
  if (old.resolved !== tar(old.version) || next.resolved !== tar(next.version) ||
      !digest.test(old.integrity) || !digest.test(next.integrity) || next.integrity === old.integrity) return false;
  const expected = structuredClone(before);
  Object.assign(expected.packages[entry], {
    version: next.version, resolved: next.resolved, integrity: next.integrity,
  });
  return isDeepStrictEqual(expected, after);
}

export function registryMatches(manifest, locked) {
  const release = manifest.versions?.[locked.version];
  if (manifest.name !== 'picocolors' || manifest['dist-tags']?.latest !== locked.version ||
      release?.version !== locked.version || release.name !== 'picocolors' ||
      release.deprecated || release.dist?.tarball !== locked.resolved ||
      release.dist?.integrity !== locked.integrity) return false;
  const scripts = release.scripts ?? {};
  const lifecycle = ['preinstall', 'install', 'postinstall', 'prepublish', 'preprepare', 'prepare', 'postprepare'];
  return !lifecycle.some(name => Object.hasOwn(scripts, name)) &&
    !['dependencies', 'optionalDependencies', 'peerDependencies', 'bundleDependencies', 'bundledDependencies', 'bin']
      .some(key => Object.keys(release[key] ?? {}).length) && !release.gypfile;
}

export function checkedTree(baseTree, headTree) {
  if (baseTree.truncated || headTree.truncated) return false;
  const other = tree => tree.tree.filter(item => item.path !== lockPath);
  if (!isDeepStrictEqual(other(baseTree), other(headTree))) return false;
  return [baseTree, headTree].every(tree => tree.tree.some(item =>
    item.path === lockPath && item.mode === '100644' && item.type === 'blob' && sha.test(item.sha)));
}

function passedOnCurrentPull(run, pr) {
  return run.pull_requests?.some(link => link.number === pr.number &&
    link.head.sha === pr.head.sha && link.base.sha === pr.base.sha &&
    link.base.ref === 'main' && link.head.repo.id === pr.head.repo.id && link.base.repo.id === pr.base.repo.id) &&
    run.event === 'pull_request' && run.head_sha === pr.head.sha && run.head_branch === pr.head.ref &&
    run.head_repository?.id === pr.head.repo.id && run.repository?.id === pr.base.repo.id &&
    run.status === 'completed' && run.conclusion === 'success';
}

async function getJson(url, options = {}) {
  const response = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + new URL(url).pathname);
  return response.json();
}

async function hasChecks(api, pr) {
  const query = new URLSearchParams({ event: 'pull_request', head_sha: pr.head.sha, per_page: '100' });
  const listed = await api('actions/runs?' + query);
  if (listed.total_count > 100 || listed.workflow_runs.length !== listed.total_count) return false;
  const latest = new Map();
  // Runs are returned newest first. Keep a pending rerun or an unassociated
  // run on this branch visible; it must never fall back to an earlier success.
  for (const run of listed.workflow_runs) {
    if (run.head_branch !== pr.head.ref || (run.head_repository && run.head_repository.id !== pr.head.repo.id)) continue;
    if (run.pull_requests?.length && !run.pull_requests.some(link => link.number === pr.number)) continue;
    if (!latest.has(run.workflow_id)) latest.set(run.workflow_id, run);
  }
  const passed = new Set();
  for (const run of latest.values()) {
    if (!passedOnCurrentPull(run, pr)) return false;
    const required = expectedJobs.get(run.path);
    if (!required) continue;
    const jobs = await api('actions/runs/' + run.id + '/attempts/' + run.run_attempt + '/jobs?per_page=100');
    if (jobs.total_count > 100 || !jobs.jobs.some(job => job.name === required &&
        job.head_sha === pr.head.sha && job.run_id === run.id && job.run_attempt === run.run_attempt &&
        job.status === 'completed' && job.conclusion === 'success')) return false;
    passed.add(run.path);
  }
  return passed.size === expectedJobs.size;
}

async function untouchedByReview(api, number) {
  const paths = ['pulls/' + number + '/reviews', 'pulls/' + number + '/comments', 'issues/' + number + '/comments'];
  for (const path of paths) {
    const feedback = await api(path + '?per_page=100');
    if (feedback.length === 100 || feedback.some(item => item.user?.type !== 'Bot' || item.state === 'CHANGES_REQUESTED')) return false;
  }
  return true;
}

export async function evaluate({ api, npm, repository, trigger, policySha }) {
  const head = trigger.head_sha;
  const associations = trigger.pull_requests ?? [];
  if (trigger.event !== 'pull_request' || trigger.conclusion !== 'success' ||
      trigger.head_repository?.full_name !== repository || associations.length !== 1 ||
      !/^\.github\/workflows\/[^/]+\.ya?ml$/.test(trigger.path)) return 'Outside patch policy';
  const number = associations[0].number;
  if (!Number.isSafeInteger(number) || number < 1 || !sha.test(head)) return 'Invalid PR association';
  const [pr, ref] = await Promise.all([api('pulls/' + number), api('git/ref/heads/main')]);
  const base = ref.object.sha;
  if (policySha !== base || !eligiblePull(pr, repository, head, base)) return 'Manual review or a fresh run is needed';
  const [parent, commit] = await Promise.all([api('git/commits/' + base), api('commits/' + head)]);
  if (commit.sha !== head || commit.parents.length !== 1 || commit.parents[0].sha !== base ||
      !trustedAuthor(commit.author, pr.head.ref)) return 'Require a fresh single bot commit on main';
  const [beforeTree, afterTree] = await Promise.all([parent.tree.sha, commit.commit.tree.sha].map(s => api('git/trees/' + s)));
  if (!checkedTree(beforeTree, afterTree)) return 'Changes outside the single regular root lockfile';
  const [before, after] = await Promise.all([beforeTree, afterTree].map(async tree => {
    const item = tree.tree.find(file => file.path === lockPath);
    const blob = await api('git/blobs/' + item.sha);
    if (blob.encoding !== 'base64' || blob.size > 2_000_000) throw new Error('Unexpected lockfile blob');
    return JSON.parse(Buffer.from(blob.content, 'base64').toString('utf8'));
  }));
  if (!allowedPatch(before, after)) return 'Change exceeds the dev-only terminal color patch allowlist';
  if (!registryMatches(await npm(), after.packages[entry])) return 'Published stable npm metadata differs';
  if (!await untouchedByReview(api, number)) return 'The PR is being reviewed';
  if (!await hasChecks(api, pr)) return 'Waiting for all applicable PR workflows and required jobs on this head and base';
  const [current, latestRef] = await Promise.all([api('pulls/' + number), api('git/ref/heads/main')]);
  if (latestRef.object.sha !== base || !eligiblePull(current, repository, head, base)) return 'PR or main changed';
  // GitHub enforces branch rules and atomically rejects a different head SHA.
  const result = await api('pulls/' + number + '/merge', { method: 'PUT', body: JSON.stringify({ sha: head, merge_method: 'squash' }) });
  if (!result.merged) throw new Error('GitHub did not confirm merge');
  return 'Squash-merged verified PR #' + number + ' at ' + result.sha;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { GH_TOKEN, GITHUB_REPOSITORY: repository, GITHUB_EVENT_PATH, POLICY_SHA: policySha } = process.env;
  const event = JSON.parse(await readFile(GITHUB_EVENT_PATH, 'utf8'));
  const api = (path, options = {}) => getJson('https://api.github.com/repos/' + repository + '/' + path, {
    ...options, headers: { Authorization: 'Bearer ' + GH_TOKEN, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
  });
  console.log(await evaluate({ api, repository, trigger: event.workflow_run, policySha,
    npm: () => getJson('https://registry.npmjs.org/picocolors') }));
}
