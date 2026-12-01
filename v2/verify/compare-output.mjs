// Literal comparison: no revision overrides, metadata removal or normalization.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const [base, candidate, output] = process.argv.slice(2);
if (!base || !candidate || !output) throw Error('Usage: node compare-output.mjs BASE_DIST CANDIDATE_DIST REPORT_JSON');
async function inventory(root, prefix = '') {
  const result = {};
  for (const entry of await readdir(resolve(root, prefix), { withFileTypes: true })) {
    const path = prefix + entry.name;
    if (entry.isDirectory()) Object.assign(result, await inventory(root, path + '/'));
    else {
      const bytes = await readFile(resolve(root, path));
      result[path] = { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') };
    }
  }
  return result;
}
const a = await inventory(base), b = await inventory(candidate);
const files = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort().map(path => ({
  path, base: a[path] || null, candidate: b[path] || null,
  status: !a[path] ? 'ADDED' : !b[path] ? 'MISSING' : a[path].sha256 === b[path].sha256 ? 'IDENTICAL' : 'DIFFERENT',
}));
const report = { status: files.every(f => f.status === 'IDENTICAL') ? 'PASS' : 'FAIL',
  baseDirectory: base, candidateDirectory: candidate,
  identical: files.filter(f => f.status === 'IDENTICAL').length, total: files.length,
  files, releaseMetadata: {
    base: JSON.parse(await readFile(resolve(base, 'release.json'))),
    candidate: JSON.parse(await readFile(resolve(candidate, 'release.json'))),
  } };
await writeFile(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status: report.status, identical: report.identical, total: files.length,
  differences: files.filter(f => f.status !== 'IDENTICAL') }, null, 2));
if (report.status !== 'PASS') process.exitCode = 1;
