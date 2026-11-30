# Forms lane — preflight stopped before geometry

Historical preflight status: **BLOCKED / NOT COMPLETE. Likeness NOT ACCEPTED.**

**Continuation:** the owner subsequently answered **“Restore the comparison
setup.”** The seven exact local originals were copied into the existing harness
cache and the previously approved Playwright 1.65.1 / playwright-core 1.65.1
packages were restored into excluded isolated tooling. No root dependency
changed. This resolves the setup blocker below; it does not approve a silhouette.
See the later primary checkpoint receipt for current progress.

Input revision: `0cba2aa47679b1ebacc2d1146aa31810f11b952c`.
The working tree was clean on entry. This receipt is the only delivered change.
No donor selection, visual iteration, silhouette checkpoint, secondary layering,
candidate freeze or surface-lane handoff has occurred.

## Confirmed checks

- **PASS:** all seven originals already in `media/` match the exact byte counts
  and SHA-256 pins in `v2/reference/manifest.json`. No download is necessary.
  Image paths are `media/cg-references-{locked-canon.jpg,candidate03.png,july-head.png,maker.png,mechanic.png,builder.png}`;
  video is `media/murderbird-first-choice-635f0e15.mp4`.
- **PASS:** frozen `v2/compare/contract.json` remains
  `6e236ba98728c4fc1c433c67c8455000863f7d222db7eac5dc3c2f3134e54aae`.
- **PASS:** `node --test v2/scripts/contracts.test.mjs`: three tests passed.
  These validate contracts and exclusions, not rendered evidence or likeness.
- **BLOCKED:** `node v2/scripts/inputs.mjs` fails with `ENOENT` for
  `v2/compare/outputs/inputs/locked-canon.jpg`. The entire harness input-cache
  directory and W1 binary directory are absent from this fork.
- **BLOCKED:** `playwright` cannot be resolved (`ERR_MODULE_NOT_FOUND`).
  The previously documented isolated
  `v2/compare/outputs/tooling/node_modules/playwright/index.mjs` is absent.
  No new dependency was installed.

## Immutable donor inventory

| Path | Bytes | SHA-256 |
|---|---:|---|
| `atelier/delivery/first-choice.blend` | 19766843 | `019949c70a8aaff3314244b5fc222d9332dcaf23a24ff208576d52791395ae95` |
| `atelier/delivery/first-choice.glb` | 54411132 | `88ff5f671a7359c04177b77c3dc01630491189f58d24e6bc0d85d7ed98ccd12e` |
| `media/cg-retained04-builder-murderbird-recursive-builder.blend` | 199117194 | `9de7c4d1c9ac158135f9f846af61683528e00340a708820b2cfe1d942acc54d5` |
| `media/cg-retained04-builder-murderbird-recursive-builder.glb` | 74983972 | `a9787f79605a3712562c4f8d113d3acf1d9f8534b5069fa0844ac6bcedbbf402` |

Hashes establish available bytes only. Native openability and visual suitability
are **NOT RUN**, not inferred from filenames or prior receipts.

## Stop and continuation

The execution plan requires stopping for unavailable required inputs. This lane
owns only `v2/model/blockout/` and `v2/model/secondary/`; the frozen harness
expects inputs and captures under `v2/compare/outputs/`, outside that ownership.
Its previous generated captures/tooling did not transfer into this fork.
Do not replace the required frozen-harness comparison with legacy donor renders.

Coordinator next action: restore the seven verified local originals to the
existing harness cache and restore the previously approved isolated Playwright
tooling, or explicitly authorize that narrow setup exception for this worker.
No reference download, LFS transfer, root dependency change or camera-contract
edit is needed. Then rerun harness input validation and compare both immutable
donors before choosing a derivative or fresh blockout.

After donor comparison, produce the full-bird primary checkpoint with both
eight-angle lighting sheets, matched hero comparisons and changed-region
evidence. Keep the owner silhouette continuation gate explicit; no secondary
detail or downstream finishing is authorized by this blocked receipt.

Root build, preview screenshot and v1.1 emitted-byte parity are **NOT RUN**:
no app, model or asset-reference implementation changed. No GLB/native/evidence
binary was generated, no publication occurred, and no completion is claimed.
Actual mode and billed usage remain unknown; no mode/billing changes were made.
Follow-up guidance was read; existing planned downstream work covers the next
steps, so no overlapping follow-ups were proposed.
