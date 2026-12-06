---
name: Preservation review policy
description: Owner-approved human review and no-bypass constraints for preservation governance.
---

Preservation merge protection must have no bypass actors, required passing
checks and pull requests. Human review is the sole owner's direct approval,
not a mandatory independent GitHub review. An agent must not submit approval
reviews using the owner's GitHub identity.

**Why:** On 2026-12-06 the owner explicitly approved the sole-owner policy
after the initial independent-review policy blocked self-authored PRs.
The owner accepted the disclosed limit that GitHub cannot mechanically
distinguish their direct review from an agent using the same account.

**How to apply:** Re-read live GitHub settings rather than assuming a workflow
enforces merges. Obtain direct approval for governance or baseline changes.
Do not reintroduce mandatory independent reviewers or grant repository
access without separate owner authorization.

## Project authority

The owner stated: “I am the sole approved and complete authority for this
project, it is my direct responsibility and statement of review”.

**Why:** The user explicitly stated their project authority after the
independent-review requirement blocked their own pull request.

**How to apply:** Treat the owner's direct statement as their human review,
not as permission to impersonate a second reviewer. Explain when GitHub's
self-approval restriction requires an explicitly approved policy revision;
do not require delegation of project authority to someone else.
