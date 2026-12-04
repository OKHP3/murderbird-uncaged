# Owner-approved root preservation resolution

## Decision and authority

**Approved contract: PASS. Literal byte parity: FAIL.**
These are different claims; neither replaces the other.

The owner answered the preservation-contract approval form:

| Independent boundary | Owner's explicit selection | Implementation |
|---|---|---|
| Vite | “Restore 8.3.8 (recommended)” | Restored both root dependency files exactly to the audited canonical commit |
| Living Plates | “Retain fix (recommended)” | Retained the existing keyboard/accessibility fix without editing it |
| Release metadata | “Allow truthful metadata (recommended)” | Kept the existing manifest generator unchanged; recorded real revision, dirty state and output inventory |

No additional comments or exceptions were supplied.
The full proposed contract presented before approval required every other
emitted path and byte to match canonical, retained the original literal failure,
and forbade hidden normalization. The machine-readable approved boundaries and
file responsibilities are in [preservation-contract.json](preservation-contract.json).
Approval is for preservation exceptions only, not artistic or release acceptance.

## Root ownership and changes

- **Dependency/integration owner:** coordinator applied the specifically approved
  restoration of `package.json` and `package-lock.json`. Both match canonical
  `ff6262f692d6ef6ab32e75af3b11f562e948b7bd` byte-for-byte.
  The installation helper initially supplied a caret range and local registry
  URLs; those were corrected to the exact canonical pins/lock, not retained as
  new toolchain changes.
- **Living Plates accessibility owner:** `public/plates/index.html` was not edited.
  Its approved 36,243-byte SHA-256 is frozen in the contract. Any subsequent
  accessibility change needs its own approved identity before this contract
  can pass. Existing keyboard-regression and screen-reader tasks keep their scope.
- **Root release owner:** `scripts/write-release-manifest.mjs` was not edited.
  No old revision was injected and neither dirty state was forced clean.
- **Preservation coordinator:** owns the new contract, runner, checker, tests,
  receipts and this resolution under `v2/verify/`. No other root edits were needed.

## Fresh reconstruction and result

Fresh builds used Node 24.22.3 and installed Vite 8.3.8 / Rolldown 1.2.19 /
Three.js 0.186.1. The installed package versions were checked against the
canonical lock; optional packages unavailable on this host are not required.
Both builds shared that verified installed dependency tree. This was **not**
two independent fresh `npm ci` installations.

The canonical detached worktree is at the exact audited revision. LFS smudge
was disabled. 165 already-local payloads were copied only after matching their
committed pointer byte count and SHA-256. Eleven unrelated archive/source
payloads remained unavailable; their paths and expected identities are listed
in [inputs](preservation-inputs.json). No LFS network recovery or model
regeneration occurred. All 168 non-manifest canonical outputs matched the
original audited pins; the canonical `release.json` also reproduced its
original hash in this run.

| Measurement | Fresh result |
|---|---|
| Canonical / current emitted files | 169 / 169 |
| Identical files | **167** |
| Canonical-only / current-only paths | **0 / 0** |
| Different shared paths | **2**, listed below |
| Literal comparator | **FAIL**, expected exit 1 |
| Approved-contract checker | **PASS**, exit 0 |

The eight missing and eight added JS paths and three toolchain-affected HTML
differences in the original report are gone after the canonical toolchain
restoration. No bundle exceptions were granted.

### Remaining literal differences — not normalized

| Path | Canonical bytes / SHA-256 | Current bytes / SHA-256 |
|---|---|---|
| `plates/index.html` | 35,529 / `fe45ce4683e9ed3bffcf050d486432a97f1b57d899a588efb627c49ce18ec484` | 36,243 / `35c99dc41514dc6a58fcd196bda0a6bf2ce0bdf0575d890f3e898e6048567a93` |
| `release.json` | 29,009 / `c4914c2df54c14859881fe6162f5896777092a531e7d43875e0d9584df616e3e` | 29,009 / `ddf2ab12461e242bf6dcd6c6c30d67b3786daaf869e03c7515be2ceba87dd5a0` |

