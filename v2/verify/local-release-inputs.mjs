// Verify locally present release inputs; never downloads or substitutes LFS assets.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { baselineRevision } from './preflight-preservation.mjs';

export const gitBytes = (root, ...args) =>
  execFileSync('git', args, { cwd: root, maxBuffer: 8_000_000, stdio: ['ignore', 'pipe', 'pipe'] });

export async function verifyInput(root, pin) {
  assert(!pin.path.startsWith('/') && !pin.path.split('/').includes('..'), `Unsafe release input: ${pin.path}`);
  const path = resolve(root, pin.path);
  assert.equal((await stat(path)).size, pin.bytes, `Unavailable or wrong length: ${pin.path}`);
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  assert.equal(hash.digest('hex'), pin.sha256, `Wrong release input hash: ${pin.path}`);
}

export async function verifyLocalReleaseInputs(root = '.') {
  const verified = [], unavailable = [];
  try {
    const pins = new Map();
    for (const revision of [baselineRevision, 'HEAD']) {
      for (const path of ['media/cg-publication.json', 'media/production-v37.json',
        'records/story-media-publication-2026-09-27.json']) {
        const manifest = JSON.parse(revision === 'HEAD'
          ? await readFile(resolve(root, path))
          : gitBytes(root, 'show', `${revision}:${path}`));
        for (const asset of manifest.assets) {
          const pin = { path: asset.source || asset.path, bytes: asset.bytes, sha256: asset.sha256 };
          pins.set(JSON.stringify(pin), pin);
        }
      }
      const publicPaths = gitBytes(root, 'ls-tree', '-r', '--name-only', '-z', revision, 'public')
        .toString().split('\0').filter(Boolean);
      for (const path of publicPaths) {
        const blobSize = Number(gitBytes(root, 'cat-file', '-s', `${revision}:${path}`).toString());
        if (blobSize > 1024) continue;
        const blob = gitBytes(root, 'show', `${revision}:${path}`).toString();
        if (!blob.startsWith('version https://git-lfs.github.com/spec/v1\n')) continue;
        const match = blob.match(/oid sha256:([a-f0-9]{64})\nsize (\d+)/);
        assert(match, `Malformed LFS pointer: ${path}`);
        const pin = { path, bytes: Number(match[2]), sha256: match[1] };
        pins.set(JSON.stringify(pin), pin);
      }
    }
    for (const pin of pins.values()) {
      try { await verifyInput(root, pin); verified.push(pin); }
      catch (error) { unavailable.push({ ...pin, error: error.message }); }
    }
  } catch (error) { unavailable.push({ error: error.message }); }
  return {
    status: unavailable.length ? 'BLOCKED' : 'READY',
    verified,
    unavailable,
    baselineRevision,
    reconstruction: 'NOT RUN',
  };
}
