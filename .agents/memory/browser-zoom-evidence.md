---
name: Browser zoom evidence boundaries
description: Avoid false zoom and fallback claims when collecting Living Plates browser evidence.
---

Verify the effective state on the exhibit origin, not merely the requested
browser action. Native page zoom is origin-specific: resetting zoom while on
the browser's settings page does not reset the exhibit's zoom. A registered
renderer-failure injection likewise does not prove the fallback actually ran.

**Why:** Browser QA calibration exposed both mismatches between requested and
observed state. Unchecked intent would have mislabeled screenshots and a
font-preference comparison.

**How to apply:** Assert effective device pixel ratio/layout dimensions after
returning to the exhibit, and assert rendered fallback visibility and inactive
camera focus state before labeling fallback evidence. Keep native page zoom,
browser font preferences, viewport resizing and true text-only zoom separate.
