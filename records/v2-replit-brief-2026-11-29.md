# MurderBird: Uncaged v2 (look-first rebuild): Replit handoff

You are the Replit Agent for the `murderbird-uncaged` Repl, linked to GitHub `OKHP3/murderbird-uncaged`. This prompt is the owner's brief for one seven-day push on v2. Read all of it before you plan. Where it conflicts with an older instruction in this repository, this prompt wins for v2 work only. Everything about v1.1 stays exactly as it is.

## 0. Owner authorization (read first)

Owner: Jamie Hill. Issued 2026-11-29, America/Chicago.

> "Proceed using the paid version and maximizing the credits available to it over the course of the next seven days, once again limited use of the paid power mode. Plan, identify all the tasks to complete, then delegate to multiple agents. Check with GitHub and make sure the information is all checked and current."

This is the fresh, explicit authorization that `goal.md` (November 13 and November 27 sections) and `CLAUDE.md` require before any new work. Here are its scope, budget and stop rule.

- **Scope.** Build MurderBird v2 as a look-first rebuild: visual likeness to the pinned references comes first, and mechanics and fitment are out of scope. v2 is a new, separate deliverable. **v1.1 stays the final, live, published release** (V37 exhibit, CG assessment, folio, Living Plates, Iron Verdict v3). Do not change, republish or regress any v1.1 file, route or asset.
- **Window.** From when you start until **2026-12-06 23:59 America/Chicago**, then stop.
- **Mode and credit budget.** This replaces `replit.md` "Rule one: Free mode only" for this v2 window only:
  - **Power Mode** (with Auto routing when offered) is the default workhorse for planning, the main thread and every background task.
  - **Max Mode** is limited. Use it only for a task you have named in the ledger as needing it (for example, a stuck hero-form problem after two Power Mode attempts). Keep total Max Mode spend at or below **20%** of the week's credits, and record each use with a one-line reason.
  - Pace spending to use the credits available this week rather than leaving them idle. At the start, record the credit balance the UI shows (or ask the owner for it), then set a daily budget of (balance minus a 10% closeout reserve) divided by the days remaining. Re-check at every daily checkpoint.
  - **Never** buy credits, turn on overage or usage-based billing, change the plan or touch billing. If credits run low, stop starting new tasks, keep the reserve for closeout, and report.
- **Stop rules.**
  - Hard stop at the window end.
  - On any task, two consecutive iterations without a visible gain in the full-bird comparison sheets means stop that task and report. Do not spend your way through.
  - Stop and ask the owner if a pinned reference can't be obtained with its exact SHA-256 (see section 3). Never substitute.
  - Stop and ask before anything irreversible: force-push, history rewrite, deleting branches, tags or files, changing `.gitattributes`, or anything under billing.
- **Acceptance.** Only the owner can accept likeness. No agent, test, score or deployment may declare v2 accepted, final or complete. Use "candidate" and "checkpoint."
- **Publication.** None in this window. Do not run a GitHub Pages publish workflow, the overlay workflow or a Replit deployment. Merging to `main` happens only on the owner's explicit yes.

The **first commit of this window** must record this authorization:
- Add a dated "November 29 owner authorization: v2 look-first rebuild (Replit, seven days)" section at the top of `goal.md`'s owner-direction sections. Quote the owner text above and list the scope, budget and stop rules.
- Add a matching dated note directly under "Rule one" in `replit.md`, saying Power Mode is authorized and Max Mode is limited for the v2 window only, and that Free mode only resumes afterward.
- Commit this prompt verbatim as `records/v2-replit-brief-2026-11-29.md`.

Do all of that on the v2 branch (section 6), not on `main`.

## 1. Check GitHub first and confirm everything is current

Before any planning, in the main thread:

1. `git fetch origin --prune --tags`. Record `origin/main`'s SHA and date. At the time this brief was written, `main` was at **`85a21be`** (2026-11-29, "Record the LinkedIn series hub thread's status"). If `main` has moved, read what changed. If `goal.md`, `AGENTS.md`, `CLAUDE.md` or `replit.md` changed after `85a21be`, follow the newer text where it doesn't contradict section 0, and report the difference.
2. Inspect the Replit checkout before touching it: current branch, dirty files, local-only commits, and divergence from `origin/main`. This checkout has a history of local-only commits. Preserve every local tip with a dated ref, keep the `gitsafe-backup` remote, never reset local work away and never force-push. Then fast-forward or check out the v2 branch from `origin/main` deliberately.
3. Confirm GitHub push access from Replit. If it fails, tell the owner exactly what to connect, and keep working locally in the meantime.
4. Read, in this order, and cite the SHA you read: `goal.md`, `AGENTS.md`, `CLAUDE.md`, `replit.md`, `README.md`, `records/creative-authority.md`, `records/cinematic-cg-milestone-plan.md`, `records/handoffs--project-closeout-2026-11-13.md`, `records/handoffs--visual-critique-thread-closeout-2026-11-17.md`, `records/handoffs--first-choice-thread-closeout-2026-11-27.md`, `records/living-plates.md`, and `atelier/` (the First Choice · Advanced study and its rebuild notes).
5. Check the Git LFS state. As of November 27 the repository's LFS budget was **exhausted**, and `.replit` sets `GIT_LFS_SKIP_SMUDGE=1`. Treat LFS as unavailable unless you can prove otherwise without spending it.
6. Post a **Day 0 ground-truth report** in the main thread before accepting any tasks. It covers the SHAs, divergence found and preserved, push access, LFS state, the reference verification (section 3), credit balance and daily budget, and any conflicts between this brief and the repository.

## 2. What v2 is

The project's November 26 decision: a **look-first v2 rebuild**, with likeness before mechanics and v1.1 kept as the final published release. The goal, unchanged since October 1, is a **convincing movie or video-game CG character** that closely matches the pinned references in silhouette, proportion, color, surface character, material response, lighting and screen presence across all three eras. It is not a blueprint, not a fabrication model, and has no engineering gates.

Start from the November 12 VFX hero-asset critique (see the visual-critique closeout), not from the retired 62-task engineering backlog:

- **Silhouette first.** Neck and head mass, and head height. The head identity follows the July reference: a **deep, long, strongly hooked bill**, swept crown, recessed circular optic and cheek opening. (An older "short hooked bill" note was wrong and has been corrected.)
- **Breast** built as shingle-layered rows over a dark underbody.
- **Torso and folded shield-wings** integrated as one mass. The wings are flightless and ornamental (intimidation, weapon, shield, never lift). The anatomical left shoulder has restricted travel, and the rear contour is compact.
- **Detail goes in maps** (normal, height, roughness, AO), not in modeled parts. Simplify or fake anything that can't be seen.
- **Three eras, one inherited character:**
  - Maker: newly fabricated, sophisticated metal, dark optics.
  - Mechanic: aged, with distinct repairs, dark optics.
  - Advanced: inherited surfaces with selective upgrades and restrained awakened orange optics. The internal identifier `builder` stays for compatibility.
- **The pale, ghostly look must go** across the head, neck, breast, wings, legs and feet. A material preset or a local color shift alone does not count.
- Mechanical and avian. No biological tissue, dinosaur anatomy or flight surfaces.

Useful starting material, used and preserved, never overwritten: the V37 runtime model, the First Choice · Advanced study in `atelier/`, and the retained CG candidates. You may also build fresh from a clean blockout if that reaches a better silhouette sooner. Record which you chose and why.

## 3. Pinned references: the only basis for judgment

Every visual comparison uses these seven files and no others. They are LFS objects in Git, so **do not pull them through LFS**. The live v1.1 site serves the exact originals. Download each one and verify its SHA-256 before use. If any hash differs, stop and ask the owner.

