// Reusable frozen-camera diagnostic. Never rewrites existing evidence.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const version=process.argv[2];assert.match(version,/^\d{2}[a-z](?:-[a-z]+)?$/)
const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const read=p=>readFile(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex')
const candidate=JSON.parse(await read(`v2/model/blockout/primary-${version}.json`))
const bytes=await read(candidate.path);assert.equal(sha(bytes),candidate.sha256)
const reference=await read('v2/model/blockout/outputs/silhouette-08-manual-reference-mask.png')
const original=JSON.parse(await read('v2/model/blockout/outputs/silhouette-08-overlap.json'))
const spec=await read('v2/model/blockout/silhouette-08-reference.json')
assert.equal(sha(spec),original.referenceSpecSha256)
assert.equal(sha(reference),original.files.find(f=>f.path.endsWith('manual-reference-mask.png')).sha256)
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
    ctx.drawImage(img,0,0);const rp=ctx.getImageData(0,0,width,height).data
    const ref=Uint8Array.from({length:width*height},(_,i)=>rp[i*4+3]>127?1:0)
    const group=(await new GLTFLoader().parseAsync(
      Uint8Array.from(atob(model),x=>x.charCodeAt(0)).buffer,'')).scene
    const scene=new T.Scene();scene.background=new T.Color(0);scene.add(group);group.updateMatrixWorld(true)
    const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
    renderer.setPixelRatio(1);renderer.setSize(width,height,false);renderer.toneMapping=T.NoToneMapping
    const white=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,toneMapped:false})
    function mask(filter=()=>true){
      group.traverse(o=>{if(o.isMesh){o.material=white;o.visible=filter(o)}})
      renderer.render(scene,camera);ctx.clearRect(0,0,width,height);ctx.drawImage(renderer.domElement,0,0)
      const p=ctx.getImageData(0,0,width,height).data
      return {data:Uint8Array.from({length:ref.length},(_,i)=>p[i*4]>127?1:0),
        png:canvas.toDataURL('image/png').split(',')[1]}
    }
    function bounds(m){
      const b=[width,height,-1,-1];let area=0
      for(let i=0;i<m.length;i++)if(m[i]){
        const x=i%width,y=Math.floor(i/width);b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y)
        b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);area++
      }
      return {bounds:b,pixels:area,unclipped:area>0&&b[0]>0&&b[1]>0&&b[2]<width-1&&b[3]<height-1}
    }
    const main=mask(),canon=bounds(main.data),overlay=ctx.createImageData(width,height)
    let intersection=0,union=0
    for(let i=0;i<ref.length;i++){
      const a=ref[i],b=main.data[i],j=i*4
      intersection+=a&&b?1:0;union+=a||b?1:0
      overlay.data[j]=a?240:25;overlay.data[j+1]=b?220:25;overlay.data[j+2]=a||b?180:25
      overlay.data[j+3]=255
    }
    ctx.putImageData(overlay,0,0);const overlayPng=canvas.toDataURL('image/png').split(',')[1],views=[]
    for(const azimuth of [c.heroes.canon.azimuth,...c.turntable.azimuths]){
      pose({...c.turntable,azimuth})
      const all=mask(),h=mask(o=>o.userData.v2_leg_subregion==='hip').data
      const e=mask(o=>o.userData.v2_region==='breast'||o.userData.v2_region?.startsWith('wing.')).data
      let hipPixels=0,outsideBodyWingPixels=0,outsideHorizontalEnvelopePixels=0
      for(let y=0;y<height;y++){
        let left=width,right=-1
        for(let x=0;x<width;x++)if(e[y*width+x]){left=Math.min(left,x);right=x}
        for(let x=0;x<width;x++){
          const i=y*width+x
          if(h[i]){hipPixels++;if(!e[i])outsideBodyWingPixels++;
            if(x<left||x>right)outsideHorizontalEnvelopePixels++}
        }
      }
      if(!hipPixels)throw Error('Empty hip mask')
      views.push({azimuth,...bounds(all.data),hipPixels,outsideBodyWingPixels,outsideHorizontalEnvelopePixels})
    }
    renderer.dispose()
    return {metric:{intersection,union,modelArea:canon.pixels,referenceArea:ref.reduce((a,b)=>a+b,0),
      iou:intersection/union},canon,views,modelMask:main.png,overlay:overlayPng,
      camera:{matrixWorld:state.matrixWorld,projection:state.projection}}
  },{model:bytes.toString('base64'),reference:'data:image/png;base64,'+reference.toString('base64')})
  const files=[]
  for(const [kind,data]of [['model-mask',result.modelMask],['overlay',result.overlay]]){
    const b=Buffer.from(data,'base64'),path=`v2/model/blockout/outputs/silhouette-${version}-${kind}.png`
    await writeFile(new URL(path,root),b,{flag:'wx'});files.push({path,bytes:b.length,sha256:sha(b)})
  }
  delete result.modelMask;delete result.overlay
  const receipt={status:'Supplemental overlap, NOT artistic approval',version,candidate,
    sourceSha256:sha(await readFile(new URL(import.meta.url))),referenceSpecSha256:sha(spec),
    referenceMaskSha256:sha(reference),...result,files,
    registration:'Same baked owner-authorized 08c-fit alignment; no new scale/translation/camera/trace changes',
    limitations:['Coarse manual envelope is not validated segmentation or a likeness score',
      'Fixed camera approximates a painting; no lens calibration',
      'Strict union gaps and external row-envelope excess are reported separately',
      'Frozen anatomical ROIs can miss moved anatomy; inspect full-bird views too']}
  await writeFile(new URL(`silhouette-${version}-overlap.json`,out),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'})
  console.log(JSON.stringify({version,metric:result.metric,canon:result.canon,views:result.views},null,2))
}finally{await browser.close()}
