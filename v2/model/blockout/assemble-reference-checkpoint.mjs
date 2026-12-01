// Reference-led checkpoint 06; original authority art shown without cropping.
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { chromium } from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),output=new URL('outputs/',import.meta.url)
const before='v2/compare/outputs/forms-primary-05/',after='v2/compare/outputs/forms-primary-06/'
const read=p=>readFile(new URL(p,root))
const sha=b=>createHash('sha256').update(b).digest('hex')
const a=JSON.parse(await read(before+'receipt.json')),b=JSON.parse(await read(after+'receipt.json'))
if(a.identity.cameraContractSha256!==b.identity.cameraContractSha256)throw Error('Camera drift')
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,args:['--no-sandbox']})
const inputFiles=[],files=[]
try{
  const page=await browser.newPage()
  async function sheet(name,paths,labels,columns,width=300,height=360,authority=false){
    const tiles=[]
    for(let i=0;i<paths.length;i++){
      const bytes=await read(paths[i]);inputFiles.push({path:paths[i],sha256:sha(bytes)})
      tiles.push({url:'data:image/png;base64,'+bytes.toString('base64'),label:labels[i]})
    }
    const art=authority?await read('public/social-preview.png'):null
    if(art) inputFiles.push({path:'public/social-preview.png',sha256:sha(art)})
    const encoded=await page.evaluate(async({tiles,columns,width,height,art})=>{
      const out=document.createElement('canvas'),row=height+28
      const extra=art?662:0
      out.width=columns*width;out.height=70+extra+row*Math.ceil(tiles.length/columns)
      const c=out.getContext('2d');c.fillStyle='#171c20';c.fillRect(0,0,out.width,out.height)
      c.fillStyle='white';c.font='16px sans-serif'
      c.fillText('Reference-led gentle S neck / concealed bustle — checkpoint 06 — NOT ACCEPTED',10,24)
      c.font='12px sans-serif'
      c.fillText('Original image wins over prose. Same cameras/lights for 05 and 06. Static silhouette, no finish or motion.',10,48)
      if(art){
        c.fillText('Authority: public/social-preview.png — full original image, aspect preserved',10,88)
        const image=new Image();image.src=art;await image.decode()
        const scale=Math.min(out.width/image.width,630/image.height)
        c.drawImage(image,(out.width-image.width*scale)/2,102,image.width*scale,image.height*scale)
      }
      for(let i=0;i<tiles.length;i++){
        const image=new Image();image.src=tiles[i].url;await image.decode()
        const x=i%columns*width,y=70+extra+Math.floor(i/columns)*row
        c.fillStyle='white';c.fillText(tiles[i].label,x+6,y+18)
        c.drawImage(image,x,y+28,width,height)
      }
      return out.toDataURL('image/png').split(',')[1]
    },{tiles,columns,width,height,art:art?'data:image/png;base64,'+art.toString('base64'):null})
    const bytes=Buffer.from(encoded,'base64'),filename=`reference-06-${name}.png`
    await writeFile(new URL(filename,output),bytes,{flag:'wx'})
    files.push({path:'v2/model/blockout/outputs/'+filename,bytes:bytes.length,sha256:sha(bytes)})
  }
  const heroes=[],labels=[]
  for(const lighting of ['neutral','exhibit']){
    heroes.push(before+`canon-${lighting}-candidate.png`,after+`canon-${lighting}-candidate.png`)
    labels.push(`Before 05 / ${lighting}`,`Reference-led 06 / ${lighting}`)
    const paths=[],turnLabels=[]
    for(const angle of [-180,-135,-90,-45,0,45,90,135]){
      paths.push(before+`turn-${angle}-${lighting}.png`,after+`turn-${angle}-${lighting}.png`)
      turnLabels.push(`${angle}° / before 05`,`${angle}° / reference-led 06`)
    }
    await sheet(`eight-angle-${lighting}`,paths,turnLabels,4)
    const regional=[],regionLabels=[]
    for(const region of ['head','neck','breast','wings','legs','feet']){
      regional.push(before+`region-${region}-${lighting}.png`,after+`region-${region}-${lighting}.png`)
      regionLabels.push(`${region} / locked reference + before`,`${region} / locked reference + correction`)
    }
    await sheet(`regions-${lighting}`,regional,regionLabels,2,600,360)
  }
  await sheet('hero',heroes,labels,2,600,720,true)
  await writeFile(new URL('reference-06-panels.json',output),JSON.stringify({
    status:'UNREVIEWED / silhouette continuation gate NOT CLEARED',
    cameraContractSha256:b.identity.cameraContractSha256,
    before:a.identity.candidate,after:b.identity.candidate,
    sourceSha256:sha(await readFile(new URL(import.meta.url))),inputFiles,files,
    limitations:['Original authority art is supplementary, not a replacement for frozen reference locks',
      'Rear bustle/pelvis have no dedicated frozen ROI; inspect full side/rear views',
      'Fixed ROIs are not segmentation; no fit, recrop, balance or likeness scores']
  },null,2)+'\n',{flag:'wx'})
  console.log('Five reference-led correction panels written')
}finally{await browser.close()}
