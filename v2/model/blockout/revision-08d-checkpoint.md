# Checkpoint 08d — upright-body attempt and bounded correction

**Date:** 2026-11-30 (America/Chicago).  
**Status:** primary silhouette **NOT ACCEPTED**. Further blind iteration and
secondary layering are paused. This is not completion of the geometry task or
a candidate approved for surface work.

## Owner direction and scope

Same frozen camera, trace and baked 08c-fit similarity. Feet at Z=0.
Head/beak/neck and hip anchors locked. Upright egg torso at about 65–75°,
knee-height forward keel and rear covering, falling back line, continuous neck
join and long narrow flank wings ending above the ankle discs.

This replaces the earlier raised-keel and broad-wing interpretations. See
`owner-physiology-spec.md`. No donor, shared camera/trace lock, published/v1.1
model or runtime source was changed. No finish, rigging, new leg mechanics,
LFS, push or publication. Free-only; no cost or credit estimate is asserted.

## Two exported stages, both retained

| Stage | What changed | Intersection / union | IoU |
|---|---|---:|---:|
| Prior 08c clearance | Historical comparison, not approval | See its original receipt | 73.9267% |
| 08d first | Upright core, shared neck boundary, low posterior shell, narrow wings | 104838 / 145484 | 72.0615% |
| 08d faired | Removed loft banding, united rear covering, faired wing sections | 104995 / 145553 | **72.1352%** |

Final overlap is **1.7914 percentage points below** prior 08c clearance. The
bounded correction gained only 0.0737 points over first 08d. These are coarse
manual-envelope diagnostics, not likeness or artistic acceptance scores.
No camera, trace, scale, translation, crop registration or threshold changed
to improve the result. The same 08c-fit similarity remains baked into geometry:
scale `1.0886162661408556`, native translation
`[-0.05539826945394319,-0.07754357137001872,-0.0005443081589236768]`.

## Confirmed structural results

- First core sagittal volume axis: **70.0582°**. Faired core: **69.5373°**.
  This measures the **torso core before posterior union**, excluding the low
  rear covering and frozen neck. It does **not** establish a 69.5° principal
  axis, or a visually upright egg, for the entire compound body.
- **540 head/leg/hip meshes** retain exact coordinate hashes; **1,984 neck
  vertices** remain exact through the union. Head subset is 98 meshes.
- Both feet remain exactly **Z=0**. Hips, knees, ankles, toes and the previous
  stance/alignment have not moved.
- Neck/chest transition has no internal horizontal cap. Its original tangent
  neighborhood is pinned. Main body, neck and posterior covering now form
  **one closed, connected mesh**. This is topological continuity, not proof
  that its visual waist or compound massing is resolved.
- Forekeel minimum Z **0.87035**, rear covering **0.82689**, fixed knee
  **0.93567**. They are respectively 0.06532 and 0.10878 below the knee;
  reaching that height does not prove the missing forward bulge is correct.
- Both narrow wings retain their shoulder/tip heights. Tip Z **0.63630** is
  **0.00923 above the actual ankle-disc top**, not merely above its center.
  YZ guide length/maximum width is about **3.11:1**; small scallops are retained.
- **Zero hip-mask pixels outside body/wing union in all nine views**; the
  separate external horizontal-envelope excess is also zero in every view.
- All nine whole-bird masks are unclipped. Canon bounds:
  **[87,22,499,696]** in the original 600×720 frame.
- New torso has no tested vertices more than 3 px above the disclosed back
  guide in X=88..261, Y<270. This is a supplemental vertex/ray diagnostic,
  not an exterior-pixel proof. Head/neck are excluded because they legitimately
  rise above the body back guide. Use `primary-08d-smooth-back-guide-check.json`,
  not the earlier exploratory all-points back-check log.

## Visible limitations and stop decision

The lower-front chest and lower rear envelope still underfill the reference.
The rear mass still reads as a distinct low oval in several turntable angles,
despite the native Boolean union. The neck/chest cap seam is removed, but the
locked neck flare and adjoining body still make a visible waist. The narrow
wings follow that compound flank and are not proof of final wing likeness.

The isolated-core angle and zero hip gaps are useful fixes, but they do not
justify calling this a successful full-bird silhouette. I am **not clearing
the continuation gate**. After two exported 08d stages without an established
full-bird likeness gain, stop further blind geometry work and dependent
layering under the task's bounded-iteration rule.

**Recommended next action, only if the owner authorizes continuation:** replace
the core/rear-cover combination with one upright body envelope, filling the
missing lower-chest and lower-rear trace while keeping head/neck, hip anchors,
legs/feet, camera, trace and ground fixed. Do not attempt to hide massing defects
with breast shingles or materials.

## Evidence and editable sources

All paths below are relative to the repository root unless abbreviated.
Large binaries, captures and receipts stay excluded from Git/deployment.
Editable Python generators and candidate JSON sit beside them in this folder.

