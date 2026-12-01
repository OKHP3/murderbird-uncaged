# Compound S neck and whole-body mass — checkpoint 04

**Rejected rear interpretation:** the owner subsequently specified **no tail,
tail stub or tail-like appendage**, a low rigid power bustle, reinforced pelvis,
D-profile chest and a long neck coiled back above the hips. See
[`revision-05-checkpoint.md`](revision-05-checkpoint.md). Checkpoint 04 is
preserved as history, not a permitted anatomy template or accepted candidate.

**UNREVIEWED / silhouette gate NOT CLEARED. Task incomplete.**
No layering, lifted edges, asymmetric seam or downstream finish has started.
This is an owner-directed correction, not an automatically accepted iteration.

## Reference and owner direction

The owner identified four connected problems: insufficient neck length and
curvature, an underfilled breast, an upright rather than forward-tipped chest,
and no rump/tail area to counterbalance the front. Bill reach was also
questioned. The locked canon was reviewed again beside checkpoint 03 before
editing. It remains the whole-body authority; the July image is head-only.

The source supports a full upper breast, backward cervical sweep below the
head, and a compact posterior behind the folded wing. Unseen rear geometry is
still a proposal. “Counterbalance” here means visible mass distribution, not
an engineering calculation. The new owner direction supersedes the earlier
short-neck interpretation without authorizing a long dinosaur tail.

## Explicit changes

- Replaced the continuous torso/neck shell with a fuller barrel, wider and
  deeper through the breast, whose upper center moves forward over the stance.
- Built a compound neck path: front-root at native Y=-0.15/Z=1.36, rearward
  sweep to Y=+0.025/Z=1.63, forward return to Y=-0.185/Z=1.95.
  Width remains substantial rather than a thin tube.
- Raised the head another 0.08 m and moved it forward 0.06 m. Added 8% stretch
  only beyond native Y=-0.40 to recover distal bill reach while retaining the
  inherited hook. These values are modeling proposals, not owner measurements.
- Added a short closed caudal blockout behind the rump (rear extent below
  Y=0.70 m), rather than extending the shield wings backward.
- Moved both unchanged shield shapes outward 0.04 m and forward 0.025 m to
  accommodate the larger barrel. Anatomical left/right identities remain.
- Left all 598 leg/foot meshes, vertices, topology and transforms unchanged.

**Visible judgment, not acceptance:** matched profiles show the neck curvature,
fuller forward breast and projecting short tail. The chest transition still
has a pronounced shoulder and visible broad station shading; the tail remains
an intentionally simple separate blockout. Neither is finished anatomy or a
finished layered surface. The owner must judge these full-bird relationships
before the next stage; technical checks cannot establish likeness.

## Frozen inputs and editable outputs

`build-primary-04.py` reads the exact preserved checkpoint-03 native, verifies
its hash and refuses to overwrite either new binary. It replaces no donor.
Its SHA-256 is
`70080fa1dc050983b57ddb8bdb7d58266b42134607d9b491e3b229f961699fd4`.
Loading contract: `primary-04.json`.

| File beneath `v2/model/blockout/outputs/` | Bytes | SHA-256 |
|---|---:|---|
| `primary-04.blend` | 5334851 | `6c26463cf4d74317c3fd170008fbdbc15d6660a07783b0e276a50e6e585898a7` |
| `primary-04.glb` | 19180888 | `a13c042458285aff5438333845c6cce31ea7370734b17c8c23e7d119aac5f284` |

All previous generators and candidates are preserved. Editable native and
source sit beside Git/deployment-excluded generated binaries. Workspace-only
outputs are not an external backup. Root model, donors, v1.1, shared cameras,
runtime dependencies and publication remain untouched.

## Evidence and verification

Capture: `v2/compare/outputs/forms-primary-04/`, receipt SHA-256
`405c40f890d240154d0114672e3df579e1ad745b3e4b57953cdd41b96bf66d90`.
Same frozen `w2-cameras-1` contract, no camera adjustment, crop-to-fit or
recenter. Neutral and exhibit lights are both retained.

`assemble-body-checkpoint.mjs` builds five comparison sheets from exact
checkpoint-03/04 renders:

- `outputs/body-04-hero.png`: source / before / correction, both light setups.
- `outputs/body-04-eight-angle-neutral.png`.
- `outputs/body-04-eight-angle-exhibit.png`.
- `outputs/body-04-regions-neutral.png`: all six frozen regional pairs.
- `outputs/body-04-regions-exhibit.png`.

The tail has no frozen regional ROI; use the full side/rear angles for its
changed-region evidence. No shared ROI was added or altered to improve a
comparison. Existing fixed head crops clip some bill/head and the taller neck
extends beyond the lower neck ROI. Full-bird views take precedence.

| Check | Result |
|---|---|
| `node v2/model/blockout/check-revision.mjs 04` | PASS: exact generator, donor, parent and output pins; static GLB and regional identities |
| `check-native.py` | PASS: four new shells closed/manifold with positive signed volume; left/right and ground checks |
| `check-body-change.py` | PASS: exact head/wing changes, zero leg/foot changes, centerline reversal and compact tail bounds |
| Python compilation and assembler syntax | PASS |
| `verify-evidence.mjs` | PASS: 47 output hashes, 22 views, twelve CSV rows, pinned sources/inputs, exact reload camera/projection/PNG |
| Comparison panel hash verification | PASS: five files |
| Managed browser screenshot | PASS: loaded candidate and pinned canon visible |
| Layering / seam / frozen surface handoff | NOT BUILT / NOT READY |
| Root build / v1.1 parity / hardware performance | NOT RUN; no runtime edits, downstream scope |
| Owner artistic approval | NOT GIVEN |

Receipts beneath `outputs/`:

| Receipt | SHA-256 |
|---|---|
| `primary-04-build.json` | `0f289d66fa8d64012d652eaaecfb88ad03e9cee0742da7789287a47682872e12` |
| `primary-04-native-check.json` | `2a605cd733c166d23307df3172d97d76b307cee9fb6d03cc0528d81f835f65c3` |
| `primary-04-regional-check.json` | `f258e9228afb7417fc12ac10a3286b1b66148494d540d1b439b88d9f474ebf5a` |
| `body-04-panels.json` | `0ecf6bcacabea95fbc6ec2737840f182defce3a0fe1e981cf85aa48217899fa8` |

SwiftShader capture is not a hardware-performance test. Browser screenshot
reported a resource 404 and software-WebGL warnings while the model rendered;
the capture verifier passed, not a claim that all browser diagnostics vanished.
Approximate reference cameras, nonsegmented ROIs and blank NOT_ACCEPTED score
rows remain explicit limitations. The comparison workflow is temporary and
removed after capture; the existing root workflow is left unchanged.
Previously disclosed port mapping is environment metadata only.

No LFS, rigging, mechanics, material finish, donor overwrite, publication,
push or merge occurred. Actual mode and billed use are unknown.
Existing downstream tasks cover finish, viewer and final QA; no overlapping
follow-up suggestions were added.

**Next:** owner reviews the connected silhouette changes. No layering or
task-completion claim until that continuation decision.
