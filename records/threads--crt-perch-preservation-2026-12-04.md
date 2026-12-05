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

### Reference-label follow-up, December 5, 2026

[Exhibit PR #139](https://github.com/OKHP3/murderbird-uncaged/pull/139) corrected the viewer title to “Candidate 03” and identified the September 22 composite as the full-bird reference. [Website PR #279](https://github.com/OKHP3/overkill-hill/pull/279) incorporated that distinction into the production account. Both changes reached their respective main branches. The [pinned reference table](../goal.md#pinned-reference-set) remains the authority for their roles.

Two HTTP 200 responses on December 5 gave different results. These hashes cover the HTML response bodies.

| Public entry point | Bytes | SHA-256 | What a visitor received |
| --- | ---: | --- | --- |
| [Website production account](https://overkillhill.com/projects/murderbird-uncaged/) | 41,107 | `fb9bdaf71b585640ede4c2887b4dd61a21b3f088155fd62937fd8c6b724a690d` | Candidate 03 is identified as the body-and-wing reference and the September 22 composite as the full-bird reference. |
| [Living Plates](https://okhp3.github.io/murderbird-uncaged/plates/) | 35,529 | `fe45ce4683e9ed3bffcf050d486432a97f1b57d899a588efb627c49ce18ec484` | The initial plate and its scene definition still used “The bird, as locked”. The served file matches the [November 27 overlay](https://github.com/OKHP3/murderbird-uncaged/actions/runs/46079964192) byte for byte. |

A second fetch with a fresh query string returned the same viewer bytes. The corrected viewer on main is 36,267 bytes, SHA-256 `dd1c0faf0b2f8778521d1d3f2b2c5a6d67dddbf0ad86ead72a636c5a54fc703f`. The remaining public wording change belongs to the exhibit release owner. At the next authorized overlay publication, fetch the linked viewer again and check both its initial title and the title restored when selecting the first plate. No artwork or canon change is needed.

### Recovery results other threads can reuse

| Initial finding | Alternative check | Result |
| --- | --- | --- |
| A later edit changed the Living Plates guide's whole-file hash. | Compared each passage introduced by #139 with the guide on [December 5 main](https://github.com/OKHP3/murderbird-uncaged/tree/055302b47d2dbcfbd89a995c0261d5864f126aa5), then checked the viewer and test blobs separately. | The correction survived. Replaying the PR would duplicate work. |
| The original 20-test log was missing. | Retrieved five test files and their three inputs at [the reviewed #139 head](https://github.com/OKHP3/murderbird-uncaged/commit/b151cc80be62d6849614a262584682af0550897e), verified the Git blobs and reran them on Node 24.22.3. | All 20 tests passed with zero skips in the new run. The original log and its fixture manifest remain missing. |
| The original ten-PR integration logs were missing. | Reapplied the ten pinned changes in their recorded order, rebuilt the complete Git tree, and compared its ID with the [contemporaneous review](https://github.com/OKHP3/murderbird-uncaged/pull/127#pullrequestreview-6197968583). | The tree matched `6a9412e889e5adcd487dcfa961f37af862dbea99`, with 15 changed paths, 608 insertions and 20 deletions. This reproduces the integration result. The historical logs remain missing. |
| Related recovery records reused a PR number and a similarly named probe. | Compared the producing run and its recorded time as well as the subject commit. | The later probe corroborated a finding. Its different origin disqualified it as a replacement for the missing original. |
| The archive's listed files passed their individual checksums. | Compared the complete ZIP member names with the manifest and checksum lists, including nested checksum files. | The first audit recovery packet contained a file omitted from its root inventory. The corrected packet accounts for all 51 members. |

For related cases, the [Blueprint recovery checks](https://github.com/OKHP3/murderbird-uncaged/pull/164) show how to retrieve a file after a name search fails. The [shared recovery ledger](https://github.com/OKHP3/murderbird-uncaged/pull/165) records how other threads can verify a result at its destination.

## Disposition and first actions

| Item | Disposition | Next owner and action |
| --- | --- | --- |
| Recovered source and candidate | Preserved privately; historical experiment | Jamie: retain both unchanged files and the existing private index. |
| Source conversation and later closeout | Verified on the visible path | The original conversation reader returned the creative prompt, the later November closeout request and its reply. The saved transcript of the earlier visible exchange also passed its checksum. The private register identifies the separate WORK conversation that received the handoff. |
| Complete source history | Unresolved | A source verifier needs the native conversation graph, including alternate branches, before claiming complete coverage or archive readiness. |
| Pixel-perfect composite | Not accepted; no new production commissioned by this audit | Jamie: decide whether to commission a separate edit using the preserved original. |
| Public reference labels | Corrected on both main branches and in the live website account. The live exhibit viewer still serves the older title. | Exhibit release owner: recheck the served viewer after the next authorized overlay publication. |
| Repository continuation | This public record and the consolidation index are on main. | Future reviewers can use the dated comparisons above and keep original custody evidence in the private register. |

This review does not archive a conversation or close the exhibit. The original creative files remain all rights reserved under [NOTICE.md](../NOTICE.md).
