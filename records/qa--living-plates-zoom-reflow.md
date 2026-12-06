# Living Plates — enlarged text and page-zoom verification

## Disposition and scope

**Verification report, not an accessibility approval or a repair.**
Native Chromium page zoom was exercised at **200% and 400%**, with a 100%
comparison. Findings apply only to the source and environment identified below.
One confirmed content-loss issue prevents an unconditional pass: an explanatory
paragraph available at 100% is hidden at both enlarged settings.

No application code, models, media, dependencies, release files or deployment
were changed. Testing used the existing ordinary-Git `public/plates/` assets;
no LFS transfer, audio playback, production request or external-link navigation
was needed. QA screenshots are evidence, not new creative assets.

The preview temporarily served only `public/` to avoid full-exhibit preparation.
Its original `npm run dev -- --host 0.0.0.0 --port 5000` command and stopped
state were restored afterward. The workflow tool moved the metadata block in
`.replit`; parsed before/after TOML is identical, so this is ordering only.

This is distinct from
[the screen-reader limitation report](qa--living-plates-screen-reader-verification.md)
and from `scripts/check-plates-keyboard-browser.mjs`'s fixed-viewport keyboard
checks. Neither of those proves browser zoom, text-only enlargement or low-vision
readability. Conversely, the results here do not resolve screen-reader speech,
AT arrow-key interception, physical-device operation, contrast themes, or the
separate keyboard-scroll regression work.

## Source and environment

- Date: **2026-12-06 UTC**; capture timestamps are in the accompanying receipt.
- Checkout: `ffcf96ac279209656bd4671e144cbde63ecacd07`.
- `public/plates/index.html` SHA-256:
  `39d14a41fd5120002fb128e36025160894703fd30bc42c58a1f1b09a4fe8f542`.
  This differs from the older screen-reader record; that record's test results
  are not silently attributed to this revision.
- Browser executable: `/repl/tools/bin/chromium`;
  **Chromium 155.0.8059.79** (`Browser.getVersion`: `Chrome/155.0.8059.79`,
  protocol `1.3`, V8 `15.5.35.23`,
  revision `@a49e2e3d4addfd84e765b52afe230bedb81096db`).
- Observed OS userspace, from `/etc/os-release`:
  **Ubuntu 24.04.4 LTS (Noble Numbat)**. Kernel: **Linux 6.18.66**, x86_64.
  These are observed runtime values, not an inferred workstation OS.
- Headed browser in a virtual X11 display, not a physical low-vision user
  session. X11 root: 800 × 600; isolated browser outer window: 1280 × 1024.
  The window extends beyond that virtual root. CDP captured the full browser
  content surface, **1272 × 877 device pixels**, without resizing the image.
- Device pixel ratio at 100%: **1**. No OS magnifier or display scaling was
  applied. Browser fonts loaded IBM Plex Sans, IBM Plex Mono and Saira Extra
  Condensed; unused font subsets remaining `unloaded` are not missing fonts.
