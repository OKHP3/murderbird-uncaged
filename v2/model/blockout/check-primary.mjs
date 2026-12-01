// Read-only geometry/source identity checks; these cannot accept likeness.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { loadInputs } from '../../scripts/inputs.mjs'

const sha = b => createHash('sha256').update(b).digest('hex')
const root = new URL('../../../', import.meta.url)
const receipt = JSON.parse(await readFile(new URL('outputs/primary-01-build.json', import.meta.url)))
const source = await readFile(new URL('build-primary.py', import.meta.url))
assert.equal(sha(source), receipt.sourceSha256, 'Generator changed after build')
assert.equal(sha(await readFile(new URL('atelier/delivery/first-choice.blend', root))),
  receipt.donorSha256, 'Immutable donor changed')
for (const f of receipt.files) {
  const bytes = await readFile(new URL(f.path, root))
  assert.equal(bytes.length, f.bytes)
  assert.equal(sha(bytes), f.sha256)
}
const inputs = await loadInputs('v2/model/blockout/primary-01.json')
const glb = inputs.model
const document = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString())
assert.equal(document.animations?.length ?? 0, 0, 'Static candidate must not contain animation')
assert.equal(document.skins?.length ?? 0, 0, 'No rigging')
assert.equal(document.cameras?.length ?? 0, 0, 'Camera contract stays external')
const nodes = document.nodes ?? []
for (const region of ['head', 'legs-feet', 'breast', 'neck', 'wing.left', 'wing.right'])
  assert.ok(nodes.some(n => n.extras?.v2_region === region), `Missing ${region}`)
assert.equal(nodes.find(n => n.extras?.v2_region === 'wing.left').extras.anatomical_side, 'left')
assert.equal(nodes.find(n => n.extras?.v2_region === 'wing.right').extras.anatomical_side, 'right')
// "Saddle" also names ankle and brow geometry; do not reject those by substring.
assert.ok(!nodes.some(n => /assembly support|support stand|support saddle|studio/i.test(n.name)),
  'Fixtures must not enter candidate')
assert.equal(inputs.identity.cameraContractSha256,
  '6e236ba98728c4fc1c433c67c8455000863f7d222db7eac5dc3c2f3134e54aae')
console.log('PASS: pinned generator/donor/binaries, six regions, anatomical sides, static GLB and unchanged cameras')
