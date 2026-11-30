# Checkpoint 08c — alignment first, grounded local pass second

**2026-11-30 UTC / 2026-11-29 America/Chicago · Replit workspace**

**Owner silhouette continuation gate pending; task incomplete.**
No breast/wing plate layering, asymmetric seam, finish, rigging, engineering,
v1.1 integration, publication or surface-lane delivery has begun.

## Owner direction and execution order

“Belly bottom” now explicitly means the forward keel only. Rear covering and
wing can extend below the hip. Original ground and camera stay locked.
First align the whole model uniformly to the existing trace's head-top and
toe-tips and report that overlap; only then deepen the torso/back, spread the
plants and enlarge/splay the feet. Head/beak/neck stay fixed after alignment.
Full wording is preserved in `owner-physiology-spec.md`.

Used first 08 as parent, **not the below-ground 08b**. This retains original
ground-coordinate feet before the authorized common alignment. Neither donor,
the original art nor any earlier source/native/GLB was overwritten.

Execution order was enforced by the local builder requiring the alignment
measurement receipt and matching its exact input GLB before any local edits.

| Stage | Editable source | Native / export / candidate |
|---|---|---|
| Alignment only | `build-primary-08c-fit.py` | `outputs/primary-08c-fit.{blend,glb}`, `primary-08c-fit.json` |
| First local pass | `build-primary-08c.py` | `outputs/primary-08c.{blend,glb}`, `primary-08c.json` |
| Shield-clearance correction, latest | `build-primary-08c-clear.py` | `outputs/primary-08c-clear.{blend,glb}`, `primary-08c-clear.json` |

All native/GLB/render binaries remain excluded from Git and deployment.
Editable sources sit beside them. Excluded workspace files are not an
external backup, and another machine's possession has not been verified.

## Results requested by owner

Same 600×720 manual trace and exact frozen canon camera as earlier diagnostics.

| Stage | Intersection / union pixels | Silhouette IoU | Whole-bird clipping |
|---|---:|---:|---|
| Original unfitted 08 parent | 74935 / 149683 | 50.06% | earlier evidence retained |
| **After alignment alone** | 91321 / 154848 | **58.97%** | None in canon + eight turntable views |
| First full local pass | 108063 / 146360 | 73.83% | None in all nine views |
| **Final full pass, shield clearance corrected** | 108347 / 146560 | **73.93%** | None in all nine views |

Alignment accounts for +8.91 percentage points. Local geometry after alignment
accounts for +14.95 points. The later clearance fix changes IoU by only +0.09
points but makes the shield visible instead of buried under the body. This
is a useful example of why overlap alone cannot approve the forms.

### Alignment-only receipt

Uniform scale **1.0886162661408556**, no rotation. Applied native XYZ
translation:
`[-0.05539826945394319, -0.07754357137001872, -0.0005443081589236768]`.
The tiny vertical component places the original feet, initially 0.0005 above
ground, at exactly Z=0 as part of the same common transform.

Every vertex of all **543 original meshes** follows that single similarity;
maximum saved-vertex error is `1.4841e-7` m. Topology is unchanged.
No per-part edit happened in this stage. The projected solid-pixel head-top
is Y=22 and toe extent Y=693, versus manual trace extrema Y=21 and Y=696
(within its disclosed three-pixel boundary tolerance).

This is **explicitly authorized registration**, unlike earlier unfitted
comparisons. It is baked into geometry; the viewer root, shared camera,
projection, crop, lighting and original annotation remain unchanged.
The old annotation's “no fit” limitation describes the old experiments;
the new receipts explicitly distinguish the owner's new alignment instruction.

### Full local pass

- Deepened rear torso/covering, kept an integrated compact rear without a tail,
  and raised upper torso mass around the existing lower collar. Body guide top
  rises from pre-fit Z=1.38 to 1.51; head and neck vertices do not move.
- Forward keel minimum **Z=1.14976**, hip pivot **Z=1.13162**. The front keel
  remains above the pivot; posterior body covering extends to **Z=0.84858**.
  Pivot is about **64.4% down** the newly defined top-to-rear-bottom interval.
- Hip/thigh anchors were raised rather than lowering feet. Both feet have
  **minimum Z=0 exactly**, checked separately per anatomical side. Knee and
  ankle guides rise locally by pre-fit 0.03 m; original foot heights are kept.
- Shifted near/left and far/right plants using explicit ground-ray targets.
  Foot geometry is 1.25× wider and 1.22× longer in its local ground plane,
  with outward spread and different planted yaw angles. No local Z stretch
  was applied to the feet.
- Final isolated-foot projections: near/left centroid **(191.9,650.4)**,
  bounds **[106,620,274,696]**; far/right centroid **(377.5,618.6)**,
  bounds **[286,593,463,658]**. The plants are clearly separated screen-left
  and screen-right. They do not claim exact agreement with every reference toe.
- Retained **98 exact head/beak meshes and 1,984 exact neck vertices** after
  alignment. New torso mass can occlude the lower collar; no neck resculpt.
- Domed, physically thick, anatomically mirrored shields use disclosed
  trace-guided rim controls. They are not camera-facing cards.

The first full pass buried the upper shields in the deeper torso. One bounded
clearance correction moved the domed shells outward, recalculated their rim
YZ positions from the same reference controls and added small shoulder-root
bridge volumes. **All 542 non-wing meshes remained byte-exact in vertex
coordinates**: head, neck, body, hips, legs and feet. Both full passes and their
independent evidence remain; no regeneration hides the first pass.

## Remaining visual and evidence limits

