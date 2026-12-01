// Separate, allowlisted static build. Never loads the root config or public tree.
import { defineConfig } from 'vite';
import { readFile, realpath } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertCandidate, assertContract } from './src/state.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
async function read(path) {
  const actual = await realpath(resolve(root, path));
  if (relative(root, actual).startsWith('..')) throw Error(`Input escapes workspace: ${path}`);
  return readFile(actual);
}
async function pinned(path, pin) {
  const bytes = await read(path);
  if (bytes.length !== pin.bytes || hash(bytes) !== pin.sha256) throw Error(`Input identity mismatch: ${path}`);
  return bytes;
}

export default defineConfig({
  appType: 'mpa',
  root: resolve(root, 'v2'),
  publicDir: false,
  base: './',
  build: {
    outDir: resolve(root, 'v2/dist'),
    emptyOutDir: true,
    rollupOptions: { input: 'virtual:verified-v2-build' },
  },
  plugins: [{
    name: 'verified-v2-allowlist',
    resolveId(id) { if (id === 'virtual:verified-v2-build') return '\0verified-v2-build'; },
    load(id) { if (id === '\0verified-v2-build') return 'export {}'; },
    async generateBundle(_, bundle) {
      // Deliberately preserve native browser modules and the viewer's import map.
      // Only these selected runtime bytes enter the build; never copy v2/ wholesale.
      const selected = process.env.V2_CANDIDATE_JSON ||
        'v2/model/materials/surfaces-01-builder-candidate.json';
      const candidate = assertCandidate(JSON.parse(await read(selected)));
      const model = await pinned(candidate.path, candidate);
      if (model.toString('ascii', 0, 4) !== 'glTF' || model.readUInt32LE(4) !== 2 ||
          model.readUInt32LE(8) !== model.length || model.readUInt32LE(16) !== 0x4e4f534a) {
        throw Error('Complete GLB 2 with JSON chunk required.');
      }
      const gltf = JSON.parse(model.subarray(20, 20 + model.readUInt32LE(12)).toString());
      if ([...gltf.images || [], ...gltf.buffers || []].some(item => item.uri && !item.uri.startsWith('data:'))) {
        throw Error('External GLB resources forbidden.');
      }
      const manifestBytes = await read('v2/reference/manifest.json');
      const manifest = JSON.parse(manifestBytes);
      if (manifest.schema_version !== 1 || manifest.originals?.length !== 7) throw Error('Seven reference pins required.');
      const contractBytes = await read('v2/compare/contract.json');
      const contract = assertContract(JSON.parse(contractBytes));
      const assets = new Map([
        ['index.html', '<!doctype html><meta http-equiv="refresh" content="0;url=./v2/">'],
        ['v2/index.html', await read('v2/index.html')],
        ['v2/data/model.glb', model],
        ['v2/data/contract.json', contractBytes],
        ['v2/data/identity.json', JSON.stringify({
          candidate, cameraRevision: contract.revision, cameraContractSha256: hash(contractBytes),
          referenceManifestSha256: hash(manifestBytes),
          references: manifest.originals.map(({ id, bytes, sha256 }) => ({ id, bytes, sha256 })),
        }, null, 2)],
      ]);
      for (const item of manifest.originals) {
        if (item.bytes !== item.expected_bytes || item.sha256 !== item.expected_sha256) throw Error('Reference pins disagree.');
        const source = item.id === 'first-choice' ? 'media/murderbird-first-choice-635f0e15.mp4' :
          `media/cg-references-${item.id}.${item.path.split('.').at(-1)}`;
        const bytes = await pinned(source, item);
        if (item.id !== 'first-choice') assets.set(`v2/reference/${item.id}`, bytes);
      }
      for (const name of ['main.js', 'state.js', 'scene.js', 'style.css']) assets.set(`v2/src/${name}`, await read(`v2/src/${name}`));
      for (const name of ['build/three.module.js', 'build/three.core.js',
        'examples/jsm/loaders/GLTFLoader.js', 'examples/jsm/utils/BufferGeometryUtils.js',
        'examples/jsm/utils/SkeletonUtils.js']) {
        assets.set(`v2/three/${name}`, await read(`node_modules/three/${name}`));
      }
      for (const name of Object.keys(bundle)) delete bundle[name];
      for (const [fileName, source] of assets) this.emitFile({ type: 'asset', fileName, source });
      console.log(`Verified separate build: ${candidate.id}; ${assets.size} allowlisted files.`);
    },
  }],
  preview: { host: '127.0.0.1', port: 3002, strictPort: true },
});
