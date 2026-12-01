# MurderBird v2 look-first plan

> **SUPERSEDED DRAFT.** The owner supplied a revised handoff on November 29 that changes the window start, branch, modes, concurrency, reference count, viewer deliverable and publication procedure. Use [the current execution plan](v2-look-first-execution-plan.md) for all new work. The remainder of this file is retained only as the earlier proposal; its conflicting instructions are not operative.

Status: **Phase 0 plan; owner directed continuation, M0 queued; no modeling or worker dispatch.**
Prepared November 29, 2026 (America/Chicago). Implementation window: November 30 through December 6, 2026, ending 23:59 America/Chicago.

## Goal

Build a convincing screen-quality MurderBird whose silhouette, proportions and overlapping armor resemble the pinned references before spending effort on finish. Preserve the final published v1.1 exhibit unchanged and deliver v2 as a separate, unaccepted visual study for owner review.

No modeling, worker dispatch, authorization PR, merge or publication has occurred under this plan. Following delivery of the plan, the owner said “I’m watching continue working you have about $25 remaining.” This authorizes continued preparation with owner-monitored usage; it does not move the November 30 implementation window or automatically assign a queued task. The requested 12-hour fallback is not a scheduled job, does not establish approval, and cannot bypass the task board’s owner activation.

## Authority and baseline audit

| Item | Observed result |
|---|---|
| Initial checkout | Clean local `main`, `85a21be8cf37b64b33d1a6bf27f04ea73b122e84`. |
| Fetched canonical main | Advanced during the audit to `ff6262f692d6ef6ab32e75af3b11f562e948b7bd`, a descendant of the November 29 reference. |
| Intervening changes | Documentation only: `AGENTS.md`, `goal.md`, `replit.md`, `records/lfs-downloads.md`, `records/living-plates.md`, `records/release-source-of-truth.md`. The changes authorize the separate keyboard review, retire historical likeness instructions and clarify CI/publication. They also label the later three-era film private; do not change or use that film in v2. |
| v2 planning checkout | `replit/v2-look-first-20261130`, created from the fetched canonical revision; no main integration or history rewrite. It initially tracks `origin/main`; the coordinator must explicitly name the feature branch when pushing, never use an ambiguous push. |
| Remote heads / PRs | GitHub exposed only `main`; open PR list was empty at audit. Recheck before each dispatch and PR. |
| Local preservation | Local branches `fix/living-plates-keyboard-focus` at `d02439b09055fa80932e4efc93e506f0ad48db63` and `replit-agent` at `885ebc7f109461aef9f2893af829dd7802f03d39` retained, as was `gitsafe-backup/main` at `cfe93c4350109899cc82ff2ad2e5af9ab0888d0b`. There are 78 distinct commits reachable from local branches but not remote-tracking refs. Do not merge these histories into v2. |
| Release tags | `v1.0.0` at `be988a5fb68eb82cd5db6719eeb774a2262ba1f7`; `v1.1.0` at `bda1ae31d8579b189511dcbfee3464a2e8ac594f`. These are observed tag object IDs, not assumed peeled commit IDs. |
| Replit recovery | Tag `archive/replit-workspace-2026-11-19` and the 9.1 MB bundle in `.local/share/replit-archive-2026-11-19/` exist; bundle head names the same archive tag. Presence and head identity checked, not a full restore drill. Never move, delete or rewrite either. |
| Blender | Exact executable version: **5.2.2 LTS**, installed in the Nix store but not on `PATH`. Resolve the executable at execution time; no installation or version change is presently needed. |
| Node / dependencies | Node **24.22.3**, within `>=24 <27`. `npm ci --no-audit --no-fund` passed; Vite remains pinned **8.3.8**, Three.js **0.186.1**. No dependency edits. |
| Git LFS | Git LFS **3.8.0**. Current account quota is **UNKNOWN**; the exhausted allowance is a historical report, not a freshly measured quota. No LFS payload transfer was performed or is planned. |
| Credits / mode | Account balance and actual mode/credit mix are **UNKNOWN** to the available tools. Initial owner report was $2.90 used; the latest owner checkpoint is **about $25 remaining**, with the owner watching usage. Use that newer checkpoint, not the earlier $27.10 arithmetic. No mode switch or billing setting was changed. |

