---
name: Exterior source/output alignment
description: How to distinguish a regional geometry edit from older differences between committed source and frozen model assets.
---

Before a regional geometry regeneration or visual review, compare the frozen deliverable with the exact task source and a clean rebuild. A narrowly scoped source diff does not guarantee that the resulting model differs only in that region when the frozen artifact is already stale. If the task-specific source is preserved only in Git history, build it in an isolated temporary output and label the render as that candidate; do not present it as the current main-branch model.

**Why:** A full rebuild can materialize geometry already present in source but absent from the frozen model, making prior drift look like a change introduced by the current task. A task may also target an approved candidate whose source and export are no longer in the active checkout.

**How to apply:** Compare both the frozen candidate and a clean pre-change-source rebuild against the new output. Verify exact source and output hashes, record off-region differences, and keep historical candidate evidence distinct from the active model in review notes.