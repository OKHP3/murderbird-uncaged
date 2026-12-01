import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const read=p=>readFile(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex')
const dirs=['08c-clear','08d','08d-smooth'].map(v=>`v2/compare/outputs/forms-primary-${v}/`)
const labels=['08c clearance / 73.93%','08d first / 72.06%','08d faired / 72.14%']
const spec=JSON.parse(await read('v2/model/blockout/silhouette-08-reference.json'))
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,args:['--no-sandbox']})
const inputs=[],files=[]
try{
  const page=await browser.newPage()
  async function sheet(name,tiles,columns,width=400,height=480,trace=false){
    for(const t of tiles){
      const b=await read(t.path);inputs.push({path:t.path,sha256:sha(b)})
      t.url='data:image/png;base64,'+b.toString('base64')
    }
    const png=await page.evaluate(async({tiles,columns,width,height,trace,polygon})=>{
      const canvas=document.createElement('canvas'),row=height+28
      canvas.width=columns*width;canvas.height=92+row*Math.ceil(tiles.length/columns)
      const ctx=canvas.getContext('2d');ctx.fillStyle='#171c20';ctx.fillRect(0,0,canvas.width,canvas.height)
      ctx.fillStyle='white';ctx.font='16px sans-serif'
      ctx.fillText('Checkpoint 08d — silhouette NOT ACCEPTED / layering paused',10,23)
      ctx.font='12px sans-serif'
      ctx.fillText('Same camera, trace and 08c-fit alignment. Head/neck/hips/legs/feet locked. No clipped whole-bird views.',10,47)
      ctx.fillText(trace?'Magenta: reference-only / teal: model-only / cream: intersection. Overlap is not a likeness score.':
        'Body-core pose and hip coverage improved; lower chest/rear trace still underfilled. No plate layers or finish.',10,69)
      for(let i=0;i<tiles.length;i++){
        const t=tiles[i],img=new Image();img.src=t.url;await img.decode()
        const x=i%columns*width,y=92+Math.floor(i/columns)*row
        ctx.fillStyle='white';ctx.fillText(t.label,x+6,y+18)
        const [sx,sy,sw,sh]=t.crop??[0,0,img.width,img.height],scale=Math.min(width/sw,height/sh)
        const dx=x+(width-sw*scale)/2,dy=y+28+(height-sh*scale)/2
        ctx.drawImage(img,sx,sy,sw,sh,dx,dy,sw*scale,sh*scale)
        if(trace&&i===0){
          ctx.strokeStyle='#ff20c8';ctx.lineWidth=1.4;ctx.beginPath()
          polygon.forEach(([px,py],j)=>j?ctx.lineTo(dx+px*scale,dy+py*scale):ctx.moveTo(dx+px*scale,dy+py*scale))
          ctx.closePath();ctx.stroke()
        }
      }
      return canvas.toDataURL('image/png').split(',')[1]
    },{tiles,columns,width,height,trace,polygon:spec.polygon})
    const b=Buffer.from(png,'base64'),path=`v2/model/blockout/outputs/checkpoint-08d-${name}.png`
    await writeFile(new URL(path,root),b,{flag:'wx'});files.push({path,bytes:b.length,sha256:sha(b)})
  }
  const hero=[]
  for(const lighting of ['neutral','exhibit']){
    hero.push({path:'v2/model/blockout/outputs/silhouette-08-authority-reference.png',label:'Authority art / same ROI'})
    for(const i of [0,2])hero.push({path:dirs[i]+`canon-${lighting}-candidate.png`,label:`${labels[i]} / ${lighting}`})
    const crops=[]
    for(const [label,crop]of [['Torso + wing',[70,180,460,300]],['Leg/foot context',[70,315,470,395]]])
      dirs.forEach((d,i)=>crops.push({path:d+`canon-${lighting}-candidate.png`,label:`${label} / ${labels[i]}`,crop}))
    await sheet(`changed-regions-${lighting}`,crops,3,400,340)
  }
  await sheet('hero',hero,3)
  await sheet('overlap',[
    {path:'v2/model/blockout/outputs/silhouette-08-authority-reference.png',label:'Authority art + fixed manual trace'},
    {path:'v2/model/blockout/outputs/silhouette-08d-overlay.png',label:labels[1]},
    {path:'v2/model/blockout/outputs/silhouette-08d-smooth-overlay.png',label:labels[2]}
  ],3,400,480,true)
  await writeFile(new URL('checkpoint-08d-panels.json',out),JSON.stringify({
    status:'Owner silhouette gate NOT CLEARED; no artistic approval',
    sourceSha256:sha(await readFile(new URL(import.meta.url))),
    referenceSpecSha256:sha(await read('v2/model/blockout/silhouette-08-reference.json')),
    inputs,files,limits:['Coarse manual trace and approximate painting camera',
      '72.14% is below prior 73.93%; no full-bird likeness improvement claimed',
      'Core axis excludes posterior covering; union does not prove a visually upright compound egg',
      'Lower chest/rear envelope still underfilled; one low oval rear mass remains visually distinct',
      'Original fixed anatomical ROIs are contextual crops, not segmentation',
      'Two exported 08d stages retained; further geometry and layering paused']
  },null,2)+'\n',{flag:'wx'})
  console.log('Four checkpoint-08d comparison panels written')
}finally{await browser.close()}
