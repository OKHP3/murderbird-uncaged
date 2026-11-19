import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { validateHeadNeckReceipt } from '../scripts/validate-head-neck-integration.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const receiptPath = path.join(
  projectRoot,
  'assets/audit/exterior-v1/head-neck-integration-2026-11-02/render-receipt.json',
);
const receipt = JSON.parse(await readFile(receiptPath, 'utf8'));

test('all six reviewed views have complete evidence and stable image hashes', async () => {
  const result = await validateHeadNeckReceipt(receipt, { projectRoot });
  assert.deepEqual(result.errors, []);
  assert.equal(result.checkedViews, 6);
  assert.match(result.warnings.join('\n'), /temporary export/);
});

test('missing head or neck era evidence fails with the missing region named', async () => {
  for (const missingRegion of ['head', 'neck']) {
    const candidate = structuredClone(receipt);
    candidate.eras.maker.regions = candidate.eras.maker.regions.filter((region) => region !== missingRegion);
    const result = await validateHeadNeckReceipt(candidate, { projectRoot });
    assert.ok(result.errors.some((error) => error.includes(`eras.maker.regions is missing required region(s): ${missingRegion}`)));
  }
});

test('each image record must itself include both required regions', async () => {
  const candidate = structuredClone(receipt);
  candidate.eras.builder.views['three-quarter'].evidenceRegions = ['head'];
  const result = await validateHeadNeckReceipt(candidate, { projectRoot });
  assert.ok(result.errors.some((error) => error.includes('eras.builder.views.three-quarter.evidenceRegions is missing required region(s): neck')));
});

test('every era must include both assembled camera views', async () => {
  const candidate = structuredClone(receipt);
  delete candidate.eras.mechanic.views.side;
  const result = await validateHeadNeckReceipt(candidate, { projectRoot });
  assert.ok(result.errors.some((error) => error.includes('eras.mechanic.views.side is missing')));
});

test('views cannot be reused with a different source or export identity', async () => {
  const candidate = structuredClone(receipt);
  candidate.eras.maker.views.side.inspectedExportSha256 = '0'.repeat(64);
  const result = await validateHeadNeckReceipt(candidate, { projectRoot });
  assert.ok(result.errors.some((error) => error.includes('eras.maker.views.side.inspectedExportSha256')));
});

test('a supplied GLB must match the export hash pinned by the review', async (context) => {
  const { mkdtemp, writeFile, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const tempDir = await mkdtemp(path.join(tmpdir(), 'head-neck-export-'));
  context.after(() => rm(tempDir, { recursive: true, force: true }));
  const exportPath = path.join(tempDir, 'wrong.glb');
  await writeFile(exportPath, 'not the reviewed export');
  const result = await validateHeadNeckReceipt(receipt, { projectRoot, exportPath });
  assert.ok(result.errors.some((error) => error.includes('Export hash mismatch')));
});
