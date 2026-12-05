import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { refresh } from './update.mjs';

const sha = 'a'.repeat(64);
const ffmpeg = 'compressed source fixture';
const rows = [
  { name: 'Blender', kind: 'git-tags', source: 'blender-feed', current: '5.2.1' },
  { name: 'FFmpeg / ffprobe', kind: 'ffmpeg', source: 'ffmpeg-feed', current: '6.1.6' },
  { name: 'ImageMagick', kind: 'github', source: 'magick-feed', current: 'unknown' },
];
const prior = {
  blender: { version: '5.2.1' }, ffmpeg: { version: '6.1.6' }, imagemagick: { version: '7.1.2-9' },
};

async function fixture(url) {
  if (url === 'blender-feed') return Response.json([{ name: 'v5.5.0-rc1' }, { name: 'v5.3.0' }]);
  if (url === 'ffmpeg-feed') return new Response('https://ffmpeg.org/releases/ffmpeg-9.1.tar.xz');
  if (url === 'magick-feed') return Response.json({ tag_name: '7.1.2-36' });
  if (url.endsWith('.sha256')) return new Response(sha + '  blender-5.3.0-linux-x64.tar.xz');
  if (url.endsWith('/releases/ffmpeg-9.1.tar.xz')) return new Response(ffmpeg);
  if (url.endsWith('/tags/7.1.2-36')) return Response.json({ assets: [{
    name: 'ImageMagick-7.1.2-36-portable-Q16-HDRI-linux-x64.tar.xz',
    browser_download_url: 'https://github.com/ImageMagick/test', digest: 'sha256:' + sha,
  }] });
  throw new Error('unexpected URL ' + url);
}

test('selects stable release assets, hashes and numeric patch suffixes', async () => {
  const versions = await refresh(rows, prior, fixture);
  assert.equal(versions.blender.version, '5.3.0');
  assert.equal(versions.blender.sha256, sha);
  assert.equal(versions.imagemagick.version, '7.1.2-36');
  assert.equal(versions.ffmpeg.sha256, createHash('sha256').update(ffmpeg).digest('hex'));
  assert.deepEqual(await refresh(rows, versions, fixture), versions);
});

test('rejects regressions, repacked releases and missing official checksums', async () => {
  await assert.rejects(refresh(rows, { ...prior, blender: { version: '5.4.0' } }, fixture), /regressed/);
  await assert.rejects(refresh(rows, { ...prior, blender: { version: '5.3.0', sha256: '0'.repeat(64) } }, fixture), /changed/);
  await assert.rejects(refresh(rows, prior, url => url.endsWith('.sha256') ? new Response('') : fixture(url)), /SHA-256/);
});
