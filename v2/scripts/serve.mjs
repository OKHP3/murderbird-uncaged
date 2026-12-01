import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { root, loadInputs } from './inputs.mjs'

// No directory serving, filesystem query parameters, Vite /@fs or repository root.
const inputs = await loadInputs(process.argv[2])
const routes = new Map([
  ['/', ['text/html', await readFile(resolve(root, 'v2/compare/index.html'))]],
  ['/app.js', ['text/javascript', await readFile(resolve(root, 'v2/compare/app.js'))]],
  ['/contract', ['application/json', JSON.stringify(inputs.contract)]],
  ['/identity', ['application/json', JSON.stringify(inputs.identity)]],
  ['/candidate.glb', ['model/gltf-binary', inputs.model]],
])
for (const [id, { item, bytes }] of inputs.references)
  routes.set(`/reference/${id}`, [item.path.endsWith('.mp4') ? 'video/mp4' : item.path.endsWith('.png') ? 'image/png' : 'image/jpeg', bytes])
for (const name of ['build/three.module.js', 'build/three.core.js', 'examples/jsm/loaders/GLTFLoader.js',
  'examples/jsm/utils/BufferGeometryUtils.js', 'examples/jsm/utils/SkeletonUtils.js'])
  routes.set(`/three/${name}`, ['text/javascript', await readFile(resolve(root, 'node_modules/three', name))])
const server = createServer((req, res) => {
  const route = routes.get(req.url)
  if (!route || !['GET', 'HEAD'].includes(req.method)) { res.writeHead(404); res.end('Not found'); return }
  res.writeHead(200, { 'Content-Type': route[0], 'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' blob:; worker-src blob:; object-src 'none'; base-uri 'none'" })
  res.end(req.method === 'HEAD' ? undefined : route[1])
})
server.listen(Number(process.env.PORT || 5000), '0.0.0.0', () => console.log('W2 allowlisted comparison ready'))
