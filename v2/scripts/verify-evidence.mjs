import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { root, digest, loadInputs } from './inputs.mjs'

const directory=resolve(root,process.argv[2] || 'v2/compare/outputs/baseline-run-03')
if(!directory.startsWith(resolve(root,'v2/compare/outputs')+'/'))throw Error('Evidence must stay in outputs')
const receipt=JSON.parse(await readFile(resolve(directory,'receipt.json'),'utf8'))
const inputs=await loadInputs(process.argv[3])
assert.deepEqual(receipt.identity,inputs.identity,'Input/camera identity drift')
assert.deepEqual(receipt.errors,[])
assert.equal(receipt.files.length,47)
assert.equal(receipt.views.length,22)
assert.equal(receipt.repeatability.sameCamera,true)
assert.equal(receipt.repeatability.sameProjection,true)
assert.equal(receipt.repeatability.samePixels,true)
assert.equal(receipt.repeatability.beforeSha256,receipt.repeatability.afterSha256)
for(const [path,sha] of Object.entries(receipt.sources))
  assert.equal(digest(await readFile(resolve(root,path))),sha,`Producer source drift: ${path}`)
for(const file of receipt.files){
  assert.ok(!file.name.includes('/') && !file.name.includes('..'))
  const bytes=await readFile(resolve(directory,file.name))
  assert.equal(bytes.length,file.bytes,file.name)
  assert.equal(digest(bytes),file.sha256,file.name)
}
const csv=await readFile(resolve(directory,'regions.csv'),'utf8')
assert.equal(csv.trim().split('\n').length,13)
assert.equal(csv.match(/UNSCORED_NOT_ACCEPTED/g).length,12)
console.log('PASS: 47 file hashes, 22 views, 12 region rows, frozen inputs/sources and exact reload repeatability')
