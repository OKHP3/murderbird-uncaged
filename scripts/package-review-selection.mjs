import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { mkdir, open, realpath, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkReviewPackage } from './check-review-package.mjs';

// Deliberately smaller than the checker: this producer is for small/local
// selections, not real-era recovery, remote transfers or Blender validation.
const maxFileBytes = 64 * 1024 * 1024;
const maxTotalBytes = 128 * 1024 * 1024;
const maxMetadataBytes = 2 * 1024 * 1024;
const evidenceNames = [
  'inventory.json', 'manifest.json', 'history-before.json',
  'history.json', 'delivery-record.json',
];
const encode = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const pin = (name, bytes) => ({
  path: name, bytes: bytes.length,
  sha256: createHash('sha256').update(bytes).digest('hex'),
});
const requireThat = (condition, message) => {
  if (!condition) throw new Error(message);
};
const safePath = name => typeof name === 'string' && name.length > 0
  && !/[\0:\\]/.test(name) && !path.isAbsolute(name)
  && name.split('/').every(part => part && part !== '.' && part !== '..');

async function readBounded(filename, limit) {
  // Opening a FIFO in blocking mode would hang before the regular-file check.
  const handle = await open(filename, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const info = await handle.stat();
    requireThat(info.isFile() && info.size > 0 && info.size <= limit,
      'Input must be a nonempty regular file within the producer size limit.');
    // Bound the read itself as well as stat, including concurrent growth.
    const bytes = Buffer.alloc(info.size + 1);
    let length = 0;
    while (length < bytes.length) {
      const next = await handle.read(bytes, length, bytes.length - length, null);
      if (!next.bytesRead) break;
      length += next.bytesRead;
    }
    requireThat(length === info.size, 'Input changed size while being copied.');
    return bytes.subarray(0, length);
  } finally {
    await handle.close();
  }
}

const zipProgram = `
import json, pathlib, sys, zipfile
root = pathlib.Path(sys.argv[1])
for archive in json.load(sys.stdin):
    with zipfile.ZipFile(root / archive["path"], "x", compression=zipfile.ZIP_STORED) as z:
        for member in archive["members"]:
            info = zipfile.ZipInfo(member, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, (root / member).read_bytes())
`;

