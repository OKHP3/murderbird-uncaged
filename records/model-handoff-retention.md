# Future model handoff retention gate

Applies to **future modeling deliveries only**. This is a required producer/
receiver handoff procedure before the producer workspace is retired, not a
production release check. No model recovery, rebuild, LFS transfer, storage
purchase, new service or production change is authorized here.

## Retirement rule

**STOP** unless a fresh invocation of `scripts/check-model-retention.py` has
downloaded all selected archives from separately authorized existing storage,
verified archive size/SHA-256, and verified each selected member's size/SHA-256.
Keep the manifest, authorization and resulting receipt tracked outside ignored
output directories. Use the exact same delivery identity in all three.

A Library entry, producer-local ZIP, filename, screenshot, upload success,
old receipt or manifest alone does **not** satisfy this gate. A failure, missing
receipt, partial archive set, `FIXTURE_PASS`, or `retirementAllowed: false`
blocks retirement. Do not retire first and verify later.

This script does not control Replit's merge/retirement service. The producer
and coordinator must run this gate **before requesting completion/merge**;
the owner must refuse retirement without that evidence. A normal Git merge
does not copy ignored files. This procedure does not claim a platform-level
automatic merge veto.

## Required procedure

1. Freeze a **new delivery identity** and inventory producer bytes. Select all
   required ignored editable/packed native models, runtime GLBs, maps, and
   evidence needed for acceptance. Check ignored output trees against that
   selection (for example with `git check-ignore`); explicitly document
   exclusions such as raw captures. Review the selection with the receiver:
   the checker cannot discover omitted producer files from a remote archive.
2. Obtain **separate owner authorization** naming existing storage, retained
   URL prefix, delivery, and its independence from the disposable workspace.
   The task authorizes only the harmless local fixture, not real uploads.
   No new provider, purchase, LFS or production storage is implied.
3. Package selected files as ZIPs; split large parts if needed. Pin the
   producer archive bytes and selected file bytes before transfer. Transfer
   only by the separately authorized method; this checker performs no upload.
   Keep originals until the receiver has verified retention.
4. The receiver checks the authorization's cited record and storage lifetime/
   access. Merely setting authorization booleans is not owner consent.
   Run the command below against the **retained download URLs**, preferably
   from the receiving workspace. All archives must pass in the same run.
5. Commit the small input JSON files and successful receipt; check they are
   tracked (`git ls-files --error-unmatch <paths>`). Read the receipt, compare
   its manifest/authorization SHA-256 with current inputs, and confirm
   `status: PASS`, `fixture: false`, `retirementAllowed: true`.
   Rerun immediately before retirement if bytes, URLs, access, selection or
   authorization have changed. Receiver QA and owner likeness acceptance are
   separate gates. Never reuse this task's fixture receipt for a model.

```sh
python3 scripts/check-model-retention.py \
  --manifest records/<delivery>-selection.json \
  --authorization records/<delivery>-storage-authorization.json \
  --receipt records/<delivery>-retrieval-<unique-check>.json
```

Exit 0 means the requested check succeeded; exit 1 blocks. **Fixture mode
also returns 0 for its test, but can never grant retirement.** Receipts are
created exclusively, never overwritten; use a new receipt name for each run.
No archive is extracted, published, registered in Library, or added to Git.
Only an in-memory download and safe member reads are performed.

## Input format

Manifest schema 1:

```json
{
  "schemaVersion": 1,
  "deliveryId": "<new-delivery-id>",
  "selectedFiles": [
    {"path": "models/packed.blend", "category": "native", "bytes": 123, "sha256": "<64 lowercase hex>"},
    {"path": "models/runtime.glb", "category": "glb", "bytes": 123, "sha256": "<64 lowercase hex>"},
    {"path": "maps/base.png", "category": "map", "bytes": 123, "sha256": "<64 lowercase hex>"},
    {"path": "evidence/review.png", "category": "evidence", "bytes": 123, "sha256": "<64 lowercase hex>"}
  ],
  "archives": [
    {
      "id": "models-and-review",
      "url": "https://<authorized-existing-host>/<approved-prefix>/delivery.zip",
      "bytes": 123,
      "sha256": "<64 lowercase hex>",
      "members": ["models/packed.blend", "models/runtime.glb", "maps/base.png", "evidence/review.png"]
    }
  ]
}
```

