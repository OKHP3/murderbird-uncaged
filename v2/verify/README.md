**Final custody disposition (December 4):** [Original recovery remains blocked](candidate-recovery-status.md#final-owner-directed-custody-disposition).
Owner-directed written closeout is complete; original-candidate browser QA was
not run. First Choice remains baseline only; likeness is NOT ACCEPTED.
No candidate was selected or promoted. Earlier recovery-wait instructions are
superseded by that disposition, not evidence of a verification pass.

# Independent exhibit verification

## Subsequent owner-approved preservation resolution

The original report below and `root-output-comparison.json` remain unchanged
as historical evidence. The owner subsequently approved restoring Vite 8.3.8,
retaining the exact keyboard fix, and allowing truthful release metadata.
The fresh root builds pass that explicit contract: **167 identical files,
no added/missing paths, two approved literal differences**.
Literal parity remains **FAIL**, not PASS.
See [preservation resolution](preservation-resolution.md),
[approved contract](preservation-contract.json),
[fresh literal comparison](preservation-literal-comparison.json), and
[contract result](preservation-result.json).
This resolves only the root-preservation blocker under that contract;
it does not clear candidate, likeness, release or publication gates.

## Original independent report

**December 4 recovery check:** [Candidate recovery status](candidate-recovery-status.md).
Local GLBs are now present but match replacement contracts, not the original
identities audited below. Exact-original recovery and candidate testing remain
blocked; do not treat current-file presence as resolution of the earlier gate.

**Overall gate: FAIL / candidate browser verification BLOCKED.**
This is a completed verification report, not a release approval.
Likeness remains **NOT ACCEPTED**. Nothing was merged or published.

## Tested inputs and ownership

Run date: December 1, 2026 (UTC). Integrated input:
`e70439d7414e163eb18c4347c44af7639bc93e4b`.
Exact audited canonical base:
`ff6262f692d6ef6ab32e75af3b11f562e948b7bd`.

Only `v2/vite.config.js` and `v2/verify/` were authored in this lane.
Root configuration, package manifests, viewers, geometry, surfaces, protected
media and publication settings were not edited. The existing root development
workflow was started without changing its command.
No LFS download, dependency addition, merge, push or publication was performed.
Selected mode and actual billed use are not observable; no mode/billing change
or paid fallback was requested.

Evidence:

- [Check results](checks.json): exact commands, exits and log hashes.
- [Input identities](input-identities.json): dependency versions, selected
  contracts, local canonical input hydration and Git's observed dirty status.
- [Literal output comparison](root-output-comparison.json): every emitted path,
  bytes and SHA-256 on both sides, including both complete release manifests.
- [Browser results](browser-results.json): actual tested model/camera/reference
  identities, browser, observed renderer, functional checks and timing.
- `outputs/`: ignored build trees, full command logs and local screenshots.
  Those generated files do **not** transfer in a Git merge; the JSON receipts
  and this report do.

## Results

| Check | Result |
|---|---|
| Root `npm ci` | PASS; locked install, audit reported zero vulnerabilities |
| Root `npm run build` | PASS; 169 files, including `release.json` |
| `node --test tests/*.test.mjs` | PASS; 74 tests, zero skipped |
| `node scripts/verify-publication.mjs` | PASS; 169 allowed files, 16 exact V37/story assets, 96 CG assets |
| `node scripts/verify-theme-release.mjs` | PASS; four hydrated audio files |
| `node scripts/verify-presentation.mjs` | PASS |
| Existing v2 contract/viewer tests | PASS; 11 tests |
| New comparison/build-allowlist tests | PASS; two tests |
| Exact canonical locked install and build | PASS with dirty-status warning below; 169 files |
| Complete root-output byte parity | **FAIL**, not metadata-only |
| Default v2 material-candidate build | **BLOCKED**; exit 1, missing Advanced GLB |
| Explicit First Choice separate build | PASS; 20 allowlisted files; not a v2-candidate pass |
| Built baseline preview and browser controls | PASS within the limited scope below |
| Actual three material-candidate browser runs | **BLOCKED**, all three GLBs absent |
| Physical ASUS, hardware GPU, physical phone, screen reader | NOT RUN |

Root builds emit the existing large-chunk warning. The canonical lock selects
Vite **8.3.8**, integrated lock **8.4.0**; both use Three.js **0.186.1**.
Observed Node **24.22.3**, npm **11.19.1**. No dependency versions were changed here.

## Literal v1.1 preservation failure

Both builds emitted 169 files. The union contains 177 paths:
**156 identical, eight canonical-only, eight integrated-only, five changed
at the same path**. Thus 13 canonical files are not preserved byte-for-byte.
Every path is included in the comparison; none is excluded as metadata.

Canonical-only and integrated-only paths are eight JavaScript bundle pairs:
RoomEnvironment, cg, cg-viewer, two exhibit chunks, folio, preload-helper and
three.module. Their content-addressed names and payload hashes differ.
The five changed shared paths are:

1. `index.html`
2. `folio.html`
3. `cg.html`
4. `plates/index.html`
5. `release.json`

**Confirmed:** the integrated source changes the Vite package/lock and the
Living Plates keyboard behavior relative to the audited base.
**Inferred:** the Vite update explains the rebundled JavaScript and HTML asset
references. No controlled toolchain substitution was performed to turn that
inference into a causal proof.
**Confirmed:** `plates/index.html` includes the separately authorized keyboard
fix; that authorization does not itself waive literal byte preservation.

The release revisions differ, as expected:
canonical `ff6262f692d6ef6ab32e75af3b11f562e948b7bd` versus integrated
`e70439d7414e163eb18c4347c44af7639bc93e4b`.
Both emitted `workingTreeDirty: true`; neither was overridden.
The integrated build saw the newly authored QA files.

Canonical reconstruction used a detached worktree at the exact audited commit,
with LFS smudge disabled. **165 already-local payloads** were reused only after
matching the committed pointer's byte count and SHA-256. No network LFS
hydration occurred. Two unrelated source assets remained pointers: the historical
locked composite and the V37 native `.blend`; neither blocked the build.
Git's porcelain status nevertheless marks the copied hydrated files modified,
while `git diff --exit-code` reports zero content differences. This observed
worktree-status limitation explains the canonical dirty flag but is **not**
normalized away or represented as a pristine-release build.

All runtime media matching is visible in the full per-file report. Passing
publication/theme checks proves intended asset identity and boundary, **not**
literal parity, deployment identity or permission to release.

## Candidate identity and missing inputs

The current `v2/compare/candidate.json` still selects
`first-choice-baseline`, 54,411,132 bytes, SHA-256
`88ff5f671a7359c04177b77c3dc01630491189f58d24e6bc0d85d7ed98ccd12e`.
The separate default build deliberately requests the material candidate and
fails explicitly instead of substituting that baseline.

All three material contracts exist, but their referenced binaries do not:

| Contract ID | Declared bytes | Binary path |
|---|---:|---|
| `surfaces-01-maker` | 22,734,448 | `v2/model/materials/outputs/surfaces-01-maker.glb` |
| `surfaces-01-mechanic` | 25,686,272 | `v2/model/materials/outputs/surfaces-01-mechanic.glb` |
| `surfaces-01-builder` | 25,889,168 | `v2/model/materials/outputs/surfaces-01-builder.glb` |

These are **declared**, not independently measured sizes/hashes. Contract hashes
are retained in the input receipt. Missing binaries were not regenerated,
downloaded or replaced. This lane cannot certify their geometry, surfaces,
rendering, loading speed or three-era operation.

## Separate build and preview

The new config uses only the existing Vite installation. It emits an explicit
runtime allowlist with the viewer's native modules, five required Three.js
modules, selected embedded GLB, identity/camera data and six pinned stills.
All seven reference pins, including the continuity film, are checked; the film
is not emitted. Public files, records, source archives and model work directories
are never copied wholesale.

Expected candidate command (currently fails for missing input):

```sh
npx --no-install vite build --config v2/vite.config.js
```

Explicit diagnostic baseline, never a candidate substitute:

```sh
V2_CANDIDATE_JSON=v2/compare/candidate.json \
  npx --no-install vite build --config v2/vite.config.js
npx --no-install vite preview --config v2/vite.config.js --port 3002
# http://127.0.0.1:3002/v2/
```

To verify another recovered era without editing the shared selection:

```sh
V2_CANDIDATE_JSON=v2/model/materials/surfaces-01-maker-candidate.json \
  npx --no-install vite build --config v2/vite.config.js
```

Build outputs live only in ignored `v2/dist/`; root `dist/` and root config are
not used by this build. The preview serves only that built directory.
Final probes returned 404 for `/.git/config`, `/records/v2-ledger.md` and
`/v2/model/materials/asset-transfer.json`, and 200 for the selected model/module.
An early default SPA-preview probe returned the public redirect HTML (not
private content) for a missing path; `appType: 'mpa'` now makes those paths 404.

Re-run local focused checks after a build:

```sh
node --test v2/verify/verification.test.mjs
node v2/verify/compare-output.mjs BASE_DIST dist COMPARISON_JSON
```

Browser runner requires an existing Chromium exposing loopback CDP port 9227
and the isolated preview on 3002. No new browser dependency is installed.
The supplied runner assumes First Choice and explicitly labels that scope;
do not reuse its result as a material-candidate acceptance.

## Browser, accessibility and timing limits

Observed browser: **Headless Chrome 155.0.8059.79**, Linux x86_64 container.
Observed WebGL 2 renderer:
**ANGLE / Vulkan 1.3.0 / SwiftShader Device (Subzero), software**.
No hardware GPU or ASUS device was measured.
Camera contract: `w2-cameras-1`, identity and hashes in the browser receipt.

On the built **First Choice baseline**:

- Focus-visible viewer arrows step the camera; modified arrows do not.
  Tab and Shift+Tab leave the viewer.
- 1280×800, 320×640, 390×844 and 844×390 emulated viewports have no horizontal
  overflow. These are not physical-mobile or touch-device acceptance.
- Neutral/exhibit images differ; explicit turntable start/stop and reset work.
- Maker and Mechanic correctly show pinned reference art, not manufactured
  baseline era renders. Advanced returns to the supplied model.
- Reduced motion disables the turntable while retaining fixed camera selection.
- Chromium's accessibility tree exposes the main region, named Era/Camera/
  Lighting controls and status region. No screen reader or full WCAG audit.
- Blocking model loading produces a still reference with the viewer removed
  from tab order; retry restores the model.
- Forced WebGL unavailability leaves useful reference/era controls and disables
  inactive lighting/camera navigation.
- No uncaught runtime exceptions were observed.

The baseline became interactive in approximately **4.14 seconds** in this
single uncached local sample, including polling and software initialization.
A two-second turntable observation yielded only **two RAF interval samples**,
with maximum/median/p95 around **1,066.6 ms**. This is a **WARN: severe software
rendering stall and insufficient performance sample**, not a smoothness pass,
GPU frame-time measurement, FPS guarantee or device benchmark. No candidate
performance figures are available. The raw observation is retained.

The managed screenshot additionally showed the baseline visibly rendered and
labelled “NOT a v2 candidate”; its console warned of software WebGL fallback
and a ReadPixels GPU stall. It does not establish hardware rendering.

## Exact release blockers and coordinator next action

1. **Literal preservation fails.** Coordinator/owner must resolve or explicitly
   revise the preservation gate for the root toolchain, keyboard output and
   revision metadata. This lane cannot waive it or edit the root to conceal it.
2. **Material inputs unavailable.** Recover the three exact GLBs from the
   producer's retained delivery, verify their declared pins, then assign actual
   per-era builds and browser checks. Hashes alone do not recover binary bytes.
3. **Candidate viewer not selected.** The current shared selector is First
   Choice; coordinator/viewer owner must establish the intended candidate
   integration rather than call the baseline a material-candidate preview.
4. **Performance/device evidence missing.** Obtain an adequately sampled
   candidate run on named hardware if that is an acceptance requirement;
   software-container observations cannot satisfy an ASUS claim.

Return this report to the coordinator for the already planned owner-review
package, carrying these blockers unchanged. No artistic acceptance is inferred.

## Historical root exhibit rebuild with Vite 8.3.8

The [second literal comparison](preservation-literal-comparison.json) records a
rebuild of baseline `ff6262f692d6ef6ab32e75af3b11f562e948b7bd` and candidate
`c5121c92a022ac3ac5bda74c3d7ee16c9252dedc` with the baseline toolchain on
both sides (Vite 8.3.8 and Rolldown 1.2.19). Both recorded worktrees were dirty.
The [first comparison](root-output-comparison.json) records the earlier run
with different toolchains.

Exactly 167 of 169 files matched in the second run. Both builds produced the
same paths. The Living Plates keyboard fix changed `plates/index.html` from
35,529 to 36,243 bytes. The generated `release.json` recorded the candidate
revision and the updated plate digest and length. The literal result is
**FAIL**. The historical review allowed these two differences for this
reconstruction. Current development retains Vite 8.4.0 as adopted in
[PR #111](https://github.com/OKHP3/murderbird-uncaged/pull/111).

An independent Mac rebuild reproduced all 169 candidate files and all 168
baseline payload files byte for byte. Its clean baseline checkout accounts
for the different baseline manifest. Run
`node --test tests/root-preservation-evidence.test.mjs` to verify the archived
inventories and their literal outcome. For fresh builds, run
`node v2/verify/compare-output.mjs BASE_DIST CANDIDATE_DIST REPORT_JSON`.
