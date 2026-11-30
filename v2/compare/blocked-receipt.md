# W2 preflight — BLOCKED, not complete

**Historical preflight, superseded after the owner's explicit request
to continue.** Seven original pins were reacquired into this lane's excluded
`outputs/inputs/`, without writing the reference lane. The comparison page and
capture scripts now exist; see `README.md` for current operation and validation.
The original W1 frame/sheet derivatives remain unnecessary for this harness,
which uses only the seven original pins. The owner subsequently approved isolated
Playwright tooling; capture and reload verification passed. See `receipt.md`.
No statement below should be read as current implementation status.

## Scope and stop

Task 171 was explicitly assigned. Input revision:
`69a4aa3283aa5a35fc18e0e2a7315df25172a668`.
The reference contract was read, but its mandatory offline verification failed.
The execution plan and reference handoff require stopping on unavailable
required inputs. No implementation attempt or camera registration began.

Only this receipt was added, within the comparison lane. No model, reference,
viewer, v1.1, package, configuration, shared ledger or publication changes.
No downloads, installations, LFS operations, worker dispatch or mode changes.
The standing Free-only preference was followed without a paid fallback.
Actual selected mode, billed use and remaining budget are unknown.

## Checks and evidence

| Check | Status | Observation |
|---|---|---|
| Reference JSON contract | PASS | `v2/reference/manifest.json`, schema version 1, six regions and three era keys are present |
| Required reference verifier | BLOCKED | `python3 v2/reference/reference-pack.py verify` raises `FileNotFoundError` for `v2/reference/binaries/locked-canon.jpg` |
| Manifest binary inventory | BLOCKED | All seven originals, four decoded frames and two sheets are absent in this fork |
| Existing baseline GLB | PASS | `atelier/delivery/first-choice.glb`: 54,411,132 bytes; SHA-256 `88ff5f671a7359c04177b77c3dc01630491189f58d24e6bc0d85d7ed98ccd12e`, matching its `publication` entry in `atelier/delivery/study-manifest.json` |
| Existing renderer | PASS | Node 24.22.3; installed Three.js 0.186.1 |
| Playwright module resolution | BLOCKED | Node cannot resolve `playwright`, `@playwright/test` or `playwright-core` from this project |
| Browser executable | PASS | `/repl/tools/bin/chromium` exists; presence alone does not establish Playwright availability or WebGL rendering |
| Application workflow | NOT RUN | Existing `Start application` is not started; unchanged application was not launched |
| Browser render / screenshots / repeatability | NOT RUN | Stopped before implementation; no visual or software-render success claimed |
| Root build and release verification | NOT RUN | No runtime change; whole-project parity belongs to downstream QA |

The W1 receipt describes workspace-only binaries with no verified cross-fork
transfer. Their absence here does not contradict its producer-side verification.
Other repository images are not substitutes, even if visually similar.

## Required unblock

1. The coordinator/reference owner must restore the exact manifest-pinned
   originals and derivatives into this fork, without changing the reference
   contract. Reacquisition must use the seven exact URLs and pins; regenerated
   derivative bytes must pass the existing verifier. This task owns neither
   `v2/reference/` nor a revised reference manifest.
2. Provide an existing Playwright module path, or explicitly approve adding
   Playwright tooling before installation. Chromium alone is insufficient for
   the requested Playwright capture scripts. No dependency was added.
3. Rerun the reference verifier successfully before resuming W2. Then register
   the approximate reference-derived cameras and masks, implement the narrow
   allowlisted comparison server/page and capture scripts, demonstrate an
   unchanged baseline, and freeze the loading/camera/evidence contract.

No camera/mask/loading contract, comparison page, sheets, close-ups, CSV or
reproducibility evidence is delivered by this receipt. Forms and viewer lanes
must not treat this task as having passed their dependency gate.
Software-render limitations remain unmeasured here; future SwiftShader evidence
must be labeled as software rendering and must not imply hardware performance.
Scores must never claim owner acceptance. **Likeness remains NOT ACCEPTED.**

Follow-up guidance was read. No duplicate follow-ups were proposed: existing
downstream forms, surfaces, viewer, QA and packaging tasks cover the planned
next steps. This preflight blocker belongs to the current task, not a new task.