Canonical revision:
`ff6262f692d6ef6ab32e75af3b11f562e948b7bd`.
Current build revision:
`c5121c92a022ac3ac5bda74c3d7ee16c9252dedc`.
Both observed `workingTreeDirty: true`. Canonical hydration is reported as
modified by Git, as in the original audit; current dependency restoration and
verification files are real uncommitted changes. This is not a pristine release.
The metadata's only changed scalar is `revision`; its only changed inventory
entry is the plate. Repository and frozen/unaccepted status remain identical.
The full manifests and every emitted path/size/hash are retained in
[the raw comparison](preservation-literal-comparison.json).

## Validation and reproduction

```sh
# Requires local hydrated root release inputs and dependencies matching the lock.
# Creates a new detached worktree in the ignored evidence directory each run.
node v2/verify/run-preservation.mjs
node --test v2/verify/preservation.test.mjs tests/*.test.mjs
node --test --test-name-pattern='literal comparator' v2/verify/verification.test.mjs
node scripts/verify-publication.mjs
node scripts/verify-theme-release.mjs
node scripts/verify-presentation.mjs
```

| Check | Result |
|---|---|
| Both root builds | PASS; existing large-chunk warning retained |
| Installed dependency versions / exact canonical package files | PASS |
| Reconstructed non-manifest canonical output versus original audit | PASS |
| Literal comparison with all metadata retained | FAIL, the two approved differences above |
| Explicit approved-contract evaluation | PASS |
| Root and new preservation tests | PASS; 91 tests, none skipped |
| Original literal comparator regression test | PASS; one focused test |
| Publication allowlist | PASS; 169 files, 16 exact V37/story assets and 96 CG assets |
| Theme release / presentation checks | PASS |
| Root workflow restart | PASS; Vite 8.3.8 serving |
| New screen-reader, keyboard browser, hardware or model acceptance | NOT RUN; outside this task |

Command exits, log hashes and log tails for the reconstruction are retained in
[preservation-commands.json](preservation-commands.json). Generated builds and
full logs stay in ignored `v2/verify/outputs/`; they are not merge deliverables.
Tracked reports, source tests and the runner are the durable evidence.
The original comparison and original report's assertions are not rewritten.

The checker accepts only the exact approved plate identity and truthful,
complete metadata. It rejects arbitrary file drift, added/missing paths,
false clean states, false revisions, altered status/repository, omitted or forged
inventory entries, a different toolchain and mismatched canonical reconstruction.

## Consequential claims

| Claim | Tier | Evidence | Consequence if false | Next check |
|---|---|---|---|---|
| Owner approved the three distinct boundaries above | CONFIRMED | Direct form response; contract records verbatim selections | Exceptions would lack authority | Seek new approval for any changed boundary |
| Root emits only the two approved differences | CONFIRMED | Fresh raw report and contract result | Preservation blocker would remain | Rerun after merge or any input change |
| Canonical toolchain restoration eliminates previous JS/HTML drift in this snapshot | CONFIRMED | Fresh two-sided builds and original canonical pins | Toolchain-only remedy would be insufficient | Do not generalize to different source/dependency snapshots |
| The resulting future merge or published site has these same bytes | UNKNOWN | Neither merge nor publication performed | Local evidence could be mistaken for release evidence | Build and check the actual merged revision before any release |
| Material candidates or likeness are accepted | UNKNOWN / NOT ASSERTED | This task performs no such assessment | Unsupported candidate approval | Continue existing candidate-owner verification |

**Next action:** merge through the normal owner-controlled process, then rerun
the contract against that merged revision before relying on it for release.
No push, merge, publication, metadata waiver beyond the approved fields, model
replacement or broader owner-review packaging was performed here.
