# Geometry handoff — armor build 01

**Source host/date:** Replit task workspace, 2026-11-30; rebuilt and refrozen 2026-12-01 (see Refreeze note).

**Status:** frozen secondary-geometry review candidate built from the
owner-accepted primary 10 shape. **New armor has not been artistically
accepted.** No publication, finishing, mechanics or fabrication approval.

## Owner decision and scope

The owner accepted the latest proportions as "close enough to begin the build
phase" and said further adjustments could happen later. The verbatim decision,
accepted hashes and scope are in
[`../blockout/owner-build-approval.md`](../blockout/owner-build-approval.md).

That clears the primary silhouette continuation gate for the assigned visual
geometry build. It does **not** fix or erase the recorded head-outline drift
or actual chest crease. Those corrections remain deferred.

The new work covers physical breast and wing plates, lifted edges, dark
underlayers and **one anatomical-left shoulder repair seam**. It preserves the
owner's latest long/narrow wing direction instead of restoring the older
compact-shield requirement. The owner-approved stance and proportions stay
unchanged. This is static character geometry, not an engineered robot.

## Exact frozen deliverable

Use **`v2/model/secondary/secondary-01.json`** for the comparison/runtime input.

| File | Bytes | SHA-256 |
|---|---:|---|
| `outputs/secondary-01.blend` | 5,742,857 | `da16d9a1c0084783f1f739120a7b6a6c28b150576a2820aefc96457987544045` |
| `outputs/secondary-01.glb` | 16,917,692 | `62d03d2d2dbf3d81c1d79611afc60b607a59b83516416d7fa633437ff3885adb` |

The `.blend` is editable; the tracked generator and helper sit beside the
excluded `outputs/` directory. GLBs, natives and captures stay out of Git and
LFS. **A manifest is not delivery of the binary:** another lane must check the
native actually exists in its workspace and verify this hash before using it.
If the excluded files are absent there, ask the coordinator to transfer the
exact retained native; do not substitute an older donor or claim receipt.

Parent native: `../blockout/outputs/primary-10.blend`, SHA-256
`47cf636e830f23ca36ab628280d819265b6e2190c62e225eb51be986372a7200`.
All **516 parent mesh coordinate arrays and identity transforms** are preserved.
The 516 originals include the body, head, closed wing shells, hips, legs and feet.
Only the wing shells' stock neutral underlayer material assignment changes.

## Geometry produced

- **104 breast shingles** in eleven irregular-width, staggered courses.
  Course counts: **5, 6, 8, 10, 10, 11, 13, 11, 12, 11, 7**.
- **46 wing plates**, 23 per side, with smaller shoulder cells and larger
  distal plates. Original shell coordinates and lower pointed silhouette
  remain the underlying guide.
- **One non-mirrored anatomical-left repair seam**, with three bridging tabs
  sharing `repair_seam_id=inherited-left-shoulder`. No repair on the right.
- Three grouped root-fastener meshes. Total **156 added mesh objects**.
- Existing gray/dark clay materials only: dark underbody/wing shell and gray
  inspection plates. No new era textures, corrosion, patina or worn-metal maps.

Each feather plate is a separate closed solid, curved over its accepted
surface, with a scalloped lower edge and a lifted lip. The breast uses
physical arc-length spacing, variable widths/heights and root stagger rather
than a sphere or rectangular brick grid. Repeated courses are still visible;
their artistic quality awaits review.

**Geometry checks, model units:**

- Breast thickness **0.0035**, wing thickness **0.003**.
- Measured corresponding-skin distances **0.0029999614–0.0035000571**.
- Minimum sampled breast tip lift above root: **0.01599925**.
- Successive-course vertical overlaps: **0.05863–0.06951**.
- Breast height standard deviation **0.00969494**.
- Both feet remain grounded at **Z=0**.

Overlap is intentional visual layering, not a verified collision-free,
manufacturable or articulating assembly. Hidden layout and the exact repair
path are proposals, not newly established reference facts.

## Fixed-camera evidence

`outputs/secondary-01-hero.png` compares art, accepted base and armor under
both unchanged lighting states. Matching changed-region sheets:

- `outputs/secondary-01-changed-regions-neutral.png`
- `outputs/secondary-01-changed-regions-exhibit.png`

The same crop rectangles and scale are used before and after. They are
contextual close-ups, not anatomical segmentation.

