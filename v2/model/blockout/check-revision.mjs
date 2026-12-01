// Read-only source/binary/GLB checks for a numbered immutable primary revision.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { loadInputs } from '../../scripts/inputs.mjs'

const version = process.argv[2] ?? '02'
assert.match(version, /^\d{2}[a-z]?(?:-fit|-clear|-smooth|-qa)?$/)
const root = new URL('../../../', import.meta.url)
const relative = `v2/model/blockout/primary-${version}.json`
const receipt = JSON.parse(await readFile(
  new URL(`outputs/primary-${version}-build.json`, import.meta.url)))
const inputs = await loadInputs(relative)
const sha = b => createHash('sha256').update(b).digest('hex')
assert.equal(sha(await readFile(new URL(inputs.candidate.source, root))), receipt.sourceSha256)
assert.equal(sha(await readFile(new URL('atelier/delivery/first-choice.blend', root))),
  receipt.donorSha256)
if (receipt.parentInput)
  assert.equal(sha(await readFile(new URL(receipt.parentInput.path, root))),
    receipt.parentInput.sha256, 'Preserved parent native changed')
if (receipt.helperInput)
  assert.equal(sha(await readFile(new URL(receipt.helperInput.path, root))),
    receipt.helperInput.sha256, 'Pinned geometry helper changed')
if (receipt.shellHelper)
  assert.equal(sha(await readFile(new URL(receipt.shellHelper.path, root))),
    receipt.shellHelper.sha256, 'Pinned shell helper changed')
if (receipt.parentReceiptInput)
  assert.equal(sha(await readFile(new URL(receipt.parentReceiptInput.path, root))),
    receipt.parentReceiptInput.sha256, 'Pinned parent receipt changed')
for (const pin of receipt.additionalInputs ?? [])
  assert.equal(sha(await readFile(new URL(pin.path, root))), pin.sha256, `Changed input ${pin.path}`)
for (const f of receipt.files) {
  const bytes = await readFile(new URL(f.path, root))
  assert.equal(bytes.length, f.bytes)
  assert.equal(sha(bytes), f.sha256)
}
const b = inputs.model
const doc = JSON.parse(b.subarray(20, 20+b.readUInt32LE(12)).toString())
for (const key of ['animations','skins','cameras'])
  assert.equal(doc[key]?.length ?? 0, 0, `${key} must not be exported`)
const nodes = doc.nodes ?? []
for (const region of ['head','legs-feet','breast','wing.left','wing.right'])
  assert.ok(nodes.some(n=>n.extras?.v2_region === region), `Missing ${region}`)
assert.ok(nodes.some(n=>n.extras?.v2_region === 'neck' ||
  n.extras?.v2_regions?.split(',').includes('neck')), 'Missing neck identity')
for (const side of ['left','right'])
  assert.equal(nodes.find(n=>n.extras?.v2_region === `wing.${side}`).extras.anatomical_side, side)
assert.ok(!nodes.some(n=>/assembly support|support stand|support saddle|studio/i.test(n.name)))
assert.equal(inputs.identity.cameraContractSha256,
  '6e236ba98728c4fc1c433c67c8455000863f7d222db7eac5dc3c2f3134e54aae')
console.log(`PASS primary ${version}: exact source/native/GLB pins, six regional identities, static export and frozen cameras`)
