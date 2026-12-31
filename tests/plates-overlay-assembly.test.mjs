import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdtemp, readFile, readdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {BASE_PATCHES, applyBasePatch, baseCarriesPlates} from '../scripts/plates-overlay-patch.mjs';
import {COPY_FIXES} from '../scripts/final-copy-fixes.mjs';

// Runs the real assembler against a small local stand-in for the published site.
const root = fileURLToPath(new URL('..', import.meta.url));
const revision = 'a'.repeat(40);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const tracked = (await readdir(join(root, 'public/plates'), {recursive: true, withFileTypes: true}))
  .filter(entry => entry.isFile())
  .map(entry => join(entry.parentPath, entry.name).slice(join(root, 'public/').length).replaceAll('\\', '/'));

async function assemble(t, files, served = files) {
  const manifest = JSON.stringify({
    revision, workingTreeDirty: false,
    files: Object.entries(files).map(([path, text]) => ({path, bytes: Buffer.byteLength(text), sha256: sha(text)})),
  });
  const requested = [];
  const server = createServer((req, res) => {
    const path = req.url.slice('/site/'.length);
    requested.push(path);
    const body = path === 'release.json' ? manifest : served[path];
    res.writeHead(body === undefined ? 404 : 200).end(body);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const work = await mkdtemp(join(tmpdir(), 'plates-overlay-'));
  t.after(async () => { server.close(); await rm(work, {recursive: true, force: true}); });
  const out = join(work, 'site');
  const child = spawn(process.execPath, ['scripts/assemble-plates-overlay.mjs', `http://127.0.0.1:${server.address().port}/site`, revision, out], {cwd: root});
  let log = '';
  child.stdout.on('data', chunk => { log += chunk; });
  child.stderr.on('data', chunk => { log += chunk; });
  const code = await new Promise(resolve => child.on('close', resolve));
  const read = path => readFile(join(out, path), 'utf8');
  return {code, log, manifest, requested, read, out};
}

const fullBase = () => ({
  'index.html': '<div id="app"></div><nav><a href="./plates/">Living Plates</a></nav>\n',
  'cg.html': 'already final copy\n',
  'sitemap.xml': '<loc>https://okhp3.github.io/murderbird-uncaged/plates/</loc>\n',
  'assets/exhibit-Ab12.js': 'bundle\n',
  ...Object.fromEntries(tracked.map(path => [path, `published ${path}\n`])),
});

test('a full base that already has the plates gets the tracked plates and no other change', async t => {
  const files = fullBase();
  const run = await assemble(t, files);
  assert.equal(run.code, 0, run.log);
  for (const path of tracked) assert.ok((await readFile(join(run.out, path))).equals(await readFile(join(root, 'public', path))), path);
  for (const path of Object.keys(files).filter(path => !path.startsWith('plates/'))) assert.equal(await run.read(path), files[path], path);
  assert.equal(await run.read('release.json'), run.manifest);
  const record = JSON.parse(await run.read('plates/overlay.json'));
  assert.equal(record.baseRevision, revision);
  assert.deepEqual(record.patchedBaseFiles, []);
  assert.deepEqual(record.files.map(file => file.path).sort(), [...tracked].sort());
  assert.ok(!run.requested.some(path => path.startsWith('plates/')), 'replaced plates are not downloaded');
});

test('a changed file elsewhere on a full base stops the overlay', async t => {
  const files = fullBase();
  for (const path of ['cg.html', 'index.html']) {
    const run = await assemble(t, files, {...files, [path]: 'changed after release\n'});
    assert.notEqual(run.code, 0);
    assert.match(run.log, new RegExp(`does not match its release record: ${path.replace('.', '\\.')}`));
  }
});

test('a base without the plates still gains the routes and copy fixes', async t => {
  const files = {'folio.html': BASE_PATCHES['folio.html'].anchor, 'sitemap.xml': BASE_PATCHES['sitemap.xml'].anchor};
  for (const fix of COPY_FIXES) {
    const path = ['index.html', 'cg.html', 'assets/exhibit-Ab12.js', 'assets/cg-Ab12.js'].find(name => fix.target.test(name));
    files[path] = `${files[path] || ''}${fix.find}\n`;
  }
  files['index.html'] += BASE_PATCHES['index.html'].anchor;
  files['assets/cg-Ab12.js'] += 'https://github.com/OKHP3/murderbird-uncaged/blob/e305989bff863aab827a0bdc4ee3395de32e0d61/assets/audit/cg-recursive-three-loop01/loop03/delivery/retained04/${s.value}/murderbird-recursive-${s.value}.blend\n';
  const run = await assemble(t, files);
  assert.equal(run.code, 0, run.log);
  assert.equal(await run.read('folio.html'), applyBasePatch('folio.html', files['folio.html']));
  assert.match(await run.read('index.html'), /data-plates-navigation/);
  assert.equal(JSON.parse(await run.read('plates/overlay.json')).patchedBaseFiles.length, 6);
});

test('a partial or untracked set of published plates fails closed', () => {
  const overlay = ['plates/index.html', 'plates/img/a.webp'];
  assert.equal(baseCarriesPlates(['index.html'], overlay), false);
  assert.equal(baseCarriesPlates(['index.html', ...overlay], overlay), true);
  assert.throws(() => baseCarriesPlates(['plates/img/a.webp'], overlay), /without plates\/index\.html/);
  assert.throws(() => baseCarriesPlates([...overlay, 'plates/img/gone.webp'], overlay), /not tracked: plates\/img\/gone\.webp/);
});
