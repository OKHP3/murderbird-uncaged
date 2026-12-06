# OverKill Hill website alignment and MurderBird handoff

Reviewed December 4, 2026. This handoff traces the reading journey from OverKill Hill's Writings page to the MurderBird story and exhibit. It records the narrow-screen and build dependency fixes, together with their release history. For creative production and later studies, see the [consolidated handoff](handoffs--thread-consolidation-2026-12-01.md).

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

## Reading journey and verification scope

The desktop check followed the story into the exhibit. On a narrow screen, the review covered the story at The Maker and the linked exhibit. Those observations cover navigation and layout at the sampled widths. WebGL, physical devices and artistic acceptance require separate verification.

The December 4 development-checkout comparison is recorded in [PR #135](https://github.com/OKHP3/murderbird-uncaged/pull/135). To identify the published exhibit, use the [release manifest](https://okhp3.github.io/murderbird-uncaged/release.json) and [Living Plates overlay manifest](https://okhp3.github.io/murderbird-uncaged/plates/overlay.json).
