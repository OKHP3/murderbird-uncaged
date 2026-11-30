// Private local QA only; this file is not in the viewer server's route allowlist.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const output = '.local/qa/v2-viewer174';
await mkdir(output, { recursive: true });
const target = await (await fetch('http://127.0.0.1:9227/json/new?about:blank', {method:'PUT'})).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(resolve => ws.addEventListener('open', resolve, {once:true}));
let seq=0;
const pending=new Map(), errors=[], results=[];
ws.onmessage=({data})=>{
  const message=JSON.parse(data);
  if(message.id){const p=pending.get(message.id);pending.delete(message.id);clearTimeout(p.timer);message.error?p.reject(message.error):p.resolve(message.result);}
  if(message.method==='Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
};
const send=(method,params={})=>new Promise((resolve,reject)=>{
  const id=++seq, timer=setTimeout(()=>{pending.delete(id);reject(Error(`Timeout ${method}`));},20000);
  pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));
});
const ev=async expression=>{
  const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
};
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const wait=async expression=>{
  for(let i=0;i<150;i++){
    if(await ev('!!document.getElementById("status")') && await ev(expression))return;
    await delay(200);
  }
  throw Error(`Not ready: ${expression}; status ${await ev('document.getElementById("status")?.textContent')}`);
};
const key=async(name,modifiers=0)=>{
  const code={Tab:9,ArrowRight:39,ArrowDown:40}[name];
  for(const type of ['rawKeyDown','keyUp'])await send('Input.dispatchKeyEvent',{type,key:name,code:name,modifiers,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code});
};
const select=async(id,value)=>ev(`(()=>{const e=document.getElementById(${JSON.stringify(id)});e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change'));})()`);
const click=async id=>{
  const p=await ev(`(()=>{const e=document.getElementById('${id}');e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})()`);
  await send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...p});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...p});
};
const shot=async name=>{
  const bytes=(await send('Page.captureScreenshot',{format:'jpeg',quality:65})).data;
  if(name)await writeFile(`${output}/${name}.jpg`,Buffer.from(bytes,'base64'));
  return bytes;
};
try {
  await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
  await send('Network.setCacheDisabled',{cacheDisabled:true});
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
  await send('Page.navigate',{url:'http://127.0.0.1:3002/v2/'});
  await send('Page.bringToFront');
  await wait(`!document.getElementById('model-canvas').hidden`);
  assert.match(await ev('document.getElementById("model-identity").textContent'),/baseline.*NOT a v2 candidate/);
  assert.match(await ev('document.getElementById("contract-identity").textContent'),/w2-cameras-1/);
  await ev('document.getElementById("viewport").focus()');await key('ArrowRight');
  assert.match(await ev('document.getElementById("camera").value'),/^angle:/);
  assert.equal(await ev('getComputedStyle(document.getElementById("viewport")).outlineWidth'),'3px');
  const cameraValue=await ev('document.getElementById("camera").value');
  for(const modifiers of [1,2,4,8])await key('ArrowRight',modifiers);
  assert.equal(await ev('document.getElementById("camera").value'),cameraValue);
  await key('Tab');assert.notEqual(await ev('document.activeElement.id'),'viewport');
  await key('Tab',8);assert.equal(await ev('document.activeElement.id'),'viewport');
  await key('Tab',8);assert.notEqual(await ev('document.activeElement.id'),'viewport');
  results.push({keyboardFocusExit:true,viewerArrows:true,modifiersUntouched:true});
  for(const [width,height] of [[1280,800],[320,640],[390,844],[844,390]]){
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
    await delay(150);
    assert.equal(await ev('document.documentElement.scrollWidth>innerWidth'),false);
    await shot(`layout-${width}`);
    results.push({width,height,noHorizontalOverflow:true,controlsVisible:await ev('Array.from(document.querySelectorAll("select,button")).every(e=>e.getBoundingClientRect().width>0)')});
  }
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
  await select('camera','canon');
  const before=await shot();
  await select('lighting','exhibit');assert.notEqual(before,await shot());
  await click('turntable');assert.equal(await ev('document.getElementById("turntable").getAttribute("aria-pressed")'),'true');
  const rotating=await shot();await delay(500);assert.notEqual(rotating,await shot());
  await click('turntable');assert.equal(await ev('document.getElementById("turntable").getAttribute("aria-pressed")'),'false');
  await click('reset');assert.equal(await ev('document.getElementById("camera").value'),'canon');
  for(const era of ['maker','mechanic']){
    await select('era',era);
    await wait(`document.getElementById('reference-image').src.startsWith('blob:') && document.getElementById('reference-image').alt.includes('${era==='maker'?'Maker':'Mechanic'}')`);
    assert.equal(await ev('document.getElementById("model-canvas").hidden'),true);
    assert.equal(await ev('document.getElementById("viewport").tabIndex'),-1);
    assert.equal(await ev('document.getElementById("turntable").disabled'),true);
    assert.match(await ev('document.getElementById("status").textContent'),/no .* model is supplied/);
  }
  await select('era','builder');await wait(`!document.getElementById('model-canvas').hidden`);
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await wait(`document.getElementById('turntable').disabled`);
  assert.equal(await ev('document.getElementById("camera").disabled'),false);
  results.push({lightingChangesRender:true,turntableMoves:true,userStartStop:true,reset:true,truthfulEraStills:true,reducedMotion:true});
  await send('Fetch.enable',{patterns:[{urlPattern:'*/data/model.glb',requestStage:'Request'}]});
  ws.addEventListener('message',async({data})=>{
    const m=JSON.parse(data);
    if(m.method==='Fetch.requestPaused')await send('Fetch.failRequest',{requestId:m.params.requestId,errorReason:'Failed'});
  });
  await click('retry');await wait(`document.getElementById('status').textContent.includes('Still reference only')`);
  assert.equal(await ev('document.getElementById("reference-image").hidden'),false);
  assert.equal(await ev('document.getElementById("viewport").tabIndex'),-1);
  await send('Fetch.disable');
  await click('retry');await wait(`!document.getElementById('model-canvas').hidden`);
  results.push({failedModelFallback:true,retryRestoresModel:true});
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:get.call(this,t,...a)};`});
  await send('Page.navigate',{url:'http://127.0.0.1:3002/v2/?no-webgl=1#builder'});
  await wait(`document.getElementById('status').textContent.includes('Still reference only')`);
  assert.equal(await ev('document.getElementById("viewport").tabIndex'),-1);
  assert.equal(await ev('document.getElementById("reference-image").hidden'),false);
  assert.equal(await ev('document.getElementById("lighting").disabled'),true);
  await select('era','maker');await wait(`document.getElementById('reference-image').alt.includes('Maker')`);
  await shot('forced-fallback');
  results.push({noWebGLFallback:true,eraControlsStillUseful:true});
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({results,errors},null,2));
} finally {
  await writeFile(`${output}/evidence.json`,JSON.stringify({browser:await send('Browser.getVersion'),rendering:'ANGLE/SwiftShader software WebGL; no physical device or performance acceptance',results,errors},null,2));
  await send('Page.close');ws.close();
}
