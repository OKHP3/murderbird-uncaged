# Exterior silhouette review plan — 2026-10-13

## Status and decision boundary

This is a record of the assistant's delegated contour clarification and a plan for a later
review pass. It is not an implemented geometry change, binary rebuild, likeness
acceptance, engineering approval, or publication authorization.

The owner authorized the assistant to answer the existing question. The assistant
selected the **side-view breast/chest bulge** for reduction; this is a proposed
direction, not the owner's artistic acceptance. The
requested direction is to reduce its spherical protrusion toward Candidate 03
and the locked full-bird reference. The rear/back contour is to remain
unchanged.

The assistant carried forward the existing intended direction for the other two reviewed
regions: retain a stronger, thicker visible neck and flatten the
shoulder/wing-mantle transition into the chest so it reads as a bird form
rather than a human shoulder.

## Locked scope for any later geometry pass

Preserve:

- The rear/back contour.
- Breast layering and underlaps.
- Toes and stance.
- Era identities and their distinct surface treatments.
- Existing rig nodes, pivots, ownership, and motion behavior unless separately
  authorized.

Do not use this clarification to change the head, bill, legs, feet, or unrelated
regions. Candidate 03 is
[`assets/img/library/murderbird-unified-master-candidate-03-2026-09-06.png`](../assets/img/library/murderbird-unified-master-candidate-03-2026-09-06.png),
SHA-256 `538c51bcdbf5bfce95a0932fdbbb0f5868b446f4985346d15e6cacd32430e633`.
The controlling full-bird canon is pinned in `goal.md`:
[`assets/img/library/murderbird-locked-sept22-composite-owner-reissued-2026-10-03.jpg`](../assets/img/library/murderbird-locked-sept22-composite-owner-reissued-2026-10-03.jpg),
SHA-256 `645d47c00ff46acae244aecf595608e8f49eb8095f5ca125da6b2eeeb4204114`.
These references retain their separate scopes; neither substitutes for the other.

## Bounded review plan

1. Make a separate proposed geometry candidate that reduces only the
   side-view breast/chest protrusion, strengthens the visible neck, and flattens
   the shoulder-to-chest mantle transition. Keep the preserved contours and
   components above unchanged.
2. Regenerate neutral front, side, and three-quarter views for Maker, Mechanic,
   and Advanced. Use the side view as the primary breast-profile comparison;
   include the other views to expose unintended changes to the full silhouette
   and era identities.
3. Present the views with Candidate 03 and the identified locked full-bird
   reference for an owner likeness decision. Record likeness review separately
   from engineering, articulation, and collision validation.
4. Do not call the candidate accepted, update a release pin, upload model
   binaries, or publish without separate authorization.

## Owner decision record — 2026-10-14 review

- **Owner's choice:** **Pending.** The available review record asks the owner
  whether to keep or revise the direction, but contains no owner response. Do
  not infer a keep or revise decision from the assistant's contour proposal.
- **Likeness acceptance:** Not granted. The proposal must not advance as
  accepted art until the owner makes an explicit likeness decision for the
  exact reviewed candidate.
- **Separate proposal, not an owner adjustment:** reduce the proposed maximum
  anterior breast depth from 0.410 m to 0.350 m (60 mm), broaden visible neck
  cladding by 10%, retain the rear contour and breast layering, and flatten the
  shoulder-to-chest mantle transition. No owner-requested contour adjustment
  has been recorded.
- **Independent gates:** This pending likeness decision does not establish or
  replace engineering clearance, collision/articulation approval, or
  publication authorization. Each remains a separate decision.
- **Packet availability:** The `owner-review.html` and `review-manifest.json`
  paths named for this review are absent from the current checkout. Their
  historical contents support this proposal summary, but the packet's views
  and hashes have not been revalidated in the current checkout.

## This sync closeout

At the owner's direction, this closeout records the clarification and plan
only. No geometry, model binary, generated render, or release manifest changed.
Replit automatically applied the documentation task to main despite the requested
no-auto-apply boundary. Its pre-merge checkpoint removed eight historical proof
logs; the integrator restored them exactly from canonical main. A subsequent
performance-documentation checkpoint repeated those deletions. The corrective
sync review restores the original logs again and preserves every preceding
commit. This record does not establish any model acceptance or authorize later
geometry work. Likeness remains unaccepted.

## Evidence status

- **Confirmed:** assistant-selected side-view breast/chest contour and preservation
  constraints, recorded from the clarification received 2026-10-13.
- **Proposed:** the four-step review plan above.
- **Confirmed:** canonical reference paths and hashes above, as pinned in `goal.md`.
- **Pending:** owner likeness acceptance and authorization for a later geometry pass.
- **Not run:** geometry, export, visual, engineering, collision, and device
  validation, because no model changes were authorized in this closeout.