The eleven required repository documents were read, and the intervening changes were inspected against the original base. The v2 authorization supersedes historical modeling prohibitions only for its stated scope and dates. It does not supersede archive preservation, creative rights, film privacy, or production boundaries.

Companion canon was read without changing `OKHP3/overkill-hill`, at revision `f167add1f52ad70ba3d58ade4e2227c143267051`:

- `context/threads/bronze-patina-behavior-for-murderbird-metal-finish.md`
- `context/threads/murderbird-sigil-material-canon-and-prompt-lineage.md`

Use their material intent: thin adherent dark green/blue/grey patina, not a thick turquoise crust; distinguish ancient bronze from darker, more degraded industrial repairs and restrained modern additions. Their extracted scientific claims are not independently verified conservation advice. Their historical body/perching/flight-pose suggestions do not override the six pinned references, ground-supported flightless anatomy or the current owner handoff.

## Pinned references — all six verified

| File | SHA-256 |
|---|---|
| `media/cg-references-locked-canon.jpg` | `645d47c00ff46acae244aecf595608e8f49eb8095f5ca125da6b2eeeb4204114` |
| `media/cg-references-candidate03.png` | `538c51bcdbf5bfce95a0932fdbbb0f5868b446f4985346d15e6cacd32430e633` |
| `media/cg-references-july-head.png` | `47658dba6496f2c8594a40ad412a8bfaa087939e90044d1597329a27ca68d4e9` |
| `media/cg-references-maker.png` | `93966eb269ae9f8d8d00e05e913cbb23f7656204e6f3fdf7fd26e8a39ca0cbb9` |
| `media/cg-references-mechanic.png` | `0bd7c79510be9eeef024f8861a7576b777a7f5de5710523e8d2ab039d03c65f9` |
| `media/cg-references-builder.png` | `9430f91e3cd3fc8223297720a0f57ec1c46e9c8245cfba91495e9c362029fea9` |

Rehash before M1 and before final packaging. A missing or changed reference stops execution; never substitute another frame or image. The seventh historical video reference is not required by this six-image v2 plan.

## Keep, kitbash and discard

“Discard” below means exclude from the new derivative, never delete historical files.

| Existing work | Proposed disposition | Gate / reasoning |
|---|---|---|
| `atelier/delivery/first-choice.blend` | **Keep immutable; primary kitbash candidate.** Copy into ignored v2 working storage only after approval. Retain usable material/UV/head construction where it supports the camera match; strip animation from the derivative rather than changing the study. | Native SHA-256 `019949c70a8aaff3314244b5fc222d9332dcaf23a24ff208576d52791395ae95` matches the published study record. |
| `atelier/delivery/first-choice.glb` | **Keep immutable; comparison/export reference**, not automatically a v2 browser asset. | Verified SHA-256 `88ff5f671a7359c04177b77c3dc01630491189f58d24e6bc0d85d7ed98ccd12e`; about 54.4 MB, too large to assume a web-weight deliverable. |
| `media/cg-retained04-builder-murderbird-recursive-builder.blend` | **Secondary kitbash donor**, only if a visible region beats First Choice in the fixed comparison. Existing Maker/Mechanic natives remain optional read-only donors, not mandatory hydrations. | Locally hydrated; measured SHA-256 `9de7c4d1c9ac158135f9f846af61683528e00340a708820b2cfe1d942acc54d5`. Record donor-region identities when used; this audit did not open the scene in Blender. |
| `atelier/head/cranial.py`, `atelier/head/inventory.json`, `atelier/head/*finish*.jpg` | **Keep read-only; selectively adapt construction ideas** for crown, cheek and optic into new v2 scripts. | Do not run legacy generators that overwrite the study. No claim that existing head geometry already matches the target. |
| `media/v37-murderbird-whole-character.glb` | **Keep as immutable legacy comparison**, not a constraint on the new shape. | Locally measured SHA-256 `4b7c3d248d69a038795b0a5c7b7742b8a5b77d0a9050b7e5afa32b544b0d4e25`. |
| `media/v37-murderbird-whole-character.blend` | **Do not require or hydrate.** | Currently an LFS pointer. Its absence does not justify recreating or replacing V37. |
| Regular sphere/brick-grid breast, thin exposed neck, hanging wing train, hidden engineered internals | **Exclude from v2 derivative** where visibly wrong. | New shape is screen-first, not a repaired manufacturing assembly. Preserve the original sources. |

