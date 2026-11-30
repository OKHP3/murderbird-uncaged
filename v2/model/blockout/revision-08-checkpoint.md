# Checkpoint 08 — whole-body proportions and overlap

**2026-11-30 UTC / 2026-11-29 America/Chicago · Replit workspace**

**NOT CLEARED. STOPPED after two bounded drafts. Task incomplete.**
Do not begin breast/wing layers, seam, materials or downstream finishing.
Neither draft is a frozen handoff candidate for the surface lane.
This local record is the continuation receipt; no external coordinator receipt,
merge, publication, or artistic approval is claimed.

## Objective and source boundary

Owner authorized unfreezing torso, wings, knees and lower legs, with head,
beak and neck unchanged. Match `public/social-preview.png`, ignoring finish,
and report silhouette overlap from the reference camera. Image precedence
remains as recorded in [the consolidated specification](owner-physiology-spec.md).

Donors, original art, v1.1, shared comparison camera/ROI locks and runtime
dependencies remain unchanged. Modeling sources are under this owned blockout
directory; temporary comparison service configuration and project memory are
the disclosed environment/context exceptions. No rigging, fitment, real
mechanics, balance control, thrust, era finish, LFS, push or publication.

## Two retained drafts, not a passed checkpoint

### First 08

`build-primary-08.py`, `primary-08.json`, and
`outputs/primary-08.{blend,glb}`.

Rebuilt a tapered upper chest, raised the **front** keel, tucked smaller hip
discs, replaced upper struts by five-cylinder thigh bundles, spread/remapped
lower legs, and extended scalloped shield outlines down/back.
Exact head/beak meshes and 1,984 neck/junction vertices were preserved.

The first interpretation distinguished front keel (minimum Z=1.0567) from
posterior covering (Z=0.78). This achieved a nominal 59.7%-down hip location
and front-keel/toe ratio 53.3%, but **the lowest body/toe ratio was only 39.3%**.
Calling both “belly” would conceal the discrepancy. Its chest read as a shallow
projecting shelf rather than the reference's heavy D-shaped body.
Hip pixels were contained in the reference view, but strict body/wing-union
tests in other views had up to 12.1% outside pixels. This was not cleared.

### Bounded correction 08b

`build-primary-08b.py`, `primary-08b.json`, and
`outputs/primary-08b.{blend,glb}`.

One correction restored lower chest volume and used a literal whole-body belly
minimum at hip height. It lowered foot geometry by 0.20 m, remapped the longer
lower legs, tucked smaller hip discs under the shields and lowered wing tips
to remain above the ankle discs. **No root/camera recenter, scaling or fitting.**
The source reuses only three function definitions from the exactly pinned first
08 generator; it does not execute that earlier builder.

Confirmed correction measurements:

| Requirement | Result in 08b |
|---|---|
| Head / beak / neck fixed | PASS: 98 head meshes and 1,984 neck vertices exact |
| Widest upper chest; taper to hips | Max torso width 0.74 m at Z=1.23; lower torso tapers |
| Belly not below hip | Both whole torso minimum and hip center Z=0.90 |
| Hip ~60% down torso | **NOT MET:** at belly height, 100% of the defined 1.40→0.90 torso interval |
| Hip inside silhouette | PASS projected mask containment: zero outside body/wing pixels in canon + all eight turntable views |
| Thick forward/down thigh | 0.26 m bundle diameter, 35.1% torso width; static proxy, not functioning pistons |
| Leg spacing | Wide side-descending legs; first draft measured outer leg width 1.029× torso, correction retains leg X and narrows torso to 0.74 m (~1.085×) |
| Belly-to-toe ~50% | 50.38% measured, using actual foot minimum -0.1995 and total height 2.1824 |
| Ankle halfway down visible leg | Z=0.35, about 50.0% from belly to toe |
| Scalloped down/back wing tip | Z=0.40, 0.05 m above ankle disc |
| Original ground / full frame | **FAIL:** feet are below original Z=0 ground; toes hit bottom of unchanged canon frame |
| Match heavy reference silhouette | **NOT CLEARED:** body/wing mass distribution still does not adequately match art |

Lower leg geometry was affinely remapped; inherited gear/hardware can distort.
This is not finished joint geometry. The exposed thigh cylinders are mass
proxies. No physical load/torque/density/fitment result is implied.

