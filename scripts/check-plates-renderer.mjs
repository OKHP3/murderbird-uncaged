import assert from 'node:assert/strict';

// Run inside a real browser frame, before the WebGL drawing buffer can be cleared.
function sampleFrame() {
  return new Promise(resolve => requestAnimationFrame(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 16;
    const context = canvas.getContext('2d');
    const display = document.getElementById('gl');
    context.drawImage(display, 0, 0, 16, 16);
    const rgba = context.getImageData(0, 0, 16, 16).data;
    resolve(Array.from(rgba).filter((_, index) => index % 4 !== 3));
  }));
}

export async function checkRenderer({base, send, ev, wait, key, report}) {
  await send('Emulation.setDeviceMetricsOverride', {width: 640, height: 480, deviceScaleFactor: 1, mobile: false});
  await send('Page.navigate', {url: base + '/plates/#canon'});
  await wait("window.__isReady?.('canon')");
  const sample = () => ev('(' + sampleFrame.toString() + ')()');
  const difference = (a, b) => a.reduce((sum, channel, i) => sum + Math.abs(channel - b[i]), 0) / a.length;
  const frames = [];
  assert.equal(await ev("document.getElementById('theme').paused"), true, 'theme starts paused');
  for (const era of ['canon', 'maker', 'mechanic', 'advanced']) {
    await ev(`document.querySelector('[data-scene="${era}"]').click()`);
    await wait(`window.__isReady?.('${era}')`);
    await ev('window.__setView(0, 0)');
    const frame = await sample();
    assert.ok(new Set(frame).size > 20, `${era} must draw textured geometry`);
    for (const earlier of frames) assert.ok(difference(earlier, frame) > 3, `${era} must have its own image`);
    frames.push(frame);
    report.cases.push({era, distinctChannelValues: new Set(frame).size});
  }
  const point = await ev(`(() => {
    const box = document.getElementById('stage').getBoundingClientRect();
    return {x: box.left + box.width / 2, y: box.top + box.height / 2};
  })()`);
  await send('Input.dispatchMouseEvent', {type: 'mousePressed', ...point, button: 'left', clickCount: 1});
  assert.equal(await ev("document.getElementById('stage').classList.contains('dragging')"), true);
  await send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: point.x + 35, y: point.y, buttons: 1});
  await send('Input.dispatchMouseEvent', {type: 'mouseReleased', x: point.x + 35, y: point.y, button: 'left', clickCount: 1});
  assert.equal(await ev("document.getElementById('stage').classList.contains('dragging')"), false);
  await ev('window.__setView(0, 0)');
  await ev("document.getElementById('depthBtn').click()");
  const survey = await sample();
  assert.ok(difference(frames.at(-1), survey) > 1, 'depth survey must change rendered pixels');
  await ev(`document.getElementById('stage').focus();
    window.addEventListener('keydown', e => window.qaPrevented = e.defaultPrevented, {once: true});`);
  await key('ArrowLeft');
  assert.equal(await ev('window.qaPrevented'), true);
  await key('Tab');
  assert.equal(await ev('document.activeElement.id'), 'placard');

  // Both a missing renderer and a disabled WebGL context must leave still-image navigation usable.
  for (const reason of ['missing-module', 'webgl-off']) {
    if (reason === 'missing-module') {
      await send('Network.setBlockedURLs', {urls: ['*/vendor/three.module.js', '*://fonts.googleapis.com/*', '*://fonts.gstatic.com/*']});
    } else {
      await send('Network.setBlockedURLs', {urls: ['*://fonts.googleapis.com/*', '*://fonts.gstatic.com/*']});
      await send('Page.addScriptToEvaluateOnNewDocument', {source: `
        const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return /webgl/.test(type) ? null : get.call(this, type, ...args);
        };`});
    }
    await send('Page.navigate', {url: base + '/plates/?fallback=' + reason + '#canon'});
    await wait("getComputedStyle(document.getElementById('fallback')).display === 'grid'");
    await ev("document.querySelector('[data-scene=maker]').click()");
    await wait("document.getElementById('still-front').currentSrc.endsWith('/img/maker-front.webp') && document.getElementById('still-front').naturalWidth > 0 && location.hash === '#maker'");
    assert.equal(await ev("document.getElementById('depthBtn').disabled"), true);
    assert.equal(await ev("document.getElementById('stage').tabIndex"), -1);
    report.cases.push({stillMode: reason});
  }
  assert.deepEqual(report.errors, []);
}
