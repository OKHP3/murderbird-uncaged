// Reuse the untouched W2 server/app/cameras. Evidence stays in this lane.
import assert from 'node:assert/strict'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {spawn,execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'

const root=new URL('../../../',import.meta.url),out=new URL('outputs/capture-02/',import.meta.url)
const sha=b=>createHash('sha256').update(b).digest('hex')
const read=p=>readFile(new URL(p,root))
const launchArgs=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const inputs=[
  ['baseline','v2/model/secondary/secondary-01.json'],
  ...['maker','mechanic','builder'].map(era=>[era,`v2/model/materials/surfaces-01-${era}-candidate.json`])
]
await mkdir(out) // write once, no overwrite
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,args:launchArgs})
let server
const runs=[],allFiles=[]
async function start(manifest){
  server=spawn(process.execPath,['v2/scripts/serve.mjs',manifest],{cwd:root.pathname,
    env:{...process.env,PORT:'3002'},stdio:['ignore','pipe','pipe']})
  await new Promise((resolve,reject)=>{
    let log=''
    const timer=setTimeout(()=>reject(Error(`W2 startup timeout: ${log}`)),30000)
    server.stdout.on('data',b=>{log+=b;if(log.includes('W2 allowlisted comparison ready')){clearTimeout(timer);resolve()}})
    server.stderr.on('data',b=>{log+=b})
    server.once('error',e=>{clearTimeout(timer);reject(e)})
    server.once('exit',code=>{clearTimeout(timer);if(code!==null)reject(Error(`W2 exit ${code}: ${log}`))})
  })
}
async function stop(){
  if(!server)return
  const child=server;server=null
  if(child.exitCode!==null)return
  await new Promise(resolve=>{child.once('exit',resolve);child.kill('SIGTERM')})
}
async function save(id,name,bytes){
  const path=new URL(`${id}/${name}`,out)
  await writeFile(path,bytes,{flag:'wx'})
  const file={path:path.pathname.slice(root.pathname.length),bytes:bytes.length,sha256:sha(bytes)}
  allFiles.push(file);return file
}
try{
  let registeredViews
  for(const [id,manifest]of inputs){
    await mkdir(new URL(id+'/',out))
    await start(manifest)
    const page=await browser.newPage({viewport:{width:1280,height:1050},deviceScaleFactor:1,reducedMotion:'reduce'})
    const errors=[];page.on('pageerror',e=>errors.push(String(e)))
    await page.goto('http://127.0.0.1:3002/',{waitUntil:'networkidle',timeout:120000})
    await page.waitForFunction(()=>window.comparison?.state.ready||window.comparison?.state.error,null,{timeout:120000})
    const initial=await page.evaluate(()=>window.comparison.state)
    assert.ok(!initial.error,initial.error)
    const identity=await page.evaluate(()=>window.comparison.identity)
    assert.equal(identity.cameraContractSha256,'6e236ba98728c4fc1c433c67c8455000863f7d222db7eac5dc3c2f3134e54aae')
    const contract=await page.evaluate(()=>window.comparison.contract)
    const views=[]
    for(const lighting of ['neutral','exhibit']){
      for(const view of Object.keys(contract.heroes)){
        const state=await page.evaluate(args=>window.comparison.set(args),{view,lighting})
        views.push({view,lighting,angle:state.angle,projection:state.projection,matrixWorld:state.matrixWorld})
        for(const canvas of id==='baseline'?['candidate','reference']:['candidate']){
          const url=await page.evaluate(canvas=>document.getElementById(canvas).toDataURL('image/png'),canvas)
          await save(id,`${view}-${lighting}-${canvas}.png`,Buffer.from(url.split(',')[1],'base64'))
        }
      }
      for(const angle of contract.turntable.azimuths){
        const state=await page.evaluate(args=>window.comparison.set(args),{view:'turntable',lighting,angle})
        views.push({view:'turntable',lighting,angle,projection:state.projection,matrixWorld:state.matrixWorld})
        const url=await page.evaluate(()=>document.getElementById('candidate').toDataURL('image/png'))
        await save(id,`turn-${angle}-${lighting}.png`,Buffer.from(url.split(',')[1],'base64'))
      }
      for(const region of Object.keys(contract.regions)){
        const url=await page.evaluate(region=>window.comparison.region(region),region)
        await save(id,`region-${region}-${lighting}.png`,Buffer.from(url.split(',')[1],'base64'))
      }
    }
    if(registeredViews)assert.deepEqual(views,registeredViews,`${id}: framing changed`)
    else registeredViews=views
    await page.evaluate(()=>window.comparison.set({view:'canon',lighting:'neutral'}))
    await page.evaluate(async()=>{
      for(let i=0;i<4;i++){await new Promise(requestAnimationFrame);window.comparison.set({view:'canon',lighting:'neutral'})}
    })
    const before=await page.evaluate(()=>document.getElementById('candidate').toDataURL('image/png'))
    await save(id,'repeat-before.png',Buffer.from(before.split(',')[1],'base64'))
    await page.reload({waitUntil:'networkidle',timeout:120000})
    await page.waitForFunction(()=>window.comparison?.state.ready||window.comparison?.state.error,null,{timeout:120000})
    await page.evaluate(async()=>{
      for(let i=0;i<4;i++){await new Promise(requestAnimationFrame);window.comparison.set({view:'canon',lighting:'neutral'})}
    })
    const after=await page.evaluate(()=>{
      if(window.comparison.state.error)throw Error(window.comparison.state.error)
      window.comparison.set({view:'canon',lighting:'neutral'})
      return document.getElementById('candidate').toDataURL('image/png')
    })
    await save(id,'repeat-after.png',Buffer.from(after.split(',')[1],'base64'))
    const repeatability=await page.evaluate(async({before,after})=>{
      const canvas=document.createElement('canvas');canvas.width=600;canvas.height=720
      const ctx=canvas.getContext('2d'),arrays=[]
      for(const src of [before,after]){
        const image=new Image();image.src=src;await image.decode();ctx.drawImage(image,0,0)
        arrays.push(ctx.getImageData(0,0,600,720).data)
      }
      let changedPixels=0,maxChannelDifference=0
      for(let i=0;i<arrays[0].length;i+=4){let changed=false
        for(let j=0;j<4;j++){const d=Math.abs(arrays[0][i+j]-arrays[1][i+j])
          maxChannelDifference=Math.max(maxChannelDifference,d);changed||=d!==0}
        if(changed)changedPixels++
      }
      return {exactReloadPixels:changedPixels===0,changedPixels,maxChannelDifference}
    },{before,after})
    await save(id,'repeatability.json',Buffer.from(JSON.stringify(repeatability,null,2)+'\n'))
    // Never discard a complete comparison because textured software rendering
    // differs after a fresh context. Record FAIL/WARN, not a fabricated pass.
    if(!repeatability.exactReloadPixels)console.log(`RELOAD_DIFFERENCE ${id}: ${JSON.stringify(repeatability)}`)
    const maskResult=await page.evaluate(async()=>{
      const T=await import('/three/build/three.module.js')
      const {GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js')
      const c=window.comparison.contract,p=c.projection
      const camera=new T.PerspectiveCamera(p.fov,p.width/p.height,p.near,p.far)
      const scene=new T.Scene();scene.background=new T.Color(0)
      const gltf=await new GLTFLoader().loadAsync('/candidate.glb');scene.add(gltf.scene)
      const white=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide})
      gltf.scene.traverse(o=>{if(o.isMesh)o.material=white})
      const r=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
      r.setPixelRatio(1);r.setSize(p.width,p.height,false)
      const canvas=document.createElement('canvas');canvas.width=p.width;canvas.height=p.height
      const ctx=canvas.getContext('2d'),result=[]
      for(const v of [c.heroes.canon,...c.turntable.azimuths.map(azimuth=>({...c.turntable,azimuth}))]){
        const a=T.MathUtils.degToRad(v.azimuth),e=T.MathUtils.degToRad(v.elevation)
        camera.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e))
          .multiplyScalar(v.distance).add(new T.Vector3(...v.target))
        camera.lookAt(...v.target);camera.updateMatrixWorld();r.render(scene,camera)
        ctx.drawImage(r.domElement,0,0)
        const pixels=ctx.getImageData(0,0,p.width,p.height).data,bounds=[p.width,p.height,-1,-1]
        const mask=new Uint8Array(p.width*p.height);let area=0
        for(let i=0;i<mask.length;i++)if(pixels[i*4]>127){
          mask[i]=1;area++;const x=i%p.width,y=Math.floor(i/p.width)
          bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y)
          bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y)
        }
        // Return binary mask as base64; the Node receipt stores its hash.
        let binary='';for(let i=0;i<mask.length;i+=8192)binary+=String.fromCharCode(...mask.subarray(i,i+8192))
        result.push({angle:v.azimuth,area,bounds,mask:btoa(binary)})
      }
      r.dispose();return result
    })
    const masks=[]
    for(const [i,m]of maskResult.entries()){
      const bytes=Buffer.from(m.mask,'base64');delete m.mask
      await save(id,`mask-${i}.bin`,bytes)
      if(id!=='baseline'){
        const baseline=await readFile(new URL(`baseline/mask-${i}.bin`,out))
        let changed=0;for(let j=0;j<bytes.length;j++)if(bytes[j]!==baseline[j])changed++
        m.changedPixels=changed;assert.equal(changed,0,`${id} mask ${i} drift`)
      }
      assert.ok(m.bounds[0]>0&&m.bounds[1]>0&&m.bounds[2]<contract.projection.width-1&&m.bounds[3]<contract.projection.height-1)
      masks.push({...m,sha256:sha(bytes)})
    }
    assert.deepEqual(errors,[])
    const run={id,identity,views,masks,environment:initial.environment,bounds:initial.bounds,
      repeatability:{...repeatability,beforeSha256:sha(Buffer.from(before.split(',')[1],'base64')),
        afterSha256:sha(Buffer.from(after.split(',')[1],'base64'))},errors}
    await save(id,'receipt.json',Buffer.from(JSON.stringify(run,null,2)+'\n'))
    runs.push(run);console.log(`CAPTURED ${id}: 22 fixed views, 12 region sheets, 9 exact-geometry masks; reload exact=${repeatability.exactReloadPixels}`)
    await page.close();await stop()
  }
  const sources={}
  for(const path of ['v2/compare/app.js','v2/compare/contract.json','v2/scripts/serve.mjs','v2/scripts/inputs.mjs',
    'v2/model/materials/capture-comparisons.mjs'])sources[path]=sha(await read(path))
  const receipt={status:'Fixed geometry/camera/mask results and reload differences reported individually; visual assessment separate',
    inputCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
    sourceNote:'Input commit is not a claim that dirty producer files are committed; source hashes bind the bytes',
    sources,launchArgs,browser:browser.version(),runs,files:allFiles,
    limits:['Software SwiftShader is not hardware performance','Frozen ROI rectangles contain occlusion and background',
      'Rebuilt/refrozen geometry remains pending owner silhouette sign-off','No camera or per-model recropping was performed']}
  await writeFile(new URL('receipt.json',out),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'})
}finally{await stop();await browser.close()}
