---
name: Preservation review policy
description: Owner-approved human review and no-bypass constraints for preservation governance.
---

Preservation merge protection must have no bypass actors. Required human
reviews must not be submitted by an agent using the owner's GitHub identity.
Do not relax the policy to make a solo owner's self-authored PR mergeable
without the owner's explicit approval of a revised policy.

**Why:** On 2026-12-06 the owner explicitly approved a no-bypass policy with
required checks and human approval after being warned that self-authored PRs
can be blocked until an independent eligible reviewer is available.

**How to apply:** Re-read live GitHub settings rather than assuming a workflow
enforces merges. If human approval is unavailable, preserve the blocked PR
and explain the platform constraint. Adding repository access or changing
the approved policy needs separate owner authorization.

## Project authority

The owner stated: “I am the sole approved and complete authority for this
project, it is my direct responsibility and statement of review”.

**Why:** The user explicitly stated their project authority after the
independent-review requirement blocked their own pull request.

**How to apply:** Treat the owner's direct statement as their human review,
not as permission to impersonate a second reviewer. Explain when GitHub's
self-approval restriction requires an explicitly approved policy revision;
do not require delegation of project authority to someone else.
