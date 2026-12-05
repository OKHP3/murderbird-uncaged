# Repository boundaries and migration map

This note identifies which repository owns each kind of MurderBird material and how migrated files remain traceable without becoming accidental website inputs.

## Current layout

The November 19, 2026 flattening governs current file placement; follow [AGENTS.md](../AGENTS.md) and the [shared goal](../goal.md).

| Material | Current destination |
| --- | --- |
| Selected, shipped media | Flat `media/`, pinned by `media/cg-publication.json`, `media/production-v37.json` or a records ledger |
| Public production records, source snapshots and provenance | Flat `records/` files using a `group--name` prefix |
| Retired iterations and original source-relative paths | Existing [pre-flatten archive](https://github.com/OKHP3/murderbird-uncaged/tree/archive/pre-flatten-2026-11-19) and [flatten map](flatten-map-2026-11-19.csv) |

The destination table and story-snapshot paths below preserve the earlier migration layout. They identify historical locations, not instructions to recreate `assets/`, `content/story/` or `provenance/` on `main`. Current story snapshots are indexed by [the story record](story--README.md). Existing separately scoped `atelier/` and `v2/` work keeps its established paths and authority. Repository ownership, privacy, licensing and publication boundaries remain as stated below.

## Canonical roles

| Repository or path | Role |
|---|---|
| Notion | Jamie's private content repository and database for writing and preparing publication with authorized tools. It is not for external sharing. Keep pages, private drafts and database contents private; synchronization does not authorize exporting them to a public repository or website. |
| `murderbird-uncaged` | Canonical home for MurderBird creative production and its interactive Vite/Three.js exhibit, including images, video, music, lyrics, story-source snapshots, production files, and app code. |
| GitHub publishing | Versioned artifact records and the publishing service for specifically approved outputs. Committing a planning artifact is distinct from scheduling LinkedIn posts or deploying the application. |
| OverKill Hill public website | Published MurderBird story and page shells, plus stable assets required by that generated static-HTML site. A published page or asset may be represented here by a provenance-linked source snapshot, but this repository does not make that snapshot the live publication. |
| FoundRy | Routes and incubates separate work. It is not the canonical archive for accepted MurderBird production material. |
| Replit | The web application's polishing and production workspace, using canonical GitHub artifacts. Its preview is not the production host; live publication uses the established GitHub workflow. Verify its actual checkout and remote state before claiming synchronization. |

These system roles reflect Jamie's December 4, 2026 clarification; see [the current owner decision](../goal.md#december-4-owner-revision-publication-schedule-and-tool-roles). Do not add private Notion links or contents to public outputs merely to make them accessible to another tool. Authorized tools should read the private source through their existing access.

The OverKill Hill website is generated static HTML. It does not use this repository's Vite pipeline. Keep the two build and release boundaries distinct.

## Destination map

| Path | Purpose |
|---|---|
| `assets/murderbird/` | Preserved source and production hierarchy, including historical versions such as `v2/`, stills, and production branches. Keep source-relative paths intact. |
| `assets/img/` | Existing source-relative image paths and website-related image material. Preserve paths where HTML, CSS, or historical records refer to them. Do not create a parallel `assets/website-images/` tree. |
| `assets/audio/`, `assets/images/`, `assets/models/` | Existing placeholder organization areas for future app-facing or working copies. A `.gitkeep` is not evidence that finished assets exist. |
| `content/story/` | Versioned snapshots of story-source material used by the creative production. Keep the published canonical URL and source revision or retrieval date with each snapshot. |
| `provenance/` | Migration manifests and ledgers that connect each imported file or tree to its origin, hash, status, and any derived copy. |
| `provenance/website-support/` | Imported website scripts, tests, and configuration retained for historical reference. Files here are not active app tooling. |
| `.local/archives/music-session-2026-09-17/` | Private local archive of the music session. It must be Git-ignored and remains local; never stage, commit, upload, or publish it. |
| `src/` | Active exhibit application code. Only deliberately integrated and reviewed code belongs here. |
| `public/` | Release-approved browser-delivered files. Vite copies this directory into the build output. |

Existing names and links have evidentiary value. Prefer retaining source-relative paths over reorganizing files into a new taxonomy. If an app needs an optimized, renamed, or converted copy, preserve the source and record the relationship in a provenance ledger.

## Provenance ledger fields

For each imported tree or consequential file, record as available:

- original source repository, directory, or capture location;
- source commit, capture date, or retrieval date;
- original relative path and destination path;
- byte size and SHA-256 digest;
- file role and any relationship to other files;
- source-stated draft, working, or final status;
- rights or license evidence and any unresolved questions;
- transformations, derived files, and validation performed.

Use `unknown` or `not established` when the source does not support a value. A matching hash establishes byte identity, not ownership, license, artistic finality, or publication approval. Retain earlier source snapshots instead of overwriting them.

## Story snapshots

The public story remains on the OverKill Hill site at <https://overkillhill.com/writings/murderbird/>. A `content/story/` snapshot is a production reference with its own provenance, not a route or a claim that the website currently serves that exact revision. Preserve source text and metadata as captured, link the ledger entry, and record differences if a later published revision is compared.

## Publication boundary

All files committed to this public GitHub repository remain publicly accessible, regardless of build inclusion. The Vite build copies `public/` into `dist/`; files elsewhere are not automatically included in that website output, but application references can still bring them into it. Build exclusion is not a privacy boundary. Keep private originals, conversation exports and custody receipts in approved private storage outside tracked public paths. Before publishing a change, run the repository build and inspect the complete `dist/` file list and referenced URLs. Keep provenance, private archives, historical support code, and production sessions out of both `public/` and the emitted output.

Git LFS patterns are configured for supported binary types in `.gitattributes`. Verify LFS object availability from a clean remote checkout before treating a pointer as a deployable asset. A local copy, Git pointer, successful build, or configured workflow alone does not prove that visitors can retrieve the media.

## Remote evidence

The Replit connectors for both relevant accounts were reported **UNAUTHORIZED** for this migration on 2026-09-26. The Replit desktop app was accessible. A fresh fetch there showed a clean `main` equal to GitHub `main` at `74c0705883cfdbdb657707bf93fccd215da36316` before migration. This establishes baseline parity, not delivery of this migration branch. Keep claims bounded to inspected evidence, and verify GitHub, Replit, CI, Pages, and local mirror state separately when a task depends on them.

## Authorized assessment publication — September 27, 2026

The owner subsequently requested publication for other agents to assess. `scripts/prepare-review-release.py` explicitly builds `dist/review/` from `records/review--exterior-v1-publication.json`: selected comparison images and one motion MP4, plus a rewritten assessment page. It does not copy archive or audit trees. The page links editable sources, raw evidence and provenance to immutable GitHub revisions. Story-folio media are separately pinned in `records/story-media-publication-2026-09-27.json`. Private sessions remain excluded. Publication does not imply artistic acceptance.
