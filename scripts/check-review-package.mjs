import { createHash } from 'node:crypto';
import { readFile, realpath, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const requiredKinds = ['runtime-glb', 'portable-native', 'comparison-sheet'];
const maxArchiveBytes = 512 * 1024 * 1024;
const maxSelectedBytes = 2 * 1024 * 1024 * 1024;
const maxMembers = 10000;

function isPackagePath(name, strict = false) {
  return typeof name === 'string' && name.length > 0 && !/[\0\\]/.test(name) && (!strict || !name.includes(':'))
    && !path.isAbsolute(name)
    && name.split('/').every(part => part && part !== '.' && part !== '..');
}

// Send the exact bytes already pinned in this process, never an unchecked path.
// Python's standard-library ZIP reader also powers the separate retention gate.
function inspectArchive(bytes, members, selected) {
  return new Promise(resolve => {
    const child = spawn('python3', [
      fileURLToPath(new URL('./check-review-zip.py', import.meta.url)),
    ], { stdio: ['pipe', 'pipe', 'ignore'] });
    let output = '';
    let finished = false;
    const finish = result => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve(result);
    };
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      finish({ ok: false, detail: 'Archive inspection exceeded its 120-second safety limit.' });
    }, 120000);
    child.on('error', () => finish({ ok: false, detail: 'Python 3 archive inspector unavailable.' }));
    child.stdin.on('error', () => {}); // An early refusal may close the input pipe.
    child.stdout.on('data', chunk => {
      output += chunk.toString();
      if (output.length > 65536) {
        child.kill('SIGKILL');
        finish({ ok: false, detail: 'Archive inspector output exceeded safety limit.' });
      }
    });
    child.on('close', code => {
      try {
        const result = JSON.parse(output);
        finish(code === 0 && result.ok === true
          ? { ok: true } : { ok: false, detail: result.detail || 'Archive inspection failed.' });
      } catch {
        finish({ ok: false, detail: 'Archive inspector failed without a valid result.' });
      }
    });
    const header = JSON.stringify({ bytes: bytes.length, members, selected }) + '\n';
    if (Buffer.byteLength(header) > 2 * 1024 * 1024) {
      child.kill('SIGKILL');
      finish({ ok: false, detail: 'Archive inspection metadata exceeded safety limit.' });
      return;
    }
    child.stdin.write(header);
    child.stdin.end(bytes);
  });
}

