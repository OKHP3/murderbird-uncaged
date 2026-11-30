# MurderBird v2 execution plan

**Status: owner approved “Revised plan as written” on November 29, 2026; W0 activated only. Remaining tasks wait for individual owner activation.** Revised November 29, 2026, from `attached_assets/Pasted--MurderBird-Uncaged-v2-look-first-rebuild-Replit-handof_1795989225381.txt`. Verbatim preserved source: [owner brief](v2-replit-brief-2026-11-29.md). See the [W0 receipt](v2--authorization-baseline-2026-11-29.md) for actual checks and deviations from the intended first-commit order.

## Goal and controlling authority

Build a convincing movie/game CG character by improving the complete bird's silhouette, proportions, layered armor and regional materials against seven exact pinned references. Deliver a separate v2 viewer and review candidate while preserving every v1.1 runtime page, route and asset and leaving production unchanged.

The latest handoff replaces the earlier November 30-start, three-agent, no-Max proposal. Its window starts now and ends **December 6, 2026, 23:59 America/Chicago**. Requested default mode is **Power**, including task agents; Max is permitted only for a named, justified escalation after two unsuccessful Power attempts and at no more than 20% of actual window spend. This plan schedules **no Max work**. No billing, allowance, overage or plan setting changes are authorized.

No modeling or worker dispatch has occurred. No automatic 12-hour acceptance or 24-hour artistic selection is configured: the owner controls task activation, and unseen elapsed time is not approval. The coordinator may prepare the highest-scoring direction as an explicitly unreviewed proposal, never label it accepted.

## Day 0 ground truth

- Fetched canonical `origin/main`: **`ff6262f692d6ef6ab32e75af3b11f562e948b7bd`**, November 29 at 15:55:07 Chicago. It descends from `85a21be8cf37b64b33d1a6bf27f04ea73b122e84`.
- Intervening changes are six documentation files: `goal.md`, `AGENTS.md`, `replit.md`, `records/lfs-downloads.md`, `records/living-plates.md`, `records/release-source-of-truth.md`. They authorize the separate keyboard review and correct release/CI guidance; they contain no v2 implementation. The later film's private status and LinkedIn hold remain untouched.
- The required guidance and First Choice rebuild notes were read at this canonical revision. The historical cinematic milestone plan and visual-critique closeout are reference material, not resumed authorizations.
- Current planning branch: **`replit/v2-look-first-20261129`**, cut from that canonical revision, initially zero commits ahead/behind. Local `main` was not advanced or edited. The older planning branch is preserved, not renamed/deleted.
- Every local branch tip was preserved under `refs/archive/v2-preflight-20261129/`, including the keyboard fix, `main`, `replit-agent` and the earlier v2 planning branch. There are 78 distinct commits reachable only through local branch history relative to remote-tracking refs. No recovery history was integrated.
- The existing `archive/replit-workspace-2026-11-19` tag and 9.1 MB recovery bundle remain intact. The `gitsafe-backup` remote is retained.
- Dirty state entering this revision: the earlier untracked plan plus `.agents/agent_assets_metadata.toml` changed by asset presentation. Preserve that metadata change; it is not part of the authorization commit.
- Fetch used tags **without pruning** to honor the no-ref-deletion boundary. Push dry-run to the requested feature branch succeeded; **no actual push is claimed**.
- Git LFS is 3.8.0; skip-smudge is set. Current hosted quota is unknown; treat LFS as unavailable. No LFS payload was transferred.
- Blender **5.2.2 LTS** is already installed in the Nix store, not on `PATH`; Node **24.22.3**, Vite **8.3.8**, Three.js **0.186.1**. Locked dependency installation passed during Phase 0. No dependency upgrade is planned.
- First Choice's published native and GLB are hydrated and hash-verified locally. Retained04 Advanced native is also hydrated. V37's GLB is present, but its Blender source is an LFS pointer and is not a required input.
- Latest owner budget checkpoint: **about $25 remaining**, with the owner watching usage. Neither billed credits nor actual mode share are readable through the available agent tools.

### Seven live references

All seven listed URLs were downloaded as streams and hashed on **2026-11-29 at approximately 22:05 UTC**. All matched both the supplied pins and the existing local files. No reference payload was staged or committed.

Paths below are relative to `https://okhp3.github.io/murderbird-uncaged/`.

