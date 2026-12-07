# Binary review package regression gate

## Reconciliation provenance — December 4, 2026

The restoration commit `5bd9aa0b` took the checker and its 21-test suite unchanged
from preserved commit `658ffcf5161f5a0ab1bb2b066e45db917b242196`
(task #182). Its integration base is
`64ed6286f1c83ae7eb3dd8e5d9cd8c0214814d67`.
The follow-up review added regression coverage for malformed delivery identities,
invalid frozen-history paths and structured CLI failures. Historical package
manifests, private records, binaries, application sources and dependency files
remain outside this change.

The December 4 comparison found no equivalent checker on that main revision,
in merged PR #136, or in any of the ten open PR file lists inspected at that
checkpoint. PR #136 supplies the separate remote retention checker, which
retrieves authorized archives and verifies their members. This gate instead
checks local selected-file and archive pins against a separately supplied
delivery history. Neither replaces the other.

Task #177 remains the separate Living Plates keyboard regression assignment.
The ZIP-member completeness check from task #187 is included below. Task #188 supplied the local package producer described below.
Administrative task completion is not evidence that these restored files were
previously integrated into GitHub main.

## Local verification

Run from the repository root (Node, no dependencies or real model files):

```sh
node --test tests/review-package.test.mjs
```

The existing CI unit-test glob includes this suite. Fixtures are tiny temporary
bytes removed after each test; they are not recovered models or validity samples.
The historical `v2/manifest.json` and materials inventory are read only for
metadata assertions. No lost output, remote storage, Library download, LFS,
modeling, exhibit edit or deployment is needed.

## Future packages

```sh
node scripts/check-review-package.mjs PACKAGE_ROOT MANIFEST.json HISTORY.json
```

The command prints JSON and exits 1 on missing, invalid or mismatched evidence.
Paths in the package manifest and inventory are relative to `PACKAGE_ROOT`.
The manifest uses `schemaVersion: 1`, an administrative `status`,
`inventory: {path, bytes, sha256}`, and
`transferInventory.originals: [{path, bytes, sha256}]`, matching the existing
v2 inventory/pin shapes. The inventory has a `files` array with those same pins
plus `kind`. Select all required package files; the minimum kinds are
`runtime-glb`, `portable-native`, and `comparison-sheet`. Every selected record
and every ZIP part must have current, readable bytes with exact size and SHA-256.
Source records, if selected, are checked too. The default command reports `verificationScope: file-pins` for this historical contract. For a new package, run `node scripts/check-review-package.mjs --verify-members PACKAGE_ROOT MANIFEST.json HISTORY.json` and require both a passing result and `verificationScope: zip-members`. In that mode each archive pin needs a `members` array listing the selected paths in that ZIP. Across the ZIPs, every selected path must occur exactly once. Supply this mapping from verified evidence before rechecking an older manifest. Keep original manifests intact. Registration and previous receipts
are never substitutes for current local bytes.

Node hashes the supplied ZIP bytes, then a Python 3 standard-library helper checks the members against the selected paths, sizes and SHA-256 values without extracting files. The result lists successfully verified groups in `verifiedMembers`. A missing member, mismatching bytes or unreadable ZIP blocks package readiness.

Each history entry must list distinct package-relative paths.

Future manifests must also declare:

```json
{"delivery":{"id":"new-delivery","kind":"rebuild","originalDeliveryId":"old-delivery"}}
```

Use nonblank string identifiers for new deliveries. Existing nonzero numeric IDs retain their JSON type when compared against history.
Use `kind: "original"` without `originalDeliveryId` for a first delivery.
Provide a separately frozen history ledger:

```json
{"schemaVersion":1,"deliveries":[{"id":"old-delivery","files":[
  {"path":"model.glb","bytes":12,"sha256":"<original SHA-256>"}
]}]}
```

History must include the full original selection and ZIP pins, not just the
illustrative entry above. An empty history is valid only for an original first
delivery. Freeze the ledger before later authoring; keep the original pins
unchanged. New bytes cannot reuse an existing delivery ID. Rebuilds require a
known original, a new ID and changed pins for original paths. Intentionally
unchanged reference/source material should remain separate from a rebuilt
delivery selection. This is an operator-supplied ledger, not independent proof
that historical records have never been altered.

`administrativeCloseout` is reported independently. It cannot override a failed
`packageReady` or `candidateReadyClaimAllowed`. The latter permits only a
**binary-package-ready** claim, not likeness acceptance, preservation approval,
portable model validity, independent retention,
or publication. Those remain separate gates. A local check is point-in-time
evidence, not a promise of later availability.

This gate deliberately does not promote or rewrite the historical v2 closeout.

## Build a review package from a local selection

Run the producer with an existing source directory, selection JSON, frozen history JSON and an unused output directory. It copies the selected local files, creates each declared ZIP and checks its members before reporting a complete package.

```sh
node scripts/package-review-selection.mjs SOURCE_DIR SELECTION.json HISTORY.json NEW_OUTPUT_DIR
node scripts/check-review-package.mjs --verify-members NEW_OUTPUT_DIR NEW_OUTPUT_DIR/manifest.json NEW_OUTPUT_DIR/history.json
```

The selection uses `schemaVersion: 1`, a `delivery` with a new ID and kind, a `files` list of relative paths and kinds, and an `archives` list of ZIP paths and their selected member names. The producer writes an inventory, a manifest, a byte-exact copy of the earlier history, a new delivery record and an updated history. It requires a passing ZIP-member check against both histories. The source and original history stay intact. If a run fails, keep any partial output for diagnosis and use a new output directory for the retry.

Keep real deliveries in an owner-authorized private location. This command works locally and establishes package completeness only.
