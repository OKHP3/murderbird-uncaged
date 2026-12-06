# Local binary review-package gate

## Scope and provenance

`scripts/check-review-package.mjs` restores the local checker from the landed
version preserved in Git commit `a3f8ea54` (identical checker bytes to
`822c231c`, “Restore and validate the binary review-package gate”). These files
were absent in this task's base checkout. Its existing local pin, delivery
identity and frozen-history rules are retained, with ZIP-content verification
added. The prior regression scenarios are retained with real populated tiny ZIPs
instead of an empty ZIP placeholder.

This gate checks **local package completeness and file identity** only.
It does not download anything, retrieve lost originals, rebuild models, verify
Blender portability, grant likeness acceptance, prove independent retention,
approve preservation or publish the exhibit. Administrative closeout is reported
separately and cannot override failed readiness. Historical v2 closeout records
and original model files remain unchanged.

## Run

Requires Node 24+ and Python 3 (standard library only; no new dependencies).

```sh
node scripts/check-review-package.mjs PACKAGE_ROOT MANIFEST.json HISTORY.json
node --test tests/review-package.test.mjs tests/review-package-zip.test.mjs
```

The checker prints JSON and exits 0 only when both `packageReady` and
`candidateReadyClaimAllowed` are true. A failure prints structured `blockers`
and exits 1. `verified` lists current loose-file/archive pins; it does **not**
mean that ZIP contents passed. `verifiedMembers` lists successfully inspected
archive/member groups. The overall readiness booleans require **every** check.
Missing Python or an interrupted/timed-out inspection blocks readiness.

Tests create temporary harmless text bytes, not valid GLBs, Blender models or
images; cleanup removes them. Existing CI's `tests/*.test.mjs` glob includes
both suites. No app build, browser, network, LFS transfer or real model is needed.

## Manifest and inventory

All file paths are exact, case-sensitive, package-root-relative POSIX paths.
Every selected file and archive must exist locally within that root and have
its exact positive `bytes` and lowercase SHA-256. No absolute paths, traversal,
backslashes, NULs, drive prefixes or alternate-stream colons are accepted.
The pinned inventory JSON uses `schemaVersion: 1` and `files: [...]`.
Every file has `{path, bytes, sha256, kind}`; the minimum selected kinds are
`runtime-glb`, `portable-native` and `comparison-sheet`.

Illustrative manifest (replace placeholders with measured pins):

```json
{
  "schemaVersion": 1,
  "status": "OPEN",
  "delivery": {"id": "new-delivery", "kind": "original"},
  "inventory": {"path": "inventory.json", "bytes": 123, "sha256": "<SHA-256>"},
  "transferInventory": {
    "originals": [
      {
        "path": "models.zip", "bytes": 123, "sha256": "<SHA-256>",
        "members": ["model.glb", "model.blend"]
      },
      {
        "path": "sheets.zip", "bytes": 123, "sha256": "<SHA-256>",
        "members": ["review.png"]
      }
    ]
  }
}
```

**New fail-closed requirement:** every archive must declare a nonempty `members`
array of selected-file paths. Every selected file must be assigned exactly once
across all archives. Unknown, duplicate and unsafe assignments block readiness.
Older manifests without this mapping must be supplemented with measured
package evidence; there is no implicit selection or legacy bypass. This task
does not rewrite historical manifests or generate new package evidence.

ZIPs must contain exactly their declared regular files. Safe, empty directory
entries are permitted but never satisfy a selected file. Inspection rejects
missing/extra files, duplicate paths (including file/directory collisions),
symlinks, special files, encrypted entries, malformed/truncated containers,
unsupported compression, inconsistent directory types, bad CRCs and unsafe
names, including NUL-truncated names. Each selected member's size and streamed
SHA-256 must match its inventory pin, not merely the outer ZIP pin.

The inspector receives the exact ZIP bytes that Node has just pinned, avoiding
an unchecked second read from disk. It never extracts members. It reuses
`check-model-retention.py`'s path and member-verification functions without
running that script's remote retrieval, authorization or receipt workflow.
Limits: 512 MiB per ZIP, 2 GiB selected/expanded bytes, 10,000 selected files or
entries per ZIP, 2 MiB inventory/inspection metadata and 120 seconds per ZIP.
Files are hashed incrementally during member decompression; declared oversized
members and unexpected entries are rejected before decompression.

## Delivery history

Supply a separately frozen ledger:

```json
{"schemaVersion":1,"deliveries":[{"id":"old-delivery","files":[
  {"path":"model.glb","bytes":12,"sha256":"<original SHA-256>"}
]}]}
```

The example is abbreviated: record the full original selection and ZIP pins.
History entries require distinct safe paths and valid pins. Use nonblank string
IDs for new deliveries; numeric IDs are valid only if already recorded, with
their original JSON type. An original delivery omits `originalDeliveryId`.
A first original delivery may use an empty `deliveries` array. Rebuilds use
`{"id":"new-id","kind":"rebuild","originalDeliveryId":"old-delivery"}` with a known
original, a different ID and changed pins at original paths. New bytes must not
overwrite an existing delivery identity. Keep intentionally unchanged references
outside a rebuilt selection. The operator-supplied ledger is not proof that
historical evidence has never been altered.

Local success is point-in-time evidence only. Remote archive availability and
model portability remain separate checks.

## Task verification

- **PASS:** `node --test tests/review-package.test.mjs tests/review-package-zip.test.mjs`
  — 68 tiny-fixture regressions, including previous readiness/identity scenarios.
- **PASS:** `python3 -m unittest discover -s tests -p 'test_model_retention.py'`
  — 32 existing retained-archive regressions; retention source unchanged.
- **PASS:** Node/Python syntax checks and patch whitespace checks.
- **WARN:** `node --test tests/*.test.mjs v2/verify/preservation.test.mjs`
  initially reported 166 passes and six failures, all in the untouched
  `tests/preservation-merge.test.mjs`. A clean `HEAD` source snapshot reproduced
  the same six failures (seven passes), independently of the new package gate.
  They concern stale preservation source pins and an existing metadata-generator
  fixture failure, not ZIP content inspection. The two extra ZIP path tests
  added afterward are covered by the focused run above.
- **NOT RUN:** app builds, browser rendering, remote archive access, real model
  portability and deployment. This change only adds local command-line checks.
