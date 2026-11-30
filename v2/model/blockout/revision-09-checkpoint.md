# Checkpoint 09 — one shape pass, then stopped

**Status:** review evidence, **not whole-bird acceptance**, not a completed
layering/finishing handoff. Owner explicitly passed the **08e body silhouette**.
That approval was not extended to the head, wings or surface treatment.

## Scope and frozen inputs

- `public/social-preview.png` remains the visual authority.
- Same `v2/compare/contract.json`, canonical camera, eight turntable angles,
  manual trace, reference crop, neutral/exhibit lighting and registration.
- Body **vertices and topology exact**, all 442 hip/leg/foot mesh coordinates
  and identity transforms exact, feet minimum **Z=0 on both sides**.
- No donor, shared camera, published/live source, materials lane, mechanics,
  rigging, v1.1, LFS or publication changes. Only own temporary comparison
  workflow used; removed after capture.
- Final candidate manifest: **`primary-09-qa.json`**. The unsuffixed
  `primary-09.json` is the preserved **preflight serialization**, not the
  final review model. `qa` means technical repair, not another shape iteration.

## What changed

1. **Beak:** shared-edge closed mandibles replace the open donor jaw forms.
   The upper mandible is deeper and the hook longer than the lower front.
   The midline hook target follows frozen trace pixel `(457,218)`. This
   construction target is not a claim of a perfectly matched 3D outline.
2. **Eye/brow:** two spherical recessed eyes, dark stepped orbital cups, thick
   crown-to-beak brow beams and fourteen brow rivets. Eye front is **0.028
   model units behind** the cup rim. Existing source skull/cheek castings are
   cut for cavities. Brow physically overhangs the eye. Frozen renderer/light
   settings are unchanged; this is not a claim of verified cast shadows.
3. **Skull/crest:** four posterior vertices outside the projected trace margin
   were pulled inward; five low swept-back ragged crest plates added.
   No global head scale change.
4. **Fairing:** smooth **custom normals only**. All body coordinates and faces
   remain exact. RMS vertical normal step fell `0.03669 → 0.02986`; the mean
   front-keel normal jump fell `1.07179 → 0.52772`. These are shading metrics,
   **not physical removal of ripples or rounding of the underlying keel**.
   Residual surface curvature/crease may still be visible.
5. **Hips:** actual hip housings were already inside the approved envelope;
   they and the body remain exact. Prominent forward thigh-end discs are the
   **locked knees**, not hip housings. Those discs were not sunk or moved.
6. **Wings:** replace proud shells with narrow, scalloped, conformal skins.
   Shoulder Z `1.585`, point Z `0.636296`, length `0.948704`, approximately
   **21.9% longer** than 08e. Tips sit `0.009226` above the ankle-disc top.
   Outer stand-off `0.0007`; embedded return `0.002` model units. The tiny
   below-body tip section is an explicitly tapered extrapolation, not a
   claim that the body was expanded to meet it.

## One shape attempt; technical preflight disclosed

Before any review capture, the first build encountered Blender 5.2's triangle
index return representation; this was fixed before any model export.
The first serialized model then failed native shell checks on **one inward
crest shell** and showed **nineteen embedded wing-return points per side**
crossing the midline. A separate, retained technical repair script reversed
that crest winding and clamped only those inner returns. **No head/body/leg
positions or outer-wing points changed in that repair.**

There were **two serializations of one shape pass**, not one export.
Both source/receipts and the first failed native-check log are retained.
The final technical repair changes the whole-bird unlit silhouette by **one
pixel at the rear angle only**; other views are identical to preflight.
**No shape retuning or post-capture geometry edit followed.**

## Fixed-camera overlap and lock evidence

| Measure | 08e | Final 09 |
|---|---:|---:|
| Coarse full-bird IoU | 81.997928% | **83.552950%** |
| Intersection pixels | 117,157 | **119,271** |
| Union pixels | 142,878 | **142,749** |
| Candidate area | 126,055 | **128,040** |
| Reference area | 133,980 | **133,980** |
| Canonical bounds | `[88,22,499,696]` | **`[88,22,496,696]`** |

Gain **1.555021 percentage points**. All nine fixed views are unclipped.
The **body-only masks have zero changed pixels in every view** and native
body vertices/topology remain exact. The overlap is a coarse manually
traced exterior with an approximate painting camera, not calibrated anatomy,
segmentation, engineering acceptance or an artistic approval score.

### Rear wing flange check — including occlusion

The initial isolated-wing masks do **not** hide wing pixels behind the body,
head and legs. Do not mistake their large outside-body counts for visible
flanges. A second, separate depth-tested check renders all occluders black:

