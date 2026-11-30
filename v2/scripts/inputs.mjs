import { readFile, mkdir, writeFile, realpath } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = fileURLToPath(new URL('../../', import.meta.url))
export const digest = data => createHash('sha256').update(data).digest('hex')
export const json = async path => JSON.parse(await readFile(resolve(root, path), 'utf8'))
export async function verified(path, pin) {
  const actual = await realpath(resolve(root, path))
  if (relative(root, actual).startsWith('..')) throw Error('Input escapes repository')
  const bytes = await readFile(actual)
  if (bytes.length !== pin.bytes || digest(bytes) !== pin.sha256) throw Error(`Identity mismatch: ${path}`)
  return bytes
}
export function validateCandidate(c) {
  if (c.schemaVersion !== 1 || !/^[a-z0-9-]+$/.test(c.id) ||
      !['maker', 'mechanic', 'builder'].includes(c.era) || c.transform !== 'identity' ||
      !/^[a-f0-9]{64}$/.test(c.sha256) || !Number.isSafeInteger(c.bytes) || c.bytes < 20 ||
      typeof c.path !== 'string' || c.path.startsWith('/') || c.path.split('/').includes('..') ||
      !c.path.endsWith('.glb')) throw Error('Invalid candidate contract')
}
export const referencePath = item => `v2/compare/outputs/inputs/${item.id}.${item.path.split('.').at(-1)}`
export async function loadInputs(candidatePath = 'v2/compare/candidate.json') {
  const candidate = await json(candidatePath)
  validateCandidate(candidate)
  const model = await verified(candidate.path, candidate)
  if (model.toString('ascii', 0, 4) !== 'glTF' || model.readUInt32LE(4) !== 2 ||
      model.readUInt32LE(8) !== model.length) throw Error('Not a complete GLB 2')
  // The server deliberately allows no external model resource URLs.
  const document = JSON.parse(model.subarray(20, 20 + model.readUInt32LE(12)).toString())
  for (const item of [...document.buffers ?? [], ...document.images ?? []])
    if (item.uri && !item.uri.startsWith('data:')) throw Error('GLB must embed all resources')
  const manifestBytes = await readFile(resolve(root, 'v2/reference/manifest.json'))
  const manifest = JSON.parse(manifestBytes)
  if (manifest.schema_version !== 1 || manifest.originals.length !== 7) throw Error('Unexpected reference contract')
  const references = new Map()
  for (const item of manifest.originals) {
    if (item.sha256 !== item.expected_sha256 || item.bytes !== item.expected_bytes)
      throw Error(`Reference pin disagreement: ${item.id}`)
    references.set(item.id, { item, bytes: await verified(referencePath(item), item) })
  }
  const contractBytes = await readFile(resolve(root, 'v2/compare/contract.json'))
  return { candidate, model, references, contract: JSON.parse(contractBytes),
    identity: { candidate, referenceManifestSha256: digest(manifestBytes),
      references: manifest.originals.map(({ id, sha256, bytes }) => ({ id, sha256, bytes })),
      cameraContractSha256: digest(contractBytes), cameraRevision: JSON.parse(contractBytes).revision } }
}
export async function acquire() {
  const manifest = await json('v2/reference/manifest.json')
  await mkdir(resolve(root, 'v2/compare/outputs/inputs'), { recursive: true })
  for (const item of manifest.originals) {
    if (item.sha256 !== item.expected_sha256 || item.bytes !== item.expected_bytes) throw Error('Pin disagreement')
    const path = referencePath(item)
    try { await verified(path, item); console.log(`Verified ${item.id}`); continue }
    catch (error) { if (error.code !== 'ENOENT') throw error }
    const response = await fetch(item.url, { redirect: 'error', signal: AbortSignal.timeout(60000) })
    if (!response.ok) throw Error(`HTTP ${response.status}: ${item.id}`)
    const bytes = Buffer.from(await response.arrayBuffer())
    if (bytes.length !== item.bytes || digest(bytes) !== item.sha256) throw Error(`Download pin mismatch: ${item.id}`)
    await writeFile(resolve(root, path), bytes, { flag: 'wx' })
    console.log(`Acquired exact pin: ${item.id}`)
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'acquire') await acquire()
  else console.log(JSON.stringify((await loadInputs(process.argv[2])).identity, null, 2))
}
