# Visible neck correction — checkpoint 03

**Superseded for review, not accepted:** the owner requested a longer compound
S-bend, fuller forward-tipped barrel chest and visible rear counterbalance.
See [`revision-04-checkpoint.md`](revision-04-checkpoint.md). This checkpoint
and its evidence remain unchanged.

**Status: UNREVIEWED / continuation gate NOT CLEARED. Task incomplete.
Likeness NOT ACCEPTED.** No breast/wing layers, lifted edges, asymmetric seam
or era finish have been added. Do not start downstream surface work from this
checkpoint.

## Owner direction and exact regional change

> The neck is too short looks like the head is directly on the breast bone

This targeted pass responds to that specific direction, rather than continuing
the earlier silhouette search without owner input.

The head was translated **0.18 m up and 0.035 m forward in native model units**.
Its shape, bill proportions and width were not changed. The continuous upper
neck shell was extended to meet the head through a smooth blend anchored at
native Z=1.34 m and fully translated by its previous top at Z=1.69 m.
Neck width was preserved, so length did not come from a thin scaled cylinder.
The same curved breast/nape topology remains continuous and closed.

The new whole-bird height is 2.0429 m versus 1.8629 m at checkpoint 02; these
are model bounds, not measured reference dimensions or approval of a physical
height. Cameras, projection, lights, root transform and materials were not
changed to compensate for the taller silhouette.

**CONFIRMED by vertex comparison:** both wings and all 598 leg/foot objects
have zero changed vertices. Lower torso vertices at/below Z=1.34 m remain
identical. All head vertices share the exact recorded translation; only the
upper breast-to-neck transition receives the blended displacement.
Topology counts are unchanged. No source donor was edited.

**INFERRED visible result:** fixed full-bird profiles now show a distinct,
substantial neck between the skull and breast. Whether its length and curve
are right is an owner decision, not something the technical checks establish.
The silhouette remains a smooth blockout and the head/feet retain denser
inherited detail. The fixed July crop limits part of the forward bill;
the fixed neck ROI includes the lower transition and is not an auto-framed
close-up of all raised anatomy. Full-bird views remain the primary evidence.

## Frozen editable source and checkpoint binaries

Generator: `build-primary-03.py`, SHA-256
`d897e081cfe3e1dd95372e1ec34be4421342932591f00165fe81f1ba0193d9ca`.
It reads the exact preserved checkpoint-02 native, verifies its pin and refuses
to overwrite checkpoint 03. Checkpoint 02's generator/native remain alongside
it; all earlier sources, candidates and evidence remain recoverable.
Loading contract: `primary-03.json`.

| Repository-relative file | Bytes | SHA-256 |
|---|---:|---|
| `v2/model/blockout/outputs/primary-03.blend` | 15524386 | `b56affa40a01078faeee6b0676b8c43a09afd50428fa4a62a39c59a063ba6d69` |
| `v2/model/blockout/outputs/primary-03.glb` | 19092444 | `ae7186f3bef30a3ffd88161c7c5480aa846db5c0820f17290d2eefdb8e6e5ea0` |

Build receipt: `outputs/primary-03-build.json`, SHA-256
`603a1158691152fbc47d86bf25c009c87c9276813af002651fcc6138bb069bfa`.
Native shell check: `outputs/primary-03-native-check.json`, SHA-256
`8dc933c837b3374ee1853fa44eaf1482791b6a42e9e8204528e77f990048112d`.
Regional vertex check: `outputs/primary-03-regional-check.json`, SHA-256
`63b564dfb1b9f6943bb279cdbab3c2f75f3ca850869336f8f46824f783246904`.
Source identity is recorded by exact generator bytes, not falsely attributed
to a Git commit that predates the new file.

## Full fixed-camera evidence

Capture: `v2/compare/outputs/forms-primary-03/`.
Receipt SHA-256:
`b866a376b594f43535aee9b37317ff072847f030c173dffaa0c99fc04ed690b9`.
It records eight angles under each of neutral/exhibit lights, the three hero
directions under both lights, all six regional pairs under both lights,
twelve unscored CSV rows, 22 views, 47 output-file hashes and exact unchanged
reload camera/projection/PNG verification.

Five before/after panels compare checkpoint 02 with this correction without
recropping or fitting:

- `outputs/neck-03-hero.png`: canon/reference and before/after under both lights.
- `outputs/neck-03-eight-angle-neutral.png`: all eight matched neutral views.
- `outputs/neck-03-eight-angle-exhibit.png`: all eight matched exhibit views.
- `outputs/neck-03-regions-neutral.png`: head/neck/breast/wing changed-region ROIs.
- `outputs/neck-03-regions-exhibit.png`: same ROIs under exhibit lighting.

Producer: `assemble-neck-checkpoint.mjs`.
Panel input/source/output hash receipt: `outputs/neck-03-panels.json`, SHA-256
`e2d034debc7a7d64f38eb33fafa5c8bd217a52349e675f5e34bbec7b5f4839b3`.
All five panel output hashes were checked. No rejected background-color masks
from checkpoint 02 are used. Regions are fixed rectangles, not segmented
anatomy; no automated likeness scores are claimed.

## Checks and scope

| Check | Result |
|---|---|
| `node v2/model/blockout/check-revision.mjs 03` | PASS: generator/donor/parent/output pins, regional identities, static GLB and unchanged cameras |
| Native closed-shell/side/ground check | PASS: manifold new shells, positive volume, correct wing sides, foot minimum Z unchanged |
| `check-neck-change.py` against checkpoint 02 | PASS: expected head/neck displacement; zero off-region vertex changes |
| Python compilation and assembly-script syntax | PASS |
| Frozen harness evidence verifier | PASS: 47 hashes, 22 views, twelve CSV rows and exact reload |
| Five comparison-panel hashes | PASS |
| Managed screenshot of the comparison | PASS: pinned reference and loaded longer-neck candidate visible |
| Shingles / layered wings / asymmetric seam / final surface handoff | NOT BUILT / NOT READY |
| Root build, literal v1.1 emitted-byte parity, hardware performance | NOT RUN; downstream QA scope, no runtime/media edits |
| Owner likeness acceptance | NOT GIVEN |

The regional-check script initially failed because Blender mutates a library
load's assigned name list into object handles. The checker was corrected to
preserve a separate copy, then passed; the candidate geometry was not changed
to satisfy it. Other checks ran on the same frozen candidate.

As before, SwiftShader is software rendering, not hardware performance.
Approximate cameras and fixed ROIs retain their documented limitations.
The temporary comparison workflow was removed after capture; the original
v1.1 workflow is unchanged. The already-disclosed automatic port-3001 mapping
is an environment difference, not a proposed model-source integration.

All generated model/render binaries and isolated tooling remain excluded from
Git/deployment and are workspace-only, not an off-machine backup. Donors,
shared camera locks, references, v1.1, root dependencies and runtime media
remain unchanged. No LFS, rigging, engineering, era finishing, service, push,
merge or publication occurred. Actual mode and billed use are unknown.
Owner neck-separation intent was recorded in project memory so “short thick”
is not later misread as permitting a head-on-breast silhouette.

Existing downstream work covers the planned next stages; no overlapping
follow-up tasks were proposed.

**Next decision:** confirm whether this neck length/separation is right before
breast and wing layering. Continuation is not final likeness acceptance.
