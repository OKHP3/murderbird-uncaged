/** Local, headed visual/metadata review for the era-specific exterior. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  assertValidBrowserTimingReport,
  createBrowserTimingProvenance,
  createModelCandidateLabel,
  observeLoadedModelResponses,
} from './browser-timing-provenance.mjs';

if (!process.argv[2]) throw new Error('Pass the already installed Playwright entry module as argv[2].');
const { chromium } = await import(pathToFileURL(process.argv[2]).href);
const devUrl=process.env.UNCAGED_DEV_URL||'http://127.0.0.1:5174/';
const productionUrl=process.env.UNCAGED_PROD_URL||'http://127.0.0.1:4176/';
for(const value of [devUrl,productionUrl])if(!['127.0.0.1','localhost'].includes(new URL(value).hostname))throw new Error('Exterior review is restricted to loopback previews.');
const outputDir=path.resolve(process.env.UNCAGED_AUDIT||'assets/audit/exterior-v1');
await mkdir(outputDir,{recursive:true});
const browser=await chromium.launch({headless:false});
const candidateLabel='Era-specific exterior v1 candidate';
const report={generatedAt:new Date().toISOString(),devUrl,productionUrl,browser:browser.version(),candidateLabel,modelIdentityRequired:true,modelIdentity:null,loadedModelIdentities:{},timingEvidenceProvenance:createBrowserTimingProvenance('Pending loaded model identity'),status:'running',checks:[],errors:[],screenshots:[],performance:[],blockedRequests:[],stubbedAnalyticsRequests:[],lifecycle:{}};
const pages=[];
const lifecycleByPage=new Map();

function observe(page,label){
  const lifecycle={mainFrameNavigations:[],loadEvents:[],viteMessages:[],checkpoints:[]};
  lifecycleByPage.set(page,lifecycle);report.lifecycle[label]=lifecycle;
  page.on('framenavigated',frame=>{if(frame===page.mainFrame())lifecycle.mainFrameNavigations.push({at:new Date().toISOString(),url:frame.url()});});
  page.on('load',()=>lifecycle.loadEvents.push({at:new Date().toISOString(),url:page.url()}));
  page.on('pageerror',error=>report.errors.push({page:label,type:'pageerror',message:error.message}));
  page.on('console',message=>{if(message.type()==='error')report.errors.push({page:label,type:'console',message:message.text()});if(/\bVite\b|\bHMR\b|full reload|page reload/i.test(message.text()))lifecycle.viteMessages.push({at:new Date().toISOString(),type:message.type(),message:message.text()});});
  page.on('request',request=>{const url=new URL(request.url());if(url.hostname==='www.googletagmanager.com'&&url.pathname==='/gtag/js')report.stubbedAnalyticsRequests.push({page:label,url:request.url()});else if(!['127.0.0.1','localhost'].includes(url.hostname)&&!['data:','blob:'].includes(url.protocol))report.blockedRequests.push({page:label,url:request.url()});});
  page.route('**/*',route=>{const url=new URL(route.request().url());if(['127.0.0.1','localhost'].includes(url.hostname)||['data:','blob:'].includes(url.protocol))route.continue();else if(url.hostname==='www.googletagmanager.com'&&url.pathname==='/gtag/js')route.fulfill({status:200,contentType:'application/javascript',body:''});else route.abort();});
}
async function beginStablePage(page,label){
  const lifecycle=lifecycleByPage.get(page);
  lifecycle.baseline=await page.evaluate(()=>({timeOrigin:performance.timeOrigin,href:location.href}));
  lifecycle.baselineNavigationCount=lifecycle.mainFrameNavigations.length;
  lifecycle.baselineLoadCount=lifecycle.loadEvents.length;
  await recordCheckpoint(page,label,'loaded');
}
async function recordCheckpoint(page,label,stage){
  const lifecycle=lifecycleByPage.get(page);
  const state=await page.evaluate(()=>({timeOrigin:performance.timeOrigin,href:location.href,snapshot:window.__uncaged?.getSnapshot?.(),metrics:window.__uncaged?.metrics?.()})).catch(error=>({readError:error.message}));
  const checkpoint={at:new Date().toISOString(),stage,navigationCount:lifecycle.mainFrameNavigations.length,loadCount:lifecycle.loadEvents.length,...state};
  lifecycle.checkpoints.push(checkpoint);
  if(lifecycle.baseline&&(state.timeOrigin!==lifecycle.baseline.timeOrigin||lifecycle.mainFrameNavigations.length!==lifecycle.baselineNavigationCount||lifecycle.loadEvents.length!==lifecycle.baselineLoadCount)){
    throw new Error(`Unexpected ${label} page reload/navigation detected at ${stage}.`);
  }
  return checkpoint;
}
async function screenshot(page,name,era,lighting,view,pose){
  const filename=`${name}.png`;
  const actualLighting=await page.evaluate(()=>window.__uncaged?.metrics?.()?.review?.lighting).catch(()=>null);
  await page.locator('#viewer').screenshot({path:path.join(outputDir,filename)});
  report.screenshots.push({filename,era,lighting:actualLighting||lighting,view,pose});
}
async function check(page,name,fn){
  console.log(`CHECK ${name}`);
  try{const detail=await fn();report.checks.push({name,status:'passed',detail});return detail;}
  catch(error){
    const diagnostic=await page.evaluate(()=>({snapshot:window.__uncaged?.getSnapshot?.(),metrics:window.__uncaged?.metrics?.()})).catch(()=>null);
    const file=`failure-${name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}.png`;
    await page.locator('#viewer').screenshot({path:path.join(outputDir,file)}).catch(()=>{});
    report.checks.push({name,status:'failed',error:error.message,diagnostic,screenshot:file});throw error;
  }
}
async function waitEra(page,era){
  await page.waitForFunction(target=>{const s=window.__uncaged?.getSnapshot?.();return s?.era===target&&!s.pendingEra;},era,{timeout:15000});
  await page.waitForFunction(()=>window.__uncaged?.metrics?.()?.kind==='webgl',undefined,{timeout:15000});
  await page.waitForFunction(target=>{const m=window.__uncaged.metrics();return m.exterior?.currentEra===target&&m.exterior.taggedObjectCount>0;},era,{timeout:10000});
}
async function setPaused(page,value){
  const current=await page.evaluate(()=>Boolean(__uncaged.getSnapshot().paused));
  if(current!==value)await page.locator('#pause').click();
  await page.waitForFunction(target=>Boolean(__uncaged.getSnapshot().paused)===target,value,{timeout:2000});
}
async function setReducedMotion(page,value){
  const checkbox=page.locator('#reduced-motion');
  if(await checkbox.isChecked()!==value)await checkbox.setChecked(value);
  await page.waitForFunction(target=>Boolean(__uncaged.getSnapshot().reducedMotion)===target,value,{timeout:2000});
}
async function waitForSettle(page,timeout=12000){
  await page.waitForFunction(()=>__uncaged.metrics()?.motion?.settled===true,undefined,{timeout});
}
async function settleInspection(page){
  await page.locator('#section-toggle').click();
  await page.waitForFunction(()=>window.__uncaged.getSnapshot().inspection&&window.__uncaged.metrics().open>.99,undefined,{timeout:10000});
}
async function reassemble(page){
  await page.locator('#reassemble').click();
  await page.waitForFunction(()=>!window.__uncaged.getSnapshot().inspection&&window.__uncaged.metrics().open===0&&window.__uncaged.metrics().separation===0,undefined,{timeout:10000});
}
async function waitPowerComplete(page){await page.waitForFunction(()=>{const s=__uncaged.getSnapshot(),m=__uncaged.metrics();return s.powerMove===null&&s.powerMovePending===null&&m.motion?.powerMove===null&&m.motion?.settled;},undefined,{timeout:12000});}
async function waitTicks(page,milliseconds=2400){await page.waitForTimeout(milliseconds);}
async function samplePerformance(page,era,scenario,milliseconds=8000,exercise){
  const until=Date.now()+milliseconds;
  while(Date.now()<until){await exercise?.();await page.waitForTimeout(400);}
  report.performance.push({era,scenario,...await page.evaluate(()=>__uncaged.metrics().performance)});
}

