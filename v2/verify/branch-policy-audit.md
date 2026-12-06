# Preservation branch-policy audit

## Scope and status

Repository: `OKHP3/murderbird-uncaged`. Read-only inspection on 2026-12-06.
**The owner approved the revised sole-owner policy on 2026-12-06. The ruleset
is active; required checks and PRs remain enforced without requiring a second
human reviewer. Repository documentation and advisory CODEOWNERS are proposed
in the policy PR; no merge or publication was performed.**
The initial inspection below preceded all policy writes. Implementation and
verification results are recorded after the original proposal.

## Initial observed evidence, before approval and changes

All API paths below are relative to `https://api.github.com`.

| Claim | Tier | Evidence | Consequence if false | Next check |
| --- | --- | --- | --- | --- |
| The default branch is `main`; repository is public and owned by the user account `OKHP3`. | Confirmed | HTTP 200 `GET /repos/OKHP3/murderbird-uncaged` | A policy could target the wrong branch or owner. | Re-read metadata immediately before an approved write. |
| Classic branch protection is absent. | Confirmed | HTTP 200 `GET /repos/OKHP3/murderbird-uncaged/branches/main`: `protected:false`, protection disabled; HTTP 404 `GET /repos/OKHP3/murderbird-uncaged/branches/main/protection`: `Branch not protected` | Checks or review might already be enforced. | Re-read protection before applying changes. |
| No repository/inherited rulesets or effective branch rules were returned. | Confirmed | HTTP 200 `GET /repos/OKHP3/murderbird-uncaged/rulesets?includes_parents=true&per_page=100`: `[]`; HTTP 200 `GET /repos/OKHP3/murderbird-uncaged/rules/branches/main`: `[]` | A new rule might conflict with an existing one. | Re-read both endpoints before and after changes. |
| Validate's required-check identity should be `test`, from GitHub Actions app ID `15368`, not the workflow name `Validate`. | Confirmed | Run `47682813214` jobs and commit `1a57d42767a899ca2fed54294a50acfc503965f6` check-runs: `test` succeeded; `build` and `deploy` skipped; app slug `github-actions` | A misnamed required check could block every merge indefinitely. | Read back the configured context/provider and inspect a PR's checks. |
| No CODEOWNERS file exists in GitHub's supported locations on the inspected default branch. | Confirmed | `.github` directory listing; root and `docs/CODEOWNERS` both 404; complete recursive tree at `7a67850192f538095c20e55732004c5d32f279d2`, `truncated:false`, contains no CODEOWNERS | A competing ownership file could take precedence. | Re-read supported locations before adding ownership. |
| Contract ownership descriptions are not merge enforcement. | Confirmed | Remote `v2/verify/preservation-contract.json` contains descriptive role names, while branch protections and rulesets are absent | A descriptive contract might be mistaken for an approval gate. | Verify enforced code-owner review in live policy after approval. |
| `@OKHP3` is an eligible account owner with repository admin/write access. | Confirmed | HTTP 200 `GET /repos/OKHP3/murderbird-uncaged/collaborators/OKHP3/permission`: `admin`; repository owner type `User` | Ownership assignment could fail to request an eligible reviewer. | Check CODEOWNERS errors after its approved merge. |
| Remote main's workflow differs from this task checkout and lacks explicit preservation preflight invocations and the explicit preservation-test file in its test command. | Confirmed | Remote workflow blob `7df82dab5a50ccfc44af3737f0cd614b8271a044` runs `node --test tests/*.test.mjs`; local workflow explicitly invokes preflight before/after install and `v2/verify/preservation.test.mjs` | The workflow alone does not identify indirect test coverage. | Subsequent inspection confirmed `tests/preservation-current-main.test.mjs` already exercises the gate through the glob; see below. |
| Repository administrators can presently merge without a successful check or human owner review. | Inferred | No live protection or effective rules; workflow presence alone is not a merge condition | Preservation could be weakened or bypassed. | Read back an active no-bypass policy and check actual PR merge requirements. |
| Existing informal human approval outside GitHub was not verified. | Unknown | No external approval system inspected; no enforced GitHub review mechanism found | Informal process could be overlooked, but does not establish GitHub enforcement. | Owner identifies any alternative governance mechanism before policy selection. |

