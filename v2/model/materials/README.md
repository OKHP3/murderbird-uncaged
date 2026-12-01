# Three-era material history — fixed-geometry review candidate

The owner approved the recreated material laboratory **for use**, then supplied
replacement secondary-model pins and explicitly authorized applying the
materials and capturing comparisons. The three eras are now actual character
derivatives, not only laboratory swatches.

**Whole-bird likeness and the rebuilt silhouette are NOT ACCEPTED.** The
laboratory approval does not change either status.

## Current inputs and delivery

- `input-refreeze.json`: current owner-supplied native, GLB and build-receipt
  byte/hash identities. These are rebuilt files, **not original-byte recovery**.
- `owner-approval.md`: scoped laboratory approval and frozen laboratory IDs.
- `materials-01.json`: material-lane delivery inventory, six-region usage,
  source/binary hashes, portable natives, runtime GLBs, comparison evidence
  and warnings. The coordinator still owns the global manifest.
- `surface-assessment.md`: regional findings and visible limitations.
- `outputs/surface-review.html`: self-contained actual-bird visual review.

The old missing-input receipt and original laboratory ZIP/HTML remain intact
as historical evidence. `blocked-receipt.md` marks the input blocker resolved.
They are not the current final character delivery.

### Three editable natives and runtime derivatives

For each stable era key `maker`, `mechanic`, `builder`:

- **Portable editable native:** `outputs/surfaces-01-{era}-packed.blend`.
- **Embedded runtime GLB:** `outputs/surfaces-01-{era}.glb`.
- **Runtime input contract:** `surfaces-01-{era}-candidate.json`.

`builder` means Advanced, not a fourth era. All three retain the refrozen
secondary geometry and pose. No donor, source geometry, shared camera,
viewer, v1.1 runtime or global manifest was modified.

The initial `surfaces-01-{era}.blend` files and their receipts are retained,
but are **not the portable delivery**: Blender's lazy image loading left
external texture references. `pack-natives.py` creates separate packed copies
without overwriting those originals or re-exporting the verified GLBs.
Every packed copy was reopened and verified.

## Material history and maps

`outputs/maps-01/` contains **168 RGB8 PNGs**, 512×512:
three eras × eight surface roles × seven channels. The six anatomical roles
are `head`, `neck`, `breast`, `wings`, `legs`, `feet`; `repair` and `upgrade`
are localized material roles, not additional anatomy.

Channels: sRGB base color, OpenGL tangent normal, linear roughness, linear
metallic, linear micro-cavity AO, linear editable height and packed linear
ORM (R=AO, G=roughness, B=metallic).

- **Maker:** newly worked muted bronze, no underwater patina and dark optics.
  The inherited bridge geometry receives normal wing bronze, avoiding
  backward projection of industrial corrosion.
- **Mechanic:** inherited muted green/blue-grey patina, with localized darker,
  rougher and less metallic industrial repair surfaces; dark optics.
- **Advanced:** exact Mechanic shell/repair map bytes retained, selective dark
  upgrade finish on existing orbital/socket housings, small orange optic
  emission strength **0.35**. No body emission or pale material reset.

Normal/roughness/metallic/AO carry detail; no displacement or new internal
geometry was added. Height is editable normal-generation source only. AO is
tile-scale pitting, **not mesh-baked character occlusion**. Rubbed patches are
finish variation, not a claim of baked geometric edge wear.
Colors, physical parameters and unseen material choices remain **PROPOSAL**,
not measured alloy properties or new canon.

## Fixed-camera evidence and verification

`outputs/capture-02/` contains the delivered baseline plus three-era capture.
It reuses the untouched W2 comparison server/app and exact camera contract.
All generated evidence stays in this materials lane.

- **PASS:** all three owner replacement input sizes and SHA-256 hashes.
- **PASS:** all 168 PNG identities/dimensions/CRCs, deterministic generation,
  normalized normals, packed-channel correspondence and inherited map identity.
- **PASS:** all 24 regional shader graphs and three-era optics; no body
  emission/displacement; installed stock GLB map/optic export on test fixtures.
- **PASS:** **672 mesh nodes and 382,790 oriented triangles** match the
  refrozen GLB in every era. Vertex splits for UV/materials do not mask a
  coordinate, winding or transform change.
- **PASS:** all portable natives reopened; exact native coordinates,
  topology, transforms and camera data; **24 packed image files per era**;
  every face's region binding verified.
- **PASS:** 22 fixed views per model, three heroes and all eight angles in
  neutral/exhibit light, six regional views per light; identical matrices.
- **PASS:** all nine unlit silhouette masks match baseline exactly per era:
  **27 comparisons, zero changed pixels**. Full masked views are unclipped.
