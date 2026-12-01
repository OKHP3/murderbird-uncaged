import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {loadInputs} from '../../scripts/inputs.mjs'
const root=new URL('../../../',import.meta.url),sha=b=>createHash('sha256').update(b).digest('hex')
const receipt=JSON.parse(await readFile(new URL('outputs/secondary-01-build.json',import.meta.url)))
const input=await loadInputs('v2/model/secondary/secondary-01.json')
assert.equal(sha(await readFile(new URL(input.candidate.source,root))),receipt.sourceSha256)
for(const p of [receipt.parentInput,...receipt.additionalInputs,...receipt.files])
  assert.equal(sha(await readFile(new URL(p.path,root))),p.sha256,p.path)
for(const p of receipt.files)assert.equal((await readFile(new URL(p.path,root))).length,p.bytes)
const b=input.model,doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())
for(const key of ['animations','skins','cameras'])assert.equal(doc[key]?.length??0,0)
const nodes=doc.nodes??[]
for(const region of ['head','breast','legs-feet','wing.left','wing.right'])
  assert.ok(nodes.some(n=>n.extras?.v2_region===region),region)
assert.equal(nodes.filter(n=>n.extras?.v2_form_role==='breast-shingle').length,104)
for(const side of ['left','right']){
  const plates=nodes.filter(n=>n.extras?.v2_region==='wing.'+side&&n.extras?.v2_form_role==='wing-feather')
  assert.equal(plates.length,23);assert.ok(plates.every(n=>n.extras.anatomical_side===side))
}
const repair=nodes.filter(n=>n.extras?.repair_seam_id)
assert.equal(repair.length,3)
assert.ok(repair.every(n=>n.extras.anatomical_side==='left'&&n.extras.repair_seam_id==='inherited-left-shoulder'))
assert.equal(input.identity.cameraContractSha256,'6e236ba98728c4fc1c433c67c8455000863f7d222db7eac5dc3c2f3134e54aae')
console.log('PASS armor: exact source/native/GLB/approval pins, 104 breast + 46 wing plates, one anatomical-left repair, static export, frozen camera')
