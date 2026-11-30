// Frozen-camera whole-bird overlap, body mask lock and hole-filled head outline.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const read=p=>readFile(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex')
const current=JSON.parse(await read('v2/model/blockout/primary-10.json'))
const prior=JSON.parse(await read('v2/model/blockout/primary-09-qa.json'))
const bytes=await read(current.path),old=await read(prior.path)
assert.equal(sha(bytes),current.sha256);assert.equal(sha(old),prior.sha256)
const ref=await read('v2/model/blockout/outputs/silhouette-08-manual-reference-mask.png')
const spec=await read('v2/model/blockout/silhouette-08-reference.json')
const oldReceipt=JSON.parse(await read('v2/model/blockout/outputs/silhouette-09-overlap.json'))
assert.equal(sha(ref),oldReceipt.referenceMaskSha256);assert.equal(sha(spec),oldReceipt.referenceSpecSha256)
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage();await page.goto('http://127.0.0.1:3001/')
  await page.waitForFunction(()=>window.comparison?.state.ready)
  const result=await page.evaluate(async({data,old,ref})=>{
    const T=await import('/three/build/three.module.js')
    const {GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js')
    const c=window.comparison.contract,{width:w,height:h}=c.projection
    const camera=new T.PerspectiveCamera(c.projection.fov,w/h,c.projection.near,c.projection.far)
    function pose(v){const a=T.MathUtils.degToRad(v.azimuth),e=T.MathUtils.degToRad(v.elevation)
      camera.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e))
        .multiplyScalar(v.distance).add(new T.Vector3(...v.target));camera.lookAt(...v.target);camera.updateMatrixWorld()}
    pose(c.heroes.canon);const state=window.comparison.set({view:'canon',lighting:'neutral'})
    if(JSON.stringify(camera.matrixWorld.toArray())!==JSON.stringify(state.matrixWorld)||
       JSON.stringify(camera.projectionMatrix.toArray())!==JSON.stringify(state.projection))throw Error('Changed camera')
    const groups=[]
    for(const b of [data,old])groups.push((await new GLTFLoader().parseAsync(Uint8Array.from(atob(b),s=>s.charCodeAt(0)).buffer,'')).scene)
    const scene=new T.Scene();scene.background=new T.Color(0);scene.add(...groups);scene.updateMatrixWorld(true)
    const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
    renderer.setPixelRatio(1);renderer.setSize(w,h,false);renderer.toneMapping=T.NoToneMapping
    const white=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide})
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d'),img=new Image();img.src=ref;await img.decode();ctx.drawImage(img,0,0)
    const rp=ctx.getImageData(0,0,w,h).data,reference=Uint8Array.from({length:w*h},(_,i)=>rp[i*4+3]>127?1:0)
    function mask(which=0,region=null){
      groups.forEach((g,i)=>{g.visible=i===which
        g.traverse(o=>{if(o.isMesh){o.material=white;o.visible=!region||o.userData.v2_region===region}})})
      renderer.render(scene,camera);ctx.clearRect(0,0,w,h);ctx.drawImage(renderer.domElement,0,0)
      const p=ctx.getImageData(0,0,w,h).data
      return {data:Uint8Array.from({length:w*h},(_,i)=>p[i*4]>127?1:0),
        png:canvas.toDataURL('image/png').split(',')[1]}
    }
    function outer(m){
      // Flood background from the image boundary; only enclosed holes filled.
      const outside=new Uint8Array(m.length),queue=new Int32Array(m.length);let a=0,b=0
      function push(i){if(!m[i]&&!outside[i]){outside[i]=1;queue[b++]=i}}
      for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}
      for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
      while(a<b){const i=queue[a++],x=i%w,y=Math.floor(i/w)
        if(x)push(i-1);if(x<w-1)push(i+1);if(y)push(i-w);if(y<h-1)push(i+w)}
      return Uint8Array.from(outside,v=>1-v)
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
    ctx.putImageData(overlay,0,0);const overlayPng=canvas.toDataURL('image/png').split(',')[1],views=[]
    for(const azimuth of [c.heroes.canon.azimuth,...c.turntable.azimuths]){
      pose({...c.turntable,azimuth})
      const all=mask(),body=mask(0,'breast').data,bodyBefore=mask(1,'breast').data
      const head=mask(0,'head').data,headBefore=mask(1,'head').data,ho=outer(head),bo=outer(headBefore)
      let bodyChangedPixels=0,headRawChangedPixels=0,headOuterAddedPixels=0,headOuterRemovedPixels=0,headRowEnvelopeChangedPixels=0
      for(let i=0;i<body.length;i++){
        if(body[i]!==bodyBefore[i])bodyChangedPixels++
        if(head[i]!==headBefore[i])headRawChangedPixels++
        if(ho[i]&&!bo[i])headOuterAddedPixels++
        if(bo[i]&&!ho[i])headOuterRemovedPixels++
      }
      for(let y=0;y<h;y++){
        let l=w,r=-1,bl=w,br=-1
        for(let x=0;x<w;x++){
          if(head[y*w+x]){l=Math.min(l,x);r=x}
          if(headBefore[y*w+x]){bl=Math.min(bl,x);br=x}
        }
        for(let x=0;x<w;x++)if((x>=l&&x<=r)!==(x>=bl&&x<=br))headRowEnvelopeChangedPixels++
      }
      views.push({azimuth,...bounds(all.data),bodyChangedPixels,headRawChangedPixels,
        headOuterAddedPixels,headOuterRemovedPixels,headOuterChangedPixels:headOuterAddedPixels+headOuterRemovedPixels,
        headRowEnvelopeChangedPixels})
    }
    renderer.dispose()
    return {metric:{intersection,union,iou:intersection/union,modelArea:bounds(canon.data).pixels,
        referenceArea:reference.reduce((a,b)=>a+b,0)},canon:bounds(canon.data),
      views,modelMask:canon.png,overlay:overlayPng,camera:{matrixWorld:state.matrixWorld,projection:state.projection}}
  },{data:bytes.toString('base64'),old:old.toString('base64'),ref:'data:image/png;base64,'+ref.toString('base64')})
  const files=[]
  for(const [name,value]of [['model-mask',result.modelMask],['overlay',result.overlay]]){
    const b=Buffer.from(value,'base64'),path=`v2/model/blockout/outputs/silhouette-10-${name}.png`
    await writeFile(new URL(path,root),b,{flag:'wx'});files.push({path,bytes:b.length,sha256:sha(b)})
  }
  delete result.modelMask;delete result.overlay
  await writeFile(new URL('silhouette-10-overlap.json',out),JSON.stringify({
    status:'Measured evidence, NOT acceptance',candidate:current,parent:prior,...result,files,
    sourceSha256:sha(await readFile(new URL(import.meta.url))),referenceMaskSha256:sha(ref),
    referenceSpecSha256:sha(spec),
    limits:['Head outer mask fills enclosed holes only; open notches remain part of outline',
      'Body/head measured separately: the unlocked wing may change whole-bird silhouette',
      'Approximate painting camera and coarse manual exterior trace; IoU is not artistic approval']
  },null,2)+'\n',{flag:'wx'})
  console.log(JSON.stringify({metric:result.metric,views:result.views},null,2))
}finally{await browser.close()}
