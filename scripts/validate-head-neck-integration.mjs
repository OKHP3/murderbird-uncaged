#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_RECEIPT = 'assets/audit/exterior-v1/head-neck-integration-2026-11-02/render-receipt.json';
const HASH_RE = /^[a-f0-9]{64}$/;
const ERAS = ['maker', 'mechanic', 'builder'];
const VIEWS = ['side', 'three-quarter'];
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function insideProject(root, filePath) {
  const absolutePath = path.resolve(root, filePath);
  const relativePath = path.relative(root, absolutePath);
  if (relativePath === '..' || relativePath.startsWith(`..${path.sep}`) || path.isAbsolute(relativePath)) {
    throw new Error(`path resolves outside the project: ${filePath}`);
  }
  return absolutePath;
}

function hasItems(actual, required) {
  return Array.isArray(actual) && required.every((item) => actual.includes(item));
}

export async function validateHeadNeckReceipt(receipt, {
  projectRoot = SCRIPT_ROOT,
  exportPath,
} = {}) {
  const errors = [];
  const warnings = [];
  let checkedViews = 0;
  const review = receipt?.reviewCheck;

  if (!review || review.schemaVersion !== 1) {
    return {
      errors: ['reviewCheck is missing or uses an unsupported schemaVersion; expected version 1.'],
      warnings,
      checkedViews,
    };
  }

  const sourceHash = review.source?.sha256;
  const exportHash = review.export?.sha256;
  if (!HASH_RE.test(sourceHash ?? '')) {
    errors.push('reviewCheck.source.sha256 must be a 64-character lowercase SHA-256 digest.');
  }
  if (!HASH_RE.test(exportHash ?? '')) {
    errors.push('reviewCheck.export.sha256 must be a 64-character lowercase SHA-256 digest.');
  }
  if (sourceHash !== receipt.headNeckSourceSha256) {
    errors.push('reviewCheck.source.sha256 does not match headNeckSourceSha256.');
  }
  if (exportHash !== receipt.candidateCombinedGlbSha256) {
    errors.push('reviewCheck.export.sha256 does not match candidateCombinedGlbSha256.');
  }

  if (!hasItems(review.requiredRegions, ['head', 'neck'])) {
    errors.push('reviewCheck.requiredRegions must include both head and neck.');
  }
  const requiredVisualChecks = review.requiredVisualChecks;
  const visualCheckNames = ['eye-rim', 'cheek-struts', 'bill-root', 'under-cheek-gap', 'neck-cladding'];
  if (!hasItems(requiredVisualChecks, visualCheckNames)) {
    errors.push(`reviewCheck.requiredVisualChecks must include: ${visualCheckNames.join(', ')}.`);
  }

  if (HASH_RE.test(sourceHash ?? '')) {
    try {
      const sourcePath = insideProject(projectRoot, review.source.path);
      const sourceBytes = await readFile(sourcePath);
      if (sha256(sourceBytes) !== sourceHash) {
        errors.push(`Head/neck source hash changed: ${review.source.path} no longer matches the reviewed source.`);
      }
    } catch (error) {
      errors.push(`Cannot verify reviewed head/neck source (${error.message}).`);
    }
  }

  const suppliedExport = exportPath ?? review.export.path;
  if (suppliedExport) {
    try {
      const candidatePath = exportPath && path.isAbsolute(exportPath)
        ? exportPath
        : insideProject(projectRoot, suppliedExport);
      const exportBytes = await readFile(candidatePath);
      if (sha256(exportBytes) !== exportHash) {
        errors.push(`Export hash mismatch for ${suppliedExport}; the provided export is not the one recorded in this review.`);
      }
    } catch (error) {
      errors.push(`Cannot verify reviewed export (${error.message}).`);
    }
  } else {
    warnings.push('The reviewed combined GLB was a temporary export and is not retained; its recorded hash cannot be independently rechecked.');
  }

  for (const era of ERAS) {
    const eraEvidence = receipt?.eras?.[era];
    if (!eraEvidence) {
      errors.push(`eras.${era} is missing; Maker, Mechanic, and Builder evidence are all required.`);
      continue;
    }

    if (!hasItems(eraEvidence.regions, ['head', 'neck'])) {
      const missing = ['head', 'neck'].filter((region) => !eraEvidence.regions?.includes(region));
      errors.push(`eras.${era}.regions is missing required region(s): ${missing.join(', ')}.`);
    }

    for (const viewName of VIEWS) {
      const label = `eras.${era}.views.${viewName}`;
      const view = eraEvidence.views?.[viewName];
      if (!view) {
        errors.push(`${label} is missing; both side and three-quarter assembled views are required.`);
        continue;
      }
      checkedViews += 1;

      if (!HASH_RE.test(view.inspectedSourceSha256 ?? '') || view.inspectedSourceSha256 !== sourceHash) {
        errors.push(`${label}.inspectedSourceSha256 is missing or does not match the reviewed head/neck source.`);
      }
      if (!HASH_RE.test(view.inspectedExportSha256 ?? '') || view.inspectedExportSha256 !== exportHash) {
        errors.push(`${label}.inspectedExportSha256 is missing or does not match the reviewed combined export.`);
      }
      if (!hasItems(view.evidenceRegions, ['head', 'neck'])) {
        const missing = ['head', 'neck'].filter((region) => !view.evidenceRegions?.includes(region));
        errors.push(`${label}.evidenceRegions is missing required region(s): ${missing.join(', ')}.`);
      }

      const visualReview = view.visualReview;
      if (visualReview?.status !== 'PASS') {
        errors.push(`${label}.visualReview.status must be PASS after a human visual inspection.`);
      }
      if (!hasItems(visualReview?.checked, visualCheckNames)) {
        const missing = visualCheckNames.filter((check) => !visualReview?.checked?.includes(check));
        errors.push(`${label}.visualReview.checked is missing: ${missing.join(', ')}.`);
      }
      if (typeof visualReview?.finding !== 'string' || visualReview.finding.trim().length === 0) {
        errors.push(`${label}.visualReview.finding must record the observed result.`);
      }

      if (!HASH_RE.test(view.sha256 ?? '')) {
        errors.push(`${label}.sha256 must be a 64-character lowercase SHA-256 digest.`);
        continue;
      }
      try {
        const imagePath = insideProject(projectRoot, view.path);
        const imageBytes = await readFile(imagePath);
        if (!imageBytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
          errors.push(`${label}.path is not a PNG image: ${view.path}.`);
        }
        if (sha256(imageBytes) !== view.sha256) {
          errors.push(`${label} image hash mismatch: ${view.path} has changed since review.`);
        }
      } catch (error) {
        errors.push(`${label} image evidence is unavailable (${error.message}).`);
      }
    }
  }

  return { errors, warnings, checkedViews };
}

