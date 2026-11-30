// Accepted core geometry versus armor derivative; no reference/camera fitting.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const read=p=>readFile(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex')
const current=JSON.parse(await read('v2/model/secondary/secondary-01.json'))
const parent=JSON.parse(await read('v2/model/blockout/primary-10.json'))
const bytes=await read(current.path),old=await read(parent.path)
assert.equal(sha(bytes),current.sha256);assert.equal(sha(old),parent.sha256)
const ref=await read('v2/model/blockout/outputs/silhouette-08-manual-reference-mask.png')
const proof=JSON.parse(await read('v2/model/blockout/outputs/silhouette-10-overlap.json'))
assert.equal(sha(ref),proof.referenceMaskSha256)
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage();await page.goto('http://127.0.0.1:3001/')
  await page.waitForFunction(()=>window.comparison?.state.ready)
  const result=await page.evaluate(async({data,prior,ref})=>{
    const T=await import('/three/build/three.module.js')
    const {GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js')
    const c=window.comparison.contract,{width:w,height:h}=c.projection
    const camera=new T.PerspectiveCamera(c.projection.fov,w/h,c.projection.near,c.projection.far)
    function pose(v){const a=T.MathUtils.degToRad(v.azimuth),e=T.MathUtils.degToRad(v.elevation)
      camera.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e))
        .multiplyScalar(v.distance).add(new T.Vector3(...v.target));camera.lookAt(...v.target);camera.updateMatrixWorld()}
    pose(c.heroes.canon);const state=window.comparison.set({view:'canon',lighting:'neutral'})
    if(JSON.stringify(camera.matrixWorld.toArray())!==JSON.stringify(state.matrixWorld)||
       JSON.stringify(camera.projectionMatrix.toArray())!==JSON.stringify(state.projection))throw Error('Camera changed')
    const scene=new T.Scene();scene.background=new T.Color(0);const groups=[]
    for(const b of [data,prior])groups.push((await new GLTFLoader().parseAsync(Uint8Array.from(atob(b),s=>s.charCodeAt(0)).buffer,'')).scene)
    scene.add(...groups);scene.updateMatrixWorld(true)
    const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
    renderer.setPixelRatio(1);renderer.setSize(w,h,false);renderer.toneMapping=T.NoToneMapping
    const white=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide})
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d'),image=new Image();image.src=ref;await image.decode();ctx.drawImage(image,0,0)
    const rp=ctx.getImageData(0,0,w,h).data,reference=Uint8Array.from({length:w*h},(_,i)=>rp[i*4+3]>127?1:0)
    function mask(which=0,coreRegion=null){
      groups.forEach((g,i)=>{g.visible=i===which;g.traverse(o=>{if(o.isMesh){
        o.material=white;o.visible=!coreRegion||o.userData.v2_region===coreRegion&&!o.userData.v2_form_role}})})
      renderer.render(scene,camera);ctx.clearRect(0,0,w,h);ctx.drawImage(renderer.domElement,0,0)
      const p=ctx.getImageData(0,0,w,h).data
      return {data:Uint8Array.from({length:w*h},(_,i)=>p[i*4]>127?1:0),png:canvas.toDataURL('image/png').split(',')[1]}
    }
    function bounds(m){const b=[w,h,-1,-1];let pixels=0
      for(let i=0;i<m.length;i++)if(m[i]){const x=i%w,y=Math.floor(i/w);pixels++
        b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}
      return {bounds:b,pixels,unclipped:b[0]>0&&b[1]>0&&b[2]<w-1&&b[3]<h-1}}
    const canon=mask(),overlay=ctx.createImageData(w,h);let intersection=0,union=0
    for(let i=0;i<reference.length;i++){
      const a=reference[i],b=canon.data[i],j=i*4;intersection+=a&&b?1:0;union+=a||b?1:0
      overlay.data[j]=a?240:25;overlay.data[j+1]=b?220:25;overlay.data[j+2]=a||b?180:25;overlay.data[j+3]=255}
    ctx.putImageData(overlay,0,0);const overlayPng=canvas.toDataURL('image/png').split(',')[1],views=[]
    for(const azimuth of [c.heroes.canon.azimuth,...c.turntable.azimuths]){
      pose({...c.turntable,azimuth});const all=mask();const coreChangedPixels={}
      for(const region of ['breast','head','wing.left','wing.right','legs-feet']){
        const a=mask(0,region).data,b=mask(1,region).data;let changed=0,countA=0,countB=0
        for(let i=0;i<a.length;i++){countA+=a[i];countB+=b[i];if(a[i]!==b[i])changed++}
        if(!countA||!countB)throw Error('Empty core mask '+region)
        coreChangedPixels[region]=changed
      }
      views.push({azimuth,...bounds(all.data),coreChangedPixels})
    }
    renderer.dispose()
    return {metric:{intersection,union,iou:intersection/union,modelArea:bounds(canon.data).pixels,
        referenceArea:reference.reduce((a,b)=>a+b,0)},canon:bounds(canon.data),views,
      modelMask:canon.png,overlay:overlayPng,camera:{matrixWorld:state.matrixWorld,projection:state.projection}}
  },{data:bytes.toString('base64'),prior:old.toString('base64'),ref:'data:image/png;base64,'+ref.toString('base64')})
  const files=[]
  for(const [name,value]of [['model-mask',result.modelMask],['overlay',result.overlay]]){
    const b=Buffer.from(value,'base64'),path=`v2/model/secondary/outputs/secondary-01-${name}.png`
    await writeFile(new URL(path,root),b,{flag:'wx'});files.push({path,bytes:b.length,sha256:sha(b)})
  }
  delete result.modelMask;delete result.overlay
  await writeFile(new URL('secondary-01-overlap.json',out),JSON.stringify({
    status:'Diagnostic evidence; armor awaiting owner review',candidate:current,parent,...result,files,
    sourceSha256:sha(await readFile(new URL(import.meta.url))),referenceMaskSha256:sha(ref),
    limits:['Added armor intentionally changes the complete outer silhouette; core masks exclude new armor roles',
      'Same manual exterior trace and approximate reference camera; IoU is not a likeness or acceptance score',
      'Accepted head-outline drift and body crease remain deferred, not repaired']
  },null,2)+'\n',{flag:'wx'})
  console.log(JSON.stringify({metric:result.metric,views:result.views},null,2))
}finally{await browser.close()}