- Working-renderer session: ANGLE/SwiftShader software WebGL, explicitly enabled
  with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`.
  All four scene readiness checks returned true. This is not hardware-GPU
  performance or perceptual likeness verification.
- A separate renderer-failure session returned `null` only for WebGL canvas
  context requests before page scripts ran; the resulting still fallback was
  checked at both enlarged settings.
- No Firefox executable was available on PATH. No browser was downloaded or
  installed. No macOS, Windows, Safari, VoiceOver or NVDA session was used.

## Method and measurements

Actual browser shortcuts were sent to the focused Chromium window through X11
(`xdotool`), not dispatched as page JavaScript keyboard events. Each setting
started with `Ctrl+0`; five `Ctrl+plus` presses selected 200%, eight selected
400%. Escape dismissed the zoom notification before capture. No CSS `zoom`,
transforms, pinch-scale emulation or viewport/device-metrics override was used.

| Page zoom | Layout viewport, CSS px | Device pixel ratio | Visual viewport scale | Responsive layout |
|---|---:|---:|---:|---|
| 100% | 1272 × 877 | 1 | 1 | Side-by-side plate and notes |
| 200% | 636 × 438 | 2 | 1 | Plate above independently scrolling notes |
| 400% | 318 × 219 | 4 | 1 | Same stacked layout |

The browser reports integer `innerHeight`; fractional layout dimensions are
preserved in the receipt. The 400% width is **318**, not a claimed exact
320-CSS-pixel fixture. This slightly narrower case is not a complete WCAG audit.

The first sweep activated Canon, Maker, Mechanic and Advanced with native
Tab/Enter at every zoom. Each retained focus, set exactly one `aria-pressed`
button, updated its label and reached the expected ready state. Tab then visited
the four tool buttons and four links without activating audio or navigation.
Rectangles and computed styles were sampled, not just markup.

Supplemental captures explicitly reloaded the document and reset the notes to
the top; the first sweep's top captures could inherit a prior scroll position
and are **not** used as top-of-notes evidence. Native Tab/Shift+Tab exercised
the viewer and notes focus indicators, forward links and reverse exit.
Native wheel input over the notes exposed their bottom instructions and rights
text. A paragraph taller than the notes panel was inspected through scrolling,
not required to fit in one screenshot.

The receipt excludes preliminary fallback-injection samples whose state checks
showed WebGL was still active. Only the later session asserting fallback
`display: grid` and camera `tabIndex: -1` supplies fallback evidence. The
font-preference comparison likewise asserts 100% on the Plates origin itself:
resetting zoom on Chromium's settings page does not reset the exhibit's
origin-specific zoom.

Screenshots were captured from Chromium's content surface as PNG, then encoded
as same-dimension JPEG for this small, portable evidence packet. There was no
cropping, compositing, resizing or content editing. The receipt records image
hashes, dimensions and the relevant captured measurements.

## Findings

### FAIL — explanatory notes disappear at both enlarged settings

**CONFIRMED rendered and source fact.** The paragraph beginning “Each era
answers the only way it can” is displayed at 100% and has `display: none` at
200% and 400%. It contains the depth/layer explanation and the synthesized-song,
visitor-started playback explanation. Scrolling cannot recover it.

The responsive rule `@media (max-aspect-ratio: 1/1), (max-width: 760px)` hides
`.method`, then restores only `#plate-controls` and `.method.rights`. Actual
page zoom enters that rule. This is content loss, not ordinary below-the-fold
content, and not a keyboard-scrolling failure.

See the [100% bottom notes](qa--plates-zoom-100-instructions.jpg) compared with
the [200% bottom notes](qa--plates-zoom-200-instructions.jpg) and
[400% bottom notes](qa--plates-zoom-400-instructions.jpg).

**PROPOSAL:** a separately scoped fix should preserve that explanatory
paragraph in the zoomed layout and recheck both enlarged settings. No repair
or design change was included in this verification assignment.

### PASS, bounded — era selection and horizontal reflow

At 200% and 400%, all four era labels remained readable and separately
operable. Tab/Enter selected each era; corresponding title, descriptive body
and pressed state updated without moving focus away from the activated button.
No horizontal document overflow or horizontally clipped era text was observed
in these cases. Titles and body paragraphs wrapped without observed overlap
with the specification or controls. The notes require vertical scrolling.

See [200% top](qa--plates-zoom-200-top.jpg),
[400% top](qa--plates-zoom-400-top.jpg),
[200% Advanced focused](qa--plates-zoom-200-era-focus.jpg) and
[400% Advanced focused](qa--plates-zoom-400-era-focus.jpg).

**CONFIRMED qualification:** the responsive rules reduce body text from 15 to
14 CSS px and headings from 46 to 32 CSS px. The result is visibly enlarged,
but “200% browser zoom” does not mean every text style doubled relative to
its desktop size. No independent text-resize conformance claim follows.

### PASS/WARN, bounded — instructions, links and focus

The camera/Tab instructions and creator/rights note remain displayed and can
be exposed by scrolling at both enlarged settings. The retained notes text
was readable in the inspected captures; scrolling was necessary to read long
paragraphs. Tool labels wrapped where needed rather than overlapping.
The [complete 400% instruction view](qa--plates-zoom-400-instructions-full.jpg)
shows the full instruction paragraph after scrolling back slightly from the
bottom; the bottom capture alone begins partway through that paragraph.

The viewer and notes containers had visible inset focus outlines when reached
with native Tab/Shift+Tab. Era/tool buttons had visible green outlines. All four
links were reachable by Tab; their text remained visible, and focus used the
existing green underline rather than an outline. This assesses ordinary theme
visibility only, not contrast-theme adequacy or contrast ratios.

The first sweep at 400% measured the first link's rectangle extending about
**0.10 CSS px** below the viewport edge during a Tab-scroll sample. Treat this
as a **WARN**, not evidence that every focused decoration is wholly unclipped.
The supplemental settled screenshot and receipt retain the first-link state;
no unreadable glyph or wholly obscured focused control was observed. This does
not establish cross-platform focus-indicator compliance.

