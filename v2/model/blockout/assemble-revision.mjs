// Fixed-framing revision evidence; does not render, crop, register or fit models.
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { chromium } from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'

const root = new URL('../../../', import.meta.url)
const output = new URL('outputs/', import.meta.url)
const version = process.argv[2] ?? '02'
if (!/^\d{2}$/.test(version)) throw Error('Use a numbered revision')
const before = 'v2/compare/outputs/forms-primary-01/'
const after = `v2/compare/outputs/forms-primary-${version}/`
const read = path => readFile(new URL(path, root))
const sha = b => createHash('sha256').update(b).digest('hex')
const a = JSON.parse(await read(before+'receipt.json'))
const b = JSON.parse(await read(after+'receipt.json'))
if (a.identity.cameraContractSha256 !== b.identity.cameraContractSha256)
  throw Error('Camera drift; cannot compare')
const browser = await chromium.launch({executablePath:'/repl/tools/bin/chromium',
  headless:true,args:['--no-sandbox']})
const inputFiles=[], files=[]
try {
  const page=await browser.newPage()
  async function sheet(name, paths, labels, columns, width=300, height=360, mask=false) {
    const tiles=[]
    for(let i=0;i<paths.length;i++){
      const bytes=await read(paths[i])
      inputFiles.push({path:paths[i],sha256:sha(bytes)})
      tiles.push({url:'data:image/png;base64,'+bytes.toString('base64'),label:labels[i]})
    }
    const encoded=await page.evaluate(async ({tiles,columns,width,height,mask})=>{
      const out=document.createElement('canvas'), row=height+28
      out.width=columns*width;out.height=70+row*Math.ceil(tiles.length/columns)
      const c=out.getContext('2d');c.fillStyle='#171c20';c.fillRect(0,0,out.width,out.height)
      c.fillStyle='white';c.font='16px sans-serif'
      c.fillText('Silhouette revision — primary 01 / primary 02 — NOT ACCEPTED',10,24)
      c.font='12px sans-serif';c.fillText(mask?
        'Background-derived masks, not anatomical segmentation or a likeness score. No reframing.':
        'Same cameras, lights and diagnostic materials. No crop, fitting or hidden silhouette changes.',10,48)
      for(let i=0;i<tiles.length;i++){
        const image=new Image();image.src=tiles[i].url;await image.decode()
        let source=image
        if(mask){
          source=document.createElement('canvas');source.width=image.width;source.height=image.height
          const m=source.getContext('2d');m.drawImage(image,0,0)
          const pixels=m.getImageData(0,0,source.width,source.height), data=pixels.data
          const bg=[data[0],data[1],data[2]]
          for(let j=0;j<data.length;j+=4){
            const isBackground=Math.max(...bg.map((v,k)=>Math.abs(data[j+k]-v)))<=3
            data[j]=data[j+1]=data[j+2]=isBackground?255:0;data[j+3]=255
          }
          m.putImageData(pixels,0,0)
        }
        const x=i%columns*width,y=70+Math.floor(i/columns)*row
        c.fillStyle='white';c.fillText(tiles[i].label,x+6,y+18)
        c.drawImage(source,x,y+28,width,height)
      }
      return out.toDataURL('image/png').split(',')[1]
    },{tiles,columns,width,height,mask})
    const bytes=Buffer.from(encoded,'base64'), filename=`revision-${version}-${name}.png`
    await writeFile(new URL(filename,output),bytes,{flag:'wx'})
    files.push({path:'v2/model/blockout/outputs/'+filename,bytes:bytes.length,sha256:sha(bytes)})
  }
  const heroes=[],heroLabels=[]
  for(const lighting of ['neutral','exhibit']){
    heroes.push(after+`canon-${lighting}-reference.png`,before+`canon-${lighting}-candidate.png`,
      after+`canon-${lighting}-candidate.png`)
    heroLabels.push(`Canon / ${lighting}`,`Primary 01 / ${lighting}`,`Primary ${version} / ${lighting}`)
    const paths=[],labels=[]
    for(const angle of [-180,-135,-90,-45,0,45,90,135]){
      paths.push(before+`turn-${angle}-${lighting}.png`,after+`turn-${angle}-${lighting}.png`)
      labels.push(`${angle}° / primary 01`,`${angle}° / primary ${version}`)
    }
    await sheet(`eight-angle-${lighting}`,paths,labels,4)
    if(lighting==='neutral') await sheet('silhouettes',paths,labels,4,300,360,true)
    const regions=[],regionLabels=[]
    for(const region of ['head','neck','breast','wings']){
      regions.push(before+`region-${region}-${lighting}.png`,after+`region-${region}-${lighting}.png`)
      regionLabels.push(`${region} / reference + primary 01`,`${region} / reference + primary ${version}`)
    }
    await sheet(`regions-${lighting}`,regions,regionLabels,2,600,360)
  }
  await sheet('hero',heroes,heroLabels,3,400,480)
  await writeFile(new URL(`revision-${version}-panels.json`,output),JSON.stringify({
    status:'UNREVIEWED; silhouette continuation gate not cleared',
    cameraContractSha256:b.identity.cameraContractSha256,
    before:a.identity.candidate,after:b.identity.candidate,
    sourceSha256:sha(await readFile(new URL(import.meta.url))),inputFiles,files,
    maskPolicy:'Pixel difference from top-left background, tolerance 3 per channel; not segmented anatomy',
    limitation:'All source images retain frozen framing; masks are supplemental, not likeness scoring'
  },null,2)+'\n',{flag:'wx'})
  console.log('Revision evidence panels written; prior outputs preserved')
} finally {await browser.close()}
