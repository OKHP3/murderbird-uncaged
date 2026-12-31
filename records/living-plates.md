# Living Plates

Added November 14, 2026 by owner direction, after the v1.0 closeout. Record: [records/living-plates-2026-11-14.json](living-plates-2026-11-14.json).

## What it is

`public/plates/` presents four pinned reference images as look-around plates: Candidate 03 and the Maker, Mechanic and Advanced era scenes. A visitor drags to shift the viewpoint about five degrees each way and the background slides behind the bird. A depth survey view draws the estimated depth as contour lines. Iron Verdict plays only when the visitor starts it.

A tap on the plate, or the Provoke button, gets an answer in the manner of the era on show. The Maker's bird clacks once, as if a lever were pulled from outside. The Mechanic's bird slips three notches of its spring. The Advanced bird and the Candidate 03 plate strike toward the visitor and the optic flares. The plate has no rig, so each answer is a camera move toward the head plus a short synthesized sound made in the browser at the moment of the tap. Visitors who ask for reduced motion get the status line, the flare and the sound without the camera move.

At rest each plate is its reference image. Nothing was modeled. One monocular depth estimate per image lifts it into a front layer and a back layer.

## What it is not

- It is not a 3D model. There is no orbit, no walk and no disassembly. The V37 exhibit keeps those.
- The provoke reaction does not move the bird. No jaw opens and no limb swings; the camera moves and the optic glow changes.
- It does not change the closeout status. Whole-bird likeness of the V37 and CG **models** stays **UNMET** and parked. The plates sidestep that question by showing the reference art itself.
- Background revealed behind a moving edge is mirrored from nearby texture. It is plausible, not recovered.
- The first plate uses Candidate 03, the higher-resolution sibling of the locked September 22 composite. The locked composite still controls full-bird canon.

## Files

| Path | Purpose |
|---|---|
| `public/plates/index.html` | The page. Self-contained; no build step. |
| `public/plates/img/*-front.webp` | Reference pixels. Alpha is zero only on the far side of occlusion edges. |
| `public/plates/img/*-back.webp` | Same image with foreground rims replaced by mirrored background. |
| `public/plates/img/*-depth.png` | 16-bit disparity packed in red (high byte) and green (low byte). Left half front, right half back. |
| `public/plates/vendor/three.min.js` | three.js r128, MIT, vendored so the page makes no script request to another host. |
| `scripts/build-living-plates.py` | Offline authoring tool that rebuilds the layers from the pinned images. Not part of the build or CI. |
| `scripts/assemble-plates-overlay.mjs`, `.github/workflows/publish-plates-overlay.yml` | Overlay publication, below. |

The plate images sit under `public/` and outside the Git LFS patterns, so they are ordinary Git blobs of about 2.8 MB in total. They add nothing to LFS storage or bandwidth.

## Publication and verification

The plates ship with a full Pages build because they are tracked under `public/`. An owner-approved [manual overlay](../.github/workflows/publish-plates-overlay.yml) can also deliver them using the published base without fetching Git LFS. The [release guide](release-source-of-truth.md) describes both workflows, their distinct inputs and how to verify the deployed revision.

The [overlay assembler](../scripts/assemble-plates-overlay.mjs) verifies the base against `release.json`, applies the allowed changes and writes `plates/overlay.json`. On November 29 the live manifest listed six patched base files: `index.html`, `folio.html`, `sitemap.xml`, `cg.html` and the built exhibit and CG JavaScript files. The first three carry navigation changes. The overlay also carries the v1.1 copy corrections. A full build of `main` already has all of these, so an overlay on one replaces only the files under `plates/` and lists no patched base files. Use the manifest's per-file hashes to verify what visitors receive.

## Testing a newer renderer

Root npm update PRs also exercise a temporary Living Plates candidate using the version of Three.js in their lockfile. The candidate uses local ES modules and requires WebGL 2 for motion. If WebGL 2 or the module is unavailable, visitors can still switch between the reference images. The existing v1.1 plate page and its r128 file remain the inputs to the manual publication workflow.

Run the candidate from a clean checkout with the root dependencies and a Chromium executable available.

```sh
npm ci --ignore-scripts
candidate=$(node scripts/stage-plates-renderer.mjs)
node scripts/check-plates-keyboard-browser.mjs --renderer-check --public-dir="$candidate"
```

The staging script copies the existing plate images and writes the upstream distribution modules and MIT license into a new temporary directory. Its `renderer.json` records the npm source, locked tarball integrity and SHA-256 of each vendor file. The [candidate workflow](../.github/workflows/plates-renderer.yml) tests drawing all four images and the depth survey, pointer and keyboard input, and still mode after module or WebGL failure. The candidate directory omits exhibit audio. A decision to replace the final exhibit renderer needs its own publication approval.

## Rebuilding the layers

```sh
pip install numpy pillow opencv-python-headless scipy onnxruntime huggingface_hub
python3 scripts/build-living-plates.py
```

The reference images must be hydrated from Git LFS first. Depth inference is not guaranteed bit-identical across machines, so rebuilt layers can differ slightly from the committed ones; update the provenance record if they are replaced.

## Original authoring checks

Checked in headless Chromium with software rendering at phone and desktop sizes: all four plates, era switching, the depth survey, capture mode and the provoke reaction on each plate, with no script errors. Frame rate on real hardware was not measured, and the reaction sounds were not auditioned on real hardware. The Node test suite gives the same result before and after this change on an LFS-pointer checkout: 141 pass and 9 fail, the 9 needing hydrated model payloads. The CI asset plan is unchanged at 499 objects. `npm run build` and the publication verifiers were not run, because the authoring environment held LFS pointers only. No existing build input, verifier or test was modified; tracked files under `public/` are admitted by `scripts/verify-publication.mjs` as they are.
