# Retained head, optic, and foot likeness review — 2026-09-28

**Review outcome:** **REVISE** the retained head, optic, and foot geometry before likeness acceptance. This is a visual reviewer decision for the local candidate, not an owner acceptance or an engineering finding. The source-aligned geometry remains in the local candidate; this review made no geometry changes and did not authorize publication.

## Scope and references

The review is limited to the pre-existing head, optic, and foot differences included in the regenerated local candidate. The source/artifact receipt reports 24 head, 6 optic, and 36 foot mesh geometries that differ from the frozen GLB, while the corrected candidate has no head, optic, or foot geometry changes versus the clean rebuild from pre-task source. These retained differences must not be attributed to the later breast, neck, and shoulder source edits.

| Evidence | Role |
|---|---|
| [Owner-preferred July head reference](../context/threads/assets/murderbird-camera-series-2026-09-05/murderbird-owner-preferred-july-reference.png) — SHA-256 `47658dba6496f2c8594a40ad412a8bfaa087939e90044d1597329a27ca68d4e9` | Head identity only: swept segmented crown, deep hooked bill, circular optic, and open cheek/mandible line. Its body, feet, pose, and support are outside its selected scope. |
| [Candidate 03](../assets/img/library/murderbird-unified-master-candidate-03-2026-09-06.png) — SHA-256 `538c51bcdbf5bfce95a0932fdbbb0f5868b446f4985346d15e6cacd32430e633` | Full-body silhouette and foot form, including separated clawed toes and a floor-supported stance. It is an illustration, not a measured drawing or model approval. |
| [Builder neutral front](../assets/audit/exterior-v1/geometry-correction-2026-09-27/builder-neutral-front.png), [side](../assets/audit/exterior-v1/geometry-correction-2026-09-27/builder-neutral-side.png), and [three-quarter](../assets/audit/exterior-v1/geometry-correction-2026-09-27/builder-neutral-three-quarter.png) renders | Views of the current local Builder candidate used to inspect the retained regions. The side and three-quarter views expose the optic and hooked profile; front and three-quarter views show both feet. |
| [Source/artifact comparison receipt](../assets/audit/exterior-v1/geometry-correction-2026-09-27/source-artifact-comparison.json) | Establishes which differences predate the regional source edits; it does not establish artistic acceptance. |

## Regional decisions

| Region | Decision | Visual comparison |
|---|---|---|
| Head / crown / bill | **REVISE** | The candidate preserves a recognizable swept head and hooked bill, but the crown reads as a relatively smooth cap rather than the reference's layered, swept plates. The bill is a simpler, flatter wedge, and the cheek/mandible opening is less legible than the reference's deep curved bill and open side contour. |
| Optic | **REVISE** | A circular amber optic and surrounding ring are visible in profile, so the basic feature is present. Compared with the scoped head reference, the candidate shows fewer nested mechanical details around the lens and less separation between the lens and its housing. Revise the housing/lens hierarchy toward the referenced layered assembly. This is a geometry/form comparison, not a judgment of runtime illumination or an exact-diameter claim. |
| Feet / toes | **REVISE** | The candidate keeps floor contact and visible claws, but its toes read shorter and more closely grouped, with less lateral separation and less prominent talon curvature than Candidate 03's broad, separated, clawed foot silhouette. The July head reference was not used to judge the feet. |

## Decision boundary and next action

Keep these source-aligned meshes in the local review candidate for now, but do not describe them as likeness-approved. A later, separately scoped geometry pass should address the head/crown/bill, optic housing, and foot/toe silhouette against their respective references, followed by another visual review. The current task did not edit geometry, rebuild or publish the package, or change the public review manifest.

The public review manifest `assets/review/exterior-v1-publication.json` was unchanged during this review (SHA-256 before review: `e283278eacebebc6c1adff56f6467f7fd780537d43f86dcd62dadfed70744008`). The candidate remains local; no release or deployment was performed.