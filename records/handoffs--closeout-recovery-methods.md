# Recovery checks for MurderBird handoffs

## December 5, 2026 | Brightened Blueprint

| What failed or gave an incomplete answer | What we tried next | What the evidence established |
| --- | --- | --- |
| An exact-name search returned no copy of a known addendum. A sharing URL could not return its bytes. | Listed the authorized project folder, retrieved the matching item by its native provider ID and compared its byte count, SHA-256 and ZIP CRC with the sealed addendum. | The second copy matched. A different source's archive in the same folder was excluded. The separate raw capture and native conversation graph remain unverified. |
| The Replit editor was occupied. A clean checkout from an earlier session could not answer a question about a retained review folder. | Retrieved the original saved review receipt. For every entry, fetched the file at the reviewed [#130 revision](https://github.com/OKHP3/murderbird-uncaged/commit/2dca1e2b20228583c225dbd04d43244b4fc90b0e) and checked byte count, SHA-256 and Git blob ID. | All four files matched, totaling 65,397 bytes. The two dedicated records also matched exhibit main at `055302b47d2dbcfbd89a995c0261d5864f126aa5`. The two shared handoffs have subsequent edits. The historical check leaves today's editor state open. |
| An old website worktree still showed two modified files. Its wording differed from the current brief. | Matched each complete file to its blob in [the earlier website commit](https://github.com/OKHP3/overkill-hill/commit/b2e4413c10eb72a73f47247c1ef2b4943bb33714), checked reachability and compared the later wording. | Both local versions were already preserved in Git. [Website #279](https://github.com/OKHP3/overkill-hill/pull/279) carried the later wording into main. The local worktree could be left intact without replaying it. |
| A component PR showed “closed” without a merge. | Checked commit ancestry and compared the three final files from [#149](https://github.com/OKHP3/murderbird-uncaged/pull/149) against the integrated revision. | The final head contained #145, #146 and #148. The three files matched integrated main, so reopening the components would have duplicated the work. |
| A signed-out conversation link and a runtime identifier could not identify the visible chat. | Checked provider-origin metadata and asked the owner for the exact address-bar link. | The visible conversation was the protected continuation. Its identifier differed from the execution identifier. The continuation stays open. |
| Checking the list of file hashes alone left two image entries unexplained. | Applied the [CRT packet inventory check](https://github.com/OKHP3/murderbird-uncaged/pull/166) and the [repackaged-member check](https://github.com/OKHP3/murderbird-uncaged/pull/167). Combined the manifest’s file and asset declarations before comparing them with every regular ZIP entry. | All six original payloads and all 17 addendum payloads matched by path, size and hash. Each archive also contained its manifest. Dropping one declaration in memory correctly exposed an unaccounted member. |

### Repeat the public Git check

In an up-to-date clone of this repository, verify the reviewed Blueprint record against the revisions used above:

```sh
reviewed=2dca1e2b20228583c225dbd04d43244b4fc90b0e
observed=055302b47d2dbcfbd89a995c0261d5864f126aa5
record=records/threads--brightened-blueprint-preservation-2026-12-04.md

git fetch --no-tags origin refs/pull/130/head "$observed"
git rev-parse "$reviewed:$record"
git rev-parse "$observed:$record"
git cat-file -s "$reviewed:$record"
```

A fresh main-only checkout could not resolve the reviewed commit after the squash merge. The explicit fetch above recovered the two revisions. Both blob IDs should be `3107cab10bd5d08a06f8ca397f26d0e928be97b2`. The file should be 8,010 bytes. Use the observed revision for reproduction. For a new handoff, also check then-current remote main and name that revision separately.

### Adding another result

For a project-wide finding, use the [shared recovery ledger in #165](https://github.com/OKHP3/murderbird-uncaged/pull/165). Keep source-specific evidence with the corresponding handoff. Add one row for a materially different attempt. Give the original observation, the alternative you actually ran, the result and its remaining limit. Link immutable public evidence when available. Keep access links, private item IDs, execution identifiers, detailed custody receipts and restricted bytes in the owner's private project record. A reconstructed file gets its own receipt. Reuse an original's receipt only after a byte comparison succeeds.