Check evidence: <https://github.com/OKHP3/murderbird-uncaged/actions/runs/47682813214>

## Proposed change, subsequently approved by the owner

1. Add an **active** ruleset targeting `~DEFAULT_BRANCH`, with no bypass actors.
2. Require the observed `test` check from GitHub Actions (`integration_id:15368`),
   with the branch up to date before merge.
3. Require pull requests, one approval, code-owner review, and dismissal of stale
   approvals after changes. Block force pushes and deletion. Leave unrelated
   repository settings alone.
4. Add `.github/CODEOWNERS` assigning these paths to the approved human owner
   (proposed: `@OKHP3`):

   ```text
   /.github/CODEOWNERS @OKHP3
   /.github/workflows/validate.yml @OKHP3
   /v2/verify/preflight-preservation.mjs @OKHP3
   /v2/verify/preservation-contract.json @OKHP3
   ```

5. Reconcile the preservation invocations into the current remote Validate
   workflow, without replacing its newer runtime selection or existing tests.
   This is a bounded CI change, not a release reconstruction. The live-main
   test glob already includes `tests/preservation-current-main.test.mjs`;
   retain it rather than adding the task checkout's incompatible historical
   `v2/verify/preservation.test.mjs`.

### Consequences requiring explicit approval

- No bypass means administrators must also satisfy the merge rules. An
  administrator can still edit or disable repository policy; this cannot
  prevent that higher-level administrative action.
- GitHub does not allow authors to approve their own PRs. With `@OKHP3` as the
  sole code owner, an `OKHP3`-authored PR touching these paths needs another
  eligible code owner to be designated. A one-approval rule also requires an
  independent reviewer for other owner-authored PRs. This can block solo work.
- An agent using the owner's GitHub identity is not an independent human
  reviewer. Do not submit approval reviews on the owner's behalf.
- Requiring an up-to-date branch can require updates and fresh checks on
  concurrent PRs.
- CODEOWNERS is only enforceable once merged into the PR base branch and paired
  with required code-owner review. A local file or an open PR is not enforcement.
- Required checks identify a check name and provider, not immutable workflow
  contents. Human review of changes to the workflow and gate remains necessary.

## Initial implementation, before the sole-owner revision

Owner response: **“Approve proposed policy”**, no additional comments.
Approval covered the disclosed no-bypass and self-review limitations.

- **Confirmed:** created active repository ruleset `28887582`, named
  `Preservation merge gate`. GitHub returned HTTP 201.
  <https://github.com/OKHP3/murderbird-uncaged/rules/28887582>
- **Confirmed:** GET of that ruleset and GET of effective rules for `main`
  returned all four approved rules. `main` now reports `protected:true`.
  `bypass_actors:[]` and `current_user_can_bypass:"never"`.
- **Confirmed:** required context is `test`, integration ID `15368`, strict
  up-to-date checks enabled. Required PR approvals: one; code-owner review:
  enabled; stale reviews dismissed; force updates and deletion blocked.
- GitHub also returned its defaults for allowed merge methods (`merge`,
  `squash`, `rebase`) and extra approval for unattributed Copilot changes.
  No other repository settings were edited.
- The payload was subsequently revised with explicit owner approval; see
  [preservation-ruleset.json](preservation-ruleset.json) for the current version.

Opened <https://github.com/OKHP3/murderbird-uncaged/pull/186> from
`agent/preservation-merge-policy`, based on live-main
`8e5ea50410d4ee3d5ae4ed4000777133fc0f024e`, head
`7f10ac25945c030a6beb7edfd32cef3636b38af9`.

The PR contains only:

- `.github/CODEOWNERS`, with the four approved `@OKHP3` mappings;
- `.github/workflows/validate.yml`, adding explicit source and installed
  preflight steps around the existing install command;
- `v2/verify/preservation-ruleset.json`, the approved settings payload.

