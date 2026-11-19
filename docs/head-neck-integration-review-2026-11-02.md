# Head-to-neck integration review — 2026-11-02

**Finding: the expanded neck cladding integrates with the owner-approved head in the reviewed candidate.** In side and three-quarter views across Maker, Mechanic, and Builder, the cladding stays below and behind the cheek transition. It does not cover the eye rim, cheek struts, bill root, or the open under-cheek gap. The enlarged collar adds visible mass beneath the skull, but the head, cheek, and neck remain visually separable.

This is a visual integration result, not a new likeness approval. No accepted head geometry was changed.

## Evidence and source boundary

The isolated head renders in the earlier review did not include neck geometry. The assigned review document and receipt were absent from this checkout, so their historical versions were inspected in Git history. The expanded cladding source was preserved in candidate revision `96378c843d5cd8d3da481ddfeec05224c86e7bba`. Its `scripts/exterior-head-neck.py` SHA-256 is `5cdea79dbf00a2e89db3f6d72ae2bf0fc656b2f9099440d733d0e428fe60b4ae`; the same source hash is recorded with the owner-approved crown and bill in revision `7aa24f24256a3de4d04c3d34bb8e03c2d1788763`. The neck envelope in that candidate broadens the shingle sections and neck-ring sampling by 10%; the head profile is unchanged.

The candidate was rebuilt in an isolated temporary directory with Blender 5.2.2 from the preserved structural base (SHA-256 `9859c1044fe035f140448b23cef477eb9fb3cc4daa8aaf42837ebb8d7dba7541`) and the exact source scripts from the candidate revision. The temporary combined GLB was 16,764,248 bytes, SHA-256 `546359791dbc03783ff7947bdcc8b388b7ba3a1c692ab2e71afb89ab8f8399d7`. The temporary model was not substituted for or saved over the main-branch model.

**Important availability limit:** the current main checkout does not contain this candidate. Its head/neck source hash is `1146d1374021a2f9c3a146832d6633f327a33086df7d28d85de838c1d44558dd`, and its combined GLB hash is `c41a7b10237373336bb585840295a1fea282ba17f13d5f0cebc68ba412be3c6a`; neither contains the expanded candidate reviewed here. Therefore these views verify the preserved expanded candidate, not the main-branch export. Updating or promoting the main model is outside this review.

## Matched context views

All six images show the head, bill, optic, expanded neck cladding, and neck-to-breast bridge in Blender Cycles CPU at 24 samples with denoising, 1100 × 1000, AgX color management, neutral three-area lighting, and orthographic side or three-quarter cameras. The full torso and unrelated assemblies are hidden. Exact image hashes and per-era mesh counts are in the [render receipt](../assets/audit/exterior-v1/head-neck-integration-2026-11-02/render-receipt.json).

| Era | Side | Three-quarter |
|---|---|---|
| Maker | ![Maker side: assembled head and neck](../assets/audit/exterior-v1/head-neck-integration-2026-11-02/maker-assembled-head-neck-side.png) | ![Maker three-quarter: assembled head and neck](../assets/audit/exterior-v1/head-neck-integration-2026-11-02/maker-assembled-head-neck-three-quarter.png) |
| Mechanic | ![Mechanic side: assembled head and neck](../assets/audit/exterior-v1/head-neck-integration-2026-11-02/mechanic-assembled-head-neck-side.png) | ![Mechanic three-quarter: assembled head and neck](../assets/audit/exterior-v1/head-neck-integration-2026-11-02/mechanic-assembled-head-neck-three-quarter.png) |
| Builder | ![Builder side: assembled head and neck](../assets/audit/exterior-v1/head-neck-integration-2026-11-02/builder-assembled-head-neck-side.png) | ![Builder three-quarter: assembled head and neck](../assets/audit/exterior-v1/head-neck-integration-2026-11-02/builder-assembled-head-neck-three-quarter.png) |

## Visual assessment and limits

- **Side:** the eye housing, upper cheek strut, lower hinge fork, and bill root remain exposed. The widened cervical shingles sit below the cheek and step into the lower neck without crossing that transition.
- **Three-quarter:** the neck collar reads as a distinct assembly behind and below the jaw. The throat opening and cheek hardware remain readable rather than merging into one plate mass.
- **Caveat:** the expanded collar makes the under-cheek/upper-neck area denser. This is visible mass, not a demonstrated obstruction; reducing it would be a separate owner-directed design decision.
- **Not tested:** articulation, collision clearance, native-scene production readiness, or approval of the complete exterior.

The integration result is **PASS for the preserved expanded candidate in the reviewed still views**. It does not change the accepted head likeness or establish that the main-branch export currently contains this candidate.

## Repeatable evidence check

Run `npm run audit:head-neck` after changing the head/neck source or before relying on this saved review. The checker verifies all six assembled images (side and three-quarter for Maker, Mechanic, and Builder), each image's SHA-256, the required `head` and `neck` region evidence, the visual-review checklist, and the exact source/export hashes pinned to every view. Missing or stale evidence fails with the era and view named.

The visual checklist records a human judgment; the script does not use image recognition to decide whether cladding actually obscures a feature. The head/neck source hash is compared with the current source. This receipt's combined GLB was temporary and was not retained, so a normal run warns that it cannot rehash that export. When the exact reviewed GLB is available, verify it too with `npm run audit:head-neck -- --export path/to/reviewed.glb`. Supplying a different or newer export fails rather than silently reusing these images.

The receipt is archival evidence for the export hash recorded in it, not a visual inspection of the later active combined export. A successful receipt check must not be described as a visual review of a different export.

## Active model integration — 2026-11-10

The reviewed head-and-neck source is now active in the rebuilt exterior. `scripts/exterior-head-neck.py` matches the exact source hash recorded above (`5cdea79dbf00a2e89db3f6d72ae2bf0fc656b2f9099440d733d0e428fe60b4ae`), preserving the approved head and the 10% expanded neck envelope. The active build pipeline and body-region source were retained unchanged; their SHA-256 hashes are `b6b5ccfcb78647d6033922f36d4c00d283407bfe192445d46936f8177a9e9ec3` and `2156393aa61d57bcd9659a875858bfb1f8b40838c131b895ae4a1e55def427af`, respectively.

Blender 5.2.2 rebuilt the combined runtime model from the active source set and the preserved structural base. The combined GLB is 16,800,268 bytes with SHA-256 `3a962cb82b2e4c3fe3c474185d678276528e1f99e07e8a260a389fe48bc2e307`. The matching editable scene and Maker, Mechanic, and Builder exports were also rebuilt; `assets/models/uncaged-exterior-v1/exterior-inventory.json` now records their hashes and the 1,341 exported parts. Regenerated texture hashes match the previous inventory.

This is source/export integration, not a new likeness approval or a new visual, articulation, or collision review. The 2026-11-02 still-view finding remains scoped to the preserved candidate, and approval of the complete exterior remains pending.
