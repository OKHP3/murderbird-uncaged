import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { checkReleases } from '../../scripts/check-technology-versions.mjs';

const manifest = new URL('./versions.json', import.meta.url);
const names = { blender: 'Blender', ffmpeg: 'FFmpeg / ffprobe', imagemagick: 'ImageMagick' };

async function get(url) {
  const headers = { 'User-Agent': 'murderbird-production-tools' };
  if (new URL(url).origin === 'https://api.github.com' && process.env.GITHUB_TOKEN) {
    headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
  }
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(url + ': HTTP ' + response.status);
  return response;
}

async function artifact(tool, version, get) {
  if (tool === 'blender') {
    const series = version.split('.').slice(0, 2).join('.');
    const base = 'https://download.blender.org/release/Blender' + series + '/blender-' + version;
    const name = 'blender-' + version + '-linux-x64.tar.xz';
    const sums = await (await get(base + '.sha256')).text();
    const sha256 = sums.split(/\r?\n/).map(line => line.trim().split(/\s+/))
      .find(([, file]) => file === name)?.[0];
    return { version, url: base + '-linux-x64.tar.xz', sha256 };
  }
  if (tool === 'imagemagick') {
    const api = 'https://api.github.com/repos/ImageMagick/ImageMagick/releases/tags/';
    const release = await (await get(api + version)).json();
    const name = 'ImageMagick-' + version + '-portable-Q16-HDRI-linux-x64.tar.xz';
    const asset = release.assets.find(entry => entry.name === name);
    if (!asset || release.prerelease || release.draft) throw new Error('Missing stable ' + name);
    return { version, url: asset.browser_download_url, sha256: asset.digest?.replace(/^sha256:/, '') };
  }
  const url = 'https://ffmpeg.org/releases/ffmpeg-' + version + '.tar.xz';
  const bytes = new Uint8Array(await (await get(url)).arrayBuffer());
  return { version, url, sha256: createHash('sha256').update(bytes).digest('hex') };
}

export async function refresh(inventory, prior, fetchResponse = get) {
  const next = {};
  for (const [tool, name] of Object.entries(names)) {
    const source = inventory.find(row => row.name === name);
    if (!source) throw new Error('Missing release source for ' + name);
    const [row] = await checkReleases([source], async url => (await fetchResponse(url)).text());
    const version = row.latest.replace(/^v/, '');
    if (!/^\d+\.\d+(?:\.\d+)?(?:-\d+)?$/.test(version)) {
      throw new Error(name + ': ' + row.status);
    }
    const current = prior[tool];
    if (version.localeCompare(current.version, 'en', { numeric: true }) < 0) {
      throw new Error(name + ': upstream version regressed to ' + version);
    }
    const lock = await artifact(tool, version, fetchResponse);
    if (!/^[a-f0-9]{64}$/.test(lock.sha256 ?? '')) throw new Error(name + ': missing SHA-256');
    if (version === current.version && current.sha256 !== lock.sha256) {
      throw new Error(name + ': release bytes changed at version ' + version);
    }
    next[tool] = lock;
  }
  return next;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const inventory = JSON.parse(await readFile(new URL('../../records/technology-tools.json', import.meta.url)));
  const prior = JSON.parse(await readFile(manifest));
  const next = await refresh(inventory, prior);
  const content = JSON.stringify(next, null, 2) + '\n';
  if (content !== await readFile(manifest, 'utf8')) {
    const pending = new URL('./versions.' + process.pid + '.tmp', import.meta.url);
    await writeFile(pending, content);
    await rename(pending, manifest);
  }
  console.log(Object.entries(next).map(([name, entry]) => name + ' ' + entry.version).join(', '));
}
