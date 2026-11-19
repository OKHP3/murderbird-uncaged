import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { createEraController } from '../src/scene/era-controller.js';
import { createEraMotion } from '../src/scene/era-motion.js';
import { applyInspectionPose } from '../src/scene/inspection-pose.js';
import { buildTriangleSurface, measureSurfaceClearance } from './triangle-clearance.mjs';
import { loadRigidValidation } from './load-rigid-validation.mjs';

const ROOT = process.cwd();
const DEFAULT_BASELINE =
  'assets/audit/chest-profile-review-2026-10-14/source-baseline/murderbird-exterior-v1.blend';
const DEFAULT_CANDIDATE =
  'assets/models/exterior-chest-profile-review-2026-10-14/murderbird-exterior-v1.blend';
const DEFAULT_REPORT =
  'assets/audit/chest-profile-review-2026-10-14/engineering-clearance.json';
const EXPORT_SCRIPT = path.join(ROOT, 'scripts/export-chest-profile-clearance.py');
const MARKER = 'CHEST_CLEARANCE_EXPORT_JSON:';
const MIN_BLENDER_VERSION = [5, 2, 2];
const DT = 1 / 60;
const NODE_NAMES = [
  'body', 'neck', 'head', 'jaw', 'breastplate', 'cranial-cover', 'winding-drive',
  'power-core', 'processing', 'industrial-repairs', 'builder-optics',
  'left-mantle', 'right-mantle', 'left-wing-shield', 'right-wing-shield',
];
const args = process.argv.slice(2);
function option(name, fallback) {
  const index = args.indexOf(name);
  return index < 0 ? fallback : args[index + 1];
}
function options(name) {
  const values = [];
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === name && args[index + 1] && !args[index + 1].startsWith('--')) {
      values.push(args[index + 1]);
      index += 1;
    }
  }
  return values;
}
const baselineBlend = path.resolve(option('--baseline-blend', DEFAULT_BASELINE));
const candidateBlend = path.resolve(option('--candidate-blend', DEFAULT_CANDIDATE));
const reportPath = path.resolve(option('--report', DEFAULT_REPORT));
const blenderBin = option('--blender-bin', process.env.BLENDER_BIN || 'blender');

function parseBlenderVersion(output) {
  const match = output.match(/\bBlender\s+(\d+)\.(\d+)\.(\d+)\b/i);
  return match ? match.slice(1).map(Number) : null;
}

function versionAtLeast(version, minimum) {
  for (let index = 0; index < minimum.length; index += 1) {
    if (version[index] !== minimum[index]) return version[index] > minimum[index];
  }
  return true;
}

function requireBlenderVersion() {
  const minimumText = MIN_BLENDER_VERSION.join('.');
  const versionRun = spawnSync(blenderBin, ['--version'], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 1024 * 1024,
  });
  if (versionRun.error) {
    if (versionRun.error.code === 'ENOENT') {
      throw new Error(
        `Blender ${minimumText} or newer is required, but the configured executable ` +
        `"${blenderBin}" was not found. Set BLENDER_BIN or pass --blender-bin.`,
      );
    }
    throw new Error(
      `Could not check the configured Blender executable "${blenderBin}" ` +
      `(${versionRun.error.message}). Blender ${minimumText} or newer is required.`,
    );
  }

  const output = `${versionRun.stdout || ''}\n${versionRun.stderr || ''}`.trim();
  const version = parseBlenderVersion(output);
  if (versionRun.status !== 0 || !version) {
    throw new Error(
      `Could not detect the configured Blender version from "${blenderBin}" ` +
      `(exit ${versionRun.status ?? 'unknown'}). Blender ${minimumText} or newer is required.` +
      (output ? `\n${output.slice(-2000)}` : ''),
    );
  }
  if (!versionAtLeast(version, MIN_BLENDER_VERSION)) {
    throw new Error(
      `Blender ${minimumText} or newer is required; detected Blender ${version.join('.')} ` +
      `from "${blenderBin}".`,
    );
  }
}

