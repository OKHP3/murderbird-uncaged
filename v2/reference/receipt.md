# W1 reference receipt

## Scope and preflight

- Assignment: reference lane only; explicit task assignment activates W1, superseding the records' older “W0 only activated” snapshot. No activation of other tasks is inferred.
- Branch checked: `replit/v2-look-first-20261129`; input commit `eff131b3f827a02327c752c91fcdc7b278e40f25`. Entry worktree was clean.
- Read the current execution plan, current goal/creative authority/First Choice closeout, worker brief, owner handoff, baseline ledger and repository guidance. Older plan, automatic elapsed-time activation and private later film are not authorities.
- Only `v2/reference/` was written. Original media, atelier, v1.1 runtime/public/source, attributes, global ledgers and configuration were not edited.
- Existing `.gitignore` and `.replitignore` both exclude `v2/reference/binaries/`; checked before downloads. No LFS command, upload, dependency installation, mode/billing change, worker dispatch, push, merge or publication.
- Budget: W1 ceiling $1.25 within provisional $2.81 daily pool; $2.50 closeout reserve preserved as a rule, **not a verified balance**. Latest owner report remains about $25 before subsequent work. Current headroom, billed cost and actual mode/share **UNKNOWN**. Plan requested Power; standing user preference says Free only. Executor made no mode selection or paid fallback request. No hard cap is claimed.

## Delivered contract

- [manifest.json](manifest.json): seven exact live originals with retrieval timestamps, bytes and SHA-256; four decoded-frame timestamps/hashes; two sheet hashes; source input commit and plan digest.
- [look-bible.md](look-bible.md): all six regions, source scope, three-era regional finishes and frame-pick rationale.
- [discrepancies.md](discrepancies.md): authority, projection, era and hidden-surface limitations for W2.
- [reference-pack.py](reference-pack.py): bounded acquisition/capture and offline identity/exclusion verification using existing Python, FFmpeg and ImageMagick; no new packages.
- Workspace-only review sheets: `binaries/capture-02/reference-sheet.jpg` and `binaries/capture-02/first-choice-sheet.jpg`. Native-resolution originals/frames remain under the same excluded binary leaf.

Downloads ran 2026-11-30 00:13 UTC (November 29 in Chicago), direct HTTP streams from exactly the seven supplied URLs. All seven matched supplied byte counts and SHA-256 on the first attempt. Total original payload: 13,730,979 bytes. No reference substitution, LFS hydration or additional film access.

Video probe: 8 seconds, 1280×720, 24 fps, 192 decoded frames. Selected zero-based frames 0, 48, 96, 144, with decoded PTS 0, 2, 4, 6 seconds. PNG hashes are recorded separately from the MP4 hash; they depend on the recorded decoder/output encoding and do not purport to be original encoded video-packet hashes.

## Attempts and commands

1. `python3 v2/reference/reference-pack.py acquire` — PASS, seven exact hashes/sizes. Writes once; fails on missing pins, redirects, download errors, mismatches or existing targets, without fallback.
2. First `capture` attempt — frame extraction and labeled tiles succeeded; montage failed because its default font was unavailable. No pin mismatch. Partial outputs are retained directly under `binaries/`, not promoted as delivered sheets.
3. One corrected `capture` attempt — explicit installed `DejaVu-Sans` montage font, outputs in fresh `binaries/capture-02/`. PASS: four frames and two sheets. No third capture attempt. No download was repeated.
4. `python3 v2/reference/reference-pack.py verify` — offline hashes/bytes/exclusion checks; see validation below.

To reproduce on a clean checkout with no local reference manifest/binaries, run `acquire` then `capture` using the retained script. On the delivered checkout run only `verify`: capture deliberately refuses to overwrite frozen evidence. No reference file may be silently replaced. Partial first-attempt tiles/frames are diagnostic leftovers, not reference inputs.

## Validation

| Check | Result / evidence |
|---|---|
| Seven live reference byte/hash pins | PASS; all `originals` entries agree with current plan and W0 asset ledger |
| Video identity, frame indices and decoded timestamps | PASS; ffprobe/FFmpeg, recorded in manifest |
| Four frame / two sheet bytes and SHA-256 | PASS; offline verifier |
| Git and deployment binary exclusions | PASS; verifier checks ignored paths and exact deployment exclusion |
| Visual inspection | PASS for readable sheets and intended content; six-image sheet, four-frame sheet, full canon/July/Maker inspected directly |
| JSON contract / Python syntax / Markdown local links / changed-path scope | PASS; parsed JSON/Python, resolved all local Markdown links, confirmed only five reference text/script/manifest deliverables; protected tracked diff empty |
| Negative verification cases | PASS; rejected altered original pin, July scope, frame timestamp, source-film hash and plan digest, using in-memory copies without modifying evidence |
| Application screenshot | BLOCKED; existing preview on port 5000 refused connection. No app/UI changed; no workflow/build was started because its preparation could write outside W1 scope |
| New W1-specific project-declared validator | NOT RUN; none was declared. Targeted retained verifier used instead |
| Root build/test/release suites | NOT RUN for this reference-only task; no runtime dependency or app/asset import changed. W7 owns complete build/byte-parity QA |
| Artistic likeness / physical calibration / full motion audit | NOT RUN / NOT ACCEPTED; not established by this task |

## Retention and coordinator next action

The manifest's `source_commit` is the immutable **input authority revision**, not a claim that it contains the new producer script. The coordinator must record the eventual merged producer-script commit separately when assembling its global binary inventory. Each original's provenance is the exact public URL plus pin; derivative provenance is that video hash, frame index/PTS and retained script/tool version.

Binary downloads and derived images are deliberately uncommitted and deployment-excluded. They exist only in this workspace; no verified off-machine backup or cross-fork binary transfer is claimed. Hash receipts alone cannot recover bytes. A different checkout must reacquire the exact public originals and regenerate derivatives, stopping if any pin is missing/mismatched. No new storage service was provisioned.

Coordinator: review this contract and receipts; carry actual mode/budget readings and producing source commit into your global records, then gate the separately activated comparison lane on successful offline verification. All planned next work is already covered by downstream tasks; no duplicate follow-ups proposed. **Likeness remains UNMET / NOT ACCEPTED.**