All eight frozen angles in both lighting states, separate angle captures,
twelve regional views and the repeatability receipt are in:

`v2/compare/outputs/forms-secondary-01/`

The unlit reference overlay and metric are:

- `outputs/secondary-01-overlay.png`
- `outputs/secondary-01-overlap.json`

**Whole-bird coarse overlap: 83.02147868%**, versus **83.56003194%** for
the bare accepted base. Intersection **119,399**, union **143,817**,
candidate area **129,236**, unchanged reference area **133,980**.
The **0.53855 percentage-point decline** is disclosed: added armor changes
the full outer mask. This is not a new primary-shape failure or an artistic
score improvement. The plain accepted core has not changed.

**Core-only comparison:** zero changed pixels in **every one of nine views**
for the original breast/body, head, both wing shells and legs/feet. All nine
complete armored views are unclipped. Canonical bounds remain
`[88,22,496,696]`. Added-armor roles are excluded only from the explicitly
labeled core comparison, never from the whole-bird overlap.

Overlay colors: cream intersection, magenta reference-only, teal candidate-only.
The manual exterior trace and painting camera remain approximate.

## Validation ledger

| Check | Result |
|---|---|
| `node v2/model/secondary/check-candidate.mjs` | **PASS**: source/helper/approval/native/GLB pins, regional IDs, 104+46 plates, left-only repair, static export, frozen camera |
| Existing `../blockout/check-native.py` on this native, registered midline | **PASS**: owned shells closed/positive, anatomical side identity, ground |
| `check-native.py` in this directory | **PASS**: all 516 base hashes, transforms, thickness, lifted tips, irregular courses, overlap, one left seam |
| `measure-evidence.mjs` | **PASS core preservation**: all five original regional masks exact in all nine views; whole armor metric reported separately |
| `verify-evidence.mjs` with the new manifest | **PASS**: 47 hashes, 22 views, twelve region rows, exact reload repeatability |
| Preview screenshot | **Rendered**: only favicon 404 and software-WebGL/readback warnings |
| Root/published app regression, material finishing, mechanics | **NOT RUN / out of this geometry lane**; existing downstream verification and surface work remain separate |

Receipts are in `outputs/`. They pin the sources and retained inputs.
No source/native/donor or shared camera lock was overwritten.

## Editable files and coordinator next action

- `build-secondary-01.py`: opens the hash-locked parent, keeps every original
  coordinate array, assembles the derivative and exports once.
- `armor.py`: physical plate construction and asymmetric repair layout.
- `check-candidate.mjs`, `check-native.py`: scoped mechanical checks.
- `measure-evidence.mjs`, `assemble-review.mjs`: fixed measurement and evidence.
- `secondary-01.json`: exact runtime input manifest.
- `outputs/secondary-01-build.json`: source/input/model pins and component lists.

Generators refuse to overwrite frozen outputs. A new change should create a
new candidate, not rewrite this model, helper or evidence receipt.

**Next:** the coordinator can review this armor candidate, verify the exact
native is available in the receiving lane, and pass it as a **read-only input**
to the separately assigned era-surface work. That lane must write a derivative,
not modify this native. Exhibit verification and final owner-review packaging
are already separate planned tasks. This handoff does not start them or claim
that another workspace has received the binary.

Known deferred items: the primary head silhouette drift, actual chest crease,
head-cap surface artifacts and thigh occlusion of part of the wing. The
underlying chest crease is covered by armor in some views, **not repaired**.
Rear/neck dark areas intentionally remain unplated by this breast/wing pass.

## Refreeze note, 2026-12-01

The original 2026-11-30 binaries were lost with their task workspace. On the owner's instruction the chain was rebuilt from the tracked scripts in Blender 5.2.2 (primary-02 from the delivered donor through primary-10, then secondary-01). Blender output is not byte-reproducible, so parent pins in build-primary-03 through build-primary-10, prepare-10 and build-secondary-01 were repinned to the rebuilt bytes, and every tracked receipt in the chain was regenerated. The pins above are the rebuilt files. `outputs/secondary-01-build.json`: 82,574 bytes, sha256 `ddb7987d02a7d56547077420bd4787479e2f3faf912e74d075ee1f4619d44928`. The rebuilt secondary-01 still needs the owner's silhouette sign-off.
