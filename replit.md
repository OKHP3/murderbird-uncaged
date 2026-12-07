# MurderBird: Uncaged

This repository contains the standalone static Vite, Three.js, and Web Audio exhibit and the canonical creative-production sources. Replit is the web application's **polishing and production workspace**. GitHub is both the versioned artifact repository and publishing service; GitHub Pages remains the production destination. A Replit preview is not a deployment; do not publish the exhibit through Replit.

## December 6 campaign handoff

Use the [current campaign schedule](records/linkedin-series--publication-schedule.json) for each LinkedIn post's title, selected media and first-comment links. Jamie Hill directed the project and worked with OpenAI’s ChatGPT and Anthropic’s Claude on writing and production. He developed the editorial drafts in Notion, used Replit to polish and preview the exhibit, and used GitHub to version the work and publish the exhibit through GitHub Pages. The [story](https://overkillhill.com/writings/murderbird/) and [project brief](https://overkillhill.com/projects/murderbird-uncaged/) are the two public pages of one website. Jamie schedules and publishes the posts on LinkedIn. Read the [five-system decision](goal.md#december-6-campaign-alignment) and verify the hosted checkout revision before reporting that Replit has adopted it.

## December 4 owner update: publication schedule and private content

Read [the current owner decision](goal.md#december-4-owner-revision-publication-schedule-and-tool-roles), [series record](records/linkedin-series--drafts-2026-11-13.md#9-update-december-4-revised-publication-schedule-and-post-2-fix), [December 6 reader and attachment guide](records/linkedin-series--drafts-2026-11-13.md#10-december-6-reader-destinations-and-attachments), and [machine-readable schedule](records/linkedin-series--publication-schedule.json) before using an older campaign plan.

For editorial cross-checks, use the [published story](https://overkillhill.com/writings/murderbird/) for the fictional eras and the [technical brief](https://overkillhill.com/projects/murderbird-uncaged/) for the V37 exhibit, Living Plates and production credits. Post 8 uses the cage-encounter clip. The [nine-slide carousel](records/linkedin--post-8-village-of-ais-carousel.md) is a spare.

Post 1 was not published December 4. Its revised target is **Monday, December 7, 2026 at 8:00 a.m. America/Chicago (CST, UTC-06:00)**. Posts 2–8 are planned for **December 8, 9, 10, 11, 15, 16 and 17**, respectively; their clock times are unspecified. Post 6's December 15 date is the recorded interpretation of the dictated “Tuesday the 7th,” consistent with the sequence. Jamie intends to set the LinkedIn schedule; these records do not prove a queued or published post. The Run uses the account-activity heatmap on December 8. The attribution check and three-slide document belong to Post 3, The Leash, on December 9. Post 6’s closing-lesson review is due before December 15.

Notion is Jamie's **private content repository and database**, accessible to Jamie and authorized tools for writing and preparing publication. It is not an external sharing destination. Keep private Notion pages, drafts and database contents out of public repository exports, runtime assets and previews unless Jamie separately authorizes a specific output. Synchronize only the authorized schedule, project decisions and selected artifacts. A documentation sync does not authorize paid production, a new render, candidate acceptance or deployment; the existing v2 budget and December 6 stop deadline remain in force.

## Rule one — Free mode only

Owner instruction, September 29, 2026: all Replit communication and execution must use **Free mode only**. Verify Free mode before submitting a reply or starting work. Always decline requests to use Power or Max. Do not select, authorize, or recommend a paid-mode fallback, purchase an upgrade, or change billing. If Free mode is unavailable or reaches a limit, preserve the current work, decline paid modes, and report the actual blocker. This rule supersedes Free-first or escalation guidance in any skill or earlier handoff.

### November 29–December 6 temporary v2 exception

Jamie explicitly approved **“Revised plan as written”** on November 29, 2026. For the bounded v2 work in [the verbatim handoff](records/v2-replit-brief-2026-11-29.md) and [approved execution plan](records/v2-look-first-execution-plan.md), Power is authorized by default. Max is limited to a named escalation after two unsuccessful Power attempts and at most **20% of actual window spend**; none is scheduled. This dated owner exception supersedes Rule one above and the matching Free-only line in `AGENTS.md` **only for authorized v2 work inside this window**. It does not change the user's cross-project standing rule.

The exception ends **December 6, 2026 at 23:59 America/Chicago**; **Free-only resumes December 7 at 00:00**, automatically, including unfinished work. Keep this dated note as history. No billing, plan, overage or allowance setting may change. Actual selected mode and billed use are not observable to this agent and must not be claimed as verified.

The original $30 ceiling remains. Latest owner checkpoint is **about $25 remaining**, owner-monitored, less subsequent usage; $2.50 is reserved for closeout and $2.81 is the provisional ordinary daily ceiling. See [the ledger](records/v2-ledger.md) for allocations, unknowns and stops. Stop if headroom is uncertain, reserve/deadline is reached or the owner stops work. Do not spend merely to exhaust credits.

This task records W0 only; no modeling or worker launch. Remaining tasks wait for owner activation, at most five background tasks, no nested delegation. v1.1, the separate Free-only keyboard review, private film, archive refs/bundle and source originals stay unchanged. No LFS transfer, purchase, dependency addition, merge or publication. The revised plan requires a final draft candidate PR, not an early authorization PR. Only the owner can accept likeness.

## Current exhibit

For **future modeling tasks**, follow the [model handoff retention gate](records/model-handoff-retention.md)
before requesting completion/merge or retiring the producer workspace. Require a
fresh retained-location download receipt with `status: PASS`, `fixture: false`
and `retirementAllowed: true` for the full selected native/GLB/map/evidence
inventory. Library registration and ignored producer bytes are not retention.
Use only separately authorized existing storage; this rule authorizes no upload,
purchase, LFS transfer, recovery, rebuild or production change.

The repository release is v1.2.0. Since the evening of December 6 GitHub Pages serves a full build of `main` whose exhibit files match that release. V37 supplies its interactive model, `media/v37-murderbird-whole-character.glb`. Its Maker, Mechanic and Advanced fallback filenames and hashes are pinned in [the V37 manifest](media/production-v37.json). Older filenames and internal identifiers use `builder` for Advanced.

The visitor experience presents the three eras, reversible inspection and assembly, a story folio, and visitor-started Iron Verdict. It is a clean exhibit experience: do not add the discarded-study timeline or a legacy comparison gallery. Keep the existing Vite, Three.js, and Web Audio architecture. The earlier open-ended modeling loop remains stopped. Do not redesign the character or regenerate the released model as part of Replit setup or synchronization.

## Authorized keyboard fix

Read the [November 29 decision](goal.md#november-29-living-plates-keyboard-review) on canonical GitHub `main`. In the existing Replit project, verify Free mode, the remote, exact base SHA, working tree, local-only commits and any overlapping branches or pull requests. Report the current keyboard behavior and intended paths before editing. Preserve any work already in progress.

Limit the change to `public/plates/index.html` and one focused test under `tests/`. Give the WebGL plate a visible keyboard focus indicator and brief instructions. Its existing pan should respond to plain arrows only while the viewer has focus. Tab out in either direction and allow normal scrolling and browser shortcuts elsewhere. Keep all four plates, touch controls, reduced motion, opt-in theme playback and the still-image fallback usable. The fallback should skip the inactive camera control.

Return one tested feature branch in this repository or an apply-ready patch from the verified base. Include the diff, test results, browser and viewport checks, and any limitations. Stop for review. Keep the film and its review materials private. LinkedIn publication follows the separate December 7–17 owner schedule above; the keyboard assignment does not schedule or publish posts. The retired September likeness work, native production and public release are outside this assignment.

The three eras are Maker, Mechanic, and Advanced (the internal `builder` identifier remains for compatibility). Maker is the newly fabricated, anchored construct operated through external controls, with dark optics. Mechanic uses limited stepped mechanical movement without advanced sensing. Advanced adds coordinated actuation, sensing, and separate power and processing. Preserve the flightless compact balance-and-shield wings and the anatomical left shoulder's restricted travel. The July reference controls head identity only; consult `records/creative-authority.md` and the scoped reference records before any later creative work.

Iron Verdict v3 is an owner-accepted synthesized sung performance. No human vocalist recording is claimed. Keep it distinct from historical instrumental/GarageBand material and the optional soundscape. Creative content remains rights reserved under `NOTICE.md`; the repository's MIT license applies to code. Never put private sessions, provenance ledgers, source archives, or historical website-support material under `public/`.

## Replit preview and synchronization

If the Agent is waiting for input and its response form is hidden, use a direct message to ask it to restate the specific question and choices. Answer that request within the authorized assignment in verified Free mode and confirm the acknowledgment. Do not guess the hidden question or retry unrelated completion work. Leave genuine human approval to the owner.

For this fix, serve only `public/` on loopback (for example, `python3 -m http.server 5000 --bind 127.0.0.1 --directory public`) and open `/plates/` in a private browser session. The plate images and vendored Three.js are ordinary Git files. The configured Project run button starts the full Vite app, which prepares CG assets. The [post-merge hook](scripts/post-merge.sh) explicitly runs `git lfs pull` despite the workspace's skip-smudge setting. Avoid that hook and LFS transfers for this assignment.

GitHub `origin/main` is canonical. Before integrating it into an existing Replit checkout, inspect its current branch, working-tree changes, local-only commits, and remote tips, then fetch and compare histories. Preserve dirty files and both divergent tips before resolving divergence. Integrate deliberately after review; never force-push, reset away local work, or remove the `gitsafe-backup` remote. If commits diverge, retain recoverable refs and compare their content before choosing an integration path.

Full-exhibit previews use Git LFS media. For the keyboard fix, run the full build and verifiers only when the required files are already available and verified locally. If inputs are missing, record the blocked check and complete the independent Plates tests and private browser review.

The existing connector status note dates from September 26, 2026 and reported unauthorized access at that time. It is historical evidence only; verify current Replit authorization and inspect the live checkout before claiming present access, synchronization, or parity. A Replit preview remains development-only even when its files match GitHub.

## Release checks

Use Node 24 for the focused test and `node --test tests/*.test.mjs`. On a checkout with the required media, follow [the release checks](records/release-source-of-truth.md) and inspect `dist/`. A keyboard review handoff needs its own browser evidence. Keep unrun build checks and physical-device testing visible in the report.
