# Retained model availability recheck validation

Validated locally on 2026-12-06. Scope: future separately authorized retained
model deliveries, on-demand download-only checks. No real retained assets,
storage provider, upload, recovery, scheduler, production or exhibit UI changed.

## Results

| Check | Status | Evidence |
| --- | --- | --- |
| Focused retention suite | PASS | `python3 -m unittest discover -s tests -p 'test_model_retention.py' -v`: 32 tests passed. |
| End-to-end receipt history fixture | PASS | `python3 tests/test_model_retention.py --record-recheck records`: two successful checks followed by a failing four-part check, using unchanged pins and URLs. Earlier receipts remained byte-identical. |
| Broader declared unit-test command | WARN | `node --test tests/*.test.mjs v2/verify/preservation.test.mjs`: 100 passed, six failed outside the changed retention files; details below. |
| Patch whitespace | PASS | `git diff --check`. |
| Actual external storage and authorization | NOT RUN | No real delivery or owner-authorized storage was supplied. The local fixture and mocked HTTPS branch are not proof of retained model bytes or actual authority. |
| Application build and browser rendering | NOT RUN | No application, runtime asset or visual change; the bounded Python checks are the relevant verification. |

## Preserved fixture receipts

- [First unchanged check](model-retention-recheck--20261206T170714.162567Z-34923b04e92645e0afdc349dd888e8cd.json):
  `FIXTURE_PASS`, four passing archives.
- [Second unchanged check](model-retention-recheck--20261206T170714.349235Z-c6642409878e4457af4f48624b6cdf03.json):
  `FIXTURE_PASS`, same manifest and authorization hashes.
- [Changed availability check](model-retention-recheck--20261206T170714.518212Z-585a93b40be740cbbdf78993681594e8.json):
  `FAIL`, with `MISSING_OR_UNAVAILABLE` (404), `ACCESS_DENIED` (403),
  `HASH_CHANGED`, and `PASS` in the same run.

All three are fixture-only and set `retirementAllowed: false`. The loopback
server and placeholder ZIPs were temporary and removed after testing.

Additional focused tests cover 401/410 responses, larger/smaller objects,
truncated observations without a misleading full hash, transport failure,
member mismatch, missing recheck approval, untracked inputs, unsafe evidence
directories, and the real-mode success branch without retirement permission.

## Broader test limitations

The six failing tests were:

- `bounded source preflight passes approved inputs without claiming reconstruction`
- `missing and oversized inputs fail rather than being skipped`
- `installed dependency mismatch and missing required packages fail`
- `unavailable canonical inputs block reconstruction with exit 2 and no build output`
- `source pins match the canonical dependency and truthful metadata generator bytes`
- `real manifest generation keeps observed revision, dirty state and inventory`

The preservation assertions report source-pin drift (including a measured
1,303-byte package manifest versus a pinned 1,280 bytes); reconstruction/manifest
checks also fail. No retention code is imported by these tests. Their inputs,
pins and implementation were not edited here. This is a failed broad check,
not a claimed pass or a repaired release-preservation gate.

## Operating boundary and next action

HTTP status codes show observable unavailability/access denial, not proof of
deletion or who revoked access. Approval references and storage independence
remain operator declarations; verify their cited authority. A receipt proves
only its point-in-time observation against the frozen delivery pins.

For a future real delivery, obtain separate recheck approval, track its
manifest and authorization, then follow the
[on-demand procedure](model-handoff-retention.md#on-demand-ongoing-availability-rechecks).
Keep successful and failed receipts without replacing earlier evidence. No
schedule or notification channel is authorized or configured by this work.
