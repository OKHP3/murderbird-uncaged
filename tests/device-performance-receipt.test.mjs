import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BROWSER_TIMING_CONTEXT_SCHEMA,
  archivedBrowserCaptureConditionsDigest,
  archivedBrowserTimingDigest,
  appendApprovedThresholdRevision,
  createArchivedBrowserTimingRebaseline,
  createApprovedThresholdSnapshot,
  inspectArchivedBrowserTimingInterpretationContext,
  validateArchivedBrowserTimingArchive,
  validateArchivedBrowserCaptureConditions,
  validateArchivedBrowserTimingMeasurements,
  validateBrowserTimingProvenance,
  validateBrowserTimingInterpretationContext,
  validateDevicePerformanceReceipt,
} from '../scripts/validate-device-performance-receipt.mjs';
import {
  assertValidBrowserTimingReport,
  createLoadedModelIdentity,
  createModelCandidateLabel,
  createBrowserTimingProvenance,
  observeLoadedModelResponses,
  UNVERIFIED_BROWSER_DEVICE,
} from '../scripts/browser-timing-provenance.mjs';

const receiptPath = new URL(
  '../assets/audit/exterior-v1/geometry-correction-2026-09-27/browser-validation.json',
  import.meta.url,
);
const browserCaptureScripts = [
  'verify-exterior-browser.mjs',
  'verify-alignment-v3-browser.mjs',
  'verify-alignment-v4-browser.mjs',
  'verify-neutral-v2-browser.mjs',
  'verify-era-browser.mjs',
];
const receipt = JSON.parse(await readFile(receiptPath, 'utf8'));
const historicalReceipt = JSON.parse(await readFile(new URL(
  '../assets/audit/exterior-v1/browser-validation.json',
  import.meta.url,
), 'utf8'));
const evaluationPrd = await readFile(new URL('../docs/murderbird-evaluation-prd.md', import.meta.url), 'utf8');
const v37ReleaseNotes = await readFile(new URL('../docs/production-v37.md', import.meta.url), 'utf8');

async function findBrowserValidationReceipts(directory) {
  const matches = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      matches.push(...await findBrowserValidationReceipts(path));
    } else if (entry.name === 'browser-validation.json') {
      matches.push(path);
    }
  }
  return matches;
}

function withMeasuredAsusResult(overrides = {}) {
  return structuredClone({
    ...receipt,
    targetDevicePerformance: {
      status: 'MEASURED',
      device: 'ASUS Vivobook Pro 15 N6506MJ_Q533MJ',
      physicalAccess: 'VERIFIED',
      browser: 'Chrome',
      browserVersion: '152.0.7977.64',
      webglRenderer: 'ANGLE (Intel, Intel Arc)',
      representativeFrameTimings: { medianFrameMs: 16.7 },
      representativeWorkload: 'Run the representative exterior review interaction continuously.',
      observedDurationSeconds: 120,
      viewportCssPixels: { width: 1440, height: 900 },
      devicePixelRatio: 1.25,
      rawRunEvidence: 'tests/fixtures/asus-browser-run-evidence.json',
      evidence: ['tests/fixtures/asus-browser-run-evidence.json'],
      ...overrides,
    },
  });
}

test('current receipt keeps unverified ASUS, cloud SwiftShader, and historical telemetry distinct', () => {
  assert.deepEqual(validateDevicePerformanceReceipt(receipt), []);
});

test('every archived browser timing report declares its historical status, device, candidate, and eligibility', async () => {
  const auditDirectory = fileURLToPath(new URL('../assets/audit/', import.meta.url));
  const paths = await findBrowserValidationReceipts(auditDirectory);
  let timingReceiptCount = 0;

  for (const path of paths) {
    const candidate = JSON.parse(await readFile(path, 'utf8'));
    const errors = validateBrowserTimingProvenance(candidate);
    assert.deepEqual(errors, [], `${path}: ${errors.join('; ')}`);

    if (candidate.timingEvidenceProvenance) {
      timingReceiptCount += 1;
      assert.equal(candidate.timingEvidenceProvenance.temporalClassification, 'HISTORICAL', path);
      assert.equal(candidate.timingEvidenceProvenance.hardwarePerformanceEligible, false, path);
      assert.ok(candidate.timingEvidenceProvenance.device, `${path}: device provenance missing`);
      assert.ok(candidate.timingEvidenceProvenance.candidate, `${path}: candidate provenance missing`);
    }
  }
  assert.equal(timingReceiptCount, 9, 'the audit should cover all nine archived receipts with numeric timing samples');
});

test('archived browser timing values are frozen while provenance remains editable', async () => {
  const auditDirectory = fileURLToPath(new URL('../assets/audit/', import.meta.url));
  const baselinePath = fileURLToPath(new URL(
    './fixtures/archived-browser-timing-baseline.json',
    import.meta.url,
  ));
  assert.deepEqual(await validateArchivedBrowserTimingArchive({ auditDirectory, baselinePath }), []);

  const archivePath = 'assets/audit/exterior-v1/browser-validation.json';
  const baseline = { [archivePath]: archivedBrowserTimingDigest(historicalReceipt) };
  const provenanceCorrection = structuredClone(historicalReceipt);
  provenanceCorrection.timingEvidenceProvenance = {
    temporalClassification: 'HISTORICAL',
    device: 'NOT RECORDED IN ORIGINAL RECEIPT',
    candidate: 'Exterior v1 (clarified)',
    hardwarePerformanceEligible: false,
    reason: 'Provenance clarified without changing original browser measurements.',
  };
  assert.deepEqual(
    validateArchivedBrowserTimingMeasurements(
      { [archivePath]: provenanceCorrection },
      baseline,
    ),
    [],
  );

  const alteredTiming = structuredClone(historicalReceipt);
  alteredTiming.performance[0].frameMsP50 += 1;
  assert.match(
    validateArchivedBrowserTimingMeasurements(
      { [archivePath]: alteredTiming },
      baseline,
    ).join('\n'),
    /archived browser timing values differ from the frozen baseline/,
  );
});

