---
name: Historical task artifacts
description: Handling task references to review artifacts absent from the current checkout.
---

When an assigned task names an artifact that is missing from the worktree, inspect Git history for the exact historical content before recreating or restoring it. Record whether the current artifact is unavailable and whether its historical evidence was revalidated; do not imply a historical packet is present in the current checkout.

**Why:** Review tasks can remain actionable after later main-branch changes remove their referenced packet, while old renders and manifests may no longer match current assets.

**How to apply:** Check the current path and status first, then inspect the relevant historical commit. Keep owner decisions and candidate approvals distinct from the availability or technical validity of historical evidence.
