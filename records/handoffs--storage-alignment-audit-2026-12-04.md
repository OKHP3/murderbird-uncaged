---
title: MurderBird storage and cross-surface alignment audit
audit_date: 2026-12-04
timezone: America/Chicago
canonical_ledger: dataLedger_hydration_v3.md
lifecycle_state: "!RUNG_STATE: REVIEW_PENDING"
hydration_state: "!HYDRATION_STATE: BOUNDED_SOURCE_RECEIPT"
overlay: ForgeDialect.A1
persona: ProtocolEnforcer.Core
reviewed_murderbird_revision: c5b71f4dbc152867ebc16fb1e87d8cb55f5618da
---

# MurderBird storage and cross-surface alignment audit

## Finding and scope

The selected sources establish substantial preservation, but they do not establish that every historical artifact is retrievable from GitHub or Notion or that a source pull request has reached the public website. Replit parity initially failed verification, then passed a later direct check at the revision and time recorded below. Preservation, development delivery and public deployment remain separate checks.

This receipt covers the current session's accessible material and the named MurderBird GitHub, owner-controlled Notion production register, Replit project, published story and technical brief. The supplied project sources are General Bucket governance and accumulated ideation material. The ideation ledger contains earlier MurderBird branding references, but these are not a native export of the current conversation or a verified original image package. No native historical thread identity was established for this session. Nearby image threads and their preserved packages must retain their individual identities.

The ledger and workflow labels in the front matter come from the intake record. The project copy lives at the path of this Markdown file. No repository file named `dataLedger_hydration_v3.md` was found in the reviewed revision.

The new deliverable is this reconciliation receipt. It preserves the usable findings, source boundaries, storage decisions and continuation steps. It does not reproduce raw conversations, private production files, unrelated project governance or personal records.

## Storage decisions

The current [agent guidance](../AGENTS.md) and [shared goal](../goal.md) control the flat repository layout. Some older destination tables in [repository boundaries](repository-boundaries.md) and the [asset guide](README.md) describe the pre-flatten hierarchy; their earlier paths do not override the November 19 layout.