The second draft's frame bounds are `[157,77,463,719]` on 600×720, so its toes
are clipped. **The passing capture verifier does not mean an uncropped bird.**
No third geometry pass was made; finishing is held.

## Owner-requested overlap: method and limits

Files: `silhouette-08-reference.json`, `measure-silhouette-08.mjs`,
`measure-silhouette-08b.mjs`, and the two `outputs/silhouette-08*-overlap.json`
receipts.

- Direct original `public/social-preview.png`, exact SHA
  `bdeb8dae5034609a502d737afaf6e648bf6e95d95f3121b031b657c6595b84ef`.
- Fixed supplementary source ROI `[0.53,0,0.35,1]`, aspect-preserved on
  600×720. This is not a changed shared reference lock.
- A published **coarse manual filled exterior trace**, set before building 08.
  It retains the inter-leg gap but omits fine feather, mechanical and toe gaps;
  it is not validated segmentation or ground truth.
- Exact unlit white geometry renders on black, not extraction by background
  color. This avoids the rejected checkpoint-02 color-mask holes.
- The supplemental renderer asserts exact equality with the frozen canon
  camera world/projection matrices. No candidate alignment, scale or crop.
  The painting camera is still approximate, not calibrated.

| Model | Intersection / union pixels | Frame IoU | ±3 px trace-boundary variant IoUs |
|---|---:|---:|---:|
| 07 baseline | 73565 / 152723 | 48.17% | 47.59–48.76% |
| first 08 | 74935 / 149683 | 50.06% | 49.12–51.01% |
| bounded 08b | 79690 / 154338 | 51.63% | 51.40–51.61% |

The two boundary variants are erosion/dilation sensitivity checks, not
statistical intervals; the central estimate need not lie between them.
08b improves within-frame overlap by 3.46 percentage points versus 07, but
**clipping means it is not a valid full-bird acceptance result**.
Placement/calibration and coarse annotation affect all numbers; this is not a
likeness percentage. Overlay legend: magenta reference-only, teal model-only,
cream intersection. The annotation and its original art preview are exposed
for inspection, not silently treated as a perfect mask.

## Evidence inventory and exact pins

Each draft has its own eight-angle neutral/exhibit captures, three matched
hero/reference directions under both lights, six regional pairs and blank
NOT_ACCEPTED score rows:

- `v2/compare/outputs/forms-primary-08/`
- `v2/compare/outputs/forms-primary-08b/`

Both capture verifiers passed 47 file hashes, 22 views, twelve CSV rows, exact
inputs/sources and exact reload camera/projection/PNG. Clipping remains a
separate failed judgment check. Fixed ROIs are not anatomy segmentation and can
miss moved knees, ankles or toes; full views and supplemental masks expose that.

`assemble-proportion-checkpoint.mjs` writes six sheets:
`outputs/proportion-08-hero.png`, `...eight-angle-neutral.png`,
`...eight-angle-exhibit.png`, `...regions-neutral.png`,
`...regions-exhibit.png`, and `...overlap.png`.
The first draft's own complete evidence remains, not replaced by 08b sheets.

| Frozen correction file | Bytes | SHA-256 |
|---|---:|---|
| `outputs/primary-08b.blend` | 4701324 | `13224a0797bd1d4cfbdb0e1ba4dc71e4bc8d26a4037f11be0d03a386cfa6d350` |
| `outputs/primary-08b.glb` | 15829536 | `5102c1aabb648a5f3876a8a16f0cc521b14cf9bbfc475ebbae0cac72b1ecee71` |

Exact source, helper, original donor, parent and earlier native/GLB pins are
in each build receipt. Model/render binaries remain Git/deployment-excluded
beside editable sources; workspace-only files are not an external backup.

