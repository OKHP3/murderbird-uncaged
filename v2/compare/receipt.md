# W2 frozen comparison handoff

**Delivered:** fixed-camera browser comparison and repeatable capture tools.
**Likeness: NOT ACCEPTED.** No model, material or final-viewer work.

## Inputs and authority

Read the revised execution plan, W1 manifest/look bible/discrepancies and First
Choice rebuild notes. The owner explicitly requested continuation after the
initial missing-input stop and approved isolated Playwright tooling.

The fork lacked W1's ignored binaries. Only the seven exact original URLs were
reacquired, into `v2/compare/outputs/inputs/`; all expected/actual byte and hash
pins matched. W1's paths, files and schema were not edited. Its decoded frames
and navigation sheets are not harness inputs. No substitute film or image.

- W1 manifest SHA-256:
  `50a50857244a2152a1b2db065feba37644b2a36cfe0587a5935241f49527d0a3`.
- Baseline: `atelier/delivery/first-choice.glb`, 54,411,132 bytes;
  `88ff5f671a7359c04177b77c3dc01630491189f58d24e6bc0d85d7ed98ccd12e`.
  Matches its existing publication manifest. Native default rest pose, no
  animation, identity root transform; support props deliberately remain.
- Input Git revision: `69a4aa3283aa5a35fc18e0e2a7315df25172a668`.
  This is not claimed as the producer commit. The capture hashes each actual
  working producer script; coordinator may record the eventual merged producer
  revision separately.

## Frozen contract for forms and viewer

`contract.json`, schema version 1, revision **`w2-cameras-1`**:
`6e236ba98728c4fc1c433c67c8455000863f7d222db7eac5dc3c2f3134e54aae`.

`candidate.json` specifies repository-relative path, exact bytes/hash, era,
identity, default pose and identity transform. Candidate changes never trigger
auto-fit, normalization, recentering or camera optimization. Missing, mismatched,
incomplete and externally dependent GLBs fail explicitly before serving.

Three approximate reference-derived hero directions: canon whole bird, July
head only, opposite-facing Maker finish check. Eight fixed azimuths cover the
whole unchanged baseline under neutral and exhibit fixtures. The six regional
ROIs are explicit top-left normalized rectangles, **not segmented masks**.
Reference crops are immutable diagnostic transforms, never modified originals.
Camera projection, target, angle, distance, canvas size and lights are public
JSON; downstream lanes can consume them independently without importing this
diagnostic page or editing its contract.

No physical camera calibration or automated silhouette/likeness score is claimed.
Reference-to-candidate scale/pose differences, background, support props and
neighboring anatomy remain visible limitations. Blank score fields mean
unscored, not zero, and can never imply owner acceptance.

## Final evidence

Local, Git/deployment-excluded directory:
`v2/compare/outputs/baseline-run-03/`.
Captured `2026-11-30T01:55:25.743Z`.

| Output | SHA-256 |
|---|---|
| `receipt.json` | `32a0e2f170a8ab7b58cceb75bff295bba32d8a85e486482516091a4cbcf86300` |
| `hero-comparisons.png` | `11abebaf57e5850ec0b5d8722443be0ca5d1b458fe8d64e747bed0737c742dc1` |
| `turntable-neutral.png` | `647b54a8aa8368c71a62cc5fa75fb1cbc2af4b93cc802c212e40456426596639` |
| `turntable-exhibit.png` | `04a9a96a96767b7847a15ff0e917bfa418cb7c634e88810d9df7fa4a249e6144` |
| `regions.csv` | `8ee59b20c468b5d47bcb2bc62810d975ad851b0728efe8bf6c4780af45e5686d` |

The machine receipt records all seven reference pins, candidate identity,
camera hash/revision, 22 transforms/projections, rendering environment, exact
producer-source hashes and 47 output file hashes. Outputs include 12 individual
hero reference/candidate images, 16 individual angle images, two turntable sheets,
12 regional paired images, a combined hero sheet, repeat-before/after PNGs,
reload comparison JSON and twelve-row CSV.

Reloading the unchanged candidate reproduced exact camera and projection arrays
and the exact candidate PNG:
`dd8ac6bc6236f9cff5b91436067fa47b888d09c08e4d4090cb5c75a49c3c59f7`
before and after. This verifies this environment's capture, not artistic quality.

Environment: Node 24.22.3, Three.js 0.186.1 (runtime revision 186), Playwright
1.65.1, Chromium 155.0.8059.79, WebGL 2, ANGLE/Vulkan SwiftShader, drawing buffer
600×720, DPR 1, viewport 1280×1050, ACES Filmic exposure 1. **Software rendering
only; no hardware frame-time or physical-machine performance acceptance.**

## Checks and limitations

| Check | Result |
|---|---|
| Seven exact original pins and baseline GLB | PASS |
| Candidate schema, invalid identity/path/era/transform tests | PASS |
| Fixed six-region/eight-angle and binary-exclusion tests | PASS; three Node tests total |
| Full Playwright capture, zero page exceptions | PASS |
| Final evidence hashes, source/input identities, reload repeatability | PASS; `node v2/scripts/verify-evidence.mjs` |
| Visual inspection | PASS for usable hero/turntable sheets and diagnostic regions; no likeness acceptance |
| Narrow server exposure | PASS; named candidate route 200; repository/private film routes 404 |
| Preview screenshot | PASS; explicit references, loaded candidate, status and unaccepted labels |
| Root build / v1.1 emitted-byte parity | NOT RUN; downstream QA scope; root runtime and dependency files unchanged |
| Hardware performance / measured cameras / segmentation / artistic scoring | NOT RUN / UNKNOWN, not implied |

Run history: initial preflight stopped for missing fork inputs; owner requested
continuation. Missing approved module was reported before installation.
Playwright 1.65.1 and its companion were installed only under excluded
`outputs/tooling/`, skipping browser downloads and install scripts; root package
files remained unchanged. First complete capture passed. A later capture run
concurrent with a managed screenshot had a reload-byte mismatch; no successful
receipt was issued for that partial run. Cause is unconfirmed. The final
serialized run passed with explicit before/after PNGs retained. No third
unsuccessful implementation attempt or visual-model iteration was pursued.

Port 5000 already hosted v1.1. The bounded comparison used 3001; its temporary
workflow was removed and its automatic port mapping restored afterward.
No root app, model, reference lane, publication config, dependency lock or final
viewer changes are delivered. Only comparison/scripts lane text is retained.
All generated binaries and isolated tooling remain excluded. Root v1.1 was not
replaced. No LFS, upload, push, publication, paid fallback or nested delegation.
Requested versus actual mode and actual billed spend remain unknown; no hard
budget guarantee is claimed.

No durable off-machine binary retention or cross-fork transfer is claimed.
Reacquire pinned originals and recapture in a new checkout; hashes alone cannot
restore bytes. Keep the selected local evidence if needed for the final package.

## Coordinator next action

Consume this frozen contract for the already-planned forms and separate viewer
lanes. Do not interpret W2 completion as activation of another task or as owner
acceptance of a candidate. Owner-only likeness acceptance remains **UNMET**.
Follow-up guidance was read; existing downstream work covers the next steps, so
no duplicate forms/viewer/QA/packaging suggestions were created.
