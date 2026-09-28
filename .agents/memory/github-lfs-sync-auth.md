---
name: GitHub LFS sync authentication
description: Safe branch reconciliation when GitHub Git or Git LFS credentials fail in a Replit checkout.
---

Treat LFS checkout hydration, Git branch updates, and LFS object uploads as separate operations. Skipping smudge can let Git merge pointer blobs without downloading media, but it leaves those files unavailable as local assets.

**Why:** In this workspace, fetching Git refs succeeded while LFS smudge failed authentication. A merge preview showed no conflicts, and a normal merge with smudge skipped succeeded; the subsequent regular Git push still failed GitHub authentication. Local-only LFS objects must not be omitted from a push.

**How to apply:** Inspect worktree and merge state after any failed LFS checkout. Use a read-only merge preview before retrying. If smudge is skipped, keep the pointer contents intact and disclose that local media is not hydrated. Push only through normal Git/LFS transport; stop on authentication errors and ask the owner to reconnect GitHub through Replit. Never disable required LFS uploads or ask for credentials in chat.