test('nested archived browser reports must appear in both frozen baselines', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'nested-browser-archive-'));
  const auditDirectory = join(directory, 'audit');
  const reportDirectory = join(auditDirectory, 'new-run', 'nested');
  const reportPath = join(reportDirectory, 'browser-validation.json');
  const timingBaselinePath = join(directory, 'timing-baseline.json');
  const captureConditionsBaselinePath = join(directory, 'capture-conditions-baseline.json');
  const archivePath = relative(process.cwd(), reportPath).split('\\').join('/');

  try {
    await mkdir(reportDirectory, { recursive: true });
    await writeFile(reportPath, `${JSON.stringify(historicalReceipt, null, 2)}\n`);

    const timingBaseline = {
      [archivePath]: archivedBrowserTimingDigest(historicalReceipt),
    };
    const captureConditionsBaseline = {
      [archivePath]: archivedBrowserCaptureConditionsDigest(historicalReceipt),
    };
    const validate = () => validateArchivedBrowserTimingArchive({
      auditDirectory,
      baselinePath: timingBaselinePath,
      captureConditionsBaselinePath,
    });
    const writeBaselines = async (timing, captureConditions) => {
      await writeFile(timingBaselinePath, `${JSON.stringify(timing, null, 2)}\n`);
      await writeFile(
        captureConditionsBaselinePath,
        `${JSON.stringify(captureConditions, null, 2)}\n`,
      );
    };

    await writeBaselines({}, {});
    let errors = (await validate()).join('\n');
    assert.ok(errors.includes(`${archivePath}: browser-validation report is not recorded in the frozen timing baseline.`));
    assert.ok(errors.includes(`${archivePath}: browser-validation report is not recorded in the frozen capture-conditions baseline.`));

    await writeBaselines(timingBaseline, {});
    errors = (await validate()).join('\n');
    assert.doesNotMatch(errors, /not recorded in the frozen timing baseline/);
    assert.ok(errors.includes(`${archivePath}: browser-validation report is not recorded in the frozen capture-conditions baseline.`));

    await writeBaselines({}, captureConditionsBaseline);
    errors = (await validate()).join('\n');
    assert.ok(errors.includes(`${archivePath}: browser-validation report is not recorded in the frozen timing baseline.`));
    assert.doesNotMatch(errors, /not recorded in the frozen capture-conditions baseline/);

    await writeBaselines(timingBaseline, captureConditionsBaseline);
    assert.deepEqual(await validate(), []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('nested browser reports distinguish complete, incomplete, unknown, and legacy timing context', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'nested-browser-context-'));
  const auditDirectory = join(directory, 'assets', 'audit');
  const timingBaselinePath = join(directory, 'timing-baseline.json');
  const captureConditionsBaselinePath = join(directory, 'capture-conditions-baseline.json');
  const timingBaseline = {};
  const captureConditionsBaseline = {};
  const complete = {
    timingEvidenceProvenance: {
      interpretationContextSchema: BROWSER_TIMING_CONTEXT_SCHEMA,
    },
    browser: 'Chrome 152.0.7977.64',
    performance: [{
      scenario: 'steady exterior interaction',
      renderer: 'ANGLE (Intel, Intel Arc)',
      viewport: { width: 1440, height: 900 },
      frameMsP50: 16.7,
    }],
  };
  const incomplete = structuredClone(complete);
  delete incomplete.browser;
  delete incomplete.performance[0].scenario;
  const unknown = structuredClone(complete);
  unknown.browserVersion = 'UNKNOWN';
  unknown.performance[0].renderer = 'UNKNOWN';
  unknown.performance[0].viewport = 'NOT RECORDED';
  unknown.performance[0].workload = 'NOT RECORDED';
  const legacy = structuredClone(complete);
  delete legacy.timingEvidenceProvenance.interpretationContextSchema;

  try {
    for (const [name, report] of [
      ['runs/complete/nested', complete],
      ['runs/incomplete/nested', incomplete],
      ['runs/unknown/nested', unknown],
      ['runs/legacy/nested', legacy],
    ]) {
      const reportDirectory = join(auditDirectory, name);
      await mkdir(reportDirectory, { recursive: true });
      const reportPath = join(reportDirectory, 'browser-validation.json');
      await writeFile(
        reportPath,
        `${JSON.stringify(report, null, 2)}\n`,
      );
      const archivePath = relative(process.cwd(), reportPath).split('\\').join('/');
      timingBaseline[archivePath] = archivedBrowserTimingDigest(report);
      captureConditionsBaseline[archivePath] = archivedBrowserCaptureConditionsDigest(report);
    }
    await writeFile(timingBaselinePath, `${JSON.stringify(timingBaseline, null, 2)}\n`);
    await writeFile(
      captureConditionsBaselinePath,
      `${JSON.stringify(captureConditionsBaseline, null, 2)}\n`,
    );

    const reports = await inspectArchivedBrowserTimingInterpretationContext({ auditDirectory });
    const completeEntry = Object.entries(reports).find(([path]) => path.includes('/complete/'))?.[1];
    const incompleteEntry = Object.entries(reports).find(([path]) => path.includes('/incomplete/'))?.[1];
    const unknownEntry = Object.entries(reports).find(([path]) => path.includes('/unknown/'))?.[1];
    const legacyEntry = Object.entries(reports).find(([path]) => path.includes('/legacy/'))?.[1];

    assert.equal(completeEntry.classification, 'EXPECTED');
    assert.deepEqual(
      completeEntry.samples[0].fields,
      {
        browserVersion: 'recorded',
        renderer: 'recorded',
        viewport: 'recorded',
        workload: 'recorded',
      },
    );
    const archiveErrors = (await validateArchivedBrowserTimingArchive({
      auditDirectory,
      baselinePath: timingBaselinePath,
      captureConditionsBaselinePath,
    })).join('\n');
    assert.match(archiveErrors, /incomplete.*browserVersion is missing/);
    assert.match(archiveErrors, /incomplete.*workload is missing/);
    assert.match(archiveErrors, /unknown.*browserVersion is unknown/);
    assert.match(archiveErrors, /unknown.*renderer is unknown/);
    assert.match(archiveErrors, /unknown.*viewport is unknown/);
    assert.match(archiveErrors, /unknown.*workload is unknown/);
    assert.doesNotMatch(
      archiveErrors,
      /\/runs\/complete\/.*(?:browserVersion|renderer|viewport|workload) is/,
    );
    assert.equal(incompleteEntry.classification, 'EXPECTED');
    assert.equal(unknownEntry.classification, 'EXPECTED');
    assert.equal(legacyEntry.classification, 'LEGACY');
    assert.deepEqual(
      validateBrowserTimingInterpretationContext(legacy).map((error) => error),
      [],
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('removing a nested baseline-covered browser report reports its archive path', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'removed-browser-archive-'));
  const auditDirectory = join(directory, 'audit');
  const reportDirectory = join(auditDirectory, 'historical-run', 'nested');
  const reportPath = join(reportDirectory, 'browser-validation.json');
  const timingBaselinePath = join(directory, 'timing-baseline.json');
  const captureConditionsBaselinePath = join(directory, 'capture-conditions-baseline.json');
  const archivePath = relative(process.cwd(), reportPath).split('\\').join('/');

  try {
    await mkdir(reportDirectory, { recursive: true });
    await writeFile(reportPath, `${JSON.stringify(historicalReceipt, null, 2)}\n`);
    await writeFile(timingBaselinePath, `${JSON.stringify({
      [archivePath]: archivedBrowserTimingDigest(historicalReceipt),
    }, null, 2)}\n`);
    await writeFile(captureConditionsBaselinePath, `${JSON.stringify({
      [archivePath]: archivedBrowserCaptureConditionsDigest(historicalReceipt),
    }, null, 2)}\n`);
    await rm(reportPath);

    const errors = (await validateArchivedBrowserTimingArchive({
      auditDirectory,
      baselinePath: timingBaselinePath,
      captureConditionsBaselinePath,
    })).join('\n');
    assert.equal(
      errors.split(`${archivePath}: archived browser-validation report is missing.`).length - 1,
      2,
      'both frozen baselines should identify the missing nested report by path',
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('intentional timing rebaselines retain a reason and readable before/after measurements', () => {
  const archivePath = 'assets/audit/exterior-v1/browser-validation.json';
  const before = structuredClone(historicalReceipt);
  const after = structuredClone(historicalReceipt);
  after.performance[0].frameMsP50 += 1;

  const rebaseline = createArchivedBrowserTimingRebaseline(
    before,
    after,
    'Corrected the archived sample to match the source capture.',
  );
  assert.equal(rebaseline.before.digest, archivedBrowserTimingDigest(before));
  assert.equal(rebaseline.after.digest, archivedBrowserTimingDigest(after));
  assert.match(
    JSON.stringify(rebaseline),
    /"reason":"Corrected the archived sample to match the source capture\.".*"frameMsP50".*"value":\d+/,
  );

  const baseline = {
    [archivePath]: {
      digest: rebaseline.before.digest,
      rebaselines: [rebaseline],
    },
  };
  assert.deepEqual(
    validateArchivedBrowserTimingMeasurements({ [archivePath]: after }, baseline),
    [],
  );

  const laterChange = structuredClone(after);
  laterChange.performance[0].frameMsP50 += 1;
  const mismatch = validateArchivedBrowserTimingMeasurements(
    { [archivePath]: laterChange },
    baseline,
  ).join('\n');
  assert.match(mismatch, /before \[.*performance\.0\.frameMsP50 = 10/);
  assert.match(mismatch, /after \[.*performance\.0\.frameMsP50 = 11/);
  assert.match(mismatch, /Current measurements: \[.*performance\.0\.frameMsP50 = 12/);
});

test('successive timing rebaselines preserve history and reject a broken intermediate step', () => {
  const archivePath = 'assets/audit/exterior-v1/browser-validation.json';
  const reports = [structuredClone(historicalReceipt)];
  for (let index = 0; index < 3; index += 1) {
    const next = structuredClone(reports.at(-1));
    next.performance[0].frameMsP50 += 1;
    reports.push(next);
  }
  const rebaselines = reports.slice(1).map((report, index) => (
    createArchivedBrowserTimingRebaseline(
      reports[index],
      report,
      `Corrected archived timing step ${index + 1} from source evidence.`,
    )
  ));
  const baseline = {
    [archivePath]: {
      digest: archivedBrowserTimingDigest(reports[0]),
      rebaselines,
    },
  };
  const validateChain = (records) => validateArchivedBrowserTimingMeasurements(
    { [archivePath]: reports.at(-1) },
    { [archivePath]: { ...baseline[archivePath], rebaselines: records } },
  ).join('\n');
  const assertHistoryError = (errors, step) => {
    assert.ok(errors.includes(`${archivePath}: timing rebaseline ${step}`), errors);
    assert.match(errors, /before digest does not continue the frozen timing history|valid, readable before\/after timing snapshots/);
  };

  assert.deepEqual(validateArchivedBrowserTimingMeasurements(
    { [archivePath]: reports.at(-1) },
    baseline,
  ), []);

  const editedIntermediate = structuredClone(rebaselines);
  editedIntermediate[1].after.measurements[0].value += 0.25;
  assertHistoryError(validateChain(editedIntermediate), 2);

  assertHistoryError(validateChain([
    rebaselines[0],
    rebaselines[2],
  ]), 2);

  assertHistoryError(validateChain([
    rebaselines[0],
    rebaselines[2],
    rebaselines[1],
  ]), 2);
});

test('timing rebaseline records require a concise reason and internally consistent snapshots', () => {
  const before = structuredClone(historicalReceipt);
  const after = structuredClone(historicalReceipt);
  after.performance[0].frameMsP50 += 1;
  assert.throws(
    () => createArchivedBrowserTimingRebaseline(before, after, 'fix'),
    /Rebaseline reason must be/,
  );
  assert.throws(
    () => createArchivedBrowserTimingRebaseline(
      before,
      after,
      'Corrected the sample\nbut not the record format.',
    ),
    /Rebaseline reason must be/,
  );
  assert.throws(
    () => createArchivedBrowserTimingRebaseline(
      before,
      after,
      'x'.repeat(241),
    ),
    /Rebaseline reason must be/,
  );

  const record = createArchivedBrowserTimingRebaseline(
    before,
    after,
    'Corrected the archived sample to match the source capture.',
  );
  const baseline = {
    'assets/audit/exterior-v1/browser-validation.json': {
      digest: record.before.digest,
      rebaselines: [{ ...record, reason: 'too short' }],
    },
  };
  assert.match(
    validateArchivedBrowserTimingMeasurements(
      { 'assets/audit/exterior-v1/browser-validation.json': after },
      baseline,
    ).join('\n'),
    /requires a concise reason/,
  );
});

test('timing rebaseline command appends a correction and preserves frozen history', async () => {
  const directory = await mkdtemp(join(process.cwd(), 'assets', 'audit', '.timing-rebaseline-'));
  const archivePath = relative(process.cwd(), join(directory, 'browser-validation.json')).split('\\').join('/');
  const reportPath = join(directory, 'browser-validation.json');
  const priorPath = join(directory, 'prior.json');
  const baselinePath = join(directory, 'baseline.json');
  const original = structuredClone(historicalReceipt);
  original.performance[0].frameMsP50 -= 1;
  const prior = structuredClone(historicalReceipt);
  const corrected = structuredClone(historicalReceipt);
  corrected.performance[0].frameMsP50 += 1;
  const previousRecord = createArchivedBrowserTimingRebaseline(
    original,
    prior,
    'Corrected the original archived sample from source evidence.',
  );
  const baseline = {
    [archivePath]: {
      digest: archivedBrowserTimingDigest(original),
      rebaselines: [previousRecord],
    },
  };

  try {
    await writeFile(priorPath, `${JSON.stringify(prior, null, 2)}\n`);
    await writeFile(reportPath, `${JSON.stringify(corrected, null, 2)}\n`);
    await writeFile(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`);
    const result = spawnSync(process.execPath, [
      'scripts/record-archived-browser-timing-rebaseline.mjs',
      '--report', reportPath,
      '--prior', priorPath,
      '--reason', 'Corrected the archived sample to match the source capture.',
      '--baseline', baselinePath,
    ], { encoding: 'utf8' });

    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    const updated = JSON.parse(await readFile(baselinePath, 'utf8'))[archivePath];
    assert.equal(updated.digest, baseline[archivePath].digest);
    assert.deepEqual(updated.rebaselines.slice(0, -1), baseline[archivePath].rebaselines);
    assert.equal(updated.rebaselines.length, 2);
    assert.equal(
      updated.rebaselines.at(-1).before.digest,
      archivedBrowserTimingDigest(prior),
    );
    assert.equal(
      updated.rebaselines.at(-1).after.digest,
      archivedBrowserTimingDigest(corrected),
    );
    assert.deepEqual(
      validateArchivedBrowserTimingMeasurements({ [archivePath]: corrected }, {
        [archivePath]: updated,
      }),
      [],
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('timing rebaseline command rejects invalid and unchanged reports without editing baseline', async () => {
  const directory = await mkdtemp(join(process.cwd(), 'assets', 'audit', '.timing-rebaseline-'));
  const archivePath = relative(process.cwd(), join(directory, 'browser-validation.json')).split('\\').join('/');
  const reportPath = join(directory, 'browser-validation.json');
  const priorPath = join(directory, 'prior.json');
  const baselinePath = join(directory, 'baseline.json');
  const prior = structuredClone(historicalReceipt);
  const invalid = structuredClone(historicalReceipt);
  invalid.timingEvidenceProvenance = undefined;
  const baseline = { [archivePath]: archivedBrowserTimingDigest(prior) };
  const baselineContents = `${JSON.stringify(baseline, null, 2)}\n`;

  try {
    await writeFile(priorPath, `${JSON.stringify(prior, null, 2)}\n`);
    await writeFile(baselinePath, baselineContents);

    for (const report of [invalid, prior]) {
      await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
      const result = spawnSync(process.execPath, [
        'scripts/record-archived-browser-timing-rebaseline.mjs',
        '--report', reportPath,
        '--prior', priorPath,
        '--reason', 'Corrected the archived sample to match the source capture.',
        '--baseline', baselinePath,
      ], { encoding: 'utf8' });
      assert.notEqual(result.status, 0, `${result.stdout}\n${result.stderr}`);
      assert.equal(await readFile(baselinePath, 'utf8'), baselineContents);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('archived browser capture conditions are frozen separately from timing and provenance', () => {
  const archivePath = 'assets/audit/exterior-v1/browser-validation.json';
  const baseline = {
    [archivePath]: archivedBrowserCaptureConditionsDigest(historicalReceipt),
  };

  const provenanceCorrection = structuredClone(historicalReceipt);
  provenanceCorrection.timingEvidenceProvenance = {
    temporalClassification: 'HISTORICAL',
    device: 'NOT RECORDED IN ORIGINAL RECEIPT',
    candidate: 'Exterior v1 (clarified)',
    hardwarePerformanceEligible: false,
    reason: 'Provenance clarified without changing the original capture conditions.',
  };
  assert.deepEqual(
    validateArchivedBrowserCaptureConditions({ [archivePath]: provenanceCorrection }, baseline),
    [],
  );

  const timingCorrection = structuredClone(historicalReceipt);
  timingCorrection.performance[0].frameMsP50 += 1;
  assert.deepEqual(
    validateArchivedBrowserCaptureConditions({ [archivePath]: timingCorrection }, baseline),
    [],
    'numeric timing edits belong to the separate timing baseline check',
  );

  const changedConditions = [
    (candidate) => { candidate.browser = 'A different browser'; },
    (candidate) => {
      candidate.checks[0].detail.performance.renderer = 'A different renderer';
    },
    (candidate) => {
      candidate.checks[0].detail.performance.viewport.width += 1;
    },
    (candidate) => {
      candidate.representativeWorkload = 'A different browser workload';
    },
  ];
  for (const change of changedConditions) {
    const candidate = structuredClone(historicalReceipt);
    change(candidate);
    assert.match(
      validateArchivedBrowserCaptureConditions({ [archivePath]: candidate }, baseline).join('\n'),
      /archived browser capture conditions differ from the frozen baseline/,
    );
  }
});

test('legacy timing samples fail validation when provenance is missing or misleading', () => {
  const candidate = structuredClone(historicalReceipt);
  delete candidate.timingEvidenceProvenance;
  assert.match(
    validateBrowserTimingProvenance(candidate).join('\n'),
    /timing samples require historical\/current, device, candidate, and eligibility labels/,
  );

  candidate.timingEvidenceProvenance = {
    temporalClassification: 'HISTORICAL',
    device: 'NOT RECORDED IN ORIGINAL RECEIPT',
    candidate: 'Exterior v1',
    hardwarePerformanceEligible: true,
  };
  assert.match(
    validateBrowserTimingProvenance(candidate).join('\n'),
    /historical timing data must be ineligible/,
  );
});

test('new browser timing reports receive current, explicitly unknown, hardware-ineligible provenance', () => {
  const report = {
    timingEvidenceProvenance: createBrowserTimingProvenance('Test candidate'),
    performance: [{ fps: 60 }],
  };

  assert.deepEqual(report.timingEvidenceProvenance, {
    temporalClassification: 'CURRENT',
    interpretationContextSchema: BROWSER_TIMING_CONTEXT_SCHEMA,
    device: UNVERIFIED_BROWSER_DEVICE,
    candidate: 'Test candidate',
    hardwarePerformanceEligible: false,
    reason: 'Newly captured browser timings are current to this run, but are not verified physical-device performance evidence.',
  });
  report.browser = 'Chrome 152.0.7977.64';
  report.performance = [{
    scenario: 'steady exterior interaction',
    renderer: 'ANGLE (Intel, Intel Arc)',
    viewport: { width: 1440, height: 900 },
    fps: 60,
  }];
  assert.doesNotThrow(() => assertValidBrowserTimingReport(report));
});

test('browser timing reports are rejected before writing when provenance is absent or invalid', () => {
  assert.throws(
    () => assertValidBrowserTimingReport({ performance: [{ fps: 60 }] }),
    /without timing evidence provenance/,
  );

  const report = {
    performance: [{ fps: 60 }],
    timingEvidenceProvenance: {
      ...createBrowserTimingProvenance('Test candidate'),
      hardwarePerformanceEligible: true,
    },
  };
  assert.throws(
    () => assertValidBrowserTimingReport(report),
    /Refusing to write invalid browser timing report/,
  );
});

test('model-backed timing reports bind the candidate to the exact loaded GLB bytes', () => {
  const bytes = Buffer.alloc(16);
  bytes.write('glTF', 0, 'ascii');
  const identity = createLoadedModelIdentity(
    'http://127.0.0.1:5174/assets/models/example.glb',
    bytes,
  );
  const candidateLabel = 'Exterior v1 candidate';
  const report = {
    candidateLabel,
    modelIdentityRequired: true,
    modelIdentity: identity,
    loadedModelIdentities: { dev: identity },
    timingEvidenceProvenance: createBrowserTimingProvenance(
      createModelCandidateLabel(candidateLabel, identity),
    ),
    browser: 'Chrome 152.0.7977.64',
    performance: [{
      scenario: 'steady exterior interaction',
      renderer: 'ANGLE (Intel, Intel Arc)',
      viewport: { width: 1440, height: 900 },
      fps: 60,
    }],
  };

  assert.equal(identity.sourcePath, 'assets/models/example.glb');
  assert.equal(identity.bytes, bytes.length);
  assert.match(identity.sha256, /^[a-f0-9]{64}$/);
  assert.doesNotThrow(() => assertValidBrowserTimingReport(report));

  const candidateMismatch = structuredClone(report);
  candidateMismatch.timingEvidenceProvenance.candidate = 'Exterior v1 candidate';
  assert.throws(
    () => assertValidBrowserTimingReport(candidateMismatch),
    /does not match the URL and SHA-256/,
  );

  const loadedModelMismatch = structuredClone(report);
  loadedModelMismatch.loadedModelIdentities.production = {
    ...identity,
    sha256: '0'.repeat(64),
  };
  assert.throws(
    () => assertValidBrowserTimingReport(loadedModelMismatch),
    /does not match the reported candidate identity/,
  );
});

test('model-backed timing reports cannot omit the browser-loaded identity', () => {
  assert.throws(
    () => assertValidBrowserTimingReport({
      candidateLabel: 'Exterior v1 candidate',
      modelIdentityRequired: true,
      timingEvidenceProvenance: createBrowserTimingProvenance('Pending loaded model identity'),
      performance: [{ fps: 60 }],
    }),
    /without the loaded model identity/,
  );
});

test('model response watcher fingerprints the exact browser response and rejects another URL', async () => {
  const bytes = Buffer.alloc(16);
  bytes.write('glTF', 0, 'ascii');
  const url = 'http://127.0.0.1:5174/assets/models/example.glb';
  let onResponse;
  const capture = observeLoadedModelResponses({
    on(event, listener) {
      assert.equal(event, 'response');
      onResponse = listener;
    },
  });
  onResponse({
    url: () => url,
    ok: () => true,
    body: async () => bytes,
  });

  const identity = await capture(url);
  assert.equal(identity.sha256, createLoadedModelIdentity(url, bytes).sha256);
  await assert.rejects(capture(`${url}?different=1`), /did not load the reported model URL/);
});

test('exterior and three-era captures hash actual GLB responses before reporting provenance', async () => {
  for (const scriptName of ['verify-exterior-browser.mjs', 'verify-era-browser.mjs']) {
    const source = await readFile(new URL(`../scripts/${scriptName}`, import.meta.url), 'utf8');
    assert.match(source, /observeLoadedModelResponses\(/, `${scriptName}: must observe the loaded browser response`);
    assert.match(source, /modelIdentityRequired:\s*true|modelIdentityRequired\s*=\s*true/,
      `${scriptName}: must require exact model provenance`);
    assert.match(source, /createModelCandidateLabel\(/, `${scriptName}: must bind provenance to the loaded model`);
  }
  assert.equal(typeof observeLoadedModelResponses, 'function');
});

test('every browser capture validates provenance before saving its report', async () => {
  for (const scriptName of browserCaptureScripts) {
    const source = await readFile(
      new URL(`../scripts/${scriptName}`, import.meta.url),
      'utf8',
    );
    const validationIndex = source.indexOf('assertValidBrowserTimingReport(report)');
    const reportWriteIndex = Math.max(
      source.indexOf("writeFile(reportPath,"),
      source.indexOf("writeFile(path.join(outputDir,'browser-validation.json')"),
      source.indexOf("writeFile(path.join(outputDir, 'browser-validation.json')"),
    );

    assert.match(source, /createBrowserTimingProvenance\(/, `${scriptName}: missing provenance`);
    assert.notEqual(validationIndex, -1, `${scriptName}: missing pre-write validation`);
    assert.ok(reportWriteIndex > validationIndex, `${scriptName}: report is written before validation`);
  }
});

test('all browser capture scripts save provenance on failed runs and reject missing or invalid provenance', async () => {
  const projectRoot = fileURLToPath(new URL('..', import.meta.url));
  const fixtureRoot = await mkdtemp(join(tmpdir(), 'browser-receipt-capture-'));
  const mockPlaywrightPath = join(fixtureRoot, 'playwright-stub.mjs');
  const scriptNames = browserCaptureScripts;
  const moduleNames = [
    ...scriptNames,
    'browser-timing-provenance.mjs',
    'validate-device-performance-receipt.mjs',
  ];
  const sourceScripts = join(fixtureRoot, 'scripts');
  const captureCwds = new Map();
  const mockPlaywright = `
const modelUrl = 'http://127.0.0.1:5174/assets/models/capture-fixture.glb';
const modelBytes = Buffer.concat([Buffer.from('glTF'), Buffer.alloc(8)]);
const modelResponse = {
  url: () => modelUrl,
  ok: () => true,
  status: () => 200,
  body: async () => modelBytes,
};
const chromium = {
  async launch() {
    return {
      version: () => '152.0.7977.64',
      async newPage() {
        let currentUrl = '';
        const listeners = new Map();
        return {
          on(event, listener) {
            const registered = listeners.get(event) ?? [];
            registered.push(listener);
            listeners.set(event, registered);
          },
          async goto(url) {
            currentUrl = url;
            for (const listener of listeners.get('response') ?? []) listener(modelResponse);
          },
          async route() {},
          locator() {
            return {
              count: async () => 0,
              waitFor: async () => {},
              screenshot: async () => {},
            };
          },
          async evaluate(fn) {
            const source = String(fn);
            if (source.includes('typeof window.__uncaged')) return 'object';
            if (source.includes('modelUrl')) return modelUrl;
            if (source.includes('timeOrigin')) return { timeOrigin: 1, href: currentUrl };
            if (source.includes('__uncaged.metrics().kind')) return 'webgl';
            if (source.includes('__uncaged.metrics()')) return { modelUrl, kind: 'webgl' };
            return { snapshot: null, metrics: null };
          },
          mainFrame() { return this; },
          async close() {},
        };
      },
      async close() {},
    };
  },
};
export { chromium };
`;

  try {
    await mkdir(sourceScripts, { recursive: true });
    for (const moduleName of moduleNames) {
      await copyFile(
        resolve(projectRoot, 'scripts', moduleName),
        join(sourceScripts, moduleName),
      );
    }
    await writeFile(mockPlaywrightPath, mockPlaywright);

    for (const [scriptName, modelVersion, inventoryName, modelName] of [
      ['verify-alignment-v3-browser.mjs', 'uncaged-alignment-v3', 'alignment-inventory.json', 'murderbird-alignment-v3.glb'],
      ['verify-alignment-v4-browser.mjs', 'uncaged-alignment-v4', 'alignment-inventory.json', 'murderbird-alignment-v4.glb'],
      ['verify-neutral-v2-browser.mjs', 'uncaged-neutral-v2', 'neutral-inventory.json', 'murderbird-neutral-v2.glb'],
    ]) {
      const cwd = join(fixtureRoot, 'cwd', scriptName);
      const modelDirectory = join(cwd, 'assets', 'models', modelVersion);
      await mkdir(join(cwd, 'src', 'scene'), { recursive: true });
      await mkdir(modelDirectory, { recursive: true });
      const assetsDirectory = join(projectRoot, 'assets', 'models', modelVersion);
      for (const filename of [inventoryName, modelName]) {
        await copyFile(join(assetsDirectory, filename), join(modelDirectory, filename));
      }
      const previewFixture = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jQeQAAAAASUVORK5CYII=',
        'base64',
      );
      for (const era of ['maker', 'mechanic', 'builder']) {
        await writeFile(join(modelDirectory, `${era}-preview.png`), previewFixture);
      }
      const inventoryPath = join(modelDirectory, inventoryName);
      const inventory = JSON.parse(await readFile(inventoryPath, 'utf8'));
      for (const era of ['maker', 'mechanic', 'builder']) {
        const sourcePath = `assets/models/${modelVersion}/${era}-preview.png`;
        const bytes = await readFile(join(modelDirectory, `${era}-preview.png`));
        const record = inventory.generatedFiles.find((file) => file.path === sourcePath);
        assert.ok(record, `${scriptName}: inventory record for ${era} preview`);
        record.bytes = bytes.length;
        record.sha256 = createHash('sha256').update(bytes).digest('hex');
      }
      await writeFile(inventoryPath, `${JSON.stringify(inventory, null, 2)}\n`);
      const fallbackEntries = ['maker', 'mechanic', 'builder']
        .map((era) => `  ${era}: new URL('../../assets/models/${modelVersion}/${era}-preview.png', import.meta.url),`)
        .join('\n');
      await writeFile(
        join(cwd, 'src', 'scene', 'fallback.js'),
        `export const previews = {\n${fallbackEntries}\n};\n`,
      );
      captureCwds.set(scriptName, cwd);
    }

    function runCapture(scriptPath, outputDir, cwd) {
      return spawnSync(
        process.execPath,
        [scriptPath, mockPlaywrightPath],
        {
          cwd,
          encoding: 'utf8',
          timeout: 20_000,
          env: { ...process.env, UNCAGED_AUDIT: outputDir },
        },
      );
    }

    for (const scriptName of scriptNames) {
      const outputDir = join(fixtureRoot, 'valid', scriptName);
      const result = runCapture(
        join(projectRoot, 'scripts', scriptName),
        outputDir,
        captureCwds.get(scriptName) ?? projectRoot,
      );
      const reportPath = join(outputDir, 'browser-validation.json');
      const reportExists = await readFile(reportPath, 'utf8').then(() => true, () => false);

      assert.equal(
        reportExists,
        true,
        `${scriptName}: failed browser validation should still save its receipt\n${result.stdout}\n${result.stderr}`,
      );
      assert.notEqual(result.status, 0, `${scriptName}: the controlled browser fixture must fail a real check`);
      assert.match(`${result.stdout}\n${result.stderr}`, /fixture|Expected values|AssertionError|assert/i,
        `${scriptName}: expected a controlled validation failure`);

      const report = JSON.parse(await readFile(reportPath, 'utf8'));
      assert.ok(
        report.status === 'failed'
          || report.checks?.some((check) => check.status === 'failed')
          || report.error
          || report.failure,
        `${scriptName}: saved receipt must retain its failed validation result`,
      );
      assert.ok(report.timingEvidenceProvenance, `${scriptName}: saved receipt lost timing provenance`);
      assert.deepEqual(
        validateBrowserTimingProvenance({
          ...report,
          performance: [{
            scenario: 'fixture performance sample',
            renderer: 'ANGLE (Intel, Intel Arc)',
            viewport: { width: 1440, height: 900 },
            fps: 60,
          }],
        }),
        [],
        `${scriptName}: saved timing provenance must validate when timing samples are present`,
      );
      assert.doesNotThrow(
        () => assertValidBrowserTimingReport(report),
        `${scriptName}: the complete saved report must pass the write guard`,
      );
    }

    for (const [mode, mutateHelper] of [
      ['missing', (source) => {
        const start = source.indexOf('export function createBrowserTimingProvenance(');
        const end = source.indexOf('\nexport function assertValidBrowserTimingReport', start);
        assert.ok(start >= 0 && end > start, 'provenance constructor boundaries found');
        return `${source.slice(0, start)}export function createBrowserTimingProvenance() { return undefined; }\n${source.slice(end)}`;
      }],
      ['invalid', (source) => source.replace(
        'hardwarePerformanceEligible: false,',
        'hardwarePerformanceEligible: true,',
      )],
    ]) {
      const modeRoot = join(fixtureRoot, mode);
      const modeScripts = join(modeRoot, 'scripts');
      await mkdir(modeScripts, { recursive: true });
      for (const scriptName of scriptNames) {
        await copyFile(join(sourceScripts, scriptName), join(modeScripts, scriptName));
      }
      await copyFile(
        join(sourceScripts, 'validate-device-performance-receipt.mjs'),
        join(modeScripts, 'validate-device-performance-receipt.mjs'),
      );
      const helper = await readFile(join(sourceScripts, 'browser-timing-provenance.mjs'), 'utf8');
      const mutatedHelper = mutateHelper(helper);
      assert.notEqual(mutatedHelper, helper, `${mode}: test mutation must change the guard input`);
      await writeFile(join(modeScripts, 'browser-timing-provenance.mjs'), mutatedHelper);

      for (const scriptName of scriptNames) {
        const outputDir = join(fixtureRoot, mode, 'output', scriptName);
        const result = runCapture(
          join(modeScripts, scriptName),
          outputDir,
          captureCwds.get(scriptName) ?? projectRoot,
        );
        const reportPath = join(outputDir, 'browser-validation.json');
        const reportExists = await readFile(reportPath, 'utf8').then(() => true, () => false);

        assert.notEqual(result.status, 0, `${scriptName}: ${mode} provenance must fail the script`);
        assert.equal(reportExists, false, `${scriptName}: ${mode} provenance must prevent the report write`);
        assert.match(`${result.stdout}\n${result.stderr}`, /provenance|Refusing to write/i,
          `${scriptName}: ${mode} failure should identify the provenance guard`);
      }
    }
  } finally {
    await rm(fixtureRoot, { recursive: true, force: true });
  }
});

test('an ASUS performance claim fails until physical access is verified', () => {
  const candidate = withMeasuredAsusResult({ physicalAccess: 'NOT VERIFIED' });
  assert.match(
    validateDevicePerformanceReceipt(candidate).join('\n'),
    /physical access must be VERIFIED or CONFIRMED/,
  );
});

test('an ASUS performance claim requires browser, exact version, and selected renderer evidence', () => {
  for (const [field, expectedMessage] of [
    ['browser', /browser is missing or unverified/],
    ['browserVersion', /exact browserVersion is missing or unverified/],
    ['webglRenderer', /WebGL renderer actually selected on the device is missing or unverified/],
  ]) {
    const candidate = withMeasuredAsusResult({ [field]: null });
    assert.match(validateDevicePerformanceReceipt(candidate).join('\n'), expectedMessage);
  }
});

test('a complete ASUS hardware performance claim passes', () => {
  assert.deepEqual(validateDevicePerformanceReceipt(withMeasuredAsusResult()), []);
});

test('measured ASUS receipt conditions match the referenced raw-run evidence', () => {
  const candidate = withMeasuredAsusResult();
  assert.deepEqual(validateDevicePerformanceReceipt(candidate), []);
});

test('measured ASUS receipt conditions fail when they disagree with raw-run evidence', () => {
  const mismatches = [
    ['representativeWorkload', 'Run a different interaction.'],
    ['observedDurationSeconds', 121],
    ['viewportCssPixels', { width: 1441, height: 900 }],
    ['devicePixelRatio', 1.5],
  ];
  for (const [field, value] of mismatches) {
    const candidate = withMeasuredAsusResult({ [field]: value });
    assert.match(
      validateDevicePerformanceReceipt(candidate).join('\n'),
      new RegExp(`${field} does not match rawRunEvidence`),
      field,
    );
  }
});

test('measured ASUS receipts reject device and browser identity conflicts with raw capture', () => {
  const mismatches = [
    ['device', 'ASUS ROG Ally'],
    ['browser', 'Firefox'],
    ['browserVersion', '153.0.1'],
    ['webglRenderer', 'ANGLE (NVIDIA, GeForce RTX)'],
  ];
  for (const [field, value] of mismatches) {
    const candidate = withMeasuredAsusResult({ [field]: value });
    assert.match(
      validateDevicePerformanceReceipt(candidate).join('\n'),
      /does not match rawRunEvidence/,
      field,
    );
  }
});

test('measured ASUS receipts require a readable, referenced raw-run evidence file', () => {
  for (const overrides of [
    { rawRunEvidence: undefined },
    { rawRunEvidence: 'tests/fixtures/missing-asus-run.json' },
    { rawRunEvidence: '../outside-asus-run.json' },
  ]) {
    assert.match(
      validateDevicePerformanceReceipt(withMeasuredAsusResult(overrides)).join('\n'),
      /rawRunEvidence/,
    );
  }

  const unreferenced = withMeasuredAsusResult({
    evidence: ['assets/audit/performance/other-evidence.png'],
  });
  assert.match(
    validateDevicePerformanceReceipt(unreferenced).join('\n'),
    /rawRunEvidence must also appear in the evidence references/,
  );
});

test('measured ASUS receipts reject malformed raw-run evidence JSON by file path', async () => {
  const projectRoot = fileURLToPath(new URL('..', import.meta.url));
  const directory = await mkdtemp(join(projectRoot, 'tests/.asus-run-evidence-'));
  const evidencePath = relative(projectRoot, join(directory, 'malformed.json')).split('\\').join('/');

  try {
    await writeFile(join(directory, 'malformed.json'), '{"schema":');
    const candidate = withMeasuredAsusResult({
      rawRunEvidence: evidencePath,
      evidence: [evidencePath],
    });
    const errors = validateDevicePerformanceReceipt(candidate).join('\n');
    assert.match(errors, new RegExp(`rawRunEvidence file "${evidencePath}" contains malformed JSON`));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('measured ASUS receipts reject unsupported raw-run evidence schemas by file path', async () => {
  const projectRoot = fileURLToPath(new URL('..', import.meta.url));
  const directory = await mkdtemp(join(projectRoot, 'tests/.asus-run-evidence-'));
  const evidencePath = relative(projectRoot, join(directory, 'unsupported.json')).split('\\').join('/');
  const unsupportedCapture = {
    schema: 'asus-browser-run/v1',
    representativeWorkload: 'Run the representative exterior review interaction continuously.',
    observedDurationSeconds: 120,
    viewportCssPixels: { width: 1440, height: 900 },
    devicePixelRatio: 1.25,
  };

  try {
    await writeFile(join(directory, 'unsupported.json'), JSON.stringify(unsupportedCapture));
    const candidate = withMeasuredAsusResult({
      rawRunEvidence: evidencePath,
      evidence: [evidencePath],
    });
    const errors = validateDevicePerformanceReceipt(candidate).join('\n');
    assert.match(
      errors,
      new RegExp(`rawRunEvidence file "${evidencePath}" must use the asus-browser-run/v2 format`),
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('measured ASUS receipts reject missing or invalid raw capture conditions and identity', async () => {
  const projectRoot = fileURLToPath(new URL('..', import.meta.url));
  const directory = await mkdtemp(join(projectRoot, 'tests/.asus-run-evidence-'));
  const evidencePath = relative(projectRoot, join(directory, 'conditions.json')).split('\\').join('/');
  const baseline = JSON.parse(await readFile(new URL(
    './fixtures/asus-browser-run-evidence.json',
    import.meta.url,
  ), 'utf8'));
  const invalidConditions = [
    ['device', undefined, /device must be a non-empty string/],
    ['browser', undefined, /browser must be a non-empty string/],
    ['browserVersion', undefined, /browserVersion must be a non-empty string/],
    ['webglRenderer', undefined, /selected renderer must be a non-empty string/],
    ['representativeWorkload', undefined, /representativeWorkload must be a non-empty string/],
    ['representativeWorkload', '', /representativeWorkload must be a non-empty string/],
    ['observedDurationSeconds', undefined, /observedDurationSeconds must be a positive number/],
    ['observedDurationSeconds', 0, /observedDurationSeconds must be a positive number/],
    ['viewportCssPixels', undefined, /viewportCssPixels must record positive CSS-pixel width and height/],
    ['viewportCssPixels', { width: 1440, height: 0 }, /viewportCssPixels must record positive CSS-pixel width and height/],
    ['devicePixelRatio', undefined, /devicePixelRatio must be a positive number/],
    ['devicePixelRatio', null, /devicePixelRatio must be a positive number/],
  ];

  try {
    for (const [field, value, expectedError] of invalidConditions) {
      const capture = structuredClone(baseline);
      if (value === undefined) delete capture[field];
      else capture[field] = value;
      await writeFile(join(directory, 'conditions.json'), JSON.stringify(capture));

      const candidate = withMeasuredAsusResult({
        rawRunEvidence: evidencePath,
        evidence: [evidencePath],
      });
      const errors = validateDevicePerformanceReceipt(candidate).join('\n');
      assert.match(
        errors,
        new RegExp(`rawRunEvidence file "${evidencePath}" ${expectedError.source}`),
        `${field}=${JSON.stringify(value)}`,
      );
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('measured ASUS results require a described workload, duration, viewport, and pixel ratio', () => {
  for (const [field, value, expectedMessage] of [
    ['representativeWorkload', null, /representativeWorkload must describe the workload actually run/],
    ['observedDurationSeconds', null, /observedDurationSeconds must be a positive measured duration/],
    ['viewportCssPixels', null, /viewportCssPixels must record positive CSS-pixel width and height/],
    ['devicePixelRatio', null, /devicePixelRatio must be a positive measured number/],
  ]) {
    const candidate = withMeasuredAsusResult({ [field]: value });
    assert.match(validateDevicePerformanceReceipt(candidate).join('\n'), expectedMessage, field);
  }

  for (const [field, value, expectedMessage] of [
    ['observedDurationSeconds', 0, /observedDurationSeconds must be a positive measured duration/],
    ['viewportCssPixels', { width: 1440, height: 0 }, /viewportCssPixels must record positive CSS-pixel width and height/],
    ['devicePixelRatio', Number.NaN, /devicePixelRatio must be a positive measured number/],
  ]) {
    const candidate = withMeasuredAsusResult({ [field]: value });
    assert.match(validateDevicePerformanceReceipt(candidate).join('\n'), expectedMessage, field);
  }
});

test('NOT RUN ASUS receipts do not need workload details', () => {
  const candidate = structuredClone(receipt);
  candidate.targetDevicePerformance.status = 'NOT RUN';
  assert.deepEqual(validateDevicePerformanceReceipt(candidate), []);
});

test('MEASURED requires actual numeric metrics and a separate evidence reference', () => {
  const missingMetrics = withMeasuredAsusResult({
    status: 'MEASURED',
    representativeFrameTimings: null,
    observedDurationSeconds: null,
  });
  assert.match(
    validateDevicePerformanceReceipt(missingMetrics).join('\n'),
    /MEASURED requires actual numeric measurement evidence/,
  );

  const missingEvidence = withMeasuredAsusResult({
    status: 'MEASURED',
    evidence: null,
  });
  assert.match(
    validateDevicePerformanceReceipt(missingEvidence).join('\n'),
    /MEASURED requires a non-empty evidence path or evidence list/,
  );
});

test('proposed targets alone cannot produce a PASS or FAIL verdict', () => {
  for (const status of ['PASS', 'FAIL']) {
    const candidate = withMeasuredAsusResult({ status });
    assert.match(
      validateDevicePerformanceReceipt(candidate).join('\n'),
      /PASS\/FAIL requires a recorded approved threshold snapshot; proposed targets alone cannot produce a performance verdict/,
    );
  }
});

test('PASS/FAIL is accepted only with measured evidence and documented threshold approval', () => {
  const candidate = withMeasuredAsusResult({
    status: 'PASS',
    measuredAt: '2026-10-13T10:05:00Z',
    comparisonEvidence: 'assets/audit/performance/example-comparison.json',
  });
  candidate.performancePolicy.thresholdClassification = 'APPROVED';
  candidate.performancePolicy.thresholdsStatus = 'APPROVED';
  candidate.performancePolicy.approvalEvidence = 'docs/performance-threshold-approval.md';
  candidate.performancePolicy.approvedAt = '2026-10-13T10:00:00Z';
  const snapshot = createThresholdSnapshot(
    candidate.performancePolicy.approvedAt,
    candidate.performancePolicy.approvalEvidence,
    [{ metric: 'representativeFrameTimings.medianFrameMs', operator: '<=', limit: 16.7 }],
  );
  candidate.performancePolicy.approvedThresholdRevisions = [snapshot];
  candidate.targetDevicePerformance.thresholdRevision = snapshot.revision;
  assert.deepEqual(validateDevicePerformanceReceipt(candidate), []);

  const lateSnapshot = createThresholdSnapshot(
    '2026-10-13T10:10:00Z',
    candidate.performancePolicy.approvalEvidence,
    candidate.performancePolicy.approvedThresholdRevisions[0].thresholds,
  );
  candidate.performancePolicy.approvedThresholdRevisions = [lateSnapshot];
  candidate.targetDevicePerformance.thresholdRevision = lateSnapshot.revision;
  assert.match(
    validateDevicePerformanceReceipt(candidate).join('\n'),
    /threshold approval must be recorded before the measured run/,
  );
});

test('approved threshold snapshots verify the approval evidence file and its content hash', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'performance-approval-evidence-'));
  const evidencePath = join(directory, 'approval.md');
  const candidate = withMeasuredAsusResult({
    status: 'PASS',
    measuredAt: '2026-10-13T10:05:00Z',
    comparisonEvidence: 'example-comparison.json',
  });
  try {
    await writeFile(evidencePath, 'Owner approved the performance thresholds on 2026-10-13.\n');
    const snapshot = createApprovedThresholdSnapshot({
      approvedAt: '2026-10-13T10:00:00Z',
      approvalEvidence: 'approval.md',
      thresholds: [{ metric: 'representativeFrameTimings.medianFrameMs', operator: '<=', limit: 16.7 }],
      projectRoot: directory,
    });
    assert.match(snapshot.approvalEvidenceSha256, /^sha256-[a-f0-9]{64}$/);
    candidate.performancePolicy.thresholdClassification = 'APPROVED';
    candidate.performancePolicy.thresholdsStatus = 'APPROVED';
    candidate.performancePolicy.approvalEvidence = snapshot.approvalEvidence;
    candidate.performancePolicy.approvedAt = snapshot.approvedAt;
    candidate.performancePolicy.approvedThresholdRevisions = [snapshot];
    candidate.targetDevicePerformance.thresholdRevision = snapshot.revision;

    assert.deepEqual(validateDevicePerformanceReceipt(candidate, { projectRoot: directory }), []);

    await writeFile(evidencePath, 'Approval withdrawn; threshold record changed.\n');
    assert.match(
      validateDevicePerformanceReceipt(candidate, { projectRoot: directory }).join('\n'),
      /approval evidence file contents do not match the recorded approval evidence hash/,
    );

    await rm(evidencePath);
    assert.match(
      validateDevicePerformanceReceipt(candidate, { projectRoot: directory }).join('\n'),
      /approval evidence file is missing or invalid/,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('V37 deployment authorization and owner likeness acceptance remain independent', () => {
  const candidate = structuredClone(receipt);
  candidate.baselineAndAcceptance.v37OwnerLikenessAcceptance =
    candidate.baselineAndAcceptance.v37DeploymentAuthorization;
  assert.match(
    validateDevicePerformanceReceipt(candidate).join('\n'),
    /deployment authorization cannot stand in for owner likeness acceptance/,
  );
  assert.match(v37ReleaseNotes, /deployment authorization is not owner likeness acceptance/i);
});

test('the PRD identifies targets as proposals and defines evidence requirements for results', () => {
  assert.ok(evaluationPrd.includes('**Status: PROPOSED REVIEW TARGETS, NOT APPROVED ACCEPTANCE LIMITS OR MEASURED RESULTS.**'));
  assert.ok(evaluationPrd.includes('A **MEASURED** status requires actual observed values plus a traceable evidence reference'));
  assert.ok(evaluationPrd.includes('A **PASS** or **FAIL** status additionally requires thresholds explicitly approved before the run'));
  assert.ok(evaluationPrd.includes('Preserve old snapshots when proposing or approving revised targets'));
});

test('SwiftShader cannot satisfy ASUS hardware renderer evidence', () => {
  const candidate = withMeasuredAsusResult({
    webglRenderer: 'ANGLE (Google, Vulkan, SwiftShader Device)',
  });
  assert.match(
    validateDevicePerformanceReceipt(candidate).join('\n'),
    /a software renderer cannot substantiate ASUS hardware performance/,
  );
});

test('cloud SwiftShader timing evidence stays non-ASUS and hardware-ineligible', () => {
  const candidate = structuredClone(receipt);
  candidate.separateCloudSoftwareRendererProbe.representativeFrameTimings = { medianFrameMs: 42 };
  assert.deepEqual(validateDevicePerformanceReceipt(candidate), []);

  candidate.separateCloudSoftwareRendererProbe.hardwarePerformanceEligible = true;
  assert.match(
    validateDevicePerformanceReceipt(candidate).join('\n'),
    /must be explicitly classified as non-ASUS and ineligible/,
  );
});

test('historical telemetry passes only when labeled historical and non-target', () => {
  const candidate = structuredClone(receipt);
  candidate.historicalTelemetryNotUsedAsAcceptanceEvidence.evidenceClass = 'HISTORICAL NON-TARGET TELEMETRY';
  candidate.historicalTelemetryNotUsedAsAcceptanceEvidence.hardwarePerformanceEligible = false;
  candidate.historicalTelemetryNotUsedAsAcceptanceEvidence.representativeFrameTimings = {
    medianFrameMs: 18.4,
  };
  assert.deepEqual(validateDevicePerformanceReceipt(candidate), []);

  candidate.historicalTelemetryNotUsedAsAcceptanceEvidence.evidenceClass = 'ASUS HARDWARE RESULT';
  assert.match(
    validateDevicePerformanceReceipt(candidate).join('\n'),
    /must be explicitly classified as historical, non-target/,
  );

  const missingCandidate = structuredClone(receipt);
  delete missingCandidate.historicalTelemetryNotUsedAsAcceptanceEvidence.candidate;
  assert.match(
    validateDevicePerformanceReceipt(missingCandidate).join('\n'),
    /device and candidate provenance must be identified/,
  );
});

// Duration records test conditions; it cannot replace an observed metric.
test('workload duration alone cannot substantiate MEASURED', () => {
  const candidate = withMeasuredAsusResult({ representativeFrameTimings: null });
  assert.match(validateDevicePerformanceReceipt(candidate).join('\n'), /MEASURED requires actual numeric measurement evidence/);
});

function withApprovedVerdict(status = 'PASS', timings = { medianFrameMs: 16.7 }) {
  const candidate = withMeasuredAsusResult({
    status, representativeFrameTimings: timings,
    measuredAt: '2026-10-13T10:05:00Z',
    comparisonEvidence: 'example-comparison.json',
  });
  Object.assign(candidate.performancePolicy, {
    thresholdClassification: 'APPROVED', thresholdsStatus: 'APPROVED',
    approvalEvidence: 'docs/performance-threshold-approval.md', approvedAt: '2026-10-13T10:00:00Z',
  });
  const snapshot = createThresholdSnapshot(
    candidate.performancePolicy.approvedAt,
    candidate.performancePolicy.approvalEvidence,
    [{ metric: 'representativeFrameTimings.medianFrameMs', operator: '<=', limit: 16.7 }],
  );
  candidate.performancePolicy.approvedThresholdRevisions = [snapshot];
  candidate.targetDevicePerformance.thresholdRevision = snapshot.revision;
  return candidate;
}

function createThresholdSnapshot(approvedAt, approvalEvidence, thresholds) {
  return createApprovedThresholdSnapshot({ approvedAt, approvalEvidence, thresholds });
}

test('approval command appends a validated revision without changing verdict-linked limits', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'approved-performance-thresholds-'));
  const receiptPath = join(directory, 'browser-validation.json');
  const approvalPath = join(directory, 'approval.json');
  const projectRoot = fileURLToPath(new URL('..', import.meta.url));
  const commandPath = join(projectRoot, 'scripts/approve-device-performance-thresholds.mjs');
  try {
    const before = withApprovedVerdict();
    const previousSnapshots = structuredClone(before.performancePolicy.approvedThresholdRevisions);
    const previousThresholdRevision = before.targetDevicePerformance.thresholdRevision;
    const approval = {
      approvedAt: '2026-10-13T10:06:00Z',
      approvalEvidence: 'docs/performance-threshold-approval.md',
      thresholds: [
        {
          metric: 'representativeFrameTimings.medianFrameMs',
          operator: '<=',
          limit: 15,
        },
      ],
    };
    await writeFile(receiptPath, `${JSON.stringify(before, null, 2)}\n`);
    await writeFile(approvalPath, `${JSON.stringify(approval, null, 2)}\n`);

    execFileSync(process.execPath, [commandPath, approvalPath, receiptPath], {
      cwd: projectRoot,
      encoding: 'utf8',
    });

    const after = JSON.parse(await readFile(receiptPath, 'utf8'));
    assert.deepEqual(after.performancePolicy.approvedThresholdRevisions.slice(0, -1), previousSnapshots);
    assert.equal(after.targetDevicePerformance.thresholdRevision, previousThresholdRevision);
    assert.deepEqual(after.performancePolicy.approvedThresholdRevisions.at(-1), createApprovedThresholdSnapshot(approval));
    assert.deepEqual(validateDevicePerformanceReceipt(after), []);
    assert.equal(after.targetDevicePerformance.status, 'PASS');
    assert.deepEqual(
      after.performancePolicy.approvedThresholdRevisions[0].thresholds,
      [{ metric: 'representativeFrameTimings.medianFrameMs', operator: '<=', limit: 16.7 }],
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('approval append rejects invalid metadata and leaves the receipt unchanged', () => {
  const before = withApprovedVerdict();
  const input = structuredClone(before);
  assert.throws(
    () => appendApprovedThresholdRevision(input, {
      approvedAt: 'not-a-time',
      approvalEvidence: 'docs/performance-threshold-approval.md',
      thresholds: [{ metric: 'representativeFrameTimings.medianFrameMs', operator: '<=', limit: 15 }],
    }),
    /Cannot create approved threshold snapshot/,
  );
  assert.deepEqual(input, before);

  const malformedHistory = structuredClone(before);
  malformedHistory.performancePolicy.approvedThresholdRevisions = null;
  assert.throws(
    () => appendApprovedThresholdRevision(malformedHistory, {
      approvedAt: '2026-10-13T10:06:00Z',
      approvalEvidence: 'docs/performance-threshold-approval.md',
      thresholds: [{ metric: 'representativeFrameTimings.medianFrameMs', operator: '<=', limit: 15 }],
    }),
    /approvedThresholdRevisions must be an array/,
  );
});

test('an approval label alone cannot substantiate PASS or FAIL', () => {
  for (const status of ['PASS', 'FAIL']) {
    const candidate = withApprovedVerdict(status, { medianFrameMs: 9999 });
    candidate.performancePolicy.approvedThresholdRevisions = [];
    delete candidate.targetDevicePerformance.comparisonEvidence;
    const errors = validateDevicePerformanceReceipt(candidate).join('\n');
    assert.match(errors, /thresholdRevision matching exactly one recorded approved threshold snapshot/);
    assert.match(errors, /requires a comparisonEvidence reference/);
  }
});

test('verdict must agree with actual observations against all approved limits', () => {
  assert.deepEqual(validateDevicePerformanceReceipt(withApprovedVerdict()), []);
  assert.deepEqual(validateDevicePerformanceReceipt(withApprovedVerdict('FAIL', { medianFrameMs: 9999 })), []);
  assert.match(validateDevicePerformanceReceipt(withApprovedVerdict('PASS', { medianFrameMs: 9999 })).join('\n'), /PASS contradicts/);
  assert.match(validateDevicePerformanceReceipt(withApprovedVerdict('FAIL')).join('\n'), /FAIL contradicts/);
  const candidate = withApprovedVerdict('PASS', { medianFrameMs: 16, p95FrameMs: 50 });
  const snapshot = candidate.performancePolicy.approvedThresholdRevisions[0];
  const revisedSnapshot = createThresholdSnapshot(
    snapshot.approvedAt,
    snapshot.approvalEvidence,
    [
      ...snapshot.thresholds,
      { metric: 'representativeFrameTimings.p95FrameMs', operator: '<=', limit: 33.3 },
    ],
  );
  candidate.performancePolicy.approvedThresholdRevisions = [revisedSnapshot];
  candidate.targetDevicePerformance.thresholdRevision = revisedSnapshot.revision;
  assert.match(validateDevicePerformanceReceipt(candidate).join('\n'), /PASS contradicts/);
  candidate.targetDevicePerformance.status = 'FAIL';
  assert.deepEqual(validateDevicePerformanceReceipt(candidate), []);
});

test('approved limits must identify unique actual metrics and valid numeric comparisons', () => {
  for (const threshold of [
    { metric: 'observedDurationSeconds', operator: '<=', limit: 120 },
    { metric: 'representativeFrameTimings.medianFrameMs', operator: 'about', limit: 16.7 },
    { metric: 'representativeFrameTimings.medianFrameMs', operator: '<=', limit: '16.7' },
    { metric: 'representativeFrameTimings.medianFrameMs', operator: '<=', limit: Infinity },
    { metric: 'representativeFrameTimings.__proto__.value', operator: '<=', limit: 16.7 },
    null,
  ]) {
    const candidate = withApprovedVerdict();
    const revision = structuredClone(candidate.performancePolicy.approvedThresholdRevisions[0]);
    revision.thresholds = [threshold];
    candidate.performancePolicy.approvedThresholdRevisions = [revision];
    candidate.targetDevicePerformance.thresholdRevision = revision.revision;
    assert.match(validateDevicePerformanceReceipt(candidate).join('\n'), /each approved threshold/);
  }
  const candidate = withApprovedVerdict();
  const snapshot = candidate.performancePolicy.approvedThresholdRevisions[0];
  const duplicateMetrics = structuredClone(snapshot);
  duplicateMetrics.thresholds = [...snapshot.thresholds, snapshot.thresholds[0]];
  candidate.performancePolicy.approvedThresholdRevisions = [duplicateMetrics];
  candidate.targetDevicePerformance.thresholdRevision = duplicateMetrics.revision;
  assert.match(validateDevicePerformanceReceipt(candidate).join('\n'), /each approved threshold/);
  const missingMetric = createThresholdSnapshot(
    snapshot.approvedAt,
    snapshot.approvalEvidence,
    [{ metric: 'representativeFrameTimings.missingMetric', operator: '<=', limit: 16.7 }],
  );
  candidate.performancePolicy.approvedThresholdRevisions = [missingMetric];
  candidate.targetDevicePerformance.thresholdRevision = missingMetric.revision;
  assert.match(validateDevicePerformanceReceipt(candidate).join('\n'), /requires an actual finite numeric observation/);
});

test('verdict criteria come from the referenced snapshot, not later proposal edits', () => {
  const candidate = withApprovedVerdict();
  candidate.performancePolicy.source = 'docs/murderbird-evaluation-prd.md#revised-proposed-performance-targets';
  candidate.performancePolicy.proposedTargets = { medianFrameMs: 9999 };
  candidate.performancePolicy.thresholdClassification = 'PROPOSED';
  candidate.performancePolicy.thresholdsStatus = 'PROPOSED; targets have since been revised';
  candidate.performancePolicy.approvalEvidence = null;
  candidate.performancePolicy.approvedAt = null;
  assert.deepEqual(validateDevicePerformanceReceipt(candidate), []);

  candidate.performancePolicy.approvedThresholdRevisions[0].thresholds[0].limit = 9999;
  assert.match(
    validateDevicePerformanceReceipt(candidate).join('\n'),
    /approved threshold revision does not match its recorded approval timestamp, evidence reference, evidence hash, and threshold values/,
  );
});

test('V37 verdicts use their own recorded threshold revision', () => {
  const candidate = withApprovedVerdict();
  candidate.v37SustainedPerformanceAttempt = structuredClone(candidate.targetDevicePerformance);
  candidate.targetDevicePerformance.status = 'NOT RUN';
  candidate.targetDevicePerformance.performanceStatus = undefined;
  assert.deepEqual(validateDevicePerformanceReceipt(candidate), []);

  candidate.v37SustainedPerformanceAttempt.thresholdRevision = 'sha256-' + '0'.repeat(64);
  assert.match(
    validateDevicePerformanceReceipt(candidate).join('\n'),
    /v37SustainedPerformanceAttempt: PASS\/FAIL requires a thresholdRevision matching exactly one recorded approved threshold snapshot/,
  );
});

test('a verdict cannot refer to a different or missing threshold revision', () => {
  const candidate = withApprovedVerdict();
  candidate.targetDevicePerformance.thresholdRevision = 'sha256-' + '0'.repeat(64);
  assert.match(
    validateDevicePerformanceReceipt(candidate).join('\n'),
    /thresholdRevision matching exactly one recorded approved threshold snapshot/,
  );
});
