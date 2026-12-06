# Independent exhibit verification

The [December 4 custody decision](candidate-recovery-status.md#final-owner-directed-custody-disposition) closes the search for the original era models. The original binaries were unavailable for browser QA. First Choice remains the baseline, and likeness approval remains open.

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

For a fresh reconstruction, use two isolated checkouts at the exact revisions
above. In both checkouts use the baseline revision’s `package.json` and
`package-lock.json`, Node 24, the matching installed Vite 8.3.8 and already
available release media. Run `npm ci --offline` with a populated cache and
`npm run build` in each checkout. Leave the observed working directories
and their generated manifests intact. From the current verification source run:

```sh
node v2/verify/verify-historical-rebuild.mjs /path/to/baseline /path/to/candidate
```

The command checks both historical commit IDs, the two baseline dependency
file hashes, the installed Vite 8.3.8 and Rolldown 1.2.19 package versions,
and each output file against the archived inventories. It accounts for each checkout’s observed
dirty state in its release manifest. It reads the supplied checkouts and output
directories. The result describes the files present at verification time. It
does not establish when the builds ran or which process produced them.
Current development uses Vite 8.4.0 and the existing production build.

## Current-main root preservation follow-up

The historical 8.3.8 reconstruction above remains historical evidence. It is
not the baseline for the current root release. Current GitHub main is pinned
separately at `754bfe7a28c3898c80e8e108103af47854fa906e`, with Vite 8.4.1 and
Three.js 0.187.0. The user approved adapting this follow-up to that exact
current-main revision. No root package, lockfile, manifest-generator, plate,
or publication source is changed by this verifier.

`preservation-contract.json` pins the exact baseline revision, package files,
installed toolchain, manifest generator, and current plate source. It retains
both existing exception categories:

- `plates/index.html` is pinned to its exact current-main bytes and SHA-256.
  This covers no later plate edit.
- `release.json` may differ literally only in `revision`,
  `workingTreeDirty`, and its complete `files` inventory. Repository and
  status fields must stay unchanged.

Every other emitted path, byte count, and digest must match the reconstruction
from the pinned baseline. `compare-output.mjs` writes the full unmodified
literal comparison and both release manifests. Literal differences remain
FAIL even when the separate contract checks pass.

The regular PR test job discovers `tests/preservation-current-main.test.mjs`
through its existing `tests/*.test.mjs` command. That test covers source pins,
installed lock versions, both exception rules, metadata accuracy, unexpected
paths, and fail-closed behavior when verified release inputs are missing. It
does not rebuild or approve a release.

After this verifier is merged, check out the **actual merged commit**, not a
PR head or synthetic merge ref. Verify that commit's real revision and dirty
state, then run:

```sh
bash scripts/project-npm.sh ci
node v2/verify/preflight-preservation.mjs --installed
node v2/verify/run-preservation.mjs
```

The runner verifies all local media inputs before creating a build or temporary
worktree. It never downloads LFS or substitutes missing assets. Missing or
corrupt inputs return BLOCKED / NOT RUN (exit 2). The two builds share the
exact pinned lock and use the existing build wrapper. The output comparison is
expected to remain a literal FAIL because truthful release metadata identifies
different revisions; only the separate explicit-contract checks can pass.

Archive the new literal, result, input, and command receipts under a unique
nonignored `v2/verify/release-checks/` directory. Do not replace the historical
8.3.8 receipts. This check authorizes neither deployment nor release or
likeness acceptance. If a later release is separately authorized, bind its
served `release.json` and plate hash to this merged build using read-only
checks.
## Historical preservation merge gate (superseded baseline)

The section below records the older Vite 8.3.8 implementation retained in
task-branch history. It does not restore that toolchain or replace the newer
current-main contract and gate documented above. The active workflow runs
`tests/preservation-current-main.test.mjs` through `tests/*.test.mjs`, with the
current-main preflight before and after install. Its manually dispatched build
remains the current-main workflow; no historical reconstruction is introduced
by the branch-policy task.

The owner-approved [contract](preservation-contract.json), evaluator and mutation
tests were recovered unchanged from retained preservation commit
`b5c0b11f` (the canonical dependency restoration is included as a prerequisite).
The earlier reconstruction reports above remain historical evidence, not fresh
claims about this checkout. Vite 8.3.8 and the full canonical lock are restored
under that explicit contract; the Vite 8.4.0 adoption described above is history.
No plate or manifest-generator source was edited.

Pull requests and pushes run these offline checks in the existing `test` job:

```sh
node v2/verify/preflight-preservation.mjs
npm ci
node v2/verify/preflight-preservation.mjs --installed
node --test tests/*.test.mjs v2/verify/preservation.test.mjs
```

The bounded preflight reads five small source files, with a 1 MB per-file cap.
It pins both dependency files and the truthful metadata generator to canonical
`ff6262f692d6ef6ab32e75af3b11f562e948b7bd`, and pins the approved plate and
contract identities. It requires no Git history, LFS payload, browser or build.
Installed-version checking follows `npm ci`; unavailable optional packages are
allowed, but missing required packages and wrong installed versions fail.
Metadata mutation tests cover the evaluator and run the real manifest generator
in a small temporary Git repository, not a full exhibit build.

**Preflight PASS is only source identity PASS. Reconstruction is NOT RUN.**
There is no merge-time claim of output parity. The existing manual full
publication job is still explicit, `main`-only and downstream of `test`. After
its existing authorized media fetch, it obtains the exact canonical Git commit
without LFS smudging and runs:

```sh
node v2/verify/run-preservation.mjs
```

The same command works locally when canonical Git objects, dependencies and
the full required release-input inventory are already available. Before any
worktree or build, it checks byte counts and streaming SHA-256 for canonical
and current CG, V37, story and public LFS inputs. Missing/corrupt/pointer inputs
produce **BLOCKED / NOT RUN, exit 2**, never preservation PASS. Nothing in the
runner downloads assets or silently skips the gate.

Once inputs are verified, both builds use the lock-checked installed tree.
The canonical payload inventory must also match the original audited baseline.
The literal comparator retains full manifests and returns **FAIL / exit 1**
for the two approved differences. Only the separate approved-contract evaluator
can return **PASS / exit 0**. Literal FAIL is expected, not normalized or hidden.
New logs, raw comparison, input receipt and contract result go in a unique ignored
`outputs/preservation/run-*` directory; archived tracked receipts are not replaced.
The temporary canonical worktree is removed on success or failure.

Changing pins, the contract or the workflow itself still requires owner review;
these checks are not a substitute for branch protection or review of guard code.
No keyboard browser, screen-reader, model-retention or delivery-archive checks
are added in this lane.

### Local integration verification — December 4, 2026

- **PASS:** exact canonical dependency bytes, approved plate/contract and
  unchanged metadata-generator identities; `npm ci` and installed lock checks.
- **PASS:** all 106 root/preservation tests, zero skipped, including source
  mutation rejection, metadata generation and missing-input exit behavior.
- **PASS:** fresh offline reconstruction after verifying 114 distinct required
  local input identities. Both builds emitted 169 paths; all 168 canonical
  non-manifest outputs matched the original audit.
- **Literal FAIL:** 167 identical paths; only `plates/index.html` and
  `release.json` differed. **Approved-contract PASS:** all ten checks.
- **PASS:** theme, publication-boundary and presentation verifiers, plus the
  focused raw-comparator regression test. The development server restarted
  successfully with Vite 8.3.8. A screenshot confirmed the exhibit loaded;
  no new keyboard/browser interaction review was performed.
- **PASS (after reconnection):** remote merge validation in
  [pull request 151](https://github.com/OKHP3/murderbird-uncaged/pull/151),
  [Validate run](https://github.com/OKHP3/murderbird-uncaged/actions/runs/47462702045).
  The test job passed; build and deploy were correctly skipped for the PR.
- **NOT RUN:** actual merged-revision reconstruction and deployment.
  A passing PR check does not establish a merged or published release.

These results concern the local working tree (including its truthful dirty
state), not a clean merged release. The latter remains a separately queued
check. No binary-delivery acceptance or artistic approval is inferred.

### December 5 clean local-commit check — canonical merge still blocked

The [fresh retained receipts](release-checks/2026-12-05-df155eb2/README.md)
record local `df155eb28f602b08f90b6c88397ecc0fa6d34d7d` with observed
`workingTreeDirty: false`: approved-contract PASS, literal FAIL, 167/169
identical files and only the two approved exceptions. All 106 tests passed.
This does **not** close actual merged-release verification. At that check,
read-only observations found canonical GitHub `main` at
`db14ed94d981ea775c6cda36fb957a82ecb7d2d4`. The linked record retains exact
identities, full manifests, remaining differences and the next action known
at that time. No merge, push, publication or served production identity check
was performed.

### December 5 live-main correction — restoration tooling still absent

A fresh read-only check found PR #151 merged at
`a3a1320014062070467cf1132f104e399a93fae0`, now an ancestor of current
GitHub `main` at `754bfe7a28c3898c80e8e108103af47854fa906e`. Its actual change
adds the historical output verifier; it does not add the root preservation
runner or contract. Local restoration commit `df155eb2` is not on current
`main`, which pins Vite 8.4.1. The local contract pins Vite 8.3.8, conflicting
with the current project register's Vite 8.4.0 development / 8.3.8 historical
reconstruction decision. No new restoration approval is inferred.

Therefore the actual merged-release reconstruction remains **BLOCKED**, not
PASS: the exact command and contract from this task do not exist at the
verified merged target. The [live-main handoff](release-checks/2026-12-05-merged-a3a132/README.md)
records the PR identity, target ancestry, missing files, checks not run, and
the decision needed. The earlier clean local receipts remain scoped only to
`df155eb2`; they do not describe current GitHub `main`. No build, publication,
or served-release check was performed.