const pairDefinitions = [
  {
    key: 'breast-shell / cervical-shell',
    firstRoot: 'breastplate',
    secondRoot: 'neck',
    firstFilter: ({ mesh }) =>
      mesh.userData?.region === 'breast' &&
      mesh.userData?.surfaceRole === 'shell',
    secondFilter: ({ mesh }) =>
      mesh.userData?.region === 'neck' &&
      mesh.userData?.surfaceRole === 'shell' &&
      !/^Cervical_lower_/i.test(mesh.name),
  },
  ...['left', 'right'].map(side => ({
    key: `breast-shell / ${side}-mantle-shell`,
    firstRoot: 'breastplate',
    secondRoot: `${side}-mantle`,
    firstFilter: ({ mesh }) =>
      mesh.userData?.region === 'breast' &&
      mesh.userData?.surfaceRole === 'shell',
    secondFilter: ({ mesh }) =>
      ['shoulder', 'wing'].includes(mesh.userData?.region) &&
      mesh.userData?.surfaceRole === 'shell',
  })),
];

function setExteriorEra(model, nodes, era) {
  model.traverse(object => {
    const extras = object.userData?.extras || object.userData || {};
    if (typeof extras.exteriorEras !== 'string') return;
    const eras = extras.exteriorEras.split(',')
      .map(value => value.trim().toLowerCase());
    object.visible = eras.includes(era);
  });
  if (nodes['winding-drive']) nodes['winding-drive'].visible = false;
  if (nodes['power-core']) nodes['power-core'].visible = era === 'builder';
  if (nodes.processing) nodes.processing.visible = era === 'builder';
  if (nodes['builder-optics']) nodes['builder-optics'].visible = era === 'builder';
  if (nodes['industrial-repairs']) nodes['industrial-repairs'].visible = era !== 'maker';
}

function createRig(template, era) {
  const model = clone(template.scene);
  model.updateMatrixWorld(true);
  const nodes = Object.fromEntries(
    NODE_NAMES.map(name => [name, model.getObjectByName(name)]),
  );
  assert.ok(
    ['body', 'neck', 'head', 'breastplate', 'left-mantle', 'right-mantle',
      'left-wing-shield', 'right-wing-shield'].every(name => nodes[name]),
    'exported source scene is missing a required chest, neck, or shoulder node',
  );
  setExteriorEra(model, nodes, era);
  const rest = Object.fromEntries(Object.entries(nodes)
    .filter(([, node]) => node)
    .map(([name, node]) => [name, {
      position: node.position.clone(),
      rotation: node.rotation.clone(),
    }]));
  const motion = createEraMotion(model, nodes, rest);
  const machine = createEraController({ seed: 927 });
  if (era !== 'builder') assert.equal(machine.setEra(era), true);
  return { model, nodes, rest, motion, machine };
}

function resetPose(nodes, rest) {
  for (const [name, node] of Object.entries(nodes)) {
    if (!node) continue;
    node.position.copy(rest[name].position);
    node.rotation.copy(rest[name].rotation);
  }
}

function recordRange(ranges, key, value) {
  if (!Number.isFinite(value)) return;
  const item = ranges[key] ||= { min: Infinity, max: -Infinity };
  item.min = Math.min(item.min, value);
  item.max = Math.max(item.max, value);
}

