---
name: Blender Replit toolchain
description: Version and headless-render constraints encountered when regenerating this project's native Blender assets in Replit.
---

The current native model assets require Blender 5.2.x. On the `stable-25_05` Replit Nix channel, the `blender` system package resolved to Blender 4.4.3 and could not open these scenes. Verify the actual executable version before opening or saving a native project scene; never convert a newer `.blend` to an older format as a workaround. Headless Workbench rendering also failed without GLX; CPU Cycles rendered the visual-review views successfully.

**Why:** A mismatched executable rejected the compressed 5.2 scene, and a headless OpenGL render crashed after reporting unavailable GLX context support.

**How to apply:** For work on `assets/models/uncaged-*`, use a Blender 5.2.x executable and confirm `--version` first. For background review renders in Replit, prefer CPU Cycles unless a functioning GLX context is confirmed.