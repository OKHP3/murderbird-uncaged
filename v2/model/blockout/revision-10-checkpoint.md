# Checkpoint 10 — one candidate, stopped; NOT PASSED

**Subsequent owner decision:** the owner accepted these proportions as close
enough to begin the next visual build stage, with further adjustments deferred.
See [the exact acceptance and frozen input](owner-build-approval.md).
The failed measurements below remain accurate historical results; they are
not being relabeled as passes.

**Do not promote this candidate or start downstream detailing.** This bounded
attempt did not satisfy the locked head outline or chest-crease removal.
Published/donor models and the prior checkpoint are unchanged.

That stop was the original result, **superseded for visual-build continuation
by the owner decision above**, not authorization for publication or engineering.

## Owner request and scope

Same fixed camera and manual reference trace. Feet Z=0. Body/head outlines,
hips, legs and feet locked. One attempt:

1. Separate, continuous, closed wing shell, raised above the body, with visible
   edge thickness and no body breakthrough.
2. One wide curved crown/brow cap, replacing the diagonal straps; eye sockets
   sunk into the skull.
3. Actual geometry fairing and removal of the front vertical crease while
   preserving **pixel-identical body masks in all nine views**.

Only the owned blockout lane was used for construction, plus required project
memory and the temporary comparison workflow. No donor, camera, trace, v1.1,
rig, mechanics, material-finishing, LFS or publication change.

## Result against the requirements

| Criterion | Result | Evidence |
|---|---|---|
| Feet Z=0; hips/legs/feet locked | **PASS** | 442 mesh coordinate hashes and identity transforms; both feet minimum Z=0 |
| Beak/crest stay fixed | **PASS** | Seven original beak/crest coordinate hashes unchanged |
| Actual body geometry changed | **PASS** | 13,184 of 14,336 original vertices moved; no custom body normals |
| Body outline exact in nine views | **PASS** | Zero changed body-mask pixels in every exported-model comparison |
| Continuous closed wing shells | **PASS, geometric checks** | Two closed, positive-volume shells, constant 0.016 X-direction edge thickness |
| No sampled body breakthrough | **PASS, sampled** | 22,848 samples per side; zero nonpositive clearances; minimum about 0.006996 model units |
| Whole wing visibly readable | **WARN** | Locked thigh/leg parts still occlude the middle; clearance is not a visibility guarantee |
| One wide curved crown/brow cap | **Constructed, not accepted** | One closed cap replaces both straps and fourteen strap rivets |
| Socket sunk into head | **Modified, not certified flush** | Maximum rim depth reduced 0.211→0.145; eye front reduced 0.183→0.128 relative to center |
| Head outline locked | **FAIL** | 1 changed exterior pixel in canon; 2–203 in the other views; row envelopes also change |
| Front crease removed | **FAIL** | Still visible; same-triangle mean geometric crease angle increased 58.992°→60.702° |
| Overall checkpoint | **NOT PASSED** | No second model or post-capture correction |

The body result is **not** a successful smoothing-quality claim. Real vertex
movement and exact silhouettes were achieved, but waviness remains and the
chest crease did not improve. It would be wrong to count moved vertices or
the absence of custom normals as proof that the requested fairing succeeded.

### Exported-model outline comparisons

Head exterior masks fill only enclosed holes, not background-connected
notches. A separate horizontal row-envelope check also failed, so this is
not just a count of changed internal eye/socket holes.

| Azimuth | Body changed pixels | Head exterior changed pixels | Head row-envelope changed pixels |
|---:|---:|---:|---:|
| -65° canon | **0** | **1** | 1 |
| -180° | **0** | 170 | 52 |
| -135° | **0** | 83 | 75 |
| -90° | **0** | 4 | 4 |
| -45° | **0** | 147 | 153 |
| 0° | **0** | 203 | 88 |
| 45° | **0** | 133 | 135 |
| 90° | **0** | 2 | 2 |
| 135° | **0** | 81 | 79 |

All nine whole-bird views are unclipped. Canonical whole-bird bounds remain
`[88,22,496,696]`. The unlocked wing can change the whole-bird outline;
body/head masks were therefore tested separately.

## Fixed-camera overlap

**83.56003194%**, reported as **83.56%**.

- Intersection **119,302**, union **142,774**.
- Candidate area **128,096**, unchanged reference area **133,980**.
- Prior 09: **83.55294958%**. The approximately **0.00708 percentage-point**
  change is negligible and does not offset the failed constraints.
- Same reference mask, crop, trace, projection, registration and lighting.
  This is a coarse exterior overlap against an approximate painting camera,
  not an acceptance score or calibrated anatomical measurement.

Overlay colors: **cream intersection**, **magenta reference only**,
**teal candidate only**.

## Construction and numerical constraints

### Body

Started directly from the preserved 09 native, with its exported GLB triangle
mapping. Proposed physical vertical diffusion and local front-keel fairing;
constrained actual displacements against the nine frozen masks. The solver
used thirteen numerical constraint checks, not thirteen artistic candidates.
There was one final model export, with no visual retuning afterward.

