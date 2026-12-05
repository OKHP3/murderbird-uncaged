/**
 * Dependency-free Chromium/CDP keyboard regression check. No root app build,
 * publication, package install, LFS, audio or external browser download.
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { readFile, writeFile, mkdtemp, mkdir, rm, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, relative, extname } from 'node:path';
import { pathToFileURL } from 'node:url';

export function argument(name, fallback, argv = process.argv.slice(2)) {
  return argv.find(value => value.startsWith(`--${name}=`))?.slice(name.length + 3) || fallback;
}
export function assertReviewedFix(html) {
  if (!html.includes('id="plate-controls"') || !/stage\.addEventListener\("keydown"/.test(html)) {
    throw new Error('Keyboard review prerequisite absent. Run against the reviewed task-168 branch/patch; this check does not apply or merge it.');
  }
}
export function findBrowser(env = process.env) {
  for (const command of [env.BROWSER_EXECUTABLE, 'chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable'].filter(Boolean)) {
    if (spawnSync(command, ['--version'], { stdio:'ignore' }).status === 0) return command;
  }
  throw new Error('Existing Chromium not found. Set BROWSER_EXECUTABLE; automatic installation is not authorized.');
}

async function run() {
  const publicDir = resolve(argument('public-dir', 'public'));
  const output = resolve(argument('out', '.local/qa/plates-browser'));
  const plates = await realpath(resolve(publicDir, 'plates'));
  assertReviewedFix(await readFile(resolve(plates, 'index.html'), 'utf8'));
  const executable = findBrowser();
  const profile = await mkdtemp(resolve(tmpdir(), 'plates-keyboard-'));
  const report = {
    status:'RUNNING', rendering:'Chromium ANGLE/SwiftShader software WebGL, not physical-device evidence',
    cases:[], errors:[], notes:['No audio playback or perceptual likeness claim. No LFS or build.'],
  };
  let browser, ws, server, number=0;
  const pending = new Map();
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const send=(method,params={})=>new Promise((resolve,reject)=>{
    const id=++number, timer=setTimeout(()=>{pending.delete(id);reject(Error(`CDP timeout: ${method}`));},15000);
    pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}));
  });
  const ev=async expression=>{
    const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const wait=async expression=>{
    for(let i=0;i<100;i++){
      if(await ev('!!document.getElementById("stage")') && await ev(expression))return;
      await delay(100);
    }
    throw Error(`Browser condition timed out: ${expression}`);
  };
  const key=async(name,modifiers=0)=>{
    const code={Tab:9,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40}[name];
    for(const type of ['rawKeyDown','keyUp']){
      await send('Input.dispatchKeyEvent',{type,key:name,code:name,windowsVirtualKeyCode:code,nativeVirtualKeyCode:code,modifiers});
      if(type==='rawKeyDown')await delay(250);
    }
    await delay(180);
  };
  try {
    // Narrow allowlist: only the existing ordinary-Git plate page/images/vendor JS.
    server=createServer(async(req,res)=>{
      try {
        const url=new URL(req.url,'http://local.invalid');
        if(!['GET','HEAD'].includes(req.method)||!url.pathname.startsWith('/plates/'))throw Error();
        const requested=decodeURIComponent(url.pathname.slice('/plates/'.length)) || 'index.html';
        const path=await realpath(resolve(plates,requested));
        if(relative(plates,path).startsWith('..'))throw Error();
        const type={'.html':'text/html','.js':'text/javascript','.png':'image/png','.webp':'image/webp'}[extname(path)];
        if(!type)throw Error();
        const bytes=await readFile(path);
        if(bytes.subarray(0,50).toString().startsWith('version https://git-lfs.github.com/'))throw Error();
        res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(req.method==='HEAD'?undefined:bytes);
      } catch {res.writeHead(404).end('Not available to this check');}
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base=`http://127.0.0.1:${server.address().port}`;
    browser=spawn(executable,['--headless','--no-sandbox','--disable-dev-shm-usage','--use-gl=angle',
      '--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=0',
      `--user-data-dir=${profile}`,'about:blank'],{stdio:['ignore','ignore','pipe']});
    let diagnostics = '', endpoint, launchError;
    browser.on('error', error => { launchError = error; });
    browser.stderr.on('data', chunk => {
      diagnostics = (diagnostics + chunk).slice(-4000);
      const match = diagnostics.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) endpoint = new URL(match[1]);
    });
    // Full Chrome also advertises its port in the isolated profile when the launcher suppresses stderr.
    const deadline = Date.now() + 45000;
    while (!endpoint && Date.now() < deadline) {
      if (launchError) throw launchError;
      if (browser.exitCode !== null || browser.signalCode) break;
      const address = await readFile(resolve(profile, 'DevToolsActivePort'), 'utf8').catch(() => '');
      const port = Number(address.split('\n')[0]);
      if (port > 0 && port <= 65535) endpoint = new URL(`http://127.0.0.1:${port}`);
      else await delay(100);
    }
    if (!endpoint) throw Error(`Chromium did not expose a debugging endpoint (${executable}). ${diagnostics.slice(-1500)}`);
    const target=await(await fetch(`http://${endpoint.host}/json/new?about:blank`,{method:'PUT'})).json();
    ws=new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
    ws.onmessage=({data})=>{
      const m=JSON.parse(data);
      if(m.id){const p=pending.get(m.id);if(!p)return;clearTimeout(p.timer);pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);}
      if(m.method==='Runtime.exceptionThrown')report.errors.push(m.params.exceptionDetails.text);
      if(m.method==='Runtime.consoleAPICalled' && m.params.type==='error' && process.argv.includes('--renderer-check')){
        const message=m.params.args.map(arg=>arg.value ?? arg.description).join(' ');
        if (/shader error|VALIDATE_STATUS|error.*(?:vertex|fragment) shader/i.test(message)) report.errors.push(message);
      }
    };
    await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
    await send('Emulation.setFocusEmulationEnabled',{enabled:true});
    await send('Network.setCacheDisabled',{cacheDisabled:true});
    await send('Network.setBlockedURLs',{urls:['*://fonts.googleapis.com/*','*://fonts.gstatic.com/*']});
    report.browser=await send('Browser.getVersion');
    if (process.argv.includes('--renderer-check')) {
      const {checkRenderer} = await import('./check-plates-renderer.mjs');
      await checkRenderer({base, send, ev, wait, key, report});
      report.status='PASS';
      console.log('PASS: four rendered plates, depth survey, keyboard focus, and two still-image recovery cases.');
      return;
    }
    // Calibrate native scrolling without using script scrolling as substitute evidence.
    await send('Page.navigate',{url:'data:text/html,<div id="stage" tabindex="0" style="height:100px;overflow:auto"><div style="height:1000px">Native control</div></div>'});
    await send('Page.bringToFront');await wait('!!document.getElementById("stage")');
    await ev('stage.focus()');await key('ArrowDown');await delay(400);
    assert.ok(await ev('stage.scrollTop>0'),'independent native arrow-scroll control');
    report.nativeControlPassed=true;
    // Pause rendering only after readiness; native input/scrolling still run.
    await send('Page.addScriptToEvaluateOnNewDocument',{source:`
      const raf=window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame=fn=>raf(t=>{if(!window.qaPauseFrames)fn(t)});
    `});
    for(const fallback of [false,true]){
      let override;
      if(fallback)override=(await send('Page.addScriptToEvaluateOnNewDocument',{source:`
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:get.call(this,t,...a)};
      `})).identifier;
      // Short viewports exercise real overflow without depending on downloaded fonts.
      for(const [width,height] of [[1280,640],[320,640],[390,700],[844,390]]){
        await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
        await send('Page.navigate',{url:`${base}/plates/?check=${width}-${fallback}#advanced`});
        await send('Page.bringToFront');
        if(fallback)await wait(`getComputedStyle(document.getElementById('fallback')).display==='grid'`);
        else await wait(`!!window.__isReady && __isReady('advanced')`);
        await ev('window.qaPauseFrames=true');
        if(!fallback){
          await key('Tab');assert.equal(await ev('document.activeElement.id'),'stage');
          await ev(`window.keyLog=[];window.addEventListener('keydown',e=>keyLog.push({key:e.key,prevented:e.defaultPrevented}));`);
          await key('ArrowRight');assert.equal(await ev('keyLog.at(-1).prevented'),true);
          await key('Tab',8);assert.notEqual(await ev('document.activeElement.id'),'stage');
          await key('Tab');assert.equal(await ev('document.activeElement.id'),'stage');
        }else assert.equal(await ev('stage.tabIndex'),-1,'fallback must skip inactive viewer');
        await key('Tab');assert.equal(await ev('document.activeElement.id'),'placard');
        await ev('placard.scrollTop=0');await key('ArrowDown');await key('ArrowDown');await delay(400);
        const scroll=await ev('({top:placard.scrollTop,max:placard.scrollHeight-placard.clientHeight,focused:document.activeElement.id,documentFocused:document.hasFocus()})');
        assert.ok(scroll.max>0,`Notes must overflow for this case: ${JSON.stringify(scroll)}`);
        assert.ok(scroll.top>0,`Native arrows must scroll notes: ${JSON.stringify(scroll)}`);
        if(!fallback){
          assert.equal(await ev('keyLog.at(-1).prevented'),false);
          await key('Tab',8);assert.equal(await ev('document.activeElement.id'),'stage');
          // Follow the earlier passing protocol: measure native scrolling first,
          // modifiers last, and navigate afresh before the next case. This order
          // alone has not resolved the portable-runner discrepancy; see receipt.
          for(const modifiers of [1,2,4,8]){
            await key('ArrowDown',modifiers);
            assert.equal(await ev('keyLog.at(-1).prevented'),false,'modified arrow must retain native behavior');
          }
        }
        assert.equal(await ev('document.documentElement.scrollWidth>innerWidth'),false);
        report.cases.push({fallback,width,height,nativeNotesScrollTop:scroll.top,notesOverflow:scroll.max,focusExit:true,modifiersPreserved:!fallback});
      }
      if(override)await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:override});
    }
    assert.deepEqual(report.errors,[]);
    report.status='PASS';
    console.log(`PASS: ${report.cases.length} keyboard/fallback browser cases; native scrolling measured.`);
  } catch(error) {
    report.status='FAIL';report.failure=error.message;throw error;
  } finally {
    await mkdir(output,{recursive:true});
    await writeFile(resolve(output,'report.json'),JSON.stringify(report,null,2));
    ws?.close();
    browser?.kill('SIGTERM');
    if(server)await new Promise(resolve=>server.close(resolve));
    for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('Browser check closed.'));}
    await rm(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
}
if(import.meta.url===pathToFileURL(process.argv[1] || '').href) {
  await run().catch(error=>{console.error(error.message);process.exitCode=1;});
}
