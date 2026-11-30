# Silhouette revision 02 — owner checkpoint

**Status: UNREVIEWED / continuation gate NOT CLEARED. Task incomplete.
Likeness NOT ACCEPTED.** The owner selected **“Revise the silhouette first”**
at checkpoint 01. No shingles, wing layers, lifted edges, asymmetric seam or
era finishing have been started. The surface lane remains blocked.

**Subsequent owner correction:** “The neck is too short looks like the head is
directly on the breast bone”. This version was not cleared for layering.
The targeted correction and its evidence are recorded in
[`revision-03-checkpoint.md`](revision-03-checkpoint.md).

## What changed

The editable, immutable generator is `build-primary-02.py`. It rebuilds from
the same hash-verified First Choice native, never from modified donor bytes.
The first generator, native, GLB and all previous evidence remain intact.

- Replaced the separate capped torso and collar with one continuous
  breast/throat/nape shell. A native face attribute and exported regional
  metadata retain neck identity without a disconnected collar cylinder.
- Used monotone interpolated guide stations to remove angular outline changes.
  The upper breast tapers earlier, leaving a more visible short curved neck
  rather than concealing it behind the high barrel.
- Moved the head 30 mm higher than checkpoint 01, still lower than the donor.
  Reduced the forward bill stretch from 27% to 14%, retaining the deep hook
  while avoiding the first checkpoint's excessive projection.
- Changed shields from constant-centre shoulder caps into swept roots with a
  fuller forward upper portion and lower taper beside the belly. Kept the
  rear contour short, native left negative X, and the original planted feet.
- Kept the same diagnostic materials, support-prop omission, lighting,
  camera contract, native positions, rest frame and identity root transform.
  No camera recrop, automatic fitting or era materials hide the differences.

**INFERRED visible gain:** side/three-quarter views show a smoother curved
neck-to-breast profile and less abrupt shoulder roots. Front/rear views show
more coherent shield sweep. These are worker observations, not an owner
likeness decision or a numerical score.

**Still unresolved:** the breast and wings remain smooth mass proxies; there
is no armor layering or repair seam. Dense inherited head/foot detail does
not match the blockout's detail level. Overall torso fullness and head/body
relationships require owner judgment; smoothing is not proof of likeness.
The frozen July crop still limits the extended bill near the image edge.
Unseen back/underside/repair topology remains a proposal, not canon.

## Exact candidate inventory

Generator SHA-256:
`84fa642ddd4717bd2af74d211e746391749dc73f323aa2945adf3a7f5344c4d2`.
Loading contract: `primary-02.json`.

| Repository-relative file | Bytes | SHA-256 |
|---|---:|---|
| `v2/model/blockout/outputs/primary-02.blend` | 15536227 | `35d8d093f7124c0b88daf7c4ccb66841c3decfc3afc739f01ecaacc05190fcde` |
| `v2/model/blockout/outputs/primary-02.glb` | 19044972 | `ca174047cc1d1f5102a6947bd12754903ca625dc2e7919de376642c665399021` |

Build receipt: `outputs/primary-02-build.json`, SHA-256
`2239fa4df0083b97d944977a69c03e5fda9313fdf8d8df140a5fb1983b7821d0`.
This receipt hashes the actual generator; no uncommitted source is falsely
identified as present in a historical Git revision.

Native check receipt: `outputs/primary-02-native-check.json`, SHA-256
`0d0bcf4cd374eea2d38903deca609150b63e2520bc6eaaec48a706f329c949e7`.
All three newly generated shells are closed and manifold, with positive signed
volume. Left and right wings stay on their respective native X sides; the
lowest retained foot vertex is 0.0005 m above the native ground plane.
These checks do not establish mechanical fit, force, real balance or engineering.

## Fixed-camera evidence

Full run: `v2/compare/outputs/forms-primary-02/`.
Receipt SHA-256:
`02ab895d9d2405d240fd6004b43ecdcb57415413e6dbdac1a1feeab8e37eecc5`.
It contains the same 22 views, eight angles under each of neutral/exhibit
lighting, three hero pairs under both lights, all six regional pairs under
both lights, twelve unscored CSV rows and 47 output-file hashes. Exact reload
camera, projection and PNG bytes matched. SwiftShader is software rendering;
hardware performance and physically measured lenses are not established.

Convenience panels, assembled without cropping or reframing:

- `outputs/revision-02-hero.png`: canon plus checkpoint 01 and 02, both lights.
- `outputs/revision-02-eight-angle-neutral.png`: eight matched before/after views.
- `outputs/revision-02-eight-angle-exhibit.png`: same, exhibit light.
- `outputs/revision-02-regions-neutral.png`: head/neck/breast/wing fixed ROIs.
- `outputs/revision-02-regions-exhibit.png`: same, exhibit light.

`assemble-revision.mjs` records exact panel inputs, source and outputs in
`outputs/revision-02-panels.json`, SHA-256
`225d8e22d793c6a105c1af55d47e644b4c777b954bd5c9c74060593de5dcafbc`.
All six generated panel hashes were checked; **only the five panels above
are suitable for review**.

**Rejected supplemental diagnostic:** the sixth panel,
`outputs/revision-02-silhouettes.png`, thresholds shaded pixels against the
background color. Body colors coincided with the background and produced false
white arcs/holes. Do not use it as a silhouette, segmentation, score, acceptance
test or evidence of actual gaps. It is retained only as a failed diagnostic.
No claims rely on it and no further mask-generation attempt was made.

Retained04's two earlier failed reload captures remain partial diagnostics,
as documented in checkpoint 01. They were not rerun or promoted.

## Checks, scope and next decision

| Check | Result |
|---|---|
| `node v2/model/blockout/check-revision.mjs 02` | PASS: generator/native/GLB pins, six regional identities, static export, unchanged cameras |
| `check-native.py` on the new native | PASS: closed/manifold new shells, positive volumes, native wing sides, retained foot ground contact |
| Python compilation and revision-assembler syntax | PASS |
| `node v2/scripts/verify-evidence.mjs v2/compare/outputs/forms-primary-02 v2/model/blockout/primary-02.json` | PASS: all 47 hashes, 22 views, twelve CSV rows, input/producer identity and exact reload |
| Managed comparison screenshot | PASS: loaded revision, pinned reference and NOT ACCEPTED status visible |
| Convenience panel hashes | PASS; five usable panels, one rejected diagnostic |
| Background-derived silhouette extraction | FAIL visual validity; false internal holes; excluded from review |
| Secondary layering / final freeze / surface handoff | NOT BUILT / NOT READY |
| Root build / literal v1.1 output parity / hardware performance | NOT RUN; no runtime/model/publication source changes |
| Owner likeness acceptance | NOT GIVEN |

The original v1.1 workflow/model, donors, references and shared camera source
remain untouched. The temporary comparison workflow was removed after capture;
the previously disclosed automatic port-3001 metadata mapping remains an
out-of-lane environment difference, not part of the intended model change set.
All generated binaries and isolated tooling stay Git/deployment excluded and
workspace-only. No new dependencies in the root, LFS, material finishing,
rigging, engineering, push, merge or publication occurred. Actual mode and spend
remain unknown. Existing downstream tasks already cover surfaces/viewer/QA/
packaging; no overlapping follow-up was proposed.

**Next:** owner decides whether revision 02 clears the silhouette continuation
gate. Approval to add layers does not accept final likeness. If another
silhouette revision is needed, request specific proportion/contour direction
rather than continuing an unbounded unsupervised modeling loop.
