# Tailless biped, D chest and coiled long neck — checkpoint 05

**Superseded direction, not accepted:** the owner's consolidated physiology
spec makes `public/social-preview.png` authoritative over prose, calls for a
short thick neck with a gentle S, and conceals the bustle under rear plating.
See [`owner-physiology-spec.md`](owner-physiology-spec.md) and
[`revision-06-checkpoint.md`](revision-06-checkpoint.md).
The tightly coiled neck and exposed box housings here are historical studies.

**UNREVIEWED / silhouette continuation gate NOT CLEARED. Task incomplete.**
No breast/wing layering, lifted edges, asymmetric seam or surface handoff.

## Controlling owner direction

The owner explicitly prohibited a tail, tail stub or tail-like appendage.
Rear weight is a low rigid bustle behind/slightly below the hips, with a
reinforced pelvis as the dense structural core. The torso is upright, nearer
a cassowary or humanoid robot than a raptor. The subsequent clarification
requires a **long neck held in a tight S**, coiled so the head rests back above
the hips, and a **bold D-profile chest**, flat at the spine and deep forward
at the keel. This supersedes checkpoint 04's pointed posterior interpretation.

Active balance via hip/knee/ankle motors, subtle resting micro-adjustments,
short powerful hip-driven strides, precise stops/turns, pitch-trimming
propulsion bursts without hover, and heron-like full neck extension/recoil
are owner-defined movement guidance. **None is implemented or validated by
this static geometry checkpoint.** No mass, torque, energy, actuator, load,
thrust, balance, spring or fitment calculation is claimed.

## Geometry changes and boundaries

- Removed the entire rejected tail object and its unused mesh. No replacement
  pointed appendage, stub or swinging rear piece.
- Rebuilt the continuous breast/neck shell. Chest spine is native Y=+0.30
  throughout Z=0.70–1.38; the forward keel bows to Y=-0.57. The D is a
  side-profile shape, not an assertion of internal construction.
- Coiled the neck rearward then forward: centerline approximately Y=+0.09 at
  Z=1.44, +0.35 at Z=1.66, +0.215 at Z=1.91. The visible neck is not collapsed
  into the breast. Curvature represents a resting pose, not a strike rig.
- Translated the head 0.40 m rearward and 0.04 m down relative to checkpoint 04.
  Bill/head shape is unchanged. This brings the skull back over the body;
  precise pose/likeness approval remains an owner judgment.
- Added a broad beveled pelvis housing centered at native (0, +0.10, 0.84),
  dimensions 0.68 × 0.50 × 0.32 m, and a low blunt bustle centered at
  (0, +0.38, 0.77), dimensions 0.58 × 0.28 × 0.26 m.
  The inherited hip hinges are around Z=0.865. Housings overlap the lower
  body and each other; they are visual solid proxies, not resolved assemblies.
- Both shield wings and all 598 leg/foot meshes are exactly unchanged, including
  topology, coordinates, transforms and anatomical left/right identity.
  Existing diagnostic clay/dark materials, root identity and camera locks remain.

**Visible judgment:** the fixed profiles show a more upright flat back, deep
breast, rear-coiled neck and no pointed tail. The broad rear housing is visibly
boxy and its intersections/step edges are not finished plating. The pelvis
suggests structural bulk but does not establish actual density or load paths.
These limitations are exposed, not hidden by finishing or camera adjustment.

## Frozen editable source and binaries

Generator: `build-primary-05.py`, SHA-256
`a4fdd63ec56bfcab788cb7f14c26a605fad5c0563b5916fe15fcbf1c40fdcea5`.
It requires the exact preserved checkpoint-04 native, validates its pin and
refuses to overwrite the new outputs. All prior sources/candidates remain.
Loading contract: `primary-05.json`.

| File beneath `v2/model/blockout/outputs/` | Bytes | SHA-256 |
|---|---:|---|
| `primary-05.blend` | 5315363 | `4205cc6afe40d7a4bd75ff7c92570f60f25562489b10e236724495f21dd70667` |
| `primary-05.glb` | 19140636 | `0cfb1c5d0982ccd2a988d15d4cc68588a94f5277a39f85844183df0d0f2fc671` |