function makeSampler(rig, era, scenario) {
  const measurements = Object.fromEntries(pairDefinitions.map(pair => [
    pair.key,
    {
      samples: 0,
      intersectingSamples: 0,
      intersectionSampleIndices: [],
      intersectionAt: [],
      minimumSeparationMeters: Infinity,
      closestTriangles: null,
      closestAt: null,
      triangleCounts: null,
    },
  ]));
  const jointRangesRadians = {};
  let samples = 0;

  function sample(label) {
    rig.model.updateMatrixWorld(true);
    const frameRanges = [
      ['breastplate.pitchX', rig.nodes.breastplate.rotation.x],
      ['breastplate.yawY', rig.nodes.breastplate.rotation.y],
      ['breastplate.rollZ', rig.nodes.breastplate.rotation.z],
      ['neck.pitchX', rig.nodes.neck.rotation.x],
      ['neck.yawY', rig.nodes.neck.rotation.y],
      ['neck.rollZ', rig.nodes.neck.rotation.z],
      ['left-mantle.pitchX', rig.nodes['left-mantle'].rotation.x],
      ['right-mantle.pitchX', rig.nodes['right-mantle'].rotation.x],
      ['left-wing-shield.pitchX', rig.nodes['left-wing-shield'].rotation.x],
      ['right-wing-shield.pitchX', rig.nodes['right-wing-shield'].rotation.x],
    ];
    for (const [key, value] of frameRanges) recordRange(jointRangesRadians, key, value);
    samples += 1;
    for (const pair of pairDefinitions) {
      const firstRoot = rig.model.getObjectByName(pair.firstRoot);
      const secondRoot = rig.model.getObjectByName(pair.secondRoot);
      assert(firstRoot && secondRoot, `missing clearance roots for ${pair.key}`);
      const first = buildTriangleSurface(firstRoot, {
        includeTriangle: pair.firstFilter,
      });
      const second = buildTriangleSurface(secondRoot, {
        includeTriangle: pair.secondFilter,
      });
      const result = measureSurfaceClearance(first, second);
      const evidence = measurements[pair.key];
      evidence.samples += 1;
      evidence.triangleCounts ||= {
        breastShell: first.triangles.length,
        neighborShell: second.triangles.length,
      };
      if (result.surfaceIntersection) {
        evidence.intersectingSamples += 1;
        evidence.intersectionSampleIndices.push(evidence.samples);
        evidence.intersectionAt.push(label);
      }
      if (result.minimumSeparationMeters < evidence.minimumSeparationMeters) {
        evidence.minimumSeparationMeters = result.minimumSeparationMeters;
        evidence.closestTriangles = result.closestTriangles;
        evidence.closestAt = label;
      }
    }
  }

  function report() {
    return {
      era,
      scenario,
      samples,
      sampleRate: scenario.includes('normalized power phases')
        ? '61 equally spaced phases from 0 to 1 per action'
        : '60 Hz runtime step, with the stated scenario-specific sampling',
      jointRangesRadians: Object.fromEntries(Object.entries(jointRangesRadians)
        .map(([key, value]) => [key, {
          min: value.min,
          max: value.max,
          span: value.max - value.min,
        }])),
      pairs: Object.entries(measurements).map(([pair, value]) => ({
        pair,
        ...value,
        minimumSeparationMeters: Number.isFinite(value.minimumSeparationMeters)
          ? value.minimumSeparationMeters
          : null,
      })),
    };
  }
  return { sample, report };
}

function controllerStep(rig) {
  const snapshot = rig.machine.update(DT, rig.motion.feedback());
  resetPose(rig.nodes, rig.rest);
  rig.motion.tick(DT, snapshot);
  rig.model.updateMatrixWorld(true);
  return { snapshot, metrics: rig.motion.metrics() };
}

function runMakerChannel(template, channel) {
  const rig = createRig(template, 'maker');
  assert.equal(rig.machine.setArticulation(channel, 1), true);
  const sampler = makeSampler(rig, 'maker', `Maker manual ${channel} articulation`);
  for (let frame = 0; frame < 48; frame += 1) {
    const { metrics } = controllerStep(rig);
    sampler.sample(`frame ${frame + 1}/48; applied=${metrics.actualArticulation[channel].toFixed(6)}`);
  }
  assert.ok(rig.motion.metrics().actualArticulation[channel] > 0.97,
    `Maker ${channel} motion did not reach the previously tested range`);
  return sampler.report();
}

