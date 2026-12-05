import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, rm, symlink, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';
import { preview } from 'vite';

const current = import.meta.dirname;
const study = join(current, '..');
const [mode, ...names] = process.argv.slice(2);
const browsers = { chromium, firefox, webkit };
assert.ok(['build', 'test'].includes(mode), 'Use npm run build or npm test.');

assert.ok(names.every(name => mode === 'test' && Object.hasOwn(browsers, name)),
  'Choose a Playwright engine: chromium, firefox or webkit.');

// build.py writes its manifest and outputs next to its sources. Give each run
// its own inputs and the current npm lock, including on Windows (junction).
async function build(stage) {
  for (const name of ['assets', 'src', 'index.html', 'build.py', 'vite.config.mjs',
    'LICENSE', 'NOTICE.md', 'third-party.txt']) {
    await cp(join(study, name), join(stage, name), { recursive: true });
  }
  const modules = join(stage, 'node_modules');
  await symlink(join(current, 'node_modules'), modules, 'junction');
  try {
    execFileSync('python3', ['build.py'], { cwd: stage, stdio: 'inherit' });
  } finally {
    await unlink(modules);
  }
}

async function checkPage(browser, url, fullModel) {
  const portable = url.startsWith('file:');
  const context = await browser.newContext({ reducedMotion: 'reduce', offline: portable });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
    });
    page.on('request', request => {
      if (portable && /^https?:/.test(request.url())) errors.push(request.url());
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.murderBirdStudy);
    for (const era of ['maker', 'mechanic', 'advanced']) {
      await page.locator('[data-era="' + era + '"]').click();
      assert.equal(await page.evaluate(() => window.murderBirdStudy.snapshot().era), era);
    }
    if (fullModel) {
      await page.getByRole('button', { name: 'Enter 3D exhibit' }).click();
      await page.waitForFunction(() => window.murderBirdStudy.snapshot().detail === 'full',
        null, { timeout: 90000 });
      const state = await page.evaluate(() => window.murderBirdStudy.snapshot());
      assert.ok(state.ready);
      assert.equal(state.modelDigest, '20632ff6116f93827bc814d53301749dec1ef035165749db2d819bb89edcd41c');
    }
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function smoke(stage) {
  const server = await preview({
    root: stage, configFile: false, build: { outDir: 'web' },
    preview: { host: '127.0.0.1', port: 0 },
  });
  try {
    const hosted = 'http://127.0.0.1:' + server.httpServer.address().port;
    const portable = pathToFileURL(join(stage, 'MurderBird-Three-Eras.html')).href;
    for (const name of names.length ? names : Object.keys(browsers)) {
      const fullModel = name === 'chromium';
      const browser = await browsers[name].launch({
        executablePath: process.env['MB_QA_' + name.toUpperCase() + '_PATH'],
        args: fullModel ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [],
      });
      try {
        await checkPage(browser, hosted, fullModel);
        await checkPage(browser, portable, fullModel);
        console.log(name, browser.version(), 'passed hosted and offline checks');
      } finally {
        await browser.close();
      }
    }
  } finally {
    await server.close();
  }
}

const stage = await mkdtemp(join(tmpdir(), 'murderbird-three-eras-'));
let keep = false;
try {
  await build(stage);
  if (mode === 'test') {
    await smoke(stage);
  } else {
    keep = true;
    console.log('Built study in', stage);
  }
} finally {
  if (!keep) await rm(stage, { recursive: true, force: true });
}
