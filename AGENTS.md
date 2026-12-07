# MurderBird: Uncaged Agent Guidance

**Current shared goal:** read the root-level [goal.md](goal.md) before assigning, reviewing or starting work. Its YAML front matter records `last_updated`; use GitHub `main` for the latest shared revision. Cross-system review and commentary: [issue #14](https://github.com/OKHP3/murderbird-uncaged/issues/14).

**Current campaign authority (December 6, 2026).** Read [the five-system campaign decision](goal.md#december-6-campaign-alignment) and [the post-by-post media and links](records/linkedin-series--publication-schedule.json). The LinkedIn campaign now runs December 7–17; only Post 1 has a confirmed time, December 7 at 8:00 a.m. America/Chicago. Notion remains private. On December 7 Jamie declared v1.2.0 the current release, and GitHub Pages still serves the v1.1 exhibit build; campaign scheduling does not accept likeness or promote a candidate. The separately bounded v2 work and Living Plates keyboard review retain their own scope, budget and stop rules in `goal.md`.

These instructions govern work in this repository only. They do not replace or modify OverKill Hill P³ universal governance. Read [the repository boundaries](records/repository-boundaries.md), [the asset guide](records/README.md), and [NOTICE.md](NOTICE.md) before migrating or publishing MurderBird material.

## Repository roles

- Notion is Jamie's private content repository and database for writing and preparing publication with authorized tools. It is not for external sharing. Do not publish its pages or copy private contents into this public repository merely to synchronize systems.
- This repository is the canonical home for MurderBird creative production and the interactive exhibit application, including source imagery, video, music, lyrics, story-source snapshots, production material, models, and app code.
- GitHub is both the versioned artifact repository and the publishing service for approved outputs. Replit is the web application's polishing and production workspace; it consumes and returns scoped work to this repository. Production work and a preview do not establish a live release.
- The OverKill Hill website retains the published MurderBird story, its page shells, and stable deployment assets. Preserve a source snapshot here when required for production provenance; identify its published URL and source revision. Do not imply a local snapshot is the live page.
- FoundRy routes and incubates separate work. Route accepted MurderBird production material to this repository; do not treat a FoundRy copy as the canonical production archive.
- Imported website scripts, tests, and configuration are kept as `records/website-support--*` files. They are historical reference material, not active exhibit tooling.

## Layout and preservation

- Keep the tree flat (flattened November 19, 2026). Shipped media goes in `media/` with descriptive lowercase names; records go in `records/` with a `group--name` prefix instead of subfolders. Do not recreate deep iteration trees (`v15/attempt-02/browser-<hash>/...`) on `main`.
- Every file in `media/` is pinned by `media/cg-publication.json`, `media/production-v37.json` or a `records/` ledger. Add a file only together with its manifest or ledger entry.
- Retired iterations, renders and study scripts are in Git history at tag `archive/pre-flatten-2026-11-19`; `records/flatten-map-2026-11-19.csv` maps every old path. Recover from there rather than re-importing.
- Record facts from the files and source system. Mark unknown provenance, licensing, production status, and technical dependencies as unknown; do not infer them from names, dates, or appearance.
- Preserve the source's draft, working, and final labels. The owner-accepted Iron Verdict v3 is a synthesized sung performance; no human vocalist recording is claimed. Do not upgrade any asset's status without supporting evidence.

## Privacy, licensing, and publication

- The MurderBird character, story, art, models, music, and related creative content are all rights reserved under `NOTICE.md`; the MIT license applies to code. Do not imply that a source or migration makes creative material open licensed.
- Private local archives belong under `.local/archives/`, including `music-session-2026-09-17/`. Before copying files there, confirm the path is Git-ignored. Never stage, commit, upload, or publish a private session archive.
- Never put provenance ledgers, source archives, production sessions, private material, or imported historical support files under `public/`. Vite copies `public/` into the website build. Browser use of any other file must be explicit in application code.
- Before a release, build with `npm run build` and inspect `dist/` to verify that only intended, approved runtime files are included. A local build does not prove a successful GitHub Pages deployment; verify the exact deployment run and SHA for publication claims.
- Replit is the polishing and production workspace; its preview is not the production host. Do not publish this application through Replit. Connector authorization and the exact checkout must be checked before claiming remote synchronization.
- Replit communication and execution must use **Free mode only**. Always decline Power or Max prompts. Never select, authorize, or recommend a paid-mode fallback or change billing. If Free mode cannot continue, preserve the checkpoint and report the actual limit. This explicit owner rule supersedes any skill's Free-first or escalation guidance.

## Changes and verification

- The September [incremental delivery mandate](records/incremental-delivery.md) is historical. Use the scope and stop rule in the current owner decision.

- Preserve the existing Vite, Three.js, and Web Audio architecture. Do not add dependencies or turn this exhibit into a general publishing or backend application without a separately scoped request.
- Keep changes small and limited to the requested asset, story, or exhibit scope. Use lowercase kebab-case for new ordinary files and directories; retain tool-required names and established source paths.
- For app or asset-reference changes, run `npm ci` and `npm run build`. Review the emitted `dist/` paths and confirm referenced assets resolve. For the November 29 keyboard review, if the required LFS inputs are missing, report the full build as blocked and complete the independent Plates tests and private browser checks described in [replit.md](replit.md). For scene changes, check both the WebGL scene and the illustrated fallback; see `.agents/memory/webgl-preview.md`.
- Report which files changed, what evidence supports their provenance and status, and which checks actually ran. Separate local verification from remote CI, deployment, and human acceptance.

## Project agent skills

See [.agents/skills/README.md](.agents/skills/README.md) for the seven installed Skillz workflows and their source provenance. Load the narrowest matching skill before using it. These workflows supplement this guide; they do not change creative authority, asset preservation, private archive, or publication boundaries.