export async function packageReviewSelection({ source, selectionPath, historyPath, output }) {
  const [selectionBytes, historyBytes, base] = await Promise.all([
    readBounded(selectionPath, maxMetadataBytes),
    readBounded(historyPath, maxMetadataBytes),
    realpath(source),
  ]);
  const selection = JSON.parse(selectionBytes);
  const history = JSON.parse(historyBytes);
  requireThat(selection?.schemaVersion === 1, 'Selection schemaVersion must be 1.');
  requireThat(history?.schemaVersion === 1 && Array.isArray(history.deliveries),
    'A separate schemaVersion 1 delivery history is required.');
  const delivery = selection.delivery;
  requireThat(typeof delivery?.id === 'string' && delivery.id.trim().length > 0,
    'A new nonblank string delivery ID is required.');
  requireThat(!history.deliveries.some(entry => entry?.id === delivery.id),
    'Delivery ID already exists; use a new identity and preserve prior history.');
  requireThat(['original', 'rebuild'].includes(delivery.kind), 'Delivery kind must be original or rebuild.');
  requireThat(Array.isArray(selection.files) && selection.files.length > 0
    && selection.files.length <= 1000, 'Select between 1 and 1000 files.');
  requireThat(Array.isArray(selection.archives) && selection.archives.length > 0
    && selection.archives.length <= 1000, 'At least one explicit ZIP assignment is required.');

  const names = [...evidenceNames];
  for (const file of selection.files) {
    requireThat(safePath(file?.path) && typeof file.kind === 'string' && file.kind.trim(),
      'Every selected file needs a safe relative path and a nonblank kind.');
    names.push(file.path);
  }
  const selected = new Set(selection.files.map(file => file.path));
  const assigned = new Set();
  for (const archive of selection.archives) {
    requireThat(safePath(archive?.path) && archive.path.endsWith('.zip'),
      'Every archive needs a safe relative .zip path.');
    names.push(archive.path);
    requireThat(Array.isArray(archive.members) && archive.members.length > 0,
      'Every archive needs explicit selected members.');
    for (const member of archive.members) {
      requireThat(selected.has(member) && !assigned.has(member),
        'Archive members must assign selected files exactly once.');
      assigned.add(member);
    }
  }
  requireThat(assigned.size === selected.size, 'Every selected file must be assigned to a ZIP.');
  requireThat(new Set(names).size === names.length
    && !names.some(name => names.some(other => name !== other && other.startsWith(name + '/'))),
  'Selected files, ZIPs and evidence paths must not collide.');

  // Nonrecursive exclusive creation refuses existing directories and symlinks.
  // A failed run leaves diagnostics/partial output here; it never alters input.
  await mkdir(output);
  const root = await realpath(output);
  async function save(name, bytes) {
    await mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await writeFile(path.join(root, name), bytes, { flag: 'wx' });
  }
  function metadataBytes(value) {
    const bytes = encode(value);
    requireThat(bytes.length <= maxMetadataBytes, 'Generated metadata exceeds 2 MiB.');
    return bytes;
  }
  async function saveJson(name, value) {
    const bytes = metadataBytes(value);
    await save(name, bytes);
    return bytes;
  }

  await save('history-before.json', historyBytes);
  const files = [];
  let total = 0;
  for (const file of selection.files) {
    const target = await realpath(path.join(base, file.path));
    requireThat(target.startsWith(base + path.sep), 'Selected file escapes the source root.');
    requireThat(target !== root && !target.startsWith(root + path.sep),
      'Selected source files must be outside the new output directory.');
    const bytes = await readBounded(target, maxFileBytes);
    total += bytes.length;
    requireThat(total <= maxTotalBytes, 'Selection exceeds the 128 MiB producer limit.');
    await save(file.path, bytes);
    files.push({ ...pin(file.path, bytes), kind: file.kind });
  }
  for (const archive of selection.archives) {
    await mkdir(path.dirname(path.join(root, archive.path)), { recursive: true });
  }
  const zip = spawnSync('python3', ['-c', zipProgram, root], {
    input: JSON.stringify(selection.archives), encoding: 'utf8',
    timeout: 120000, maxBuffer: 65536,
  });
  requireThat(!zip.error && zip.status === 0, 'ZIP creation failed; Python 3 is required (120-second limit).');
  const archives = [];
  for (const archive of selection.archives) {
    const bytes = await readBounded(path.join(root, archive.path), maxTotalBytes + maxMetadataBytes);
    archives.push({ ...pin(archive.path, bytes), members: [...archive.members] });
  }
  const inventoryBytes = await saveJson('inventory.json', { schemaVersion: 1, files });
  const manifest = {
    schemaVersion: 1, status: 'OPEN', delivery,
    inventory: pin('inventory.json', inventoryBytes),
    transferInventory: { originals: archives },
  };
  await saveJson('manifest.json', manifest);
  const checked = await checkReviewPackage({ root, manifest, history, verifyMembers: true });
  if (!checked.packageReady || !checked.candidateReadyClaimAllowed) {
    return { status: 'blocked', ...checked };
  }
  const record = {
    ...delivery,
    files: [...files, ...archives].map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 })),
  };
  const nextHistory = { ...history, deliveries: [...history.deliveries, record] };
  // Gate the appended ledger too, before publishing either new history file.
  const finalCheck = await checkReviewPackage({ root, manifest, history: nextHistory, verifyMembers: true });
  if (!finalCheck.packageReady || !finalCheck.candidateReadyClaimAllowed) {
    return { status: 'blocked', ...finalCheck };
  }
  const recordBytes = metadataBytes(record);
  const historyOutput = metadataBytes(nextHistory);
  await save('history.json', historyOutput);
  await save('delivery-record.json', recordBytes);
  return { status: 'binary-package-ready', ...finalCheck, output: root };
}

async function main() {
  try {
    const [source, selectionPath, historyPath, output] = process.argv.slice(2);
    requireThat(process.argv.length === 6, 'Usage: node scripts/package-review-selection.mjs SOURCE SELECTION.json HISTORY.json NEW_OUTPUT');
    const result = await packageReviewSelection({ source, selectionPath, historyPath, output });
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.status === 'binary-package-ready' ? 0 : 1;
  } catch (error) {
    console.log(JSON.stringify({
      status: 'blocked', packageReady: false, candidateReadyClaimAllowed: false,
      blockers: [{ code: 'PACKAGING_FAILED', detail: error.message }],
    }, null, 2));
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
