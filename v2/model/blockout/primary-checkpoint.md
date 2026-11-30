# Primary silhouette checkpoint 01

**Status: UNREVIEWED; continuation gate NOT CLEARED. Task incomplete.
Likeness NOT ACCEPTED.** No secondary breast/wing layers or asymmetric seam
have been built. The surfaces lane must not start from this checkpoint.

**Owner decision:** “Revise the silhouette first.” This first checkpoint was
not cleared for layering. It remains preserved; see
[`revision-02-checkpoint.md`](revision-02-checkpoint.md) for the subsequent
silhouette revision and its separate evidence.

## Scope and donor choice

Input revision: `0cba2aa47679b1ebacc2d1146aa31810f11b952c`.
Owner subsequently authorized restoring the comparison setup. Seven already-local
originals were byte/hash checked, then copied into the harness cache.
Playwright and playwright-core 1.65.1 were restored from their registry packages
to excluded isolated tooling, with no browser download, install scripts, root
dependency change or reference/LFS download.

Both native donors opened with automatic scripts disabled and
`--python-exit-code 1`; inventories were written under `outputs/`.
Both immutable exported donors were compared with `w2-cameras-1` unchanged.

**PROPOSAL / selected working donor:** First Choice, because its continuous
hooked blade, integrated brow/crown and planted feet provide a more coherent
starting identity than retained04's separated visor/bill and narrow connection.
This is a worker production choice, not owner likeness acceptance. Neither
donor was edited or re-exported over its source path.

**CONFIRMED implementation:**

- Static world-space copies retain First Choice's authored head and legs/feet.
  The head is lowered, slightly flattened vertically, widened and continuously
  stretched in the forward bill zone.
- New station-loft barrel and short thick collar replace the old torso and neck.
  Compact forward shield proxies replace both wings. Native anatomical left
  remains negative X; neither model nor reference was mirrored.
- Support stand, support saddle and studio floor are explicitly omitted from
  this derivative. Their disappearance is not counted as a bird-shape gain.
- Neutral diagnostic clay and dark underbody replace inherited finishes.
  These are temporary comparison materials, not era finishing. Changing
  materials is an appearance confound; compare outlines rather than surface
  attractiveness. No root fit, recenter, camera change or animation was used.

**INFERRED visual assessment:** full-bird side/three-quarter views show a larger
continuous barrel, reduced exposed neck and a longer bill. Wing mass is closer
to the forward torso. Rear views retain a short outline. These are visible
directional changes, not a quantified likeness score or artistic pass.

**Open form issues:** collar and shield proxy edges are coarse; the smooth
barrel lacks the intended irregular shingles; inherited leg/head detail is much
denser than the new blockout. The head-only frozen July view crops the extended
bill near its right edge. No recrop was made to conceal this. The curve and
integration of the collar still need owner direction before layers conceal it.
The native left-side tag establishes identity, not a reference-confirmed repair
location, restricted travel or engineering.

## Frozen checkpoint files

Editable source: `build-primary.py` alongside the excluded native and GLB.
Generator SHA-256:
`ea8c06802ca4befc5c6702f5c585025c2086aca8cf6947ccf09a8b159da543ce`.
Exact generator bytes, donor identity and output bytes are checked by
`check-primary.mjs`. Generation refuses to overwrite an existing iteration.

| Repository-relative file | Bytes | SHA-256 |
|---|---:|---|
| `v2/model/blockout/outputs/primary-01.blend` | 15415937 | `8278911025a70295e10696d326837f875d0093d9e1d38733b51e74abc1db4e41` |
| `v2/model/blockout/outputs/primary-01.glb` | 18837572 | `c4e24de2d4dd78054409c891e2deeff8f65a933d49e38d1a2c23d6b40fa7fbb7` |

Loading contract: `primary-01.json`. Build receipt:
`outputs/primary-01-build.json`, SHA-256
`b4cae679eb998a0de2bdb99e504dde889b51ca5544995002cd146dade9bd1fe1`.
The input revision is not a claim that the new generator is already committed;
its exact source hash is the producer identity until coordinator integration.

