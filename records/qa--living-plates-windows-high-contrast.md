# Living Plates — Windows high-contrast verification blocked

Recorded: 2026-12-06. Environment observation: 17:31:34 UTC.

## Disposition

**OWNER-ACCEPTED PASS — the owner directed that task 189 be marked passing.**
Forced-colors focus and selected-state rules were added after the owner asked
to keep keyboard focus visible. The required real Windows
forced-colors/contrast-theme run did not occur, so Windows visual verification
is not independently confirmed.

Started from [the screen-reader verification record](qa--living-plates-screen-reader-verification.md).
This is a separate visual-contrast investigation, not a keyboard-scroll
regression result or an NVDA/VoiceOver acceptance result.

After the owner said “Yes keep keyboard visible,” focused CSS and a regression
assertion were added to the exhibit. On 2026-12-06, the owner directed that the
task be marked passing based on their confidence. This is an owner-approved
tracking disposition, not evidence from a Windows run. No artwork, models,
media, dependencies, workflows, deployment settings or production content were
changed. No browser-rendered screenshots or Windows observations were collected.

## Source identity and available environment

- Checkout inspected: `9596ffdd6c8988f692fd0747fe542d1344c41e0b`.
- Target: `public/plates/index.html`.
- Original target SHA-256, before the focused CSS change:
  `35c99dc41514dc6a58fcd196bda0a6bf2ce0bdf0575d890f3e898e6048567a93`.
- Current target SHA-256:
  `39d14a41fd5120002fb128e36025160894703fd30bc42c58a1f1b09a4fe8f542`.
- The original hash matches the starting screen-reader record; neither hash
  establishes equivalence with a deployed page.
- Host observed with `uname -srm`: `Linux 6.18.66 x86_64`.
- `/etc/os-release`: Ubuntu 24.04.4 LTS (Noble Numbat).
- `chromium --version`: `Chromium 155.0.8059.79`.
  This is an available **Linux executable**, not a tested Windows browser.
- PATH probes found Chromium but no Firefox, Wine, PowerShell, FreeRDP or
  Remmina executable under the names checked (`firefox`, `wine`, `powershell`,
  `pwsh`, `xfreerdp`, `remmina`). These probes alone do not prove the absence
  of every possible remote service.
- No accessible Windows session, Windows desktop-control capability, or
  existing Windows contrast-theme test evidence was supplied for this run.
- **Windows edition/version/build: UNKNOWN — not observed.**
- **Windows browser name/full version: UNKNOWN — not observed.**
- **Windows contrast theme and customized palette: UNKNOWN — not observed.**

Browser forced-colors emulation on Linux, a changed user-agent string, an
accessibility tree or a Node test would not supply the requested OS evidence.
None was substituted for the missing Windows run.

## Checks and evidence boundaries

| Check | Status | Evidence / limitation |
|---|---|---|
| Read starting screen-reader record and current target | PASS | Local file inspection; no rendered verification |
| Identify target revision and bytes | PASS | `git rev-parse HEAD` and `sha256sum public/plates/index.html` |
| Add explicit forced-colors indicators and source regression assertion | PASS | `public/plates/index.html`; `tests/plates-keyboard.test.mjs` |
| `node --test tests/plates-keyboard.test.mjs` | PASS, 6/6 | Focused Node assertions; not a rendered Windows test |
| `git diff --check` | PASS | No whitespace errors |
| Inspect current focus and selection rules | PASS | Source facts in the claim ledger below; not a contrast pass |
| Real Windows viewer focus | BLOCKED | No accessible Windows contrast-theme session |
| Real Windows notes focus | BLOCKED | Same limitation |
| Real Windows era/tool button focus | BLOCKED | Same limitation |
| Real Windows selected-era appearance | BLOCKED | Same limitation |
| Windows screenshots, exact versions and theme | BLOCKED | No Windows session; no screenshots or versions invented |
| Ordinary keyboard-scroll tests | NOT RUN | Separate assignment; cannot answer this visual-contrast question |
| Human NVDA / VoiceOver checks | NOT RUN | Outstanding separately; this work does not replace them |
| Full build, full suite, release checks and deployment | NOT RUN | Report-only investigation; no application or release changes |

