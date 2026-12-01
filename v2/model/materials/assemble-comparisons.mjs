// Matched sheets and quantitative surface diagnostics, not artistic scores.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'

const root=new URL('../../../',import.meta.url),out=new URL('outputs/review-01/',import.meta.url)
const sha=b=>createHash('sha256').update(b).digest('hex'),read=p=>readFile(new URL(p,root))
const capture='v2/model/materials/outputs/capture-02/'
const receipt=JSON.parse(await read(capture+'receipt.json'))
const contract=JSON.parse(await read('v2/compare/contract.json'))
assert.equal(receipt.runs.length,4)
await mkdir(out)
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,args:['--no-sandbox']})
const inputs=new Map(),files=[],metrics=[]
async function image(path){
  const b=await read(path);inputs.set(path,sha(b))
  return 'data:image/png;base64,'+b.toString('base64')
}
try{
  const page=await browser.newPage()
  async function sheet(name,title,tiles,columns,w=300,h=360,notes='Same geometry, framing, light and scale. Rebuilt shape / likeness NOT ACCEPTED.'){
    const prepared=await Promise.all(tiles.map(async t=>({...t,url:await image(t.path)})))
    const url=await page.evaluate(async({title,tiles,columns,w,h,notes})=>{
      const c=document.createElement('canvas');c.width=columns*w;c.height=78+Math.ceil(tiles.length/columns)*(h+28)
      const x=c.getContext('2d');x.fillStyle='#171c20';x.fillRect(0,0,c.width,c.height)
      x.fillStyle='#ffffff';x.font='18px sans-serif';x.fillText(title,12,26)
      x.font='12px sans-serif';x.fillText(notes,12,50)
      for(const [i,t]of tiles.entries()){
        const im=new Image();im.src=t.url;await im.decode()
        const cx=i%columns*w,cy=78+Math.floor(i/columns)*(h+28)
        x.fillStyle='#ffffff';x.font='12px sans-serif';x.fillText(t.label,cx+6,cy+18)
        const [sx,sy,sw,sh]=t.crop??[0,0,im.width,im.height],k=Math.min(w/sw,h/sh)
        x.drawImage(im,sx,sy,sw,sh,cx+(w-sw*k)/2,cy+28+(h-sh*k)/2,sw*k,sh*k)
      }
      return c.toDataURL('image/png')
    },{title,tiles:prepared,columns,w,h,notes})
    const bytes=Buffer.from(url.split(',')[1],'base64'),path=new URL(name+'.png',out)
    await writeFile(path,bytes,{flag:'wx'})
    files.push({path:path.pathname.slice(root.pathname.length),bytes:bytes.length,sha256:sha(bytes)})
  }
  const eraLabel=era=>era==='builder'?'Advanced':era[0].toUpperCase()+era.slice(1)
  for(const lighting of ['neutral','exhibit']){
    const tiles=['baseline','maker','mechanic','builder'].map(id=>({
      path:capture+id+`/canon-${lighting}-candidate.png`,
      label:(id==='baseline'?'BEFORE / refrozen clay':eraLabel(id)+' / materials 01')+' / '+lighting}))
    await sheet(`all-eras-${lighting}`,'Material history — fixed canon camera',tiles,4,360,432)
  }
  for(const era of ['maker','mechanic','builder']){
    const hero=[],head=[]
    for(const lighting of ['neutral','exhibit']){
      hero.push(
        {path:capture+`baseline/canon-${lighting}-reference.png`,label:'Authority art / fixed reference ROI'},
        {path:capture+`baseline/canon-${lighting}-candidate.png`,label:'BEFORE / refrozen clay / '+lighting},
        {path:capture+`${era}/canon-${lighting}-candidate.png`,label:eraLabel(era)+' / materials / '+lighting})
      for(const id of ['baseline',era])head.push({path:capture+`${id}/july-${lighting}-candidate.png`,
        label:(id==='baseline'?'BEFORE':eraLabel(era))+' / July HEAD ONLY / '+lighting})
      const tiles=[]
      for(const [name,r]of Object.entries(contract.regions)){
        for(const id of ['baseline',era]){
          tiles.push({path:capture+`${id}/region-${name}-${lighting}.png`,
            crop:[400,40,400,440],label:`${name} / ${id==='baseline'?'BEFORE':eraLabel(era)}`})
        }
        const before=await image(capture+`baseline/${r.camera}-${lighting}-candidate.png`)
        const after=await image(capture+`${era}/${r.camera}-${lighting}-candidate.png`)
        const m=await page.evaluate(async({before,after,roi,bg})=>{
          const canvas=document.createElement('canvas');canvas.width=600;canvas.height=720
          const ctx=canvas.getContext('2d'),result=[]
          for(const url of [before,after]){
            const im=new Image();im.src=url;await im.decode();ctx.drawImage(im,0,0)
            const [x,y,w,h]=roi.map((n,i)=>Math.round(n*(i%2?720:600)))
            const pixels=ctx.getImageData(x,y,w,h).data
            const b=[1,3,5].map(i=>parseInt(bg.slice(i,i+2),16))
            let foreground=0,pale=0,dark=0,sum=0
            for(let i=0;i<pixels.length;i+=4){
              const rgb=[pixels[i],pixels[i+1],pixels[i+2]]
              if(rgb.every((n,j)=>Math.abs(n-b[j])<=2))continue
              foreground++;const hi=Math.max(...rgb),lo=Math.min(...rgb)
              if(lo>=180&&hi-lo<=45)pale++
              if(hi<=18)dark++
              sum+=(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2])/255
            }
            result.push({foregroundEstimate:foreground,paleFraction:foreground?pale/foreground:null,
              darkFraction:foreground?dark/foreground:null,meanSrgbLuma:foreground?sum/foreground:null})
          }
          return {before:result[0],after:result[1]}
        },{before,after,roi:r.candidateRoi,bg:contract.lights[lighting].background})
        metrics.push({era,lighting,region:name,...m,
          uncertainty:'Frozen rectangle; foreground estimate excludes background-color pixels, not anatomical segmentation'})
      }
      await sheet(`${era}-regions-${lighting}`,`${eraLabel(era)} — six fixed regions / before and after`,
        tiles,4,300,330,'Fixed W2 region rectangles; background/occlusion remain. No region-specific reframing.')
      const turns=[]
      for(const angle of contract.turntable.azimuths)for(const id of ['baseline',era])
        turns.push({path:capture+`${id}/turn-${angle}-${lighting}.png`,
          label:`${angle}° / ${id==='baseline'?'BEFORE':eraLabel(era)} / ${lighting}`})
      await sheet(`${era}-turntable-${lighting}`,`${eraLabel(era)} — all eight angles / before and after`,turns,4)
    }
    await sheet(`${era}-hero`,`${eraLabel(era)} — art / before / after`,hero,3,400,480)
    await sheet(`${era}-head`,`${eraLabel(era)} — fixed July head camera / before and after`,head,2,400,480)
  }
  const diagnostics={status:'Surface diagnostics, not likeness scores',rows:metrics,
    definitions:{pale:'Minimum sRGB channel >=180 and max-min <=45',dark:'Maximum sRGB channel <=18',
      foreground:'ROI pixels except those within 2 channel values of the frozen background'},
    limits:['Metal highlights may be pale without a pale material defect','Dark pixels may be intended seams or occlusion',
      'No reference albedo sampling, segmentation, exposure change or artistic acceptance']}
  await writeFile(new URL('surface-diagnostics.json',out),JSON.stringify(diagnostics,null,2)+'\n',{flag:'wx'})
  const csv=[['era','lighting','region','before_pale_fraction','after_pale_fraction','before_dark_fraction','after_dark_fraction','status'],
    ...metrics.map(m=>[m.era,m.lighting,m.region,m.before.paleFraction,m.after.paleFraction,m.before.darkFraction,m.after.darkFraction,'DIAGNOSTIC_NOT_ARTISTIC_SCORE'])]
  await writeFile(new URL('regions.csv',out),csv.map(r=>r.join(',')).join('\n')+'\n',{flag:'wx'})
  await writeFile(new URL('panels-receipt.json',out),JSON.stringify({status:'Matched sheets; source and inputs bound',
    sourceSha256:sha(await readFile(new URL(import.meta.url))),captureReceiptSha256:sha(await read(capture+'receipt.json')),
    inputs:[...inputs].map(([path,sha256])=>({path,sha256})),files},null,2)+'\n',{flag:'wx'})
  console.log('PANELS_RECEIPT_WRITTEN',files.length,'sheets;',metrics.length,'regional diagnostics')
}finally{await browser.close()}
