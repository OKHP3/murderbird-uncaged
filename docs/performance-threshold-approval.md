# Approving device-performance thresholds

Use the approval command to add an approved threshold revision to a browser-validation receipt without calculating its SHA-256 revision by hand:

```sh
npm run approve:performance-thresholds -- approval.json [receipt.json]
```

The receipt defaults to `assets/audit/exterior-v1/geometry-correction-2026-09-27/browser-validation.json`. The command validates the approval input and the full updated receipt before writing. It appends a new immutable snapshot, keeps earlier snapshots intact, and does not change any recorded verdict's `thresholdRevision` or measurements. If validation fails, it leaves the receipt unchanged.

`approvalEvidence` must point to an existing file inside the project, using a project-relative path. The receipt records that file's SHA-256 content hash in the immutable snapshot, and validation rejects a missing file or changed contents. Preserve the approved evidence file; changing it requires a new approval record and threshold revision.

Create an approval JSON file with the exact approval timestamp, evidence reference, and limits that were authorized:

```json
{
  "approvedAt": "2026-11-03T12:00:00Z",
  "approvalEvidence": "assets/audit/exterior-v1/threshold-approval-record.md",
  "thresholds": [
    {
      "metric": "representativeFrameTimings.medianFrameMs",
      "operator": "<=",
      "limit": 16.7
    }
  ]
}
```

`approvedAt` must be an ISO timestamp with a timezone. Threshold metrics must identify observed performance measurements, each metric may appear once, operators must be `<`, `<=`, `>`, or `>=`, and limits must be finite numbers. The command changes the policy's current approval metadata to match the new approval, but prior verdicts continue to use their own referenced snapshots. Review the diff and run `node scripts/validate-device-performance-receipt.mjs` after generating a revision.