M0 asset selection is a proposal until scenes are opened and baseline renders made. If local usable donors fail to open, record the exact error and stop after two bounded repair attempts; do not fetch other models or rebuild the canonical release.

## Proposed three hero cameras

These are **proposed views, not solved camera measurements**. A single raster does not establish a unique focal length or unseen geometry. M1 fits and records projection, pose, framing, crop/mask, output dimensions and lighting once; later passes cannot change them to conceal shape errors.

| ID | Reference and framing | What it judges |
|---|---|---|
| H1 canon whole bird | Locked full-bird canon, original 1024×682 framing; bird-only comparison region preserves head-to-foot scale and workshop-floor relationship. Estimate the source three-quarter view without mirroring. | Head mass over short heavy collar, deep barrel, forward compact shield-wing, grounded stance and rear contour. |
| H2 head identity | July selection, a fixed head-only crop from the original source; match bill direction, recessed optic and swept crown. Mask out the July body, neck length and hanging wing train. | Deep long hooked upper bill over lower mandible, cheek opening, crown and optic relationship. It cannot certify whole-body proportions. |
| H3 opposite-facing full bird | Maker image, original 1024×683 framing, same bird-only mask policy with the robed figure excluded. Fit the visible opposite-facing three-quarter view without reflecting the model. | Shared body and shoulder layering from another view, low heavy head and ground support. The anatomical left repair must not swap sides. |

All three eras use the same candidate body and cameras. H1/H3 use the full-bird geometry references for silhouette; each era's finish is additionally compared with its own pinned image under documented diagnostic lighting. H2 uses head-only scoring. Do not treat inconsistent illustrative perspectives as exact multi-view photogrammetry.

M1 outputs side-by-side reference/baseline/candidate sheets and black-fill overlays at a fixed 256-pixel long edge. Score intersection-over-union on a frozen bird-only mask; include raw masks and the normalization recipe. No moving masks, per-attempt scale fitting or score-only acceptance. Reference occlusion/segmentation uncertainty stays visible. M2–M6 retain the M1 baseline for honest before/after comparisons.

## Budget and scheduling

Let **B** be the owner-confirmed available credit balance at the start of the November 30 window. An exact credit-unit balance is not readable here. The owner supplied **about $25 remaining** and explicitly said they are watching usage and to continue. Use $25 as the provisional dollar-denominated envelope, not as a verified credit-unit conversion or guaranteed balance.

- Retain the original **$30 total ceiling** unless the owner explicitly changes it. Latest owner checkpoint: **about $25 remaining**, less all subsequent planning and work. Do not infer an exact cumulative spend from an approximate balance.
- Provisional M6 dollar reserve: **$2.50**. Provisional daily dollar ceiling: **$6.25**, also bounded by 25% of B when measured. Target roughly **$3.57 per day** from this envelope; never spend merely to meet a target.
- Keep **10% of B untouched for M6**. Stop earlier work upon reaching it. A milestone allocation is a maximum, not a spend target; no automatic reallocation or budget increase.
- Standard authorized mode for ordinary execution. Power is permitted only for this one planning pass, a problem that failed twice in standard mode, or M6 final integration/verification. Max is never permitted. Do not claim the active mode is verified when it is not observable.
- Power may consume at most **25% of total window credits actually spent**, not 25% of B. Keep a session log with reason, start/end credit readings and outcome. This planning pass's billed credits and mode are **UNKNOWN**; do not report it as zero.
- Every worker allocation includes its reading, tool calls, rendering and reporting. Count coordinator overhead in its owning milestone. No external GPU/API spending, purchases, billing changes or LFS transfers.
- Monitoring arrangement: **owner watches usage**, supplies updated checkpoints and can stop work; coordinator maintains bounded allocations and reports tool-visible unknowns. The owner's continuation instruction clears the request for a monitoring arrangement. Do not repeatedly ask for an agent-readable meter that is unavailable. This is best-effort control, not a tool-enforced cap or proof of the Power-share limit; uncertain headroom or an owner stop halts further dispatch.
- No autonomous daily wakeup is configured. On each resumed session, check the Chicago date and remaining budget before work. At the December 6 deadline stop; the standing Free-only rule resumes December 7 even if work remains.

