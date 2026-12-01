// Matched whole-body correction evidence; never changes camera contracts.
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { chromium } from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root = new URL('../../../', import.meta.url)
const output = new URL('outputs/', import.meta.url)
const before = 'v2/compare/outputs/forms-primary-03/'
const after = 'v2/compare/outputs/forms-primary-04/'
const read = p => readFile(new URL(p, root))
const sha = b => createHash('sha256').update(b).digest('hex')
const a = JSON.parse(await read(before+'receipt.json'))
const b = JSON.parse(await read(after+'receipt.json'))
if(a.identity.cameraContractSha256!==b.identity.cameraContractSha256) throw Error('Camera drift')
const browser = await chromium.launch({executablePath:'/repl/tools/bin/chromium',
  headless:true,args:['--no-sandbox']})
const inputFiles=[], files=[]
try{
  const page=await browser.newPage()
  async function sheet(name,paths,labels,columns,width=300,height=360){
    const tiles=[]
    for(let i=0;i<paths.length;i++){
      const bytes=await read(paths[i])
      inputFiles.push({path:paths[i],sha256:sha(bytes)})
      tiles.push({url:'data:image/png;base64,'+bytes.toString('base64'),label:labels[i]})
    }
    const encoded=await page.evaluate(async({tiles,columns,width,height})=>{
      const out=document.createElement('canvas'),row=height+28
      out.width=columns*width;out.height=70+row*Math.ceil(tiles.length/columns)
      const c=out.getContext('2d');c.fillStyle='#171c20';c.fillRect(0,0,out.width,out.height)
      c.fillStyle='white';c.font='16px sans-serif'
      c.fillText('Compound S neck / forward barrel / compact rear — checkpoint 04 — NOT ACCEPTED',10,24)
      c.font='12px sans-serif'
      c.fillText('Fixed cameras, identical lights. Before 03 / after 04. Legs and feet unchanged. Silhouette only.',10,48)
      for(let i=0;i<tiles.length;i++){
        const image=new Image();image.src=tiles[i].url;await image.decode()
        const x=i%columns*width,y=70+Math.floor(i/columns)*row
        c.fillStyle='white';c.fillText(tiles[i].label,x+6,y+18)
        c.drawImage(image,x,y+28,width,height)
      }
      return out.toDataURL('image/png').split(',')[1]
    },{tiles,columns,width,height})
    const bytes=Buffer.from(encoded,'base64'),filename=`body-04-${name}.png`
    await writeFile(new URL(filename,output),bytes,{flag:'wx'})
    files.push({path:'v2/model/blockout/outputs/'+filename,bytes:bytes.length,sha256:sha(bytes)})
  }
  const heroes=[],labels=[]
  for(const lighting of ['neutral','exhibit']){
    heroes.push(after+`canon-${lighting}-reference.png`,before+`canon-${lighting}-candidate.png`,
      after+`canon-${lighting}-candidate.png`)
    labels.push(`Source / ${lighting}`,`Before 03 / ${lighting}`,`Correction 04 / ${lighting}`)
    const paths=[],turnLabels=[]
    for(const angle of [-180,-135,-90,-45,0,45,90,135]){
      paths.push(before+`turn-${angle}-${lighting}.png`,after+`turn-${angle}-${lighting}.png`)
      turnLabels.push(`${angle}° / before 03`,`${angle}° / correction 04`)
    }
    await sheet(`eight-angle-${lighting}`,paths,turnLabels,4)
    const regional=[],regionLabels=[]
    for(const region of ['head','neck','breast','wings','legs','feet']){
      regional.push(before+`region-${region}-${lighting}.png`,after+`region-${region}-${lighting}.png`)
      regionLabels.push(`${region} / source + before`,`${region} / source + correction`)
    }
    await sheet(`regions-${lighting}`,regional,regionLabels,2,600,360)
  }
  await sheet('hero',heroes,labels,3,400,480)
  await writeFile(new URL('body-04-panels.json',output),JSON.stringify({
    status:'UNREVIEWED / silhouette continuation gate NOT CLEARED',
    cameraContractSha256:b.identity.cameraContractSha256,before:a.identity.candidate,
    after:b.identity.candidate,sourceSha256:sha(await readFile(new URL(import.meta.url))),
    inputFiles,files,limitations:['Fixed rectangular ROIs, not segmented anatomy',
      'Rear/tail has no frozen ROI; inspect unchanged full-bird side and rear views',
      'No auto-fit or recrop; no likeness or physical balance score']
  },null,2)+'\n',{flag:'wx'})
  console.log('Five whole-body correction panels written')
}finally{await browser.close()}
