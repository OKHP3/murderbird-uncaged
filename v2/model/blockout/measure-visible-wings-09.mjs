// Actual visible wing pixels, including body/leg/head occlusion, rear view only.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),read=p=>readFile(new URL(p,root))
const sha=b=>createHash('sha256').update(b).digest('hex')
const versions=['08e','09-qa'],inputs=[]
for(const v of versions){
  const c=JSON.parse(await read(`v2/model/blockout/primary-${v}.json`)),b=await read(c.path)
  if(sha(b)!==c.sha256)throw Error('Changed GLB')
  inputs.push({version:v,candidate:c,base64:b.toString('base64')})
}
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage();await page.goto('http://127.0.0.1:3001/')
  await page.waitForFunction(()=>window.comparison?.state.ready)
  const result=await page.evaluate(async inputs=>{
    const T=await import('/three/build/three.module.js')
    const {GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js')
    const c=window.comparison.contract,{width:w,height:h}=c.projection
    const camera=new T.PerspectiveCamera(c.projection.fov,w/h,c.projection.near,c.projection.far)
    const a=-Math.PI,e=T.MathUtils.degToRad(c.turntable.elevation)
    camera.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e))
      .multiplyScalar(c.turntable.distance).add(new T.Vector3(...c.turntable.target))
    camera.lookAt(...c.turntable.target);camera.updateMatrixWorld()
    const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
    renderer.setPixelRatio(1);renderer.setSize(w,h,false);renderer.toneMapping=T.NoToneMapping
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d'),white=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}),
      black=new T.MeshBasicMaterial({color:0,side:T.DoubleSide}),rows=[]
    for(const input of inputs){
      const scene=new T.Scene();scene.background=new T.Color(0)
      const group=(await new GLTFLoader().parseAsync(Uint8Array.from(atob(input.base64),s=>s.charCodeAt(0)).buffer,'')).scene
      scene.add(group);scene.updateMatrixWorld(true)
      function render(bodyOnly){
        group.traverse(o=>{if(!o.isMesh)return
          o.visible=bodyOnly?o.userData.v2_region==='breast':true
          o.material=bodyOnly||o.userData.v2_region?.startsWith('wing.')?white:black})
        renderer.render(scene,camera);ctx.clearRect(0,0,w,h);ctx.drawImage(renderer.domElement,0,0)
        const p=ctx.getImageData(0,0,w,h).data
        return Uint8Array.from({length:w*h},(_,i)=>p[i*4]>127?1:0)
      }
      const body=render(true),visible=render(false)
      let outside=0,beyondRows=0,belowRows=0,maxExcess=0
      for(let y=0;y<h;y++){
        let left=w,right=-1
        for(let x=0;x<w;x++)if(body[y*w+x]){left=Math.min(left,x);right=x}
        for(let x=0;x<w;x++)if(visible[y*w+x]){
          if(!body[y*w+x])outside++
          if(x<left||x>right){
            if(right<0)belowRows++
            else{beyondRows++;maxExcess=Math.max(maxExcess,left-x,x-right)}
          }
        }
      }
      rows.push({version:input.version,visibleWingOutsideBodyPixels:outside,
        visibleWingBeyondBodyRowPixels:beyondRows,visibleWingBelowBodyRowsPixels:belowRows,
        maximumVisibleHorizontalExcessPixels:maxExcess})
    }
    renderer.dispose();return rows
  },inputs)
  await writeFile(new URL('v2/model/blockout/outputs/primary-09-visible-rear-wings.json',root),
    JSON.stringify({status:'Rear (-180 degrees) visible-wing diagnostic, not approval',rows:result,
      inputs:inputs.map(({base64,...rest})=>rest),sourceSha256:sha(await readFile(new URL(import.meta.url))),
      limits:['Other geometry renders black with depth testing; hidden wing pixels excluded',
        'Below-body overhang separated from horizontal protrusion at occupied body rows']},null,2)+'\n',{flag:'wx'})
  console.log(JSON.stringify(result,null,2))
}finally{await browser.close()}
