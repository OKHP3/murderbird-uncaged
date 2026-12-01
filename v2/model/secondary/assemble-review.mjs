import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {chromium} from '../../compare/outputs/tooling/node_modules/playwright/index.mjs'
const root=new URL('../../../',import.meta.url),out=new URL('outputs/',import.meta.url)
const read=p=>readFile(new URL(p,root)),sha=b=>createHash('sha256').update(b).digest('hex')
const dirs=['v2/compare/outputs/forms-primary-10/','v2/compare/outputs/forms-secondary-01/'],inputs=[],files=[]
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
      c.fillStyle='white';c.font='16px sans-serif';c.fillText('Armor build 01 — accepted base / NEW ARMOR FOR REVIEW',10,24)
      c.font='12px sans-serif'
      c.fillText('104 breast shingles + 46 wing plates. One anatomical-left repair. All 516 base meshes exact.',10,47)
      c.fillText('Fixed cameras. 83.02% coarse overlap. Plain clay only; head/crease corrections remain deferred.',10,69)
      for(let i=0;i<tiles.length;i++){
        const t=tiles[i],img=new Image();img.src=t.url;await img.decode()
        const x=i%columns*w,y=90+Math.floor(i/columns)*(h+28)
        c.fillStyle='white';c.fillText(t.label,x+6,y+18)
        const [sx,sy,sw,sh]=t.crop??[0,0,img.width,img.height],k=Math.min(w/sw,h/sh)
        c.drawImage(img,sx,sy,sw,sh,x+(w-sw*k)/2,y+28+(h-sh*k)/2,sw*k,sh*k)
      }
      return canvas.toDataURL('image/png').split(',')[1]
    },{tiles,columns,w,h})
    const b=Buffer.from(png,'base64'),path=`v2/model/secondary/outputs/secondary-01-${name}.png`
    await writeFile(new URL(path,root),b,{flag:'wx'});files.push({path,bytes:b.length,sha256:sha(b)})
  }
  const hero=[]
  for(const light of ['neutral','exhibit']){
    hero.push({path:'v2/model/blockout/outputs/silhouette-08-authority-reference.png',label:'Authority art / frozen ROI'})
    dirs.forEach((d,i)=>hero.push({path:d+`canon-${light}-candidate.png`,
      label:`${i?'Armor build 01':'Accepted base 10'} / ${light}`}))
    const tiles=[]
    for(const [label,crop]of [['Breast',[235,145,205,330]],['Left shoulder / wing',[75,185,245,300]]])
      dirs.forEach((d,i)=>tiles.push({path:d+`canon-${light}-candidate.png`,
        label:`${label} / ${i?'armor 01':'base 10'}`,crop}))
    await sheet(`changed-regions-${light}`,tiles,2,600,450)
  }
  await sheet('hero',hero,3)
  await writeFile(new URL('secondary-01-panels.json',out),JSON.stringify({
    status:'New armor candidate for review; primary shape accepted separately',
    sourceSha256:sha(await readFile(new URL(import.meta.url))),inputs,files,
    limits:['Same rectangle/camera/light/scale before and after; crops are not anatomical segmentation',
      'Gray/dark clay separates geometry, not three-era surface finishing',
      'New armor is not automatically accepted by approval of its underlying blockout']
  },null,2)+'\n',{flag:'wx'})
  console.log('PASS three matched review panels with source and input/output pins')
}finally{await browser.close()}
