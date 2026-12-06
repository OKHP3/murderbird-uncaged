---
name: Preservation review policy
description: Owner-approved human review and no-bypass constraints for preservation governance.
---

Preservation merge protection must have no bypass actors. Required human
reviews must not be submitted by an agent using the owner's GitHub identity.
Do not relax the policy to make a solo owner's self-authored PR mergeable.

**Why:** On 2026-12-06 the owner explicitly approved a no-bypass policy with
required checks and human approval after being warned that self-authored PRs
can be blocked until an independent eligible reviewer is available.

**How to apply:** Re-read live GitHub settings rather than assuming a workflow
enforces merges. If human approval is unavailable, preserve the blocked PR
and ask the owner to designate an eligible human; adding repository access or
changing the approved policy needs separate owner authorization.
