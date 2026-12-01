---
name: Portable texture packing
description: Why a successful Blender save/export does not prove an editable native contains its referenced texture bytes.
---

Treat native portability as a separate verification from successful GLB export.
A loaded image datablock can still be lazy, so checking only decoded-image
readiness can skip textures that the saved native needs.

**Why:** Blender successfully exported embedded GLBs while the preceding native
saves retained external image dependencies. The portability defect became
visible only when the native was reopened and its packed image data inspected.

**How to apply:** Verify every referenced texture's identity, pack referenced
images regardless of prior decode readiness, then reopen the delivered native
and check the packed byte identities. Preserve an already frozen output by
writing a separate portable copy rather than overwriting evidence.