Existing runtime-selection steps, Python tests, Node test glob, build and deploy
conditions, source pins and contract are unchanged in that PR.

The task checkout is divergent from live-main (12 local-only and 47 remote-only
commits at inspection). It was not reset, rebased, or merged. A separate
disposable worktree checked the exact PR revision without LFS hydration.
The task checkout already has explicit preservation workflow steps, but uses a
different historical baseline. Therefore the remote-main workflow adjustment is
retained as [branch-policy-workflow.patch](branch-policy-workflow.patch) rather
than overwriting this checkout with runtime scripts it does not contain.
The patch was reverse-checked against the exact PR workflow.

## Initial validation, before the sole-owner revision

- **PASS:** Read-only live metadata, classic protection, repository rulesets,
  effective branch rules, supported ownership locations, workflow and check
  identity inspected.
- **PASS:** Local checkout and live-main workflow distinguished rather than
  treating the task checkout as the live policy.
- **PASS:** Ruleset write/readback and effective `main` rule inspection.
- **PASS:** GitHub CODEOWNERS error endpoint for the PR branch returned
  `{"errors":[]}`. This validates the proposed file, not its activation on main.
- **PASS:** Clean PR worktree: `node v2/verify/preflight-preservation.mjs`,
  `bash scripts/project-npm.sh ci`,
  `node v2/verify/preflight-preservation.mjs --installed`,
  `node --test tests/*.test.mjs` (160 passed),
  `python3 tests/test_runtime_versions.py` (3 passed),
  `python3 -W error::ResourceWarning tests/test_model_retention.py`
  (25 passed). No dependency or approved-identity changes were made.
- **PASS:** GitHub Validate `test` succeeded for the exact PR head:
  <https://github.com/OKHP3/murderbird-uncaged/actions/runs/47700856059>.
  Build and deploy were skipped as intended; no publication occurred.
- **PASS:** GraphQL PR inspection after successful checks returned
  `mergeStateStatus:BLOCKED`, `reviewDecision:REVIEW_REQUIRED`, no reviews,
  open and unmerged. This demonstrates review enforcement without attempting
  a merge or modifying the default branch.
- **PASS:** JSON payload parsing, all four local owner mappings,
  whitespace checks, clean PR worktree, and workflow patch reverse-check.
- **WARN:** An initial manual preflight invocation selected the PR script but
  ran from the divergent task checkout; it rejected those different source
  identities. Running from the correct PR worktree passed unchanged. The
  task checkout is not evidence for current-main baseline validity.
- **NOT RUN:** CODEOWNERS validation/activation on main after merge, and a
  subsequent PR proving named-owner review there. CODEOWNERS is not yet merged.
- **NOT RUN:** A deliberately failing live PR or direct-push probe. No
  destructive/merge attempt was used; effective rules and blocked PR state are
  the available enforcement evidence.
- **NOT RUN:** Application/browser/release reconstruction tests; no application
  behavior changed and they cannot establish GitHub policy enforcement.
- **Historical blocker, resolved by the approved policy revision:** The collaborator listing returned only `OKHP3`. That account
  authored the policy PR and cannot approve it. An independent eligible human
  reviewer is needed to approve and merge the PR without bypassing the rule.
  The owner must designate and authorize any additional repository access.
  No invitation, synthetic approval, merge, policy relaxation, or publication
  was performed.
- The independent-review next action above was superseded by the owner's
  explicit sole-owner policy approval, recorded below.

## Final owner-approved sole-owner revision

The owner nominated `Okhp3` as reviewer; that is the same case-insensitive
GitHub account as `OKHP3`. No redundant access grant or synthetic approval was
performed. The owner then stated:

> I am the sole approved and complete authority for this project, it is my
> direct responsibility and statement of review

After being told that the revised policy would retain required PRs and checks
but would not mechanically enforce human review, the owner explicitly selected
**“Approve sole-owner policy”**.

The only live settings changed in this revision were:

- `required_approving_review_count`: `1` → `0`;
- `require_code_owner_review`: `true` → `false`.

