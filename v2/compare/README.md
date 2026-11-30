# Fixed-camera comparison contract

Private W2 diagnostic tool, not the final viewer. Likeness is **NOT ACCEPTED**.
Only `v2/compare/` and `v2/scripts/` are implementation inputs; no v1.1 imports.
Uses installed Three.js 0.186.1 and Node built-ins. No dependency installation
or model/material changes are part of these scripts.

## Start

From the repository root:

```sh
node v2/scripts/inputs.mjs acquire
node v2/scripts/inputs.mjs
node --test v2/scripts/contracts.test.mjs
PORT=3001 node v2/scripts/serve.mjs
```

The acquisition command downloads only the seven exact W1 URLs. Each original
must match W1's expected and actual bytes/SHA-256. A mismatch aborts; existing
invalid files are never overwritten. Files go to
`v2/compare/outputs/inputs/`, already excluded from Git and deployment.
This resolves the fork's missing reference bytes without changing W1's lane,
manifest or originals. W1's video-frame and sheet derivatives are not used or
recreated; all seven original pins, including its exact public film, are verified.
Only stills are drawn. The film is never replaced by another First Choice film.

The server verifies every input **before listening**, caches verified bytes,
and exposes only named routes. It does not expose the repository filesystem,
private films, source ledgers or arbitrary GLB paths. Changed inputs require a
restart; a running page intentionally cannot see newly replaced bytes.

Keep v1.1 on its existing port. Visit this standalone server on port 3001 for
local diagnostic checks. No root Vite configuration or publication changes.

## Frozen interoperability

- `contract.json`: schema version 1; camera revision `w2-cameras-1`.
  Projection is perspective 30°, aspect 600/720, near .025, far 75, DPR 1.
  Azimuth is around native +Y, with zero on +Z; position is
  `target + distance * [sin(az)*cos(el), sin(el), cos(az)*cos(el)]`.
  Cameras always look at the recorded target. No orbit drag or automatic fit.
- Three hero keys: `canon`, `july`, `maker`. Eight turntable azimuths, 45° apart.
  Neutral/exhibit lights are explicit reproducible fixtures, not a recreation
  of the final exhibit's environment. Original embedded materials are untouched.
- These are approximate illustration-derived camera directions, not physically
  calibrated lenses. Canon and Maker get explicit fixed bird-area reference
  crops; July is restricted to its head. Crops only affect diagnostic drawing,
  not source files. Originals remain accessible by their named reference routes.
- `regions` freezes six rectangular reference/candidate ROIs in top-left
  normalized coordinates. Each close-up is derived from the same registered
  full render; it does not auto-frame the region. Rectangles include background,
  neighboring anatomy and occlusion. They are **not** segmented masks or IoU.
- No per-iteration camera/ROI edits. A justified calibration revision requires
  a new revision, retained old contract and re-capture of **both** baseline and
  candidate. Never tune framing to hide a candidate's silhouette.
- Native coordinates, units and default rest pose are frozen. Animations,
  normalization, recentering and root transformations are not applied.
  A GLB containing support props retains them; no cleanup is silently performed.
- Viewer/forms lanes consume the public JSON contracts, not comparison page
  internals. They must not edit these lane-owned contracts.

### Loading another candidate

Copy `candidate.json` to a new public JSON file under the producing lane's
ownership. Retain `schemaVersion:1`, a lowercase hyphenated `id`, the descriptive
`label`, `era` (`maker`, `mechanic`, `builder`), repository-relative `.glb` path,
exact integer byte count, lowercase SHA-256, `source`, `transform:"identity"`,
and `pose`. Then:

```sh
PORT=3001 node v2/scripts/serve.mjs path/to/candidate.json
```

The selected GLB must be complete GLB 2 with embedded resources. External file
or network dependencies are rejected, as are escaping/symlinked-outside paths,
missing files, LFS pointers and mismatched identity. `builder` means Advanced.
The supplied baseline matches the publication pin in
`atelier/delivery/study-manifest.json`.

