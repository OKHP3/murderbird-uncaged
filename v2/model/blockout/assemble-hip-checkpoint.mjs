// 06/07 fixed-camera evidence with a declared supplemental flank crop.
import { readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { chromium } from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),output=new URL('outputs/',import.meta.url)
const before='v2/compare/outputs/forms-primary-06/',after='v2/compare/outputs/forms-primary-07/'
const read=p=>readFile(new URL(p,root))
const sha=b=>createHash('sha256').update(b).digest('hex')
const a=JSON.parse(await read(before+'receipt.json')),b=JSON.parse(await read(after+'receipt.json'))
if(a.identity.cameraContractSha256!==b.identity.cameraContractSha256)throw Error('Camera drift')
const hipCrop=[.23,.38,.48,.32]
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,args:['--no-sandbox']})
const inputFiles=[],files=[]
try{
  const page=await browser.newPage()
  async function sheet(name,paths,labels,columns,width=300,height=360,crop=null){
    const tiles=[]
    for(let i=0;i<paths.length;i++){
      const bytes=await read(paths[i]);inputFiles.push({path:paths[i],sha256:sha(bytes)})
      tiles.push({url:'data:image/png;base64,'+bytes.toString('base64'),label:labels[i]})
    }
    const encoded=await page.evaluate(async({tiles,columns,width,height,crop})=>{
      const out=document.createElement('canvas'),row=height+28
      out.width=columns*width;out.height=70+row*Math.ceil(tiles.length/columns)
      const c=out.getContext('2d');c.fillStyle='#171c20';c.fillRect(0,0,out.width,out.height)
      c.fillStyle='white';c.font='16px sans-serif'
      c.fillText('Lateral hip / forward-down thigh — checkpoint 07 — NOT ACCEPTED',10,24)
      c.font='12px sans-serif'
      c.fillText(crop?'Supplemental flank crop; identical rectangle, not a frozen scoring ROI. Whole-bird views take precedence.':
        'Fixed cameras/lights. Before 06 / correction 07. Head/body/wings/knees/lower legs/feet unchanged.',10,48)
      for(let i=0;i<tiles.length;i++){
        const image=new Image();image.src=tiles[i].url;await image.decode()
        const x=i%columns*width,y=70+Math.floor(i/columns)*row
        c.fillStyle='white';c.fillText(tiles[i].label,x+6,y+18)
        if(crop)c.drawImage(image,crop[0]*image.width,crop[1]*image.height,
          crop[2]*image.width,crop[3]*image.height,x,y+28,width,height)
        else c.drawImage(image,x,y+28,width,height)
      }
      return out.toDataURL('image/png').split(',')[1]
    },{tiles,columns,width,height,crop})
    const bytes=Buffer.from(encoded,'base64'),filename=`hip-07-${name}.png`
    await writeFile(new URL(filename,output),bytes,{flag:'wx'})
    files.push({path:'v2/model/blockout/outputs/'+filename,bytes:bytes.length,sha256:sha(bytes)})
  }
  const heroes=[],labels=[],hips=[],hipLabels=[]
  for(const lighting of ['neutral','exhibit']){
    heroes.push(after+`canon-${lighting}-reference.png`,before+`canon-${lighting}-candidate.png`,
      after+`canon-${lighting}-candidate.png`)
    labels.push(`Locked reference / ${lighting}`,`Before 06 / ${lighting}`,`Lateral hips 07 / ${lighting}`)
    const paths=[],turnLabels=[]
    for(const angle of [-180,-135,-90,-45,0,45,90,135]){
      paths.push(before+`turn-${angle}-${lighting}.png`,after+`turn-${angle}-${lighting}.png`)
      turnLabels.push(`${angle}° / before 06`,`${angle}° / lateral hips 07`)
    }
    await sheet(`eight-angle-${lighting}`,paths,turnLabels,4)
    const regional=[],regionLabels=[]
    for(const region of ['head','neck','breast','wings','legs','feet']){
      regional.push(before+`region-${region}-${lighting}.png`,after+`region-${region}-${lighting}.png`)
      regionLabels.push(`${region} / reference + before`,`${region} / reference + correction`)
    }
    await sheet(`regions-${lighting}`,regional,regionLabels,2,600,360)
    for(const angle of [-90,90]){
      hips.push(before+`turn-${angle}-${lighting}.png`,after+`turn-${angle}-${lighting}.png`)
      hipLabels.push(`${angle}° / before / ${lighting}`,`${angle}° / correction / ${lighting}`)
    }
  }
  await sheet('hero',heroes,labels,3,400,480)
  // 288×230.4 source-pixel crop enlarged 2× with aspect preserved.
  await sheet('flanks',hips,hipLabels,2,576,460.8,hipCrop)
  await writeFile(new URL('hip-07-panels.json',output),JSON.stringify({
    status:'UNREVIEWED / silhouette continuation gate NOT CLEARED',
    cameraContractSha256:b.identity.cameraContractSha256,
    before:a.identity.candidate,after:b.identity.candidate,
    sourceSha256:sha(await readFile(new URL(import.meta.url))),inputFiles,files,
    supplementalFlankCrop:hipCrop,
    limitations:['Supplemental flank crop is not a shared ROI or silhouette score',
      'Hip/thigh can be partly occluded by unchanged shield blockouts',
      'No fit/recenter; no working mechanics, balance or likeness claim']
  },null,2)+'\n',{flag:'wx'})
  console.log('Six lateral-hip correction panels written')
}finally{await browser.close()}
