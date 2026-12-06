# Live-main check — December 5, 2026

## Task 184 status: BLOCKED

This check corrects the earlier assumption that PR #151 was the approved
preservation restoration. It was not. PR #151 is merged, but it adds an
opt-in verifier for historical exhibit inventories, not
`run-preservation.mjs` or `preservation-contract.json`.

### Confirmed GitHub state

- Current canonical `main` observed at
  `754bfe7a28c3898c80e8e108103af47854fa906e`.
- PR #151 merged at
  `a3a1320014062070467cf1132f104e399a93fae0`, and that commit is an ancestor
  of current `main`.
- The merge adds `tests/historical-rebuild.test.mjs`,
  `v2/verify/verify-historical-rebuild.mjs`, and a short README update.
- Current `main` does not contain
  `v2/verify/run-preservation.mjs` or
  `v2/verify/preservation-contract.json`.
- Local commit `df155eb28f602b08f90b6c88397ecc0fa6d34d7d`, which does contain
  that preservation runner and contract, is **not** an ancestor of current
  `main`.
- Current `main` pins Vite **8.4.1**. The local preservation contract pins
  Vite **8.3.8**. The current project register separately records Vite 8.4.0
  for development and 8.3.8 only for historical reconstruction. No new
  approval to change this current toolchain or revise that preservation
  contract was inferred.

### Checks and limits

| Check | Result |
| --- | --- |
| GitHub PR #151 merged state | PASS; merged commit is on current `main` |
| PR #151 actual change scope | PASS; historical output verifier only |
| Required root-preservation runner and contract on target | **FAIL / absent** |
| Local preservation commit on target ancestry | **FAIL / absent** |
| `npm ci` in an isolated checkout of the PR #151 merge commit | PASS |
| Installed-preservation preflight in that checkout | NOT RUN; required preflight script is absent |
| `node v2/verify/run-preservation.mjs` on a merged restoration | NOT RUN; required script and contract are absent |
| Production `release.json` / plate read-only binding | NOT RUN; no separately authorized later release |
| Build or publication | NOT RUN |

The exact attempted checkout was PR #151's merge commit, not its PR head or a
synthetic merge ref. Its temporary worktree was removed after confirming the
missing files. The package-install log is retained as `npm-ci.log`.

### Related PRs named in the supplied closeout

| PR | Live result | Directly verified details |
| --- | --- | --- |
| #142, #143 | Merged; both merge commits are on current `main` | GitHub pull-request API and commit ancestry |
| #144 | Merged; on current `main` | Model-retention CI `test` job passed; build and deploy were skipped |
| #145, #146, #148 | Closed, not merged | Their review-package work was consolidated into #149; no replay is needed |
| #149 | Merged; on current `main` | Review-package gate, checker, and test files are present; CI `test` passed |
| #150 | Merged; on current `main` | Truncated ZIP member-name checks and tests are present; PR-head `test` passed |
| #151 | Merged; on current `main` | Historical-output verifier only; CI `test` passed, build and deploy skipped |

The exact links and commit/check identities were re-read from GitHub; the
matching project audit register was updated. See [remote identities](remote-identity.json);
`SHA256SUMS` covers this handoff's files. This repository copy's local
`main` is **2 commits ahead and 24 behind** current `origin/main`. No push or
PR was created from the diverged local branch. This handoff is in the local
Replit checkout pending the owner's decision about the current toolchain and
preservation contract.

The earlier clean local reconstruction at `df155eb2` remains valid only for
that local revision: approved-contract PASS, literal FAIL, 167 of 169 files
identical. Its unmodified receipts remain under
`../2026-12-05-df155eb2/`. They do not become evidence about current GitHub
`main` merely because PR #151 later merged.

### Required next decision

The preservation task cannot be completed until the owner identifies or
approves a preservation runner and contract compatible with the actual current
release/toolchain, and that code is merged through the normal protected
workflow. The local 8.3.8 restoration must not be pushed or replayed onto
current `main` without resolving the recorded Vite-version decision.

After the approved implementation is merged, rerun the preservation
reconstruction against that exact merged commit and retain new literal and
contract receipts. Do not publish. If a later release is separately
authorized, bind its served manifest and plate hash using read-only checks.

This is a status handoff, not a release approval, merge, deployment, or
archive receipt.
