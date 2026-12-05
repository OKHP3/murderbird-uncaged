// Make a temporary standalone review candidate from the root npm lock and final plate sources.
import {createHash} from 'node:crypto';
import {cp, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const locked = JSON.parse(await readFile(join(root, 'package-lock.json'), 'utf8')).packages['node_modules/three'];
const installed = join(root, 'node_modules/three');
const {version} = JSON.parse(await readFile(join(installed, 'package.json'), 'utf8'));
if (version !== locked.version || !locked.integrity) throw Error('Install the locked Three.js package with npm ci first.');

const source = join(root, 'public/plates');
const html = await readFile(join(source, 'index.html'), 'utf8');
function replaceOnce(text, before, after) {
  if (text.split(before).length !== 2) throw Error('The reviewed plate loader has changed. Review its renderer integration.');
  return text.replace(before, () => after);
}
// The classic viewer and its still mode share one initializer. A missing module must also start still mode.
let candidate = replaceOnce(html, '<script src="vendor/three.min.js"></script>\n<script>\n(function () {',
  '<script>\n(async function () {');
candidate = replaceOnce(candidate, 'try { renderer = new THREE.WebGLRenderer(',
  'var THREE;\n  try { THREE = await import("./vendor/three.module.js"); renderer = new THREE.WebGLRenderer(');
candidate = replaceOnce(candidate, 'extensions: { derivatives: true }, ', ''); // Core in WebGL2.

const staging = await mkdtemp(join(tmpdir(), 'plates-renderer-'));
try {
  const plates = join(staging, 'plates');
  await mkdir(join(plates, 'vendor'), {recursive: true});
  await cp(join(source, 'img'), join(plates, 'img'), {recursive: true});
  await writeFile(join(plates, 'index.html'), candidate);
  const receipt = {name: 'three', version, tarball: locked.resolved, integrity: locked.integrity, files: {}};
  for (const name of ['build/three.module.js', 'build/three.core.js', 'LICENSE']) {
    const bytes = await readFile(join(installed, name));
    const filename = name.split('/').pop();
    await writeFile(join(plates, 'vendor', filename), bytes);
    receipt.files[filename] = createHash('sha256').update(bytes).digest('hex');
  }
  await writeFile(join(staging, 'renderer.json'), JSON.stringify(receipt, null, 2) + '\n');
  console.log(staging);
} catch (error) {
  await rm(staging, {recursive: true, force: true});
  throw error;
}
