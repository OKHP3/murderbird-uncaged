import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const read=p=>readFile(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex')
const dirs=['08e','09'].map(v=>`v2/compare/outputs/forms-primary-${v}/`)
const labels=['08e body accepted / 82.00%','09 shape pass / 83.55%'],inputs=[],files=[]
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,args:['--no-sandbox']})
try{
  const page=await browser.newPage()
  async function sheet(name,tiles,columns,w=400,h=480){
    for(const t of tiles){const b=await read(t.path);inputs.push({path:t.path,sha256:sha(b)})
      t.url='data:image/png;base64,'+b.toString('base64')}
    const png=await page.evaluate(async({tiles,columns,w,h})=>{
      const canvas=document.createElement('canvas');canvas.width=columns*w
      canvas.height=90+(h+28)*Math.ceil(tiles.length/columns)
      const c=canvas.getContext('2d');c.fillStyle='#171c20';c.fillRect(0,0,canvas.width,canvas.height)
      c.fillStyle='white';c.font='16px sans-serif'
      c.fillText('09 — one shape pass / stopped / NOT ACCEPTED',10,24)
      c.font='12px sans-serif'
      c.fillText('83.55% same trace. Body mask exact in all nine views. Hips, legs and grounded feet unchanged.',10,47)
      c.fillText('Normal-only body fairing. Rear wing residual: 1 pixel maximum. No new layers or finish.',10,69)
      for(let i=0;i<tiles.length;i++){
        const t=tiles[i],img=new Image();img.src=t.url;await img.decode()
        const x=i%columns*w,y=90+Math.floor(i/columns)*(h+28)
        c.fillStyle='white';c.fillText(t.label,x+6,y+18)
        const [sx,sy,sw,sh]=t.crop??[0,0,img.width,img.height],k=Math.min(w/sw,h/sh)
        c.drawImage(img,sx,sy,sw,sh,x+(w-sw*k)/2,y+28+(h-sh*k)/2,sw*k,sh*k)
      }
      return canvas.toDataURL('image/png').split(',')[1]
    },{tiles,columns,w,h})
    const b=Buffer.from(png,'base64'),path=`v2/model/blockout/outputs/checkpoint-09-${name}.png`
    await writeFile(new URL(path,root),b,{flag:'wx'});files.push({path,bytes:b.length,sha256:sha(b)})
  }
  const hero=[]
  for(const light of ['neutral','exhibit']){
    hero.push({path:'v2/model/blockout/outputs/silhouette-08-authority-reference.png',label:'Authority art / unchanged ROI'})
    dirs.forEach((d,i)=>hero.push({path:d+`canon-${light}-candidate.png`,label:`${labels[i]} / ${light}`}))
    const regions=[]
    for(const [name,crop]of [['Head',[200,0,310,235]],['Body + wing',[70,130,460,350]]])
      dirs.forEach((d,i)=>regions.push({path:d+`canon-${light}-candidate.png`,label:`${name} / ${labels[i]}`,crop}))
    await sheet(`changed-regions-${light}`,regions,2,600,380)
  }
  await sheet('hero',hero,3)
  await writeFile(new URL('checkpoint-09-panels.json',out),JSON.stringify({
    status:'One shape pass, then stopped; NOT ACCEPTED',
    sourceSha256:sha(await readFile(new URL(import.meta.url))),inputs,files,
    limits:['Pixel-identical body geometry/masks do not mean geometry ripple removal',
      'Rectangular changed regions are context, not segmentation',
      'No tone mapping, camera or lighting differences between before/after',
      'Technical serialization repair before first capture; no post-capture shape correction']
  },null,2)+'\n',{flag:'wx'})
  console.log('PASS three review panels with input/output pins')
}finally{await browser.close()}