| Milestone | Target | Share of B | Provisional remaining-dollar allocation |
|---|---|---:|---:|
| M0 audit, plan, authorization | Day 1 / November 30 | 8% | $2.00 |
| M1 cameras and comparison harness | Days 1–2 | 13% | $3.25 |
| M2 proportion blockout | Days 2–3 | 25% | $6.25 |
| M3 breast and wing layering | Days 3–4 | 16% | $4.00 |
| M4 era surfaces | Days 4–5 | 15% | $3.75 |
| M5 hero stills and turntable | Days 5–6 | 13% | $3.25 |
| M6 verification and handoff | Day 7 / December 6 | 10% | $2.50 |

Planning and work after the latest approximate $25 checkpoint count against this envelope. Dollar allocations sum to $25.00; they are not an actual credit-unit balance or a hard tool-enforced cap. M0/M1/M2 span days to avoid crossing a daily ceiling. Reduce later discretionary work first if updated usage leaves less headroom; never consume the M6 reserve to finish optional export.

## Owners, exact paths and task list

**C = coordinator/integrator; A = shape/layer worker; B = comparison/surface worker.** These are proposed roles, not launched workers. At most **three agents total including C**, with no nested delegation. Fewer agents are appropriate when dependencies limit useful parallelism.

All new heavy native files, texture intermediates and raw frames go under ignored `.local/v2/`. These are local working masters, not publication inputs or off-machine backups. Before generating them, C verifies Git exclusion and adds deployment exclusion if needed. Existing recovery storage is never reused as a work area.

