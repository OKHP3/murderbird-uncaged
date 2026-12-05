---
name: Mobile CDP testing
description: Avoid stale touch coordinates when automating phone-sized browser checks.
---

When driving a phone-emulated page with Chromium DevTools Protocol, touch events use viewport coordinates. This app enables smooth scrolling, so a normal `scrollIntoView()` can return before the viewport has settled and an immediate rectangle measurement can still be offscreen. Use `scrollIntoView({ block: "center", behavior: "instant" })`, then measure the control and dispatch touch at that viewport position.

**Why:** A touch test initially missed the native media control because it used coordinates captured before smooth scrolling finished.

**How to apply:** For automated phone-sized checks of native video/audio controls or page buttons, force an instant scroll before sampling `getBoundingClientRect()` and sending CDP touch input.

Native keyboard-scroll checks need an independent scrollable control, paired key-down/key-up events and complete native/Windows key codes. Do not treat an uncancelled event, a `ScrollableArea::UserScroll` trace event, or a programmatic scroll as proof that a native arrow scrolled; require measured positive `scrollTop` and corroborating scroll-offset evidence.

**Why:** Earlier browser automation dispatched unhandled arrows without moving either the exhibit notes or a minimal native control. One fresh run verified actual scrolling, but later same-browser comparisons produced both zero and positive scroll with identical source and viewport. The cause is unresolved; one successful rerun is not proof of a portable fix.

**How to apply:** Require measured native scroll displacement in the actual page as well as a passing control. A passing control alone does not clear a zero-scroll app result; keep the discrepancy explicit rather than relaxing the assertion or changing app behavior merely to satisfy automation.

When a local QA server changes its asset source under the same URL, disable or clear the browser cache before testing binary playback.

**Why:** A cached LFS-pointer response was revalidated against an already-hydrated local audio file, producing a false playback failure.

**How to apply:** Use a fresh profile or disabled cache when swapping QA roots, and verify the actual served bytes before modifying playback code.