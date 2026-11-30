# W6 separate viewer receipt

## Delivered scope

New viewer entry: `v2/index.html`; all implementation, tests and this receipt are
under `v2/src/`. No v1.1 code/imports, root config, dependencies, model/material
files, comparison contracts, references, archives or production workflows changed.

Implementation base: `0cba2aa47679b1ebacc2d1146aa31810f11b952c`.
Model/camera sources are the frozen public contracts:
`v2/compare/candidate.json`, `v2/compare/contract.json`,
`v2/reference/manifest.json`. No comparison-page internals are imported.

## Model and era truth

Default input is **unchanged First Choice baseline, not a v2 candidate**:

- SHA-256 `88ff5f671a7359c04177b77c3dc01630491189f58d24e6bc0d85d7ed98ccd12e`
- 54,411,132 bytes, internal era `builder` (Advanced)
- Camera revision `w2-cameras-1`, identity transform, native coordinates and rest pose.

No normalization, auto-fit, model animation, recoloring or era-material invention.
The baseline's support prop is retained. Maker and Mechanic select their pinned,
hash-verified original stills and explain that their models are not supplied.
The era/model identity, camera revision and complete hashes are visible.
Likeness remains **NOT ACCEPTED**.

A coordinator can select a later era-specific candidate using a new validated W2
candidate JSON as the server's first argument. This version intentionally accepts
one manifest at a time, not an invented three-era model bundle. W5/W7 must provide
and verify real era assets before claiming three interactive era models.

## Standalone preview / W7 integration

From repository root with existing Node/Three.js:

    PORT=3002 node v2/src/serve.mjs

Open `http://127.0.0.1:3002/v2/`. Default binding is loopback. For an approved
Replit development service only, set `HOST=0.0.0.0` and its assigned `PORT`; do not
replace the v1.1 workflow or publish this service.

The server validates before listening, freezes its byte cache, and exposes only
the viewer's explicit code/data/module/still routes. It reads the seven exact
original pins from already-existing `media/` bytes, without downloading, copying
or modifying binaries. The model is supplied from its validated repository-local
manifest path. External GLB resources and escaping paths are rejected.
The video pin is verified but no film route is served.

Protected-path probes returned 404 for Git metadata, records, this receipt,
browser QA code and the video; the named identity endpoint returned 200.
Reference/model identities are verified again in the browser. Renderer failures,
lost contexts, failed requests and identity mismatch never silently load another
model. The explicit Retry control can restore a failed model load.

W7 owns final service/build configuration and protected-output byte comparison.
Do not just append this entry to the production root Vite configuration: the
viewer needs its allowlisted `data/`, `reference/` and module URLs, or a separately
validated static packaging equivalent. The smoke bundle is not a complete binary
delivery. No source records or private files belong in that package.

## Verification

- PASS: 74 combined Node tests: 66 current root tests plus 8 new viewer tests.
- PASS: syntax and Vite 8.3.8 viewer-only bundling, using a programmatic
  `configFile:false`, `publicDir:false` build into ignored local QA output.
- PASS: the entire browser matrix in `browser-check.mjs`, using existing local
  Chrome 155.0.8059.79 with ANGLE/SwiftShader.
- PASS: desktop 1280×800, portrait 320×640 and 390×844, landscape 844×390;
  no horizontal overflow, useful labeled controls, visible keyboard focus,
  viewer-only arrows, modifier preservation and Tab/Shift+Tab exit.
- PASS: real render differences under neutral/exhibit lighting; deliberate
  turntable start, movement, pause and reset.
- PASS: truthful Maker/Mechanic stills, reduced-motion disabling of automatic
  turntable while preserving fixed cameras.
- PASS: forced model-request failure retains a still and Retry restores the
  verified model; forced no-WebGL skips inactive camera focus and leaves era
  still selection useful.
- PASS: desktop screenshot inspection of the actual served route and narrow
  captured layout; no browser runtime exceptions in the passing matrix.

The first check found one missing allowlisted Three.js transitive module, which
was added. Subsequent harness corrections waited for media-query/DOM readiness
and forced a new document rather than a hash-only navigation for the no-WebGL
test. No second viewer design or model iteration was started.

Warnings / not verified:

- SwiftShader is software rendering, not physical ASUS, phone or GPU measurement.
- No screen-reader, Safari or Firefox acceptance is claimed.
- The existing Three.js-derived scene chunk exceeds Vite's 500 kB advisory.
- Full root release checks and literal v1.1 output identity remain W7, not claimed
  from this viewer-only smoke build. Remote CI and deployment were not run.
- Actual dollars/mode are not agent-observable; the requested W6 allocation is
  $3 total under the shared owner-monitored pool. No purchase or new service.

Private reproducible evidence is generated under `.local/qa/v2-viewer174/`,
already ignored: `evidence.json`, layout JPEGs, forced-fallback JPEG and smoke
bundle. No binary was added to Git or a public runtime directory.

The node browser checker uses CDP at port 9227 with an approved existing local
Chromium; it does not install software. It deliberately is not a browser route.
Run `node --test v2/src/viewer.test.mjs` for the dependency-free contract checks.
The application does not expose automation-only global hooks.

Next owner: W7 integration/QA. Freeze the later selected model/material manifests,
wire the isolated service/static packaging, run broader checks and literal
protected-output comparison. Artistic acceptance and publication remain owner-only.