Capture baseline and candidate into separate fresh output directories with the
same camera-contract hash. Compare matching hero, turntable and region filenames.
The capture's identity labels distinguish runs; sheet labels use the loaded
candidate ID, never an inferred acceptance label.

## Playwright capture

Playwright is required but is **not bundled, auto-downloaded or auto-installed**.
Supply an approved existing ESM entry point through `PLAYWRIGHT_MODULE`, or have
an approved installation resolvable as `playwright`. Use existing Chromium:

```sh
COMPARE_URL=http://127.0.0.1:3001/ \
PLAYWRIGHT_MODULE=/absolute/path/to/playwright/index.mjs \
node v2/scripts/capture.mjs v2/compare/outputs/baseline-run
```

The output directory must not exist. Expected outputs:

- Three hero reference/candidate pairs under both lights; combined hero sheet.
- Eight full-bird images and a 4×2 turntable sheet under each light.
- Six reference/candidate rectangular close-up pairs under each light.
- `regions.csv`: twelve rows, pinned identity/camera hashes, evidence filename,
  blank score and `UNSCORED_NOT_ACCEPTED`. A blank is deliberately not a zero.
- `receipt.json`: candidate and all reference pins, camera hash/revision, source
  commit, capture date, actual browser/Three/WebGL vendor/renderer, launch flags,
  projection/transforms per view, output hashes, errors and reload comparison.

The unchanged model is reloaded and its camera, projection and PNG bytes
must match exactly in the **same environment**. Different browser/GPU versions
can change pixels. Do not compare hashes across environments as a likeness test.
SwiftShader is software rendering: no hardware frame-time or performance claim.
No CSV score or reproducibility result implies artistic acceptance.
Keep only one active 3D browser during software-render capture. Do not run the
managed screenshot browser concurrently; one such concurrent check had a
reload-byte mismatch (cause unconfirmed), whereas the serialized final run
passed. Partial unsuccessful output directories are retained, not promoted.

Verify retained evidence without rendering again:

```sh
node v2/scripts/verify-evidence.mjs v2/compare/outputs/baseline-run-03
```

This verifies all 47 recorded file hashes, 22 views, twelve CSV rows, the current
input/camera identities, exact producer script bytes, and reload repeatability.
Changing producer scripts invalidates this evidence rather than silently
reusing it. A different checkout can reproduce the inputs/captures; ignored
binary outputs and isolated Playwright tooling do not transfer with Git.

## Validation status

- PASS: seven originals reacquired with exact bytes and SHA-256.
- PASS: baseline GLB matches its existing publication pin.
- PASS: three Node contract/identity/exclusion tests.
- PASS: allowlisted server responds; `/.git/config` returns 404.
- PASS: preview screenshot shows pinned canon beside the rendered baseline,
  explicit identity/scope controls and NOT ACCEPTED copy.
- PASS: approved isolated Playwright 1.65.1 capture under existing Chromium
  155.0.8059.79; final run `outputs/baseline-run-03/`. Hero sheets, both
  eight-angle sheets, twelve regional pairs and the scorecard CSV were produced.
- PASS: exact unchanged reload camera, projection and PNG hash; 47 evidence
  file hashes and current input/producer identities verified.
- WARN: one concurrent screenshot/capture reload-byte mismatch; retained partial
  output, no acceptance inference. Final serialized capture passed.
- NOT RUN: root build/byte parity; no v1.1 imports, configuration or source were
  changed. Full integration/production parity belongs to the planned QA task.

All binary inputs and generated evidence are workspace-only. Hashes are not a
backup; no cross-fork transfer or off-machine durability is promised. Preserve
selected local evidence before deleting this workspace. No LFS or publication.

See [receipt.md](receipt.md) for the frozen handoff and public evidence hashes.
