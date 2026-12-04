# Candidate recovery status — December 4, 2026

## Final owner-directed custody disposition

**CLOSED as a custody check with original recovery BLOCKED. Original-candidate
browser QA NOT RUN. This is not a verification pass or candidate approval.**
The owner explicitly directed this written closeout, superseding the recovery
wait, upload requests and replacement-verification option in the earlier
investigation below. The three original producer identities remain the targets.

Authority and supporting records:

- Current owner instruction: no verified original file or accessible original
  location is available; conclude the custody check without another upload
  request, generation, LFS, push, deployment or candidate promotion.
- [Owner disposition in the ledger](../../records/v2-ledger.md#final-owner-directed-december-6-closeout--originals-lost).
- [Coordinator handoff](../../records/handoffs--replit-v2-look-first-2026-12-06.md#final-owner-disposition--supersedes-the-recovery-wait-below).
  Its December 6 filename denotes the closeout deadline, not this check's date.

The original models ZIP is recorded as **71,576,195 bytes**, SHA-256
`77d8bc56ccdbc8bbf4af153f34d1ee8b4a3c66d11f96051384dde374a4f1610e`.
That is a historical pin, not a newly measured retained file or proof of custody.
The ledger and handoff record the originals as lost.

**OWNER-REPORTED:** producer and verification receipts, Mac and Replit project
storage and private delivery copies were checked; no accessible original was
verified. Both recovered December 4 deliveries are separate rebuilds, and all
six GLBs differ from the original pins. This executor independently measured
the one locally available three-GLB set and archive entries documented below;
it does not claim independent inspection of the other host or second delivery.

Final results:

| Requirement | Final result |
|---|---|
| Recover exact original era binaries | **BLOCKED** — no verified retained original available |
| Verify recovered originals against original pins | **NOT RUN** — no original bytes; local replacement mismatch remains **FAIL** |
| Select or promote a candidate | **NOT REQUESTED / NOT DONE** under the revised custody-only scope |
| Build and browser-test original candidates | **NOT RUN**, including lighting, keyboard, reduced motion, failures and fallback |
| Named renderer/device and adequately sampled original-candidate timing | **NOT RUN** — no device or performance acceptance inferred |
| First Choice | **BASELINE ONLY**, not evidence for the missing original era candidates |
| Likeness | **NOT ACCEPTED** |
| Existing evidence and work | Preserved; original pins, failed checks and historical reports not rewritten |
| New generation, LFS, push, deployment or promotion | **NOT DONE** |

### Exactly what would reopen original verification

Both conditions are required:

1. A retained original models archive matching the historical ZIP size/hash
   above becomes accessible and its three extracted GLBs match **each original
   size and SHA-256 in the original-required table below**, or the three original
   GLBs themselves become accessible and independently match those pins.
   Hash lists, same-named files, scripts and rebuilt bytes are insufficient.
2. The owner explicitly reopens original-candidate verification. Before browser
   QA, the coordinator/viewer owner establishes the intended integration using
   those verified original identities; this custody closeout makes no selection.

Only then may original per-era builds and browser QA proceed under the reopened
scope, with a named renderer/device and adequately sampled timing. A separately
authorized rebuild-verification task would assess new identities; it would not
reopen or satisfy exact-original recovery.

No further recovery request or work is pending in this custody check.
Existing preservation/retention follow-ups already cover the next preventive
work; no overlapping follow-up was added.

Documentation validation: original sizes/hashes and original ZIP pin checked
against the preserved receipts and cited records; local links and documentation
diff checked. No runtime source changed. Application builds, browser tests and
screenshots were not run for this written disposition; missing original inputs
remain blocked, not converted into passes. No mode or billing change was made;
the active mode and billed use are not observable and are not claimed verified.

## Earlier investigation — retained as historical evidence

**Status: BLOCKED / task not complete.** Source: local Replit checkout at
`b5c0b11f64f4a039d88e6fe0ad595111b4fed7d3`.
No model was regenerated, downloaded, integrated, accepted or published in this
verification attempt. No contract, selector or historical verification receipt
was changed. This is not owner-review packaging or Living Plates verification.

## Objective and authority

Recover the exact retained three-era surface binaries covered by the December 1
verification, verify their sizes and SHA-256, obtain coordinator/viewer-owner
selection, then build and exercise each actual era. Required browser evidence
includes lighting, keyboard, reduced motion, failures, fallback, a named
renderer/device and adequately sampled timing. First Choice results cannot
satisfy candidate verification.

## Confirmed identity conflict

`checks.json` preserves the original three binary pins. Its contract identities
are corroborated by the contracts at `e70439d7414e163eb18c4347c44af7639bc93e4b`
and their contract-file hashes in `input-identities.json`.

| Era | Original required bytes | Original required SHA-256 |
|---|---:|---|
| Maker | 22,734,448 | `d10021ac39997e1ba2cdaef53ce7a77592f662a146418f79b94a0ea7aa17233d` |
| Mechanic | 25,686,272 | `5b877e896a62ad06a2a4bb7db5cfe601157f98bb3f8809cef5e04deb8c0643c7` |
| Advanced / builder | 25,889,168 | `b0fe078727c7a046c8e0f94bfd5a84ac31adf31038b199bc343f3412feba2b74` |

The three GLBs now present at
`v2/model/materials/outputs/surfaces-01-{maker,mechanic,builder}.glb`
were independently measured with `stat` and `sha256sum`:

| Era | Observed bytes | Observed SHA-256 | Against original |
|---|---:|---|---|
| Maker | 22,734,928 | `f5a219a66c4a6648a4f01589f3ed0503e13707ae19ed77ff2aade0163b93f36c` | FAIL |
| Mechanic | 25,686,752 | `109a7e00b4c04efeb8ece89a9b8f54ad056ed379053eb37078a0a7b0978fadf9` | FAIL |
| Advanced / builder | 25,889,648 | `d2d81b8a4afdf7d4ed203bc7bcb3d308506480f4aa15cc599d7e56732f503413` | FAIL |

**Confirmed:** each observed file is 480 bytes larger than its original pin.
All observed files match the *current* contracts. Commit
`c5121c92a022ac3ac5bda74c3d7ee16c9252dedc` changed the original contracts'
sizes and hashes while retaining their IDs and paths. A match against those
changed contracts is not proof of exact-original recovery. No conclusion about
visual or geometric equivalence follows from the size difference.

## Local recovery checks

| Check | Status | Evidence and limit |
|---|---|---|
| Read required report and receipts | PASS | `README.md`, `checks.json`, `input-identities.json` |
| Hash current raw GLBs | PASS for measurement; FAIL against originals | Table above |
| Inspect retained ZIP model entries | FAIL against originals | Python `zipfile` read/decompression and SHA-256 of each GLB entry in the three model-bearing ZIPs below; all entries match the replacement table |
| Search local files for original byte sizes | BLOCKED: no matches | Recursive regular-file scan of `v2/`, `attached_assets/`, `.local/archives/`, `.local/share/`, `.git/lfs/objects/` where present; no symlinks followed |
| Recover original binaries from producer commit | BLOCKED | `git ls-tree -r e70439d7 -- v2/model/materials/outputs` has no entries; ignored output bytes were not committed |
| Shared candidate integration | BLOCKED | `v2/compare/candidate.json` still selects `first-choice-baseline`; no coordinator/viewer-owner selection established |
| Per-era build and browser verification | NOT RUN | Original identities unavailable and selection unresolved; replacement runs would not satisfy this task |
| Renderer/device and sampled candidate timing | NOT RUN | No candidate browser run; no hardware/device claim |

Inspected model-bearing archives, relative to `v2/model/materials/outputs/`:

- `three-era-material-assets.zip`
- `three-era-models.zip`
- `rebuild-transfer-JncopS/three-era-models.zip`

The two `three-era-maps-and-review.zip` copies were also inspected and contain
no GLB entries. ZIP entries were read without extracting or modifying models.
No LFS download, Git fetch, producer-script execution or regeneration occurred.
Search results establish absence only in the scanned local locations, not loss
on every host, storage service or former producer workspace.

## Consequential claims and remaining uncertainty

| Claim | Tier | Evidence | Consequence if false | Next check |
|---|---|---|---|---|
| Available GLBs are not exact-original bytes | CONFIRMED | Measured sizes and hashes differ from preserved original pins | Wrong inputs could be certified | Hash any newly supplied files against the original table |
| Current contracts were changed to different identities | CONFIRMED | Contract diff at `c5121c92` | False recovery claim | Preserve original receipts when assessing a new delivery |
| An exact original exists outside scanned storage | UNKNOWN | No external producer copy inspected | Recovery may remain impossible | Producer/coordinator supplies retained originals or their accessible location |
| Replacements are acceptable verification targets | UNKNOWN | No scope-change or viewer-owner selection supplied to this task | Unauthorized substitution | Explicit coordinator/owner direction naming replacement identities |

## Resume action

Producer/coordinator: provide the three exact retained GLBs matching the
original table, or their accessible retained source location. Do not regenerate
them or download LFS to fill this gap. The coordinator/viewer owner must then
establish the selected candidate integration before candidate browser testing.

If originals cannot be supplied, the owner/coordinator must explicitly revise
the task to verify the replacement identities as a new delivery, preserving
the original recovery failure. This report does not authorize that change.
Do not rename replacement bytes as recovered originals.

After the identity and selection gates are resolved, use the existing isolated
build with each explicit era contract, exercise lighting, keyboard, reduced
motion, model-loading failure/retry and WebGL fallback, and record the actual
renderer/device plus adequately sampled load/frame observations. Preserve
warnings and keep likeness NOT ACCEPTED. Do not publish.

Only this report and its README pointer were authored in this attempt.
No application behavior changed; runtime tests and screenshots were not run
because they would exercise different inputs. Existing historical browser
results remain limited to First Choice.
