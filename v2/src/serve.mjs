// Standalone allowlisted preview only. Does not invoke the root build or serve the repository.
import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { assertCandidate, assertContract } from './state.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = path => readFile(resolve(root, path));
async function pinned(path, pin) {
  const actual = await realpath(resolve(root, path));
  if (relative(root, actual).startsWith('..')) throw new Error('Input escapes repository.');
  const bytes = await readFile(actual);
  if (bytes.length !== pin.bytes || hash(bytes) !== pin.sha256) throw new Error(`Input identity mismatch: ${path}`);
  return bytes;
}
const candidate = assertCandidate(JSON.parse(await read(process.argv[2] || 'v2/compare/candidate.json')));
const model = await pinned(candidate.path, candidate);
if (model.toString('ascii', 0, 4) !== 'glTF' || model.readUInt32LE(4) !== 2 ||
    model.readUInt32LE(8) !== model.length || model.readUInt32LE(16) !== 0x4e4f534a) {
  throw new Error('A complete embedded GLB 2 is required.');
}
const document = JSON.parse(model.subarray(20, 20 + model.readUInt32LE(12)).toString());
for (const item of [...document.buffers ?? [], ...document.images ?? []]) {
  if (item.uri && !item.uri.startsWith('data:')) throw new Error('External GLB resources are forbidden.');
}
const manifestBytes = await read('v2/reference/manifest.json');
const manifest = JSON.parse(manifestBytes);
if (manifest.schema_version !== 1 || manifest.originals?.length !== 7) throw new Error('Seven pinned references required.');
const references = new Map();
for (const item of manifest.originals) {
  if (item.bytes !== item.expected_bytes || item.sha256 !== item.expected_sha256) throw new Error('Reference pins disagree.');
  // Read only approved, existing local originals; never fetch, substitute or create binary inputs.
  const local = item.id === 'first-choice' ? 'media/murderbird-first-choice-635f0e15.mp4' :
    `media/cg-references-${item.id}.${item.path.split('.').at(-1)}`;
  references.set(item.id, { item, bytes: await pinned(local, item) });
}
const contractBytes = await read('v2/compare/contract.json');
const contract = assertContract(JSON.parse(contractBytes));
const identity = {
  candidate, cameraRevision: contract.revision, cameraContractSha256: hash(contractBytes),
  referenceManifestSha256: hash(manifestBytes),
  references: manifest.originals.map(({ id, bytes, sha256 }) => ({ id, bytes, sha256 })),
};
const routes = new Map([
  ['/v2/', ['text/html', await read('v2/index.html')]],
  ['/v2/data/identity.json', ['application/json', JSON.stringify(identity)]],
  ['/v2/data/contract.json', ['application/json', contractBytes]],
  ['/v2/data/model.glb', ['model/gltf-binary', model]],
]);
for (const name of ['main.js', 'state.js', 'scene.js', 'style.css']) {
  routes.set(`/v2/src/${name}`, [name.endsWith('.css') ? 'text/css' : 'text/javascript', await read(`v2/src/${name}`)]);
}
for (const [id, { item, bytes }] of references) {
  if (id !== 'first-choice') routes.set(`/v2/reference/${id}`, [item.path.endsWith('.jpg') ? 'image/jpeg' : 'image/png', bytes]);
}
for (const name of ['build/three.module.js', 'build/three.core.js',
  'examples/jsm/loaders/GLTFLoader.js', 'examples/jsm/utils/BufferGeometryUtils.js',
  'examples/jsm/utils/SkeletonUtils.js']) {
  routes.set(`/v2/three/${name}`, ['text/javascript', await read(`node_modules/three/${name}`)]);
}
const policy = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self'; img-src 'self' blob: data:; connect-src 'self' blob:; worker-src blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'self' https://*.replit.dev https://*.replit.com";
createServer((req, res) => {
  const path = new URL(req.url, 'http://preview.invalid').pathname;
  if (path === '/' || path === '/v2') { res.writeHead(302, { Location: '/v2/' }).end(); return; }
  const route = routes.get(path);
  if (!route || !['GET', 'HEAD'].includes(req.method)) { res.writeHead(404).end('Not found'); return; }
  res.writeHead(200, {
    'Content-Type': route[0], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': policy,
  }).end(req.method === 'HEAD' ? undefined : route[1]);
}).listen(Number(process.env.PORT || 3002), process.env.HOST || '127.0.0.1',
  () => console.log(`Separate v2 preview ready: ${candidate.id} / ${contract.revision}`));
