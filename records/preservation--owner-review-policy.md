# Preservation: sole-owner review policy

## Authority and approval

On 2026-12-06 the project owner stated directly:

> I am the sole approved and complete authority for this project, it is my
> direct responsibility and statement of review

The owner then explicitly selected **“Approve sole-owner policy”** after being
informed that GitHub cannot count a PR author's own approval.
This supersedes the earlier approval of a mandatory independent-review policy.
No additional collaborator or delegated project authority was authorized by
this revision.

## Enforced GitHub requirements

The active `Preservation merge gate` ruleset targets the default branch:

- pull requests are required;
- GitHub Actions' `test` check (integration ID `15368`) is required;
- the proposed merge must be up to date with its base;
- no bypass actors are allowed;
- force pushes and branch deletion are blocked.

The exact configured payload is
[`v2/verify/preservation-ruleset.json`](../v2/verify/preservation-ruleset.json).
The live rule is
<https://github.com/OKHP3/murderbird-uncaged/rules/28887582>.
Read back the live rule when relying on it; a checked-in payload is not proof of
its current enforcement.

## Human review and ownership

`@OKHP3` is the sole human authority for changes to:

- `.github/workflows/validate.yml`;
- `v2/verify/preflight-preservation.mjs`;
- `v2/verify/preservation-contract.json`;
- `.github/CODEOWNERS`.

CODEOWNERS routes review to that account once merged, but mandatory
code-owner review and the minimum approving-review count are disabled under
this explicitly approved sole-owner policy. The owner's direct statement
above records their review of the policy change proposed in
<https://github.com/OKHP3/murderbird-uncaged/pull/186>.
It does not approve future baseline, dependency, preservation-contract, or
policy changes automatically.

Before future changes to those files, agents must explain their effects and
obtain direct owner approval. Record the specific approval with the change.
Agents must not submit approval reviews using the owner's credentials as a
substitute for human review.

## Limits, not guarantees

GitHub mechanically enforces the PR and check requirements, **not** the
owner's separate review. An agent authenticated as the owner is not
distinguishable from the human by these rules. CODEOWNERS is advisory rather
than a mandatory review barrier. Administrators can edit or disable policy.
Required-check names and providers do not make workflow contents immutable.

No automatic merge, publication, new baseline, or new repository access is
authorized by this policy record.
