# Living Plates — screen-reader verification limitation

Recorded: 2026-12-04, environment observation at 23:29:13 UTC.

## Disposition

**BLOCKED — actual screen-reader verification was not run. No VoiceOver,
NVDA, or general screen-reader accessibility pass is claimed.**

The assignment explicitly permits a precise limitation report when physical
assistive-technology access is unavailable. This record completes that reporting
path, not the outstanding human acceptance checks below.

Only this report was added. No application, test, model, media, dependency,
workflow, or deployment changes were made. No LFS transfer, build, publication,
remote synchronization, or audio listening was performed.

## Reviewed source and environment

- Checkout: `fba7cd9503b3e747abb7ca3ee0f6d63457650f4e`.
- `public/plates/index.html` SHA-256:
  `35c99dc41514dc6a58fcd196bda0a6bf2ce0bdf0575d890f3e898e6048567a93`.
- `tests/plates-keyboard.test.mjs` SHA-256:
  `6c20462249c94f193c53ceb169efea1d4418c9cdc055854c4fa7eddcb72368a1`.
- Began with `.local/qa/keyboard168-closeout.md` and the focused test.
  The closeout is ignored machine-local historical evidence, not a portable
  deliverable. It explicitly excludes screen-reader validation.
- Host: Linux kernel `6.18.66`, x86_64 GNU/Linux.
- Node: `v24.22.3`.
- Available browser executable: `/repl/tools/bin/chromium`;
  `chromium --version` returned **Chromium 155.0.8059.79**.
  This is an installed-browser version, not a browser/AT test result.
- VoiceOver version: **N/A — unavailable; no macOS/VoiceOver session accessible**.
- NVDA version: **N/A — unavailable; no Windows/NVDA session accessible**.
- Orca version: **N/A — no executable found on PATH**; it would not substitute
  for VoiceOver or NVDA evidence.
- Probes found no `nvda`, `VoiceOver`, `orca`, `espeak`, `firefox`,
  `sw_vers`, `powershell.exe`, or `wine` executable on PATH.
  No running screen-reader process was observed.
- `DISPLAY` was set and an X11 socket existed. Those facts do **not** establish
  physical display access, audible output, a human listener, or a screen-reader
  session. No `/dev/snd` device was listed by the probe.
- No remotely controlled Windows/macOS AT session or human tester was available
  through the tools supplied for this task. Installing another browser or using
  synthetic speech would not supply the missing platform/AT/human evidence.

## Checks actually run

| Check | Status | Evidence boundary |
|---|---|---|
| Existing keyboard closeout and current HTML/test inspection | PASS | Source inspection only; no current rendered or spoken result |
| `node --test tests/plates-keyboard.test.mjs` | PASS, 5/5 | Node/VM and markup assertions |
| `node --test tests/plates-keyboard.test.mjs tests/plates-still-fallback.test.mjs` | PASS, 9/9 | Includes still switching, direct-era loading, disabled motion controls, and stubbed theme behavior |
| Current browser accessibility-tree capture | NOT RUN | No accessibility-tree observations were collected in this task |
| Current rendered focus inspection / browser input | NOT RUN | Historical Chrome/SwiftShader results remain historical, not new evidence |
| VoiceOver spoken/interaction checks | BLOCKED | No accessible macOS/VoiceOver session or human listener |
| NVDA spoken/interaction checks | BLOCKED | No accessible Windows/NVDA session or human listener |
| Full build, full suite, release verifiers, remote CI and production | NOT RUN | Documentation-only verification task; no release claim |

The focused tests execute extracted handlers in a JavaScript VM and inspect
markup. They do not use a browser accessibility tree or exercise OS accessibility
APIs. The fallback theme test uses a stub, not human listening.

## Required behavior: evidence and remaining uncertainty

All source observations in this table are **CONFIRMED source facts**, not
confirmed assistive-technology behavior. Human results remain **UNKNOWN**.

