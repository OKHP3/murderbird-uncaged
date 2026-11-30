import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { digest, root } from './inputs.mjs'

// Tooling is supplied explicitly; never auto-install or silently replace Playwright.
const moduleName = process.env.PLAYWRIGHT_MODULE
const entry = moduleName ? resolve(moduleName) : createRequire(import.meta.url).resolve('playwright')
const { chromium } = await import(pathToFileURL(entry).href)
const playwrightVersion = JSON.parse(await readFile(resolve(dirname(entry),'package.json'),'utf8')).version
const out = resolve(root, process.argv[2] || `v2/compare/outputs/run-${Date.now()}`)
if (!out.startsWith(resolve(root,'v2/compare/outputs') + '/')) throw Error('Evidence must stay in excluded outputs/')
await mkdir(out) // Refuse overwrite; retain every run.
const launchArgs = ['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/repl/tools/bin/chromium',
  headless:true, args:launchArgs })
const page = await browser.newPage({ viewport:{width:1280,height:1050},deviceScaleFactor:1, reducedMotion:'reduce' })
const errors=[]
page.on('pageerror',e=>errors.push(String(e)))
const files=[], views=[]
async function save(name, bytes) {
  await writeFile(resolve(out,name),bytes)
  files.push({name,bytes:bytes.length,sha256:digest(bytes)})
}
async function image(name, url) { await save(name,Buffer.from(url.split(',')[1],'base64')) }
async function canvases() {
  return page.evaluate(() => ['reference','candidate'].map(id=>document.getElementById(id).toDataURL('image/png')))
}
async function sheet(name, tiles, columns) {
  const url = await page.evaluate(async ({tiles,columns}) => {
    const w=300,h=390,c=document.createElement('canvas')
    c.width=w*columns;c.height=h*Math.ceil(tiles.length/columns)
    const ctx=c.getContext('2d');ctx.fillStyle='#171c20';ctx.fillRect(0,0,c.width,c.height)
    for(let i=0;i<tiles.length;i++){
      const img=new Image();img.src=tiles[i].url;await img.decode()
      const x=(i%columns)*w,y=Math.floor(i/columns)*h
      ctx.drawImage(img,x,y+28,w,360);ctx.fillStyle='#ffffff';ctx.font='12px sans-serif';ctx.fillText(tiles[i].label,x+8,y+18)
    }
    return c.toDataURL('image/png')
  },{tiles,columns})
  await image(name,url)
}
try {
  await page.goto(process.env.COMPARE_URL || 'http://127.0.0.1:5000/',{waitUntil:'networkidle',timeout:120000})
  await page.waitForFunction(()=>window.comparison?.state.ready || window.comparison?.state.error,{},{timeout:120000})
  const initial=await page.evaluate(()=>window.comparison.state)
  if(initial.error)throw Error(initial.error)
  const identity=await page.evaluate(()=>window.comparison.identity)
  const contract=await page.evaluate(()=>window.comparison.contract)
  const tiles=[]
  const csv=[['region','lighting','candidate_sha256','reference_sha256','camera_revision','camera_sha256','score','status','uncertainty','evidence']]
  for(const lighting of ['neutral','exhibit']){
    for(const view of Object.keys(contract.heroes)){
      const state=await page.evaluate(args=>window.comparison.set(args),{view,lighting})
      views.push(state)
      const [reference,candidate]=await canvases()
      await image(`${view}-${lighting}-reference.png`,reference)
      await image(`${view}-${lighting}-candidate.png`,candidate)
      tiles.push({label:`${view} / ${lighting} / reference`,url:reference},{label:`${view} / ${lighting} / ${identity.candidate.id}`,url:candidate})
    }
    const angles=[]
    for(const angle of contract.turntable.azimuths){
      views.push(await page.evaluate(args=>window.comparison.set(args),{view:'turntable',lighting,angle}))
      const [,candidate]=await canvases()
      await image(`turn-${angle}-${lighting}.png`,candidate)
      angles.push({label:`${angle} degrees / ${lighting} / NOT ACCEPTED`,url:candidate})
    }
    await sheet(`turntable-${lighting}.png`,angles,4)
    for(const [region,r] of Object.entries(contract.regions)){
      const filename=`region-${region}-${lighting}.png`
      await image(filename,await page.evaluate(name=>window.comparison.region(name),region))
      csv.push([region,lighting,identity.candidate.sha256,identity.references.find(x=>x.id===r.reference).sha256,
        identity.cameraRevision,identity.cameraContractSha256,'','UNSCORED_NOT_ACCEPTED',
        'Fixed rectangle; background and occlusion; no measured projection or segmentation',filename])
    }
  }
  await sheet('hero-comparisons.png',tiles,4)
  // Reload the unchanged input, not just a repeated call in the same scene.
  await page.evaluate(()=>window.comparison.set({view:'canon',lighting:'neutral'}))
  const before=await page.evaluate(()=>({ pixels:document.getElementById('candidate').toDataURL('image/png'),
    position:window.comparison.state.position,projection:window.comparison.state.projection }))
  await page.reload({waitUntil:'networkidle',timeout:120000})
  await page.waitForFunction(()=>window.comparison?.state.ready || window.comparison?.state.error,{},{timeout:120000})
  const after=await page.evaluate(()=>{
    if(window.comparison.state.error)throw Error(window.comparison.state.error)
    window.comparison.set({view:'canon',lighting:'neutral'})
    return {pixels:document.getElementById('candidate').toDataURL('image/png'),
      position:window.comparison.state.position,projection:window.comparison.state.projection}
  })
  const repeatability={sameCamera:JSON.stringify(before.position)===JSON.stringify(after.position),
    sameProjection:JSON.stringify(before.projection)===JSON.stringify(after.projection),
    samePixels:before.pixels===after.pixels,
    beforeSha256:digest(Buffer.from(before.pixels.split(',')[1],'base64')),
    afterSha256:digest(Buffer.from(after.pixels.split(',')[1],'base64'))}
  await image('repeat-before.png',before.pixels)
  await image('repeat-after.png',after.pixels)
  await save('repeatability.json',Buffer.from(JSON.stringify(repeatability,null,2)))
  if(!repeatability.sameCamera || !repeatability.sameProjection || !repeatability.samePixels)throw Error(`Unchanged reload is not reproducible: ${JSON.stringify(repeatability)}`)
  if(errors.length)throw Error(errors.join('\n'))
  await save('regions.csv',Buffer.from(csv.map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\n')+'\n'))
  const sources = {}
  for (const path of ['v2/compare/app.js','v2/compare/index.html','v2/compare/contract.json',
    'v2/scripts/inputs.mjs','v2/scripts/serve.mjs','v2/scripts/capture.mjs'])
    sources[path] = digest(await readFile(resolve(root,path)))
  await save('receipt.json',Buffer.from(JSON.stringify({status:'diagnostic only; NOT ACCEPTED',identity,
    inputCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
    sourceNote:'Input commit is not a claim that uncommitted producer scripts are in that commit; exact script bytes are hashed below',
    sources,capturedAt:new Date().toISOString(),playwrightVersion,browser:browser.version(),node:process.version,launchArgs,
    environment:initial.environment,bounds:initial.bounds,views,repeatability,files,errors,
    limitations:['Software SwiftShader rendering; not hardware performance','Approximate cameras; manual rectangular ROIs','No artistic scores or acceptance inferred']},null,2)))
  console.log(`Evidence captured: ${out}`)
} finally { await browser.close() }
