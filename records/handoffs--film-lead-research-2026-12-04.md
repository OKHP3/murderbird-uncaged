# Film lead research and verification notes

December 4, 2026. These notes preserve two proposals from the December 1 review of the SVG and 3D Design demonstration, the Living Plates keyboard findings, and the relationship between the public story and technical brief. The private production register holds the film, review links and shot-specific notes.

## Character and motion review proposals

1. Compare the same view of an approved character reference and the Checkpoint 10 head. Trace the brow, hooked upper beak, lower jaw and back of the head as separate editable SVG curves. Align the images using a consistent scale and camera angle. Overlay the two outlines in different colors, then toggle them at phone size. A gap that appears only after changing angles needs a better-matched view. This would make the head-outline drift in the [owner's build decision](../v2/model/blockout/owner-build-approval.md) visible alongside the [existing measurement script](../v2/model/blockout/measure-primary-10.mjs).
2. For a mechanical insert, compare three frames from one locked camera showing the open position, first contact and settled load. At phone size, check whether the moving part and contact point can be identified in the middle frame. Use the last frame to match the next shot. In a future 3D review, reopen the exported model and inspect a second angle before drawing conclusions about the geometry.

Both are proposed review methods. The December 1 discussion produced a written assessment only. The original demonstration, its examples and the plugin are available from their publisher. [OpenAI Developers video and transcript](https://www.linkedin.com/posts/never-made-an-svg-or-opened-blender-craig-ugcPost-7533674196342775809-ih4c/) · [Illustrated guide](https://learn.chatgpt.com/guides/svg-3d-design) · [SVG & 3D Design plugin](https://chatgpt.com/plugins/Plugin_13c5903473e081919917a1070fad1dd1?open_in_app).

## Living Plates

[PR 110](https://github.com/OKHP3/murderbird-uncaged/pull/110) archived the scope in the shared goal, release guide and Replit instructions. The [two-file restoration](https://github.com/OKHP3/murderbird-uncaged/commit/cb82e0ff2eb07aceedd72bcc4cfaaaafc7aada9a) recovered the reviewed [viewer](../public/plates/index.html) and [regression test](../tests/plates-keyboard.test.mjs). Replit and [GitHub validation](https://github.com/OKHP3/murderbird-uncaged/actions/runs/46584242464) each passed 74 tests at the December 1 checkpoint. Replit Chromium passed eight browser cases across four viewport sizes with WebGL enabled or unavailable. Notes scrolled 80 CSS pixels in each case.

A separate check made the first plate image return HTTP 404 while WebGL was working. The page showed a load error, but the empty viewer still took keyboard focus and the still fallback stayed hidden. A physical-phone test remains open. The two November 29 Replit prompts are historical, and the restored change already exists on main.

## Public story and technical brief

On December 4 the live [story](https://overkillhill.com/writings/murderbird/) and [technical brief](https://overkillhill.com/projects/murderbird-uncaged/) matched the published HTML at [website revision 609bcc7](https://github.com/OKHP3/overkill-hill/commit/609bcc70805d2ba4086b68063b74bbfdb040b688). All 77 narrative paragraphs matched the project's [preserved story snapshot](story--published-index.html) after whitespace and Unicode normalization. All 22 project-specific links and media URLs that were checked returned HTTP 200.

The story calls the third-era character the Builder. The brief calls that era Advanced and explains the relationship. The final public exhibit is v1.1 with the V37 model, Living Plates and the visitor-started synthesized performance of Iron Verdict. The [December 4 website correction](https://github.com/OKHP3/overkill-hill/pull/274) brought the brief up to date. The [v2 candidate merge](https://github.com/OKHP3/murderbird-uncaged/pull/112) preserves development work. Only the owner can approve the final likeness or a release. See the [consolidated handoff](handoffs--thread-consolidation-2026-12-01.md) and [current goal](../goal.md).
