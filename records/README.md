# Assets

## Current layout and historical import guidance

The November 19, 2026 flattening is the current layout. Follow [AGENTS.md](../AGENTS.md) and the [shared goal](../goal.md) for new work.

| Material | Current destination |
| --- | --- |
| Selected, shipped media | Flat `media/`, with an entry in `media/cg-publication.json`, `media/production-v37.json` or a records ledger |
| Public production records, source snapshots and provenance | Flat `records/` files using a `group--name` prefix |
| Retired source trees, iterations and historical receipts | Existing [pre-flatten archive](https://github.com/OKHP3/murderbird-uncaged/tree/archive/pre-flatten-2026-11-19), resolved through the [flatten map](flatten-map-2026-11-19.csv) |

The source-relative directories and no-flatten instructions below describe the earlier import layout. They preserve the history of those imports; do not recreate those directories on `main` or use them as destinations for new records. Existing separately scoped `atelier/` and `v2/` work keeps its established paths and authority. The privacy, licensing and remote-byte verification requirements below still apply.

This directory holds MurderBird production material and selected files used by the exhibit. The story, artwork, models, video, music, and lyrics remain all rights reserved under [../NOTICE.md](../NOTICE.md); the repository's MIT license covers code only.

For closeout evidence across GitHub, private storage and Replit, see the [handoff recovery checks](handoffs--closeout-recovery-methods.md).

## Preserve imported source trees

Imported source and production material is retained under `murderbird/` at its original relative paths, including the `v2/`, stills, and production branches. Keep names, nesting, companion files, and embedded metadata intact. Do not flatten or rename source files to fit the app. Record each migration and any derived files in the repository's `provenance/` ledgers.

Use `assets/img/` for existing image paths and website-related images whose source paths must remain stable. Do not create a parallel `website-images/` tree. The existing `audio/`, `images/`, and `models/` directories remain future organization areas for approved working or delivery copies; their `.gitkeep` files do not indicate that finished media is present.

## Future organization areas

- `audio/` — organized theme-song stems, mixes, and interaction sound effects.
- `images/` — organized concept art, working images, and reference stills when a copy is needed for app work.
- `models/` — organized geometry, rigs, and exported GLB/GLTF models when a copy is needed for app work.
- `murderbird/` — preserved imported source and production hierarchy; retain historical versions and their supporting files.
- `img/` — existing source-relative and website-related image paths; preserve import paths and references.

Video and additional deliverable types should remain in the preserved `murderbird/` hierarchy unless a documented application need establishes a separate path. Do not create a second source archive just to match a proposed folder taxonomy.

## Browser delivery and Git LFS

The Vite build copies files from `public/` into the distributable. Keep source archives, production sessions, private material, provenance records, and unrelated historical support files out of `public/`. An asset becomes a website dependency only through an explicit app reference or by placement under `public/`; verify the built `dist/` contents before publishing.

`.gitattributes` configures Git LFS for models, audio, video, Blender scenes, ZIPs, PDFs, and the imported image trees. Confirm that LFS is installed and available on the machine handling binary imports. Before relying on a LFS-managed asset in the deployed site, verify the remote contains the object and that a clean GitHub Actions checkout retrieves the actual asset. A committed pointer alone does not prove that visitors can retrieve the media.

Keep production state explicit. Preserve the source's recorded draft, working, or final designation, and use `unknown` when evidence is missing. A filename or file extension does not establish that media is finished, licensed for every use, or approved for publication.

## Current exterior assessment study

`models/uncaged-exterior-v1/` now holds the versioned editable exterior proposal, combined runtime GLB, individual era exports, regional PBR maps and fixed fallback previews. See its [source/export guide](https://github.com/OKHP3/murderbird-uncaged/blob/archive/pre-flatten-2026-11-19/assets/models/uncaged-exterior-v1/README.md). This production status is a review study, not final character art. The subsequent owner instruction authorizes publication for independent assessment. Earlier `uncaged-*` model versions remain preserved. `audit/exterior-v1/` preserves review media and validation receipts from the local checkpoint. The explicit `review/exterior-v1-publication.json` selects only gallery images and the demonstration MP4 for the public review derivative. Raw receipts, source scenes and provenance stay in the repository; no audit directory is copied wholesale into the runtime.
