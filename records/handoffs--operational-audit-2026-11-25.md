# MurderBird: Uncaged | November operational closeout

This record summarizes the November 15 to 25 operational audit. As of November 25, the overall audit remained open. Two originating conversations lacked complete transcripts for review, and a full restore on an independent device was still unverified. Figures below refer to the historical audit snapshots. The [current project goal](../goal.md) records later owner decisions.

## Exhibit and release evidence

- GitHub published [v1.0.0](https://github.com/OKHP3/murderbird-uncaged/releases/tag/v1.0.0) at `be988a5` and [v1.1.0](https://github.com/OKHP3/murderbird-uncaged/releases/tag/v1.1.0) at `bda1ae3`. The public exhibit used the V37 base and the [Living Plates overlay](living-plates.md). The release guide records the later overlay verification. [Release verification guide](release-source-of-truth.md)
- The 216-row crosswalk included 52 product requirements and 18 interaction scenarios. The original scorecard marked all 122 era or global cells within those requirements as `NOT EVALUATED`. The audit matched 122 hashes across 118 distinct files and recorded 23 media probes. All 184 tests passed on both Node 24.22.1 and Node 26.13.1 at [the same v1.1.0 revision](https://github.com/OKHP3/murderbird-uncaged/tree/bda1ae31d8579b189511dcbfee3464a2e8ac594f). The [five-pass evaluation](evaluations--cg-production-five-pass-review-2026-10-04.md) and [publication review](handoffs--assessment-thread-closeout-2026-11-17.md) describe their own narrower scopes.
- The three website pages were updated through [website PR #259](https://github.com/OKHP3/overkill-hill/pull/259). On December 4 the live story and technical brief were checked against the published website source. The technical brief maps the story’s Builder to the exhibit’s Advanced era. Both pages link the same First Choice study and Iron Verdict audio. [Story](https://overkillhill.com/writings/murderbird/) · [Technical brief](https://overkillhill.com/projects/murderbird-uncaged/)
- Public v1.1 remains the final exhibit. The v2 look-first candidate reached `main` on December 4 for owner review. The candidate has a separate acceptance and deployment path. [Owner decision](../goal.md#november-29-owner-authorization-v2-look-first-rebuild-replit-seven-days)

## Recovery and verification limits

- Two offline restores of ordinary Git history reproduced 32,017 reachable objects in the audit snapshot. The local repository cache and private recovery material together matched all 12,585 referenced LFS objects, totaling 45,383,461,266 bytes. A complete restore from an independent device remains unverified.
- Three retained native Blender scenes opened on the ASUS machine. The strict retained-candidate normal comparison failed at 0.008557 against a 0.00002 tolerance. The result is distinct from the native-file and release checks. [Windows verification](https://github.com/OKHP3/murderbird-uncaged/pull/102)
- The November 19–20 Replit operator’s report records that the workspace history was preserved and the checkout moved to flattened `main`, resolving the earlier pull conflict. The Replit workspace remains a development preview. [Replit and flatten receipt](handoffs--repository-flatten-closeout-2026-11-19.md)
- The July CRT reference in the visual provenance ledger is a retained anatomy and proportion reference. Its corrected checksum identifies the existing file. Approval to retain it as a reference carries no final likeness approval. [CRT provenance ledger](threads--murderbird-reimagining-canon-image-generation-context.md)

The project’s private register retains the original administrative audit, recovery inventory, source migration and closeout evidence.

## December 5 recovery checks

On December 5, the November LFS list proved incomplete for the expanded set of refs. A clean working tree, a reachable Git object and an LFS pointer each answer a different recovery question. The checks below update the November figures without changing the published exhibit.

| Check | Result other operators can use |
| --- | --- |
| Freeze the refs before counting | Two GitHub advertisements bracketing an ordinary Git fetch agreed on 206 refs, including pull-request refs. The Mac supplied 282 local refs. The 13:53 UTC capture on December 5 retained both sets under separate names. Enumerating reachable pointer blobs with Git and independently listing them with Git LFS produced 12,711 unique OIDs and 45,507,029,837 bytes. |
| Compare with the earlier inventory | The previous source pools held all 12,585 historical OIDs and lacked the 126 additions (123,568,571 bytes). Matching member sizes, then SHA-256, recovered 17 from two local TAR archives missed by the ZIP search. The existing Replit cache held all 126. A scoped private transfer recovered the other 109. A full second read of the combined source verified all 12,711 OIDs and 45,507,029,837 bytes, with zero missing. No GitHub LFS download was used. |
| Prove a Git bundle can restore | An initial integrity check passed, but the first cold restore exposed a HEAD pointing into a snapshot namespace. Selecting the recorded main commit explicitly and restoring again from the same bundle reproduced all 1,339 current and historical ref names and 34,571 ordinary Git objects on another filesystem. Strict Git connectivity and independent LFS pointer enumeration passed. The bundle contains ordinary Git data and pointers. The LFS payloads and selected private files require their own restore checks. |
| Diagnose a failed restore preflight | A timestamp check on a selected parent directory failed after two later folders were added. Compare the complete pinned selection before changing a precondition. An independently saved selection retained every original path and changed only that directory timestamp. Two complete reads agreed on every selected regular file. This verifies source bytes. A full restore still requires verifying those bytes on an independent destination. |
| Recover history through an original assignment | Opening an archived link returned an archive banner. Searching the original assignment instead exposed a task card that displayed dated source messages without changing the archive state. Match the exact archived title to the original assignment, expand clipped messages and traverse the transcript in both directions. Overlapping stable message IDs establish which visible messages were preserved. Record any unavailable attachments or tool events separately. A search excerpt or an empty response to a truncated tool call cannot establish complete history. |

The [shared recovery PR](https://github.com/OKHP3/murderbird-uncaged/pull/165) records related results from other operators. The [Blueprint recovery](https://github.com/OKHP3/murderbird-uncaged/pull/164) used a provider item identity after filename search missed an original. The [CRT-perch check](https://github.com/OKHP3/murderbird-uncaged/pull/166) distinguishes fresh test results from original execution logs. Per-file manifests, source messages and receiver receipts stay in the private project record.

## Preserving filenames and symbolic links in a PAX archive

A macOS fixture exposed a failure that file hashes alone would miss. With the default PAX writer, bsdtar 3.5.3 (libarchive 3.7.4) converted a composed UTF-8 filename and literal symbolic-link text to decomposed bytes. Setting `hdrcharset=BINARY` when creating the archive preserved both in the tested round trip.

Use an absolute path for a new archive in a private directory outside the source. On the receiver, verify the archive's SHA-256 against the independently retained digest, then extract into a new, empty directory on a filesystem that supports POSIX modes and symbolic links.

```sh
umask 077
COPYFILE_DISABLE=1 /usr/bin/tar -c --format pax --options hdrcharset=BINARY \
  --no-mac-metadata --no-xattrs --no-acls --no-fflags \
  -f "$archive" -C "$source" .

COPYFILE_DISABLE=1 /usr/bin/tar -x -p --no-same-owner \
  --no-mac-metadata --no-xattrs --no-acls --no-fflags \
  -f "$archive" -C "$restore"
```

Apply `hdrcharset=BINARY` only to the writer. On the receiver, compare the restored names, file hashes, ordinary modes and literal link targets against the frozen inventory. Read symlinks without following them, including absolute links that could resolve back to the source. This command omits macOS extended metadata. A separate sparse-file fixture also round-tripped a logical size above 4 GiB. For the production restore, record the independent device and repeat verification using its retained copy alone.
