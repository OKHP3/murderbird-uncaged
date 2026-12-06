# Clean local restoration check — December 5, 2026

## Status: actual merged-release verification BLOCKED

This is retained **clean local-commit evidence**, not a claim that the
restoration has merged into canonical GitHub `main`, not release approval,
and not a published-release identity check.

The restoration exists on local `main` at
`df155eb28f602b08f90b6c88397ecc0fa6d34d7d`. Before authoring this archive,
`git status --porcelain=v1` was empty. The fresh candidate manifest and
independently observed Git status both recorded `workingTreeDirty: false`.
No revision or dirty-state environment override was used.

However, read-only remote checks at **2026-12-05T01:48:51.887Z** found:

- canonical GitHub `main`: `db14ed94d981ea775c6cda36fb957a82ecb7d2d4`;
- [restoration PR 151](https://github.com/OKHP3/murderbird-uncaged/pull/151):
  **open**, `merged: false`, `merged_at: null`;
- PR head: `d6cc38fb5bba53898e8932d0db9292f56b920040`;
- PR synthetic merge ref: `b483085d50131bdd607603784038289fc1b41cf5`.

The local revision, PR head, synthetic merge ref and actual canonical main
are distinct identities. A synthetic merge ref is not a completed merge.
See [the remote observation](remote-identity.json).

## Fresh reconstruction

Ran `node v2/verify/run-preservation.mjs` at the clean local revision above,
against canonical `ff6262f692d6ef6ab32e75af3b11f562e948b7bd`.
Before reconstruction, `npm ci` corrected stale installed packages; no
dependency manifests were changed. Installed preflight then passed all six
checks, and all **114 distinct required local release inputs** matched their
declared byte counts and SHA-256. No media was downloaded.

| Check | Status | Evidence |
| --- | --- | --- |
| Exact canonical `package.json` and `package-lock.json` | PASS | Preflight plus `git diff --exit-code ff6262f692d6ef6ab32e75af3b11f562e948b7bd -- package.json package-lock.json` |
| Installed toolchain matches canonical lock, Vite 8.3.8 | PASS | [preflight.json](preflight.json) |
| Required release-input identities | PASS | [inputs.json](inputs.json), 114 verified, zero unavailable |
| Both root builds | PASS | [commands.json](commands.json), [canonical build](command-2.txt), [candidate build](command-3.txt) |
| Every emitted path compared | PASS | [literal.json](literal.json), 169 on each side, no missing or added paths |
| Canonical reconstruction against original audited payload inventory | PASS | [result.json](result.json), all 168 non-manifest files matched |
| Literal parity | **FAIL** | 167 identical; two explicit differences below |
| Approved preservation contract | PASS | [result.json](result.json), all ten checks passed |
| Root and preservation unit tests | PASS | [tests.txt](tests.txt), 106 passed, zero skipped |
| Theme, publication boundary, presentation verifiers | PASS | Ran all three against this run's `dist/`; 169 files, four audio files, 16 V37/story assets, 96 CG assets |
| Actual canonical merged-revision reconstruction | **BLOCKED** | Restoration PR still open; local main is not canonical remote main |
| Served production manifest and plate binding | NOT RUN | No later release was separately authorized; nothing published |

The canonical reconstruction truthfully recorded `workingTreeDirty: true`
after reusing verified local LFS payloads. This is not normalized away and
does not establish a pristine canonical release manifest. Its 168 payload
identities still matched the original audited inventory.

### Both approved exceptions remain literal differences

| Path | Canonical bytes / SHA-256 | Local candidate bytes / SHA-256 |
| --- | --- | --- |
| `plates/index.html` | 35,529 / `fe45ce4683e9ed3bffcf050d486432a97f1b57d899a588efb627c49ce18ec484` | 36,243 / `35c99dc41514dc6a58fcd196bda0a6bf2ce0bdf0575d890f3e898e6048567a93` |
| `release.json` | 29,009 / `c4914c2df54c14859881fe6162f5896777092a531e7d43875e0d9584df616e3e` | 29,010 / `b053deab7515d86aaa0e34a051f8feb88b80325d87c5f148576a0a2ea686e301` |

The plate matches the approved source/output identity exactly. Both full
manifests are retained without normalization inside `literal.json` and
`result.json`. Candidate revision and observed dirty state are truthful;
both manifests accurately inventory all 168 payloads. Repository and status
fields remain unchanged. No other output difference is waived.

## Retention and boundaries

These small text receipts were copied unchanged from the fresh ignored
`v2/verify/outputs/preservation/run-wA0tUp/` run into this nonignored archive.
`SHA256SUMS` covers the archived JSON and text logs. Historical comparisons
were not replaced. Build trees and binary assets remain ignored and are not
deliverables in this task.

`commands.json` retains the runner's original local paths. Use the adjacent
`command-N.txt` copies if the original ignored logs are no longer present.
The runner writes its command inventory before cleanup: the successful
temporary worktree removal is in `command-5.txt`, not in that inventory.
No verifier code was changed.

The configured development server restarted successfully with Vite 8.3.8.
A screenshot showed the root exhibit loaded. Software WebGL warnings were
observed; this was a basic preview check, not interaction, hardware,
performance, likeness, model-retention or material-candidate acceptance.

The assignment references `v2/verify/preservation-resolution.md`, which is
absent in this revision. The retained authority used here is the existing
[approved contract](../../preservation-contract.json) and
[preservation merge-gate record](../../README.md#preservation-merge-gate).
No substitute approval was invented.

## Evidence tiers and continuation

| Claim | Tier | Evidence | Consequence if false | Next check |
| --- | --- | --- | --- | --- |
| Clean local commit passes the approved contract but fails literal parity | CONFIRMED | Fresh literal/result receipts and clean candidate manifest | Local preservation conclusion invalid | Reproduce the same exact revision and verified inputs |
| Restoration was not merged on GitHub at the observation time | CONFIRMED | Remote refs and GitHub PR API observation | Wrong target could be treated as merged | Recheck PR state and canonical main after owner merge |
| Actual post-merge output satisfies preservation | UNKNOWN | No actual restoration merge existed to test | Release could differ from this local run | Reconstruct the actual merged commit |
| A served release matches this build | UNKNOWN | No separately authorized release or served check | Production identity might differ | Only after separate authorization, read served manifest and plate and compare hashes |

**Task remains incomplete.** The next action is for the owner to review and
merge restoration PR 151 (or identify its actual approved replacement).
This verification task does not authorize merging, pushing or publishing.

After that merge:

1. Recheck canonical `main` and the PR's real merged revision; preserve this
   local report as historical evidence rather than retargeting its receipts.
2. Obtain that exact merged commit in a separate clean checkout without LFS
   downloads, and verify its observed revision/dirty state. Reuse only already
   local, hash-verified release inputs. Do not hide LFS-induced dirtiness.
3. Install its exact committed lock and run
   `node v2/verify/run-preservation.mjs` on that revision.
4. Archive new unmodified literal/result/input/command receipts in a new
   nonignored directory. Check all output paths and both pinned exceptions.
   Do not treat this local commit or a PR synthetic merge as the target.
5. Do not publish. If a later release is separately authorized, use read-only
   checks to bind its served `release.json` and actual plate bytes to that
   merged build; until then leave served identity NOT RUN.
