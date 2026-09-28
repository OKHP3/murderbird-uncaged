# Foot and toe silhouette review — 2026-09-28

**Decision: PASS for this scoped local revision.** Retain the broadened, more separated three-toe silhouette in the local exterior candidate. This is a visual reviewer decision about the feet only. It is not owner likeness approval, does not accept the full exterior, and does not authorize publication. It supersedes only the foot/toe **REVISE** finding in the [retained-region review](retained-head-optic-foot-review-2026-09-28.md); the head and optic decisions remain unchanged.

## Scope and visual evidence

Candidate 03 is used as an illustrative full-body reference, not a measured drawing. The comparison evaluates whether the three forward toes read wider apart, whether their plates follow that spread, and whether the hooked talons remain visible without dropping below the floor.

The **before** scene is a clean rebuild from the pre-edit region source and the same structural source used for the **after** scene. Both were rendered in Blender 5.2.2 LTS with the same neutral-clay material, CPU Cycles settings, and cameras.

| View | Before | Revised |
|---|---|---|
| Full-body front | [before](../assets/audit/exterior-v1/foot-silhouette-review-2026-09-28/before-front-neutral.png) | [revised](../assets/audit/exterior-v1/foot-silhouette-review-2026-09-28/after-front-neutral.png) |
| Full-body three-quarter | [before](../assets/audit/exterior-v1/foot-silhouette-review-2026-09-28/before-three-quarter-neutral.png) | [revised](../assets/audit/exterior-v1/foot-silhouette-review-2026-09-28/after-three-quarter-neutral.png) |
| Feet front | [before](../assets/audit/exterior-v1/foot-silhouette-review-2026-09-28/before-feet-front.png) | [revised](../assets/audit/exterior-v1/foot-silhouette-review-2026-09-28/after-feet-front.png) |
| Feet three-quarter | [before](../assets/audit/exterior-v1/foot-silhouette-review-2026-09-28/before-feet-three-quarter.png) | [revised](../assets/audit/exterior-v1/foot-silhouette-review-2026-09-28/after-feet-three-quarter.png) |
| Reference | [Candidate 03](../assets/img/library/murderbird-unified-master-candidate-03-2026-09-06.png) | — |

## Source revision

The active regional source, `scripts/exterior-body-regions.py`, now:

- moves the three inherited toe, cuff, and talon assemblies outward by 30% around the outer-talon midpoint;
- extends each existing talon 12% forward from its toe-root end, preserving its vertical coordinates;
- widens and lengthens the three toe sheaths and places them over the revised digit centers.

Measured mean talon-center spacing increased from 0.1104 m to 0.1414 m (about 28%). The 30% source factor applies to each mesh's offset from the outer-talon midpoint; the measured center spacing is not exactly 30% because the inherited talons are asymmetric.

The feet remain built on the inherited `left-foot` / `right-foot` and `left-toes` / `right-toes` groups. No rig node was added, removed, reparented, or repositioned.

## Verification

- **PASS — region isolation:** Comparing the regenerated scene with the clean pre-edit-source rebuild found 1,368 mesh objects in each. There were no object additions or removals; 252 meshes changed, all in the foot region, with no off-foot geometry or attachment changes.
- **PASS — rig preservation:** Both foot groups remain parented to their original shins; both toe groups remain parented to their original foot groups. Their world transforms are unchanged.
- **PASS — floor clearance:** The minimum world-space Z in each regenerated foot/toe region is 0.007252 m, unchanged from the pre-edit scene. The toe-spacing and forward-reach changes do not lower the talon tips or penetrate the nominal Z=0 floor. This is a static rest-pose check, not a dynamic collision test.
- **PASS — generated-file receipt:** Every generated-file digest in `assets/models/uncaged-exterior-v1/exterior-inventory.json` matches its file.
- **PASS — publication boundary:** `assets/review/exterior-v1-publication.json` is unchanged (SHA-256 `e283278eacebebc6c1adff56f6467f7fd780537d43f86dcd62dadfed70744008`). No publication or release was performed.

## Limits and next review

The revised feet read broader and more separated in both neutral views, with the talon tips still visible beyond the toe plates. They remain a simplified mechanical interpretation of Candidate 03; the illustration does not establish exact proportions or fabrication details. Dynamic clearance through leg and toe motion was not assessed here. The app bundle and fixed preview art were not rebuilt.