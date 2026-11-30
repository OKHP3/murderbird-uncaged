// Same published annotation and exact camera, with one bounded correction.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const read=p=>readFile(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex')
const previousBytes=await read('v2/model/blockout/outputs/silhouette-08-overlap.json')
const previous=JSON.parse(previousBytes)
const specBytes=await read('v2/model/blockout/silhouette-08-reference.json')
if(sha(specBytes)!==previous.referenceSpecSha256)throw Error('Reference annotation changed')
const candidate=JSON.parse(await read('v2/model/blockout/primary-08b.json'))
const bytes=await read(candidate.path)
if(sha(bytes)!==candidate.sha256)throw Error('Model drift')
const referenceMask=await read('v2/model/blockout/outputs/silhouette-08-manual-reference-mask.png')
const pin=previous.files.find(f=>f.path.endsWith('manual-reference-mask.png'))
if(sha(referenceMask)!==pin.sha256)throw Error('Reference mask drift')
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  await page.goto(process.env.COMPARE_URL??'http://127.0.0.1:3001/')
  await page.waitForFunction(()=>window.comparison?.state.ready)
  const result=await page.evaluate(async({model,reference,tolerance})=>{
    const THREE=await import('/three/build/three.module.js')
    const {GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js')
    const c=window.comparison.contract,{width,height}=c.projection
    const camera=new THREE.PerspectiveCamera(c.projection.fov,width/height,c.projection.near,c.projection.far)
    function pose(v){
      const a=THREE.MathUtils.degToRad(v.azimuth),e=THREE.MathUtils.degToRad(v.elevation)
      camera.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e))
        .multiplyScalar(v.distance).add(new THREE.Vector3(...v.target))
      camera.lookAt(...v.target);camera.updateMatrixWorld()
    }
    pose(c.heroes.canon)
    const state=window.comparison.set({view:'canon',lighting:'neutral'})
    if(JSON.stringify(camera.matrixWorld.toArray())!==JSON.stringify(state.matrixWorld)||
      JSON.stringify(camera.projectionMatrix.toArray())!==JSON.stringify(state.projection))
      throw Error('Frozen camera mismatch')
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
    const ctx=canvas.getContext('2d'),img=new Image();img.src=reference;await img.decode()
    ctx.drawImage(img,0,0);const pixels=ctx.getImageData(0,0,width,height).data
    const ref=Array.from({length:width*height},(_,i)=>pixels[i*4+3]>127?1:0)
    const gltf=await new GLTFLoader().parseAsync(Uint8Array.from(atob(model),x=>x.charCodeAt(0)).buffer,'')
    const scene=new THREE.Scene();scene.background=new THREE.Color(0)
    scene.add(gltf.scene);gltf.scene.updateMatrixWorld(true)
    const renderer=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
    renderer.setSize(width,height,false);renderer.setPixelRatio(1);renderer.toneMapping=THREE.NoToneMapping
    const white=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,toneMapped:false})
    function mask(filter=()=>true){
      gltf.scene.traverse(o=>{if(o.isMesh){o.material=white;o.visible=filter(o)}})
      renderer.render(scene,camera);ctx.clearRect(0,0,width,height);ctx.drawImage(renderer.domElement,0,0)
      const p=ctx.getImageData(0,0,width,height).data
      return {data:Array.from({length:ref.length},(_,i)=>p[i*4]>127?1:0),
        png:canvas.toDataURL('image/png').split(',')[1]}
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
    const m=mask(),overlay=ctx.createImageData(width,height),bounds=[width,height,-1,-1]
    for(let i=0;i<ref.length;i++){
      const a=ref[i],b=m.data[i],j=i*4
      overlay.data[j]=a?240:25;overlay.data[j+1]=b?220:25
      overlay.data[j+2]=a||b?180:25;overlay.data[j+3]=255
      if(b){const x=i%width,y=Math.floor(i/width);bounds[0]=Math.min(bounds[0],x);
        bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y)}
    }
    ctx.putImageData(overlay,0,0)
    const overlayPng=canvas.toDataURL('image/png').split(',')[1],variants=[]
    for(const dilate of [false,true]){
      const v=new Array(ref.length),r=tolerance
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
    const hips=[]
    for(const azimuth of [c.heroes.canon.azimuth,...c.turntable.azimuths]){
      pose({...c.turntable,azimuth})
      const h=mask(o=>o.userData.v2_leg_subregion==='hip').data
      const e=mask(o=>o.userData.v2_region==='breast'||o.userData.v2_region?.startsWith('wing.')).data
      let area=0,outside=0,outsideRowEnvelope=0
      for(let y=0;y<height;y++){
        let left=width,right=-1
        for(let x=0;x<width;x++)if(e[y*width+x]){left=Math.min(left,x);right=x}
        for(let x=0;x<width;x++){const i=y*width+x;if(h[i]){
          area++;if(!e[i])outside++;if(x<left||x>right)outsideRowEnvelope++
        }}
      }
      if(!area)throw Error('Empty hip mask')
      hips.push({azimuth,hipPixels:area,outsideBodyWingPixels:outside,
        fractionOutside:outside/area,outsideHorizontalEnvelopePixels:outsideRowEnvelope})
    }
    renderer.dispose()
    return {row:{version:'08b',...metric(m.data,ref),boundaryVariantsIoU:variants},
      bounds,modelMask:m.png,overlay:overlayPng,hipContainment:hips,
      camera:{matrixWorld:state.matrixWorld,projection:state.projection,target:state.target}}
  },{model:bytes.toString('base64'),reference:'data:image/png;base64,'+referenceMask.toString('base64'),
    tolerance:previous.reference.boundaryTolerancePixels})
  const files=[]
  for(const [name,data]of [['silhouette-08b-model-mask.png',result.modelMask],
    ['silhouette-08b-overlay.png',result.overlay]]){
    const b=Buffer.from(data,'base64');await writeFile(new URL(name,out),b,{flag:'wx'})
    files.push({path:'v2/model/blockout/outputs/'+name,bytes:b.length,sha256:sha(b)})
  }
  const receipt={status:'Supplemental manual-envelope overlap, not acceptance',
    referenceSpecSha256:sha(specBytes),previousReceiptSha256:sha(previousBytes),
    sourceSha256:sha(await readFile(new URL(import.meta.url))),candidate,
    rows:[...previous.rows,result.row],modelPixelBounds:result.bounds,
    camera:result.camera,hipProjectionContainment:result.hipContainment,files,
    limitations:previous.limitations.concat([
      'Hip mask outside body/wing union includes gaps; horizontal-envelope excess is reported separately',
      'Hip 60%-down torso target remains unresolved in the bounded geometry correction'])}
  await writeFile(new URL('silhouette-08b-overlap.json',out),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'})
  console.log(JSON.stringify({rows:receipt.rows,bounds:result.bounds,hips:result.hipContainment},null,2))
}finally{await browser.close()}