GitHub accepted the update (HTTP 200). Active enforcement, default-branch
targeting, the GitHub Actions `test` context/provider, strict up-to-date checks,
empty bypass list, force-push block and deletion block were retained. No
second reviewer or collaborator invitation is required under this revised
policy. This is an explicitly owner-approved scope change, not an undisclosed
bypass.

The direct review and future approval obligations are documented in
[`records/preservation--owner-review-policy.md`](../../records/preservation--owner-review-policy.md).
CODEOWNERS comments and the retained payload now accurately describe
**advisory ownership** and **sole-owner direct review**.

The PR's final revision is `401351f1587ceca4acd4bbdfce3587faa4472070`.
It changes four files against live-main: the Validate workflow, CODEOWNERS,
ruleset payload and owner-review policy record. The task checkout also retains
this audit, the workflow patch and durable owner-authority context; the
divergent source baseline was not overwritten.

### Explicit enforcement limits

- GitHub does **not** require human or code-owner approval under the revised
  policy. The owner's direct review is the approved governance mechanism.
- CODEOWNERS is proposed in the PR, not yet merged into main; even after merge
  it is review routing, not a mandatory approval gate.
- An agent using the owner's account cannot be distinguished from the human
  owner by this policy. Never present an agent-authored approval as a human one.
- An administrator can still change repository rules. Required checks do not
  make workflow or gate contents immutable.
- This work did not merge the PR or authorize a release or deployment.

### Final verification

- **PASS:** Re-read ruleset `28887582` and effective rules for `main` after
  the sole-owner revision. Every retained payload parameter matched the live
  rule; bypass actors remained empty and the current actor could never bypass.
- **PASS:** GitHub Validate `test` succeeded on final PR head
  `401351f1587ceca4acd4bbdfce3587faa4472070`:
  <https://github.com/OKHP3/murderbird-uncaged/actions/runs/47718463234>.
  Technology freshness also passed. Build and deploy were skipped as intended.
- **PASS:** After the final checks passed, GraphQL reported
  `mergeStateStatus:CLEAN`, `reviewDecision:null`, open and unmerged. This
  confirms the independent-review blocker was removed under the revised
  policy without bypassing the required check or merging the PR.
- **PASS:** GitHub reported no CODEOWNERS errors on the revised PR branch.
- **PASS:** Retained payload assertions, exact local/PR file parity for
  CODEOWNERS/payload/governance record, clean validation worktree,
  whitespace checks and workflow patch reverse-check.
- The 160 JavaScript and 28 Python tests passed on the preceding PR revision;
  only documentation, ownership comments and the policy payload changed
  afterward. The final revision also passed the full GitHub Validate job.
- **NOT RUN:** Application rendering, release reconstruction, merge attempts,
  publication and deliberately destructive policy probes; none is needed for
  this policy-only change. No claim of CODEOWNERS activation on main is made.

The revised live enforcement is implemented and verified. Normal owner merge
of the passing PR remains the handoff for repository files, not a missing
second-person approval requirement. Future governance changes still need
direct owner approval; the current approval does not authorize future changes
to the baseline, dependencies or preservation contract.

### Local task synchronization limitation

The first completion attempt triggered synchronization onto the main project
and replayed inherited commits outside this task's policy scope. Conflicts
were resolved by preserving incoming current-main dependencies, preservation
contract, source pins, evaluator and runner. Existing current-main preservation
tests replaced incompatible historical duplicates; the historical README
section was labeled as superseded rather than presented as current.
Newer package-inspection work was retained.

The synchronized branch still includes inherited retention/packaging/Plates
work beyond the four-file GitHub policy PR. A fresh source preflight passes
the package, lock, generator and contract identities, but fails the inherited
`public/plates/index.html` identity (36,694 bytes versus the approved 36,267).
No baseline approval or pin change was inferred from policy approval.

**Local task completion remains blocked on isolating the policy-only handoff**
without dropping unrelated work. The separate four-file GitHub PR remains
passing and unmerged. This limitation does not disable the verified live
GitHub ruleset.