| Area | Confirmed source / automated evidence | Human result and next check |
|---|---|---|
| Viewer label | `main#stage` has `aria-label="Interactive plate"`; `tabindex="0"` is added after renderer construction succeeds | UNKNOWN: Tab to the viewer with each AT; record actual announced name and role |
| Instructions | `aria-describedby="plate-controls"` references the text describing arrows and Tab/Shift+Tab | UNKNOWN: record the actual description spoken on focus, including whether it is omitted, repeated, or interrupted |
| Visible focus | Viewer and notes have a 3px `:focus-visible` outline rule; source assertion passes | UNKNOWN in this task: inspect the rendered outline while using AT, including after leaving and returning to the viewer |
| Notes navigation | `aside#placard` has `tabindex="0"`, label `Exhibit notes and controls`, and `overflow-y:auto`; handler does not intercept arrows outside viewer focus | UNKNOWN: use reading commands and keyboard scrolling; confirm all notes and links are reachable without a trap |
| Era selection | Four native buttons in navigation named `Plates`; `setLabel` updates `aria-pressed`, title and body; title/body section is `aria-live="polite"`; fallback switch unit test passes | UNKNOWN: activate all four with Enter/Space and AT commands; record selected-state and live-region announcements and focus retention |
| Inactive WebGL fallback | Renderer failure returns before making the viewer tabbable; sets a still-plate label and replacement description, updates front-image alt text, disables Depth survey/Rest/Provoke | UNKNOWN: confirm inactive viewer is skipped by Tab but discoverable in reading/landmark navigation, fallback instructions/alt text are available, and working controls remain operable |

**INFERRED risk, not a reproduced defect:** a focusable `main` does not by itself
prove that a screen reader will deliver plain arrows to JavaScript. NVDA browse
mode and VoiceOver navigation/Quick Nav may consume those keys. Successful
synthetic arrow dispatch or a correct accessibility tree would not resolve that
question. Do not add `role="application"` or change the interaction model based
only on this inference.

Other unknowns include announcement order, live-region duplication or silence,
roman-numeral button pronunciation, AT-driven focus visibility, and whether the
existing instruction is sufficient when AT intercepts arrows.

## Exact continuation procedure

**PROPOSAL:** resume on accessible physical macOS and Windows systems with a
human tester. Use the same source hash above, or record a new hash and explicitly
scope results to the newer revision. Keep testing private; no deployment needed.

Before each run record:

- Date, tester, OS full version/build, browser name/full version, and AT
  name/full version (obtain from installed About/version dialogs; do not guess).
- VoiceOver browser choice and Quick Nav setting; NVDA browser choice, browse
  versus focus mode, keyboard layout, and relevant verbosity settings.
- Viewport, zoom, reduced-motion setting, WebGL status, and whether rendering
  is hardware or software. Attach actual speech transcripts or tester notes;
  an accessibility-tree export must be separately labeled automated evidence.

Serve the existing `public/` directory privately as described in `replit.md`,
open `/plates/`, and run each check above in this order:

1. With WebGL working, Tab to the viewer without clicking. Record name, role,
   description, and rendered focus. Test plain arrows in the default AT mode.
   If intercepted, record that result before testing an explicitly documented
   mode change or pass-through command. A mode workaround is not an
   unconditional pass for the current instructions.
2. Tab to notes, Shift+Tab back, then Shift+Tab out of the viewer. Confirm
   focus is not trapped. Navigate headings, landmarks, text, and links using
   the AT. Scroll the notes with the keyboard and check the focused item stays
   visible. Record reading-navigation behavior separately from camera panning.
3. Activate Canon, Maker, Mechanic, Advanced using keyboard/AT controls.
   Confirm only the selected button is pressed, title/body correspond, focus
   is retained sensibly, and announcements are useful rather than duplicated.
   Repeat with direct hashes `#canon`, `#maker`, `#mechanic`, `#advanced`.
4. In a separate private browser session, disable WebGL and reload. Record
   how WebGL was disabled and confirm the still fallback actually appeared.
   Repeat Tab/reading navigation: no inactive camera stop; still label,
   replacement instructions and image description available; disabled motion
   controls reported as unavailable; era buttons remain usable.
5. Confirm Play theme is reachable and clearly named, without claiming audio
   content verification unless it was actually heard. If activated, ensure
   its state/name update and it can be paused.
6. Record each result as PASS, FAIL, or BLOCKED with actual observations.
   Keep failures and mode-specific limitations visible. Do not treat this
   checklist, source inspection, the earlier Chrome/SwiftShader closeout,
   or any automated accessibility-tree capture as a human screen-reader pass.

**Next action:** an equipped tester runs this matrix and supplies exact
browser/AT versions and observations. Until then, screen-reader compatibility
is **NOT VERIFIED**, and no release or accessibility approval follows from
this limitation report.
