// Supplemental overlap: controlled unlit model masks vs a published manual trace.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const read=p=>readFile(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex')
const specBytes=await read('v2/model/blockout/silhouette-08-reference.json')
const spec=JSON.parse(specBytes),art=await read(spec.source)
if(sha(art)!==spec.sourceSha256)throw Error('Authority art drift')
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const files=[]
async function save(name,data){
  const bytes=Buffer.from(data,'base64')
  await writeFile(new URL(name,out),bytes,{flag:'wx'})
  files.push({path:'v2/model/blockout/outputs/'+name,bytes:bytes.length,sha256:sha(bytes)})
}
try{
  const page=await browser.newPage()
  if(process.argv[2]==='reference'){
    const png=await page.evaluate(async({spec,art})=>{
      const c=document.createElement('canvas');[c.width,c.height]=spec.canvas
      const ctx=c.getContext('2d');ctx.fillStyle='#30353a';ctx.fillRect(0,0,c.width,c.height)
      const img=new Image();img.src=art;await img.decode()
      const [x,y,w,h]=spec.referenceRoi,sw=w*img.width,sh=h*img.height
      const s=Math.min(c.width/sw,c.height/sh)
      ctx.drawImage(img,x*img.width,y*img.height,sw,sh,(c.width-sw*s)/2,(c.height-sh*s)/2,sw*s,sh*s)
      return c.toDataURL('image/png').split(',')[1]
    },{spec,art:'data:image/png;base64,'+art.toString('base64')})
    await save('silhouette-08-authority-reference.png',png)
    console.log('Authority ROI preview written; trace this before comparing candidate masks')
  }else{
    if(spec.polygon.length<20)throw Error('Publish the reference annotation first')
    await page.goto(process.env.COMPARE_URL??'http://127.0.0.1:3001/')
    await page.waitForFunction(()=>window.comparison?.state.ready)
    const contractBytes=await read('v2/compare/contract.json')
    if(sha(contractBytes)!==spec.cameraContractSha256)throw Error('Frozen camera drift')
    const models=[]
    for(const version of ['07','08']){
      const candidate=JSON.parse(await read(`v2/model/blockout/primary-${version}.json`))
      const bytes=await read(candidate.path)
      if(sha(bytes)!==candidate.sha256)throw Error('Candidate drift')
      models.push({version,candidate,base64:bytes.toString('base64')})
    }
    const result=await page.evaluate(async({spec,models})=>{
      const THREE=await import('/three/build/three.module.js')
      const {GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js')
      const [width,height]=spec.canvas,contract=window.comparison.contract
      const camera=new THREE.PerspectiveCamera(contract.projection.fov,width/height,
        contract.projection.near,contract.projection.far)
      function pose(v){
        const az=THREE.MathUtils.degToRad(v.azimuth),el=THREE.MathUtils.degToRad(v.elevation)
        camera.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))
          .multiplyScalar(v.distance).add(new THREE.Vector3(...v.target))
        camera.lookAt(...v.target);camera.updateMatrixWorld()
      }
      pose(contract.heroes.canon)
      const state=window.comparison.set({view:'canon',lighting:'neutral'})
      if(JSON.stringify(camera.matrixWorld.toArray())!==JSON.stringify(state.matrixWorld)||
        JSON.stringify(camera.projectionMatrix.toArray())!==JSON.stringify(state.projection))
        throw Error('Supplemental camera differs from frozen renderer')
      const reference=document.createElement('canvas');reference.width=width;reference.height=height
      const rc=reference.getContext('2d');rc.fillStyle='white';rc.beginPath()
      spec.polygon.forEach(([x,y],i)=>i?rc.lineTo(x,y):rc.moveTo(x,y));rc.closePath();rc.fill()
      const rp=rc.getImageData(0,0,width,height).data
      const ref=Array.from({length:width*height},(_,i)=>rp[i*4+3]>127?1:0)
      const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
      renderer.setSize(width,height,false);renderer.setPixelRatio(1)
      renderer.toneMapping=THREE.NoToneMapping
      const white=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,toneMapped:false})
      const scene=new THREE.Scene();scene.background=new THREE.Color(0)
      function mask(model,filter=()=>true){
        model.traverse(o=>{if(o.isMesh){o.material=white;o.visible=filter(o)}})
        renderer.render(scene,camera)
        const c=document.createElement('canvas');c.width=width;c.height=height
        const ctx=c.getContext('2d');ctx.drawImage(renderer.domElement,0,0)
        const px=ctx.getImageData(0,0,width,height).data
        return {data:Array.from({length:width*height},(_,i)=>px[i*4]>127?1:0),
          png:c.toDataURL('image/png').split(',')[1]}
      }
      function metric(m,r){
        let intersection=0,union=0,modelArea=0,referenceArea=0
        for(let i=0;i<m.length;i++){
          intersection+=m[i]&&r[i]?1:0;union+=m[i]||r[i]?1:0
          modelArea+=m[i];referenceArea+=r[i]
        }
        return {intersection,union,modelArea,referenceArea,iou:intersection/union,
          referenceCoverage:intersection/referenceArea,modelPrecision:intersection/modelArea}
      }
      const overlays=[],rows=[],containment=[]
      for(const entry of models){
        const bytes=Uint8Array.from(atob(entry.base64),c=>c.charCodeAt(0))
        const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'')
        scene.add(gltf.scene);gltf.scene.updateMatrixWorld(true);pose(contract.heroes.canon)
        const m=mask(gltf.scene)
        const c=document.createElement('canvas');c.width=width;c.height=height
        const ctx=c.getContext('2d'),image=ctx.createImageData(width,height)
        for(let i=0;i<ref.length;i++){
          const a=ref[i],b=m.data[i],j=i*4
          image.data[j]=a?240:25;image.data[j+1]=b?220:25;image.data[j+2]=a||b?180:25;image.data[j+3]=255
        }
        ctx.putImageData(image,0,0)
        overlays.push({version:entry.version,modelMask:m.png,png:c.toDataURL('image/png').split(',')[1]})
        // Reference-boundary sensitivity: disk dilation/erosion ±3 pixels.
        const variants=[]
        for(const dilate of [false,true]){
          const v=new Array(ref.length),r=spec.boundaryTolerancePixels
          for(let y=0;y<height;y++)for(let x=0;x<width;x++){
            let value=dilate?0:1
            outer:for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
              if(dx*dx+dy*dy>r*r)continue
              const xx=x+dx,yy=y+dy,bit=xx<0||yy<0||xx>=width||yy>=height?0:ref[yy*width+xx]
              if(dilate&&bit){value=1;break outer}
              if(!dilate&&!bit){value=0;break outer}
            }
            v[y*width+x]=value
          }
          variants.push(metric(m.data,v).iou)
        }
        rows.push({version:entry.version,...metric(m.data,ref),boundaryVariantsIoU:variants})
        if(entry.version==='08'){
          for(const azimuth of [contract.heroes.canon.azimuth,...contract.turntable.azimuths]){
            pose({...contract.turntable,azimuth})
            const hip=mask(gltf.scene,o=>o.userData.v2_leg_subregion==='hip').data
            const envelope=mask(gltf.scene,o=>o.userData.v2_region==='breast'||
              o.userData.v2_region?.startsWith('wing.')).data
            let area=0,outside=0
            for(let i=0;i<hip.length;i++){area+=hip[i];outside+=hip[i]&&!envelope[i]?1:0}
            if(!area)throw Error('Hip mask is empty; cannot claim containment')
            containment.push({azimuth,hipPixels:area,outsideBodyWingPixels:outside,
              fractionOutside:area?outside/area:0})
          }
        }
        scene.remove(gltf.scene)
      }
      renderer.dispose()
      return {referenceMask:reference.toDataURL('image/png').split(',')[1],rows,overlays,containment,
        camera:{matrixWorld:state.matrixWorld,projection:state.projection,target:state.target},
        environment:window.comparison.state.environment}
    },{spec,models:models.map(({version,base64})=>({version,base64}))})
    await save('silhouette-08-manual-reference-mask.png',result.referenceMask)
    for(const o of result.overlays){
      await save(`silhouette-08-model-${o.version}-mask.png`,o.modelMask)
      await save(`silhouette-08-overlay-${o.version}.png`,o.png)
    }
    const receipt={status:'Supplemental coarse-envelope overlap; NOT artistic acceptance',
      reference:spec,referenceSpecSha256:sha(specBytes),
      sourceSha256:sha(await readFile(new URL(import.meta.url))),
      models:models.map(({version,candidate})=>({version,...candidate})),
      rows:result.rows,hipProjectionContainment:result.containment,camera:result.camera,
      environment:result.environment,files,
      limitations:['Manual exterior trace is not validated segmentation; fine gaps omitted',
        'Exact unlit geometry masks, not background-color extraction',
        'No candidate fitting/registration; approximate reference camera only',
        'Reference placement is supplemental, shared locks are unchanged',
        '±3px boundary variants are sensitivity checks, not a statistical confidence interval']}
    await writeFile(new URL('silhouette-08-overlap.json',out),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'})
    console.log(JSON.stringify({rows:receipt.rows,hipContainment:receipt.hipProjectionContainment},null,2))
  }
}finally{await browser.close()}
