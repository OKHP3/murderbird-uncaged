# Checkpoint 08e — single trace-driven envelope

**Date:** 2026-11-30, America/Chicago.  
**Disposition:** **ONE candidate exported; stopped after evidence.**
Silhouette remains **NOT ACCEPTED**. No post-capture geometry correction,
plate layering, finishing, publication or final surface handoff.

## Owner-authorized scope

Replace the separate torso/rear masses with one closed egg envelope following
the frozen reference. Retain skull, beak, upper third of neck, hip anchors,
legs and feet; absorb lower neck. Frontal width about 60% of side depth at
mid-height. Long narrow wings against the rear half. One attempt, then stop.

The owner explicitly resolved the height conflict: **reference outline wins
over actual locked-knee height**. Extending the envelope below the knees is
authorized; moving knees, legs or ground is not.

No immutable donor, shared camera/trace, published/v1.1 source or model was
edited. The same baked 08c-fit alignment remains; there is no new whole-model
fit, crop, scale or camera adjustment. Work stayed Free-only; no spend is
inferred. Changes are local editable sources plus excluded exports/evidence.

## Result

| Metric | Prior 08d faired | 08e |
|---|---:|---:|
| Frozen manual-envelope IoU | 72.1352% | **81.9979%** |
| Intersection pixels | 104995 | **117157** |
| Union pixels | 145553 | **142878** |
| Model-mask pixels | 116568 | **126055** |
| Reference-mask pixels | 133980 | **133980** |

Gain is **9.8627 percentage points** against the immediate parent, or about
8.07 points above historical 08c clearance. This is a coarse exterior overlap,
**not a likeness score or artistic approval**.

Canonical mask bounds: **[88,22,499,696]** in the original 600×720 frame.
All nine whole-bird views are unclipped. All nine have **zero hip pixels outside
the body/wing union**, and zero external horizontal-envelope excess.

## Geometry actually delivered

- **One closed, connected body mesh**, with the lower neck and internal rear
  volume in the same loft. No separate core, rear oval or rear-covering object.
- **540 head/leg/hip mesh coordinate hashes exact**, with original identity
  transforms. Skull/head subset remains 98 meshes.
- **704 upper-neck points exact**: original rings 20–30 of 31, conservatively
  retaining the top third plus its boundary ring. The lower **1,280 points**
  are replaced/absorbed. The shared neck transition has no internal cap;
  maximum pinned tangent-coordinate error is `2.33e-10`.
- **576 actual hip-housing vertices** tested inside the native body by
  outward-normal exit rays; zero outside. Hip anchors and knee positions
  were not moved.
- Both feet remain exactly **Z=0**.
- Body bottom **Z=0.644718**, about **0.290948 below** the locked knee height
  `0.935666`, as authorized by the trace-priority clarification.
- Wings retain their long/narrow topology, scallop widths and all Z positions;
  centers move to `CY + 0.47*RY`, the rear half of the new envelope.
  The pointed lower end is an armor overhang, not a rear mass or tail.

## Construction and disclosed approximations

`trace-envelope-08e.py` fits a real 3D loft, not a camera-facing card.
Each cross-section solves its projected side extrema against body-control
curves in the **existing** camera. Body-only controls use points from the
original trace, with explicit inferred chords:

1. Back of skull to shoulder absorbs the lower-neck indentation.
2. Lower rear body closes across the wing/leg portion of the exterior trace.
3. A small rounded bottom closes below the last fitted image row, Y=445.

The original shared polygon, reference mask and authority art are unchanged.
These chords are **inferred body segmentation**, not newly validated ground
truth. The maximum section-solver residual is 0.0104 px **against those
construction curves**, not a whole-body raster-error claim.

Cross-sections are normalized rear-biased ovals: broad posterior flanks and
a narrower anterior keel. The normalization preserves the reported width,
rather than concealing width in an extra rear object. A localized lower-flank
width allowance contains the locked hip housings.

**Pre-export construction issue:** the initial elliptical-section preflight
could not contain the locked hip housings and stopped before creating/exporting
an 08e model. Rear-biased sections resolved that construction issue. There is
only **one exported/rendered 08e candidate**, not a hidden first visual attempt
or an 08e-smooth revision. No geometry changed after that export.

## Warnings — not a complete egg-shape acceptance

- Mid-height frontal width/side depth is **64.28%**, not exactly 60%.
  Mid-height here is between bottom and frozen-neck join, Z=1.22564.
- Maximum frontal width occurs around **40.5% of that torso height from the
  bottom**, not exactly halfway. The hip-width allowance contributes to this.
- **Horizontal surface waviness and the neck transition remain visible**,
  particularly in front/rear turntable views. One connected mesh is not proof
  of a perfectly smooth egg. These were not corrected after capture.