Final maximum displacement **0.01242823**, RMS **0.00194388** model units.
The receipt field `frozenVertices: 3658` counts vertices that received
constraint backoff; **not all were fully frozen**. The final body uses
ordinary geometry-derived smooth normals, **not a custom normal field**.

Pre-export baseline-only tests rejected subdivision because even an
undeformed refined surface changed raster pixels. Using the original GLB
tessellation plus unsplit detected contour edges reduced those errors but
still left single-pixel drift. Refinement was abandoned, not silently passed.
The final approach keeps the exact exported triangles and original indexing.
Its zero-deformation baseline and final exported body both match all nine
masks. These preparation tests did not produce alternative bird GLBs.

The first native face-angle proxy compared original quads with final triangles.
**Use `primary-10-physical-fairing-check.json` instead**: it compares the same
126 front-keel edges in the **same exported triangulation**:

- Mean: **58.9920068° → 60.7024690°**.
- Maximum: **66.1681392° → 75.3013186°**.

Those values confirm a failure to remove the crease, not a fairing pass.

### Wing shells

Each shell is separate, closed, and generated over the actual modified body,
not the old unmodified approximation. Shoulder Z **1.585**, tip Z
**0.6362962**, length **0.9487038**, ending **0.0092264** above the ankle-disc
top. Grid 121×33 per layer. Outer X stand-off **0.026**, inner **0.010**,
edge thickness **0.016** model units.

Actual face-interior checks: **22,848 samples/side**, minimum positive X
clearance left **0.0069963448**, right **0.0069964025**. No ray misses or
nonpositive clearances. **192 below-body samples/side** have no underlying
body surface and are disclosed as the same small tip extrapolation used
previously. Sampling is not an analytic all-triangle intersection proof.
Locked thigh components can obscure the plate even with body clearance.

### Brow and eyes

The crown cap spans between the former brow outer edges, using the source
head's upper surface. It bridges **116 sampled source inter-part gaps**;
those bridges are proposed geometry, not measurements from the reference.
**576 underlying skull vertices** were sunk behind it to reduce interference.
Two straps and fourteen strap rivets were removed. Beak and crest coordinates
remain exact, and no head scaling was performed.

Socket and eye geometry were moved inward, but perfect flushness and a clean
overlap-free cap are **not certified**. Visible surface marks/overlaps and the
failed head masks remain review issues. They were not corrected after capture.

## Evidence and editable sources

Final review manifest: **`primary-10.json`**. Excluded native/GLB beside tracked
editable scripts:

- `outputs/primary-10.blend`, **5,243,990 bytes**, SHA-256
  `47cf636e830f23ca36ab628280d819265b6e2190c62e225eb51be986372a7200`.
- `outputs/primary-10.glb`, **15,701,904 bytes**, SHA-256
  `29521908476f1ee829c55ebb25e98d2c85e0551e41d76bdd774fd689b030755d`.
- `build-primary-10.py`, `forms-10.py`: final construction.
- `prepare-10.py`, `solve-fairing-10.mjs`: actual geometry target and raster
  constraint solve. The build receipt pins their source and data inputs.
- `check-regions-10.py`, `check-fairing-10.py`, `measure-primary-10.mjs`:
  read-only verification, including the failed artistic/outline criteria.
- `assemble-checkpoint-10.mjs`: evidence composition, no image retouching.

Requested outputs:

- `outputs/silhouette-10-overlay.png` and `silhouette-10-overlap.json`.
- `outputs/checkpoint-10-head-closeup.png`: identical canonical head crops,
  before/after, neutral/exhibit; **no new camera or changed lens**.
- `../../compare/outputs/forms-primary-10/turntable-neutral.png` and
  `turntable-exhibit.png`: all eight fixed angles, plus separate full-resolution
  captures in that directory.
- `outputs/checkpoint-10-hero.png`: art, 09, 10 matched full-bird views.
- `outputs/checkpoint-10-body-wing-{neutral,exhibit}.png`: matched context.
- `outputs/primary-10-preview.jpg`: running comparison screenshot.
- Native, geometry and capture receipts/logs in `outputs/`; the capture folder
  includes twelve fixed region views and `regions.csv`.

## Verification and stop

- Source/native/GLB/donor/helper pins, static export and frozen cameras:
  **PASS** (`check-revision.mjs 10`).
- Owned native shells closed/positive, anatomical side identity and ground:
  **PASS** (`check-native.py`, registered midline).
- Actual body movement, no custom body normals, leg/hip/beak/crest locks and
  sampled wing clearance: **PASS** (`check-regions-10.py`).
- Capture repeatability: **PASS**, 47 hashes, 22 views, twelve region rows,
  exact reload and unchanged frozen inputs (`verify-evidence.mjs`).
- Body nine-view lock: **PASS**; head lock: **FAIL**; physical crease removal:
  **FAIL**. None of these are replaced by the generic mechanical passes.
- Preview rendered; only favicon 404 and software-WebGL/readback warnings.
  Temporary comparison workflow removed; original application left unchanged.

**Stopped after the one candidate as instructed.** No second shape pass,
plate layering, finishing, downstream handoff or publication. The candidate
is rejected against the stated checkpoint criteria; **task 172 remains open**.
Next action is owner review of this evidence, not automatic continuation.
