import assert from 'node:assert/strict';
import test from 'node:test';
import { checkReleases, disposition, npmEntries, versionStatus } from '../scripts/check-technology-versions.mjs';

test('tracks floating lines and distinguishes newer lines from downgrades', () => {
  assert.equal(versionStatus('v7', 'v7.5.0'), 'same line; exact patch unpinned');
  assert.equal(versionStatus('3.13', '3.14.4'), 'review declared line');
  assert.equal(versionStatus('26', 'v24.22.3'), 'ahead of upstream latest');
  assert.equal(versionStatus('unavailable', 'v3.8.0'), 'exact version not measured');
});

test('preserves nested duplicate and optional lock entries with their original scopes', () => {
  const lock = { packages: {
    '': {},
    'node_modules/tool': { version: '3.0.0' },
    'node_modules/a/node_modules/tool': { version: '1.0.0', optional: true },
  } };
  const manifest = { dependencies: { tool: '3.0.0' } };
  const entries = npmEntries('', manifest, lock);
  assert.deepEqual(entries.map(row => row.policy), ['dependency PR', 'through parent lock']);
  assert.match(entries[1].scope, /optional.*node_modules\/a\/node_modules\/tool/);
  assert.equal(npmEntries('atelier/three-eras', manifest, lock)[0].policy, 'preserved study / QA');
});

function reference(overrides) {
  return { name: 'tool', current: '1.0.0', kind: 'npm', source: 'https://upstream.example/tool',
    scope: 'fixture', policy: 'dependency PR', ...overrides };
}

test('fetches each release URL once and counts only actionable changes', async () => {
  const scopes = ['dependency PR', 'preserved study / QA', 'through parent lock'];
  let requests = 0;
  const rows = await checkReleases(scopes.map(policy => reference({ policy })), async () => {
    requests++;
    return '{"version":"2.0.0"}';
  });
  assert.equal(requests, 1);
  assert.ok(rows.every(row => row.status === 'update available'));
  assert.deepEqual(disposition(rows), { failures: 0, actionable: 1 });
});

test('lookup failures and prereleases are reported without losing successful rows', async () => {
  const entries = ['error', 'preview', 'published'].map(name => reference({ name, source: name }));
  const rows = await checkReleases(entries, async name => {
    if (name === 'error') throw new Error('HTTP 503');
    return JSON.stringify({ version: name === 'preview' ? '2.0.0-1' : '1.0.0' });
  });
  assert.deepEqual(disposition(rows), { failures: 2, actionable: 0 });
  assert.equal(rows.find(row => row.name === 'published').status, 'current');
});

test('external stable channels support four components and numerical build suffixes', async () => {
  const entries = [
    reference({ kind: 'json-path', current: '143.0.0.10', field: 'channels.Stable.version' }),
    reference({ kind: 'github', current: '7.1.2-9' }),
  ];
  const rows = await checkReleases(entries, async () => '{"channels":{"Stable":{"version":"143.0.0.11"}},"tag_name":"7.1.2-10"}');
  assert.deepEqual(rows.map(row => row.status), ['update available', 'update available']);
});

test('manual references retain their evidence date and do not claim a live lookup', async () => {
  const row = reference({ kind: 'manual', latest: 'living standard', asOf: '2026-12-04' });
  const rows = await checkReleases([row], () => assert.fail('manual source was queried'));
  assert.match(rows[0].status, /manual reference.*2026-12-04/);
  assert.deepEqual(disposition(rows), { failures: 0, actionable: 0 });
});

test('native tools select the published stable series and a matching Edge platform', async () => {
  const entries = [
    reference({ kind: 'ffmpeg', name: 'ffmpeg', source: 'release-page', current: '6.1.6' }),
    reference({ kind: 'edge', name: 'edge', source: 'channels', current: '155.0.1.1' }),
    reference({ kind: 'github', name: 'native-tag', source: 'tag' }),
  ];
  const channels = [{ Product: 'Stable', Releases: [
    { Platform: 'Linux', Architecture: 'x64', ProductVersion: '160.0.0.9' },
    { Platform: 'Windows', Architecture: 'x64', ProductVersion: '158.0.1.3' },
    { Platform: 'Windows', Architecture: 'x64', ProductVersion: '158.0.1.15' },
  ] }];
  const bodies = { 'release-page': 'Download https://ffmpeg.org/releases/ffmpeg-9.1.tar.xz', channels: JSON.stringify(channels), tag: '{"tag_name":"v1.3"}' };
  const rows = await checkReleases(entries, async url => bodies[url]);
  assert.deepEqual(rows.map(row => row.latest), ['158.0.1.15', '9.1', 'v1.3']);
});

test('the maintained study reports updateable direct and transitive packages', () => {
  const lock = { packages: { 'node_modules/tool': { version: '1.0.0' } } };
  assert.equal(npmEntries('atelier/three-eras/current', { dependencies: { tool: '1.0.0' } }, lock)[0].policy, 'dependency PR');
  assert.equal(npmEntries('atelier/three-eras/current', {}, lock)[0].policy, 'through parent lock');
});

test('compares a two-part PyPI release as an exact version and resolves pinned action commits', async () => {
  const sha = 'a'.repeat(40);
  const url = 'https://api.github.com/repos/actions/setup-node/releases/latest';
  const entries = [reference({ name: 'packaging', kind: 'pypi', current: '26.4', source: 'pypi' }),
    reference({ name: 'action', kind: 'github', current: sha, source: url })];
  const bodies = { pypi: '{"info":{"version":"26.4"}}', [url]: '{"tag_name":"v7.2.0"}',
    [url.replace('releases/latest', 'commits/v7.2.0')]: JSON.stringify({sha}) };
  const rows = await checkReleases(entries, async key => bodies[key]);
  assert.ok(rows.every(row => row.status === 'current'));
});