- Some wing/leg and locked head/beak differences remain against the painting.
  The overlap increase does not establish full likeness or solve those parts.
- Frozen rectangular anatomical crops are context, not segmentation.
  Supplemental crops are identical for both models:
  body/wing `[70,130,460,350]`, leg/foot context `[70,315,470,395]`.
- The painting camera is approximate. No calibrated reconstruction,
  engineering, self-intersection certification, rigging, motion, balance or
  mechanical-load verification is claimed.

## Editable sources and exact evidence

All paths below are repository-relative. Large binaries and generated
evidence stay under ignored `outputs/` directories.

- Generator: `v2/model/blockout/build-primary-08e.py`
- Geometry helper: `v2/model/blockout/trace-envelope-08e.py`
- Candidate identity: `v2/model/blockout/primary-08e.json`
- Native editable scene: `v2/model/blockout/outputs/primary-08e.blend`
- Static export: `v2/model/blockout/outputs/primary-08e.glb`
- Generator receipt/profile/controls: `outputs/primary-08e-build.json`
  under the same blockout directory
- Full capture set: `v2/compare/outputs/forms-primary-08e/`
  - `turntable-neutral.png`, `turntable-exhibit.png`: eight-angle sheets
  - `hero-comparisons.png`: matched hero cameras
  - `region-*-{neutral,exhibit}.png`, `regions.csv`: fixed regional evidence
  - `receipt.json`: exact view, source/input/output and reload pins
- Raw overlay: `v2/model/blockout/outputs/silhouette-08e-overlay.png`
  - Cream = intersection; magenta = reference only; teal = model only
- Overlap and all nine coverage/bounds:
  `v2/model/blockout/outputs/silhouette-08e-overlap.json`
- Reference/prior/current whole-bird panels under both lights:
  `v2/model/blockout/outputs/checkpoint-08e-hero.png`
- Before/after overlays:
  `v2/model/blockout/outputs/checkpoint-08e-overlap.png`
- Changed regions under each light:
  `v2/model/blockout/outputs/checkpoint-08e-changed-regions-{neutral,exhibit}.png`
- Review-panel pins: `v2/model/blockout/outputs/checkpoint-08e-panels.json`
- Visible running comparison: `v2/model/blockout/outputs/primary-08e-preview.jpg`

## Exact pins

| Artifact | SHA-256 |
|---|---|
| Native, 6,243,734 bytes | `90b6dcc530b043c9775621cae4fb3221731f6522ed879fd7d4e497ad8961aed6` |
| GLB, 16,414,668 bytes | `181094a71fb3cf8e1979faaeb50ba0cd4087ed20ee771b8d24b80b635cb1d4b3` |
| Generator | `72db6555495bccc9e44bb4087bc236fe389cfc06f54f08646fc749e01a8fcccf` |
| Geometry helper | `b111956d650c6ab048aa28a9006c4123ffdb5d56c5d61ed59fb543c972790200` |
| Build receipt | `ea45f2aa08beb48dc8c4bdb8a81f3bea1249772397c64ce3375a4565f790b329` |
| Capture receipt | `f1fe3c571a843339f6e5974ce55dfb1c054bc8be2f8995cf50b764b83f6abada` |
| Overlap receipt | `a60dd2a9cb45366d37c1728fe804074aa41571f0e7659ec16c46bb0cc2085b6b` |

Parent 08d faired native and ordered original-neck source remain pinned in
the generator receipt, along with the old shell helper and reference controls.

## Checks run

**PASS**

- `node v2/model/blockout/check-revision.mjs 08e`: source, native and static
  export pins, input/donor pins, regional identities and frozen camera hash.
- Blender 5.2.2 with `--disable-autoexec --python-exit-code 1`:
  `check-single-envelope-08e.py` and existing `check-native.py`, explicit
  receipts. Closed/positive-volume new shells, one connected body, exact
  anatomy locks, upper neck, ground and actual hip containment.
- `v2/scripts/capture.mjs` and `verify-evidence.mjs`:
  **47 file hashes, 22 views, 12 region rows**, frozen inputs and exact reload.
- Existing `measure-primary.mjs 08e`: original reference pins, camera matrix
  and projection equality, unlit double-sided masks and all-nine diagnostics.
- Full canon, neutral eight-angle and overlay inspected; running comparison
  screenshot rendered. Comparison workflow logs healthy. Software WebGL /
  readback warnings and a missing favicon remain, not model-load failures.

**NOT RUN:** production build/deployment, surface finishing, rigging and
signed-in UI (none involved), engineering and self-intersection certification.

**Next action:** owner review of the overlay and turntables. **Stop here** as
requested; no automatic further geometry pass or transition into plate layers.
The full layered geometry task remains unfinished until its separate
continuation gate and remaining scope are resolved.