**Not claiming final reference likeness.** The forebreast is still flatter and
more shelf-like than the reference's fuller downward keel, and the collar/
body junction and simple shoulder-root proxies remain visible. Judge the
entire bird and all angles before authorizing any plate work.

All nine final whole-bird masks are inside the frame: canon bounds are
**[87,22,499,696]**, with the lowest turntable extent Y=704. Ground and clipping
failures from 08b are not carried into this pass.

Hip projected pixels are fully within the body/wing union in canon and six
turntable views. In the other two views the strict union test leaves:
**55/1711 pixels at -180° (3.21%)** and **43/1121 at 0° (3.84%)**.
These can include gaps between body and shield, not necessarily external
contour excess. They are a **WARN**, not a claim of all-angle complete coverage.
Do not silently label the hip containment requirement fully passed.

The reference remains a **coarse manual filled envelope**, not validated
segmentation. It omits small feather/mechanical/toe gaps; the camera is
approximate to a painting, not lens-calibrated. IoU is not a likeness
percentage or artistic acceptance threshold. The original mask is hash-pinned
and unchanged, not redrawn to improve the result. Overlay colors: magenta
reference-only, teal model-only, cream intersection.

## Evidence, checks and exact continuation files

Each of the three new stages has eight angles under **both neutral and
exhibit lights**, matched heroes, six changed-region comparisons and its own
hash/reload evidence receipt:

- `v2/compare/outputs/forms-primary-08c-fit/`
- `v2/compare/outputs/forms-primary-08c/`
- `v2/compare/outputs/forms-primary-08c-clear/`

PASS each: **47 file hashes, 22 views, twelve regional CSV rows**, exact
input/producer pins and exact camera/projection/PNG reload repeatability.
The score rows remain NOT_ACCEPTED; no numeric acceptance threshold was added
to the frozen harness.

`assemble-checkpoint-08c.mjs` produced eight panels, with input/output hashes
in `outputs/checkpoint-08c-panels.json`: hero, overlap, eight-angle neutral/
exhibit, fixed-regions neutral/exhibit and supplemental-regions neutral/
exhibit. Supplemental crops use the same fixed pixel boxes on both models;
they expose moved torso/wing and leg/foot areas that the unchanged old regional
ROIs can miss. No aspect distortion or per-model crop was used.

Targeted validation:

| Check | Status / evidence |
|---|---|
| All three native/GLB/source/parent pins and static exports | PASS, `check-revision.mjs` for `08c-fit`, `08c`, `08c-clear` |
| Common similarity only, then exact head/neck freeze | PASS, `check-alignment-08c.py` / `outputs/primary-08c-alignment-check.json` |
| Both feet exactly on original ground | PASS, alignment and final regional checks |
| Native new-shell manifold/positive-volume and anatomical side checks | PASS for both local passes, `outputs/primary-08c*-native-check.json` |
| Every non-wing mesh unchanged through clearance fix | PASS, `check-clearance-08c.py` / `outputs/primary-08c-clear-regional-check.json` |
| Canon plus eight full-bird frame masks | PASS, all three `outputs/silhouette-08c*-overlap.json` |
| Mask/panel hashes and parser/whitespace checks | PASS |
| Preview visual check | Loaded/rendered; software WebGL and resource-404 warnings retained |
| Complete hip union containment | WARN, two final view gaps stated above |
| Artistic silhouette gate / layer readiness | PENDING OWNER; not inferred from script passes |
| Root app build, engineering, hardware performance, published-byte parity | NOT RUN; no runtime, production or engineering changes in this lane |

Latest geometry exact pins:

| File | Bytes | SHA-256 |
|---|---:|---|
| `outputs/primary-08c-clear.blend` | 4773102 | `9bfbb88aa8601faa6954f9998bcbdba70510d0066188133b45c5bb3a176f275a` |
| `outputs/primary-08c-clear.glb` | 15968148 | `d1cbcb718827e8d362c5609705649b3b11597ac68fab16725039c20f2b825202` |

All source, helper, parent, donor and measured-stage pins are in the respective
`outputs/primary-08c*-build.json` receipts. Both measurement producers remain
unchanged after their evidence was produced.

## Evidence ledger and next action

| Claim | Tier | Evidence | Consequence if false | Next check |
|---|---|---|---|---|
| Alignment-only overlap 58.97% | CONFIRMED | fit overlap receipt and mask | registration improvement confused with geometry | retain fit-only comparison |
| Final overlap 73.93%, unchanged camera/mask | CONFIRMED | final overlap receipt and exact camera matrices | misleading geometry claim | raw masks/overlays available |
| Head/neck locked after alignment; ground preserved | CONFIRMED | two native regional checks and hash chain | violates owner freeze/ground lock | recheck if geometry changes |
| Body/feet read closer to reference | INFERRED, not approval | full neutral/exhibit comparisons | premature layer work | owner full-bird gate |
| Every hip view fully covered | NOT CONFIRMED / two test gaps | final nine-view mask results | hidden coverage defect | inspect front/rear and decide correction scope |
| Ready for plates / approved reference likeness | UNKNOWN | no owner approval yet | freezes wrong forms | explicit continuation decision |

**Next action:** owner reviews the full-bird images and eight-angle sheets,
then authorizes silhouette continuation or specifies remaining primary shape
changes. Do not begin secondary plate layers or mark the assigned task complete
until the gate and remaining work are actually satisfied.

Temporary comparison service is removed after evidence capture. Root
application configuration, donors, shared camera locks and published model
were not edited. Workflow/asset-card metadata and project memory are the
disclosed environment/context exceptions to blockout-only file ownership.