## Evidence

- First Choice: `v2/compare/outputs/forms-first-choice/`.
  Receipt SHA-256:
  `7ac188c8d519f83428f23ac56e03c729e67eccc35fd5997027c1e993952c370a`.
- Primary 01: `v2/compare/outputs/forms-primary-01/`.
  Receipt SHA-256:
  `c099434d6736be5eb70183922ba779c4845624e650b07d0a04f34345ae332cd6`.
- Both contain eight angles under each light, the three matched hero directions,
  all six region pairs under both lights, twelve unscored CSV rows and exact
  reload evidence. Each receipt records 47 output-file hashes, 22 camera states,
  input pins and exact harness-source hashes.
- `outputs/before-after-neutral.png` and `outputs/before-after-exhibit.png`
  pair the same eight cameras, before/after, without changing the images' crop.
  `outputs/hero-before-after.png` pairs canon/reference/before/after under both
  lights. `outputs/changed-regions-neutral.png` combines the four changed-region
  ROIs; both-light individual region files remain in the full capture.
- `assemble-checkpoint.mjs` records each panel's input/output hashes in
  `outputs/checkpoint-panels.json`, SHA-256
  `41c9ae60ec258fd41766e45e2422109579da652b24ae3f317f397f5e59f59131`.
- Retained04: `v2/compare/outputs/forms-retained04/` and
  `forms-retained04-02/` retain complete hero/angle/region images but **both failed
  exact PNG reload repeatability**, despite identical camera/projection arrays.
  No successful receipt exists for either; cause is UNKNOWN. No further retry
  was attempted. These are explicitly partial donor diagnostics, not passing
  reproducibility evidence. First Choice and primary evidence passed unchanged.

Fixed rectangular ROIs include background/neighboring anatomy and are not
segmentation. Illustration perspective/scale is approximate. Software
SwiftShader rendering does not establish hardware performance.

## Validation and remaining gate

| Check | Status |
|---|---|
| Seven original pins, two native openability inventories | PASS |
| Frozen harness contract tests | PASS, three tests |
| `node v2/model/blockout/check-primary.mjs` | PASS: generator/donor/output pins, six regions, anatomical sides, static GLB, unchanged cameras |
| Python source compilation | PASS |
| Evidence verifier, First Choice and primary 01 | PASS: 47 file hashes, 22 views, twelve CSV rows and exact reload repeatability each |
| Retained04 exact reload repeatability | FAIL twice; diagnostic outputs retained; no more retries |
| Managed preview screenshot of primary comparison | PASS: reference, loaded blockout, identity and NOT ACCEPTED status visible |
| Repository/private route exposure | PASS: `/.git/config` returned 404 |
| Root build / v1.1 emitted byte parity | NOT RUN; downstream QA scope, no runtime/media source edits |
| Shingles, lifted edges, layered wings, asymmetric left seam | NOT BUILT; requires silhouette continuation decision |
| Final geometry freeze / surface handoff / owner likeness acceptance | NOT READY / NOT ACCEPTED |

One new visual iteration was made. No second non-improving form iteration or
downstream finishing was started. Actual mode and billed spend are UNKNOWN;
no paid-mode selection, billing setting, purchase, new service, LFS transfer,
publication, push or merge occurred. No new task suggestions: existing
downstream surfaces/viewer/QA/packaging work already covers the planned steps.

The temporary comparison workflow was removed after capture, leaving the
original v1.1 workflow intact. Workflow setup automatically added a port-3001
mapping to `.replit`; it is environment metadata, not an exhibit change.
Do not silently include that out-of-lane mapping in a model-only integration.

All model/render binaries remain Git/deployment excluded and workspace-only.
They do not transfer reliably with task forks; source and hashes are not a
backup of the captured bytes. Preserve local masters and evidence for review.
No final public binary inventory or durability claim is made.

**Next owner decision:** continue from this primary shape into breast/wing
layering, or specify a silhouette revision. Continuation is not final likeness
acceptance. Until that decision, keep this as a primary checkpoint only.