- **PASS:** baseline and Maker exact pixel equality after reload.
- **WARN:** Mechanic reload differs in **3/432,000 pixels**, max channel delta
  **3/255**; Advanced differs in **14/432,000 pixels**, max delta **12/255**.
  Those are not exact-repeatability passes. Camera/geometry/mask checks still
  pass. Actual values and images are retained.
- **PASS:** existing `node --test v2/scripts/contracts.test.mjs` (three checks).
- **PASS:** W2 preview screenshot rendered; favicon 404 and software-WebGL
  readback warnings were the observed browser warnings.
- **NOT RUN / downstream scope:** root/exhibit build, v1.1 byte parity,
  hardware frame time, physical-device and full accessibility QA.
- **NOT ACCEPTED:** rebuilt silhouette, whole-bird likeness, physical
  engineering or publication.

One material application was made. First capture attempt stopped at a
textured reload difference and is retained under `capture-01/`.
The bounded second capture warmed shaders, recorded real pixel differences
rather than hiding them, and completed all views. No third capture or extra
material iteration was made.

### Review sheets

`outputs/review-01/` contains:

- `all-eras-{neutral,exhibit}.png`: common before/Maker/Mechanic/Advanced view.
- `{era}-hero.png`: reference art / before / after, both unchanged lights.
- `{era}-head.png`: head-only July-camera before/after.
- `{era}-regions-{neutral,exhibit}.png`: all six unchanged ROI crops.
- `{era}-turntable-{neutral,exhibit}.png`: eight matched before/after angles.
- `regions.csv`, `surface-diagnostics.json`: pale/dark pixel diagnostics, not
  likeness scores or anatomy segmentation.

Source/reference/candidate/camera and output hashes accompany the evidence.
The foreground estimate and rectangular ROI/background/occlusion limits are
explicit. No reference-derived RGB is misrepresented as measured albedo.

## Editable generators and checks

| Source | Responsibility |
|---|---|
| `surface-spec.json`, `maps.py` | Approved-laboratory recipe and deterministic texture authoring |
| `shaders.py` | Stock Blender/glTF nodes with tangent normals and shared ORM |
| `apply-surfaces.py` | Refreeze/map-pin preflight, UV/material assignment and separate exports |
| `pack-natives.py` | Separate portable copies, including lazy-loaded image bytes |
| `verify-geometry.mjs` | Exact exported oriented triangles/transforms and actual GLB PBR/optics |
| `check-era-natives.py` | Reopen and verify geometry/cameras/region bindings/packed images |
| `capture-comparisons.mjs` | Unchanged W2 harness, fixed views, masks and reload diagnostics |
| `assemble-comparisons.mjs` | Matched sheets and regional surface diagnostics |
| `package-delivery.py`, `verify-delivery.py` | Current review/inventory and read-only final integrity check |
| `check-materials.py`, `check-export.py` | Retained approved-laboratory map/shader/export checks |
| `render-swatches.py`, `assemble-report.py` | Historical laboratory evidence/package generation |

All output-producing commands refuse to overwrite retained outputs. Do not
delete evidence to rerun a changed candidate; use a separately named iteration.
Use the installed Blender 5.2.2 LTS binary with `--threads 4`,
`--disable-autoexec` and `--python-exit-code 1`. Its bundled NumPy avoids any
dependency installation. Existing Playwright/Chromium and Three.js are reused.

On a fresh checkout with the pinned rebuilt inputs and maps restored:

```sh
BLENDER=/nix/store/31mxl1wwz11ksilizmbc1slf384pkpx2-blender-5.2.2/bin/blender
"$BLENDER" -b --threads 4 --factory-startup --disable-autoexec --python-exit-code 1 \
  --python v2/model/materials/apply-surfaces.py
node v2/model/materials/verify-geometry.mjs
"$BLENDER" -b --threads 4 --factory-startup --disable-autoexec --python-exit-code 1 \
  --python v2/model/materials/pack-natives.py
"$BLENDER" -b --threads 4 --factory-startup --disable-autoexec --python-exit-code 1 \
  --python v2/model/materials/check-era-natives.py
node v2/model/materials/capture-comparisons.mjs
node v2/model/materials/assemble-comparisons.mjs
python3 v2/model/materials/package-delivery.py
python3 v2/model/materials/verify-delivery.py
```

## Retention and coordinator next action

All native/GLB/texture/render binaries remain Git- and deployment-excluded.
A merge carries tracked authoring sources/contracts, **not those binary
bytes**. Hashes are not a backup. Retain or transfer the exact portable natives,
runtime GLBs, maps and review evidence before retiring this workspace.
Their current paths/sizes/hashes are in `materials-01.json`.
The coordinator must record the eventual source-producing commit separately;
no future commit identity is invented here.

Next: integrate this **unaccepted review candidate** through the already
planned exhibit verification and owner-review packaging tasks. Review visible
darkness, highlights, map seams and inherited shape limitations without
changing the fixed cameras to conceal them. No publication is authorized.