function runMechanicRoutine(template) {
  const rig = createRig(template, 'mechanic');
  const sampler = makeSampler(
    rig,
    'mechanic',
    'Mechanic routine, 48-second tested route; clearance sampled at 4 Hz plus gait-load peaks',
  );
  for (let frame = 0; frame < 12; frame += 1) controllerStep(rig);
  assert.equal(rig.machine.requestRoutine(), true);
  let maxYaw = 0;
  let maxSteps = 0;
  let samples = 0;
  for (let frame = 0; frame < 48 * 60; frame += 1) {
    const { metrics } = controllerStep(rig);
    maxYaw = Math.max(maxYaw, Math.abs(metrics.root.yaw));
    maxSteps = Math.max(maxSteps, metrics.steps);
    const gaitPeak = Math.abs(metrics.mechanicalPhase - 0.5) < 0.016;
    if (frame % 15 === 0 || gaitPeak) {
      sampler.sample(
        `t=${((frame + 1) * DT).toFixed(3)}s; gait=${metrics.mechanicalStage}; ` +
        `phase=${metrics.mechanicalPhase.toFixed(3)}; yaw=${metrics.root.yaw.toFixed(3)}rad`,
      );
      samples += 1;
    }
  }
  assert.ok(maxSteps > 2, `Mechanic test covered only ${maxSteps} steps`);
  assert.ok(maxYaw > 1, `Mechanic test covered only ${maxYaw} radians of turn`);
  const result = sampler.report();
  result.samplePolicy = 'Every 15th 60 Hz motion frame (4 Hz), plus frames nearest the gait-load peak.';
  result.testedRoute = {durationSeconds: 48, maxYawRadians: maxYaw, steps: maxSteps, clearanceSamples: samples};
  return result;
}

function runBuilderPowerMove(template, kind) {
  const rig = createRig(template, 'builder');
  const sampler = makeSampler(
    rig,
    'builder',
    `Builder ${kind}, normalized power phases`,
  );
  for (let frame = 0; frame <= 60; frame += 1) {
    const phase = frame / 60;
    resetPose(rig.nodes, rig.rest);
    rig.motion.tick(DT, {
      era: 'builder',
      state: `power-${kind}`,
      powerMove: {kind, phase},
    });
    rig.model.updateMatrixWorld(true);
    sampler.sample(`phase=${phase.toFixed(3)}`);
  }
  return sampler.report();
}

function runInspectionPose(template, era) {
  const rig = createRig(template, era);
  const sampler = makeSampler(
    rig,
    era,
    `${era} inspection cover opening across separation settings`,
  );
  for (const separation of [0, 0.5, 1]) {
    for (let frame = 0; frame <= 60; frame += 1) {
      const open = frame / 60;
      resetPose(rig.nodes, rig.rest);
      applyInspectionPose(rig.nodes, rig.rest, open, separation);
      rig.model.updateMatrixWorld(true);
      sampler.sample(`open=${open.toFixed(3)}; separation=${separation.toFixed(1)}`);
    }
  }
  const result = sampler.report();
  result.samplePolicy =
    'The active applyInspectionPose helper was sampled at 61 equally spaced opening values (0–1) for each separation setting 0, 0.5, and 1.';
  result.openingAxisAndTravel = {
    axis: rig.nodes.breastplate.userData?.inspectionAxis || 'y (legacy fallback)',
    declaredAngleRadians: rig.nodes.breastplate.userData?.inspectionOpenRadians ?? -1.35,
  };
  return result;
}

function runBuilderRailReach(template, normalizedX) {
  const rig = createRig(template, 'builder');
  const scenario = `Builder visitor rail ${normalizedX}, reach/contact/recovery`;
  const sampler = makeSampler(rig, 'builder', scenario);
  assert.equal(rig.machine.requestReach({x: normalizedX}), true,
    `Builder rail ${normalizedX} reach was not accepted`);
  let contactFrame = null;
  for (let frame = 0; frame < 12 * 60; frame += 1) {
    const {snapshot, metrics} = controllerStep(rig);
    if (frame % 3 === 0 || snapshot.state === 'contact') {
      sampler.sample(
        `${snapshot.state}; t=${((frame + 1) * DT).toFixed(3)}s; ` +
        `pitch=${metrics.cervical.neckPitch.toFixed(6)}rad`,
      );
    }
    if (snapshot.state === 'contact' && metrics.contact) {
      contactFrame = {snapshot, metrics};
      break;
    }
  }
  assert(contactFrame, `Builder rail ${normalizedX} did not reach measured contact`);
  for (let frame = 0; frame < 4 * 60; frame += 1) {
    const {snapshot, metrics} = controllerStep(rig);
    if (frame % 3 === 0 || ['recover', 'agitated'].includes(snapshot.state)) {
      sampler.sample(
        `${snapshot.state}; recovery frame ${frame + 1}; ` +
        `pitch=${metrics.cervical.neckPitch.toFixed(6)}rad`,
      );
    }
    if (['recover', 'agitated', 'settle', 'watch'].includes(snapshot.state)) break;
  }
  const result = sampler.report();
  result.samplePolicy =
    'The 60 Hz runtime controller is replayed for reach/contact/recovery; shell clearance is measured every third frame during reach, every contact frame, and every third recovery frame plus the first recovered state.';
  result.contactPitchRadians = contactFrame.metrics.cervical.neckPitch;
  return result;
}

