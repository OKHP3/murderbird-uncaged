// Exact oriented triangle positions/transforms, independent of UV vertex splits.
import assert from 'node:assert/strict'
import {readFile, writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'

const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const sha=b=>createHash('sha256').update(b).digest('hex')
const read=p=>readFile(new URL(p,root))
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]

export function documentOf(bytes){
  assert.equal(bytes.toString('ascii',0,4),'glTF')
  assert.equal(bytes.readUInt32LE(4),2)
  assert.equal(bytes.readUInt32LE(8),bytes.length)
  const size=bytes.readUInt32LE(12)
  return {doc:JSON.parse(bytes.subarray(20,20+size).toString()),binary:bytes.subarray(28+size)}
}

export function geometry(bytes){
  const {doc,binary}=documentOf(bytes)
  assert.equal(doc.animations?.length??0,0)
  assert.equal(doc.skins?.length??0,0)
  assert.equal(doc.cameras?.length??0,0)
  function accessor(index){
    const a=doc.accessors[index],v=doc.bufferViews[a.bufferView]
    assert.ok(!a.sparse,'Sparse accessors need explicit review')
    const components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type]
    const width={5121:1,5123:2,5125:4,5126:4}[a.componentType]
    assert.ok(components&&width)
    const offset=(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??components*width
    return {count:a.count,get(i,c=0){
      const p=offset+i*stride+c*width
      return a.componentType===5126?binary.readFloatLE(p):
        a.componentType===5125?binary.readUInt32LE(p):
          a.componentType===5123?binary.readUInt16LE(p):binary.readUInt8(p)
    }}
  }
  const result={},parents={}
  for(const [i,n] of doc.nodes.entries())for(const c of n.children??[])parents[c]=i
  function transforms(index){
    const n=doc.nodes[index],chain=[]
    for(let i=index;i!==undefined;i=parents[i]){
      const q=doc.nodes[i]
      chain.push({matrix:q.matrix??identity,translation:q.translation??[0,0,0],
        rotation:q.rotation??[0,0,0,1],scale:q.scale??[1,1,1]})
    }
    return chain
  }
  for(const [nodeIndex,node]of doc.nodes.entries()){
    if(node.mesh===undefined)continue
    assert.ok(node.name&&!result[node.name],'Mesh node names must be unique')
    const triangles=[]
    for(const primitive of doc.meshes[node.mesh].primitives){
      assert.equal(primitive.mode??4,4)
      const pos=accessor(primitive.attributes.POSITION),indices=primitive.indices===undefined?null:accessor(primitive.indices)
      const count=indices?.count??pos.count
      assert.equal(count%3,0)
      for(let i=0;i<count;i+=3){
        const corners=[]
        for(let k=0;k<3;k++){
          const v=indices?indices.get(i+k):i+k,b=Buffer.alloc(12)
          for(let c=0;c<3;c++)b.writeFloatLE(pos.get(v,c),4*c)
          corners.push(b)
        }
        // Canonical cyclic start preserves winding; never sort away a flip.
        const rotations=[0,1,2].map(k=>Buffer.concat([corners[k],corners[(k+1)%3],corners[(k+2)%3]]))
        rotations.sort(Buffer.compare);triangles.push(rotations[0])
      }
    }
    triangles.sort(Buffer.compare)
    result[node.name]={triangles:triangles.length,sha256:sha(Buffer.concat(triangles)),
      transforms:transforms(nodeIndex)}
  }
  return result
}

async function main(){
  const basePath='v2/model/secondary/outputs/secondary-01.glb',base=await read(basePath)
  assert.equal(sha(base),'62d03d2d2dbf3d81c1d79611afc60b607a59b83516416d7fa633437ff3885adb')
  const frozen=geometry(base),eras=[]
  for(const era of ['maker','mechanic','builder']){
    const path=`v2/model/materials/outputs/surfaces-01-${era}.glb`,bytes=await read(path)
    const candidate=geometry(bytes)
    assert.deepEqual(candidate,frozen,`${era}: triangle positions/winding/transforms drifted`)
    const {doc}=documentOf(bytes)
    for(const m of doc.materials){
      if(m.name.endsWith('.optic'))continue
      for(const key of ['baseColorTexture','metallicRoughnessTexture'])
        assert.ok(m.pbrMetallicRoughness[key],`${m.name}: ${key}`)
      assert.ok(m.normalTexture&&m.occlusionTexture,m.name)
      assert.equal(Math.max(...m.emissiveFactor??[0,0,0]),0)
    }
    for(const image of doc.images)assert.ok(image.bufferView!==undefined&&!image.uri)
    const optics=doc.materials.filter(m=>m.name.endsWith('.optic'))
    assert.equal(optics.length,1)
    const emission=optics[0].emissiveFactor??[0,0,0]
    if(era==='builder')assert.ok(emission[0]>emission[1]&&emission[1]>emission[2]&&emission[0]<.5)
    else assert.deepEqual(emission,[0,0,0])
    const receipt=JSON.parse(await read(`v2/model/materials/outputs/surfaces-01-${era}.json`))
    assert.deepEqual(receipt.geometryBefore,receipt.geometryAfter)
    for(const f of receipt.files){const b=await read(f.path);assert.equal(b.length,f.bytes);assert.equal(sha(b),f.sha256)}
    eras.push({era,path,bytes:bytes.length,sha256:sha(bytes),nodes:Object.keys(candidate).length,
      triangles:Object.values(candidate).reduce((n,x)=>n+x.triangles,0),
      nativeGeometryExact:true,exportedOrientedTrianglesAndTransformsExact:true,
      embeddedPbrAndOptics:true,faceUsage:receipt.faceUsage})
    const manifest={schemaVersion:1,id:`surfaces-01-${era}`,label:`${era==='builder'?'Advanced':era} material derivative 01 / NOT ACCEPTED`,
      era,path,bytes:bytes.length,sha256:sha(bytes),source:'v2/model/materials/apply-surfaces.py',
      transform:'identity',pose:'Refrozen secondary 01, unchanged geometry and rest pose'}
    await writeFile(new URL(`surfaces-01-${era}-candidate.json`,import.meta.url),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'})
  }
  const receipt={status:'PASS exact native and exported geometry, embedded PBR maps and era optics',
    baseline:{path:basePath,sha256:sha(base)},sourceSha256:sha(await readFile(new URL(import.meta.url))),eras,
    limits:['Refrozen rebuilt input, not recovered original bytes','Geometry identity is not artistic likeness acceptance']}
  await writeFile(new URL('geometry-check.json',out),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'})
  console.log(JSON.stringify(receipt,null,2))
}
if(process.argv[1]===new URL(import.meta.url).pathname)await main()
