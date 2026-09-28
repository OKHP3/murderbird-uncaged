---
name: Blender mesh index validation
description: Defensive checks for generated mesh topology before Blender scene evaluation.
---

For generated meshes, check every polygon vertex index against the mesh's vertex count before triggering `bpy.context.view_layer.update()` or exporting.

**Why:** In Blender 5.2.2, a generated five-vertex cheek plate with a face referencing index five passed mesh creation, then caused a segmentation fault during later view-layer evaluation. A read-only index scan exposed the defect.

**How to apply:** When a regional build finishes but the next dependency-graph update crashes, inspect mesh indices and finite coordinates in an isolated build before blaming transforms or Blender concurrency.