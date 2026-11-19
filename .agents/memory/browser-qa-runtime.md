---
name: Browser QA runtime
description: Browser automation runtime available in this Replit workspace.
---

In this workspace, Playwright is available at `/mnt/pid2/node_modules/playwright/index.mjs` and Chromium at `/repl/tools/bin/chromium`. The Playwright-managed browser may be absent even though the package is installed.

**Why:** Browser checks failed to launch until the system Chromium executable was passed explicitly.

**How to apply:** Check the current executable locations before use, pass the Playwright module path as the browser script argument, and set `CHROMIUM_PATH` when Playwright's default browser is unavailable.
