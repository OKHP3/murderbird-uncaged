import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const locator = fileURLToPath(new URL('../scripts/locate-original.py', import.meta.url));
const payload = 'synthetic target';
const hash = createHash('sha256').update(payload).digest('hex');
const options = { skip: process.platform === 'win32' };

function setup(t) {
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'locate-fixture-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

function scan(kind, source, ...options) {
  const run = spawnSync('python3', [locator, kind, source, '--bytes', String(payload.length),
    '--sha256', hash, ...options], { encoding: 'utf8' });
  assert.equal(run.stderr, '');
  return { code: run.status, ...JSON.parse(run.stdout) };
}

test('locates renamed bytes and rejects same-size decoys without following links', options, t => {
  const root = setup(t);
  const selected = join(root, 'selected');
  const outside = join(root, 'outside');
  mkdirSync(selected);
  mkdirSync(outside);
  writeFileSync(join(outside, 'other'), payload);
  writeFileSync(join(selected, 'expected-name'), 'x'.repeat(payload.length));
  symlinkSync(outside, join(selected, 'directory-link'));
  symlinkSync(join(outside, 'other'), join(selected, 'file-link'));

  const miss = scan('--directory', selected);
  assert.equal(miss.code, 1);
  assert.equal(miss.status, 'no_match');
  assert.equal(miss.sizeCandidates, 1);
  writeFileSync(join(selected, 'renamed'), payload);
  const hit = scan('--directory', selected);
  assert.equal(hit.code, 0);
  assert.equal(hit.matches, 1);
  assert.equal(hit.sizeCandidates, 2);
  assert.ok(!Object.hasOwn(hit, 'matchedNames'));
  assert.deepEqual(scan('--directory', selected, '--show-names').matchedNames, ['renamed']);
  assert.equal(scan('--directory', join(selected, 'directory-link')).status, 'incomplete');
  mkdirSync(join(outside, 'nested'));
  assert.equal(scan('--directory', join(selected, 'directory-link', 'nested')).code, 2);
});

test('reads direct ZIP members and distinguishes unreadable sources from a scoped miss', options, t => {
  const root = setup(t);
  const archive = join(root, 'evidence.zip');
  const fixture = spawnSync('python3', ['-c', [
    'import sys, zipfile, stat',
    'with zipfile.ZipFile(sys.argv[1], "w") as z:',
    '  z.writestr("renamed.bin", sys.argv[2])',
    '  z.writestr("wrong.bin", "X" * len(sys.argv[2]))',
    '  link = zipfile.ZipInfo("link"); link.external_attr = (stat.S_IFLNK | 0o777) << 16',
    '  z.writestr(link, sys.argv[2])',
  ].join('\n'), archive, payload], { encoding: 'utf8' });
  assert.equal(fixture.status, 0, fixture.stderr);
  const found = scan('--zip', archive, '--show-names');
  assert.equal(found.code, 0);
  assert.equal(found.sizeCandidates, 2);
  assert.deepEqual(found.matchedNames, ['renamed.bin']);
  assert.equal(scan('--directory', root).code, 1);
  assert.equal(scan('--directory', join(root, 'missing')).status, 'incomplete');
  const bytes = readFileSync(archive);
  const offset = bytes.indexOf('X'.repeat(payload.length));
  assert.ok(offset >= 0);
  bytes[offset] ^= 1;
  writeFileSync(archive, bytes);
  const partial = scan('--zip', archive);
  assert.equal(partial.code, 2);
  assert.equal(partial.matches, 1);
  assert.equal(partial.errors.BadZipFile, 1);
  writeFileSync(archive, 'damaged');
  const unreadable = scan('--zip', archive);
  assert.equal(unreadable.code, 2);
  assert.equal(unreadable.errors.BadZipFile, 1);
});

test('an entry added immediately after directory enumeration makes the scan incomplete', options, t => {
  const root = setup(t);
  const race = spawnSync('python3', ['-B', '-c', [
    'import importlib.util, os, pathlib, sys',
    'from unittest.mock import patch',
    'script, folder, content, digest = sys.argv[1:]',
    'root = pathlib.Path(folder)',
    'spec = importlib.util.spec_from_file_location("locator", script)',
    'locator = importlib.util.module_from_spec(spec)',
    'spec.loader.exec_module(locator)',
    'listdir = os.listdir',
    'def add_after_listing(fd):',
    '    names = listdir(fd)',
    '    stamp = os.fstat(fd)',
    '    (root / "added").write_bytes(content.encode())',
    '    os.utime(fd, ns=(stamp.st_atime_ns, stamp.st_mtime_ns + 2_000_000_000))',
    '    return names',
    'with patch.object(locator.os, "listdir", add_after_listing):',
    '    found = locator.scan(root, "directory", len(content), digest, False)',
    '    assert found["status"] == "incomplete" and found["errors"] == {"DirectoryChanged": 1}, found',
  ].join('\n'), locator, root, payload, hash], { encoding: 'utf8' });
  assert.equal(race.status, 0, race.stderr);
  assert.equal(scan('--directory', root).status, 'match');
});