| Reference | Controls | URL | SHA-256 |
|---|---|---|---|
| Locked Sept 22 composite | Full-bird canon | https://okhp3.github.io/murderbird-uncaged/cg/references/locked-canon.jpg | `645d47c00ff46acae244aecf595608e8f49eb8095f5ca125da6b2eeeb4204114` |
| Candidate 03 | Common body direction | https://okhp3.github.io/murderbird-uncaged/cg/references/candidate03.png | `538c51bcdbf5bfce95a0932fdbbb0f5868b446f4985346d15e6cacd32430e633` |
| July selection | Head identity only | https://okhp3.github.io/murderbird-uncaged/cg/references/july-head.png | `47658dba6496f2c8594a40ad412a8bfaa087939e90044d1597329a27ca68d4e9` |
| Maker era | Maker finish | https://okhp3.github.io/murderbird-uncaged/cg/references/maker.png | `93966eb269ae9f8d8d00e05e913cbb23f7656204e6f3fdf7fd26e8a39ca0cbb9` |
| Mechanic era | Mechanic finish | https://okhp3.github.io/murderbird-uncaged/cg/references/mechanic.png | `0bd7c79510be9eeef024f8861a7576b777a7f5de5710523e8d2ab039d03c65f9` |
| Advanced era | Advanced finish | https://okhp3.github.io/murderbird-uncaged/cg/references/builder.png | `9430f91e3cd3fc8223297720a0f57ec1c46e9c8245cfba91495e9c362029fea9` |
| First Choice video (8 s) | Surface continuity, screen presence | https://okhp3.github.io/murderbird-uncaged/assets/murderbird-first-choice-635f0e15-bcDFbUvI.mp4 | `635f0e1552bac61699c03c8406157207f6230ea817bb1ecaeb3adbb3a7bf8613` |

Every one of these URLs and hashes was checked on 2026-11-29 against the live release manifest (`release.json`, revision `914956e`). Use the July image for the head only and candidate 03 for the body. The July body and its long hanging wings stay excluded. Record the timestamps and hashes of any video frames you extract.

## 4. Plan, then delegate

1. Use **Plan Mode** first. Turn this brief into a task board. Each task needs: owned paths, inputs, the exact deliverable, the checkpoint evidence it must produce, dependencies, its mode (Power by default, Max only with a reason), and an estimated credit cost.
2. Show the plan in the main thread and wait for the owner's go before you **Accept tasks**. If the owner hasn't answered within 12 hours, start Workstreams 1 and 2, which are low-risk, and keep the rest in Drafts.
3. Run **background tasks in parallel, at most 5 at a time**, even though the plan allows more. Give each one **disjoint owned paths** so applying them never collides. The main thread only directs, integrates and reports.
4. Review every finished task's log, preview and evidence before **Apply changes to main version**. Dismiss work that doesn't show a visible gain. Re-plan from what you learned rather than re-running the same approach.
5. Keep one running ledger, `records/v2-ledger.md`. For every task and attempt it records the date, task, mode, credits used (as the UI reports them), result, evidence links, and keep or dismiss.

Recommended workstreams. Refine them in Plan Mode and split them further where that helps parallelism.

| # | Workstream | Owns | Delivers |
|---|---|---|---|
| W0 | Ground truth and authorization (main thread) | `goal.md`, `replit.md`, `records/v2-*` | Section 1 report; the section 0 commits; daily ledger |
| W1 | Reference pack and look bible | `v2/reference/` | Verified downloads (hashes in a manifest, binaries **not** committed; see section 6); region map (head, neck, breast, wings, legs, feet); per-era palette and finish notes; First Choice frame picks with timestamps |
| W2 | Comparison harness | `v2/compare/`, `v2/scripts/` | A Three.js page that loads any candidate GLB next to a reference, with locked cameras (8-angle turntable plus same-camera canon views) under neutral and exhibit lighting. Playwright scripts that export contact sheets and a per-region scorecard CSV. Every later checkpoint uses this harness. |
| W3 | Silhouette and primary forms | `v2/model/blockout/` | Head (July identity), neck mass, torso and shield-wing mass, legs and feet. Comparison sheets per iteration. |
| W4 | Breast and secondary forms | `v2/model/secondary/` | Shingle-layered breast over a dark underbody; integration with wing and shoulder |
| W5 | Surfaces and materials | `v2/model/materials/` | PBR texture sets for Maker, Mechanic and Advanced; detail in maps; optics per era; removing the pale look |
| W6 | v2 viewer | `v2/index.html`, `v2/src/` | A separate route: era switch, turntable, lighting toggle, still-image fallback when WebGL is off. It must not import from or modify v1.1 pages. |
| W7 | Integration and QA | `v2/` build config only | `npm ci && npm run build` passes; `dist/` still holds every v1.1 file byte-identical to `origin/main`'s build; v2 route loads; performance and asset-size notes; basic a11y check |
| W8 | Records and closeout (main thread) | `records/` | Daily ledger, checkpoint summaries, final handoff (section 7) |