function compareScenario(baseline, candidate) {
  assert.equal(baseline.era, candidate.era);
  const baselinePairs = Object.fromEntries(baseline.pairs.map(pair => [pair.pair, pair]));
  const newlyIntersectingSampleIndices = Object.fromEntries(
    candidate.pairs.map(pair => {
      const prior = new Set(baselinePairs[pair.pair].intersectionSampleIndices);
      return [
        pair.pair,
        pair.intersectionSampleIndices.filter(index => !prior.has(index)),
      ];
    }),
  );
  return {
    name: candidate.scenario,
    era: candidate.era,
    baseline,
    candidate,
    candidateMinusBaselineMinimumMeters: Object.fromEntries(
      candidate.pairs.map(pair => [
        pair.pair,
        pair.minimumSeparationMeters - baselinePairs[pair.pair].minimumSeparationMeters,
      ]),
    ),
    newlyIntersectingSampleIndices,
  };
}

function measureRestPoseInterfaces(template, era) {
  const rig = createRig(template, era);
  rig.model.updateMatrixWorld(true);
  return [
    ['breastplate', 'neck'],
    ['breastplate', 'left-mantle'],
    ['breastplate', 'right-mantle'],
  ].map(([firstName, secondName]) => {
    const first = buildTriangleSurface(rig.model.getObjectByName(firstName));
    const second = buildTriangleSurface(rig.model.getObjectByName(secondName));
    const result = measureSurfaceClearance(first, second);
    return {
      pair: `${firstName} / ${secondName}`,
      measurementScope: 'All visible mesh triangles, including shell, bearing, and pivot hardware.',
      triangleCounts: {
        first: first.triangles.length,
        second: second.triangles.length,
      },
      minimumSeparationMeters: result.minimumSeparationMeters,
      surfaceIntersection: result.surfaceIntersection,
      closestTriangles: result.closestTriangles,
    };
  });
}

async function sha256(file) {
  return createHash('sha256').update(await readFile(file)).digest('hex');
}

function unreadableInput(name, error, source = {}) {
  return {
    input: name,
    status: 'unreadable',
    blend: typeof source.blend === 'string' ? source.blend : null,
    recordedSha256: typeof source.sha256 === 'string' ? source.sha256.toLowerCase() : null,
    currentSha256: null,
    matches: null,
    error,
  };
}