| Task | Owner; budget within milestone | Exclusive writable paths | Acceptance and stop |
|---|---|---|---|
| M0.1 sync and preservation audit | C; 1% B | Read-only Git inspection | Exact base, local tips, tags and bundle recorded; stop for conflicts/destructive recovery. Initial audit completed above; recheck at execution. |
| M0.2 reference/tool/input audit | C; 1% B | Read-only references/donors | Six hashes, exact Blender/Node and successful locked install recorded; stop for reference mismatch. Initial checks completed above. |
| M0.3 budget/mode gate | C; 1% B | `records/v2--usage-ledger.md` | Record owner-monitored approximate $25 checkpoint, retained dollar ceiling and mode-accounting unknowns; no claim of hard enforcement. |
| M0.4 approved task dispatch | C; 1% B | `.local/tasks/v2-*.md` | Owner approves plan; board tasks receive immutable per-task briefs, dependencies, file ownership, subbudget and stop rules before dispatch. |
| M0.5 source/storage gate | C; 1% B | `records/v2--asset-ledger.json`, `.gitignore`, `.replitignore` | Donor hashes/openability and ignored heavy storage verified; no LFS transfer or changed source assets. |
| M0.6 authorization and plan PR | C; 3% B | `goal.md`, `replit.md`, `records/v2-look-first-plan.md` | Quote owner section 0, record temporary exception/automatic expiry, preserve v1.1 and keyboard scope; all PR checks pass; open M0 PR only, owner merges. |
| M1.1 camera/mask lock | C; 4% B | `records/v2--cameras.json`, `records/v2--reference-masks.json` | H1/H2/H3 fit and frozen; no modeling yet; label camera and segmentation uncertainty. |
| M1.2 repeatable comparison | B; 6% B | `scripts/v2-compare.py`, `tests/v2-comparison.test.mjs`, `.local/v2/comparison/` | Repeated unchanged candidate gives stable registered images/IoU; reject mismatched reference hash or altered camera configuration. |
| M1.3 donor baseline sheets | A; 3% B | `scripts/v2-baseline.py`, `.local/v2/baseline/` | First Choice baseline and one relevant donor compared at locked views; C selects once, not an open-ended candidate search. |
| M2.1 head/neck blockout | A; 9% B | `scripts/v2-head-neck.py`, `.local/v2/head-neck/` | Long deep hooked bill, short thick collar, low heavy head and facial landmarks improve H1/H2; no surface polish. |
| M2.2 torso/wing/stance blockout | B; 9% B | `scripts/v2-body-blockout.py`, `.local/v2/body/` | Barrel mass, forward compact wing and grounded feet improve H1/H3; no long rear train or modern-raptor drift. |
| M2.3 integrated silhouette gate | C; 7% B | `scripts/v2-assemble.py`, `.local/v2/assembled/`, `records/v2--m2-review.md` | Both worker modules in one common body, all three fixed comparisons; stop before detail if silhouette/proportions fail. |
| M3.1 breast layering | A; 6% B | `scripts/v2-breast.py`, `.local/v2/breast/` | Belly-up overlap 25–40%, approximately 30% size variation, modest pitch variation, raised edges, keel/shoulder hero plates and one asymmetric seam with rivet strip/linkage. |
| M3.2 shield-wing layering | B; 6% B | `scripts/v2-wing.py`, `.local/v2/wing/` | Compact rounded forward wing, coherent overlapping scale rows; no flight feathers/train and no mirrored repair history. |
| M3.3 assembly and layering gate | C; 4% B | `scripts/v2-assemble.py`, `.local/v2/assembled/`, `records/v2--m3-review.md` | Fixed-camera thumbnail silhouette remains coherent and layering reads without a brick-grid shell; no mechanics or watertightness gate. |
| M4.1 Maker materials | A; 5% B | `scripts/v2-materials-maker.py`, `.local/v2/materials-maker/` | Newly made bronze, varied handworked finish, dark optic; fine detail mainly in normal/displacement maps. |
| M4.2 aged-era materials | B; 6% B | `scripts/v2-materials-aged.py`, `.local/v2/materials-aged/` | Mechanic/Advanced inherit thin dark green/blue/grey patina, worse-corroded industrial repairs, selective wear at rubbing contacts, restrained Advanced-only optic. |
| M4.3 three-era visual gate | C; 4% B | `scripts/v2-assemble.py`, `.local/v2/assembled/`, `records/v2--m4-review.md` | Three material sets on one body, no geometry swap disguised as finish improvement; fixed comparisons expose rather than hide shape. |
| M5.1 hero stills | A; 5% B | `scripts/v2-hero-renders.py`, `.local/v2/heroes/` | Nine lit stills: three cameras × three eras, fixed framing, readable metal without crushing shadows. |
| M5.2 turntable | B; 4% B | `scripts/v2-turntable.py`, `.local/v2/turntable/` | About eight seconds, camera rotation only, no new rig/acting/physics/sound; reduced-size proof before full render. |
| M5.3 render review / optional GLB | C; 4% B | `.local/v2/export/`, `records/v2--m5-review.md` | Review M1 sheets; only if budget and storage permit, export web-weight GLB and record bytes/load frame-time and test environment, never claim ASUS hardware from cloud tests. |
| M6.1 review preview | C; 3% B | `records/v2--preview.html`, `records/v2--review-*.jpg` | Separate static review path with nine final comparisons and links to local turntable delivery; curate a loopback preview mirror, never serve the repository root. |
| M6.2 preservation / validation | A; 3% B | `records/v2--validation.json`, `.local/v2/verification/` | Hash heavy masters, verify untouched v1.1/source pins, inspect binary additions and run all six required PR commands; failures remain explicit. |
| M6.3 final visual review | B; 2% B | `records/v2--visual-review.md`, `.local/v2/review/` | Review all sheets for silhouette/proportion/layering, list remaining failures; no automated or worker artistic acceptance. |
| M6.4 closeout and PR | C; 2% B | `records/handoffs--replit-v2-look-first-2026-12-06.md`, `records/v2--asset-ledger.json`, `records/v2--usage-ledger.md` | Exact SHAs, actual spend/mode share, nine sheets, validation and gaps; M6 PR opened, never merged/deployed. |

