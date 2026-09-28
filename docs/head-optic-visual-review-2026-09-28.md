# Head and optic local-candidate review — 2026-09-28

**Decision: REVISE.** The revised local candidate is closer to the owner-preferred July head reference than the clean pre-edit rebuild, but it is not likeness-accepted. This is a visual reviewer decision, not owner acceptance or an engineering finding.

## Scope and comparison method

The July reference is used only for head identity: swept crown plates, the hooked bill and cheek line, and the circular optic. Its body, feet, pose, and support are outside this comparison. The lower part of some renders includes the neck and body for framing; those regions were not scored against the reference.

The pre-edit and revised candidates were rebuilt from the same structural source (`murderbird-structure-v1.blend`, SHA-256 `9859c1044fe035f140448b23cef477eb9fb3cc4daa8aaf42837ebb8d7dba7541`) in Blender 5.2.2. Each candidate was rendered with the same two orthographic cameras, lights, resolution (1000 × 900), CPU Cycles settings, and neutral clay material. This makes the views useful for form comparison; the neutral material does not assess the amber lens color or runtime illumination.

| View | Pre-edit source rebuild | Revised local candidate |
|---|---|---|
| Side | [Neutral side](../assets/audit/exterior-v1/head-optic-review-2026-09-28/before-builder-head-neutral-side.png) | [Neutral side](../assets/audit/exterior-v1/head-optic-review-2026-09-28/builder-head-neutral-side.png) |
| Three-quarter | [Neutral three-quarter](../assets/audit/exterior-v1/head-optic-review-2026-09-28/before-builder-head-neutral-three-quarter.png) | [Neutral three-quarter](../assets/audit/exterior-v1/head-optic-review-2026-09-28/builder-head-neutral-three-quarter.png) |

Reference: [Owner-preferred July head image](../context/threads/assets/murderbird-camera-series-2026-09-05/murderbird-owner-preferred-july-reference.png), SHA-256 `47658dba6496f2c8594a40ad412a8bfaa087939e90044d1597329a27ca68d4e9`.

## Regional decisions

| Region | Decision | Visual finding |
|---|---|---|
| Crown | **REVISE** | The new raised folds and swept plate overlaps separate the crown from the smoother pre-edit cap. The long raised lines still read more like ribs than the reference’s short, overlapping feather-like plates. |
| Bill and cheek | **REVISE** | The revised upper arch and deep terminal hook improve the side silhouette, and the open C-shaped cheek/mandible line is more legible. The three-quarter view still reads as a broad, planar wedge rather than the reference’s continuous curved shell and hooked profile. |
| Optic | **IMPROVED; retain for the next local review** | The passive socket now has a clearer hierarchy of bearing rim, outer lip, recessed seat, and lens; the Builder optic also has a focus retainer, iris bezel, and central aperture. The geometry is more layered, but these neutral renders cannot judge the amber lens appearance. |

The overall **REVISE** decision means keep this as an improved local candidate and continue the head-likeness review before acceptance.

## Rig, era, and source/output checks

- Compared 14 rig/contract nodes in the pre-edit and revised `.blend` files, including the head, jaw, cranial cover, Builder optic group, and bill-contact landmark. Parent names and world transforms match; no pivots or the existing contact landmark moved in this pass.
- The generated inventory grows from 1,323 to 1,368 part records. Differences are confined to the head, bill, and optic inventories; the neck and all body, wing, and foot region inventories match the pre-edit rebuild.
- The new focus retainer, iris bezel, and central aperture are Builder-only. Passive socket housing parts are present in Maker, Mechanic, and Builder; the existing powered amber lenses remain Builder-only.
- The pre-edit rebuild is the comparison baseline, not the frozen publication artifact. Existing source/artifact drift is documented in the [retained-region review](retained-head-optic-foot-review-2026-09-28.md); changes that predate this pass are not attributed to this edit.
- The generated candidate passed `scripts/verify-exterior-construction.mjs` in the isolated build directory: the bill-contact landmark is within `3.8e-9 m` of the exported upper-bill surface, rigid owners remain independent, and advanced optics remain excluded from earlier eras.

Build comparison hashes:

| Artifact | SHA-256 |
|---|---|
| Pre-edit head/neck source | `1146d1374021a2f9c3a146832d6633f327a33086df7d28d85de838c1d44558dd` |
| Revised head/neck source | `fb4a85292cd2d2543d5936d5291e6bdcc3542abd63ee346ae4e8fb4030e19afb` |
| Pre-edit clean-rebuild GLB | `c41a7b10237373336bb585840295a1fea282ba17f13d5f0cebc68ba412be3c6a` |
| Revised local-candidate GLB | `7e097473385e006fb5a53857ee8dc80d8f0493cecaafead0be40fa4f1e458691` |

The public review manifest `assets/review/exterior-v1-publication.json` remains unchanged (SHA-256 `e283278eacebebc6c1adff56f6467f7fd780537d43f86dcd62dadfed70744008`). The revised candidate and comparison renders remain local; no release or deployment was performed.