| Receipt | SHA-256 |
|---|---|
| `outputs/primary-08-build.json` | `c8699610d290e9dde00d26be9b398f9d005af1ab70d24816fce4fa071e5cc2d5` |
| `outputs/primary-08b-build.json` | `a538c92b8279ed11aeed2b6d7d28c121a726550cab471d29e6e5dea5323404b5` |
| `outputs/primary-08b-native-check.json` | `97125dcf4e544414e7ea2c4db7bfe90ec389f0576ec33eac329c02f09f2af30a` |
| `outputs/primary-08b-regional-check.json` | `2994b1eede26c5dbb509030827fe3f426a239397299a2d7415d5d0e7a55d67d4` |
| `outputs/silhouette-08-overlap.json` | `33fd44393253f0ad2e897642ebc0aec59450bde528d4b65305283c974dbed952` |
| `outputs/silhouette-08b-overlap.json` | `86f5c7895624e9f0ba7fba6a2b47bc5a1f4301d0161d5dfde22edb40cdeb1e09` |
| `outputs/proportion-08-panels.json` | `527a6e1c3ed862fe72d94c13bbf338d18948a9111b70488b8338220b0118aa2c` |
| `v2/compare/outputs/forms-primary-08/receipt.json` | `3c94d439fb6689bd5950d9c984cfa466fef642eaa9f94b7d191f5874b0fc2d29` |
| `v2/compare/outputs/forms-primary-08b/receipt.json` | `e4dcf1e72163dcc90c230a9c5d989499abe89d39048b71b31d8e38febd2285cb` |

## Validation and claim ledger

- PASS: both `check-revision.mjs 08` and `08b`, including exact helper pin.
- PASS: both native shell checks; 08b explicitly checks declared floor -0.20,
  **not the original floor**. Validator default remains 0 for older candidates.
- PASS: `check-proportion-change.py` and `check-proportion-08b.py`.
- PASS: Python parsing, measurement/assembler execution, six panel hashes and
  supplemental mask hashes.
- PASS: preview loaded and rendered. WARN: software-WebGL diagnostics/resource
  404. FAIL: visible toe clipping and inadequate silhouette correspondence.
- NOT RUN: root build, literal v1.1 byte parity, hardware performance,
  rigging/control/engineering. No runtime changes warrant those in this lane.
- NOT COMPLETE: primary acceptance, layers/seam and frozen geometry handoff.

| Claim | Tier | Evidence | Consequence if false | Next check |
|---|---|---|---|---|
| Head/beak/neck geometry preserved | CONFIRMED | both regional-check receipts | violated owner freeze | exact vertex comparison already run |
| Belly-to-toe 50.38% in 08b | CONFIRMED, defined geometry bounds | correction regional receipt | misleading proportion claim | retain both foot and torso bounds |
| Hips stay inside projected body/wing union | CONFIRMED for tested nine views | 08b overlap receipt | failed containment | inspect masks if geometry changes |
| Overlap 51.63% | CONFIRMED within clipped frame only | overlap receipt and PNG | false acceptance | uncropped, calibrated comparison would be needed for stronger claim |
| Shape matches the reference | NOT CONFIRMED / visually not cleared | hero, turntable and overlay | premature finishing | owner-directed silhouette correction after ambiguity resolved |
| Belly bottom and 60%-down hip are compatible | UNKNOWN without anatomical boundary definition | two differing drafts | repeated proportion tradeoffs | clarify front keel versus full underside |

## Resume boundary / exact next action

The owner's six requested changes were attempted, not all satisfied. The last
draft puts the hip at the literal body bottom, not 60% down; the first kept
60% only by distinguishing the raised front keel from lower rear covering.
If “belly bottom” means the whole lowest torso point, a hip 60% down that same
vertical interval must be above it. Do not pretend both strict readings pass.

**Next owner decision:** does “belly bottom” mean only the forward keel, allowing
rear body covering below the hip, or the entire torso underside?
After that, agree the intended anatomy before another bounded source revision.
Do not restart autonomous shape iteration, alter shared camera locks to hide
clipping, or proceed into layers from these drafts.

All required continuation source is listed above; model generation requires
the preserved parent natives and pinned original donor. Another environment
has not been verified to possess the excluded binaries.
Existing downstream work already covers surfaces/viewer/QA, so no duplicate
follow-up tasks were proposed. Actual mode/billed use is unknown; no upgrade
or billing action occurred. Temporary comparison workflow is removed after
capture; original root workflow configuration is unchanged.

## 2026-11-30 UTC addendum — owner authorized Checkpoint 08c

The owner clarified that belly bottom means the **forward keel only**, with
rear covering/wing allowed below the hip. They explicitly authorized a
whole-model uniform scale/position alignment before local edits and required
the original ground plane. This resolves the ambiguity above, not either
earlier draft's failed result. See
[`revision-08c-checkpoint.md`](revision-08c-checkpoint.md) for the separately
measured alignment, grounded full pass and shield-clearance correction.
