/**
 * Verify that visible era controls update the rendered foot and toe geometry.
 * Playwright is supplied by the caller and is not an application dependency:
 * node scripts/verify-runtime-foot-era-visibility.mjs /absolute/path/to/playwright/index.mjs
 */
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

if (!process.argv[2]) throw new Error('Pass the existing Playwright entry module as argv[2].');
const { chromium } = await import(pathToFileURL(process.argv[2]).href);
const base = process.env.UNCAGED_DEV_URL || 'http://127.0.0.1:5000/';
if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) {
  throw new Error('Runtime foot-era verification may only use a loopback preview.');
}

const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: process.env.UNCAGED_SOFTWARE_GL === '1'
    ? ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : [],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const eras = ['maker', 'mechanic', 'builder'];
const evidence = [];

function verifySide(era, side, renderedEra, state) {
  assert.equal(
    renderedEra,
    era,
    `${era} ${side} foot/toe: rendered model is still in ${renderedEra ?? 'an unknown era'} after selecting ${era}.`,
  );
  for (const part of ['foot', 'toes']) {
    const group = state?.[part];
    assert.equal(group?.visible, true, `${era} ${side} ${part}: group is not effectively visible.`);
    assert(
      Number.isInteger(group?.renderedMeshCount) && group.renderedMeshCount > 0,
      `${era} ${side} ${part}: no visible rendered mesh was found.`,
    );
  }
}

try {
  await page.goto(base);
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 });
  await page.waitForFunction(() => typeof window.__uncaged?.metrics === 'function', undefined, { timeout: 10000 });
  const initial = await page.evaluate(() => window.__uncaged.metrics());
  assert.equal(initial.kind, 'webgl', '3D model is unavailable; illustrated fallback cannot prove rendered mesh visibility.');

  for (const era of eras) {
    await page.locator(`.era-picker [data-era="${era}"]`).click();
    try {
      await page.waitForFunction(target => {
        const selected = document.querySelector(`.era-picker [data-era="${target}"]`);
        const snapshot = window.__uncaged?.getSnapshot?.();
        return selected?.getAttribute('aria-pressed') === 'true'
          && document.querySelector('#era-transition')?.hidden === true
          && snapshot?.era === target
          && !snapshot.pendingEra;
      }, era, { timeout: 15000 });
    } catch (error) {
      throw new Error(`${era} left foot/toe: visible era control did not finish selecting the era (${error.message}).`);
    }

    const metrics = await page.evaluate(() => window.__uncaged.metrics());
    assert.equal(metrics.kind, 'webgl', `${era} left foot/toe: rendered WebGL model became unavailable.`);
    const renderedEra = metrics.exterior?.currentEra;
    const sides = metrics.footToeVisibility;
    for (const side of ['left', 'right']) {
      verifySide(era, side, renderedEra, sides?.[side]);
      evidence.push({
        era,
        side,
        renderedEra,
        footMeshCount: sides[side].foot.renderedMeshCount,
        toeMeshCount: sides[side].toes.renderedMeshCount,
      });
    }
  }

  console.log(JSON.stringify({ status: 'PASS', url: base, evidence }, null, 2));
} finally {
  await browser.close();
}
