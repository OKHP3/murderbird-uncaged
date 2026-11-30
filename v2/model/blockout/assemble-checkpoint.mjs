// Assemble fixed-size evidence panels without cropping or changing framing.
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { chromium } from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'

const root = new URL('../../../', import.meta.url)
const out = new URL('./outputs/', import.meta.url)
const first = 'v2/compare/outputs/forms-first-choice/'
const after = 'v2/compare/outputs/forms-primary-01/'
const sha = b => createHash('sha256').update(b).digest('hex')
const read = p => readFile(new URL(p, root))
const baseline = JSON.parse(await read(first + 'receipt.json'))
const candidate = JSON.parse(await read(after + 'receipt.json'))
if (baseline.identity.cameraContractSha256 !== candidate.identity.cameraContractSha256)
  throw Error('Cannot assemble differently framed evidence')
const browser = await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,
  args:['--no-sandbox']})
const outputs = [], inputs = []
try {
  const page = await browser.newPage()
  async function panel(name, paths, labels, columns, width=300, height=360) {
    const tiles = []
    for (let i=0; i<paths.length; i++) {
      const bytes = await read(paths[i])
      inputs.push({path:paths[i],sha256:sha(bytes)})
      tiles.push({label:labels[i],url:'data:image/png;base64,'+bytes.toString('base64')})
    }
    const data = await page.evaluate(async ({tiles,columns,width,height}) => {
      const c=document.createElement('canvas'), header=70, row=height+28
      c.width=width*columns;c.height=header+row*Math.ceil(tiles.length/columns)
      const ctx=c.getContext('2d')
      ctx.fillStyle='#171c20';ctx.fillRect(0,0,c.width,c.height)
      ctx.fillStyle='#ffffff';ctx.font='16px sans-serif'
      ctx.fillText('Primary silhouette checkpoint — NOT ACCEPTED',12,24)
      ctx.font='12px sans-serif'
      ctx.fillText('Fixed framing. Diagnostic clay replaces finishes; candidate removes the support prop.',12,48)
      for(let i=0;i<tiles.length;i++){
        const im=new Image();im.src=tiles[i].url;await im.decode()
        const x=i%columns*width,y=header+Math.floor(i/columns)*row
        ctx.fillStyle='#fff';ctx.fillText(tiles[i].label,x+6,y+18)
        ctx.drawImage(im,x,y+28,width,height)
      }
      return c.toDataURL('image/png').split(',')[1]
    },{tiles,columns,width,height})
    const bytes=Buffer.from(data,'base64')
    await writeFile(new URL(name,out),bytes,{flag:'wx'})
    outputs.push({path:'v2/model/blockout/outputs/'+name,bytes:bytes.length,sha256:sha(bytes)})
  }
  for (const lighting of ['neutral','exhibit']) {
    const paths=[],labels=[]
    for(const angle of [-180,-135,-90,-45,0,45,90,135]){
      paths.push(first+`turn-${angle}-${lighting}.png`,after+`turn-${angle}-${lighting}.png`)
      labels.push(`${angle}° / First Choice`,`${angle}° / primary 01`)
    }
    await panel(`before-after-${lighting}.png`,paths,labels,4)
  }
  const paths=[],labels=[]
  for(const lighting of ['neutral','exhibit']){
    paths.push(after+`canon-${lighting}-reference.png`,first+`canon-${lighting}-candidate.png`,
      after+`canon-${lighting}-candidate.png`)
    labels.push(`Canon / ${lighting}`,`First Choice / ${lighting}`,`Primary 01 / ${lighting}`)
  }
  await panel('hero-before-after.png',paths,labels,3,400,480)
  // Four changed-region rows retain the harness's original rectangular ROIs.
  const regions=[],regionLabels=[]
  for(const region of ['head','neck','breast','wings']){
    regions.push(first+`region-${region}-neutral.png`,after+`region-${region}-neutral.png`)
    regionLabels.push(`${region} / reference + before`,`${region} / reference + primary 01`)
  }
  await panel('changed-regions-neutral.png',regions,regionLabels,2,600,360)
  await writeFile(new URL('checkpoint-panels.json',out),JSON.stringify({
    status:'UNREVIEWED; continuation gate not cleared',
    cameraContractSha256:candidate.identity.cameraContractSha256,
    baseline:baseline.identity.candidate,candidate:candidate.identity.candidate,
    sourceSha256:sha(await readFile(new URL(import.meta.url))),
    inputEvidence:inputs,outputs,
    caveats:['No crops or auto-fit; each input is uniformly resized',
      'Clay diagnostic material and removed support prop confound appearance comparisons',
      'Rectangular regions include neighboring geometry and background; no segmentation or likeness score']
  },null,2)+'\n',{flag:'wx'})
  console.log('Checkpoint panels written with exact source/input/output hashes')
} finally {await browser.close()}