| Live path | Bytes | SHA-256 | Scope |
|---|---:|---|---|
| `cg/references/locked-canon.jpg` | 195243 | `645d47c00ff46acae244aecf595608e8f49eb8095f5ca125da6b2eeeb4204114` | Full bird |
| `cg/references/candidate03.png` | 2319632 | `538c51bcdbf5bfce95a0932fdbbb0f5868b446f4985346d15e6cacd32430e633` | Common body |
| `cg/references/july-head.png` | 2782772 | `47658dba6496f2c8594a40ad412a8bfaa087939e90044d1597329a27ca68d4e9` | Head only |
| `cg/references/maker.png` | 2941763 | `93966eb269ae9f8d8d00e05e913cbb23f7656204e6f3fdf7fd26e8a39ca0cbb9` | Maker finish |
| `cg/references/mechanic.png` | 2453693 | `0bd7c79510be9eeef024f8861a7576b777a7f5de5710523e8d2ab039d03c65f9` | Mechanic finish |
| `cg/references/builder.png` | 2213537 | `9430f91e3cd3fc8223297720a0f57ec1c46e9c8245cfba91495e9c362029fea9` | Advanced finish |
| `assets/murderbird-first-choice-635f0e15-bcDFbUvI.mp4` | 824339 | `635f0e1552bac61699c03c8406157207f6230ea817bb1ecaeb3adbb3a7bf8613` | Surface continuity / screen presence |

No substitution. Frame timestamps and frame hashes must be recorded separately by W1; no frames have yet been extracted under this plan.

### Conflicts handled explicitly

1. Repository Free-only and frozen-work instructions yield to the new authorization **for v2 only and only inside this window**. The actual interface's selected mode is not controllable or verifiable through task creation arguments; record requested versus observed modes separately.
2. Earlier draft dates, three-agent ceiling, six-reference scope, static-only preview and no-Max rule are superseded by this plan. The original $30 aggregate ceiling has **not** been raised; approximately $25 remaining is the usable reported envelope, not permission to consume the whole account.
3. Existing accepted task **#169, Record v2 look-first authorization**, contains the earlier plan snapshot. Accepted descriptions cannot be edited through the available task controls. Keep it queued, do not replace or duplicate it; its executor must follow this current owner brief through the plan pointer before acting. No task is auto-accepted or started by this document.
4. Actual Git attributes are narrower than the handoff's blanket image statement: `v2/*.jpg` and `v2/*.png` currently have no LFS filter, while `.glb`/`.blend`/`.mp4` do. Nevertheless, obey the stricter request to keep reference/model/texture/render binaries uncommitted; never change attributes to bypass LFS.
5. Root builds embed revision metadata. W7 must test the literal v1.1 byte-identity requirement, including manifest differences, rather than claim that unchanged source guarantees unchanged output. Any unavoidable difference is an owner gate, not permission to normalize or conceal it.

## Budget, mode and stop controls

Owner-monitored planning envelope: **$25**, less all work since that reading. Reserve **$2.50** for closeout. Across the eight remaining Chicago calendar dates November 29–December 6, provisional ordinary daily budget is **$2.81**; eight such allocations plus reserve total $24.98, leaving $0.02 rounding headroom. Recalculate at each owner usage checkpoint; allocations are ceilings, never consumption targets.

| Workstream | Proposed allocation | Requested mode |
|---|---:|---|
| W0 ground truth / authorization / coordination setup | $1.50 | Power |
| W1 pinned reference pack / look bible | $1.25 | Power |
| W2 browser comparison harness | $3.50 | Power |
| W3 primary forms | $5.00 | Power |
| W4 secondary layering | $3.00 | Power |
| W5 three-era surfaces | $3.75 | Power |
| W6 separate v2 viewer | $3.00 | Power |
| W7 integration / QA | $1.50 | Power |
| W8 final closeout reserve | $2.50 | Power |

These sum to $25. A multi-day task's total is not permission to exceed a daily allocation. Coordinator overhead, reading, tests and rendering count. Do not launch several tasks whose outstanding authorized slices exceed remaining daily headroom. Use smaller sequential waves when monitoring cannot safely support concurrency.

No Max task is currently justified or budgeted; zero Max use is the intended way to remain under the 20% actual-spend ceiling. If escalation becomes justified, name it in the ledger and obtain current mode/spend readings before dispatch; an absolute $5 allocation alone would not prove a 20% share of actual spend.

The owner is watching usage; do not repeatedly demand an unavailable agent-readable meter. Report actual billed use and mode share as unknown unless the owner supplies readings. This arrangement is best-effort, not a guaranteed hard cap. Stop dispatching when headroom becomes uncertain, credits run low, reserve is reached, the owner stops work, or the deadline arrives. Never enable overage, buy credits or change billing.

## First commit and preserved scope

Before any implementation commit, W0 must make the **first window commit** contain:

- A topmost dated owner-direction section in `goal.md`, with the exact owner quotation and scope/window/budget/stop/publication limits from section 0 of the newest handoff.
- A matching dated v2 exception under Rule one in `replit.md`, explicitly restoring Free-only after the window.
- The newest handoff **byte-for-byte** as `records/v2-replit-brief-2026-11-29.md`, with its SHA-256 checked against the attached file before committing.

The first commit may also include this plan and the public-safe daily ledger, but no app/model implementation, asset-presentation metadata, recovery files or binaries. Every commit message ends with `Replit Agent` unless an applicable repository attribution is found. Push only the explicitly named feature/task branch with normal non-forced pushes; no main merge or publication. No early authorization PR/merge is required by this revised handoff; final delivery is one draft candidate PR for owner review.

Keep V37, retained04, all `atelier/` originals, live pages, song/story, `public/plates/`, runtime media, historical studies and archives immutable. New geometry may be kitbashed from a copied First Choice native or built fresh; choose by fixed-camera visible gain, not by engineering investment. No rigging, fitment, physics, encounter or hidden-mechanism work.

## Workstreams, owners and exact contracts

The coordinator owns W0/W8 and all integration refs. Proposed background roles are **R references, H harness, F forms, S surfaces, V viewer, Q integration QA**, activated in dependency order, never more than **five background tasks at once**. The coordinator only directs, integrates, reviews and reports; no nested delegation. Proposed roles are not launched agents.

| Stream | Exclusive writable paths | Inputs / exact deliverable | Evidence and stop |
|---|---|---|---|
| W0 coordinator | `goal.md`, `replit.md`, `records/v2-*`, `.gitignore`, `.replitignore` | Latest brief and audited canonical base; first authorization commit, exclusions, task briefs and ledger | Exact source bytes, preserved tips, normal push receipt; stop for conflicting main changes, unknown ownership or any irreversible operation |
| W1 R | `v2/reference/` | Seven exact URLs; hash manifest, head/neck/breast/wing/leg/foot look bible, era palette/finish notes, timestamped video frames | Exact pins, scoped reference contact sheet and discrepancies; stop immediately for missing/mismatched reference |
| W2 H | `v2/compare/`, `v2/scripts/` | W1 manifest; Three.js GLB/reference comparison page, locked cameras, eight-angle neutral/exhibit views, Playwright capture scripts and per-region scorecard CSV | Repeated unchanged input gives reproducible framing; expose software-render/segmentation uncertainty; two unsuccessful bounded implementation attempts stop |
| W3/W4 F | `v2/model/blockout/`, `v2/model/secondary/` | W1 look bible, W2 camera contract, copied local donors; editable generators/native and GLB candidate, primary silhouette then shingle-layered breast/wing | Full-bird before/after sheets every iteration; low heavy head, long hooked bill, short thick collar, barrel torso, compact forward wing, grounded stance, one asymmetric seam; no visible gain twice stops dependent finishing |
| W5 S | `v2/model/materials/` | Frozen forms and W1 era notes; three map-driven PBR sets, dark Maker/Mechanic optics, restrained Advanced optic and no pale regions | Same geometry/cameras before/after; inherited dark green/blue/grey patina, distinct industrial corrosion, selective rubbing wear; two non-improving iterations stop |
| W6 V | `v2/index.html`, `v2/src/` | W2 candidate/era/camera loading contract; separate viewer with era switch, turntable, neutral/exhibit lighting and still fallback | Desktop/narrow keyboard checks, explicit load/error states, reduced motion, no v1.1 imports or edits; two unsuccessful attempts stop |
| W7 Q | `v2/vite.config.js`, `v2/verify/` | Frozen outputs and canonical root-build baseline; separate v2 build, full validation, byte-identity report, asset-size/frame-time notes, a11y checks | Root build and all protected emitted files compared literally; browser candidate/camera/mode identity recorded; unexplained v1.1 difference blocks delivery |
| W8 coordinator | `records/v2-ledger.md`, `records/handoffs--replit-v2-look-first-2026-12-06.md`, `v2/manifest.json` | All receipts and output hashes; closeout, public-safe binary inventory and draft PR | Owner-only likeness acceptance, explicit gaps/use/retention risks; deadline/reserve stops all work except bounded closeout |

W0/W8 prefix ownership is coordinator-only, with W1–W7 returning receipts in their own paths. The coordinator writes `v2/manifest.json` only after the binary producers freeze their receipts. It is a required public binary delivery inventory, not a provenance ledger or private source archive.

No agent may write shared assembled natives from two lanes concurrently. The forms lane owns geometry through W4; the surfaces lane reads that frozen native and writes a separate derivative. The coordinator selects/assembles retained outputs by recorded hashes. No task edits another's camera file, source donor, generated binary or ledger.