function parseArgs(args) {
  const options = { projectRoot: SCRIPT_ROOT, receiptPath: DEFAULT_RECEIPT };
  for (let index = 0; index < args.length; index += 1) {
    const value = args[index + 1];
    if (args[index] === '--receipt' && value) {
      options.receiptPath = value;
      index += 1;
    } else if (args[index] === '--project-root' && value) {
      options.projectRoot = path.resolve(value);
      index += 1;
    } else if (args[index] === '--export' && value) {
      options.exportPath = value;
      index += 1;
    } else if (args[index] === '--help') {
      options.help = true;
    } else {
      throw new Error(`Unknown or incomplete argument: ${args[index]}`);
    }
  }
  return options;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log('Usage: node scripts/validate-head-neck-integration.mjs [--export PATH] [--receipt PATH] [--project-root PATH]');
    console.log('Checks all six era/view records, their image hashes, required regions, and pinned source/export identities.');
    console.log('Pass --export to independently compare the exact reviewed GLB bytes. Paths are relative to --project-root unless absolute.');
    return;
  }

  const projectRoot = path.resolve(options.projectRoot);
  const receiptPath = insideProject(projectRoot, options.receiptPath);
  const receipt = JSON.parse(await readFile(receiptPath, 'utf8'));
  const result = await validateHeadNeckReceipt(receipt, {
    projectRoot,
    exportPath: options.exportPath,
  });

  if (result.errors.length > 0) {
    console.error(`FAIL: head/neck review evidence is incomplete or stale (${result.checkedViews}/6 views checked).`);
    for (const error of result.errors) console.error(`- ${error}`);
    for (const warning of result.warnings) console.error(`WARN: ${warning}`);
    process.exitCode = 1;
    return;
  }

  console.log(`PASS: all ${result.checkedViews} side and three-quarter views have complete head/neck evidence and matching image hashes.`);
  for (const warning of result.warnings) console.warn(`WARN: ${warning}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`FAIL: ${error.message}`);
    process.exitCode = 1;
  });
}