async function verifySavedReport(savedReportPath) {
  const reportName = path.relative(ROOT, savedReportPath);
  let report;
  try {
    report = JSON.parse(await readFile(savedReportPath, 'utf8'));
  } catch (error) {
    const message = error instanceof SyntaxError
      ? `Clearance report "${savedReportPath}" is not valid JSON: ${error.message}`
      : `Could not read clearance report "${savedReportPath}": ${error.message}`;
    return {
      status: 'unreadable',
      report: reportName,
      inputs: ['candidate', 'baseline'].map(name => unreadableInput(name, message)),
      error: message,
    };
  }

  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    const message = `Clearance report "${savedReportPath}" must contain a JSON object.`;
    return {
      status: 'unreadable',
      report: reportName,
      inputs: ['candidate', 'baseline'].map(name => unreadableInput(name, message)),
      error: message,
    };
  }

  const checks = await Promise.all(['candidate', 'baseline'].map(async name => {
    const source = report[name];
    if (!source || typeof source !== 'object' || Array.isArray(source)) {
      return unreadableInput(
        name,
        `Clearance report "${savedReportPath}" is missing the ${name} input record.`,
        source || {},
      );
    }
    if (typeof source.blend !== 'string' || !source.blend.trim()) {
      return unreadableInput(
        name,
        `Clearance report "${savedReportPath}" must include a non-empty ${name}.blend path.`,
        source,
      );
    }
    if (typeof source.sha256 !== 'string' || !/^[a-f\d]{64}$/i.test(source.sha256)) {
      return unreadableInput(
        name,
        `Clearance report "${savedReportPath}" must include a valid 64-character hexadecimal ` +
          `${name}.sha256 hash.`,
        source,
      );
    }

    const file = path.resolve(ROOT, source.blend);
    try {
      const currentSha256 = await sha256(file);
      return {
        input: name,
        status: currentSha256 === source.sha256.toLowerCase() ? 'verified' : 'stale',
        blend: source.blend,
        recordedSha256: source.sha256.toLowerCase(),
        currentSha256,
        matches: currentSha256 === source.sha256.toLowerCase(),
      };
    } catch (error) {
      return {
        input: name,
        status: 'stale',
        blend: source.blend,
        recordedSha256: source.sha256.toLowerCase(),
        currentSha256: null,
        matches: false,
        error: error.message,
      };
    }
  }));
  const status = checks.some(check => check.status === 'unreadable')
    ? 'unreadable'
    : checks.some(check => check.status === 'stale')
      ? 'stale'
      : 'verified';
  const error = checks.find(check => check.status === 'unreadable')?.error;
  return {
    status,
    report: reportName,
    inputs: checks,
    ...(error ? {error} : {}),
  };
}

async function checkSavedReport() {
  const result = await verifySavedReport(reportPath);
  if (result.status === 'unreadable') throw new Error(result.error);
  console.log(JSON.stringify(result, null, 2));
  if (result.status === 'stale') process.exitCode = 1;
}

async function checkSavedReports() {
  const reportPaths = options('--report').map(file => path.resolve(ROOT, file));
  for (const manifest of options('--reports-manifest')) {
    const manifestPath = path.resolve(ROOT, manifest);
    const contents = await readFile(manifestPath, 'utf8');
    reportPaths.push(...contents.split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean)
      .map(file => path.resolve(path.dirname(manifestPath), file)));
  }
  const reportDirectories = options('--reports-dir');
  for (const directory of reportDirectories) {
    const absoluteDirectory = path.resolve(ROOT, directory);
    const entries = await readdir(absoluteDirectory, {withFileTypes: true});
    reportPaths.push(...entries
      .filter(entry => entry.isFile() && /\.json$/i.test(entry.name))
      .map(entry => path.join(absoluteDirectory, entry.name))
      .sort());
  }
  if (reportPaths.length === 0) {
    throw new Error(
      'Batch checking requires at least one --report path, --reports-manifest file, ' +
      'or a --reports-dir containing JSON receipts.',
    );
  }

  // Count each existing receipt file once, including aliases reached through
  // symlinks. Keep the first listed path for report details. Missing receipts
  // fall back to their resolved input path so identical missing paths still
  // deduplicate without hiding distinct unreadable paths.
  const uniqueReportPaths = [];
  const seenReceiptIdentities = new Set();
  for (const reportPath of reportPaths) {
    let identity = reportPath;
    try {
      identity = await realpath(reportPath);
    } catch (error) {
      if (!['EACCES', 'ELOOP', 'ENOENT', 'ENOTDIR', 'EPERM'].includes(error.code)) {
        throw error;
      }
    }
    if (seenReceiptIdentities.has(identity)) continue;
    seenReceiptIdentities.add(identity);
    uniqueReportPaths.push(reportPath);
  }
  const duplicateReceiptCount = reportPaths.length - uniqueReportPaths.length;
  const reports = await Promise.all(uniqueReportPaths.map(verifySavedReport));
  const status = reports.some(report => report.status === 'unreadable')
    ? 'unreadable'
    : reports.some(report => report.status === 'stale')
      ? 'stale'
      : 'verified';
  const statusCounts = {verified: 0, stale: 0, unreadable: 0};
  for (const report of reports) statusCounts[report.status] += 1;
  console.log(JSON.stringify({
    status,
    receiptCount: reports.length,
    duplicateReceiptCount,
    statusCounts,
    reports,
  }, null, 2));
  console.error(
    `Receipt totals: verified=${statusCounts.verified}, stale=${statusCounts.stale}, ` +
    `unreadable=${statusCounts.unreadable} (${reports.length} unique total; ` +
    `${duplicateReceiptCount} duplicate path(s) skipped).`,
  );
  for (const report of reports) {
    if (report.status !== 'verified') {
      console.error(`Receipt needs attention (${report.status}): ${report.report}`);
    }
  }
  if (status !== 'verified') process.exitCode = 1;
}