Only C writes shared assembly, camera locks, global ledgers, manifests and integration refs. A/B return regional modules and receipts, never complete assembled masters. C is the sole writer of compressed tracked review sheets copied from worker outputs. Workers may read each other's frozen outputs only after the coordinator records a checkpoint.

## Dependencies, concurrency and checkpoints

- M0 gates and owner approval precede M1. The M0 authorization PR is opened before modeling; this plan proposes waiting for its owner merge so every agent reads the same canonical authorization.
- M1.1 precedes M1.2/M1.3. These can run concurrently, then C freezes the harness and baseline.
- M2.1/M2.2 can run concurrently from the same frozen base; C integrates M2.3. M3 cannot start until the M2 visual gate is met for continuation.
- M3.1/M3.2 are independent modules; C integrates M3.3. M4 cannot begin as an alternative to an unsuccessful silhouette gate.
- M4.1/M4.2 run concurrently on frozen geometry; C integrates M4.3.
- M5.1/M5.2 share a read-only assembled scene and have separate outputs; C reviews before optional export.
- M6.1/M6.2/M6.3 have separate paths and can run concurrently. M6.4 waits for all of them.

At each 15–30 minutes of active work, C produces one integrated fixed-camera checkpoint and records visible gains/failures. Do not launch another wave without collecting the previous wave. Two consecutive iterations on a milestone with no visible gain stop that milestone and dependent work; no automatic third attempt or shift into detail to hide the failure.

After owner approval, create board tasks for the approved assignments with these dependencies. Existing task #168 remains separate; do not restart it, duplicate it, merge its branch or change `public/plates/` as part of v2. Do not schedule new workers before the owner activates the proposed tasks.

## Storage, preview and publication boundary

- No v1.1 page, model, story, song, encounter or runtime module is writable in this plan. `public/plates/`, `atelier/` originals, `media/` originals, release manifests and publication workflows remain unchanged.
- Existing attributes route **all `.blend`, `.glb`, `.mp4` and `media/*.jpg` / `media/*.png` into LFS**. A small file does not evade that rule. Never stage these additions or alter LFS rules merely to force a push.
- New tracked binary evidence uses **JPEG under `records/`**, where the current attributes do not apply the PNG/media LFS rules. Each image should be at most 2,000,000 bytes; the whole window's binary additions must remain below 200,000,000 bytes. Track paths, bytes, hashes, source refs and status in the asset ledger. Recheck actual Git attributes before staging.
- No new runtime binary is planned in `media/` while LFS is exhausted. Heavy Blender/EXR/texture/turntable masters remain ignored locally with hashes in the ledger. The turntable file therefore is not promised as a downloadable GitHub asset; its durable transfer is a storage decision for the owner, not permission to buy storage or upload externally.
- The required separate v2 preview is a human review HTML file in `records/`, with compressed adjacent JPEG evidence, not a modification to the exhibit or a new production entry point. Serve only a curated ignored mirror on loopback. Any desired browser GLB delivery requires a separately resolved storage gate; it is optional, not a reason to violate LFS limits.
- Existing `public/` and the live site's content remain untouched. Inspect `dist/` to confirm no new masters, research records or v2 review page have entered the production build. Do not add the preview to the Vite build inputs.
- Heavy local masters are not independently backed up simply because hashes exist. Report that retention risk at M0 and M6; if durable transfer is necessary, stop for the owner's storage decision.
- Feature/task branches only. No commits or pushes to `main`, no force pushes, no ref deletion, no automatic main merges. PRs into `main` only at M0 and M6; owner merges. Do not invoke `publish_pages`, plates overlay publication or Replit Publish.

