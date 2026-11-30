# Image-authoritative silhouette — checkpoint 06

**Subsequent owner correction:** the consolidated spec now explicitly requires
side-mounted hip fulcrums and forward/down flank thighs, not legs plugged into
the underside. See [`revision-07-checkpoint.md`](revision-07-checkpoint.md).
This checkpoint was not cleared for layering.

**UNREVIEWED / silhouette continuation gate NOT CLEARED. Task incomplete.**
No breast/wing layering, lifted edges, asymmetric seam or surface handoff.

## Authority and scope

The owner supplied the consolidated [physiology/mechanics specification](
owner-physiology-spec.md) and designated `public/social-preview.png` as the
source of truth: **where image and text disagree, image wins**. The original
was opened and visually checked before editing, and its SHA-256 is pinned in
the generator/build receipt:
`bdeb8dae5034609a502d737afaf6e648bf6e95d95f3121b031b657c6595b84ef`.

This supersedes the long tightly coiled resting neck and exposed housings of
checkpoint 05. It does not itself clear the silhouette gate. Literal head-height
and wing-to-ankle text ratios were not imposed over the art. Head shape and
wing length remain visible for owner judgment rather than falsely claimed to
match a measured fraction.

Static silhouette geometry only. Plate layering is held for continuation;
patina, eye glow, bronze wear and render mood belong to later surface work.
Strike/recoil, active balance, resting micro-adjustments, motors, propulsion,
load paths, fitment and physical balance are not implemented or validated.

## Changes against frozen checkpoint 05

- Rebuilt the continuous dark breast/neck shell with a full D-shaped chest and
  flatter upper spine at native Y=+0.28, Z=0.98–1.38.
- Restored a shorter, thick neck with a gentle rear sweep and forward return:
  center approximately Y=+0.0075 at Z=1.45, +0.04 at Z=1.63 and -0.025 at
  Z=1.81. This retains head/breast separation without the former extreme coil.
- Head translated 0.24 m forward and 0.10 m down from 05; its shape and bill
  remain unchanged. These are modeling values, not owner measurements.
- Rear weight is now part of the lower continuous body contour. Generic pelvis
  and bustle proxies are reduced and tucked inside that shell, not exposed
  suitcases, a stub or a tail. No internal mechanical detail was designed.
- Both shields and all 598 leg/foot objects are exactly unchanged, including
  topology/vertices/transforms and anatomical left/right identities.
  Diagnostic materials, native identity roots and camera locks are unchanged.

**Visible judgment:** fixed side/rear views show no tail or exposed housing
and a gentler neck profile. The bare body and shield proxies remain simplified;
head detail is inherited and is not a new completed head-spec reconstruction.
There is no finished diagonal strap, separate feather plating or layered wing
surface yet. Technical checks do not approve artistic likeness.

## Frozen candidate and editable source

Generator: `build-primary-06.py`; loading contract: `primary-06.json`.
The exact generator SHA is in `outputs/primary-06-build.json`, together with
the pinned parent native, original donor, authority art and binary hashes.
The generator refuses overwrites. Earlier sources and candidates are preserved.

| File beneath `v2/model/blockout/outputs/` | Bytes | SHA-256 |
|---|---:|---|
| `primary-06.blend` | 5310316 | `130921cd1eb7a11aae573fbb78ec34ec764cacf9c75a2913ca6a2a9a1aee34da` |
| `primary-06.glb` | 19130504 | `93754a2b8c4f14be92293f5a278cbc553aca53fbc5c11caf190d818537dbb2e2` |

Editable source remains beside excluded native/export/render binaries.
Generated assets are workspace-only, not an external backup. Donors,
`public/social-preview.png`, root v1.1, runtime dependencies and shared locks
are untouched. No LFS, rigging, publication, push or merge.

## Evidence

`v2/compare/outputs/forms-primary-06/` retains eight full-bird angles under
each neutral/exhibit light setup; all three hero/reference directions under
both; all six fixed regional pairs and blank NOT_ACCEPTED score rows.
Capture receipt SHA-256:
`f8f368cddd51cc2105cde0819afbb35ece07a0e3a50a0f172f2c412dd7a219ee`.

`assemble-reference-checkpoint.mjs` makes five hashed 05/06 comparison sheets:

- `outputs/reference-06-hero.png`: full original authority art, uncropped and
  aspect-preserved, followed by matched before/after under both light setups.
- `outputs/reference-06-eight-angle-neutral.png`.
- `outputs/reference-06-eight-angle-exhibit.png`.
- `outputs/reference-06-regions-neutral.png`.
- `outputs/reference-06-regions-exhibit.png`.

The original authority art is supplementary to the frozen harness's canonical
reference crop, not a replacement shared lock or a measured camera calibration.
No camera was changed to compensate for the lower head. Regional rectangles
are not segmentation. There is no dedicated frozen posterior ROI: side/rear
whole-bird views expose that change. Head framing may clip some bill/head.
No new image crop, background mask or fitted silhouette score is used.

## Verification

| Check | Result |
|---|---|
| `node v2/model/blockout/check-revision.mjs 06` | PASS: exact source/donor/parent/output pins, static GLB, regional identities and camera contract |
| `check-native.py` | PASS: new shells closed/manifold with positive volume, wing-side and ground checks |
| `check-reference-change.py` | PASS: authority art pin, no tail, exact head translation, unchanged wings/legs/feet, flat spine, neck reversal |
| Concealed proxy containment | PASS: every proxy vertex inside the body; minimum inset about 22.8 mm pelvis / 23.4 mm bustle, visual containment only |
| Python compilation / assembler syntax | PASS |
| Frozen `verify-evidence.mjs` | PASS: 47 output hashes, 22 views, twelve CSV rows, pinned sources/inputs and exact reload camera/projection/PNG |
| Five comparison-sheet output hashes | PASS |
| Managed preview screenshot | PASS: loaded model and pinned reference, full bird visible |
| Root build / literal v1.1 parity / hardware performance | NOT RUN; no runtime edits, downstream scope |
| Full physiology appearance / finish / movement | NOT COMPLETE / not claimed |
| Owner likeness / silhouette continuation | NOT GIVEN |

Receipts beneath `outputs/`:

| Receipt | SHA-256 |
|---|---|
| `primary-06-build.json` | `cf1b82faee862f85a51600ea039bf49f0974e3a073bc6e73ad197248028810d9` |
| `primary-06-native-check.json` | `9aef8b4f6c967d9e54ae7c7416d7d5fe1b3395ee8968e6ec3fb1b22a58ac6634` |
| `primary-06-regional-check.json` | `224ce4002e1a7d26ef7c59e5cd5640bf06af3733a225fa08ad9420a0cf855192` |
| `reference-06-panels.json` | `f332f52cc1979792ab5da70765f132a977cee6d16acaaf4003838067193bdce9` |

Preview reported software-WebGL warnings, not a hardware-performance result.
Approximate reference cameras remain approximate. The temporary comparison
workflow is removed after capture; original root workflow configuration remains
unchanged. Previously disclosed port mapping is environment metadata.
Actual mode/billed use is unknown; no upgrade or billing action was taken.

The consolidated requirements are recorded without treating text as approval.
Existing downstream tasks cover surfaces, viewer and final QA, so no duplicate
follow-up suggestions were added.

**Next:** owner clears the reference-led silhouette before plate layering.
No dependent finishing or task-completion claim until continuation.
