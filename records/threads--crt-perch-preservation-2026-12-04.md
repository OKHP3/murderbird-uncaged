# CRT-perch imagery: preservation and continuation

Recorded December 4, 2026. This is a public summary of one recovered image-edit study. The recovered prompt, original image files, private custody evidence and detailed closeout receipts remain in the owner-controlled project register. This record does not assert complete conversation or branch coverage.

## Assignment and observed result

The composition request was to remove branding, descriptive text and the background, preserve the existing bird exactly, and place it in an aggressive perch on a retro CRT with a glowing screen, visible wiring and a classic keyboard.

The December 10, 2025 request (Central time) is visible in the original conversation. The preserved input and generated candidate match the source-viewer downloads and both versions of the private continuation archive byte for byte. Both files are 1024 × 1536, 8-bit RGB PNGs.

| Requirement | Verified outcome |
| --- | --- |
| Remove branding and descriptive text | No wordmark, title or description is visible in the candidate. The recovered input also has no visible text. |
| Preserve the original bird exactly | The candidate changes the beak, feather outlines, proportions and feet. In a 16 × 16 patch inside the source eye, starting at (728, 298) from the top left, 248 of 256 pixel positions have RGB values that occur nowhere in the candidate. The eye alone establishes that the original bird pixels were not preserved exactly. |
| Remove residual background | The candidate retains a pale field. Its PNG has neither an alpha channel nor a transparency chunk. All 1,572,864 decoded pixels are fully opaque. |
| CRT composition | Present: a perched bird, amber/orange screen, computer case, looping cables and angled keyboard. |
| Creative acceptance | The next visible owner message concerned migration. The recovered thread contains no artistic approval. |

The preserved generation request allowed a minimal background, disabled transparency and specified a 1024 × 1024 output. The delivered PNG is portrait. The saved request and decoded file establish this discrepancy. The full provider generation record remains unavailable.

The retained candidate is a historical composition experiment. Its olive-toned metal-like plates, circular joints and amber optic describe this image; they do not assign an era or change the project's visual canon. This source supplies no motion, sound, model, engineering or exhibit acceptance.

## Relation to other records

These public records contain related CRT imagery and prompts:

- [CRT-perch composition and asset recovery](threads--murderbird-crt-perch-composition-asset-recovery.md)
- [CRT Sigil prompt and render handoff](threads--murderbird-crt-sigil-prompt-final-render-handoff.md)
- [Brightened blueprint CRT render](threads--brightened-blueprint-murderbird-crt-render-canon.md)

The input and output in this study have different hashes from the December image pairs documented in the first two records. The July previews in those records have no verified source checksum tying them to this pair. Similar wording and a shared CRT motif do not establish a common edit history.

## Story and production alignment

The [published story](https://overkillhill.com/writings/murderbird/) explains that the early CRT sigil is symbolic. Its physical creature stands on the workshop floor beside the computer. The [production account](https://overkillhill.com/projects/murderbird-uncaged/) likewise identifies the CRT composition as earlier visual identity and maps the story's Builder to the exhibit's Advanced era. Both describe the eight-second First Choice study with planted feet and a fixed stand.

The account describes v1.1 as the final public release, with V37 as its interactive foundation and final model likeness parked. [The current goal](../goal.md) separately records the later v2 candidate and its acceptance limits. A merged source branch, preserved file or published study does not establish artistic acceptance.

### Open reference-label issue

At review, the [Living Plates display](https://okhp3.github.io/murderbird-uncaged/plates/) and its [source](../public/plates/index.html) use “The bird, as locked” as the title for Candidate 03. The plate details describe it as the sharper sibling of the locked canon. The production account also calls that choice the canon bird. The [pinned reference table](../goal.md#pinned-reference-set) distinguishes Candidate 03, the prior common-body and compact shield-wing direction, from the September 22 composite that controls full-bird canon.

This is a labeling discrepancy, not permission to replace an image or select new canon. The proposed follow-up is a copy-only review naming Candidate 03 accurately and preserving the September composite's authority. Runtime and website wording were not changed by this preservation record.

## Disposition and first actions

| Item | Disposition | Next owner and action |
| --- | --- | --- |
| Recovered source and candidate | Preserved privately; historical experiment | Jamie: retain both unchanged files and the existing private index. |
| Source conversation and later closeout | Verified on the visible path | The original conversation reader returned the creative prompt, the later November closeout request and its reply. The saved transcript of the earlier visible exchange also passed its checksum. The private register identifies the separate WORK conversation that received the handoff. |
| Complete source history | Unresolved | A source verifier needs the native conversation graph, including alternate branches, before claiming complete coverage or archive readiness. |
| Pixel-perfect composite | Not accepted; no new production commissioned by this audit | Jamie: decide whether to commission a separate edit using the preserved original. |
| Public reference labels | Open, separate from this CRT edit | Project owner: review the Candidate 03 wording against the pinned reference table before any separately authorized publication. |
| Repository continuation | This public record and the consolidation index | Reviewer: review the documentation PR; merge and deployment remain separate decisions. |

This review does not archive a conversation or close the exhibit. The original creative files remain all rights reserved under [NOTICE.md](../NOTICE.md).
