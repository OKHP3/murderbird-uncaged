import { readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { appendApprovedThresholdRevision } from './validate-device-performance-receipt.mjs';

const DEFAULT_RECEIPT = 'assets/audit/exterior-v1/geometry-correction-2026-09-27/browser-validation.json';

function printUsage() {
  console.log([
    'Usage: node scripts/approve-device-performance-thresholds.mjs <approval.json> [receipt.json]',
    '',
    'Append an approved threshold revision to a receipt without changing prior snapshots or verdicts.',
    `The receipt defaults to ${DEFAULT_RECEIPT}.`,
  ].join('\n'));
}

async function writeAtomically(path, content) {
  const temporaryPath = `${path}.${process.pid}.tmp`;
  try {
    await writeFile(temporaryPath, content, { flag: 'wx' });
    await rename(temporaryPath, path);
  } catch (error) {
    await unlink(temporaryPath).catch(() => {});
    throw error;
  }
}

async function run() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printUsage();
    return;
  }
  if (args.length < 1 || args.length > 2) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  const approvalPath = resolve(args[0]);
  const receiptPath = resolve(args[1] ?? DEFAULT_RECEIPT);
  let approval;
  let receipt;
  try {
    approval = JSON.parse(await readFile(approvalPath, 'utf8'));
    receipt = JSON.parse(await readFile(receiptPath, 'utf8'));
  } catch (error) {
    console.error(`FAIL: could not read approval or receipt JSON: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  let updated;
  try {
    updated = appendApprovedThresholdRevision(receipt, approval);
  } catch (error) {
    console.error(`FAIL: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  try {
    await writeAtomically(receiptPath, `${JSON.stringify(updated, null, 2)}\n`);
  } catch (error) {
    console.error(`FAIL: could not update ${receiptPath}: ${error.message}`);
    process.exitCode = 1;
    return;
  }
  console.log(`PASS ${receiptPath}: appended ${updated.performancePolicy.approvedThresholdRevisions.at(-1).revision}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await run();
}
