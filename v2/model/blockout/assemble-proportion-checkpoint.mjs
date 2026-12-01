// Both checkpoint-08 drafts are retained; no fitted or hidden comparisons.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const read=p=>readFile(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex')
const before='v2/compare/outputs/forms-primary-07/',after='v2/compare/outputs/forms-primary-08b/'
const first='v2/compare/outputs/forms-primary-08/'
const overlap=JSON.parse(await read('v2/model/blockout/outputs/silhouette-08b-overlap.json'))
const spec=JSON.parse(await read('v2/model/blockout/silhouette-08-reference.json'))
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,args:['--no-sandbox']})
const inputFiles=[],files=[]
try{
  const page=await browser.newPage()
  async function sheet(name,paths,labels,columns,width=300,height=360,maskPanel=false){
    const tiles=[]
    for(let i=0;i<paths.length;i++){
      const bytes=await read(paths[i]);inputFiles.push({path:paths[i],sha256:sha(bytes)})
      tiles.push({url:'data:image/png;base64,'+bytes.toString('base64'),label:labels[i]})
    }
    const encoded=await page.evaluate(async({tiles,columns,width,height,maskPanel,polygon})=>{
      const c=document.createElement('canvas'),row=height+28
      c.width=columns*width;c.height=90+row*Math.ceil(tiles.length/columns)
      const ctx=c.getContext('2d');ctx.fillStyle='#171c20';ctx.fillRect(0,0,c.width,c.height)
      ctx.fillStyle='white';ctx.font='16px sans-serif'
      ctx.fillText('Checkpoint 08 — NOT CLEARED — head, beak and neck unchanged',10,24)
      ctx.font='12px sans-serif'
      ctx.fillText(maskPanel?'Coarse manual envelope; magenta: reference only / teal: model only / cream: intersection.':
        'Fixed cameras/lights. First 08 retained; 08b is one bounded correction, not an accepted silhouette.',10,48)
      ctx.fillText('08b toes reach the frame edge. Hip-depth constraint unresolved. No plate layering or finish.',10,68)
      for(let i=0;i<tiles.length;i++){
        const image=new Image();image.src=tiles[i].url;await image.decode()
        const x=i%columns*width,y=90+Math.floor(i/columns)*row
        ctx.fillStyle='white';ctx.fillText(tiles[i].label,x+6,y+18)
        ctx.drawImage(image,x,y+28,width,height)
        if(maskPanel&&i===0){
          ctx.strokeStyle='#ff20c8';ctx.lineWidth=1.5;ctx.beginPath()
          polygon.forEach(([px,py],j)=>j?ctx.lineTo(x+px*width/600,y+28+py*height/720):
            ctx.moveTo(x+px*width/600,y+28+py*height/720))
          ctx.closePath();ctx.stroke()
        }
      }
      return c.toDataURL('image/png').split(',')[1]
    },{tiles,columns,width,height,maskPanel,polygon:spec.polygon})
    const bytes=Buffer.from(encoded,'base64'),file=`proportion-08-${name}.png`
    await writeFile(new URL(file,out),bytes,{flag:'wx'})
    files.push({path:'v2/model/blockout/outputs/'+file,bytes:bytes.length,sha256:sha(bytes)})
  }
  const heroes=[],labels=[]
  for(const lighting of ['neutral','exhibit']){
    heroes.push('v2/model/blockout/outputs/silhouette-08-authority-reference.png',
      before+`canon-${lighting}-candidate.png`,first+`canon-${lighting}-candidate.png`,
      after+`canon-${lighting}-candidate.png`)
    labels.push(`Authority art / fixed ROI`,`07 / ${lighting}`,`First 08 / ${lighting}`,
      `08b bounded / ${lighting}`)
    const turns=[],turnLabels=[]
    for(const angle of [-180,-135,-90,-45,0,45,90,135]){
      turns.push(before+`turn-${angle}-${lighting}.png`,after+`turn-${angle}-${lighting}.png`)
      turnLabels.push(`${angle}° / 07`,`${angle}° / 08b`)
    }
    await sheet(`eight-angle-${lighting}`,turns,turnLabels,4)
    const regions=[],regionLabels=[]
    for(const r of ['head','neck','breast','wings','legs','feet']){
      regions.push(before+`region-${r}-${lighting}.png`,after+`region-${r}-${lighting}.png`)
      regionLabels.push(`${r} / reference + 07`,`${r} / reference + 08b`)
    }
    await sheet(`regions-${lighting}`,regions,regionLabels,2,600,360)
  }
  await sheet('hero',heroes,labels,4,350,420)
  await sheet('overlap',[
    'v2/model/blockout/outputs/silhouette-08-authority-reference.png',
    'v2/model/blockout/outputs/silhouette-08-overlay-07.png',
    'v2/model/blockout/outputs/silhouette-08-overlay-08.png',
    'v2/model/blockout/outputs/silhouette-08b-overlay.png'],
    ['Authority art + manual trace',...overlap.rows.map(r=>
      `${r.version} / ${(r.iou*100).toFixed(1)}% frame IoU${r.version==='08b'?' / CLIPPED':''}`)],
    4,350,420,true)
  await writeFile(new URL('proportion-08-panels.json',out),JSON.stringify({
    status:'NOT CLEARED; bounded stop, no downstream finishing',
    sourceSha256:sha(await readFile(new URL(import.meta.url))),
    referenceSpecSha256:sha(await read('v2/model/blockout/silhouette-08-reference.json')),
    inputFiles,files,limitations:['Both drafts retained, first 08 has its own complete capture',
      '08b frame-edge clipping prevents a full-bird pass',
      'Hip 60%-down target unresolved; no artistic acceptance',
      'Manual overlap is supplemental and uncalibrated, not a new frozen harness gate']
  },null,2)+'\n',{flag:'wx'})
  console.log('Six checkpoint-08 panels written; all drafts retained')
}finally{await browser.close()}
