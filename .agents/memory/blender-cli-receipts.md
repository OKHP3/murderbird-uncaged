---
name: Blender command-line receipts
description: Avoid false success from background Blender when a Python receipt fails.
---

Use `--python-exit-code 1` when a Blender background command runs a Python audit or export, and require the expected receipt as well as a successful exit.

**Why:** Blender 5.2.2 opened a native scene but returned process success after a Python-expression syntax error. Exit status alone without this flag did not prove the audit ran.

**How to apply:** Native openability checks and future headless generation should disable automatic script execution for imported scenes, set the explicit Python failure exit code, and inspect the receipt. Keep source donors immutable.
