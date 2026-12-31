# Release source of truth

GitHub `OKHP3/murderbird-uncaged` owns the source on `main`. Jamie authorized the v1.2.0 repository release on December 6, 2026 (America/Chicago). See the [GitHub releases](https://github.com/OKHP3/murderbird-uncaged/releases) for the tag. Since the evening of December 6 GitHub Pages serves a full build of `main` whose exhibit files match the v1.2.0 tag: the Version 37 exhibit and Living Plates, without the v2 candidate. Replit is for private development and review. See the [current owner decision](../goal.md#november-29-living-plates-keyboard-review) for the keyboard fix and its stop rule.

## What runs on GitHub

| Event | Result |
| --- | --- |
| Pull request or push to `main` | [Validate](../.github/workflows/validate.yml) installs locked dependencies on Node 24 with LFS smudging disabled and runs `node --test tests/*.test.mjs`. Build and deploy are skipped. |
| Approved manual full publication | Dispatch **Validate** on `main` with `publish_pages=true`. After tests, the build fetches `media/*` and `public/audio/**` through Git LFS, runs `npm ci` and `npm run build` on Node 24, then runs the theme, publication and presentation verifiers. The deploy job publishes that verified `dist/` artifact. |
| Approved manual Living Plates overlay | [Publish Living Plates overlay](../.github/workflows/publish-plates-overlay.yml) requires `main`, its exact approved SHA as `expected_revision`, and the live base SHA as `expected_base_revision`. It checks the published base, applies the allowed navigation and copy edits, adds the tracked plates and deploys that tree without Git LFS. When the live base is a full build that already has the plates, it replaces only the files under `plates/` and changes nothing else. |

The two publication workflows require a separate owner decision. The full workflow takes one Boolean input. The overlay takes the expected source and base revisions. The [historical LFS cache plan](lfs-downloads.md) records an earlier workflow.

## Verify what visitors receive

1. Read the live [release manifest](https://okhp3.github.io/murderbird-uncaged/release.json) for the full base revision. When an overlay is present, also read the [overlay manifest](https://okhp3.github.io/murderbird-uncaged/plates/overlay.json). Check that `baseRevision` matches the release manifest and record `overlayRevision`.
2. Find the successful GitHub Pages deployment for the overlay SHA, or for the base SHA on a plain full release. Record its run and compare it with the repository tip before calling anything live.
3. Check served file sizes and SHA-256 hashes. Use the overlay's `files` for added plates and `patchedBaseFiles` for modified base files. Use `release.json` for all other base files.
4. Exercise the affected route in a browser. A full release review covers the WebGL exhibit, still fallback, Living Plates, folio, gallery and CG assessment, including the static model and native-render fallback. Record browser and device checks separately from owner acceptance.

Republished December 6, 2026 (America/Chicago; 04:41 UTC December 7). Jamie chose to republish the exhibit from `main` for v1.2.0. The [full publication run](https://github.com/OKHP3/murderbird-uncaged/actions/runs/47751083715) built `8e588dd658281a0e5c58c5e5c4aff363326b5c6d`, passed its tests and theme, publication and presentation verifiers, and deployed. Its source, public and media files match the v1.2.0 tag `48e7ad240d6b05c55f6a4b67ada9380e940d918a`. The live release manifest reported that revision with 168 files, including Living Plates, and the overlay manifest no longer loads. That first build still carried the v1.1 status label.

[PR #200](https://github.com/OKHP3/murderbird-uncaged/pull/200) corrected the label. The [second publication](https://github.com/OKHP3/murderbird-uncaged/actions/runs/47752314728) deployed `2e5c974bf476bfc97684a1a5c103361180739de7`. On December 30 the [live release manifest](https://okhp3.github.io/murderbird-uncaged/release.json) identified that revision and 168 files. It reports v1.2.0 of the Version 37 exhibit with likeness unmet and parked.

Before that, rechecked December 6, 2026: Pages served base `914956e32b5496600652ed2406b8a80e0eb1f857` with overlay `ac1570aba21092e88f0f8930c21587b7a0695499`. The [overlay deployment](https://github.com/OKHP3/murderbird-uncaged/actions/runs/46079964192) succeeded. The [November 29 validation run](https://github.com/OKHP3/murderbird-uncaged/actions/runs/46280118388) at `85a21be8cf37b64b33d1a6bf27f04ea73b122e84` passed its unit tests and skipped build and deploy.

## October 4 retained CG assessment delivery

The owner authorized publication of the retained three-loop CG improvements. `media/cg-publication.json` pins the exact selected source files, public paths, byte counts and hashes. `scripts/prepare-cg-release.mjs` verifies the full selection before emitting the ignored `public/cg/` derivatives; development and build commands prepare them from preserved source files. The publication validator requires the emitted `cg/` inventory to match that allowlist exactly. Editable native sources, audit records and provenance stay outside the build.

`cg.html` presents the three static retained04 models, neutral/exhibit native views, pinned references and cumulative comparisons. GLB loading is requested by the visitor, and era changes release the previous viewer. V37 retains the existing animated interaction rig and illustrated fallback. One release manifest covers both routes, but their capabilities and model identities remain distinct. The November 27 owner decision retained this assessment and parked whole-bird likeness as unmet.

## September 27 reconciliation

Baseline `96514f4a9264dce4de4fde746385a7439b4cb587` integrated the exterior assessment, runtime, folio, and authorized gallery through PR #12. Both inspected Mac checkouts were clean at that revision.

| Historical branch | Verified disposition |
| --- | --- |
| `codex/murderbird-asset-migration` at `8c4f87c1f0e6f699b7a3f977fb0b8f39f1a76500` | PR #10 merged; complete tree equals merge result `ba2bae23acdc4e08446d1a4430f950d9dc7c40cf`. |
| `codex/murderbird-asus-migration-verification-20260926` at `6e2fcb49a66db3edfacf7595d44fdba38525a259` | PR #11 merged; complete tree equals merge result `37a6a8130b63925b742564b48fa3c92971328875`. |
| `codex/uncaged-vertical-slice` at `6042b5da8282429d3e12febf59dbcceaaad7442c` | Reachable from the integrated baseline through subsequent production history. |
| `codex/uncaged-production-review` at `6852dcaf25446b5d9685c77ec0c6c2cfc5c2a215` | PR #12 merged; reachable from baseline. |

Before cleanup, all local/remote branch tips and 18 otherwise unreachable historical commits were preserved under local `refs/archive/2026-09-27-reconciliation/`, with an ignored local recovery bundle. These are recovery records, not alternate deployment branches. No history rewrite, source deletion, or private-archive publication is part of consolidation.

Delete redundant remote branches only with an expected-tip check, after preserving them and confirming their disposition. Do not remove a branch advanced by concurrent work. Keep an active development checkout available; retire worktrees only when no task or process needs them.

## Presentation maintenance

The icon package reuses the existing MurderBird head derivatives; original files and generation history remain intact. The sharing card is a native SVG composition using the preserved full-body reference. It is labeled reference art and does not imply that the interactive model has passed likeness review.

Rebuild it with an existing authoring installation of `sharp`:

```sh
node scripts/build-brand-assets.mjs /absolute/path/to/sharp
node scripts/verify-presentation.mjs
```

No application dependency is added. See `records/presentation-package-2026-09-27.json` for exact inputs and outputs. `public/repository-social-preview.png` is the GitHub Settings social card; `public/og-image.png` is the web sharing card. The manifest, Apple icon, browser favicons, Windows tile, and Safari pinned-tab silhouette are updated together.

An existing OS-installed shortcut may retain its old cached icon until the operating system refreshes it or the user reinstalls that shortcut. Publishing the package does not prove every external cache has refreshed.

## Scope limits

This reconciliation covers GitHub and the two inspected Mac checkouts. It does not certify a Windows or Replit checkout that has not been inspected. Historical story and review snapshots stay immutable and are labeled separately from the live runtime.
