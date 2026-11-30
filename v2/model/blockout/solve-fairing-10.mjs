// One target, deterministic local constraint reversion. No camera/trace editing.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const read=p=>readFile(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex')
const path='v2/model/blockout/outputs/primary-10-fairing-input-contours.json',inputBytes=await read(path)
const input=JSON.parse(inputBytes),candidate=JSON.parse(await read('v2/model/blockout/primary-09-qa.json'))
// Abandon refinement after baseline-only tests exposed raster changes.
// Preserve the exact exported tessellation; make real, constrained vertex moves.
input.base=input.originalVertices
input.target=input.target.slice(0,input.originalVertices.length)
input.indices=input.originalTriangles
input.method='Original frozen GLB triangulation; 48 vertical geometry diffusion steps and local front-keel fairing'
for(let r=0;r<224;r++){
  const z=input.base[(r*64)*3+2],blend=Math.max(0,Math.min(1,(1.80-z)/.10,(z-.70)/.08))
  for(const j of [0,1,2,62,63]){
    const i=r*64+j,a=r*64+(j+63)%64,b=r*64+(j+1)%64
    for(let k=0;k<2;k++)input.target[i*3+k]+=.3*blend*
      (.5*(input.base[a*3+k]+input.base[b*3+k])-input.base[i*3+k])
  }
}
const bytes=await read(candidate.path)
if(sha(bytes)!==candidate.sha256)throw Error('Changed frozen baseline')
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage();page.on('console',m=>console.log(m.text()))
  await page.goto('http://127.0.0.1:3001/');await page.waitForFunction(()=>window.comparison?.state.ready)
  const result=await page.evaluate(async({input,data})=>{
    const T=await import('/three/build/three.module.js')
    const {GLTFLoader}=await import('/three/examples/jsm/loaders/GLTFLoader.js')
    const contract=window.comparison.contract,{width:w,height:h}=contract.projection
    const camera=new T.PerspectiveCamera(contract.projection.fov,w/h,contract.projection.near,contract.projection.far)
    const angles=[contract.heroes.canon.azimuth,...contract.turntable.azimuths]
    function pose(a){const v=contract.turntable,e=T.MathUtils.degToRad(v.elevation);a=T.MathUtils.degToRad(a)
      camera.position.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e))
        .multiplyScalar(v.distance).add(new T.Vector3(...v.target));camera.lookAt(...v.target);camera.updateMatrixWorld()}
    const renderer=new T.WebGLRenderer({antialias:false});renderer.setSize(w,h,false);renderer.setPixelRatio(1)
    renderer.toneMapping=T.NoToneMapping
    const rt=new T.WebGLRenderTarget(w,h,{type:T.UnsignedByteType,format:T.RGBAFormat,
      minFilter:T.NearestFilter,magFilter:T.NearestFilter,colorSpace:T.NoColorSpace})
    renderer.setRenderTarget(rt)
    const white=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide})
    function makeGeometry(native,indices){
      const p=new Float32Array(native.length)
      for(let i=0;i<p.length;i+=3){p[i]=native[i];p[i+1]=native[i+2];p[i+2]=-native[i+1]}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(indices)
      return g
    }
    const old=(await new GLTFLoader().parseAsync(Uint8Array.from(atob(data),s=>s.charCodeAt(0)).buffer,'')).scene
    old.traverse(o=>{if(o.isMesh){o.visible=o.userData.v2_region==='breast';o.material=white}})
    const scene=new T.Scene();scene.background=new T.Color(0);scene.add(old)
    const pixels=new Uint8Array(w*h*4)
    function render(){renderer.render(scene,camera);renderer.readRenderTargetPixels(rt,0,0,w,h,pixels)
      return Uint8Array.from({length:w*h},(_,i)=>pixels[i*4]>127?1:0)}
    const baseline=angles.map(a=>{pose(a);return render()})
    old.visible=false
    const geometry=makeGeometry(input.base,input.indices),mesh=new T.Mesh(geometry,white);scene.add(mesh)
    const base=new Float32Array(geometry.attributes.position.array)
    const target=makeGeometry(input.target,input.indices).attributes.position.array
    function compare(){return angles.map((a,v)=>{pose(a);const m=render();let diff=0
      for(let i=0;i<m.length;i++)if(m[i]!==baseline[v][i])diff++
      return diff})}
    const baseMismatch=compare()
    if(baseMismatch.some(x=>x))throw Error('Refined base is not raster-exact: '+JSON.stringify(baseMismatch))
    geometry.attributes.position.array.set(target);geometry.attributes.position.needsUpdate=true
    // Each non-indexed triangle carries a constant exact 24-bit ID.
    const ids=geometry.toNonIndexed(),faceId=new Float32Array(input.indices.length)
    for(let i=0;i<faceId.length;i++)faceId[i]=Math.floor(i/3)+1
    ids.setAttribute('faceId',new T.BufferAttribute(faceId,1))
    const shader=new T.ShaderMaterial({side:T.DoubleSide,
      vertexShader:'attribute float faceId;varying float id;void main(){id=faceId;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'varying float id;void main(){float n=floor(id+0.5);gl_FragColor=vec4(mod(n,256.0),mod(floor(n/256.0),256.0),floor(n/65536.0),255.0)/255.0;}'})
    function renderIds(useBase){
      const p=ids.attributes.position.array,from=useBase?base:geometry.attributes.position.array
      for(let i=0;i<input.indices.length;i++)for(let j=0;j<3;j++)p[i*3+j]=from[input.indices[i]*3+j]
      ids.attributes.position.needsUpdate=true;mesh.geometry=ids;mesh.material=shader
      renderer.render(scene,camera);const r=new Uint8Array(w*h*4)
      renderer.readRenderTargetPixels(rt,0,0,w,h,r);mesh.geometry=geometry;mesh.material=white
      return r
    }
    const history=[],frozen=new Set(),weights=new Float32Array(base.length/3).fill(1)
    for(let iteration=0;iteration<24;iteration++){
      const rejected=new Set(),diffs=[]
      for(let v=0;v<angles.length;v++){
        pose(angles[v]);const mask=render(),bad=[];let outside=false,inside=false
        for(let i=0;i<mask.length;i++)if(mask[i]!==baseline[v][i]){
          bad.push(i);if(mask[i])outside=true;else inside=true}
        diffs.push(bad.length);if(!bad.length)continue
        const actual=outside?renderIds(false):null,prior=inside?renderIds(true):null
        for(const i of bad){const b=mask[i]?actual:prior,j=i*4
          const id=b[j]+256*b[j+1]+65536*b[j+2]-1
          if(id<0||id>=input.indices.length/3)throw Error('Missing repair face ID')
          for(let k=0;k<3;k++)rejected.add(input.indices[id*3+k])
        }
      }
      history.push({constraintPass:iteration,differingPixels:diffs,revertedVertices:rejected.size})
      console.log('Geometry constraint pass '+iteration+': '+diffs.join(',')+' / reverting '+rejected.size)
      if(!rejected.size)break
      for(const v of rejected){
        frozen.add(v);weights[v]*=.5;if(weights[v]<.00001)weights[v]=0
        for(let j=0;j<3;j++)geometry.attributes.position.array[v*3+j]=base[v*3+j]+weights[v]*(target[v*3+j]-base[v*3+j])
      }
      geometry.attributes.position.needsUpdate=true
    }
    const finalDiff=compare()
    if(finalDiff.some(x=>x))throw Error('Body outline constraint did not converge: '+JSON.stringify(finalDiff))
    const native=Array.from(geometry.attributes.position.array),p=geometry.attributes.position.array
    let changed=0,sum=0,max=0
    for(let i=0;i<native.length;i+=3){native[i]=p[i];native[i+1]=-p[i+2];native[i+2]=p[i+1]
      const d=Math.hypot(p[i]-base[i],p[i+1]-base[i+1],p[i+2]-base[i+2])
      if(d>1e-8)changed++;sum+=d*d;max=Math.max(max,d)}
    if(!changed)throw Error('No actual fairing displacement survived')
    renderer.dispose()
    return {positions:native,indices:input.indices,metrics:{angles,baseMismatch,finalDiff,
      changedVertices:changed,totalVertices:native.length/3,maximumDisplacement:max,
      rmsDisplacement:Math.sqrt(sum/(native.length/3)),frozenVertices:frozen.size,history},
      method:input.method,limits:input.limits}
  },{input,data:bytes.toString('base64')})
  await writeFile(new URL('primary-10-faired-body.json',out),JSON.stringify({...result,
    input:{path,sha256:sha(inputBytes)},parent:candidate,sourceSha256:sha(await readFile(new URL(import.meta.url)))})+'\n',{flag:'wx'})
  console.log('BODY_10_CONSTRAINED',JSON.stringify(result.metrics))
}finally{await browser.close()}
