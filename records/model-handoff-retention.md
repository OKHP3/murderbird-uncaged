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
output directories in the authorized private custody ledger. The public exhibit
repository holds synthetic fixture examples. Use the same delivery identity in all three.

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
5. Set `PRIVATE_LEDGER` to the existing, owner-authorized private checkout.
   Commit the small input JSON files and successful receipt there; check they are
   tracked (`git ls-files --error-unmatch <paths>`). Read the receipt, compare
   its manifest/authorization SHA-256 with current inputs, and confirm
   `status: PASS`, `fixture: false`, `retirementAllowed: true`.
   Rerun immediately before retirement if bytes, URLs, access, selection or
   authorization have changed. Receiver QA and owner likeness acceptance are
   separate gates. Never reuse this task's fixture receipt for a model.

```sh
python3 scripts/check-model-retention.py \
  --manifest "$PRIVATE_LEDGER/selection.json" \
  --authorization "$PRIVATE_LEDGER/storage-authorization.json" \
  --receipt "$PRIVATE_LEDGER/receipts/retrieval-<unique-check>.json"
```

Exit 0 means the requested check succeeded; exit 1 blocks. **Fixture mode
also returns 0 for its test, but can never grant retirement.** Receipts are
created exclusively, never overwritten; use a new receipt name for each run.
No archive is extracted, published, registered in Library, or added to Git.
Only an in-memory download and safe member reads are performed.

## Rechecking an existing delivery

For a future delivery with separate owner authorization, the receiver can rerun
the original pins on demand. Verify the audience of the existing private ledger,
its remotes and the storage authorization. Record the specific permission for this
recheck in the authorization JSON field `recheckAuthorizationRecord`. Commit the
selection and authorization in that ledger and use an existing trackable receipt
directory inside it. Keep real storage URLs, authorization records and results
in private custody. The checker verifies the two inputs against the ledger's
committed bytes before retrieval.

```sh
python3 scripts/check-model-retention.py --recheck \
  --private-ledger "$PRIVATE_LEDGER" \
  --manifest "$PRIVATE_LEDGER/selection.json" \
  --authorization "$PRIVATE_LEDGER/storage-authorization.json" \
  --receipt-dir "$PRIVATE_LEDGER/receipts"
```

Each run creates a dated receipt and checks each selected archive. It records
unavailability, access denial, size or hash drift, and verification failures
separately. Retain that receipt alongside earlier results. A successful recheck
reports point-in-time availability with `retirementAllowed: false`. Use a
loopback URL for a synthetic fixture recheck. This command
runs on demand. A schedule requires its own owner decision.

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
**Unknown without separate work:** future storage availability, inventory
completeness beyond the selected files, native texture portability, model
validity, candidate QA, likeness and production suitability.
