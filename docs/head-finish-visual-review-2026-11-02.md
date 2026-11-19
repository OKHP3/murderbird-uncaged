# Head finish and presentation review — 2026-11-02

**Finding: The current head finish does not yet read like the July reference. The approved crown-and-bill shape decision is unchanged.**

## Scope and evidence

The earlier owner decision approved the revised crown and bill from neutral clay side and three-quarter views on 2026-10-14. That approval record was recovered from Git history because its former review document was not present in the current checkout. This review does not reopen or amend that shape decision.

The current combined exterior GLB was rendered with its assigned era materials, in the same neutral three-area-light arrangement used for the exterior authoring proof. The renderer isolated only the `head`, `bill`, and `optic` regions. It did not change or save any model geometry.

| Evidence | Record |
|---|---|
| Current model | `assets/models/uncaged-exterior-v1/murderbird-exterior-v1.glb` |
| Model SHA-256 | `c41a7b10237373336bb585840295a1fea282ba17f13d5f0cebc68ba412be3c6a` |
| July reference source SHA-256 | `47658dba6496f2c8594a40ad412a8bfaa087939e90044d1597329a27ca68d4e9` |
| Render setup | Blender 4.4.3; Cycles CPU, 32 samples with denoising; 900 × 900; AgX; orthographic 0.88 m camera |
| Receipt and rerender script | [render receipt](../assets/audit/exterior-v1/head-finish-review-2026-11-02/render-receipt.json) · [render script](../assets/audit/exterior-v1/head-finish-review-2026-11-02/render-head-finish.py) |

The source `.blend` is saved in Blender 5.2’s compressed format and could not be opened by the available Blender 4.4.3 runtime. The material review therefore uses the current combined GLB, whose exact hash is recorded above; it is not represented as a Blender-source render.

## Matched-view comparison

The preserved July crop is a perspective illustration, so these side and three-quarter renders support qualitative comparison only, not dimensional measurement.

| View | July head reference | Maker | Mechanic | Builder |
|---|---|---|---|---|
| Side | ![July head-only reference](../assets/audit/exterior-v1/head-finish-review-2026-11-02/july-head-only-reference-crop.png) | ![Maker side](../assets/audit/exterior-v1/head-finish-review-2026-11-02/maker-head-finish-side.png) | ![Mechanic side](../assets/audit/exterior-v1/head-finish-review-2026-11-02/mechanic-head-finish-side.png) | ![Builder side](../assets/audit/exterior-v1/head-finish-review-2026-11-02/builder-head-finish-side.png) |
| Three-quarter | ![July head-only reference](../assets/audit/exterior-v1/head-finish-review-2026-11-02/july-head-only-reference-crop.png) | ![Maker three-quarter](../assets/audit/exterior-v1/head-finish-review-2026-11-02/maker-head-finish-three-quarter.png) | ![Mechanic three-quarter](../assets/audit/exterior-v1/head-finish-review-2026-11-02/mechanic-head-finish-three-quarter.png) | ![Builder three-quarter](../assets/audit/exterior-v1/head-finish-review-2026-11-02/builder-head-finish-three-quarter.png) |

## Remaining finish and presentation mismatch

- **Metal appearance:** the reference reads as dark, warm bronze with green-blue patina, mottled wear, and bright rubbed edges. In the tested exterior lighting, the current head reads mostly as smooth, cool gray metal. The broad highlights reduce the contrast between overlapping crown pieces and make the bill face especially dominant.
- **Crown presentation:** the reference has many distinct, swept overlapping plates. The current head has a broad, relatively smooth crown field whose plate divisions are less visible at these views. This is recorded as a finish/readability mismatch, not a request to change the approved crown geometry.
- **Optic:** the Builder lens is amber but appears as a flat, non-glowing disc beside the bright orange optic in the reference. The Maker and Mechanic dark optics are era-specific and are not flagged as defects here.
- **Bill presentation:** the side view retains a downward taper, while the three-quarter view still reads as a wide planar wedge rather than the more curved, darkly layered hooked bill in the reference. The earlier neutral review already noted this appearance; this render does not change the approved shape decision or claim a new geometry defect.

## Decision boundary

**Historical shape decision:** approved crown and bill, as recorded on 2026-10-14.  
**Current finish evidence:** a visible material and lighting mismatch remains; no material or lighting approval is established by this check.  
**Work not performed:** no geometry, source materials, texture maps, runtime exports, or application files were edited.

The mismatch should be handled as a separate material/presentation review. The full head-to-neck transition and whole-character context were not included in these isolated renders.
