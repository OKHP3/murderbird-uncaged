# OverKill Hill website alignment and MurderBird handoff

Reviewed December 4, 2026. This handoff covers the MurderBird work visible in the OverKill Hill website-alignment chat. The chat checked the reading journey from Writings into the story and onward to the exhibit, verified historical release and maintenance work, and delivered narrow-screen and dependency fixes. The creative production program and its later studies have their own records in the [consolidated handoff](handoffs--thread-consolidation-2026-12-01.md).

## Preserved GitHub work

| Pull request | Disposition | Accepted revision |
| --- | --- | --- |
| [#38](https://github.com/OKHP3/murderbird-uncaged/pull/38) | Linked Vite maintenance update | `a84c3c38175fabd7a65389a2b63d4dd1153e3892` |
| [#45](https://github.com/OKHP3/murderbird-uncaged/pull/45) | Verified historical capture cleanup with pinned recovery | `cdb28ed59cceffa228931f0923cecd9fc7206744` |
| [#46](https://github.com/OKHP3/murderbird-uncaged/pull/46) | Verified V37 movement and retained04 static assessment labels | `256f0e55a63c42df47c5204c318bad5dce4dfb24` |
| [#47](https://github.com/OKHP3/murderbird-uncaged/pull/47) | Verified folio navigation and consistent exhibit and assessment labels | `ad8f9d7ede90167da78cba443d70c1a65a630990` |
| [#48](https://github.com/OKHP3/murderbird-uncaged/pull/48) | Delivered narrow-screen sizing fixes | `f97905509e5629314cbb492f2db8d45d18137921` |
| [#49](https://github.com/OKHP3/murderbird-uncaged/pull/49) | Delivered the build dependency fix | `238c9f46a759e8bf70445da776de88dccf1f04d0` |

[PR #51](https://github.com/OKHP3/murderbird-uncaged/pull/51) restored original imported CG proof logs. [PR #62](https://github.com/OKHP3/murderbird-uncaged/pull/62) is a later Vite maintenance checkpoint. The [media catalog](media-catalog.md), [flattening map](flatten-map-2026-11-19.csv), and [archive tag](https://github.com/OKHP3/murderbird-uncaged/tree/archive/pre-flatten-2026-11-19) retain the source and historical locations. The [story import record](story--README.md) identifies historical snapshots and their origin.

## Public website and exhibit

The [story](https://overkillhill.com/writings/murderbird/) and [technical brief](https://overkillhill.com/projects/murderbird-uncaged/) both returned HTTP 200 and matched the files released from signed OverKill Hill `main` `78f2826d746dd73f6245b6191d52949bb065991a`. [OverKill Hill PR #274](https://github.com/OKHP3/overkill-hill/pull/274) identifies the exhibit's Advanced as the story's Builder. Both pages link to the same exhibit, Living Plates, Iron Verdict audio and lyrics, and public motion clip. The workshop bird beside the CRT and the historical perched artwork retain their distinct captioned roles. The [website Pages run](https://github.com/OKHP3/overkill-hill/actions/runs/47405691881) passed for that exact revision.

The exhibit remains final at v1.1 with the V37 base and the Living Plates overlay. The [overlay deployment](https://github.com/OKHP3/murderbird-uncaged/actions/runs/46079964192) succeeded at `ac1570aba21092e88f0f8930c21587b7a0695499`. The later signed MurderBird `main` `1b7b2f0d296b6221913691156a3787b20d4b1956` passed [Validate](https://github.com/OKHP3/murderbird-uncaged/actions/runs/47415157056) with test coverage. Its build and deploy jobs were skipped. The v2 candidate is preserved in source and has no public deployment or owner likeness acceptance. See the [release source of truth](release-source-of-truth.md) and [owner decisions](../goal.md).

## Browser evidence and review workspace

Three October 12 public-page captures were saved in the project's Notion evidence page, **MurderBird website alignment evidence**. Each downloaded attachment matched its original size and SHA-256.

| Capture | Bytes | SHA-256 |
| --- | ---: | --- |
| Desktop story page | 97246 | `2d28eb0dc986540111c64894fb1b11414421af7e5d99a30259455fdb904b3acd` |
| Mobile reading position at The Maker | 36889 | `2c6afa55d6cebdb9a9e889f5935386677f9b22e37ada01dccf9b44373eb12c0f` |
| Mobile MurderBird exhibit | 22876 | `8325aa9507f44567461a43736cda49dd108fa4abb11bf4633e3c1b82b60e2988` |

On December 4, Replit's native Git panel showed the MurderBird `origin/main` remote, an active keyboard-scroll task, and an unpublished binary-review validation commit. [PR #135](https://github.com/OKHP3/murderbird-uncaged/pull/135) records a separately verified six-file review copy and the unpublished commit at its observed time. This preserves evidence of review delivery while the active checkout has its own history.

The available chat history and preserved references establish this scoped handoff. A complete export of every historical chat item and unrestricted internal operations evidence was outside this capture. Public route and byte verification does not establish new WebGL, physical-device, or artistic acceptance.