Editable source sits beside excluded native/GLB/render outputs. Generated
files remain workspace-only, not an external backup. No donor, v1.1 runtime,
root dependencies, shared camera lock, LFS or publication changes.

## Evidence

`v2/compare/outputs/forms-primary-05/` contains eight angles under each of
neutral/exhibit lights, three matched reference/hero directions under both,
all six fixed regional pairs and blank NOT_ACCEPTED score rows.
Receipt SHA-256:
`65b9156c85fe027eda8e2dfaefa23bbe7c79365b9e1c07f6685f941d7267a871`.

`assemble-tailless-checkpoint.mjs` uses exact 04/05 renders for:

- `outputs/tailless-05-hero.png`: canon / before / correction, both lights.
- `outputs/tailless-05-eight-angle-neutral.png`.
- `outputs/tailless-05-eight-angle-exhibit.png`.
- `outputs/tailless-05-regions-neutral.png`.
- `outputs/tailless-05-regions-exhibit.png`.

Changed pelvis/bustle regions have no dedicated frozen ROI: the unchanged
full-bird side/rear cameras are their evidence. Fixed rectangular regional
crops are not anatomy masks and can include neighbors/background or miss
raised/retracted anatomy. Close head framing can clip part of the head/bill.
No camera adjustment, image fit, mask or new shared ROI was used.

## Verification

| Check | Result |
|---|---|
| `node v2/model/blockout/check-revision.mjs 05` | PASS: exact source/donor/parent/output hashes, static GLB, six regional identities and frozen cameras |
| `check-native.py` | PASS: new shells manifold/closed with positive volumes; wing sides and foot ground preserved |
| `check-tailless-change.py` | PASS: no tail objects, exact head translation, unchanged wings/legs/feet, flat chest spine and broad low housing bounds |
| Python compilation / assembler syntax | PASS |
| Frozen harness `verify-evidence.mjs` | PASS: 47 output hashes, 22 views, twelve CSV rows, pinned sources/inputs and exact reload camera/projection/PNG |
| Five comparison-sheet output hashes | PASS |
| Managed preview screenshot | PASS: reference/candidate visible, full bird in viewport |
| Root build / literal v1.1 parity / hardware performance | NOT RUN; no runtime edits, downstream scope |
| Physical balance / control / propulsion / strike motion | NOT IMPLEMENTED / outside static scope |
| Layering / seam / surface handoff | NOT BUILT / NOT READY |
| Owner artistic acceptance | NOT GIVEN |

Receipts under `outputs/`:

| Receipt | SHA-256 |
|---|---|
| `primary-05-build.json` | `715ad13cbda339bc6f0a07bfe402907141d47a77186c06c93c624a132f7a1f80` |
| `primary-05-native-check.json` | `3c7e85e51348c554ea54d387b680f3d181ed7736d69a681a04486ff4ad469a0e` |
| `primary-05-regional-check.json` | `ae22aceab4da7b17f222c0b8bed3c04f5418290236fb7a1684be09b40f490ae4` |
| `tailless-05-panels.json` | `0a742a54c48a71c57e39ffe7db620be704da275f1ca0ccfa672a39fd818b6c06` |

Software-WebGL warnings and a resource 404 remain in the managed screenshot
log despite a rendered model and passing capture checks. SwiftShader is not
a hardware-performance test. Approximate reference cameras remain approximate.
The temporary comparison workflow is removed after capture; root workflow
configuration stays unchanged. Previously disclosed port mapping is metadata.
Actual mode/billed use is unknown; no upgrade or billing action was taken.

Existing downstream tasks cover finishing, viewer and final QA, so no duplicate
follow-up suggestions were added. This owner-directed clarification is a
new bounded correction, not permission for unsupervised silhouette iteration.

**Next:** owner reviews the tailless coiled-neck silhouette before layering.
Approval to continue is not final likeness or engineering acceptance.