| Material | Destination | Preservation requirement |
| --- | --- | --- |
| Public production notes, research, thread summaries and provenance | Flat `records/` files using a `group--name` prefix | Preserve source identity, dates, status, limits and links. This receipt belongs here. |
| Approved exhibit media | Flat `media/` with its publication manifest or ledger | Record actual bytes and SHA-256; verify remote payload availability rather than only a Git LFS pointer. |
| Historical iterations and retired studies | Existing `archive/pre-flatten-2026-11-19` tag and [flatten map](flatten-map-2026-11-19.csv) | Resolve existing historical paths before importing another copy. |
| Published story and technical-page authoring sources | [OKHP3/overkill-hill](https://github.com/OKHP3/overkill-hill) | Website source changes use that repository's generation and PR workflow. |
| Private film, review originals, source conversations and private custody receipts | Existing owner-controlled production register and approved private storage | Keep actual retrievable files and their verification receipts together; a link or historical checksum alone is insufficient. |
| Replit copies | Development checkout or explicitly identified isolated review copy | Record exact revisions and readback; distinguish review delivery from active-main parity. |

The September [story snapshot](story--README.md) is a production reference with a fixed source revision. Preserve it as captured. It should not be overwritten merely to make it byte-identical to the current public page. Creative rights remain governed by [NOTICE.md](../NOTICE.md).

## Existing preservation and remaining limits

The [consolidated handoff](handoffs--thread-consolidation-2026-12-01.md), [media catalog](media-catalog.md), [Brightened Blueprint record](threads--brightened-blueprint-preservation-2026-12-04.md), [vise and SVG assessment](threads--vise-svg-design-preservation-2026-12-04.md), and [film-lead follow-up](handoffs--film-lead-research-2026-12-04.md) already preserve substantial context. Related source-specific work also has existing PRs [#126](https://github.com/OKHP3/murderbird-uncaged/pull/126), [#127](https://github.com/OKHP3/murderbird-uncaged/pull/127), [#128](https://github.com/OKHP3/murderbird-uncaged/pull/128), [#129](https://github.com/OKHP3/murderbird-uncaged/pull/129), [#130](https://github.com/OKHP3/murderbird-uncaged/pull/130), [#131](https://github.com/OKHP3/murderbird-uncaged/pull/131) and [#132](https://github.com/OKHP3/murderbird-uncaged/pull/132). Their current PR state, rather than this dated list, determines integration. This audit does not duplicate those captures.

### One film-related inventory, not a project-wide census

The authenticated production register contains a December 4 census of 252 paths: 232 film working files, 19 Mac consolidation files and one phone screenshot. Its expanded CSV and readback JSON were freshly downloaded during this audit. Their byte identities and independently recalculated counts agreed.

| Recorded custody | Inventoried paths | Bytes |
| --- | ---: | ---: |
| Notion | 166 | 223,437,926 |
| Git | 22 | 7,780,067 |
| Notion or Git subtotal | 188 | 231,217,993 |
| Mac only | 64 | 254,656,566 |
| Total | 252 | 485,874,559 |

This verifies the saved receipt pair and its arithmetic. Individual payload checks are attributed to the earlier audit; all 188 remote-custody payloads were not independently downloaded and rehashed in this run. The older 77-of-252 prose is superseded by the expanded census. The 64 local paths include private native source, raw model/rig files, intermediate tests, reference material, helpers, caches and temporary files. They need a disposition by role; they are not automatically 64 missing finished artworks, and they should not all be uploaded to a public repository.

### Original v2 files and later replacement builds

The [original v2 delivery ledger](v2-ledger.md) records 397 selected outputs missing from its receiving workspace and two original archives lost. These are historical delivery findings, not a fresh claim that all newer v2 outputs are absent. The original archives have recorded sizes of 71,576,195 and 46,468,783 bytes. Their retained hashes are evidence of identity, not backups.

Later records distinguish a [Replit rebuild from an independent local rebuild](../v2/model/materials/rebuild-20261204.md). The [local delivery receipt](../v2/model/materials/rebuild-local-delivery-20261204.json) records three privately delivered packages, 203 checked payloads and 27 matching silhouette comparisons. Those are saved validation results, not newly rerun model tests. The private register also records a subsequent comparison finding 371 of the original 397 entries elsewhere, while the three required runtime models with their original producer identities remained unavailable. This audit inspected the receipts; it did not independently recover those original binaries.

The replacement packages use new identities. Their availability does not recover the original archive bytes, establish complete historical custody, or grant whole-bird likeness acceptance. Preserve the original loss record and the separate successful replacement receipts together.

## Fresh Replit receipt

The Replit Agent returned a read-only inspection for **December 4, 2026, 20:03:22–20:03:35 UTC**, or **2:03 p.m. Central**. This is a fresh agent-reported workspace observation, not a browser- or shell-independent verification by this audit.

| Item | Reported value |
| --- | --- |
| Repository identity | `OKHP3/murderbird-uncaged` |
| Active branch | `main` |
| Active HEAD | `c825944ff1583825f61e570c521e88022f5f3c37` |
| Cached `origin/main` | `6ac26d40e83ccdc6e843e522126654f2a0dcf8e5` |
| Fresh remote main | `c5b71f4dbc152867ebc16fb1e87d8cb55f5618da` |
| Against cached upstream | One commit ahead, zero behind |
| Working tree | No staged, unstaged, untracked or unmerged nonignored paths reported |
| Other work | Ongoing work reported; actual worker execution was not independently established |

The three revision values differ. Live ancestry could not be computed in that checkout without retrieving the missing object. A separate GitHub comparison from the reported HEAD returned 404; that does not prove the direction of divergence. Active-main synchronization was therefore **NOT CONFIRMED** at this checkpoint. Earlier Notion parity receipts remain dated observations.

Separate saved document copies for PR #129 at `6e1c9279302efe4ad82d0685bd2f305732a02201` and PR #130 at `2dca1e2b20228583c225dbd04d43244b4fc90b0e` were reported present. Their recorded file versions differ from active HEAD. An isolated review copy does not establish PR merge, active-main parity or deployment.

### Later direct verification and review delivery

At **20:14:38 UTC / 2:14:38 p.m. Central**, direct browser-shell inspection found active Replit `main` and fresh GitHub `main` equal at `1b7b2f0d296b6221913691156a3787b20d4b1956`. A subsequent readback also found cached `origin/main` equal, zero ahead and zero behind, and a clean nonignored working tree. The checkout had caught up before this audit's copy operation. This observation supersedes the earlier unresolved-parity result for that checkpoint; it does not promise continuous synchronization.

The two audit records from [PR #135](https://github.com/OKHP3/murderbird-uncaged/pull/135), revision `e6b4ec58ded929748aec0799df91d60bd9d0f596`, and the four website files from [PR #273](https://github.com/OKHP3/overkill-hill/pull/273), revision `811c710e9693e29a07ab86f4a23d896ce7d8396b`, were copied into a unique Git-ignored review directory. All six files, totaling 322,792 bytes, matched the expected Git blob identities. A separate readback reopened them and matched each saved byte count and SHA-256. Active HEAD, branch and working-tree state were identical before and after the copy.

The browser showed Free mode. The copy used the shell directly and started no Replit Agent task, mode change, LFS transfer, merge or deployment. The stored delivery receipt has SHA-256 `e9d049e51c7aafce490cd583a91ae2ceab655f6a7906f537348f49a3d2cdba41`. This receipt covers the revisions named above, before this addendum. Final revision delivery belongs in the PR's dated verification update; a review copy remains separate from integrating either PR into active `main`.

## Story and technical-brief alignment

The [published story](https://overkillhill.com/writings/murderbird/) and [technical brief](https://overkillhill.com/projects/murderbird-uncaged/) remain compatible on the three-era progression, the physical floor-standing bird beside the CRT, and the earlier perched branding composition. Advanced corresponds to the story's Builder era. The published narrative matches the preserved story prose; later audio and exhibit navigation additions do not require rewriting the historical snapshot.

The [alignment record](murderbird-alignment-2026-09-27.md) and [creative authority](creative-authority.md) deliberately distinguish story mechanisms from exhibit adaptations. The Maker's external exhibit operation and Advanced encounter power should not be silently imposed on the fiction.

Two technical-page clarifications were warranted at inspection: a dated note that the separate v2 candidate reached source `main` through [PR #112](https://github.com/OKHP3/murderbird-uncaged/pull/112) without likeness acceptance or a changed public release, and an explicit distinction between earlier generative motion pilots and the accepted controlled two-dimensional clip described in the [motion production record](docs--murderbird-controlled-motion-2026-09-08.md). Website PR [#273](https://github.com/OKHP3/overkill-hill/pull/273) is the existing review surface for the scoped page correction. Source review and live-page deployment remain distinct states.

## Subsequent decisions on December 4

[PR #136](https://github.com/OKHP3/murderbird-uncaged/pull/136) records the [owner’s original-model custody decision](../v2/verify/candidate-recovery-status.md). The custody check is closed. Recovery of the three original models remains blocked, and original-candidate browser QA did not run. Reopening verification requires the original models to match their pinned sizes and hashes and the owner to explicitly reopen the work.

The website’s [PR #277](https://github.com/OKHP3/overkill-hill/pull/277) distinguishes the September eight-second clip from November’s 10.5-second screening. On December 4 it targeted the branch for PR #273.

## Validation and continuation

| Check | Result and boundary |
| --- | --- |
| Current repository instructions, source records and route ownership | PASS: reviewed against the pinned MurderBird revision above. |
| Saved film census receipt readback and arithmetic | PASS for the receipt pair; full payload recheck NOT RUN. |
| Original historical thread and binary coverage | INCOMPLETE: native thread identity and all original files are not available in this session. |
| Fresh active Replit parity | PASS at the later direct checkpoint: active `main`, cached `origin/main` and live GitHub `main` equal `1b7b2f0`; zero ahead/behind and a clean tree. The earlier failed verification remains preserved above. |
| Replit review-document delivery | PASS for the six explicitly pinned files above; source-PR integration and continuous parity are not implied. |
| Live story and technical-page inspection | PASS for reachability and bounded content comparison; technical clarifications prepared for PR review. |
| New-record syntax, relative links and privacy | PASS: YAML parsed, all 18 relative targets exist, and independent review found no raw private locators, conversations or unrelated personal material. The PR records the final whitespace and remote readback checks. |
| App build, LFS hydration, model rendering and physical-device tests | NOT RUN for this records-only change. No new runtime asset or dependency is introduced. |

Continue with exact, source-specific preservation: review this receipt and the existing image PRs; retain private original files in their designated custody; resolve the remaining local-file dispositions under their existing custody rules; and recheck Replit at any later integration checkpoint. Record each review-copy revision and readback separately. No merge, release, artistic acceptance or public deployment is asserted by this audit.
