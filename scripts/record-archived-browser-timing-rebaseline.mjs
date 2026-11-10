import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { basename, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  archivedBrowserTimingDigest,
  createArchivedBrowserTimingRebaseline,
  validateArchivedBrowserTimingMeasurements,
  validateBrowserTimingProvenance,
} from './validate-device-performance-receipt.mjs';

const PROJECT_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const DEFAULT_BASELINE = resolve(PROJECT_ROOT, 'tests/fixtures/archived-browser-timing-baseline.json');
const USAGE = [
  'Usage: node scripts/record-archived-browser-timing-rebaseline.mjs',
  '  --report <corrected-archived-report.json>',
  '  --prior <previous-report.json>',
  '  --reason "<12-240 character single-line explanation>"',
  '  [--baseline <timing-baseline.json>]',
].join('\n');

function parseArgs(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 1) {
    const name = args[index];
    if (name === '--help') return { help: true };
    if (!['--report', '--prior', '--reason', '--baseline'].includes(name)) {
      throw new Error(`Unknown option: ${name}\n${USAGE}`);
    }
    if (Object.hasOwn(options, name)) throw new Error(`Option may only be provided once: ${name}`);
    const value = args[index + 1];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${name}`);
    options[name] = value;
    index += 1;
  }
  for (const required of ['--report', '--prior', '--reason']) {
    if (!options[required]) throw new Error(`Missing required option: ${required}\n${USAGE}`);
  }
  return options;
}

async function readJson(path, label) {
  let contents;
  try {
    contents = await readFile(path, 'utf8');
  } catch (error) {
    throw new Error(`Cannot read ${label} at ${path}: ${error.message}`);
  }
  try {
    return JSON.parse(contents);
  } catch (error) {
    throw new Error(`Cannot parse ${label} at ${path}: ${error.message}`);
  }
}

function validateReport(report, label) {
  if (!report || typeof report !== 'object' || Array.isArray(report)) {
    throw new Error(`${label} must contain a JSON object.`);
  }
  const errors = validateBrowserTimingProvenance(report);
  if (errors.length) throw new Error(`${label} is invalid:\n- ${errors.join('\n- ')}`);
}

function projectRelativeReportPath(reportPath) {
  const pathFromRoot = relative(PROJECT_ROOT, reportPath);
  if (!pathFromRoot || pathFromRoot === '..'
    || pathFromRoot.startsWith(`..${sep}`) || pathFromRoot.startsWith(sep)) {
    throw new Error('The corrected report must be inside this project so its baseline key is stable.');
  }
  if (!pathFromRoot.split(sep).join('/').startsWith('assets/audit/')
    || basename(reportPath) !== 'browser-validation.json') {
    throw new Error('The corrected report must be an archived browser-validation.json under assets/audit/.');
  }
  return pathFromRoot.split(sep).join('/');
}

async function recordRebaseline(options) {
  const correctedPath = resolve(PROJECT_ROOT, options['--report']);
  const priorPath = resolve(PROJECT_ROOT, options['--prior']);
  const baselinePath = resolve(PROJECT_ROOT, options['--baseline'] ?? DEFAULT_BASELINE);
  const archivePath = projectRelativeReportPath(correctedPath);
  const [corrected, prior, baseline] = await Promise.all([
    readJson(correctedPath, 'corrected report'),
    readJson(priorPath, 'prior report'),
    readJson(baselinePath, 'timing baseline'),
  ]);
  validateReport(prior, 'Prior report');
  validateReport(corrected, 'Corrected report');
  if (!baseline || typeof baseline !== 'object' || Array.isArray(baseline)) {
    throw new Error('Timing baseline must contain a JSON object.');
  }
  if (!Object.hasOwn(baseline, archivePath)) {
    throw new Error(`${archivePath} is not recorded in the timing baseline.`);
  }

  const entry = baseline[archivePath];
  const historyErrors = validateArchivedBrowserTimingMeasurements(
    { [archivePath]: prior },
    { [archivePath]: entry },
  );
  if (historyErrors.length) {
    throw new Error(`Prior report does not match the recorded timing history:\n- ${historyErrors.join('\n- ')}`);
  }
  const rebaseline = createArchivedBrowserTimingRebaseline(prior, corrected, options['--reason']);
  const originalDigest = typeof entry === 'string' ? entry : entry.digest;
  const priorRebaselines = typeof entry === 'object' && entry !== null
    ? entry.rebaselines ?? []
    : [];
  baseline[archivePath] = {
    ...(typeof entry === 'object' && entry !== null ? entry : {}),
    digest: originalDigest,
    rebaselines: [...priorRebaselines, rebaseline],
  };

  const temporaryPath = `${baselinePath}.${process.pid}.tmp`;
  try {
    await writeFile(temporaryPath, `${JSON.stringify(baseline, null, 2)}\n`, { flag: 'wx' });
    await rename(temporaryPath, baselinePath);
  } catch (error) {
    await rm(temporaryPath, { force: true });
    throw new Error(`Could not safely update timing baseline: ${error.message}`);
  }
  return {
    archivePath,
    before: rebaseline.before.digest,
    after: rebaseline.after.digest,
    correctedDigest: archivedBrowserTimingDigest(corrected),
  };
}

async function main() {
  try {
    const options = parseArgs(process.argv.slice(2));
    if (options.help) {
      console.log(USAGE);
      return;
    }
    const result = await recordRebaseline(options);
    console.log(`PASS ${result.archivePath}: recorded timing correction.`);
    console.log(`Before: ${result.before}`);
    console.log(`After:  ${result.after}`);
  } catch (error) {
    console.error(`FAIL ${error.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