See [400% viewer focus](qa--plates-zoom-400-stage-focus.jpg),
[400% notes focus](qa--plates-zoom-400-notes-focus.jpg),
[400% first-link focus](qa--plates-zoom-400-first-link.jpg) and
[400% final-link focus](qa--plates-zoom-400-origin-focus.jpg).

The first sweep also sampled two Down presses on the focused notes container:
100% stayed at scrollTop 0 despite overflow; 200% moved to 20 and 400% to 10.
This report **does not turn those samples into a native-arrow-scroll pass**,
diagnose their cause, or replace the separate keyboard-scroll investigation.
Notes reachability here additionally rests on actual wheel scrolling, Tab
scrolling and visual bottom-of-panel captures.

### PASS, bounded — still fallback at enlarged settings

The forced-failure session displayed the still-plate explanation and the
replacement instructions. Canon, Maker, Mechanic and Advanced remained
selectable, with only one pressed button. The inactive camera remained outside
the Tab order (`tabIndex: -1`); disabled motion controls were skipped, while
theme and links remained reachable. Scrolling exposed the fallback instructions
and rights note without an observed text overlap. No theme playback was started.

See [400% fallback top](qa--plates-zoom-400-fallback-top.jpg) and
[400% fallback instructions](qa--plates-zoom-400-fallback-instructions.jpg),
with a [complete instruction view](qa--plates-zoom-400-fallback-instructions-full.jpg).
This does not verify image alt text or instructions spoken by a screen reader.

### NOT SUPPORTED / supplemental observation — text-only enlargement

Chromium has no Firefox-style “Zoom Text Only” mode. Native text-only zoom at
200% and 400% was therefore **NOT RUN**, not passed through viewport resizing
or CSS font injection.

A separate native browser font-preference check is recorded in the receipt:
the default font size was changed from 16 to 32 in Chromium's own settings and
the page was reopened at 100% page zoom. The root default became 32px, but
explicitly pixel-sized exhibit labels and instructions did not enlarge.
At the confirmed 100% setting, body text stayed 15px, the title 46px, era
labels 11px and instructions 12px. See the
[native font-preference capture](qa--plates-zoom-font-preference-32.jpg).
This preference check is **not** a substitute for true text-only zoom and does
not establish failure of a browser-zoom accessibility criterion.

**UNKNOWN:** Firefox/Safari text-only enlargement, user stylesheets, minimum
font-size behavior and physical low-vision user experience. An equipped
text-only-zoom browser should run a separate 200%/400% check, with its exact OS
and browser version recorded; do not carry this Chromium result across browsers.

## Validation and evidence boundaries

| Check | Status | Evidence / limit |
|---|---|---|
| Native Chromium page zoom, 200% and 400% | PASS | Native shortcuts, DPR/layout measurements and screenshots |
| All notes preserved when enlarged | FAIL | Explanatory paragraph becomes `display:none` |
| Era selection, wrapped labels/body, horizontal reflow | PASS, bounded | Four eras at both zooms, readiness/pressed state and rendered inspection |
| Notes instructions/rights reachable by scrolling | PASS, bounded | Native wheel bottom-of-notes captures |
| Focus visibility | PASS/WARN | Visible sampled indicators; fractional first-link clipping warning retained |
| Still fallback, enlarged instructions and era selection | PASS, bounded | Explicit context-failure session, 200% and 400% |
| True text-only zoom | NOT RUN / unsupported here | Chromium font preference is separately labeled supplemental evidence |
| `node --test tests/plates-keyboard.test.mjs tests/plates-still-fallback.test.mjs` | PASS, 10/10 | Existing Node/VM source/handler checks, **not** zoom or screen-reader evidence |
| Evidence integrity and scope | PASS | Report links resolve; 16 screenshot hashes/dimensions and source hash match; receipt state assertions pass; no app/media/test/script diff |
| Original preview configuration restored | PASS | Parsed original/current TOML equality; only metadata ordering differs |
| Full app build, full suite, hardware GPU, human low-vision testing, screen readers, production | NOT RUN | No app/release change or corresponding environment; no general approval |

The portable numeric and screenshot inventory is
[`qa--living-plates-zoom-receipt.json`](qa--living-plates-zoom-receipt.json).
Only the report, receipt and listed small screenshots form the deliverable;
machine-local browser profiles, CDP endpoints and scratch PNGs are not required
to interpret it and are not retained as handoff evidence.

**Next action:** review the confirmed hidden-notes finding, scope a focused
responsive-layout repair if desired, and obtain a separate true text-only-zoom
browser check. Neither merging this evidence nor a passing unit test accepts
the exhibit's overall accessibility or authorizes publication.
