---
name: Portable npm lock URLs
description: Preserve portable package-lock tarball links when Replit package installs use its internal firewall.
---

**Rule:** If a Replit package install rewrites `package-lock.json` tarball URLs to `package-firewall.replit.internal`, retain the exact package versions and integrity hashes but restore the official `https://registry.npmjs.org/` URLs. Do not disable or bypass the package firewall.

**Why:** GitHub Actions and other external CI runners cannot resolve Replit's internal package-firewall host. A clean `npm ci` and build succeeded with public registry URLs while the Replit firewall remained in place.

**How to apply:** After package updates in Replit, inspect `resolved` lockfile URLs, normalize any internal host to the official npm registry, and verify with the configured post-merge setup. Keep security-policy blocks explicit; update to a safe allowed release instead of routing around them.