### Dependency and wave plan

1. **W0** uses existing task #169; do not duplicate it. Owner go plus explicit task activation precede execution; the revised first-commit contract applies.
2. **W1** follows W0. **W2** follows W1 so its exact references, masks and public data schema are not guessed.
3. After W2 freezes its contract, **W3/W4** and **W6** can run in parallel on disjoint paths. Viewer integration uses an existing verified local GLB until the candidate is ready, clearly labeled baseline.
4. **W5** follows W3/W4's silhouette gate. It can run alongside remaining viewer work.
5. **W7** follows W5 and W6. **W8** follows W7. The coordinator alone integrates and opens the final draft PR.

The maximum is five, not a concurrency target; this dependency graph normally uses only two background tasks at once. This is deliberate: producing five independent model variants would repeat the rejected open-ended loop and increase unmonitored outstanding spend.

## Visual harness and owner gates

Propose three hero comparisons: locked-canon full bird, July head-only close-up, Maker opposite-facing full bird. These are approximate reference-derived cameras, not measured physical lenses; W2 records actual transforms/projection/framing before modeling. Never use the July body or long hanging wing train as construction authority.

Every checkpoint has eight-angle turntable sheets, same-camera reference/baseline/candidate views under neutral and exhibit lighting, changed-region close-ups and an honest per-region scorecard. Fixed black-fill masks/IoU may supplement the sheets but are not artistic acceptance. No per-iteration recropping or camera changes that conceal a poor silhouette.

Show a bounded checkpoint within 15–30 active minutes, with no more than two non-improving visual iterations per task. Day 2: owner direction on silhouette; Day 4: three-era surface review; Day 6: integrated branch preview; Day 7: closeout. If the owner is unavailable, label the candidate unreviewed; do not infer acceptance or silently select extra work.

## Storage, build and preview boundary

Before generating binaries, W0 excludes downloaded references, native masters, GLBs, maps, frames, movies and screenshots from both Git and deployment. Suggested workspace-only leaf paths: `v2/reference/binaries/`, `v2/model/*/outputs/`, `v2/runtime-assets/`, `v2/compare/outputs/`. Code and public JSON/CSV/Markdown remain reviewable. Never change `.gitattributes` or commit an LFS pointer as a delivered model.

Keep editable native or generator source beside each GLB. Record every binary's relative path, bytes, SHA-256 and producing source commit. App Storage is optional only if available and authorized without purchases; no integration or new storage service has been provisioned. Local masters are not off-machine backups: report any durability gap rather than implying hashes preserve bytes.

Use the existing Vite/Three.js installation. A separate v2 config/build and preview must not modify the root build config, root app, or production public directory. Serve only approved v2 inputs; never expose repository history, private films, provenance ledgers or ignored sessions. No full-repository static server. If Playwright is unavailable, name the package/tooling requirement before adding dependencies; do not replace the requested evidence with an unverified claim.

W7 runs `npm ci`, `npm run build`, all Node tests and the theme/publication/presentation verifiers when inputs are present, plus the separate v2 build and browser checks. Inspect `dist/`; compare every v1.1 file against a build of the exact audited canonical base, including metadata. Any missing input, metadata-only difference, browser limitation or unavailable physical ASUS measurement remains explicit. No LFS hydration to make a check pass.

Final draft PR title: **v2 look-first rebuild: candidate for owner review (do not merge without owner yes)**. No merge, Pages workflow, plates overlay or Replit deployment. Code-license and creative-rights boundaries remain unchanged.

## Daily ledger and closeout

Use `records/v2-ledger.md` for task/attempt, date, base/branch SHAs, requested and observed mode, owner-reported credit use/remaining, evidence and keep/dismiss decisions. Unknown costs/mode readings stay unknown. Every discarded approach remains recoverable; dismissing a candidate means not applying it, not deleting files or refs.

At closeout, supply final sheets per era and region, candidate viewer path, byte/hash/source manifest, open gaps with owner/next action, actual Max share or its unverified status, local-binary retention instructions, draft PR link and explicit “likeness not accepted.” Preserve the dated exception while restoring standing Free-only afterward. Final chat: five-line summary, verified PR link if one exists, and one owner decision.

**Assumptions:** the latest about-$25 owner checkpoint remains the usable envelope; owner monitoring is the agreed best-effort arrangement; no new dependencies/services are yet authorized; actual Power/Max selection and billing are not agent-verifiable; the eight-date pacing is conservative; donor scenes still need an openability check; no mobile or physical ASUS acceptance is inferred.
