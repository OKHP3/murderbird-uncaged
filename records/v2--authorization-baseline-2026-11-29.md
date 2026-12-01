# v2 W0 authorization and baseline receipt

Date: November 29, 2026, America/Chicago. Scope: authorization, preservation, asset openability, exclusions and validation only. **No modeling, materials, render, worker dispatch or candidate acceptance.**

## Authority — CONFIRMED

The owner explicitly answered **“Revised plan as written”** to “Which v2 authorization should govern this task?” The question distinguished the old M0 plan from the revised plan's immediate start, five background tasks, default Power/limited Max and final-only PR. This clears that scope conflict. It does not activate downstream work.

The controlling [execution plan](v2-look-first-execution-plan.md) and [verbatim handoff](v2-replit-brief-2026-11-29.md) are recorded alongside dated `goal.md` and `replit.md` authorization. Attachment SHA-256 and preserved record SHA-256 are both:

`ad91bcc31c229ac084a415057389195c68c77f9de6432e658b3115a841307491`

The temporary v2 mode exception expires December 7 at 00:00 Chicago. It does not alter cross-project preferences, unrelated work or the separate Free-only keyboard assignment.

## Canonical and preservation audit — PASS

- Re-fetched `origin` with tags **without pruning**, retaining all recovery refs. `origin/main` remains **`ff6262f692d6ef6ab32e75af3b11f562e948b7bd`**, dated November 29 15:55:07 Chicago. The intervening six files from `85a21be8` are documentation-only. No canonical runtime/source change was integrated.
- Entry branch: `replit/v2-look-first-20261129`, clean at **`f0c6a906b7c450295e900f006a95977ea090942f`**, one planning commit ahead of canonical main. Local `main` remains `85a21be8cf37b64b33d1a6bf27f04ea73b122e84`; no main merge or reset.
- All remote heads inspected: only `main`. GitHub open PR list returned `[]`. Normal push dry-run to the explicitly named v2 feature branch succeeded. Actual final push is reported separately with the exact remote SHA; dry-run alone is not synchronization.
- Keyboard branch remains **`d02439b09055fa80932e4efc93e506f0ad48db63`**. Existing `replit-agent` current tip and its older archived tip are both retained. Added non-overwriting preservation refs under `refs/archive/v2-authorization-20261129/` for all five local branch tips; old preflight refs remain intact.
- Current local-only branch-history count is **80**, versus the earlier 78: two later planning/metadata histories are preserved, not merged into v2. Full tips are in [the asset ledger](v2--asset-ledger.json).
- `gitsafe-backup/main` remains **`cfe93c4350109899cc82ff2ad2e5af9ab0888d0b`**, with its remote retained.
- Release tag object IDs remain `v1.0.0` **`be988a5fb68eb82cd5db6719eeb774a2262ba1f7`** and `v1.1.0` **`bda1ae31d8579b189511dcbfee3464a2e8ac594f`**; these are tag object IDs, not asserted peeled commits.
- Recovery tag `archive/replit-workspace-2026-11-19` remains **`77c0c713ef21482a1130b4500cc9cf58a83ccebe`**. The existing **9,517,130-byte** bundle advertises that tag; SHA-256 **`1267fb655d2c2ab4cd2dfe2278f8515665c0db4c1d8db52fa33c2812791eb609`**. No archive file/ref was edited. Full restore drill: **NOT RUN**.
- **596 protected tracked files** were compared against canonical raw Git blobs or hydrated LFS SHA-256 identities. **PASS**. Two already-unhydrated LFS pointers remain pointers; no new hydration. Protected scope includes runtime, public, media, atelier, scripts/tests, package inputs, attributes and publication workflow. The ignored CG derivatives were rebuilt only from their unchanged explicit manifest.

## Inputs and tools — PASS

All six still pins **and the seventh video pin** match locally. First Choice native/GLB, retained04 Advanced native and V37 GLB hashes also match the recorded baseline; see paths, bytes and exact hashes in [the asset ledger](v2--asset-ledger.json). No live URL retrieval was repeated here; the plan's earlier live-source verification remains dated evidence, not a new claim.

- Blender executable resolved locally to **5.2.2 LTS** in the Nix store; no installation.
- Copied First Choice into ignored `.local/v2/preflight/first-choice-copy.blend`; opened only that copy using background factory startup, auto-execution disabled, and `--python-exit-code 1`.
- Successful scene receipt: **1,802 objects, 1,791 meshes, 28 images (all packed), 17 materials, four actions, zero external libraries**. No render, save, animation stripping or modeling. Original and copy SHA-256 remain **`019949c70a8aaff3314244b5fc222d9332dcaf23a24ff208576d52791395ae95`**.
- Initial receipt expression had one unmatched parenthesis after the native loaded. One corrected expression produced the scene receipt successfully. This was not a donor repair. Blender's audio/mount warnings did not prevent opening.
- Node **24.22.3**, Git LFS **3.8.0**, unchanged Vite **8.3.8**, Three.js **0.186.1**. No dependencies added/upgraded, no LFS transfer. Hosted LFS quota remains UNKNOWN; treat it as unavailable.