async function main() {
  requireBlenderVersion();
  const tempDir = await mkdtemp(path.join(os.tmpdir(), 'chest-profile-clearance-'));
  const baselineGlb = path.join(tempDir, 'baseline.glb');
  const candidateGlb = path.join(tempDir, 'candidate.glb');
  try {
    const exportRun = spawnSync(blenderBin, [
      '--background',
      '--python', EXPORT_SCRIPT,
      '--',
      '--baseline', baselineBlend,
      '--candidate', candidateBlend,
      '--baseline-glb', baselineGlb,
      '--candidate-glb', candidateGlb,
    ], {
      cwd: ROOT,
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    if (exportRun.error) throw exportRun.error;
    if (exportRun.status !== 0) {
      throw new Error(
        `Blender source export/check failed (exit ${exportRun.status}):\n` +
        `${exportRun.stderr.slice(-5000)}\n${exportRun.stdout.slice(-5000)}`,
      );
    }
    const staticLine = [...exportRun.stdout.split(/\r?\n/)]
      .reverse().find(line => line.startsWith(MARKER));
    assert(staticLine, 'Blender did not return its source-invariant receipt');
    const sourceChecks = JSON.parse(staticLine.slice(MARKER.length));
    assert.equal(sourceChecks.status, 'passed');

    const [baselineBytes, candidateBytes] = await Promise.all([
      readFile(baselineGlb),
      readFile(candidateGlb),
    ]);
    const [baselineTemplate, candidateTemplate] = await Promise.all([
      loadRigidValidation(baselineBytes),
      loadRigidValidation(candidateBytes),
    ]);

    const scenarios = [];
    for (const run of [
      template => runMakerChannel(template, 'neck'),
      template => runMakerChannel(template, 'wing'),
      runMechanicRoutine,
      template => runInspectionPose(template, 'builder'),
      template => runBuilderPowerMove(template, 'jump'),
      template => runBuilderPowerMove(template, 'thrust'),
      ...[-1, 0, 1].map(rail => template => runBuilderRailReach(template, rail)),
    ]) {
      const [baseline, candidate] = [
        run(baselineTemplate),
        run(candidateTemplate),
      ];
      scenarios.push(compareScenario(baseline, candidate));
    }

    const newIntersectingSamples = scenarios.flatMap(scenario =>
      Object.entries(scenario.newlyIntersectingSampleIndices)
        .filter(([, indices]) => indices.length > 0)
        .map(([pair, indices]) => ({
          scenario: scenario.name,
          pair,
          sampleIndices: indices,
        })),
    );
    const candidateIntersections = scenarios.flatMap(scenario =>
      scenario.candidate.pairs
        .filter(pair => pair.intersectingSamples > 0)
        .map(pair => ({
          scenario: scenario.name,
          pair: pair.pair,
          sampleCount: pair.samples,
          intersectingSamples: pair.intersectingSamples,
          baselineIntersectingSamples:
            scenario.baseline.pairs.find(item => item.pair === pair.pair)
              .intersectingSamples,
        })),
    );
    const report = {
      generatedAt: new Date().toISOString(),
      status: newIntersectingSamples.length
        ? 'warning-new-sampled-intersections'
        : 'passed-relative-to-baseline',
      statusMeaning: newIntersectingSamples.length
        ? 'At least one candidate shell pair intersects at a sampled pose where the matching baseline pose does not.'
        : 'No candidate shell pair intersects at a sampled pose where the matching baseline pose does not. Any retained contact/intersection is reported; this is not a continuous collision-free finding.',
      candidate: {
        blend: path.relative(ROOT, candidateBlend),
        sha256: await sha256(candidateBlend),
        temporaryGlbSha256: createHash('sha256').update(candidateBytes).digest('hex'),
        temporaryGlbBytes: candidateBytes.byteLength,
      },
      baseline: {
        blend: path.relative(ROOT, baselineBlend),
        sha256: await sha256(baselineBlend),
        temporaryGlbSha256: createHash('sha256').update(baselineBytes).digest('hex'),
        temporaryGlbBytes: baselineBytes.byteLength,
      },
      sourceChecks,
      blenderVersion: sourceChecks.blenderVersion,
      clearanceMethod: {
        algorithm: 'World-space triangle-to-triangle minimum separation, with triangle intersection detection and AABB-tree pruning.',
        checkedSurfaces: [
          'Breast-profile shell meshes (region=breast, role=shell).',
          'Cervical shell meshes (region=neck, role=shell), excluding the lower cervical joint-seam shells.',
          'Shoulder/mantle/forewing shell meshes (regions shoulder or wing, role=shell).',
          'Builder inspection breastplate opening, using the active inspection-pose helper at each tested separation setting.',
        ],
        excludedInterface: 'The lower cervical shell pieces are a shared attachment seam. Non-shell bearing/pin/rail meshes are also excluded from running armor-shell clearance; the unfiltered rest-pose measurements below retain their assembly-interface evidence.',
        comparison: 'The baseline source rebuild and candidate use matching 60 Hz runtime articulation formulas and deterministic controller seeds.',
        decisionBoundary: 'Engineering measurements only. Owner likeness acceptance remains separate and pending; this receipt does not decide visual approval.',
        limitations: [
          'These are sampled poses, not a continuous swept-volume collision proof.',
          'Clearance checks cover the named visible armor-shell surfaces, not every internal mechanism, deformation, tolerance stack, or manufacturing condition.',
          'No manufacturing-readiness or exhaustive collision-free claim is made.',
        ],
      },
      scenarioCount: scenarios.length,
      scenarios,
      fullAssemblyRestPoseInterfaces: {
        scope: 'Unfiltered, all-visible mesh triangles at rest; intended hardware/seam overlap is reported, not treated as shell clearance.',
        baseline: Object.fromEntries(['maker', 'mechanic', 'builder'].map(era => [
          era, measureRestPoseInterfaces(baselineTemplate, era),
        ])),
        candidate: Object.fromEntries(['maker', 'mechanic', 'builder'].map(era => [
          era, measureRestPoseInterfaces(candidateTemplate, era),
        ])),
      },
      candidateIntersections,
      newIntersectingSamplesComparedWithBaseline: newIntersectingSamples,
    };
    await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    const totals = scenarios.reduce((sum, scenario) =>
      sum + scenario.candidate.pairs.reduce((inner, pair) => inner + pair.samples, 0), 0);
    console.log(
      `${report.status}: ${sourceChecks.sourceComparison.changedMeshCountByRegion.breast ?? 0} breast meshes, ` +
      `${sourceChecks.sourceComparison.changedMeshCountByRegion.neck ?? 0} neck meshes; ` +
      `${scenarios.length} scenarios; ${totals} candidate pair-samples; report ${reportPath}`,
    );
    if (newIntersectingSamples.length) {
      console.warn(`New sampled shell intersections vs baseline: ${JSON.stringify(newIntersectingSamples)}`);
    }
  } finally {
    await rm(tempDir, {recursive: true, force: true});
  }
}

if (args.includes('--check-reports')) {
  try {
    await checkSavedReports();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
} else if (args.includes('--check-report')) {
  try {
    await checkSavedReport();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
} else {
  await main();
}