// Local package evidence only: no artistic acceptance, remote availability,
// model portability, preservation approval, or permission to publish.
export async function checkReviewPackage({ root, manifest, history, verifyMembers = false }) {
  const blockers = [];
  const verified = [];
  const verifiedMembers = [];
  const result = {
    administrativeCloseout: manifest?.status ?? 'UNKNOWN',
    packageReady: false,
    candidateReadyClaimAllowed: false,
    blockers, verified, verifiedMembers,
    verificationScope: verifyMembers ? 'zip-members' : 'file-pins',
  };
  const fail = (code, file = null, detail) =>
    blockers.push({ code, path: file, ...(detail ? { detail } : {}) });
  const validPin = pin => pin && Number.isSafeInteger(pin.bytes) && pin.bytes > 0
    && typeof pin.sha256 === 'string' && /^[a-f0-9]{64}$/.test(pin.sha256);
  let base;
  try {
    base = await realpath(root);
  } catch {
    fail('ROOT_UNAVAILABLE');
    return result;
  }
  async function measure(pin, label, limit = Infinity) {
    if (!validPin(pin) || typeof pin.path !== 'string') {
      fail('INVALID_PIN', label);
      return null;
    }
    const name = pin.path;
    if (!isPackagePath(name, verifyMembers)) {
      fail('UNSAFE_PATH', name);
      return null;
    }
    if (pin.bytes > limit) {
      fail('SAFETY_LIMIT', name);
      return null;
    }
    try {
      const target = await realpath(path.join(base, name));
      if (!target.startsWith(base + path.sep)) {
        fail('UNSAFE_PATH', name);
        return null;
      }
      const info = await stat(target);
      if (!info.isFile()) {
        fail('NOT_A_FILE', name);
        return null;
      }
      if (info.size > limit) {
        fail('SAFETY_LIMIT', name);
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
  const inventoryBytes = await measure(manifest?.inventory, 'inventory', verifyMembers ? 2 * 1024 * 1024 : Infinity);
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
  const selectionValid = selected.length > 0 && selected.length <= maxMembers
    && selected.every(file => validPin(file) && isPackagePath(file.path, verifyMembers))
    && selected.reduce((sum, file) => sum + file.bytes, 0) <= maxSelectedBytes;
  if (verifyMembers && (selected.length > maxMembers
    || selected.reduce((sum, file) => sum + (validPin(file) ? file.bytes : 0), 0) > maxSelectedBytes)) {
    fail('SAFETY_LIMIT', 'selection');
    return result;
  }
  const seen = new Set();
  for (const file of selected) {
    if (seen.has(file?.path)) fail('DUPLICATE_FILE', file?.path);
    seen.add(file?.path);
    await measure(file, 'inventory file', verifyMembers ? maxSelectedBytes : Infinity);
  }
  const archives = manifest?.transferInventory?.originals;
  if (!Array.isArray(archives) || !archives.length) fail('ARCHIVES_REQUIRED');
  const selectedPaths = new Set(selected.map(file => file?.path));
  const assigned = new Set();
  const memberPins = selected.filter(file => validPin(file) && isPackagePath(file.path, verifyMembers))
    .map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 }));
  for (const archive of Array.isArray(archives) ? archives : []) {
    if (seen.has(archive?.path)) fail('DUPLICATE_FILE', archive?.path);
    seen.add(archive?.path);
    const bytes = await measure(archive, 'archive', verifyMembers ? maxArchiveBytes : Infinity);
    if (!verifyMembers) continue;
    const members = archive?.members;
    let validMembers = Array.isArray(members) && members.length > 0 && members.length <= maxMembers;
    if (!validMembers) fail('ARCHIVE_MEMBERS_REQUIRED', archive?.path);
    for (const member of validMembers ? members : []) {
      if (!isPackagePath(member, true) || !selectedPaths.has(member)) {
        fail('INVALID_ARCHIVE_MEMBER', archive.path);
        validMembers = false;
      } else if (assigned.has(member)) {
        fail('DUPLICATE_ARCHIVE_ASSIGNMENT', member);
        validMembers = false;
      }
      assigned.add(member);
    }
    if (bytes && validMembers && selectionValid) {
      const inspection = await inspectArchive(bytes, members, memberPins);
      if (!inspection.ok) fail('ARCHIVE_CONTENTS_INVALID', archive.path, inspection.detail);
      else verifiedMembers.push({ archive: archive.path, members: [...members] });
    }
  }
  for (const member of selectedPaths) {
    if (verifyMembers && !assigned.has(member)) fail('UNASSIGNED_SELECTED_FILE', member);
  }

  // History is a separate, previously frozen delivery ledger, not Library
  // registration metadata or a self-reported "verified" flag.
  const validId = id => (typeof id === 'string' && id.trim().length > 0)
    || (Number.isFinite(id) && id !== 0);
  const delivery = manifest?.delivery;
  const prior = history?.deliveries;
  function validHistoryEntry(entry) {
    return validId(entry?.id) && Array.isArray(entry.files) && entry.files.length > 0
      && entry.files.every(file => validPin(file) && isPackagePath(file.path, verifyMembers))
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
  const args = process.argv.slice(2);
  const verifyMembers = args[0] === '--verify-members';
  if (verifyMembers) args.shift();
  const [root, manifestPath, historyPath] = args;
  if (!root || !manifestPath || !historyPath || args.length !== 3) {
    console.error('Usage: node scripts/check-review-package.mjs [--verify-members] ROOT MANIFEST HISTORY');
    process.exitCode = 1;
    return;
  }
  try {
    const [manifest, history] = await Promise.all([readEvidence(manifestPath), readEvidence(historyPath)]);
    const result = await checkReviewPackage({ root, manifest, history, verifyMembers });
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
