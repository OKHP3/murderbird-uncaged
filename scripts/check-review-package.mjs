import { createHash } from 'node:crypto';
import { readFile, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const requiredKinds = ['runtime-glb', 'portable-native', 'comparison-sheet'];

function isPackagePath(name) {
  return typeof name === 'string' && !name.includes('\0')
    && !path.isAbsolute(name) && !name.includes('\\')
    && name.split('/').every(part => part && part !== '.' && part !== '..');
}

// Package evidence only: this does not grant artistic acceptance, retention,
// archive-content validation, preservation approval, or permission to publish.
export async function checkReviewPackage({ root, manifest, history }) {
  const blockers = [];
  const verified = [];
  const result = {
    administrativeCloseout: manifest?.status ?? 'UNKNOWN',
    packageReady: false,
    candidateReadyClaimAllowed: false,
    blockers,
    verified,
  };
  const fail = (code, file = null) => blockers.push({ code, path: file });
  const validPin = pin => pin && Number.isSafeInteger(pin.bytes) && pin.bytes > 0
    && typeof pin.sha256 === 'string' && /^[a-f0-9]{64}$/.test(pin.sha256);
  let base;
  try {
    base = await realpath(root);
  } catch {
    fail('ROOT_UNAVAILABLE');
    return result;
  }
  async function measure(pin, label) {
    if (!validPin(pin) || typeof pin.path !== 'string') {
      fail('INVALID_PIN', label);
      return null;
    }
    const name = pin.path;
    if (!isPackagePath(name)) {
      fail('UNSAFE_PATH', name);
      return null;
    }
    try {
      const target = await realpath(path.join(base, name));
      if (!target.startsWith(base + path.sep)) {
        fail('UNSAFE_PATH', name);
        return null;
      }
      if (!(await stat(target)).isFile()) {
        fail('NOT_A_FILE', name);
        return null;
      }
      const bytes = await readFile(target);
      const sha256 = hash(bytes);
      if (bytes.length !== pin.bytes) fail('SIZE_MISMATCH', name);
      if (sha256 !== pin.sha256) fail('HASH_MISMATCH', name);
      if (bytes.length !== pin.bytes || sha256 !== pin.sha256) return null;
      verified.push(name);
      return bytes;
    } catch {
      fail('BYTES_UNAVAILABLE', name);
      return null;
    }
  }
  if (manifest?.schemaVersion !== 1) fail('INVALID_MANIFEST');
  const inventoryBytes = await measure(manifest?.inventory, 'inventory');
  let inventory;
  if (inventoryBytes) {
    try {
      inventory = JSON.parse(inventoryBytes);
    } catch {
      fail('INVALID_INVENTORY');
    }
  }
  const files = inventory?.files;
  if (inventory && inventory.schemaVersion !== 1) fail('INVALID_INVENTORY_SCHEMA');
  if (!Array.isArray(files) || !files.length) fail('EMPTY_INVENTORY');
  const selected = Array.isArray(files) ? files : [];
  for (const kind of requiredKinds) {
    if (!selected.some(file => file?.kind === kind)) fail(`MISSING_KIND:${kind}`);
  }
  const seen = new Set();
  for (const file of selected) {
    if (seen.has(file?.path)) fail('DUPLICATE_FILE', file?.path);
    seen.add(file?.path);
    await measure(file, 'inventory file');
  }
  const archives = manifest?.transferInventory?.originals;
  if (!Array.isArray(archives) || !archives.length) fail('ARCHIVES_REQUIRED');
  for (const archive of Array.isArray(archives) ? archives : []) {
    if (seen.has(archive?.path)) fail('DUPLICATE_FILE', archive?.path);
    seen.add(archive?.path);
    await measure(archive, 'archive');
  }

  // History is a separate, previously frozen delivery ledger, not Library
  // registration metadata or a self-reported "verified" flag.
  const validId = id => (typeof id === 'string' && id.trim().length > 0)
    || (Number.isFinite(id) && id !== 0);
  const delivery = manifest?.delivery;
  const prior = history?.deliveries;
  function validHistoryEntry(entry) {
    return validId(entry?.id) && Array.isArray(entry.files) && entry.files.length > 0
      && entry.files.every(file => validPin(file) && isPackagePath(file.path))
      && new Set(entry.files.map(file => file.path)).size === entry.files.length;
  }
  if (history?.schemaVersion !== 1 || !Array.isArray(prior)
    || !prior.every(validHistoryEntry)
    || new Set(prior.map(entry => entry.id)).size !== prior.length) {
    fail('INVALID_HISTORY');
  } else if (!validId(delivery?.id) || !['original', 'rebuild'].includes(delivery.kind)) {
    fail('DELIVERY_IDENTITY_REQUIRED');
  } else {
    if (delivery.kind === 'original' && Object.hasOwn(delivery, 'originalDeliveryId')) {
      fail('UNEXPECTED_ORIGINAL_ID');
    }
    const currentPins = [...selected, ...(Array.isArray(archives) ? archives : [])];
    const sameId = prior.find(entry => entry.id === delivery.id);
    if (typeof delivery.id === 'number' && !sameId) fail('DELIVERY_IDENTITY_REQUIRED');
    if (sameId) {
      const pins = rows => JSON.stringify(rows.map(row =>
        ({ path: row?.path, bytes: row?.bytes, sha256: row?.sha256 }))
        .sort((a, b) => String(a.path).localeCompare(String(b.path))));
      if (pins(sameId.files) !== pins(currentPins)) fail('DELIVERY_IDENTITY_REUSED');
    }
    if (delivery.kind === 'rebuild') {
      const original = prior.find(entry => entry.id === delivery.originalDeliveryId);
      if (!original) fail('ORIGINAL_IDENTITY_REQUIRED');
      if (delivery.id === delivery.originalDeliveryId) fail('REBUILD_IDENTITY_REUSED');
      if (original && currentPins.some(file =>
        original.files.some(old => old.path === file?.path && old.sha256 === file?.sha256))) {
        fail('REBUILD_REUSES_ORIGINAL_PIN');
      }
    }
  }
  result.packageReady = blockers.length === 0;
  result.candidateReadyClaimAllowed = result.packageReady;
  return result;
}

async function readEvidence(filename) {
  try {
    return JSON.parse(await readFile(filename, 'utf8'));
  } catch {
    return null;
  }
}

async function main() {
  const [root, manifestPath, historyPath] = process.argv.slice(2);
  if (!root || !manifestPath || !historyPath || process.argv.length !== 5) {
    console.error('Usage: node scripts/check-review-package.mjs ROOT MANIFEST HISTORY');
    process.exitCode = 1;
    return;
  }
  try {
    const [manifest, history] = await Promise.all([readEvidence(manifestPath), readEvidence(historyPath)]);
    const result = await checkReviewPackage({ root, manifest, history });
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.packageReady ? 0 : 1;
  } catch {
    console.error('Review package blocked: unreadable or invalid inputs');
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await main();
}
