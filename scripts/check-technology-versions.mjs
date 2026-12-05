import { execFileSync } from 'node:child_process';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFile(join(project, path), 'utf8');
const json = async path => JSON.parse(await read(path));
async function optionalRead(path) {
  try { return await read(path); }
  catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  }
}

const currentStudy = 'atelier/three-eras/current';
const stable = /^v?\d+\.\d+\.\d+$/;
const fullVersion = /^v?\d+\.\d+\.\d+(?:\.\d+)?(?:-\d+)?$/;
const numbers = version => version.replace(/^v/, '').split(/[.-]/).map(Number);
const compare = (a, b) => {
  const x = numbers(a);
  const y = numbers(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const difference = (x[i] ?? 0) - (y[i] ?? 0);
    if (difference) return difference;
  }
  return 0;
};

export function versionStatus(current, latest) {
  if (/^v?\d+\.\d+\.\d+-[a-z]/i.test(current)) return 'prerelease in lock; review parent before changing';
  if (fullVersion.test(current)) {
    const difference = compare(latest, current);
    if (difference > 0) return 'update available';
    if (difference < 0) return 'ahead of upstream latest';
    return 'current';
  }
  if (/^v?\d+(\.\d+)?$/.test(current)) {
    const inPlace = numbers(current);
    const upstream = numbers(latest);
    for (const [i, value] of inPlace.entries()) {
      if (value < upstream[i]) return 'review declared line';
      if (value > upstream[i]) return 'ahead of upstream latest';
    }
    return 'same line; exact patch unpinned';
  }
  return 'exact version not measured';
}

function newest(tags) {
  return tags.filter(tag => stable.test(tag)).sort((a, b) => compare(b, a))[0];
}

function installed(command, args, expression) {
  try {
    return execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
      .match(expression)?.[1] ?? 'unknown';
  } catch {
    return 'unavailable';
  }
}

export function npmEntries(directory, manifest, lock) {
  const direct = { ...manifest.dependencies, ...manifest.devDependencies };
  const lockPath = directory ? directory + '/package-lock.json' : 'package-lock.json';
  const entries = [];
  for (const [path, pkg] of Object.entries(lock.packages)) {
    if (!path) continue;
    const name = pkg.name ?? path.split('node_modules/').at(-1);
    const isDirect = Object.hasOwn(direct, name) && path === 'node_modules/' + name;
    const role = isDirect ? 'direct ' + direct[name] : 'transitive' + (pkg.optional ? ', optional' : '');
    entries.push({
      name, current: pkg.version, kind: 'npm',
      source: 'https://registry.npmjs.org/' + encodeURIComponent(name) + '/latest',
      scope: lockPath + ' · ' + role + ' · ' + path,
      policy: directory && directory !== currentStudy ? 'preserved study / QA' : isDirect ? 'dependency PR' : 'through parent lock',
    });
  }
  return entries;
}

const nodeSource = 'https://nodejs.org/dist/index.json';
const pythonSource = 'https://www.python.org/downloads/';
const nodeRow = (name, current, scope, policy, kind = 'node-lts') =>
  ({ name, current, scope, policy, kind, source: nodeSource });

