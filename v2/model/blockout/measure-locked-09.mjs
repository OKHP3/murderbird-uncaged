// Read-only overlap plus exact body-mask preservation and rear wing diagnostics.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const read=p=>readFile(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex')
const current=JSON.parse(await read('v2/model/blockout/primary-09-qa.json'))
const parent=JSON.parse(await read('v2/model/blockout/primary-08e.json'))
const preflight=JSON.parse(await read('v2/model/blockout/primary-09.json'))
const bytes=await read(current.path),old=await read(parent.path)
const preflightBytes=await read(preflight.path)
assert.equal(sha(bytes),current.sha256);assert.equal(sha(old),parent.sha256)
const refBytes=await read('v2/model/blockout/outputs/silhouette-08-manual-reference-mask.png')
const referenceSpec=await read('v2/model/blockout/silhouette-08-reference.json')
const baseline=JSON.parse(await read('v2/model/blockout/outputs/silhouette-08e-overlap.json'))
assert.equal(sha(refBytes),baseline.referenceMaskSha256)
assert.equal(sha(referenceSpec),baseline.referenceSpecSha256)
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage();await page.goto(process.env.COMPARE_URL??'http://127.0.0.1:3001/')
  await page.waitForFunction(()=>window.comparison?.state.ready)
  const result=await page.evaluate(async({data,prior,unrepaired,ref})=>{
    const T=await import('/three/build/three.module.js')
    const {GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js')
    const contract=window.comparison.contract,{width:w,height:h}=contract.projection
    const camera=new T.PerspectiveCamera(contract.projection.fov,w/h,contract.projection.near,contract.projection.far)
    function pose(v){const a=T.MathUtils.degToRad(v.azimuth),e=T.MathUtils.degToRad(v.elevation)
      camera.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e))
        .multiplyScalar(v.distance).add(new T.Vector3(...v.target));camera.lookAt(...v.target);camera.updateMatrixWorld()}
    pose(contract.heroes.canon)
    const state=window.comparison.set({view:'canon',lighting:'neutral'})
    if(JSON.stringify(camera.matrixWorld.toArray())!==JSON.stringify(state.matrixWorld)||
      JSON.stringify(camera.projectionMatrix.toArray())!==JSON.stringify(state.projection))throw Error('Camera changed')
    const loader=new GLTFLoader(),groups=[]
    for(const b of [data,prior,unrepaired])groups.push((await loader.parseAsync(Uint8Array.from(atob(b),x=>x.charCodeAt(0)).buffer,'')).scene)
    const scene=new T.Scene();scene.background=new T.Color(0);scene.add(...groups);scene.updateMatrixWorld(true)
    const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
    renderer.setPixelRatio(1);renderer.setSize(w,h,false);renderer.toneMapping=T.NoToneMapping
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d'),image=new Image();image.src=ref;await image.decode();ctx.drawImage(image,0,0)
    const rp=ctx.getImageData(0,0,w,h).data,reference=Uint8Array.from({length:w*h},(_,i)=>rp[i*4+3]>127?1:0)
    const white=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,toneMapped:false})
    function mask(which=0,filter=()=>true){
      groups.forEach((g,i)=>{g.visible=i===which
        g.traverse(o=>{if(o.isMesh){o.material=white;o.visible=filter(o)}})})
      renderer.render(scene,camera);ctx.clearRect(0,0,w,h);ctx.drawImage(renderer.domElement,0,0)
      const p=ctx.getImageData(0,0,w,h).data
      return {data:Uint8Array.from({length:w*h},(_,i)=>p[i*4]>127?1:0),
        png:canvas.toDataURL('image/png').split(',')[1]}
    }
    function bounds(m){const b=[w,h,-1,-1];let pixels=0
      for(let i=0;i<m.length;i++)if(m[i]){const x=i%w,y=Math.floor(i/w);pixels++
        b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y)}
      return {bounds:b,pixels,unclipped:b[0]>0&&b[1]>0&&b[2]<w-1&&b[3]<h-1}}
    const canon=mask(),overlay=ctx.createImageData(w,h);let intersection=0,union=0
    for(let i=0;i<reference.length;i++){
      const a=reference[i],b=canon.data[i],j=i*4
      intersection+=a&&b?1:0;union+=a||b?1:0
      overlay.data[j]=a?240:25;overlay.data[j+1]=b?220:25
      overlay.data[j+2]=a||b?180:25;overlay.data[j+3]=255
    }
    ctx.putImageData(overlay,0,0);const overlayPng=canvas.toDataURL('image/png').split(',')[1]
    const views=[]
    for(const azimuth of [contract.heroes.canon.azimuth,...contract.turntable.azimuths]){
      pose({...contract.turntable,azimuth})
      const all=mask(),body=mask(0,o=>o.userData.v2_region==='breast').data
      const unrepairedMask=mask(2).data
      const before=mask(1,o=>o.userData.v2_region==='breast').data
      const wings=mask(0,o=>o.userData.v2_region?.startsWith('wing.')).data
      const hips=mask(0,o=>o.userData.v2_leg_subregion==='hip').data
      let bodyChangedPixels=0,hipOutsideBodyPixels=0,wingOutsideBodyPixels=0
      let technicalRepairMaskChangedPixels=0
      let wingBeyondBodyRowPixels=0,wingBelowBodyRowsPixels=0,maxWingHorizontalExcess=0
      for(let y=0;y<h;y++){
        let left=w,right=-1
        for(let x=0;x<w;x++)if(body[y*w+x]){left=Math.min(left,x);right=x}
        for(let x=0;x<w;x++){const i=y*w+x
          if(body[i]!==before[i])bodyChangedPixels++
          if(all.data[i]!==unrepairedMask[i])technicalRepairMaskChangedPixels++
          if(hips[i]&&!body[i])hipOutsideBodyPixels++
          if(wings[i]&&!body[i])wingOutsideBodyPixels++
          if(wings[i]&&(x<left||x>right)){
            if(right<0)wingBelowBodyRowsPixels++
            else{wingBeyondBodyRowPixels++;maxWingHorizontalExcess=Math.max(maxWingHorizontalExcess,left-x,x-right)}
          }
        }
      }
      views.push({azimuth,...bounds(all.data),bodyChangedPixels,technicalRepairMaskChangedPixels,hipOutsideBodyPixels,
        wingOutsideBodyPixels,wingBeyondBodyRowPixels,wingBelowBodyRowsPixels,maxWingHorizontalExcess})
    }
    renderer.dispose()
    return {metric:{intersection,union,iou:intersection/union,modelArea:bounds(canon.data).pixels,
        referenceArea:reference.reduce((a,b)=>a+b,0)},canon:bounds(canon.data),
      views,modelMask:canon.png,overlay:overlayPng,camera:{matrixWorld:state.matrixWorld,projection:state.projection}}
  },{data:bytes.toString('base64'),prior:old.toString('base64'),unrepaired:preflightBytes.toString('base64'),
     ref:'data:image/png;base64,'+refBytes.toString('base64')})
  const files=[]
  for(const [name,value]of [['model-mask',result.modelMask],['overlay',result.overlay]]){
    const b=Buffer.from(value,'base64'),path=`v2/model/blockout/outputs/silhouette-09-${name}.png`
    await writeFile(new URL(path,root),b,{flag:'wx'});files.push({path,bytes:b.length,sha256:sha(b)})
  }
  delete result.modelMask;delete result.overlay
  const receipt={status:'Diagnostic evidence, NOT acceptance',version:'09',candidate:current,parent,preflight,
    sourceSha256:sha(await readFile(new URL(import.meta.url))),referenceMaskSha256:sha(refBytes),
    referenceSpecSha256:sha(referenceSpec),...result,files,
    limits:['Manual exterior trace and approximate painting camera','Normal fairing is not physical reshaping',
      'Wing exterior mask includes the small pointed below-body overhang','No automatic artistic approval']}
  await writeFile(new URL('silhouette-09-overlap.json',out),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'})
  console.log(JSON.stringify({metric:result.metric,canon:result.canon,views:result.views},null,2))
}finally{await browser.close()}