Paths are relative ZIP member paths, not absolute producer paths. Assign every
selected file to exactly one archive. All four categories must be nonempty;
multiple eras/files/parts belong in the same selection. Actual archive
regular-file membership must equal the declared selection. Directories are
allowed; traversal, absolute paths, duplicates, special files, symlinks and
encrypted entries are refused.

Authorization schema 1:

```json
{
  "schemaVersion": 1,
  "deliveryId": "<same-new-delivery-id>",
  "authorizedBy": "<owner or separately authorized custodian>",
  "authorizationRecord": "<tracked record of actual separate authorization>",
  "storageDescription": "<existing storage and retention/access arrangement>",
  "existingStorage": true,
  "independentOfProducerWorkspace": true,
  "purpose": "model-retention",
  "baseUrl": "https://<authorized-existing-host>/<approved-prefix>/"
}
```

These are format examples, **not granted storage authorization or valid pins**.
The checker validates the declaration, not the authority of its author.
HTTPS and credential-free, unencoded URLs are required. No redirects, query
tokens, login flows or embedded passwords are supported. If a service requires
these, stop and obtain an authorized compatible retrieval method; do not bypass
access controls or put credentials in JSON. No auth/storage connector is used.

Download timeout: 30 seconds per blocking read. Safety limits: 512 MiB per ZIP,
2 GiB total selected uncompressed bytes. Downloads are held in memory one
archive at a time. Larger deliveries must be split within these limits or
receive a separately scoped streaming implementation. Pins must be based on
trusted producer bytes, not copied from the newly downloaded object.

## Fixture authorization

This assignment explicitly authorizes successful retrieval of a harmless
fixture. `tests/test_model_retention.py` creates tiny, clearly labeled text
placeholders (not valid creative models) for the four categories, ZIPs them
deterministically, copies the ZIP into an isolated receiver directory on
existing temporary disk, **deletes the simulated producer directory**, and
downloads it over loopback HTTP through the actual CLI.

`--fixture` requires `purpose: fixture-test`, allows loopback HTTP, writes
`FIXTURE_PASS`, and **always leaves retirementAllowed false**. Both temporary
directories and server are removed after testing; this proves the download/
hash path, not durable real storage. No claim of retained real model bytes is
made. The tracked [fixture receipt](model-retention-fixture-retrieval.json)
records measured archive/member bytes and hashes at retrieval time.
Reproduce with a new receipt path:

```sh
python3 -m unittest discover -s tests -p 'test_model_retention.py' -v
python3 tests/test_model_retention.py --record-fixture records/<new-fixture-receipt>.json
```

## On-demand ongoing availability rechecks

For **future separately authorized retained deliveries only**, the owner or
authorized receiver may recheck the same pinned retained URLs on demand. This
does not reauthorize uploads, choose storage, recover historical originals,
rebuild models, check merged-release preservation, or repair incomplete review
packages. **No scheduler is installed or enabled.** A recurring schedule and
any external notifications require separate owner approval.

1. Obtain actual separate approval for repeated **download-only** checks. Add
   `"recheckAuthorizationRecord": "<tracked record of the owner's recheck approval>"`
   to the delivery's storage authorization JSON. The reference is a declaration,
   not independently verified consent: the operator must read that record.
   This optional field is required only by `--recheck`; it does not retroactively
   change an earlier receipt or grant authority by being filled in.
2. Use the delivery's existing trusted manifest/pins, not new hashes learned
   from a changed object. Both manifest and authorization must be tracked files
   in this repository (`git add`/commit the approved inputs before operational
   use). The non-fixture recheck refuses untracked/outside-repository inputs
   before any downloads. Git tracking is checked, not clean/committed status;
   each receipt hashes the exact input bytes used, including any local edits.