## Storage and publication boundary — PASS

`.local/` was already Git-ignored before the copy. Added explicit future binary-leaf exclusions in `.gitignore` and corresponding `.replitignore` exclusions, without touching `.gitattributes`. References, textures, native/GLB output, raw frames and screenshots must stay under the excluded leaf paths in the worker briefs. Code/JSON/CSV/Markdown remain reviewable.

`.replitignore` is defense in depth only; it does not authorize deployment, change the Vite root build, or provide off-machine storage. No source asset, archive storage or existing LFS rule changed. **Local masters and raw test receipts have no independently verified off-machine backup.** Stop for an owner storage decision if durable transfer becomes necessary.

## Required checks — all PASS

| Command | Actual result |
|---|---|
| `npm ci` | Exit 0; locked install, no dependency edits; zero reported vulnerabilities |
| `npm run build` | Exit 0; 169 emitted files including manifest |
| `node --test tests/*.test.mjs` | Exit 0; 66 passed, zero failed/skipped |
| `node scripts/verify-theme-release.mjs` | Exit 0; four hydrated audio files; 169 intended build files |
| `node scripts/verify-publication.mjs` | Exit 0; local boundary verified, 16 exact V37/story assets and 96 selected CG assets |
| `node scripts/verify-presentation.mjs` | Exit 0; provenance, image sizes, metadata and identity verified |

`dist/` was inspected: **169 files, 411,083,249 bytes**, no v2/records/atelier/private working tree paths or native/EXR masters. Existing Vite >500 kB chunk warning is not a new dependency or runtime change. The release manifest describes the pre-authorization planning head and a modified local tree; this is not a release. Do not claim byte identity to a clean canonical build: W7 must compare all emitted bytes, including revision metadata, without normalization. No missing required build input was found.

Machine-readable results and raw-log digests: [validation record](v2--validation.json). Raw receipts stay under ignored `.local/v2/preflight/`; hashes identify receipts but do not back up their bytes.

Documentation link/JSON checks passed. The verbatim owner attachment uses CRLF, intentionally preserved under `records/** -text`: default staged whitespace checking flags its carriage returns. The scoped check `git -c core.whitespace=cr-at-eol diff --cached --check` passes without altering source bytes, attributes or persistent Git configuration. Byte-for-byte `cmp` and SHA-256 verification also pass.

Initial-viewport browser smoke check: **PASS** at 1280×720, showing the existing root exhibit, bird, navigation and era controls. After `npm ci`, the first capture encountered stale Vite optimized-dependency 504 responses. Restarted the existing `Start application` workflow once; startup logs were clean and the second capture loaded. No runtime/configuration edits were needed. Software WebGL/ReadPixels warnings remain; this is not physical-device, performance or interaction evidence. Keyboard/mobile/interaction checks: **NOT RUN**, no UI changes in W0. Deployment/live parity: **NOT RUN / NOT AUTHORIZED**.

## Deviations, unknowns and continuation

1. **Pre-existing first-commit ordering deviation:** the planning/asset-presentation-metadata commit `f0c6a906b7c450295e900f006a95977ea090942f` was already present before this execution. Therefore authorization cannot literally be the first window commit without prohibited rewriting. Its metadata is preserved and not modified by this task. This task's first new commit records authorization only with supporting documentation/exclusions; no implementation or binary is added.
2. **Approved PR-procedure change:** the revised plan supersedes the assigned task's early M0 PR and three-agent/six-reference/no-Max details. No early PR is opened. One final draft candidate PR belongs to W8 after QA; no merge/publication. This deviation is owner-approved, not silently omitted.
3. **Budget/mode UNKNOWN:** about $25 remaining is the latest owner report, not a live meter. Actual W0 cost, daily/aggregate billed use and mode shares cannot be certified. The owner-monitored arrangement is retained; no new agent dispatched with uncertain headroom. See [usage ledger](v2-ledger.md).
4. **Remaining assignments proposed, not started:** the seven already-queued tasks cover all remaining streams; [individual frozen briefs](v2--worker-briefs.md) supply disjoint paths, dependencies, budgets, checkpoints and stops. No duplicates or nested workers were created. No unrelated task was changed.
5. **Next action:** owner activates “Establish the pinned look bible” when ready, using this W0 receipt and current usage checkpoint. W2 waits for W1; geometry and viewer wait for W2; materials wait for the silhouette gate; QA waits for surfaces/viewer; closeout waits for QA. No M1–M6/W1–W8 execution occurred here. **Likeness remains UNMET / NOT ACCEPTED.**
