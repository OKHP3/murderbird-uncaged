---
name: Exterior geometry locks
description: Separate source/output drift from regional edits and preserve raster-sensitive tessellation during pixel-locked fairing.
---

Before a regional geometry regeneration, compare the frozen deliverable with a clean rebuild from the pre-edit source. A narrowly scoped source diff does not guarantee that the resulting model differs only in that region when the frozen artifact is already stale.

**Why:** A full rebuild can materialize geometry already present in source but absent from the frozen model, making prior drift look like a change introduced by the current task.

**How to apply:** Compare both the frozen candidate and a clean pre-change-source rebuild against the new output. Record off-region differences, get an explicit scope decision when they affect the visible candidate, and keep that distinction clear in review and release notes.

For a **pixel-identical silhouette lock**, treat the exported triangulation
and contour-edge subdivision as part of the frozen input, not just positions.

**Why:** Subdividing an otherwise unchanged surface changed several mask pixels
in the fixed renderer. Keeping detected contour edges unsplit reduced, but did
not eliminate, those raster differences. Keeping the original GLB triangles
restored exact baseline masks; constrained actual vertex moves then preserved
all nine masks. Mathematical surface equivalence is not raster equivalence.

**How to apply:** Prove zero-deformation mask identity before optimizing or
fairing. For hard zero-pixel locks, prefer the exact exported triangles and
constrain real vertex displacements. Record any topology-induced drift
separately; do not silently attribute it to a shape change or relax the lock.