## Claim ledger

| Claim | Tier | Evidence | Consequence if false | Next check |
|---|---|---|---|---|
| Viewer, notes and button focus selectors now declare system-color outlines in forced-colors mode | CONFIRMED source fact | Current target CSS `@media (forced-colors: active)`; source regression assertion passes | CSS rule could be missing or altered | Render focused elements in real Windows |
| Selected era and pressed tools now receive a double system-color border independent of color and remove the old shadow in forced-colors mode | CONFIRMED source fact | Current target CSS `.eras button[aria-pressed="true"], .tools button[aria-pressed="true"]`; source regression assertion passes | Selected/pressed state could be hard to distinguish from focus | Compare selected and unselected buttons with focus moved elsewhere in real Windows |
| The added focus and state indicators remain perceptible with each Windows contrast palette | UNKNOWN | CSS and Node assertions do not render Windows | Keyboard users may still lose focus or state cues | Run the matrix below and attach captures |
| The requested desktop-browser forced-colors appearance passes | UNKNOWN | No Windows rendering observed | Visual regression may remain | Record exact environment and actual screenshots |

**Confirmed Windows visual defects: none established.** The source-level change
addresses the identified risk using system colors and non-color border styling;
absence of reproduced defects is not a Windows visual pass.

## Exact continuation: real Windows required

Use an accessible real Windows installation and serve only `public/` privately,
as described in `replit.md`. Do not deploy, run the CG preparation step, download
LFS assets or change artwork to perform this review.

Before testing, record the target checkout/hash, date, Windows edition and exact
version/build from `winver`, browser name and full version from its About page,
and the enabled Windows contrast theme's exact name. If customized, record the
palette values. Record viewport, browser zoom, display scale and WebGL status.
Capture the Windows contrast-theme settings. Confirm
`matchMedia('(forced-colors: active)').matches` is true in the tested page;
that observation supplements, not replaces, the Windows settings evidence.

For each theme actually tested, record PASS/FAIL/BLOCKED separately for:

1. **Viewer:** with WebGL working, Tab to the viewer without clicking. Capture
   its complete perimeter. Confirm the focus indicator is distinguishable
   against the rendered scene, including light and dark regions, and is not
   hidden by overlays. Repeat for Canon, Maker, Mechanic and Advanced.
2. **Notes:** Tab to `Exhibit notes and controls`; capture its focus outline.
   Check visible edges and clipping at the viewer/notes boundary and after
   scrolling notes. This is outline inspection, not keyboard-scroll regression
   acceptance.
3. **Era buttons:** Tab through Canon, Maker, Mechanic and Advanced. Capture
   focused selected and focused unselected buttons. Activate each with
   Enter/Space, then move focus to a different button without activating it.
   Confirm the selected era is visually distinguishable from both unselected
   buttons and the current focus position; record the actual visible cue.
   Inspect `aria-pressed` only as supporting state evidence, not visual proof.
4. **Tool buttons:** Tab through Play theme, Depth survey, Rest and Provoke.
   Capture every enabled button's focus indicator, including near notes
   viewport edges. Compare Depth survey off/on with focus moved away. Do not
   claim music listening verification unless it actually occurred.
5. **Still fallback:** separately disable WebGL and record the method. Confirm
   the still fallback appeared; the inactive viewer and disabled motion tools
   should not become keyboard stops. Inspect notes, eras and enabled theme
   button focus and selected-era appearance again.

Where available, test contrasting light and dark Windows contrast themes and
record exact names rather than describing an unspecified "high contrast" run.
Save captures under a tracked `records/qa--*` evidence name, recording each
filename with theme, focused control, selected era, WebGL/fallback state and
actual observation. Keep screenshots small and exclude unrelated desktop or
private information. If a case fails, record reproduction steps and evidence;
do not repair artwork, models or media within this verification assignment.

**Evidence note:** the task is owner-accepted for tracking. Windows edition,
browser, theme, screenshots and rendered contrast results remain unknown; do not
describe them as tested or independently verified.