3. Run from the repository root, using the existing `records` evidence
   directory:

   ```sh
   python3 scripts/check-model-retention.py \
     --manifest records/<delivery>-selection.json \
     --authorization records/<delivery>-storage-authorization.json \
     --recheck --receipt-dir records
   ```

4. Read the printed receipt path and every per-archive result. Each invocation
   creates a new `model-retention-recheck--<UTC timestamp>-<unique id>.json`.
   Receipts use exclusive creation, preserve previous runs, record exact
   manifest/authorization hashes and delivery identity, and never update input
   pins. The real-mode output directory must exist inside the repository and
   must not be ignored. Commit **failed as well as successful** receipts; new
   receipts are not automatically staged or committed.
5. Exit 0 means all selected archives and members passed this invocation;
   exit 1 means failure. Invalid CLI/output-directory configuration exits 2
   without downloading. On valid input, a failed archive does not prevent
   checking the rest. Invalid manifests or missing authority fail before
   retrieval. Rechecks **always set `retirementAllowed: false`**, even on PASS:
   they are monitoring evidence, not a substitute for the fresh handoff gate.
   A missing receipt or interrupted run is **unknown**, never healthy.

Per-archive findings:

| Finding | Meaning and operator action |
| --- | --- |
| `PASS` | Downloaded archive and all selected members match the original pins at this time only. |
| `MISSING_OR_UNAVAILABLE` | HTTP 404/410: the object may have been deleted or hidden. Ask the authorized custodian; this is not proof of deletion. |
| `ACCESS_DENIED` | HTTP 401/403: access may have been revoked. Ask the authorized custodian; do not bypass controls or add credentials to inputs. |
| `HASH_CHANGED` | Same-size object has a different SHA-256. Preserve pins and receipts; investigate rather than accepting the new bytes. |
| `SIZE_CHANGED` | Object size no longer matches. Larger downloads stop at expected size + 1; `observationTruncated: true` means `observedBytes` is only a lower bound and no complete-object hash is claimed. |
| `RETRIEVAL_FAILED` | Other HTTP errors or network/timeout failure; cause remains unknown. A new authorized attempt must create another receipt. |
| `VERIFICATION_FAILED` | Redirect/encoding refusal or unsafe/invalid/mismatched ZIP content; inspect the safe error without changing the pins. |

Receipts omit response bodies and server error text. They retain approved
credential-free URLs and human-supplied record references, so inputs must not
contain private credentials or confidential annotations.

### Recheck fixture evidence

The harmless fixture authorization above also covers local recheck tests. In
`--fixture` mode only, tracking/output-directory restrictions are relaxed for
temporary test files; real authorization still cannot be used. Healthy runs
remain `FIXTURE_PASS`, never real retention evidence.

```sh
python3 -m unittest discover -s tests -p 'test_model_retention.py' -v
# Optional: append three dated fixture receipts, never replace older ones.
python3 tests/test_model_retention.py --record-recheck records
```

This exercise uses four tiny placeholder ZIP parts: two unchanged successful
checks, followed by one run with the **same manifest and URLs** showing a
missing object, access denial, same-size changed hash, and an unaffected passing
part. It asserts that earlier receipts remain byte-identical. Temporary server
URLs cease to exist after the fixture; they are not retained real assets.

## Historical boundary and limits

Sources read: [loss closeout](handoffs--replit-v2-look-first-2026-12-06.md),
[transfer metadata for the rebuild](../v2/model/materials/asset-transfer.json),
and [retention lesson](../.agents/memory/binary-handoff-retention.md).
The current transfer metadata and the closeout table contain different archive
pins. Neither is corrected or used as a fixture input. Historical lost originals
remain lost; no retrieval of those originals was attempted. Future deliveries
must have new identities and receipts.

**Confirmed by this gate:** point-in-time downloaded archive identities,
safe selected ZIP membership and content hashes.
**Declared, not independently proven:** authorization and storage independence.
**Unknown without another point-in-time recheck:** future storage availability.
**Unknown without separate work:** inventory
completeness beyond the selected files, native texture portability, model
validity, candidate QA, likeness and production suitability.
