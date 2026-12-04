# Iron Verdict music video: LinkedIn post media

Added 2026-12-04 at the owner's request, so the files can be copied from GitHub into the MurderBird LinkedIn series. Not yet posted anywhere as of this date.

| File | Bytes | SHA-256 |
|---|---|---|
| [`linkedin--iron-verdict-music-video.mp4`](linkedin--iron-verdict-music-video.mp4) | 34,156,052 | `2a19a184f3b69fae31483e30f4c43897822c8abb5b1f4695c1276015447c4e35` |
| [`linkedin--iron-verdict-thumbnail.png`](linkedin--iron-verdict-thumbnail.png) (LinkedIn cover) | 328,783 | `90b1bf905690ffe1445ece7df8a2b550ac12a3af68f692f563e20c0bc7663412` |

## What it is

The 2:28 Iron Verdict music video made in the mascot-evolution thread (October 24 to November 17, 2026). See the [thread closeout ledger](handoffs--mascot-evolution-thread-closeout-2026-11-20.md) and the [edit and specifications record](mascot-evolution-thread-artifacts-2026-10-25.md).

- 1080x1350, 30 fps, H.264 video with AAC audio, 147.77 s, lyrics burned in.
- Audio is the owner-accepted Iron Verdict v3, a synthesized sung performance. No human vocalist recording is claimed.
- Production status: final cut as delivered November 17. Rights reserved under [NOTICE.md](../NOTICE.md).

## Provenance

The owner's verified private copy holds the video in two lossless parts because of an upload limit there. On 2026-12-04 both parts and the thumbnail were downloaded and matched their recorded hashes:

| Part | Bytes | SHA-256 |
|---|---|---|
| part0 (0:00 to 1:20) | 19,134,520 | `6d7e96895311a5a981a0a83300164eac0c622de9aaa94fc8c8903a786137e4d9` |
| part1 (1:20 to 2:28) | 15,022,035 | `80347b50bb6dd3cedb81a93624902256c93d0ffe7b15bfe4d96bbe900153e845` |

They were rejoined with `ffmpeg -f concat -safe 0 -i list.txt -c copy -movflags +faststart`, a stream copy with no re-encode. The result decodes in full at 147.77 s. Its bytes differ from the never-uploaded original whole file (34,155,127 bytes, SHA-256 `92b3fb1d28ceb1ace52da702f001d8c6cfcbcdb5a5eded2c53b38911ebf9da75`) only by container remux; the audio and video streams are the same.

## Storage

Plain Git objects, not LFS: `.gitattributes` exempts `records/linkedin--*.mp4` and `records/linkedin--*.png` because the repository's LFS budget is exhausted. These files are not exhibit runtime media and are not referenced by the app or copied into `dist/`.

The same two files are also kept in `OKHP3/overkill-hill` under `docs/linkedin/murderbird-series-post-1/`.
