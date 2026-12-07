# Iron Verdict music video: LinkedIn post media

On December 4, 2026, the owner requested GitHub storage for these two files and reserved the LinkedIn posting step for himself.

| File | Bytes | SHA-256 |
|---|---|---|
| [`linkedin--iron-verdict-music-video.mp4`](linkedin--iron-verdict-music-video.mp4) | 34,156,052 | `2a19a184f3b69fae31483e30f4c43897822c8abb5b1f4695c1276015447c4e35` |
| [`linkedin--iron-verdict-thumbnail.png`](linkedin--iron-verdict-thumbnail.png) (LinkedIn cover) | 328,783 | `90b1bf905690ffe1445ece7df8a2b550ac12a3af68f692f563e20c0bc7663412` |

## What it is

The 2:28 Iron Verdict music video made in the mascot-evolution thread (October 24 to November 17, 2026). See the [thread closeout ledger](handoffs--mascot-evolution-thread-closeout-2026-11-20.md) and the [edit and specifications record](mascot-evolution-thread-artifacts-2026-10-25.md).

- 1080x1350, 30 fps, H.264 video with AAC audio, 147.77 s, lyrics burned in.
- Jamie Hill directed the video. Claude assembled the cut from the project's own media. See the [project credits](../README.md#license-and-credits) for the wider production.
- Audio is the owner-accepted Iron Verdict v3, a synthesized sung performance. No human vocalist recording is claimed.
- Production status: final cut as delivered November 17. Rights reserved under [NOTICE.md](../NOTICE.md).

## Provenance

The November 17 delivery archive holds the video in two parts because of an upload limit. On December 4, both archived parts matched the sizes and SHA-256 hashes below. The GitHub cover matched the archived PNG byte for byte.

| Part | Bytes | SHA-256 |
|---|---|---|
| part0 (0:00 to 1:20) | 19,134,520 | `6d7e96895311a5a981a0a83300164eac0c622de9aaa94fc8c8903a786137e4d9` |
| part1 (1:20 to 2:28) | 15,022,035 | `80347b50bb6dd3cedb81a93624902256c93d0ffe7b15bfe4d96bbe900153e845` |

The two parts were rejoined with FFmpeg stream copy (`-f concat -safe 0 -i list.txt -c copy -movflags +faststart`). The resulting GitHub MP4 decodes in full and runs 147.771 seconds. Compared with the two archived parts in sequence:

- All 4,432 decoded video frames matched pixel for pixel and in order.
- All 6,927 encoded AAC packet payloads matched byte for byte and in order.
- Repeated H.264 headers differed on 23 keyframes. The last audio packet before the join had a recorded duration of 1,009 ticks in the GitHub MP4 and 1,024 in the archived part, a difference of 0.3125 ms at 48 kHz.

The November delivery record lists the original single MP4 as 34,155,127 bytes with SHA-256 `92b3fb1d28ceb1ace52da702f001d8c6cfcbcdb5a5eded2c53b38911ebf9da75`. That file was unavailable for direct comparison. Its recorded hash differs from the GitHub MP4's hash above.

## Storage

The plain-Git exception in [the repository attributes](../.gitattributes) names only the two files in the table above. Other MP4s and other PNGs directly under `records/` keep their existing Git LFS rules. The exhibit build excludes both delivery files.

The same two files are also kept in `OKHP3/overkill-hill` under `docs/linkedin/murderbird-series-post-1/`.
