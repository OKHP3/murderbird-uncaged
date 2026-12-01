import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { validateCandidate, json, digest, verified } from './inputs.mjs'

test('baseline loading schema rejects invalid identity and path escape',async()=>{
  const candidate=await json('v2/compare/candidate.json')
  validateCandidate(candidate)
  for(const patch of [{path:'../private.glb'},{sha256:'bad'},{era:'advanced'},{transform:'auto-fit'},{bytes:0},{schemaVersion:2}]){
    assert.throws(()=>validateCandidate({...candidate,...patch}))
  }
  const bytes=await verified(candidate.path,candidate)
  assert.equal(digest(bytes),candidate.sha256)
  await assert.rejects(()=>verified(candidate.path,{...candidate,bytes:1}),/Identity mismatch/)
})
test('fixed camera contract covers all regions and registered eight-angle views',async()=>{
  const c=await json('v2/compare/contract.json')
  const reference=await json('v2/reference/manifest.json')
  assert.deepEqual(Object.keys(c.regions),reference.regions)
  assert.equal(new Set(c.turntable.azimuths).size,8)
  assert.deepEqual(Object.keys(c.lights),['neutral','exhibit'])
  for(const [name,r] of Object.entries(c.regions)){
    assert.ok(r.camera in c.heroes,name)
    for(const roi of [r.referenceRoi,r.candidateRoi]){
      assert.equal(roi.length,4);assert.ok(roi.every(Number.isFinite))
      assert.ok(roi[0]>=0 && roi[1]>=0 && roi[2]>0 && roi[3]>0)
      assert.ok(roi[0]+roi[2]<=1 && roi[1]+roi[3]<=1)
    }
  }
  assert.match(c.maskPolicy,/not segmented/)
})
test('all generated binaries remain excluded from Git and deployment',async()=>{
  for(const file of ['.gitignore','.replitignore']){
    assert.match(await readFile(file,'utf8'),/^v2\/compare\/outputs\/$/m)
  }
})