| Rear view (-180°), visible wings only | 08e | 09 |
|---|---:|---:|
| Wing pixels outside body mask | 6,786 | **89** |
| Beyond occupied body rows | 6,757 | **86** |
| Below occupied body rows | 29 | **3** |
| Maximum horizontal excess | 101 px | **1 px** |

The large rear flanges are removed, but **strict zero protrusion is not
proven or claimed**: a one-pixel edge and three below-body pixels remain.
No second shape pass was made to remove them.

### Visual gap: wing readability

The matched views show **patchy shoulder exposure and a largely occluded
wing surface**, not a cleanly readable continuous shoulder-to-tip wing.
The very close conformal shell does not establish that requested visible
form just because its native point/length and rear-flange measurements pass.
Treat continuous wing readability as **unresolved**, not accepted. No
additional stand-off or geometry adjustment was made after seeing the images.

## Evidence

Generated files below are excluded from Git, beside tracked editable sources.
The full sources, candidate manifest and this report remain in the owned lane.

- `outputs/silhouette-09-overlay.png`: **magenta reference-only**, **teal
  candidate-only**, **cream intersection**; same trace/camera.
- `outputs/silhouette-09-model-mask.png`: unlit whole-bird mask.
- `outputs/silhouette-09-overlap.json`: full nine-view bounds, exact-body
  comparisons and preflight/final mask comparison, with pinned inputs.
- `outputs/primary-09-visible-rear-wings.json`: depth-tested rear diagnostic
  and both pinned candidate inputs.
- `outputs/checkpoint-09-hero.png`: art, approved 08e, 09; matched neutral
  and exhibit full-bird views.
- `outputs/checkpoint-09-changed-regions-{neutral,exhibit}.png`: identical
  before/after head and body-wing rectangles, not anatomical segmentation.
- `../../compare/outputs/forms-primary-09/turntable-{neutral,exhibit}.png`:
  **all eight angles in both lighting states**, plus separate full-resolution
  angle images in the same folder.
- That capture folder also contains all twelve frozen region/lighting views,
  `regions.csv` and the repeatability receipt.
- `outputs/primary-09-preview.jpg`: running comparison screenshot.

## Validation

- `node v2/model/blockout/check-revision.mjs 09-qa` — **PASS**, exact
  generator/helper/donor/native/GLB pins, regional identities, static export,
  unchanged shared cameras.
- `check-native.py`, final native file and explicit `--midline
  -0.05539826945394319` — **PASS**, closed owned shells, positive volumes,
  anatomical side identity and ground. The optional midline accounts for
  the already-baked reference registration; old default is unchanged.
- `check-regions-09.py` — **PASS**, exact body and 442 locked hip/leg meshes,
  identity leg transforms, ground, custom normals, recessed eyes and wing length.
- `verify-evidence.mjs ... primary-09-qa.json` — **PASS**, **47 hashes,
  22 views, twelve region rows**, unchanged frozen inputs and pixel-exact reload.
- Fixed-camera measurement — all nine body masks identical and all views
  unclipped. Visible rear-wing test quantified the residual rather than
  silently passing “no flanges.”
- App preview rendered; only favicon 404 and software-WebGL/readback warnings.
  No root app changes or production build/deploy were needed.

These checks do **not** certify all-source self-intersections, a continuous
whole-head union, machining, mechanism clearance, motion, cast shadows or
visual acceptance. A native closed shell is not a fitted engineering assembly.

## Frozen review model and reproducibility

Final excluded outputs:

- `outputs/primary-09-qa.blend` — **5,037,237 bytes**, SHA-256
  `d0e43be52b5a11cdb778a431af75b3b8e4a382c713cf265fcff81531c6230ff4`
- `outputs/primary-09-qa.glb` — **15,312,796 bytes**, SHA-256
  `5f1eb63e4247967bf726fd0ed5cad97d57f9b8c4b7a3bdd2c5779184a460d398`

Editable sources:
`build-primary-09.py`, `head-09.py`, `fair-wing-09.py`,
`validate-primary-09.py`; the first build and technical-repair receipts pin
all upstream inputs. Regeneration must use a fresh output directory/copy;
the scripts refuse to overwrite these frozen outputs.

**Stop:** no new breast/wing shingle detailing, asymmetric seam, materials,
mechanics or downstream finishing. Original task 172 is **not complete**.
This checkpoint is ready for owner review with the partial fairing and tiny
rear-wing residual explicit, and wing readability unresolved; it is not
authorization to continue.