try{
  const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});pages.push(page);observe(page,'dev');
  const captureDevModel=observeLoadedModelResponses(page);
  await page.goto(devUrl);await page.locator('#loading').waitFor({state:'hidden',timeout:30000});
  const devMetrics=await page.evaluate(()=>__uncaged.metrics());
  const devModelIdentity=await captureDevModel(devMetrics.modelUrl);
  report.modelIdentity=devModelIdentity;
  report.loadedModelIdentities.dev=devModelIdentity;
  report.timingEvidenceProvenance=createBrowserTimingProvenance(createModelCandidateLabel(candidateLabel,devModelIdentity));
  await beginStablePage(page,'dev');
  await check(page,'exterior metadata, PBR textures and local model load',async()=>{
    assert.equal(await page.locator('#scene canvas').count(),1);
    assert.equal(await page.evaluate(()=>typeof window.__uncaged.reviewCamera),'function');
    const m=await page.evaluate(()=>__uncaged.metrics());
    assert.equal(m.modelUrl,devModelIdentity.url,'runtime model URL differs from the captured GLB response');
    assert.equal(m.kind,'webgl');assert(m.exterior.taggedObjectCount>0,'GLB should expose era-tagged exterior surfaces');
    assert(m.exterior.textures.count>0,'model PBR textures loaded');
    assert(m.exterior.textures.normalMapCount>0,'at least one tangent normal texture loaded');
    assert(m.exterior.textures.estimatedDecodedMipmapBytes<=48*1024*1024,'decoded texture estimate exceeds 48 MiB budget');
    const modelResource=await page.evaluate(url=>{const entry=performance.getEntriesByType('resource').find(value=>value.name===url);return entry?{transferBytes:entry.transferSize,encodedBytes:entry.encodedBodySize,decodedBytes:entry.decodedBodySize}:null;},m.modelUrl);
    assert(modelResource,'browser resource timing includes the local GLB');
    assert(modelResource.decodedBytes<=18*1024*1024,'combined GLB exceeds 18 MiB');
    return {modelUrl:m.modelUrl,modelIdentity:devModelIdentity,modelResource,exterior:m.exterior,performance:m.performance};
  });

  for(const era of ['maker','mechanic','builder']){
    await page.locator(`[data-era="${era}"]`).click();await waitEra(page,era);
    await recordCheckpoint(page,'dev',`era-${era}-settled`);
    await setReducedMotion(page,true);await waitForSettle(page);await setPaused(page,true);
    await page.evaluate(()=>__uncaged.reviewCamera('threeQuarter'));
    await page.evaluate(()=>__uncaged.reviewLighting('neutral'));
    await waitTicks(page);
    const neutral=await page.evaluate(()=>__uncaged.metrics());
    await screenshot(page,`${era}-exterior-neutral`,era,'neutral','threeQuarter','rest');
    await page.evaluate(()=>__uncaged.reviewLighting('exhibit'));
    await waitTicks(page,400);
    const exhibit=await page.evaluate(()=>__uncaged.metrics());
    assert.deepEqual(exhibit.review.camera,neutral.review.camera,'neutral/exhibit camera must match');
    assert.deepEqual(exhibit.review.target,neutral.review.target,'neutral/exhibit target must match');
    await screenshot(page,`${era}-exterior-exhibit`,era,'exhibit','threeQuarter','rest');
    await page.evaluate(()=>__uncaged.reviewLighting('neutral'));
    for(const [view,camera] of [['front','front'],['side','left'],['rear','rear']]){
      await page.evaluate(name=>__uncaged.reviewCamera(name),camera);await waitTicks(page,350);
      await screenshot(page,`${era}-${view}-neutral`,era,'neutral',camera,'rest');
    }
    for(const [camera,part] of [['head','head'],['neck','neck'],['leftShoulder','shoulder'],['breast','breast'],['feet','feet']]){
      await page.evaluate(name=>__uncaged.reviewCamera(name),camera);await waitTicks(page,350);
      await screenshot(page,`${era}-${part}-closeup`,era,'neutral',camera,'rest');
    }
    await recordCheckpoint(page,'dev',`era-${era}-surface-captures`);
    await page.evaluate(()=>__uncaged.reviewCamera('threeQuarter'));
    await check(page,`${era} exterior eligibility and region visibility`,async()=>{
      const m=await page.evaluate(()=>__uncaged.metrics());
      assert.equal(m.exterior.currentEra,era);
      assert(m.exterior.byEra[era].eligibleObjects>0,`${era} has eligible tagged objects`);
      assert(m.exterior.byEra[era].visibleObjects>0,`${era} has visible tagged objects`);
      assert(m.exterior.surfaceObjects.every(object=>!object.visible||object.eras.includes(era)),'ineligible exterior variant is effectively visible');
      return {byEra:m.exterior.byEra[era],surfaces:m.exterior.surfaceObjects.filter(object=>object.visible)};
    });
    await settleInspection(page);await page.evaluate(()=>__uncaged.reviewCamera('threeQuarter'));await waitTicks(page,500);
    await screenshot(page,`${era}-inspection-open`,era,'exhibit','threeQuarter','open');
    await page.locator('#separation').fill('100');await page.waitForFunction(()=>__uncaged.metrics().separation>.99,undefined,{timeout:5000});await waitTicks(page,500);
    await screenshot(page,`${era}-inspection-exploded`,era,'exhibit','threeQuarter','exploded');
    await page.locator('#separation').fill('0');await page.waitForFunction(()=>__uncaged.metrics().separation<.01,undefined,{timeout:5000});await reassemble(page);
    await setPaused(page,true);
    const perf=await page.evaluate(()=>__uncaged.metrics().performance);
    report.performance.push({era,scenario:'settled era exterior',...perf});
  }

  await page.locator('[data-era="maker"]').click();await waitEra(page,'maker');
  await setReducedMotion(page,false);await setPaused(page,false);
  await page.evaluate(()=>__uncaged.reviewCamera('leftShoulder'));
  await page.evaluate(()=>__uncaged.reviewLighting('neutral'));
  await screenshot(page,'maker-left-shoulder-closeup','maker','neutral','leftShoulder','rest');
  await page.locator('#lever-leg').fill('100');await page.waitForFunction(()=>__uncaged.metrics().motion.actualArticulation.leg>.95,undefined,{timeout:3000});
  await page.evaluate(()=>__uncaged.reviewCamera('feet'));
  await screenshot(page,'maker-feet-extreme','maker','neutral','feet','left-leg-raised');
  await page.locator('#lever-leg').fill('0');await page.waitForFunction(()=>__uncaged.metrics().motion.actualArticulation.leg<.02,undefined,{timeout:3000});
  await page.locator('#lever-wing').fill('100');await page.waitForFunction(()=>__uncaged.metrics().motion.actualArticulation.wing>.95,undefined,{timeout:3000});
  await page.evaluate(()=>__uncaged.reviewCamera('leftShoulder'));
  await screenshot(page,'maker-shoulder-extreme','maker','neutral','leftShoulder','right-wing-lever');
  await page.locator('#release-levers').click();
  await page.waitForFunction(()=>Object.values(__uncaged.metrics().motion.actualArticulation).every(value=>Math.abs(value)<.02),undefined,{timeout:3000});
  await setPaused(page,true);
  await setPaused(page,false);
  let controlCycle=0;const controlValues=[15,85,35,100,55,0];
  await samplePerformance(page,'maker','manual articulation cycling',8000,async()=>{
    const value=controlValues[controlCycle++%controlValues.length];
    await page.locator('#lever-leg').fill(String(value));await page.locator('#lever-wing').fill(String(controlValues[(controlCycle+2)%controlValues.length]));
  });
  assert((await page.evaluate(()=>__uncaged.metrics().motion.actualArticulation.leg))>.1,'Maker external leg lever produces visible articulation');
  await page.locator('#release-levers').click();await setPaused(page,true);

  await page.locator('[data-era="mechanic"]').click();await waitEra(page,'mechanic');
  await setReducedMotion(page,true);await waitForSettle(page);await setPaused(page,true);
  await page.evaluate(()=>__uncaged.reviewCamera('leftShoulder'));
  await page.evaluate(()=>__uncaged.reviewLighting('neutral'));
  await screenshot(page,'mechanic-left-shoulder-repair','mechanic','neutral','leftShoulder','rest');
  await setReducedMotion(page,false);await setPaused(page,false);
  await page.locator('#run-mechanism').click();
  await page.waitForFunction(()=>Math.abs(__uncaged.metrics().motion.root.yaw)>.15,undefined,{timeout:16000});
  await page.evaluate(()=>__uncaged.reviewCamera('threeQuarter'));
  await screenshot(page,'mechanic-turn-extreme','mechanic','exhibit','threeQuarter','segmented-turn');
  await samplePerformance(page,'mechanic','wound cam routine',8000);
  await page.locator('#stop-mechanism').click();await page.waitForFunction(()=>!__uncaged.getSnapshot().routineRunning&&__uncaged.metrics().motion.settled,undefined,{timeout:8000});
  await setPaused(page,true);

  await page.locator('[data-era="builder"]').click();await waitEra(page,'builder');
  await setReducedMotion(page,true);await waitForSettle(page);await setPaused(page,true);
  await page.evaluate(()=>__uncaged.reviewLighting('neutral'));
  await page.evaluate(()=>__uncaged.reviewCamera('threeQuarter'));
  await setReducedMotion(page,false);await setPaused(page,false);
  await samplePerformance(page,'builder','autonomous behavior',8000);
  await page.waitForFunction(()=>{const s=__uncaged.getSnapshot();return s.canReach&&!s.visitorPresent&&!s.paused&&!s.reducedMotion&&!s.inspection&&!s.powerMove&&!s.powerMovePending;},undefined,{timeout:20000});
  await page.locator('#power-jump').click();
  await page.waitForFunction(()=>{const move=__uncaged.getSnapshot().powerMove;return move?.kind==='jump'&&move.phase>=.40&&move.phase<=.46;},undefined,{polling:10,timeout:8000});
  await page.evaluate(()=>__uncaged.reviewCamera('threeQuarter'));
  await screenshot(page,'builder-jump-extreme','builder','exhibit','threeQuarter','airborne');
  await waitPowerComplete(page);
  await page.waitForFunction(()=>{const s=__uncaged.getSnapshot();return s.canReach&&!s.visitorPresent&&!s.paused&&!s.reducedMotion&&!s.inspection&&!s.powerMove&&!s.powerMovePending;},undefined,{timeout:20000});
  await page.locator('#shield-thrust').click();
  await page.waitForFunction(()=>{const move=__uncaged.getSnapshot().powerMove;return move?.kind==='thrust'&&move.phase>=.48&&move.phase<=.54;},undefined,{polling:10,timeout:8000});
  await screenshot(page,'builder-thrust-extreme','builder','exhibit','threeQuarter','driven');
  await waitPowerComplete(page);
  await page.waitForFunction(()=>{const s=__uncaged.getSnapshot();return s.canReach&&!s.visitorPresent&&!s.paused&&!s.reducedMotion&&!s.inspection&&!s.powerMove&&!s.powerMovePending;},undefined,{timeout:20000});
  await page.locator('#reach-position').selectOption('0');await page.locator('#reach').click();
  await page.waitForFunction(()=>__uncaged.getSnapshot().state==='strike',undefined,{timeout:15000});
  await screenshot(page,'builder-strike-extreme','builder','exhibit','threeQuarter','strike');
  await page.locator('#retreat').click();await page.waitForFunction(()=>{const s=__uncaged.getSnapshot();return s.canReach&&!s.visitorPresent&&!s.powerMove&&!s.powerMovePending&&__uncaged.metrics().motion.settled;},undefined,{timeout:20000});

  await check(page,'mobile controls fit a narrow viewport',async()=>{
    await page.setViewportSize({width:390,height:844});await page.waitForTimeout(800);
    const layout=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth,viewerWidth:document.querySelector('#viewer').getBoundingClientRect().width,controlsVisible:[...document.querySelectorAll('#viewer button, .secondary-controls button')].filter(button=>!button.hidden).length,unnamedButtons:[...document.querySelectorAll('button')].filter(button=>!button.hidden&&!button.disabled&&!button.innerText.trim()&&!button.getAttribute('aria-label')).map(button=>button.id||button.className)}));
    assert(layout.documentWidth<=layout.width,'page has horizontal overflow at 390 px');
    assert(layout.viewerWidth>0&&layout.controlsVisible>0,'viewer controls remain visible');
    assert.deepEqual(layout.unnamedButtons,[],'visible interactive buttons have accessible names');
    await screenshot(page,'builder-mobile-controls','builder','exhibit','threeQuarter','rest');
    return layout;
  });

  await check(page,'production preview has no development review API',async()=>{
    const production=await browser.newPage({viewport:{width:1280,height:900}});pages.push(production);observe(production,'production');
    const captureProductionModel=observeLoadedModelResponses(production);
    await production.goto(productionUrl);await production.locator('#loading').waitFor({state:'hidden',timeout:30000});
    await beginStablePage(production,'production');
    assert.equal(await production.evaluate(()=>typeof window.__uncaged),'undefined');
    assert.equal(await production.locator('#scene canvas').count(),1);
    const productionModelIdentity=await captureProductionModel();
    report.loadedModelIdentities.production=productionModelIdentity;
    assert.equal(productionModelIdentity.sourcePath,devModelIdentity.sourcePath,'production loaded a different model path than development');
    assert.equal(productionModelIdentity.bytes,devModelIdentity.bytes,'production loaded a different model size than development');
    assert.equal(productionModelIdentity.sha256,devModelIdentity.sha256,'production loaded different model bytes than development');
    return {title:await production.title(),developmentHook:await production.evaluate(()=>typeof window.__uncaged),modelIdentity:productionModelIdentity};
  });
  await check(page,'production fallback renders the era-specific local previews',async()=>{
    const fallback=await browser.newPage({viewport:{width:1280,height:900}});pages.push(fallback);observe(fallback,'illustrated-fallback');
    const fallbackUrl=new URL(productionUrl);fallbackUrl.searchParams.set('view','illustrated');
    await fallback.goto(fallbackUrl.href);await fallback.locator('#loading').waitFor({state:'hidden',timeout:30000});
    await beginStablePage(fallback,'illustrated-fallback');
    const results=[];
    for(const era of ['maker','mechanic','builder']){
      await fallback.locator(`[data-era="${era}"]`).click();
      await fallback.locator(`[data-era="${era}"][aria-pressed="true"]`).waitFor({state:'visible',timeout:15000});
      const image=fallback.locator('.illustrated-view img');
      await fallback.waitForFunction(target=>{
        const image=document.querySelector('.illustrated-view img');
        const name=target==='builder'?'Advanced':target[0].toUpperCase()+target.slice(1);
        const fileEra=image?.src.match(/\/(maker|mechanic|builder)-[^/]+\.png(?:$|\?)/)?.[1];
        return document.querySelector(`[data-era="${target}"]`)?.getAttribute('aria-pressed')==='true'
          &&document.querySelector('.illustrated-caption')?.textContent.includes(`${name} exterior study`)
          &&fileEra===target&&image.complete&&image.naturalWidth>0;
      },era,{timeout:15000});
      const source=await image.getAttribute('src');
      const caption=await fallback.locator('.illustrated-caption').innerText();
      assert.match(caption,new RegExp(era==='builder'?'Advanced':era,'i'));
      await screenshot(fallback,`${era}-fallback-preview`,era,'neutral','fixed-rendered-view','rest');
      results.push({era,source,caption,naturalWidth:await image.evaluate(node=>node.naturalWidth),naturalHeight:await image.evaluate(node=>node.naturalHeight)});
    }
    return results;
  });
  report.status=report.errors.length?'failed':'passed';
  assert.equal(report.blockedRequests.length,0,'unexpected non-local resource requests were attempted');
  assert.equal(report.errors.length,0,'browser console/page errors found');
}catch(error){report.status='failed';report.error=String(error?.stack||error);throw error;}
finally{
  await Promise.all(pages.map(page=>page.close().catch(()=>{})));
  await browser.close();
  assertValidBrowserTimingReport(report);
  const manifestPath=path.join(outputDir,'screenshot-manifest.json');
  await writeFile(manifestPath,JSON.stringify(report.screenshots,null,2)+'\n');
  await writeFile(path.join(outputDir,'browser-validation.json'),JSON.stringify(report,null,2)+'\n');
}
console.log(JSON.stringify({status:report.status,screenshots:report.screenshots.length,performance:report.performance,outputDir},null,2));
