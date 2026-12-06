# Preservation branch-policy audit

## Scope and status

Repository: `OKHP3/murderbird-uncaged`. Read-only inspection on 2026-12-06.
**Policy changes are awaiting owner approval. This task is not complete.**
No repository settings, remote files, branches, or pull requests were changed.

## Observed evidence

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
| Remote main's workflow differs from this task checkout and lacks explicit preservation preflight invocations and the explicit preservation-test file in its test command. | Confirmed | Remote workflow blob `7df82dab5a50ccfc44af3737f0cd614b8271a044` runs `node --test tests/*.test.mjs`; local workflow explicitly invokes preflight before/after install and `v2/verify/preservation.test.mjs` | Requiring `test` could be described incorrectly as proving preservation coverage. | Reconcile with current main after approval; preserve its runtime-selection and retention tests. |
| Repository administrators can presently merge without a successful check or human owner review. | Inferred | No live protection or effective rules; workflow presence alone is not a merge condition | Preservation could be weakened or bypassed. | Read back an active no-bypass policy and check actual PR merge requirements. |
| Existing informal human approval outside GitHub was not verified. | Unknown | No external approval system inspected; no enforced GitHub review mechanism found | Informal process could be overlooked, but does not establish GitHub enforcement. | Owner identifies any alternative governance mechanism before policy selection. |

Check evidence: <https://github.com/OKHP3/murderbird-uncaged/actions/runs/47682813214>

## Proposed change, not approved or applied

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
   This is a bounded CI change, not a release reconstruction.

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

## Validation and remaining work

- **PASS:** Read-only live metadata, classic protection, repository rulesets,
  effective branch rules, supported ownership locations, workflow and check
  identity inspected.
- **PASS:** Local checkout and live-main workflow distinguished rather than
  treating the task checkout as the live policy.
- **NOT RUN:** Policy write/readback, CODEOWNERS syntax/eligibility validation
  after merge, and merge-blocking verification; approval has not been given.
- **NOT RUN:** Application/browser/release reconstruction tests; no application
  behavior changed and they cannot establish GitHub policy enforcement.
- **BLOCKED:** Owner must approve the policy and reviewer arrangement before
  settings or governance files are changed. After approval, recheck current
  state, apply only approved changes, and verify actual enforcement.