**Tooling.** Choose whatever produces the best visible result in a browser: Blender headless via Nix if it installs cleanly, procedural Three.js geometry exported with GLTFExporter, or image-to-3D as a candidate generator fed **only** the pinned references and recorded as such. Keep editable native sources (`.blend` or generator scripts) next to every exported GLB. Don't build a pipeline just to produce technical artifacts.

## 5. Checkpoints and owner gates

Every checkpoint posts full-bird comparison sheets from W2 (8 angles, same-camera canon views, exhibit-lit hero shots), with close-ups of the region it changed, judged against the section 3 references. Silhouette, proportion and layering come first.

| When | Checkpoint | Owner gate |
|---|---|---|
| Day 0 (Nov 29 to 30) | Ground-truth report, authorization commits, task plan | Owner says go (or W1 and W2 start after 12 h) |
| Day 2 (Dec 1 to 2) | **A. Silhouette:** best blockout direction(s) side by side with canon | Owner picks a direction. If there's no answer within 24 h, continue the highest-scoring direction and label it "unreviewed" |
| Day 4 (Dec 3 to 4) | **B. Surfaces:** all three eras textured, before and after | Owner comments; carry them into the next round |
| Day 6 (Dec 5) | **C. Integrated candidate** in the v2 viewer on the branch preview | Owner review |
| Day 7 (Dec 6) | Closeout (section 7) | Owner decides whether to merge |

Stop and report any time a task fails to show visible gain twice in a row (section 0).

## 6. Git, storage and the LFS constraint

- Work on branch **`replit/v2-look-first-20261129`**, created from the `origin/main` SHA you verified. Push it often, with small coherent commits. Every commit message ends with the owner-approved attribution the repository already uses, or with "Replit Agent" if none is specified.
- `.gitattributes` sends `*.glb`, `*.mp4`, `*.png`, `*.jpg` and other binaries to **Git LFS, which is exhausted. Do not commit new LFS-tracked binaries**, and do not change `.gitattributes` to get around it.
- Commit code, scripts, generator sources, JSON manifests, CSV scorecards and Markdown. Keep binaries (GLBs, textures, contact sheets, renders) in the Replit workspace, in Replit App Storage if available, or both. Commit a `v2/manifest.json` that lists every binary with its path, byte size, SHA-256 and the commit of the source that produced it, so the owner can push them once LFS is restored.
- If a small WebP or JPEG preview is essential for reviewing a PR and doesn't match an LFS pattern, you may commit it. Otherwise link to the Replit preview.
- **No GitHub Pages or overlay publication. No Replit deployment.** v1.1 stays live as it is.
- When the work is ready for review, open a **draft PR** from the v2 branch to `main`, titled "v2 look-first rebuild: candidate for owner review (do not merge without owner yes)."

## 7. Closeout by 2026-12-06 23:59 America/Chicago

1. Final comparison sheets for every era, plus the v2 viewer running on the branch preview.
2. `records/handoffs--replit-v2-look-first-2026-12-06.md`. It must cover:
   - what was built and where, with SHAs, and what was tried and dismissed;
   - a per-region honest gap list against the references;
   - credits spent by mode, including the Max Mode share against the 20% cap;
   - open items, each with an owner and a next action;
   - the binary manifest and how to push it when LFS is back;
   - an explicit statement that likeness is **not accepted** until the owner says so.
3. The draft PR is up to date. `main` is untouched except by owner-approved merges.
4. `replit.md` is set back to "Free mode only" for anything after this window, keeping the dated v2 note as history.
5. A final message in the main thread: a five-line summary, the PR link, and the one decision the owner needs to make.

## 8. Never

- Change, republish or regress v1.1 (V37 exhibit, `cg.html`, `folio.html`, `public/plates/`, Iron Verdict, `media/` runtime assets).
- Substitute a reference, or judge against anything not in section 3.
- Declare likeness, acceptance or completion.
- Buy credits, enable overage or change billing.
- Force-push, rewrite history, delete branches, tags or files, or drop the `gitsafe-backup` remote.
- Store secrets, private sessions or provenance ledgers under `public/` or `v2/` web paths.
- Resume the retired engineering backlog (62 tasks, Milestone 4, connected-head packet), or work on mechanics or fitment.

Creative content stays **all rights reserved** under `NOTICE.md`. The MIT license covers code only.