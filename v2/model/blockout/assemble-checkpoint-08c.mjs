import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const read=p=>readFile(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex')
const dirs=['08c-fit','08c','08c-clear'].map(v=>`v2/compare/outputs/forms-primary-${v}/`)
const labels=['Alignment only / 59.0%','First local pass / 73.8%','Clearance correction / 73.9%']
const spec=JSON.parse(await read('v2/model/blockout/silhouette-08-reference.json'))
const browser=await chromium.launch({executablePath:'/repl/tools/bin/chromium',headless:true,args:['--no-sandbox']})
const inputs=[],files=[]
try{
  const page=await browser.newPage()
  async function sheet(name,tiles,columns,width=350,height=420,trace=false){
    for(const tile of tiles){
      const b=await read(tile.path);inputs.push({path:tile.path,sha256:sha(b)})
      tile.url='data:image/png;base64,'+b.toString('base64')
    }
    const png=await page.evaluate(async({tiles,columns,width,height,trace,polygon})=>{
      const canvas=document.createElement('canvas'),row=height+28
      canvas.width=columns*width;canvas.height=92+row*Math.ceil(tiles.length/columns)
      const ctx=canvas.getContext('2d');ctx.fillStyle='#171c20';ctx.fillRect(0,0,canvas.width,canvas.height)
      ctx.fillStyle='white';ctx.font='16px sans-serif'
      ctx.fillText('Checkpoint 08c — owner silhouette gate NOT CLEARED',10,23)
      ctx.font='12px sans-serif'
      ctx.fillText('Same camera and trace. Authorized alignment first; then local geometry. Feet Z=0; no clipped whole-bird view.',10,47)
      ctx.fillText(trace?'Magenta: reference-only / teal: model-only / cream: intersection. Coarse manual envelope, not a likeness score.':
        'Head and neck exact after alignment. No layers or finish. Static joint/wing-root proxies; inspect all angles.',10,69)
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
    const b=Buffer.from(png,'base64'),path=`v2/model/blockout/outputs/checkpoint-08c-${name}.png`
    await writeFile(new URL(path,root),b,{flag:'wx'});files.push({path,bytes:b.length,sha256:sha(b)})
  }
  const hero=[]
  for(const lighting of ['neutral','exhibit']){
    hero.push({path:'v2/model/blockout/outputs/silhouette-08-authority-reference.png',label:'Authority art / fixed trace crop'})
    dirs.forEach((d,i)=>hero.push({path:d+`canon-${lighting}-candidate.png`,label:`${labels[i]} / ${lighting}`}))
    const turns=[]
    for(const a of [-180,-135,-90,-45,0,45,90,135]){
      turns.push({path:dirs[0]+`turn-${a}-${lighting}.png`,label:`${a}° / alignment only`},
        {path:dirs[2]+`turn-${a}-${lighting}.png`,label:`${a}° / final clearance`})
    }
    await sheet(`eight-angle-${lighting}`,turns,4,300,360)
    const regions=[]
    for(const r of ['head','neck','breast','wings','legs','feet']){
      regions.push({path:dirs[0]+`region-${r}-${lighting}.png`,label:`${r} / reference + alignment`},
        {path:dirs[2]+`region-${r}-${lighting}.png`,label:`${r} / reference + final`})
    }
    await sheet(`fixed-regions-${lighting}`,regions,2,600,360)
    const supplemental=[]
    for(const [label,crop] of [['Torso and wing',[70,180,460,300]],['Legs and feet',[70,315,470,395]]]){
      supplemental.push({path:dirs[0]+`canon-${lighting}-candidate.png`,label:`${label} / alignment only`,crop},
        {path:dirs[2]+`canon-${lighting}-candidate.png`,label:`${label} / final`,crop})
    }
    await sheet(`supplemental-regions-${lighting}`,supplemental,2,600,420)
  }
  await sheet('hero',hero,4)
  const overlays=[{path:'v2/model/blockout/outputs/silhouette-08-authority-reference.png',label:'Authority art + disclosed manual trace'}]
  ;['08c-fit','08c','08c-clear'].forEach((v,i)=>overlays.push({
    path:`v2/model/blockout/outputs/silhouette-${v}-overlay.png`,label:labels[i]}))
  await sheet('overlap',overlays,4,350,420,true)
  await writeFile(new URL('checkpoint-08c-panels.json',out),JSON.stringify({
    status:'Owner silhouette gate NOT CLEARED; no artistic approval implied',
    sourceSha256:sha(await readFile(new URL(import.meta.url))),
    referenceSpecSha256:sha(await read('v2/model/blockout/silhouette-08-reference.json')),
    inputs,files,limits:['Coarse manual reference mask and approximate painting camera',
      'Alignment is explicitly disclosed and separately measured, not a changed camera',
      'Original fixed regional ROIs can miss moved anatomy; supplemental fixed pixel crops also supplied',
      'First full pass remains in its own complete evidence directory',
      'Small hip/body-wing union mask gaps remain at front/rear angles; not all projections are fully covered']
  },null,2)+'\n',{flag:'wx'})
  console.log('Eight checkpoint-08c comparison panels written')
}finally{await browser.close()}
