// Owner-authorized registered stage versus local-edit stage; camera/trace fixed.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const version=process.argv[2];assert.ok(['08c-fit','08c'].includes(version))
const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const read=p=>readFile(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex')
const specBytes=await read('v2/model/blockout/silhouette-08-reference.json'),spec=JSON.parse(specBytes)
const old=JSON.parse(await read('v2/model/blockout/outputs/silhouette-08-overlap.json'))
assert.equal(sha(specBytes),old.referenceSpecSha256)
const reference=await read('v2/model/blockout/outputs/silhouette-08-manual-reference-mask.png')
assert.equal(sha(reference),old.files.find(f=>f.path.endsWith('manual-reference-mask.png')).sha256)
const candidate=JSON.parse(await read(`v2/model/blockout/primary-${version}.json`))
const bytes=await read(candidate.path);assert.equal(sha(bytes),candidate.sha256)
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage();await page.goto(process.env.COMPARE_URL??'http://127.0.0.1:3001/')
  await page.waitForFunction(()=>window.comparison?.state.ready)
  const result=await page.evaluate(async({model,reference})=>{
    const T=await import('/three/build/three.module.js')
    const {GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js')
    const c=window.comparison.contract,{width,height}=c.projection
    const camera=new T.PerspectiveCamera(c.projection.fov,width/height,c.projection.near,c.projection.far)
    function pose(v){
      const a=T.MathUtils.degToRad(v.azimuth),e=T.MathUtils.degToRad(v.elevation)
      camera.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e))
        .multiplyScalar(v.distance).add(new T.Vector3(...v.target))
      camera.lookAt(...v.target);camera.updateMatrixWorld()
    }
    pose(c.heroes.canon)
    const state=window.comparison.set({view:'canon',lighting:'neutral'})
    if(JSON.stringify(camera.matrixWorld.toArray())!==JSON.stringify(state.matrixWorld)||
       JSON.stringify(camera.projectionMatrix.toArray())!==JSON.stringify(state.projection))
      throw Error('Frozen camera mismatch')
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
    const ctx=canvas.getContext('2d'),img=new Image();img.src=reference;await img.decode()
    ctx.drawImage(img,0,0);const rgba=ctx.getImageData(0,0,width,height).data
    const ref=Uint8Array.from({length:width*height},(_,i)=>rgba[i*4+3]>127?1:0)
    const modelScene=(await new GLTFLoader().parseAsync(
      Uint8Array.from(atob(model),x=>x.charCodeAt(0)).buffer,'')).scene
    const scene=new T.Scene();scene.background=new T.Color(0);scene.add(modelScene)
    modelScene.updateMatrixWorld(true)
    const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
    renderer.setPixelRatio(1);renderer.setSize(width,height,false);renderer.toneMapping=T.NoToneMapping
    const white=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,toneMapped:false})
    function mask(filter=()=>true){
      modelScene.traverse(o=>{if(o.isMesh){o.material=white;o.visible=filter(o)}})
      renderer.render(scene,camera);ctx.clearRect(0,0,width,height);ctx.drawImage(renderer.domElement,0,0)
      const p=ctx.getImageData(0,0,width,height).data
      return {data:Uint8Array.from({length:ref.length},(_,i)=>p[i*4]>127?1:0),
        png:canvas.toDataURL('image/png').split(',')[1]}
    }
    function bounds(m){
      const b=[width,height,-1,-1];let count=0,sx=0,sy=0
      for(let i=0;i<m.length;i++)if(m[i]){
        const x=i%width,y=Math.floor(i/width);b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y)
        b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);count++;sx+=x;sy+=y
      }
      return {bounds:b,pixels:count,centroid:[sx/count,sy/count],
        unclipped:count>0&&b[0]>0&&b[1]>0&&b[2]<width-1&&b[3]<height-1}
    }
    function metric(m,r){
      let intersection=0,union=0,modelArea=0,referenceArea=0
      for(let i=0;i<m.length;i++){intersection+=m[i]&&r[i]?1:0;union+=m[i]||r[i]?1:0;
        modelArea+=m[i];referenceArea+=r[i]}
      return {intersection,union,modelArea,referenceArea,iou:intersection/union}
    }
    const main=mask(),full=bounds(main.data),overlay=ctx.createImageData(width,height)
    for(let i=0;i<ref.length;i++){
      const a=ref[i],b=main.data[i],j=i*4
      overlay.data[j]=a?240:25;overlay.data[j+1]=b?220:25;overlay.data[j+2]=a||b?180:25
      overlay.data[j+3]=255
    }
    ctx.putImageData(overlay,0,0)
    const overlayPng=canvas.toDataURL('image/png').split(',')[1],feet={}
    for(const side of ['left','right']){
      const foot=mask(o=>o.userData.anatomical_side===side&&
        /plantar|articulated covers|keeled talon/i.test(o.userData.source_object??o.name)).data
      feet[side]=bounds(foot);if(!feet[side].pixels)throw Error('Empty identified foot mask')
    }
    const views=[]
    for(const azimuth of [c.heroes.canon.azimuth,...c.turntable.azimuths]){
      pose({...c.turntable,azimuth})
      const all=mask().data,hip=mask(o=>o.userData.v2_leg_subregion==='hip').data
      const envelope=mask(o=>o.userData.v2_region==='breast'||o.userData.v2_region?.startsWith('wing.')).data
      let hipPixels=0,outsideBodyWingPixels=0
      for(let i=0;i<all.length;i++)if(hip[i]){hipPixels++;if(!envelope[i])outsideBodyWingPixels++}
      if(!hipPixels)throw Error('Empty hip mask')
      views.push({azimuth,...bounds(all),hipPixels,outsideBodyWingPixels})
    }
    renderer.dispose()
    return {metric:metric(main.data,ref),canon:full,feet,views,
      modelMask:main.png,overlay:overlayPng,camera:{matrixWorld:state.matrixWorld,projection:state.projection}}
  },{model:bytes.toString('base64'),reference:'data:image/png;base64,'+reference.toString('base64')})
  const files=[]
  for(const [kind,data]of [['model-mask',result.modelMask],['overlay',result.overlay]]){
    const b=Buffer.from(data,'base64'),path=`v2/model/blockout/outputs/silhouette-${version}-${kind}.png`
    await writeFile(new URL(path,root),b,{flag:'wx'});files.push({path,bytes:b.length,sha256:sha(b)})
  }
  delete result.modelMask;delete result.overlay
  const receipt={status:'Supplemental overlap, not artistic acceptance',version,candidate,
    sourceSha256:sha(await readFile(new URL(import.meta.url))),referenceSpecSha256:sha(specBytes),
    referenceMaskSha256:sha(reference),...result,files,
    registration:'Owner-authorized uniform geometry scale/position in stage 08c-fit; no camera/mask changes',
    limitations:['Same coarse manual trace as earlier, not validated ground truth',
      'Painting camera is approximate; overlap is not a likeness percentage',
      'Fits are baked in geometry, not hidden viewer transforms; fit-only and full pass measured separately',
      'Fixed regional ROI crops can miss anatomy after authorized whole-model placement']}
  await writeFile(new URL(`silhouette-${version}-overlap.json`,out),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'})
  console.log(JSON.stringify({version,metric:result.metric,canon:result.canon,feet:result.feet,views:result.views},null,2))
}finally{await browser.close()}