## Validation and reporting

Before each M0/M6 PR, run and report each actual result:

1. `npm ci`
2. `npm run build`
3. `node --test tests/*.test.mjs`
4. `node scripts/verify-theme-release.mjs`
5. `node scripts/verify-publication.mjs`
6. `node scripts/verify-presentation.mjs`

Also run whitespace/path checks, inspect emitted `dist/`, confirm only intended new tracked files and compare protected v1.1 path hashes with the base. Do not run the post-merge hook because it invokes LFS hydration. Missing build inputs mean **BLOCKED**, not a fabricated pass or automatic LFS download.

For each visual milestone, the M1 same-camera sheets and silhouettes are the evidence. Code tests and overlap scores do not establish visible improvement or likeness acceptance. Record render settings and image identities; distinguish a CPU/software render from physical ASUS GPU measurements. No mobile target or new device acceptance is inferred.

Daily checkpoint and ledger entry: Chicago date; canonical main/branch SHA; actual credits used today/total/remaining and Power share (or explicitly unknown); milestone status; latest comparison sheet; blockers; at most one owner question. No unattended reporting timer has been created.

Final report: delivered paths and exact SHAs; final sheets for every era/camera; turntable location and durability; checks run/skipped; budget/mode accounting; open items with owner/next step; confirmation that v1.1, live Pages and archived originals were not changed or republished.

## Stop conditions and assumptions

Stop and report at the first applicable limit: deadline, reserve, daily cap, unobservable required spend limits, two non-improving iterations, reference mismatch/missing input, conflicting canonical changes, required destructive Git action, LFS/add-on/billing requirement, missing owner decision or new scope outside the approved list.

- **Assumption A1:** $30 remains the aggregate dollar ceiling; the latest owner reading is about $25 remaining, with the owner watching usage. It is not an agent-readable meter.
- **Assumption A2:** November 29 Phase 0 planning is allowed by “Start with section 2 now”; actual modeling waits until November 30 and explicit approval.
- **Assumption A3:** A separate static human review preview satisfies M6 without altering the production build. A new integrated browser app is not implied.
- **Assumption A4:** The six pinned stills are sufficient; video/film and library assets are excluded.
- **Assumption A5:** Three agents means three total including the coordinator, a conservative interpretation of “at most three agents in parallel.”
- **Assumption A6:** Local donor files can be opened by Blender 5.2.2; this is not yet tested and is an M0 gate.
- **Assumption A7:** The source images permit useful approximate cameras, not a uniquely recoverable physical lens or a manufacture-ready reconstruction.
- **Assumption A8:** Owner activation of task drafts remains required; the handoff's 12-hour fallback cannot accept task cards automatically or authorize unattended paid work.

## Section 0 text for the M0 authorization PR

Preserve this quotation when recording the authorization; do not silently widen it:

> I am Jamie Hill, owner of OKHP3/murderbird-uncaged. This message is a new, explicit owner authorization for one bounded work window. It names scope, budget and stop rule, as the repository's `CLAUDE.md` and `AGENTS.md` require before any new branch, pull request or worker.
>
> - **Scope:** build MurderBird v2, a look-first rebuild of the character. Likeness comes before mechanics. v1.1 stays the final published release and is not changed.
> - **Window:** Monday November 30, 2026 through Sunday December 6, 2026, ending 11:59 pm America/Chicago.
> - **Mode:** this authorization **temporarily supersedes "Rule one: Free mode only"** in `replit.md` and the matching Replit rule in `AGENTS.md`, for this window only. Use the paid plan. Use Power mode only within the limits in section 4. **Max mode is not authorized.**
> - **Stop rule:** stop at the end of the window, at the credit reserve in section 4, or on any stop condition in section 7, whichever comes first.
>
> Your first pull request records this authorization in the repository (section 3, task M0.6). Until that PR exists, this message is the authority.

This plan is not an artistic acceptance, an implemented v2, a PR, a deployment, or confirmation that budget/mode gates have been cleared.