async function inventory() {
  const items = [];
  for (const dir of ['', 'atelier/three-eras', 'atelier/three-eras/qa']) {
    const prefix = dir ? dir + '/' : '';
    items.push(...npmEntries(dir, await json(prefix + 'package.json'), await json(prefix + 'package-lock.json')));
  }
  if (await optionalRead(currentStudy + '/package.json')) {
    items.push(...npmEntries(currentStudy, await json(currentStudy + '/package.json'), await json(currentStudy + '/package-lock.json')));
  }
  const pythonLock = 'tooling/production-python/uv.lock';
  if (await optionalRead('tooling/production-python/pyproject.toml')) {
    items.push({ name: 'uv (audit host)', current: installed('uv', ['--version'], /uv ([\d.]+)/),
      kind: 'github', source: 'https://api.github.com/repos/astral-sh/uv/releases/latest',
      scope: 'audit host; production CI resolves latest stable via setup-uv', policy: 'host observation' });
    // The CI interpreter includes tomllib. Read a structured lock so platform-specific entries remain visible.
    const script = 'import json,sys,tomllib; print(json.dumps([(p["name"],p["version"]) for p in tomllib.load(open(sys.argv[1],"rb"))["package"] if "registry" in p["source"]]))';
    const packages = JSON.parse(execFileSync('python3', ['-c', script, join(project, pythonLock)], { encoding: 'utf8' }));
    for (const [name, current] of packages)
      items.push({ name, current, kind: 'pypi', source: 'https://pypi.org/pypi/' + encodeURIComponent(name) + '/json',
        scope: pythonLock, policy: 'dependency PR' });
  }
  const nativeLock = 'tooling/production-native/versions.json';
  const native = await optionalRead(nativeLock);
  if (native) {
    const releases = JSON.parse(native);
    for (const [name, kind, source] of [
      ['blender', 'git-tags', 'https://api.github.com/repos/blender/blender/tags?per_page=100'],
      ['ffmpeg', 'ffmpeg', 'https://ffmpeg.org/download.html'],
      ['imagemagick', 'github', 'https://api.github.com/repos/ImageMagick/ImageMagick/releases/latest'],
    ]) items.push({ name, current: releases[name].version, kind, source, scope: nativeLock, policy: 'dependency PR' });
  }
  const manager = (await json('package.json')).packageManager;
  if (manager?.startsWith('npm@'))
    items.push({ name: 'npm (project)', current: manager.slice(4), kind: 'npm',
      source: 'https://registry.npmjs.org/npm/latest', scope: 'package.json', policy: 'runtime review' });
  const pythonPin = await optionalRead('.python-version');
  if (pythonPin) items.push({ name: 'Python (development)', current: pythonPin.trim(), kind: 'python',
    source: pythonSource, scope: '.python-version', policy: 'runtime review' });
  const replit = await read('.replit');
  items.push(nodeRow('Node.js (development)', (await read('.nvmrc')).trim(),
    '.nvmrc · latest stable', 'runtime review', 'node-current'));
  items.push(nodeRow('Node.js (Replit)', replit.match(/nodejs-(\d+)/)?.[1] ?? 'unknown',
    '.replit · provider-supported line vs latest stable', 'runtime review', 'node-current'));
  items.push(nodeRow('Node.js (audit host)', process.versions.node,
    'report process · latest stable Current', 'host observation', 'node-current'));
  items.push({
    name: 'npm (audit host)', current: installed('npm', ['--version'], /^(\d+\.\d+\.\d+)/),
    kind: 'npm', source: 'https://registry.npmjs.org/npm/latest',
    scope: 'report process toolchain', policy: 'host observation',
  });
  items.push({
    name: 'Python (Replit)', current: replit.match(/python-base-([\d.]+)/)?.[1] ?? 'unknown',
    kind: 'python', source: pythonSource, scope: '.replit · tooling, production scripts and validation',
    policy: 'runtime review',
  }, {
    name: 'Python (audit host)', current: installed('python3', ['--version'], /Python ([\d.]+)/),
    kind: 'python', source: pythonSource, scope: 'python3 available to this run',
    policy: 'host observation',
  });
  for (const file of (await readdir(join(project, '.github/workflows'))).filter(f => /\.ya?ml$/.test(f))) {
    const workflow = await read('.github/workflows/' + file);
    const actions = new Set([...workflow.matchAll(/^\s*(?:-\s*)?uses:\s*['"]?([\w.-]+\/[\w.-]+)@([\w.-]+)/gm)]
      .map(match => match[1] + '@' + match[2]));
    for (const action of actions) {
      const [name, current] = action.split('@');
      items.push({ name, current, kind: 'github', source: 'https://api.github.com/repos/' + name + '/releases/latest',
        scope: '.github/workflows/' + file, policy: 'dependency PR' });
    }
    for (const version of new Set([...workflow.matchAll(/node-version:\s*['"]?(\d+(?:\.\d+){0,2})/g)].map(m => m[1]))) {
      items.push(nodeRow('Node.js (CI)', version, '.github/workflows/' + file + ' · latest LTS', 'runtime review'));
    }
  }
  items.push({
    name: 'Git (audit host)', current: installed('git', ['--version'], /git version (\d+\.\d+\.\d+)/),
    kind: 'git-tags', source: 'https://api.github.com/repos/git/git/tags?per_page=100',
    scope: 'host Git base version; platform packaging may differ', policy: 'host observation',
  }, {
    name: 'Git LFS (audit host)', current: installed('git', ['lfs', 'version'], /git-lfs\/([\d.]+)/),
    kind: 'github', source: 'https://api.github.com/repos/git-lfs/git-lfs/releases/latest',
    scope: 'audit host; media hydration tool', policy: 'host observation',
  });
  const extra = await json('records/technology-tools.json');
  return [...items, ...extra.map(row => ({ ...row, policy: 'external / reference' }))];
}

function latestVersion(kind, body, field) {
  if (kind === 'python') {
    const releases = [...body.matchAll(/(?:Download Python|Latest Python 3 Release - Python)\s+(\d+\.\d+\.\d+)(?![\w.-])/g)];
    return newest(releases.map(m => m[1]));
  }
  if (kind === 'ffmpeg') {
    // The first release download is upstream’s current stable series.
    return body.match(/https:\/\/ffmpeg\.org\/releases\/ffmpeg-(\d+\.\d+(?:\.\d+)?)\.tar\.xz/)?.[1];
  }
  const data = JSON.parse(body);
  if (kind === 'edge') {
    const releases = data.find(product => product.Product === 'Stable')?.Releases ?? [];
    return releases.filter(release => release.Platform === 'Windows' && release.Architecture === 'x64')
      .map(release => release.ProductVersion).filter(version => fullVersion.test(version))
      .sort((a, b) => compare(b, a))[0];
  }
  if (kind === 'npm') return data.version;
  if (kind === 'pypi') return data.info.version;
  if (kind === 'github') return data.tag_name;
  if (kind === 'json-path') {
    if (!field) throw new Error('Missing JSON field');
    return field.split('.').reduce((value, key) => value?.[key], data);
  }
  if (kind === 'git-tags') return newest(data.map(tag => tag.name));
  if (kind === 'node-current' || kind === 'node-lts') {
    return newest(data.filter(release => kind === 'node-current' || release.lts).map(release => release.version));
  }
  throw new Error('Unknown release source kind: ' + kind);
}

async function fetchBody(url) {
  const headers = { 'User-Agent': 'murderbird-technology-audit' };
  if (new URL(url).origin === 'https://api.github.com' && process.env.GITHUB_TOKEN) {
    headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
  }
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.text();
}

export async function checkReleases(entries, fetchSource = fetchBody) {
  const cache = new Map();
  const rows = [];
  function fetchOnce(url) {
    if (!cache.has(url)) cache.set(url, fetchSource(url));
    return cache.get(url);
  }
  async function check(entry) {
    const { kind, ...row } = entry;
    if (kind === 'manual') {
      if (!row.asOf || !row.latest) throw new Error('Manual reference needs latest and asOf: ' + row.name);
      return { ...row, status: 'manual reference (as of ' + row.asOf + ')' };
    }
    try {
      const latest = latestVersion(kind, await fetchOnce(row.source), row.field);
      const accepted = ['github', 'pypi', 'json-path'].includes(kind) ? fullVersion : stable;
      const twoPartRelease = ['github', 'ffmpeg', 'pypi'].includes(kind) && /^v?\d+\.\d+$/.test(latest);
      if (!twoPartRelease && !(kind === 'edge' ? fullVersion : accepted).test(latest)) throw new Error('No stable release resolved');
      if (kind === 'github' && /^[0-9a-f]{40}$/.test(row.current) && row.source.endsWith('/releases/latest')) {
        const releaseCommit = JSON.parse(await fetchOnce(row.source.replace(/releases\/latest$/, 'commits/' + encodeURIComponent(latest)))).sha;
        if (!/^[0-9a-f]{40}$/.test(releaseCommit)) throw new Error('Missing stable release commit');
        return { ...row, latest, status: releaseCommit === row.current ? 'current' : 'release commit differs; review' };
      }
      const exact = ['pypi', 'ffmpeg'].includes(kind) && /^\d+\.\d+$/.test(row.current);
      const status = exact ? versionStatus(row.current + '.0', latest) : versionStatus(row.current, latest);
      return { ...row, latest, status };
    } catch (error) {
      return { ...row, latest: 'unknown', status: 'lookup failed: ' + error.message };
    }
  }
  for (let i = 0; i < entries.length; i += 8) rows.push(...await Promise.all(entries.slice(i, i + 8).map(check)));
  return rows.sort((a, b) => a.name.localeCompare(b.name) || a.scope.localeCompare(b.scope));
}

export function disposition(rows) {
  const failures = rows.filter(row => row.status.startsWith('lookup failed:')).length;
  const actionable = rows.filter(row => ['dependency PR', 'runtime review'].includes(row.policy)
    && ['update available', 'review declared line', 'release commit differs; review'].includes(row.status)).length;
  return { failures, actionable };
}

async function main() {
  const args = process.argv.slice(2);
  const outputIndex = args.indexOf('--output-dir');
  if (outputIndex >= 0 && !args[outputIndex + 1]) throw new Error('Missing --output-dir value');
  const output = outputIndex < 0 ? join(project, 'records') : resolve(args[outputIndex + 1]);
  const rows = await checkReleases(await inventory());
  const checkedAt = new Date().toISOString();
  const { failures, actionable } = disposition(rows);
  const summary = rows.length + ' records; ' + actionable + ' actionable update candidates; ' + failures + ' lookup failures.';
  const escape = text => String(text).replaceAll('|', '\\|').replaceAll('\n', ' ');
  const table = rows.map(row => '| ' + [row.name, row.current, row.latest, row.status, row.scope, row.policy].map(escape).join(' | ')
    + ' | [upstream](' + row.source + ') |');
  const markdown = ['# Technology version snapshot', '', 'Checked: ' + checkedAt + '. ' + summary, '',
    'Latest uses each cited release channel. Host rows describe the machine running this report. Preserved study locks, transitive packages and external references are observed separately from active dependency and runtime update candidates.', '',
    '| Technology | In place | Latest stable / target | Status | Scope | Maintenance | Source |',
    '|---|---|---|---|---|---|---|', ...table, ''].join('\n');
  await mkdir(output, { recursive: true });
  await writeFile(join(output, 'technology-versions.json'), JSON.stringify({ checkedAt, rows }, null, 2) + '\n');
  await writeFile(join(output, 'technology-versions.md'), markdown);
  console.log(summary);
  if (failures) process.exitCode = 1;
  else if (args.includes('--check') && actionable) process.exitCode = 2;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) await main();
