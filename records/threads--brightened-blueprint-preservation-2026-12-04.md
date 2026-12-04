# Brightened Blueprint: preservation and current scope

Reviewed December 4, 2026 against repository revision `7e74aa36d4192e35723007c1d104a04ceae6ec22`.

This record preserves the useful context of the Brightened Blueprint imagery and distinguishes its historical branding direction from the current MurderBird story and exhibit. The [earlier public scene extract](threads--brightened-blueprint-murderbird-crt-render-canon.md) is a related historical record with its own capture scope and distinct image files. Similar titles and visual language do not establish that its transcript is the same conversation as the recovered source package. The recovered package, originals and verification receipts are preserved as native attachments in the existing owner-controlled record. Independent downloads matched both sealed ZIPs and the receipt; the source package and private locators are not reproduced here.

## Historical image direction

The source asks for a detailed, blueprint-infused steampunk illustration: a mechanical terror-bird and raptor composite aggressively perched on a retro CRT, with a glowing screen, wiring and keyboard. Jagged metal feathers, riveted armor, heavy talons, distressed metallic gray and olive surfaces, and orange cybernetic optics supply the mechanical identity. The grid and schematic field make the composition read as a designed system. These are the requirements of the historical brand composition.

The later owner direction calls for visibly fabricated, less organic feathers: an original made by a Bronze Age artisan, rebuilt in the 1870s, then given a cybernetic brain in 2025. Bronze or copper patina should carry dark greens, blues and grays, with enough light to reveal the industrial detail. That historical direction does not prescribe particular internal mechanisms, motion or sound.

Keep the edit requests separate. One explicitly removes the computer, background and wordmark for a bird-only result. The last square-reference cleanup requests removal of the wordmark and background without explicitly removing the CRT. The preserved edit attempts did not produce an accepted cutout. Both recovered originals are RGB scenes with their backgrounds, lettering and computers intact. Historical refusals document the outcomes of those attempts; they are not a current production instruction.

The earlier extract's use of “canon” refers to this historical scene and its prompt lineage. It does not establish a final character model, select one recovered image as the definitive reference, approve whole-bird likeness, or prove that a composed RGB scene is an isolated transparent subject.

## Alignment with the story and technical brief

| Topic | Historical branding or generation direction | Current narrative and project interpretation |
|---|---|---|
| CRT relationship | The bird perches aggressively on the CRT as a brand and sigil composition. | The [published story](https://overkillhill.com/writings/murderbird/) places the physical bird on the workshop floor beside the CRT. Preserve both contexts explicitly. |
| Dates | The source direction calls for a Bronze Age original and an 1870s rebuild. | The story places discovery in 1853 and rebuilding in 1873. Do not replace these distinct events with the prompt's broader decade. |
| Era naming | Earlier material uses different labels while describing the bird's development. | The [technical brief](https://overkillhill.com/projects/murderbird-uncaged/) maps the Builder to the Advanced era. Maker, Mechanic and Advanced remain the exhibit's three era labels. |
| Exhibit status | The CRT renders are historical image references. | v1.1 remains the final public exhibit, with V37 as its interactive bird. The separate v2 candidate and its acceptance status are governed by [goal.md](../goal.md). |

The story and exhibit also differ in how they portray early capabilities. The story gives the Maker internal mechanisms and responsive behavior; the exhibit simplifies the Maker as externally operated. The [repository overview](../README.md) already records story and exhibit directions separately. Preserve that distinction instead of silently rewriting either account.

The current [consolidated handoff](handoffs--thread-consolidation-2026-12-01.md) records the floor-versus-perch distinction and the Builder/Advanced mapping. The older [story snapshots](story--README.md) retain the September 26 source revision; they are historical references rather than a claim about the current live page.

## Public image provenance and recovered originals

The two image files linked by the earlier extract remain on `main`. This audit read their Git LFS pointers and checked their recorded identities against the import manifest.

| Existing public reference | SHA-256 recorded by its LFS pointer | Declared image bytes |
|---|---|---:|
| [Teal/orange portrait](threads--assets--brightened-blueprint-murderbird-crt-portrait-teal.png) | `3fc7ea2088bd10b0fe1cecca8961034cc13788b7ab1aac69ecf75a1669e386c3` | 3,555,396 |
| [Olive/mustard square](threads--assets--brightened-blueprint-murderbird-crt-portrait-olive.png) | `db05afdcc1402d3f045be652cfcf1bc916c9219b3f53c9b5e86f7370e01a6250` | 2,504,377 |

The separately recovered square has an exact recorded public precedent under a different historical filename:

- Historical path: `assets/img/library/over-kill-hill-p3-title-low-right-bird-perch-comp-square-1024.png`.
- SHA-256: `6c6cf2775a8956cc9f96e0fa1ec590c49ad55feedfca862a7ae9d353b74068d6`.
- Declared bytes: 2,534,592.
- Git pointer blob: `35207bdc367a07c1d27a8db749f5238dab0795b6`.
- The identical pointer is present at [the September import](https://github.com/OKHP3/murderbird-uncaged/blob/ba2bae23acdc4e08446d1a4430f950d9dc7c40cf/assets/img/library/over-kill-hill-p3-title-low-right-bird-perch-comp-square-1024.png) and [the pre-flatten archive](https://github.com/OKHP3/murderbird-uncaged/blob/e0d39762b99880bf100748bb3d0ba844522e23b1/assets/img/library/over-kill-hill-p3-title-low-right-bird-perch-comp-square-1024.png).

The [flatten map](flatten-map-2026-11-19.csv) records this square as `retired-to-history`; it is absent from the current tree. Its digest differs from the olive square linked by the earlier extract. No exact repository match for the other recovered original was established in this audit. The recovered originals remain in their existing private custody. Neither filenames nor visual similarity establish byte equality or an edit lineage between these separate assets.

The current [import manifest](overkill-hill-import-2026-09-26.json) retains the image identities. Its paths were partly rewritten during flattening. Use the [immutable original manifest](https://github.com/OKHP3/murderbird-uncaged/blob/ba2bae23acdc4e08446d1a4430f950d9dc7c40cf/provenance/overkill-hill-import-2026-09-26.json) when citing the original source-relative paths.

## Verification and custody boundary

The repository checks establish the legacy extract, current pointer identities, historical square pointer, import entries and path-retirement record. They do not by themselves establish that GitHub currently serves each original PNG payload. Original-file custody and byte checks are recorded separately in the private preservation receipt.

The earlier extract explicitly labels its capture partial and redacted and says that the raw conversation transcript was not carried into that public record. Its historical source-independence result applies to the supplied semantic artifact. It must not be read as proof of a lossless ChatGPT Project export, complete hidden-branch coverage, current remote-binary availability or Replit synchronization.

GitHub integration, private archival custody, a Replit checkout and public deployment are separate states. Record each against the evidence available for that destination. This dated preservation record grants no character approval or broader production authority. Creative content retains the [all-rights-reserved notice](../NOTICE.md).
