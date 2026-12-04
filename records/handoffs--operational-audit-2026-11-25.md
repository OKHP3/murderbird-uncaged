# MurderBird: Uncaged | November operational closeout

This record summarizes the November 15 to 25 operational audit. Figures refer to the audit snapshots and checkouts identified by the original verification. The [current project goal](../goal.md) records later owner decisions.

## Exhibit and release evidence

- GitHub published [v1.0.0](https://github.com/OKHP3/murderbird-uncaged/releases/tag/v1.0.0) at `be988a5` and [v1.1.0](https://github.com/OKHP3/murderbird-uncaged/releases/tag/v1.1.0) at `bda1ae3`. The public exhibit used the V37 base and the [Living Plates overlay](living-plates.md). The release guide records the later overlay verification. [Release verification guide](release-source-of-truth.md)
- The requirements review formed a 216-row crosswalk, including 52 product requirements, 122 era or global verification entries, and 18 interaction scenarios. The supplied evidence included 122 asset hashes, 23 media probes, and 184 tests across the recorded revisions. These are historical checks. The [five-pass evaluation](evaluations--cg-production-five-pass-review-2026-10-04.md) and [publication review](handoffs--assessment-thread-closeout-2026-11-17.md) describe their own narrower scopes.
- The three website pages were updated through [website PR #259](https://github.com/OKHP3/overkill-hill/pull/259). On December 4 the live story and technical brief were checked against the published website source. The technical brief maps the story’s Builder to the exhibit’s Advanced era. Both pages link the same First Choice study and Iron Verdict audio. [Story](https://overkillhill.com/writings/murderbird/) · [Technical brief](https://overkillhill.com/projects/murderbird-uncaged/)
- Public v1.1 remains the final exhibit. The v2 look-first candidate reached `main` on December 4 for owner review. The candidate has a separate acceptance and deployment path. [Owner decision](../goal.md#november-29-owner-authorization-v2-look-first-rebuild-replit-seven-days)

## Recovery and verification limits

- Two offline restores of ordinary Git history reproduced 32,017 reachable objects in the audit snapshot. The local repository cache and private recovery material together matched all 12,585 referenced LFS objects, totaling 45,383,461,266 bytes. A complete restore from an independent device remains unverified.
- Three retained native Blender scenes opened on the ASUS machine. The strict retained-candidate normal comparison failed at 0.008557 against a 0.00002 tolerance. The result is distinct from the native-file and release checks. [Windows verification](https://github.com/OKHP3/murderbird-uncaged/pull/102)
- The original Replit pull conflict was resolved after preserving its workspace history and moving the checkout to flattened `main`. The Replit workspace remains a development preview. [Replit and flatten receipt](handoffs--repository-flatten-closeout-2026-11-19.md)
- The July CRT reference in the visual provenance ledger is a retained anatomy and proportion reference. Its corrected checksum identifies the existing file. Approval to retain it as a reference carries no final likeness approval. [CRT provenance ledger](threads--murderbird-reimagining-canon-image-generation-context.md)

The project’s private register retains the original administrative audit, recovery inventory, source migration and closeout evidence.
