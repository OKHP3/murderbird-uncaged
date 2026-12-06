import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';
import { checkReviewPackage } from '../scripts/check-review-package.mjs';

export const pin = (name, bytes) => ({
  path: name, bytes: bytes.length,
  sha256: createHash('sha256').update(bytes).digest('hex'),
});
export const json = value => Buffer.from(JSON.stringify(value));
export const script = new URL('../scripts/check-review-package.mjs', import.meta.url);

export function blocked(result, code, name) {
  assert.equal(result.packageReady, false);
  assert.equal(result.candidateReadyClaimAllowed, false);
  assert.ok(result.blockers.some(item => item.code === code && (!name || item.path === name)),
    JSON.stringify(result.blockers));
}

// Tiny real ZIPs generated in memory: no binary assets, dependencies or models.
// Entry options deliberately allow malformed fixtures for refusal tests.
export function zip(entries) {
  const locals = [];
  const central = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name);
    const data = Buffer.from(entry.data ?? '');
    const method = entry.method ?? 0;
    const packed = method === 8 ? deflateRawSync(data) : data;
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(entry.flags ?? 0, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt32LE(entry.crc ?? crc32(data), 14);
    local.writeUInt32LE(packed.length, 18);
    local.writeUInt32LE(entry.size ?? data.length, 22);
    local.writeUInt16LE(name.length, 26);
    const directory = Buffer.alloc(46);
    directory.writeUInt32LE(0x02014b50);
    directory.writeUInt16LE(0x0314, 4);
    local.copy(directory, 6, 4, 28);
    directory.writeUInt32LE(((entry.mode ?? 0o100644) * 65536) >>> 0, 38);
    directory.writeUInt32LE(offset, 42);
    locals.push(local, name, packed);
    central.push(directory, name);
    offset += local.length + name.length + packed.length;
  }
  const index = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(index.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, index, end]);
}

export async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'review-package-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = [];
  const entries = [];
  for (const [name, kind, text] of [
    ['model.glb', 'runtime-glb', 'glTF fixture'],
    ['model.blend', 'portable-native', 'BLENDER fixture'],
    ['review.png', 'comparison-sheet', 'sheet fixture'],
  ]) {
    const data = Buffer.from(text);
    await writeFile(path.join(root, name), data);
    files.push({ ...pin(name, data), kind });
    entries.push({ name, data });
  }
  const inventory = json({ schemaVersion: 1, files });
  await writeFile(path.join(root, 'inventory.json'), inventory);
  const manifest = {
    schemaVersion: 1, status: 'ADMINISTRATIVELY_CLOSED',
    delivery: { id: 'fixture-original', kind: 'original' },
    inventory: pin('inventory.json', inventory),
    transferInventory: { originals: [] },
  };
  const history = { schemaVersion: 1, deliveries: [] };
  async function saveZip(next = entries, name = 'package.zip', members = files.map(f => f.path)) {
    const bytes = Buffer.isBuffer(next) ? next : zip(next);
    await writeFile(path.join(root, name), bytes);
    const archive = { ...pin(name, bytes), members };
    const index = manifest.transferInventory.originals.findIndex(a => a.path === name);
    if (index === -1) manifest.transferInventory.originals.push(archive);
    else manifest.transferInventory.originals[index] = archive;
    return archive;
  }
  await saveZip();
  return {
    root, manifest, history, files, entries, saveZip,
    check: () => checkReviewPackage({ root, manifest, history }),
    async saveInventory() {
      const bytes = json({ schemaVersion: 1, files });
      await writeFile(path.join(root, 'inventory.json'), bytes);
      manifest.inventory = pin('inventory.json', bytes);
    },
    async cliInputs() {
      const manifestPath = path.join(root, 'manifest.json');
      const historyPath = path.join(root, 'history.json');
      await writeFile(manifestPath, json(manifest));
      await writeFile(historyPath, json(history));
      return [script.pathname, root, manifestPath, historyPath];
    },
    async rebuild() {
      for (let i = 0; i < files.length; i++) {
        const data = Buffer.from(`rebuilt fixture: ${files[i].path}`);
        await writeFile(path.join(root, files[i].path), data);
        Object.assign(files[i], pin(files[i].path, data));
        entries[i].data = data;
      }
      await saveZip();
      await this.saveInventory();
    },
  };
}
