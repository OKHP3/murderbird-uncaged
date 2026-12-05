# CRT image preservation and cross-system audit

December 4, 2026 · scoped storage and documentation audit.

## Result and scope

The recovered CRT composition and the later closeout package are byte-verified in owner-controlled storage. The ZIP and standalone handoff are also attached to the existing private Notion register; both were downloaded from the saved Notion file blocks and matched their exact source bytes. That storage audit could establish neither complete source preservation nor the state of the active Replit checkout. This record adds the usable creative requirements and current evidence to the public production archive without publishing private conversations or source assets. It does not close the source thread or accept the image, likeness, motion, or a release.

The owner requested a storage and alignment check and a pull request for missing appropriate records. The work stops at this documentation PR and private preservation receipts. It makes no new artwork or changes to the exhibit, published story, technical brief, release, billing, or existing development work.

## What the creative exchange established

The historical brief required removal of the wordmark, title, descriptive text, and residual background while keeping the supplied bird unchanged at pixel level. The intended composition placed that bird aggressively on a retro CRT computer with a glowing monitor, detailed wiring, and a classic keyboard.

The recovered output is a historical generated candidate. No owner acceptance was recorded. A [later comparison](threads--murderbird-crt-sigil-prompt-final-render-handoff.md#december-4-2026-render-verification) matched both file hashes and found source eye, wing and breast colors absent throughout the render, including its transparent pixels. The render failed the requirement to preserve the bird pixel for pixel.

The related [CRT sigil semantic handoff](threads--murderbird-crt-sigil-prompt-final-render-handoff.md) remains a partial historical extract. Its July preview lacks a file hash. The later December file comparison does not establish that preview’s identity or the native conversation graph.

## Artifact inventory and routing

The [machine-readable ledger](threads--murderbird-crt-assets-2026-12-04.json) holds the fingerprint metadata and distinguishes the initial audit from the follow-up review of both PNGs.

| Material | Verified state | Destination and next action |
| --- | --- | --- |
| Generated CRT PNG | Reopened unchanged: 3,316,834 bytes, RGBA, 1024 × 1536; SHA-256 matches the preservation receipt | Private preservation package; no binary upload to this public PR |
| Supplied original PNG | Follow-up review reopened the 3,459,343-byte original and matched its recorded SHA-256 | Retain the verified input in private custody |
| Closeout package | Reopened 13-file ZIP; CRC and all 11 manifest payload entries pass; packaged handoff equals the standalone handoff | Actual ZIP and standalone handoff attached to the existing private Notion register; downloaded from those saved blocks and verified byte for byte |
| Prompts, historical tool metadata, identity reconciliation, custody checks, worker reports, and closeout receipt | Available recovered evidence is in the private package; no complete native history or branch graph | Preserve privately; do not substitute this public derivative for the source corpus |
| Public continuation context | This record, the paired JSON ledger, and the consolidated handoff pointer | Flat `records/` paths, through PR review |
| Replit development workspace | Exact app resolved; two read-only questions rejected as busy without being queued | Existing Replit owner finishes active work, then runs the bounded comparison described below |

Fresh decoding found 935,814 fully transparent pixels, 314,501 partially transparent pixels, and 322,549 opaque pixels. This establishes substantial alpha transparency. Partial alpha by itself does not prove a cleanup defect or successful edge cleanup. The follow-up review decoded the original and render from private custody. It reproduced the published patch counts: 255 eye, 247 wing and 234 breast pixels out of 256 in each original patch have RGB values absent everywhere in the render. Exact bird-pixel preservation failed. Edge cleanup still needs separate evidence. The visible historical request specified 1024 × 1024 output; the recovered PNG is 1024 × 1536. Keep that request/output discrepancy explicit.

The original audit did not verify the active chat's identity or the source conversation's complete native branch graph. The preserved handoff records four visible source messages and three activity panels; those are historical coverage counts, not proof of all branches. At that stage the reader had not reopened the original private case bundle or its initial custody receipt.

## December 5 retrieval and handoff checks

The earlier original-input check remains a dated observation. A fresh download of the retained November ZIP contained 13 regular files. The generated candidate matched its trusted byte count and SHA-256. No member had the original input's byte count. A separate December verification ZIP passed all 14 member CRCs and all 13 listed hashes and contained receipts only. A Git LFS download request for the original object returned a per-object 404. A separate size search across 24,772 Git object IDs reachable from the 35 examined branch and tag refs found no original-sized blob. The Mac operator subsequently matched the original input and its sealed archive member. An independent reader then downloaded the returned input from private storage and matched its full size and SHA-256. The operator also passed all three locator regression tests on macOS. The [operator return](https://github.com/OKHP3/murderbird-uncaged/pull/168#issuecomment-7439413059) and [independent read-back](https://github.com/OKHP3/murderbird-uncaged/pull/168#issuecomment-7439507540) close the input-file check. The [whole-package receipt](https://github.com/OKHP3/murderbird-uncaged/pull/169#issuecomment-7440486635) closes the separate archive check. An independent reader downloaded the sealed package from its private destination, verified every member and internal checksum, and matched both handoff files to their original attachments. The verified capture covers four visible messages and three activity panels. The candidate's pixel-fidelity result stands.

The [local byte locator](../scripts/locate-original.py) lets an owner check a selected directory or the direct members of one ZIP against a trusted manifest when filenames have changed. It reads in place and omits names from its default output. Select each nested archive separately. Keep commands with real hashes, file locations and named results in private storage.

```sh
python3 scripts/locate-original.py --zip "$archive" --bytes "$size" --sha256 "$digest"
```

Exit 0 means a match in a completed scan. Exit 1 means the selected source was scanned without a match. Exit 2 means the scan was incomplete or the input was invalid. The [synthetic tests](../tests/locate-original.test.mjs) cover a renamed match, an equal-length decoy, links outside the selected directory, a partially readable archive and directory changes during traversal. An independent review reproduced an incorrect negative when a file arrived during the scan. The corrected reader marks an observed directory change incomplete. Use a stable source for a final receipt. An owner with a retained transfer can use this check before making a custody claim.

| Earlier uncertainty | Independent check | Result and next owner |
| --- | --- | --- |
| Did the Replit runtime change land? | Compared all seven changed files between the reviewed [runtime PR](https://github.com/OKHP3/murderbird-uncaged/pull/162) and its [merge](https://github.com/OKHP3/murderbird-uncaged/commit/055302b47d2dbcfbd89a995c0261d5864f126aa5). | All seven matched. Three local runtime fixtures and both shell syntax checks passed. The Replit owner still needs a Free-mode isolated run of the merged configuration, including a frozen install and normal preview startup. |
| Did the preservation task receive the post-merge result? | Read the [actual-merge evidence](https://github.com/OKHP3/murderbird-uncaged/pull/170) and the [receiving task’s reply](https://github.com/OKHP3/murderbird-uncaged/pull/173#issuecomment-7439577415). | The task accepted the evidence and retired its rerun request. All 11 contract checks passed. Of 169 output files, 168 matched byte for byte. Only `release.json` differed. Applying the task’s older draft is a separate decision. |
| Do visitors receive the story and technical brief on website main? | Compared both HTTP response bodies with their Git blobs at [the website merge](https://github.com/OKHP3/overkill-hill/pull/281). | Both returned 200. The story matched all 60,725 bytes and the brief matched all 41,107 bytes. |
| Did that website revision deploy? | Inspected the [Pages job](https://github.com/OKHP3/overkill-hill/actions/runs/47524467988/job/145690919975) and read the [live release marker](https://overkillhill.com/assets/audit/release-manifest.json). | The #281 deployment and its [retry](https://github.com/OKHP3/overkill-hill/actions/runs/47524467988/job/145698471938) failed. The later [successful Pages run](https://github.com/OKHP3/overkill-hill/actions/runs/47532056467) deployed [website revision c5b2fc59](https://github.com/OKHP3/overkill-hill/commit/c5b2fc591b67e8a2b789b89354ea5c84e376a88b), which includes #281. The live release marker matched that revision, and the served story and brief both matched its Git blobs. |

## December 5 follow-up on the retained draft and provider check

A scoped Git archive recovered all 20 tracked files from the older preservation change, including 32 added README lines and both dated evidence directories. Sixteen of the 17 declared checksums matched files in the archive. The remaining log was absent at its original path. A separately retained copy matched the seventeenth SHA-256. The recovery required no application of the older draft. The receiver had already accepted the [actual-merge preservation evidence](https://github.com/OKHP3/murderbird-uncaged/pull/170).

At the December 5 observation, Replit had queued Free-mode task #193 for the [provider runtime check](https://github.com/OKHP3/murderbird-uncaged/issues/180). The planner read the shared checkout and saw a different configuration. The workspace owner should continue that task when a slot opens and verify its own checkout, modules and channel, tool versions, frozen installation, configured startup and rendered port 5000 preview. The [provider handoff](https://github.com/OKHP3/murderbird-uncaged/pull/162#issuecomment-7443342785) records the observations.

## Relationship to the published story and brief

At website source revision [`72ca524`](https://github.com/OKHP3/overkill-hill/commit/72ca524390e6eee43fbc49104f83e1ea4486d8b8), all 77 narrative paragraphs match the repository's [preserved story snapshot](story--published-index.html) after markup removal and Unicode/whitespace normalization. This is narrative-text agreement, not whole-page byte equality.

The [published story](https://overkillhill.com/writings/murderbird/) places the physical bird on the workshop floor beside the CRT and identifies the perched sigil as an earlier symbolic composition. The [technical brief](https://overkillhill.com/projects/murderbird-uncaged/) presents that art as earlier visual identity, maps Advanced to the Builder's era, identifies V37 within final public v1.1, and keeps final model likeness parked. Both pages point to the same eight-second First Choice study. Live text was also read on December 4; no conflicting claim relevant to this thread was found.

The CRT candidate is therefore historical scene/brand imagery. It does not establish the physical staging, scale, or acceptance of the current story bird. No website edit is required by this audit. Read the current [shared goal](../goal.md) for the separately authorized v2 track; preservation of this older image does not change that authority.

## Replit at the original storage audit

The connector resolved the named existing app but reported an earlier active request. Both read-only inspection questions were explicitly **not submitted**, and no work was queued. The original audit did not obtain the Git remote, branch, HEAD or working-tree state. The [subsequent surface handoff](handoffs--overkill-hill-surface-alignment-thread-2026-12-04.md) records later checkout observations. The publication-status response was unavailable and is not evidence that the app has never been published.

After the existing work finishes, the current Replit owner should record the remote URL, branch, HEAD, working changes, and fetched `origin/main` SHA, then compare this PR's records with the actual checkout. Preserve local changes and divergent branches. A fetched ref, an open PR, or a successful CI run does not prove that the active checkout contains the records. Synchronization must be verified before it is reported. Replit remains a development preview; no publication is requested here.

## Verification and limits

- The recovered ZIP CRC, manifest byte lengths and SHA-256 values, standalone/package handoff equality, and generated PNG decoding pass.
- JSON parsing, whitespace checks, link-target review, public-data screening, and review of the three-record diff apply to this PR.
- A dedicated records-only project validator is not declared. A full application build is not run because there are no app, runtime media, or runtime asset-reference changes. Exact-revision PR CI is reported separately in the delivery receipt.
- Both image identities have been checked in private storage. Complete native branch coverage and generation lineage remain unverified. The private continuation register holds the owner-confirmed conversation identity. The failed pixel-fidelity result and the project’s parked likeness decision still apply. The website release above is separate from the MurderBird exhibit release.

MurderBird creative content remains all rights reserved under [NOTICE.md](../NOTICE.md). The code license does not grant reuse rights to the character, artwork, or narrative.
