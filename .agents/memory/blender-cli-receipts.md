---
name: Blender command-line receipts
description: Avoid false success from background Blender when a Python receipt fails.
---

Use `--python-exit-code 1` when a Blender background command runs a Python audit or export, and require the expected receipt as well as a successful exit.

**Why:** Blender 5.2.2 opened a native scene but returned process success after a Python-expression syntax error. Exit status alone without this flag did not prove the audit ran.

**How to apply:** Native openability checks and future headless generation should disable automatic script execution for imported scenes, set the explicit Python failure exit code, and inspect the receipt. Keep source donors immutable.

Blender 5.2's `mathutils.geometry.tessellate_polygon` can return triangle index
triples, unlike older examples that iterate returned Vectors.

**Why:** Treating its integer results as vectors caused a pre-export type error
in this runtime. The API's return representation must be checked, not assumed.

**How to apply:** Accept index triples explicitly when building polygon faces;
only map vector coordinates when the returned values actually are vectors.