- `v2/model/blockout/build-primary-08d.py`
- `v2/model/blockout/torso-08d.py`
- `v2/model/blockout/build-primary-08d-smooth.py`
- `v2/model/blockout/primary-08d.json`, `primary-08d-smooth.json`
- Native sources: `v2/model/blockout/outputs/primary-08d{,-smooth}.blend`
- Static exports: `v2/model/blockout/outputs/primary-08d{,-smooth}.glb`
- Full first-pass captures: `v2/compare/outputs/forms-primary-08d/`
- Full faired captures: `v2/compare/outputs/forms-primary-08d-smooth/`
  - `turntable-neutral.png`, `turntable-exhibit.png`: eight-angle turntables
  - `hero-comparisons.png`: matched hero cameras and lighting
  - `region-*-{neutral,exhibit}.png`, `regions.csv`: fixed regional evidence
- `v2/model/blockout/outputs/silhouette-08d-smooth-overlay.png`: raw final overlay
- `v2/model/blockout/outputs/checkpoint-08d-overlap.png`: reference/first/final
  with unchanged manual trace and color legend
- `v2/model/blockout/outputs/checkpoint-08d-hero.png`: authority, prior and final
  whole-bird comparisons under both lighting states
- `v2/model/blockout/outputs/checkpoint-08d-changed-regions-{neutral,exhibit}.png`:
  identical pixel crops of prior, first and faired geometry; no stretching
- `v2/model/blockout/outputs/checkpoint-08d-panels.json`: panel input/output pins
- `v2/model/blockout/outputs/primary-08d-preview.jpg`: rendered comparison UI

Original anatomical ROIs are contextual rectangles, not segmentation, and can
miss moved parts. Supplemental crops are fixed across all models:
torso/wing `[70,180,460,300]`, leg/foot context `[70,315,470,395]`.
Geometry changes can appear in the body/wing overlap of the latter crop even
though all leg/foot coordinates are locked.

## Exact export and receipt pins

| Artifact | SHA-256 |
|---|---|
| First native | `1d7e2cddc1bfb23c91593b564d0bc6a07efa4a843577f560f05560a6ffc8aa6d` |
| First GLB | `c686adecfcfd6b1b1415983eb9a1707bfff8709c08c40eeb4547224250e3d395` |
| Faired native | `04f49b848582838dc0241955160025f224d7468653a5db9584a8adcbaef1aac5` |
| Faired GLB | `b808cb8b251aebe86ffb15b6038a3380072a91dc0732ef0a8733470d4555ebd6` |
| First generator | `a6af98994cc0d2786994935c598e15b8a1fac4a3d5114687cb2a03ee90f415a2` |
| Fairing generator | `1e87c8759e0a639e957d9703920ccb24a6e0aaf5a06f438ef15f25b4531b2483` |
| First capture receipt | `fb0945cd506b8f2193feee621bb142253ee790281e50185f0db9d751d0c88a6e` |
| Faired capture receipt | `942c86afa9b7b2e1af362aceaeaf10cb620e37a7a43ac2138540ead3a989671c` |
| First overlap receipt | `19b7d14e8baee258abe2f41ba66ead544c21dbc8c4c28155ce9d0fd92413443e` |
| Faired overlap receipt | `b5a239e0bfdf19d3134d16b910b9656f4a5e0b706fbdc7918bb1a779034884c8` |

Faired native size: **5,042,708 bytes**; GLB: **16,295,208 bytes**.
Parent is frozen 08c clearance, native SHA
`9bfbb88aa8601faa6954f9998bcbdba70510d0066188133b45c5bb3a176f275a`.
Each generator receipt also pins its parent and helper inputs.

## Verification actually run

- `node v2/model/blockout/check-revision.mjs 08d` and `08d-smooth`: PASS
  source/native/export pins, regional identities, static export, frozen camera.
- Blender 5.2.2, `--disable-autoexec --python-exit-code 1`, explicit receipts:
  `check-native.py` for both stages, `check-upright-08d.py` for first,
  `check-faired-08d.py` and `check-back-line-08d.py` for final: PASS their
  disclosed topology/coordinate/ground/guide checks.
- `v2/scripts/capture.mjs` then `verify-evidence.mjs` for **each** stage: PASS
  **47 file hashes, 22 views, 12 regional rows**, exact reload repeatability.
- `measure-primary.mjs 08d` and `08d-smooth`: original pinned manual reference,
  canonical camera matrix/projection equality, unlit double-sided masks,
  all nine bounds and hip coverage; overlap decrease reported, not suppressed.
- Visible inspection of full canon, neutral eight-angle and overlay; final
  comparison UI screenshot also rendered correctly. Workflow logs were healthy.
  Software-WebGL/readback warnings and a missing favicon were present; no
  model load/render failure. No signed-in UI was involved.

No production build or publication was performed; the live exhibit verification
and surface handoff remain downstream. No owner approval or task completion is
inferred from structural tests or generated receipts.
